/* Offline cache: precache the shell, then cache-first for every same-origin asset.
   Bump BUILD_ID on every release that changes assets; CACHE is derived from it, so a
   new BUILD_ID activates a fresh cache and the old ones are deleted on activate.
   Updates never take over silently: a new worker waits until the reader accepts
   the in-app update prompt, which posts SKIP_WAITING and only then activates it. */
var BUILD_ID = "v11";
var CACHE = "nt-atlas-" + BUILD_ID;
var CORE = ["./", "index.html", "assets/style.css", "assets/icon.svg", "manifest.webmanifest"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(req, copy); }));
      }
      return res;
    }).catch(function () { return caches.match("index.html"); });
  }));
});
