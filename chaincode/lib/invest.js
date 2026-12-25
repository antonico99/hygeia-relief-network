'use strict';
const { LedgerContract, need, parse, int, text, ident } = require('./base');

// Figures from the business plan: 720,000,000 HYGA, USD 0.10 each, 10% commission in HYGA on every transaction.
// Amounts are stored in hundredths of a token so the arithmetic is always exact.
const UNIT = 100;
const SUPPLY = 720000000 * UNIT;
const FEE_PERCENT = 10;
const PRICE_USD_CENTS = 10;
const SCALE = 1000000; // precision of the reward index
const fee = (n) => Math.floor((n * FEE_PERCENT) / 100);

class InvestContract extends LedgerContract {
  constructor() { super('invest'); }

  operator(ctx) {
    const c = this.caller(ctx);
    need(c.msp === 'HygeiaMSP' && c.role === 'operator', 'Only the Hygeia operator can do this');
    return c;
  }

  investor(ctx) {
    const c = this.caller(ctx);
    need(c.msp === 'HygeiaMSP' && c.role === 'investor' && c.id, 'Only an investor can do this');
    return c.id;
  }

  async wallet(ctx, id) { return (await this.get(ctx, 'wallet', id)) || { id, balance: 0, staked: 0, rewardIndex: 0, rewards: 0, lockedUntil: null }; }

  async takeFee(ctx, amount) {
    // One row per transaction instead of one busy counter, so parallel trades do not collide.
    if (amount > 0) await this.create(ctx, 'fee', ctx.stub.getTxID(), { id: ctx.stub.getTxID(), amount });
  }

  async InitToken(ctx) {
    this.operator(ctx);
    await this.create(ctx, 'pool', 'sale', { id: 'sale', remaining: SUPPLY });
    await this.create(ctx, 'pool', 'staking', { id: 'staking', staked: 0, index: 0, claimed: 0, paidIn: 0 });
    return { supply: SUPPLY / UNIT };
  }

  /** Called by the payment gateway once money has cleared. The 10% commission is taken in HYGA. */
  async RecordPurchase(ctx, walletId, tokens) {
    this.operator(ctx);
    const n = int(tokens, 'tokens') * UNIT;
    const sale = await this.must(ctx, 'pool', 'sale');
    need(sale.remaining >= n, 'Not enough tokens left in the sale');
    const w = await this.wallet(ctx, ident(walletId, 'walletId'));
    const f = fee(n);
    sale.remaining -= n; w.balance += n - f;
    await this.put(ctx, 'pool', 'sale', sale);
    await this.put(ctx, 'wallet', walletId, w);
    await this.takeFee(ctx, f);
    return { walletId, received: (n - f) / UNIT, commission: f / UNIT, paidUsd: (n / UNIT) * PRICE_USD_CENTS / 100 };
  }

  async Transfer(ctx, to, tokens) {
    const from = this.investor(ctx);
    need(from !== ident(to, 'recipient'), 'Choose another recipient');
    const n = int(tokens, 'tokens') * UNIT;
    const a = await this.wallet(ctx, from);
    need(a.balance >= n, 'Not enough HYGA');
    const b = await this.wallet(ctx, to);
    const f = fee(n);
    a.balance -= n; b.balance += n - f;
    await this.put(ctx, 'wallet', from, a);
    await this.put(ctx, 'wallet', to, b);
    await this.takeFee(ctx, f);
    return { from, to, received: (n - f) / UNIT, commission: f / UNIT };
  }

  // ---------- projects ----------
  async CreateProject(ctx, projectId, json) {
    this.operator(ctx);
    const p = parse(json, 'project');
    const milestones = (p.milestones || []).map((m) => ({ name: text(m.name, 'milestone name', 100), percent: int(m.percent, 'percent', 1, 100), attestedBy: null }));
    need(milestones.reduce((s, m) => s + m.percent, 0) === 100, 'Milestone percentages must add up to 100');
    return this.create(ctx, 'project', ident(projectId), {
      id: projectId, name: text(p.name, 'name', 100), kind: text(p.kind, 'kind', 40), goal: int(p.goalTokens, 'goalTokens') * UNIT,
      raised: 0, released: 0, beneficiary: ident(p.beneficiary, 'beneficiary'), milestones, status: 'funding',
    });
  }

