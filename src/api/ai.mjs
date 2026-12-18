// Calorie estimates from a meal photo or a meal name, and reading a pasted bank SMS.
// Only signed-in users can call it; the Anthropic API key stays on the server.
import Anthropic from "@anthropic-ai/sdk";
import { adminClient, caller, json } from "../lib/supa.mjs";

let _client; // made on first use, after the secrets are loaded
const client = { get beta() { return (_client ||= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })).beta; } };
const MODEL = "claude-opus-5-5";

const CATEGORIES = [
  "food", "grocery", "shop", "outing", "travel", "bills", "subs", "health", "care", "edu", "emi", "gift", "family", "other",
  "salary", "business", "freelance", "interest", "rent_in", "refund", "cashback", "gift_in", "other_in",
  "sip", "fd", "stocks", "gold", "ppf", "insurance", "emergency", "other_sav",
];
const MODES = ["UPI", "Card", "Cash", "Wallet", "Net banking", "Pay later", "Bank transfer"];
const obj = (properties) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });

const SCHEMA = {
  photo: obj({
    items: {
      type: "array",
      items: obj({
        name: { type: "string" }, portion: { type: "string" },
        kcal: { type: "number" }, kcal_low: { type: "number" }, kcal_high: { type: "number" },
        protein_g: { type: "number" }, carbs_g: { type: "number" }, fat_g: { type: "number" },
      }),
    },
    confidence: { type: "string", enum: ["low", "medium", "high"] },
    tip: { type: "string" },
  }),
  sms: obj({
    type: { type: "string", enum: ["exp", "inc", "sav"] },
    amount: { type: "number" },
    merchant: { type: "string" },
    category: { type: "string", enum: CATEGORIES },
    date: { type: "string" },
    mode: { type: "string", enum: MODES },
    note: { type: "string" },
  }),
  coach: obj({
    headline: { type: "string" },
    insights: { type: "array", items: obj({ title: { type: "string" }, detail: { type: "string" }, tone: { type: "string", enum: ["good", "warn", "tip"] } }) },
    tip: { type: "string" },
  }),
  chat: obj({ answer: { type: "string" } }),
  scan: obj({
    kind: { type: "string", enum: ["bill", "statement", "other"] },
    entries: {
      type: "array",
      items: obj({
        type: { type: "string", enum: ["exp", "inc", "sav"] }, amount: { type: "number" }, merchant: { type: "string" },
        category: { type: "string", enum: CATEGORIES }, date: { type: "string" }, mode: { type: "string", enum: MODES }, note: { type: "string" },
      }),
    },
  }),
  sectors: obj({ items: { type: "array", items: obj({ name: { type: "string" }, sector: { type: "string" } }) } }),
  estimate: obj({
    kcal: { type: "number" }, protein_g: { type: "number" }, carbs_g: { type: "number" }, fat_g: { type: "number" },
  }),
};

