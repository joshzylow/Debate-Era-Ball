/* Debate Era Ball service worker — offline single-player (Era Ball + MyPlayer).
   Network-first, cache fallback. Online modes are deliberately NOT cached.
   Bump CACHE_VERSION when shipping a build you want to force-refresh. */
const CACHE_VERSION = "era-ball-v22";
const CORE = [
  "./",
  "./index.html",
  "./myplayer.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];
/* Never precache or runtime-cache the online pages. */
const NO_CACHE = /\/(online|league-online|myplayer-online)\.html$/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  /* Only handle same-origin requests. Firebase / other cross-origin
     traffic (online rooms, scoreboard) always goes to the network. */
  if (url.origin !== self.location.origin) return;
  if (NO_CACHE.test(url.pathname)) return; /* online: network only */

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (req.mode === "navigate") {
            const fallback = /myplayer\.html$/.test(url.pathname)
              ? "./myplayer.html"
              : "./index.html";
            return caches.match(fallback);
          }
          return Response.error();
        })
      )
  );
});
