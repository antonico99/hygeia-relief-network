'use strict';
const Module = require('module');
// The simulator stores the policy as a plain organisation name instead of a protobuf.
const orig = Module._load;
Module._load = function load(r, ...a) { return r === 'fabric-shim' ? require('../simulator/fabric-shim-stub') : orig.call(this, r, ...a); };
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { SimulatedNetwork, firstBroken } = require('../simulator/network');
const { sha256, hex } = require('../simulator/sha256');
const { STEPS, DISASTER: D, fakeAhv } = require('../scenario/flood');
const j = JSON.stringify;
const S = '0123456789abcdef0123';

async function upTo(n) { const net = new SimulatedNetwork(); for (const s of STEPS.slice(0, n)) await s.run(net); return net; }
const relief = (net) => net.evaluate('canton-zug', 'relief', 'Snapshot');
const invest = (net) => net.evaluate('hygeia-operator', 'invest', 'Snapshot');
const fails = (p, re) => assert.rejects(p, re);
const by = (list, id) => list.find((x) => x.id === id);

test('sha256 matches the platform implementation', () => {
  for (const s of ['', 'abc', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'é'.repeat(500)]) assert.equal(hex(sha256(s)), crypto.createHash('sha256').update(s).digest('hex'));
});

test('the whole scenario runs and the numbers are right', async () => {
  const net = await upTo(STEPS.length);
  const s = await relief(net);
  const pay = (id) => by(s.payment, id);
  assert.equal(pay('PAY-order-ord-01').amount, 380 * 850);
  assert.equal(pay('PAY-order-ord-01').basis, 'smart contract');
  assert.equal(pay('PAY-shelter-sr-01').amount, 2 * 6500);
  assert.equal(pay('PAY-trip-trip-01').amount, 2 * 1200);
  assert.equal(pay('PAY-order-ord-02').status, 'released');
  assert.equal(pay('PAY-order-ord-02').basis, 'no agreement in place');
  assert.equal(by(s.stock, 'meals').onHand, 4600);
  assert.equal(by(s.stock, 'meals').reserved, 0);
  assert.equal(s.budget[0].committed, 21000000 + 40 * 1400);
  assert.equal(by(s.provider, 'sports-centre').occupied, 2);
  assert.equal(by(s.provider, 'lake-coaches').inUse, 0);
  assert.equal(s.missing[0].status, 'safe');
  const v = await invest(net);
  assert.equal(v.audit.balanced, true);
  assert.equal(by(v.wallet, 'investor-a').rewards, 0);
  assert.equal(by(v.wallet, 'investor-a').balance, 6500000); // 900k - 700k - 150k + 15k reward, in hundredths
  assert.equal(firstBroken(await net.blocks('relief')), null);
});

test('personal data never reaches the shared ledger', async () => {
  const net = await upTo(STEPS.length);
  const pub = j([...net.channels.relief.state]) + j(await net.blocks('relief'));
  for (const secret of ['Nora Muster', '1984-03-12', fakeAhv(123456781), 'diabetes', 'wheelchair', '47.1378']) assert.ok(!pub.includes(secret), `${secret} leaked`);
  await fails(net.evaluate('central-kitchen', 'relief', 'ReadMedical', ['resident-01']), /Only these sectors/);
  await fails(net.evaluate('lake-coaches', 'relief', 'CheckIdentity', ['resident-01']), /government authority/);
  assert.equal((await net.evaluate('valley-clinic', 'relief', 'ReadMedical', ['resident-01'])).needs, 'Insulin-dependent diabetes');
  await fails(net.evaluate('central-kitchen', 'relief', 'ReadLocation', ['mis-01']), /Only these sectors/);
});

test('erasure removes the private copy', async () => {
  const net = await upTo(2);
  await net.submit('resident-01', 'relief', 'EraseMedical', ['resident-01']);
  assert.equal((await net.evaluate('valley-clinic', 'relief', 'ReadMedical', ['resident-01'])).needs, null);
  await fails(net.submit('resident-02', 'relief', 'EraseIdentity', ['resident-01']), /Not your/);
});

