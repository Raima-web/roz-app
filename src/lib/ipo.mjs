// Shared by /api/ipos and the background refresh: how old the IPO list may get, and how to tidy what the AI found.

export const FRESH_MS = 6 * 60 * 60 * 1000; // refresh the list at most every 6 hours
export const LOCK_MS = 15 * 60 * 1000; // a refresh that started less than 15 minutes ago is still running

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() && Number.isFinite(+v.replace(/[,₹%x\s]/g, "")) ? +v.replace(/[,₹%x\s]/g, "") : null);
const day = (v) => (typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v.trim()) ? v.trim() : "");
const str = (v, n = 200) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const url = (v) => {
  try { const u = new URL(String(v)); return u.protocol === "https:" ? u.href.slice(0, 400) : ""; } catch { return ""; }
};

// Pulls the JSON object out of the model's final text (it may sit in a ```json block).
export function pickJson(text) {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fence ? fence[1] : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  return JSON.parse(body);
}

// Keeps only well-formed IPO rows, with numbers as numbers and links as https.
export function cleanIpos(raw) {
  const list = Array.isArray(raw?.ipos) ? raw.ipos : [];
  const seen = new Set();
  const out = [];
  for (const r of list) {
    const name = str(r?.name, 120);
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    const status = ["upcoming", "open", "closed", "listed"].includes(r.status) ? r.status : "upcoming";
    const board = r.board === "sme" ? "sme" : "mainboard";
    const priceHigh = num(r.price_high);
    out.push({
      name, board, status,
      open: day(r.open_date), close: day(r.close_date), listing: day(r.listing_date),
      priceLow: num(r.price_low), priceHigh,
      lot: num(r.lot_size), sizeCr: num(r.issue_size_cr),
      gmp: num(r.gmp), gmpDate: day(r.gmp_date),
      subTotal: num(r.subscription_total), subQib: num(r.subscription_qib), subNii: num(r.subscription_nii), subRetail: num(r.subscription_retail),
      listPrice: num(r.listing_price),
      freshCr: num(r.fresh_issue_cr), ofsCr: num(r.offer_for_sale_cr), allot: day(r.allotment_date),
      pe: num(r.pe), peerPe: num(r.peer_pe), profit: ["rising", "falling", "loss", "mixed"].includes(r.profit_trend) ? r.profit_trend : "",
      use: str(r.use_of_money, 160), risks: (Array.isArray(r.risks) ? r.risks : []).map((x) => str(x, 160)).filter(Boolean).slice(0, 4),
      sector: str(r.sector, 60), about: str(r.about, 240),
      sources: (Array.isArray(r.sources) ? r.sources : []).map(url).filter(Boolean).slice(0, 4),
    });
    if (out.length >= 40) break;
  }
  return out;
}
