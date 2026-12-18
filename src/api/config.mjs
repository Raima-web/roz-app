import { DEFAULT_URL } from "../lib/supa.mjs";

// Gives the browser the public Supabase settings. The anon (publishable) key is safe to share:
// row level security in Supabase decides what each signed-in person can read and write.
export default async () =>
  Response.json({
    url: process.env.SUPABASE_URL || DEFAULT_URL,
    anonKey: process.env.SUPABASE_ANON_KEY || "",
    ai: Boolean(process.env.ANTHROPIC_API_KEY),
    vapidPublicKey: (process.env.VAPID_PUBLIC_KEY || "").trim(),
  });

export const config = { path: "/api/config" };
