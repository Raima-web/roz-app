/* Roz add-ons, part 10: the calendar. One place for to-dos, reminders, bills, EMIs, card bills, SIPs, salary, insurance,
   IPO dates, share check-ins, birthdays, warranties and tax dates. It reads them from their own tabs, so nothing is
   entered twice. To-dos can have a date, a time and repeat. */
(function () {
  'use strict';
  const R = window.ROZ, X = window.ROZX;
  if (!R || !X) return;
  const { S, $, esc, inr } = R;
  const T = () => R.today();
  const opts = (list, cur) => list.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(cur ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const GROUPS = { todo: ['To-dos', '#8a7cb0'], out: ['Bills and EMIs', 'var(--red)'], inv: ['Investing and IPOs', 'var(--ok)'], inc: ['Salary', 'var(--yel)'], other: ['Birthdays, tax, other', '#7c8794'] };
  X.time12 = (t) => { const [h, m] = String(t).split(':').map(Number); return isNaN(h) ? '' : `${(h % 12) || 12}${m ? ':' + R.pad(m) : ''} ${h >= 12 ? 'PM' : 'AM'}`; };
  let ym = '', day = '', off = new Set();

  /* ---------- repeating dates ---------- */
  // The k-th repeat after the first date. Counting from the first date keeps "the 31st" on the last day of short months.
  const nth = (d, every, k) => every === 'day' ? R.addDays(d, k) : every === 'week' ? R.addDays(d, 7 * k) : X.addMonths(d, k * (every === 'year' ? 12 : 1));
  const STEP = { day: 1, week: 7, month: 28, year: 365 };
  function dates(d, every, from, to) {
    if (!d) return []; if (!every || every === 'once') return d >= from && d <= to ? [d] : [];
    const out = [], gap = (Date.parse(from) - Date.parse(d)) / 864e5; let k = Math.max(0, Math.floor(gap / (every === 'month' ? 31 : every === 'year' ? 366 : STEP[every])) - 1);
    for (let i = 0; i < 800; i++, k++) { const x = nth(d, every, k); if (x > to) break; if (x >= from) out.push(x); }
    return out;
  }
  X.todoDone = async (t) => {
    if (!t.every) return X.save('todo', { ...t, done: !t.done, doneOn: t.done ? '' : T() }, t.id, t.due || t.d);
    const base = t.first || t.due; let k = 0, nx = base; const past = t.due > T() ? t.due : T(); while (nx <= past && k < 5000) nx = nth(base, t.every, ++k);
    await X.save('todo', { ...t, first: base, due: nx, log: [...(t.log || []), T()].slice(-60) }, t.id, nx); R.toast('Done. Next on ' + X.fmtD(nx));
  };

  /* ---------- everything that happens between two dates ---------- */
  X.events = (from, to) => {
    const out = [], put = (d, g, title, o = {}) => { if (d && d >= from && d <= to) out.push({ d, g, title, ...o }); };
    for (const t of X.of('todo')) {
      if (!t.due && !t.done) continue;
      if (t.done) { put(t.doneOn, 'todo', t.text, { done: true, id: t.id, sub: 'done' }); continue; }
      for (const d of dates(t.due, '', from, to)) put(d, 'todo', t.text, { id: t.id, time: t.time, sub: t.note, first: true, every: t.every });
      if (t.every) { const base = t.first || t.due; for (const d of dates(base, t.every, from, to)) if (d > t.due) put(d, 'todo', t.text, { id: t.id, time: t.time, sub: t.note, every: t.every }); for (const d of t.log || []) put(d, 'todo', t.text, { done: true, sub: 'done' }); }
    }
    for (const r of (S.rec || []).filter((r) => r.active)) { if (r.type === 'exp') { let d = r.due; for (let i = 0; i < 120 && d <= to; i++) { put(d, 'out', r.name, { amt: r.amt, sub: r.auto ? 'bill, added by itself' : 'bill', href: '#money' }); d = R.advance(d, r.every); } } }
    for (const l of (S.loans || []).filter((l) => l.status === 'active' && l.bal > 0 && l.next)) {
      if (l.kind === 'card') { const emiPart = (S.loans || []).filter((x) => x.kind === 'card_emi' && x.card === l.id && x.status === 'active' && x.bal > 0 && x.emi > 0 && x.next && x.next <= l.next).reduce((a, x) => a + Math.min(x.emi, x.bal), 0), rest = Math.max(0, l.bal - emiPart);
        /* the card bill holds this month's card EMIs; they are shown on their own below, so here only the rest of the bill */
        if (rest > 0 || !emiPart) put(l.next, 'out', l.name, { amt: rest, sub: (emiPart ? 'card bill without EMIs, ' + inr(l.bal) + ' in all' : 'card bill') + (l.min ? ', minimum ' + inr(l.min) : ''), href: '#loans' }); continue; }
      if (!(l.emi > 0)) continue; const p = R.payoff(l.bal, l.rate, l.emi), n = isFinite(p.m) ? p.m : 600, first = l.dueDay ? l.next.slice(0, 8) + R.pad(Math.min(l.dueDay, +R.lastDay(l.next.slice(0, 7)).slice(8))) : l.next;
      for (let i = 0; i < n; i++) { let d = i ? X.addMonths(first.slice(0, 8) + '01', i) : l.next; if (i) d = d.slice(0, 8) + R.pad(Math.min(l.dueDay || +l.next.slice(8), +R.lastDay(d.slice(0, 7)).slice(8))); if (d > to) break; if (l.kind === 'card_emi') { const c = (S.loans || []).find((x) => x.id === l.card); const onBill = c && c.status === 'active' && c.next && d <= c.next; if (onBill && d < c.next) continue; put(onBill ? c.next : d, 'out', l.name, { amt: Math.min(l.emi, l.bal * 1.02), sub: 'card EMI' + (c ? ' on ' + c.name : '') + ', paid with the card bill, auto-debit' + (i === n - 1 ? ', the last one' : ''), href: '#loans' }); continue; } put(d, 'out', l.name, { amt: Math.min(l.emi, l.bal * 1.02), sub: 'EMI' + (l.auto ? ', auto-debit' : '') + (i === n - 1 ? ', the last one' : ''), href: '#loans' }); }
    }
    for (const p of (S.lpay || []).filter((p) => p.d < T())) { const l = (S.loans || []).find((x) => x.id === p.loan); if (l && ['emi', 'extra', 'card_pay'].includes(p.kind)) put(p.d, 'out', l.name, { amt: p.amt, done: true, sub: 'paid' }); }
    for (const p of X.of('policy')) for (const d of (() => { const o = [], s = X.policyMonths[p.every] || 12; for (let i = 0; i < 60; i++) { const x = X.addMonths(p.due, i * s); if (x > to) break; o.push(x); } return o; })()) put(d, 'out', p.name, { amt: p.premium, sub: 'insurance', href: '#invest' });
    for (const f of X.of('fund')) put(f.due, 'out', f.name, { amt: f.target, sub: `sinking fund, ${inr(f.saved || 0)} ready`, href: '#money' });
    for (const h of (S.inv || []).filter((h) => h.sip > 0 && h.sipNext)) for (const d of dates(h.sipNext, 'month', from, to)) put(d, 'inv', h.name, { amt: h.sip, out: true, sub: 'SIP', href: '#invest' });
    const listed = X.ipoList ? X.ipoList() : [];
    for (const i of X.of('ipo').filter((i) => ['plan', 'applied', 'allotted'].includes(i.status))) {
      if (i.status === 'plan') { put(i.open, 'inv', i.name + ' IPO opens', { sub: 'you are thinking about it', ipo: i.name }); put(i.close, 'inv', i.name + ' IPO closes', { sub: 'apply and approve UPI before 5 PM', ipo: i.name }); }
      if (i.status === 'applied') put(i.allot, 'inv', i.name + ' allotment', { sub: `${inr(i.amt || 0)} blocked`, ipo: i.name });
      if (i.status !== 'plan') put(i.listing, 'inv', i.name + ' lists', { sub: 'first trading day', ipo: i.name });
    }
    for (const o of listed.filter((o) => !o.tracked && ['open', 'upcoming'].includes(o.stage))) { if (o.close) put(o.close, 'inv', o.name + ' IPO closes', { sub: `opens ${o.open ? R.nice(o.open) : 'soon'}`, ipo: o.name, soft: true }); }
    for (const w of X.of('watch').filter((w) => w.status === 'bought')) put(w.check, 'inv', `Were you right about ${w.name}?`, { sub: 'journal', href: '#invest' });
    for (const g of S.goals || []) put(g.by_date, 'inv', g.name, { sub: `goal date, ${inr(R.goalValue(g))} of ${inr(+g.target)}`, href: '#invest' });
    const me = X.goals().me || {}, pay = +me.payday, pl = X.payPlan ? X.payPlan() : null;
    if (pay >= 1) for (let m = from.slice(0, 7); m <= to.slice(0, 7); m = X.addMonths(m + '-01', 1).slice(0, 7)) put(`${m}-${R.pad(Math.min(pay, +R.lastDay(m).slice(8)))}`, 'inc', 'Salary day', { amt: pl?.ok ? pl.income : 0, sub: 'split it with your payday plan', href: '#money' });
    for (const e of X.of('event')) for (let y = +from.slice(0, 4); y <= +to.slice(0, 4); y++) { let md = e.md || ''; if (md === '02-29' && new Date(y, 2, 0).getDate() < 29) md = '02-28'; put(`${y}-${md}`, 'other', `${e.name}${e.type === 'birthday' ? '\'s birthday' : e.type === 'anniversary' ? '\'s anniversary' : ''}`, { sub: +e.gift ? 'gift budget ' + inr(+e.gift) : '', href: '#today' }); }
    for (const r of X.of('receipt')) put(r.wUntil, 'other', r.title + ' warranty ends', { href: '#money' });
    for (const t of X.of('trip')) put(t.start, 'other', t.name + ' starts', { sub: t.budget ? 'budget ' + inr(t.budget) : '', href: '#money' });
    // Tax dates. Advance tax is for anyone who still owes ₹10,000 or more after TDS.
    for (let y = +from.slice(0, 4); y <= +to.slice(0, 4); y++) { for (const [md, p] of [['03-15', '100%'], ['06-15', '15%'], ['09-15', '45%'], ['12-15', '75%']]) put(`${y}-${md}`, 'other', `Advance tax: ${p} paid by today`, { sub: 'only if you owe ₹10,000 or more after TDS' }); put(`${y}-03-31`, 'other', 'Last day for this year\'s tax saving', { sub: 'PPF, ELSS and insurance, old tax regime' }); put(`${y}-07-31`, 'other', 'Income tax return due', { sub: 'ITR-1 and ITR-2. ITR-3 and ITR-4 without audit: 31 August' }); }
    const rank = { inc: 0, out: 1, todo: 2, inv: 3, other: 4 };
    return out.sort((a, b) => a.d.localeCompare(b.d) || (!!a.done - !!b.done) || (a.time || '99').localeCompare(b.time || '99') || rank[a.g] - rank[b.g]);
  };
  // Things whose date has passed and are still open
  X.overdue = () => { const y = R.addDays(T(), -1); return X.events(X.addMonths(T(), -6), y).filter((e) => !e.done && ((e.g === 'todo' && e.first) || (e.g === 'out' && e.sub !== 'bill, added by itself' && !/auto-debit/.test(e.sub || '')))); };
  const money = (e) => !e.done && (e.g === 'out' || e.out) ? e.amt || 0 : 0;

  /* ---------- drawing ---------- */
  const row = (e, withDay) => `<div class="xev ${e.done ? 'done' : ''}"><i style="background:${GROUPS[e.g][1]}"></i>${e.g === 'todo' && e.id && (e.first || e.done) ? `<input type="checkbox" data-tdone="${esc(e.id)}" ${e.done ? 'checked' : ''} aria-label="Done: ${esc(e.title)}">` : ''}<div><b>${esc(e.title)}</b><small>${[withDay ? R.nice(e.d) + ' (' + R.whenTxt(e.d) + ')' : '', e.time ? X.time12(e.time) : '', e.every ? 'every ' + e.every : '', e.sub].filter(Boolean).map(esc).join(' · ')}</small></div>${e.amt ? `<span class="${e.g === 'inc' ? 'gain' : ''}">${inr(e.amt)}</span>` : '<span></span>'}${e.g === 'todo' && e.id && !e.done ? `<button type="button" class="ghost sm" data-tedit="${esc(e.id)}">Edit</button>` : e.ipo ? `<button type="button" class="ghost sm" data-ipoo="${esc(e.ipo)}">See</button>` : e.href ? `<a class="xgo" href="${e.href}" aria-label="Open ${esc(e.title)}">Open</a>` : '<span></span>'}</div>`;
  const DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function rCal() {
    const sec = document.querySelector('section[data-v="calendar"]'); if (!ym) { ym = R.ymOf(T()); day = T(); }
    if (!sec.dataset.on) {
      sec.dataset.on = 1;
      sec.innerHTML = `<div id="clLate"></div><div class="xcal"><div class="pan"><div class="flex xcalh"><button type="button" class="ghost sm" id="clPrev" aria-label="Month before">‹</button><h2 id="clTitle" style="margin:0"></h2><button type="button" class="ghost sm" id="clNext" aria-label="Next month">›</button><span class="sp"></span><button type="button" class="ghost sm" id="clToday">Today</button><button type="button" class="sm" id="clAdd">Add</button></div>
        <div class="chips xcalf" id="clF"></div><div class="xcalg" id="clG"></div><div class="trio xtrio" id="clSum" style="margin-top:12px"></div></div>
        <div><div class="pan"><h3 id="clDayT"></h3><div id="clDay"></div></div><div class="pan" style="margin-top:16px">${X.h('Next 30 days', '<button type="button" class="ghost sm" id="clIcs">Send to my phone\'s calendar</button>')}<div id="clNextL"></div></div><div class="pan" style="margin-top:16px" id="clAnyP"><h3>To-dos without a date</h3><div id="clAny"></div></div></div></div>
        <p class="note" style="margin-top:14px">Bills, EMIs, SIPs, insurance and birthdays come from their own tabs, so change them there. Phone reminders work when they are switched on in Profile.</p>`;
      const mv = (n) => { ym = X.addMonths(ym + '-01', n).slice(0, 7); day = ym === R.ymOf(T()) ? T() : ym + '-01'; rCal(); };
      $('#clPrev').onclick = () => mv(-1); $('#clNext').onclick = () => mv(1); $('#clToday').onclick = () => { ym = R.ymOf(T()); day = T(); rCal(); }; $('#clAdd').onclick = () => todoForm({ due: day >= T() ? day : T() });
      $('#clF').onclick = (e) => { const b = e.target.closest('[data-g]'); if (!b) return; off.has(b.dataset.g) ? off.delete(b.dataset.g) : off.add(b.dataset.g); rCal(); };
      $('#clG').onclick = (e) => { const b = e.target.closest('[data-d]'); if (!b) return; day = b.dataset.d; if (day.slice(0, 7) !== ym) ym = day.slice(0, 7); rCal(); if (innerWidth < 900) $('#clDayT').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      $('#clIcs').onclick = ics; sec.addEventListener('click', clicks); sec.addEventListener('change', ticks);
    }
    const first = ym + '-01', last = R.lastDay(ym), lead = (new Date(first + 'T00:00:00').getDay() + 6) % 7, from = R.addDays(first, -lead), cells = Math.ceil((lead + +last.slice(8)) / 7) * 7, to = R.addDays(from, cells - 1);
    const show = (l) => l.filter((e) => !off.has(e.g)), evs = show(X.events(from, to)), by = {}; for (const e of evs) (by[e.d] ||= []).push(e);
    $('#clTitle').textContent = R.mName(ym);
    $('#clF').innerHTML = Object.entries(GROUPS).map(([k, [n, c]]) => `<button type="button" data-g="${k}" class="${off.has(k) ? '' : 'sel'}" aria-pressed="${!off.has(k)}"><i style="background:${c}"></i>${n}</button>`).join('');
    $('#clG').innerHTML = DN.map((d) => `<span class="dn">${d}</span>`).join('') + [...Array(cells)].map((_, i) => { const d = R.addDays(from, i), l = by[d] || [], m = l.reduce((a, e) => a + money(e), 0), gs = [...new Set(l.map((e) => e.g))];
      return `<button type="button" data-d="${d}" class="${d.slice(0, 7) !== ym ? 'out ' : ''}${d === T() ? 'now ' : ''}${d === day ? 'sel' : ''}" aria-label="${X.fmtD(d)}, ${l.length} item${l.length === 1 ? '' : 's'}"><b>${+d.slice(8)}</b><span class="dots">${gs.map((g) => `<i style="background:${GROUPS[g][1]}"></i>`).join('')}</span><span class="tx">${l.slice(0, 2).map((e) => `<em class="${e.done ? 'done' : ''}" style="--c:${GROUPS[e.g][1]}">${esc(e.title)}</em>`).join('')}${l.length > 2 ? `<em class="more">+${l.length - 2} more</em>` : ''}</span>${m ? `<small>${m >= 100000 ? '₹' + (m / 100000).toFixed(1) + 'L' : m >= 1000 ? '₹' + Math.round(m / 1000) + 'k' : inr(m)}</small>` : ''}</button>`; }).join('');
    const inM = X.events(first, last), togo = inM.filter((e) => e.d >= T()), tot = (l, f) => l.reduce((a, e) => a + f(e), 0), paid = tot(inM.filter((e) => e.done && e.g === 'out'), (e) => e.amt || 0), bills = tot(togo, (e) => e.g === 'out' ? money(e) : 0), sip = tot(togo, (e) => e.g === 'inv' ? money(e) : 0);
    $('#clSum').innerHTML = `<div><span class="lbl">Bills and EMIs to pay</span><b>${inr(bills)}</b></div><div><span class="lbl">SIPs to come</span><b>${inr(sip)}</b></div><div><span class="lbl">Loans paid</span><b>${inr(paid)}</b></div>`;
    $('#clDayT').textContent = `${X.fmtD(day)}${day === T() ? ', today' : ''}`;
    $('#clDay').innerHTML = show(X.events(day, day)).map((e) => row(e)).join('') || '<p class="note" style="margin:0">Nothing on this day. Tap Add to put something here.</p>';
    const nx = show(X.events(T(), R.addDays(T(), 30))).filter((e) => !e.done); let seen = new Set();
    $('#clNextL').innerHTML = nx.filter((e) => { if (!e.every || !['day'].includes(e.every)) return true; if (seen.has(e.id)) return false; seen.add(e.id); return true; }).slice(0, 40).map((e) => row(e, true)).join('') || '<p class="note" style="margin:0">Nothing coming up.</p>';
    const any = X.of('todo').filter((t) => !t.due && !t.done); $('#clAnyP').hidden = !any.length; $('#clAny').innerHTML = any.map((t) => row({ g: 'todo', id: t.id, title: t.text, first: true, sub: '' })).join('');
    const late = X.overdue(); $('#clLate').innerHTML = late.length ? `<div class="pan xlate"><h3>Past due</h3>${late.map((e) => row(e, true)).join('')}</div>` : '';
  }
  async function ticks(e) { const c = e.target.closest('[data-tdone]'); if (!c) return; const t = X.get(c.dataset.tdone); if (t) try { await X.todoDone(t); } catch (_) { c.checked = !c.checked; } }
  function clicks(e) {
    const b = e.target.closest('[data-tedit]'), i = e.target.closest('[data-ipoo]');
    if (b) { const t = X.get(b.dataset.tedit); if (t) todoForm(t); }
    if (i) { const o = X.ipoList().some((x) => x.name === i.dataset.ipoo); if (o) X.ipoOpen(i.dataset.ipoo); else location.hash = 'invest'; }
  }
  function todoForm(t = {}) {
    const m = X.modal(`<h3>${t.id ? 'Edit' : 'Add to your calendar'}</h3><form class="form"><label class="w">What<input name="text" maxlength="120" required value="${esc(t.text || '')}" placeholder="Call the bank, renew passport, pay school fees"></label>
      <label>Date<input name="due" type="date" value="${esc(t.due || '')}"></label><label>Time (optional)<input name="time" type="time" value="${esc(t.time || '')}"></label>
      <label class="w">Repeat<select name="every">${opts([['', 'Just once'], ['day', 'Every day'], ['week', 'Every week'], ['month', 'Every month'], ['year', 'Every year']], t.every)}</select></label><label class="w">Note<input name="note" maxlength="200" value="${esc(t.note || '')}" placeholder="optional"></label>
      <label class="toggle w"><input type="checkbox" name="remind" ${t.remind === false ? '' : 'checked'}> Remind me on my phone</label><p class="note w" id="tfN">With a time, the reminder comes at the start of that hour. Without one, it comes with your daily reminder.</p>
      <p class="note w">For a bill or an EMI, use <a href="#money" data-close>Bills in Money</a> or <a href="#loans" data-close>Loans</a>, so the amount is counted too.</p>
      <div class="flex w"><button type="submit">Save</button>${t.id ? '<button type="button" class="ghost" id="tfDel">Delete</button>' : ''}<button type="button" class="ghost" data-close>Cancel</button></div></form>`), f = m.querySelector('form');
    if (t.id) m.querySelector('#tfDel').onclick = async () => { try { await X.del(t.id); m.close(); } catch (_) {} };
    f.onsubmit = async (e) => { e.preventDefault(); const every = f.every.value, due = f.due.value || (every || f.time.value ? T() : ''), same = due === t.due && every === (t.every || '');
      try { await X.save('todo', { ...t, text: f.text.value.trim(), due, time: f.time.value, every, note: f.note.value.trim(), remind: f.remind.checked, done: false, first: same ? t.first || due : due }, t.id, due || t.d || T()); m.close(); if (due) { day = due; ym = due.slice(0, 7); if (S.view === 'calendar') rCal(); } } catch (_) {} };
  }
  X.todoForm = todoForm;
  /* a calendar file any phone can open: the next 90 days, with an alert */
  X.icsText = (evs) => {
    const cut = (s) => { const out = []; let line = '', n = 0; for (const ch of s) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out.push(line); line = ' '; n = 1; } line += ch; n += b; } out.push(line); return out.join('\r\n'); }, tx = (s) => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
    const now = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), hash = (s) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); }, d8 = (d) => d.replace(/-/g, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Roz//Calendar//EN', 'CALSCALE:GREGORIAN', ...evs.flatMap((e) => { const h = e.time ? e.time.split(':').map(Number) : null, utc = h ? new Date(`${e.d}T${e.time}:00`).getTime() : 0, z = (t) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''); return ['BEGIN:VEVENT', `UID:${e.d}-${hash(e.g + (e.id || '') + e.title)}@roz`, `DTSTAMP:${now}`, ...(h ? [`DTSTART:${z(utc)}`, `DTEND:${z(utc + 18e5)}`] : [`DTSTART;VALUE=DATE:${d8(e.d)}`, `DTEND;VALUE=DATE:${d8(R.addDays(e.d, 1))}`]), `SUMMARY:${tx(e.title + (e.amt ? ' ' + inr(e.amt) : ''))}`, ...(e.sub ? [`DESCRIPTION:${tx(e.sub)}`] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${tx(e.title)}`, h ? 'TRIGGER:-PT30M' : 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT']; }), 'END:VCALENDAR', ''].map(cut).join('\r\n');
  };
  async function ics() {
    const evs = X.events(T(), R.addDays(T(), 90)).filter((e) => !e.done && !e.soft && !off.has(e.g)); if (!evs.length) { R.toast('Nothing to send yet.'); return; }
    if (!(await X.confirm('Send to your phone\'s calendar?', `This makes a calendar file with ${evs.length} dates for the next 90 days. Open it and pick your calendar app. It is a copy, so changes you make in Roz later are not sent across.`, 'Make the file'))) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([X.icsText(evs)], { type: 'text/calendar' })); a.download = 'roz-calendar.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30e3);
  }

  /* ---------- the next 7 days, on Today ---------- */
  function rWeek() {
    const el = X.pan('today', 'xWeek'); if (!el.dataset.on) { el.dataset.on = 1; el.addEventListener('change', ticks); el.addEventListener('click', clicks); }
    const l = [...X.overdue(), ...X.events(T(), R.addDays(T(), 7)).filter((e) => !e.done && !e.soft && !(e.g === 'todo' && !e.first))], out = l.reduce((a, e) => a + money(e), 0);
    el.innerHTML = X.h('Your next 7 days', '<a href="#calendar" class="see">Open calendar</a>') + (l.length ? `${out ? `<p class="note" style="margin-top:0">Keep <b>${inr(out)}</b> ready for what is due.</p>` : ''}${l.slice(0, 6).map((e) => row(e, true)).join('')}${l.length > 6 ? `<p class="note">and ${l.length - 6} more</p>` : ''}` : '<p class="note" style="margin:0">Nothing due this week. Bills, EMIs, SIPs, IPO dates and to-dos show up here.</p>');
  }

  X.add({ render() { if (!X.ready) return; if (S.view === 'today') rWeek(); if (S.view === 'calendar') rCal(); }, leave() { const s = document.querySelector('section[data-v="calendar"]'); s.innerHTML = ''; const f = s.cloneNode(false); f.removeAttribute('data-on'); s.replaceWith(f); ym = day = ''; off = new Set(); } });
})();
