/* Offline cache: precache the shell, then cache-first for every same-origin asset.
   Bump BUILD_ID on every release that changes assets; CACHE is derived from it, so a
   new BUILD_ID activates a fresh cache and the old ones are deleted on activate.
   Updates never take over silently: a new worker waits until the reader accepts
   the in-app update prompt, which posts SKIP_WAITING and only then activates it.
   Self-heal (US-162): on activate, verify every precached asset is present and
   sound, re-fetching missing/corrupt entries bypassing the HTTP cache; a repair
   failure leaves the good entries untouched and retries on the next activate. */
var BUILD_ID = "v32";
var CACHE = "nt-atlas-" + BUILD_ID;
var ASSETS = ["./", "index.html", "assets/style.css", "assets/icon.svg", "manifest.webmanifest", "404.html"];
var ASSET_PATHS = ASSETS.map(function (a) { return new URL(a, self.location.href).pathname; });

function isAsset(url) {
  try { return ASSET_PATHS.indexOf(new URL(url).pathname) !== -1; } catch (e) { return false; }
}

/* Integrity check. Trade-off: body-reading every entry (clone().text()) costs a
   full read per file, so only index.html gets the length check (catches truncated
   or empty shell saves, the failure that blanks the reader). Other shell entries
   are existence-checked only; the precache is just these shell files and the ~90
   script assets are runtime-cached, so activate stays cheap. */
function entrySound(asset, res) {
  if (!res) return Promise.resolve(false);
  if (asset !== "index.html") return Promise.resolve(true);
  return res.clone().text().then(function (t) { return t.length > 1000; }, function () { return false; });
}

function assetHref(asset) { return new URL(asset, self.location.href).href; }

function findMissing(cache) {
  return cache.keys().then(function (keys) {
    var have = {};
    keys.forEach(function (k) { have[k.url] = true; });
    return Promise.all(ASSETS.map(function (asset) {
      if (!have[assetHref(asset)]) return Promise.resolve(asset);
      return cache.match(asset, { ignoreSearch: true }).then(function (res) {
        return entrySound(asset, res).then(function (ok) { return ok ? null : asset; });
      }, function () { return asset; });
    })).then(function (results) {
      return results.filter(function (a) { return a !== null; });
    });
  });
}

function fetchFresh(asset) {
  return fetch(asset, { cache: "reload" }).then(function (res) {
    if (!res.ok) {
      var err = new Error("repair " + asset + " HTTP " + res.status);
      err.httpStatus = res.status;
      throw err;
    }
    return res;
  }, function (err) {
    /* fetch() itself rejected: almost certainly offline, not corruption. */
    if (err && typeof err === "object") err.network = true;
    throw err;
  });
}

function repairMissing(cache, missing) {
  var failures = [];
  var chain = Promise.resolve();
  missing.forEach(function (asset) {
    chain = chain.then(function () {
      return fetchFresh(asset).then(function (res) {
        return entrySound(asset, res).then(function (ok) {
          if (!ok) {
            var err = new Error("integrity " + asset);
            err.integrity = true;
            throw err;
          }
          return cache.put(asset, res);
        });
      }).catch(function (err) { failures.push({ asset: asset, err: err }); });
    });
  });
  return chain.then(function () { return failures; });
}

/* One bounded rebuild: delete the whole cache and re-add every asset. Never
   retried in a loop; if it fails the worker still activates (fetch-time heal
   and the next activate get another chance). Skipped when every repair
   failure was a network error, so an offline activate never destroys the
   entries that are still good. */
function selfHeal() {
  return caches.open(CACHE).then(function (cache) {
    return findMissing(cache).then(function (missing) {
      if (!missing.length) return null;
      return repairMissing(cache, missing).then(function (failures) {
        if (!failures.length) return null;
        var networkOnly = failures.every(function (f) { return f.err && f.err.network; });
        if (networkOnly) {
          console.warn("self-heal deferred (offline?): " + failures.map(function (f) { return f.asset; }).join(", "));
          return null;
        }
        console.warn("self-heal preserving good entries; retries next activate: " + failures.map(function (f) { return f.asset; }).join(", "));
        return null;
      });
    });
  });
}

function offlineFallback(url) {
  var safe = String(url).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  var html = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">" +
    "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
    "<title>Offline — NT Atlas</title></head><body style=\"font-family:system-ui,sans-serif;margin:2rem;line-height:1.5\">" +
    "<h1>You&rsquo;re offline</h1>" +
    "<p>The NT Atlas app shell (<code>index.html</code>) isn&rsquo;t in the offline cache and couldn&rsquo;t be fetched.</p>" +
    "<p>Missing: <code>" + safe + "</code></p>" +
    "<p>Reconnect and reload, and the missing pieces will be repaired automatically.</p>" +
    "</body></html>";
  return new Response(html, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () {
    return selfHeal().catch(function (err) { console.warn("self-heal skipped", err); });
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
        return res;
      }
      if (!isAsset(req.url)) return res;
      /* A precached shell asset answered not-ok (e.g. a stale HTTP-cache error
         page): retry once bypassing the HTTP cache and repair the cache copy.
         A still-not-ok retry is returned as-is, never cached. */
      return fetch(req.url, { cache: "reload" }).then(function (retry) {
        if (retry.ok) {
          e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(req, retry.clone()); }));
          return retry;
        }
        return res;
      }, function () { return res; });
    }).catch(function () {
      return caches.match("index.html", { ignoreSearch: true }).then(function (shell) {
        if (shell) return shell;
        if (req.mode === "navigate") return offlineFallback(req.url);
        return shell;
      });
    });
  }));
});
