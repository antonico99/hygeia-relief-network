'use strict';
// Checks the architecture's promises on the running Fabric network. Needs: network:up, then scenario, then this.
const assert = require('node:assert/strict');
const { spawnSync } = require('child_process');
const path = require('path');
const { FabricNetwork, firstBrokenFabric } = require('../gateway/fabric');
const { PEERS, RUN } = require('../network/topology');
const { DISASTER: D, RESIDENTS, salt, fakeAhv } = require('../scenario/flood');
const j = JSON.stringify;
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const id = (s) => `${s}-${Date.now().toString(36)}`;
const holds = (node, s) => spawnSync('grep', ['-rlaF', s, path.join(RUN, 'data', node)]).status === 0;

(async () => {
  const net = new FabricNetwork();
  let failed = 0;
  const check = async (name, fn) => { try { await fn(); console.log(`  ok    ${name}`); } catch (e) { failed++; console.log(`  FAIL  ${name}\n        ${e.message}`); } };
  const report = () => net.submit('relief-corps', 'relief', 'SubmitReport', [id('net'), j({ disasterId: D, message: 'network test', source: 'test' })]);
  const relief = PEERS.filter((x) => x.channels.includes('relief'));
  const all = async (on, nodes) => { for (const n of nodes) await net.setNode(n, on); };
  const settle = async () => {
    for (let i = 0; i < 90; i++) {
      try { const t = await Promise.all(relief.map((x) => net.tip(x.id, 'relief'))); if (new Set(t.map((y) => y.hash)).size === 1) return t; } catch (e) { /* still starting */ }
      await sleep(1000);
    }
    throw new Error('Nodes did not converge within 90 s');
  };

  // Put back what an earlier run of this test erased.
  await net.submit('resident-01', 'relief', 'SubmitMedical', ['resident-01'], { medical: { needs: RESIDENTS['resident-01'].medical, salt: salt() } });
  await check('all eight relief nodes hold an identical chain', settle);
  await check('every link and data hash in both chains is valid', async () => { for (const c of ['relief', 'invest']) assert.equal(firstBrokenFabric(await net.blocks(c)), null); });
  // Unique markers, searched for right after writing: databases compress older data, which would hide it from a plain search.
  const mark = Date.now().toString(36); const lat = Number(`47.${String(Date.now()).slice(-9)}1`); const who = `disk-${mark}`;
  await net.submit('canton-zug', 'relief', 'SubmitIdentity', [who], { identity: { name: `NAME${mark}`, birthDate: '1990-01-01', ahv: fakeAhv(String(Date.now()).slice(-9)), salt: salt() } });
  await net.submit('valley-clinic', 'relief', 'SubmitMedical', [who], { medical: { needs: `NEED${mark}`, salt: salt() } });
  await net.submit('alpnet', 'relief', 'SubmitLocation', [who], { location: { lat, lon: 8.5, salt: salt() } });
  const onlyAt = async (secret, msps) => {
    const want = PEERS.filter((x) => msps.includes(x.msp));
    for (let i = 0; i < 90 && !want.every((x) => holds(x.id, secret)); i++) await sleep(1000);
    for (const x of PEERS) assert.equal(holds(x.id, secret), msps.includes(x.msp), x.id);
  };
  await check('identities are on government disks only', () => onlyAt(`NAME${mark}`, ['GovernmentMSP']));
  await check('medical needs are on the medical disk only', () => onlyAt(`NEED${mark}`, ['MedicalMSP']));
  await check('rescue coordinates are on telecom, government and NGO disks only', () => onlyAt(String(lat), ['TelecomMSP', 'GovernmentMSP', 'NgoMSP']));
  await check('the investment node holds nothing about residents', () => assert.equal(holds('hygeia-peer0', 'resident-0'), false));
  await check('private data was executed only by organisations allowed to see it', async () => {
    const tx = (await net.blocks('relief')).flatMap((b) => b.txs);
    assert.deepEqual([...new Set(tx.filter((t) => t.fn === 'SubmitIdentity').flatMap((t) => t.endorsers))], ['GovernmentMSP']);
    assert.deepEqual([...new Set(tx.filter((t) => t.fn === 'SubmitMedical').flatMap((t) => t.endorsers))], ['MedicalMSP']);
  });
  await check('every ordinary relief transaction was signed by at least 4 of 7 organisations', async () => {
    const priv = ['SubmitIdentity', 'SubmitMedical', 'SubmitLocation', 'EraseIdentity', 'EraseMedical', 'Channel configuration'];
    for (const t of (await net.blocks('relief')).flatMap((b) => b.txs)) if (!priv.includes(t.fn) && !/ChaincodeDefinition/.test(t.fn)) assert.ok(t.endorsers.length >= 4, `${t.fn}: ${t.endorsers.length}`);
  });
  await check('a food provider cannot read medical records', () => assert.rejects(net.evaluate('central-kitchen', 'relief', 'ReadMedical', ['resident-01'])));

  await check('a shelter cannot invent a guest and be paid for it', () => assert.rejects(
    net.submit('sports-centre', 'relief', 'RequestShelter', [id('fake'), j({ disasterId: D, residentId: 'resident-01', zone: 'zug', people: 50 })]), /Only these sectors/));
  await check('a suspended clinic cannot overwrite medical data', async () => {
    await net.submit('canton-zug', 'relief', 'DecideProvider', ['valley-clinic', 'suspended']);
    try {
      await assert.rejects(net.submit('valley-clinic', 'relief', 'SubmitMedical', ['resident-01'], { medical: { needs: 'None', salt: salt() } }), /not been approved/);
    } finally { await net.submit('canton-zug', 'relief', 'DecideProvider', ['valley-clinic', 'approved']); }
  });

  const three = ['telecom-peer0', 'food-peer0', 'transport-peer0'];
  await check('three organisations lost: work continues', async () => { await all(false, three); await sleep(3000); await report(); });
  await check('a fourth lost: writes stop, reading still works', async () => {
    await all(false, ['medical-peer0']); await sleep(3000);
    await assert.rejects(report());
    assert.equal((await net.evaluate('canton-zug', 'relief', 'Read', ['disaster', D])).status, 'active');
  });
  await check('they come back and catch up by themselves', async () => { await all(true, [...three, 'medical-peer0']); await settle(); await report(); });
  await check('one ordering node lost: work continues', async () => { await net.setNode('government-orderer', false); await sleep(6000); await report(); });
  await check('it rejoins', async () => { await net.setNode('government-orderer', true); await sleep(4000); await report(); });
  await check('no government node: aid is recorded, agreement money cannot move', async () => {
    const o = id('gov');
    await net.submit('sports-centre', 'relief', 'OrderSupplies', [o, j({ disasterId: D, stockId: 'water', quantity: 5 })]);
    await all(false, ['government-peer0', 'government-peer1']); await sleep(3000);
    await net.submit('central-kitchen', 'relief', 'DispatchOrder', [o, '']);
    await assert.rejects(net.submit('relief-corps', 'relief', 'ValidateReceipt', [o, '5']));
    await all(true, ['government-peer0', 'government-peer1']); await settle(); await sleep(3000);
    await net.submit('relief-corps', 'relief', 'ValidateReceipt', [o, '5']);
  });
  await check('erased medical data can no longer be read, even by medical nodes', async () => {
    await net.submit('resident-01', 'relief', 'EraseMedical', ['resident-01']); await sleep(1500);
    assert.equal((await net.evaluate('valley-clinic', 'relief', 'ReadMedical', ['resident-01'])).needs, null);
  });
  net.close();
  console.log(failed ? `\n  ${failed} failed` : '\n  All network checks passed');
  process.exit(failed ? 1 : 0);
})();
