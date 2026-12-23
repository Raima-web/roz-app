// Roz smoke test: opens the app in a headless browser with a pretend database and checks that every tab
// draws without errors, on a phone and a computer screen, in light and dark mode.
// Run: npm test   (needs Chrome or Chromium; set CHROME_PATH if it is not found)
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, mkdirSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUB = join(ROOT, 'public');
const SHOTS = process.env.SHOTS || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

const server = createServer(async (req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/api/config') return res.end(JSON.stringify({ url: 'https://fake.supabase.co', anonKey: 'fake', ai: false }));
  if (p === '/api/log') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"ok":true}'); }
  if (p.startsWith('/api/') || p.startsWith('/icons/')) { res.writeHead(404, { 'content-type': 'application/json' }); return res.end('{"error":"no"}'); }
  const f = join(PUB, p === '/' ? 'index.html' : p);
  if (!f.startsWith(PUB) || !existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' });
  res.end(await readFile(f));
});
await new Promise((r) => server.listen(0, r));
const base = 'http://127.0.0.1:' + server.address().port;

const exe = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const browser = await chromium.launch({ executablePath: exe });
const fake = await readFile(join(ROOT, 'tests', 'fake-supabase.js'), 'utf8');
const VIEWS = ['today', 'money', 'food', 'move', 'invest', 'loans', 'calendar', 'reports', 'goals', 'admin'];
let failures = 0;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

async function run(name, viewport, theme, steps) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('page error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|favicon|fonts\.g|ERR_/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/, (r) => r.fulfill({ contentType: 'text/javascript', body: fake }));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '' }));
  await page.addInitScript((t) => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); if (t) localStorage.setItem('roz-theme', t); } }, theme);
  await page.goto(base + '/#today');
  await page.waitForSelector('#nav:not([hidden])', { timeout: 15000 });
  if (steps) await steps(page);
  for (const v of VIEWS) {
    await page.evaluate((v) => { location.hash = v; }, v);
    await page.waitForTimeout(250);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 1) errs.push(`${v}: page is ${over}px wider than the screen`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `${name}-${v}.png`), fullPage: true });
  }
  if (errs.length) { failures += errs.length; console.log(`✗ ${name}\n  ` + errs.join('\n  ')); } else console.log(`✓ ${name}`);
  await ctx.close();
}

// Some entries so that every panel has something to draw.
async function addData(page) {
  await page.evaluate(async () => {
    const d = window.__fakeDb.db(), uid = window.__fakeDb.UID, t = new Date(), ds = (n) => { const x = new Date(t - n * 864e5); return x.toISOString().slice(0, 10); };
    d.transactions = [...Array(40)].map((_, i) => ({ id: 't' + i, user_id: uid, type: i % 9 ? 'exp' : 'inc', amount: i % 9 ? 150 + i * 37 : 60000, app: ['Swiggy', 'Blinkit', 'Amazon', 'Uber'][i % 4], category: ['food', 'grocery', 'shop', 'travel'][i % 4], mode: 'UPI', date: ds(i), note: i === 3 ? 'dinner #goa' : '', created_at: new Date().toISOString(), pot: 'spend', source_note: '' }));
    d.meals = [...Array(10)].map((_, i) => ({ id: 'm' + i, user_id: uid, date: ds(i), meal: 'lunch', name: 'Dal rice', kcal: 550, protein: 18, carbs: 80, fat: 12, range: '', source: 'manual', items: [], created_at: new Date().toISOString(), order_tx: '', order_amount: 0 }));
    d.steps = [...Array(10)].map((_, i) => ({ user_id: uid, date: ds(i), steps: 4000 + i * 700, water: 1500 }));
    d.investments = [{ id: 'i1', user_id: uid, kind: 'cash', name: 'Savings account', units: 0, invested: 150000, manual_value: 150000, created_at: new Date().toISOString() }, { id: 'i2', user_id: uid, kind: 'fd', name: 'SBI FD', units: 0, invested: 100000, manual_value: 104000, created_at: new Date().toISOString() }];
    d.loans = [{ id: 'l1', user_id: uid, kind: 'home', name: 'LIC home loan', lender: 'LIC HFL', principal: 3000000, rate: 8.5, tenure_months: 240, start_date: '2023-04-05', emi: 26035, due_day: 5, next_due: ds(-10), outstanding: 2700000, credit_limit: 0, min_due: 0, auto_emi: false, log_money: true, status: 'active', note: '' }];
    window.__fakeDb.save(d);
  });
  await page.reload();
  await page.waitForSelector('#nav:not([hidden])');
  await page.waitForTimeout(800);
}

const ONLY = process.env.ONLY || ''; // e.g. ONLY=personal runs just that part
if (!ONLY || ONLY === 'views') {
  await run('phone-light', { width: 360, height: 760 }, 'light', addData);
  await run('phone-dark', { width: 390, height: 800 }, 'dark', addData);
  await run('desktop-light', { width: 1280, height: 900 }, 'light', addData);
  await run('desktop-dark', { width: 1280, height: 900 }, 'dark', addData);
}
if ((!ONLY || ONLY === 'features') && existsSync(join(ROOT, 'tests', 'features.mjs'))) failures += await (await import('./features.mjs')).default({ browser, base, fake, SHOTS });
if ((!ONLY || ONLY === 'personal') && existsSync(join(ROOT, 'tests', 'personal.mjs'))) failures += await (await import('./personal.mjs')).default({ browser, base, fake, SHOTS });
if ((!ONLY || ONLY === 'plan') && existsSync(join(ROOT, 'tests', 'plan.mjs'))) failures += await (await import('./plan.mjs')).default({ browser, base, fake, SHOTS });
if ((!ONLY || ONLY === 'cardemi') && existsSync(join(ROOT, 'tests', 'cardemi.mjs'))) failures += await (await import('./cardemi.mjs')).default({ browser, base, fake, SHOTS });
if ((!ONLY || ONLY === 'steps') && existsSync(join(ROOT, 'tests', 'steps.mjs'))) failures += await (await import('./steps.mjs')).default({ browser, base, fake, SHOTS });

await browser.close();
server.close();
if (failures) { console.log(`\n${failures} problem(s) found.`); process.exit(1); }
console.log('\nAll checks passed.');
