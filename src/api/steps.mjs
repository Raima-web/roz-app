// Automatic steps.
//  - The signed-in app calls POST /api/steps to see, make or remove the user's private step link.
//  - The user's phone calls POST /api/steps/<key> with its step counts. The key can only add steps for that one user.
// Only a fingerprint (SHA-256) of the key is kept, in the user's app_metadata, which users can't change themselves.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { adminClient, caller, json } from "../lib/supa.mjs";
import { readSteps } from "../lib/steps.mjs";

const MAX_BYTES = 4 * 1024 * 1024;
const KEY = /^([0-9a-f]{32})([A-Za-z0-9_-]{32})$/;
const hash = (s) => createHash("sha256").update(s).digest("hex");
const toUuid = (h) => h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  let sb;
  try { sb = adminClient(); } catch (e) { return json({ error: e.message }, 500); }
  const key = new URL(req.url).pathname.slice("/api/steps".length).replace(/^\/|\/$/g, "");
  return key ? fromPhone(req, sb, key) : fromApp(req, sb);
};

async function fromApp(req, sb) {
  const user = await caller(req, sb);
  if (!user) return json({ error: "Please sign in again." }, 401);
  let b;
  try { b = await req.json(); } catch { return json({ error: "Bad request." }, 400); }
  const meta = user.app_metadata || {};
  const setMeta = async (m) => { const { error } = await sb.auth.admin.updateUserById(user.id, { app_metadata: m }); if (error) throw error; };
  if (b.action === "status") return json({ on: Boolean(meta.steps_key), last: meta.steps_last || null });
  if (b.action === "create") {
    const key = user.id.replace(/-/g, "") + randomBytes(24).toString("base64url");
    await setMeta({ steps_key: hash(key), steps_last: null });
    return json({ on: true, last: null, link: `${new URL(req.url).origin}/api/steps/${key}` });
  }
  if (b.action === "remove") { await setMeta({ steps_key: null, steps_last: null }); return json({ on: false, last: null }); }
  return json({ error: "Unknown action." }, 400);
}

async function fromPhone(req, sb, key) {
  const bad = () => json({ error: "This step link does not work any more. Make a new one in Roz: Move > Automatic steps." }, 401);
  const m = key.match(KEY);
  if (!m) return bad();
  const id = toUuid(m[1]);
  const { data, error } = await sb.auth.admin.getUserById(id);
  if (error && error.status !== 404) { console.error("steps user:", error.message); return json({ error: "Roz could not check the link. Try again later." }, 503); }
  const user = data?.user, want = user?.app_metadata?.steps_key;
  if (!want || !same(want, hash(key))) return bad();
  if (user.banned_until && new Date(user.banned_until) > new Date()) return bad();

  if (+(req.headers.get("content-length") || 0) > MAX_BYTES) return json({ error: "Too much data. Send only steps." }, 413);
  const text = await req.text();
  if (text.length > MAX_BYTES) return json({ error: "Too much data. Send only steps." }, 413);
  let body;
  try { body = JSON.parse(text); } catch { return json({ error: "Send the steps as JSON." }, 400); }
  const r = readSteps(body);
  if (r.error) return json({ error: r.error }, 400);

  const dates = Object.keys(r.days || {}).sort();
  if (dates.length) {
    // Keep the higher number for a day: a phone can send an early or partial count after a fuller one.
    const { data: rows, error: e1 } = await sb.from("steps").select("date, steps").eq("user_id", id).in("date", dates);
    if (e1) { console.error("steps read:", e1.message); return json({ error: "Could not save. Try again later." }, 503); }
    const have = Object.fromEntries((rows || []).map((x) => [x.date, x.steps]));
    const up = dates.filter((d) => r.days[d] > (have[d] || 0)).map((d) => ({ user_id: id, date: d, steps: r.days[d] }));
    if (up.length) {
      const { error: e2 } = await sb.from("steps").upsert(up); // water on the same row is left as it is
      if (e2) { console.error("steps save:", e2.message); return json({ error: "Could not save. Try again later." }, 503); }
    }
  }
  if (dates.length || r.test) {
    const d = dates[dates.length - 1];
    const last = { at: new Date().toISOString(), ...(d ? { date: d, steps: r.days[d] } : { test: true }) };
    const { error: e3 } = await sb.auth.admin.updateUserById(id, { app_metadata: { steps_last: last } });
    if (e3) console.error("steps last:", e3.message);
  }
  return json({ ok: true, days: r.days || {} });
}
