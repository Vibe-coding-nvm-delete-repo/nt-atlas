"use strict";
/* Diagnostics + privacy panel (US-199, US-200, US-201).
   Parent integration: add <script defer src="assets/diagnostics.js"> after
   state.js/util.js, render NTApp.privacyPanelHtml() in the data/about card,
   and wire buttons (ids ntCopyDiagBtn, ntDownloadDiagBtn, ntEraseAllBtn are
   already in the panel HTML; data-card buttons elsewhere may call
   NTApp.copyDiagnostics() / NTApp.downloadDiagnostics() / NTApp.eraseAllData()).
   US-221 evidence pack: NTApp.buildEvidencePack() / NTApp.buildEvidencePackWithHash() / NTApp.downloadEvidencePack()
   and button #ntEvidencePackBtn. That button self-wires by delegation at the
   bottom of this file, so do NOT also add it to the views-missing.js wiring
   list (downloadEvidencePack also ignores repeat calls within 800ms).
   Privacy rule for this file: the bundle carries counts, sizes and device
   facts ONLY. It never copies the text of notes, chapter notes, prayers,
   journal or mnemonics, and it fetches nothing from outside services: the
   only fetches are the same-origin bundled verse-hash manifest (US-169,
   cached) and cache-only (only-if-cached) pack-check lookups;
   the service-worker BUILD_ID is not read from the page. */
window.NTApp = window.NTApp || {};

var DG_PREFIX = "nt-atlas";
function dT(key, fallback) { if (typeof NTApp.t !== "function") return fallback; var v = NTApp.t(key); return v && v !== key ? v : fallback; }
/* Known localStorage keys (inventory from assets/: state.js, bookmarks.js,
   highlights.js, prayer-tracker.js, views-memorize.js, views-missing.js).
   Purpose lines are shown in the privacy panel; present-but-unknown
   nt-atlas* keys are listed too, so the panel always lists everything. */
var DG_KNOWN_KEYS = [
  { key: "nt-atlas-v2", purpose: "Main store: flashcards, favourites, reading progress, plans, prayers, notes, and display preferences" },
  { key: "nt-atlas-v1", purpose: "Legacy main store, read only for migration to nt-atlas-v2" },
  { key: "nt-atlas-bookmarks-v1", purpose: "Bookmarked verses (reference and timestamp)" },
  { key: "nt-atlas-highlights-v1", purpose: "Verse highlights (reference to colour)" },
  { key: "nt-atlas-prayers-v1", purpose: "Mirror of your prayers kept by the prayer tracker" },
  { key: "nt-atlas-mnemonics", purpose: "Your memory hooks for verses (your own words)" },
  { key: "nt-atlas-leech", purpose: "Hard-card flags per verse" },
  { key: "nt-atlas-cloze", purpose: "Your chosen cloze phrases per verse" },
  { key: "nt-atlas-mem-prefs", purpose: "Memorize mode preference" },
  { key: "nt-atlas-preimport", purpose: "Temporary pre-import snapshot kept while an import is applied" },
  { key: "nt-atlas-care-checks", purpose: "Care & visiting checklist ticks" },
  { key: "nt-atlas-changelog-seen", purpose: "Which What's new entry you last saw" },
  { key: "nt-atlas-kids-checks", purpose: "Kids printable checklist ticks" },
  { key: "nt-atlas-lastbackup", purpose: "Day you last exported a backup" },
  { key: "nt-atlas-lastvisit", purpose: "Day you last opened the reader" },
  { key: "nt-atlas-lite-hinted", purpose: "Whether the lite-mode suggestion was shown" },
  { key: "nt-atlas-welcomed", purpose: "Whether the welcome-back note was shown" },
  { key: "nt-atlas-lite-battery-hinted", purpose: "Whether the low-battery lite suggestion was shown" },
  { key: "nt-atlas-backup-snooze", purpose: "Day until the next backup reminder" },
  { key: "nt-atlas-examen-seen", purpose: "Whether the examen introduction was shown" }
];

