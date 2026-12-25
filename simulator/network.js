'use strict';
/**
 * In-memory stand-in for the Fabric network. It runs the real contract classes and copies the Fabric
 * rules that matter to them: reads see committed state only, a failed transaction writes nothing,
 * private data reaches member organisations only, a majority must endorse, and blocks are hash-linked.
 * It does not do real signatures, networking or concurrency. The network/ folder does.
 */
const { sha256, hex } = require('./sha256');
const { USERS, ORGS, PRIVATE_ENDORSERS } = require('../scenario/users');
const Relief = require('../chaincode/lib/relief');
const Invest = require('../chaincode/lib/invest');

const COLLECTIONS = {
  residentIdentity: { members: ['GovernmentMSP'], endorse: ['GovernmentMSP'] },
  residentMedical: { members: ['MedicalMSP'], endorse: ['MedicalMSP'] },
  rescueLocation: { members: ['TelecomMSP', 'GovernmentMSP', 'NgoMSP'], endorse: ['TelecomMSP'] },
};
const SEP = '\u0000';
const enc = (s) => Buffer.from(s, 'utf8');

function iterator(rows) {
  let i = 0;
  return { async next() { return i < rows.length ? { done: false, value: rows[i++] } : { done: true }; }, async close() {} };
}

class Channel {
  constructor(name, contract) {
    this.name = name; this.contract = contract; this.orgs = ORGS.filter((o) => o.channels.includes(name)).map((o) => o.msp);
    this.state = new Map(); this.keyPolicy = new Map(); this.history = new Map(); this.priv = {}; this.blocks = [];
    for (const c of Object.keys(COLLECTIONS)) this.priv[c] = new Map();
  }
}

class SimulatedNetwork {
  constructor() {
    this.mode = 'simulator';
    this.users = new Map(USERS.map((u) => [u.id, u]));
    this.channels = { relief: new Channel('relief', new Relief()), invest: new Channel('invest', new Invest()) };
    this.nodes = [];
    for (const o of ORGS) for (let i = 0; i < o.peers; i++) this.nodes.push({ id: `${o.name.toLowerCase()}-peer${i}`, kind: 'peer', msp: o.msp, org: o.name, up: true, channels: i ? ['relief'] : o.channels });
    for (const o of ['Government', 'Telecom', 'NGO']) this.nodes.push({ id: `${o.toLowerCase()}-orderer`, kind: 'orderer', org: o, up: true, channels: ['relief', 'invest'] });
    this.seq = 0;
    this.queue = Promise.resolve();
  }

  liveOrgs(ch) { return ch.orgs.filter((m) => this.nodes.some((n) => n.kind === 'peer' && n.msp === m && n.up && n.channels.includes(ch.name))); }

  async setNode(id, up) { this.nodes.find((n) => n.id === id).up = up; }

  context(ch, user, args, transient, txId, time) {
    const w = { puts: new Map(), policies: new Map(), priv: [], event: null, txId };
    const visible = (c, msps) => msps.some((m) => COLLECTIONS[c].members.includes(m));
    const executing = PRIVATE_ENDORSERS[args.fn] || (args.readOnly ? [user.msp] : ch.orgs);
    const stub = {
      getTxID: () => txId,
      getTxTimestamp: () => ({ seconds: Math.floor(time / 1000), nanos: (time % 1000) * 1e6 }),
      getTransient: () => new Map(Object.entries(transient || {}).map(([k, v]) => [k, enc(JSON.stringify(v))])),
      createCompositeKey: (t, a) => SEP + t + SEP + a.join(SEP) + SEP,
      getState: async (k) => (ch.state.has(k) ? enc(ch.state.get(k)) : Buffer.alloc(0)),
      putState: async (k, v) => { w.puts.set(k, Buffer.from(v).toString('utf8')); },
      setStateValidationParameter: async (k, p) => { w.policies.set(k, p); },
      getStateByPartialCompositeKey: async (t, a) => {
        const prefix = SEP + t + SEP + a.map((x) => x + SEP).join('');
        return iterator([...ch.state.keys()].filter((k) => k.startsWith(prefix)).sort().map((k) => ({ key: k, value: enc(ch.state.get(k)) })));
      },
      getHistoryForKey: async (k) => iterator((ch.history.get(k) || []).map((h) => ({ txId: h.txId, isDelete: false, value: enc(h.value), timestamp: { seconds: Math.floor(h.time / 1000), nanos: (h.time % 1000) * 1e6 } }))),
      setEvent: (name, payload) => { w.event = { name, payload: JSON.parse(Buffer.from(payload).toString('utf8')) }; },
      putPrivateData: async (c, k, v) => { w.priv.push({ c, k, v: Buffer.from(v).toString('utf8') }); },
      purgePrivateData: async (c, k) => { w.priv.push({ c, k, purge: true }); },
      getPrivateData: async (c, k) => {
        if (!visible(c, executing)) throw new Error(`This organisation's node does not hold ${c}`);
        const r = ch.priv[c].get(k);
        return r && r.value ? enc(r.value) : Buffer.alloc(0);
      },
      getPrivateDataHash: async (c, k) => { const r = ch.priv[c].get(k); return r && !r.purged ? Buffer.from(r.hash) : Buffer.alloc(0); },
      getPrivateDataByRange: async (c) => {
        if (!visible(c, executing)) throw new Error(`This organisation's node does not hold ${c}`);
        return iterator([...ch.priv[c]].filter(([, r]) => r.value).map(([k, r]) => ({ key: k, value: enc(r.value) })));
      },
    };
    const attrs = { 'hygeia.role': user.role, 'hygeia.id': user.id };
    return { ctx: { stub, clientIdentity: { getMSPID: () => user.msp, getAttributeValue: (n) => attrs[n] ?? null } }, w };
  }

