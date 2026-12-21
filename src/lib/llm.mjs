// One way to ask an AI for JSON, free first: Google Gemini's free tier when GEMINI_API_KEY is set,
// Claude (Anthropic) when ANTHROPIC_API_KEY is set. With both, Gemini goes first and Claude takes over
// if Gemini fails or its free daily limit runs out. Set AI_PROVIDER=claude to put Claude first.
import Anthropic from "@anthropic-ai/sdk";

const CLAUDE_MODEL = "claude-opus-5-5";
const geminiModel = () => (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite").trim();
let claudeClient;
const claude = () => (claudeClient ||= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }));

export const hasGemini = () => Boolean((process.env.GEMINI_API_KEY || "").trim());
export const hasClaude = () => Boolean((process.env.ANTHROPIC_API_KEY || "").trim());
export const aiReady = () => hasGemini() || hasClaude();

export function providers() {
  const list = [];
  if (hasGemini()) list.push("gemini");
  if (hasClaude()) list.push("claude");
  return (process.env.AI_PROVIDER || "").trim().toLowerCase() === "claude" ? list.reverse() : list;
}

export class AiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

// content: a string, or a list of blocks { type: "text", text } / { type: "image" | "document", source: { media_type, data } }.
export async function askJson(content, schema, effort = "low") {
  const order = providers();
  if (!order.length) throw new AiError("AI is not set up yet. Add GEMINI_API_KEY (free) or ANTHROPIC_API_KEY in Cloudflare.", 503);
  let last;
  for (const p of order) {
    try {
      return p === "gemini" ? await askGemini(content, schema) : await askClaude(content, schema, effort);
    } catch (e) {
      last = e;
      console.warn(`AI (${p}) failed:`, e?.status || "", e?.message || e);
      if (e?.status === 422) throw e; // the AI declined; another one will not help
    }
  }
  if (last?.status === 429) throw new AiError("The free AI limit for today is used up. Try again later, or add the meal by hand.", 429);
  throw new AiError("The AI service had a problem. Try again.", 502);
}

async function askClaude(content, schema, effort) {
  const res = await claude().beta.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort, format: { type: "json_schema", schema } },
    messages: [{ role: "user", content }],
  });
  if (res.stop_reason === "refusal") throw new AiError("The AI could not help with this one.", 422);
  return JSON.parse(res.content.filter((b) => b.type === "text").map((b) => b.text).join(""));
}

// Gemini's JSON settings have changed names over time; try the newest first and remember what works.
const GEMINI_FORMATS = [
  (schema) => ({ responseFormat: { text: { mimeType: "application/json", schema } } }),
  (schema) => ({ responseMimeType: "application/json", responseJsonSchema: schema }),
  () => ({ responseMimeType: "application/json" }),
];
let formatIndex = 0;

function geminiParts(content, schema) {
  const blocks = typeof content === "string" ? [{ type: "text", text: content }] : content;
  const parts = blocks.map((b) => (b.type === "text" ? { text: b.text } : { inlineData: { mimeType: b.source.media_type, data: b.source.data } }));
  parts.push({ text: "Answer with one JSON object only, no other text, matching this JSON Schema:\n" + JSON.stringify(schema) });
  return parts;
}

async function askGemini(content, schema) {
  const base = (process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com").replace(/\/$/, "");
  const url = `${base}/v1beta/models/${encodeURIComponent(geminiModel())}:generateContent`;
  const parts = geminiParts(content, schema);
  for (let i = formatIndex; i < GEMINI_FORMATS.length; i++) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY.trim() },
      body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { temperature: 0.2, ...GEMINI_FORMATS[i](schema) } }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.status === 400 && i < GEMINI_FORMATS.length - 1 && /generation_?config|response|schema|unknown name|invalid json payload/i.test(j?.error?.message || "")) continue;
    if (!res.ok) throw new AiError(j?.error?.message || `Gemini error ${res.status}`, res.status === 429 ? 429 : 502);
    formatIndex = i;
    const cand = j?.candidates?.[0];
    if (!cand || cand.finishReason === "SAFETY" || cand.finishReason === "PROHIBITED_CONTENT") throw new AiError("The AI could not help with this one.", 422);
    const text = (cand.content?.parts || []).map((p) => p.text || "").join("");
    const m = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    return JSON.parse(m ? m[1] : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  }
  throw new AiError("Gemini did not accept the request.", 502);
}