function dgStorage() {
  try { return typeof localStorage !== "undefined" ? localStorage : null; } catch (e) { return null; }
}
function dgEsc(s) {
  if (typeof NTApp.esc === "function") return NTApp.esc(s);
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function dgToast(msg) { if (typeof NTApp.toast === "function") NTApp.toast(msg); }
function dgOwnKeys() {
  var st = dgStorage(), out = [];
  if (!st) return out;
  try {
    for (var i = 0; i < st.length; i++) {
      var k = st.key(i);
      if (k && k.indexOf(DG_PREFIX) === 0) out.push(k);
    }
  } catch (e) { return out; }
  out.sort();
  return out;
}
function dgSizeOf(key) {
  var st = dgStorage();
  if (!st) return null;
  try {
    var v = st.getItem(key);
    return v == null ? null : v.length;
  } catch (e) { return null; }
}
function dgFmtSize(chars) {
  if (chars == null) return "unknown";
  if (chars < 1024) return chars + " chars";
  return (chars / 1024).toFixed(1) + " KB approx.";
}
/* Entry count of a stored JSON value (array length / object key count).
   Keys and values themselves are never returned. */
function dgEntryCount(key) {
  var st = dgStorage();
  if (!st) return "unknown";
  try {
    var raw = st.getItem(key);
    if (raw == null) return 0;
    var p = JSON.parse(raw);
    if (Array.isArray(p)) return p.length;
    if (p && typeof p === "object") return Object.keys(p).length;
    return "not a list";
  } catch (e) { return "unparseable"; }
}
function dgCountOf(v) {
  if (Array.isArray(v)) return v.length;
  if (v && typeof v === "object") return Object.keys(v).length;
  return 0;
}
/* Counts only from the live main store. Note/prayer text is never read out. */
function dgStoreCounts() {
  var s = NTApp.S || {};
  return {
    cards: dgCountOf(s.cards),
    favs: dgCountOf(s.favs),
    prayers: dgCountOf(s.prayers),
    readChapters: dgCountOf(s.read)
  };
}
function dgSafePref(v) {
  return (typeof v === "string" && /^[a-z0-9-]{1,20}$/i.test(v)) ? v : "unknown";
}
function dgSwControlled() {
  var swControlled = "unavailable";
  try {
    if (navigator.serviceWorker) swControlled = navigator.serviceWorker.controller ? "yes" : "no";
  } catch (e) { swControlled = "unavailable"; }
  return swControlled;
}
function dgNav() {
  if (typeof navigator === "undefined") return {};
  var c = navigator.connection || {};
  var swControlled = dgSwControlled();
  return {
    userAgent: navigator.userAgent || "unknown",
    platform: navigator.platform || "unknown",
    language: navigator.language || "unknown",
    online: typeof navigator.onLine === "boolean" ? (navigator.onLine ? "online" : "offline") : "unknown",
    connectionType: c.effectiveType || c.type || "unknown",
    swControlled: swControlled
  };
}
function dgScreenBits() {
  var out = { viewport: "unknown", screen: "unknown", dpr: "unknown" };
  if (typeof window !== "undefined") {
    if (window.innerWidth) out.viewport = window.innerWidth + "x" + window.innerHeight;
    if (window.devicePixelRatio) out.dpr = String(window.devicePixelRatio);
  }
  if (typeof screen !== "undefined" && screen.width) out.screen = screen.width + "x" + screen.height;
  return out;
}
function dgVersion() {
  if (NTApp.VERSION) return String(NTApp.VERSION);
  if (NTApp.version) return String(NTApp.version);
  return "unknown (not exposed to the page)";
}
function dgScriptureBits() {
  var books = "unknown";
  if (NTApp.NT && typeof NTApp.NT === "object") books = String(Object.keys(NTApp.NT).length) + " books loaded";
  var scripts = "unknown";
  if (typeof document !== "undefined" && document.scripts) scripts = String(document.scripts.length) + " scripts on page";
  return { books: books, scripts: scripts };
}
function dgErrorState() {
  if (NTApp.storeOK === false) return "storage save is failing (save warning shown)";
  if (NTApp.storeOK === true) return "storage saving OK";
  return "unknown";
}

/* US-199: one-tap diagnostic bundle. Version, browser, counts and error
   state only; no note, prayer or journal text, and no stored values. */
NTApp.buildDiagnostics = function () {
  var nav = dgNav(), scr = dgScreenBits(), cnt = dgStoreCounts(), src = dgScriptureBits();
  var ui = (NTApp.S && NTApp.S.ui) || {};
  var lines = [
    "NT Atlas diagnostics (US-199)",
    "generated: " + new Date().toISOString(),
    "contains: version, browser, counts and error state only — no notes, prayers or journal text",
    "",
    "App version: " + dgVersion(),
    "Service worker BUILD_ID: not read (it lives in sw.js; fetching it would need the network, so this bundle stays offline)",
    "Controlled by a service worker: " + nav.swControlled,
    "Scripture data: " + src.books,
    "Page scripts: " + src.scripts,
    "",
    "Browser: " + nav.userAgent,
    "Platform: " + nav.platform,
    "Language: " + nav.language,
    "Viewport: " + scr.viewport + "  Screen: " + scr.screen + "  Device pixel ratio: " + scr.dpr,
    "Connection: " + nav.online + " (" + nav.connectionType + ")",
    "Display preferences: font=" + dgSafePref(ui.font) + ", theme=" + dgSafePref(ui.theme) + ", size=" + dgSafePref(ui.size),
    "",
    "Counts (no stored text is included):",
    "  flashcards (cards): " + cnt.cards,
    "  favourites (favs): " + cnt.favs,
    "  prayers: " + cnt.prayers,
    "  read chapters: " + cnt.readChapters,
    "  bookmarks: " + dgEntryCount("nt-atlas-bookmarks-v1"),
    "  highlights: " + dgEntryCount("nt-atlas-highlights-v1"),
    "  mnemonics: " + dgEntryCount("nt-atlas-mnemonics"),
    "",
    "Local storage keys (sizes only, never values):"
  ];
  var keys = dgOwnKeys();
  if (!keys.length) lines.push("  (none)");
  keys.forEach(function (k) { lines.push("  " + k + ": " + dgFmtSize(dgSizeOf(k))); });
  lines.push("", "Storage error state: " + dgErrorState(), "");
  return lines.join("\n");
};

NTApp.copyDiagnostics = function () {
  var text = NTApp.buildDiagnostics();
  var done = function (ok) {
    dgToast(ok ? "Diagnostics copied. Preview first — it has no notes or prayers." : "Copy failed in this browser. Use Download instead.");
    return !!ok;
  };
  try {
    if (typeof NTApp.copyText !== "function") return Promise.resolve(done(false));
    var r = NTApp.copyText(text);
    if (r && typeof r.then === "function") return r.then(done, function () { return done(false); });
    return Promise.resolve(done(!!r));
  } catch (e) { return Promise.resolve(done(false)); }
};

NTApp.downloadDiagnostics = function () {
  try {
    if (typeof document === "undefined" || typeof Blob === "undefined" || typeof URL === "undefined") {
      dgToast("Download unavailable in this browser.");
      return false;
    }
    var blob = new Blob([NTApp.buildDiagnostics()], { type: "text/plain;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "nt-atlas-diagnostics.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    dgToast("Diagnostics downloaded (no notes or prayers in it).");
    return true;
  } catch (e) {
    dgToast("Download failed in this browser.");
    return false;
  }
};

/* US-221 evidence pack: build/version, storage inventory, counts, ui settings, checks, network, update mechanism, licence — counts/sizes ONLY, as US-199.
   Hash: buildEvidencePackWithHash()/downloadEvidencePack() stamp packHash {algorithm,value,status} + manifest (filename+hash+buildId) over canonicalEvidenceJson (sorted keys, packHash/manifest excluded) via crypto.subtle, else status "unavailable". */
function dgBuildInfo() {
  if (typeof NTApp.BUILD_ID === "string" && NTApp.BUILD_ID) return { buildId: NTApp.BUILD_ID, source: "NTApp.BUILD_ID" };
  try {
    if (typeof BUILD_ID === "string" && BUILD_ID) return { buildId: BUILD_ID, source: "global BUILD_ID (sw.js)" };
  } catch (e) { /* fall through to the data-pack version */ }
  var pack = NTApp.DATA_PACK || {};
  if (pack.version != null && String(pack.version)) return { buildId: null, source: "NTApp.DATA_PACK.version (service-worker BUILD_ID is not exposed to the page)" };
  return { buildId: null, source: "not exposed to the page (no BUILD_ID or DATA_PACK version exposed)" };
}
function dgUiSnapshot() {
  var ui = (NTApp.S && NTApp.S.ui) || {};
  var out = { font: dgSafePref(ui.font), theme: dgSafePref(ui.theme), size: dgSafePref(ui.size) };
  ["newLimit", "reviewLimit", "weeklyGoal", "comebackCap"].forEach(function (k) {
    if (typeof ui[k] === "number" && isFinite(ui[k])) out[k] = ui[k];
  });
  if (typeof ui.comeback === "boolean") out.comeback = ui.comeback;
  return out;
}
function dgStorageInventory() {
  var seen = {}, keys = [];
  DG_KNOWN_KEYS.forEach(function (e) { seen[e.key] = 1; keys.push(e.key); });
  dgOwnKeys().forEach(function (k) { if (!seen[k]) keys.push(k); });
  return keys.map(function (k) {
    var size = dgSizeOf(k);
    return { key: k, purpose: dgPurposeOf(k), present: size != null, sizeChars: size, entries: dgEntryCount(k) };
  });
}
function dgLicenceInfo() {
  var pack = NTApp.DATA_PACK;
  if (!pack || !Array.isArray(pack.includes)) return null;
  return pack.includes.map(function (g) {
    return { group: String((g && g.group) || "unknown"), licence: String((g && g.licence) || "unknown") };
  });
}
function dgChecksResult() {
  var names = ["diagnosticsChecks", "runDiagnosticsChecks", "runChecks"];
  for (var i = 0; i < names.length; i++) {
    if (typeof NTApp[names[i]] !== "function") continue;
    try {
      var r = NTApp[names[i]]();
      if (r && typeof r.then === "function") return { source: names[i], result: null, note: "checks API returned a promise; result not awaited" };
      return { source: names[i], result: r === undefined ? null : r };
    } catch (e) { return { source: names[i], result: null, error: "checks API failed" }; }
  }
  return null;
}
function dgCanon(v) { if (v === undefined) return "null"; if (Array.isArray(v)) return "[" + v.map(dgCanon).join(",") + "]"; if (v && typeof v === "object") return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + dgCanon(v[k]); }).join(",") + "}"; return JSON.stringify(v); }
NTApp.canonicalEvidenceJson = function (pack) { var c = {}; Object.keys(pack || {}).forEach(function (k) { if (k !== "packHash" && k !== "manifest") c[k] = pack[k]; }); return dgCanon(c); };
NTApp.evidencePackHash = function (pack) { if (!dgCryptoOk()) return Promise.resolve({ algorithm: "sha256", value: null, status: "unavailable" }); return dgSha256Hex(NTApp.canonicalEvidenceJson(pack)).then(function (hex) { return { algorithm: "sha256", value: hex, status: "ok" }; }, function () { return { algorithm: "sha256", value: null, status: "unavailable" }; }); };
function dgStampEvidencePack(pack, hash) { pack.packHash = hash; pack.manifest = "filename: nt-atlas-evidence-pack-" + (hash && hash.value ? hash.value.slice(0, 12) : "unavailable") + ".json\nsha256: " + (hash && hash.value ? hash.value : "unavailable") + "\nbuildId: " + (pack.app && pack.app.buildId ? pack.app.buildId : "unknown") + "\ncanonical: sorted-keys JSON excluding packHash and manifest"; return pack; }
NTApp.buildEvidencePackWithHash = function () { var pack = NTApp.buildEvidencePack(); return NTApp.evidencePackHash(pack).then(function (h) { return dgStampEvidencePack(pack, h); }); };
NTApp.evidencePackStale = function (pack, buildId) { var packId = pack && pack.app ? pack.app.buildId : null, current = buildId || NTApp.BUILD_ID; if (!packId || packId === "unknown" || !current || current === "unknown") return false; return packId !== current; }; /* US-221: null/unknown buildId on either side is NOT stale (unknown != stale); current defaults to NTApp.BUILD_ID when present. */
NTApp.buildEvidencePack = function () {
  var build = dgBuildInfo(), cnt = dgStoreCounts(), pack = NTApp.DATA_PACK || {};
  return {
    pack: "NT Atlas evidence pack",
    story: "US-221",
    generatedAt: new Date().toISOString(),
    contains: "build/version, storage inventory, counts and ui settings only — no notes, prayers or journal text",
    app: {
      name: "NT Atlas",
      version: dgVersion(),
      buildId: build.buildId,
      buildIdSource: build.source,
      dataPack: {
        name: pack.name != null ? String(pack.name) : "unknown",
        version: pack.version != null ? String(pack.version) : "unknown"
      }
    },
    storageKeys: dgStorageInventory(),
    storeSummary: {
      cards: cnt.cards,
      favs: cnt.favs,
      prayers: cnt.prayers,
      readChapters: cnt.readChapters,
      bookmarks: dgEntryCount("nt-atlas-bookmarks-v1"),
      highlights: dgEntryCount("nt-atlas-highlights-v1"),
      mnemonics: dgEntryCount("nt-atlas-mnemonics")
    },
    settings: dgUiSnapshot(),
    checks: dgChecksResult(),
    storageErrorState: dgErrorState(),
    network: {
      outboundRequests: "none initiated by the app (no analytics, no tracking; works fully offline after load)",
      accounts: "none",
      subprocessors: "none"
    },
    updateMechanism: "Service-worker BUILD_ID cache versioning (sw.js): a new worker waits until the reader accepts the in-app update prompt, then activates and deletes old caches.",
    licence: dgLicenceInfo(), packHash: { algorithm: "sha256", value: null, status: "unavailable", note: "sync builder; stamped via buildEvidencePackWithHash/downloadEvidencePack when WebCrypto is available" }, manifest: "unstamped sync pack (see packHash)"
  };
};
var dgLastEvidenceAt = 0;
NTApp.downloadEvidencePack = function () {
  var now = Date.now();
  if (now - dgLastEvidenceAt < 800) return true;
  try {
    if (typeof document === "undefined" || typeof Blob === "undefined" || typeof URL === "undefined") {
      dgToast("Download unavailable in this browser.");
      return false;
    }
    dgLastEvidenceAt = now;
    NTApp.buildEvidencePackWithHash().then(function (pack) {
      try {
        var blob = new Blob([JSON.stringify(pack, null, 2)], { type: "application/json;charset=utf-8" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "nt-atlas-evidence-pack-" + (pack.packHash && pack.packHash.value ? pack.packHash.value.slice(0, 12) : "unavailable") + ".json";
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
        dgToast("Evidence pack downloaded (no notes or prayers in it).");
      } catch (e2) { dgToast("Download failed in this browser."); }
    });
    return true;
  } catch (e) {
    dgToast("Download failed in this browser.");
    return false;
  }
};
/* The evidence button lives in panel HTML rendered by other files, so wire
   it by delegation here instead of relying on the views-missing.js list. */
var dgEvidenceWired = false;
function dgClosestId(t, id) { if (t && typeof t.closest === "function") return t.closest(id); return t && t.id === id.slice(1) ? t : null; }
function dgWireEvidenceBtn() {
  if (dgEvidenceWired || typeof document === "undefined" || typeof document.addEventListener !== "function") return; dgEvidenceWired = true;
  document.addEventListener("click", function (ev) { var t = ev && ev.target, btn = dgClosestId(t, "#ntEvidencePackBtn"), vbtn = dgClosestId(t, "#ntVerifyTextBtn"), pbtn = dgClosestId(t, "#ntOfflinePackBtn"), rbtn = dgClosestId(t, "[data-remove-book]");
    if (btn) NTApp.downloadEvidencePack(); if (vbtn) NTApp.verifyBundledText(); if (pbtn) NTApp.checkOfflinePack(); if (rbtn && typeof NTApp.removeBookData === "function") NTApp.removeBookData(rbtn.getAttribute("data-remove-book")); });
}
dgWireEvidenceBtn();

/* US-201: removes every nt-atlas* localStorage key (and nothing else).
   Returns how many keys were removed. Other in-memory copies in already
   loaded modules can re-save on the next edit, so the toast asks for a
   reload to finish; downloaded backup files are never deleted. */
NTApp.eraseAllData = function () {
  var btn = typeof document !== "undefined" ? document.getElementById("ntEraseAllBtn") : null;
  if (btn && btn.getAttribute("data-armed") !== "1") { btn.setAttribute("data-armed", "1"); btn.textContent = dT("diag.eraseArm", "Tap again to erase everything"); dgToast("Erase everything stored by NT Atlas? This cannot be undone. Tap Erase again to confirm."); return 0; }
  var st = dgStorage();
  if (!st) { dgToast("Storage is unavailable in this browser."); return 0; }
  var keys = dgOwnKeys(), removed = 0;
  keys.forEach(function (k) {
    try { st.removeItem(k); removed++; } catch (e) { /* counted below by re-check */ }
  });
  var left = dgOwnKeys().length;
  removed = keys.length - left;
  if (left) dgToast("Erase incomplete: " + left + " item(s) could not be removed.");
  else dgToast("Erased " + removed + " nt-atlas item(s). Reloading so nothing held in memory can bring it back…");
  if (!left && typeof location !== "undefined" && location.reload) location.reload();
  return removed;
};

function dgPurposeOf(key) {
  for (var i = 0; i < DG_KNOWN_KEYS.length; i++) {
    if (DG_KNOWN_KEYS[i].key === key) return DG_KNOWN_KEYS[i].purpose;
  }
  return "Stored by an NT Atlas feature (not in the known list above)";
}
function dgPrivacyRows() {
  var seen = {}, rows = [];
  DG_KNOWN_KEYS.forEach(function (e) { seen[e.key] = 1; rows.push(e.key); });
  dgOwnKeys().forEach(function (k) { if (!seen[k]) rows.push(k); });
  return rows.map(function (k) {
    var size = dgSizeOf(k);
    var state = size == null ? "not stored" : dgFmtSize(size) + " · " + dgEntryCount(k) + " entries";
    return "<tr><td><code>" + dgEsc(k) + "</code></td><td>" + dgEsc(dgPurposeOf(k)) + "</td><td>" + dgEsc(state) + "</td></tr>";
  }).join("");
}

/* US-169: manifest fetched same-origin once (cached on success; a null
   result is not cached, so a later call can retry); verify = crypto.subtle
   SHA-256 over NTApp.normalizeVerseText (JS mirror of builder clean()), in
   manifest order, yielding every 2000 verses. Verify button self-wires above. */
var dgManifestPromise = null, dgVerifying = false;
NTApp.normalizeVerseText = function (t) { return String(t == null ? "" : t).replace(/\s+/g, " ").trim().replace(/([a-z])([A-Z])/g, "$1 $2"); };
function dgFmtNum(n) { return Number(n).toLocaleString("en-US"); }
function dgFmtBytes(b) { if (b == null || !isFinite(b)) return "unknown"; if (b < 1024) return b + " B"; return b < 1048576 ? (b / 1024).toFixed(1) + " KB" : (b / 1048576).toFixed(1) + " MB"; }
function dgVerseCount() { var nt = NTApp.NT, out = 0; if (!nt || typeof nt !== "object") return null; Object.keys(nt).forEach(function (c) { var ch = nt[c] && nt[c].chapters; if (ch) Object.keys(ch).forEach(function (k) { out += Object.keys(ch[k] || {}).length; }); }); return out; }
function dgLookupVerse(ref) { var s = String(ref), sp = s.indexOf(" "), ci = sp < 0 ? -1 : s.indexOf(":", sp); if (sp < 1 || ci < 1) return undefined; var book = NTApp.NT && NTApp.NT[s.slice(0, sp)], ch = book && book.chapters && book.chapters[s.slice(sp + 1, ci)]; return ch ? ch[s.slice(ci + 1)] : undefined; }
function dgLoadManifest() { if (dgManifestPromise) return dgManifestPromise; if (typeof fetch !== "function") return Promise.resolve(null); dgManifestPromise = fetch("assets/verse-hashes.json", { credentials: "same-origin" }).then(function (r) { if (!r.ok) throw new Error("manifest HTTP " + r.status); return r.json(); }).then(function (m) { var out = m && m.verses && typeof m.verses === "object" ? m : null; if (!out) dgManifestPromise = null; return out; }, function () { dgManifestPromise = null; return null; }); return dgManifestPromise; }
function dgCryptoOk() { try { return typeof crypto !== "undefined" && !!crypto.subtle && typeof crypto.subtle.digest === "function" && typeof TextEncoder !== "undefined"; } catch (e) { return false; } }
function dgSha256Hex(text) { return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }); }
function dgSetText(id, text) { if (typeof document === "undefined") return; var el = document.getElementById(id); if (el) el.textContent = text; }
function dgSetBtnDisabled(dis) { if (typeof document === "undefined") return; var b = document.getElementById("ntVerifyTextBtn"); if (b) { b.disabled = false; if (typeof b.setAttribute === "function") b.setAttribute("aria-disabled", dis ? "true" : "false"); if (!dis && typeof b.focus === "function") b.focus(); } }
function dgYield() { return new Promise(function (r) { setTimeout(r, 0); }); }
function dgRefreshStorage() { var unavailable = "storage estimate unavailable in this browser"; if (typeof NTApp.storageStatus !== "function") { dgSetText("ntDataPackStorage", unavailable); return; }
  NTApp.storageStatus().then(function (r) { if (!r || !r.supported || !r.estimate) { dgSetText("ntDataPackStorage", unavailable); return; } dgSetText("ntDataPackStorage", dgFmtBytes(r.estimate.usage) + " used of " + dgFmtBytes(r.estimate.quota) + " quota" + (r.persisted == null ? "" : ", persisted: " + (r.persisted ? "yes" : "no"))); }, function () { dgSetText("ntDataPackStorage", unavailable); }); }
function dgRefreshDataPackCard() {
  dgLoadManifest().then(function (m) { dgSetText("ntDataPackManifest", m ? "present (" + dgFmtNum(Object.keys(m.verses).length) + " verse hashes)" : "absent or unreadable here — verification needs it"); });
  dgRefreshStorage(); dgRefreshBookStorage(); dgRefreshReadyOffline();
}
function dgScheduleDataPackCard() { var run = function () { dgRefreshDataPackCard(); }; if (typeof setTimeout === "function") setTimeout(run, 0); else run(); }
function dgVerifyFinish(result, finalText) { dgVerifying = false; dgSetBtnDisabled(false); dgSetText("ntVerifyStatus", finalText); if (!result || !result.ok) dgToast("Bundled-text verification did not pass — see the status line for details."); return result; }
function dgRunVerify(manifest) {
  var refs = Object.keys(manifest.verses), i = 0;
  function fail(ref, checked, detail) { return dgVerifyFinish({ ok: false, ref: ref, checked: checked }, "First mismatch: " + ref + " — " + detail + " Checked " + dgFmtNum(checked) + " of " + dgFmtNum(refs.length) + " verses."); }
  function step() {
    if (i >= refs.length) {
      var live = dgVerseCount();
      if (live !== refs.length) return dgVerifyFinish({ ok: false, reason: "count", checked: i, live: live }, "All " + dgFmtNum(refs.length) + " manifest verses match, but the bundled text has " + dgFmtNum(live) + " verses (count mismatch).");
      return dgVerifyFinish({ ok: true, checked: i }, dgFmtNum(i) + " verses match the manifest.");
    }
    var ref = refs[i], text = dgLookupVerse(ref);
    if (typeof text !== "string") return Promise.resolve(fail(ref, i, "verse missing from bundled text"));
    return dgSha256Hex(NTApp.normalizeVerseText(text)).then(function (hex) {
      if (hex !== manifest.verses[ref]) return fail(ref, i + 1, "bundled text does not match its manifest hash (" + hex.slice(0, 12) + "… ≠ " + String(manifest.verses[ref]).slice(0, 12) + "…)");
      i++; if (i % 2000 === 0) { dgSetText("ntVerifyStatus", "Verifying bundled text… " + dgFmtNum(i) + " of " + dgFmtNum(refs.length) + " verses."); return dgYield().then(step); }
      return step();
    });
  }
  return step();
}
NTApp.verifyBundledText = function () {
  if (dgVerifying) return Promise.resolve({ ok: false, reason: "already-running" });
  if (!dgCryptoOk()) return Promise.resolve(dgVerifyFinish({ ok: false, unsupported: true }, "Verify unavailable: this browser/context has no WebCrypto SHA-256 (crypto.subtle needs a secure context such as HTTPS or localhost), so the bundled text cannot be checked here."));
  if (!NTApp.NT) return Promise.resolve(dgVerifyFinish({ ok: false, reason: "no-text" }, "Bundled text is not loaded, so there is nothing to verify."));
  dgVerifying = true; dgSetBtnDisabled(true); dgSetText("ntVerifyStatus", "Verifying bundled text…");
  return dgLoadManifest().then(function (m) { if (!m) return dgVerifyFinish({ ok: false, reason: "no-manifest" }, "No verse-hash manifest could be loaded (assets/verse-hashes.json), so the bundled text cannot be verified here."); return dgRunVerify(m); }).then(null, function () { return dgVerifyFinish({ ok: false, reason: "error" }, "Verification failed unexpectedly in this browser."); });
};

/* US-169 remainder: airplane-mode pack check, CACHE ONLY (Cache Storage match,
   else fetch cache:"only-if-cached"; never network). "ready" = present in cache
   (verse-hashes.json also parseable), not a hash verdict — Verify above is that. */ var dgPackChecking = false;
function dgPackPaths() { var seen = {}, out = []; var add = function (p) { if (p && !seen[p]) { seen[p] = 1; out.push(p); } }; add("assets/verse-hashes.json"); ((NTApp.DATA_PACK && NTApp.DATA_PACK.includes) || []).forEach(function (g) { ((g && g.files) || []).forEach(function (f) { add(f); }); }); return out; }
function dgFetchCached(path) { if (typeof fetch !== "function") return Promise.resolve(null); return fetch(path, { cache: "only-if-cached", credentials: "same-origin", mode: "same-origin" }).then(function (r) { return r && r.ok ? r : null; }, function () { return null; }); }
function dgCacheLookup(path) { if (typeof caches === "undefined" || !caches.match) return dgFetchCached(path); try { return caches.match(path, { ignoreSearch: true }).then(function (hit) { return hit || dgFetchCached(path); }, function () { return dgFetchCached(path); }); } catch (e) { return dgFetchCached(path); } }
function dgPackReady(path, res) { if (!res) return Promise.resolve({ path: path, status: "not-ready", detail: "not in offline cache" }); if (path !== "assets/verse-hashes.json") return Promise.resolve({ path: path, status: "ready", detail: "in offline cache" }); return res.clone().text().then(function (tx) { try { return { path: path, status: "ready", detail: "in offline cache (" + dgFmtNum(Object.keys(JSON.parse(tx).verses).length) + " verse hashes)" }; } catch (e) { return { path: path, status: "not-ready", detail: "cached copy is unparseable" }; } }, function () { return { path: path, status: "not-ready", detail: "cached copy unreadable" }; }); }
function dgCheckPackItem(path) { return dgCacheLookup(path).then(function (res) { return dgPackReady(path, res).then(null, function () { return { path: path, status: "not-ready", detail: "cached copy unreadable" }; }); }, function () { return { path: path, status: "not-ready", detail: "cache lookup failed" }; }); } function dgPackBtnDisabled(dis) { if (typeof document === "undefined") return; var b = document.getElementById("ntOfflinePackBtn"); if (b) { b.disabled = false; if (typeof b.setAttribute === "function") b.setAttribute("aria-disabled", dis ? "true" : "false"); if (!dis && typeof b.focus === "function") b.focus(); } }
function dgRenderPackCheck(items) { var ready = items.filter(function (i) { return i.status === "ready"; }).length, all = ready === items.length; dgSetText("ntReadyOffline", dgReadyText(ready, items.length)); dgSetText("ntOfflinePackResults", items.map(function (i) { return i.status + " — " + i.path + " (" + i.detail + ")"; }).join("\n")); dgSetText("ntOfflinePackStatus", "Offline pack check (cache only, no network): " + ready + " of " + items.length + " items ready." + (all ? " Ready offline for these items." : " Items named not-ready are not in this browser's offline cache — visit once while online so the service worker caches them, then re-check here in airplane mode.")); return { ok: all, ready: ready, total: items.length, items: items }; }
NTApp.checkOfflinePack = function () { if (dgPackChecking) return Promise.resolve({ ok: false, reason: "already-running" }); var paths = dgPackPaths(); if (!paths.length) return Promise.resolve({ ok: false, reason: "no-items", items: [] }); dgPackChecking = true; dgPackBtnDisabled(true); dgSetText("ntOfflinePackStatus", "Checking the offline cache (no network is used)…"); return Promise.all(paths.map(dgCheckPackItem)).then(function (items) { dgPackChecking = false; dgPackBtnDisabled(false); var result = dgRenderPackCheck(items); if (!result.ok) dgToast("Offline pack check: some items are not in the offline cache — see the list for details."); return result; }, function () { dgPackChecking = false; dgPackBtnDisabled(false); dgSetText("ntOfflinePackStatus", "Offline pack check failed unexpectedly in this browser."); return { ok: false, reason: "error", items: [] }; }); };
/* US-169 tails: per-book storage/remove, Ready-offline indicator, printed key-passage links. Remove deletes only that book file's Cache Storage entries and unloads its in-memory text (stub restored, search index invalidated via onBookDataLoaded); progress/notes are untouched and the book re-downloads when next opened online. */ function dgBookFile(id) { var idx = NTApp.NT_INDEX && NTApp.NT_INDEX[id]; return idx && idx.file ? idx.file : "assets/nt-data-" + id + ".js"; } function dgBookVerses(id) { var idx = NTApp.NT_INDEX && NTApp.NT_INDEX[id]; if (idx && typeof idx.verses === "number") return idx.verses; var b = NTApp.NT && NTApp.NT[id], n = 0; if (b && b.chapters) Object.keys(b.chapters).forEach(function (c) { n += Object.keys(b.chapters[c] || {}).length; }); return n; } function dgBookName(id) { var b = typeof NTApp.bookById === "function" ? NTApp.bookById(id) : null; return b && b.name ? b.name : id; } function dgBookLoaded(id) { return typeof NTApp.bookDataLoaded === "function" ? !!NTApp.bookDataLoaded(id) : false; } function dgBookRowHtml(r) { var st = r.cached == null ? "cache unknown" : r.cached ? "in offline cache" : "not in offline cache"; return "<tr><td>" + dgEsc(r.name) + "</td><td>" + dgFmtNum(r.verses) + " verses</td><td>" + dgEsc((r.loaded ? "loaded" : "not loaded") + " · " + st) + "</td><td><button type='button' class='btn tonal' data-remove-book='" + dgEsc(r.id) + "' aria-label='Remove downloaded data for " + dgEsc(r.name) + "'>Remove</button></td></tr>"; } function dgBookRowsHtml(rows) { return "<div class='scrollx book-storage-scrollx'><table class='book-storage-table'><thead><tr><th>Book</th><th>Verses</th><th>Status</th><th aria-label='Remove'></th></tr></thead><tbody>" + rows.map(dgBookRowHtml).join("") + "</tbody></table></div>"; } NTApp.bookStorageRows = function () { var order = NTApp.NT_ORDER && NTApp.NT_ORDER.length ? NTApp.NT_ORDER : Object.keys(NTApp.NT || {}); return order.map(function (id) { return { id: id, name: dgBookName(id), verses: dgBookVerses(id), file: dgBookFile(id), loaded: dgBookLoaded(id), cached: null }; }); }; NTApp.bookStorageStatus = function () { var rows = NTApp.bookStorageRows(); return Promise.all(rows.map(function (r) { return dgCacheLookup(r.file).then(function (res) { r.cached = !!res; return r; }, function () { r.cached = false; return r; }); })).then(function () { return rows; }); }; function dgRefreshBookStorage() { if (typeof document === "undefined" || !document.getElementById) return; var host = document.getElementById("ntBookStorage"); if (!host) return; NTApp.bookStorageStatus().then(function (rows) { if (document.getElementById("ntBookStorage") === host) host.innerHTML = dgBookRowsHtml(rows); }, function () { if (document.getElementById("ntBookStorage") === host) host.textContent = "Book storage status unavailable in this browser."; }); } function dgReadyText(ready, total) { return total && ready === total ? "Ready offline ✓ — all " + total + " pack item(s) are in this browser's service-worker cache." : "Not fully ready offline — " + ready + " of " + total + " pack item(s) in the service-worker cache. Run the offline pack check below to name the missing items."; } function dgRefreshReadyOffline() { var paths = dgPackPaths(); return Promise.all(paths.map(dgCheckPackItem)).then(function (items) { var ready = items.filter(function (i) { return i.status === "ready"; }).length; dgSetText("ntReadyOffline", dgReadyText(ready, items.length)); return { ready: ready, total: items.length }; }, function () { dgSetText("ntReadyOffline", "Ready-offline status unavailable in this browser."); return { ready: 0, total: paths.length }; }); } function dgStubFor(cur) { var chapters = {}; if (cur && cur.chapters) Object.keys(cur.chapters).forEach(function (c) { var vs = {}; Object.keys(cur.chapters[c] || {}).forEach(function (v) { vs[v] = ""; }); chapters[c] = vs; }); return { chapters: chapters, headings: {}, paras: {}, _stub: true }; } function dgDeleteFromCaches(file) { if (typeof caches === "undefined" || !caches.keys || !caches.open) return Promise.resolve(0); var suffix = "/" + file; var sum = function (xs) { return xs.reduce(function (a, b) { return a + b; }, 0); }; return caches.keys().then(function (names) { return Promise.all(names.map(function (n) { return caches.open(n).then(function (c) { return c.keys().then(function (keys) { var hits = keys.filter(function (k) { return k.url && k.url.slice(-suffix.length) === suffix; }); return Promise.all(hits.map(function (k) { return c.delete(k).then(function (ok) { return ok ? 1 : 0; }, function () { return 0; }); })).then(sum, function () { return 0; }); }, function () { return 0; }); }, function () { return 0; }); })).then(sum, function () { return 0; }); }, function () { return 0; }); } NTApp.removeBookData = function (id) { id = String(id || "").toUpperCase(); if (typeof NTApp.bookById !== "function" || !NTApp.bookById(id)) { dgToast("Unknown book — nothing removed."); return Promise.resolve({ ok: false, reason: "unknown-book" }); } var wasLoaded = dgBookLoaded(id); return dgDeleteFromCaches(dgBookFile(id)).then(function (removed) { if (NTApp._loadedBooks) delete NTApp._loadedBooks[id]; if (NTApp._bookDataPromises) delete NTApp._bookDataPromises[id]; if (NTApp._vcountCache) delete NTApp._vcountCache[id]; if (NTApp.NT && NTApp.NT[id]) NTApp.NT[id] = dgStubFor(NTApp.NT[id]); try { if (typeof NTApp.onBookDataLoaded === "function") NTApp.onBookDataLoaded(id); } catch (e) { /* index invalidation is best-effort */ } dgToast(dgBookName(id) + " removed: " + removed + " cache entr" + (removed === 1 ? "y" : "ies") + " deleted" + (wasLoaded ? " and loaded text unloaded" : "") + ". It re-downloads next time you open it online. Your progress and notes are untouched."); dgRefreshBookStorage(); dgRefreshReadyOffline(); return { ok: true, id: id, removed: removed, wasLoaded: wasLoaded }; }); }; var DG_KEY_PASSAGES = [["JHN", 3, 16, "John 3:16 — God so loved the world"], ["ROM", 8, 28, "Romans 8:28 — all things for good"], ["PHP", 4, 13, "Philippians 4:13 — strength for every season"], ["JHN", 1, 1, "John 1:1 — in the beginning, the Word"], ["ROM", 8, 38, "Romans 8:38 — nothing separates us from God's love"], ["1JN", 4, 19, "1 John 4:19 — we love because he first loved us"]]; function dgSlugFor(id) { return dgBookName(id).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); } function dgKeyPassageUrl(id, ch, v) { var slug = dgSlugFor(id), base = null, origin = ""; try { base = typeof NTApp.cleanChapterBase === "function" ? NTApp.cleanChapterBase() : null; } catch (e) { base = null; } try { origin = (typeof location !== "undefined" && location.origin) || ""; } catch (e) { origin = ""; } if (base && origin) return origin + base + slug + "/" + ch + "/#" + slug + "-" + ch + "-" + v; if (origin && typeof location !== "undefined" && location.pathname) return origin + location.pathname + "#read/" + slug + "/" + ch + "/" + v; return "#read/" + slug + "/" + ch + "/" + v; } function dgEnsurePrintStyle() { if (typeof document === "undefined" || !document.head || document.getElementById("ntPrintLinksStyle")) return; var st = document.createElement("style"); st.id = "ntPrintLinksStyle"; st.textContent = "@media screen{.nt-print-links{display:none!important}}@media print{.nt-print-links{display:block!important;margin-top:12pt}}"; document.head.appendChild(st); } NTApp.keyPassageLinksHtml = function () { dgEnsurePrintStyle(); var items = DG_KEY_PASSAGES.map(function (p) { var url = dgKeyPassageUrl(p[0], p[1], p[2]); return "<li>" + dgEsc(p[3]) + " — <a href='" + dgEsc(url) + "'>" + dgEsc(url) + "</a></li>"; }).join(""); return "<div class='nt-print-links'><h4>Key passages (printed links)</h4><p>Clean links to key passages — shown only in print, so a paper copy still points to the passage:</p><ul>" + items + "</ul></div>"; };
/* US-200/US-201 privacy panel. The statement is deliberately plain; the
   table is computed live from this browser's storage. */
