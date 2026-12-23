/* Roz add-ons: automatic steps. The phone sends its own step count to a private link; this card makes the link,
   shows how to set the phone up and when steps last arrived. The server side is src/api/steps.mjs. */
(function () {
  'use strict';
  const R = window.ROZ, X = window.ROZX;
  if (!R || !X) return;
  const { S, esc } = R;
  let st = null, link = '', busy = false, asked = 0, err = '';
  const APK = 'https://github.com/owen282000/life-dashboard-companion-app/releases/latest';
  const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent);

  async function call(action) {
    busy = true; draw();
    const uid = S.uid;
    try {
      const r = await R.api('/api/steps', { action });
      if (uid !== S.uid) return;
      st = { on: r.on, last: r.last }; err = '';
      if (action === 'create') link = r.link || '';
      if (action === 'remove') link = '';
    } catch (e) {
      if (uid !== S.uid) return;
      if (action === 'status') err = 'Could not check automatic steps. Reload Roz to try again.';
      else R.toast(e.message || 'That did not work. Try again.');
    } finally { busy = false; draw(); }
  }

  const when = (iso) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  function status() {
    const l = st.last;
    if (!l) return '<p class="note">The link is ready. Nothing has come from your phone yet.</p>';
    if (l.test) return `<p class="note">Test received ${esc(when(l.at))}. Your phone can reach Roz. Steps come with the next sync.</p>`;
    const old = Date.now() - Date.parse(l.at) > 36 * 3600e3;
    return `<p class="note">${old ? '<b>No steps for over a day.</b> ' : ''}Last from your phone: <b>${R.num(l.steps)}</b> steps for ${esc(R.nice(l.date))}, received ${esc(when(l.at))}.${old ? ' Open the setup steps to check your phone.' : ''}</p>`;
  }

  function draw() {
    const el = document.getElementById('xAutoSteps'); if (!el) return;
    if (!st) { el.innerHTML = err ? `<p class="note">${esc(err)}</p>` : ''; return; }
    const off = busy ? 'disabled' : '';
    el.innerHTML = `<div class="xas"><h3>Automatic steps</h3>${st.on ? status()
      + (link ? `<label class="xaslink">Your private step link<input readonly value="${esc(link)}"></label><p class="note">Copy it now. It is shown only once. Anyone with it can add steps to your Roz, but can't see anything.</p>` : '')
      + `<div class="flex">${link ? '<button type="button" data-as="copy">Copy link</button>' : ''}<button type="button" class="ghost" data-as="help">Phone setup steps</button><button type="button" class="ghost" data-as="new" ${off}>New link</button><button type="button" class="ghost" data-as="off" ${off}>Turn off</button></div>`
      : `<p class="note">Your phone can send its step count to Roz by itself. Setting it up takes a few minutes, once.</p><div class="flex"><button type="button" data-as="on" ${off}>Set up automatic steps</button></div>`}</div>`;
  }

  const ANDROID = `<ol class="xsteps">
    <li>On this phone, open <a href="${APK}" target="_blank" rel="noopener">the free Life Dashboard download page</a>. Under <b>Assets</b>, tap <b>app-release.apk</b>, open it, allow the install and tap <b>Install</b>.</li>
    <li>Open <b>Life Dashboard</b>, tap <b>Get started</b>, then <b>Skip setup</b>.</li>
    <li>On the <b>Health</b> tab, tap <b>Use your own server</b> (or <b>Add destination</b>). Paste your Roz link under <b>Webhook URL</b> and tap <b>Add webhook</b>. On the page that opens, tap <b>Send test</b>.</li>
    <li>Go back to <b>Health</b>, open <b>What to send</b>, tap <b>None</b>, then switch on only <b>Steps</b>.</li>
    <li>Tap <b>Grant</b>. Allow <b>Steps</b> and also <b>reading in the background</b>.</li>
    <li>Tap <b>Sync Now</b>. After that it sends about every hour.</li>
    <li>If it stops when the app is closed: phone <b>Settings &gt; Apps &gt; Life Dashboard &gt; Battery &gt; Unrestricted</b>.</li></ol>
    <p class="note">The app reads steps from Health Connect. Android 14 and newer can count steps there without another app. On Android 9 to 13, or if you see no steps, use an app that writes to it, such as Samsung Health: <b>Settings &gt; Health Connect</b>, and allow steps.</p>`;
  const IPHONE = `<ol class="xsteps">
    <li>Open Apple's <b>Shortcuts</b> app, tap <b>+</b>, and name the shortcut <b>Roz steps</b>.</li>
    <li>Add <b>Find Health Samples</b>. Set the type to <b>Steps</b>, <b>Start Date</b> is in the last <b>7 days</b>, and <b>Group By</b> to <b>Day</b>. Allow Health access when asked.</li>
    <li>Add <b>Repeat with Each</b>, using the health samples.</li>
    <li>Inside the repeat, add <b>Text</b>. Insert <b>Repeat Item</b>, tap it and choose <b>Start Date</b> with date format <b>ISO 8601</b>. Type <b>|</b> after it. Insert <b>Repeat Item</b> again and choose <b>Value</b>.</li>
    <li>Below <b>End Repeat</b>, add <b>Combine Text</b> with <b>Repeat Results</b>, separated by <b>New Lines</b>.</li>
    <li>Add <b>Get Contents of URL</b> and paste your Roz link. Set <b>Method</b> to <b>POST</b> and <b>Request Body</b> to <b>JSON</b>. Add a <b>Text</b> field with key <b>steps</b> and the <b>Combined Text</b> as its value.</li>
    <li>Tap the play button and allow what it asks. Roz should show your steps.</li>
    <li>In <b>Automation</b>, tap <b>+</b>, choose <b>App</b>, pick an app you open every day such as WhatsApp, <b>Is Opened</b>, <b>Run Immediately</b>, then <b>Roz steps</b>.</li></ol>
    <p class="note">Use an app as the trigger, not a time of day: an iPhone hides health data while it is locked. Each run sends the last 7 days, so a missed day fills itself in.</p>`;
  function help() {
    let v = isApple ? 'i' : 'a';
    const m = X.modal(`<h3>Set up your phone</h3><div class="seg" data-ph><button type="button" data-v="a">Android</button><button type="button" data-v="i">iPhone</button></div><div data-out></div><div class="flex" style="margin-top:14px">${link ? '<button type="button" data-cp>Copy my link</button>' : ''}<button type="button" class="ghost" data-close>Close</button></div>${link ? '' : '<p class="note">No link copied? Close this and tap <b>New link</b>. The old link then stops working.</p>'}`, { noFocus: true });
    const show = () => { m.querySelectorAll('[data-ph] button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); m.querySelector('[data-out]').innerHTML = v === 'a' ? ANDROID : IPHONE; };
    m.querySelector('[data-ph]').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { v = b.dataset.v; show(); } });
    m.querySelector('[data-cp]')?.addEventListener('click', copy);
    show();
  }
  async function copy() {
    try { await navigator.clipboard.writeText(link); R.toast('Link copied'); }
    catch (_) { document.querySelector('#xAutoSteps input')?.select(); R.toast('Press and hold the link to copy it'); }
  }

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('#xAutoSteps [data-as]'); if (!b || busy) return;
    const a = b.dataset.as;
    if (a === 'help') help();
    if (a === 'copy') copy();
    if (a === 'on') { await call('create'); if (link) help(); }
    if (a === 'new' && await X.confirm('Make a new step link?', 'The old link stops working, so you will need to paste the new one into your phone.', 'Make new link')) await call('create');
    if (a === 'off' && await X.confirm('Turn off automatic steps?', 'Your phone can no longer send steps. Steps already saved stay.', 'Turn off')) await call('remove');
  });

  X.add({
    render() { if (S.view === 'move' && !busy && Date.now() - asked > 60e3) { asked = Date.now(); call('status'); } },
    leave() { st = null; link = ''; err = ''; asked = 0; draw(); },
  });
})();