test('registration rejects bad and duplicate identities', async () => {
  const net = await upTo(1);
  const id = (ahv) => ({ identity: { name: 'A', birthDate: '2000-01-01', ahv, salt: S } });
  await fails(net.submit('resident-01', 'relief', 'SubmitIdentity', ['resident-01'], id('756.1234.5678.90')), /AHV/);
  await fails(net.submit('resident-01', 'relief', 'ApplyResident', ['resident-01', 'zug']), /identity record first/);
  await net.submit('resident-01', 'relief', 'SubmitIdentity', ['resident-01'], id(fakeAhv(5)));
  await net.submit('resident-02', 'relief', 'SubmitIdentity', ['resident-02'], id(fakeAhv(5)));
  assert.deepEqual((await net.evaluate('canton-zug', 'relief', 'CheckIdentity', ['resident-02'])).duplicates, ['resident-01']);
  await fails(net.submit('resident-01', 'relief', 'DecideResident', ['resident-01', 'approved']), /government authority/);
});

test('an identity cannot be swapped after registration', async () => {
  const net = await upTo(2);
  await fails(net.submit('resident-01', 'relief', 'SubmitIdentity', ['resident-01'], { identity: { name: 'Someone Else', birthDate: '2000-01-01', ahv: fakeAhv(9), salt: S } }), /cannot be changed/);
});

test('nobody can validate their own claim', async () => {
  const net = await upTo(5);
  await net.submit('sports-centre', 'relief', 'OrderSupplies', ['o1', j({ disasterId: D, stockId: 'meals', quantity: 10 })]);
  await net.submit('central-kitchen', 'relief', 'DispatchOrder', ['o1', '']);
  await fails(net.submit('central-kitchen', 'relief', 'ValidateReceipt', ['o1', '10']), /Only these sectors/);
  await fails(net.submit('school-hall', 'relief', 'ValidateReceipt', ['o1', '10']), /receiving site/);
  await fails(net.submit('sports-centre', 'relief', 'ValidateReceipt', ['o1', '11']), /whole number/);
  await net.submit('resident-02', 'relief', 'RequestTransport', ['t1', j({ shelterRequestId: 'sr-01' })]);
  await net.submit('lake-coaches', 'relief', 'AcceptTrip', ['t1']);
  await fails(net.submit('lake-coaches', 'relief', 'ConfirmDropOff', ['t1']), /Only these sectors/);
  await net.submit('alpnet', 'relief', 'SubmitReport', ['r1', j({ disasterId: D, message: 'x', source: 'y' })]);
  await fails(net.submit('alpnet', 'relief', 'ValidateReport', ['r1', 'verified']), /whoever submitted/);
});

test('an unapproved provider can do nothing', async () => {
  const net = new SimulatedNetwork();
  await net.submit('central-kitchen', 'relief', 'ApplyProvider', ['central-kitchen', j({ name: 'K', zone: 'zug' })]);
  await fails(net.submit('central-kitchen', 'relief', 'PublishStock', ['s', j({ item: 'x', unit: 'y', quantity: 1, unitPriceRappen: 1 })]), /not been approved/);
});

test('shelter matching skips unsafe, unsuitable and full shelters', async () => {
  const net = await upTo(4);
  const ask = (id, who, people, needs) => net.submit(who, 'relief', 'RequestShelter', [id, j({ disasterId: D, residentId: who, zone: 'zug', people, needs })]);
  await ask('aa', 'resident-01', 3, ['pets']);
  assert.deepEqual((await net.evaluate('resident-01', 'relief', 'MatchShelters', ['aa'])).map((x) => x.id), ['school-hall']);
  await fails(net.submit('resident-01', 'relief', 'ReserveShelter', ['aa', 'sports-centre']), /does not meet/);
  await net.submit('canton-zug', 'relief', 'SetZoneRisk', [D, 'cham', 'high']);
  assert.equal((await net.evaluate('resident-01', 'relief', 'MatchShelters', ['aa'])).length, 0);
  await fails(net.submit('resident-01', 'relief', 'ReserveShelter', ['aa', 'school-hall']), /high-risk/);
});