  async FundProject(ctx, projectId, tokens) {
    const id = this.investor(ctx);
    const n = int(tokens, 'tokens') * UNIT;
    const p = await this.must(ctx, 'project', projectId);
    need(p.status === 'funding', `Project is ${p.status}`);
    const w = await this.wallet(ctx, id);
    need(w.balance >= n, 'Not enough HYGA');
    const f = fee(n);
    const net = n - f;
    need(p.raised + net <= p.goal, `Only ${Math.floor((p.goal - p.raised) / UNIT)} HYGA still needed after commission`);
    w.balance -= n; p.raised += net;
    if (p.raised >= p.goal) p.status = 'funded';
    const s = (await this.get(ctx, 'share', [projectId, id])) || { projectId, walletId: id, amount: 0 };
    s.amount += net;
    await this.put(ctx, 'wallet', id, w);
    await this.put(ctx, 'project', projectId, p);
    await this.put(ctx, 'share', [projectId, id], s);
    await this.takeFee(ctx, f);
    return { projectId, invested: net / UNIT, commission: f / UNIT };
  }

  async StartProject(ctx, projectId) {
    this.operator(ctx);
    const p = await this.must(ctx, 'project', projectId);
    need(p.status === 'funded' || p.status === 'funding', `Project is ${p.status}`);
    need(p.raised > 0, 'Nothing has been raised yet');
    p.status = 'running';
    return this.put(ctx, 'project', projectId, p);
  }

  /** Money leaves escrow only when the government or an NGO confirms the work, never on Hygeia's word alone. */
  async AttestMilestone(ctx, projectId, index) {
    const c = this.caller(ctx);
    need((c.msp === 'GovernmentMSP' && c.role === 'authority') || (c.msp === 'NgoMSP' && c.role === 'provider'), 'Only the government or an NGO can confirm a milestone');
    const p = await this.must(ctx, 'project', projectId);
    need(p.status === 'running', `Project is ${p.status}`);
    const i = int(index, 'milestone', 0, p.milestones.length - 1);
    const m = p.milestones[i];
    need(!m.attestedBy, 'Milestone is already confirmed');
    need(p.milestones.slice(0, i).every((x) => x.attestedBy), 'Confirm the earlier milestones first');
    m.attestedBy = c.id;
    const last = i === p.milestones.length - 1;
    const amount = last ? p.raised - p.released : Math.floor((p.raised * m.percent) / 100);
    p.released += amount;
    if (last) p.status = 'completed';
    const b = await this.wallet(ctx, p.beneficiary);
    b.balance += amount;
    await this.put(ctx, 'wallet', p.beneficiary, b);
    return this.put(ctx, 'project', projectId, p);
  }

  async CancelProject(ctx, projectId) {
    this.operator(ctx);
    const p = await this.must(ctx, 'project', projectId);
    need(p.status === 'funding' || p.status === 'funded', `Project is ${p.status}`);
    p.status = 'cancelled';
    return this.put(ctx, 'project', projectId, p);
  }

  async ClaimRefund(ctx, projectId) {
    const id = this.investor(ctx);
    const p = await this.must(ctx, 'project', projectId);
    need(p.status === 'cancelled', 'Project was not cancelled');
    const s = await this.must(ctx, 'share', [projectId, id]);
    need(s.amount > 0, 'Already refunded');
    const w = await this.wallet(ctx, id);
    w.balance += s.amount; p.raised -= s.amount;
    const refunded = s.amount / UNIT;
    s.amount = 0;
    await this.put(ctx, 'wallet', id, w);
    await this.put(ctx, 'project', projectId, p);
    await this.put(ctx, 'share', [projectId, id], s);
    return { projectId, refunded };
  }

  // ---------- staking ----------
  accrue(w, pool) {
    w.rewards += Math.floor((w.staked / UNIT) * (pool.index - w.rewardIndex) / SCALE);
    w.rewardIndex = pool.index;
  }

  async Stake(ctx, tokens) {
    const id = this.investor(ctx);
    const n = int(tokens, 'tokens') * UNIT;
    const w = await this.wallet(ctx, id);
    need(w.balance >= n, 'Not enough HYGA');
    const pool = await this.must(ctx, 'pool', 'staking');
    this.accrue(w, pool);
    w.balance -= n; w.staked += n; pool.staked += n;
    await this.put(ctx, 'pool', 'staking', pool);
    await this.put(ctx, 'wallet', id, w);
    return { staked: w.staked / UNIT };
  }

