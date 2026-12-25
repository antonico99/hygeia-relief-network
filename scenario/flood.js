'use strict';
// One storyline, used by the web demo, the automated tests and the real Fabric network.
const D = 'flood-01';
const j = JSON.stringify;
const chf = (n) => Math.round(n * 100);

function salt() {
  const b = new Uint8Array(16);
  globalThis.crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}
/** Builds a formally valid but invented AHV number. */
function fakeAhv(seed) {
  const d = '756' + String(seed).padStart(9, '0');
  const s = [...d].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
  return d + ((10 - (s % 10)) % 10);
}

const PROVIDERS = {
  alpnet: { name: 'AlpNet Telecom', zone: 'zug' },
  'school-hall': { name: 'School Hall Cham', zone: 'cham', beds: 120, services: ['food', 'family', 'pets'] },
  'sports-centre': { name: 'Sports Centre Baar', zone: 'baar', beds: 200, services: ['food', 'medical', 'accessible', 'family'] },
  'central-kitchen': { name: 'Central Kitchen', zone: 'steinhausen' },
  'valley-clinic': { name: 'Valley Clinic', zone: 'baar', staff: 24 },
  'lake-coaches': { name: 'Lake Coaches', zone: 'zug', seats: 50, vehicle: 'Coach', covers: ['zug', 'baar', 'cham', 'steinhausen'] },
  'relief-corps': { name: 'Relief Corps', zone: 'menzingen' },
};
const RESIDENTS = {
  'resident-01': { name: 'Nora Muster', birthDate: '1984-03-12', zone: 'zug', ahv: fakeAhv(123456781), medical: 'Insulin-dependent diabetes' },
  'resident-02': { name: 'Luca Beispiel', birthDate: '1951-11-02', zone: 'zug', ahv: fakeAhv(223456782), medical: 'Uses a wheelchair' },
  'resident-03': { name: 'Mia Exempel', birthDate: '1998-07-25', zone: 'unteraegeri', ahv: fakeAhv(323456783), medical: 'None' },
};

