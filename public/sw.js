// Roz service worker: lets the app open without internet and shows reminder notifications.
const CACHE = "roz-v13";
const SHELL = ["/", "/manifest.webmanifest", "/icons/192.png", "/icons/512.png",
  "/css/app.css?v=13", "/js/app.js?v=13", "/css/roz-x.css?v=13", "/js/x-core.js?v=13", "/js/x-safe.js?v=13", "/js/x-money.js?v=13", "/js/x-life.js?v=13", "/js/x-gigs.js?v=13", "/js/x-admin.js?v=13", "/js/x-me.js?v=13", "/js/x-smart.js?v=13", "/js/x-fun.js?v=13", "/js/x-care.js?v=13", "/js/x-plan.js?v=13", "/js/x-ipo.js?v=13", "/js/x-cal.js?v=13", "/js/x-steps.js?v=13", "/js/x-lang.js?v=13",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  // Never cache your data or the app's server functions.
  if (url.pathname.startsWith("/api/") || url.hostname.endsWith(".supabase.co")) return;
  // The app page: try the internet first so you always get the newest version, fall back to the saved copy.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req, { cache: "no-store" }).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put("/", copy)); return r; })
      .catch(() => caches.match("/")));
    return;
  }
  // Icons, fonts and the Supabase library: use the saved copy, refresh it in the background.
  if (url.origin === location.origin || /(jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then((hit) => {
      const net = fetch(req).then((r) => { if (r.ok || r.type === "opaque") { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "Roz", {
    body: d.body || "Time to log today's spends, meals and steps.",
    icon: "/icons/192.png", badge: "/icons/192.png", tag: d.tag || "roz", data: { url: d.url || "/#today" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/#today";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) if ("focus" in c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
