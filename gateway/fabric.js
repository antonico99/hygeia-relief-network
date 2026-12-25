'use strict';
/** Talks to the real network. Same methods as SimulatedNetwork, so the scenario and the web app do not care which one they get. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const grpc = require('@grpc/grpc-js');
const { connect, signers, hash } = require('@hyperledger/fabric-gateway');
const { common, peer: fpeer, msp: fmsp, ledger } = require('@hyperledger/fabric-protos');
const { RUN, PEERS } = require('../network/topology');
const netctl = require('../network/net');
const { USERS, PRIVATE_ENDORSERS } = require('../scenario/users');

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const VOID = { 10: 'ENDORSEMENT_POLICY_FAILURE', 11: 'MVCC_READ_CONFLICT', 12: 'PHANTOM_READ_CONFLICT' };
const deadline = (s) => () => ({ deadline: Date.now() + s * 1000 });

function explain(e) {
  if (process.env.HYGEIA_DEBUG) console.error('RAW', new Date().toISOString(), e.name, e.code, e.message, JSON.stringify(e.details));
  const parts = (e.details || []).map((d) => d.message).filter(Boolean);
  const m = parts.map((s) => s.replace(/^chaincode response 500, /, '')).join(' | ');
  let msg = m || e.message;
  const refused = /chaincode response 500/.test(parts.join());
  if (/creator org unknown/.test(msg)) msg = 'This organisation is not a member of the channel, so the network rejected it before any contract ran';
  else if (!refused && /connection refused|failed to collect enough|no combination of peers|failed to select a set|UNAVAILABLE|no peers available/i.test(msg)) msg = 'Not enough of the required organisations are online to endorse this';
  const err = new Error(msg);
  err.cause = e; err.mvcc = /MVCC_READ_CONFLICT|PHANTOM_READ|ProposalResponsePayloads do not match/.test(`${e.message} ${m}`);
  err.unavailable = e.code === grpc.status.UNAVAILABLE || e.code === grpc.status.DEADLINE_EXCEEDED;
  err.unwritten = e.name === 'EndorseError'; // nothing was recorded, so asking again is safe
  return err;
}

class FabricNetwork {
  constructor() {
    this.mode = 'fabric';
    if (!fs.existsSync(path.join(RUN, 'ready'))) throw new Error('The network is not running. Start it with: npm run network:up');
    this.clients = new Map(); this.gateways = new Map(); this.retries = 0;
    this.last = {}; // newest block this client has written, per channel
    this.log = { relief: new Map(), invest: new Map() };
  }

  gateway(userId, x) {
    const k = `${userId}@${x.id}`;
    if (!this.gateways.has(k)) {
      if (!this.clients.has(x.id)) {
        this.clients.set(x.id, new grpc.Client(`127.0.0.1:${x.port}`, grpc.credentials.createSsl(fs.readFileSync(path.join(x.dir, 'tls/ca.crt'))), { 'grpc.max_receive_message_length': 1 << 26, 'grpc.ssl_target_name_override': 'localhost' }));
      }
      const d = path.join(RUN, 'users', userId);
      const u = USERS.find((y) => y.id === userId);
      if (!u) throw new Error(`Unknown user ${userId}`);
      this.gateways.set(k, connect({
        client: this.clients.get(x.id), identity: { mspId: u.msp, credentials: fs.readFileSync(path.join(d, 'cert.pem')) },
        signer: signers.newPrivateKeySigner(crypto.createPrivateKey(fs.readFileSync(path.join(d, 'key.pem')))), hash: hash.sha256,
        evaluateOptions: deadline(10), endorseOptions: deadline(20), submitOptions: deadline(10), commitStatusOptions: deadline(30),
      }));
    }
    return this.gateways.get(k);
  }

  /** Private data goes straight to a node of an organisation that may see it. Otherwise own node first, then any other. */
  route(userId, channel, fn) {
    const own = USERS.find((u) => u.id === userId).msp;
    const live = new Set(netctl.status().filter((n) => n.up).map((n) => n.id));
    const on = PEERS.filter((x) => x.channels.includes(channel) && live.has(x.id));
    const only = PRIVATE_ENDORSERS[fn];
    if (only) return on.filter((x) => only.includes(x.msp));
    return [...on.filter((x) => x.msp === own), ...on.filter((x) => x.msp !== own)];
  }

  async over(userId, channel, fn, work) {
    const nodes = this.route(userId, channel, fn);
    let last = new Error('No node that may handle this is reachable');
    for (const x of nodes.slice(0, 3)) {
      try { return await work(this.gateway(userId, x).getNetwork(channel).getContract(channel), x); } catch (e) {
        last = explain(e);
        if (!last.unavailable) throw last;
      }
    }
    throw last;
  }

  /** Just after a write, waits until this node has that block too, so nobody reads yesterday's news. */
  async caughtUp(userId, x, channel) {
    const l = this.last[channel];
    if (!l || Date.now() - l.at > 3000) return;
    const q = this.gateway(userId, x).getNetwork(channel).getContract('qscc');
    for (let i = 0; i < 40; i++) {
      if (common.BlockchainInfo.deserializeBinary(await q.evaluate('GetChainInfo', { arguments: [channel], endorsingOrganizations: [x.msp] })).getHeight() > l.block) return;
      await sleep(50);
    }
  }

  async evaluate(userId, channel, fn, args = []) {
    const b = await this.over(userId, channel, fn, async (c, x) => {
      await this.caughtUp(userId, x, channel);
      return c.evaluate(fn, { arguments: args.map(String), endorsingOrganizations: PRIVATE_ENDORSERS[fn] || [x.msp] });
    });
    return b.length ? JSON.parse(Buffer.from(b).toString()) : null;
  }

  async submit(userId, channel, fn, args = [], transient = null) {
    const opt = { arguments: args.map(String) };
    if (transient) opt.transientData = Object.fromEntries(Object.entries(transient).map(([k, v]) => [k, JSON.stringify(v)]));
    if (PRIVATE_ENDORSERS[fn]) opt.endorsingOrganizations = PRIVATE_ENDORSERS[fn];
    for (let i = 0; ; i++) {
      try {
        const b = await this.over(userId, channel, fn, async (c) => {
          const tx = await c.submitAsync(fn, opt);
          const st = await tx.getStatus();
          if (!st.successful) throw new Error(`Transaction ${st.transactionId} was void: ${VOID[st.code] || `code ${st.code}`}`);
          const block = Number(st.blockNumber);
          if (!this.last[channel] || block >= this.last[channel].block) this.last[channel] = { block, at: Date.now() };
          return tx.getResult();
        });
        return b.length ? JSON.parse(Buffer.from(b).toString()) : null;
      } catch (e) {
        // Another transaction changed the same record first. This one had no effect, so it is safe to run again.
        // A refusal straight after a write may come from a node that is a few milliseconds behind. Ask again before believing it.
        const l = this.last[channel];
        if (e.unwritten && !e.mvcc && i < 4 && l && Date.now() - l.at < 3000) { await sleep(250); continue; }
        if (!e.mvcc || i >= 30) throw e;
        this.retries++;
        await sleep(30 + Math.random() * Math.min(1500, 150 * (i + 1)));
      }
    }
  }

  async blocks(channel) {
    const known = this.log[channel];
    const user = 'canton-zug';
    const [x] = this.route(user, channel);
    if (!x) return [...known.values()];
    const q = this.gateway(user, x).getNetwork(channel).getContract('qscc');
    const info = common.BlockchainInfo.deserializeBinary(await q.evaluateTransaction('GetChainInfo', channel));
    for (let n = known.size; n < info.getHeight(); n++) {
      known.set(n, readBlock(common.Block.deserializeBinary(await q.evaluateTransaction('GetBlockByNumber', channel, String(n)))));
    }
    return [...known.values()];
  }

  /** Height and latest hash as one particular node sees them. */
  async tip(nodeId, channel) {
    const x = PEERS.find((y) => y.id === nodeId);
    const u = x.msp === 'HygeiaMSP' ? 'hygeia-operator' : 'canton-zug';
    const i = common.BlockchainInfo.deserializeBinary(await this.gateway(u, x).getNetwork(channel).getContract('qscc').evaluate('GetChainInfo', { arguments: [channel], endorsingOrganizations: [x.msp] }));
    return { height: i.getHeight(), hash: hx(i.getCurrentblockhash_asU8()) };
  }

  async status() { return { mode: this.mode, nodes: netctl.status() }; }
  async setNode(id, up) { await netctl.setNode(id, up); }
  close() { this.gateways.forEach((g) => g.close()); this.clients.forEach((c) => c.close()); }
}

