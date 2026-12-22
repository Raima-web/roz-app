/* Roz personalisation, part 1: about you, and a Today screen that fits you.
   1 choose your cards · 2 greeting by name with a daily line · 3 life-stage setup · 4 your own categories
   5 accent colour and font · 6 weekday and weekend layouts · 11 payday cycle · 16 health targets from your body
   18/20 a coach that knows you · 45 step goal that adapts · 46 weather tips · 47 bedtime from wake-up time
   49 focus mode · 52 mood colour */
(function () {
  'use strict';
  const R = window.ROZ, X = window.ROZX;
  if (!R || !X) return;
  const { S, $, esc, inr } = R;
  const T = () => R.today();
  const ME = () => X.goals().me || {};
  const saveMe = (p) => X.saveGoals({ me: { ...ME(), ...p } });
  const opts = (list, cur) => list.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(cur ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('');
  X.me = ME; X.saveMe = saveMe;
  const isWeekend = () => [0, 6].includes(new Date().getDay());

  /* ---------- look: accent, font, focus, mood ---------- */
  X.applyMe = () => {
    const m = ME(), h = document.documentElement;
    h.dataset.accent = m.accent || 'sage'; h.dataset.font = m.font || 'default';
    h.classList.toggle('xfocus', !!m.focus);
    const day = X.get && X.get('day-' + T());
    if (m.moodTint !== false && day?.mood) h.dataset.mood = day.mood; else delete h.dataset.mood;
    try { localStorage.setItem('roz-look', JSON.stringify({ a: m.accent || 'sage', f: m.font || 'default', focus: !!m.focus })); } catch (_) {}
  };
  try { const l = JSON.parse(localStorage.getItem('roz-look') || 'null'); if (l) { document.documentElement.dataset.accent = l.a; document.documentElement.dataset.font = l.f; document.documentElement.classList.toggle('xfocus', !!l.focus); } } catch (_) {}

  /* ---------- 4. your own categories, and 3. life-stage presets ---------- */
  const baseIds = new Set(R.CATS.map((c) => c.id));
  function applyCats() {
    for (let i = R.CATS.length - 1; i >= 0; i--) if (!baseIds.has(R.CATS[i].id)) R.CATS.splice(i, 1);
    for (const c of ME().cats || []) R.CATS.splice(R.CATS.length - 1, 0, { id: c.id, name: `${c.emoji || '•'} ${c.name}`, apps: [] });
    const sel = document.getElementById('tCat');
    if (sel && (S.type || 'exp') === 'exp' && [...sel.options].map((o) => o.value).join() !== R.CATS.map((c) => c.id).join()) {
      const v = sel.value; sel.innerHTML = R.CATS.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join(''); if (R.CATS.some((c) => c.id === v)) sel.value = v;
    }
  }
  const STAGES = {
    student: { name: 'Student', cats: [['☕', 'Canteen and chai'], ['📚', 'Books and fees'], ['📱', 'Recharge and data']], habits: ['📖 Study 2 hours', '🚶 Walk 30 min'], save: 'Keep 10% of pocket money aside' },
    working: { name: 'Working', cats: [['🍱', 'Office lunch'], ['⛽', 'Petrol'], ['🚇', 'Office commute']], habits: ['🚶 Walk after lunch', '📵 No phone in bed'], save: 'Aim to save 20% of salary' },
    family: { name: 'Family', cats: [['🏫', 'School fees'], ['🧸', 'Kids'], ['🧹', 'House help'], ['🛕', 'Pooja and festivals']], habits: ['👨‍👩‍👧 Family dinner', '🚶 Evening walk'], save: 'Build 6 months of emergency money first' },
    business: { name: 'Business', cats: [['📦', 'Stock and supplies'], ['👷', 'Staff'], ['🏪', 'Shop rent']], habits: ['🧾 Note every cash sale', '🧘 10 min break'], save: 'Keep business and home money separate' },
    retired: { name: 'Retired', cats: [['💊', 'Medicines'], ['🛕', 'Pooja and donations'], ['🩺', 'Doctor visits']], habits: ['💊 Morning medicines', '🚶 Morning walk'], save: 'Keep 2 years of expenses in safe places' },
  };

  /* ---------- 16. health targets from your body ---------- */
  X.targets = () => {
    const m = ME(), g = R.G(), w = +g.weight || 0, h = +m.height || 0, age = m.birthYear ? new Date().getFullYear() - m.birthYear : 0;
    if (!(w && h && age)) return null;
    const bmr = 10 * w + 6.25 * h - 5 * age + (m.sex === 'm' ? 5 : m.sex === 'f' ? -161 : -78);
    const tdee = bmr * ({ low: 1.2, some: 1.375, active: 1.55, very: 1.725 }[m.activity || 'some']);
    const kcal = Math.round((tdee + (m.bodyAim === 'lose' ? -400 : m.bodyAim === 'gain' ? 300 : 0)) / 50) * 50;
    const prot = Math.round(w * (m.bodyAim === 'keep' || !m.bodyAim ? 1.2 : 1.6));
    const bmi = w / ((h / 100) ** 2);
    return { kcal, prot, bmi, water: Math.round(w * 35 / 250) * 250 };
  };

  /* ---------- About you (Profile) ---------- */
  function rAbout() {
    const el = X.pan('goals', 'xAbout', { wide: true });
    if (el.dataset.on) return; el.dataset.on = 1;
    const m = ME(), g = R.G();
    el.innerHTML = `<h2>About you</h2><p class="note">Roz uses this to fit the app to you: your name, your payday, your body and how you like to be coached. It stays in your account.</p>
      <form class="form" id="meF">
        <label>Call me<input name="nick" maxlength="30" value="${esc(m.nick || '')}" placeholder="${esc((S.prof.name || '').split(' ')[0] || 'Shyam')}"></label>
        <label>Life stage<select name="stage">${opts([['', 'Choose'], ...Object.entries(STAGES).map(([k, v]) => [k, v.name])], m.stage)}</select></label>
        <label>Payday (day of month)<select name="payday">${opts([[0, 'Not fixed'], ...[...Array(31)].map((_, i) => [i + 1, String(i + 1)])], m.payday || 0)}</select></label>
        <label>City<input name="city" maxlength="60" value="${esc(m.city || '')}" placeholder="Pune"></label>
        <label>Height cm<input name="height" type="number" min="100" max="230" inputmode="numeric" value="${esc(m.height || '')}"></label>
        <label>Year born<input name="birthYear" type="number" min="1920" max="2020" inputmode="numeric" value="${esc(m.birthYear || '')}"></label>
        <label>Body<select name="sex">${opts([['', 'Prefer not to say'], ['f', 'Female'], ['m', 'Male'], ['x', 'Other']], m.sex)}</select></label>
        <label>How active<select name="activity">${opts([['low', 'Mostly sitting'], ['some', 'A bit active'], ['active', 'Active'], ['very', 'Very active']], m.activity || 'some')}</select></label>
        <label>Body goal<select name="bodyAim">${opts([['keep', 'Stay as I am'], ['lose', 'Lose weight'], ['gain', 'Gain muscle']], m.bodyAim || 'keep')}</select></label>
        <label>I wake up at<input name="wake" type="time" value="${esc(m.wake || '07:00')}"></label>
        <label>Quiet hours from<select name="quietFrom">${opts([['', 'None'], ...[20, 21, 22, 23].map((h) => [h, h + ':00'])], m.quietFrom ?? 22)}</select></label>
        <label>to<select name="quietTo">${opts([[5, '5:00'], [6, '6:00'], [7, '7:00'], [8, '8:00'], [9, '9:00']], m.quietTo ?? 7)}</select></label>
        <label>Coach style<select name="coach">${opts([['friendly', 'Friendly'], ['strict', 'Strict'], ['funny', 'Funny'], ['hinglish', 'Hinglish']], m.coach || 'friendly')}</select></label>
        <label>Accent colour<select name="accent">${opts([['sage', 'Sage'], ['rose', 'Rose'], ['sand', 'Sand'], ['ocean', 'Ocean'], ['lavender', 'Lavender']], m.accent || 'sage')}</select></label>
        <label>Font<select name="font">${opts([['default', 'Roz (Manrope)'], ['rounded', 'Rounded'], ['serif', 'Serif'], ['system', 'Phone font']], m.font || 'default')}</select></label>
        <label class="toggle w"><input type="checkbox" name="stepsAdapt" ${m.stepsAdapt !== false ? 'checked' : ''}> Raise my step goal slowly as I get fitter</label>
        <label class="toggle w"><input type="checkbox" name="moodTint" ${m.moodTint !== false ? 'checked' : ''}> Let today's mood tint the app's colours</label>
        <label class="toggle w"><input type="checkbox" name="nudges" ${m.nudges !== false ? 'checked' : ''}> Water and walk nudges in the afternoon if I haven't logged any (phone reminders)</label>
        <div class="flex w"><button type="submit">Save</button><span class="note" id="meMsg"></span></div>
      </form><div id="meTargets"></div><div id="meStage"></div>
      <h3 style="margin-top:16px">Your own categories</h3><p class="note">Add categories with an emoji, like ☕ Chai or ⛽ Petrol. They show up when you add a spend.</p>
      <div id="meCats" class="chips"></div>
      <form class="flex" id="meCatF" style="margin-top:8px"><input name="emoji" maxlength="4" placeholder="☕" style="width:64px;flex:none" aria-label="Emoji"><input name="name" maxlength="30" placeholder="Chai" style="flex:1" aria-label="Category name" required><button type="submit">Add</button></form>`;
    const f = $('#meF');
    f.onsubmit = async (e) => {
      e.preventDefault(); const v = Object.fromEntries(new FormData(f)), old = ME();
      const p = { nick: v.nick.trim(), stage: v.stage, payday: +v.payday || 0, city: v.city.trim(), height: +v.height || null, birthYear: +v.birthYear || null, sex: v.sex, activity: v.activity, bodyAim: v.bodyAim, wake: v.wake, quietFrom: v.quietFrom === '' ? null : +v.quietFrom, quietTo: +v.quietTo, coach: v.coach, accent: v.accent, font: v.font, stepsAdapt: !!v.stepsAdapt, moodTint: !!v.moodTint, nudges: !!v.nudges };
      if (p.city !== (old.city || '')) { p.lat = null; p.lon = null; localStorage.removeItem('roz-wx'); }
      try { await saveMe(p); $('#meMsg').textContent = 'Saved.'; X.applyMe(); drawTargets(); drawStage(old.stage !== p.stage); } catch (_) {}
    };
    $('#meCatF').onsubmit = async (e) => {
      e.preventDefault(); const n = e.target.name.value.trim(); if (!n) return;
      const cats = [...(ME().cats || []), { id: 'c_' + R.newId(), name: n.slice(0, 30), emoji: (e.target.emoji.value.trim() || '•').slice(0, 4) }].slice(0, 20);
      try { await saveMe({ cats }); e.target.reset(); applyCats(); drawCats(); } catch (_) {}
    };
    $('#meCats').onclick = async (e) => { const b = e.target.closest('[data-cdel]'); if (!b) return; if (!(await X.confirm('Remove this category?', 'Entries already in it keep it.', 'Remove'))) return; await saveMe({ cats: (ME().cats || []).filter((c) => c.id !== b.dataset.cdel) }); applyCats(); drawCats(); };
    drawTargets(); drawCats(); drawStage(false);
  }
  function drawCats() { $('#meCats').innerHTML = (ME().cats || []).map((c) => `<button type="button" data-cdel="${esc(c.id)}" title="Remove">${esc(c.emoji)} ${esc(c.name)} ✕</button>`).join('') || '<span class="note">None yet.</span>'; }
  function drawTargets() {
    const t = X.targets(), g = R.G(), el = $('#meTargets'); if (!el) return;
    if (!t) { el.innerHTML = '<p class="note">Add your height, year born and weight (in Your goals) to get calorie and protein targets made for you.</p>'; return; }
    const bmiTxt = t.bmi < 18.5 ? 'under the healthy range' : t.bmi < 23 ? 'in the healthy range for Indians' : t.bmi < 25 ? 'a little above the healthy range for Indians' : 'above the healthy range';
    el.innerHTML = `<div class="xcard"><b>Made for you:</b> about <b>${R.num(t.kcal)} kcal</b> and <b>${t.prot} g protein</b> a day, and ${R.num(t.water)} ml of water. BMI ${t.bmi.toFixed(1)}, ${bmiTxt}.
      ${t.kcal !== +g.kcal || t.prot !== +g.prot ? '<div class="flex" style="margin-top:8px"><button type="button" class="sm" id="meUse">Use these as my goals</button></div>' : '<div class="note">Your goals already match.</div>'}</div>`;
    $('#meUse')?.addEventListener('click', async () => { try { await X.saveGoals({ kcal: t.kcal, prot: t.prot, water: t.water }); R.toast('Goals updated'); drawTargets(); } catch (_) {} });
  }
  function drawStage(fresh) {
    const st = STAGES[ME().stage], el = $('#meStage'); if (!el) return;
    if (!st) { el.innerHTML = ''; return; }
    const have = new Set((ME().cats || []).map((c) => c.name)), missing = st.cats.filter(([, n]) => !have.has(n));
    el.innerHTML = `<div class="xcard"><b>${esc(st.name)} setup</b><div class="note">${esc(st.save)}.${missing.length ? ' Add categories ' + missing.map(([e, n]) => e + ' ' + n).join(', ') + ' and habits ' + st.habits.join(', ') + '?' : ''}</div>${missing.length ? '<div class="flex" style="margin-top:8px"><button type="button" class="sm" id="meStageGo">Set it up</button></div>' : ''}</div>`;
    $('#meStageGo')?.addEventListener('click', async () => {
      const cats = [...(ME().cats || []), ...missing.map(([e, n]) => ({ id: 'c_' + R.newId(), name: n, emoji: e }))];
      const hs = X.goals().habits || [], names = new Set(hs.map((h) => h.name));
      try { await X.saveGoals({ me: { ...ME(), cats }, habits: [...hs, ...st.habits.filter((n) => !names.has(n)).map((n) => ({ id: 'h' + R.newId(), name: n }))] }); applyCats(); drawCats(); drawStage(false); R.toast('Set up for ' + st.name.toLowerCase()); } catch (_) {}
    });
    if (fresh && missing.length) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  /* ---------- 1 and 6. Choose your cards, weekday and weekend layouts ---------- */
  const BLOCKS = { hero: 'This month and today', quick: 'Quick add', checkin: 'Daily check-in', overview: 'Spending overview', life: 'Life score', coach: 'Coach and Ask Roz', cards: 'Your cards' };
  function tagToday() {
    const sec = document.querySelector('section[data-v="today"]'); if (!sec) return [];
    const kids = [...sec.children], grids = kids.filter((k) => k.classList.contains('grid') && !k.classList.contains('xgrid'));
    const set = (el, k) => { if (el && !el.dataset.blk) el.dataset.blk = k; };
    set(sec.querySelector(':scope > .hero'), 'hero'); set(sec.querySelector(':scope > .qhead'), 'quick'); set(sec.querySelector(':scope > .qrow'), 'quick');
    set(grids[0], 'overview'); set(grids[1], 'coach'); set(sec.querySelector(':scope > #xCheck'), 'checkin'); set(sec.querySelector(':scope > .xgrid'), 'cards');
    set(document.getElementById('lsOut')?.closest('.pan'), 'life');
    return sec;
  }
  const layout = () => { const l = (ME().layout || {})[isWeekend() ? 'weekend' : 'weekday'] || (ME().layout || {}).weekday || {}; return { order: l.order || [], hide: l.hide || [] }; };
  X.cardOn = (id) => !layout().hide.includes(id);
  function applyLayout() {
    const sec = tagToday(); if (!sec) return; const L = layout(), def = ['hero', 'checkin', 'quick', 'cards', 'overview', 'life', 'coach'];
    const order = [...L.order.filter((k) => def.includes(k)), ...def.filter((k) => !L.order.includes(k))];
    sec.querySelectorAll(':scope > [data-blk]').forEach((el) => { el.style.order = String(order.indexOf(el.dataset.blk) + 1); el.hidden = L.hide.includes(el.dataset.blk); });
    sec.querySelectorAll(':scope > .xgrid > [id]').forEach((el) => { el.classList.toggle('xhid', L.hide.includes(el.id)); const i = L.order.indexOf(el.id); el.style.order = i >= 0 ? String(i) : '50'; });
  }
  function customise() {
    let which = isWeekend() ? 'weekend' : 'weekday';
    const cards = [...document.querySelectorAll('section[data-v="today"] > .xgrid > [id]')].map((el) => [el.id, el.querySelector('h3,h2')?.textContent || el.id]);
    const m = X.modal(`<h3>Choose your Today screen</h3><div class="seg" id="cuW"><button type="button" data-w="weekday">Weekdays</button><button type="button" data-w="weekend">Weekends</button></div>
      <p class="note">Move things up or down, or switch them off. Weekends can look different.</p><div id="cuList" class="rows"></div>
      <div class="flex" style="margin-top:12px"><button type="button" id="cuSave">Save</button><button type="button" class="ghost" id="cuReset">Reset</button><button type="button" class="ghost" data-close>Cancel</button></div>`);
    const all = { ...(ME().layout || {}) };
    const get = () => { const l = all[which] || all.weekday || {}; const keys = [...Object.keys(BLOCKS), ...cards.map(([id]) => id)]; const order = [...(l.order || []).filter((k) => keys.includes(k)), ...keys.filter((k) => !(l.order || []).includes(k))]; return { order, hide: [...(l.hide || [])] }; };
    let cur = get();
    const name = (k) => BLOCKS[k] || (cards.find(([id]) => id === k) || [, k])[1];
    const draw = () => { m.querySelectorAll('#cuW button').forEach((b) => b.classList.toggle('on', b.dataset.w === which)); m.querySelector('#cuList').innerHTML = cur.order.map((k, i) => `<div class="row"><label class="toggle"><input type="checkbox" data-k="${esc(k)}" ${cur.hide.includes(k) ? '' : 'checked'}> ${esc(name(k))}${BLOCKS[k] ? '' : ' <span class="note">card</span>'}</label><span></span><span class="flex"><button type="button" class="ghost sm" data-up="${i}" aria-label="Move up">↑</button><button type="button" class="ghost sm" data-dn="${i}" aria-label="Move down">↓</button></span></div>`).join(''); };
    m.querySelector('#cuW').onclick = (e) => { const b = e.target.closest('[data-w]'); if (!b) return; all[which] = cur; which = b.dataset.w; cur = get(); draw(); };
    m.querySelector('#cuList').onclick = (e) => { const u = e.target.closest('[data-up]'), d = e.target.closest('[data-dn]'); const i = u ? +u.dataset.up : d ? +d.dataset.dn : -1; if (i < 0) return; const j = u ? i - 1 : i + 1; if (j < 0 || j >= cur.order.length) return; [cur.order[i], cur.order[j]] = [cur.order[j], cur.order[i]]; draw(); };
    m.querySelector('#cuList').onchange = (e) => { const k = e.target.dataset.k; if (!k) return; cur.hide = e.target.checked ? cur.hide.filter((x) => x !== k) : [...cur.hide, k]; };
    m.querySelector('#cuReset').onclick = () => { cur = { order: [...Object.keys(BLOCKS), ...cards.map(([id]) => id)], hide: [] }; draw(); };
    m.querySelector('#cuSave').onclick = async () => { all[which] = cur; try { await saveMe({ layout: all }); m.close(); applyLayout(); } catch (_) {} };
    draw();
  }

  /* ---------- 2. greeting by name, 49 focus mode, 47 bedtime ---------- */
  const LINES = ['Small steps every day add up.', 'Spend on what you love, cut back on what you don\'t notice.', 'A glass of water before chai is a good start.', 'Ten minutes of walking after a meal helps your sugar.', 'Check one bill today you forgot you pay.', 'Cook one meal at home today, your wallet will thank you.', 'Sleep is the cheapest health plan.', 'Saving first, spending second.', 'Write down one thing that went well today.', 'Take the stairs once today.', 'Before you order, ask: am I hungry or bored?', 'Every rupee you track is a rupee you control.', 'Stretch for two minutes between calls.', 'Call someone you haven\'t spoken to in a while.', 'Put your phone away for the first 30 minutes of the day.', 'A calm month starts with a planned week.', 'Protein at breakfast keeps you full longer.', 'Unsubscribe from one shopping app\'s notifications.', 'Celebrate the days you stay under budget.', 'Fresh air for five minutes resets the mind.'];
  function greet() {
    const el = $('#hello'); if (!el) return;
    const h = new Date().getHours(), part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const name = ME().nick || (S.prof.name || '').split(' ')[0] || '';
    const want = `${part}${name ? ', ' + name : ''} 🌿`; if (el.textContent !== want) el.textContent = want;
    let sub = document.getElementById('xHelloSub');
    if (!sub) { sub = document.createElement('div'); sub.id = 'xHelloSub'; sub.className = 'note xhello'; el.after(sub); }
    const P = R.G(), ym = R.ymOf(T()), plan = (S.months[ym] || {}).plan, budget = plan ? plan.spend + (plan.extra || 0) : P.budget;
    const spent = R.sum(R.list(ym, 'tx').filter((t) => t.t === 'exp' && t.pot !== 'other' && t.pot !== 'savings')), daysLeft = +R.lastDay(ym).slice(8) - +T().slice(8) + 1;
    const today = R.sum(R.txOn(T()).filter((t) => t.t === 'exp' && t.pot !== 'other' && t.pot !== 'savings')), perDay = Math.max(0, (budget - spent + today) / daysLeft) - today;
    const line = LINES[(Math.floor(Date.now() / 864e5)) % LINES.length];
    sub.innerHTML = `${budget ? (perDay >= 0 ? `<b>${inr(perDay)}</b> left to spend today.` : `<b>${inr(-perDay)}</b> over today's share.`) + ' ' : ''}${esc(line)} <button type="button" class="ghost sm xfocusbtn" id="xFocusBtn">${ME().focus ? 'Show money' : 'Focus mode'}</button> <button type="button" class="ghost sm" id="xCustom">Customise</button>`;
    $('#xFocusBtn').onclick = async () => { try { await saveMe({ focus: !ME().focus }); X.applyMe(); greet(); R.toast(ME().focus ? 'Focus mode: money is hidden. Breathe.' : 'Money is back'); } catch (_) {} };
    $('#xCustom').onclick = customise;
  }
  const bedtime = () => { const [h, mi] = (ME().wake || '07:00').split(':').map(Number); let t = h * 60 + mi - 8 * 60 - 15; if (t < 0) t += 1440; const hh = Math.floor(t / 60), mm = t % 60; return `${(hh % 12) || 12}:${String(mm).padStart(2, '0')} ${hh >= 12 ? 'PM' : 'AM'}`; };
  X.bedtime = bedtime;

  /* ---------- 11. payday cycle ---------- */
  function rPayday() {
    const pd = ME().payday, el = X.pan('today', 'xPayday');
    if (!pd) { el.innerHTML = `${X.h('Payday cycle')}<p class="note">Set your payday in Profile > About you, and Roz shows your budget from one salary to the next.</p>`; return; }
    const t = T(), [y, mo, d] = t.split('-').map(Number), dim = (yy, mm) => new Date(yy, mm, 0).getDate();
    let start = `${y}-${R.pad(mo)}-${R.pad(Math.min(pd, dim(y, mo)))}`;
    if (start > t) { const py = mo === 1 ? y - 1 : y, pm = mo === 1 ? 12 : mo - 1; start = `${py}-${R.pad(pm)}-${R.pad(Math.min(pd, dim(py, pm)))}`; }
    const next = X.addMonths(start, 1), days = Math.round((Date.parse(next) - Date.parse(start)) / 864e5), left = Math.max(1, Math.round((Date.parse(next) - Date.parse(t)) / 864e5));
    const tx = X.txBetween(start, t).filter((x) => x.t === 'exp' && x.pot !== 'other' && x.pot !== 'savings'), spent = R.sum(tx);
    const plan = (S.months[R.ymOf(t)] || {}).plan, budget = plan ? plan.spend + (plan.extra || 0) : R.G().budget;
    const per = (budget - spent) / left;
    el.innerHTML = `${X.h('Payday cycle', `<span class="note">next salary ${R.whenTxt(next)}</span>`)}
      <div class="flex" style="align-items:baseline"><b style="font-size:26px">${inr(Math.max(0, budget - spent))}</b><span class="note">left of ${inr(budget)} until ${R.nice(next)}</span></div>
      <div class="bar"><i style="width:${Math.min(100, spent / Math.max(1, budget) * 100)}%;background:${spent > budget ? 'var(--red)' : 'var(--blue)'}"></i></div>
      <p class="note" style="margin:0">${per > 0 ? `About <b>${inr(per)}</b> a day for the next ${left} day${left === 1 ? '' : 's'}.` : 'You are over budget for this cycle. Try a few no-spend days.'} Day ${days - left + 1} of ${days}.</p>`;
  }

  /* ---------- 45. step goal that adapts ---------- */
  function rSteps() {
    const el = X.pan('today', 'xStepsAdapt'), g = R.G().steps || 8000, days = [...Array(7)].map((_, i) => R.addDays(T(), -i - 1)), st = days.map(R.stepsOn), logged = st.filter((v) => v > 0);
    if (logged.length < 4) { el.innerHTML = `${X.h('Your step goal')}<p class="note">Log steps on 4 or more days this week and Roz suggests a goal that fits you. Now: ${R.num(g)} a day.</p>`; return; }
    const hit = st.filter((v) => v >= g).length, avg = logged.reduce((a, b) => a + b, 0) / logged.length;
    let next = g; if (hit >= 5) next = Math.min(15000, g + 500); else if (hit <= 1 && avg < g * 0.6) next = Math.max(3000, Math.round(avg * 1.1 / 500) * 500);
    const wk = R.addDays(T(), -((new Date().getDay() + 6) % 7));
    if (next !== g && ME().stepsAdapt !== false && ME().stepsAt !== wk) { X.saveGoals({ steps: next, me: { ...ME(), stepsAt: wk } }).then(() => R.toast(`Step goal is now ${R.num(next)} a day`)).catch(() => {}); }
    el.innerHTML = `${X.h('Your step goal')}<p class="note" style="margin:0">You hit ${R.num(g)} steps on ${hit} of the last 7 days (about ${R.num(avg)} a day). ${next > g ? `Roz is raising it to ${R.num(next)}.` : next < g ? `Roz is easing it to ${R.num(next)} so it feels doable.` : hit >= 3 ? 'Keep going, this goal fits you.' : 'A short walk after dinner makes a big difference.'}</p>`;
  }

  /* ---------- 46. weather tips (Open-Meteo, free and keyless) ---------- */
  let wxBusy = false;
  async function rWeather() {
    const el = X.pan('today', 'xWeather'), m = ME();
    if (!m.city) { el.innerHTML = `${X.h('Weather tips')}<p class="note">Add your city in Profile > About you to get tips for the weather.</p>`; return; }
    let wx; try { wx = JSON.parse(localStorage.getItem('roz-wx') || 'null'); } catch (_) {}
    if (!wx || Date.now() - wx.at > 2 * 3600e3 || wx.city !== m.city) {
      if (wxBusy || !navigator.onLine) return; wxBusy = true;
      try {
        let { lat, lon } = m;
        if (lat == null) { const g = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=' + encodeURIComponent(m.city))).json(); const r = g?.results?.[0]; if (!r) throw new Error('city'); lat = r.latitude; lon = r.longitude; saveMe({ lat, lon }).catch(() => {}); }
        const d = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max&forecast_days=1&timezone=Asia%2FKolkata`)).json();
        wx = { at: Date.now(), city: m.city, now: d.current?.temperature_2m, max: d.daily?.temperature_2m_max?.[0], min: d.daily?.temperature_2m_min?.[0], rain: d.daily?.precipitation_probability_max?.[0], uv: d.daily?.uv_index_max?.[0] };
        localStorage.setItem('roz-wx', JSON.stringify(wx));
      } catch (e) { el.innerHTML = `${X.h('Weather tips')}<p class="note">${e.message === 'city' ? 'Roz could not find that city. Check the spelling in Profile.' : 'Weather is not available right now.'}</p>`; wxBusy = false; return; }
      wxBusy = false;
    }
    const tips = [];
    if (wx.max >= 35) tips.push(`Hot day (${Math.round(wx.max)}°). Drink about 1 litre more water than usual and walk early or late.`);
    else if (wx.max >= 30) tips.push('Warm day. Keep a water bottle with you.');
    if (wx.rain >= 60) tips.push(`${wx.rain}% chance of rain. Try an indoor walk, stairs or a home workout.`);
    if (wx.uv >= 8) tips.push('Strong sun between 11 and 3. Use shade or sunscreen.');
    if (wx.min <= 12) tips.push('Cold morning. Warm water and a few stretches before you head out.');
    if (!tips.length) tips.push('Pleasant weather. A good day for a longer walk.');
    el.innerHTML = `${X.h('Weather tips', `<span class="note">${esc(m.city)} · ${Math.round(wx.now ?? wx.max)}°</span>`)}<p class="note" style="margin:0">${tips.map(esc).join(' ')}</p><p class="note" style="margin:6px 0 0;font-size:12px">Weather by Open-Meteo.</p>`;
  }

  /* ---------- 18 and 20. the coach and Ask Roz know you ---------- */
  X.aiExtra = (task) => {
    if (!['coach', 'chat', 'week_note'].includes(task)) return {};
    const m = ME(), g = R.G(), loans = (S.loans || []).filter((l) => l.status === 'active');
    const days = (X.of ? X.of('day') : []).filter((d) => d.d >= R.addDays(T(), -30)), avg = (k) => { const v = days.map((d) => d[k]).filter((x) => x != null); return v.length ? (v.reduce((a, b) => a + +b, 0) / v.length).toFixed(1) : null; };
    const about = [m.nick && 'Name: ' + m.nick, m.stage && 'Life stage: ' + (STAGES[m.stage]?.name || m.stage), m.payday && 'Salary comes on day ' + m.payday, m.city && 'City: ' + m.city,
      m.bodyAim && 'Body goal: ' + m.bodyAim, `Goals: spend ${g.budget}/month, save ${g.save}/month, ${g.kcal} kcal, ${g.prot} g protein, ${g.steps} steps`,
      loans.length && 'Loans: ' + loans.map((l) => `${l.name} ₹${Math.round(l.bal)} left${l.emi ? ', EMI ₹' + Math.round(l.emi) : ''}`).join('; '),
      (X.goals().habits || []).length && 'Habits: ' + X.goals().habits.map((h) => h.name).join(', '),
      avg('sleep') && 'Average sleep last 30 days: ' + avg('sleep') + ' h', avg('mood') && 'Average mood: ' + avg('mood') + '/5',
      X.planAbout && X.planAbout(), (S.goals || []).length && 'Money goals: ' + S.goals.map((x) => `${x.name} ₹${x.target}`).join(', ')].filter(Boolean).join('\n');
    return { style: m.coach || 'friendly', about: about.slice(0, 3000) };
  };

  X.add({
    enter() { applyCats(); X.applyMe(); },
    render() {
      if (!X.ready) return; applyCats(); X.applyMe(); rAbout();
      if (S.view === 'today') { greet(); rPayday(); rSteps(); rWeather(); applyLayout(); }
    },
    leave() { document.getElementById('xAbout')?.removeAttribute('data-on'); for (let i = R.CATS.length - 1; i >= 0; i--) if (!baseIds.has(R.CATS[i].id)) R.CATS.splice(i, 1); },
  });
})();