test('payments stop at the agreement limit and at the disaster budget', async () => {
  const net = await upTo(3);
  await net.submit('canton-zug', 'relief', 'DeclareDisaster', ['dd', j({ name: 'n', kind: 'k', budgetRappen: 10000, zones: { zug: 'high' } })]);
  await fails(net.submit('canton-zug', 'relief', 'CreateAgreement', ['dd', 'central-kitchen', j({ capRappen: 10001 })]), /exceed the disaster budget/);
  await net.submit('canton-zug', 'relief', 'CreateAgreement', ['dd', 'central-kitchen', j({ capRappen: 9000 })]);
  for (const [id, q] of [['x1', 10], ['x2', 1]]) {
    await net.submit('relief-corps', 'relief', 'OrderSupplies', [id, j({ disasterId: 'dd', stockId: 'meals', quantity: q })]);
    await net.submit('central-kitchen', 'relief', 'DispatchOrder', [id, '']);
    await net.submit('relief-corps', 'relief', 'ValidateReceipt', [id, String(q)]);
  }
  const p = (await relief(net)).payment;
  assert.equal(by(p, 'PAY-order-x1').status, 'released');
  assert.equal(by(p, 'PAY-order-x2').basis, 'agreement limit reached');
  await net.submit('canton-zug', 'relief', 'DecideFunding', ['PAY-order-x2', 'released']);
  await fails(net.submit('canton-zug', 'relief', 'DecideFunding', ['PAY-order-x2', 'released']), /already released/);
});

test('the network survives three lost organisations but not four', async () => {
  const net = await upTo(4);
  const report = (id) => net.submit('relief-corps', 'relief', 'SubmitReport', [id, j({ disasterId: D, message: 'm', source: 's' })]);
  for (const n of ['telecom-peer0', 'food-peer0', 'transport-peer0', 'government-peer0']) await net.setNode(n, false);
  await report('a1');
  await net.setNode('medical-peer0', false);
  const before = (await net.blocks('relief')).length;
  await fails(report('a2'), /Not enough organisations/);
  assert.equal((await net.blocks('relief')).length, before);
  await net.setNode('medical-peer0', true);
  await net.setNode('telecom-orderer', false); await report('a3');
  await net.setNode('ngo-orderer', false); await fails(report('a4'), /ordering service/);
});

test('without a government node, aid continues but agreement money cannot move', async () => {
  const net = await upTo(6);
  await net.submit('sports-centre', 'relief', 'OrderSupplies', ['o9', j({ disasterId: D, stockId: 'meals', quantity: 10 })]);
  await net.setNode('government-peer0', false); await net.setNode('government-peer1', false);
  await net.submit('central-kitchen', 'relief', 'DispatchOrder', ['o9', '']);
  await fails(net.submit('relief-corps', 'relief', 'ValidateReceipt', ['o9', '10']), /Government must endorse/);
});

test('changing a past block is detected', async () => {
  const net = await upTo(4);
  const copy = JSON.parse(j(await net.blocks('relief')));
  copy[5].txs[0].args[0] = 'forged';
  assert.equal(firstBroken(copy), 5);
});

