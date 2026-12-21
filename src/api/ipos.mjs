// The IPO list for the Invest tab: the saved list from ipo_cache. A 30-minute timer (see worker.mjs)
// refreshes it with a web search when it is older than 6 hours.
import { adminClient, bearer, json, userClient } from "../lib/supa.mjs";
import { LOCK_MS } from "../lib/ipo.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  const token = bearer(req);
  if (!token) return json({ error: "Please sign in." }, 401);
  const { data: who, error: whoErr } = await userClient(token).auth.getUser(token);
  if (whoErr || !who?.user) return json({ error: "Please sign in again." }, 401);

  let sb;
  try { sb = adminClient(); } catch (e) { return json({ error: e.message }, 500); }
  const { data: row, error } = await sb.from("ipo_cache").select("data, updated_at, refreshing_since").eq("id", 1).maybeSingle();
  if (error) return json({ error: "The IPO list is not set up yet. Run the update SQL in Supabase." }, 500);

  const busy = !!(row?.refreshing_since && Date.now() - Date.parse(row.refreshing_since) < LOCK_MS);
  const d = row?.data || {};
  const ipos = Array.isArray(d.ipos) ? d.ipos : [];
  return json({
    ipos,
    updatedAt: row?.updated_at || null,
    refreshing: busy || (!ipos.length && !!process.env.ANTHROPIC_API_KEY),
    note: d.note || "",
    problem: d.lastError || (process.env.ANTHROPIC_API_KEY ? "" : "The IPO list needs a Claude key (ANTHROPIC_API_KEY in Cloudflare), because it searches the web. Google's free AI does not include web search."),
  });
};
