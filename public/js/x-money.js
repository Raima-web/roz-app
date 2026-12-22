/* Roz add-ons, part 3: money.
   3 Split and who owes whom · 4 Tax planner (India) · 6 Trips and events · 7 Insurance and renewals
   8 Sinking funds · 9 Receipts and warranties · 10 Emergency fund meter */
(function () {
  'use strict';
  const R = window.ROZ, X = window.ROZX;
  if (!R || !X) return;
  const { S, $, esc, inr } = R;
  const T = () => R.today();
  const opts = (list, cur) => list.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const catOpts = (cur) => opts(R.CATS.map((c) => [c.id, c.name]), cur);
  X.addTx = async (e) => { const id = R.newId(); await R.put(R.ymOf(e.d), { tx: { [id]: { t: 'exp', mode: '', note: '', pot: 'spend', srcNote: '', ts: new Date().toISOString(), ...e, amt: Math.round(e.amt * 100) / 100 } } }); return id; };
  const formData = (f) => Object.fromEntries(new FormData(f).entries());
  const pct = (a, b) => b > 0 ? Math.max(0, Math.min(100, a / b * 100)) : 0;
  const bar = (a, b, color) => `<div class="bar"><i style="width:${pct(a, b)}%;background:${color || 'var(--blue)'}"></i></div>`;
  const ask = (title, label, val = '') => new Promise((res) => {
    const m = X.modal(`<h3>${esc(title)}</h3><form class="form"><label class="w">${esc(label)}<input name="v" type="number" min="0" step="1" inputmode="numeric" value="${esc(val)}" required></label><div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`, { onClose: () => res(null) });
    m.querySelector('form').onsubmit = (e) => { e.preventDefault(); const v = X.num(e.target.v.value); m.remove(); res(v); };
  });

  /* ================= 3. Split and who owes whom ================= */
  function balances() {
    const by = {};
    for (const s of X.of('split')) for (const l of s.lines || []) if (!l.done) { const k = l.n.trim(); by[k] = (by[k] || 0) + (+l.amt || 0); }
    return Object.entries(by).filter(([, v]) => Math.abs(v) >= 0.5).sort((a, b) => b[1] - a[1]);
  }
  function rSplit() {
    const el = X.pan('money', 'xSplit');
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.innerHTML = `${X.h('Split and who owes whom', '<button type="button" class="ghost sm" id="spNew">Add a split</button>')}
        <div id="spSetup"></div><div id="spBal" class="rows"></div><details style="margin-top:8px"><summary class="note">Recent splits</summary><div id="spList" class="rows"></div></details>`;
      $('#spNew').onclick = () => splitForm();
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.settle) {
          const n = b.dataset.settle, v = balances().find(([k]) => k === n)?.[1] || 0;
          if (!(await X.confirm(`Settle up with ${n}?`, v > 0 ? `${n} paid you back ${inr(v)}.` : `You paid ${n} back ${inr(-v)}.`, 'Settled'))) return;
          for (const s of X.of('split')) if ((s.lines || []).some((l) => l.n.trim() === n && !l.done)) await X.save('split', { ...s, lines: s.lines.map((l) => l.n.trim() === n ? { ...l, done: true, doneOn: T() } : l) }, s.id, s.d);
          R.toast('Settled with ' + n);
        }
        if (b.dataset.spdel && await X.confirm('Delete this split?', 'The spend it added to Money stays. Delete that from Money if you need to.', 'Delete')) await X.del(b.dataset.spdel);
      });
    }
    $('#spSetup').innerHTML = X.setupNote();
    const bal = balances();
    $('#spBal').innerHTML = bal.length ? bal.map(([n, v]) => `<div class="row"><div><b>${esc(n)}</b><small>${v > 0 ? 'owes you' : 'you owe'}</small></div><b style="color:${v > 0 ? 'var(--ok)' : 'var(--red)'}">${inr(Math.abs(v))}</b><button type="button" class="ghost sm" data-settle="${esc(n)}">Settle</button></div>`).join('')
      : '<p class="note">All square. Add a split when you share a bill, a trip or lend someone money.</p>';
    const list = X.of('split').slice().sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 20);
    $('#spList').innerHTML = list.map((s) => `<div class="row"><div>${esc(s.title)}<small>${X.fmtD(s.d)} · ${s.payer === 'me' ? 'you paid' : esc(s.payer) + ' paid'} · ${(s.lines || []).map((l) => esc(l.n) + (l.done ? ' ✓' : '')).join(', ')}</small></div><b>${inr(s.total)}</b><button type="button" class="ghost sm" data-spdel="${esc(s.id)}" aria-label="Delete">✕</button></div>`).join('') || '<p class="note">None yet.</p>';
  }
  function splitForm() {
    const names = [...new Set(X.of('split').flatMap((s) => (s.lines || []).map((l) => l.n)))].slice(0, 12);
    const m = X.modal(`<h3>Add a split</h3><form class="form" id="spF">
      <div class="seg w" id="spKind"><button type="button" data-k="bill" class="on">Shared bill</button><button type="button" data-k="lend">I lent</button><button type="button" data-k="borrow">I borrowed</button></div>
      <label class="w">What for<input name="title" maxlength="80" required placeholder="Dinner at Toit, Goa trip cab…"></label>
      <label>Total ₹<input name="total" type="number" min="1" step="1" inputmode="numeric" required></label>
      <label>Date<input name="d" type="date" value="${T()}" required></label>
      <label class="w spBill">Who paid<select name="payer"><option value="me">I paid</option><option value="other">Someone else paid</option></select></label>
      <label class="w spOther" hidden>Their name<input name="payerName" maxlength="40" list="spNames"></label>
      <label class="w spPeople"><span id="spPeopleLbl">Split with (names, comma between)</span><input name="people" maxlength="200" list="spNames" placeholder="Rahul, Priya"></label>
      <label class="toggle w spBill"><input type="checkbox" name="me" checked> Include me in the split (equal shares)</label>
      <label class="toggle w"><input type="checkbox" name="log" checked> <span id="spLogLbl">Add my share to Money as a spend</span></label>
      <label class="spLog">Category<select name="cat">${catOpts('outing')}</select></label>
      <p class="note w" id="spPrev"></p>
      <div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>
      <datalist id="spNames">${names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist>`);
    const f = m.querySelector('#spF'); let kind = 'bill';
    const upd = () => {
      const bill = kind === 'bill', other = bill && f.payer.value === 'other';
      m.querySelectorAll('.spBill').forEach((x) => x.hidden = !bill);
      m.querySelector('.spOther').hidden = !other;
      m.querySelector('#spPeopleLbl').textContent = bill ? (other ? 'Others in the split, besides you and them (optional)' : 'Split with (names, comma between)') : kind === 'lend' ? 'Lent to' : 'Borrowed from';
      m.querySelector('#spLogLbl').textContent = kind === 'bill' ? 'Add my share to Money as a spend' : kind === 'lend' ? 'Note it in Money (as a spend from your pocket)' : 'Note it in Money as money in';
      m.querySelector('.spLog').hidden = kind !== 'bill';
      const r = compute(); m.querySelector('#spPrev').textContent = r.err || r.text;
    };
    const compute = () => {
      const total = X.num(f.total.value), people = f.people.value.split(',').map((s) => s.trim()).filter(Boolean);
      if (!(total > 0)) return { err: '' };
      if (kind !== 'bill') { if (!people[0]) return { err: 'Type a name.' }; const n = people[0]; return { lines: [{ n, amt: kind === 'lend' ? total : -total }], mine: 0, payer: kind === 'lend' ? 'me' : n, text: kind === 'lend' ? `${n} will owe you ${inr(total)}.` : `You will owe ${n} ${inr(total)}.` }; }
      if (f.payer.value === 'me') {
        if (!people.length) return { err: 'Type who you split it with.' };
        const n = people.length + (f.me.checked ? 1 : 0), share = total / n;
        return { lines: people.map((p) => ({ n: p, amt: Math.round(share) })), mine: f.me.checked ? share : 0, payer: 'me', text: `Each share is ${inr(share)}. ${people.join(', ')} ${people.length > 1 ? 'each owe' : 'owes'} you ${inr(share)}.` };
      }
      const who = f.payerName.value.trim(); if (!who) return { err: 'Type who paid.' };
      const share = total / (people.length + 2);
      return { lines: [{ n: who, amt: -Math.round(share) }], mine: share, payer: who, text: `Each share is ${inr(share)}. You owe ${who} ${inr(share)}.` };
    };
    m.querySelector('#spKind').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.k; m.querySelectorAll('#spKind button').forEach((x) => x.classList.toggle('on', x === b)); upd(); };
    f.addEventListener('input', upd); f.addEventListener('change', upd); upd();
    f.onsubmit = async (e) => {
      e.preventDefault(); const r = compute(); if (r.err || !r.lines) { m.querySelector('#spPrev').textContent = r.err || 'Fill in the total.'; return; }
      const v = formData(f), total = X.num(v.total); let tx = '';
      try {
        if (f.log.checked) {
          if (kind === 'bill' && r.mine > 0) tx = await X.addTx({ amt: r.mine, app: v.title, cat: v.cat, d: v.d, note: 'My share of a split' });
          if (kind === 'lend') tx = await X.addTx({ amt: total, app: 'Lent to ' + r.lines[0].n, cat: 'other', d: v.d, note: v.title });
          if (kind === 'borrow') tx = await X.addTx({ t: 'inc', amt: total, app: 'Borrowed from ' + r.lines[0].n, cat: 'other_in', d: v.d, note: v.title, pot: 'spend' });
        }
        await X.save('split', { title: v.title.trim(), total, payer: r.payer, kind, lines: r.lines.map((l) => ({ ...l, done: false })), tx }, null, v.d);
        m.close(); R.toast('Split saved');
      } catch (_) {}
    };
  }

  /* ================= 6. Trips and events ================= */
  function tripSpends(t) {
    let tx = X.txBetween(t.start, t.end || t.start).filter((x) => x.t === 'exp');
    if (t.tag) { const tag = '#' + t.tag.replace(/^#/, '').toLowerCase(); tx = tx.filter((x) => (x.note || '').toLowerCase().includes(tag) || (x.app || '').toLowerCase().includes(tag)); }
    return tx;
  }
  function rTrips() {
    const el = X.pan('money', 'xTrips');
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.innerHTML = `${X.h('Trips and events', '<button type="button" class="ghost sm" id="trNew">Add a trip or event</button>')}<div id="trOut"></div>`;
      $('#trNew').onclick = () => tripForm();
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.tredit) tripForm(X.get(b.dataset.tredit));
        if (b.dataset.trdel && await X.confirm('Delete this trip?', 'Your spends stay in Money.', 'Delete')) await X.del(b.dataset.trdel);
      });
    }
    const trips = X.of('trip').slice().sort((a, b) => (b.start || '').localeCompare(a.start || ''));
    $('#trOut').innerHTML = X.setupNote() + (trips.length ? trips.slice(0, 6).map((t) => {
      const tx = tripSpends(t), tot = R.sum(tx), days = Math.max(1, Math.round((Date.parse(t.end || t.start) - Date.parse(t.start)) / 864e5) + 1);
      const cats = Object.entries(tx.reduce((o, x) => (o[R.catName(x.cat)] = (o[R.catName(x.cat)] || 0) + x.amt, o), {})).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const now = T() >= t.start && T() <= (t.end || t.start);
      return `<div class="xcard"><div class="flex"><b>${esc(t.name)}</b>${now ? '<span class="xpill">now</span>' : ''}<span class="sp"></span><button type="button" class="ghost sm" data-tredit="${esc(t.id)}">Edit</button><button type="button" class="ghost sm" data-trdel="${esc(t.id)}" aria-label="Delete">✕</button></div>
        <div class="note">${X.fmtD(t.start)}${t.end && t.end !== t.start ? ' to ' + X.fmtD(t.end) : ''}${t.tag ? ' · only entries with #' + esc(t.tag.replace(/^#/, '')) : ''}</div>
        <div class="flex" style="margin-top:6px"><b style="font-size:22px">${inr(tot)}</b><span class="note">${t.budget ? 'of ' + inr(t.budget) : ''} · ${inr(tot / days)} a day · ${tx.length} spend${tx.length === 1 ? '' : 's'}</span></div>
        ${t.budget ? bar(tot, t.budget, tot > t.budget ? 'var(--red)' : 'var(--blue)') : ''}
        ${cats.length ? `<div class="note">${cats.map(([k, v]) => `${esc(k)} ${inr(v)}`).join(' · ')}</div>` : ''}</div>`;
    }).join('') : '<p class="note">Group the cost of a trip, wedding or festival. Roz adds up every spend between the dates, or only spends with a tag like <b>#goa</b> in the note.</p>');
  }
  function tripForm(t = {}) {
    const m = X.modal(`<h3>${t.id ? 'Edit trip or event' : 'Add a trip or event'}</h3><form class="form">
      <label class="w">Name<input name="name" maxlength="60" required value="${esc(t.name || '')}" placeholder="Goa trip, Diwali, Riya's wedding"></label>
      <label>From<input name="start" type="date" required value="${esc(t.start || T())}"></label><label>To<input name="end" type="date" value="${esc(t.end || '')}"></label>
      <label>Budget ₹ (optional)<input name="budget" type="number" min="0" inputmode="numeric" value="${esc(t.budget || '')}"></label>
      <label>Tag (optional)<input name="tag" maxlength="30" value="${esc(t.tag || '')}" placeholder="goa"></label>
      <p class="note w">With a tag, only spends whose note has #tag count. Without one, every spend between the dates counts.</p>
      <div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
    m.querySelector('form').onsubmit = async (e) => {
      e.preventDefault(); const v = formData(e.target); if (v.end && v.end < v.start) v.end = v.start;
      try { await X.save('trip', { name: v.name.trim(), start: v.start, end: v.end || v.start, budget: X.num(v.budget), tag: v.tag.trim().replace(/^#/, '') }, t.id, v.start); m.close(); } catch (_) {}
    };
  }

  /* ================= 8. Sinking funds ================= */
  const monthsTo = (d) => Math.max(1, X.monthsBetween(T().slice(0, 7), d.slice(0, 7)));
  const fundNeed = (f) => Math.max(0, (f.target || 0) - (f.saved || 0)) / monthsTo(f.due || T());
  function rFunds() {
    const el = X.pan('money', 'xFunds');
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.innerHTML = `${X.h('Sinking funds', '<button type="button" class="ghost sm" id="sfNew">Add a fund</button>')}<div id="sfOut"></div>`;
      $('#sfNew').onclick = () => fundForm();
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return; const f = X.get(b.dataset.id); if (!f) return;
        if (b.dataset.act === 'add') { const v = await ask('Put money aside for ' + f.name, 'How much did you put aside? ₹', Math.round(fundNeed(f)) || ''); if (v > 0) await X.save('fund', { ...f, saved: (f.saved || 0) + v }, f.id, f.due); }
        if (b.dataset.act === 'spent') {
          if (!(await X.confirm(`Spent the ${f.name} money?`, f.every === 'year' ? 'The fund starts again for next year.' : 'The fund is closed.', 'Yes, spent'))) return;
          if (f.every === 'year') await X.save('fund', { ...f, saved: Math.max(0, (f.saved || 0) - f.target), due: X.addMonths(f.due, 12) }, f.id, X.addMonths(f.due, 12)); else await X.del(f.id);
        }
        if (b.dataset.act === 'edit') fundForm(f);
        if (b.dataset.act === 'del' && await X.confirm('Delete this fund?', '', 'Delete')) await X.del(f.id);
      });
    }
    const fs = X.of('fund').slice().sort((a, b) => (a.due || '').localeCompare(b.due || ''));
    const tot = fs.reduce((a, f) => a + fundNeed(f), 0);
    $('#sfOut').innerHTML = X.setupNote() + (fs.length ? `<p class="note" style="margin-top:0">Put aside <b>${inr(tot)} a month</b> in total so these never surprise you.</p>` + fs.map((f) => `<div class="xcard">
        <div class="flex"><b>${esc(f.name)}</b><span class="sp"></span><span class="note">${inr(f.saved || 0)} of ${inr(f.target)}</span></div>${bar(f.saved || 0, f.target, 'var(--teal)')}
        <div class="note">Due ${X.fmtD(f.due)} (${R.whenTxt(f.due)}) · ${fundNeed(f) > 0 ? inr(fundNeed(f)) + ' a month' : 'ready'}${f.every === 'year' ? ' · every year' : ''}</div>
        <div class="flex" style="margin-top:6px"><button type="button" class="sm" data-act="add" data-id="${esc(f.id)}">Add money</button><button type="button" class="ghost sm" data-act="spent" data-id="${esc(f.id)}">Spent it</button><button type="button" class="ghost sm" data-act="edit" data-id="${esc(f.id)}">Edit</button><button type="button" class="ghost sm" data-act="del" data-id="${esc(f.id)}" aria-label="Delete">✕</button></div></div>`).join('')
      : '<p class="note">Big yearly costs like insurance, school fees, car service or Diwali gifts: Roz splits them into a small amount to put aside each month.</p>');
  }
  function fundForm(f = {}) {
    const m = X.modal(`<h3>${f.id ? 'Edit fund' : 'Add a sinking fund'}</h3><form class="form">
      <label class="w">For<input name="name" maxlength="60" required value="${esc(f.name || '')}" placeholder="Car insurance, school fees, Diwali"></label>
      <label>Amount needed ₹<input name="target" type="number" min="1" inputmode="numeric" required value="${esc(f.target || '')}"></label>
      <label>Needed by<input name="due" type="date" required value="${esc(f.due || X.addMonths(T(), 6))}"></label>
      <label>Already put aside ₹<input name="saved" type="number" min="0" inputmode="numeric" value="${esc(f.saved || 0)}"></label>
      <label>Repeats<select name="every">${opts([['year', 'Every year'], ['once', 'Just once']], f.every || 'year')}</select></label>
      <div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
    m.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const v = formData(e.target); try { await X.save('fund', { name: v.name.trim(), target: X.num(v.target), due: v.due, saved: X.num(v.saved), every: v.every }, f.id, v.due); m.close(); } catch (_) {} };
  }

  /* ================= 9. Receipts and warranties ================= */
  const urlCache = {};
  async function photoUrl(path) {
    if (urlCache[path] && urlCache[path].t > Date.now() - 50 * 60e3) return urlCache[path].u;
    const { data, error } = await S.sb.storage.from('receipts').createSignedUrl(path, 3600); if (error) throw error;
    urlCache[path] = { u: data.signedUrl, t: Date.now() }; return data.signedUrl;
  }
  async function shrinkBig(file) {
    try { const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); return await new Promise((r) => c.toBlob((b) => r(b || file), 'image/jpeg', 0.82)); }
    catch (_) { return file; }
  }
  function rReceipts() {
    const el = X.pan('money', 'xRcpt');
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.innerHTML = `${X.h('Receipts and warranties', '<button type="button" class="ghost sm" id="rcNew">Add a receipt</button>')}<div id="rcOut"></div>`;
      $('#rcNew').onclick = () => rcptForm();
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return; const r = X.get(b.dataset.id); if (!r) return;
        if (b.dataset.act === 'view') { try { const u = await photoUrl(r.path); X.modal(`<div class="flex"><h3 style="margin:0">${esc(r.title)}</h3><span class="sp"></span><button type="button" class="ghost sm" data-close>Close</button></div><img src="${esc(u)}" alt="Receipt photo" style="width:100%;max-height:70vh;object-fit:contain;margin-top:10px;border-radius:12px">`); } catch (_) { R.toast('Could not open the photo.'); } }
        if (b.dataset.act === 'edit') rcptForm(r);
        if (b.dataset.act === 'del' && await X.confirm('Delete this receipt?', 'The photo is deleted too.', 'Delete')) { if (r.path) await S.sb.storage.from('receipts').remove([r.path]); await X.del(r.id); }
      });
    }
    const rs = X.of('receipt').slice().sort((a, b) => (b.d || '').localeCompare(a.d || ''));
    const wl = (r) => { if (!r.wUntil) return ''; const n = R.daysTo(r.wUntil); return n < 0 ? '<span class="note">warranty ended</span>' : `<span class="xpill ${n <= 30 ? 'warn' : ''}">warranty ${n <= 60 ? R.whenTxt(r.wUntil).replace('in ', 'ends in ') : 'till ' + X.fmtD(r.wUntil)}</span>`; };
    $('#rcOut').innerHTML = X.setupNote() + (rs.length ? '<div class="rows">' + rs.slice(0, 30).map((r) => `<div class="row"><div>${esc(r.title)} ${wl(r)}<small>${X.fmtD(r.d)}${r.store ? ' · ' + esc(r.store) : ''}${r.amt ? ' · ' + inr(r.amt) : ''}</small></div>
      <span class="flex">${r.path ? `<button type="button" class="ghost sm" data-act="view" data-id="${esc(r.id)}">Photo</button>` : ''}<button type="button" class="ghost sm" data-act="edit" data-id="${esc(r.id)}">Edit</button></span><button type="button" class="ghost sm" data-act="del" data-id="${esc(r.id)}" aria-label="Delete">✕</button></div>`).join('') + '</div>'
      : '<p class="note">Keep a photo of bills for phones, appliances and big buys. Roz reminds you before the warranty ends.</p>');
  }
  function rcptForm(r = {}) {
    const recent = R.list(R.ymOf(T()), 'tx').concat(R.list(R.prevYm(R.ymOf(T())), 'tx')).filter((t) => t.t === 'exp').sort((a, b) => b.d.localeCompare(a.d)).slice(0, 40);
    const m = X.modal(`<h3>${r.id ? 'Edit receipt' : 'Add a receipt'}</h3><form class="form">
      <label class="w">Link to a spend (optional)<select name="tx"><option value="">None</option>${recent.map((t) => `<option value="${esc(t.id)}" ${r.tx === t.id ? 'selected' : ''}>${esc(R.nice(t.d) + ' · ' + (t.app || R.catName(t.cat)) + ' · ' + inr(t.amt))}</option>`).join('')}</select></label>
      <label class="w">What is it<input name="title" maxlength="80" required value="${esc(r.title || '')}" placeholder="Samsung fridge, iPhone 16"></label>
      <label>Shop<input name="store" maxlength="60" value="${esc(r.store || '')}" placeholder="Croma, Amazon"></label>
      <label>Amount ₹<input name="amt" type="number" min="0" inputmode="numeric" value="${esc(r.amt || '')}"></label>
      <label>Bought on<input name="d" type="date" required value="${esc(r.d || T())}"></label>
      <label>Warranty<select name="wm">${opts([['', 'No warranty'], ['6', '6 months'], ['12', '1 year'], ['24', '2 years'], ['36', '3 years'], ['60', '5 years'], ['c', 'Pick a date']], r.wUntil ? 'c' : '')}</select></label>
      <label class="rcDate" ${r.wUntil ? '' : 'hidden'}>Warranty ends<input name="wUntil" type="date" value="${esc(r.wUntil || '')}"></label>
      <label class="w">Photo of the bill${r.path ? ' (choose one to replace it)' : ''}<input name="photo" type="file" accept="image/*"></label>
      <p class="note w" id="rcMsg"></p>
      <div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
    const f = m.querySelector('form');
    f.tx.onchange = () => { const t = recent.find((x) => x.id === f.tx.value); if (t) { if (!f.title.value) f.title.value = t.note || t.app || ''; if (!f.store.value) f.store.value = t.app || ''; f.amt.value = t.amt; f.d.value = t.d; } };
    f.wm.onchange = () => { m.querySelector('.rcDate').hidden = f.wm.value !== 'c'; };
    f.onsubmit = async (e) => {
      e.preventDefault(); const v = formData(f), id = r.id || 'receipt-' + R.newId(), btn = f.querySelector('[type=submit]'); btn.disabled = true;
      let path = r.path || '';
      try {
        const file = f.photo.files[0];
        if (file) {
          m.querySelector('#rcMsg').textContent = 'Uploading the photo…';
          const blob = await shrinkBig(file), np = `${S.uid}/${id}-${Date.now().toString(36)}.jpg`;
          const { error } = await S.sb.storage.from('receipts').upload(np, blob, { contentType: 'image/jpeg', upsert: true });
          if (error) { m.querySelector('#rcMsg').textContent = /bucket|not found/i.test(error.message) ? 'Photos need the receipts storage. Run supabase/update-4-life.sql in Supabase first.' : 'Could not upload the photo: ' + error.message; btn.disabled = false; return; }
          if (path) S.sb.storage.from('receipts').remove([path]); path = np;
        }
        const wUntil = v.wm === 'c' ? v.wUntil : v.wm ? X.addMonths(v.d, +v.wm) : '';
        await X.save('receipt', { title: v.title.trim(), store: v.store.trim(), amt: X.num(v.amt), wUntil, path, tx: v.tx }, id, v.d); m.close();
      } catch (_) { btn.disabled = false; }
    };
  }

  /* ================= 7. Insurance and renewals ================= */
  const PTYPE = { health: 'Health', term: 'Term life', life: 'Life (LIC, endowment)', car: 'Car', bike: 'Bike', home: 'Home', travel: 'Travel', other: 'Other' };
  const EVERY = { year: 12, half: 6, quarter: 3, month: 1 };
  const yearly = (p) => (p.premium || 0) * 12 / (EVERY[p.every] || 12);
  function rPolicies() {
    const el = X.pan('invest', 'xIns');
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.innerHTML = `${X.h('Insurance and renewals', '<button type="button" class="ghost sm" id="inNew">Add a policy</button>')}<div id="inOut"></div>`;
      $('#inNew').onclick = () => policyForm();
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return; const p = X.get(b.dataset.id); if (!p) return;
        if (b.dataset.act === 'paid') {
          const amt = await ask(`Paid the ${p.name} premium`, 'Amount paid ₹', p.premium); if (amt == null) return;
          const tx = await X.addTx({ amt, app: p.insurer || p.name, cat: 'bills', d: T(), note: PTYPE[p.type] + ' insurance premium' });
          await X.save('policy', { ...p, due: X.addMonths(p.due, EVERY[p.every] || 12), paid: [...(p.paid || []), { d: T(), amt, tx }].slice(-40) }, p.id, X.addMonths(p.due, EVERY[p.every] || 12));
          R.toast('Premium added to Money. Next due ' + R.nice(X.addMonths(p.due, EVERY[p.every] || 12)));
        }
        if (b.dataset.act === 'edit') policyForm(p);
        if (b.dataset.act === 'del' && await X.confirm('Delete this policy?', '', 'Delete')) await X.del(p.id);
      });
    }
    const ps = X.of('policy').slice().sort((a, b) => (a.due || '').localeCompare(b.due || ''));
    const cover = (t) => ps.filter((p) => t.includes(p.type)).reduce((a, p) => a + (p.cover || 0), 0);
    $('#inOut').innerHTML = X.setupNote() + (ps.length ? `<div class="trio xtrio"><div><span class="lbl">Health cover</span><b>${inr(cover(['health']))}</b></div><div><span class="lbl">Life cover</span><b>${inr(cover(['term', 'life']))}</b></div><div><span class="lbl">Premiums a year</span><b>${inr(ps.reduce((a, p) => a + yearly(p), 0))}</b></div></div>`
      + '<div class="rows">' + ps.map((p) => { const n = R.daysTo(p.due); return `<div class="row"><div><b>${esc(p.name)}</b> <span class="xpill ${n <= 15 ? 'warn' : ''}">${n < 0 ? 'overdue' : 'renews ' + R.whenTxt(p.due)}</span><small>${esc(PTYPE[p.type] || '')}${p.insurer ? ' · ' + esc(p.insurer) : ''}${p.cover ? ' · cover ' + inr(p.cover) : ''} · ${inr(p.premium)} ${p.every === 'year' ? 'a year' : p.every === 'half' ? 'every 6 months' : p.every === 'quarter' ? 'a quarter' : 'a month'}${p.no ? ' · no. ' + esc(p.no) : ''}${p.nominee ? ' · nominee ' + esc(p.nominee) : ''}</small></div>
        <span class="flex"><button type="button" class="sm" data-act="paid" data-id="${esc(p.id)}">Paid</button><button type="button" class="ghost sm" data-act="edit" data-id="${esc(p.id)}">Edit</button></span><button type="button" class="ghost sm" data-act="del" data-id="${esc(p.id)}" aria-label="Delete">✕</button></div>`; }).join('') + '</div>'
      + (cover(['health']) && cover(['health']) < 1000000 ? '<p class="note">Tip: many planners suggest at least ₹10 lakh of health cover for a family in a city.</p>' : '')
      : '<p class="note">Health, term, LIC, car and bike policies in one place, with renewal reminders. Premiums you mark as paid go into Money and the tax planner.</p>');
  }
  function policyForm(p = {}) {
    const m = X.modal(`<h3>${p.id ? 'Edit policy' : 'Add a policy'}</h3><form class="form">
      <label>Type<select name="type">${opts(Object.entries(PTYPE), p.type || 'health')}</select></label>
      <label>Name<input name="name" maxlength="60" required value="${esc(p.name || '')}" placeholder="Family health plan"></label>
      <label>Insurer<input name="insurer" maxlength="60" value="${esc(p.insurer || '')}" placeholder="LIC, Star Health, HDFC Ergo"></label>
      <label>Policy number<input name="no" maxlength="40" value="${esc(p.no || '')}"></label>
      <label>Cover ₹<input name="cover" type="number" min="0" inputmode="numeric" value="${esc(p.cover || '')}"></label>
      <label>Premium ₹<input name="premium" type="number" min="0" inputmode="numeric" required value="${esc(p.premium || '')}"></label>
      <label>Paid<select name="every">${opts([['year', 'Every year'], ['half', 'Every 6 months'], ['quarter', 'Every 3 months'], ['month', 'Every month']], p.every || 'year')}</select></label>
      <label>Next due<input name="due" type="date" required value="${esc(p.due || T())}"></label>
      <label>Nominee<input name="nominee" maxlength="60" value="${esc(p.nominee || '')}"></label>
      <label class="toggle w"><input type="checkbox" name="parents" ${p.parents ? 'checked' : ''}> For my parents (health only, for tax)</label>
      <label class="w">Note<input name="note" maxlength="120" value="${esc(p.note || '')}" placeholder="Agent's number, where the papers are"></label>
      <div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
    m.querySelector('form').onsubmit = async (e) => {
      e.preventDefault(); const v = formData(e.target);
      try { await X.save('policy', { type: v.type, name: v.name.trim(), insurer: v.insurer.trim(), no: v.no.trim(), cover: X.num(v.cover), premium: X.num(v.premium), every: v.every, due: v.due, nominee: v.nominee.trim(), parents: !!v.parents, note: v.note.trim(), paid: p.paid || [] }, p.id, v.due); m.close(); } catch (_) {}
    };
  }

  /* ================= 10. Emergency fund meter ================= */
  function monthlySpend() {
    const cur = R.ymOf(T()), ms = [R.prevYm(cur), R.prevYm(R.prevYm(cur)), R.prevYm(R.prevYm(R.prevYm(cur)))].filter((ym) => S.months[ym] && R.list(ym, 'tx').some((t) => t.t === 'exp'));
    if (ms.length) return ms.reduce((a, ym) => a + R.sum(R.list(ym, 'tx').filter((t) => t.t === 'exp')), 0) / ms.length;
    const day = +T().slice(8), spent = R.sum(R.list(cur, 'tx').filter((t) => t.t === 'exp'));
    return day >= 7 ? spent / day * 30 : (R.G().budget || 0);
  }
  // Shared with the payday plan and the IPO check: how many months your emergency money covers
  X.efInfo = () => {
    const g = X.goals().ef || {}, list = g.holds && g.holds.length ? (S.inv || []).filter((h) => g.holds.includes(h.id)) : (S.inv || []).filter((h) => ['cash', 'fd'].includes(h.kind));
    const have = list.reduce((a, h) => a + R.hValue(h), 0) + (g.extra || 0), month = monthlySpend(), target = g.months || 6;
    return { have, month, target, cov: month > 0 ? have / month : 0, gap: Math.max(0, target * month - have), gap1: Math.max(0, month - have) };
  };
  X.fundNeed = fundNeed; X.policyYearly = yearly; X.policyMonths = EVERY;
  function rEmergency() {
    const el = X.pan('invest', 'xEf');
    const g = X.goals().ef || {}, target = g.months || 6, inv = (S.inv || []).filter((h) => ['cash', 'fd'].includes(h.kind) || (g.holds || []).includes(h.id));
    const chosen = (g.holds && g.holds.length ? (S.inv || []).filter((h) => g.holds.includes(h.id)) : (S.inv || []).filter((h) => ['cash', 'fd'].includes(h.kind)));
    const have = chosen.reduce((a, h) => a + R.hValue(h), 0) + (g.extra || 0), month = monthlySpend(), cov = month > 0 ? have / month : 0;
    const color = cov >= target ? 'var(--ok)' : cov >= 3 ? 'var(--yel)' : 'var(--red)';
    el.innerHTML = `${X.h('Emergency fund', '<button type="button" class="ghost sm" id="efSet">Choose what counts</button>')}
      <div class="flex" style="align-items:baseline"><b style="font-size:34px;color:${color}">${cov >= 99 ? '99+' : cov.toFixed(1)}</b><span class="note">months of spending covered (goal ${target})</span></div>
      ${bar(cov, target, color)}
      <p class="note" style="margin-bottom:0">${inr(have)} set aside · you spend about ${inr(month)} a month. ${cov >= target ? 'Well done: you could handle a job loss or a medical bill.' : `Add ${inr(Math.max(0, target * month - have))} more to reach ${target} months.`}</p>`;
    $('#efSet').onclick = () => {
      const all = (S.inv || []).filter((h) => h.kind !== 'loan'), sel = g.holds && g.holds.length ? g.holds : all.filter((h) => ['cash', 'fd'].includes(h.kind)).map((h) => h.id);
      const m = X.modal(`<h3>What counts as emergency money</h3><form class="form"><div class="w" style="display:grid;gap:6px">${all.map((h) => `<label class="toggle"><input type="checkbox" name="h" value="${esc(h.id)}" ${sel.includes(h.id) ? 'checked' : ''}> ${esc(h.name)} · ${inr(R.hValue(h))}</label>`).join('') || '<p class="note">Add your bank balance and FDs in Your investments first.</p>'}</div>
        <label>Other money kept aside ₹<input name="extra" type="number" min="0" inputmode="numeric" value="${esc(g.extra || '')}"></label>
        <label>Goal (months of spending)<select name="months">${opts([[3, '3 months'], [6, '6 months'], [9, '9 months'], [12, '12 months']], target)}</select></label>
        <div class="flex w"><button type="submit">Save</button><button type="button" class="ghost" data-close>Cancel</button></div></form>`);
      m.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const fd = new FormData(e.target); try { await X.saveGoals({ ef: { holds: fd.getAll('h'), extra: X.num(fd.get('extra')), months: +fd.get('months') } }); m.close(); } catch (_) {} };
    };
  }

  /* ================= 4. Tax planner (India, old vs new regime) ================= */
  // Slabs for FY 2026-27 (tax year 2026-27 under the Income-tax Act 2025). Budget 2026 kept the 2025 slabs.
  const slabTax = (inc, slabs) => { let t = 0, lo = 0; for (const [hi, r] of slabs) { if (inc > lo) t += (Math.min(inc, hi) - lo) * r; lo = hi; } return t; };
  const NEW = [[400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15], [2000000, 0.20], [2400000, 0.25], [Infinity, 0.30]];
  const OLD = [[250000, 0], [500000, 0.05], [1000000, 0.20], [Infinity, 0.30]];
  X.taxNew = (taxable) => { let t = slabTax(taxable, NEW); if (taxable <= 1200000) t = 0; else t = Math.min(t, taxable - 1200000); return Math.round(t * 1.04); };
  X.taxOld = (taxable) => { let t = slabTax(taxable, OLD); if (taxable <= 500000) t = 0; return Math.round(t * 1.04); };
  function fyAuto() {
    const from = R.fyStart(), to = (+from.slice(0, 4) + 1) + '-03-31', inFy = (d) => d && d >= from && d <= to;
    const sav = X.txBetween(from, to <= T() ? to : T());
    const ppf = R.sum(sav.filter((t) => t.t === 'sav' && t.cat === 'ppf'));
    const freelance = R.sum(sav.filter((t) => t.t === 'inc' && ['freelance', 'business'].includes(t.cat)));
    const pol = X.of('policy'), paid = (types, parents) => pol.filter((p) => types.includes(p.type) && (parents == null || !!p.parents === parents)).flatMap((p) => p.paid || []).filter((x) => inFy(x.d)).reduce((a, x) => a + x.amt, 0);
    const homeIds = (S.loans || []).filter((l) => l.kind === 'home').map((l) => l.id), lp = (S.lpay || []).filter((p) => homeIds.includes(p.loan) && inFy(p.d));
    return { from, to, ppf, life: paid(['term', 'life']), health: paid(['health'], false), parents: paid(['health'], true), hlPrin: lp.reduce((a, p) => a + (p.prin || 0), 0), hlInt: lp.reduce((a, p) => a + (p.int || 0), 0), freelance };
  }
  function rTax() {
    const el = X.pan('invest', 'xTax', { wide: true });
    const g = X.goals().tax || {}, a = fyAuto(), fy = a.from.slice(0, 4) + '-' + String(+a.from.slice(0, 4) + 1).slice(2);
    if (!el.dataset.on) {
      el.dataset.on = 1;
      const f = (k, label, hint) => `<label>${label}<input data-tax="${k}" type="number" min="0" step="1" inputmode="numeric" value="${esc(g[k] || '')}">${hint ? `<small class="note">${hint}</small>` : ''}</label>`;
      el.innerHTML = `${X.h('Tax planner', `<span class="note" id="txFy"></span>`)}
        <p class="note" style="margin-top:4px">Old regime or new regime: which costs you less this year, using your Roz entries for PPF, insurance and your home loan. A guide, not tax advice.</p>
        <div class="form" id="txForm2">${f('salary', 'Salary for the year ₹', 'before tax, with bonus')}${f('other', 'Other income ₹', 'interest, rent, freelance')}${f('hra', 'HRA exempt ₹', 'old regime only')}${f('epf', 'Your EPF this year ₹')}${f('c80', 'Other 80C ₹', 'ELSS, tuition fees, SSY')}${f('nps', 'Your own NPS ₹', '80CCD(1B), up to ₹50,000')}${f('d80', 'Other health insurance ₹', 'not added in Roz')}</div>
        <div id="txOut" style="margin-top:12px"></div>`;
      let tm; el.querySelector('#txForm2').addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(async () => { const v = {}; el.querySelectorAll('[data-tax]').forEach((i) => { v[i.dataset.tax] = X.num(i.value); }); draw(v); try { await X.saveGoals({ tax: v }); } catch (_) {} }, 700); });
    }
    $('#txFy').textContent = 'Financial year ' + fy;
    const draw = (gv) => {
      const sal = gv.salary || 0, oth = gv.other || 0;
      if (!sal && !oth) { $('#txOut').innerHTML = `<p class="note">Type your yearly salary to compare. ${a.freelance ? `Roz has ${inr(a.freelance)} of freelance and business income this year.` : ''}</p>`; return; }
      const c80raw = a.ppf + a.life + a.hlPrin + (gv.epf || 0) + (gv.c80 || 0), c80 = Math.min(150000, c80raw);
      const d80 = Math.min(25000, a.health + (gv.d80 || 0)) + Math.min(50000, a.parents), nps = Math.min(50000, gv.nps || 0), int24 = Math.min(200000, a.hlInt);
      const oldTaxable = Math.max(0, sal - (sal ? 50000 : 0) - (gv.hra || 0) + oth - c80 - d80 - nps - int24), newTaxable = Math.max(0, sal - (sal ? 75000 : 0) + oth);
      const to = X.taxOld(oldTaxable), tn = X.taxNew(newTaxable), better = tn <= to ? 'new' : 'old', diff = Math.abs(to - tn);
      const monthsLeft = Math.max(0, X.monthsBetween(T().slice(0, 7), a.to.slice(0, 7)) + 1);
      const room = 150000 - c80raw, extraSave = room > 0 ? X.taxOld(oldTaxable) - X.taxOld(Math.max(0, oldTaxable - room)) : 0;
      $('#txOut').innerHTML = `<div class="trio xtrio"><div class="${better === 'new' ? 'xbest' : ''}"><span class="lbl">New regime</span><b>${inr(tn)}</b><span class="note">on ${inr(newTaxable)}</span></div><div class="${better === 'old' ? 'xbest' : ''}"><span class="lbl">Old regime</span><b>${inr(to)}</b><span class="note">on ${inr(oldTaxable)}</span></div><div><span class="lbl">You save</span><b style="color:var(--ok)">${inr(diff)}</b><span class="note">with the ${better} regime</span></div></div>
        <div class="ins" style="margin-top:12px">
          <div class="${better === 'new' ? 'good' : ''}"><b>The ${better} regime looks better for you this year.</b>That is about ${inr(Math.min(to, tn) / 12)} of tax a month.${monthsLeft ? ` ${monthsLeft} month${monthsLeft === 1 ? '' : 's'} left in this financial year.` : ''}</div>
          <div><b>80C (section 123 in the new Act): ${inr(c80raw)} of ₹1,50,000</b>From Roz: PPF/EPF/NPS saves ${inr(a.ppf)}, life and term premiums ${inr(a.life)}, home loan principal ${inr(a.hlPrin)}.${room > 0 && better === 'old' ? ` Putting ${inr(room)} more in PPF or ELSS before 31 March saves about ${inr(extraSave)} more.` : ''}</div>
          <div><b>Health insurance (80D): ${inr(d80)}</b>Your policies ${inr(a.health)}${a.parents ? `, parents ${inr(a.parents)}` : ''}. Limit ₹25,000 for you, ₹50,000 more for senior-citizen parents.</div>
          <div><b>Home loan interest (24b): ${inr(int24)}</b>${a.hlInt ? `Roz counted ${inr(a.hlInt)} paid this year from your Loans tab. Up to ₹2,00,000 for a home you live in, old regime only.` : 'Shows here once your home loan EMIs are in the Loans tab.'}</div>
          <div class="warn"><b>Good to know</b>Slabs: new regime has no tax up to ₹12 lakh of taxable income (₹12.75 lakh salary). 4% cess is included. Surcharge (income over ₹50 lakh) and capital gains are not. Check with your CA before you file.</div></div>`;
    };
    draw(g);
  }

  /* ================= Today: what's coming up ================= */
  function rSoon() {
    const el = X.pan('today', 'xSoon', { top: true }); const items = [];
    for (const p of X.of('policy')) { const n = R.daysTo(p.due); if (n <= 7) items.push(`<b>${esc(p.name)}</b> premium ${inr(p.premium)} ${n < 0 ? 'is overdue' : 'is due ' + R.whenTxt(p.due)}`); }
    for (const r of X.of('receipt')) if (r.wUntil) { const n = R.daysTo(r.wUntil); if (n >= 0 && n <= 15) items.push(`<b>${esc(r.title)}</b> warranty ends ${R.whenTxt(r.wUntil)}. Get anything fixed now.`); }
    for (const f of X.of('fund')) { const n = R.daysTo(f.due); if (n >= 0 && n <= 14 && (f.saved || 0) < f.target) items.push(`<b>${esc(f.name)}</b> is due ${R.whenTxt(f.due)} and is ${inr(f.target - (f.saved || 0))} short.`); }
    el.innerHTML = items.length ? `<div class="alert"><b>Coming up:</b> ${items.slice(0, 4).join(' · ')}</div>` : '';
    // app icon badge (Android and computers with the app installed): how many things need you soon
    const bills = (S.rec || []).filter((r) => r.active && r.type === 'exp' && !r.auto && R.daysTo(r.due) <= 1).length;
    const loans = (S.loans || []).filter((l) => l.status === 'active' && l.bal > 0 && l.next && R.daysTo(l.next) <= 1 && (l.kind === 'card' || !l.auto)).length;
    const n = items.length + bills + loans;
    try { if ('setAppBadge' in navigator) { if (n) navigator.setAppBadge(n).catch(() => {}); else navigator.clearAppBadge().catch(() => {}); } } catch (_) {}
  }

  X.add({ render() { if (!X.ready) return; rSplit(); rTrips(); rFunds(); rReceipts(); rEmergency(); rPolicies(); rTax(); rSoon(); } });
})();
