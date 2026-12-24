// HSK 1 Review — offline shell cache
const CACHE = "hsk1-v3";
const ASSETS = ["./", "./index.html", "./manifest.json",
                "./icon-180.png", "./icon-192.png", "./icon-512.png", "./icon-512-maskable.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if(url.origin !== location.origin || e.request.method !== "GET") return;
  // navigations: network first, fall back to cached shell (offline works)
  if(e.request.mode === "navigate"){
    e.respondWith(fetch(e.request)
      .then(r => { const c = r.clone(); caches.open(CACHE).then(ca => ca.put("./index.html", c)); return r; })
      .catch(() => caches.match("./index.html")));
    return;
  }
  // assets: cache first, refresh in background
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => {
      if(r.ok){ const c = r.clone(); caches.open(CACHE).then(ca => ca.put(e.request, c)); }
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});