const hx = (b) => Buffer.from(b).toString('hex');
const cn = (pem) => (new crypto.X509Certificate(pem).subject.match(/CN=(.+)/) || [])[1];
function derInt(n) { let h = n.toString(16); if (h.length % 2) h = `0${h}`; if (parseInt(h.slice(0, 2), 16) > 127) h = `00${h}`; const b = Buffer.from(h, 'hex'); return Buffer.concat([Buffer.from([2, b.length]), b]); }
/** Fabric's block hash: SHA-256 over the ASN.1 sequence (number, previous hash, data hash). */
function headerHash(h) {
  const oct = (b) => Buffer.concat([Buffer.from([4, b.length]), Buffer.from(b)]);
  const body = Buffer.concat([derInt(h.getNumber()), oct(h.getPreviousHash_asU8()), oct(h.getDataHash_asU8())]);
  return crypto.createHash('sha256').update(Buffer.concat([Buffer.from([0x30, body.length]), body])).digest('hex');
}
function readBlock(b) {
  const h = b.getHeader();
  const codes = b.getMetadata().getMetadataList_asU8()[common.BlockMetadataIndex.TRANSACTIONS_FILTER];
  const data = b.getData().getDataList_asU8();
  const txs = [];
  data.forEach((raw, i) => {
    const pay = common.Payload.deserializeBinary(common.Envelope.deserializeBinary(raw).getPayload_asU8());
    const ch = common.ChannelHeader.deserializeBinary(pay.getHeader().getChannelHeader_asU8());
    if (ch.getType() !== common.HeaderType.ENDORSER_TRANSACTION) { txs.push({ txId: ch.getTxId() || '', fn: 'Channel configuration', args: [], by: 'consortium', msp: '', endorsers: [], valid: true, at: ch.getTimestamp().toDate().toISOString(), privateHashes: [] }); return; }
    const who = fmsp.SerializedIdentity.deserializeBinary(common.SignatureHeader.deserializeBinary(pay.getHeader().getSignatureHeader_asU8()).getCreator_asU8());
    const act = fpeer.ChaincodeActionPayload.deserializeBinary(fpeer.Transaction.deserializeBinary(pay.getData_asU8()).getActionsList()[0].getPayload_asU8());
    const spec = fpeer.ChaincodeInvocationSpec.deserializeBinary(fpeer.ChaincodeProposalPayload.deserializeBinary(act.getChaincodeProposalPayload_asU8()).getInput_asU8()).getChaincodeSpec();
    const [fn, ...args] = spec.getInput().getArgsList_asU8().map((a) => Buffer.from(a).toString());
    const cca = fpeer.ChaincodeAction.deserializeBinary(fpeer.ProposalResponsePayload.deserializeBinary(act.getAction().getProposalResponsePayload_asU8()).getExtension_asU8());
    const rw = ledger.rwset.TxReadWriteSet.deserializeBinary(cca.getResults_asU8());
    const privateHashes = rw.getNsRwsetList().flatMap((n) => n.getCollectionHashedRwsetList()).filter((c) => c.getPvtRwsetHash_asU8().length)
      .map((c) => ({ collection: c.getCollectionName(), hash: hx(c.getPvtRwsetHash_asU8()) }));
    const endorsers = [...new Set(act.getAction().getEndorsementsList().map((e) => fmsp.SerializedIdentity.deserializeBinary(e.getEndorser_asU8()).getMspid()))];
    let by = who.getMspid();
    try { by = cn(Buffer.from(who.getIdBytes_asU8())); } catch (e) { /* keep the organisation name */ }
    txs.push({ txId: ch.getTxId(), fn: fn.replace(/^.*:/, ''), args, by, msp: who.getMspid(), endorsers, valid: codes[i] === 0, at: ch.getTimestamp().toDate().toISOString(), privateHashes });
  });
  const dataOk = crypto.createHash('sha256').update(Buffer.concat(data.map((d) => Buffer.from(d)))).digest('hex') === hx(h.getDataHash_asU8());
  return { number: h.getNumber(), previousHash: hx(h.getPreviousHash_asU8()), dataHash: hx(h.getDataHash_asU8()), hash: headerHash(h), dataOk, txs };
}
/** Checks every link and every data hash of the chain as read from a peer. */
function firstBrokenFabric(blocks) {
  for (let i = 0; i < blocks.length; i++) if (!blocks[i].dataOk || (i && blocks[i].previousHash !== blocks[i - 1].hash)) return blocks[i].number;
  return null;
}
module.exports = { FabricNetwork, firstBrokenFabric };
