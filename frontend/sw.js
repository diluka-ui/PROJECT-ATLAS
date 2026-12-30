// Minimal service worker: only makes the app installable. It does NOT intercept requests or cache anything
// (the first version cached files for offline use; installed apps closed right after opening on a test phone,
// so caching is switched off until it can be re-added safely). It also removes caches left by that version.
const VERSION = "20261230f";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("atlas-shell-")).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Present so browsers treat the app as installable; requests go straight to the network.
self.addEventListener("fetch", () => {});
