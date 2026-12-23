// Automatic steps: runs the real server code (worker and supabase-js) against a small pretend Supabase, then clicks
// through the card on Move. Called by smoke.mjs. Returns the number of problems.
import { createServer } from 'node:http';
import { join } from 'node:path';
import { readSteps, todayIn } from '../src/lib/steps.mjs';
import worker from '../src/worker.mjs';

const UID = '00000000-0000-4000-8000-000000000001', OTHER = '00000000-0000-4000-8000-000000000002';
const day = (n) => new Date(Date.parse(todayIn() + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

export default async function ({ browser, base, fake, SHOTS }) {
  const errs = [], ok = (c, w) => { if (!c) errs.push('failed: ' + w); };

  /* reading what phones send */
  const T = '2026-12-22', read = (b) => readSteps(b, T);
  ok(read({ steps: '2026-12-21T00:00:00+05:30|6,007\n2026-12-22T00:00:00+05:30 | 1204.4 count' }).days['2026-12-21'] === 6007, 'iPhone lines');
  ok(read({ steps: '2026-12-22T00:30:00+05:30 | 50' }).days['2026-12-22'] === 50, "keeps the phone's own day just after midnight");
  ok(read({ steps: '22 Dec 2026 at 12:00 AM | 900' }).days[T] === 900 && read({ steps: 'Dec 22, 2026 at 12:00 AM | 900' }).days[T] === 900, 'plain dates');
  ok(/Group By/.test(read({ steps: '2026-12-22T01:00:00Z|5\n2026-12-22T02:00:00Z|6' }).error), 'ungrouped samples are refused, not added twice');
  ok(/Start Date/.test(read({ steps: '6007' }).error), 'a line without a date is refused');
  ok(!Object.keys(read({ daily_totals: [{ date: '2026-02-31', steps: 5 }, { date: '2027-03-01', steps: 5 }, { date: T, steps: 9e9 }, { date: T, steps: -4 }, null] }).days).length, 'bad days and counts are ignored');
  ok(read(null).error && read([]).error, 'not an object');

  /* a pretend Supabase */
  const users = { [UID]: { id: UID, aud: 'authenticated', email: 'a@example.com', app_metadata: { provider: 'email' } }, [OTHER]: { id: OTHER, aud: 'authenticated', email: 'b@example.com', app_metadata: {} } };
  let rows = [{ user_id: UID, date: day(-1), steps: 7000, water: 1500 }, { user_id: OTHER, date: day(-1), steps: 1 }];
  const sb = createServer(async (req, res) => {
    let t = ''; for await (const c of req) t += c;
    const u = new URL(req.url, 'http://x'), b = t ? JSON.parse(t) : null;
    const out = (v, s = 200) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(v)); };
    if (u.pathname === '/auth/v1/user') return req.headers.authorization === 'Bearer t' ? out(users[UID]) : out({ msg: 'bad token' }, 401);
    const id = u.pathname.match(/^\/auth\/v1\/admin\/users\/(.+)$/)?.[1];
    if (id) {
      if (!users[id]) return out({ msg: 'User not found' }, 404);
      if (req.method === 'PUT') { const m = users[id].app_metadata; for (const [k, v] of Object.entries(b.app_metadata || {})) if (v === null) delete m[k]; else m[k] = v; }
      return out(users[id]);
    }
    if (u.pathname === '/rest/v1/steps') {
      if (req.method === 'GET') { const who = u.searchParams.get('user_id').slice(3), ds = u.searchParams.get('date'); return out(rows.filter((r) => r.user_id === who && ds.includes(r.date))); }
      for (const r of b) { const i = rows.findIndex((x) => x.user_id === r.user_id && x.date === r.date); if (i < 0) rows.push(r); else rows[i] = { ...rows[i], ...r }; }
      res.writeHead(201); return res.end();
    }
    out({ message: 'no' }, 404);
  });
  await new Promise((r) => sb.listen(0, r));
  const env = { SUPABASE_URL: 'http://127.0.0.1:' + sb.address().port, SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test', SUPABASE_ANON_KEY: 'sb_publishable_test' };
  const call = async (url, body, headers = {}) => { const r = await worker.fetch(new Request(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }), env); return { status: r.status, ...(await r.json()) }; };
  const site = 'https://roz.example', app = (action) => call(site + '/api/steps', { action }, { authorization: 'Bearer t' });
  const row = (n, u = UID) => rows.find((r) => r.user_id === u && r.date === day(n));

  try {
    ok((await call(site + '/api/steps', { action: 'create' })).status === 401, 'making a link needs a sign-in');
    ok((await app('status')).on === false, 'off at first');
    const { link } = await app('create');
    ok(link?.startsWith(site + '/api/steps/') && !JSON.stringify(users).includes(link.split('/').pop()), 'link made, and the key itself is not stored');
    ok(users[UID].app_metadata.provider === 'email', 'other login settings are kept');
    ok((await call(link, { source: 'health_connect', test: true })).status === 200 && (await app('status')).last.test, 'test ping');
    const android = await call(link, { source: 'health_connect', daily_totals: [{ date: day(-1), steps: 6500 }, { date: day(0), steps: 8421, distance_meters: 1 }], steps: [{ count: 99999, start_time: 'x' }] });
    ok(android.status === 200 && row(0)?.steps === 8421, 'Android day total saved, raw records not added');
    ok(row(-1).steps === 7000 && row(-1).water === 1500, 'a lower number does not replace a higher one');
    await call(link, { steps: `${day(-1)}T00:00:00+05:30 | 9,100\n${day(0)}T00:00:00+05:30 | 8600` });
    ok(row(-1).steps === 9100 && row(-1).water === 1500 && row(0).steps === 8600, 'iPhone days saved, water kept');
    ok(row(-1, OTHER).steps === 1, "other people's steps are untouched");
    ok((await app('status')).last.steps === 8600, 'status shows the last steps');
    ok((await call(link, { source: 'health_connect', deleted: [] })).status === 200, 'messages without steps are accepted');
    ok((await call(link, 'nope')).status === 400, 'broken JSON');
    ok((await call(link.slice(0, -1) + (link.endsWith('A') ? 'B' : 'A'), { daily_totals: [] })).status === 401, 'wrong key');
    ok((await call(link.replace(/0001(?=[A-Za-z0-9_-]{32}$)/, '0002'), { daily_totals: [] })).status === 401, "the key does not work for someone else's login");
    ok((await call(site + '/api/steps/x', {})).status === 401, 'rubbish key');
    const second = (await app('create')).link;
    ok((await call(link, { daily_totals: [] })).status === 401 && (await call(second, { daily_totals: [] })).status === 200, 'a new link replaces the old one');
    users[UID].banned_until = '2999-01-01T00:00:00Z';
    ok((await call(second, { daily_totals: [] })).status === 401, 'a disabled login cannot send steps');
    delete users[UID].banned_until;
    await app('remove');
    ok((await call(second, { daily_totals: [] })).status === 401 && !(await app('status')).on, 'turned off');

    /* the card on Move, talking to the same server code */
    for (const [name, vp, theme] of [['phone', { width: 360, height: 760 }, 'light'], ['desktop', { width: 1280, height: 900 }, 'dark']]) {
      await app('remove');
      const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block', colorScheme: theme, timezoneId: 'Asia/Kolkata' });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      page.on('pageerror', (e) => errs.push(name + ' page error: ' + e.message));
      await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/, (r) => r.fulfill({ contentType: 'text/javascript', body: fake }));
      await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '' }));
      await page.route('**/api/steps', async (r) => { const { status, ...j } = await call(site + '/api/steps', r.request().postData(), { authorization: r.request().headers().authorization }); await r.fulfill({ status, json: j }); });
      await page.goto(base + '/#move'); await page.waitForSelector('#nav:not([hidden])');
      const fits = async (w) => ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, name + ' fits: ' + w);
      const shot = async (sel, n) => { if (SHOTS) await page.locator(sel).first().screenshot({ path: join(SHOTS, `steps-${name}-${n}.png`) }); };
      await page.click('[data-as=on]'); await page.waitForSelector('.xmodal .xsteps');
      ok(/Life Dashboard/.test(await page.locator('.xmodal').innerText()), name + ' Android steps show'); await shot('.xmodal > div', 'android');
      await page.click('.xmodal [data-v=i]'); ok(/Find Health Samples/.test(await page.locator('.xmodal').innerText()), name + ' iPhone steps show'); await fits('setup'); await shot('.xmodal > div', 'iphone');
      await page.click('.xmodal [data-close]');
      const shown = await page.inputValue('#xAutoSteps input'); await fits('card'); await shot('#xAutoSteps', 'link');
      ok((await call(shown, { daily_totals: [{ date: day(0), steps: 9000 }] })).status === 200, name + ' the link on screen works');
      await page.reload(); await page.waitForSelector('[data-as=help]');
      const t = await page.locator('#xAutoSteps').innerText();
      ok(/9,000 steps/.test(t) && !(await page.$('#xAutoSteps input')), name + ' shows the last steps, link hidden after reload'); await shot('#xAutoSteps', 'on');
      await page.click('[data-as=off]'); await page.click('.xmodal [data-y]'); await page.waitForSelector('[data-as=on]');
      await ctx.close();
    }
  } catch (e) { errs.push('crashed: ' + (e.stack || e).split('\n').slice(0, 3).join(' ')); }
  sb.close();
  console.log((errs.length ? '✗ ' : '✓ ') + 'automatic-steps' + (errs.length ? '\n  ' + errs.join('\n  ') : ''));
  return errs.length;
}
