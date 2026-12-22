// Runs from the 30-minute timer (Cloudflare Cron Trigger, up to 15 minutes): when the saved IPO list is older
// than 6 hours, Claude searches the web for Indian IPOs and their grey market premium (GMP), and the cleaned
// list is saved in the ipo_cache table.
import Anthropic from "@anthropic-ai/sdk";
import { adminClient } from "./supa.mjs";
import { FRESH_MS, LOCK_MS, cleanIpos, pickJson } from "./ipo.mjs";
import { hasClaude, hasGemini, searchJson } from "./llm.mjs";

const MODEL = "claude-opus-5-5";
let client;
const ai = () => (client ||= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 10 * 60 * 1000 }));

const istToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

function prompt(today) {
  return `Today is ${today} (India). Search the web and list Indian IPOs on NSE and BSE, both mainboard and SME:
- every IPO open for bidding today,
- every IPO opening in the next 30 days whose dates are announced,
- IPOs that have closed but not listed yet,
- IPOs that listed in the last 15 days.

For dates, price band, lot size, issue size and subscription numbers, prefer official or well-known sources (NSE, BSE, the company's RHP, chittorgarh.com, moneycontrol.com, economictimes.indiatimes.com).
For GMP (grey market premium, in rupees per share) use the latest value from IPO GMP sites such as investorgain.com or ipowatch.in. GMP is unofficial; give the number as reported and its date. Use null when you cannot find a number; never guess.
For each IPO that is open or upcoming, also find what it could mean for an investor: how much of the issue is fresh money for the company and how much is an offer for sale (existing owners selling), the price-to-earnings ratio at the upper price and the average of its listed peers, whether profit over the last 3 years is rising, falling, mixed or a loss, what the company will do with the money, and 2 or 3 specific risks from the RHP risk factors (for example one customer brings 60% of sales, high debt, a pending court case). Short plain sentences. Use null or an empty list when you cannot find it; never guess. Skip these extra fields for closed and listed IPOs.
Subscription numbers are "times subscribed" (for example 45.2 means 45.2x). Use the latest figures; null if bidding has not started.

Answer with only one JSON object in a \`\`\`json block, no other text, in this shape:
{"ipos":[{"name":"","board":"mainboard|sme","status":"upcoming|open|closed|listed","open_date":"YYYY-MM-DD","close_date":"YYYY-MM-DD","allotment_date":"YYYY-MM-DD or empty","listing_date":"YYYY-MM-DD or empty","price_low":0,"price_high":0,"lot_size":0,"issue_size_cr":0,"gmp":0,"gmp_date":"YYYY-MM-DD or empty","subscription_total":null,"subscription_qib":null,"subscription_nii":null,"subscription_retail":null,"listing_price":null,"fresh_issue_cr":null,"offer_for_sale_cr":null,"pe":null,"peer_pe":null,"profit_trend":"rising|falling|mixed|loss or empty","use_of_money":"","risks":["short risk"],"sector":"","about":"one short line on what the company does","sources":["https://..."]}],"note":"one line on anything missing"}`;
}

async function search(today) {
  const tools = [{ type: "web_search_20260318", name: "web_search", max_uses: 12 }];
  const messages = [{ role: "user", content: prompt(today) }];
  let container;
  for (let turn = 0; turn < 5; turn++) {
    const res = await ai().beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium" },
      tools,
      messages,
      ...(container ? { container } : {}),
    });
    if (res.container?.id) container = res.container.id;
    if (res.stop_reason === "refusal") throw new Error("The AI could not look up IPOs this time.");
    if (res.stop_reason === "pause_turn") { messages.push({ role: "assistant", content: res.content }); continue; }
    const text = res.content.filter((b) => b.type === "text").map((b) => b.text).join("\n");
    return pickJson(text);
  }
  throw new Error("The IPO search took too long.");
}

export async function refreshIposIfStale() {
  if (!hasGemini() && !hasClaude()) return "no AI key";
  const sb = adminClient();
  const { data: row, error } = await sb.from("ipo_cache").select("data, updated_at, refreshing_since").eq("id", 1).maybeSingle();
  if (error) return "ipo_cache table missing: " + error.message;
  const now = Date.now();
  if (row?.updated_at && now - Date.parse(row.updated_at) < FRESH_MS) return "fresh";
  if (row?.refreshing_since && now - Date.parse(row.refreshing_since) < LOCK_MS) return "busy";

  // Claim the refresh so two timers never run it together.
  const stamp = new Date(now).toISOString();
  let claimed;
  if (!row) {
    const ins = await sb.from("ipo_cache").insert({ id: 1, data: {}, refreshing_since: stamp }).select("id");
    claimed = !ins.error && ins.data?.length;
  } else {
    let q = sb.from("ipo_cache").update({ refreshing_since: stamp }).eq("id", 1);
    q = row.refreshing_since ? q.eq("refreshing_since", row.refreshing_since) : q.is("refreshing_since", null);
    const up = await q.select("id");
    claimed = !up.error && up.data?.length;
  }
  if (!claimed) return "busy";

  const old = row?.data || {};
  try {
    // Free first: Gemini with Google Search. Claude (deeper search) is used when Gemini fails or is not set up.
    let raw;
    try { raw = hasGemini() ? (await searchJson(prompt(istToday()))).data : await search(istToday()); }
    catch (e) { if (!hasClaude()) throw e; raw = await search(istToday()); }
    const ipos = cleanIpos(raw);
    if (!ipos.length && (old.ipos || []).length) throw new Error("The search came back empty.");
    await sb.from("ipo_cache").update({
      data: { ipos, note: String(raw?.note || "").slice(0, 300), lastError: "" },
      updated_at: new Date().toISOString(),
      refreshing_since: null,
    }).eq("id", 1);
    return "updated " + ipos.length;
  } catch (e) {
    console.error("IPO refresh failed:", e?.message || e);
    // Keep the old list; try again in about an hour (updated_at is moved to 5 hours ago).
    await sb.from("ipo_cache").update({
      data: { ...old, lastError: "The latest IPO update did not work; showing the last saved list." },
      updated_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
      refreshing_since: null,
    }).eq("id", 1);
    return "failed";
  }
}
