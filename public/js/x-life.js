/* Roz add-ons, part 4: health and habits. Also 48 morning and night check-in, 50 gratitude line.
   5 Weight, waist and sleep log over time · 11 Habits and streaks · 12 Mood and energy, with what they say about
   your spending · 13 Meal templates (your usual meals in one tap) */
(function () {
  'use strict';
  const R = window.ROZ, X = window.ROZX;
  if (!R || !X) return;
  const { S, $, esc, inr } = R;
  const T = () => R.today();
  const MOODS = [['1', '😞', 'Low'], ['2', '🙁', 'Meh'], ['3', '😐', 'Okay'], ['4', '🙂', 'Good'], ['5', '😄', 'Great']];
  const SUGGEST = ['🧘 Meditate', '🚫 No sugar', '📖 Read 10 pages', '😴 Sleep by 11', '💧 8 glasses of water', '🚶 Walk after dinner', '📵 No phone in bed', '🙏 Gratitude'];
  const dayOf = (d) => X.get('day-' + d) || null;
  const habits = () => X.goals().habits || [];
  const saveDay = (d, patch) => { const cur = dayOf(d) || {}; const { id, kind, _at, ...rest } = cur; return X.save('day', { ...rest, ...patch }, 'day-' + d, d); };

  /* ---------- daily check-in (Today) ---------- */
  let ciDate = null;
  function streak(hid) {
    let n = 0, d = T();
    if (!dayOf(d)?.hab?.[hid]) d = R.addDays(d, -1);
    while (dayOf(d)?.hab?.[hid] && n < 999) { n++; d = R.addDays(d, -1); }
    return n;
  }
  function rCheckin() {
    let el = document.getElementById('xCheck');
    if (!el) {
      const q = document.querySelector('section[data-v="today"] .qrow'); if (!q) return;
      el = document.createElement('div'); el.className = 'pan'; el.id = 'xCheck'; el.style.marginTop = '16px'; q.after(el);
      el.innerHTML = `${X.h('Daily check-in', '<input type="date" id="ciDate" class="xdate" aria-label="Day">')}
        <div id="ciSetup"></div>
        <div class="xci"><div><span class="lbl">Mood</span><div class="xmood" id="ciMood">${MOODS.map(([v, e, t]) => `<button type="button" data-v="${v}" aria-label="${t}" title="${t}">${e}</button>`).join('')}</div></div>
        <div><span class="lbl">Energy</span><div class="chips" id="ciEnergy">${[1, 2, 3, 4, 5].map((v) => `<button type="button" data-v="${v}">${v}</button>`).join('')}</div></div>
        <label class="xsleep"><span class="lbl">Slept (hours)</span><input id="ciSleep" type="number" min="0" max="16" step="0.5" inputmode="decimal" placeholder="7.5"></label></div>
        <div style="margin-top:12px"><div class="flex"><span class="lbl">Habits</span><span class="sp"></span><button type="button" class="ghost sm" id="ciHabEdit">Edit habits</button></div><div class="chips xhabits" id="ciHab"></div></div>
        <div class="xci2"><label id="ciIntL"><span class="lbl">Today I want to…</span><input id="ciInt" maxlength="120" placeholder="Finish the report, walk 30 min"></label>
        <label id="ciGratL"><span class="lbl">One thing I'm grateful for</span><input id="ciGrat" maxlength="160" placeholder="Chai with Mom"></label>
        <label id="ciNoteL"><span class="lbl">Note</span><input id="ciNote" maxlength="200" placeholder="How was today?"></label></div>
        <div id="ciStreaks" style="margin-top:12px"></div>`;
      $('#ciDate').value = T(); $('#ciDate').max = T();
      $('#ciDate').onchange = () => { ciDate = $('#ciDate').value || T(); fillCheckin(); };
      const tap = (sel, key) => $(sel).addEventListener('click', async (e) => {
        const b = e.target.closest('button[data-v]'); if (!b) return; const d = ciDate || T(), cur = dayOf(d)?.[key];
        const v = String(cur) === b.dataset.v ? null : +b.dataset.v; try { await saveDay(d, { [key]: v }); } catch (_) {}
      });
      tap('#ciMood', 'mood'); tap('#ciEnergy', 'energy');
      $('#ciHab').addEventListener('click', async (e) => {
        const b = e.target.closest('button[data-h]'); if (!b) return; const d = ciDate || T(), hab = { ...(dayOf(d)?.hab || {}) };
        if (hab[b.dataset.h]) delete hab[b.dataset.h]; else hab[b.dataset.h] = 1;
        b.classList.toggle('on'); try { await saveDay(d, { hab }); } catch (_) {}
      });
      let t1, t2;
      $('#ciSleep').addEventListener('input', () => { clearTimeout(t1); t1 = setTimeout(() => { const v = $('#ciSleep').value; saveDay(ciDate || T(), { sleep: v === '' ? null : Math.min(16, Math.max(0, +v)) }).catch(() => {}); }, 900); });
      $('#ciNote').addEventListener('input', () => { clearTimeout(t2); t2 = setTimeout(() => saveDay(ciDate || T(), { note: $('#ciNote').value.trim().slice(0, 200) }).catch(() => {}), 1200); });
      const t3 = {};
      for (const [sel, key, max] of [['#ciGrat', 'grat', 160], ['#ciInt', 'intent', 120]]) $(sel).addEventListener('input', () => { clearTimeout(t3[key]); t3[key] = setTimeout(() => saveDay(ciDate || T(), { [key]: $(sel).value.trim().slice(0, max) }).catch(() => {}), 1200); });
      $('#ciHabEdit').onclick = editHabits;
    }
    fillCheckin();
  }
  function fillCheckin() {
    const d = ciDate || T(), day = dayOf(d) || {}, hs = habits();
    $('#ciSetup').innerHTML = X.setupNote();
    document.querySelectorAll('#ciMood button').forEach((b) => b.classList.toggle('on', String(day.mood) === b.dataset.v));
    document.querySelectorAll('#ciEnergy button').forEach((b) => b.classList.toggle('on', String(day.energy) === b.dataset.v));
    if (document.activeElement !== $('#ciSleep')) $('#ciSleep').value = day.sleep ?? '';
    if (document.activeElement !== $('#ciNote')) $('#ciNote').value = day.note || '';
    if (document.activeElement !== $('#ciGrat')) $('#ciGrat').value = day.grat || '';
    if (document.activeElement !== $('#ciInt')) $('#ciInt').value = day.intent || '';
    const hr = new Date().getHours(), morning = d === T() && hr < 12, night = d !== T() || hr >= 18;
    const h3 = document.querySelector('#xCheck .xh h3'); if (h3) h3.textContent = d !== T() ? 'Check-in for ' + R.nice(d) : morning ? 'Morning check-in ☀️' : night ? 'Night check-in 🌙' : 'Daily check-in';
    const box = document.querySelector('#xCheck .xci2'); if (box) box.classList.toggle('am', morning);
    $('#ciHab').innerHTML = hs.length ? hs.map((h) => `<button type="button" data-h="${esc(h.id)}" class="${day.hab?.[h.id] ? 'on' : ''}">${esc(h.name)}</button>`).join('') : '<span class="note">Add a few small habits to tick off each day.</span>';
    const days = [...Array(14)].map((_, i) => R.addDays(T(), i - 13));
    $('#ciStreaks').innerHTML = hs.length ? '<div class="xstreaks">' + hs.map((h) => { const s = streak(h.id); return `<div class="xst"><span>${esc(h.name)}</span><span class="xdots14">${days.map((dd) => `<i class="${dayOf(dd)?.hab?.[h.id] ? 'on' : ''}" title="${R.nice(dd)}"></i>`).join('')}</span><b>${s ? '🔥 ' + s : '–'}</b></div>`; }).join('') + '</div>' : '';
  }
  function editHabits() {
    let hs = habits().slice();
    const m = X.modal(`<h3>Your habits</h3><p class="note">Keep it to a few. Tick them off on Today.</p><div id="heList" class="rows"></div>
      <form class="flex" id="heAdd" style="margin-top:8px"><input name="n" maxlength="40" placeholder="New habit, e.g. 🧘 Meditate" style="flex:1"><button type="submit">Add</button></form>
      <div class="chips" id="heSug" style="margin-top:8px">${SUGGEST.map((s) => `<button type="button">${esc(s)}</button>`).join('')}</div>
      <div class="flex" style="margin-top:14px"><button type="button" id="heSave">Save</button><button type="button" class="ghost" data-close>Cancel</button></div>`);
    const draw = () => { m.querySelector('#heList').innerHTML = hs.map((h, i) => `<div class="row"><div>${esc(h.name)}</div><span></span><button type="button" class="ghost sm" data-i="${i}" aria-label="Remove">✕</button></div>`).join('') || '<p class="note">No habits yet.</p>'; };
    const add = (n) => { n = n.trim(); if (n && !hs.some((h) => h.name === n) && hs.length < 12) hs.push({ id: 'h' + R.newId(), name: n }); draw(); };
    m.querySelector('#heList').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) { hs.splice(+b.dataset.i, 1); draw(); } };
    m.querySelector('#heAdd').onsubmit = (e) => { e.preventDefault(); add(e.target.n.value); e.target.n.value = ''; };
    m.querySelector('#heSug').onclick = (e) => { const b = e.target.closest('button'); if (b) add(b.textContent); };
    m.querySelector('#heSave').onclick = async () => { try { await X.saveGoals({ habits: hs }); m.close(); } catch (_) {} };
    draw();
  }

  /* ---------- body and sleep (Move) ---------- */
  function rBody() {
    const el = X.pan('move', 'xBody');
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.innerHTML = `${X.h('Body and sleep')}<form class="form" id="bdF"><label>Date<input name="d" type="date" required></label><label>Weight kg<input name="w" type="number" min="20" max="300" step="0.1" inputmode="decimal"></label><label>Waist cm<input name="waist" type="number" min="30" max="250" step="0.5" inputmode="decimal"></label><label>Goal weight kg<input name="goal" type="number" min="20" max="300" step="0.1" inputmode="decimal"></label><div class="flex w"><button type="submit">Save</button><span class="note" id="bdMsg"></span></div></form>
        <div id="bdOut" style="margin-top:12px"></div>`;
      const f = $('#bdF'); f.d.value = T(); f.d.max = T(); f.goal.value = X.goals().bodyGoal || '';
      f.d.onchange = () => { const day = dayOf(f.d.value) || {}; f.w.value = day.w ?? ''; f.waist.value = day.waist ?? ''; };
      f.onsubmit = async (e) => {
        e.preventDefault(); const d = f.d.value || T(), w = f.w.value === '' ? null : +f.w.value, waist = f.waist.value === '' ? null : +f.waist.value, goal = +f.goal.value || null;
        try {
          await saveDay(d, { w, waist });
          const latest = X.of('day').filter((x) => x.w).sort((a, b) => b.d.localeCompare(a.d))[0];
          const gp = {}; if (goal !== (X.goals().bodyGoal || null)) gp.bodyGoal = goal; if (latest && latest.d === d && w) gp.weight = w; // keeps calorie maths in step
          if (Object.keys(gp).length) await X.saveGoals(gp);
          $('#bdMsg').textContent = 'Saved.'; setTimeout(() => { $('#bdMsg').textContent = ''; }, 2000);
        } catch (_) {}
      };
    }
    const days = X.of('day'), since = R.addDays(T(), -180), ws = days.filter((d) => d.w && d.d >= since).map((d) => ({ x: d.d, y: +d.w }));
    const waist = days.filter((d) => d.waist && d.d >= since).map((d) => ({ x: d.d, y: +d.waist }));
    const sl = days.filter((d) => d.sleep != null && d.d >= R.addDays(T(), -30)).map((d) => ({ x: d.d, y: +d.sleep }));
    const goal = X.goals().bodyGoal, last = ws[ws.length - 1], month = ws.filter((p) => p.x >= R.addDays(T(), -30)), ch = month.length > 1 ? month[month.length - 1].y - month[0].y : null;
    const avg = (a) => a.length ? a.reduce((s, p) => s + p.y, 0) / a.length : 0, sl7 = sl.filter((p) => p.x >= R.addDays(T(), -7));
    $('#bdOut').innerHTML = X.setupNote() + `<div class="trio xtrio"><div><span class="lbl">Weight</span><b>${last ? last.y.toFixed(1) + ' kg' : '–'}</b><span class="note">${ch != null ? (ch > 0 ? '+' : '') + ch.toFixed(1) + ' kg in 30 days' : 'log it once a week'}</span></div>
      <div><span class="lbl">Waist</span><b>${waist.length ? waist[waist.length - 1].y + ' cm' : '–'}</b><span class="note">${waist.length > 1 ? ((waist[waist.length - 1].y - waist[0].y) > 0 ? '+' : '') + (waist[waist.length - 1].y - waist[0].y).toFixed(1) + ' cm since ' + R.nice(waist[0].x) : '&nbsp;'}</span></div>
      <div><span class="lbl">Sleep, last 7 days</span><b>${sl7.length ? avg(sl7).toFixed(1) + ' h' : '–'}</b><span class="note">${sl7.length ? (avg(sl7) < 7 ? 'aim for 7 to 9 hours' : 'good rest') : 'from your daily check-in'}</span></div></div>
      <div class="xcharts"><div><span class="lbl">Weight${goal ? ' (dashed: goal ' + goal + ' kg)' : ''}</span>${X.line(ws, { goal, color: 'var(--blue)', label: 'Weight', empty: 'Log your weight on two days to see the line.' })}</div>
      <div><span class="lbl">Sleep, last 30 days (dashed: 7 hours)</span>${X.line(sl, { goal: 7, color: 'var(--teal)', label: 'Sleep', empty: 'Add hours slept in the daily check-in on Today.' })}</div></div>`;
  }

  /* ---------- what your check-ins say (Reports) ---------- */
  function rInsights() {
    const el = X.pan('reports', 'xIns2');
    const from = R.addDays(T(), -60), days = X.of('day').filter((d) => d.d >= from && d.d < T());
    const spend = (d) => R.sum(R.txOn(d).filter((t) => t.t === 'exp' && t.pot !== 'other'));
    const avg = (arr, f) => arr.length ? arr.reduce((a, d) => a + f(d.d), 0) / arr.length : null;
    const out = [];
    const cmp = (lo, hi, f, what, unit) => { if (lo.length < 3 || hi.length < 3) return null; const a = avg(lo, f), b = avg(hi, f); return { a, b, what, unit }; };
    const s1 = cmp(days.filter((d) => d.sleep != null && d.sleep < 6), days.filter((d) => d.sleep >= 7), spend, 'spend', '₹');
    if (s1) out.push({ t: s1.a > s1.b * 1.15 ? 'warn' : 'good', h: 'Sleep and spending', b: `On days after less than 6 hours of sleep you spent ${inr(s1.a)} on average, against ${inr(s1.b)} after 7 hours or more.` });
    const s2 = cmp(days.filter((d) => d.mood && d.mood <= 2), days.filter((d) => d.mood >= 4), spend, 'spend', '₹');
    if (s2) out.push({ t: s2.a > s2.b * 1.15 ? 'warn' : 'good', h: 'Mood and spending', b: `On low-mood days you spent ${inr(s2.a)}, on good days ${inr(s2.b)}. ${s2.a > s2.b * 1.15 ? 'Watch for comfort orders on tough days.' : 'Your mood does not seem to drive your spending.'}` });
    const kc = (d) => R.mealsOn(d).reduce((a, m) => a + (+m.kcal || 0), 0);
    const s3 = cmp(days.filter((d) => d.sleep != null && d.sleep < 6 && kc(d.d) > 0), days.filter((d) => d.sleep >= 7 && kc(d.d) > 0), kc, 'kcal', '');
    if (s3) out.push({ t: s3.a > s3.b * 1.1 ? 'warn' : 'good', h: 'Sleep and food', b: `You ate about ${R.num(s3.a)} kcal after short nights and ${R.num(s3.b)} kcal after good sleep.` });
    const g = R.G().steps || 8000, s4 = cmp(days.filter((d) => d.mood && R.stepsOn(d.d) < g), days.filter((d) => d.mood && R.stepsOn(d.d) >= g), (d) => +dayOf(d)?.mood || 0, 'mood', '');
    if (s4) out.push({ t: s4.b > s4.a ? 'good' : 'tip', h: 'Steps and mood', b: `Your mood was ${s4.b.toFixed(1)} of 5 on days you hit your step goal, and ${s4.a.toFixed(1)} on other days.` });
    const hs = habits(); if (hs.length) { const done = days.filter((d) => d.hab && Object.keys(d.hab).length >= Math.ceil(hs.length / 2)), not = days.filter((d) => !d.hab || Object.keys(d.hab).length < Math.ceil(hs.length / 2)); const s5 = cmp(not, done, spend); if (s5) out.push({ t: 'tip', h: 'Habits and spending', b: `On days you kept at least half your habits you spent ${inr(s5.b)}, otherwise ${inr(s5.a)}.` }); }
    el.innerHTML = `<h3>What your check-ins say</h3>` + (out.length ? `<div class="ins">${out.map((o) => `<div class="${o.t}"><b>${esc(o.h)}</b>${esc(o.b)}</div>`).join('')}</div><p class="note" style="margin-bottom:0">From the last 60 days. Patterns, not proof.</p>` : '<p class="note">Fill in the daily check-in on Today (mood, sleep, habits) for a couple of weeks. Roz then shows how sleep and mood line up with your spending and food.</p>');
  }

  /* ---------- meal templates (Food) ---------- */
  function rTemplates() {
    const el = X.pan('food', 'xTpl');
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.innerHTML = `${X.h('Your usual meals', '<button type="button" class="ghost sm" id="tpSave">Save a meal</button>')}<p class="note" style="margin-top:4px">Tap to add to today in one go.</p><div id="tpOut" class="xtpl"></div>`;
      $('#tpSave').onclick = saveTpl;
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return; const t = X.get(b.dataset.id); if (!t) return;
        if (b.dataset.act === 'del') { if (await X.confirm('Remove ' + t.name + '?', 'Meals you already logged stay.', 'Remove')) await X.del(t.id); return; }
        if (b.dataset.act === 'add') {
          const hr = new Date().getHours(), when = hr < 11 ? 'Breakfast' : hr < 16 ? 'Lunch' : hr < 19 ? 'Snack' : 'Dinner';
          await R.put(R.ymOf(T()), { meals: { [R.newId()]: { d: T(), m: t.m || when, name: t.name, kcal: t.kcal | 0, p: t.p | 0, c: t.c | 0, f: t.f | 0, range: '', src: 'template', items: t.items || [], ts: new Date().toISOString(), order: '', orderAmt: 0 } } });
          R.toast(`${t.name} added to ${t.m || when}`);
        }
      });
    }
    const ts = X.of('meal_tpl');
    $('#tpOut').innerHTML = X.setupNote() + (ts.length ? ts.map((t) => `<span class="xtplc"><button type="button" class="xtplb" data-act="add" data-id="${esc(t.id)}"><b>+ ${esc(t.name)}</b><small>${R.num(t.kcal)} kcal${t.p ? ' · ' + t.p + 'g protein' : ''}${t.m ? ' · ' + esc(t.m) : ''}</small></button><button type="button" class="xtplx" data-act="del" data-id="${esc(t.id)}" aria-label="Remove ${esc(t.name)}">✕</button></span>`).join('') : '<p class="note">Save a meal you have often, like your usual breakfast, and add it with one tap next time.</p>');
  }
  function saveTpl() {
    const recent = []; let d = T();
    for (let i = 0; i < 14 && recent.length < 30; i++, d = R.addDays(d, -1)) recent.push(...R.mealsOn(d));
    const m = X.modal(`<h3>Save a usual meal</h3><form class="form">
      <label class="w">From a meal you logged<select name="from"><option value="">Type it myself</option>${recent.map((x, i) => `<option value="${i}">${esc(R.nice(x.d) + ' · ' + x.m + ' · ' + x.name + ' · ' + x.kcal + ' kcal')}</option>`).join('')}</select></label>
      <label class="w">Name<input name="name" maxlength="80" required placeholder="Poha and chai"></label>
      <label>Meal<select name="m"><option value="">Any time</option><option>Breakfast</option><option>Lunch</option><option>Snack</option><option>Dinner</option></select></label>
      <label>Calories<input name="kcal" type="number" min="0" inputmode="numeric" required></label>
      <label>Protein g<input name="p" type="number" min="0" inputmode="numeric"></label><label>Carbs g<input name="c" type="number" min="0" inputmode="numeric"></label><label>Fat g<input name="f" type="number" min="0" inputmode="numeric"></label>
      <div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
    const f = m.querySelector('form'); let items = [];
    f.from.onchange = () => { const x = recent[+f.from.value]; if (!x) return; f.name.value = x.name; f.m.value = x.m; f.kcal.value = x.kcal; f.p.value = x.p || ''; f.c.value = x.c || ''; f.f.value = x.f || ''; items = x.items || []; };
    f.onsubmit = async (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(f)); try { await X.save('meal_tpl', { name: v.name.trim(), m: v.m, kcal: +v.kcal || 0, p: +v.p || 0, c: +v.c || 0, f: +v.f || 0, items }); m.close(); } catch (_) {} };
  }

  X.add({
    render() { if (!X.ready) return; rCheckin(); rBody(); rTemplates(); if (S.view === 'reports') rInsights(); },
    leave() { ciDate = null; },
  });
})();
