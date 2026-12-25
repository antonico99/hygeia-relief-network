'use strict';
const { FabricNetwork, firstBrokenFabric } = require('../gateway/fabric');
const { STEPS } = require('./flood');
(async () => {
  const net = new FabricNetwork();
  const t0 = Date.now();
  for (const [i, s] of STEPS.entries()) { const t = Date.now(); await s.run(net); console.log(`  ${String(i + 1).padStart(2)}. ${s.title}  (${((Date.now() - t) / 1000).toFixed(1)} s)`); }
  const r = await net.blocks('relief'); const v = await net.blocks('invest');
  const s = await net.evaluate('canton-zug', 'relief', 'Snapshot');
  const chf = (n) => (n / 100).toLocaleString('de-CH', { minimumFractionDigits: 2 });
  console.log(`\n  Done in ${((Date.now() - t0) / 1000).toFixed(1)} s. ${r.length} relief blocks, ${v.length} investment blocks.`);
  for (const p of s.payment) console.log(`  ${p.id.padEnd(18)} ${p.providerId.padEnd(16)} CHF ${chf(p.amount).padStart(9)}  ${p.status} (${p.basis})`);
  console.log(`  Hash chain intact: ${firstBrokenFabric(r) === null && firstBrokenFabric(v) === null}`);
  console.log(`  HYGA supply balanced: ${(await net.evaluate('hygeia-operator', 'invest', 'Snapshot')).audit.balanced}`);
  net.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
