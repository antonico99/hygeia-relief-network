'use strict';
// Measures the running network. Each request is a full transaction: signed, endorsed by 4 of 7
// organisations, ordered by Raft, validated and committed. Reads are answered by a single node.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { FabricNetwork } = require('../gateway/fabric');
const { PEERS, ORDERERS } = require('../network/topology');
const { DISASTER: D } = require('../scenario/flood');
const j = JSON.stringify;
const SECONDS = Number(process.argv[2] || 12);
const pct = (a, q) => (a.length ? a[Math.min(a.length - 1, Math.floor(a.length * q))] : null);

(async () => {
  const net = new FabricNetwork();
  let n = 0; const run = Date.now().toString(36);
  const who = ['relief-corps', 'alpnet', 'school-hall', 'central-kitchen', 'valley-clinic', 'lake-coaches', 'canton-zug'];
  const load = {
    write: () => { const i = n++; return net.submit(who[i % who.length], 'relief', 'SubmitReport', [`b-${run}-${i}`, j({ disasterId: D, message: 'Load test', source: 'bench' })]); },
    orders: () => { const i = n++; return net.submit('relief-corps', 'relief', 'OrderSupplies', [`b-${run}-${i}`, j({ disasterId: D, stockId: 'water', quantity: 1 })]); },
    dispatch: () => net.submit('central-kitchen', 'relief', 'DispatchOrder', [queue.pop(), '']),
    read: () => net.evaluate(who[n++ % who.length], 'relief', 'Read', ['disaster', D]),
  };
  const queue = [];
  async function measure(name, kind, clients) {
    const lat = []; let errors = 0; net.retries = 0; const t0 = Date.now(); const end = t0 + SECONDS * 1000;
    await Promise.all(Array.from({ length: clients }, async () => {
      while (Date.now() < end) { const t = performance.now(); try { await load[kind](); lat.push(performance.now() - t); } catch (e) { errors++; if (errors === 1) console.log(`     first error: ${e.message}`); } }
    }));
    const secs = (Date.now() - t0) / 1000; lat.sort((a, b) => a - b);
    const r = { name, kind, clients, perSecond: +(lat.length / secs).toFixed(1), p50: Math.round(pct(lat, 0.5)), p95: Math.round(pct(lat, 0.95)), completed: lat.length, errors, retries: net.retries };
    console.log(`  ${name.padEnd(34)} ${String(clients).padStart(3)} clients  ${String(r.perSecond).padStart(7)}/s   median ${String(r.p50).padStart(5)} ms   95% under ${String(r.p95).padStart(5)} ms   errors ${errors}   retries ${r.retries}`);
    return r;
  }
  await Promise.all(Array.from({ length: 20 }, load.write)); // warm up
  const results = [];
  for (const c of [1, 10, 25, 50, 100]) results.push(await measure('Independent transactions', 'write', c));
  for (const c of [10, 50]) results.push(await measure('Many sites order the same stock', 'orders', c));
  for (let i = 0; i < 6; i++) await Promise.all(Array.from({ length: 50 }, async () => { const o = `q-${run}-${n++}`; await net.submit('relief-corps', 'relief', 'OrderSupplies', [o, j({ disasterId: D, stockId: 'water', quantity: 1 })]); queue.push(o); }));
  for (const c of [1, 5, 10]) results.push(await measure('One supplier dispatches in parallel', 'dispatch', c));
  for (const c of [10, 50]) results.push(await measure('Reads', 'read', c));
  const out = { measuredAt: new Date().toISOString(), seconds: SECONDS, machine: { cpus: os.cpus().length, memoryGb: Math.round(os.totalmem() / 2 ** 30) }, network: { peers: PEERS.length, orderers: ORDERERS.length, fabric: '2.5.12', blockTimeoutMs: 300 }, results };
  fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify(out, null, 2));
  net.close();
})().catch((e) => { console.error(e); process.exit(1); });
