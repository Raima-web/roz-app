/* Roz add-ons, part 9: IPOs that fit you.
   Upcoming IPOs with their risks · a check of each IPO against your money, profile and holdings ·
   a tracker for applications, blocked money, allotment and listing gains, and which of your filters worked. */
(function () {
  'use strict';
  const R = window.ROZ, X = window.ROZX;
  if (!R || !X) return;
  const { S, $, esc, inr } = R;
  const T = () => R.today(), key = (n) => String(n || '').toLowerCase().replace(/\b(ltd|limited|ipo|the|india)\b/g, '').replace(/[^a-z0-9]/g, '');
  const opts = (list, cur) => list.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const list = () => (S.ipo?.ipos || []);
  const mine = (o) => X.of('ipo').find((i) => key(i.name) === key(o.name));
  // SME IPOs need at least 2 lots from individual investors (since July 2025).
  X.ipoMin = (o) => o.lot && o.priceHigh ? o.lot * o.priceHigh * (o.board === 'sme' ? 2 : 1) : null;
  // The dates decide what is open; the saved status can be a few hours old.
  const stage = (o) => o.status === 'listed' ? 'listed' : o.close && o.close < T() ? 'closed' : o.open && o.open <= T() && (!o.close || o.close >= T()) ? 'open' : o.open && o.open > T() ? 'upcoming' : o.status;

  /* ---------- how risky is it? 1 to 5, with the reasons ---------- */
  X.ipoRisk = (o) => {
    let n = 3; const why = [], unknown = [];
    if (o.board === 'sme') { n += 1.5; why.push('SME IPO: a small company with few buyers, so it can be hard to sell later.'); }
    else if (o.sizeCr && o.sizeCr < 500) { n += 0.5; why.push(`Small issue (₹${o.sizeCr.toLocaleString('en-IN')} crore), so the price can swing a lot.`); }
    const tot = (o.freshCr || 0) + (o.ofsCr || 0);
    if (o.ofsCr != null && tot > 0) { const s = o.ofsCr / tot; if (s >= 0.7) { n += 0.5; why.push(`${Math.round(s * 100)}% of the money goes to existing owners who are selling, not to the company.`); } } else unknown.push('how much goes to the company');
    if (o.profit === 'loss') { n += 1; why.push('The company is making a loss.'); } else if (o.profit === 'falling') { n += 0.5; why.push('Profit has been falling.'); } else if (o.profit === 'rising') n -= 0.5; else if (!o.profit) unknown.push('its profit record');
    if (o.pe && o.peerPe) { if (o.pe > o.peerPe * 1.3) { n += 0.5; why.push(`Expensive: ${o.pe} times earnings, against about ${o.peerPe} for similar companies.`); } } else unknown.push('how its price compares with similar companies');
    if (o.gmp != null && o.gmp < 0) { n += 0.5; why.push('The grey market expects it to list below its price.'); }
    if (stage(o) === 'open' && o.close === T() && o.subTotal != null && o.subTotal < 1) { n += 0.5; why.push(`Last day, and only ${o.subTotal} times subscribed. Few people want it.`); }
    for (const r of o.risks || []) why.push(r);
    return { n: Math.max(2, Math.min(5, Math.round(n))), why, unknown };
  };

  /* ---------- does it fit you? ---------- */
  X.ipoFit = (o) => {
    const c = [], p = X.invProfile(), s = X.safe(), ef = X.efInfo(), min = X.ipoMin(o), H = X.holdings(), risk = X.ipoRisk(o), have = mine(o), own = have?.status === 'applied' ? have.amt || 0 : 0;
    if (!p) c.push({ ok: null, t: 'Take the investor quiz so Roz knows how much risk suits you.' });
    else c.push(risk.n <= p.ipoRisk ? { ok: true, t: `Its risk is within what suits a ${p.name.toLowerCase()} investor.` } : { ok: false, hard: true, t: `Too risky for a ${p.name.toLowerCase()} investor.` });
    if (min == null) c.push({ ok: null, t: 'The smallest application amount is not known yet.' });
    else if (!s.ok) c.push({ ok: null, t: `You need ${inr(min)}. Add your month plan so Roz can check if you can spare it.` });
    else { const room = s.invest + own; c.push(min <= room ? { ok: true, t: `The smallest application is ${inr(min)}, and ${inr(room)} is safe to invest this month.` } : { ok: false, hard: true, t: `You need ${inr(min)}, but only ${inr(room)} is safe to invest this month.` }); }
    if (ef.cov < 1) c.push({ ok: false, hard: true, t: `Your emergency money covers ${ef.cov.toFixed(1)} months. Build at least one month first.` });
    if (min != null && p) { const w = min / (H.tot + min) * 100; if (w > p.maxStock) c.push({ ok: false, t: `One lot would be ${Math.round(w)}% of all your investments (your limit for one share is ${p.maxStock}%).` }); }
    if (p && H.mixTot) { const w = H.by.stock / H.mixTot * 100; if (w >= p.mix.stock + 5) c.push({ ok: false, t: `Direct shares are already ${Math.round(w)}% of your investments (your goal is ${p.mix.stock}%), and an IPO adds more.` }); }
    if (o.sector && H.tot) { const ws = new Set(o.sector.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !['and', 'services', 'products', 'industry', 'company'].includes(w))); const hit = Object.entries(H.sec).find(([k]) => k.toLowerCase().split(/[^a-z]+/).some((w) => ws.has(w))); if (hit) { const w = hit[1] / H.tot * 100, big = w > (p?.maxSector || 25); c.push({ ok: !big, t: `You already have ${Math.round(w)}% in ${hit[0]}${big ? ', which is over your limit' : ''}.` }); } }
    const f = R.ipoGood(R.ipoChecks(o, R.ipoRules())); if (!f) c.push({ ok: false, t: 'It does not pass your filter rules (GMP, subscription or board).' });
    const v = c.some((x) => x.hard) ? 'no' : c.some((x) => x.ok === false) ? 'maybe' : c.some((x) => x.ok === null) ? 'unsure' : 'yes';
    return { v, checks: c, risk, min };
  };
  const FIT = { yes: ['ok', 'Fits your plan'], maybe: ['', 'Think twice'], no: ['warn', 'Not for you now'], unsure: ['', 'Need more info'] };
  const fitPill = (v) => `<span class="xpill ${FIT[v][0]}">${FIT[v][1]}</span>`;
  const ico = (ok) => ok === true ? 'y' : ok === false ? 'n' : 'q';
  function details(o) {
    const f = X.ipoFit(o), t = mine(o), st = stage(o), d = (x) => x ? X.fmtD(x) : 'not known';
    const m = X.modal(`<div class="flex"><h3 style="margin:0">${esc(o.name)}</h3><span class="sp"></span><button type="button" class="ghost sm" data-close>Close</button></div>
      <p class="note">${o.board === 'sme' ? 'SME' : 'Mainboard'}${o.sector ? ' · ' + esc(o.sector) : ''}${o.about ? '. ' + esc(o.about) : ''}</p>
      <div class="flex">${fitPill(f.v)}${X.riskPill(f.risk.n)}</div>
      <h4 class="xh4">Does it fit you?</h4><div class="ipo xflat"><ul>${f.checks.map((c) => `<li class="${ico(c.ok)}">${esc(c.t)}</li>`).join('')}</ul></div>
      <h4 class="xh4">What could go wrong</h4><ul class="xrisks">${f.risk.why.map((w) => `<li>${esc(w)}</li>`).join('')}<li>It can list below the price you pay. GMP is unofficial and often wrong.</li></ul>
      ${f.risk.unknown.length ? `<p class="note">Roz could not find ${esc(f.risk.unknown.join(', '))}. Check the RHP before you apply.</p>` : ''}${o.use ? `<p class="note"><b>What the company will do with the money:</b> ${esc(o.use)}</p>` : ''}
      <h4 class="xh4">Dates and money</h4><div class="xcalc"><div><span>Bidding</span><b>${d(o.open)} to ${d(o.close)}</b></div><div><span>Allotment</span><b>${d(o.allot)}</b></div><div><span>Listing</span><b>${d(o.listing)}</b></div><div><span>Smallest application</span><b>${f.min ? inr(f.min) : 'not known'}</b></div></div>
      <div class="flex" style="margin-top:14px">${t ? `<span class="note">In your tracker: ${esc(ST[t.status])}</span><button type="button" class="ghost sm" data-a="open">Update</button>` : st === 'listed' ? '' : `<button type="button" data-a="plan">Remind me</button>${st === 'open' ? '<button type="button" class="ghost" data-a="applied">I applied</button>' : ''}`}</div>`, { noFocus: true });
    m.addEventListener('click', async (e) => { const b = e.target.closest('[data-a]'); if (!b) return; m.close(); if (b.dataset.a === 'plan') await track(o); else ipoForm(t || fromList(o), b.dataset.a === 'applied' ? 'applied' : t.status); });
  }
  const pass = (o) => { const top = o.priceHigh, g = o.gmp != null && top ? o.gmp / top * 100 : null, r = R.ipoRules(); return { gmp: g == null ? null : g >= r.gmp, sub: o.subTotal == null ? null : o.subTotal >= r.sub, qib: o.subQib == null ? null : o.subQib >= r.qib, main: o.board === 'mainboard' }; };
  const fromList = (o) => { const f = X.ipoFit(o); return { name: o.name, board: o.board, price: o.priceHigh || 0, lot: o.lot || 0, lots: o.board === 'sme' ? 2 : 1, open: o.open, close: o.close, allot: o.allot || '', listing: o.listing, risk: f.risk.n, fit: f.v, pass: pass(o) }; };
  async function track(o) { try { await X.save('ipo', { ...fromList(o), status: 'plan' }, null, o.close || null); R.toast('Added to your tracker and calendar'); } catch (_) {} }

  /* ---------- upcoming IPOs card ---------- */
  function place(id, before) { let el = document.getElementById(id); if (!el) { el = document.createElement('div'); el.id = id; el.className = 'pan'; el.style.marginTop = '16px'; if (before) $('#ipoPan').before(el); else $('#ipoPan').after(el); } return el; }
  function rUp() {
    const el = place('xIpoUp', true), I = S.ipo;
    if (!el.dataset.on) { el.dataset.on = 1; el.addEventListener('click', (e) => { const b = e.target.closest('[data-ipo]'); if (b) { const o = list().find((x) => key(x.name) === b.dataset.ipo); if (o) details(o); } }); }
    const up = list().filter((o) => ['open', 'upcoming'].includes(stage(o))).sort((a, b) => (stage(a) === 'open' ? 0 : 1) - (stage(b) === 'open' ? 0 : 1) || (a.close || '9').localeCompare(b.close || '9') || (a.open || '9').localeCompare(b.open || '9'));
    const row = (o) => { const f = X.ipoFit(o), st = stage(o); return `<button type="button" class="xipo" data-ipo="${esc(key(o.name))}"><span class="xwhen"><b>${st === 'open' ? o.close ? o.close === T() ? 'Closes today' : 'Closes ' + R.nice(o.close) : 'Open now' : o.open ? 'Opens ' + R.nice(o.open) : 'Date not set'}</b><small>${st === 'open' ? 'open now' : o.open ? R.whenTxt(o.open) : ''}</small></span><span class="xiname"><b>${esc(o.name)}</b><small>${o.board === 'sme' ? 'SME' : 'Mainboard'}${o.sector ? ' · ' + esc(o.sector) : ''}${f.min ? ' · from ' + inr(f.min) : ''}</small></span><span class="xtags">${fitPill(f.v)}${X.riskPill(f.risk.n)}</span></button>`; };
    el.innerHTML = `${X.h('Upcoming IPOs and their risks')}<p class="note" style="margin-top:0">Every IPO open now or coming soon, checked against your spare money, your profile and what you own. Tap one to see why.</p>`
      + (up.length ? `<div class="xipos">${up.map(row).join('')}</div>` : `<p class="note">${esc(!I ? S.ipoErr || 'Loading IPOs…' : I.problem || (I.refreshing ? 'Looking for the latest IPOs. This takes a few minutes.' : 'No IPOs are open or announced right now.'))}</p>`);
  }
  X.ipoExtra = (o) => { try { const f = X.ipoFit(o); return `<div class="flex" style="margin-top:8px">${stage(o) === 'listed' ? '' : fitPill(f.v)}${X.riskPill(f.risk.n)}<button type="button" class="ghost sm" data-ipod="${esc(key(o.name))}">Risks and fit</button></div>`; } catch (_) { return ''; } };
  $('#ipoOut').addEventListener('click', (e) => { const b = e.target.closest('[data-ipod]'); if (b) { const o = list().find((x) => key(x.name) === b.dataset.ipod); if (o) details(o); } });

  /* ---------- tracker ---------- */
  const ST = { plan: 'thinking about it', applied: 'applied', allotted: 'got shares', none: 'no shares', sold: 'sold', skip: 'skipped' };
  const gainPct = (i) => i.price && i.listPrice ? (i.listPrice - i.price) / i.price * 100 : null;
  const shares = (i) => (i.got || i.lot * i.lots || 0), profit = (i) => i.status === 'sold' && i.sold ? (i.sold - i.price) * shares(i) : i.status === 'allotted' && i.listPrice ? (i.listPrice - i.price) * shares(i) : null;
  // Which of your rules picked winners? Needs at least 3 listed IPOs on each side to say anything.
  X.ipoLearn = () => {
    const L = X.of('ipo').filter((i) => gainPct(i) != null), avg = (a) => a.reduce((s, i) => s + gainPct(i), 0) / a.length, out = [];
    const cut = (name, f) => { const y = L.filter((i) => f(i) === true), n = L.filter((i) => f(i) === false); if (y.length >= 3 && n.length >= 3) out.push({ name, y: avg(y), n: avg(n), yc: y.length, nc: n.length }); };
    cut('GMP rule', (i) => i.pass?.gmp ?? null); cut('Subscription rule', (i) => i.pass?.sub ?? null); cut('Big investors (QIB) rule', (i) => i.pass?.qib ?? null); cut('Mainboard only', (i) => i.board === 'mainboard'); cut('Risk 3 or lower', (i) => i.risk ? i.risk <= 3 : null); cut('Fits your plan', (i) => i.fit ? i.fit === 'yes' : null);
    return { count: L.length, rules: out };
  };
  function rTrack() {
    const el = place('xIpoTrack', false), all = X.of('ipo').slice().sort((a, b) => (b.close || b.d || '').localeCompare(a.close || a.d || ''));
    if (!el.dataset.on) {
      el.dataset.on = 1; el.innerHTML = `${X.h('My IPO tracker', '<button type="button" class="ghost sm" id="itNew">Add by hand</button>')}<div id="itOut"></div>`; $('#itNew').onclick = () => ipoForm({ board: 'mainboard', lots: 1 }, 'plan');
      el.addEventListener('click', async (e) => { const b = e.target.closest('[data-it]'); if (!b) return; const i = X.get(b.dataset.id); if (!i) return; if (b.dataset.it === 'del') { if (await X.confirm(`Remove ${i.name}?`, '', 'Remove')) await X.del(i.id); } else if (b.dataset.it === 'hold') X.toHoldings({ name: i.name, units: shares(i), amt: shares(i) * i.price, d: i.allot || i.listing || T() }); else ipoForm(i, b.dataset.it === 'edit' ? i.status : b.dataset.it); });
    }
    if (!all.length) { $('#itOut').innerHTML = '<p class="note" style="margin-top:0">Note the IPOs you apply for. Roz keeps count of the money that is blocked, reminds you of closing, allotment and listing days, and later shows which of your rules picked the winners.</p>'; return; }
    const app = all.filter((i) => ['applied', 'allotted', 'none', 'sold'].includes(i.status)), dec = app.filter((i) => i.status !== 'applied'), got = dec.filter((i) => i.status !== 'none'), pr = app.reduce((a, i) => a + (profit(i) || 0), 0), L = X.ipoLearn();
    const b = (a, t, i, g = 1) => `<button type="button" class="${g ? 'ghost ' : ''}sm" data-it="${a}" data-id="${esc(i.id)}"${t === '✕' ? ' aria-label="Remove"' : ''}>${t}</button>`;
    const next = (i) => { const n = [['closes', i.close], ['allotment', i.allot], ['lists', i.listing]].filter(([, d]) => d && d >= T())[0]; return n ? `${n[0]} ${R.whenTxt(n[1])}` : ''; };
    $('#itOut').innerHTML = `<div class="trio xtrio"><div><span class="lbl">Blocked now</span><b>${inr(X.blockedIpo())}</b></div><div><span class="lbl">Got shares in</span><b>${got.length} of ${dec.length}</b></div><div><span class="lbl">Gain so far</span><b class="${pr >= 0 ? 'gain' : 'loss'}">${pr < 0 ? '−' : ''}${inr(Math.abs(pr))}</b></div></div>
      <div class="xilist">${all.map((i) => { const g = gainPct(i); return `<div class="xcard"><div class="flex"><b>${esc(i.name)}</b><span class="xpill ${i.status === 'allotted' || i.status === 'sold' ? 'ok' : ''}">${ST[i.status]}</span><span class="sp"></span>${g != null ? `<b class="${g >= 0 ? 'gain' : 'loss'}">${g >= 0 ? '+' : '−'}${Math.abs(g).toFixed(1)}%</b>` : ''}</div>
        <div class="note">${[i.status === 'applied' ? inr(i.amt || 0) + ' blocked' : i.price ? 'at ' + inr(i.price) : '', next(i), g != null ? `listed at ${inr(i.listPrice)}` : '', profit(i) != null ? `${profit(i) >= 0 ? 'gain' : 'loss'} ${inr(Math.abs(profit(i)))}` : ''].filter(Boolean).join(' · ')}</div>
        <div class="flex" style="margin-top:6px">${i.status === 'plan' ? b('applied', 'I applied', i, 0) + b('skip', 'Skip it', i) : ''}${i.status === 'applied' ? b('allotted', 'Got shares', i, 0) + b('none', 'No shares', i) : ''}${i.status === 'allotted' ? b('sold', 'Sold', i, 0) + b('hold', 'Add to holdings', i) : ''}${b('edit', 'Edit', i)}${b('del', '✕', i)}</div></div>`; }).join('')}</div>
      <h4 class="xh4">Did your rules work?</h4>${L.rules.length ? `<div class="xcalc">${L.rules.map((r) => `<div><span>${esc(r.name)}<small>${r.yc} passed, ${r.nc} did not</small></span><b class="${r.y > r.n ? 'gain' : 'loss'}">${r.y >= 0 ? '+' : '−'}${Math.abs(r.y).toFixed(0)}% against ${r.n >= 0 ? '+' : '−'}${Math.abs(r.n).toFixed(0)}%</b></div>`).join('')}</div><p class="note">Average listing gain of the IPOs that passed each rule against those that did not. A few IPOs are not proof, so treat it as a hint.</p>` : `<p class="note">${L.count} listed so far. Once at least 3 IPOs that passed a rule and 3 that did not have listed, Roz compares them here. Track ones you skip too, so there is something to compare with.</p>`}`;
  }
  function ipoForm(i, status) {
    const m = X.modal(`<h3>${i.id ? esc(i.name) : 'Add an IPO'}</h3><form class="form">${i.name && i.id ? '' : `<label class="w">Company<input name="name" maxlength="120" required value="${esc(i.name || '')}"></label>`}
      <label class="w">What happened<select name="status">${opts(Object.entries({ plan: 'Thinking about it', applied: 'I applied', allotted: 'I got shares', none: 'I got no shares', sold: 'I sold the shares', skip: 'I skipped it' }), status)}</select></label>
      <label>Board<select name="board">${opts([['mainboard', 'Mainboard'], ['sme', 'SME']], i.board)}</select></label><label>Price per share ₹<input name="price" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(i.price || '')}"></label><label>Shares in a lot<input name="lot" type="number" min="0" inputmode="numeric" value="${esc(i.lot || '')}"></label><label>Lots<input name="lots" type="number" min="1" inputmode="numeric" value="${esc(i.lots || 1)}"></label>
      <label class="fGot">Shares you got<input name="got" type="number" min="0" inputmode="numeric" value="${esc(i.got || '')}"></label><label class="fSold">Sold at ₹<input name="sold" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(i.sold || '')}"></label>
      <label>Closes on<input name="close" type="date" value="${esc(i.close || '')}"></label><label>Allotment<input name="allot" type="date" value="${esc(i.allot || '')}"></label><label>Lists on<input name="listing" type="date" value="${esc(i.listing || '')}"></label><label>Listing price ₹<input name="listPrice" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(i.listPrice || '')}"></label>
      <p class="note w" id="ifNote"></p><div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`), f = m.querySelector('form');
    const upd = () => { const s = f.status.value, amt = X.num(f.price.value) * X.num(f.lot.value) * X.num(f.lots.value); m.querySelector('.fGot').hidden = !['allotted', 'sold'].includes(s); m.querySelector('.fSold').hidden = s !== 'sold'; m.querySelector('#ifNote').textContent = s === 'applied' ? `${amt ? inr(amt) + ' will be blocked in your bank until allotment. ' : ''}Approve the UPI request on your phone, or the application does not count.` : s === 'allotted' ? 'Tap Add to holdings afterwards to follow the shares in Your investments.' : ''; };
    f.addEventListener('input', upd); upd();
    f.onsubmit = async (e) => {
      e.preventDefault(); const v = Object.fromEntries(new FormData(f)), n = (k) => X.num(v[k]), prev = i.id ? X.get(i.id) : null;
      const d = { ...(prev || i), name: (v.name || i.name).trim(), status: v.status, board: v.board, price: n('price'), lot: n('lot'), lots: n('lots') || 1, got: n('got'), sold: n('sold'), close: v.close, allot: v.allot, listing: v.listing, listPrice: n('listPrice') || null };
      d.amt = d.price * d.lot * d.lots;
      try { await X.save('ipo', d, i.id, d.close || null); m.close(); R.toast('Saved'); } catch (_) {}
    };
  }
  // When the list learns a listing price or a new date, copy it to the tracker. Your own numbers are never replaced.
  let syncing = false;
  X.ipoLoaded = async () => {
    if (S.view === 'invest' || S.view === 'calendar') R.render();
    if (syncing || !X.ready || !navigator.onLine) return; syncing = true;
    try { for (const i of X.of('ipo')) { const o = list().find((x) => key(x.name) === key(i.name)); if (!o) continue; const p = {}; if (!i.listPrice && o.listPrice) p.listPrice = o.listPrice; for (const k of ['open', 'close', 'allot', 'listing']) if (!i[k] && o[k]) p[k] = o[k]; if (!i.price && o.priceHigh) p.price = o.priceHigh; if (!i.lot && o.lot) p.lot = o.lot;
      if (stage(o) !== 'listed' && ['plan', 'applied', 'skip'].includes(i.status)) { const q = pass(o); if (Object.keys(q).some((k) => q[k] !== (i.pass || {})[k])) p.pass = q; }
      if (Object.keys(p).length) await X.save('ipo', { ...i, ...p }, i.id, p.close || i.close || null); } } catch (_) {} finally { syncing = false; }
  };
  X.ipoList = () => list().map((o) => ({ ...o, stage: stage(o), tracked: !!mine(o) })); X.ipoOpen = (name) => { const o = list().find((x) => key(x.name) === key(name)); if (o) details(o); };

  X.add({
    enter() { if (S.view === 'invest') X.ipoLoaded(); },
    render() { if (!X.ready || S.view !== 'invest') return; rUp(); rTrack(); },
    leave() { document.getElementById('xIpoUp')?.remove(); document.getElementById('xIpoTrack')?.remove(); },
  });
})();