test('token supply is constant through refunds, rewards and votes', async () => {
  const net = await upTo(STEPS.length);
  const ok = async () => assert.equal((await invest(net)).audit.balanced, true);
  await net.submit('hygeia-operator', 'invest', 'CreateProject', ['p2', j({ name: 'x', kind: 'y', goalTokens: 1000, beneficiary: 'b2', milestones: [{ name: 'm', percent: 100 }] })]);
  await net.submit('investor-a', 'invest', 'FundProject', ['p2', '333']);
  await net.submit('hygeia-operator', 'invest', 'CancelProject', ['p2']);
  await net.submit('investor-a', 'invest', 'ClaimRefund', ['p2']);
  await fails(net.submit('investor-a', 'invest', 'ClaimRefund', ['p2']), /Already refunded/);
  await net.submit('investor-a', 'invest', 'Transfer', ['investor-b', '77']);
  await net.submit('hygeia-operator', 'invest', 'DistributeRewards', ['7']);
  await net.submit('investor-b', 'invest', 'ClaimRewards', []);
  await ok();
  await fails(net.submit('investor-a', 'invest', 'Unstake', ['1']), /locked/);
  await fails(net.submit('investor-a', 'invest', 'Vote', ['prop-01', 'no']), /already exists/);
  await fails(net.submit('investor-a', 'invest', 'AttestMilestone', ['barrier', '1']), /government or an NGO/);
  await fails(net.submit('hygeia-operator', 'invest', 'AttestMilestone', ['barrier', '1']), /government or an NGO/);
  await net.submit('relief-corps', 'invest', 'AttestMilestone', ['barrier', '1']);
  const s = await invest(net);
  assert.equal(by(s.wallet, 'barrier-builder').balance, 90000000);
  await ok();
  await fails(net.submit('hygeia-operator', 'invest', 'DistributeRewards', ['99999999']), /Not enough commission/);
});

test('stock cannot be promised twice', async () => {
  const net = await upTo(6);
  const order = (id, q) => net.submit('relief-corps', 'relief', 'OrderSupplies', [id, j({ disasterId: D, stockId: 'insulin', quantity: q })]);
  await order('big1', 200); await order('big2', 200);
  await net.submit('valley-clinic', 'relief', 'DispatchOrder', ['big1', '']);
  await fails(net.submit('valley-clinic', 'relief', 'DispatchOrder', ['big2', '']), /Only 100 pens left/);
  await fails(order('big3', 101), /Only 100 pens available/);
});

// ---- abuse: each of these once worked ----
const askShelter = (net, who, id, resident = 'resident-01', people = 1) => net.submit(who, 'relief', 'RequestShelter', [id, j({ disasterId: D, residentId: resident, zone: 'zug', people })]);

test('a shelter cannot invent guests and be paid for them', async () => {
  const net = await upTo(4);
  await fails(askShelter(net, 'sports-centre', 'fake', 'resident-01', 50), /Only these sectors/);
  await askShelter(net, 'resident-01', 'real');
  await fails(net.submit('sports-centre', 'relief', 'ReserveShelter', ['real', 'sports-centre']), /Only these sectors/);
  await net.submit('resident-01', 'relief', 'ReserveShelter', ['real', 'sports-centre']);
  await fails(net.submit('lake-coaches', 'relief', 'RequestTransport', ['t', j({ shelterRequestId: 'real' })]), /Only these sectors/);
  assert.equal((await relief(net)).payment.length, 0);
});

test('an invented arrival cannot close a missing-person case', async () => {
  const net = await upTo(4);
  await net.submit('resident-01', 'relief', 'ReportMissing', ['m1', j({ disasterId: D, residentId: 'resident-03' })]);
  await fails(askShelter(net, 'sports-centre', 'x1', 'resident-03'), /Only these sectors/);
  assert.equal((await relief(net)).missing[0].status, 'searching');
});

test('an NGO can still help someone without a phone', async () => {
  const net = await upTo(4);
  await askShelter(net, 'relief-corps', 'help');
  await net.submit('relief-corps', 'relief', 'ReserveShelter', ['help', 'sports-centre']);
  await net.submit('sports-centre', 'relief', 'ConfirmArrival', ['help']);
  assert.equal(by((await relief(net)).payment, 'PAY-shelter-help').amount, 6500);
});

test('an unapproved or suspended clinic cannot change medical data', async () => {
  const net = await upTo(2);
  const write = () => net.submit('valley-clinic', 'relief', 'SubmitMedical', ['resident-01'], { medical: { needs: 'None', salt: S } });
  await net.submit('canton-zug', 'relief', 'DecideProvider', ['valley-clinic', 'suspended']);
  await fails(write(), /not been approved/);
  await fails(net.submit('resident-02', 'relief', 'SubmitMedical', ['resident-01'], { medical: { needs: 'None', salt: S } }), /Not your medical record/);
  await net.submit('canton-zug', 'relief', 'DecideProvider', ['valley-clinic', 'approved']);
  assert.equal((await net.evaluate('valley-clinic', 'relief', 'ReadMedical', ['resident-01'])).needs, 'Insulin-dependent diabetes');
});

