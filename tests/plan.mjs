// Clicks through the money plan, investing guide, IPO and calendar features (update 6) with the pretend database.
// Called by smoke.mjs. Returns the number of problems.
import { join } from 'node:path';
import { todoOn } from '../src/lib/reminders.mjs';
import { cleanIpos } from '../src/lib/ipo.mjs';

const iso = (n) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() + n * 864e5));
const IPOS = cleanIpos({ ipos: [
  { name: 'Asha Foods Ltd', board: 'mainboard', status: 'open', open_date: iso(-1), close_date: iso(1), allotment_date: iso(2), listing_date: iso(5), price_low: 95, price_high: 100, lot_size: 50, issue_size_cr: 1200, gmp: 22, subscription_total: 14, subscription_qib: 9, fresh_issue_cr: 1000, offer_for_sale_cr: 200, pe: 20, peer_pe: 24, profit_trend: 'rising', sector: 'FMCG', about: 'Packaged snacks', risks: ['Two buyers bring 40% of sales'], sources: ['https://example.com/a'] },
  { name: 'Tiny Tools <b>', board: 'sme', status: 'upcoming', open_date: iso(6), close_date: iso(8), price_low: 100, price_high: 105, lot_size: 1200, issue_size_cr: 30, profit_trend: 'loss', fresh_issue_cr: 2, offer_for_sale_cr: 28, sector: 'Capital goods', risks: ['Lawsuit <img src=x onerror=alert(1)>'] },
  { name: 'Old Listed', board: 'mainboard', status: 'listed', open_date: iso(-20), close_date: iso(-17), listing_date: iso(-12), price_high: 200, lot_size: 70, gmp: 40, listing_price: 260, subscription_total: 40, subscription_qib: 50 },
] });

