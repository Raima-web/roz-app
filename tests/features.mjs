// Clicks through the add-on features with the pretend database and checks that each one saves what it should.
// Called by smoke.mjs. Returns the number of problems.
import { join } from 'node:path';

export default async function ({ browser, base, fake, SHOTS }) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', acceptDownloads: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('page error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|favicon|fonts\.g|ERR_/.test(m.text())) errs.push('console: ' + m.text()); });
  page.on('dialog', (d) => d.dismiss());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/, (r) => r.fulfill({ contentType: 'text/javascript', body: fake }));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '' }));
  await page.route('**/api/config', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ url: 'https://fake.supabase.co', anonKey: 'x', ai: true, aiName: 'Google Gemini (free)' }) }));
  await page.route('**/api/ai', async (r) => {
    const b = JSON.parse(r.request().postData() || '{}');
    if (b.task === 'gigs') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ mode: 'search', by: 'Google Gemini with Google Search (test)', sources: [{ title: 'Upwork', url: 'https://www.upwork.com' }], tips: ['Make a portfolio of 3 Excel dashboards'], note: '', gigs: [
      { title: 'Excel dashboard for a small shop', platform: 'Upwork', url: 'https://www.upwork.com/jobs/1', kind: 'project', pay_low: 4000, pay_high: 9000, pay_per: 'project', hours_week: 6, fit: 86, why: 'Uses your Excel and Tally skills', first_step: 'Send a short proposal with one sample', posted: '2 days ago' },
      { title: 'GST filing help for freelancers', platform: 'Truelancer', url: 'javascript:alert(1)', kind: 'gig', pay_low: 800, pay_high: 1500, pay_per: 'task', hours_week: 3, fit: 72, why: 'Matches GST', first_step: 'Make a profile', posted: '' }] }) });
    return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ kcal: 420 }) });
  });
  const ok = (cond, what) => { if (!cond) errs.push('failed: ' + what); };
  const items = () => page.evaluate(() => (window.__fakeDb.db().life_items || []));
  const go = async (v) => { await page.evaluate((v) => { location.hash = v; }, v); await page.waitForTimeout(300); };
  const shot = async (sel, name) => { if (SHOTS) { const el = await page.$(sel); if (el) await el.screenshot({ path: join(SHOTS, 'f-' + name + '.png') }); } };

  await page.goto(base + '/#today');
  await page.waitForSelector('#nav:not([hidden])');
  await page.waitForSelector('#xCheck');

  // check-in: mood, habits, sleep
  await page.click('#ciMood button[data-v="4"]'); await page.waitForTimeout(200);
  await page.click('#ciHabEdit'); await page.click('#heSug button >> nth=0'); await page.click('#heSug button >> nth=1'); await page.click('#heSave'); await page.waitForTimeout(200);
  await page.click('#ciHab button >> nth=0'); await page.fill('#ciSleep', '6.5'); await page.waitForTimeout(1200);
  let it = await items(); const day = it.find((x) => x.kind === 'day');
  ok(day && day.data.mood === 4 && day.data.sleep === 6.5 && Object.keys(day.data.hab || {}).length === 1, 'daily check-in saves mood, sleep and a habit');
  await shot('#xCheck', 'checkin');

  // money: split
  await go('money');
  await page.click('#spNew'); await page.fill('.xmodal [name=title]', 'Dinner'); await page.fill('.xmodal [name=total]', '1200'); await page.fill('.xmodal [name=people]', 'Rahul, Priya');
  await page.click('.xmodal [type=submit]'); await page.waitForTimeout(400);
  ok(await page.locator('#spBal').innerText().then((t) => /Rahul/.test(t) && /400/.test(t)), 'split shows Rahul owes ₹400');
  const txs = await page.evaluate(() => window.__fakeDb.db().transactions || []);
  ok(txs.some((t) => t.app === 'Dinner' && +t.amount === 400), 'split adds my ₹400 share to Money');
  await page.click('#spBal [data-settle="Rahul"]'); await page.click('.xmodal [data-y]'); await page.waitForTimeout(400);
  ok(!(await page.locator('#spBal').innerText()).includes('Rahul'), 'settle up clears Rahul');
  await shot('#xSplit', 'split');
  // trip
  await page.click('#trNew'); await page.fill('.xmodal [name=name]', 'Goa'); await page.fill('.xmodal [name=budget]', '20000'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(300);
  ok((await page.locator('#trOut').innerText()).includes('Goa'), 'trip saved');
  // sinking fund
  await page.click('#sfNew'); await page.fill('.xmodal [name=name]', 'Car insurance'); await page.fill('.xmodal [name=target]', '12000'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(300);
  await page.click('#sfOut [data-act=add]'); await page.fill('.xmodal [name=v]', '2000'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(300);
  it = await items(); ok(it.find((x) => x.kind === 'fund')?.data.saved === 2000, 'sinking fund adds money');
  await shot('#xFunds', 'funds');
  // receipt (no photo)
  await page.click('#rcNew'); await page.fill('.xmodal [name=title]', 'Fridge'); await page.selectOption('.xmodal [name=wm]', '12'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(300);
  it = await items(); ok(it.find((x) => x.kind === 'receipt')?.data.wUntil, 'receipt with warranty end date');
  // gigs
  await page.fill('#gfF [name=work]', 'Accountant'); await page.fill('#gfF [name=skills]', 'Excel, Tally, GST');
  await page.click('#gfGo'); await page.waitForSelector('.xgigs .xcard');
  const hrefs = await page.$$eval('.xgigs a', (as) => as.map((a) => a.href));
  ok(hrefs.every((h) => h.startsWith('https://')), 'gig links are only https');
  await page.click('[data-gsave="0"]'); await page.waitForTimeout(300);
  await page.selectOption('select[data-gstat]', 'won'); await page.waitForTimeout(300);
  await page.click('[data-gearn]'); await page.fill('.xmodal [name=amt]', '5000'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(400);
  const tx2 = await page.evaluate(() => window.__fakeDb.db().transactions || []);
  ok(tx2.some((t) => t.category === 'freelance' && +t.amount === 5000), 'gig earnings go into Money as freelance income');
  await shot('#xEarn', 'gigs');

  // invest: insurance, emergency fund, tax
  await go('invest');
  await page.click('#inNew'); await page.fill('.xmodal [name=name]', 'Family health'); await page.fill('.xmodal [name=premium]', '18000'); await page.fill('.xmodal [name=cover]', '500000'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(300);
  await page.click('#inOut [data-act=paid]'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(400);
  it = await items(); ok((it.find((x) => x.kind === 'policy')?.data.paid || []).length === 1, 'insurance premium marked paid');
  await page.fill('[data-tax=salary]', '1800000'); await page.waitForTimeout(1200);
  const taxTxt = await page.locator('#txOut').innerText();
  ok(/New regime/.test(taxTxt) && /regime looks better/.test(taxTxt), 'tax planner compares regimes');
  const t = await page.evaluate(() => [window.ROZX.taxNew(1200000), window.ROZX.taxNew(1725000), window.ROZX.taxOld(500000), window.ROZX.taxOld(1000000)]);
  ok(t[0] === 0 && t[1] === 150800 && t[2] === 0 && t[3] === 117000, 'tax slabs: ' + t.join(','));
  await shot('#xTax', 'tax'); await shot('#xEf', 'ef'); await shot('#xIns', 'ins');

  // move: body
  await go('move'); await page.fill('#bdF [name=w]', '72.5'); await page.click('#bdF [type=submit]'); await page.waitForTimeout(400);
  it = await items(); ok(it.some((x) => x.kind === 'day' && x.data.w === 72.5), 'weight saved');
  // food: meal template
  await go('food'); await page.click('#tpSave'); await page.fill('.xmodal [name=name]', 'Poha'); await page.fill('.xmodal [name=kcal]', '320'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(300);
  await page.click('.xtplb'); await page.waitForTimeout(400);
  const meals = await page.evaluate(() => window.__fakeDb.db().meals || []);
  ok(meals.some((m) => m.name === 'Poha' && m.kcal === 320), 'meal template adds a meal');

  // profile: backup, PIN, 2-step, Hindi, dark
  await go('goals');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bkGo')]);
  const p = await dl.path(); const bk = JSON.parse(await (await import('node:fs/promises')).readFile(p, 'utf8'));
  ok(bk.app === 'roz' && bk.tables.transactions.length > 0 && bk.tables.life_items.length > 4, 'backup has every table');
  // restore into an empty database
  await page.evaluate(() => { const d = window.__fakeDb.db(); d.transactions = []; d.life_items = []; window.__fakeDb.save(d); });
  await page.setInputFiles('#bkFile', p); await page.click('.xmodal [data-y]'); await page.waitForTimeout(1500);
  const after = await page.evaluate(() => window.__fakeDb.db());
  ok(after.transactions.length === bk.tables.transactions.length && after.life_items.length === bk.tables.life_items.length, 'restore puts everything back');
  await page.waitForSelector('#nav:not([hidden])'); await go('goals'); await page.waitForSelector('#xSec button');
  await page.click('#lkOn'); await page.fill('.xmodal #pin1', '2468'); await page.fill('.xmodal #pin2', '2468'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(300);
  await page.click('#mfaOn'); await page.waitForSelector('.xmodal #mfaEC'); await page.fill('.xmodal #mfaEC', '123456'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(400);
  ok((await page.locator('#xSec').innerText()).includes('On. Signing in'), '2-step sign-in turned on');
  await shot('#xSec', 'security');
  // reload: 2-step code first (fresh session = aal1), then the PIN
  await page.evaluate(() => sessionStorage.removeItem('fake-aal'));
  await page.reload();
  await page.waitForSelector('.xmodal #mfaC'); await page.fill('.xmodal #mfaC', '123456'); await page.click('.xmodal [type=submit]');
  await page.waitForSelector('.xlock'); await shot('.xlock', 'lock');
  for (const k of '1111') await page.click(`.xpad [data-k="${k}"]`);
  await page.waitForTimeout(900);
  ok(/Wrong PIN/.test(await page.locator('#lkMsg').innerText()), 'wrong PIN is refused');
  for (const k of '2468') await page.click(`.xpad [data-k="${k}"]`);
  await page.waitForSelector('.xlock', { state: 'detached' }); await page.waitForSelector('#nav:not([hidden])');
  ok(true, 'unlocked');
  await go('goals');
  await page.click('[data-set=lang] [data-v=hi]'); await page.waitForTimeout(300);
  ok((await page.locator('nav').innerText()).includes('आज'), 'Hindi changes the tabs');
  await page.click('[data-set=theme] [data-v=dark]');
  ok(await page.evaluate(() => document.documentElement.dataset.theme === 'dark'), 'dark mode switches on');
  await go('today'); await page.waitForTimeout(300); if (SHOTS) await page.screenshot({ path: join(SHOTS, 'f-hindi-dark.png') });
  // admin panels draw
  await go('admin'); await page.waitForTimeout(400);
  ok(await page.$('#xAi') && await page.$('#xErr') && await page.$('#xMfaR'), 'admin panels show');

  await ctx.close();
  if (errs.length) console.log('✗ features\n  ' + errs.join('\n  ')); else console.log('✓ features');
  return errs.length;
}