test('one resident cannot fill a shelter, and places are released', async (t) => {
  const net = await upTo(4);
  const beds = async () => by((await relief(net)).provider, 'sports-centre').reserved;
  await askShelter(net, 'resident-01', 'r1', 'resident-01', 50);
  await fails(askShelter(net, 'resident-01', 'r2'), /already has an open request/);
  await net.submit('resident-01', 'relief', 'ReserveShelter', ['r1', 'sports-centre']);
  assert.equal(await beds(), 50);
  await fails(net.submit('sports-centre', 'relief', 'CancelShelter', ['r1']), /held until/);
  await fails(net.submit('school-hall', 'relief', 'CancelShelter', ['r1']), /Only these sectors/);
  await fails(net.submit('resident-02', 'relief', 'CancelShelter', ['r1']), /act for themselves/);
  await net.submit('resident-01', 'relief', 'CancelShelter', ['r1']);
  assert.equal(await beds(), 0);
  await askShelter(net, 'resident-01', 'r3');
  await net.submit('resident-01', 'relief', 'ReserveShelter', ['r3', 'sports-centre']);
  await net.submit('resident-01', 'relief', 'RequestTransport', ['tr', j({ shelterRequestId: 'r3' })]);
  await fails(net.submit('resident-01', 'relief', 'RequestTransport', ['tr2', j({ shelterRequestId: 'r3' })]), /already requested/);
  t.mock.method(Date, 'now', ((later) => () => later)(Date.now() + 13 * 3600000));
  await net.submit('sports-centre', 'relief', 'CancelShelter', ['r3']);
  assert.equal(await beds(), 0);
  await fails(net.submit('lake-coaches', 'relief', 'AcceptTrip', ['tr']), /not used/);
  await askShelter(net, 'resident-01', 'r4');
});

test('nobody can block a payment by taking its id', async () => {
  const net = await upTo(5);
  await fails(net.submit('school-hall', 'relief', 'RequestFunding', ['PAY-shelter-sr-01', j({ disasterId: D, amountRappen: 1, reason: 'x' })]), /reserved for automatic/);
  await net.submit('relief-corps', 'relief', 'OrderSupplies', ['sr-01', j({ disasterId: D, stockId: 'meals', quantity: 1 })]);
  await net.submit('central-kitchen', 'relief', 'DispatchOrder', ['sr-01', '']);
  await net.submit('relief-corps', 'relief', 'ValidateReceipt', ['sr-01', '1']);
  await net.submit('sports-centre', 'relief', 'ConfirmArrival', ['sr-01']);
  assert.deepEqual((await relief(net)).payment.map((p) => p.id), ['PAY-order-sr-01', 'PAY-shelter-sr-01']);
});

test('a suspended supplier is not paid automatically', async () => {
  const net = await upTo(4);
  await net.submit('relief-corps', 'relief', 'OrderSupplies', ['o1', j({ disasterId: D, stockId: 'meals', quantity: 10 })]);
  await net.submit('central-kitchen', 'relief', 'DispatchOrder', ['o1', '']);
  await net.submit('canton-zug', 'relief', 'DecideProvider', ['central-kitchen', 'suspended']);
  await net.submit('relief-corps', 'relief', 'ValidateReceipt', ['o1', '10']);
  const [p] = (await relief(net)).payment;
  assert.deepEqual([p.status, p.basis], ['awaiting approval', 'provider is suspended']);
});

test('an expiry date must be a real date', async () => {
  const net = await upTo(2);
  const stock = (expires) => net.submit('valley-clinic', 'relief', 'PublishStock', ['med', j({ item: 'a', unit: 'b', quantity: 1, unitPriceRappen: 1, lot: 'l', expires })]);
  await fails(stock('soon'), /must be a date/);
  await fails(stock('2030-02-31'), /must be a date/);
  await stock('2030-02-28');
});
