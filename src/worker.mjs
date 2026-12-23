// Roz on Cloudflare Workers. The app's pages and files come from /public (static assets, free and unlimited).
// This worker answers /api/... and /icons/..., and runs the 30-minute timer for reminders and the IPO list.
// All keys are Cloudflare secrets: they reach this code as env, never the browser.
import admin from "./api/admin.mjs";
import ai from "./api/ai.mjs";
import config from "./api/config.mjs";
import icons from "./api/icons.mjs";
import ipos from "./api/ipos.mjs";
import log from "./api/log.mjs";
import notify from "./api/notify.mjs";
import prices from "./api/prices.mjs";
import steps from "./api/steps.mjs";
import { runReminders } from "./lib/reminders.mjs";
import { refreshIposIfStale } from "./lib/ipo-refresh.mjs";

const ROUTES = {
  "/api/admin": admin, "/api/ai": ai, "/api/config": config, "/api/ipos": ipos, "/api/log": log,
  "/api/notify": notify, "/api/prices": prices, "/icons/192.png": icons, "/icons/512.png": icons,
};

// The code reads its settings from process.env (as on Netlify), so copy the secrets there.
function loadEnv(env) {
  for (const [k, v] of Object.entries(env || {})) if (typeof v === "string") process.env[k] = v;
}

export default {
  async fetch(req, env) {
    loadEnv(env);
    const path = new URL(req.url).pathname;
    const handler = ROUTES[path] || (/^\/api\/steps(\/|$)/.test(path) ? steps : null);
    if (handler) {
      try { return await handler(req); }
      catch (e) { console.error(path.replace(/^(\/api\/steps\/).+/, "$1…"), e?.stack || e); return Response.json({ error: "Something went wrong on the server." }, { status: 500 }); }
    }
    if (path.startsWith("/api/")) return Response.json({ error: "Not found." }, { status: 404 });
    return env.ASSETS.fetch(req);
  },

  // Runs at :00 and :30 UTC. At :30 UTC it is a full hour in India, so that run sends the daily reminders.
  async scheduled(event, env, ctx) {
    loadEnv(env);
    const minute = new Date(event.scheduledTime).getUTCMinutes();
    const jobs = [refreshIposIfStale().then((r) => console.log("IPO list:", r))];
    if (minute >= 15 && minute < 45) jobs.push(runReminders());
    ctx.waitUntil(Promise.allSettled(jobs));
  },
};
