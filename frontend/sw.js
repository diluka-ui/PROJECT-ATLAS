// Service worker: lets ATLAS install to the home screen and open offline.
// Network-first for our own files (so updates always arrive), cache fallback when offline.
// Never touches API / Supabase / ad requests. KEEP VERSION EQUAL TO THE ?v= VALUE IN index.html.
const VERSION = "20261230b";
const CACHE = "atlas-shell-" + VERSION;
const CORE = ["./", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];
const SUPABASE_JS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("atlas-shell-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function networkFirst(req, ms) {
  return new Promise((resolve) => {
    let done = false;
    const fallback = () => caches.match(req, { ignoreSearch: false }).then((r) => r || caches.match(req, { ignoreSearch: true }));
    const timer = setTimeout(() => { if (!done) fallback().then((r) => { if (r && !done) { done = true; resolve(r); } }); }, ms);
    fetch(req).then((res) => {
      if (done) { return; }
      done = true; clearTimeout(timer);
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      resolve(res);
    }).catch(() => {
      clearTimeout(timer);
      if (done) return;
      fallback().then((r) => { done = true; resolve(r || Response.error()); });
    });
  });
}

function staleWhileRevalidate(req) {
  return caches.open(CACHE).then((c) => c.match(req).then((hit) => {
    const net = fetch(req).then((res) => { if (res && (res.ok || res.type === "opaque")) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.url === SUPABASE_JS) { e.respondWith(staleWhileRevalidate(req)); return; }
  if (url.origin !== self.location.origin) return;                 // API, Supabase, ads, fonts: browser handles
  if (url.pathname.endsWith("/share.html") || url.pathname.endsWith("/js/share-page.js")) return; // needs the network anyway
  e.respondWith(networkFirst(req, 4000));
});