// ---- Web search, free first (used by the freelance gig finder and the IPO list) ----
// Gemini's free tier includes Google Search grounding on some models (Google lists 500 grounded requests a day on
// gemini-2.5-flash and -flash-lite). Roz tries GEMINI_SEARCH_MODEL, then gemini-2.5-flash, then your GEMINI_MODEL,
// then Claude with web search when ANTHROPIC_API_KEY is set. Returns { data, sources, by } or throws AiError.
export const searchReady = () => hasGemini() || hasClaude();

function pickJsonText(text) {
  const m = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const s = m ? m[1] : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  return JSON.parse(s);
}

async function searchGemini(prompt, model) {
  const base = (process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com").replace(/\/$/, "");
  const res = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY.trim() },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], tools: [{ google_search: {} }], generationConfig: { temperature: 0.3 } }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new AiError(j?.error?.message || `Gemini error ${res.status}`, res.status === 429 ? 429 : res.status === 400 || res.status === 404 ? 400 : 502);
  const cand = j?.candidates?.[0];
  if (!cand || cand.finishReason === "SAFETY" || cand.finishReason === "PROHIBITED_CONTENT") throw new AiError("The AI could not help with this one.", 422);
  const text = (cand.content?.parts || []).map((p) => p.text || "").join("");
  const sources = (cand.groundingMetadata?.groundingChunks || []).map((c) => c.web).filter(Boolean).map((w) => ({ title: w.title || "", url: w.uri || "" })).slice(0, 12);
  if (!sources.length && !cand.groundingMetadata?.webSearchQueries?.length) throw new AiError("Gemini did not search the web.", 400);
  return { data: pickJsonText(text), sources, by: "Google Gemini with Google Search (" + model + ")" };
}

async function searchClaude(prompt) {
  const messages = [{ role: "user", content: prompt }];
  let container;
  for (let turn = 0; turn < 4; turn++) {
    const res = await claude().beta.messages.create({
      model: CLAUDE_MODEL, max_tokens: 12000, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
      output_config: { effort: "low" }, tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 8 }], messages,
      ...(container ? { container } : {}),
    });
    if (res.container?.id) container = res.container.id;
    if (res.stop_reason === "refusal") throw new AiError("The AI could not help with this one.", 422);
    if (res.stop_reason === "pause_turn") { messages.push({ role: "assistant", content: res.content }); continue; }
    const text = res.content.filter((b) => b.type === "text").map((b) => b.text).join("\n");
    return { data: pickJsonText(text), sources: [], by: "Claude with web search" };
  }
  throw new AiError("The search took too long.", 504);
}

export async function searchJson(prompt) {
  const tries = [];
  if (hasGemini()) {
    const models = [...new Set([(process.env.GEMINI_SEARCH_MODEL || "").trim(), "gemini-2.5-flash", "gemini-2.5-flash-lite", geminiModel()].filter(Boolean))];
    for (const m of models) tries.push(() => searchGemini(prompt, m));
  }
  if (hasClaude()) tries.push(() => searchClaude(prompt));
  if (!tries.length) throw new AiError("AI is not set up yet. Add GEMINI_API_KEY (free) in Cloudflare.", 503);
  let last;
  for (const t of tries) {
    try { return await t(); } catch (e) { last = e; console.warn("search failed:", e?.status || "", e?.message || e); if (e?.status === 422) throw e; }
  }
  if (last?.status === 429) throw new AiError("The free AI search limit for today is used up. Try again tomorrow.", 429);
  throw new AiError("Web search is not available right now.", 502);
}
