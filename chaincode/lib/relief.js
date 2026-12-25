'use strict';
const { LedgerContract, need, parse, int, text, day, ident } = require('./base');
const { requireOrg } = require('./policy');

const GOV = 'GovernmentMSP';
const IDENTITY = 'residentIdentity';   // government peers only
const MEDICAL = 'residentMedical';     // medical peers only
const LOCATION = 'rescueLocation';     // telecom, government and NGO peers
const RISK = ['low', 'elevated', 'high'];
const HOLD_HOURS = 12; // after this, a shelter may give a reserved place to someone else
const SERVICES = ['food', 'medical', 'family', 'accessible', 'pets'];

/** Swiss AHV number: 756 + 10 digits, EAN-13 check digit. */
function validAhv(v) {
  const d = String(v || '').replace(/\D/g, '');
  if (!/^756\d{10}$/.test(d)) return false;
  const sum = [...d.slice(0, 12)].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(d[12]);
}

class ReliefContract extends LedgerContract {
  constructor() { super('relief'); }

  // ---------- who may do what ----------
  authority(ctx) {
    const c = this.caller(ctx);
    need(c.msp === GOV && c.role === 'authority', 'Only a government authority can do this');
    return c;
  }

  async provider(ctx, sectors) {
    const c = this.caller(ctx);
    need(c.role === 'provider' && c.id, 'Only a registered provider can do this');
    const p = await this.must(ctx, 'provider', c.id);
    need(p.msp === c.msp, 'Provider belongs to another organisation');
    need(p.status === 'approved', `Provider ${c.id} has not been approved by the government`);
    if (sectors) need(sectors.includes(p.sector), `Only these sectors can do this: ${sectors.join(', ')}`);
    return p;
  }

  async activeResident(ctx, residentId) {
    const r = await this.must(ctx, 'resident', residentId);
    need(r.status === 'approved', `Resident ${residentId} has not been approved by the authorities`);
    return r;
  }

  /** The resident personally, or an approved provider / authority acting for someone without a phone. */
  async forResident(ctx, residentId) {
    const c = this.caller(ctx);
    if (c.role === 'resident') need(c.id === residentId, 'Residents can only act for themselves');
    else if (c.role === 'provider') await this.provider(ctx);
    else this.authority(ctx);
    return this.activeResident(ctx, residentId);
  }

  /**
   * For steps that lead to a payment: the resident, a government authority or an NGO. Shelters and carriers are
   * paid per person, so they may not create the request they are later paid for.
   */
  async forResidentUnpaid(ctx, residentId) {
    const c = this.caller(ctx);
    if (c.role === 'provider') await this.provider(ctx, ['ngo']);
    return this.forResident(ctx, residentId);
  }

  transient(ctx, field) {
    const m = ctx.stub.getTransient();
    const b = m && m.get(field);
    need(b && b.length, `Private field "${field}" must be sent as transient data`);
    return parse(Buffer.from(b).toString('utf8'), field);
  }

  // ---------- secure registration ----------
  // Personal data goes in first, in its own transaction that only a government peer executes.
  // Everyone else on the channel sees only a salted hash.
  async SubmitIdentity(ctx, residentId) {
    ident(residentId, 'residentId');
    const c = this.caller(ctx);
    need((c.role === 'resident' && c.id === residentId) || (c.msp === GOV && c.role === 'authority'), 'Not your identity record');
    const known = await this.get(ctx, 'resident', residentId);
    need(!known, 'The identity cannot be changed once registration has been submitted');
    const p = this.transient(ctx, 'identity');
    text(p.name, 'name'); day(p.birthDate, 'birthDate'); text(p.salt, 'salt', 128);
    need(p.salt.length >= 16, 'salt must be at least 16 characters');
    need(validAhv(p.ahv), 'AHV number is not valid');
    await ctx.stub.putPrivateData(IDENTITY, residentId,
      Buffer.from(JSON.stringify({ residentId, name: p.name, birthDate: p.birthDate, ahv: p.ahv.replace(/\D/g, ''), contact: p.contact || '', salt: p.salt })));
    return { residentId };
  }

  async ApplyResident(ctx, residentId, zone) {
    const c = this.caller(ctx);
    need((c.role === 'resident' && c.id === residentId) || (c.msp === GOV && c.role === 'authority'), 'Residents can only register themselves');
    const h = await ctx.stub.getPrivateDataHash(IDENTITY, residentId);
    need(h && h.length, 'Submit the identity record first');
    return this.create(ctx, 'resident', residentId, {
      id: residentId, zone: ident(zone, 'zone'), status: 'pending', shelterId: null, identityHash: Buffer.from(h).toString('hex'),
    });
  }

