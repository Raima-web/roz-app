import { DEFAULT_URL } from "../lib/supa.mjs";
import { aiReady, providers, searchReady } from "../lib/llm.mjs";

// Gives the browser the public Supabase settings. The anon (publishable) key is safe to share:
// row level security in Supabase decides what each signed-in person can read and write.
export default async () =>
  Response.json({
    url: process.env.SUPABASE_URL || DEFAULT_URL,
    anonKey: process.env.SUPABASE_ANON_KEY || "",
    ai: aiReady(),
    aiName: providers()[0] === "gemini" ? "Google Gemini (free)" : providers()[0] === "claude" ? "Claude" : "",
    ipo: searchReady(),
    vapidPublicKey: (process.env.VAPID_PUBLIC_KEY || "").trim(),
  });

export const config = { path: "/api/config" };
