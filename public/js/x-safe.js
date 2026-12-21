/* Roz add-ons, part 2: keeping your data safe.
   1. Full backup and restore (one file with everything, and a way to load it back, also into a new Supabase project)
   2. App lock (a PIN, plus fingerprint or face where the phone supports it) and 2-step sign-in (codes from an authenticator app) */
(function () {
  'use strict';
  const R = window.ROZ, X = window.ROZX;
  if (!R || !X) return;
  const { S, $, esc } = R;

  /* ================= 1. Backup and restore ================= */
  // Order matters on restore: a loan before its payments, a goal before the investments linked to it.
  const TABLES = ['money_goals', 'investments', 'invest_days', 'recurring', 'loans', 'loan_payments', 'transactions', 'meals', 'activities', 'steps', 'month_plans', 'life_items'];
  const CONFLICT = { steps: 'user_id,date', invest_days: 'user_id,date', month_plans: 'user_id,month' };
  async function allRows(t) {
    const out = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await S.sb.from(t).select('*').range(i, i + 999);
      if (error) { if (/relation|schema cache|PGRST205|42P01/i.test((error.message || '') + (error.code || ''))) return null; throw error; }
      out.push(...data); if (data.length < 1000) break;
    }
    return out;
  }
  const blobToData = (b) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); });
  async function makeBackup(withPhotos, say) {
    const tables = {}; let n = 0;
    for (const t of TABLES) { say(`Copying ${t.replace('_', ' ')}…`); const rows = await allRows(t); if (rows) { tables[t] = rows; n += rows.length; } }
    const photos = {};
    if (withPhotos) {
      const rc = (tables.life_items || []).filter((r) => r.kind === 'receipt' && r.data?.path);
      for (const [i, r] of rc.entries()) {
        say(`Copying receipt photos ${i + 1} of ${rc.length}…`);
        try { const { data } = await S.sb.storage.from('receipts').download(r.data.path); if (data) photos[r.data.path] = await blobToData(data); } catch (_) {}
      }
    }
    const { user_id, ...goals } = { ...(S.prof.goals || {}) };
    return { app: 'roz', format: 1, made: new Date().toISOString(), email: S.email, name: S.prof.name || '', goals, tables, photos, count: n };
  }
  function download(obj, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(obj)], { type: 'application/json' }));
    a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
  }
  async function restore(file, say) {
    let b; try { b = JSON.parse(await file.text()); } catch (_) { throw new Error('This file is not a Roz backup.'); }
    if (b?.app !== 'roz' || !b.tables) throw new Error('This file is not a Roz backup.');
    let n = 0;
    for (const t of TABLES) {
      const rows = (b.tables[t] || []).map((r) => ({ ...r, user_id: S.uid, ...(t === 'life_items' && r.data?.path ? { data: { ...r.data, path: S.uid + '/' + String(r.data.path).split('/').pop() } } : {}) }));
      for (let i = 0; i < rows.length; i += 400) {
        say(`Putting back ${t.replace('_', ' ')}: ${Math.min(i + 400, rows.length)} of ${rows.length}…`);
        const { error } = await S.sb.from(t).upsert(rows.slice(i, i + 400), CONFLICT[t] ? { onConflict: CONFLICT[t] } : undefined);
        if (error) { if (/relation|schema cache|PGRST205|42P01/i.test((error.message || '') + (error.code || ''))) break; throw error; }
        n += Math.min(400, rows.length - i);
      }
    }
    for (const [path, data] of Object.entries(b.photos || {})) {
      try { const blob = await (await fetch(data)).blob(); const np = S.uid + '/' + path.split('/').pop(); await S.sb.storage.from('receipts').upload(np, blob, { upsert: true, contentType: blob.type }); } catch (_) {}
    }
    if (b.goals && typeof b.goals === 'object') await X.saveGoals({ ...b.goals, ...pick(S.prof.goals, ['lastBackup']) });
    return n;
  }
  const pick = (o, ks) => { const r = {}; for (const k of ks) if (o && o[k] != null) r[k] = o[k]; return r; };
  const daysSince = (iso) => iso ? Math.floor((Date.now() - Date.parse(iso)) / 864e5) : null;

  function rBackup() {
    const el = X.pan('goals', 'xBackup');
    const last = X.goals().lastBackup, ago = daysSince(last);
    const txt = last ? `Last backup: ${X.fmtD(last.slice(0, 10))} (${ago === 0 ? 'today' : ago + ' day' + (ago === 1 ? '' : 's') + ' ago'}).` : 'You have not made a backup yet.';
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.innerHTML = `<h2>Backup and restore</h2>
        <p class="note">One file with everything: money, meals, steps, plans, investments, loans, bills, goals and check-ins. Keep it in Google Drive or your email. It also moves your data to a new Supabase project.</p>
        <p class="note" id="bkLast"></p>
        <label class="toggle"><input type="checkbox" id="bkPhotos"> Include receipt photos (bigger file)</label>
        <div class="flex" style="margin-top:10px"><button type="button" id="bkGo">Download backup</button><button type="button" class="ghost" id="bkRest">Restore from a file</button><input type="file" id="bkFile" accept=".json,application/json" hidden></div>
        <p class="note" id="bkMsg" role="status"></p>`;
      $('#bkGo').onclick = async () => {
        const b = $('#bkGo'); b.disabled = true; const say = (t) => { $('#bkMsg').textContent = t; };
        try {
          const data = await makeBackup($('#bkPhotos').checked, say);
          download(data, `roz-backup-${R.today()}.json`);
          await X.saveGoals({ lastBackup: new Date().toISOString() });
          say(`Done: ${R.num(data.count)} entries saved in roz-backup-${R.today()}.json.`);
        } catch (e) { console.error(e); say('Could not make the backup. Check your connection and try again.'); }
        b.disabled = false;
      };
      $('#bkRest').onclick = () => $('#bkFile').click();
      $('#bkFile').onchange = async (e) => {
        const f = e.target.files[0]; e.target.value = ''; if (!f) return;
        if (!(await X.confirm('Restore this backup?', 'Entries in the file are added to your Roz. Entries that are already here with the same ID are replaced by the file\'s copy. Nothing else is deleted.', 'Restore'))) return;
        const say = (t) => { $('#bkMsg').textContent = t; };
        try { const n = await restore(f, say); say(`Restored ${R.num(n)} entries. Reloading…`); setTimeout(() => location.reload(), 1200); }
        catch (err) { console.error(err); say(err.message || 'Could not restore this file.'); }
      };
    }
    $('#bkLast').textContent = txt;
    // a gentle nudge on Today once a month
    const nudge = X.pan('today', 'xBkNudge', { top: true });
    const show = (ago === null || ago > 30) && X.ready && R.list(R.ymOf(R.today()), 'tx').length > 0 && localStorage.getItem('roz-bk-snooze') !== R.today().slice(0, 7);
    nudge.innerHTML = show ? `<div class="alert ok flex"><span><b>Back up your data:</b> ${last ? 'your last backup was ' + ago + ' days ago.' : 'you have never made a backup.'}</span><span class="sp"></span><a href="#goals" class="see" id="bkNow">Back up</a><button type="button" class="ghost sm" id="bkLater">Later</button></div>` : '';
    if (show) { $('#bkLater').onclick = () => { localStorage.setItem('roz-bk-snooze', R.today().slice(0, 7)); rBackup(); }; $('#bkNow').onclick = () => setTimeout(() => $('#xBackup')?.scrollIntoView({ block: 'center' }), 120); }
  }

  /* ================= 2a. App lock: PIN and fingerprint / face ================= */
  const enc = new TextEncoder();
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const lockKey = (uid) => 'roz-lock-' + uid;
  const lockCfg = (uid = S.uid) => { try { return JSON.parse(localStorage.getItem(lockKey(uid)) || 'null'); } catch (_) { return null; } };
  async function pinHash(pin, salt) {
    const k = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
    return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: unb64(salt), iterations: 150000, hash: 'SHA-256' }, k, 256));
  }
  const bioAvail = async () => { try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (_) { return false; } };
  async function bioCreate(uid) {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'Roz', id: location.hostname },
      user: { id: enc.encode(uid).slice(0, 64), name: S.email || 'roz', displayName: S.prof.name || 'Roz' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000,
    } });
    return b64(cred.rawId);
  }
  async function bioCheck(id) {
    const r = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname, allowCredentials: [{ type: 'public-key', id: unb64(id) }], userVerification: 'required', timeout: 60000 } });
    return !!r;
  }
  let locked = false, hiddenAt = 0;
  function showLock(uid) {
    return new Promise((done) => {
      const cfg = lockCfg(uid); if (!cfg) return done(true);
      locked = true; document.documentElement.classList.add('xlocked');
      const box = document.createElement('div'); box.className = 'xlock'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
      box.innerHTML = `<div class="xlock-in"><div class="logo">roz<b>.</b></div><h2>Roz is locked</h2><p class="note">Type your PIN${cfg.cred ? ' or use your fingerprint or face' : ''}.</p>
        <div class="xdots" aria-hidden="true">${'<i></i>'.repeat(cfg.len || 4)}</div>
        <input id="lkPin" type="password" inputmode="numeric" autocomplete="off" maxlength="${cfg.len || 4}" aria-label="PIN" class="xpin-in">
        <div class="xpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'bio', 0, 'del'].map((k) => k === 'bio' ? (cfg.cred ? '<button type="button" data-k="bio" aria-label="Use fingerprint or face">☝</button>' : '<span></span>') : k === 'del' ? '<button type="button" data-k="del" aria-label="Delete">⌫</button>' : `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>
        <p class="note" id="lkMsg" role="status"></p><button type="button" class="ghost sm" id="lkForgot">Forgot PIN? Sign in with password</button></div>`;
      document.body.append(box);
      const inp = box.querySelector('#lkPin'), dots = box.querySelectorAll('.xdots i'), msg = box.querySelector('#lkMsg');
      const draw = () => dots.forEach((d, i) => d.classList.toggle('on', i < inp.value.length));
      const ok = () => { locked = false; document.documentElement.classList.remove('xlocked'); box.remove(); localStorage.setItem('roz-lock-fails-' + uid, '0'); done(true); };
      const tryPin = async () => {
        if (inp.value.length < (cfg.len || 4)) return;
        if (await pinHash(inp.value, cfg.salt) === cfg.hash) return ok();
        const f = +(localStorage.getItem('roz-lock-fails-' + uid) || 0) + 1; localStorage.setItem('roz-lock-fails-' + uid, f);
        inp.value = ''; draw(); box.querySelector('.xlock-in').classList.add('shake'); setTimeout(() => box.querySelector('.xlock-in')?.classList.remove('shake'), 400);
        if (f >= 5) { msg.textContent = 'Too many wrong tries. Please sign in again with your password.'; setTimeout(forgot, 1500); }
        else msg.textContent = `Wrong PIN. ${5 - f} tr${5 - f === 1 ? 'y' : 'ies'} left.`;
      };
      const forgot = async () => { localStorage.removeItem(lockKey(uid)); localStorage.removeItem('roz-lock-fails-' + uid); locked = false; document.documentElement.classList.remove('xlocked'); box.remove(); done(false); try { await S.sb.auth.signOut(); } catch (_) {} R.leave(); };
      const bio = async () => { try { if (await bioCheck(cfg.cred)) ok(); } catch (_) { msg.textContent = 'Fingerprint or face did not work. Type your PIN.'; } };
      inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, ''); draw(); tryPin(); });
      box.querySelector('.xpad').addEventListener('click', (e) => {
        const k = e.target.closest('[data-k]')?.dataset.k; if (k == null) return;
        if (k === 'bio') return bio(); if (k === 'del') inp.value = inp.value.slice(0, -1); else if (inp.value.length < (cfg.len || 4)) inp.value += k;
        draw(); tryPin();
      });
      box.querySelector('#lkForgot').onclick = forgot;
      setTimeout(() => { if (cfg.cred) bio(); else if (!matchMedia('(pointer:coarse)').matches) inp.focus(); }, 250);
    });
  }
  // lock again when you come back after the chosen time
  document.addEventListener('visibilitychange', () => {
    if (!S.uid) return; const cfg = lockCfg(); if (!cfg) return;
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
    if (!locked && hiddenAt && Date.now() - hiddenAt >= (cfg.after ?? 1) * 60e3) showLock(S.uid);
  });

  /* ================= 2b. 2-step sign-in (TOTP codes) ================= */
  async function mfaGate() {
    try {
      const { data } = await S.sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if (!data || data.nextLevel !== 'aal2' || data.currentLevel === 'aal2') return true;
      const { data: f } = await S.sb.auth.mfa.listFactors(); const factor = (f?.totp || [])[0]; if (!factor) return true;
      $('#gate').hidden = true;
      return await new Promise((done) => {
        const m = X.modal(`<h3>Enter your 6-digit code</h3><p class="note">Open your authenticator app (Google Authenticator, Microsoft Authenticator or similar) and type the code for Roz.</p>
          <form id="mfaF" class="form"><label class="w">Code<input id="mfaC" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required></label>
          <div class="flex w"><button type="submit">Continue</button><button type="button" class="ghost" id="mfaOut">Sign out</button></div><p class="note w" id="mfaMsg" role="status"></p></form>`, { locked: true });
        m.querySelector('#mfaF').onsubmit = async (e) => {
          e.preventDefault(); const code = m.querySelector('#mfaC').value.trim();
          const { data: ch, error: e1 } = await S.sb.auth.mfa.challenge({ factorId: factor.id });
          const { error } = e1 ? { error: e1 } : await S.sb.auth.mfa.verify({ factorId: factor.id, challengeId: ch.id, code });
          if (error) { m.querySelector('#mfaMsg').textContent = 'That code did not work. Wait for a new code and try again.'; return; }
          m.remove(); done(true);
        };
        m.querySelector('#mfaOut').onclick = async () => { m.remove(); done(false); await S.sb.auth.signOut(); R.leave(); };
      });
    } catch (e) { console.warn(e); return true; }
  }
  X.gates.push(mfaGate);
  X.gates.push((user) => lockCfg(user.id) ? showLock(user.id) : true);

  async function rSecurity() {
    const el = X.pan('goals', 'xSec');
    if (el.dataset.busy) return; el.dataset.busy = 1;
    const cfg = lockCfg(), bio = await bioAvail();
    let mfa = null; try { const { data } = await S.sb.auth.mfa.listFactors(); mfa = (data?.totp || [])[0] || null; } catch (_) {}
    el.innerHTML = `<h2>Security</h2>
      <h3>App lock on this device</h3>
      <p class="note">${cfg ? `On. Roz asks for your ${cfg.len || 4}-digit PIN${cfg.cred ? ' or fingerprint/face' : ''} when it opens${cfg.after ? ` and after ${cfg.after} min away` : ' and every time you come back'}.` : 'Ask for a PIN when Roz opens, so others using your phone can\'t see your money.'}</p>
      <div class="form">${cfg ? `<label>Lock again after<select id="lkAfter">${[[0, 'Right away'], [1, '1 minute'], [5, '5 minutes'], [15, '15 minutes'], [60, '1 hour']].map(([v, t]) => `<option value="${v}" ${(cfg.after ?? 1) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        ${bio ? `<label class="toggle w"><input type="checkbox" id="lkBio" ${cfg.cred ? 'checked' : ''}> Unlock with fingerprint or face</label>` : ''}
        <div class="flex w"><button type="button" class="ghost" id="lkChange">Change PIN</button><button type="button" class="ghost" id="lkOff">Turn off</button></div>`
        : `<div class="flex w"><button type="button" id="lkOn">Set a PIN</button></div>`}</div>
      <h3 style="margin-top:18px">2-step sign-in</h3>
      <p class="note">${mfa ? 'On. Signing in on a new device needs your password and a 6-digit code from your authenticator app.' : 'Add a 6-digit code from an authenticator app (Google Authenticator, Microsoft Authenticator) to your password, so a stolen password is not enough.'}</p>
      <div class="flex">${mfa ? '<button type="button" class="ghost" id="mfaOff">Turn off 2-step sign-in</button>' : '<button type="button" id="mfaOn">Turn on 2-step sign-in</button>'}</div>
      <p class="note" id="secMsg" role="status"></p>`;
    delete el.dataset.busy;
    const say = (t) => { const m = el.querySelector('#secMsg'); if (m) m.textContent = t; };
    el.querySelector('#lkOn')?.addEventListener('click', () => setPin(bio));
    el.querySelector('#lkChange')?.addEventListener('click', () => setPin(bio));
    el.querySelector('#lkOff')?.addEventListener('click', async () => { if (await X.confirm('Turn off the app lock?', 'Roz will open without a PIN on this device.', 'Turn off')) { localStorage.removeItem(lockKey(S.uid)); rSecurity(); } });
    el.querySelector('#lkAfter')?.addEventListener('change', (e) => { const c = lockCfg(); c.after = +e.target.value; localStorage.setItem(lockKey(S.uid), JSON.stringify(c)); rSecurity(); });
    el.querySelector('#lkBio')?.addEventListener('change', async (e) => {
      const c = lockCfg();
      if (e.target.checked) { try { c.cred = await bioCreate(S.uid); } catch (_) { e.target.checked = false; say('Fingerprint or face could not be set up on this device.'); return; } }
      else delete c.cred;
      localStorage.setItem(lockKey(S.uid), JSON.stringify(c)); rSecurity();
    });
    el.querySelector('#mfaOn')?.addEventListener('click', mfaOn);
    el.querySelector('#mfaOff')?.addEventListener('click', async () => {
      if (!(await X.confirm('Turn off 2-step sign-in?', 'Your password alone will be enough to sign in.', 'Turn off'))) return;
      const { error } = await S.sb.auth.mfa.unenroll({ factorId: mfa.id });
      if (error) say(/aal2|assurance/i.test(error.message) ? 'Sign out and in again with your code first, then turn it off.' : error.message); else { R.toast('2-step sign-in is off'); rSecurity(); }
    });
  }
  function setPin(bio) {
    const m = X.modal(`<h3>Set a PIN</h3><p class="note">Use 4 or 6 digits. It is kept only on this device. If you forget it, sign in again with your password.</p>
      <form class="form" id="pinF"><label>New PIN<input id="pin1" type="password" inputmode="numeric" pattern="[0-9]{4}|[0-9]{6}" maxlength="6" autocomplete="off" required></label>
      <label>Type it again<input id="pin2" type="password" inputmode="numeric" maxlength="6" autocomplete="off" required></label>
      ${bio ? '<label class="toggle w"><input type="checkbox" id="pinBio" checked> Also unlock with fingerprint or face</label>' : ''}
      <div class="flex w"><button type="submit">Save PIN</button><button type="button" class="ghost" data-close>Cancel</button></div><p class="note w" id="pinMsg"></p></form>`);
    m.querySelector('#pinF').onsubmit = async (e) => {
      e.preventDefault(); const a = m.querySelector('#pin1').value, b = m.querySelector('#pin2').value;
      if (!/^(\d{4}|\d{6})$/.test(a)) { m.querySelector('#pinMsg').textContent = 'Use 4 or 6 digits.'; return; }
      if (a !== b) { m.querySelector('#pinMsg').textContent = 'The two PINs do not match.'; return; }
      const old = lockCfg() || {}, salt = b64(crypto.getRandomValues(new Uint8Array(16)));
      const c = { salt, hash: await pinHash(a, salt), len: a.length, after: old.after ?? 1, cred: old.cred };
      if (m.querySelector('#pinBio')?.checked && !c.cred) { try { c.cred = await bioCreate(S.uid); } catch (_) {} }
      if (m.querySelector('#pinBio') && !m.querySelector('#pinBio').checked) delete c.cred;
      localStorage.setItem(lockKey(S.uid), JSON.stringify(c)); m.close(); R.toast('App lock is on'); rSecurity();
    };
  }
  async function mfaOn() {
    try {
      const { data: list } = await S.sb.auth.mfa.listFactors();
      for (const f of (list?.all || []).filter((f) => f.status !== 'verified')) await S.sb.auth.mfa.unenroll({ factorId: f.id });
      const { data, error } = await S.sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Roz ' + R.today() });
      if (error) throw error;
      const qr = String(data.totp.qr_code || ''), src = qr.startsWith('data:') ? qr : 'data:image/svg+xml;utf8,' + encodeURIComponent(qr);
      const m = X.modal(`<h3>Turn on 2-step sign-in</h3>
        <ol class="note" style="padding-left:18px;margin:6px 0"><li>Install an authenticator app on your phone (Google Authenticator or Microsoft Authenticator).</li><li>In the app, tap <b>+</b> and scan this code. On the same phone, tap <b>Copy key</b> and paste it in the app instead.</li><li>Type the 6-digit code the app shows.</li></ol>
        <div style="display:grid;place-items:center;margin:8px 0"><img src="${esc(src)}" alt="QR code to scan" width="180" height="180" style="background:#fff;border-radius:12px;padding:8px"></div>
        <p class="note" style="text-align:center;word-break:break-all">Key: <code>${esc(data.totp.secret)}</code> <button type="button" class="ghost sm" id="mfaCopy">Copy key</button></p>
        <form class="form" id="mfaE"><label class="w">6-digit code<input id="mfaEC" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label>
        <div class="flex w"><button type="submit">Turn on</button><button type="button" class="ghost" data-close>Cancel</button></div><p class="note w" id="mfaEM" role="status"></p></form>`);
      m.querySelector('#mfaCopy').onclick = () => navigator.clipboard?.writeText(data.totp.secret).then(() => R.toast('Key copied'));
      m.querySelector('#mfaE').onsubmit = async (e) => {
        e.preventDefault();
        const { data: ch, error: e1 } = await S.sb.auth.mfa.challenge({ factorId: data.id });
        const { error: e2 } = e1 ? { error: e1 } : await S.sb.auth.mfa.verify({ factorId: data.id, challengeId: ch.id, code: m.querySelector('#mfaEC').value.trim() });
        if (e2) { m.querySelector('#mfaEM').textContent = 'That code did not work. Check the time on your phone is right and try the next code.'; return; }
        m.close(); R.toast('2-step sign-in is on'); rSecurity();
      };
    } catch (e) { console.error(e); R.toast('Could not turn on 2-step sign-in: ' + (e.message || 'try again')); }
  }

  X.add({
    render() { rBackup(); if (!document.getElementById('xSec')?.dataset.on) { X.pan('goals', 'xSec').dataset.on = 1; rSecurity(); } },
    leave() { document.getElementById('xSec')?.removeAttribute('data-on'); },
  });
})();
