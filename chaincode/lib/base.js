'use strict';
const { Contract } = require('fabric-contract-api');

const SECTOR = {
  GovernmentMSP: 'government', TelecomMSP: 'telecom', ShelterMSP: 'shelter', FoodMSP: 'food',
  MedicalMSP: 'medical', TransportMSP: 'transport', NgoMSP: 'ngo', HygeiaMSP: 'hygeia',
};

function need(cond, msg) { if (!cond) throw new Error(msg); }

function parse(json, what) {
  let v;
  try { v = JSON.parse(json); } catch (e) { throw new Error(`${what} must be valid JSON`); }
  need(v && typeof v === 'object' && !Array.isArray(v), `${what} must be a JSON object`);
  return v;
}

const int = (v, what, min = 1, max = Number.MAX_SAFE_INTEGER) => {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  need(Number.isSafeInteger(n) && n >= min && n <= max, `${what} must be a whole number of at least ${min}`);
  return n;
};
const text = (v, what, max = 300) => {
  need(typeof v === 'string' && v.trim().length > 0 && v.length <= max, `${what} is required (max ${max} characters)`);
  return v.trim();
};
const day = (v, what) => {
  need(typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v, `${what} must be a date like 2030-12-31`);
  return v;
};
const ident = (v, what = 'id') => {
  need(typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/.test(v), `${what} must be 2-64 letters, digits, - or _`);
  return v;
};

/** Shared ledger helpers. Everything here is deterministic: time comes from the transaction, never the clock. */
class LedgerContract extends Contract {
  caller(ctx) {
    const ci = ctx.clientIdentity;
    const msp = ci.getMSPID();
    return { msp, sector: SECTOR[msp], role: ci.getAttributeValue('hygeia.role'), id: ci.getAttributeValue('hygeia.id') };
  }

  now(ctx) {
    const t = ctx.stub.getTxTimestamp();
    const s = typeof t.seconds === 'object' ? t.seconds.toNumber() : Number(t.seconds);
    return new Date(s * 1000 + Math.floor(t.nanos / 1e6)).toISOString();
  }

  key(ctx, type, id) { return ctx.stub.createCompositeKey(type, Array.isArray(id) ? id : [id]); }

  async get(ctx, type, id) {
    const b = await ctx.stub.getState(this.key(ctx, type, id));
    return b && b.length ? JSON.parse(Buffer.from(b).toString('utf8')) : null;
  }

  async must(ctx, type, id) {
    const d = await this.get(ctx, type, id);
    need(d, `${type} ${Array.isArray(id) ? id.join('/') : id} does not exist`);
    return d;
  }

  async put(ctx, type, id, doc) {
    doc.type = type;
    doc.updatedAt = this.now(ctx);
    doc.updatedBy = this.caller(ctx).id || this.caller(ctx).msp;
    await ctx.stub.putState(this.key(ctx, type, id), Buffer.from(JSON.stringify(doc)));
    return doc;
  }

  async create(ctx, type, id, doc) {
    need(!(await this.get(ctx, type, id)), `${type} ${Array.isArray(id) ? id.join('/') : id} already exists`);
    doc.createdAt = this.now(ctx);
    return this.put(ctx, type, id, doc);
  }

  async list(ctx, type, prefix = []) {
    const out = [];
    const it = await ctx.stub.getStateByPartialCompositeKey(type, prefix);
    try {
      for (let r = await it.next(); !r.done; r = await it.next()) {
        out.push(JSON.parse(Buffer.from(r.value.value).toString('utf8')));
      }
    } finally { await it.close(); }
    return out;
  }

  event(ctx, name, payload) { ctx.stub.setEvent(name, Buffer.from(JSON.stringify(payload))); }

  async historyOf(ctx, type, id) {
    const out = [];
    const it = await ctx.stub.getHistoryForKey(this.key(ctx, type, id));
    try {
      for (let r = await it.next(); !r.done; r = await it.next()) {
        const v = r.value;
        const s = typeof v.timestamp.seconds === 'object' ? v.timestamp.seconds.toNumber() : Number(v.timestamp.seconds);
        out.push({
          txId: v.txId, at: new Date(s * 1000 + Math.floor(v.timestamp.nanos / 1e6)).toISOString(), deleted: !!v.isDelete,
          value: v.value && v.value.length ? JSON.parse(Buffer.from(v.value).toString('utf8')) : null,
        });
      }
    } finally { await it.close(); }
    return out.sort((a, b) => (a.at < b.at ? -1 : 1));
  }
}

module.exports = { LedgerContract, SECTOR, need, parse, int, text, day, ident };