async function ask(content, schema, effort) {
  const res = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort, format: { type: "json_schema", schema } },
    messages: [{ role: "user", content }],
  });
  if (res.stop_reason === "refusal") throw Object.assign(new Error("The AI could not help with this one."), { status: 422 });
  const text = res.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return JSON.parse(text);
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  if (!process.env.ANTHROPIC_API_KEY) return json({ error: "AI is not set up yet (ANTHROPIC_API_KEY missing)." }, 503);
  let sb;
  try { sb = adminClient(); } catch (e) { return json({ error: e.message }, 500); }
  if (!(await caller(req, sb))) return json({ error: "Please sign in again." }, 401);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Bad request." }, 400); }

  try {
    if (body.task === "photo") {
      const mediaType = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(body.mediaType) ? body.mediaType : "image/jpeg";
      const data = String(body.image || "");
      if (!data || data.length > 7_000_000) return json({ error: "The photo is missing or too large." }, 400);
      return json(await ask([
        { type: "image", source: { type: "base64", media_type: mediaType, data } },
        { type: "text", text:
          "You are a nutritionist who knows Indian and international food well. Look at this meal photo. Identify each dish or item, " +
          "estimate the portion (use Indian household measures like katori, roti count, cups, pieces), and estimate calories and macros. " +
          "Be realistic about oil and ghee in Indian cooking. If the photo shows no food, return no items and say so in tip." },
      ], SCHEMA.photo, "medium"));
    }
    if (body.task === "sms") {
      const text = String(body.text || "").slice(0, 2000);
      const today = /^\d{4}-\d\d-\d\d$/.test(body.today || "") ? body.today : new Date().toISOString().slice(0, 10);
      if (!text) return json({ error: "Paste a message first." }, 400);
      return json(await ask(
        `You read Indian bank SMS, UPI alerts, order messages and short spoken notes in English, Hindi or Hinglish (for example "spent 250 on Blinkit" or "aaj Swiggy pe 300 kharch kiye"). Today is ${today}; words like today, yesterday, aaj and kal mean dates relative to it. Extract ONE transaction from the message below. ` +
        `Use "exp" for debits and purchases, "inc" for credits, salary and refunds, "sav" for SIP, FD and investments. ` +
        `Category ids: food = food delivery, grocery = groceries and quick commerce, shop = online or offline shopping, outing, travel, bills, ` +
        `subs = subscriptions, health, care = personal care, edu, emi, gift, family, other; income ids end in _in or are salary, business, freelance, interest, refund, cashback; ` +
        `savings ids are sip, fd, stocks, gold, ppf, insurance, emergency, other_sav. ` +
        `merchant is the app or shop's common name (Swiggy, Blinkit, Amazon). date is YYYY-MM-DD. If no amount is found use 0.\n\nMessage:\n"""${text}"""`,
        SCHEMA.sms, "low"));
    }
    if (body.task === "estimate") {
      const text = String(body.text || "").slice(0, 300);
      if (!text) return json({ error: "Type what you ate first." }, 400);
      return json(await ask(`Estimate calories and macros for this meal as typically served in India: "${text}".`, SCHEMA.estimate, "low"));
    }
    if (body.task === "scan") {
      const today = /^\d{4}-\d\d-\d\d$/.test(body.today || "") ? body.today : new Date().toISOString().slice(0, 10);
      const data = String(body.file || ""), mt = String(body.mediaType || "");
      if (!data || data.length > 5_500_000) return json({ error: "The file is missing or too large (keep it under 4 MB)." }, 400);
      let block;
      if (mt === "application/pdf") block = { type: "document", source: { type: "base64", media_type: "application/pdf", data } };
      else if (["image/jpeg", "image/png", "image/webp", "image/gif"].includes(mt)) block = { type: "image", source: { type: "base64", media_type: mt, data } };
      else return json({ error: "Use a photo or a PDF." }, 400);
      return json(await ask([block, { type: "text", text:
        `This is an Indian shop bill, receipt, invoice or bank/credit card/UPI statement. Today is ${today}. ` +
        `For a bill or receipt, return ONE entry for the total amount paid (not each line item), with the shop as merchant. ` +
        `For a statement, return one entry per transaction (at most 200): debits as "exp", credits as "inc", SIP/FD/investments as "sav". ` +
        `Skip opening/closing balances, totals and transfers between the person's own accounts. Category ids: food = food delivery, grocery = groceries and quick commerce, shop, outing, travel, bills, subs, health, care, edu, emi, gift, family, other; income: salary, business, freelance, interest, rent_in, refund, cashback, gift_in, other_in; savings: sip, fd, stocks, gold, ppf, insurance, emergency, other_sav. ` +
        `merchant is the common shop or app name (Swiggy, Amazon, DMart). date is YYYY-MM-DD. note can hold a short useful detail or be empty.` }],
        SCHEMA.scan, mt === "application/pdf" ? "low" : "medium"));
    }
    if (body.task === "sectors") {
      const names = (Array.isArray(body.names) ? body.names : []).map((n) => String(n).slice(0, 120)).slice(0, 60);
      if (!names.length) return json({ items: [] });
      return json(await ask("For each Indian stock or mutual fund name below, give its sector in 1 to 3 words " +
        "(for stocks: Banking, IT, Energy, FMCG, Auto, Pharma, Metals, Telecom, Infrastructure, Financial services, Consumer, Capital goods, Realty, Media, Chemicals, or similar; " +
        "for mutual funds: the fund type such as Flexi cap fund, Large cap fund, Mid cap fund, Small cap fund, Index fund, ELSS, Debt fund, Hybrid fund, Gold fund). " +
        "Return the names exactly as given.\n\n" + names.map((n, i) => `${i + 1}. ${n}`).join("\n"), SCHEMA.sectors, "low"));
    }
    if (body.task === "coach" || body.task === "chat") {
      const data = JSON.stringify(body.data || {});
      if (data.length > 60000) return json({ error: "Too much data to read at once." }, 400);
      const rules =
        "You are Roz, a warm, practical money and health coach for one person in India. Use ONLY the JSON data below, which is their own tracker. " +
        "Amounts are Indian rupees; write them like Rs 1,250 or ₹1,250. Be specific with numbers from the data, kind, and brief. " +
        "Never invent entries. If the data does not answer something, say so. Do not recommend specific stocks or funds to buy or sell; general habits are fine. " +
        "Weeks start on Monday; the last week may be partial.\n\nDATA:\n" + data;
      if (body.task === "coach") {
        return json(await ask(rules + "\n\nWrite this week's summary: a one-sentence headline, then 3 to 5 insights comparing this week with earlier weeks " +
          "(spending changes by category or app with percentages, plan and category limits, food, steps, water, bills due soon, goals). Mark each insight good, warn or tip. End with one simple tip for next week.",
          SCHEMA.coach, "medium"));
      }
      const q = String(body.question || "").slice(0, 300);
      if (!q) return json({ error: "Type a question first." }, 400);
      const hist = (Array.isArray(body.history) ? body.history : []).slice(-6)
        .map((h) => `Q: ${String(h.q || "").slice(0, 300)}\nA: ${String(h.a || "").slice(0, 1200)}`).join("\n\n");
      return json(await ask(rules + (hist ? "\n\nEARLIER IN THIS CHAT:\n" + hist : "") +
        "\n\nAnswer this question in plain text, at most about 120 words, no markdown tables:\n" + q, SCHEMA.chat, "low"));
    }
    return json({ error: "Unknown task." }, 400);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "Too many requests. Try again in a minute." }, 429);
    if (e instanceof Anthropic.APIError) { console.error(e); return json({ error: "The AI service had a problem. Try again." }, 502); }
    console.error(e);
    return json({ error: e?.message || "Something went wrong." }, e?.status || 500);
  }
};

export const config = { path: "/api/ai" };
