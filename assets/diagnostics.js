"use strict";
/* Diagnostics + privacy panel (US-199, US-200, US-201).
   Parent integration: add <script defer src="assets/diagnostics.js"> after
   state.js/util.js, render NTApp.privacyPanelHtml() in the data/about card,
   and wire buttons (ids ntCopyDiagBtn, ntDownloadDiagBtn, ntEraseAllBtn are
   already in the panel HTML; data-card buttons elsewhere may call
   NTApp.copyDiagnostics() / NTApp.downloadDiagnostics() / NTApp.eraseAllData()).
   Privacy rule for this file: the bundle carries counts, sizes and device
   facts ONLY. It never copies the text of notes, chapter notes, prayers,
   journal or mnemonics, and it never fetches anything (no network): the
   service-worker BUILD_ID lives in sw.js and is not read from the page, so
   the bundle says so honestly instead of guessing. */
window.NTApp = window.NTApp || {};

var DG_PREFIX = "nt-atlas";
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

/* US-201: removes every nt-atlas* localStorage key (and nothing else).
   Returns how many keys were removed. Other in-memory copies in already
   loaded modules can re-save on the next edit, so the toast asks for a
   reload to finish; downloaded backup files are never deleted. */
NTApp.eraseAllData = function () {
  var btn = typeof document !== "undefined" ? document.getElementById("ntEraseAllBtn") : null;
  if (btn && btn.getAttribute("data-armed") !== "1") { btn.setAttribute("data-armed", "1"); btn.textContent = "Tap again to erase everything"; dgToast("Erase everything stored by NT Atlas? This cannot be undone. Tap Erase again to confirm."); return 0; }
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

/* US-200/US-201 privacy panel. The statement is deliberately plain; the
   table is computed live from this browser's storage. */
NTApp.privacyPanelHtml = function () {
  return "<div class='card'><h3>Privacy: what stays on this device</h3>" +
    "<p><b>No analytics, no tracking, fully offline.</b> NT Atlas sends no data anywhere: " +
    "no analytics and no account are involved, and nothing you read, highlight, bookmark or write leaves this device. " +
    "Once the app has loaded it works fully offline, and it makes no requests to outside services. " +
    "The only copy of your notes and prayers is on this device unless you export a backup yourself.</p>" +
    "<p>Everything NT Atlas stores lives in this browser under the local keys below. Sizes are approximate and counted live; " +
    "entry counts never show the stored words themselves.</p>" +
    "<div class='scrollx'><table><thead><tr><th>Storage key</th><th>What it holds</th><th>Here, now</th></tr></thead><tbody>" +
    dgPrivacyRows() +
    "</tbody></table></div>" +
    "<p><b>Backups:</b> a backup file you download (<code>nt-atlas-backup.json</code>) includes your prayers, notes and other study data. " +
    "Treat it like a diary. Erasing here removes data from this browser only; it cannot delete backup files you already downloaded. Erasing asks you to tap Erase twice, then reloads the page so nothing held in memory can bring data back.</p>" +
    "<p><button type='button' id='ntEraseAllBtn' data-action='erase-all-data' style='min-height:44px;padding:8px 16px;font:inherit;font-weight:700;border:2px solid #b3261e;color:#b3261e'>Erase everything stored by NT Atlas</button></p>" +
    "<h4>Diagnostic bundle (US-199)</h4>" +
    "<p>Counts, sizes, version and browser facts only — no notes, prayers or journal text. This preview is exactly what Copy and Download share:</p>" +
    "<pre id='ntDiagPreview' style='white-space:pre-wrap;word-break:break-word;max-height:40vh;overflow:auto'>" + dgEsc(NTApp.buildDiagnostics()) + "</pre>" +
    "<p><button type='button' id='ntCopyDiagBtn' data-action='copy-diagnostics' style='min-height:44px;padding:8px 16px;font:inherit;font-weight:700'>Copy diagnostics</button> " +
    "<button type='button' id='ntDownloadDiagBtn' data-action='download-diagnostics' style='min-height:44px;padding:8px 16px;font:inherit;font-weight:700'>Download diagnostics</button></p>" +
    "</div>";
};