export default async function ({ browser, base, fake, SHOTS }) {
  let fails = 0;
  const pure = [], check = (c, w) => { if (!c) pure.push('failed: ' + w); };
  const td = (o) => ({ done: false, ...o });
  check(todoOn(td({ due: '2026-12-22' }), '2026-12-22') && !todoOn(td({ due: '2026-12-22' }), '2026-12-23'), 'one-time to-do reminds only on its day');
  check(todoOn(td({ due: '2027-01-31', every: 'month' }), '2027-02-28') && !todoOn(td({ due: '2027-01-31', every: 'month' }), '2027-03-28'), 'the 31st moves to the last day of February');
  check(todoOn(td({ due: '2026-12-22', every: 'week' }), '2027-01-05') && !todoOn(td({ due: '2026-12-22', every: 'week' }), '2027-01-04'), 'weekly to-do');
  check(!todoOn(td({ due: '2026-12-22', remind: false }), '2026-12-22'), 'no reminder when it is off');
  check(IPOS[0].freshCr === 1000 && IPOS[0].risks.length === 1 && IPOS[0].allot === iso(2), 'IPO list keeps risks, fresh issue and allotment date');
  if (pure.length) { fails += pure.length; console.log('✗ plan-rules\n  ' + pure.join('\n  ')); } else console.log('✓ plan-rules');

  const one = async (name, vp, theme) => {
    const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block', colorScheme: theme, timezoneId: 'Asia/Kolkata' });
    const page = await ctx.newPage(), errs = [];
    page.setDefaultTimeout(8000);
    page.on('pageerror', (e) => errs.push('page error: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|favicon|fonts\.g|ERR_/.test(m.text())) errs.push('console: ' + m.text()); });
    page.on('dialog', (d) => { errs.push('unexpected dialog'); d.dismiss(); });
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/, (r) => r.fulfill({ contentType: 'text/javascript', body: fake }));
    await page.route(/fonts\.(googleapis|gstatic)\.com|open-meteo/, (r) => r.fulfill({ body: '' }));
    await page.route('**/api/ipos', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ipos: IPOS, updatedAt: new Date().toISOString(), note: '' }) }));
    await page.route('**/api/prices', (r) => { const b = JSON.parse(r.request().postData() || '{}'); r.fulfill({ contentType: 'application/json', body: JSON.stringify(b.action === 'search' ? { results: [{ symbol: 'TITAN', name: 'Titan Company', exchange: 'NSE' }] } : { stocks: { INFY: { price: 1500, prev: 1490 }, TITAN: { price: 3000, prev: 2990 } }, funds: {}, failed: [] }) }); });
    const ok = (c, w) => { if (!c) errs.push('failed: ' + w); };
    const items = (k) => page.evaluate((k) => (window.__fakeDb.db().life_items || []).filter((i) => i.kind === k), k);
    const goals = () => page.evaluate(() => window.__fakeDb.db().profiles[0].goals || {});
    const go = async (v) => { await page.evaluate((v) => { location.hash = v; }, v); await page.waitForTimeout(400); };
    const txt = (s) => page.locator(s).innerText();
    const wide = async (w) => { const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) errs.push(`${w}: page is ${o}px wider than the screen`); };
    const shot = async (n, sel) => { if (SHOTS) await (sel ? page.locator(sel) : page).screenshot({ path: join(SHOTS, `q-${name}-${n}.png`), ...(sel ? {} : { fullPage: true }) }); };
    try {
      await page.goto(base + '/#today'); await page.waitForSelector('#nav:not([hidden])');
      // An account with nothing in it first: every new card must explain itself.
      for (const v of ['money', 'invest', 'loans', 'calendar']) { await go(v); await wide('empty ' + v); }
      await page.evaluate(({ d0, d3, d9 }) => {
        const d = window.__fakeDb.db(), uid = window.__fakeDb.UID, now = new Date().toISOString(), ago = (n) => new Date(Date.now() - n * 864e5 + 198e5).toISOString().slice(0, 10);
        d.profiles[0].goals = { me: { nick: 'Shyam', payday: 1 } };
        d.month_plans = [{ user_id: uid, month: d0.slice(0, 7), income: 100000, save_goal: 20000, spend_budget: 80000, extra: 0, extra_note: '', carry: 0 }];
        d.transactions = [...Array(60)].map((_, i) => ({ id: 't' + i, user_id: uid, type: 'exp', amount: i % 2 ? 300 : 700, app: i % 2 ? 'Swiggy' : 'DMart', category: i % 2 ? 'food' : 'grocery', mode: 'UPI', date: ago(i), note: '', created_at: now, pot: 'spend', source_note: '' }));
        d.recurring = [{ id: 'r1', user_id: uid, name: 'Rent', amount: 15000, type: 'exp', category: 'bills', every: 'month', next_due: d3, auto_log: false, remind: true, active: true }];
        d.loans = [{ id: 'l1', user_id: uid, kind: 'home', name: 'LIC home loan', lender: 'LIC HFL', principal: 2000000, rate: 8.5, tenure_months: 240, start_date: '2023-04-05', emi: 17356, due_day: +d3.slice(8), next_due: d3, outstanding: 1800000, credit_limit: 0, min_due: 0, auto_emi: false, log_money: true, status: 'active', note: '' },
          { id: 'l2', user_id: uid, kind: 'card', name: 'HDFC card', lender: 'HDFC', principal: 0, rate: 42, tenure_months: null, start_date: null, emi: 0, due_day: 5, next_due: d9, outstanding: 4000, credit_limit: 100000, min_due: 200, auto_emi: false, log_money: false, status: 'active', note: '' }];
        const inv = (o) => ({ user_id: uid, units: 0, symbol: '', created_at: now, flows: [], ...o });
        d.investments = [inv({ id: 'i1', kind: 'cash', name: 'Savings', invested: 200000, manual_value: 200000 }), inv({ id: 'i2', kind: 'stock', name: 'Infosys', symbol: 'INFY', units: 40, invested: 50000, last_price: 1500, sector: 'IT' }), inv({ id: 'i3', kind: 'mf', name: 'Nifty index fund', invested: 30000, manual_value: 33000, sip_amount: 2000, sip_day: 5, sip_next: d9, sector: 'Index fund' }), inv({ id: 'i4', kind: 'fd', name: 'SBI FD', invested: 20000, manual_value: 21000 })];
        window.__fakeDb.save(d);
      }, { d0: iso(0), d3: iso(3), d9: iso(9) });
      await page.reload(); await page.waitForSelector('#nav:not([hidden])'); await page.waitForTimeout(700);

      // Money
      await go('money'); await page.waitForTimeout(400);
      const s = await page.evaluate(() => { const s = ROZX.safe(), d = window.__fakeDb.db(), t = ROZ.today(), ym = t.slice(0, 7), end = ROZ.lastDay(ym), sum = (a) => a.reduce((x, y) => x + y, 0); const left = +end.slice(8) - +t.slice(8), bill = d.recurring[0].next_due <= end ? 15000 : 0, emi = d.loans[0].next_due <= end ? 17356 : 0, sip = d.investments[2].sip_next <= end ? 2000 : 0; const tx = d.transactions, first = tx.map((x) => x.date).sort()[0], from = ROZX.addMonths(ym + '-01', -2), used = tx.filter((x) => x.date >= from), f = used.map((x) => x.date).sort()[0], days = Math.round((Date.parse(t) - Date.parse(f)) / 864e5) + 1; const per = sum(used.map((x) => x.amount)) / days; const spent = sum(tx.filter((x) => x.date.startsWith(ym)).map((x) => x.amount)); return { s, want: 100000 - spent - bill - emi - sip - 4000 - per * left - 5000 }; });
      ok(s.s.ok && Math.abs(s.s.free - s.want) < 2, `safe to invest adds up (${Math.round(s.s.free)} vs ${Math.round(s.want)})`);
      ok(Math.abs(s.s.ef + s.s.debt + s.s.invest - Math.max(0, s.s.free)) < 1, 'spare money is fully shared out');
      const p = await page.evaluate(() => ROZX.payPlan());
      ok(p.ok && Math.abs(p.bills + p.emis + p.yearly + p.needs + p.fun + p.ef + p.debt + p.invest - 100000) < 2, 'payday plan adds up to the salary');
      await page.click('#xPay [data-pp=bills]'); await page.waitForTimeout(400); ok(Object.values((await goals()).payplan.done)[0].includes('bills'), 'payday tick saves');
      await page.click('#ppSet'); await page.fill('.xmodal [name=salary]', '120000'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(400); ok(/1,20,000/.test(await txt('#xPay')), 'salary change shows');
      await page.click('#ppUse'); await page.click('.xmodal [data-y]'); await page.waitForTimeout(600); ok((await page.evaluate(() => window.__fakeDb.db().month_plans[0].income)) === 120000, 'payday plan becomes the month plan');
      await shot('pay', '#xPay'); await shot('safe', '#xSafe'); await wide('money');

      // Loan or invest
      await go('loans');
      const lv = await page.evaluate(() => { const f = (ret, tax) => ROZX.loanVsInvest({ bal: 1800000, rate: 8.5, emi: 17356, once: 100000, ret }); return { lo: f(6).diff, hi: f(13).diff, saved: f(6).saved, m: f(6).months, fm: f(6).fastMonths }; });
      ok(lv.lo < 0 && lv.hi > 0 && lv.saved > 100000 && lv.fm < lv.m, 'loan or invest: low growth favours the loan, high growth favours investing');
      ok(/Pay the card first/.test(await txt('#lvOut')), 'card loan says pay the card first');
      await page.selectOption('#lvF [name=loan]', 'l1'); await page.fill('#lvF [name=once]', '100000'); await page.waitForTimeout(200); ok(/Interest you avoid/.test(await txt('#lvOut')), 'home loan comparison shows');
      await shot('lvi', '#xLvi'); await wide('loans');

      // Invest: quiz, guide, nudges
      await go('invest'); await page.waitForTimeout(500);
      await page.click('#gdQuiz'); for (const [k, v] of [['goal', 'grow'], ['years', '12'], ['drop', '2'], ['job', '1'], ['exp', '1'], ['dep', '1']]) await page.check(`.xmodal [name=${k}][value="${v}"]`);
      await page.click('.xmodal [type=submit]'); await page.waitForTimeout(500);
      const type = (await goals()).inv?.type; ok(type === 'balanced' || type === 'growth', 'quiz gives a profile: ' + type);
      ok(await page.evaluate(() => ROZX.scoreProfile({ goal: 'grow', years: '1', drop: '3', job: '2', exp: '2', dep: '2' }) === 'cautious' && ROZX.scoreProfile({ goal: 'grow', years: '12', drop: '3', job: '2', exp: '2', dep: '2' }) === 'growth'), 'short time frame keeps the profile cautious');
      await page.fill('#gdAmt', '10000'); const parts = await page.evaluate(() => ROZX.splitNew(10000)); ok(Math.abs(parts.reduce((a, [, v]) => a + v, 0) - 10000) < 1 && !parts.some(([k]) => k === 'stock'), 'new money goes to what is under target, not to shares');
      ok(/Infosys is \d+% of your investments/.test(await txt('#xNudge')) && /IT shares are/.test(await txt('#xNudge')), 'nudges flag a big share and sector');
      await page.click('.xwhere >> nth=0'); await page.waitForTimeout(100); await shot('guide', '#xGuide'); await shot('nudge', '#xNudge');
      // Watchlist and journal
      await page.click('#wtNew'); await page.fill('.xmodal [name=name]', 'Titan'); await page.waitForTimeout(600); await page.click('#wtRes button'); await page.fill('.xmodal [name=target]', '3100'); await page.fill('.xmodal [name=why]', 'Strong brand'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(800);
      ok(/at your price/.test(await txt('#xWatch')), 'watchlist shows when the price is reached');
      await page.click('#xWatch [data-w=buy]'); await page.fill('.xmodal [name=price]', '2900'); await page.fill('.xmodal [name=qty]', '2'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(400);
      await shot('watch', '#xWatch');
      await page.click('#xWatch [data-w=rev]'); await page.fill('.xmodal [name=lesson]', 'Patience'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(400); ok(/right 1 of 1/.test(await txt('#xWatch')), 'journal counts right answers');
      // IPOs
      ok(/Asha Foods/.test(await txt('#xIpoUp')) && /Tiny Tools/.test(await txt('#xIpoUp')) && !/Old Listed/.test(await txt('#xIpoUp')), 'upcoming card lists open and upcoming IPOs only');
      const fit = await page.evaluate(() => { const [a, b] = ROZ.S.ipo.ipos; return { a: ROZX.ipoRisk(a).n, b: ROZX.ipoRisk(b).n, af: ROZX.ipoFit(a).v, bf: ROZX.ipoFit(b).v, bm: ROZX.ipoMin(b) }; });
      ok(fit.a <= 3 && fit.af === 'maybe' && fit.b === 5 && fit.bf === 'no' && fit.bm === 252000, 'risk and smallest amount: ' + JSON.stringify(fit));
      await page.click('.xipo >> nth=1'); ok(/Lawsuit <img/.test(await txt('.xmodal')), 'risks show as plain text'); await page.click('.xmodal [data-close]');
      await page.click('.xipo >> nth=0'); await page.waitForTimeout(100); await shot('ipo-detail', '.xmodal > div'); await page.click('.xmodal [data-a=applied]'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(500);
      const ip = (await items('ipo'))[0]; ok(ip && ip.data.status === 'applied' && ip.data.amt === 5000 && ip.data.pass.gmp === true, 'application saves with blocked money'); ok(await page.evaluate(() => ROZX.safe().lines.some(([k, v]) => /IPO/.test(k) && v === -5000)), 'blocked money lowers safe to invest');
      await page.click('#xIpoTrack [data-it=allotted]'); await page.fill('.xmodal [name=got]', '50'); await page.fill('.xmodal [name=listPrice]', '130'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(400); ok(/1,500/.test(await txt('#xIpoTrack')) && /\+30\.0%/.test(await txt('#xIpoTrack')), 'listing gain is worked out');
      ok(await page.evaluate(() => { const X = ROZX, k = X.items; X.items = [...k, ...[1, 2, 3].map((i) => ({ id: 'a' + i, kind: 'ipo', name: 'A' + i, price: 100, listPrice: 120, pass: { gmp: true } })), ...[1, 2, 3].map((i) => ({ id: 'b' + i, kind: 'ipo', name: 'B' + i, price: 100, listPrice: 90, pass: { gmp: false } }))]; const r = X.ipoLearn().rules.find((x) => x.name === 'GMP rule'); X.items = k; return r && r.y > 20 && r.n === -10; }), 'rules are compared once there are 3 on each side');
      await shot('ipo-up', '#xIpoUp'); await shot('ipo-track', '#xIpoTrack'); await wide('invest'); await shot('invest');
      await page.click('#xIpoTrack [data-it=hold]'); await page.waitForTimeout(300); ok((await page.inputValue('#iName')) === 'Asha Foods Ltd' && (await page.inputValue('#iUnits')) === '50', 'allotted shares prefill the holdings form');

      // Calendar
      await go('calendar');
      const ev = await page.evaluate(() => ROZX.events(ROZ.today(), ROZ.addDays(ROZ.today(), 70)).map((e) => [e.d, e.g, e.title, e.amt || 0]));
      const has = (t, n) => ev.filter((e) => e[2] === t).length >= n;
      ok(has('Rent', 2) && has('LIC home loan', 2) && has('HDFC card', 1) && has('Nifty index fund', 2) && has('Salary day', 2) && has('Asha Foods Ltd lists', 1) && has('Tiny Tools <b> IPO closes', 1), 'calendar has bills, EMIs, card, SIP, salary and IPO dates');
      await page.click('#clAdd'); await page.fill('.xmodal [name=text]', 'Pay school fees'); await page.fill('.xmodal [name=time]', '09:30'); await page.selectOption('.xmodal [name=every]', 'month'); await page.click('.xmodal [type=submit]'); await page.waitForTimeout(400);
      ok(/Pay school fees/.test(await txt('#clDay')) && /9:30 AM/.test(await txt('#clDay')), 'to-do with a time shows on its day'); await shot('calendar'); await wide('calendar');
      await page.click('#clDay [data-tdone]'); await page.waitForTimeout(500); const t1 = (await items('todo'))[0]; ok(t1.data.due === await page.evaluate(() => ROZX.addMonths(ROZ.today(), 1)) && t1.date === t1.data.due && !t1.data.done, 'ticking a monthly to-do moves it to next month');
      const cal = await page.evaluate(() => ROZX.icsText([{ d: '2027-01-05', g: 'todo', title: 'Fees, school; ' + 'लंबा '.repeat(20), time: '09:30' }, { d: '2027-01-31', g: 'out', title: 'EMI', amt: 100 }]));
      ok(/DTSTART:20270105T040000Z/.test(cal) && /DTEND;VALUE=DATE:20270201/.test(cal) && /Fees\\, school\\;/.test(cal) && cal.split('\r\n').every((l) => Buffer.byteLength(l) <= 75), 'calendar file is valid');
      await page.click('#clNext'); await page.waitForTimeout(100); await page.click('#clF [data-g=out]'); await page.waitForTimeout(100); ok(!/Rent/.test(await txt('#clG')), 'filter hides bills');
      ok(await page.evaluate(() => { const d = (due, every, a, b) => { const k = ROZX.items; ROZX.items = [{ id: 'z', kind: 'todo', text: 'z', done: false, due, every }]; const r = ROZX.events(a, b).filter((e) => e.id === 'z').map((e) => e.d).join(); ROZX.items = k; return r; }; return d('2027-01-31', 'month', '2027-01-01', '2027-04-30') === '2027-01-31,2027-02-28,2027-03-31,2027-04-30'; }), 'monthly on the 31st stays at month end');
      await go('today'); ok(/Rent/.test(await txt('#xWeek')) && /ready for what is due/.test(await txt('#xWeek')), 'Today shows the next 7 days'); await shot('week', '#xWeek'); await wide('today');
    } catch (e) { errs.push('stopped: ' + e.message.split('\n').slice(0, 3).join(' ')); }
    await ctx.close();
    if (errs.length) console.log(`✗ plan-${name}\n  ` + errs.join('\n  ')); else console.log(`✓ plan-${name}`);
    return errs.length;
  };
  const r = await Promise.all([one('phone', { width: 390, height: 844 }, 'light'), one('desktop', { width: 1280, height: 900 }, 'dark')]);
  return fails + r.reduce((a, b) => a + b, 0);
}
