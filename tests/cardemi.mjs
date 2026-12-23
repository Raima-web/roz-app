// EMIs on a credit card (update 8): adds a card, adds two EMIs on it, checks totals, calendar, payday plan and the
// auto count on the due date, then deletes the card. Called by smoke.mjs. Returns the number of problems.
import { join } from 'node:path';

const iso = (n) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() + n * 864e5));

export default async function ({ browser, base, fake, SHOTS }) {
  let fails = 0;
  const one = async (name, vp) => {
    const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block', timezoneId: 'Asia/Kolkata' });
    const page = await ctx.newPage(), errs = [], ok = (c, w) => { if (!c) errs.push('failed: ' + w); };
    page.setDefaultTimeout(8000);
    page.on('pageerror', (e) => errs.push('page error: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|favicon|fonts\.g|ERR_/.test(m.text())) errs.push('console: ' + m.text()); });
    page.on('dialog', (d) => { errs.push('unexpected dialog'); d.dismiss(); });
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/, (r) => r.fulfill({ contentType: 'text/javascript', body: fake }));
    await page.route(/fonts\.(googleapis|gstatic)\.com|open-meteo/, (r) => r.fulfill({ body: '' }));
    const db = () => page.evaluate(() => window.__fakeDb.db());
    const go = async (v) => { await page.evaluate((v) => { location.hash = v; }, v); await page.waitForTimeout(400); };
    const txt = (s) => page.locator(s).innerText();
    const wide = async (w) => { const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) errs.push(`${w}: page is ${o}px wider than the screen`); };
    try {
      await page.goto(base + '/#today'); await page.waitForSelector('#nav:not([hidden])');
      await page.evaluate((due) => { const d = window.__fakeDb.db(), uid = window.__fakeDb.UID;
        d.loans = [{ id: 'c1', user_id: uid, kind: 'card', name: 'HDFC card', lender: 'HDFC Bank', principal: 0, rate: 42, tenure_months: null, start_date: null, emi: 0, due_day: +due.slice(8), next_due: due, outstanding: 20000, credit_limit: 200000, min_due: 1000, auto_emi: false, log_money: false, status: 'active', note: '' }];
        d.loan_payments = []; window.__fakeDb.save(d); }, iso(5));
      await page.reload(); await page.waitForSelector('#nav:not([hidden])'); await go('loans');
      ok(/EMIs on this card/.test(await txt('#lnList')), 'card shows its EMI box');
      // a no-cost EMI: 60,000 over 12, 3 paid
      await page.click('[data-cenew="c1"]');
      await page.fill('#ceForm [name=what]', 'iPhone'); await page.fill('#ceForm [name=amt]', '60000'); await page.fill('#ceForm [name=n]', '12'); await page.fill('#ceForm [name=rate]', '0'); await page.fill('#ceForm [name=paid]', '3');
      ok(/5,000 a month · 9 left · still to repay ₹45,000/.test(await txt('#ceOut')), 'no-cost EMI preview: ' + await txt('#ceOut'));
      if (SHOTS) await page.locator('#ceBox > div').screenshot({ path: join(SHOTS, `ce-${name}-modal.png`) });
      await page.click('#ceGo'); await page.waitForTimeout(300);
      // a 15% EMI: 30,000 over 6, none paid
      await page.click('[data-cenew="c1"]');
      await page.fill('#ceForm [name=what]', 'Fridge'); await page.fill('#ceForm [name=amt]', '30000'); await page.fill('#ceForm [name=n]', '6'); await page.fill('#ceForm [name=rate]', '15');
      await page.click('#ceGo'); await page.waitForTimeout(300);
      let L = (await db()).loans; const ip = L.find((l) => l.name === 'iPhone'), fr = L.find((l) => l.name === 'Fridge');
      ok(ip && ip.kind === 'card_emi' && ip.card_id === 'c1' && ip.outstanding === 45000 && ip.emi === 5000 && ip.auto_emi && !ip.log_money && ip.next_due === iso(5), 'iPhone saved as card EMI on the card bill date');
      ok(fr && Math.abs(fr.emi - 5221.5) < 1 && fr.outstanding === 30000, 'Fridge EMI worked out at 15%: ' + (fr && fr.emi));
      const list = await txt('#lnList');
      ok(/iPhone/.test(list) && /9 of 12 left/.test(list) && /no-cost/.test(list) && /6 of 6 left/.test(list), 'EMIs listed in the card');
      ok(/EMIs hold ₹75,000/.test(list) && /Using 48%/.test(list), 'limit use counts the EMIs');
      ok(!(await page.locator('.pan.ln.card_emi').count()), 'card EMIs are not separate loan cards');
      const tot = await txt('#lnTot'); ok(/95,000/.test(tot) && /10,22[12]/.test(tot) && /2 card EMIs/.test(tot), 'totals include card EMIs: ' + tot.replace(/\s+/g, ' '));
      await wide('loans ' + name);
      if (SHOTS) await page.locator('.pan.ln.card').screenshot({ path: join(SHOTS, `ce-${name}-card.png`) });
      // edit keeps it on the card
      await page.click('[data-ceedit="' + ip.id + '"]'); ok((await page.inputValue('#ceForm [name=paid]')) === '3', 'edit shows EMIs already paid');
      await page.fill('#ceForm [name=bal]', '40000'); await page.click('#ceGo'); await page.waitForTimeout(300);
      ok((await db()).loans.find((l) => l.id === ip.id).outstanding === 40000, 'edit saves the amount left');
      // calendar: the EMI on this bill is not counted twice; later ones are
      const ev = await page.evaluate(() => ROZX.events(ROZ.today(), ROZX.addMonths(ROZ.today(), 2)).filter((e) => /iPhone|Fridge|HDFC card/.test(e.name || e.text || e.t || JSON.stringify(e))));
      const at = (d) => ev.filter((e) => e.d === d && /iPhone/.test(JSON.stringify(e))).length;
      const cardEv = ev.find((e) => e.d === iso(5) && /HDFC card/.test(JSON.stringify(e)) && !/iPhone|Fridge/.test(JSON.stringify(e)));
      ok(at(iso(5)) === 1 && ev.some((e) => /iPhone/.test(JSON.stringify(e)) && e.d > iso(5)), 'calendar shows the card EMI on this bill and the next ones');
      ok(cardEv && Math.abs(cardEv.amt - (20000 - 5000 - 5221.5)) < 2, 'calendar card bill leaves out the EMI part: ' + (cardEv && cardEv.amt));
      ok(/spends ₹9,779 \+ EMIs ₹10,222|spends ₹9,778 \+ EMIs ₹10,222|spends ₹9,779 \+ EMIs ₹10,221/.test(await txt('#lnList')), 'card shows spends and EMIs in the bill');
      // a bill typed as the total outstanding (with the full EMI amounts) gets a warning
      await page.evaluate(() => { const x = window.__fakeDb.db(); x.loans.find((l) => l.id === 'c1').outstanding = 95000; window.__fakeDb.save(x); });
      await page.reload(); await page.waitForSelector('#nav:not([hidden])'); await go('loans');
      ok(/looks like it includes the full EMI amounts/.test(await txt('#lnList')), 'warns when the bill holds the full EMI amounts');
      await page.click('.alert [data-m="statement"]'); await page.fill('#lpAmt', '20000'); await page.click('#lpGo'); await page.waitForTimeout(300);
      ok((await db()).loans.find((l) => l.id === 'c1').outstanding === 20000 && !/looks like it includes/.test(await txt('#lnList')), 'fixing the bill clears the warning');
      // auto count on the due date: move the date back and reload
      await page.evaluate((d) => { const x = window.__fakeDb.db(); x.loans.filter((l) => l.kind === 'card_emi').forEach((l) => { l.next_due = d; }); window.__fakeDb.save(x); }, iso(-1));
      await page.reload(); await page.waitForSelector('#nav:not([hidden])'); await go('loans'); await page.waitForTimeout(800);
      L = (await db()).loans; const ip2 = L.find((l) => l.name === 'iPhone');
      ok(ip2.outstanding === 35000 && ip2.next_due > iso(0) && !((await db()).transactions || []).some((t) => t.app === 'iPhone'), 'one EMI counted on the due date, not added to Money');
      // deleting the card removes its EMIs
      await page.click('.pan.ln.card [data-ldel="c1"]'); await page.click('#askChoices [data-i="0"]'); await page.waitForTimeout(400);
      ok(!(await txt('#lnList')).includes('iPhone'), 'deleting the card hides its EMIs');
    } catch (e) { errs.push('stopped: ' + e.message.split('\n')[0]); }
    if (errs.length) { fails += errs.length; console.log(`✗ card-emi-${name}\n  ` + errs.join('\n  ')); } else console.log(`✓ card-emi-${name}`);
    await ctx.close();
  };
  await Promise.all([one('phone', { width: 360, height: 760 }), one('desktop', { width: 1280, height: 900 })]);
  return fails;
}
