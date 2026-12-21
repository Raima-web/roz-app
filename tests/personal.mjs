// Clicks through the personalisation features (update 5) with the pretend database. Called by smoke.mjs.
// Returns the number of problems.
import { join } from 'node:path';

export default async function ({ browser, base, fake, SHOTS }) {
  let fails = 0;
  for (const [name, vp, theme] of [['phone', { width: 390, height: 844 }, 'light'], ['desktop', { width: 1280, height: 900 }, 'dark']]) {
    const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block', colorScheme: theme });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push('page error: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|favicon|fonts\.g|ERR_/.test(m.text())) errs.push('console: ' + m.text()); });
    page.on('dialog', (d) => d.dismiss());
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/, (r) => r.fulfill({ contentType: 'text/javascript', body: fake }));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '' }));
    await page.route(/open-meteo\.com/, (r) => {
      const u = r.request().url();
      if (/geocoding/.test(u)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ results: [{ name: 'Pune', latitude: 18.52, longitude: 73.86 }] }) });
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ current: { temperature_2m: 31, weather_code: 0, apparent_temperature: 33 }, daily: { temperature_2m_max: [34], temperature_2m_min: [19], precipitation_probability_max: [5], uv_index_max: [8], weather_code: [0] } }) });
    });
    await page.route('**/api/config', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ url: 'https://fake.supabase.co', anonKey: 'x', ai: true, aiName: 'Google Gemini (free)' }) }));
    const aiCalls = [];
    await page.route('**/api/ai', async (r) => {
      const b = JSON.parse(r.request().postData() || '{}'); aiCalls.push(b);
      if (b.task === 'week_note') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ headline: 'A calm week ahead', points: ['Rent is due on the 1st', 'Walk 8,000 steps a day'] }) });
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ kcal: 420 }) });
    });
    await page.route('**/api/prices', (r) => { const b = JSON.parse(r.request().postData() || '{}'); r.fulfill({ contentType: 'application/json', body: JSON.stringify(b.action === 'metals' ? { gold24: 15400, silver: 210, at: new Date().toISOString() } : { stocks: {}, funds: {}, failed: [] }) }); });
    const ok = (cond, what) => { if (!cond) errs.push('failed: ' + what); };
    const items = () => page.evaluate(() => (window.__fakeDb.db().life_items || []));
    const goals = () => page.evaluate(() => (window.__fakeDb.db().profiles || [])[0]?.goals || {});
    const go = async (v) => { await page.evaluate((v) => { location.hash = v; }, v); await page.waitForTimeout(350); };
    const shot = async (sel, n) => { if (SHOTS) { const el = await page.$(sel); if (el) await el.screenshot({ path: join(SHOTS, `p-${name}-${n}.png`) }); } };
    const full = async (n) => { if (SHOTS) await page.screenshot({ path: join(SHOTS, `p-${name}-${n}.png`), fullPage: true }); };

    try {
      await page.goto(base + '/#goals');
      await page.waitForSelector('#nav:not([hidden])');
      await page.waitForSelector('#xAbout #meF');
      // About you
      await page.fill('#meF [name=nick]', 'Shyam'); await page.selectOption('#meF [name=payday]', '1'); await page.fill('#meF [name=city]', 'Pune');
      await page.fill('#meF [name=height]', '172'); await page.fill('#meF [name=birthYear]', '1992');
      await page.selectOption('#meF [name=sex]', 'm'); await page.selectOption('#meF [name=coach]', 'hinglish'); await page.selectOption('#meF [name=accent]', 'ocean');
      await page.click('#meF [type=submit]'); await page.waitForTimeout(700);
      const g = await goals();
      ok(g.me?.nick === 'Shyam' && g.me?.payday === 1 && g.me?.coach === 'hinglish', 'About you saves name, payday and coach');
      ok(await page.evaluate(() => document.documentElement.dataset.accent) === 'ocean', 'accent colour applies');
      await shot('#xAbout', 'about');
      // own category
      if (await page.$('#meCatF')) {
        await page.fill('#meCatF [name=emoji]', '🐶'); await page.fill('#meCatF [name=name]', 'Pet care'); await page.click('#meCatF [type=submit]'); await page.waitForTimeout(500);
      }
      // private trackers
      await page.check('#pvCycle'); await page.check('#pvMeds'); await page.waitForTimeout(500);

      // Today: greeting, cards
      await go('today'); await page.waitForTimeout(500);
      ok(/Shyam/.test(await page.locator('#hello').innerText()), 'greeting uses the name');
      ok(await page.locator('#xHelloSub').count() === 1, 'greeting shows money left today');
      // to-do
      await page.fill('#tdF [name=t]', 'Pay electricity bill'); await page.click('#tdF [type=submit]'); await page.waitForTimeout(400);
      await page.click('#tdList input[type=checkbox]'); await page.waitForTimeout(400);
      ok((await items()).some((x) => x.kind === 'todo' && x.data.done), 'to-do saves and ticks');
      // challenge
      if (await page.$('#xChallenge [data-ch="no_app"]')) {
        await page.click('#xChallenge [data-ch="no_app"]'); await page.fill('.xmodal [name=a]', 'Zomato'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(500);
        ok((await items()).some((x) => x.kind === 'challenge' && x.data.app === 'Zomato'), 'no-app challenge starts with the typed app');
      } else ok(false, 'challenge card shows');
      // medicines
      await page.click('#mdManage'); await page.click('#mdNew');
      await page.fill('.xmodal [name=name]', 'Vitamin D'); await page.fill('.xmodal [name=times]', '8, 21:00'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(500);
      const med = (await items()).find((x) => x.kind === 'med');
      ok(med && med.data.times.join() === '08:00,21:00', 'medicine times are cleaned to 08:00 and 21:00');
      await page.click('#xMeds input[type=checkbox] >> nth=0'); await page.waitForTimeout(500);
      ok(Object.values((await items()).find((x) => x.kind === 'med')?.data.taken || {}).flat().length === 1, 'ticking a medicine saves it as taken');
      // check-in gratitude
      await page.fill('#ciGrat', 'Chai with Mom'); await page.waitForTimeout(1500);
      ok((await items()).some((x) => x.kind === 'day' && x.data.grat === 'Chai with Mom'), 'gratitude line saves');
      // week note
      if (await page.$('#wnGo')) { await page.click('#wnGo'); await page.waitForTimeout(600); ok(/calm week/i.test(await page.locator('#xWeekNote').innerText()), 'week note shows'); ok(aiCalls.some((c) => c.task === 'week_note' && c.style === 'hinglish' && /Shyam/.test(c.about || '')), 'AI gets the coach style and About you'); }
      // customise layout: hide the to-do card
      await page.click('#xCustom'); await page.waitForTimeout(300);
      await shot('.xmodal', 'customise');
      await page.keyboard.press('Escape');
      await full('today');

      // Money: needs/want, afford, family, earn more position
      await go('money'); await page.waitForTimeout(400);
      ok(await page.evaluate(() => document.getElementById('planPan')?.nextElementSibling?.id === 'xEarn'), 'Earn more sits right under the month plan');
      ok(await page.evaluate(() => [...document.querySelectorAll('#tCat option')].some((o) => /Pet care/.test(o.textContent))), 'own category shows in the spend form');
      await page.fill('#tAmt', '250'); await page.fill('#tApp', 'Swiggy');
      if (await page.$('#xNWseg')) await page.click('#xNWseg [data-v="want"]');
      await page.click('#txForm [type=submit]'); await page.waitForTimeout(600);
      const tx = (await page.evaluate(() => window.__fakeDb.db().transactions || [])).find((t) => t.app === 'Swiggy');
      ok(tx && tx.extra && tx.extra.nw === 'want', 'spend saves need or want');
      await page.fill('#afF [name=p]', '30000'); await page.click('#afF [type=submit]'); await page.waitForTimeout(300);
      ok((await page.locator('#afOut').innerText()).trim().length > 10, 'can I afford it answers');
      await page.click('#xFamily [data-fm=add]'); await page.fill('.xmodal [name=name]', 'Aarav'); await page.fill('.xmodal [name=pocket]', '1000'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(500);
      await page.click('#xFamily [data-fm=give]'); await page.fill('.xmodal [name=amt]', '200'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(600);
      ok((await items()).some((x) => x.kind === 'pocket' && x.data.amt === 200), 'pocket money saves');
      ok((await page.evaluate(() => window.__fakeDb.db().transactions || [])).some((t) => t.category === 'family' && +t.amount === 200), 'pocket money also adds a Family spend');
      await full('money');

      // Food: my foods and fasting
      await go('food');
      await page.click('#fdAdd'); await page.fill('.xmodal [name=name]', 'Aloo paratha (home)'); await page.fill('.xmodal [name=kcal]', '290'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(400);
      await page.click('#fdOut .xtplb'); await page.fill('.xmodal [name=q]', '2'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(600);
      const meals = await page.evaluate(() => window.__fakeDb.db().meals || []);
      ok(meals.some((m) => /paratha/i.test(m.name) && +m.kcal === 580), 'my food logs 2 × 290 = 580 kcal');
      await page.click('#xFast [data-fa=start]'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(500);
      ok(await page.locator('#fastClock').count() === 1, 'fast timer shows');
      await shot('#xFast', 'fast');
      await page.click('#xFast [data-fa=end]'); await page.waitForTimeout(500);
      ok((await items()).some((x) => x.kind === 'fast' && x.data.end), 'fast ends');

      // Move: cycle
      await go('move');
      await page.click('#xCycle [data-cy=log]'); await page.fill('.xmodal [name=d]', new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10)); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(500);
      ok(/Next period/.test(await page.locator('#xCycle').innerText()), 'cycle tracker estimates the next date');

      // Invest: metals
      await go('invest'); await page.waitForTimeout(600);
      ok(/15,400/.test(await page.locator('#xMetals').innerText()), 'gold rate shows');

      // Reports: patterns, timeline
      await go('reports'); await page.waitForTimeout(500);
      ok(await page.locator('#xTimeline').count() === 1, 'life timeline shows');
    } catch (e) { errs.push('crashed: ' + e.message.split('\n')[0]); }
    console.log((errs.length ? '✗ ' : '✓ ') + 'personal-' + name + (errs.length ? '\n  ' + errs.join('\n  ') : ''));
    fails += errs.length ? 1 : 0;
    await ctx.close();
  }
  return fails;
}