  async CheckIdentity(ctx, residentId) {
    this.authority(ctx);
    const b = await ctx.stub.getPrivateData(IDENTITY, residentId);
    need(b && b.length, 'No identity record');
    const me = JSON.parse(Buffer.from(b).toString('utf8'));
    const duplicates = [];
    const res = await ctx.stub.getPrivateDataByRange(IDENTITY, '', '');
    const it = res.iterator || res;
    for (let r = await it.next(); !r.done; r = await it.next()) {
      const o = JSON.parse(Buffer.from(r.value.value).toString('utf8'));
      if (o.ahv === me.ahv && o.residentId !== residentId) duplicates.push(o.residentId);
    }
    await it.close();
    return { residentId, name: me.name, birthDate: me.birthDate, ahv: me.ahv, ahvValid: validAhv(me.ahv), duplicates };
  }

  async DecideResident(ctx, residentId, decision) {
    this.authority(ctx);
    need(['approved', 'rejected'].includes(decision), 'decision must be approved or rejected');
    const r = await this.must(ctx, 'resident', residentId);
    need(r.status === 'pending', `Resident is already ${r.status}`);
    r.status = decision;
    this.event(ctx, 'ResidentDecided', { residentId, decision });
    return this.put(ctx, 'resident', residentId, r);
  }

  async SubmitMedical(ctx, residentId) {
    const c = this.caller(ctx);
    if (c.role === 'resident') need(c.id === residentId, 'Not your medical record');
    else await this.provider(ctx, ['medical']); // approved and not suspended
    const p = this.transient(ctx, 'medical');
    text(p.salt, 'salt', 128);
    await ctx.stub.putPrivateData(MEDICAL, residentId, Buffer.from(JSON.stringify({ residentId, needs: text(p.needs, 'needs', 1000), salt: p.salt })));
    return { residentId };
  }

  async ReadMedical(ctx, residentId) {
    await this.provider(ctx, ['medical']);
    const b = await ctx.stub.getPrivateData(MEDICAL, residentId);
    if (!b || !b.length) return { residentId, needs: null };
    const { needs } = JSON.parse(Buffer.from(b).toString('utf8'));
    return { residentId, needs };
  }

  // Right to erasure: the private copy is purged from peers, the pseudonymous history stays.
  async EraseIdentity(ctx, residentId) {
    const c = this.caller(ctx);
    need((c.role === 'resident' && c.id === residentId) || (c.msp === GOV && c.role === 'authority'), 'Not your identity record');
    await ctx.stub.purgePrivateData(IDENTITY, residentId);
    return { residentId, erased: IDENTITY };
  }

  async EraseMedical(ctx, residentId) {
    const c = this.caller(ctx);
    need(c.role === 'resident' && c.id === residentId, 'Only the resident can erase this');
    await ctx.stub.purgePrivateData(MEDICAL, residentId);
    return { residentId, erased: MEDICAL };
  }

  async ApplyProvider(ctx, providerId, json) {
    const c = this.caller(ctx);
    need(c.role === 'provider' && c.id === providerId, 'Providers can only register themselves');
    need(c.sector && !['government', 'hygeia'].includes(c.sector), 'This organisation cannot register providers');
    const p = parse(json, 'provider');
    const doc = { id: providerId, name: text(p.name, 'name', 100), msp: c.msp, sector: c.sector, zone: ident(p.zone, 'zone'), status: 'pending' };
    if (c.sector === 'shelter') {
      const services = p.services || [];
      need(Array.isArray(services) && services.every((s) => SERVICES.includes(s)), `services must be from: ${SERVICES.join(', ')}`);
      Object.assign(doc, { beds: int(p.beds, 'beds'), occupied: 0, reserved: 0, services });
    }
    if (c.sector === 'medical') Object.assign(doc, { staff: int(p.staff, 'staff', 0), deployed: 0 });
    if (c.sector === 'transport') Object.assign(doc, { seats: int(p.seats, 'seats'), inUse: 0, vehicle: text(p.vehicle, 'vehicle', 60), covers: (p.covers || [doc.zone]).map((z) => ident(z, 'zone')) });
    return this.create(ctx, 'provider', providerId, doc);
  }

