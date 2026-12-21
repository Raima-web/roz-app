/* Roz add-ons, part 6: Admin tab extras. Is the AI switched on? Errors the app hit (item 19), and turning off a
   person's 2-step sign-in when they lose their phone. */
(function () {
  'use strict';
  const R = window.ROZ, X = window.ROZX;
  if (!R || !X) return;
  const { S, $, esc } = R;
  const adminApi = (body) => R.api('/api/admin', body);

  function rAi() {
    const el = X.pan('admin', 'xAi');
    const c = S.cfg || {};
    el.innerHTML = `<h2>AI features</h2>
      <p class="note">${c.ai ? `<b style="color:var(--ok)">On</b>, using ${esc(c.aiName || 'AI')}. Meal photos, Tell Roz what you ate, bank SMS, bill scans, the weekly coach, Ask Roz and the freelance finder all work.` : '<b style="color:var(--red)">Off.</b> Add a free Google Gemini key to switch on meal photos, the coach, Ask Roz and the freelance finder.'}</p>
      ${c.ai ? '' : `<ol class="note" style="padding-left:18px;margin:6px 0"><li>Open <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">aistudio.google.com/app/apikey</a> and sign in with a Google account.</li><li>Click <b>Create API key</b> and copy it. No card is needed.</li><li>In Cloudflare: <b>Workers &amp; Pages</b> &gt; <b>roz</b> &gt; <b>Settings</b> &gt; <b>Variables and Secrets</b> &gt; <b>Add</b>. Type <b>Secret</b>, name <code>GEMINI_API_KEY</code>, paste the key, then <b>Deploy</b>.</li><li>Reload Roz. This box turns green.</li></ol>`}
      <div class="flex"><button type="button" class="ghost sm" id="aiTest">Test the AI</button><span class="note" id="aiMsg"></span></div>`;
    $('#aiTest').onclick = async () => {
      $('#aiMsg').textContent = 'Asking…';
      try { const r = await R.ai('estimate', { text: '2 rotis and dal' }); $('#aiMsg').textContent = `Working: 2 rotis and dal ≈ ${Math.round(r.kcal)} kcal.`; }
      catch (e) { $('#aiMsg').textContent = 'Not working: ' + (e.message || 'no answer'); }
    };
  }
  async function rErrors() {
    const el = X.pan('admin', 'xErr');
    if (!el.dataset.on) {
      el.dataset.on = 1;
      el.innerHTML = `${X.h('Error alerts', '<button type="button" class="ghost sm" id="erRef">Refresh</button><button type="button" class="ghost sm" id="erClr">Clear</button>')}
        <p class="note" style="margin-top:4px">When Roz hits a problem on anyone's phone, it shows up here. With phone reminders on, superadmins also get a notification.</p><div id="erOut" class="rows"></div>`;
      $('#erRef').onclick = load; $('#erClr').onclick = async () => { if (await X.confirm('Clear all errors?', '', 'Clear')) { try { await adminApi({ action: 'clear_errors' }); load(); } catch (e) { R.toast(e.message); } } };
    }
    load();
    async function load() {
      $('#erOut').innerHTML = '<p class="note">Loading…</p>';
      try {
        const r = await adminApi({ action: 'errors' });
        $('#erOut').innerHTML = r.setup ? '<p class="note">Run <code>supabase/update-4-life.sql</code> in Supabase to turn this on.</p>' : r.errors.length ? r.errors.map((e) => `<div class="row"><div><b>${esc(e.message)}</b><small>${new Date(e.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })} · ${esc(e.who || 'someone')} · ${esc(e.place || '')} · ${esc(e.version || '')}</small>${e.stack ? `<details><summary class="note">Details</summary><pre class="xpre">${esc(e.stack)}\n${esc(e.agent || '')}</pre></details>` : ''}</div><span></span><span></span></div>`).join('') : '<p class="note">No errors. All good.</p>';
      } catch (e) { $('#erOut').innerHTML = `<p class="note">${esc(e.message || 'Could not load.')}</p>`; }
    }
  }
  function rMfa() {
    const el = X.pan('admin', 'xMfaR');
    if (el.dataset.on) return; el.dataset.on = 1;
    el.innerHTML = `<h2>Lost phone?</h2><p class="note">Turn off 2-step sign-in for someone who lost their authenticator app. They can sign in with just their password and turn it on again from Profile.</p>
      <div class="form"><label class="w">User<select id="mrUser"></select></label><div class="flex w"><button type="button" class="ghost" id="mrGo">Turn off their 2-step sign-in</button><span class="note" id="mrMsg"></span></div></div>`;
    const fill = () => { const src = $('#rUser'); if (src && src.options.length) $('#mrUser').innerHTML = src.innerHTML; };
    fill(); new MutationObserver(fill).observe($('#rUser'), { childList: true });
    $('#mrGo').onclick = async () => {
      const id = $('#mrUser').value; if (!id) return;
      if (!(await X.confirm('Turn off 2-step sign-in?', 'For ' + $('#mrUser').selectedOptions[0].textContent + '.', 'Turn off'))) return;
      try { const r = await adminApi({ action: 'mfa_reset', id }); $('#mrMsg').textContent = r.removed ? 'Done. They can sign in with their password now.' : 'They did not have 2-step sign-in on.'; }
      catch (e) { $('#mrMsg').textContent = e.message; }
    };
  }
  let shown = false;
  X.add({
    render() { if (S.prof.role !== 'superadmin' || S.view !== 'admin') { shown = false; return; } if (shown) return; shown = true; rAi(); rErrors(); rMfa(); },
    leave() { shown = false; },
  });
})();
