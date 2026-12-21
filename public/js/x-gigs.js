/* Roz add-ons, part 5: Earn more. Tell Roz what you do, your skills and spare hours; its AI searches the web
   (free Google Gemini with Google Search) for freelance and part-time work that fits, ranks it, and gives a first step.
   Gigs you save or win are tracked here, and earnings go into Money as freelance income. */
(function () {
  'use strict';
  const R = window.ROZ, X = window.ROZX;
  if (!R || !X) return;
  const { S, $, esc, inr } = R;
  const T = () => R.today();
  const cacheKey = () => 'roz-gigs-' + S.uid;
  const STATUS = { saved: 'Saved', applied: 'Applied', won: 'Got it', dropped: 'Not for me' };
  const SEARCH = (q) => [
    ['Upwork', 'https://www.upwork.com/nx/search/jobs/?q=' + encodeURIComponent(q)],
    ['Fiverr', 'https://www.fiverr.com/search/gigs?query=' + encodeURIComponent(q)],
    ['Freelancer', 'https://www.freelancer.in/jobs/?keyword=' + encodeURIComponent(q)],
    ['Internshala', 'https://internshala.com/jobs/keywords-' + encodeURIComponent(q.toLowerCase().replace(/\s+/g, '-'))],
    ['LinkedIn', 'https://www.linkedin.com/jobs/search/?keywords=' + encodeURIComponent(q + ' freelance') + '&location=India'],
  ];
  const safeUrl = (u) => /^https:\/\/[^\s"'<>]+$/.test(String(u || '')) ? u : '';
  const pay = (g) => g.pay_high || g.pay_low ? `${g.pay_low && g.pay_low !== g.pay_high ? inr(g.pay_low) + '–' : ''}${inr(g.pay_high || g.pay_low)}${g.pay_per ? ' / ' + esc(g.pay_per) : ''}` : 'pay not listed';
  const monthIncome = () => {
    const ms = [R.prevYm(R.ymOf(T())), R.prevYm(R.prevYm(R.ymOf(T())))].filter((m) => S.months[m]);
    const tot = ms.reduce((a, m) => a + R.sum(R.list(m, 'tx').filter((t) => t.t === 'inc')), 0);
    return ms.length ? Math.round(tot / ms.length) : 0;
  };
  let busy = false;

  function rEarn() {
    let el = document.getElementById('xEarn');
    if (!el) { el = document.createElement('div'); el.id = 'xEarn'; el.className = 'pan xearn'; el.style.marginBottom = '16px'; }
    const plan = document.getElementById('planPan');
    if (plan && el.previousElementSibling !== plan) plan.after(el); else if (!plan && !el.isConnected) X.pan('money', 'xEarnHolder').replaceWith(el);
    const p = X.goals().gig || {};
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.innerHTML = `${X.h('Earn more: freelance finder', '<span class="note" id="gfEarned"></span>')}
        <p class="note" style="margin-top:4px">Tell Roz what you do. Its AI searches the web for freelance and part-time work you can actually get, ranks it by fit and pay, and gives you a first step.</p>
        <details id="gfProf"><summary class="note"><b>Your work profile</b></summary>
        <form class="form" id="gfF" style="margin-top:10px">
          <label class="w">What do you do now<input name="work" maxlength="120" placeholder="Accountant at a CA firm, B.Com student, homemaker…"></label>
          <label class="w">Skills (comma between)<input name="skills" maxlength="300" placeholder="Excel, Tally, GST filing, Hindi typing, Canva"></label>
          <label>Years of experience<input name="years" type="number" min="0" max="60" inputmode="numeric"></label>
          <label>You earn now ₹ a month<input name="income" type="number" min="0" inputmode="numeric"></label>
          <label>Spare hours a week<input name="hours" type="number" min="1" max="80" inputmode="numeric" placeholder="10"></label>
          <label>City<input name="city" maxlength="60" placeholder="Pune"></label>
          <label>Languages<input name="langs" maxlength="80" placeholder="English, Hindi, Marathi"></label>
          <label class="toggle"><input type="checkbox" name="remote"> Work from home only</label>
          <label class="w">Looking for<input name="kinds" maxlength="120" placeholder="online projects, weekend tutoring, part-time"></label>
          <label class="w">Avoid<input name="avoid" maxlength="200" placeholder="sales calls, night shifts"></label>
        </form></details>
        <div class="flex" style="margin-top:10px"><button type="button" id="gfGo">Find gigs for me</button><span class="note" id="gfMsg" role="status"></span></div>
        <div id="gfOut" style="margin-top:12px"></div>
        <div id="gfMine" style="margin-top:12px"></div>`;
      const f = $('#gfF');
      for (const [k, v] of Object.entries(p)) if (f[k]) { if (f[k].type === 'checkbox') f[k].checked = !!v; else f[k].value = v; }
      if (!p.income && monthIncome()) f.income.value = monthIncome();
      if (!p.work && !p.skills) $('#gfProf').open = true;
      let tm; f.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => X.saveGoals({ gig: readProf() }).catch(() => {}), 1200); });
      $('#gfGo').onclick = find;
      el.addEventListener('click', onClick);
      try { const c = JSON.parse(localStorage.getItem(cacheKey()) || 'null'); if (c) { S.gigs = c; } } catch (_) {}
    }
    drawResults(); drawMine();
    const fl = R.sum(R.list(R.ymOf(T()), 'tx').filter((t) => t.t === 'inc' && t.cat === 'freelance'));
    $('#gfEarned').textContent = fl ? 'Freelance this month: ' + inr(fl) : '';
  }
  function readProf() { const f = $('#gfF'), o = {}; for (const el of f.elements) if (el.name) o[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim(); return o; }

  async function find() {
    if (busy) return;
    const prof = readProf();
    if (!prof.work && !prof.skills) { $('#gfProf').open = true; $('#gfMsg').textContent = 'Fill in what you do and your skills first.'; $('#gfF').work.focus(); return; }
    if (!S.aiOk) { $('#gfMsg').innerHTML = 'The AI is not switched on yet. Your admin adds a free Google Gemini key in Cloudflare (see the README).'; drawFallback(prof); return; }
    busy = true; $('#gfGo').disabled = true; $('#gfMsg').textContent = 'Searching the web for work that fits you… this takes about 20 to 40 seconds.';
    try {
      X.saveGoals({ gig: prof }).catch(() => {});
      const mine = X.of('gig'), pick = (st) => mine.filter((g) => st.includes(g.status)).map((g) => g.title).slice(-8);
      const r = await R.ai('gigs', { profile: prof, liked: pick(['saved', 'applied', 'talking', 'won']), dropped: pick(['lost', 'dropped', 'no']) });
      S.gigs = { ...r, at: new Date().toISOString(), q: prof.skills || prof.work };
      localStorage.setItem(cacheKey(), JSON.stringify(S.gigs));
      $('#gfMsg').textContent = r.gigs?.length ? '' : 'Nothing good came up. Add more skills or allow work from anywhere, and try again.';
      $('#gfProf').open = false;
    } catch (e) { $('#gfMsg').textContent = e.message || 'Search did not work. Try again in a minute.'; drawFallback(prof); }
    busy = false; $('#gfGo').disabled = false; drawResults();
  }
  function drawFallback(prof) {
    const q = (prof.skills || prof.work || '').split(',')[0].trim(); if (!q) return;
    $('#gfOut').innerHTML = `<p class="note">Meanwhile, search these sites for <b>${esc(q)}</b>:</p><div class="chips">${SEARCH(q).map(([n, u]) => `<a class="xlink" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(n)}</a>`).join('')}</div>`;
  }
  function drawResults() {
    const r = S.gigs; if (!r || !r.gigs) return;
    const saved = new Set(X.of('gig').map((g) => g.url || g.title));
    const gigs = r.gigs.slice().sort((a, b) => b.fit - a.fit);
    $('#gfOut').innerHTML = `<div class="flex"><b>${gigs.length} match${gigs.length === 1 ? '' : 'es'}</b><span class="sp"></span><span class="note">${esc(r.by || '')} · ${r.at ? R.nice(r.at.slice(0, 10)) : ''}</span></div>
      ${r.mode === 'ideas' ? '<div class="alert">Live web search was not available, so these are AI suggestions. Use the search links to find live openings.</div>' : ''}
      <div class="xgigs">${gigs.map((g, i) => { const u = safeUrl(g.url); return `<div class="xcard"><div class="flex" style="align-items:flex-start"><div style="flex:1"><b>${esc(g.title)}</b><div class="note">${esc(g.platform)}${g.kind ? ' · ' + esc(g.kind) : ''}${g.hours_week ? ' · ~' + g.hours_week + ' h/week' : ''}${g.posted ? ' · ' + esc(g.posted) : ''}</div></div><span class="xfit" style="--f:${g.fit}" title="How well it fits you">${g.fit}%</span></div>
        <div style="margin:6px 0"><b style="color:var(--ok)">${pay(g)}</b></div>
        ${g.why ? `<div class="note">${esc(g.why)}</div>` : ''}${g.first_step ? `<div class="note"><b>First step:</b> ${esc(g.first_step)}</div>` : ''}
        <div class="flex" style="margin-top:8px">${u ? `<a class="xlink" href="${esc(u)}" target="_blank" rel="noopener noreferrer">Open</a>` : SEARCH(g.title).slice(0, 2).map(([n, su]) => `<a class="xlink" href="${esc(su)}" target="_blank" rel="noopener noreferrer">Search ${esc(n)}</a>`).join('')}
        <button type="button" class="ghost sm" data-gsave="${i}" ${saved.has(u || g.title) ? 'disabled' : ''}>${saved.has(u || g.title) ? 'Saved' : 'Save'}</button></div></div>`; }).join('')}</div>
      ${r.tips?.length ? `<div class="ins" style="margin-top:10px"><div class="good"><b>Tips for you</b>${r.tips.map(esc).join(' · ')}</div></div>` : ''}
      ${r.sources?.length ? `<details style="margin-top:8px"><summary class="note">Where this came from</summary><div class="note">${r.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title || s.url)}</a>`).join(' · ')}</div></details>` : ''}
      <p class="note">Roz can't promise you'll get any of these. Never pay a fee to get work.</p>`;
  }
  function drawMine() {
    const mine = X.of('gig').slice().sort((a, b) => (b.d || '').localeCompare(a.d || ''));
    const won = R.sum(X.of('gig').flatMap((g) => g.earn || []));
    $('#gfMine').innerHTML = X.setupNote() + (mine.length ? `<h3>Your gigs ${won ? `<span class="note">· earned ${inr(won)} so far</span>` : ''}</h3><div class="rows">${mine.map((g) => `<div class="row"><div><b>${esc(g.title)}</b> <span class="xpill ${g.status === 'won' ? 'ok' : ''}">${STATUS[g.status] || 'Saved'}</span><small>${esc(g.platform || '')} · ${pay(g)}${g.earn?.length ? ' · earned ' + inr(R.sum(g.earn)) : ''}</small></div>
      <select data-gstat="${esc(g.id)}" aria-label="Status">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${g.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <span class="flex">${g.status === 'won' ? `<button type="button" class="sm" data-gearn="${esc(g.id)}">Log earnings</button>` : ''}<button type="button" class="ghost sm" data-gdel="${esc(g.id)}" aria-label="Delete">✕</button></span></div>`).join('')}</div>` : '');
  }
  async function onClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.gsave != null) {
      const g = S.gigs.gigs.slice().sort((a, c) => c.fit - a.fit)[+b.dataset.gsave]; if (!g) return;
      try { await X.save('gig', { title: g.title, platform: g.platform, url: safeUrl(g.url), pay_low: g.pay_low, pay_high: g.pay_high, pay_per: g.pay_per, first_step: g.first_step, status: 'saved', earn: [] }, null, T()); R.toast('Saved to Your gigs'); } catch (_) {}
    }
    if (b.dataset.gdel && await X.confirm('Remove this gig?', 'Earnings already in Money stay.', 'Remove')) await X.del(b.dataset.gdel);
    if (b.dataset.gearn) {
      const g = X.get(b.dataset.gearn);
      const m = X.modal(`<h3>Log earnings</h3><p class="note">${esc(g.title)}</p><form class="form"><label>Amount received ₹<input name="amt" type="number" min="1" inputmode="numeric" required></label><label>Date<input name="d" type="date" value="${T()}" required></label><div class="flex w"><button type="submit">Add to Money</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
      m.querySelector('form').onsubmit = async (ev) => {
        ev.preventDefault(); const amt = X.num(ev.target.amt.value), d = ev.target.d.value;
        try { await X.addTx({ t: 'inc', amt, app: g.platform || g.title, cat: 'freelance', d, note: g.title }); await X.save('gig', { ...g, earn: [...(g.earn || []), amt] }, g.id, g.d); m.close(); R.toast(inr(amt) + ' added as freelance income'); } catch (_) {}
      };
    }
  }
  document.addEventListener('change', async (e) => {
    const s = e.target.closest('select[data-gstat]'); if (!s) return; const g = X.get(s.dataset.gstat); if (!g) return;
    try { await X.save('gig', { ...g, status: s.value }, g.id, g.d); if (s.value === 'won') R.toast('Well done! Log what you earn with the button.'); } catch (_) {}
  });

  X.add({ render() { if (!X.ready) return; rEarn(); }, leave() { S.gigs = null; } });
})();
