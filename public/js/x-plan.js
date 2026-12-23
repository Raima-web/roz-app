/* Roz add-ons, part 8: your money plan and investing guide.
   Money: payday plan, safe to invest · Loans: loan or invest · Invest: investor profile, where to invest,
   portfolio nudges, watchlist and journal.
   Everything is worked out on this device from your own entries. It guides you; it never places a trade. */
(function () {
  'use strict';
  const R = window.ROZ, X = window.ROZX;
  if (!R || !X) return;
  const { S, $, esc, inr } = R;
  const T = () => R.today(), ME = () => X.goals().me || {};
  const opts = (list, cur) => list.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const pc = (n) => Math.round(n * 100) + '%';
  const r100 = (n) => Math.max(0, Math.round(n / 100) * 100);
  const DAYS = 30.4;
  const NEEDS = new Set(['grocery', 'bills', 'travel', 'health', 'edu', 'family', 'emi']);
  const act = () => (S.loans || []).filter((l) => l.status === 'active' && l.bal > 0);

  /* ================= the numbers every card shares ================= */
  // What an ordinary month costs you, from up to 3 months of entries. Repeating bills, EMIs and insurance are left
  // out here because the plan counts them on their own lines.
  X.usual = () => {
    const from0 = X.addMonths(R.ymOf(T()) + '-01', -2), tx = X.txBetween(from0, T()).filter((t) => t.t === 'exp');
    const recs = new Set((S.rec || []).filter((r) => r.active).map((r) => r.name.toLowerCase())), loans = new Set((S.loans || []).map((l) => l.name.toLowerCase()));
    const first = tx.map((t) => t.d).sort()[0], days = first ? R.daysTo(first) * -1 + 1 : 0;
    let needs = 0, wants = 0, card = 0;
    for (const t of tx) {
      if (t.mode === 'Card' && R.daysTo(t.d) >= -45) card += t.amt;
      const n = (t.app || '').toLowerCase();
      if (recs.has(n) || loans.has(n) || (t.cat === 'emi' && loans.size) || /insurance premium/i.test(t.note || '')) continue;
      const need = t.extra?.nw ? t.extra.nw === 'need' : NEEDS.has(t.cat); if (need) needs += t.amt; else wants += t.amt;
    }
    if (days < 7) return { enough: false, needs: 0, wants: 0, card, days };
    return { enough: true, needs: needs / days * DAYS, wants: wants / days * DAYS, card, days };
  };
  const repeatsUntil = (r, end) => { let n = 0, d = r.due; while (d <= end && n < 60) { n++; d = R.advance(d, r.every); } return n; };
  // Card money that your entries do not already show: the bill minus card spends you logged lately.
  const carriedCard = (u) => Math.max(0, act().filter((l) => l.kind === 'card').reduce((a, l) => a + l.bal, 0) - u.card);
  const dearDebt = (u) => carriedCard(u) + act().filter((l) => l.kind !== 'card' && l.rate >= 12).reduce((a, l) => a + l.bal, 0);
  const sips = () => (S.inv || []).filter((h) => h.sip > 0).reduce((a, h) => a + h.sip, 0);
  X.blockedIpo = () => X.of('ipo').filter((i) => i.status === 'applied').reduce((a, i) => a + (i.amt || 0), 0);

  // Shares spare money out in the usual order of safety: one month of emergency money, costly debt, the rest of the
  // emergency fund, then investing.
  function shareOut(money, u) {
    const ef = X.efInfo(), out = { ef: 0, debt: 0, invest: 0 }; let m = Math.max(0, money);
    const a = Math.min(m, ef.gap1); out.ef += a; m -= a;
    const d = Math.min(m, dearDebt(u)); out.debt += d; m -= d;
    const e = Math.min(m * 0.5, Math.max(0, ef.gap - a)); out.ef += e; m -= e;
    out.invest = m; return out;
  }

  /* ================= 3. Safe to invest this month ================= */
  X.safe = () => {
    const ym = R.ymOf(T()), end = R.lastDay(ym), P = R.pots(ym), u = X.usual(), g = X.goals().payplan || {};
    const inc = R.sum(R.list(ym, 'tx').filter((t) => t.t === 'inc')), income = P.plan ? P.earned : Math.max(inc, g.salary || 0);
    if (!(income > 0)) return { ok: false, why: 'income' };
    const spent = P.spent, saved = R.sum(R.list(ym, 'tx').filter((t) => t.t === 'sav'));
    const bills = (S.rec || []).filter((r) => r.active && r.type === 'exp').reduce((a, r) => a + r.amt * repeatsUntil(r, end), 0);
    const emis = act().filter((l) => l.kind !== 'card' && l.kind !== 'card_emi' && l.next && l.next <= end).reduce((a, l) => a + Math.min(l.emi, l.bal), 0), card = carriedCard(u);
    const prem = X.of('policy').filter((p) => p.due <= end).reduce((a, p) => a + (p.premium || 0), 0), funds = X.of('fund').reduce((a, f) => a + X.fundNeed(f), 0);
    const sip = (S.inv || []).filter((h) => h.sip > 0 && h.sipNext && h.sipNext <= end).reduce((a, h) => a + h.sip, 0);
    const left = Math.max(0, R.daysTo(end)), perDay = u.enough ? (u.needs + u.wants) / DAYS : (P.plan ? Math.max(0, P.spendTotal - R.sum((S.rec || []).filter((r) => r.active && r.type === 'exp').map((r) => ({ amt: R.perMonth(r) }))) - emis) / DAYS : (R.G().budget || 0) / DAYS);
    const living = perDay * left, cushion = g.cushion != null && g.cushion !== '' ? +g.cushion : income * 0.05, blocked = X.blockedIpo();
    const lines = [['Income this month', income], ['Already spent', -spent], ['Already saved or invested', -saved], ['Bills still to come', -bills], ['EMIs still to come', -emis], ['Card bill not in your entries', -card], ['Insurance due', -prem], ['Sinking funds', -funds], ['SIPs still to come', -sip], [`Everyday spending for ${left} more day${left === 1 ? '' : 's'}`, -living], ['Blocked in IPO applications', -blocked], ['Safety cushion', -cushion]].filter(([, v]) => Math.abs(v) >= 1);
    const free = lines.reduce((a, [, v]) => a + v, 0), s = shareOut(free, u);
    return { ok: true, free, ...s, lines, cushion, enough: u.enough, carried: card };
  };
  const why = (s) => {
    const ef = X.efInfo();
    if (s.free <= 0) return `You would run short by about ${inr(-s.free)} this month, so nothing is safe to invest yet.`;
    const b = [];
    if (s.ef >= 1) b.push(`${inr(s.ef)} to your emergency fund (${ef.cov.toFixed(1)} of ${ef.target} months covered)`);
    if (s.debt >= 1) b.push(`${inr(s.debt)} to clear costly debt first, because no investment reliably beats card or 12%+ loan interest`);
    return `You have about ${inr(s.free)} spare this month.` + (b.length ? ` Roz suggests ${b.join(' and ')}${s.invest >= 1 ? `, then ${inr(s.invest)} to invest` : ''}.` : ' Your emergency fund and costly debts are in order, so all of it can be invested.');
  };
  const safeHtml = (s) => !s.ok ? '<p class="note">Add this month\'s plan (or your salary in the payday plan) and Roz works out how much is safe to invest.</p>'
    : `<div class="flex" style="align-items:baseline"><b class="xbig" style="color:${s.invest >= 1 ? 'var(--ok)' : 'var(--red)'}">${inr(s.invest)}</b><span class="note">safe to invest this month</span></div>
      <p class="note" style="margin:4px 0 0">${esc(why(s))}${s.enough ? '' : ' Roz has under a week of entries, so everyday spending is a rough guess for now.'}</p>
      <details><summary class="note">See how this is worked out</summary><div class="xcalc">${s.lines.map(([k, v]) => `<div><span>${esc(k)}</span><b>${v < 0 ? '−' : ''}${inr(Math.abs(v))}</b></div>`).join('')}<div class="t"><span>Spare</span><b>${s.free < 0 ? '−' : ''}${inr(Math.abs(s.free))}</b></div></div></details>`;
  function grid(id, after) { let g = document.getElementById(id); if (!g) { g = document.createElement('div'); g.id = id; g.className = 'grid xplang'; g.style.margin = '16px 0'; after.after(g); } return g; }
  function card(gridEl, id, wide) { let el = document.getElementById(id); if (!el) { el = document.createElement('div'); el.id = id; el.className = 'pan' + (wide ? ' xwide' : ''); gridEl.append(el); } return el; }
  const moneyGrid = () => grid('xPlanGrid', $('#txForm').closest('.grid'));
  function rSafe() {
    const el = card(moneyGrid(), 'xSafe'); el.innerHTML = X.h('Safe to invest', '<button type="button" class="ghost sm" id="sfCush">Change cushion</button>') + safeHtml(X.safe()) + '<p style="margin:10px 0 0"><a href="#invest">Where could it go?</a></p>';
    $('#sfCush').onclick = () => {
      const g = X.goals().payplan || {}, m = X.modal(`<h3>Safety cushion</h3><form class="form"><label class="w">Always keep this much untouched each month ₹<input name="c" type="number" min="0" inputmode="numeric" value="${esc(g.cushion ?? '')}" placeholder="Empty = 5% of income"></label><div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
      m.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const c = e.target.c.value; try { await X.saveGoals({ payplan: { ...g, cushion: c === '' ? null : X.num(c) } }); m.close(); } catch (_) {} };
    };
  }

  /* ================= 1. Payday plan ================= */
  X.payPlan = () => {
    const g = X.goals().payplan || {}, ym = R.ymOf(T()), pl = (S.months[ym] || {}).plan, u = X.usual();
    const incs = [ym, R.prevYm(ym)].map((k) => R.sum(R.list(k, 'tx').filter((t) => t.t === 'inc' && t.cat === 'salary'))), income = g.salary || pl?.income || Math.max(...incs, 0);
    if (!(income > 0)) return { ok: false };
    const bills = R.sum((S.rec || []).filter((r) => r.active && r.type === 'exp').map((r) => ({ amt: R.perMonth(r) }))), emis = R.sum(act().filter((l) => l.kind !== 'card').map((l) => ({ amt: l.emi })));
    const yearly = X.of('policy').reduce((a, p) => a + X.policyYearly(p) / 12, 0) + X.of('fund').reduce((a, f) => a + X.fundNeed(f), 0);
    const needs = g.needs || (u.enough ? u.needs : Math.max(0, income - bills - emis - yearly) * 0.45), after = income - bills - emis - yearly - needs;
    const cap = Math.max(after - income * 0.2, after * 0.35, 0), real = u.enough ? u.wants : null;
    const fun = g.fun ? Math.min(g.fun, Math.max(0, after)) : Math.max(0, Math.min(real ?? after * 0.4, cap));
    const left = Math.max(0, after - fun), sip = Math.min(sips(), left), s = shareOut(left - sip, u);
    return { ok: true, income, bills, emis, yearly, needs, fun, real, short: Math.max(0, -after), ef: s.ef, debt: s.debt, invest: s.invest + sip, sip, enough: u.enough, auto: !g.needs && !g.fun };
  };
  const ROWS = [['bills', 'Bills and subscriptions', 'from your repeating bills', '#a98552'], ['emis', 'EMIs', 'from your Loans tab', 'var(--red)'], ['yearly', 'Insurance and yearly costs', 'a twelfth of premiums, plus sinking funds', '#c9a66b'], ['needs', 'Everyday needs', 'groceries, travel, health, home', 'var(--yel)'], ['fun', 'Free spending', 'food delivery, outings, shopping', '#8a7cb0'], ['ef', 'Emergency fund', '', '#4f8a9a'], ['debt', 'Extra to costly debt', 'cards and loans at 12% or more', '#9c5340'], ['invest', 'Investing', '', 'var(--ok)']];
  function rPay() {
    const el = card(moneyGrid(), 'xPay'), p = X.payPlan(), ym = R.ymOf(T()), g = X.goals().payplan || {}, done = (g.done || {})[ym] || [];
    if (!p.ok) { el.innerHTML = `${X.h('Payday plan')}<p class="note">Tell Roz your monthly salary and it splits it into bills, EMIs, emergency fund, investing and free spending, using what you really spend.</p><button type="button" id="ppSet">Set my salary</button>`; $('#ppSet').onclick = payForm; return; }
    const pd = ME().payday, rows = ROWS.filter(([k]) => p[k] >= 1);
    const tips = [];
    if (p.short) tips.push(`<div class="warn"><b>This doesn't fit your salary</b>Bills, EMIs and everyday needs are ${inr(p.short)} more than you earn. Start with the biggest bill you can cancel or a loan you can spread out.</div>`);
    else if (p.real != null && p.real > p.fun + 200) tips.push(`<div class="tip"><b>Free spending is ${inr(p.fun)}</b>You have been spending about ${inr(p.real)} a month on extras. Cutting ${inr(p.real - p.fun)} is what makes room for saving.</div>`);
    if (!p.enough) tips.push('<div class="tip"><b>Rough first version</b>Roz has under a week of entries. The split gets sharper as you log spends.</div>');
    el.innerHTML = `${X.h('Payday plan', '<button type="button" class="ghost sm" id="ppSet">Adjust</button>')}
      <p class="note" style="margin-top:0">${pd ? `When your salary comes on day ${pd}, split` : 'Split'} <b>${inr(p.income)}</b> like this. Tick each one as you move the money.</p>
      <div class="xsplitbar" role="img" aria-label="How your salary is split">${rows.map(([k, n, , c]) => `<i style="width:${p[k] / Math.max(p.income, p.income + p.short) * 100}%;background:${c}" title="${esc(n)}: ${inr(p[k])}"></i>`).join('')}</div>
      <div class="xpayrows">${rows.map(([k, n, sub, c]) => `<label class="${done.includes(k) ? 'done' : ''}"><input type="checkbox" data-pp="${k}" ${done.includes(k) ? 'checked' : ''}><i style="background:${c}"></i><span>${esc(n)}<small>${esc(k === 'invest' && p.sip ? `includes your SIPs of ${inr(p.sip)}` : k === 'ef' ? `${X.efInfo().cov.toFixed(1)} of ${X.efInfo().target} months covered now` : sub)}</small></span><b>${inr(p[k])}<small>${pc(p[k] / p.income)}</small></b></label>`).join('')}</div>
      ${tips.length ? `<div class="ins" style="margin-top:10px">${tips.join('')}</div>` : ''}
      <div class="flex" style="margin-top:12px"><button type="button" class="ghost" id="ppUse">Use as this month's plan</button></div>`;
    $('#ppSet').onclick = payForm;
    el.querySelectorAll('[data-pp]').forEach((c) => { c.onchange = async () => { const cur = X.goals().payplan || {}, l = new Set((cur.done || {})[ym] || []); if (c.checked) l.add(c.dataset.pp); else l.delete(c.dataset.pp); try { await X.saveGoals({ payplan: { ...cur, done: { [ym]: [...l] } } }); } catch (_) {} }; });
    $('#ppUse').onclick = async () => {
      const old = (S.months[ym] || {}).plan, save = Math.round(p.ef + p.invest), spend = Math.round(p.income - save);
      if (!(await X.confirm(`Use this for ${R.mName(ym)}?`, `Income ${inr(p.income)}, save ${inr(save)}, spending money ${inr(spend)} (bills and EMIs included).` + (old ? ` It replaces your current plan: income ${inr(old.income)}, save ${inr(old.save)}, spend ${inr(old.spend)}.` : ''), 'Use it'))) return;
      try { await R.savePlan(ym, { income: Math.round(p.income), save, spend, extra: old?.extra || 0, extraNote: old?.extraNote || '', carry: old?.carry || 0 }); R.toast('Month plan updated'); } catch (_) {}
    };
  }
  function payForm() {
    const g = X.goals().payplan || {}, p = X.payPlan(), u = X.usual(), ph = (v) => (v ? 'now about ' + Math.round(v) : '');
    const m = X.modal(`<h3>Adjust your payday plan</h3><form class="form"><label class="w">Salary in hand each month ₹<input name="salary" type="number" min="1" inputmode="numeric" required value="${esc(g.salary || (p.ok ? Math.round(p.income) : ''))}"></label>
      <label>Everyday needs ₹<input name="needs" type="number" min="0" inputmode="numeric" value="${esc(g.needs || '')}" placeholder="${ph(u.needs)}"></label>
      <label>Free spending ₹<input name="fun" type="number" min="0" inputmode="numeric" value="${esc(g.fun || '')}" placeholder="${ph(u.wants)}"></label>
      <p class="note w">Leave needs and free spending empty and Roz sets them from your real spending, a little more each month. Bills, EMIs, insurance and SIPs come from their own tabs.</p>
      <div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
    m.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const f = e.target; try { await X.saveGoals({ payplan: { ...(X.goals().payplan || {}), salary: X.num(f.salary.value), needs: X.num(f.needs.value), fun: X.num(f.fun.value) } }); m.close(); } catch (_) {} };
  }

  /* ================= 2. Loan or invest? ================= */
  // Both choices are followed to the day the loan would have ended, so the comparison is fair.
  X.loanVsInvest = ({ bal, rate, emi, once = 0, monthly = 0, ret, fee = 0 }) => {
    const base = R.payoff(bal, rate, emi); if (!isFinite(base.m) || !base.m) return null;
    const N = base.m, r = ret / 1200, grow = (start, from, amt) => { let v = start, put = start; for (let i = 0; i < N; i++) { v *= 1 + r; const a = amt(i); if (i >= from) { v += a; put += a; } } return v - Math.max(0, v - put) * 0.125; };
    const net = once / (1 + fee / 100), fast = R.payoff(bal, rate, emi + monthly / (1 + fee / 100), Math.min(net, bal));
    const spare = Math.max(0, net - bal);
    const pay = grow(spare, fast.m, () => emi + monthly), inv = grow(once, 0, () => monthly);
    return { months: N, fastMonths: fast.m, saved: base.int - fast.int, pay, inv, diff: inv - pay };
  };
  const RET = { cautious: 7, balanced: 9, growth: 11 };
  function rLvi() {
    const el = X.pan('loans', 'xLvi', { wide: true }), ls = act().filter((l) => l.kind === 'card' || l.emi > 0);
    if (!ls.length) { el.innerHTML = X.h('Pay the loan or invest?') + '<p class="note">Add a loan and Roz compares paying it off early with investing the same money.</p>'; el.dataset.on = ''; return; }
    if (!el.dataset.on) {
      el.dataset.on = 1; const s = X.safe();
      el.innerHTML = `${X.h('Pay the loan or invest?')}<p class="note" style="margin-top:0">You have some extra money. Is it better to pay a loan early, or invest it until the loan would have ended?</p>
        <form class="form" id="lvF"><label class="w">Loan<select name="loan"></select></label><label>One-time extra ₹<input name="once" type="number" min="0" inputmode="numeric" value="${s.ok && s.free >= 1000 ? r100(s.free) : 10000}"></label><label>Extra every month ₹<input name="monthly" type="number" min="0" inputmode="numeric" value="0"></label>
        <label>If invested, yearly growth %<input name="ret" type="number" min="0" max="25" step="0.5" inputmode="decimal" value="${RET[(X.goals().inv || {}).type] || 9}"></label><label>Bank's prepayment charge %<input name="fee" type="number" min="0" max="10" step="0.5" inputmode="decimal" value="0"></label>
        <label class="lvTax w">Home loan interest in your tax return<select name="tax">${opts([[0, 'I use the new tax regime, or don\'t claim it'], [20, 'Old regime, 20% slab'], [30, 'Old regime, 30% slab']], 0)}</select></label></form><div id="lvOut" style="margin-top:12px"></div>`;
      $('#lvF').onsubmit = (e) => e.preventDefault(); $('#lvF').addEventListener('input', drawLvi);
    }
    const sel = $('#lvF').loan, cur = sel.value; sel.innerHTML = ls.sort((a, b) => b.rate - a.rate).map((l) => `<option value="${esc(l.id)}">${esc(l.name)} · ${Math.round(l.rate * 10) / 10}% a year</option>`).join(''); if (ls.some((l) => l.id === cur)) sel.value = cur;
    drawLvi();
  }
  function drawLvi() {
    const f = $('#lvF'), l = act().find((x) => x.id === f.loan.value); if (!l) return;
    const once = X.num(f.once.value), monthly = X.num(f.monthly.value), ret = X.num(f.ret.value), fee = X.num(f.fee.value), out = $('#lvOut');
    f.querySelector('.lvTax').hidden = l.kind !== 'home';
    if (l.kind === 'card') {
      out.innerHTML = `<div class="ins"><div class="good"><b>Pay the card first</b>It charges about ${Math.round(l.rate)}% a year. ${once ? `Paying ${inr(Math.min(once, l.bal))} now saves about ${inr(Math.min(once, l.bal) * l.rate / 1200)} of interest every month if the bill would otherwise stay unpaid. ` : ''}No investment reliably earns that much.</div></div>`; return;
    }
    if (!once && !monthly) { out.innerHTML = '<p class="note">Type an amount to compare.</p>'; return; }
    const relief = l.kind === 'home' && l.bal * l.rate / 100 <= 200000 ? X.num(f.tax.value) : 0, eff = l.rate * (1 - relief / 100);
    const c = X.loanVsInvest({ bal: l.bal, rate: eff, emi: l.emi, once, monthly, ret, fee }), bad = X.loanVsInvest({ bal: l.bal, rate: eff, emi: l.emi, once, monthly, ret: Math.max(0, ret - 6), fee });
    if (!c) { out.innerHTML = '<div class="alert">This EMI is too low to ever clear the loan, so pay extra into it before you invest.</div>'; return; }
    const ef = X.efInfo(), need = eff / (1 - 0.125 * 0.6); let cls = 'good', head, text;
    if (ef.cov < 1) { cls = 'warn'; head = 'Emergency fund first'; text = `You have ${ef.cov.toFixed(1)} months of spending set aside. Keep this money in a savings account or FD until you reach at least one month, then come back to this choice.`; }
    else if (eff >= 12 || c.diff <= 0) { head = 'Pay the loan early'; text = `The saving is certain. Investing would have to grow more than about ${need.toFixed(1)}% every year just to match it.`; }
    else if (bad.diff < 0) { cls = 'tip'; head = 'Close call: consider doing half and half'; text = `At ${ret}% a year investing comes out ahead, but if it grows only ${Math.max(0, ret - 6)}% you end up ${inr(-bad.diff)} worse off than paying the loan.`; }
    else { cls = 'tip'; head = 'Investing comes out ahead, if the growth happens'; text = `Even at ${Math.max(0, ret - 6)}% a year it is ahead by ${inr(bad.diff)}. It is still not guaranteed, and the loan saving is.`; }
    const yrs = (m) => m >= 24 ? Math.floor(m / 12) + ' yr' + (m % 12 ? ' ' + m % 12 + ' mo' : '') : m + ' mo';
    out.innerHTML = `<div class="trio xtrio"><div class="${c.diff <= 0 ? 'xbest' : ''}"><span class="lbl">If you pay the loan</span><b>${inr(c.pay)}</b><span class="note">in ${yrs(c.months)}, by investing the EMI once the loan is over</span></div>
      <div class="${c.diff > 0 ? 'xbest' : ''}"><span class="lbl">If you invest</span><b>${inr(c.inv)}</b><span class="note">in ${yrs(c.months)}, if it grows ${ret}% every year</span></div><div><span class="lbl">Interest you avoid</span><b>${inr(c.saved)}</b><span class="note">certain, if you pay the loan${fee ? ' (before the bank\'s charge)' : ''}. It ends ${yrs(c.months - c.fastMonths)} sooner</span></div></div>
      <div class="ins" style="margin-top:10px"><div class="${cls}"><b>${head}</b>${esc(text)}</div></div>
      <p class="note">${relief ? `Counts ${relief}% tax relief on the interest, so the loan really costs you ${eff.toFixed(1)}%. ` : ''}Gains are taxed at 12.5% here, without the ₹1.25 lakh yearly exemption. Lenders generally can't charge a person for prepaying a floating-rate loan. A fixed-rate loan may have a charge, so check your loan papers.</p>`;
  }

  /* ================= 4. Investor profile ================= */
  const TYPES = {
    cautious: { name: 'Cautious', text: 'You want your money safe and steady. Small ups and downs are fine, big falls are not.', mix: { fund: 20, stock: 0, gold: 10, safe: 70 }, maxStock: 5, maxSector: 20, ipoRisk: 3 },
    balanced: { name: 'Balanced', text: 'You want growth, but not sleepless nights. A mix of funds and safe money suits you.', mix: { fund: 45, stock: 10, gold: 10, safe: 35 }, maxStock: 10, maxSector: 25, ipoRisk: 4 },
    growth: { name: 'Growth', text: 'You have time and can sit through big falls for a better chance of growth.', mix: { fund: 60, stock: 15, gold: 10, safe: 15 }, maxStock: 10, maxSector: 30, ipoRisk: 5 },
  };
  const CLASS = { fund: 'Equity funds', stock: 'Direct shares', gold: 'Gold', safe: 'Safe money (FD, PPF, debt funds)' };
  const CCOL = { fund: 'var(--ok)', stock: '#8a7cb0', gold: 'var(--yel)', safe: '#4f8a9a' };
  const QUIZ = [
    ['goal', 'What is this money for?', [['safe', 'Keeping it safe'], ['buy', 'A home, wedding, car or studies'], ['grow', 'Growing wealth for the long run'], ['retire', 'Retirement']]],
    ['years', 'When will you need most of it?', [['1', 'Within 2 years'], ['3', 'In 2 to 5 years'], ['7', 'In 5 to 10 years'], ['12', 'After more than 10 years']]],
    ['drop', 'Your ₹1,00,000 falls to ₹75,000 in 3 months. What do you do?', [['0', 'Take it all out'], ['1', 'Take some out'], ['2', 'Wait'], ['3', 'Add more']]],
    ['job', 'How steady is your income?', [['0', 'It changes a lot'], ['1', 'Mostly steady'], ['2', 'Very steady']]],
    ['exp', 'How long have you invested in shares or funds?', [['0', 'I am new'], ['1', '1 to 3 years'], ['2', 'More than 3 years']]],
    ['dep', 'How many people depend on your income?', [['2', 'None'], ['1', 'One or two'], ['0', 'Three or more']]],
  ];
  X.scoreProfile = (a) => {
    const s = +a.drop * 2 + +a.job + +a.exp + +a.dep + (a.goal === 'grow' || a.goal === 'retire' ? 1 : 0) + (+a.years >= 7 ? 2 : 0); // 0 to 15
    let t = s >= 11 ? 'growth' : s >= 6 ? 'balanced' : 'cautious';
    if (+a.years < 3 || a.goal === 'safe') t = 'cautious'; else if (+a.years < 7 && t === 'growth') t = 'balanced';
    if (+a.drop === 0) t = 'cautious';
    return t;
  };
  X.invProfile = () => { const v = X.goals().inv; if (!v || !TYPES[v.type]) return null; const t = TYPES[v.type]; return { ...t, ...v, name: t.name, text: t.text, mix: v.mix || t.mix, maxStock: v.maxStock || t.maxStock, maxSector: v.maxSector || t.maxSector }; };
  X.planAbout = () => { const p = X.invProfile(), s = X.safe(); return [p && `Investor profile: ${p.name}, target mix ${Object.entries(p.mix).map(([k, v]) => CLASS[k] + ' ' + v + '%').join(', ')}`, s.ok && `Safe to invest this month: ₹${Math.round(s.invest)}`].filter(Boolean).join('. '); };
  function quiz() {
    const a = (X.goals().inv || {}).a || {};
    const m = X.modal(`<h3>Your investor profile</h3><p class="note">Six quick questions. Answer for how you really feel, not how you wish you did.</p><form>${QUIZ.map(([k, q, os], i) => `<fieldset class="xq"><legend>${i + 1}. ${esc(q)}</legend>${os.map(([v, t]) => `<label class="toggle"><input type="radio" name="${k}" value="${v}" required ${a[k] === v ? 'checked' : ''}> ${esc(t)}</label>`).join('')}</fieldset>`).join('')}<div class="flex" style="margin-top:12px"><button type="submit">Show my profile</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`, { noFocus: true });
    m.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)), type = X.scoreProfile(v); try { await X.saveGoals({ inv: { a: v, type, at: T() } }); m.close(); R.toast(`You are a ${TYPES[type].name.toLowerCase()} investor`); } catch (_) {} };
  }
  function mixForm() {
    const p = X.invProfile(), m = X.modal(`<h3>Change your target mix</h3><form class="form">${Object.entries(CLASS).map(([k, n]) => `<label>${esc(n)} %<input name="${k}" type="number" min="0" max="100" inputmode="numeric" required value="${p.mix[k]}"></label>`).join('')}
      <label>Most in one share %<input name="maxStock" type="number" min="1" max="100" inputmode="numeric" required value="${p.maxStock}"></label><label>Most in one sector %<input name="maxSector" type="number" min="1" max="100" inputmode="numeric" required value="${p.maxSector}"></label><p class="note w" id="mxMsg">The four parts must add up to 100.</p>
      <div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" id="mxReset">Back to Roz's mix</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
    const { mix: _m, maxStock: _a, maxSector: _b, ...rest } = X.goals().inv;
    m.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const f = e.target, mix = Object.fromEntries(Object.keys(CLASS).map((k) => [k, X.num(f[k].value)])), tot = Object.values(mix).reduce((x, y) => x + y, 0); if (tot !== 100) { m.querySelector('#mxMsg').textContent = `These add up to ${tot}. They must add up to 100.`; return; } try { await X.saveGoals({ inv: { ...rest, mix, maxStock: X.num(f.maxStock.value), maxSector: X.num(f.maxSector.value) } }); m.close(); } catch (_) {} };
    m.querySelector('#mxReset').onclick = async () => { try { await X.saveGoals({ inv: rest }); m.close(); } catch (_) {} };
  }

  /* ================= what you hold, by class and sector ================= */
  X.classOf = (h) => {
    const t = `${h.name} ${h.symbol} ${h.sector}`.toLowerCase();
    if (h.kind === 'gold' || (h.kind !== 'fd' && /\b(gold|silver)\s*(bees|etf|fund|bond)|goldbees|silverbees|\bsgb/.test(t))) return 'gold';
    if (h.kind === 'fd') return 'safe';
    if (h.kind === 'mf') return /debt|liquid|gilt|bond|overnight|money market|short duration|low duration|arbitrage/.test(t) ? 'safe' : 'fund';
    if (h.kind === 'stock') return /bees\b|\betf\b|index fund/.test(t) ? 'fund' : 'stock';
    return /\b(ppf|epf|vpf|nsc|scss|ssy|sukanya|rd|fd|post office|bond|kvp)\b/.test(t) ? 'safe' : 'other';
  };
  X.holdings = () => {
    const A = (S.inv || []).filter(R.isAsset), by = { fund: 0, stock: 0, gold: 0, safe: 0, other: 0 }, sec = {}; let tot = 0, eq = 0;
    for (const h of A) { const v = R.hValue(h), c = X.classOf(h); by[c] += v; tot += v; if (c === 'stock') { eq += v; if (h.sector) sec[h.sector] = (sec[h.sector] || 0) + v; } }
    return { A, by, sec, tot, eq, mixTot: tot - by.other };
  };
  // Splits new money so the mix moves toward the target, without selling anything.
  X.splitNew = (amount) => {
    const p = X.invProfile(); if (!p || !(amount > 0)) return [];
    const H = X.holdings(), tot = H.mixTot + amount, gap = Object.keys(CLASS).map((k) => [k, Math.max(0, p.mix[k] / 100 * tot - H.by[k])]), g = gap.reduce((a, [, v]) => a + v, 0);
    return gap.filter(([, v]) => v > 0).map(([k, v]) => [k, amount * v / g]).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]);
  };

  /* ================= where to invest ================= */
  // risk is 1 (very low) to 5 (very high). Checked 22 Dec 2026: PPF 7.1% and post office 5-year 7.5% for Oct to Dec 2026.
  const OPTIONS = {
    fund: [['Nifty 50 or Nifty 500 index fund', 4, 'Owns India\'s big companies at a low cost.', 'Moves with the whole market. In 2008 the Nifty 50 lost about half its value in a year.', '5 years or more'],
      ['Flexi cap fund', 4, 'A fund manager picks companies of any size.', 'The manager can do worse than the index, and it costs more.', '5 years or more'],
      ['ELSS tax-saver fund', 4, 'Counts toward 80C in the old tax regime only.', 'Same market risk, and each instalment is locked for 3 years.', '3-year lock, better 5+'],
      ['Mid cap or small cap fund', 5, 'Smaller companies that can grow faster.', 'Falls harder than the Nifty and can stay down for years.', '7 years or more']],
    stock: [['Shares you picked yourself', 5, 'Use the watchlist below: write why, and what would prove you wrong.', 'One bad company can lose most of its value and never recover.', '5 years or more']],
    gold: [['Gold ETF or gold fund', 3, 'Often holds up when shares fall. No making charges or purity worries.', 'Pays no interest, and has gone years without growing.', '5 years or more']],
    safe: [['Bank FD or RD', 1, 'Fixed interest. Up to ₹5 lakh per bank is insured by DICGC.', 'Interest is taxed, and prices may rise faster than your money.', 'You choose'],
      ['PPF', 1, 'Backed by the government. 7.1% tax-free for October to December 2026; the rate is reviewed every 3 months.', 'Locked for 15 years, with limited withdrawals after the 5th year. ₹1.5 lakh a year at most.', '15 years'],
      ['Post office 5-year deposit', 1, 'Backed by the government. 7.5% for October to December 2026.', 'Interest is taxed, and closing early costs you.', '5 years'],
      ['Liquid or short-term debt fund', 2, 'Easy to take out, usually within a day or two.', 'No guarantee. Small losses are possible, and gains are taxed at your slab.', '3 months or more']],
  };
  const RISK = ['', 'Very low', 'Low', 'Medium', 'High', 'Very high'];
  X.riskPill = (n) => `<span class="xrisk r${n}" title="Risk ${n} of 5"><i></i><i></i><i></i><i></i><i></i> ${RISK[n]} risk</span>`;
  const invGrid = () => grid('xInvGrid', $('#iTot').closest('.pan'));
  function rGuide() {
    const el = card(invGrid(), 'xGuide', true), p = X.invProfile(), s = X.safe(), H = X.holdings();
    const keep = $('#gdAmt') && document.activeElement === $('#gdAmt'), typed = el.dataset.amt;
    if (!p) { el.innerHTML = `${X.h('Where to invest')}${safeHtml(s)}<div class="ins" style="margin-top:12px"><div class="tip"><b>First, find your investor profile</b>Six questions about your goals, your time and how you feel about losses. Then Roz shows where your money could go, with the risks.<br><button type="button" id="gdQuiz" style="margin-top:8px">Start the quiz</button></div></div>`; $('#gdQuiz').onclick = quiz; return; }
    const open = [...el.querySelectorAll('details[open]')].map((d) => d.dataset.k);
    const def = s.ok ? Math.floor(s.invest / 100) * 100 : 0, amt = typed != null && typed !== '' ? +typed : def;
    el.innerHTML = `${X.h('Where to invest', '<button type="button" class="ghost sm" id="gdMix">Change mix</button><button type="button" class="ghost sm" id="gdQuiz">Retake quiz</button>')}
      <div class="xgd"><div>${safeHtml(s)}</div><div><span class="xpill ok">${esc(p.name)} investor</span><p class="note" style="margin:6px 0 0">${esc(p.text)}</p>
      <div class="xmix">${Object.entries(CLASS).filter(([k]) => p.mix[k] || H.by[k]).map(([k, n]) => { const now = H.mixTot ? H.by[k] / H.mixTot * 100 : 0; return `<div><span>${esc(n)}</span><b>${H.mixTot ? Math.round(now) + '% now, ' : ''}goal ${p.mix[k]}%</b><div class="bar"><i style="width:${Math.min(100, now)}%;background:${CCOL[k]}"></i><u style="left:${p.mix[k]}%"></u></div></div>`; }).join('')}</div></div></div>
      <label class="xamt">Money to invest now ₹<input id="gdAmt" type="number" min="0" step="100" inputmode="numeric" value="${esc(amt || '')}" placeholder="0"></label><div id="gdOut"></div>
      <p class="note" style="margin-bottom:0">Roz is a guide built on your own numbers. It is not a SEBI-registered adviser, returns are never promised, and you place every order yourself.</p>`;
    $('#gdQuiz').onclick = quiz; $('#gdMix').onclick = mixForm;
    const draw = () => {
      const a = X.num($('#gdAmt').value), parts = X.splitNew(a), over = s.ok && a > s.invest + 100;
      const show = parts.length ? parts : Object.keys(CLASS).filter((k) => p.mix[k]).map((k) => [k, 0]);
      $('#gdOut').innerHTML = (over ? `<div class="alert" style="margin:8px 0">That is ${inr(a - s.invest)} more than looks safe this month.</div>` : '') + show.map(([k, v]) => `<details class="xwhere" data-k="${k}" ${open.includes(k) ? 'open' : ''}><summary><i style="background:${CCOL[k]}"></i><span>${esc(CLASS[k])}</span><b>${v ? inr(v) : p.mix[k] + '%'}</b></summary>${k === 'stock' && v && v < 2000 ? '<p class="note">This part is small. Adding it to an equity fund instead spreads it better.</p>' : ''}<div class="xopts">${OPTIONS[k].filter((o) => !(p.type === 'cautious' && o[1] === 5 && k === 'fund')).map((o) => `<div class="xcard"><div class="flex"><b>${esc(o[0])}</b><span class="sp"></span>${X.riskPill(o[1])}</div><p class="note">${esc(o[2])}</p><p class="note"><b>What can go wrong:</b> ${esc(o[3])}</p><p class="note"><b>Keep it for:</b> ${esc(o[4])}</p></div>`).join('')}</div></details>`).join('');
    };
    $('#gdAmt').oninput = () => { el.dataset.amt = $('#gdAmt').value; draw(); }; draw(); if (keep) $('#gdAmt').focus();
  }

  /* ================= 5. Portfolio nudges ================= */
  X.nudges = () => {
    const p = X.invProfile(), H = X.holdings(), out = []; if (!H.A.length) return out;
    const lim = p || TYPES.balanced, stocks = H.A.filter((h) => X.classOf(h) === 'stock');
    for (const h of stocks) { const w = R.hValue(h) / H.tot * 100; if (H.A.length > 1 && w > lim.maxStock) out.push(['warn', `${h.name} is ${Math.round(w)}% of your investments`, `Your limit for one share is ${lim.maxStock}%. If it halves, you lose ${Math.round(w / 2)}% of everything. Put new money elsewhere until it shrinks.`]); }
    for (const [k, v] of Object.entries(H.sec)) { const w = v / H.tot * 100; if (w > lim.maxSector) out.push(['warn', `${k} shares are ${Math.round(w)}% of your investments`, `Your limit for one sector is ${lim.maxSector}%. These shares tend to fall together.`]); }
    if (p && H.mixTot > 0) for (const k of Object.keys(CLASS)) { const d = H.by[k] / H.mixTot * 100 - p.mix[k]; if (d >= 10) out.push(['tip', `${CLASS[k]}: ${Math.round(d)} points over your target`, 'No need to sell, which can cost tax. Send your next SIPs to the other parts.']); }
    const n = p && H.mixTot > 0 ? X.splitNew(sips() || Math.max(1000, X.safe().invest || 0)) : [];
    if (n.length) out.push(['good', `Your next ${sips() ? 'SIP money' : inr(Math.max(1000, X.safe().invest || 0))} could go here`, n.map(([k, v]) => `${CLASS[k]} ${inr(v)}`).join(' · ') + '. That moves you back toward your target mix.']);
    if (H.by.other >= H.tot * 0.1) out.push(['tip', `${inr(H.by.other)} is marked Other`, 'Roz can\'t tell what it is, so it is left out of your mix. Edit it and pick a type, or put PPF, EPF or bond in the name.']);
    return out;
  };
  function rNudge() {
    const el = card(invGrid(), 'xNudge'), n = X.nudges();
    el.innerHTML = X.h('Portfolio nudges') + ((S.inv || []).some(R.isAsset) ? (n.some((x) => x[0] === 'warn') ? '' : `<p class="note" style="margin-top:0">${X.invProfile() ? 'No single share or sector is too big.' : 'Take the quiz above to compare your mix with a target.'}</p>`) + `<div class="ins">${n.map(([c, b, t]) => `<div class="${c}"><b>${esc(b)}</b>${esc(t)}</div>`).join('')}</div>` : '<p class="note">Add your investments and Roz tells you when one share or sector gets too big, and where your next SIP could go.</p>');
  }

  /* ================= 6. Watchlist and journal ================= */
  const px = {}; let pxAt = 0, pxBusy = false;
  async function watchPrices() {
    const syms = [...new Set(X.of('watch').filter((w) => w.status !== 'done' && w.symbol).map((w) => w.symbol))]; if (!syms.length || pxBusy || Date.now() - pxAt < 5 * 60e3) return;
    pxBusy = true; try { const r = await R.api('/api/prices', { stocks: syms, funds: [] }); for (const s of syms) if (r.stocks?.[s]) px[s] = r.stocks[s].price; } catch (_) {} finally { pxAt = Date.now(); pxBusy = false; if (S.view === 'invest') rWatch(); }
  }
  const p2 = (n) => '₹' + (+n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const chg = (w, now) => w.price && now ? (now - w.price) / w.price * 100 : null;
  function rWatch() {
    const el = card(invGrid(), 'xWatch'), all = X.of('watch'), st = (s) => all.filter((w) => w.status === s), done = st('done'), right = done.filter((w) => w.result === 'yes').length;
    if (!el.dataset.on) {
      el.dataset.on = 1; el.innerHTML = `${X.h('Watchlist and journal', '<button type="button" class="ghost sm" id="wtNew">Add a share</button>')}<div id="wtOut"></div>`; $('#wtNew').onclick = () => watchForm();
      el.addEventListener('click', async (e) => { const b = e.target.closest('[data-w]'); if (!b) return; const w = X.get(b.dataset.id); if (!w) return; if (b.dataset.w === 'edit') watchForm(w); if (b.dataset.w === 'buy') boughtForm(w); if (b.dataset.w === 'rev') reviewForm(w); if (b.dataset.w === 'hold') X.toHoldings({ name: w.name, symbol: w.symbol, units: w.qty, amt: w.price * w.qty, d: w.on }); if (b.dataset.w === 'del' && await X.confirm(`Remove ${w.name}?`, 'Its notes are deleted too.', 'Remove')) await X.del(w.id); });
    }
    const btn = (a, t, id, g = 1) => `<button type="button" class="${g ? 'ghost ' : ''}sm" data-w="${a}" data-id="${esc(id)}"${t === '✕' ? ' aria-label="Remove"' : ''}>${t}</button>`;
    const row = (w) => {
      const now = w.symbol ? px[w.symbol] : null, hit = w.status === 'watch' && now && w.target && now <= w.target, c = chg(w, now), due = w.status === 'bought' && w.check && w.check <= T();
      return `<div class="xcard"><div class="flex"><b>${esc(w.name)}</b>${hit ? '<span class="xpill ok">at your price</span>' : ''}${due ? '<span class="xpill warn">time to check</span>' : ''}<span class="sp"></span>${now ? `<b>${p2(now)}</b>` : ''}</div>
        <div class="note">${w.status === 'watch' ? (w.target ? `Your price ${p2(w.target)}${now ? now > w.target ? `, ${((now / w.target - 1) * 100).toFixed(1)}% above it` : ', reached' : ''}` : 'No target price yet') : `Bought ${w.qty} at ${p2(w.price)} on ${X.fmtD(w.on)}${c != null ? ` · <span class="${c >= 0 ? 'gain' : 'loss'}">${c >= 0 ? '+' : '−'}${Math.abs(c).toFixed(1)}%</span>` : ''} · check on ${X.fmtD(w.check)}`}</div>
        <div class="note"><b>Why:</b> ${esc(w.why)}</div>${w.wrong ? `<div class="note"><b>Wrong if:</b> ${esc(w.wrong)}</div>` : ''}
        <div class="flex" style="margin-top:6px">${w.status === 'watch' ? btn('buy', 'I bought it', w.id, 0) : btn('rev', 'Was I right?', w.id, due ? 0 : 1) + ((S.inv || []).some((h) => h.symbol && h.symbol === w.symbol) ? '' : btn('hold', 'Add to holdings', w.id))}${btn('edit', 'Edit', w.id)}${btn('del', '✕', w.id)}</div></div>`;
    };
    $('#wtOut').innerHTML = (all.length ? [...st('bought').sort((a, b) => (a.check || '').localeCompare(b.check || '')), ...st('watch')].map(row).join('') : '<p class="note" style="margin-top:0">Write down a share you like, the price you would pay and why. Later Roz asks if you were right, so you learn from your own choices.</p>')
      + (done.length ? `<details style="margin-top:10px"><summary class="note">Journal: right ${right} of ${done.length} times</summary><div class="rows">${done.sort((a, b) => (b.reviewed || '').localeCompare(a.reviewed || '')).map((w) => `<div class="row"><div>${esc(w.name)} <span class="xpill ${w.result === 'yes' ? 'ok' : w.result === 'no' ? 'warn' : ''}">${w.result === 'yes' ? 'right' : w.result === 'no' ? 'wrong' : 'partly right'}</span><small>${w.end ? `${p2(w.price)} to ${p2(w.end)} (${(chg(w, w.end) || 0).toFixed(1)}%)` : ''}${w.lesson ? ' · ' + esc(w.lesson) : ''}</small></div><span></span>${btn('del', '✕', w.id)}</div>`).join('')}</div></details>` : '');
    watchPrices();
  }
  // Opens the Add an investment form with the details filled in, for you to check and save.
  X.toHoldings = (v) => { location.hash = 'invest'; setTimeout(() => { R.resetInv(); R.setIKind('stock'); $('#iName').value = v.name || ''; $('#iSym').value = v.symbol || ''; $('#iUnits').value = v.units || ''; $('#iAmt').value = Math.round((v.amt || 0) * 100) / 100 || ''; $('#iDate').value = v.d || T(); $('#iForm').scrollIntoView({ behavior: 'smooth', block: 'center' }); R.toast('Check the details and tap Save'); }, 100); };
  function watchForm(w = {}) {
    const m = X.modal(`<h3>${w.id ? 'Edit' : 'Watch a share'}</h3><form class="form"><label class="w">Company<input name="name" maxlength="80" required autocomplete="off" value="${esc(w.name || '')}" placeholder="Type a name, then pick it below"></label><div class="w inv-res" id="wtRes"></div>
      <label>NSE symbol<input name="symbol" maxlength="30" value="${esc(w.symbol || '')}" placeholder="RELIANCE" autocapitalize="characters"></label><label>I would pay up to ₹<input name="target" type="number" min="0" step="0.05" inputmode="decimal" value="${esc(w.target || '')}"></label>
      <label class="w">Why do you like it?<textarea name="why" rows="2" maxlength="400" required placeholder="Sales growing, little debt, I use their product">${esc(w.why || '')}</textarea></label><label class="w">What would prove you wrong?<textarea name="wrong" rows="2" maxlength="400" placeholder="Profit falls two quarters in a row">${esc(w.wrong || '')}</textarea></label>
      <div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`), f = m.querySelector('form'), res = m.querySelector('#wtRes'); let tm;
    f.name.oninput = () => { clearTimeout(tm); const q = f.name.value.trim(); if (q.length < 2) { res.innerHTML = ''; return; } tm = setTimeout(async () => { try { const r = await R.api('/api/prices', { action: 'search', kind: 'stock', q }); if (f.name.value.trim() !== q) return; res.innerHTML = (r.results || []).slice(0, 5).map((x, i) => `<button type="button" data-i="${i}">${esc(x.name)}<small>${esc(x.symbol)}</small></button>`).join(''); res.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const x = r.results[+b.dataset.i]; f.name.value = x.name; f.symbol.value = x.symbol; res.innerHTML = ''; }; } catch (_) { res.innerHTML = ''; } }, 400); };
    f.onsubmit = async (e) => { e.preventDefault(); try { await X.save('watch', { ...w, name: f.name.value.trim(), symbol: f.symbol.value.trim().toUpperCase().replace(/\s+/g, ''), target: X.num(f.target.value), why: f.why.value.trim(), wrong: f.wrong.value.trim(), status: w.status || 'watch' }, w.id, w.check || null); pxAt = 0; m.close(); } catch (_) {} };
  }
  function boughtForm(w) {
    const m = X.modal(`<h3>You bought ${esc(w.name)}</h3><form class="form"><label>Price per share ₹<input name="price" type="number" min="0.05" step="0.05" inputmode="decimal" required value="${esc(px[w.symbol] || w.target || '')}"></label><label>How many<input name="qty" type="number" min="1" step="1" inputmode="numeric" required></label><label>Date<input name="on" type="date" required value="${T()}"></label><label>Ask me if I was right after<select name="mo">${opts([[3, '3 months'], [6, '6 months'], [12, '1 year'], [24, '2 years']], 12)}</select></label><div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
    m.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const f = e.target, check = X.addMonths(f.on.value, +f.mo.value); try { await X.save('watch', { ...w, status: 'bought', price: X.num(f.price.value), qty: X.num(f.qty.value), on: f.on.value, check }, w.id, check); m.close(); R.toast(`Roz will ask you on ${X.fmtD(check)}`); } catch (_) {} };
  }
  function reviewForm(w) {
    const now = px[w.symbol], m = X.modal(`<h3>Were you right about ${esc(w.name)}?</h3><p class="note"><b>You wrote:</b> ${esc(w.why)}</p>${w.wrong ? `<p class="note"><b>Wrong if:</b> ${esc(w.wrong)}</p>` : ''}<form class="form"><label>Price now ₹<input name="end" type="number" min="0" step="0.05" inputmode="decimal" required value="${esc(now || '')}"></label><label>Was your reason right?<select name="result">${opts([['yes', 'Yes'], ['part', 'Partly'], ['no', 'No']], '')}</select></label><label class="w">What did you learn?<textarea name="lesson" rows="2" maxlength="300"></textarea></label><p class="note w">Judge the reason, not just the price. A good reason can lose money for a while, and a bad one can get lucky.</p><div class="flex w"><button type="submit">Save to journal</button><button type="button" class="ghost" id="rvLater">Ask again in 6 months</button></div></form>`);
    m.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const f = e.target; try { await X.save('watch', { ...w, status: 'done', end: X.num(f.end.value), result: f.result.value, lesson: f.lesson.value.trim(), reviewed: T() }, w.id, T()); m.close(); } catch (_) {} };
    m.querySelector('#rvLater').onclick = async () => { const c = X.addMonths(T(), 6); try { await X.save('watch', { ...w, check: c }, w.id, c); m.close(); } catch (_) {} };
  }

  X.add({
    render() {
      if (!X.ready) return;
      if (S.view === 'money') { rPay(); rSafe(); }
      if (S.view === 'loans') rLvi();
      if (S.view === 'invest') { rGuide(); rNudge(); rWatch(); }
    },
    leave() { for (const id of ['xPlanGrid', 'xInvGrid', 'xLvi']) document.getElementById(id)?.remove(); for (const k of Object.keys(px)) delete px[k]; pxAt = 0; },
  });
})();