  async DecideProvider(ctx, providerId, decision) {
    this.authority(ctx);
    need(['approved', 'rejected', 'suspended'].includes(decision), 'decision must be approved, rejected or suspended');
    const p = await this.must(ctx, 'provider', providerId);
    p.status = decision;
    this.event(ctx, 'ProviderDecided', { providerId, decision });
    return this.put(ctx, 'provider', providerId, p);
  }

  // ---------- disaster and communications ----------
  async DeclareDisaster(ctx, disasterId, json) {
    this.authority(ctx);
    ident(disasterId, 'disasterId');
    const d = parse(json, 'disaster');
    need(d.zones && Object.keys(d.zones).length, 'At least one zone is required');
    for (const [z, r] of Object.entries(d.zones)) { ident(z, 'zone'); need(RISK.includes(r), `risk must be from: ${RISK.join(', ')}`); }
    const budgetKey = this.key(ctx, 'budget', disasterId);
    await this.create(ctx, 'budget', disasterId, { disasterId, total: int(d.budgetRappen, 'budgetRappen', 0), committed: 0 });
    await requireOrg(ctx, budgetKey, GOV);
    this.event(ctx, 'DisasterDeclared', { disasterId });
    return this.create(ctx, 'disaster', disasterId, { id: disasterId, name: text(d.name, 'name', 100), kind: text(d.kind, 'kind', 40), zones: d.zones, status: 'active' });
  }

  async SetZoneRisk(ctx, disasterId, zone, risk) {
    this.authority(ctx);
    need(RISK.includes(risk), `risk must be from: ${RISK.join(', ')}`);
    const d = await this.activeDisaster(ctx, disasterId);
    d.zones[ident(zone, 'zone')] = risk;
    return this.put(ctx, 'disaster', disasterId, d);
  }

  async CloseDisaster(ctx, disasterId) {
    this.authority(ctx);
    const d = await this.activeDisaster(ctx, disasterId);
    d.status = 'closed';
    return this.put(ctx, 'disaster', disasterId, d);
  }

  async activeDisaster(ctx, id) {
    const d = await this.must(ctx, 'disaster', id);
    need(d.status === 'active', `Disaster ${id} is ${d.status}`);
    return d;
  }

  async PublishAlert(ctx, alertId, json) {
    const c = this.caller(ctx);
    if (c.msp === GOV) this.authority(ctx); else await this.provider(ctx, ['telecom']);
    const a = parse(json, 'alert');
    await this.activeDisaster(ctx, a.disasterId);
    this.event(ctx, 'Alert', { alertId });
    return this.create(ctx, 'alert', ident(alertId), {
      id: alertId, disasterId: a.disasterId, zone: a.zone ? ident(a.zone, 'zone') : null, message: text(a.message, 'message', 500),
      source: text(a.source, 'source', 100), status: 'verified', by: c.id,
    });
  }

  /** Social-media information enters as unverified and is never shown as fact until a second party checks it. */
  async SubmitReport(ctx, reportId, json) {
    const c = this.caller(ctx);
    if (c.role === 'resident') await this.activeResident(ctx, c.id);
    else if (c.role === 'provider') await this.provider(ctx);
    else this.authority(ctx);
    const a = parse(json, 'report');
    await this.activeDisaster(ctx, a.disasterId);
    return this.create(ctx, 'alert', ident(reportId), {
      id: reportId, disasterId: a.disasterId, zone: a.zone ? ident(a.zone, 'zone') : null, message: text(a.message, 'message', 500),
      source: text(a.source, 'source', 100), status: 'unverified', by: c.id,
    });
  }

  async ValidateReport(ctx, reportId, verdict) {
    const c = this.caller(ctx);
    if (c.msp === GOV) this.authority(ctx); else await this.provider(ctx, ['telecom', 'ngo']);
    need(['verified', 'false'].includes(verdict), 'verdict must be verified or false');
    const a = await this.must(ctx, 'alert', reportId);
    need(a.status === 'unverified', `Report is already ${a.status}`);
    need(a.by !== c.id, 'A report cannot be validated by whoever submitted it');
    a.status = verdict; a.validatedBy = c.id;
    this.event(ctx, 'ReportValidated', { reportId, verdict });
    return this.put(ctx, 'alert', reportId, a);
  }

