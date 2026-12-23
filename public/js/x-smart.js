/* Roz personalisation, part 2: money that learns you.
   7 smart suggestions · 8 auto-fill your usual · 9 best and worst days · 10 you vs your own average · 12 festivals and seasons
   31 can I afford it · 32 needs vs wants · 33 money personality · 34 cash wallet · 35 UPI app split · 36 round-ups
   37 price memory · 38 "worth it?" check · 39 lend reminders · 40 gold and silver rates */
(function () {
  'use strict';
  const R = window.ROZ, X = window.ROZX;
  if (!R || !X) return;
  const { S, $, esc, inr } = R;
  const T = () => R.today();
  const ME = () => X.goals().me || {};
  const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const UPI = ['GPay', 'PhonePe', 'Paytm', 'BHIM', 'CRED', 'Amazon Pay', 'WhatsApp Pay', 'Bank app', 'Other'];
  const spends = (from, to) => X.txBetween(from, to).filter((t) => t.t === 'exp');
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\u0900-\u097f ]/g, ' ').replace(/\s+/g, ' ').trim();
  const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  const mode = (a) => { const c = {}; a.forEach((v) => { if (v) c[v] = (c[v] || 0) + 1; }); return Object.entries(c).sort((x, y) => y[1] - x[1])[0]?.[0] || ''; };

  /* ---------- the money form: needs vs wants, UPI app, auto-fill ---------- */
  function formBits() {
    if ($('#xNW')) return;
    const note = $('#tNote')?.closest('label'); if (!note) return;
    const wrap = document.createElement('div'); wrap.className = 'w xtxextra'; wrap.id = 'xNW';
    wrap.innerHTML = `<div class="seg" id="xNWseg" role="group" aria-label="Need or want"><button type="button" data-v="need">Need</button><button type="button" data-v="want">Want</button><button type="button" data-v="" class="on">Skip</button></div>
      <label id="xUpiWrap">UPI app<select id="xUpi"><option value="">Which app?</option>${UPI.map((u) => `<option>${u}</option>`).join('')}</select></label>
      <span class="note" id="xFill" aria-live="polite"></span>`;
    note.before(wrap);
    $('#xNWseg').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $('#xNWseg').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); };
    const upiShow = () => { $('#xUpiWrap').hidden = !(S.type === 'exp' && $('#tMode').value === 'UPI'); $('#xNWseg').hidden = S.type !== 'exp'; };
    $('#tMode').addEventListener('change', upiShow); document.getElementById('tTypeSeg')?.addEventListener('click', () => setTimeout(upiShow, 0)); upiShow();
    $('#xUpi').value = localStorage.getItem('roz-upi') || '';
    // 8. auto-fill your usual amount, category and payment for an app you use often
    $('#tApp').addEventListener('change', autofill); $('#tApp').addEventListener('blur', autofill);
  }
  function autofill() {
    if (S.editing || S.type !== 'exp') return; const app = norm($('#tApp').value); if (!app) return;
    const past = spends(R.addDays(T(), -90), T()).filter((t) => norm(t.app) === app); if (past.length < 2) { $('#xFill').textContent = ''; return; }
    const amt = median(past.map((t) => t.amt)), cat = mode(past.map((t) => t.cat)), md = mode(past.map((t) => t.mode)), upi = mode(past.map((t) => t.extra?.upi)), nw = mode(past.map((t) => t.extra?.nw));
    if (!$('#tAmt').value) $('#tAmt').value = Math.round(amt);
    if (cat) $('#tCat').value = cat; if (md) { $('#tMode').value = md; $('#tMode').dispatchEvent(new Event('change')); } if (upi) $('#xUpi').value = upi;
    if (nw) $('#xNWseg').querySelector(`[data-v="${nw}"]`)?.click();
    $('#xFill').textContent = `Filled from your usual at ${past[0].app} (${past.length} times in 3 months).`;
  }
  X.txExtra = (type) => {
    const ex = {}; if (type !== 'exp') return ex;
    const nw = $('#xNWseg .on')?.dataset.v; if (nw) ex.nw = nw;
    if ($('#tMode')?.value === 'UPI' && $('#xUpi')?.value) { ex.upi = $('#xUpi').value; localStorage.setItem('roz-upi', ex.upi); }
    const ru = ME().roundUp; if (ru) { const amt = +$('#tAmt').value || 0, r = Math.ceil(amt / ru) * ru - amt; if (r > 0 && r < ru) ex.ru = Math.round(r * 100) / 100; }
    if (S.editing) { const old = (S.months[S.editing.ym]?.tx || {})[S.editing.id]; if (old?.extra?.worth) ex.worth = old.extra.worth; }
    return ex;
  };
  X.fillTxExtra = (t) => { const nw = t.extra?.nw || ''; $('#xNWseg')?.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === nw)); if ($('#xUpi')) $('#xUpi').value = t.extra?.upi || ''; $('#tMode')?.dispatchEvent(new Event('change')); };
  X.resetTxExtra = () => { $('#xNWseg')?.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === '')); if ($('#xFill')) $('#xFill').textContent = ''; };
  // 37. price memory: after you save a spend, compare with the last time you bought the same thing
  X.afterTx = (e, id, wasEdit) => {
    if (wasEdit || e.t !== 'exp') return;
    const key = norm(e.note) || ''; if (!key || key.length < 3) return;
    const prev = spends(R.addDays(e.d, -180), e.d).filter((t) => t.id !== id && norm(t.note) === key && (!e.app || !t.app || norm(t.app) === norm(e.app))).sort((a, b) => b.d.localeCompare(a.d))[0];
    if (!prev || !prev.amt) return; const ch = (e.amt - prev.amt) / prev.amt * 100;
    if (Math.abs(ch) >= 3) setTimeout(() => R.toast(`Price memory: ${e.note} was ${inr(prev.amt)} on ${R.nice(prev.d)}, now ${inr(e.amt)} (${ch > 0 ? '+' : ''}${Math.round(ch)}%)`), 2600);
  };

  /* ---------- 7. smart suggestions (Today) ---------- */
  function rSuggest() {
    const el = X.pan('today', 'xSuggest'), h = new Date().getHours(), out = [];
    const slot = h >= 7 && h < 11 ? 'Breakfast' : h >= 12 && h < 16 ? 'Lunch' : h >= 16 && h < 19 ? 'Snack' : h >= 19 && h < 23 ? 'Dinner' : '';
    if (slot && !R.mealsOn(T()).some((m) => m.m === slot)) {
      let last = null; for (let i = 1; i <= 14 && !last; i++) last = R.mealsOn(R.addDays(T(), -i)).find((m) => m.m === slot);
      out.push(`<div class="xsug"><span>🍽 Log ${slot.toLowerCase()}?${last ? ` Last time: ${esc(last.name)} (${R.num(last.kcal)} kcal).` : ''}</span>${last ? `<button type="button" class="sm" data-same="${esc(last.d)}|${esc(last.id)}">Same again</button>` : ''}<a class="xlink" href="#food">Add</a></div>`);
    }
    const past = spends(R.addDays(T(), -42), R.addDays(T(), -1)).filter((t) => t.ts && Math.abs(new Date(t.ts).getHours() - h) <= 1 && new Date(t.d + 'T00:00').getDay() === new Date().getDay());
    const app = mode(past.map((t) => t.app)), n = past.filter((t) => t.app === app).length;
    if (app && n >= 2 && !R.txOn(T()).some((t) => t.app === app)) { const amt = median(past.filter((t) => t.app === app).map((t) => t.amt)); out.push(`<div class="xsug"><span>💸 On ${WD[new Date().getDay()]}s around now you often spend about ${inr(amt)} at ${esc(app)}.</span><button type="button" class="sm" data-pre="${esc(app)}|${Math.round(amt)}">Log it</button></div>`); }
    if (h >= 20 && !R.stepsOn(T())) out.push('<div class="xsug"><span>👟 Add today\'s steps before bed.</span><a class="xlink" href="#move">Add steps</a></div>');
    const wtr = +((S.months[R.ymOf(T())] || {}).water || {})[T().slice(8)] || 0; if (h >= 15 && wtr < (R.G().water || 2500) / 2) out.push(`<div class="xsug"><span>💧 ${R.num(wtr)} ml of water so far. Have a glass now.</span><a class="xlink" href="#move">Add water</a></div>`);
    const bed = X.bedtime && X.bedtime(); if (h >= 20 && bed) out.push(`<div class="xsug"><span>🌙 To wake at ${esc(ME().wake || '07:00')} rested, aim to sleep by ${bed}.</span></div>`);
    el.classList.toggle('xquiet', !out.length);
    el.innerHTML = X.h('Suggested for now') + (out.length ? out.join('') : '<p class="note" style="margin:0">All caught up. Nice.</p>');
    el.onclick = async (e) => {
      const s = e.target.closest('[data-same]'), p = e.target.closest('[data-pre]');
      if (s) { const [d, id] = s.dataset.same.split('|'), m = R.mealsOn(d).find((x) => x.id === id); if (!m) return; const { id: _i, ts, ...rest } = m; await R.put(R.ymOf(T()), { meals: { [R.newId()]: { ...rest, d: T(), ts: new Date().toISOString() } } }); R.toast(m.name + ' added'); }
      if (p) { const [a, amt] = p.dataset.pre.split('|'); location.hash = 'money'; setTimeout(() => { $('#tApp').value = a; $('#tAmt').value = amt; autofill(); $('#tAmt').scrollIntoView({ block: 'center' }); $('#tAmt').focus(); }, 120); }
    };
  }

  /* ---------- 31. can I afford it? ---------- */
  function rAfford() {
    const el = X.pan('money', 'xAfford');
    if (el.dataset.on) return; el.dataset.on = 1;
    el.innerHTML = `${X.h('Can I afford it?')}<form class="flex" id="afF"><input name="p" type="number" min="1" inputmode="numeric" placeholder="Price ₹" required style="flex:1"><input name="w" maxlength="40" placeholder="What (optional)" style="flex:1"><button type="submit">Check</button></form><div id="afOut" style="margin-top:10px"></div>`;
    $('#afF').onsubmit = (e) => {
      e.preventDefault(); const price = X.num(e.target.p.value), what = e.target.w.value.trim() || 'this';
      const ym = R.ymOf(T()), plan = (S.months[ym] || {}).plan, budget = plan ? plan.spend + (plan.extra || 0) : R.G().budget;
      const spent = R.sum(R.list(ym, 'tx').filter((t) => t.t === 'exp' && t.pot !== 'other' && t.pot !== 'savings')), left = budget - spent;
      const end = R.lastDay(ym), bills = (S.rec || []).filter((r) => r.active && r.type === 'exp' && r.due >= T() && r.due <= end).reduce((a, r) => a + r.amt, 0);
      const emis = (S.loans || []).filter((l) => l.status === 'active' && l.kind !== 'card_emi' && l.next && l.next >= T() && l.next <= end).reduce((a, l) => a + (l.kind === 'card' ? (l.min || 0) : l.emi || 0), 0);
      const free = left - bills - emis, days = +end.slice(8) - +T().slice(8) + 1, cushion = days * 200;
      let v, cls, tip;
      if (price <= free - cushion) { v = 'Yes, comfortably.'; cls = 'good'; tip = `After it you still have ${inr(free - price)} for ${days} days.`; }
      else if (price <= free) { v = 'Yes, but it will be tight.'; cls = 'tip'; tip = `You'd have only ${inr(free - price)} left for ${days} days. Maybe wait for your salary${ME().payday ? ' on the ' + ME().payday + 'th' : ''}.`; }
      else { const per = Math.max(500, Math.round(((price - Math.max(0, free)) / 3) / 100) * 100); v = 'Better to wait.'; cls = 'warn'; tip = `It is ${inr(price - Math.max(0, free))} more than you have free this month. Put aside ${inr(per)} a month and you can buy it in about ${Math.ceil(price / per)} months, or add it as a sinking fund.`; }
      $('#afOut').innerHTML = `<div class="ins"><div class="${cls}"><b>${esc(what[0].toUpperCase() + what.slice(1))} for ${inr(price)}: ${v}</b>${esc(tip)}<br><span class="note">Left this month ${inr(left)}${bills ? `, bills to come ${inr(bills)}` : ''}${emis ? `, EMIs to come ${inr(emis)}` : ''}.</span></div></div>`;
    };
  }

  /* ---------- 32, 35, 36, 38: this month's money habits (Money) ---------- */
  function rHabits() {
    const el = X.pan('money', 'xMoneyHabits'), ym = R.ymOf(T()), tx = R.list(ym, 'tx').filter((t) => t.t === 'exp');
    const need = R.sum(tx.filter((t) => t.extra?.nw === 'need')), want = R.sum(tx.filter((t) => t.extra?.nw === 'want')), tag = need + want;
    const upi = {}; tx.filter((t) => t.mode === 'UPI').forEach((t) => { const k = t.extra?.upi || 'Not set'; upi[k] = (upi[k] || 0) + t.amt; });
    const ru = R.sum(tx.map((t) => ({ amt: t.extra?.ru || 0 }))), moved = (ME().ruMoved || {})[ym] || 0;
    const big = Math.max(2000, (R.G().budget || 30000) * 0.1);
    const ask = spends(R.addDays(T(), -30), R.addDays(T(), -7)).filter((t) => t.amt >= big && ['shop', 'outing', 'food', 'other', 'care'].includes(t.cat) && !t.extra?.worth).slice(0, 2);
    const asked = spends(R.addDays(T(), -365), T()).filter((t) => t.extra?.worth), regret = asked.filter((t) => t.extra.worth === 'no').length;
    el.innerHTML = `${X.h('Your money habits this month')}
      <div class="xsplit"><div><span class="lbl">Needs vs wants</span>${tag ? `<div class="xnw"><i style="width:${need / tag * 100}%"></i></div><div class="note">Needs ${inr(need)} · Wants ${inr(want)} (${Math.round(want / tag * 100)}%)${tag < R.sum(tx) ? ` · ${inr(R.sum(tx) - tag)} not tagged` : ''}</div>` : '<div class="note">Tap Need or Want when you add a spend.</div>'}</div>
      <div><span class="lbl">UPI apps</span>${Object.keys(upi).length ? `<div class="note">${Object.entries(upi).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${esc(k)} ${inr(v)}`).join(' · ')}</div>` : '<div class="note">Pick the UPI app when you pay by UPI.</div>'}</div>
      <div><span class="lbl">Round-ups</span>${ME().roundUp ? `<div class="note">${inr(ru)} rounded up this month (to the next ₹${ME().roundUp}).${ru - moved >= 1 && (S.goals || []).length ? ` <button type="button" class="sm" id="ruMove">Move ${inr(ru - moved)} to a goal</button>` : moved ? ` ${inr(moved)} moved to goals.` : ''}</div>` : '<div class="note">Round every spend up and save the change.</div>'}
        <select id="ruSet" aria-label="Round up to">${[[0, 'Round-ups off'], [10, 'Round up to ₹10'], [50, 'Round up to ₹50'], [100, 'Round up to ₹100']].map(([v, t]) => `<option value="${v}" ${(ME().roundUp || 0) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
      ${ask.map((t) => `<div class="xsug"><span>🛍 A week ago: ${esc(t.app || R.catName(t.cat))} ${inr(t.amt)}. Worth it?</span><span class="flex"><button type="button" class="sm" data-worth="yes|${t.id}|${t.d}">Yes</button><button type="button" class="ghost sm" data-worth="meh|${t.id}|${t.d}">Meh</button><button type="button" class="ghost sm" data-worth="no|${t.id}|${t.d}">No</button></span></div>`).join('')}
      ${asked.length >= 3 ? `<p class="note" style="margin:6px 0 0">You said "no" to ${regret} of ${asked.length} big buys you rated. ${regret / asked.length >= 0.3 ? 'Try waiting 48 hours before your next big buy.' : 'Your big buys are mostly worth it.'}</p>` : ''}`;
    $('#ruSet').onchange = (e) => X.saveGoals({ me: { ...ME(), roundUp: +e.target.value || 0 } }).catch(() => {});
    $('#ruMove')?.addEventListener('click', async () => {
      const m = X.modal(`<h3>Move round-ups to a goal</h3><form class="form"><label class="w">Goal<select name="g">${S.goals.map((g) => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}</select></label><div class="flex w"><button type="submit">Move ${inr(ru - moved)}</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
      m.querySelector('form').onsubmit = async (ev) => {
        ev.preventDefault(); const g = S.goals.find((x) => x.id === ev.target.g.value); if (!g) return;
        const { error } = await S.sb.from('money_goals').update({ saved: (+g.saved || 0) + (ru - moved) }).eq('id', g.id); if (error) { R.failed(error); return; }
        g.saved = (+g.saved || 0) + (ru - moved); await X.saveGoals({ me: { ...ME(), ruMoved: { ...(ME().ruMoved || {}), [ym]: ru } } }); m.close(); R.toast('Moved to ' + g.name); X.celebrate && X.celebrate('Round-ups saved!');
      };
    });
    el.onclick = async (e) => {
      const b = e.target.closest('[data-worth]'); if (!b) return; const [w, id, d] = b.dataset.worth.split('|'), ym2 = R.ymOf(d), t = (S.months[ym2]?.tx || {})[id]; if (!t) return;
      await R.put(ym2, { tx: { [id]: { ...t, extra: { ...(t.extra || {}), worth: w } } } }); R.toast('Thanks, noted');
    };
  }

  /* ---------- 34. cash wallet ---------- */
  function rCash() {
    const el = X.pan('money', 'xCash'), ins = X.of('cash').sort((a, b) => (a.d || '').localeCompare(b.d || ''));
    const start = ins[0]?.d, added = R.sum(ins.map((c) => ({ amt: c.amt })));
    const used = start ? R.sum(spends(start, T()).filter((t) => t.mode === 'Cash')) : 0, bal = added - used;
    el.innerHTML = `${X.h('Cash in hand', '<button type="button" class="ghost sm" id="cwAdd">Took out cash</button><button type="button" class="ghost sm" id="cwCount">Count it</button>')}
      ${start ? `<div class="flex" style="align-items:baseline"><b style="font-size:26px;color:${bal < 0 ? 'var(--red)' : 'var(--ink)'}">${inr(bal)}</b><span class="note">in your wallet, going by your entries</span></div><p class="note" style="margin:0">${inr(added)} taken out since ${R.nice(start)}, ${inr(used)} spent in cash.</p>`
        : '<p class="note" style="margin:0">Add the cash you take out (ATM, from home), and spends paid in Cash come off it. Count your wallet now and then to keep it right.</p>'}`;
    const addCash = (title, def, fn) => { const m = X.modal(`<h3>${title}</h3><form class="form"><label class="w">Amount ₹<input name="a" type="number" inputmode="numeric" required value="${def ?? ''}"></label><div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`); m.querySelector('form').onsubmit = async (e) => { e.preventDefault(); try { await fn(X.num(e.target.a.value)); m.close(); } catch (_) {} }; };
    $('#cwAdd').onclick = () => addCash('Cash taken out', '', (a) => X.save('cash', { amt: a, note: 'withdrawal' }, null, T()));
    $('#cwCount').onclick = () => addCash('How much cash do you have now?', Math.max(0, Math.round(bal)), (a) => X.save('cash', { amt: a - bal, note: 'counted' }, null, T()));
  }

  /* ---------- 39. lend reminders (Today) ---------- */
  function rLend() {
    const el = X.pan('today', 'xLend'), by = {};
    for (const s of X.of('split')) for (const l of s.lines || []) if (!l.done && l.amt > 0) { const k = l.n.trim(); (by[k] = by[k] || { amt: 0, since: s.d }); by[k].amt += l.amt; if (s.d < by[k].since) by[k].since = s.d; }
    const old = Object.entries(by).filter(([, v]) => R.daysTo(v.since) <= -14);
    el.classList.toggle('xquiet', !Object.keys(by).length);
    el.innerHTML = X.h('Money people owe you') + (Object.keys(by).length ? Object.entries(by).map(([n, v]) => `<div class="xsug"><span><b>${esc(n)}</b> owes you ${inr(v.amt)} since ${R.nice(v.since)}${R.daysTo(v.since) <= -14 ? ' ⏰' : ''}</span><a class="xlink" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(`Hi ${n}, just a gentle reminder about the ₹${Math.round(v.amt)} from ${R.nice(v.since)}. No rush, thanks! 🙂`)}">Remind on WhatsApp</a></div>`).join('') + (old.length ? '<p class="note" style="margin:6px 0 0">⏰ = more than 2 weeks. A friendly nudge is fine.</p>' : '') : '<p class="note" style="margin:0">Nobody owes you anything. Lend money with Split on the Money tab.</p>');
  }

  /* ---------- 9, 10, 33: patterns in Reports ---------- */
  function rPatterns() {
    if (S.view !== 'reports') return;
    const el = X.pan('reports', 'xPatterns', { wide: true }), from = R.addDays(T(), -84), sp = spends(from, R.addDays(T(), -1));
    const days = [...Array(84)].map((_, i) => R.addDays(from, i)), byW = [0, 1, 2, 3, 4, 5, 6].map((w) => { const ds = days.filter((d) => new Date(d + 'T00:00').getDay() === w); return { w, spend: R.sum(sp.filter((t) => new Date(t.d + 'T00:00').getDay() === w)) / Math.max(1, ds.length), steps: ds.map(R.stepsOn).filter(Boolean) }; });
    const mx = Math.max(1, ...byW.map((b) => b.spend)), hi = byW.slice().sort((a, b) => b.spend - a.spend)[0], lo = byW.slice().sort((a, b) => a.spend - b.spend)[0];
    const st = byW.map((b) => ({ w: b.w, v: b.steps.length ? b.steps.reduce((a, c) => a + c, 0) / b.steps.length : 0 })), walk = st.slice().sort((a, b) => b.v - a.v)[0];
    // 10. this month vs your own 6-month average
    const cur = R.ymOf(T()), dayN = +T().slice(8), dim = +R.lastDay(cur).slice(8), months = []; let ym = cur; for (let i = 0; i < 6; i++) { ym = R.prevYm(ym); months.push(ym); }
    const past = spends(months[5] + '-01', R.lastDay(months[0])), avgCat = {}; past.forEach((t) => avgCat[t.cat] = (avgCat[t.cat] || 0) + t.amt / 6);
    const now = {}; R.list(cur, 'tx').filter((t) => t.t === 'exp').forEach((t) => now[t.cat] = (now[t.cat] || 0) + t.amt);
    const bench = Object.keys({ ...avgCat, ...now }).map((c) => ({ c, now: now[c] || 0, pace: (now[c] || 0) / dayN * dim, avg: avgCat[c] || 0 })).filter((b) => b.avg > 300 || b.now > 300).sort((a, b) => (b.pace - b.avg) - (a.pace - a.avg)).slice(0, 6);
    // 33. money personality
    const m3 = [months[0], months[1], months[2]].filter((m) => S.months[m]), inc = R.sum(m3.flatMap((m) => R.list(m, 'tx').filter((t) => t.t === 'inc'))), sav = R.sum(m3.flatMap((m) => R.list(m, 'tx').filter((t) => t.t === 'sav'))), ex3 = m3.flatMap((m) => R.list(m, 'tx').filter((t) => t.t === 'exp'));
    const small = ex3.filter((t) => t.amt < 300 && ['food', 'grocery', 'shop'].includes(t.cat)).length / Math.max(1, m3.length), plans = m3.filter((m) => S.months[m]?.plan).length, rate = inc ? sav / inc : 0;
    let p; if (!m3.length || !ex3.length) p = null; else if (rate >= 0.25) p = ['The Saver 🐿', 'You put away a good share of what you earn. Make sure some of it is invested, not just sitting in the bank, and allow yourself small treats guilt-free.'];
    else if (small >= 25) p = ['The Tapper 📱', `About ${Math.round(small)} small app orders a month add up. Try a "two orders a week" rule and see what you save.`];
    else if (plans >= 2) p = ['The Planner 📋', 'You plan your months. Next step: automate saving on payday so the plan runs by itself.'];
    else if (rate < 0.1) p = ['The Spender 🎈', 'Most money goes out as it comes in. Start tiny: save ₹500 on payday before you spend anything.'];
    else p = ['The Balancer ⚖️', 'You keep a steady middle path. Raise your saving by 2% each quarter without noticing.'];
    el.innerHTML = `<h3>Your patterns</h3>
      <div class="xwk">${byW.map((b) => `<div title="${WD[b.w]}: ${inr(b.spend)} a day"><i style="height:${Math.max(3, b.spend / mx * 100)}%"></i><span>${WD[b.w].slice(0, 2)}</span></div>`).join('')}</div>
      <p class="note">${sp.length ? `You spend the most on <b>${WD[hi.w]}s</b> (about ${inr(hi.spend)} a day) and the least on ${WD[lo.w]}s (${inr(lo.spend)}).` : 'Add spends for a few weeks to see your pattern.'}${walk?.v ? ` You walk most on <b>${WD[walk.w]}s</b> (${R.num(walk.v)} steps).` : ''}</p>
      <h3 style="margin-top:12px">This month vs your usual</h3>${bench.length ? '<div class="rows">' + bench.map((b) => { const d = b.avg ? (b.pace - b.avg) / b.avg * 100 : 100; return `<div class="row"><div>${esc(R.catName(b.c))}<small>${inr(b.now)} so far · on pace for ${inr(b.pace)} · usual ${inr(b.avg)}</small></div><b style="color:${d > 15 ? 'var(--red)' : d < -15 ? 'var(--ok)' : 'var(--mut)'}">${d > 0 ? '+' : ''}${Math.round(d)}%</b><span></span></div>`; }).join('') + '</div>' : '<p class="note">Needs a couple of months of entries.</p>'}
      ${p ? `<h3 style="margin-top:12px">Your money personality: ${p[0]}</h3><p class="note" style="margin:0">${esc(p[1])}</p>` : ''}`;
  }

  /* ---------- 12. festivals and seasons ---------- */
  const FEST = [['2026-12-25', 'Christmas', 3000], ['2027-01-01', 'New Year', 2000], ['2027-01-14', 'Makar Sankranti / Pongal / Lohri', 2000], ['2027-03-10', 'Eid ul-Fitr', 5000], ['2027-03-22', 'Holi', 2500], ['2027-04-01', 'School fees and new books (April)', 25000], ['2027-05-17', 'Eid al-Adha', 5000], ['2027-07-31', 'Income tax return due', 0], ['2027-08-17', 'Raksha Bandhan', 2000], ['2027-08-25', 'Janmashtami', 1000], ['2027-09-04', 'Ganesh Chaturthi', 3000], ['2027-09-12', 'Onam', 4000], ['2027-09-30', 'Navratri begins', 3000], ['2027-10-09', 'Dussehra', 2000], ['2027-10-29', 'Diwali', 15000], ['2027-10-31', 'Bhai Dooj', 2000], ['2027-11-04', 'Chhath Puja', 3000], ['2027-11-14', 'Wedding season (Nov to Feb): gifts and travel', 20000], ['2027-12-25', 'Christmas', 3000]];
  function rFest() {
    const el = X.pan('money', 'xFest'), funds = new Set(X.of('fund').map((f) => f.name)), soon = FEST.filter(([d]) => d >= T() && R.daysTo(d) <= 120).slice(0, 5);
    el.innerHTML = X.h('Festivals and seasons ahead') + (soon.length ? soon.map(([d, n, amt]) => `<div class="xsug"><span><b>${esc(n)}</b> · ${R.nice(d)} (${R.whenTxt(d)})${amt ? ` · usually ${inr(amt)}+` : ''}</span>${amt && !funds.has(n) ? `<button type="button" class="ghost sm" data-fest="${esc(d)}|${esc(n)}|${amt}">Plan it</button>` : funds.has(n) ? '<span class="note">planned ✓</span>' : ''}</div>`).join('') + '<p class="note" style="margin:6px 0 0">Dates can move by a day in your state. "Plan it" makes a sinking fund.</p>' : '<p class="note">Nothing big in the next 4 months.</p>');
    el.onclick = async (e) => { const b = e.target.closest('[data-fest]'); if (!b) return; const [d, n, a] = b.dataset.fest.split('|'); try { await X.save('fund', { name: n, target: +a, due: d, saved: 0, every: 'once' }, null, d); R.toast('Sinking fund added for ' + n); } catch (_) {} };
  }

  /* ---------- 40. gold and silver rates ---------- */
  let metals = null, metalsAt = 0, metalsBusy = false;
  async function rMetals() {
    const el = X.pan('invest', 'xMetals'), m = ME();
    if (!metals && !metalsBusy && Date.now() - metalsAt > 60e3) { metalsBusy = true; metalsAt = Date.now(); try { metals = await R.api('/api/prices', { action: 'metals' }); } catch (_) { metals = null; } metalsBusy = false; if (S.view === 'invest') return rMetals(); }
    const g = +m.goldG || 0, s = +m.silverG || 0, kt = m.goldKt || 24, pg = metals ? metals.gold24 * (kt / 24) : 0;
    el.innerHTML = `${X.h('Gold and silver', '<button type="button" class="ghost sm" id="mtEdit">My grams</button>')}
      ${metals ? `<div class="trio xtrio"><div><span class="lbl">Gold 24k, 1 g</span><b>${inr(metals.gold24)}</b><span class="note">22k ${inr(metals.gold24 * 22 / 24)}</span></div><div><span class="lbl">Silver, 1 kg</span><b>${inr(metals.silver * 1000)}</b><span class="note">${inr(metals.silver)} a gram</span></div><div><span class="lbl">Your metal</span><b>${inr(g * pg + s * metals.silver)}</b><span class="note">${g ? g + ' g gold (' + kt + 'k)' : ''}${g && s ? ', ' : ''}${s ? s + ' g silver' : g ? '' : 'add your grams'}</span></div></div>
        <p class="note" style="margin:0">India rate worked out from world prices, with import duty and 3% GST added. Jewellers' rates differ a little, and making charges are extra. Updated ${metals.at ? R.nice(metals.at.slice(0, 10)) : 'today'}.</p>` : '<p class="note">Rates are not available right now.</p>'}`;
    $('#mtEdit').onclick = () => {
      const md = X.modal(`<h3>Your gold and silver</h3><form class="form"><label>Gold grams<input name="g" type="number" min="0" step="0.1" inputmode="decimal" value="${esc(m.goldG || '')}"></label><label>Gold purity<select name="k"><option value="24">24k</option><option value="22" ${kt === 22 ? 'selected' : ''}>22k (jewellery)</option><option value="18" ${kt === 18 ? 'selected' : ''}>18k</option></select></label><label>Silver grams<input name="s" type="number" min="0" step="1" inputmode="numeric" value="${esc(m.silverG || '')}"></label><div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
      md.querySelector('form').onsubmit = async (e) => { e.preventDefault(); try { await X.saveGoals({ me: { ...ME(), goldG: +e.target.g.value || 0, goldKt: +e.target.k.value, silverG: +e.target.s.value || 0 } }); md.close(); } catch (_) {} };
    };
  }

  X.add({
    enter() { S.txExtraOk = false; S.sb.from('transactions').select('extra').limit(1).then((r) => { S.txExtraOk = !r.error; }, () => {}); },
    render() {
      if (!X.ready) return; formBits();
      if (S.view === 'today') { rSuggest(); rLend(); }
      if (S.view === 'money') { rAfford(); rHabits(); rCash(); rFest(); }
      if (S.view === 'invest') rMetals();
      rPatterns();
    },
    leave() { document.getElementById('xAfford')?.removeAttribute('data-on'); metals = null; },
  });
})();
