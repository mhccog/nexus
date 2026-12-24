/* Nexus service worker: offline-first (cache-first) for everything the app needs.
   IMPORTANT: bump CACHE_VERSION on every deploy so visitors get the new files. */
const CACHE_VERSION = "v1-3bddeeae";
const CACHE = "nexus-cache-" + CACHE_VERSION;
const ASSETS = [
  "./",
  "./.nojekyll",
  "./assets/chain.js",
  "./assets/common.js",
  "./assets/home.js",
  "./assets/learn.js",
  "./assets/models.js",
  "./assets/style.css",
  "./assets/web.js",
  "./chain.html",
  "./data/chains.json",
  "./data/method.json",
  "./data/models.json",
  "./data/resources.json",
  "./favicon.svg",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192-maskable.png",
  "./icons/icon-192.png",
  "./icons/icon-512-maskable.png",
  "./icons/icon-512.png",
  "./index.html",
  "./learn.html",
  "./manifest.webmanifest",
  "./models.html",
  "./vendor/cytoscape.min.js",
  "./web.html"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map((a) => new Request(a, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("nexus-cache-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // external links (sources) go straight to the network
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res && res.ok && res.type === "basic") cache.put(req, res.clone());
        return res;
      } catch (err) {
        if (req.mode === "navigate") {
          const fallback = await cache.match("./index.html");
          if (fallback) return fallback;
        }
        return Response.error();
      }
    })
  );
});
