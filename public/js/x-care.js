/* Roz personalisation, part 4: care for you and your family.
   29 family profiles (pocket money, who a medicine is for) · 41 your own food library · 42 fasting tracker
   43 private cycle tracker (optional) · 44 medicine reminders for you or your parents */
(function () {
  'use strict';
  const R = window.ROZ, X = window.ROZX;
  if (!R || !X) return;
  const { S, $, esc, inr } = R;
  const T = () => R.today();
  const ME = () => X.goals().me || {};
  const saveMe = (p) => X.saveGoals({ me: { ...ME(), ...p } });
  const opts = (list, cur) => list.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(cur ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const mealNow = () => { const h = new Date().getHours(); return h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 19 ? 'Snack' : 'Dinner'; };
  const strip = (it) => { const { id, kind, _at, d, ...rest } = it; return rest; };
  const people = () => X.of('person').sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  const personName = (id) => (id && X.get(id)?.name) || 'Me';

  /* ---------- 41. your own food library (Food) ---------- */
  function rFoods() {
    const el = X.pan('food', 'xFoods');
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.innerHTML = `${X.h('My foods', '<button type="button" class="ghost sm" id="fdAdd">Add a food</button>')}<p class="note" style="margin-top:4px">Your mom's paratha, your local thali, your gym shake. Save it once with its calories, then log it by amount.</p><input id="fdQ" placeholder="Search my foods" aria-label="Search my foods" style="margin:6px 0"><div id="fdOut" class="xtpl"></div>`;
      $('#fdAdd').onclick = () => editFood();
      $('#fdQ').oninput = drawFoods;
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('button[data-fd]'); if (!b) return; const f = X.get(b.dataset.fd); if (!f) return;
        if (b.dataset.act === 'edit') return editFood(f);
        logFood(f);
      });
    }
    drawFoods();
  }
  function drawFoods() {
    const q = ($('#fdQ')?.value || '').trim().toLowerCase(), fs = X.of('food').filter((f) => !q || (f.name || '').toLowerCase().includes(q)).sort((a, b) => (b.used || 0) - (a.used || 0));
    $('#fdOut').innerHTML = X.setupNote() + (fs.length ? fs.slice(0, 40).map((f) => `<span class="xtplc"><button type="button" class="xtplb" data-fd="${esc(f.id)}"><b>+ ${esc(f.name)}</b><small>${R.num(f.kcal)} kcal per ${esc(f.unit || 'serving')}${f.p ? ' · ' + f.p + 'g protein' : ''}</small></button><button type="button" class="xtplx" data-fd="${esc(f.id)}" data-act="edit" aria-label="Edit ${esc(f.name)}">✎</button></span>`).join('') : `<p class="note">${q ? 'No food by that name yet.' : 'No foods saved yet.'}</p>`);
  }
  function editFood(f) {
    const m = X.modal(`<h3>${f ? 'Edit food' : 'Add a food'}</h3><form class="form">
      <label class="w">Name<input name="name" maxlength="80" required value="${esc(f?.name || '')}" placeholder="Aloo paratha (home)"></label>
      <label>One is a<input name="unit" maxlength="30" value="${esc(f?.unit || 'piece')}" placeholder="piece, bowl, glass, 100 g"></label>
      <label>Calories in one<input name="kcal" type="number" min="0" inputmode="numeric" required value="${f?.kcal ?? ''}"></label>
      <label>Protein g<input name="p" type="number" min="0" step="0.5" inputmode="decimal" value="${f?.p ?? ''}"></label><label>Carbs g<input name="c" type="number" min="0" step="0.5" inputmode="decimal" value="${f?.c ?? ''}"></label><label>Fat g<input name="f" type="number" min="0" step="0.5" inputmode="decimal" value="${f?.f ?? ''}"></label>
      <div class="flex w"><button type="submit">Save</button>${f ? '<button type="button" class="ghost" id="fdDel">Delete</button>' : ''}<button type="button" class="ghost" data-close>Cancel</button></div></form>`);
    const fm = m.querySelector('form');
    fm.onsubmit = async (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(fm)); try { await X.save('food', { ...(f ? strip(f) : {}), name: v.name.trim(), unit: v.unit.trim() || 'serving', kcal: +v.kcal || 0, p: +v.p || 0, c: +v.c || 0, f: +v.f || 0 }, f?.id); m.close(); } catch (_) {} };
    if (f) m.querySelector('#fdDel').onclick = async () => { m.close(); if (await X.confirm('Delete ' + f.name + '?', 'Meals you already logged stay.', 'Delete')) await X.del(f.id); };
  }
  function logFood(f) {
    const m = X.modal(`<h3>${esc(f.name)}</h3><form class="form"><label>How many (${esc(f.unit || 'serving')})<input name="q" type="number" min="0.25" step="0.25" value="1" inputmode="decimal" required></label>
      <label>Meal<select name="m">${opts(['Breakfast', 'Lunch', 'Snack', 'Dinner'].map((x) => [x, x]), mealNow())}</select></label>
      <p class="note w" id="fdKcal"></p><div class="flex w"><button type="submit">Add to today</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
    const fm = m.querySelector('form'), show = () => { fm.querySelector('#fdKcal').textContent = `${Math.round((+fm.q.value || 0) * f.kcal)} kcal`; };
    fm.q.oninput = show; show();
    fm.onsubmit = async (e) => {
      e.preventDefault(); const q = +fm.q.value || 1, r = (n) => Math.round((+n || 0) * q);
      try {
        await R.put(R.ymOf(T()), { meals: { [R.newId()]: { d: T(), m: fm.m.value, name: `${f.name}${q !== 1 ? ' × ' + q : ''}`, kcal: r(f.kcal), p: r(f.p), c: r(f.c), f: r(f.f), range: '', src: 'my food', items: [], ts: new Date().toISOString(), order: '', orderAmt: 0 } } });
        X.save('food', { ...strip(f), used: (f.used || 0) + 1 }, f.id).catch(() => {});
        m.close(); R.toast(`${f.name} added to ${fm.m.value}`);
      } catch (_) {}
    };
  }

  /* ---------- 42. fasting tracker (Food) ---------- */
  const FASTS = { if16: ['Intermittent 16:8', 16], if14: ['Intermittent 14:10', 14], if18: ['Intermittent 18:6', 18], ekadashi: ['Ekadashi', 24], navratri: ['Navratri', 24], ramzan: ['Roza (Ramzan)', 14], karva: ['Karva Chauth', 14], somvar: ['Monday vrat', 12], other: ['Other fast', 12] };
  const fastName = (f) => (FASTS[f.type] || FASTS.other)[0];
  const hm = (ms) => { const m = Math.max(0, Math.floor(ms / 60000)); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; };
  let fastTimer = null;
  function rFast() {
    const el = X.pan('food', 'xFast');
    const fs = X.of('fast'), live = fs.find((f) => !f.end), done = fs.filter((f) => f.end).sort((a, b) => b.start.localeCompare(a.start));
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('button[data-fa]'); if (!b) return; const cur = X.of('fast').find((f) => !f.end);
        if (b.dataset.fa === 'start') {
          const m = X.modal(`<h3>Start a fast</h3><form class="form"><label class="w">Kind of fast<select name="t">${opts(Object.entries(FASTS).map(([k, v]) => [k, `${v[0]} (${v[1]} h)`]), ME().fastType || 'if16')}</select></label>
            <label>Started at<input name="s" type="datetime-local" value="${localNow()}"></label><label>Goal hours<input name="g" type="number" min="1" max="72" inputmode="numeric"></label>
            <div class="flex w"><button type="submit">Start</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
          const fm = m.querySelector('form'); fm.g.value = FASTS[fm.t.value][1]; fm.t.onchange = () => { fm.g.value = FASTS[fm.t.value][1]; };
          fm.onsubmit = async (ev) => { ev.preventDefault(); const st = new Date(fm.s.value || Date.now()); try { await X.save('fast', { type: fm.t.value, start: st.toISOString(), goalH: +fm.g.value || 16 }, null, R.dstr(st)); saveMe({ fastType: fm.t.value }).catch(() => {}); m.close(); } catch (_) {} };
        }
        if (b.dataset.fa === 'end' && cur) { const hrs = (Date.now() - Date.parse(cur.start)) / 36e5; await X.save('fast', { ...strip(cur), end: new Date().toISOString() }, cur.id, cur.d); if (hrs >= cur.goalH && X.celebrate) X.celebrate(`Fast complete: ${hm(hrs * 36e5)}. Break it gently.`); else R.toast(`Fast ended after ${hm(hrs * 36e5)}`); }
        if (b.dataset.fa === 'del') { const f = X.get(b.dataset.id); if (f && await X.confirm('Remove this fast?', fastName(f) + ' on ' + R.nice(f.d), 'Remove')) await X.del(f.id); }
      });
    }
    const month = done.filter((f) => f.d.slice(0, 7) === T().slice(0, 7));
    let body;
    if (live) {
      const ms = Date.now() - Date.parse(live.start), pct = Math.min(100, ms / (live.goalH * 36e5) * 100);
      body = `<div class="xfast"><div class="xring" style="--p:${pct}"><b id="fastClock">${hm(ms)}</b><small>of ${live.goalH} h</small></div><div><b>${esc(fastName(live))}</b><p class="note" style="margin:2px 0 8px">Started ${new Date(live.start).toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}. Ends around ${new Date(Date.parse(live.start) + live.goalH * 36e5).toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.</p><p class="note" style="margin:0 0 8px">Sip water if your fast allows it. Stop if you feel unwell.</p><button type="button" data-fa="end">End fast</button></div></div>`;
    } else body = `<p class="note">Track intermittent fasting or a vrat like Ekadashi, Navratri, Roza or Karva Chauth. Roz shows a live timer.</p><button type="button" data-fa="start">Start a fast</button>`;
    el.innerHTML = `${X.h('Fasting', month.length ? `<span class="xpill">${month.length} this month</span>` : '')}${X.setupNote()}${body}${done.length ? `<div class="rows" style="margin-top:10px">${done.slice(0, 4).map((f) => `<div class="row"><div><b>${esc(fastName(f))}</b><span class="note"> · ${R.nice(f.d)}</span></div><span>${hm(Date.parse(f.end) - Date.parse(f.start))}</span><button type="button" class="ghost sm" data-fa="del" data-id="${esc(f.id)}" aria-label="Remove">✕</button></div>`).join('')}</div>` : ''}`;
    clearInterval(fastTimer);
    if (live) fastTimer = setInterval(() => { const c = document.getElementById('fastClock'); if (!c) return clearInterval(fastTimer); c.textContent = hm(Date.now() - Date.parse(live.start)); }, 30000);
  }
  const localNow = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
  X.fasting = () => X.of('fast').find((f) => !f.end) || null;

  /* ---------- 43. cycle tracker: off by default, private to this account (Move) ---------- */
  function cycleInfo() {
    const ps = X.of('cycle').map((c) => c.d).sort();
    if (!ps.length) return null;
    const gaps = []; for (let i = 1; i < ps.length; i++) { const g = R.daysTo(ps[i - 1], ps[i]); if (g >= 18 && g <= 45) gaps.push(g); }
    const len = gaps.length ? Math.round(gaps.slice(-6).reduce((a, b) => a + b, 0) / gaps.slice(-6).length) : (+ME().cycleLen || 28);
    const last = ps[ps.length - 1], day = R.daysTo(last, T()) + 1;
    let next = R.addDays(last, len); while (next < T()) next = R.addDays(next, len);
    const phase = day <= 5 ? 'Period' : day < len - 16 ? 'Follicular' : day <= len - 12 ? 'Fertile window (estimate)' : 'Luteal';
    return { last, len, day, next, phase, ps };
  }
  function rCycle() {
    const on = !!ME().cycleOn;
    let el = document.getElementById('xCycle');
    if (!on) { if (el) el.remove(); return; }
    el = X.pan('move', 'xCycle');
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('button[data-cy]'); if (!b) return;
        if (b.dataset.cy === 'log') {
          const m = X.modal(`<h3>Period started</h3><form class="form"><label>Start date<input name="d" type="date" required value="${T()}" max="${T()}"></label><div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
          m.querySelector('form').onsubmit = async (ev) => { ev.preventDefault(); const d = ev.target.d.value; if (X.of('cycle').some((c) => c.d === d)) return m.close(); try { await X.save('cycle', { start: d }, null, d); m.close(); } catch (_) {} };
        }
        if (b.dataset.cy === 'del') { const c = X.get(b.dataset.id); if (c && await X.confirm('Remove this date?', R.nice(c.d), 'Remove')) await X.del(c.id); }
      });
    }
    const c = cycleInfo();
    let insight = '';
    if (c && c.ps.length >= 2) {
      const days = X.of('day').filter((d) => d.energy && d.d >= c.ps[0]);
      const inLate = (d) => { let p = c.ps.filter((x) => x <= d.d).pop(); if (!p) return null; const n = R.daysTo(p, d.d) + 1; return n > c.len - 12; };
      const a = days.filter((d) => inLate(d) === true), b = days.filter((d) => inLate(d) === false), avg = (xs) => xs.reduce((s, d) => s + d.energy, 0) / xs.length;
      if (a.length >= 3 && b.length >= 3) { const x = avg(a), y = avg(b); insight = `<p class="note">Your energy check-ins average ${x.toFixed(1)} in the last 12 days of your cycle and ${y.toFixed(1)} on other days.${x < y - 0.4 ? ' Plan lighter days then.' : ''}</p>`; }
    }
    el.innerHTML = `${X.h('Cycle', '<span class="xpill">Private</span>')}${X.setupNote()}${c ? `<div class="xtrio"><div><span class="lbl">Day</span><b>${c.day}</b></div><div><span class="lbl">Phase</span><b>${esc(c.phase)}</b></div><div><span class="lbl">Next period</span><b>${R.nice(c.next)}</b><small class="note">in ${R.daysTo(T(), c.next)} days · ${c.len}-day cycle</small></div></div>${insight}` : '<p class="note">Log the day your period starts. After two, Roz estimates the next one from your own average.</p>'}
      <div class="flex" style="margin-top:8px"><button type="button" data-cy="log">Period started</button></div>
      ${c ? `<details style="margin-top:8px"><summary class="note">Past dates</summary><div class="rows">${X.of('cycle').sort((a, b) => b.d.localeCompare(a.d)).slice(0, 12).map((x) => `<div class="row"><div>${X.fmtD(x.d)}</div><span></span><button type="button" class="ghost sm" data-cy="del" data-id="${esc(x.id)}" aria-label="Remove">✕</button></div>`).join('')}</div></details>` : ''}
      <p class="note" style="margin-top:8px">Estimates only, not for birth control or medical use. Seen only in your account. Turn it off in Profile.</p>`;
  }

  /* ---------- 44. medicines (Today) ---------- */
  const medsToday = () => X.of('med').filter((m) => m.active !== false && (!m.until || m.until >= T()) && (!m.from || m.from <= T()));
  function rMeds() {
    const meds = medsToday();
    let el = document.getElementById('xMeds');
    if (!meds.length && !ME().medsCard) { if (el) el.remove(); return; }
    el = X.pan('today', 'xMeds');
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.addEventListener('change', async (e) => {
        const c = e.target.closest('[data-md]'); if (!c) return; const m = X.get(c.dataset.md); if (!m) return;
        const taken = { ...(m.taken || {}) }, set = new Set(taken[T()] || []);
        if (c.checked) set.add(c.dataset.t); else set.delete(c.dataset.t);
        taken[T()] = [...set];
        for (const k of Object.keys(taken)) if (k < R.addDays(T(), -60)) delete taken[k];
        await X.save('med', { ...strip(m), taken }, m.id, m.d).catch(() => {});
        if (c.checked && medsToday().every((x) => (x.times || []).every((t) => (x.id === m.id ? set : new Set(x.taken?.[T()] || [])).has(t)))) R.toast('All medicines done for today 💊');
      });
      el.addEventListener('click', (e) => { if (e.target.closest('#mdManage')) manageMeds(); });
    }
    const now = new Date().toTimeString().slice(0, 5), rows = [];
    for (const m of meds) for (const t of (m.times || []).slice().sort()) rows.push({ m, t, done: (m.taken?.[T()] || []).includes(t) });
    rows.sort((a, b) => a.t.localeCompare(b.t));
    const left = rows.filter((r) => !r.done).length;
    el.innerHTML = `${X.h('Medicines', `${left ? `<span class="xpill">${left} left</span>` : rows.length ? '<span class="xpill">all done</span>' : ''}<button type="button" class="ghost sm" id="mdManage">Manage</button>`)}
      ${rows.length ? rows.map((r) => `<div class="xtodo ${r.done ? 'done' : ''}"><label class="toggle"><input type="checkbox" data-md="${esc(r.m.id)}" data-t="${esc(r.t)}" ${r.done ? 'checked' : ''}> <span><b>${esc(r.t)}</b> ${esc(r.m.name)}${r.m.dose ? ' · ' + esc(r.m.dose) : ''}${r.m.person ? ` <span class="xpill">${esc(personName(r.m.person))}</span>` : ''}</span></label>${!r.done && r.t < now ? '<span class="xpill" style="background:var(--warnBg,#f6e7d3)">due</span>' : ''}</div>`).join('') : '<p class="note">Add a medicine for you or a parent. Roz lists it here and can send a reminder at its time.</p>'}
      ${lowStock(meds)}`;
  }
  function lowStock(meds) {
    const low = meds.filter((m) => m.stock != null && m.stock !== '' && m.startStock != null).map((m) => { const used = Object.entries(m.taken || {}).filter(([d]) => d >= (m.stockOn || '0')).reduce((s, [, v]) => s + v.length, 0); const left = +m.startStock - used; return { m, left, days: m.times?.length ? Math.floor(left / m.times.length) : 99 }; }).filter((x) => x.days <= 5);
    return low.length ? `<div class="alert" style="margin-top:8px">${low.map((x) => `Refill soon: <b>${esc(x.m.name)}</b>, about ${Math.max(0, x.left)} left (${Math.max(0, x.days)} days).`).join('<br>')}</div>` : '';
  }
  function manageMeds() {
    const meds = X.of('med');
    const m = X.modal(`<h3>Medicines</h3><div class="rows">${meds.map((x) => `<div class="row"><div><b>${esc(x.name)}</b><span class="note"> · ${esc((x.times || []).join(', '))} · ${esc(personName(x.person))}${x.active === false ? ' · paused' : ''}</span></div><span></span><button type="button" class="ghost sm" data-e="${esc(x.id)}">Edit</button></div>`).join('') || '<p class="note">None yet.</p>'}</div>
      <div class="flex" style="margin-top:10px"><button type="button" id="mdNew">Add a medicine</button><button type="button" class="ghost" data-close>Done</button></div>`);
    m.querySelector('#mdNew').onclick = () => { m.close(); editMed(); };
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-e]'); if (b) { m.close(); editMed(X.get(b.dataset.e)); } });
  }
  function editMed(x) {
    const ps = people();
    const m = X.modal(`<h3>${x ? 'Edit medicine' : 'Add a medicine'}</h3><form class="form">
      <label class="w">Name<input name="name" maxlength="60" required value="${esc(x?.name || '')}" placeholder="Thyroid tablet"></label>
      <label>Dose<input name="dose" maxlength="40" value="${esc(x?.dose || '')}" placeholder="1 tablet after breakfast"></label>
      <label>For<select name="person"><option value="">Me</option>${opts(ps.map((p) => [p.id, `${p.emoji || ''} ${p.name}`]), x?.person)}</select></label>
      <label class="w">Times (comma separated, 24 h)<input name="times" required value="${esc((x?.times || ['08:00']).join(', '))}" placeholder="08:00, 21:00"></label>
      <label>From<input name="from" type="date" value="${esc(x?.from || T())}"></label><label>Until (optional)<input name="until" type="date" value="${esc(x?.until || '')}"></label>
      <label>Tablets in hand (optional)<input name="stock" type="number" min="0" inputmode="numeric" value="${x?.startStock ?? ''}"></label>
      <label class="toggle w"><input type="checkbox" name="push" ${x?.push !== false ? 'checked' : ''}> Send a reminder at these times (needs reminders on in Profile)</label>
      <label class="toggle w"><input type="checkbox" name="active" ${x?.active !== false ? 'checked' : ''}> Taking it now</label>
      <div class="flex w"><button type="submit">Save</button>${x ? '<button type="button" class="ghost" id="mdDel">Delete</button>' : ''}<button type="button" class="ghost" data-close>Cancel</button></div></form>
      <p class="note">Roz is a reminder, not medical advice. Follow your doctor.</p>`);
    const fm = m.querySelector('form');
    fm.onsubmit = async (e) => {
      e.preventDefault();
      const times = [...new Set(fm.times.value.split(/[,\s]+/).map((t) => { const mm = t.match(/^(\d{1,2})(?::|\.)?(\d{2})?$/); if (!mm) return null; const h = +mm[1], mi = +(mm[2] || 0); return h < 24 && mi < 60 ? `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}` : null; }).filter(Boolean))].slice(0, 8);
      if (!times.length) { fm.times.setCustomValidity('Use times like 08:00, 21:00'); fm.times.reportValidity(); fm.times.oninput = () => fm.times.setCustomValidity(''); return; }
      const stockChanged = fm.stock.value !== '' && +fm.stock.value !== +(x?.startStock ?? -1);
      const data = { ...(x ? strip(x) : {}), name: fm.name.value.trim(), dose: fm.dose.value.trim(), person: fm.person.value, times, from: fm.from.value, until: fm.until.value, push: fm.push.checked, active: fm.active.checked, taken: x?.taken || {} };
      if (fm.stock.value === '') { delete data.startStock; delete data.stock; } else if (stockChanged) { data.startStock = +fm.stock.value; data.stock = +fm.stock.value; data.stockOn = T(); }
      try { await X.save('med', data, x?.id, x?.d); await saveMe({ medsCard: true }); m.close(); } catch (_) {}
    };
    if (x) m.querySelector('#mdDel').onclick = async () => { m.close(); if (await X.confirm('Delete ' + x.name + '?', 'Its reminders stop.', 'Delete')) await X.del(x.id); };
  }

  /* ---------- 29. family profiles and pocket money (Money) ---------- */
  function rFamily() {
    const el = X.pan('money', 'xFamily');
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('button[data-fm]'); if (!b) return; const p = X.get(b.dataset.id);
        if (b.dataset.fm === 'add') editPerson();
        if (b.dataset.fm === 'edit' && p) editPerson(p);
        if (b.dataset.fm === 'give' && p) givePocket(p);
      });
    }
    const ps = people(), ym = T().slice(0, 7), given = (id) => X.of('pocket').filter((x) => x.person === id && x.d.slice(0, 7) === ym).reduce((s, x) => s + (+x.amt || 0), 0);
    const meds = X.of('med');
    el.innerHTML = `${X.h('Family', '<button type="button" class="ghost sm" data-fm="add">Add someone</button>')}${X.setupNote()}
      ${ps.length ? `<div class="rows">${ps.map((p) => { const g = given(p.id), mc = meds.filter((m) => m.person === p.id && m.active !== false).length; return `<div class="row"><div><b>${esc(p.emoji || '🙂')} ${esc(p.name)}</b><span class="note"> · ${esc(p.relation || '')}${mc ? ` · ${mc} medicine${mc > 1 ? 's' : ''}` : ''}</span>${+p.pocket ? `<div class="bar" style="margin-top:4px"><i style="width:${Math.min(100, g / p.pocket * 100)}%"></i></div><small class="note">Pocket money ${inr(g)} of ${inr(+p.pocket)} this month</small>` : g ? `<small class="note">Given ${inr(g)} this month</small>` : ''}</div><span></span><div class="flex"><button type="button" class="ghost sm" data-fm="give" data-id="${esc(p.id)}">Give money</button><button type="button" class="ghost sm" data-fm="edit" data-id="${esc(p.id)}" aria-label="Edit ${esc(p.name)}">✎</button></div></div>`; }).join('')}</div>` : '<p class="note">Add your kids, parents or partner. Track pocket money, and set medicines for a parent from the Medicines card on Today.</p>'}`;
  }
  function editPerson(p) {
    const m = X.modal(`<h3>${p ? 'Edit' : 'Add someone'}</h3><form class="form">
      <label>Name<input name="name" maxlength="40" required value="${esc(p?.name || '')}"></label>
      <label>Relation<select name="rel">${opts([['Son', 'Son'], ['Daughter', 'Daughter'], ['Mother', 'Mother'], ['Father', 'Father'], ['Partner', 'Partner'], ['Grandparent', 'Grandparent'], ['Sibling', 'Sibling'], ['Other', 'Other']], p?.relation || 'Son')}</select></label>
      <label>Emoji<input name="emoji" maxlength="4" value="${esc(p?.emoji || '🙂')}"></label>
      <label>Pocket money a month (optional)<input name="pocket" type="number" min="0" inputmode="numeric" value="${p?.pocket || ''}"></label>
      <label>Birthday (optional)<input name="bday" type="date" value="${esc(p?.bday || '')}"></label>
      <div class="flex w"><button type="submit">Save</button>${p ? '<button type="button" class="ghost" id="psDel">Remove</button>' : ''}<button type="button" class="ghost" data-close>Cancel</button></div></form>`);
    const fm = m.querySelector('form');
    fm.onsubmit = async (e) => {
      e.preventDefault();
      const data = { ...(p ? strip(p) : {}), name: fm.name.value.trim(), relation: fm.rel.value, emoji: fm.emoji.value.trim() || '🙂', pocket: +fm.pocket.value || 0, bday: fm.bday.value };
      try {
        const saved = await X.save('person', data, p?.id);
        if (data.bday && !X.of('event').some((ev) => ev.person === (p?.id || saved?.id) )) {
          const md = data.bday.slice(5); X.save('event', { name: data.name, type: 'birthday', md, year: +data.bday.slice(0, 4), gift: 0, person: p?.id || saved?.id || '' }, null, data.bday).catch(() => {});
        }
        m.close();
      } catch (_) {}
    };
    if (p) m.querySelector('#psDel').onclick = async () => { m.close(); if (await X.confirm('Remove ' + p.name + '?', 'Past pocket money and spends stay.', 'Remove')) await X.del(p.id); };
  }
  function givePocket(p) {
    const m = X.modal(`<h3>Give money to ${esc(p.name)}</h3><form class="form"><label>Amount ₹<input name="amt" type="number" min="1" inputmode="numeric" required value="${p.pocket ? Math.round(p.pocket / 4) : ''}"></label>
      <label>For<input name="note" maxlength="60" placeholder="Pocket money, school trip"></label><label>Paid by<select name="mode">${opts([['Cash', 'Cash'], ['UPI', 'UPI'], ['Card', 'Card'], ['Bank', 'Bank']], 'Cash')}</select></label>
      <label class="toggle w"><input type="checkbox" name="tx" checked> Also add it to my spends (Family)</label>
      <div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
    const fm = m.querySelector('form');
    fm.onsubmit = async (e) => {
      e.preventDefault(); const amt = +fm.amt.value || 0; if (!amt) return; const note = fm.note.value.trim() || 'Pocket money';
      try {
        await X.save('pocket', { person: p.id, amt, note }, null, T());
        if (fm.tx.checked) {
          const entry = { t: 'exp', amt, app: '', cat: 'family', mode: fm.mode.value, d: T(), note: `${p.name}: ${note}`, ts: new Date().toISOString(), pot: 'spend', srcNote: '' };
          if (X.addTx) await X.addTx(entry); else await R.put(R.ymOf(T()), { tx: { [R.newId()]: entry } });
        }
        m.close(); R.toast(`${inr(amt)} to ${p.name} saved`);
      } catch (_) {}
    };
  }
  X.people = people;

  /* ---------- private trackers switch (Profile) ---------- */
  function rPrivate() {
    const el = X.pan('goals', 'xPrivate'); if (el.dataset.on) return; el.dataset.on = 1;
    const m = ME();
    el.innerHTML = `<h2>Private trackers</h2><p class="note">Optional. Only you can see these, in your own account.</p>
      <label class="toggle"><input type="checkbox" id="pvCycle" ${m.cycleOn ? 'checked' : ''}> Period and cycle tracker (on Move)</label>
      <label class="toggle" style="margin-top:6px"><input type="checkbox" id="pvMeds" ${m.medsCard ? 'checked' : ''}> Medicines card on Today</label>`;
    $('#pvCycle').onchange = (e) => saveMe({ cycleOn: e.target.checked }).catch(() => {});
    $('#pvMeds').onchange = (e) => saveMe({ medsCard: e.target.checked }).catch(() => {});
  }

  X.add({
    render() {
      if (!X.ready) return;
      rPrivate();
      if (S.view === 'today') rMeds();
      if (S.view === 'food') { rFoods(); rFast(); }
      if (S.view === 'move') rCycle();
      if (S.view === 'money') rFamily();
    },
    leave() { clearInterval(fastTimer); document.getElementById('xPrivate')?.removeAttribute('data-on'); },
  });
})();