NTApp.privacyPanelHtml = function () {
  dgScheduleDataPackCard();
  var dgPackVerses = dgVerseCount();
  return "<div class='card'><h3>Privacy: what stays on this device</h3>" +
    "<p><b>No analytics, no tracking, fully offline.</b> NT Atlas sends no data anywhere: " +
    "no analytics and no account are involved, and nothing you read, highlight, bookmark or write leaves this device. " +
    "Once the app has loaded it works fully offline, and it makes no requests to outside services. " +
    "The only copy of your notes and prayers is on this device unless you export a backup yourself.</p>" +
    "<p>Everything NT Atlas stores lives in this browser under the local keys below. Sizes are approximate and counted live; " +
    "entry counts never show the stored words themselves.</p>" +
    "<div class='scrollx'><table><thead><tr><th>" + dT("diag.storageKeyHeader", "Storage key") + "</th><th>" + dT("diag.whatItHoldsHeader", "What it holds") + "</th><th>" + dT("diag.hereNowHeader", "Here, now") + "</th></tr></thead><tbody>" +
    dgPrivacyRows() +
    "</tbody></table></div>" +
    "<p><b>Backups:</b> a backup file you download (<code>nt-atlas-backup.json</code>) includes your prayers, notes and other study data. " +
    "Treat it like a diary. Erasing here removes data from this browser only; it cannot delete backup files you already downloaded. Erasing asks you to tap Erase twice, then reloads the page so nothing held in memory can bring data back.</p>" +
    "<p><button type='button' id='ntEraseAllBtn' data-action='erase-all-data' style='min-height:44px;padding:8px 16px;font:inherit;font-weight:700;border:2px solid #b3261e;color:#b3261e'>" + dT("diag.eraseAll", "Erase everything stored by NT Atlas") + "</button></p>" +
    "<h4>Diagnostic bundle (US-199)</h4>" +
    "<p>Counts, sizes, version and browser facts only — no notes, prayers or journal text. This preview is exactly what Copy and Download share:</p>" +
    "<pre id='ntDiagPreview' role='group' tabindex='0' aria-label='" + dgEsc(dT("diag.diagPreviewLabel", "Diagnostics preview")) + "' style='white-space:pre-wrap;word-break:break-word;max-height:40vh;overflow:auto'>" + dgEsc(NTApp.buildDiagnostics()) + "</pre>" +
    "<p><button type='button' id='ntCopyDiagBtn' data-action='copy-diagnostics' style='min-height:44px;padding:8px 16px;font:inherit;font-weight:700'>" + dT("diag.copyDiagnostics", "Copy diagnostics") + "</button> " +
    "<button type='button' id='ntDownloadDiagBtn' data-action='download-diagnostics' style='min-height:44px;padding:8px 16px;font:inherit;font-weight:700'>" + dT("diag.downloadDiagnostics", "Download diagnostics") + "</button></p>" +
    "<h4>Evidence pack (US-221)</h4>" +
    "<p>For an IT or procurement reviewer: a JSON pack with the build/version, every storage key and its size, store counts, ui settings, network/account status, update mechanism and content licences. Counts and sizes only — no notes, prayers or journal text. The downloaded pack is stamped with a SHA-256 pack hash (labelled unavailable where WebCrypto is absent) in the pack, its filename and its manifest text.</p>" +
    "<p><button type='button' id='ntEvidencePackBtn' data-action='download-evidence-pack' style='min-height:44px;padding:8px 16px;font:inherit;font-weight:700'>" + dT("diag.downloadEvidence", "Download evidence pack") + "</button></p>" +
    "<h4>Data pack &amp; bundled-text integrity (US-169)</h4><p>Dataset: " + dgEsc((NTApp.DATA_PACK && NTApp.DATA_PACK.name) || "unknown") + " v" + dgEsc((NTApp.DATA_PACK && NTApp.DATA_PACK.version) || "unknown") + " · " + (dgPackVerses == null ? "verse count unknown" : dgFmtNum(dgPackVerses) + " verses") + " · Manifest (<code>assets/verse-hashes.json</code>): <span id='ntDataPackManifest'>checking…</span> · Storage: <span id='ntDataPackStorage'>checking…</span></p>" +
"<p><button type='button' id='ntVerifyTextBtn' data-action='verify-bundled-text' style='min-height:44px;padding:8px 16px;font:inherit;font-weight:700'>" + dT("diag.verifyBundledText", "Verify bundled text") + "</button></p><p id='ntVerifyStatus' role='status' aria-live='polite'>Not verified yet in this visit. Verification recomputes the SHA-256 of every bundled verse in this browser and compares it with the manifest; nothing is sent anywhere.</p><p><button type='button' id='ntOfflinePackBtn' data-action='check-offline-pack' style='min-height:44px;padding:8px 16px;font:inherit;font-weight:700'>" + dT("diag.checkOfflinePack", "Check offline pack (airplane mode)") + "</button></p><p id='ntOfflinePackStatus' role='status' aria-live='polite'>Offline pack not checked yet in this visit. The check reads only this browser's offline cache (Cache Storage, else an only-if-cached fetch) and names each pack item ready or not-ready; it uses no network.</p><pre id='ntOfflinePackResults' role='group' tabindex='0' aria-label='" + dgEsc(dT("diag.offlinePackResultsLabel", "Offline pack check results")) + "' style='white-space:pre-wrap;word-break:break-word;max-height:40vh;overflow:auto'></pre>" + "<p id='ntReadyOffline' role='status' aria-live='polite'>Ready-offline status: checking the service-worker cache…</p>" + "<h4>Per-book storage (US-169)</h4><p class='muted'>Loaded text and service-worker cache, book by book. Remove deletes that book's cache entries and unloads its text here (progress and notes untouched); it re-downloads next time you open it online.</p><div id='ntBookStorage'>Checking book storage…</div>" + NTApp.keyPassageLinksHtml() +
    "</div>";
};