  // ---------- money: agreements and automatic disbursement ----------
  async CreateAgreement(ctx, disasterId, providerId, json) {
    this.authority(ctx);
    await this.activeDisaster(ctx, disasterId);
    const p = await this.must(ctx, 'provider', providerId);
    need(p.status === 'approved', 'Provider is not approved');
    const a = parse(json, 'agreement');
    const cap = int(a.capRappen, 'capRappen');
    await this.commit(ctx, disasterId, cap);
    const id = [disasterId, providerId];
    const doc = await this.create(ctx, 'agreement', id, {
      id: id.join('/'), disasterId, providerId, cap, spent: 0, perPerson: int(a.perPersonRappen || 0, 'perPersonRappen', 0), status: 'active',
    });
    await requireOrg(ctx, this.key(ctx, 'agreement', id), GOV);
    return doc;
  }

  async commit(ctx, disasterId, amount) {
    const b = await this.must(ctx, 'budget', disasterId);
    need(b.committed + amount <= b.total, 'This would exceed the disaster budget');
    b.committed += amount;
    await this.put(ctx, 'budget', disasterId, b);
  }

  /**
   * Called when a service has been validated by its designated validator. Pays under the agreement
   * if one exists with room left; otherwise queues a funding request for a manual decision.
   */
  async settle(ctx, { kind, id, disasterId, providerId, amount, reason }) {
    if (amount <= 0) return null;
    // The kind keeps ids apart: an order and a shelter request may share an id without blocking each other's payment.
    const ref = `PAY-${kind}-${id}`;
    const p = await this.must(ctx, 'provider', providerId);
    if (p.status !== 'approved') {
      return this.create(ctx, 'payment', ref, { id: ref, disasterId, providerId, amount, reason, status: 'awaiting approval', basis: `provider is ${p.status}` });
    }
    const a = await this.get(ctx, 'agreement', [disasterId, providerId]);
    if (a && a.status === 'active' && a.spent + amount <= a.cap) {
      a.spent += amount;
      await this.put(ctx, 'agreement', [disasterId, providerId], a);
      return this.create(ctx, 'payment', ref, { id: ref, disasterId, providerId, amount, reason, status: 'released', basis: 'smart contract' });
    }
    return this.create(ctx, 'payment', ref, {
      id: ref, disasterId, providerId, amount, reason, status: 'awaiting approval', basis: a ? 'agreement limit reached' : 'no agreement in place',
    });
  }

  rate(a, people) { return a ? a.perPerson * people : 0; }

  async RequestFunding(ctx, requestId, json) {
    const p = await this.provider(ctx);
    need(!/^pay-/i.test(requestId), 'Ids starting with PAY- are reserved for automatic payments');
    const r = parse(json, 'request');
    await this.activeDisaster(ctx, r.disasterId);
    return this.create(ctx, 'payment', ident(requestId), {
      id: requestId, disasterId: r.disasterId, providerId: p.id, amount: int(r.amountRappen, 'amountRappen'),
      reason: text(r.reason, 'reason'), status: 'awaiting approval', basis: 'no agreement in place',
    });
  }

  async DecideFunding(ctx, paymentId, decision) {
    const c = this.authority(ctx);
    need(['released', 'refused'].includes(decision), 'decision must be released or refused');
    const p = await this.must(ctx, 'payment', paymentId);
    need(p.status === 'awaiting approval', `Payment is already ${p.status}`);
    if (decision === 'released') await this.commit(ctx, p.disasterId, p.amount);
    p.status = decision; p.decidedBy = c.id;
    this.event(ctx, 'FundingDecided', { paymentId, decision });
    return this.put(ctx, 'payment', paymentId, p);
  }

  // ---------- shelter ----------
  async UpdateShelter(ctx, json) {
    const p = await this.provider(ctx, ['shelter']);
    const u = parse(json, 'shelter');
    if (u.beds !== undefined) { p.beds = int(u.beds, 'beds'); need(p.beds >= p.occupied + p.reserved, 'More people are already placed than that'); }
    if (u.services) { need(u.services.every((s) => SERVICES.includes(s)), 'Unknown service'); p.services = u.services; }
    return this.put(ctx, 'provider', p.id, p);
  }

  async RequestShelter(ctx, requestId, json) {
    const r = parse(json, 'request');
    const res = await this.forResidentUnpaid(ctx, r.residentId);
    need(!res.shelterId, 'Resident is already in a shelter');
    need(!res.shelterRequestId, `Resident already has an open request (${res.shelterRequestId}). Cancel it first`);
    await this.activeDisaster(ctx, r.disasterId);
    const needs = r.needs || [];
    need(needs.every((s) => SERVICES.includes(s)), `needs must be from: ${SERVICES.join(', ')}`);
    const doc = await this.create(ctx, 'shelterRequest', ident(requestId), {
      id: requestId, disasterId: r.disasterId, residentId: r.residentId, zone: ident(r.zone, 'zone'),
      people: int(r.people, 'people', 1, 50), needs, status: 'open', shelterId: null, requestedBy: this.caller(ctx).id, tripId: null,
    });
    res.shelterRequestId = requestId;
    await this.put(ctx, 'resident', res.id, res);
    return doc;
  }

