/* Possible 2 offline cache. Registered with scope ./possible-2.html only;
   Original/Possible are outside this scope and are never handled here. */
const VERSION = "p2-v13";
const CORE_CACHE = `bcs-possible2-core-${VERSION}`;
const RUNTIME_CACHE = `bcs-possible2-runtime-${VERSION}`;
const CORE = [
  "./possible-2.html",
  "./possible-2.webmanifest",
  "./possible-2-poster.html","./cms-p2.js",
  "./assets/qr/main.svg","./assets/qr/gp.svg","./assets/qr/library.svg","./assets/qr/school.svg","./assets/qr/faith.svg","./assets/qr/funeral.svg",
  "./possible-2-icon.svg",
  "./assets/audio-p2-data.js",
  "./assets/p2-images-data.js",
  "./assets/bcs-logo.svg",
  "./assets/bcs-mark.svg",
  "./assets/img/logo.png",
  "./assets/img/possible-hero.webp",
  "./assets/img/possible-group.webp",
  "./assets/img/possible-child.webp",
  "./assets/img/live-get-help-woman.jpg",
  "./assets/img/live-woodland-woman-listening.jpg",
  "./assets/img/live-bridge-father-daughters.jpg",
  "./assets/img/live-volunteers-collecting.jpg",
  "./assets/img/original-hands-heart.jpg",
  "./assets/img/prod-childrenservice1.jpg",
  "./assets/img/donate-mother-daughter-tree.jpg",
  "./assets/img/live-media-generation-candle-in-window-christmas-0.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CORE_CACHE);
    // Resilient precache: one missing optional asset must not break offline.
    await Promise.allSettled(CORE.map((url) => cache.add(new Request(url, { cache: "reload" }))));
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keep = new Set([CORE_CACHE, RUNTIME_CACHE]);
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith("bcs-possible2-") && !keep.has(name))
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

function isPossible2(url) {
  return url.origin === self.location.origin &&
    (url.pathname.endsWith("/possible-2.html") ||
     url.pathname.endsWith("/possible-2.webmanifest") || url.pathname.endsWith("/possible-2-poster.html") || url.pathname.endsWith("/cms-p2.js") || url.pathname.includes("/assets/qr/") ||
     url.pathname.endsWith("/possible-2-icon.svg") ||
     url.pathname.includes("/assets/audio-p2-data.js") ||
     url.pathname.includes("/assets/p2-images-data.js") ||
     url.pathname.includes("/assets/bcs-logo.svg") ||
     url.pathname.includes("/assets/img/"));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (!isPossible2(url)) return; // pass through untouched

  if (request.mode === "navigate" || url.pathname.endsWith("/possible-2.html")) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        const cache = await caches.open(CORE_CACHE);
        cache.put("./possible-2.html", fresh.clone());
        return fresh;
      } catch (_) {
        const cache = await caches.open(CORE_CACHE);
        return (await cache.match("./possible-2.html")) ||
          new Response("Possible 2 is offline and not cached yet. Reconnect once, then it will work offline.",
            { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    })());
    return;
  }

  // Images / audio data / manifest: cache-first, refresh in background.
  event.respondWith((async () => {
    const cache = await caches.open(RUNTIME_CACHE);
    const core = await caches.open(CORE_CACHE);
    const cached = (await cache.match(request)) || (await core.match(request));
    const network = fetch(request).then((res) => {
      if (res && res.ok) cache.put(request, res.clone());
      return res;
    }).catch(() => null);
    return cached || (await network) ||
      new Response("", { status: 504, statusText: "Offline and not cached" });
  })());
});
