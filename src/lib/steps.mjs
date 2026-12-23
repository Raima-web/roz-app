// Reads the step counts a phone sends. Two senders are understood:
//  - Android, the free Life Dashboard app: { daily_totals: [{ date, steps }] }
//  - iPhone, the Shortcuts app: { steps: "2026-12-22T00:00:00+05:30 | 6007\n..." }, one line for each day
// Returns { days: { "YYYY-MM-DD": steps } }, { test: true } or { error }.
const MAX_STEPS = 200000, MAX_DAYS = 60;
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const p2 = (n) => String(n).padStart(2, "0");

export const todayIn = (tz = "Asia/Kolkata", at = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(at);
const shift = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

// The day as written by the phone. It is not converted, so it stays the phone's own local day.
function dayOf(s) {
  let y, m, d, x;
  if ((x = s.match(/(\d{4})-(\d{2})-(\d{2})/))) [, y, m, d] = x;
  else if ((x = s.match(/(\d{1,2})\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})/i))) { d = x[1]; m = MON[x[2].toLowerCase()]; y = x[3]; }
  else if ((x = s.match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/i))) { m = MON[x[1].toLowerCase()]; d = x[2]; y = x[3]; }
  if (!y || !m) return "";
  const out = `${y}-${p2(+m)}-${p2(+d)}`, t = Date.parse(out + "T00:00:00Z");
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === out ? out : "";
}
const countOf = (v) => {
  const x = String(v ?? "").replace(/[,\s\u00a0\u202f]/g, "").match(/^\d+(\.\d+)?/);
  return x ? Math.round(+x[0]) : NaN;
};

export function readSteps(b, today = todayIn()) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return { error: "Send the steps as JSON." };
  if (b.test === true) return { test: true };
  const days = {}, from = shift(today, -400), to = shift(today, 1);
  const add = (d, n) => { if (d >= from && d <= to && n > 0 && n <= MAX_STEPS) days[d] = n; };

  if (Array.isArray(b.daily_totals)) {
    for (const r of b.daily_totals) if (r && r.steps != null) add(dayOf(String(r.date || "")), countOf(r.steps));
  } else if (typeof b.steps === "string") {
    const lines = b.steps.split(/\r?\n/).map((l) => l.trim()).filter(Boolean), seen = new Set();
    for (const l of lines) {
      const i = l.lastIndexOf("|");
      const d = i < 0 ? "" : dayOf(l.slice(0, i)), n = i < 0 ? NaN : countOf(l.slice(i + 1));
      if (!d || !Number.isFinite(n)) return { error: "Each line must look like: Start Date | Value. Check the Text step in your shortcut." };
      // Several lines for one day are single readings, and iPhone and Watch readings overlap. Adding them would count twice.
      if (seen.has(d)) return { error: "Set Group By to Day in the Find Health Samples step of your shortcut." };
      seen.add(d); add(d, n);
    }
  }
  const newest = Object.keys(days).sort().slice(-MAX_DAYS);
  return { days: Object.fromEntries(newest.map((d) => [d, days[d]])) };
}
