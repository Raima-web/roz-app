/* Roz add-ons, part 1: the shared pieces every add-on uses.
   - X.items: the life_items table (check-ins, splits, trips, policies, funds, receipts, meal templates, saved gigs)
   - X.pan(): adds a card to a tab, X.modal(): a pop-up, X.line(): a small line chart
   - error alerts to the admin, look settings (dark mode, text size)
   The main app (index.html) hands over its helpers as window.ROZ and calls ROZX.render / enter / leave / gate. */
(function () {
  'use strict';
  const R = window.ROZ;
  if (!R) return;
  const { S, $, esc } = R;
  const X = window.ROZX = { mods: [], items: [], itemsErr: null, ready: false };

  /* ---------- modules ---------- */
  X.add = (m) => X.mods.push(m);
  X.render = () => { if (!S.pid) return; for (const m of X.mods) if (m.render) try { m.render(); } catch (e) { console.error(e); X.report(e); } };
  X.enter = async () => {
    for (const m of X.mods) if (m.enter) try { m.enter(); } catch (e) { console.error(e); }
    await X.loadItems();
  };
  X.leave = () => { X.items = []; X.ready = false; X.itemsErr = null; for (const m of X.mods) if (m.leave) try { m.leave(); } catch (_) {} };
  /* sign-in checks (2-step code, app lock) run before the dashboard opens; x-safe.js fills these in */
  X.gates = [];
  let gating = null;
  X.gate = (user) => {
    if (gating && gating.uid === user.id) return gating.p;
    const p = (async () => { for (const g of X.gates) if (!(await g(user))) return false; return true; })();
    gating = { uid: user.id, p };
    p.finally(() => setTimeout(() => { if (gating && gating.p === p) gating = null; }, 1500));
    return p;
  };

  /* ---------- the life_items table ---------- */
  const fromRow = (r) => ({ id: r.id, kind: r.kind, d: r.date || '', ...(r.data || {}), _at: r.updated_at });
  X.loadItems = async () => {
    const out = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await S.sb.from('life_items').select('*').order('date', { ascending: true }).range(i, i + 999);
      if (error) {
        X.itemsErr = /life_items|relation|schema cache|PGRST205|42P01/i.test((error.message || '') + (error.code || '')) ? 'setup' : 'load';
        console.warn(error); X.ready = true; R.render(); return;
      }
      out.push(...data); if (data.length < 1000) break;
    }
    X.items = out.map(fromRow); X.itemsErr = null; X.ready = true; R.render();
  };
  X.of = (kind) => X.items.filter((i) => i.kind === kind);
  X.get = (id) => X.items.find((i) => i.id === id);
  X.save = async (kind, data, id, date) => {
    if (!navigator.onLine) { R.toast('This needs the internet. Try again when you are online.'); throw new Error('offline'); }
    id = id || kind + '-' + R.newId();
    const clean = { ...data }; for (const k of Object.keys(clean)) if (k[0] === '_' || k === 'id' || k === 'kind' || k === 'd') delete clean[k];
    const row = { id, user_id: S.uid, kind, date: date || data.d || null, data: clean, updated_at: new Date().toISOString() };
    const { error } = await S.sb.from('life_items').upsert(row);
    if (error) { if (error.code === '23514' || /life_items_kind_check/.test(error.message || '')) R.toast('One step left: run supabase/update-6-plan.sql in Supabase, then try again.'); else R.failed(error); throw error; }
    const it = fromRow(row), i = X.items.findIndex((x) => x.id === id);
    if (i >= 0) X.items[i] = it; else X.items.push(it);
    R.render(); return it;
  };
  X.del = async (id) => {
    const { error } = await S.sb.from('life_items').delete().eq('id', id);
    if (error) { R.failed(error); throw error; }
    X.items = X.items.filter((x) => x.id !== id); R.render();
  };
  X.setupNote = () => X.itemsErr === 'setup' ? '<div class="alert"><b>One step left:</b> this needs its database table. In Supabase, open <b>SQL Editor</b>, paste in everything from <code>supabase/update-4-life.sql</code>, click <b>Run</b>, then reload Roz.</div>' : '';

  /* settings kept in the profile (goals JSON), so they follow you to every device */
  X.goals = () => S.prof.goals || {};
  X.saveGoals = async (patch) => {
    const goals = { ...(S.prof.goals || {}), ...patch };
    const { error } = await S.sb.from('profiles').update({ goals }).eq('id', S.uid);
    if (error) { R.failed(error); throw error; }
    S.prof.goals = goals; R.render();
  };

  /* ---------- building blocks ---------- */
  // A card at the end of a tab. All add-on cards of a tab share one grid.
  X.pan = (view, id, opts = {}) => {
    let el = document.getElementById(id);
    if (el) return el;
    const sec = document.querySelector(`section[data-v="${view}"]`);
    el = document.createElement('div'); el.id = id;
    if (opts.top) { el.className = 'xtop'; sec.prepend(el); return el; }
    let grid = sec.querySelector(':scope > .xgrid');
    if (!grid) { grid = document.createElement('div'); grid.className = 'grid xgrid'; const ver = sec.querySelector(':scope > p .appVer')?.parentElement; if (ver) ver.before(grid); else sec.append(grid); }
    el.className = 'pan' + (opts.wide ? ' xwide' : '');
    grid.append(el); return el;
  };
  X.h = (title, right = '') => `<div class="flex xh"><h3 style="margin:0">${esc(title)}</h3><span class="sp"></span>${right}</div>`;
  X.modal = (html, opts = {}) => {
    const box = document.createElement('div'); box.className = 'modal xmodal'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = `<div>${html}</div>`; document.body.append(box);
    const close = () => { box.remove(); document.removeEventListener('keydown', key); if (opts.onClose) opts.onClose(); };
    const key = (e) => { if (e.key === 'Escape' && !opts.locked) close(); };
    document.addEventListener('keydown', key);
    if (!opts.locked) box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('[data-close]')) close(); });
    const f = box.querySelector('input,select,textarea,button'); if (f && !opts.noFocus) setTimeout(() => f.focus(), 30);
    box.close = close; return box;
  };
  X.confirm = (title, text, yes = 'Yes', no = 'Cancel') => new Promise((res) => {
    const m = X.modal(`<h3>${esc(title)}</h3><p class="note">${esc(text)}</p><div class="flex" style="margin-top:14px"><button type="button" data-y>${esc(yes)}</button><button type="button" class="ghost" data-close>${esc(no)}</button></div>`, { onClose: () => res(false) });
    m.querySelector('[data-y]').onclick = () => { res(true); m.remove(); };
  });
  // A small line chart. pts: [{x: 'YYYY-MM-DD', y: number}], sorted by x.
  X.line = (pts, o = {}) => {
    pts = pts.filter((p) => p.y != null && isFinite(p.y));
    if (pts.length < 2) return `<p class="note" style="margin:0">${esc(o.empty || 'Add a few days to see the line.')}</p>`;
    const W = 320, H = o.h || 110, P = 6, xs = pts.map((p) => Date.parse(p.x)), ys = pts.map((p) => p.y);
    let lo = Math.min(...ys, o.goal ?? Infinity), hi = Math.max(...ys, o.goal ?? -Infinity); if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
    const x0 = Math.min(...xs), x1 = Math.max(...xs), sx = (x) => P + (x - x0) / Math.max(1, x1 - x0) * (W - 2 * P), sy = (y) => H - P - (y - lo) / (hi - lo) * (H - 2 * P);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + sx(xs[i]).toFixed(1) + ' ' + sy(p.y).toFixed(1)).join('');
    const goal = o.goal != null ? `<line x1="${P}" x2="${W - P}" y1="${sy(o.goal)}" y2="${sy(o.goal)}" class="xgoal"/>` : '';
    const last = pts[pts.length - 1];
    return `<svg class="xline" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'chart')}">${goal}<path d="${d}" style="stroke:${o.color || 'var(--blue)'}"/><circle cx="${sx(xs[xs.length - 1])}" cy="${sy(last.y)}" r="3.5" style="fill:${o.color || 'var(--blue)'}"/></svg>`
      + `<div class="flex note" style="font-size:12px;margin-top:2px"><span>${R.nice(pts[0].x)}</span><span class="sp"></span><span>${R.nice(last.x)}</span></div>`;
  };
  X.fmtD = (d) => d ? R.nice(d) + ' ' + d.slice(0, 4) : '';
  X.monthsBetween = (a, b) => { const [y1, m1] = a.split('-').map(Number), [y2, m2] = b.split('-').map(Number); return (y2 - y1) * 12 + (m2 - m1); };
  X.addMonths = (d, n) => { const [y, m, dd] = d.split('-').map(Number), t = (m - 1) + n, ny = y + Math.floor(t / 12), nm = ((t % 12) + 12) % 12 + 1, last = new Date(ny, nm, 0).getDate(); return `${ny}-${R.pad(nm)}-${R.pad(Math.min(dd, last))}`; };
  X.num = (v) => { const n = +String(v ?? '').replace(/[,₹\s]/g, ''); return isFinite(n) ? n : 0; };
  // The month entries in the main app, for any date range (loads months that are not loaded yet)
  X.txBetween = (from, to) => {
    const out = []; let ym = from.slice(0, 7); const end = to.slice(0, 7), need = [];
    for (let i = 0; ym <= end && i < 60; i++) { if (!S.months[ym]) need.push(ym); else out.push(...R.list(ym, 'tx').filter((t) => t.d >= from && t.d <= to)); ym = X.addMonths(ym + '-01', 1).slice(0, 7); }
    if (need.length) R.want(need);
    return out;
  };

  /* ---------- error alerts (sent to /api/log; the admin sees them in the Admin tab) ---------- */
  let sent = 0; const seen = new Set();
  X.report = (e, where) => {
    try {
      const msg = String(e?.message || e || '').slice(0, 300); if (!msg || seen.has(msg) || sent >= 5) return;
      if (/ResizeObserver|Script error\.?$|Load failed|Failed to fetch|NetworkError|AbortError/i.test(msg)) return;
      seen.add(msg); sent++;
      const body = JSON.stringify({ msg, stack: String(e?.stack || '').slice(0, 1500), where: where || location.hash, ver: R.APP_VERSION, ua: navigator.userAgent.slice(0, 200) });
      R.authHeader().then((h) => fetch('/api/log', { method: 'POST', headers: h, body, keepalive: true })).catch(() => {});
    } catch (_) {}
  };
  addEventListener('error', (ev) => X.report(ev.error || ev.message, 'page'));
  addEventListener('unhandledrejection', (ev) => X.report(ev.reason, 'promise'));

  /* ---------- look: warm dark mode and text size ---------- */
  const mq = matchMedia('(prefers-color-scheme: dark)');
  X.applyTheme = () => {
    const t = localStorage.getItem('roz-theme') || 'auto', dark = t === 'dark' || (t === 'auto' && mq.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#1f2420' : '#6b8f65');
    const z = localStorage.getItem('roz-size') || ''; if (z) document.documentElement.dataset.size = z; else delete document.documentElement.dataset.size;
  };
  mq.addEventListener?.('change', X.applyTheme);
  X.applyTheme();

  X.add({
    render() {
      const el = X.pan('goals', 'xLook');
      if (!el.dataset.on) {
        el.dataset.on = 1;
        const t = localStorage.getItem('roz-theme') || 'auto', z = localStorage.getItem('roz-size') || '', l = localStorage.getItem('roz-lang') || 'en';
        const seg = (name, cur, opts) => `<div class="seg w" data-set="${name}">${opts.map(([v, txt]) => `<button type="button" data-v="${v}" class="${v === cur ? 'on' : ''}">${txt}</button>`).join('')}</div>`;
        el.innerHTML = `<h2>Look and language</h2>
          <div class="form"><span class="lbl w">Theme</span>${seg('theme', t, [['auto', 'Match phone'], ['light', 'Light'], ['dark', 'Dark']])}
          <span class="lbl w">Text size</span>${seg('size', z, [['', 'Normal'], ['l', 'Large'], ['xl', 'Larger']])}
          <span class="lbl w">Language</span>${seg('lang', l, [['en', 'English'], ['hi', 'हिन्दी']])}</div>
          <p class="note" style="margin-bottom:0">Saved on this device. Hindi covers the main buttons, labels and headings.</p>`;
        el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-set] button'); if (!b) return;
          const k = b.parentElement.dataset.set; b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
          if (k === 'theme') { localStorage.setItem('roz-theme', b.dataset.v); X.applyTheme(); }
          if (k === 'size') { if (b.dataset.v) localStorage.setItem('roz-size', b.dataset.v); else localStorage.removeItem('roz-size'); X.applyTheme(); }
          if (k === 'lang') { localStorage.setItem('roz-lang', b.dataset.v); if (X.setLang) X.setLang(b.dataset.v); }
        });
      }
    },
  });
})();
