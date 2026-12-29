/* Nexus service worker: offline-first (cache-first) for everything the app needs.
   IMPORTANT: bump CACHE_VERSION on every deploy so visitors get the new files. */
const CACHE_VERSION = "v2-1a2d9106";
const CACHE = "nexus-cache-" + CACHE_VERSION;
const ASSETS = [
  "./",
  "./.nojekyll",
  "./assets/chain.js",
  "./assets/common.js",
  "./assets/drills.js",
  "./assets/home.js",
  "./assets/learn.js",
  "./assets/models.js",
  "./assets/style.css",
  "./assets/web.js",
  "./chain.html",
  "./data/chains.json",
  "./data/drills.json",
  "./data/method.json",
  "./data/models.json",
  "./data/resources.json",
  "./drills.html",
  "./favicon.svg",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192-maskable.png",
  "./icons/icon-192.png",
  "./icons/icon-512-maskable.png",
  "./icons/icon-512.png",
  "./img/hero.webp",
  "./img/pic-01.webp",
  "./img/pic-02.webp",
  "./img/pic-03.webp",
  "./img/pic-04.webp",
  "./img/pic-05.webp",
  "./img/pic-06-sm.webp",
  "./img/pic-06.webp",
  "./img/pic-07.webp",
  "./img/pic-08.webp",
  "./img/pic-09.webp",
  "./img/pic-10.webp",
  "./img/pic-11.webp",
  "./img/pic-12.webp",
  "./img/pic-13.webp",
  "./img/pic-14.webp",
  "./img/pic-15.webp",
  "./img/pic-16.webp",
  "./img/pic-17.webp",
  "./img/pic-18.webp",
  "./img/pic-19.webp",
  "./img/pic-20.webp",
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
