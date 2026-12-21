// Error alerts: the app sends errors it hits here. They are saved in the error_log table (only the server can read it),
// shown in the Admin tab, and superadmins with phone reminders on get a notification (at most one per error per hour).
import { adminClient, caller, json } from "../lib/supa.mjs";
import { pushReady, sendAll } from "../lib/push.mjs";

const cut = (v, n) => String(v ?? "").slice(0, n);

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  let sb;
  try { sb = adminClient(); } catch (e) { return json({ error: e.message }, 500); }
  const user = await caller(req, sb);
  if (!user) return json({ error: "Please sign in again." }, 401);
  let b;
  try { b = await req.json(); } catch { return json({ error: "Bad request." }, 400); }
  const msg = cut(b.msg, 300).trim();
  if (!msg) return json({ ok: true });
  const since = new Date(Date.now() - 3600e3).toISOString();
  const { count } = await sb.from("error_log").select("id", { count: "exact", head: true }).eq("message", msg).gte("created_at", since);
  const { error } = await sb.from("error_log").insert({ user_id: user.id, message: msg, stack: cut(b.stack, 1500), place: cut(b.where, 80), version: cut(b.ver, 60), agent: cut(b.ua, 200) });
  if (error) { console.error("error_log:", error.message); return json({ ok: false }); }
  if (!count && pushReady()) {
    const { data: admins } = await sb.from("profiles").select("id").eq("role", "superadmin");
    const ids = (admins || []).map((a) => a.id);
    if (ids.length) {
      const { data: subs } = await sb.from("push_subs").select("*").in("user_id", ids);
      if (subs?.length) await sendAll(sb, subs, { title: "Roz: something broke", body: msg.slice(0, 140), url: "/#admin", tag: "error" }).catch(() => {});
    }
  }
  return json({ ok: true });
};