  async call(ch, user, fn, args, transient, readOnly, txId, time) {
    const proto = Object.getPrototypeOf(ch.contract);
    if (!/^[A-Z]/.test(fn) || !Object.prototype.hasOwnProperty.call(proto, fn)) throw new Error(`Unknown function ${fn}`);
    const { ctx, w } = this.context(ch, user, { fn, readOnly }, transient, txId, time);
    const result = await ch.contract[fn](ctx, ...args.map(String));
    return { result: result === undefined ? null : JSON.parse(JSON.stringify(result)), w };
  }

  evaluate(userId, channel, fn, args = []) {
    const user = this.users.get(userId);
    return this.call(this.channels[channel], user, fn, args, null, true, 'query', Date.now()).then((r) => r.result);
  }

  submit(userId, channel, fn, args = [], transient = null) {
    const job = this.queue.then(() => this.doSubmit(userId, channel, fn, args, transient));
    this.queue = job.catch(() => {});
    return job;
  }

  async doSubmit(userId, channel, fn, args, transient) {
    const ch = this.channels[channel];
    const user = this.users.get(userId);
    const time = Date.now();
    const txId = hex(sha256(`${++this.seq}:${userId}:${fn}:${time}`));
    const live = this.liveOrgs(ch);
    if (!live.length) throw new Error('No node is reachable');
    const { result, w } = await this.call(ch, user, fn, args, transient, false, txId, time);
    // --- endorsement: same three rules the Fabric validators apply ---
    const required = new Set();
    let endorsers;
    if (w.priv.length && !w.puts.size) {
      w.priv.forEach((p) => COLLECTIONS[p.c].endorse.forEach((m) => required.add(m)));
      endorsers = [...required];
    } else {
      const majority = Math.floor(ch.orgs.length / 2) + 1;
      for (const k of w.puts.keys()) if (ch.keyPolicy.has(k)) required.add(ch.keyPolicy.get(k));
      endorsers = [...new Set([...required, user.msp, ...live])].filter((m) => live.includes(m)).slice(0, Math.max(majority, required.size));
      if (endorsers.length < majority) throw new Error(`Not enough organisations are online to endorse this (${live.length} of ${ch.orgs.length}, ${majority} needed)`);
    }
    for (const m of required) if (!live.includes(m)) throw new Error(`${ORGS.find((o) => o.msp === m).name} must endorse this, and its nodes are offline`);
    if (this.nodes.filter((n) => n.kind === 'orderer' && n.up).length < 2) throw new Error('The ordering service has lost its majority, so no new blocks can be made');
    // --- commit ---
    for (const [k, v] of w.puts) {
      ch.state.set(k, v);
      if (!ch.history.has(k)) ch.history.set(k, []);
      ch.history.get(k).push({ txId, time, value: v });
    }
    for (const [k, p] of w.policies) ch.keyPolicy.set(k, p);
    for (const p of w.priv) {
      const hash = p.purge ? null : sha256(p.v);
      ch.priv[p.c].set(p.k, p.purge ? { purged: true } : { value: p.v, hash });
    }
    const prev = ch.blocks[ch.blocks.length - 1];
    const tx = {
      txId, fn, args: args.map(String), by: userId, msp: user.msp, endorsers, valid: true, at: new Date(time).toISOString(),
      privateHashes: w.priv.map((p) => ({ collection: p.c, hash: p.purge ? 'purged' : hex(sha256(p.v)) })),
    };
    const number = ch.blocks.length;
    const previousHash = prev ? prev.hash : '0'.repeat(64);
    const dataHash = hex(sha256(JSON.stringify([tx])));
    ch.blocks.push({ number, previousHash, dataHash, hash: hex(sha256(`${number}|${previousHash}|${dataHash}`)), txs: [tx] });
    return result;
  }

  async blocks(channel) { return this.channels[channel].blocks; }
  async status() { return { mode: this.mode, nodes: this.nodes.map((n) => ({ ...n })) }; }
}

/** Recomputes the chain. Returns the first block that no longer fits, or null. */
function firstBroken(blocks) {
  let prev = '0'.repeat(64);
  for (const b of blocks) {
    const data = hex(sha256(JSON.stringify(b.txs)));
    if (b.previousHash !== prev || b.dataHash !== data || b.hash !== hex(sha256(`${b.number}|${prev}|${data}`))) return b.number;
    prev = b.hash;
  }
  return null;
}
module.exports = { SimulatedNetwork, firstBroken, COLLECTIONS };