  /** Read-only. Safe zones only, all needs met, same zone first, then the most free beds. */
  async MatchShelters(ctx, requestId) {
    const r = await this.must(ctx, 'shelterRequest', requestId);
    const d = await this.must(ctx, 'disaster', r.disasterId);
    return (await this.list(ctx, 'provider'))
      .filter((p) => p.sector === 'shelter' && p.status === 'approved' && d.zones[p.zone] !== 'high')
      .map((p) => ({ id: p.id, name: p.name, zone: p.zone, free: p.beds - p.occupied - p.reserved, sameZone: p.zone === r.zone, meets: r.needs.every((n) => p.services.includes(n)) }))
      .filter((p) => p.free >= r.people && p.meets)
      .sort((a, b) => (b.sameZone - a.sameZone) || (b.free - a.free) || (a.id < b.id ? -1 : 1));
  }

  async ReserveShelter(ctx, requestId, shelterId) {
    const r = await this.must(ctx, 'shelterRequest', requestId);
    await this.forResidentUnpaid(ctx, r.residentId);
    need(r.status === 'open', `Request is already ${r.status}`);
    const d = await this.activeDisaster(ctx, r.disasterId);
    const s = await this.must(ctx, 'provider', shelterId);
    need(s.sector === 'shelter' && s.status === 'approved', 'Not an approved shelter');
    need(d.zones[s.zone] !== 'high', 'That shelter is in a high-risk zone');
    need(r.needs.every((n) => s.services.includes(n)), 'That shelter does not meet all the needs');
    need(s.beds - s.occupied - s.reserved >= r.people, 'Not enough free beds');
    s.reserved += r.people;
    r.status = 'reserved'; r.shelterId = shelterId;
    r.heldUntil = new Date(Date.parse(this.now(ctx)) + HOLD_HOURS * 3600000).toISOString();
    await this.put(ctx, 'provider', shelterId, s);
    return this.put(ctx, 'shelterRequest', requestId, r);
  }

  /** The resident side can cancel at any time. The shelter can release a place only once the holding time has passed. */
  async CancelShelter(ctx, requestId) {
    const r = await this.must(ctx, 'shelterRequest', requestId);
    need(['open', 'reserved'].includes(r.status), `Request is already ${r.status}`);
    const c = this.caller(ctx);
    if (c.role === 'provider' && c.id === r.shelterId) {
      await this.provider(ctx, ['shelter']);
      need(r.heldUntil <= this.now(ctx), `The place is held until ${r.heldUntil}`);
      r.status = 'not used';
    } else {
      await this.forResidentUnpaid(ctx, r.residentId);
      r.status = 'cancelled';
    }
    if (r.shelterId) {
      const s = await this.must(ctx, 'provider', r.shelterId);
      s.reserved -= r.people;
      await this.put(ctx, 'provider', s.id, s);
    }
    const res = await this.must(ctx, 'resident', r.residentId);
    res.shelterRequestId = null;
    await this.put(ctx, 'resident', res.id, res);
    return this.put(ctx, 'shelterRequest', requestId, r);
  }

  /** The shelter validates that the resident has actually joined. This is what releases its payment. */
  async ConfirmArrival(ctx, requestId) {
    const s = await this.provider(ctx, ['shelter']);
    const r = await this.must(ctx, 'shelterRequest', requestId);
    need(r.shelterId === s.id, 'Reserved at another shelter');
    need(r.status === 'reserved', `Request is ${r.status}`);
    const res = await this.must(ctx, 'resident', r.residentId);
    need(!res.shelterId, 'Resident is already in a shelter');
    s.reserved -= r.people; s.occupied += r.people;
    r.status = 'arrived'; res.shelterId = s.id;
    await this.put(ctx, 'provider', s.id, s);
    await this.put(ctx, 'resident', r.residentId, res);
    const a = await this.get(ctx, 'agreement', [r.disasterId, s.id]);
    await this.settle(ctx, { kind: 'shelter', id: requestId, disasterId: r.disasterId, providerId: s.id, amount: this.rate(a, r.people), reason: `Shelter for ${r.people} (${requestId})` });
    // A person who turns up safe closes any open missing-person case.
    for (const m of await this.list(ctx, 'missing', [r.residentId])) {
      if (m.status !== 'safe') { m.status = 'safe'; m.resolution = `Checked in at ${s.id}`; await this.put(ctx, 'missing', [r.residentId, m.id], m); }
    }
    this.event(ctx, 'ArrivalConfirmed', { requestId, shelterId: s.id });
    return this.put(ctx, 'shelterRequest', requestId, r);
  }

