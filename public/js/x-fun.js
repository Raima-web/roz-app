/* Roz personalisation, part 3: goals your way, memories and fun.
   13 dream goals with photos · 14 weekly challenges · 15 debt-free countdown · 17 ideal day · 19 Monday plan and Sunday review
   26 month story · 27 year recap · 28 on this day · 30 birthdays and anniversaries · 51 to-do list · 53 levels and XP
   54 streak freeze · 55 family step challenge · 56 savings jar · 57 celebrations · 59 share your day · 60 life timeline */
(function () {
  'use strict';
  const R = window.ROZ, X = window.ROZX;
  if (!R || !X) return;
  const { S, $, esc, inr } = R;
  const T = () => R.today();
  const ME = () => X.goals().me || {};
  const saveMe = (p) => X.saveGoals({ me: { ...ME(), ...p } });
  const weekStart = (d = T()) => R.addDays(d, -((new Date(d + 'T00:00').getDay() + 6) % 7));
  const dayItem = (d) => X.get('day-' + d);
  const logged = (d) => R.txOn(d).length || R.mealsOn(d).length || R.stepsOn(d) || dayItem(d);
  const spentOn = (d) => R.sum(R.txOn(d).filter((t) => t.t === 'exp' && t.pot !== 'other'));
  const waterOn = (d) => +((S.months[R.ymOf(d)] || {}).water || {})[d.slice(8)] || 0;

  /* ---------- 57. celebrations ---------- */
  const QUOTES = ['Look at you go! 🌿', 'Small wins, every day. Well done.', 'That\'s a habit becoming you.', 'Proud of you. Keep the streak gentle and steady.', 'One more step towards the life you want.'];
  X.celebrate = (msg) => {
    const how = ME().celebrate || 'confetti';
    if (how === 'off') return;
    if (how === 'confetti' || how === 'all') confetti();
    if (how === 'sound' || how === 'all') chime();
    R.toast((msg ? msg + ' ' : '') + (how === 'quote' || how === 'all' ? QUOTES[Math.floor(Math.random() * QUOTES.length)] : '🎉'));
  };
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas'); c.className = 'xconfetti'; c.width = innerWidth; c.height = innerHeight; document.body.append(c);
    const ctx = c.getContext('2d'), cols = ['#8fb088', '#c27a5f', '#b8924e', '#5f9a8f', '#c9839a', '#e9d7a6'];
    const ps = [...Array(110)].map(() => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.4, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, r: Math.random() * 6.28, s: 5 + Math.random() * 6, col: cols[Math.floor(Math.random() * cols.length)] }));
    let f = 0; const step = () => { ctx.clearRect(0, 0, c.width, c.height); for (const p of ps) { p.x += p.vx; p.y += p.vy; p.r += 0.1; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.col; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); } if (++f < 150) requestAnimationFrame(step); else c.remove(); };
    requestAnimationFrame(step);
  }
  function chime() { try { const a = new (window.AudioContext || window.webkitAudioContext)(); [523.25, 659.25, 783.99].forEach((fq, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = fq; o.type = 'sine'; g.gain.setValueAtTime(0.0001, a.currentTime + i * 0.12); g.gain.exponentialRampToValueAtTime(0.15, a.currentTime + i * 0.12 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + i * 0.12 + 0.5); o.connect(g).connect(a.destination); o.start(a.currentTime + i * 0.12); o.stop(a.currentTime + i * 0.12 + 0.6); }); } catch (_) {} }
  const once = (key) => { const k = 'roz-cel-' + S.uid + '-' + key; if (localStorage.getItem(k)) return false; localStorage.setItem(k, '1'); return true; };

  /* ---------- 13. dream goals with photos ---------- */
  const urls = {};
  async function photo(path) { if (urls[path]) return urls[path]; const { data } = await S.sb.storage.from('receipts').createSignedUrl(path, 3600); urls[path] = data?.signedUrl || ''; return urls[path]; }
  const goalVal = (g) => (+g.saved || 0) + (S.inv || []).filter((h) => h.goal === g.id).reduce((a, h) => a + R.hValue(h), 0);
  async function rDreams() {
    const el = X.pan('today', 'xDreams'), gs = S.goals || [], ph = ME().goalPhotos || {};
    el.classList.toggle('xquiet', !gs.length);
    if (!gs.length) { el.innerHTML = `${X.h('Dream goals')}<p class="note" style="margin:0">Add a money goal (a bike, a trip, a laptop) in Invest > Money goals, then give it a photo here.</p>`; return; }
    el.innerHTML = X.h('Dream goals') + '<div class="xdreams">' + gs.slice(0, 6).map((g) => { const v = goalVal(g), p = Math.min(100, v / Math.max(1, +g.target) * 100); return `<div class="xdream" data-g="${esc(g.id)}"><div class="xdream-in"><b>${esc(g.name)}</b><span>${inr(v)} of ${inr(g.target)}${g.by_date ? ' · by ' + R.nice(g.by_date) : ''}</span><div class="bar"><i style="width:${p}%"></i></div></div><label class="xdream-ph" title="Add a photo">📷<input type="file" accept="image/*" data-gph="${esc(g.id)}" hidden></label></div>`; }).join('') + '</div>';
    for (const g of gs) { if (ph[g.id]) photo(ph[g.id]).then((u) => { const d = el.querySelector(`[data-g="${CSS.escape(g.id)}"]`); if (d && u) d.style.backgroundImage = `url("${u.replace(/"/g, '%22')}")`; }).catch(() => {}); if (goalVal(g) >= +g.target && +g.target > 0 && once('goal-' + g.id)) X.celebrate(`You reached ${g.name}!`); }
    el.onchange = async (e) => {
      const i = e.target.closest('[data-gph]'); if (!i || !i.files[0]) return; const id = i.dataset.gph;
      try { const bmp = await createImageBitmap(i.files[0]), k = Math.min(1, 900 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = bmp.width * k; c.height = bmp.height * k; c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8)); const path = `${S.uid}/goal-${id}-${Date.now().toString(36)}.jpg`; const { error } = await S.sb.storage.from('receipts').upload(path, blob, { contentType: 'image/jpeg' }); if (error) throw error; if (ph[id]) S.sb.storage.from('receipts').remove([ph[id]]); await saveMe({ goalPhotos: { ...ph, [id]: path } }); }
      catch (err) { R.toast('Could not add the photo. Run the update SQL in Supabase first.'); }
    };
  }

  /* ---------- 14. weekly challenges ---------- */
  const CH = {
    no_app: { name: (c) => `No ${c.app || 'Swiggy'} this week`, need: 1, prog: (c, ds) => ({ v: ds.filter((d) => d <= T()).every((d) => !R.txOn(d).some((t) => (t.app || '').toLowerCase() === (c.app || 'swiggy').toLowerCase())) ? 1 : 0, ok: !ds.some((d) => R.txOn(d).some((t) => (t.app || '').toLowerCase() === (c.app || 'swiggy').toLowerCase())), live: true }) },
    steps: { name: (c) => `${R.num(c.target || 10000)} steps on 5 days`, need: 5, prog: (c, ds) => ({ v: ds.filter((d) => R.stepsOn(d) >= (c.target || 10000)).length }) },
    nospend: { name: () => '3 no-spend days', need: 3, prog: (c, ds) => ({ v: ds.filter((d) => d < T() && !R.txOn(d).some((t) => t.t === 'exp')).length }) },
    cook: { name: () => 'Cook at home 10 meals', need: 10, prog: (c, ds) => ({ v: ds.flatMap(R.mealsOn).filter((m) => !m.order && m.src !== 'delivery').length }) },
    water: { name: () => 'Water goal on 5 days', need: 5, prog: (c, ds) => ({ v: ds.filter((d) => waterOn(d) >= (R.G().water || 2500)).length }) },
    sleep: { name: () => '7+ hours of sleep on 5 nights', need: 5, prog: (c, ds) => ({ v: ds.filter((d) => +dayItem(d)?.sleep >= 7).length }) },
  };
  function rChallenge() {
    const el = X.pan('today', 'xChallenge'), ws = weekStart(), ds = [...Array(7)].map((_, i) => R.addDays(ws, i));
    const c = X.of('challenge').find((x) => x.start === ws);
    const done = X.of('challenge').filter((x) => x.done).length;
    if (!c) { el.innerHTML = `${X.h('This week\'s challenge', done ? `<span class="note">🏅 ${done} won</span>` : '')}<div class="chips">${Object.entries(CH).map(([k, v]) => `<button type="button" data-ch="${k}">${esc(v.name({}))}</button>`).join('')}</div>`; }
    else {
      const def = CH[c.type], p = def.prog(c, ds), need = def.need, pct = def === CH.no_app ? (p.ok ? Math.round((ds.filter((d) => d <= T()).length / 7) * 100) : 0) : Math.min(100, p.v / need * 100);
      const won = def === CH.no_app ? (p.ok && T() >= ds[6]) : p.v >= need, failed = def === CH.no_app && !p.ok;
      if (won && !c.done) { X.save('challenge', { ...c, done: true }, c.id, c.d).then(() => X.celebrate('Challenge won: ' + def.name(c) + '!')).catch(() => {}); }
      el.innerHTML = `${X.h('This week\'s challenge', `<span class="note">🏅 ${done} won</span>`)}<b>${esc(def.name(c))}</b>
        <div class="bar"><i style="width:${pct}%;background:${failed ? 'var(--red)' : 'var(--blue)'}"></i></div>
        <p class="note" style="margin:0">${c.done || won ? 'Done! 🏅 Pick a new one next Monday.' : failed ? 'Missed it this time. No worries, try again next week.' : def === CH.no_app ? `${ds.filter((d) => d <= T()).length} of 7 days clean so far.` : `${p.v} of ${need} so far. ${R.whenTxt(ds[6]).replace('in ', '')} left.`} <button type="button" class="ghost sm" data-chdel="${esc(c.id)}">Change</button></p>`;
    }
    el.onclick = async (e) => {
      const b = e.target.closest('[data-ch]'), d = e.target.closest('[data-chdel]');
      if (b) { let app = ''; if (b.dataset.ch === 'no_app') { app = await askApp(); if (!app) return; } try { await X.save('challenge', { type: b.dataset.ch, app: (app || '').trim().slice(0, 30), target: R.G().steps >= 10000 ? R.G().steps : 10000, start: ws, done: false }, null, ws); } catch (_) {} }
      if (d) await X.del(d.dataset.chdel);
    };
  }

  /* ---------- 15. debt-free countdown ---------- */
  function rDebt() {
    const el = X.pan('today', 'xDebt'), ls = (S.loans || []).filter((l) => l.status === 'active' && l.bal > 0 && l.kind !== 'card' && l.emi > 0);
    el.classList.toggle('xquiet', !ls.length);
    if (!ls.length) { el.innerHTML = `${X.h('Debt-free countdown')}<p class="note" style="margin:0">${(S.loans || []).some((l) => l.status === 'active' && l.bal > 0) ? 'Add the EMI to your loans to see when you will be debt-free.' : 'No loans with EMIs. 🎉'}</p>`; return; }
    const ends = ls.map((l) => { const r = l.rate / 1200; let n = r ? -Math.log(1 - r * l.bal / l.emi) / Math.log(1 + r) : l.bal / l.emi; if (!isFinite(n)) n = 600; n = Math.ceil(n); return { l, n, end: X.addMonths(l.next || T(), Math.max(0, n - 1)) }; }).sort((a, b) => a.end.localeCompare(b.end));
    const last = ends[ends.length - 1].end, days = R.daysTo(last), mo = Math.floor(days / 30.44), dd = Math.round(days - mo * 30.44);
    el.innerHTML = `${X.h('Debt-free countdown', '<button type="button" class="ghost sm" id="dbShare">Share</button>')}
      <div class="xcount"><b>${mo >= 12 ? Math.floor(mo / 12) + ' yr ' + (mo % 12) + ' mo' : mo + ' months'}</b><span>${dd} days</span></div>
      <p class="note" style="margin:0">Debt-free on <b>${X.fmtD(last)}</b> at today's EMIs. ${ends.map((x) => `${esc(x.l.name)}: ${R.nice(x.end)} ${x.end.slice(0, 4)}`).join(' · ')}</p>`;
    $('#dbShare').onclick = () => share(`I'll be debt-free in ${mo} months and ${dd} days (${X.fmtD(last)}) 💪 Tracking it with Roz.`);
  }

  /* ---------- 17. ideal day ---------- */
  function idealScore(d) {
    const I = ME().ideal; if (!I) return null; const parts = [];
    if (I.spend) parts.push(spentOn(d) <= I.spend ? 1 : Math.max(0, 1 - (spentOn(d) - I.spend) / I.spend));
    if (I.steps) parts.push(Math.min(1, R.stepsOn(d) / I.steps));
    if (I.water) parts.push(Math.min(1, waterOn(d) / I.water));
    if (I.sleep) { const s = +dayItem(d)?.sleep || 0; parts.push(Math.min(1, s / I.sleep)); }
    if (I.kcal) { const k = R.mealsOn(d).reduce((a, m) => a + (+m.kcal || 0), 0); parts.push(k ? Math.max(0, 1 - Math.abs(k - I.kcal) / I.kcal) : 0); }
    return parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length * 100) : null;
  }
  function rIdeal() {
    const el = X.pan('today', 'xIdeal'), I = ME().ideal, t = idealScore(T()), y = idealScore(R.addDays(T(), -1));
    el.innerHTML = `${X.h('Your ideal day', '<button type="button" class="ghost sm" id="idSet">Set it</button>')}` + (I ? `<div class="flex" style="align-items:center;gap:16px"><div class="xring" style="--p:${t}"><b>${t}%</b></div><p class="note" style="margin:0;flex:1">How close today is to your perfect day: spend under ${inr(I.spend || 0)}, ${R.num(I.steps || 0)} steps, ${R.num(I.water || 0)} ml water, ${I.sleep || 0} h sleep${I.kcal ? ', about ' + R.num(I.kcal) + ' kcal' : ''}. Yesterday: ${y ?? 0}%.</p></div>` : '<p class="note" style="margin:0">Describe your perfect day (spend, steps, water, sleep) and Roz scores how close each day gets.</p>');
    $('#idSet').onclick = () => {
      const g = R.G(), c = I || { spend: Math.round((g.budget || 30000) / 30 / 50) * 50, steps: g.steps, water: g.water, sleep: 7.5, kcal: g.kcal };
      const m = X.modal(`<h3>Your ideal day</h3><form class="form"><label>Spend under ₹<input name="spend" type="number" min="0" inputmode="numeric" value="${c.spend || ''}"></label><label>Steps<input name="steps" type="number" min="0" inputmode="numeric" value="${c.steps || ''}"></label><label>Water ml<input name="water" type="number" min="0" inputmode="numeric" value="${c.water || ''}"></label><label>Sleep hours<input name="sleep" type="number" min="0" max="12" step="0.5" inputmode="decimal" value="${c.sleep || ''}"></label><label>Calories<input name="kcal" type="number" min="0" inputmode="numeric" value="${c.kcal || ''}"></label><div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
      m.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); try { await saveMe({ ideal: { spend: +v.spend || 0, steps: +v.steps || 0, water: +v.water || 0, sleep: +v.sleep || 0, kcal: +v.kcal || 0 } }); m.close(); } catch (_) {} };
    };
  }

  /* ---------- 51. to-do list ---------- */
  function askApp() {
    return new Promise((res) => {
      const m = X.modal(`<h3>Which app or shop?</h3><form class="form"><label class="w">Skip this for a week<input name="a" maxlength="30" required value="Swiggy" list="chApps"></label><datalist id="chApps">${['Swiggy', 'Zomato', 'Blinkit', 'Zepto', 'Amazon', 'Flipkart', 'Myntra', 'Meesho'].map((x) => `<option value="${x}">`).join('')}</datalist><div class="flex w"><button type="submit">Start</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`, { onClose: () => res('') });
      m.querySelector('form').onsubmit = (e) => { e.preventDefault(); const v = e.target.a.value.trim(); res(v); m.close(); };
    });
  }
  function rTodo() {
    const el = X.pan('today', 'xTodo'), all = X.of('todo'), show = all.filter((t) => (t.done ? t.doneOn === T() : !t.due || t.due <= T())).sort((a, b) => (a.done - b.done) || (a.d || '').localeCompare(b.d || ''));
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.innerHTML = `${X.h('To do', '<a href="#calendar" class="see">Calendar</a>')}<div id="tdList"></div><form class="flex" id="tdF" style="margin-top:8px"><input name="t" maxlength="120" placeholder="Pay electricity bill, call Mom…" style="flex:1" aria-label="New to-do"><button type="submit">Add</button></form>`;
      $('#tdF').onsubmit = async (e) => { e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return; e.target.t.value = ''; try { await X.save('todo', { text: t, done: false }, null, T()); } catch (_) {} };
      el.addEventListener('change', async (e) => { const c = e.target.closest('[data-td]'); if (!c) return; const it = X.get(c.dataset.td); if (it && it.every && c.checked) { await X.todoDone(it); return; } if (it) { await X.save('todo', { ...it, done: c.checked, doneOn: c.checked ? T() : '' }, it.id, it.d); if (c.checked && X.of('todo').every((x) => x.done || (x.due && x.due > T())) && once('todo-' + T())) X.celebrate('All done for today!'); } });
      el.addEventListener('click', async (e) => { const b = e.target.closest('[data-tdx]'); if (b) await X.del(b.dataset.tdx); });
    }
    $('#tdList').innerHTML = show.length ? show.map((t) => `<div class="xtodo ${t.done ? 'done' : ''}"><label class="toggle"><input type="checkbox" data-td="${esc(t.id)}" ${t.done ? 'checked' : ''}> <span>${esc(t.text)}</span>${t.time ? ` <span class="xpill">${esc(X.time12 ? X.time12(t.time) : t.time)}</span>` : ''}${!t.done && (t.due || t.d) < T() ? ` <span class="xpill ${t.due ? 'warn' : ''}">${t.due ? 'was due' : 'from'} ${R.nice(t.due || t.d)}</span>` : ''}</label><button type="button" class="ghost sm" data-tdx="${esc(t.id)}" aria-label="Delete">✕</button></div>`).join('') : '<p class="note" style="margin:0">Nothing to do. Enjoy the day.</p>';
  }

  /* ---------- 53 and 54. levels, XP and the logging streak with freezes ---------- */
  const LEVELS = ['Seed', 'Sprout', 'Seedling', 'Sapling', 'Young tree', 'Tree', 'Big tree', 'Grove', 'Forest', 'Old forest'];
  function xp() {
    let x = 0; const from = R.addDays(T(), -365);
    for (const ym of Object.keys(S.months)) { const m = S.months[ym]; x += R.list(ym, 'tx').filter((t) => t.d >= from).length * 5 + R.list(ym, 'meals').filter((t) => t.d >= from).length * 3 + Object.keys(m.steps || {}).length * 5; }
    for (const d of X.of('day')) x += (d.mood ? 5 : 0) + Object.keys(d.hab || {}).length * 3 + (d.grat ? 2 : 0);
    x += X.of('challenge').filter((c) => c.done).length * 50 + X.of('todo').filter((t) => t.done).length * 2;
    return x;
  }
  function streak() {
    const frozen = new Set(ME().frozen || []); let n = 0, d = logged(T()) ? T() : R.addDays(T(), -1);
    while ((logged(d) || frozen.has(d)) && n < 1000) { n++; d = R.addDays(d, -1); }
    return n;
  }
  function autoFreeze() {
    const y = R.addDays(T(), -1), frozen = ME().frozen || [], mon = T().slice(0, 7), used = frozen.filter((d) => d.startsWith(mon)).length;
    if (logged(y) || frozen.includes(y) || used >= 2) return;
    let run = 0, d = R.addDays(y, -1); while ((logged(d) || frozen.includes(d)) && run < 400) { run++; d = R.addDays(d, -1); }
    if (run >= 7) saveMe({ frozen: [...frozen.slice(-30), y] }).then(() => R.toast(`❄️ Streak freeze used for ${R.nice(y)}. Your ${run}-day streak is safe.`)).catch(() => {});
  }
  function rLevel() {
    const el = X.pan('today', 'xLevel'), p = xp(), L = Math.min(LEVELS.length, Math.floor(Math.sqrt(p / 40)) + 1), cur = 40 * (L - 1) ** 2, next = 40 * L ** 2, s = streak();
    const used = (ME().frozen || []).filter((d) => d.startsWith(T().slice(0, 7))).length;
    if (L > (ME().level || 1)) { saveMe({ level: L }).then(() => X.celebrate(`Level up: ${LEVELS[L - 1]}!`)).catch(() => {}); }
    el.innerHTML = `${X.h('Your level')}<div class="flex" style="align-items:center;gap:12px"><span class="xlvl">${L}</span><div style="flex:1"><b>${LEVELS[L - 1]}</b> <span class="note">${R.num(p)} XP</span><div class="bar"><i style="width:${L >= LEVELS.length ? 100 : (p - cur) / (next - cur) * 100}%"></i></div><span class="note">${L >= LEVELS.length ? 'Top level!' : R.num(next - p) + ' XP to ' + LEVELS[L]}</span></div></div>
      <p class="note" style="margin:8px 0 0">🔥 ${s}-day logging streak · ❄️ ${2 - used} freeze${2 - used === 1 ? '' : 's'} left this month (used by itself if you miss a day after a 7-day run).</p>`;
  }

  /* ---------- 56. savings jar ---------- */
  function rJar() {
    const el = X.pan('today', 'xJar'), ym = R.ymOf(T()), plan = (S.months[ym] || {}).plan, goal = plan ? plan.save : R.G().save;
    const saved = R.sum(R.list(ym, 'tx').filter((t) => t.t === 'sav')), p = goal ? Math.min(1, saved / goal) : 0;
    if (p >= 1 && once('jar-' + ym)) X.celebrate('Savings goal reached for the month!');
    const y = 112 - 92 * p;
    el.innerHTML = `${X.h('Savings jar')}<div class="flex" style="align-items:center;gap:14px"><svg class="xjar" viewBox="0 0 80 120" role="img" aria-label="Savings jar ${Math.round(p * 100)}% full"><defs><clipPath id="xjc"><path d="M14 30h52v78a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8z"/></clipPath></defs><rect x="20" y="10" width="40" height="14" rx="4" class="xjar-lid"/><path d="M14 30h52v78a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8z" class="xjar-glass"/><g clip-path="url(#xjc)"><path class="xjar-water" d="M0 ${y} q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 V130 H0z"/></g></svg>
      <div><b style="font-size:24px">${inr(saved)}</b><div class="note">of ${inr(goal)} saved this month (${Math.round(p * 100)}%)</div></div></div>`;
  }

  /* ---------- 28. on this day ---------- */
  function rOnThisDay() {
    const el = X.pan('today', 'xOtd'), back = [[R.addDays(T(), -365), 'A year ago'], [X.addMonths(T(), -6), '6 months ago'], [X.addMonths(T(), -1), 'A month ago']];
    const hit = back.map(([d, w]) => ({ d, w, it: dayItem(d) })).filter((x) => x.it && (x.it.note || x.it.grat || x.it.w));
    el.classList.toggle('xquiet', !hit.length);
    el.innerHTML = X.h('On this day') + (hit.length ? hit.map((x) => `<div class="xcard"><span class="lbl">${x.w}, ${X.fmtD(x.d)}</span><div>${x.it.note ? '“' + esc(x.it.note) + '”' : ''}${x.it.grat ? ` <span class="note">Grateful for: ${esc(x.it.grat)}</span>` : ''}${x.it.w ? ` <span class="note">Weight ${x.it.w} kg${R.G().weight ? ' (now ' + R.G().weight + ')' : ''}</span>` : ''}</div></div>`).join('') : '<p class="note" style="margin:0">Write a line in your daily check-in. A year from now, Roz shows it to you here.</p>');
  }

  /* ---------- 30. birthdays and anniversaries ---------- */
  const nextOf = (md) => { const y = +T().slice(0, 4); let d = `${y}-${md}`; if (d < T()) d = `${y + 1}-${md}`; return d; };
  function rEvents() {
    const el = X.pan('today', 'xEvents'), ev = X.of('event').map((e) => ({ ...e, next: nextOf(e.md) })).sort((a, b) => a.next.localeCompare(b.next)), soon = ev.filter((e) => R.daysTo(e.next) <= 30);
    el.innerHTML = `${X.h('Birthdays and anniversaries', '<button type="button" class="ghost sm" id="evAdd">Add</button>')}` + (soon.length ? soon.map((e) => `<div class="xsug"><span>${e.type === 'anniv' ? '💍' : '🎂'} <b>${esc(e.name)}</b> ${R.whenTxt(e.next)} (${R.nice(e.next)})${e.year ? ` · turns ${+e.next.slice(0, 4) - e.year}` : ''}${e.gift ? ` · gift budget ${inr(e.gift)}` : ''}</span><span class="flex">${e.gift ? `<button type="button" class="ghost sm" data-evgift="${esc(e.id)}">Log gift</button>` : ''}<button type="button" class="ghost sm" data-evdel="${esc(e.id)}" aria-label="Delete">✕</button></span></div>`).join('') : `<p class="note" style="margin:0">${ev.length ? `Next: ${esc(ev[0].name)} on ${R.nice(ev[0].next)}.` : 'Add birthdays and anniversaries with a gift budget. Roz reminds you a day before.'}</p>`);
    $('#evAdd').onclick = () => {
      const m = X.modal(`<h3>Add a birthday or anniversary</h3><form class="form"><label class="w">Whose<input name="name" maxlength="50" required placeholder="Mom, Riya and Aman"></label><label>Type<select name="type"><option value="bday">Birthday</option><option value="anniv">Anniversary</option></select></label><label>Date<input name="date" type="date" required></label><label>Gift budget ₹<input name="gift" type="number" min="0" inputmode="numeric"></label><label class="toggle"><input type="checkbox" name="yr"> Show age / years</label><div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
      m.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); try { await X.save('event', { name: v.name.trim(), type: v.type, md: v.date.slice(5), year: v.yr ? +v.date.slice(0, 4) : null, gift: X.num(v.gift) }, null, v.date); m.close(); } catch (_) {} };
    };
    el.onclick = async (e) => {
      const g = e.target.closest('[data-evgift]'), d = e.target.closest('[data-evdel]');
      if (g) { const ev1 = X.get(g.dataset.evgift); if (ev1 && X.addTx) { await X.addTx({ amt: ev1.gift, app: 'Gift for ' + ev1.name, cat: 'gift', d: T(), note: ev1.type === 'anniv' ? 'Anniversary' : 'Birthday' }); R.toast('Gift added to Money'); } }
      if (d && await X.confirm('Delete this date?', '', 'Delete')) await X.del(d.dataset.evdel);
    };
  }

  /* ---------- 59. share your day ---------- */
  function share(text) {
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }
  function rShare() {
    const el = X.pan('today', 'xShare');
    el.innerHTML = `${X.h('Share my day')}<p class="note">A short summary for family on WhatsApp. Only what you choose to send.</p><div class="flex"><button type="button" class="sm" id="shDay">Share today</button><button type="button" class="ghost sm" id="shWeek">Share this week</button></div>`;
    const sum = (ds) => { const sp = ds.reduce((a, d) => a + spentOn(d), 0), st = ds.reduce((a, d) => a + R.stepsOn(d), 0), kc = ds.flatMap(R.mealsOn).reduce((a, m) => a + (+m.kcal || 0), 0); return { sp, st, kc }; };
    $('#shDay').onclick = () => { const s = sum([T()]), mood = dayItem(T())?.mood; share(`My day with Roz 🌿\n💸 Spent ${inr(s.sp)}\n🍽 ${R.num(s.kc)} kcal\n👟 ${R.num(s.st)} steps${mood ? '\n' + ['', '😞', '🙁', '😐', '🙂', '😄'][mood] + ' mood' : ''}`); };
    $('#shWeek').onclick = () => { const ds = [...Array(7)].map((_, i) => R.addDays(T(), -i)), s = sum(ds); share(`My week with Roz 🌿\n💸 Spent ${inr(s.sp)}\n👟 ${R.num(s.st)} steps (${R.num(s.st / 7)} a day)\n🔥 ${streak()}-day streak`); };
  }

  /* ---------- 55. family step challenge ---------- */
  async function shareSteps() {
    const hs = (S.hh?.members || []).filter((m) => m.user_id === S.uid && m.status === 'joined').map((m) => m.household_id); if (!hs.length) return;
    const ym = R.ymOf(T()), ws = weekStart(), month = Object.values((S.months[ym] || {}).steps || {}).reduce((a, b) => a + (+b || 0), 0), week = [...Array(7)].map((_, i) => R.addDays(ws, i)).reduce((a, d) => a + R.stepsOn(d), 0);
    const key = `roz-steps-share-${S.uid}`, val = `${ym}|${ws}|${month}|${week}`; if (localStorage.getItem(key) === val) return; localStorage.setItem(key, val);
    for (const h of hs) { const { error } = await S.sb.from('household_totals').upsert({ household_id: h, user_id: S.uid, month: ym, extra: { steps: month, week: ws, weekSteps: week } }); if (error) { localStorage.removeItem(key); return; } }
  }
  function rFamilySteps() {
    const el = X.pan('today', 'xFamSteps'), hh = S.hh || {}, joined = (hh.members || []).filter((m) => m.user_id === S.uid && m.status === 'joined').map((m) => m.household_id);
    el.classList.toggle('xquiet', !joined.length);
    if (!joined.length) { el.innerHTML = `${X.h('Family step challenge')}<p class="note" style="margin:0">Join or start a family budget (Money tab) to race your family on steps. Only step totals are shared.</p>`; return; }
    shareSteps().catch(() => {});
    const ws = weekStart(), rows = (hh.totals || []).filter((t) => joined.includes(t.household_id) && t.extra && t.extra.week === ws);
    const name = (uid) => (hh.members || []).find((m) => m.user_id === uid)?.name || 'Someone';
    const me = [...Array(7)].map((_, i) => R.addDays(ws, i)).reduce((a, d) => a + R.stepsOn(d), 0);
    const board = [...new Map([...rows.map((r) => [r.user_id, { n: r.user_id === S.uid ? 'You' : name(r.user_id), v: r.user_id === S.uid ? me : +r.extra.weekSteps || 0 }]), [S.uid, { n: 'You', v: me }]]).values()].sort((a, b) => b.v - a.v);
    el.innerHTML = X.h('Family step challenge', '<span class="note">this week</span>') + board.map((b, i) => `<div class="xsug"><span>${['🥇', '🥈', '🥉'][i] || '·'} <b>${esc(b.n)}</b></span><b>${R.num(b.v)}</b></div>`).join('');
  }

  /* ---------- 19. Monday plan and Sunday review ---------- */
  function weekData() {
    const ds = [...Array(7)].map((_, i) => R.addDays(T(), -i - 1)), tx = ds.flatMap(R.txOn), by = {};
    tx.filter((t) => t.t === 'exp').forEach((t) => { const k = R.catName(t.cat); by[k] = (by[k] || 0) + t.amt; });
    const items = ds.map(dayItem).filter(Boolean), avg = (k) => { const v = items.map((x) => x[k]).filter((x) => x != null); return v.length ? +(v.reduce((a, b) => a + +b, 0) / v.length).toFixed(1) : null; };
    const end = R.addDays(T(), 7), bills = (S.rec || []).filter((r) => r.active && r.type === 'exp' && r.due >= T() && r.due <= end).map((r) => `${r.name} ₹${r.amt} on ${r.due}`);
    const emis = (S.loans || []).filter((l) => l.status === 'active' && l.next >= T() && l.next <= end).map((l) => `${l.name} ₹${Math.round(l.kind === 'card' ? l.min : l.emi)} on ${l.next}`);
    return { days: 'last 7 days', spentByCategory: by, spent: R.sum(tx.filter((t) => t.t === 'exp')), earned: R.sum(tx.filter((t) => t.t === 'inc')), stepsPerDay: Math.round(ds.reduce((a, d) => a + R.stepsOn(d), 0) / 7), avgSleep: avg('sleep'), avgMood: avg('mood'), habitsDone: items.reduce((a, x) => a + Object.keys(x.hab || {}).length, 0), dueNext7Days: [...bills, ...emis], todo: X.of('todo').filter((t) => !t.done).map((t) => t.text).slice(0, 8), goals: R.G() };
  }
  function rWeekNote() {
    const el = X.pan('today', 'xWeekNote'), wd = new Date().getDay(), mode = wd === 1 || wd === 2 ? 'plan' : wd === 0 || wd === 6 ? 'review' : null;
    if (!mode) { el.innerHTML = `${X.h('Monday plan and Sunday review')}<p class="note" style="margin:0">On Monday Roz writes a short plan for your week, and on the weekend a review. Both come here.</p>`; return; }
    const key = `roz-wn-${S.uid}-${weekStart()}-${mode}`; let c; try { c = JSON.parse(localStorage.getItem(key) || 'null'); } catch (_) {}
    const title = mode === 'plan' ? 'Your Monday plan' : 'Your Sunday review';
    el.innerHTML = `${X.h(title)}${c ? `<p style="font-weight:700;margin:0 0 6px">${esc(c.headline)}</p><div class="ins">${(c.points || []).map((p) => `<div class="tip">${esc(p)}</div>`).join('')}</div>` : `<p class="note">${mode === 'plan' ? 'A few simple aims for this week, from your bills, goals and last week.' : 'How your week went, in a few lines.'}</p><button type="button" class="sm" id="wnGo">${mode === 'plan' ? 'Plan my week' : 'Review my week'}</button><span class="note" id="wnMsg"></span>`}`;
    $('#wnGo')?.addEventListener('click', async () => {
      if (!S.aiOk) { $('#wnMsg').textContent = ' The AI is not switched on yet (Admin > AI features).'; return; }
      $('#wnGo').disabled = true; $('#wnMsg').textContent = ' Writing…';
      try { const r = await R.ai('week_note', { mode, data: weekData() }); localStorage.setItem(key, JSON.stringify(r)); rWeekNote(); } catch (e) { $('#wnMsg').textContent = ' ' + (e.message || 'Try again.'); $('#wnGo').disabled = false; }
    });
  }

  /* ---------- 26 and 27. month story and year recap ---------- */
  function story(from, to, title) {
    const ds = []; for (let d = from; d <= to && ds.length < 400; d = R.addDays(d, 1)) ds.push(d);
    const tx = X.txBetween(from, to), ex = tx.filter((t) => t.t === 'exp'), meals = ds.flatMap(R.mealsOn), steps = ds.map(R.stepsOn);
    const byApp = {}; ex.forEach((t) => { const k = t.app || R.catName(t.cat); byApp[k] = (byApp[k] || 0) + t.amt; });
    const top = Object.entries(byApp).sort((a, b) => b[1] - a[1])[0], best = ds.map((d) => [d, R.stepsOn(d)]).sort((a, b) => b[1] - a[1])[0];
    const noSpend = ds.filter((d) => d <= T() && !R.txOn(d).some((t) => t.t === 'exp')).length, items = ds.map(dayItem).filter(Boolean);
    const moods = items.map((x) => x.mood).filter(Boolean), favMeal = Object.entries(meals.reduce((o, m) => (o[m.name] = (o[m.name] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1])[0];
    const months = []; for (let ym = from.slice(0, 7); ym <= to.slice(0, 7); ym = X.addMonths(ym + '-01', 1).slice(0, 7)) months.push(ym);
    const missing = months.filter((m) => !S.months[m]).length;
    const slides = [
      ['💸', 'You spent', inr(R.sum(ex)), `and saved ${inr(R.sum(tx.filter((t) => t.t === 'sav')))}. Earned ${inr(R.sum(tx.filter((t) => t.t === 'inc')))}.`],
      top && ['🏆', 'Top spend', esc(top[0]), inr(top[1]) + ' in total.'],
      ['🧘', 'No-spend days', String(noSpend), noSpend >= 5 ? 'Impressive restraint.' : 'Try for a few more next time.'],
      ['👟', 'Steps', R.num(steps.reduce((a, b) => a + b, 0)), best && best[1] ? `Best day: ${R.nice(best[0])} with ${R.num(best[1])}.` : 'Log steps to see your best day.'],
      ['🍽', 'Meals logged', String(meals.length), favMeal ? `Your favourite: ${esc(favMeal[0])} (${favMeal[1]} times).` : ''],
      moods.length && ['🙂', 'Average mood', (moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1) + ' / 5', `from ${moods.length} check-ins.`],
      ['🔥', 'Longest habit', String(Math.max(0, ...((X.goals().habits || []).map((h) => { let best2 = 0, run = 0; ds.forEach((d) => { if (dayItem(d)?.hab?.[h.id]) { run++; best2 = Math.max(best2, run); } else run = 0; }); return best2; })))) + ' days', 'in a row.'],
    ].filter(Boolean);
    const m = X.modal(`<div class="flex"><h3 style="margin:0">${esc(title)}</h3><span class="sp"></span><button type="button" class="ghost sm" data-close>Close</button></div>${missing ? `<p class="note">Loading ${missing} more month${missing === 1 ? '' : 's'}… open it again in a moment for the full story.</p>` : ''}<div class="xstory">${slides.map(([e, h, big, sub]) => `<div class="xslide"><span class="xse">${e}</span><span class="lbl">${h}</span><b>${big}</b><span class="note">${sub}</span></div>`).join('')}</div><div class="flex" style="margin-top:12px"><button type="button" id="stShare">Share</button></div>`);
    m.querySelector('#stShare').onclick = () => share(`${title} 🌿\n` + slides.map(([e, h, big]) => `${e} ${h}: ${String(big).replace(/<[^>]+>/g, '')}`).join('\n'));
  }
  X.story = story;
  function rStoryCards() {
    const el = X.pan('today', 'xStory'), d = +T().slice(8), prev = R.prevYm(R.ymOf(T()));
    el.innerHTML = `${X.h('Your story')}<p class="note">${d <= 7 ? `Your ${R.mName(prev).split(' ')[0]} story is ready.` : 'A fun look back at your month and your year.'}</p><div class="flex"><button type="button" class="sm" id="stM">${d <= 7 ? R.mName(prev).split(' ')[0] : 'This month'}</button><button type="button" class="ghost sm" id="stY">Year so far</button></div>`;
    $('#stM').onclick = () => d <= 7 ? story(prev + '-01', R.lastDay(prev), R.mName(prev) + ' in Roz') : story(R.ymOf(T()) + '-01', T(), R.mName(R.ymOf(T())) + ' so far');
    $('#stY').onclick = () => { const y = +T().slice(5, 7) === 1 && d <= 15 ? +T().slice(0, 4) - 1 : +T().slice(0, 4); story(`${y}-01-01`, y === +T().slice(0, 4) ? T() : `${y}-12-31`, `Your ${y} in Roz`); };
  }

  /* ---------- 60. life timeline ---------- */
  function rTimeline() {
    if (S.view !== 'reports') return;
    const el = X.pan('reports', 'xTimeline'), ev = [];
    const firstTx = Object.values(S.months).flatMap((m) => Object.values(m.tx || {})).filter(Boolean).map((t) => t.d).sort()[0]; if (firstTx) ev.push([firstTx, '🌱', 'Started tracking with Roz']);
    for (const l of S.loans || []) if (l.status === 'closed') ev.push([l.start || T(), '🎉', `Closed ${l.name}`]);
    const ws = X.of('day').filter((d) => d.w).sort((a, b) => a.d.localeCompare(b.d)); if (ws.length > 1 && Math.abs(ws[ws.length - 1].w - ws[0].w) >= 5) ev.push([ws[ws.length - 1].d, '⚖️', `${ws[ws.length - 1].w < ws[0].w ? 'Lost' : 'Gained'} ${Math.abs(ws[ws.length - 1].w - ws[0].w).toFixed(1)} kg since ${R.nice(ws[0].d)}`]);
    for (const c of X.of('challenge').filter((c) => c.done)) ev.push([c.start, '🏅', 'Won a challenge: ' + (CH[c.type]?.name(c) || '')]);
    for (const g of S.goals || []) if (goalVal(g) >= +g.target && +g.target > 0) ev.push([g.by_date || T(), '🎯', `Reached ${g.name}`]);
    for (const m of X.of('milestone')) ev.push([m.d, m.emoji || '⭐', m.title, m.id]);
    ev.sort((a, b) => b[0].localeCompare(a[0]));
    el.innerHTML = `${X.h('Your life timeline', '<button type="button" class="ghost sm" id="tlAdd">Add a milestone</button>')}<div class="xtl">${ev.map(([d, e, t, id]) => `<div><span class="xtl-e">${e}</span><div><b>${esc(t)}</b><span class="note">${X.fmtD(d)}</span></div>${id ? `<button type="button" class="ghost sm" data-tlx="${esc(id)}" aria-label="Delete">✕</button>` : ''}</div>`).join('') || '<p class="note">Your milestones show here: first salary, a loan closed, 10 kg lost.</p>'}</div>`;
    $('#tlAdd').onclick = () => { const m = X.modal(`<h3>Add a milestone</h3><form class="form"><label class="w">What happened<input name="t" maxlength="80" required placeholder="First salary, moved to Pune, ran 5 km"></label><label>Date<input name="d" type="date" required value="${T()}"></label><label>Emoji<input name="e" maxlength="4" value="⭐"></label><div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`); m.querySelector('form').onsubmit = async (e) => { e.preventDefault(); try { await X.save('milestone', { title: e.target.t.value.trim(), emoji: e.target.e.value.trim() || '⭐' }, null, e.target.d.value); m.close(); } catch (_) {} }; };
    el.onclick = async (e) => { const b = e.target.closest('[data-tlx]'); if (b) await X.del(b.dataset.tlx); };
  }

  /* ---------- celebration setting (Profile) ---------- */
  function rCelebrateSetting() {
    const el = X.pan('goals', 'xCel'); if (el.dataset.on) return; el.dataset.on = 1;
    const cur = ME().celebrate || 'confetti';
    el.innerHTML = `<h2>Celebrations</h2><p class="note">How Roz cheers when you win a challenge, reach a goal or level up.</p><div class="seg" id="celSeg">${[['confetti', 'Confetti'], ['quote', 'A kind word'], ['sound', 'A chime'], ['all', 'All'], ['off', 'Off']].map(([v, t]) => `<button type="button" data-v="${v}" class="${v === cur ? 'on' : ''}">${t}</button>`).join('')}</div><button type="button" class="ghost sm" id="celTry" style="margin-top:8px">Try it</button>`;
    $('#celSeg').onclick = async (e) => { const b = e.target.closest('button'); if (!b) return; $('#celSeg').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); await saveMe({ celebrate: b.dataset.v }).catch(() => {}); };
    $('#celTry').onclick = () => X.celebrate('This is how it looks!');
  }

  X.add({
    render() {
      if (!X.ready) return; rCelebrateSetting(); rTimeline();
      if (S.view !== 'today') return;
      autoFreeze(); rTodo(); rChallenge(); rIdeal(); rJar(); rLevel(); rDreams(); rDebt(); rEvents(); rOnThisDay(); rWeekNote(); rStoryCards(); rFamilySteps(); rShare();
      const g = R.G().steps; if (g && R.stepsOn(T()) >= g && once('steps-' + T())) X.celebrate('Step goal done for today!');
    },
    leave() { document.getElementById('xTodo')?.removeAttribute('data-on'); document.getElementById('xCel')?.removeAttribute('data-on'); },
  });
})();
