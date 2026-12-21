// Live prices for the Invest tab: NSE/BSE share prices (Yahoo Finance chart data, may be a few
// minutes behind the exchange) and mutual fund NAVs (mfapi.in, published once a day from AMFI).
// Only signed-in users can call it. No broker login or API key is needed or stored.
import { userClient, bearer, json } from "../lib/supa.mjs";

const UA = { "User-Agent": "Mozilla/5.0 (compatible; RozTracker/1.0)", Accept: "application/json" };
const cache = new Map(); // key -> { at, value }, kept while this function instance is warm
const STOCK_TTL = 60_000, FUND_TTL = 30 * 60_000;

async function getJson(url, ms = 8000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { headers: UA, signal: ctl.signal });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}

async function cached(key, ttl, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.value;
  const value = await fn();
  cache.set(key, { at: Date.now(), value });
  if (cache.size > 2000) cache.delete(cache.keys().next().value);
  return value;
}

// "RELIANCE" (NSE) or "RELIANCE.BO" (BSE)
const STOCK_RE = /^[A-Z0-9&\-]{1,20}(\.(NS|BO))?$/;
const FUND_RE = /^\d{3,7}$/;

async function stockPrice(sym) {
  const ysym = /\.(NS|BO)$/.test(sym) ? sym : sym + ".NS";
  return cached("s:" + ysym, STOCK_TTL, async () => {
    const d = await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ysym)}?range=1d&interval=1d`);
    const m = d?.chart?.result?.[0]?.meta;
    const price = Number(m?.regularMarketPrice);
    if (!m || !isFinite(price)) throw new Error("no price");
    const prev = Number(m.chartPreviousClose ?? m.previousClose);
    return { price, prev: isFinite(prev) ? prev : null, at: m.regularMarketTime ? new Date(m.regularMarketTime * 1000).toISOString() : null, name: m.longName || m.shortName || null };
  });
}

async function fundNav(code) {
  return cached("f:" + code, FUND_TTL, async () => {
    const d = await getJson(`https://api.mfapi.in/mf/${code}/latest`);
    const row = d?.data?.[0], nav = Number(row?.nav);
    if (!isFinite(nav)) throw new Error("no NAV");
    const [dd, mm, yy] = String(row.date || "").split("-");
    return { price: nav, prev: null, at: yy ? `${yy}-${mm}-${dd}` : null, name: d?.meta?.scheme_name || null };
  });
}

async function search(kind, q) {
  if (kind === "mf") {
    const d = await getJson(`https://api.mfapi.in/mf/search?q=${encodeURIComponent(q)}`);
    return (Array.isArray(d) ? d : []).slice(0, 10).map((x) => ({ symbol: String(x.schemeCode), name: String(x.schemeName || "") }));
  }
  const d = await getJson(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=10&newsCount=0`);
  return (d?.quotes || [])
    .filter((x) => /\.(NS|BO)$/.test(x.symbol || ""))
    .slice(0, 10)
    .map((x) => ({ symbol: x.symbol.endsWith(".NS") ? x.symbol.slice(0, -3) : x.symbol, name: x.longname || x.shortname || x.symbol, exchange: x.symbol.endsWith(".BO") ? "BSE" : "NSE" }));
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  const token = bearer(req);
  if (!token) return json({ error: "Please sign in." }, 401);
  const { data, error } = await userClient(token).auth.getUser(token);
  if (error || !data?.user) return json({ error: "Please sign in again." }, 401);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Bad request." }, 400); }

  if (body.action === "index") {
    // Nifty 50 closing values on the given dates (the first trading day on or after each), plus today's value.
    const dates = [...new Set((body.dates || []).map(String).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)))].sort().slice(0, 300);
    if (!dates.length) return json({ closes: {}, latest: null });
    try {
      const from = Math.floor(Date.parse(dates[0]) / 1000) - 7 * 86400;
      const d = await cached("nifty:" + dates[0], 30 * 60_000, () =>
        getJson(`https://query1.finance.yahoo.com/v8/finance/chart/%5ENSEI?period1=${from}&period2=${Math.floor(Date.now() / 1000)}&interval=1d`, 10000));
      const r = d?.chart?.result?.[0], ts = r?.timestamp || [], close = r?.indicators?.quote?.[0]?.close || [];
      const days = ts.map((t, i) => [new Date((t + 19800) * 1000).toISOString().slice(0, 10), close[i]]).filter(([, c]) => Number.isFinite(c) && c > 0);
      if (!days.length) throw new Error("no index data");
      const closes = {};
      for (const want of dates) { const hit = days.find(([day]) => day >= want) || days[days.length - 1]; closes[want] = hit[1]; }
      const latest = Number(r.meta?.regularMarketPrice) || days[days.length - 1][1];
      return json({ closes, latest });
    } catch (e) { console.error("index", e.message); return json({ error: "Nifty 50 data is not available right now." }, 502); }
  }

  if (body.action === "metals") {
    // India gold and silver rate per gram, worked out from world futures prices (Yahoo GC=F, SI=F) and USD/INR.
    // Adds import duty (15% on gold and silver since 13 May 2026; set METAL_DUTY to change it) and 3% GST.
    try {
      const v = await cached("metals", 30 * 60_000, async () => {
        const q = async (sym) => { const d = await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=1d`); const m = d?.chart?.result?.[0]?.meta; const p = Number(m?.regularMarketPrice); if (!isFinite(p) || p <= 0) throw new Error("no " + sym); return { p, t: m.regularMarketTime }; };
        const [g, s, fx] = await Promise.all([q("GC=F"), q("SI=F"), q("INR=X")]);
        const duty = Number(process.env.METAL_DUTY ?? 0.15), k = fx.p / 31.1035 * (1 + (isFinite(duty) ? duty : 0.15)) * 1.03;
        return { gold24: Math.round(g.p * k), silver: Math.round(s.p * k * 100) / 100, usdinr: fx.p, at: new Date((g.t || Date.now() / 1000) * 1000).toISOString() };
      });
      return json(v);
    } catch (e) { console.error("metals", e.message); return json({ error: "Gold and silver rates are not available right now." }, 502); }
  }

  if (body.action === "search") {
    const q = String(body.q || "").trim().slice(0, 60);
    if (q.length < 2) return json({ results: [] });
    try { return json({ results: await search(body.kind === "mf" ? "mf" : "stock", q) }); }
    catch (e) { console.error("search", e.message); return json({ error: "Search is not available right now. You can type the details yourself." }, 502); }
  }

  const stocks = [...new Set((body.stocks || []).map((s) => String(s).toUpperCase().trim()))].filter((s) => STOCK_RE.test(s)).slice(0, 50);
  const funds = [...new Set((body.funds || []).map((s) => String(s).trim()))].filter((s) => FUND_RE.test(s)).slice(0, 50);
  const out = { stocks: {}, funds: {}, failed: [] };
  await Promise.all([
    ...stocks.map((s) => stockPrice(s).then((v) => { out.stocks[s] = v; }, (e) => { console.warn(s, e.message); out.failed.push(s); })),
    ...funds.map((c) => fundNav(c).then((v) => { out.funds[c] = v; }, (e) => { console.warn(c, e.message); out.failed.push(c); })),
  ]);
  return json(out);
};

export const config = { path: "/api/prices" };