  async CheckOut(ctx, requestId) {
    const s = await this.provider(ctx, ['shelter']);
    const r = await this.must(ctx, 'shelterRequest', requestId);
    need(r.shelterId === s.id && r.status === 'arrived', 'Not currently at this shelter');
    const res = await this.must(ctx, 'resident', r.residentId);
    s.occupied -= r.people; r.status = 'left'; res.shelterId = null; res.shelterRequestId = null;
    await this.put(ctx, 'provider', s.id, s);
    await this.put(ctx, 'resident', r.residentId, res);
    return this.put(ctx, 'shelterRequest', requestId, r);
  }

  // ---------- food and medical supplies ----------
  async PublishStock(ctx, stockId, json) {
    const p = await this.provider(ctx, ['food', 'medical']);
    const s = parse(json, 'stock');
    const doc = {
      id: stockId, providerId: p.id, sector: p.sector, item: text(s.item, 'item', 80), unit: text(s.unit, 'unit', 20),
      onHand: int(s.quantity, 'quantity'), reserved: 0, unitPrice: int(s.unitPriceRappen, 'unitPriceRappen', 0), zone: p.zone,
    };
    if (p.sector === 'medical') Object.assign(doc, { lot: text(s.lot, 'lot', 40), expires: day(s.expires, 'expires') });
    return this.create(ctx, 'stock', ident(stockId), doc);
  }

  /**
   * An order only reads the stock record. It is reserved at dispatch, by the one supplier that owns it.
   * If orders changed the stock themselves, sites ordering at the same moment would invalidate each other.
   */
  async OrderSupplies(ctx, orderId, json) {
    const to = await this.provider(ctx, ['shelter', 'ngo', 'medical']);
    const o = parse(json, 'order');
    await this.activeDisaster(ctx, o.disasterId);
    const s = await this.must(ctx, 'stock', o.stockId);
    need(s.providerId !== to.id, 'You cannot order from yourself');
    if (s.expires) need(s.expires >= this.now(ctx).slice(0, 10), `Lot ${s.lot} has expired`);
    const qty = int(o.quantity, 'quantity');
    need(s.onHand - s.reserved >= qty, `Only ${s.onHand - s.reserved} ${s.unit} available`);
    return this.create(ctx, 'order', ident(orderId), {
      id: orderId, disasterId: o.disasterId, stockId: s.id, item: s.item, unit: s.unit, lot: s.lot || null, quantity: qty,
      unitPrice: s.unitPrice, supplierId: s.providerId, deliverTo: to.id, carrierId: null, received: null, status: 'ordered',
    });
  }

  async DispatchOrder(ctx, orderId, carrierId) {
    const p = await this.provider(ctx, ['food', 'medical']);
    const o = await this.must(ctx, 'order', orderId);
    need(o.supplierId === p.id, 'Not your order');
    need(o.status === 'ordered', `Order is ${o.status}`);
    if (carrierId) {
      const t = await this.must(ctx, 'provider', carrierId);
      need(t.sector === 'transport' && t.status === 'approved', 'Not an approved carrier');
      o.carrierId = carrierId;
    }
    const s = await this.must(ctx, 'stock', o.stockId);
    need(s.onHand - s.reserved >= o.quantity, `Only ${s.onHand - s.reserved} ${s.unit} left`);
    s.reserved += o.quantity;
    await this.put(ctx, 'stock', s.id, s);
    o.status = 'in transit';
    return this.put(ctx, 'order', orderId, o);
  }