  async Unstake(ctx, tokens) {
    const id = this.investor(ctx);
    const n = int(tokens, 'tokens') * UNIT;
    const w = await this.wallet(ctx, id);
    need(w.staked >= n, 'Not that much staked');
    need(!w.lockedUntil || w.lockedUntil <= this.now(ctx), `Stake is locked until ${w.lockedUntil} because it was used to vote`);
    const pool = await this.must(ctx, 'pool', 'staking');
    this.accrue(w, pool);
    w.staked -= n; w.balance += n; pool.staked -= n;
    await this.put(ctx, 'pool', 'staking', pool);
    await this.put(ctx, 'wallet', id, w);
    return { staked: w.staked / UNIT };
  }

  /** Rewards come out of commission already earned. No new tokens are minted, so supply stays constant. */
  async DistributeRewards(ctx, tokens) {
    this.operator(ctx);
    const n = int(tokens, 'tokens') * UNIT;
    const pool = await this.must(ctx, 'pool', 'staking');
    need(pool.staked > 0, 'Nobody is staking');
    const earned = (await this.list(ctx, 'fee')).reduce((s, f) => s + f.amount, 0);
    need(earned - pool.paidIn >= n, 'Not enough commission has been collected');
    pool.paidIn += n;
    pool.index += Math.floor((n * SCALE) / (pool.staked / UNIT));
    return this.put(ctx, 'pool', 'staking', pool);
  }

  async ClaimRewards(ctx) {
    const id = this.investor(ctx);
    const w = await this.wallet(ctx, id);
    const pool = await this.must(ctx, 'pool', 'staking');
    this.accrue(w, pool);
    const claimed = w.rewards;
    need(claimed > 0, 'No rewards to claim');
    w.balance += claimed; w.rewards = 0;
    pool.claimed += claimed;
    await this.put(ctx, 'pool', 'staking', pool);
    await this.put(ctx, 'wallet', id, w);
    return { claimed: claimed / UNIT };
  }

  // ---------- voting ----------
  async CreateProposal(ctx, proposalId, json) {
    this.operator(ctx);
    const p = parse(json, 'proposal');
    const closesAt = text(p.closesAt, 'closesAt', 30);
    need(!Number.isNaN(Date.parse(closesAt)) && new Date(closesAt).toISOString() === closesAt, 'closesAt must be an ISO time');
    need(closesAt > this.now(ctx), 'closesAt must be in the future');
    return this.create(ctx, 'proposal', ident(proposalId), { id: proposalId, question: text(p.question, 'question'), closesAt });
  }

  async Vote(ctx, proposalId, choice) {
    const id = this.investor(ctx);
    need(['yes', 'no'].includes(choice), 'choice must be yes or no');
    const p = await this.must(ctx, 'proposal', proposalId);
    need(this.now(ctx) < p.closesAt, 'Voting has closed');
    const w = await this.wallet(ctx, id);
    need(w.staked > 0, 'Voting power comes from staked HYGA');
    if (!w.lockedUntil || w.lockedUntil < p.closesAt) w.lockedUntil = p.closesAt;
    await this.put(ctx, 'wallet', id, w);
    return this.create(ctx, 'vote', [proposalId, id], { proposalId, walletId: id, choice, weight: w.staked });
  }

  // ---------- reading ----------
  async Snapshot(ctx) {
    const out = {};
    for (const t of ['pool', 'wallet', 'project', 'share', 'proposal', 'vote', 'fee']) out[t] = await this.list(ctx, t);
    out.audit = this.audit(out);
    return out;
  }

  /** Every token must be somewhere: sale pool + wallets + stakes + project escrow + commission account. */
  audit(s) {
    const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
    const sale = s.pool.find((p) => p.id === 'sale');
    const staking = s.pool.find((p) => p.id === 'staking');
    if (!sale) return null;
    const parts = {
      unsold: sale.remaining, wallets: sum(s.wallet, (w) => w.balance), staked: sum(s.wallet, (w) => w.staked),
      escrow: sum(s.project, (p) => p.raised - p.released), commission: sum(s.fee, (f) => f.amount) - staking.claimed,
    };
    const total = Object.values(parts).reduce((a, b) => a + b, 0);
    return { ...parts, total, expected: SUPPLY, balanced: total === SUPPLY };
  }

  async Read(ctx, type, id) { return this.must(ctx, type, id.split('/')); }
  async History(ctx, type, id) { return this.historyOf(ctx, type, id.split('/')); }
}

module.exports = InvestContract;
Object.assign(module.exports, { UNIT, SUPPLY });
