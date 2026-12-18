import { createClient } from "@supabase/supabase-js";

// Your Supabase project. The SUPABASE_URL secret in Cloudflare overrides it.
export const DEFAULT_URL = "https://knxqgvkgkrevunslxtlc.supabase.co";

// Server-only client. It uses the service role key, which bypasses row level security,
// so it must never be sent to the browser.
export function adminClient() {
  const url = process.env.SUPABASE_URL || DEFAULT_URL;
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const problem = keyProblem(key);
  if (problem) throw new Error(problem);
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Explains, in plain words, a secret key that cannot work. Returns "" when the key looks right.
export function keyProblem(key) {
  const fix = " In Cloudflare, open Workers & Pages > roz > Settings > Variables and Secrets, set SUPABASE_SERVICE_ROLE_KEY to the Secret key " +
    "(Supabase > Project Settings > API Keys, starts with sb_secret_) or the legacy service_role key, then deploy again.";
  if (!key) return "SUPABASE_SERVICE_ROLE_KEY is not set." + fix;
  const anon = (process.env.SUPABASE_ANON_KEY || "").trim();
  if (key.startsWith("sb_publishable_") || (anon && key === anon)) return "SUPABASE_SERVICE_ROLE_KEY holds the public (publishable/anon) key, not the secret one." + fix;
  if (key.startsWith("eyJ")) {
    try {
      const role = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role;
      if (role !== "service_role") return "SUPABASE_SERVICE_ROLE_KEY is the anon key, not the service_role key." + fix;
    } catch { return "SUPABASE_SERVICE_ROLE_KEY does not look like a Supabase key." + fix; }
  }
  return "";
}

// A client that acts as the signed-in user, so row level security applies.
export function userClient(token) {
  const url = process.env.SUPABASE_URL || DEFAULT_URL;
  const anon = (process.env.SUPABASE_ANON_KEY || "").trim();
  return createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

export const bearer = (req) => {
  const h = req.headers.get("authorization") || "";
  return h.startsWith("Bearer ") ? h.slice(7) : "";
};

// The signed-in user who made this request, checked against Supabase, or null.
export async function caller(req, sb) {
  const h = req.headers.get("authorization") || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!token) return null;
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export const json = (body, status = 200) => Response.json(body, { status });