  /** Receipt is validated by an NGO or by the receiving site, never by the supplier that gets paid. */
  async ValidateReceipt(ctx, orderId, received) {
    const v = await this.provider(ctx, ['ngo', 'shelter', 'medical']);
    const o = await this.must(ctx, 'order', orderId);
    need(v.id !== o.supplierId, 'A supplier cannot validate its own delivery');
    need(v.sector === 'ngo' || v.id === o.deliverTo, 'Only an NGO or the receiving site can validate this');
    need(o.status === 'in transit', `Order is ${o.status}`);
    const n = int(received, 'received', 0, o.quantity);
    const s = await this.must(ctx, 'stock', o.stockId);
    s.reserved -= o.quantity; s.onHand -= o.quantity;
    o.received = n; o.shortfall = o.quantity - n; o.validatedBy = v.id; o.status = 'delivered';
    await this.put(ctx, 'stock', s.id, s);
    await this.settle(ctx, { kind: 'order', id: orderId, disasterId: o.disasterId, providerId: o.supplierId, amount: n * o.unitPrice, reason: `${n} ${o.unit} ${o.item} (${orderId})` });
    this.event(ctx, 'ReceiptValidated', { orderId, received: n });
    return this.put(ctx, 'order', orderId, o);
  }

  // ---------- medical care ----------
  async RequestCare(ctx, careId, json) {
    const r = parse(json, 'request');
    await this.forResident(ctx, r.residentId);
    await this.activeDisaster(ctx, r.disasterId);
    need(['routine', 'urgent', 'critical'].includes(r.urgency), 'urgency must be routine, urgent or critical');
    return this.create(ctx, 'care', ident(careId), {
      id: careId, disasterId: r.disasterId, residentId: r.residentId, zone: ident(r.zone, 'zone'), urgency: r.urgency, status: 'open', providerId: null, staff: 0,
    });
  }

  async DeployStaff(ctx, careId, staff) {
    const p = await this.provider(ctx, ['medical']);
    const c = await this.must(ctx, 'care', careId);
    need(c.status === 'open', `Request is ${c.status}`);
    const n = int(staff, 'staff');
    need(p.staff - p.deployed >= n, `Only ${p.staff - p.deployed} staff available`);
    p.deployed += n;
    Object.assign(c, { status: 'deployed', providerId: p.id, staff: n });
    await this.put(ctx, 'provider', p.id, p);
    return this.put(ctx, 'care', careId, c);
  }

  async CompleteCare(ctx, careId) {
    const p = await this.provider(ctx, ['medical']);
    const c = await this.must(ctx, 'care', careId);
    need(c.providerId === p.id && c.status === 'deployed', 'Not your open deployment');
    p.deployed -= c.staff; c.status = 'treated';
    await this.put(ctx, 'provider', p.id, p);
    return this.put(ctx, 'care', careId, c);
  }

  // ---------- transport ----------
  async RequestTransport(ctx, tripId, json) {
    const t = parse(json, 'trip');
    const r = await this.must(ctx, 'shelterRequest', t.shelterRequestId);
    await this.forResidentUnpaid(ctx, r.residentId);
    need(r.status === 'reserved', 'A shelter place must be reserved first');
    need(!r.tripId, `Transport was already requested (${r.tripId})`);
    r.tripId = tripId;
    await this.put(ctx, 'shelterRequest', r.id, r);
    return this.create(ctx, 'trip', ident(tripId), {
      id: tripId, disasterId: r.disasterId, shelterRequestId: r.id, from: r.zone, shelterId: r.shelterId, people: r.people, carrierId: null, status: 'open',
    });
  }

  async AcceptTrip(ctx, tripId) {
    const p = await this.provider(ctx, ['transport']);
    const t = await this.must(ctx, 'trip', tripId);
    need(t.status === 'open', `Trip is ${t.status}`);
    const r = await this.must(ctx, 'shelterRequest', t.shelterRequestId);
    need(r.status === 'reserved', `The shelter request is ${r.status}`);
    need(p.covers.includes(t.from), `You do not cover ${t.from}`);
    need(p.seats - p.inUse >= t.people, 'Not enough free seats');
    p.inUse += t.people; t.carrierId = p.id; t.status = 'under way';
    await this.put(ctx, 'provider', p.id, p);
    return this.put(ctx, 'trip', tripId, t);
  }

  /** The receiving shelter confirms the drop-off, so a carrier cannot bill for trips that never arrived. */
  async ConfirmDropOff(ctx, tripId) {
    const s = await this.provider(ctx, ['shelter']);
    const t = await this.must(ctx, 'trip', tripId);
    need(t.shelterId === s.id, 'That trip goes to another shelter');
    need(t.status === 'under way', `Trip is ${t.status}`);
    const p = await this.must(ctx, 'provider', t.carrierId);
    p.inUse -= t.people; t.status = 'completed';
    await this.put(ctx, 'provider', p.id, p);
    const a = await this.get(ctx, 'agreement', [t.disasterId, p.id]);
    await this.settle(ctx, { kind: 'trip', id: tripId, disasterId: t.disasterId, providerId: p.id, amount: this.rate(a, t.people), reason: `Transport of ${t.people} (${tripId})` });
    return this.put(ctx, 'trip', tripId, t);
  }

