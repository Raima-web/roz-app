// Sends a test notification to the signed-in person's own phones.
import { adminClient, caller, json } from "../lib/supa.mjs";
import { pushReady, sendAll } from "../lib/push.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  if (!pushReady()) return json({ error: "Reminders are not set up yet. Ask your admin to add the VAPID keys in Cloudflare." }, 503);
  let sb;
  try { sb = adminClient(); } catch (e) { return json({ error: e.message }, 500); }
  const user = await caller(req, sb);
  if (!user) return json({ error: "Please sign in again." }, 401);
  const { data: subs } = await sb.from("push_subs").select("*").eq("user_id", user.id);
  if (!subs?.length) return json({ error: "Reminders are not on for this phone yet." }, 400);
  const sent = await sendAll(sb, subs, { title: "Roz", body: "Reminders are working. You'll get your daily nudge at the time you chose.", url: "/#today", tag: "test" });
  return json({ sent });
};

export const config = { path: "/api/notify" };