const STEPS = [
  {
    phase: 'Before', title: 'Service providers join the network',
    text: 'Seven organisations apply under their own certificates. The cantonal authority approves each one.',
    async run(net) {
      for (const [id, p] of Object.entries(PROVIDERS)) {
        await net.submit(id, 'relief', 'ApplyProvider', [id, j(p)]);
        await net.submit('canton-zug', 'relief', 'DecideProvider', [id, 'approved']);
      }
    },
  },
  {
    phase: 'Before', title: 'Residents register securely',
    text: 'Name, birth date and AHV number go to government nodes only, medical needs to medical nodes only. Every other organisation holds just a salted hash.',
    async run(net) {
      for (const [id, r] of Object.entries(RESIDENTS)) {
        await net.submit(id, 'relief', 'SubmitIdentity', [id], { identity: { name: r.name, birthDate: r.birthDate, ahv: r.ahv, salt: salt() } });
        await net.submit(id, 'relief', 'SubmitMedical', [id], { medical: { needs: r.medical, salt: salt() } });
        await net.submit(id, 'relief', 'ApplyResident', [id, r.zone]);
        const c = await net.evaluate('canton-zug', 'relief', 'CheckIdentity', [id]);
        if (!c.ahvValid || c.duplicates.length) throw new Error('Identity check failed');
        await net.submit('canton-zug', 'relief', 'DecideResident', [id, 'approved']);
      }
    },
  },
  {
    phase: 'Before', title: 'Suppliers publish their stock',
    text: 'Food and medicine become visible to every organisation. Medical lots carry a lot number and an expiry date.',
    async run(net) {
      await net.submit('central-kitchen', 'relief', 'PublishStock', ['meals', j({ item: 'Hot meals', unit: 'meals', quantity: 5000, unitPriceRappen: chf(8.5) })]);
      await net.submit('central-kitchen', 'relief', 'PublishStock', ['water', j({ item: 'Drinking water', unit: 'litres', quantity: 20000, unitPriceRappen: chf(0.6) })]);
      await net.submit('valley-clinic', 'relief', 'PublishStock', ['insulin', j({ item: 'Insulin pens', unit: 'pens', quantity: 300, unitPriceRappen: chf(14), lot: 'INS-2291', expires: '2030-12-31' })]);
    },
  },
  {
    phase: 'During', title: 'The government declares the disaster',
    text: 'A flood is declared with a CHF 500,000 budget. Agreements are signed with four providers. The clinic has none yet, on purpose.',
    async run(net) {
      await net.submit('canton-zug', 'relief', 'DeclareDisaster', [D, j({ name: 'Lake flood exercise', kind: 'flood', budgetRappen: chf(500000), zones: { zug: 'high', baar: 'low', cham: 'low', steinhausen: 'elevated', unteraegeri: 'high', menzingen: 'low' } })]);
      await net.submit('canton-zug', 'relief', 'PublishAlert', ['alert-01', j({ disasterId: D, zone: 'zug', message: 'Leave the lakeside now. Shelters are open in Baar and Cham.', source: 'Cantonal authority' })]);
      await net.submit('canton-zug', 'relief', 'CreateAgreement', [D, 'central-kitchen', j({ capRappen: chf(60000) })]);
      await net.submit('canton-zug', 'relief', 'CreateAgreement', [D, 'sports-centre', j({ capRappen: chf(80000), perPersonRappen: chf(65) })]);
      await net.submit('canton-zug', 'relief', 'CreateAgreement', [D, 'school-hall', j({ capRappen: chf(50000), perPersonRappen: chf(65) })]);
      await net.submit('canton-zug', 'relief', 'CreateAgreement', [D, 'lake-coaches', j({ capRappen: chf(20000), perPersonRappen: chf(12) })]);
    },
  },
  {
    phase: 'During', title: 'A resident is matched to a shelter',
    text: 'Resident 02 needs an accessible place for two. The contract rules out shelters that are unsafe, full or unsuitable, and reserves the best match.',
    async run(net) {
      await net.submit('resident-02', 'relief', 'RequestShelter', ['sr-01', j({ disasterId: D, residentId: 'resident-02', zone: 'zug', people: 2, needs: ['accessible'] })]);
      const m = await net.evaluate('resident-02', 'relief', 'MatchShelters', ['sr-01']);
      if (!m.length) throw new Error('No shelter matched');
      await net.submit('resident-02', 'relief', 'ReserveShelter', ['sr-01', m[0].id]);
    },
  },
  {
    phase: 'During', title: 'A coach brings them in, and payment follows',
    text: 'The shelter, not the coach company, confirms the drop-off. It then validates the arrival. Both confirmations release payment automatically.',
    async run(net) {
      await net.submit('resident-02', 'relief', 'RequestTransport', ['trip-01', j({ shelterRequestId: 'sr-01' })]);
      await net.submit('lake-coaches', 'relief', 'AcceptTrip', ['trip-01']);
      await net.submit('sports-centre', 'relief', 'ConfirmDropOff', ['trip-01']);
      await net.submit('sports-centre', 'relief', 'ConfirmArrival', ['sr-01']);
    },
  },
  {
    phase: 'During', title: 'Food arrives, but short',
    text: 'The shelter orders 400 meals and an NGO counts 380 on delivery. Stock is corrected, and the kitchen is paid for 380.',
    async run(net) {
      await net.submit('sports-centre', 'relief', 'OrderSupplies', ['ord-01', j({ disasterId: D, stockId: 'meals', quantity: 400 })]);
      await net.submit('central-kitchen', 'relief', 'DispatchOrder', ['ord-01', 'lake-coaches']);
      await net.submit('relief-corps', 'relief', 'ValidateReceipt', ['ord-01', '380']);
    },
  },
  {
    phase: 'During', title: 'Medicine without an agreement',
    text: 'Insulin is delivered, but the clinic has no agreement. The payment waits for the government, which approves it by hand. Both steps stay on the ledger.',
    async run(net) {
      await net.submit('sports-centre', 'relief', 'OrderSupplies', ['ord-02', j({ disasterId: D, stockId: 'insulin', quantity: 40 })]);
      await net.submit('valley-clinic', 'relief', 'DispatchOrder', ['ord-02', '']);
      await net.submit('relief-corps', 'relief', 'ValidateReceipt', ['ord-02', '40']);
      await net.submit('canton-zug', 'relief', 'DecideFunding', ['PAY-order-ord-02', 'released']);
    },
  },
  {
    phase: 'During', title: 'A missing person is found',
    text: 'Resident 03 is reported missing. The telecom provider places the phone in a high-risk zone, so the case becomes a rescue. Exact coordinates reach only telecom, government and NGO nodes.',
    async run(net) {
      await net.submit('resident-01', 'relief', 'ReportMissing', ['mis-01', j({ disasterId: D, residentId: 'resident-03' })]);
      await net.submit('alpnet', 'relief', 'SubmitLocation', ['mis-01'], { location: { lat: 47.1378, lon: 8.5853, salt: salt() } });
      await net.submit('alpnet', 'relief', 'LocateMissing', ['resident-03', 'mis-01', 'unteraegeri']);
      await net.submit('relief-corps', 'relief', 'StartRescue', ['resident-03', 'mis-01']);
      await net.submit('relief-corps', 'relief', 'CompleteRescue', ['resident-03', 'mis-01', 'Brought to safety by boat']);
    },
  },
  {
    phase: 'During', title: 'A rumour is checked before it spreads',
    text: 'Two social media posts come in. They stay marked unverified until a second organisation checks them. One is confirmed, one is false.',
    async run(net) {
      await net.submit('resident-01', 'relief', 'SubmitReport', ['rep-01', j({ disasterId: D, zone: 'steinhausen', message: 'The underpass at the station is flooded.', source: 'Social media' })]);
      await net.submit('resident-01', 'relief', 'SubmitReport', ['rep-02', j({ disasterId: D, zone: 'baar', message: 'Tap water in Baar is poisoned.', source: 'Social media' })]);
      await net.submit('alpnet', 'relief', 'ValidateReport', ['rep-01', 'verified']);
      await net.submit('relief-corps', 'relief', 'ValidateReport', ['rep-02', 'false']);
    },
  },
  {
    phase: 'After', title: 'Investors fund the reconstruction',
    text: 'On a separate channel, two investors buy HYGA and fund a flood barrier. Hygeia takes its 10% commission. Money leaves escrow only when the government or an NGO confirms a milestone.',
    async run(net) {
      await net.submit('hygeia-operator', 'invest', 'InitToken', []);
      await net.submit('hygeia-operator', 'invest', 'RecordPurchase', ['investor-a', '1000000']);
      await net.submit('hygeia-operator', 'invest', 'RecordPurchase', ['investor-b', '500000']);
      await net.submit('hygeia-operator', 'invest', 'CreateProject', ['barrier', j({ name: 'Mobile flood barrier', kind: 'prevention', goalTokens: 900000, beneficiary: 'barrier-builder', milestones: [{ name: 'Design approved', percent: 30 }, { name: 'Barrier installed', percent: 70 }] })]);
      await net.submit('investor-a', 'invest', 'FundProject', ['barrier', '700000']);
      await net.submit('investor-b', 'invest', 'FundProject', ['barrier', '300000']);
      await net.submit('hygeia-operator', 'invest', 'StartProject', ['barrier']);
      await net.submit('canton-zug', 'invest', 'AttestMilestone', ['barrier', '0']);
    },
  },
  {
    phase: 'After', title: 'Token holders stake, earn and vote',
    text: 'Both investors stake. Rewards come from commission already collected, so the supply stays at 720 million. Stake then gives voting power.',
    async run(net) {
      await net.submit('investor-a', 'invest', 'Stake', ['150000']);
      await net.submit('investor-b', 'invest', 'Stake', ['50000']);
      await net.submit('hygeia-operator', 'invest', 'DistributeRewards', ['20000']);
      await net.submit('investor-a', 'invest', 'ClaimRewards', []);
      await net.submit('hygeia-operator', 'invest', 'CreateProposal', ['prop-01', j({ question: 'Fund a second barrier next year?', closesAt: '2099-12-31T00:00:00.000Z' })]);
      await net.submit('investor-a', 'invest', 'Vote', ['prop-01', 'yes']);
      await net.submit('investor-b', 'invest', 'Vote', ['prop-01', 'no']);
    },
  },
];
module.exports = { STEPS, PROVIDERS, RESIDENTS, DISASTER: D, salt, fakeAhv };