  // ---------- missing persons ----------
  async ReportMissing(ctx, caseId, json) {
    const m = parse(json, 'case');
    const c = this.caller(ctx);
    if (c.role === 'resident') await this.activeResident(ctx, c.id);
    else if (c.role === 'provider') await this.provider(ctx);
    else this.authority(ctx);
    await this.activeDisaster(ctx, m.disasterId);
    const r = await this.must(ctx, 'resident', m.residentId);
    const doc = { id: ident(caseId), disasterId: m.disasterId, residentId: m.residentId, zone: null, status: 'searching', rescuerId: null, resolution: null };
    if (r.shelterId) { doc.status = 'safe'; doc.resolution = `Registered at ${r.shelterId}`; }
    this.event(ctx, 'MissingReported', { caseId });
    return this.create(ctx, 'missing', [m.residentId, caseId], doc);
  }

  /** Exact coordinates go only to rescue organisations. Runs on their peers alone. */
  async SubmitLocation(ctx, caseId) {
    await this.provider(ctx, ['telecom']);
    const p = this.transient(ctx, 'location');
    need(Number.isFinite(p.lat) && Number.isFinite(p.lon), 'lat and lon are required');
    text(p.salt, 'salt', 128);
    await ctx.stub.putPrivateData(LOCATION, caseId, Buffer.from(JSON.stringify({ caseId, lat: p.lat, lon: p.lon, salt: p.salt })));
    return { caseId };
  }

  async ReadLocation(ctx, caseId) {
    const c = this.caller(ctx);
    if (c.msp === GOV) this.authority(ctx); else await this.provider(ctx, ['telecom', 'ngo']);
    const b = await ctx.stub.getPrivateData(LOCATION, caseId);
    need(b && b.length, 'No location recorded');
    const { lat, lon } = JSON.parse(Buffer.from(b).toString('utf8'));
    return { caseId, lat, lon };
  }

  /** Everyone sees the zone. A high-risk zone turns the case into a rescue request automatically. */
  async LocateMissing(ctx, residentId, caseId, zone) {
    await this.provider(ctx, ['telecom']);
    const m = await this.must(ctx, 'missing', [residentId, caseId]);
    need(m.status === 'searching', `Case is ${m.status}`);
    const d = await this.activeDisaster(ctx, m.disasterId);
    const r = await this.must(ctx, 'resident', residentId);
    m.zone = ident(zone, 'zone');
    if (r.shelterId) { m.status = 'safe'; m.resolution = `Registered at ${r.shelterId}`; }
    else m.status = d.zones[zone] === 'high' ? 'rescue needed' : 'located';
    this.event(ctx, 'MissingLocated', { caseId, status: m.status });
    return this.put(ctx, 'missing', [residentId, caseId], m);
  }

  async StartRescue(ctx, residentId, caseId) {
    const p = await this.provider(ctx, ['ngo']);
    const m = await this.must(ctx, 'missing', [residentId, caseId]);
    need(['rescue needed', 'located'].includes(m.status), `Case is ${m.status}`);
    m.status = 'rescue under way'; m.rescuerId = p.id;
    return this.put(ctx, 'missing', [residentId, caseId], m);
  }

  async CompleteRescue(ctx, residentId, caseId, resolution) {
    const p = await this.provider(ctx, ['ngo']);
    const m = await this.must(ctx, 'missing', [residentId, caseId]);
    need(m.rescuerId === p.id && m.status === 'rescue under way', 'Not your open rescue');
    m.status = 'safe'; m.resolution = text(resolution, 'resolution');
    return this.put(ctx, 'missing', [residentId, caseId], m);
  }

  // ---------- reading ----------
  async Snapshot(ctx) {
    const out = {};
    for (const t of ['disaster', 'budget', 'resident', 'provider', 'agreement', 'payment', 'alert', 'shelterRequest', 'stock', 'order', 'care', 'trip', 'missing']) out[t] = await this.list(ctx, t);
    return out;
  }

  async Read(ctx, type, id) { return this.must(ctx, type, id.split('/')); }
  async History(ctx, type, id) { return this.historyOf(ctx, type, id.split('/')); }
}

module.exports = ReliefContract;
module.exports.validAhv = validAhv;
