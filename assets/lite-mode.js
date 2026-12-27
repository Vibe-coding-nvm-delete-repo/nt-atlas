"use strict";
/* US-232 (EPIC.md:359) slow-connection / low-data lite mode: a text-first
   mode for prepaid 2G/3G readers. Detection is via the Network Information
   API (navigator.connection.effectiveType), not only Save-Data.

   API (plain functions on NTApp; safe before wiring, following
   art-toggle.js / focus-mode.js):
   - NTApp.liteOn()            stored ui.lite when boolean, else false.
   - NTApp.setLite(on)         persists ui.lite via NTApp.S.ui +
                               NTApp.persist() (guarded), mirrors
                               data-lite="1" on <html> (removed when off),
                               syncs [data-lite-toggle] controls, emits
                               "nt-lite-changed", returns the boolean.
   - NTApp.applyLiteMode()     applies the stored state; returns it.
   - NTApp.wireLiteMode()      idempotent; applies on load, registers
                               delegated [data-lite-toggle] handling, and
                               offers lite mode once on a slow connection.
   - NTApp.liteEffectiveType() navigator.connection.effectiveType or "".
   - NTApp.liteIsSlow(type?)   true only for "2g" / "slow-2g" (the
                               effectiveType arg, or the live one).
   - NTApp.maybeOfferLite()    the one-time slow-connection offer; true
                               that it offered. Separate from wiring so
                               hosts/tests can re-check after load.
   - NTApp.maybeOfferLiteBattery()
                               US-234: Promise<true that it offered> for
                               the one-time low-battery offer. Battery
                               alone never enables lite; it only offers.
   - NTApp.confirmDownloadSize(estBytes, label)
                               Promise<boolean>: resolves true
                               immediately on a fast connection, or on a
                               slow/metered one when the estimated size
                               is under the threshold (100 KB; EPIC.md:359
                               states no number). Otherwise shows a
                               confirm sheet ("Download ~X KB on a slow
                               connection?") and resolves with the user's
                               choice; dismiss/Escape/backdrop = false,
                               so prepaid data is never spent silently.
                               Slow for this check: liteIsSlow() (2g /
                               slow-2g), 3g (per EPIC.md:359), or
                               navigator.connection.saveData. A second
                               call while a sheet is open resolves false
                               (no stacked sheets).

   Choice (vs artOff): lite implies art-off VISUALLY ONLY. The injected
   sheet reuses the exact decorative selectors style.css hides under
   html[data-art="off"] (.illo, .brandmark, .tl-dot, .tl-line, the map's
   aria-hidden base group, #printCover), prefixed html[data-lite="1"], and
   adds animation/transition disabling plus shadow/blur removal. It never
   mutates ui.artOff, so turning lite off restores art exactly as the
   artOff pref (or its reduced-motion/Save-Data auto-default) dictates.

   Persistence: works in memory even if the state.js pickUi whitelist
   lacks `lite` (liteOn stays true for the session); full round-trip
   needs the parent's pickUiBool(raw.ui, "lite", s) addition.

   Auto-suggest: on first wire, when effectiveType is 2g/slow-2g and lite
   is off, NTApp.toast (guarded) offers lite mode with an "Enable lite"
   undo-style action. localStorage "nt-atlas-lite-hinted"="1" (guarded,
   with an in-memory fallback) makes it once only; the flag is set only
   when a toast is actually shown, so a missing toast surface retries
   on a later wire/offer call instead of silently consuming the offer.

   Battery (US-234): on wire and on battery "levelchange" (listener
   registered once, guarded), when navigator.getBattery reports
   charging===false and level<=0.2 with lite off, a once-only toast
   offers lite mode. The separate localStorage key
   "nt-atlas-lite-battery-hinted" (same guarded + in-memory pattern)
   makes it once only; it is set when the toast is actually shown,
   which covers dismissal (the toast API has no dismiss callback) and
   blocks repeats while the toast is visible. The action only ever
   offers: battery alone never turns lite on. Unavailable/rejecting
   getBattery is silent and leaves the slow-connection path unchanged.

   Parent wiring still to do: load after state.js/util.js, add
   pickUiBool(raw.ui, "lite", s) in pickUiProgress, and add the
   missing-view control carrying [data-lite-toggle]; delegation here
   handles clicks/changes on it (re-render safe, no inline handler).
   KB-cost wiring (parent, journal-export.js): NTApp.downloadEpub
   (line 431) already builds the bytes synchronously at line 432, so
   gate there with `if (!(await NTApp.confirmDownloadSize(bytes.length,
   "ePub"))) return false;` — downloadEpub is sync-boolean today, so
   either make it async or await the check in epEpubClick (line 447)
   before calling it. Not wired from this file: lite-mode.js loads
   before journal-export.js (index.html), so there is no clean hook
   here without monkey-patching. */
window.NTApp = window.NTApp || {};

var LITE_CSS = "@media screen{"
  + "html[data-lite=\"1\"] .illo,html[data-lite=\"1\"] .brandmark,"
  + "html[data-lite=\"1\"] .tl-dot,html[data-lite=\"1\"] .tl-line,"
  + "html[data-lite=\"1\"] #mapSvgWrap svg>g[aria-hidden=\"true\"],"
  + "html[data-lite=\"1\"] #printCover{visibility:hidden}html[data-lite=\"1\"] .illo{display:none!important}"
  + "html[data-lite=\"1\"] *,html[data-lite=\"1\"] *::before,"
  + "html[data-lite=\"1\"] *::after{animation:none!important;transition:none!important}"
  + "html[data-lite=\"1\"]{scroll-behavior:auto!important}"
  + "html[data-lite=\"1\"] *{box-shadow:none!important;"
  + "-webkit-backdrop-filter:none!important;backdrop-filter:none!important}"
  + "#liteKbConfirm{position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;"
  + "padding:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;"
  + "background:var(--card,#fff);color:var(--foreground,#111)}"
  + "#liteKbConfirm p{flex:1 1 100%;margin:0}}";
var LITE_HINT_KEY = "nt-atlas-lite-hinted";
var LITE_BATTERY_HINT_KEY = "nt-atlas-lite-battery-hinted";
var liteWired = false;
var liteHintedMem = false;
var liteBatteryHintedMem = false;
var liteBatteryWired = false;
var liteBatteryPromise = null;
var LITE_DOWNLOAD_KB_THRESHOLD = 100 * 1024;
var liteConfirmPending = false;

function liteUi() {
  NTApp.S = NTApp.S || {};
  if (!NTApp.S.ui || typeof NTApp.S.ui !== "object") NTApp.S.ui = {};
  return NTApp.S.ui;
}
function liteStored() {
  var ui = NTApp.S && NTApp.S.ui;
  return (ui && typeof ui.lite === "boolean") ? ui.lite : undefined;
}
function liteOn() { return liteStored() === true; }
function liteDocEl() {
  return (typeof document !== "undefined" && document.documentElement) || null;
}
function liteEffectiveType() {
  try {
    var nav = (typeof navigator !== "undefined") ? navigator : null;
    var conn = nav && nav.connection;
    return (conn && typeof conn.effectiveType === "string") ? conn.effectiveType : "";
  } catch (e) { return ""; }
}
function liteIsSlow(type) {
  var t = (type === undefined) ? liteEffectiveType() : type;
  return t === "2g" || t === "slow-2g";
}
function liteSaveData() {
  try {
    var nav = (typeof navigator !== "undefined") ? navigator : null;
    var conn = nav && nav.connection;
    return !!(conn && conn.saveData === true);
  } catch (e) { return false; }
}
function liteIsSlowForDownload() {
  return liteIsSlow() || liteEffectiveType() === "3g" || liteSaveData();
}
function liteConfirmText(estBytes, label) {
  var kb = Math.round(estBytes / 1024);
  var head = label ? String(label) + ": " : "";
  return head + "Download ~" + kb + " KB on a slow connection?";
}
function liteRemoveSheet(state) {
  if (!state) return;
  if (state.onKey && typeof document !== "undefined" && document.removeEventListener) {
    try { document.removeEventListener("keydown", state.onKey); } catch (e) { /* best-effort */ }
  }
  var sheet = state.sheet;
  if (!sheet) return;
  try {
    if (sheet.parentNode && sheet.parentNode.removeChild) sheet.parentNode.removeChild(sheet);
    else if (sheet.remove) sheet.remove();
  } catch (e) { /* sheet already detached */ }
}
function liteSettleConfirm(state, value) {
  if (!state || state.done) return;
  state.done = true;
  liteConfirmPending = false;
  liteRemoveSheet(state);
  state.resolve(!!value);
}
function liteConfirmButton(text, action, onClick) {
  var b = document.createElement("button");
  b.type = "button";
  b.className = "btn";
  b.textContent = text;
  if (b.setAttribute) b.setAttribute("data-action", action);
  b.onclick = onClick;
  if (b.addEventListener) b.addEventListener("click", onClick);
  return b;
}
function liteBuildConfirmSheet(text, state) {
  var sheet = document.createElement("div");
  sheet.id = "liteKbConfirm";
  if (sheet.setAttribute) {
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-label", text);
  }
  var p = document.createElement("p");
  p.textContent = text;
  sheet.appendChild(p);
  var cancel = liteConfirmButton("Cancel", "cancel-download", function () { liteSettleConfirm(state, false); });
  var go = liteConfirmButton("Download", "confirm-download", function () { liteSettleConfirm(state, true); });
  sheet.appendChild(cancel);
  sheet.appendChild(go);
  state.sheet = sheet;
  state.cancelEl = cancel;
  if (sheet.addEventListener) {
    sheet.addEventListener("click", function (e) {
      if (e && e.target === sheet) liteSettleConfirm(state, false);
    });
  }
  return sheet;
}
function liteWireConfirmSheet(state) {
  state.onKey = function (e) { if (e && e.key === "Escape") liteSettleConfirm(state, false); };
  if (document.addEventListener) {
    try { document.addEventListener("keydown", state.onKey); } catch (e) { state.onKey = null; }
  }
  if (state.cancelEl && state.cancelEl.focus) {
    try { state.cancelEl.focus(); } catch (e) { /* focus is best-effort */ }
  }
}
function liteAskConfirmText(text) {
  return new Promise(function (resolve) {
    var state = { done: false, resolve: resolve, sheet: null, onKey: null, cancelEl: null };
    liteConfirmPending = true;
    try {
      liteEnsureStyle();
      var sheet = liteBuildConfirmSheet(text, state);
      var host = document.body || document.documentElement;
      if (!host || !host.appendChild) throw new Error("no host");
      host.appendChild(sheet);
    } catch (e) {
      liteConfirmPending = false;
      if (typeof window !== "undefined" && typeof window.confirm === "function") {
        try { resolve(!!window.confirm(text)); return; } catch (e2) { /* fall through */ }
      }
      resolve(false);
      return;
    }
    liteWireConfirmSheet(state);
  });
}
function confirmDownloadSize(estBytes, label) {
  if (!liteIsSlowForDownload()) return Promise.resolve(true);
  if (!(Number(estBytes) >= LITE_DOWNLOAD_KB_THRESHOLD)) return Promise.resolve(true);
  if (liteConfirmPending) return Promise.resolve(false);
  return liteAskConfirmText(liteConfirmText(Number(estBytes), label));
}
function liteEnsureStyle() {
  if (typeof document === "undefined" || !document.createElement) return;
  try {
    if (document.getElementById && document.getElementById("liteStyle")) return;
    var el = document.createElement("style");
    el.id = "liteStyle";
    el.textContent = LITE_CSS;
    var host = document.head || document.documentElement || document.body;
    if (host && host.appendChild) host.appendChild(el);
  } catch (e) { /* minimal mock document: CSS is best-effort */ }
}
function liteSetAttr(on) {
  var root = liteDocEl();
  if (!root) return;
  if (on) {
    if (root.setAttribute) root.setAttribute("data-lite", "1");
    else if (root.dataset) root.dataset.lite = "1";
  } else if (root.removeAttribute) root.removeAttribute("data-lite");
  else if (root.dataset) delete root.dataset.lite;
}
function liteSyncControls(on) {
  if (typeof document === "undefined" || !document.querySelectorAll) return;
  document.querySelectorAll("[data-lite-toggle]").forEach(function (el) {
    if (!el) return;
    if (el.type === "checkbox" || el.tagName === "INPUT") el.checked = on;
    else if (el.setAttribute) el.setAttribute("aria-pressed", on ? "true" : "false");
  });
}
function liteEmit(on) {
  if (typeof document === "undefined" || !document.dispatchEvent) return;
  var Ctor = window.CustomEvent || (typeof CustomEvent !== "undefined" ? CustomEvent : null);
  if (!Ctor) return;
  try { document.dispatchEvent(new Ctor("nt-lite-changed", { detail: { on: on } })); }
  catch (e) { /* no event surface, e.g. a minimal mock document */ }
}
function liteToast(msg, opts) {
  if (typeof NTApp.toast !== "function") return false;
  try { NTApp.toast(msg, opts); return true; } catch (e) { return false; }
}
function applyLiteMode() {
  var on = liteOn();
  liteEnsureStyle();
  liteSetAttr(on);
  liteSyncControls(on);
  return on;
}
function setLite(on) {
  on = !!on;
  liteUi().lite = on;
  if (NTApp.persist) { try { NTApp.persist(); } catch (e) { /* in-memory value still set */ } }
  liteEnsureStyle();
  liteSetAttr(on);
  liteSyncControls(on);
  liteEmit(on);
  return on;
}
function liteHinted() {
  if (liteHintedMem) return true;
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(LITE_HINT_KEY) === "1";
  } catch (e) { return false; }
}
function liteMarkHinted() {
  liteHintedMem = true;
  try { localStorage.setItem(LITE_HINT_KEY, "1"); } catch (e) { /* in-memory flag still guards this session */ }
}
function maybeOfferLite() {
  if (liteOn() || liteHinted() || !liteIsSlow()) return false;
  var shown = liteToast(
    "Slow connection detected - turn on lite mode for text-only pages?",
    { undoLabel: "Enable lite", undo: function () { setLite(true); } });
  if (!shown) return false;
  liteMarkHinted();
  return true;
}
function liteBatteryHinted() {
  if (liteBatteryHintedMem) return true;
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(LITE_BATTERY_HINT_KEY) === "1";
  } catch (e) { return false; }
}
function liteMarkBatteryHinted() {
  liteBatteryHintedMem = true;
  try { localStorage.setItem(LITE_BATTERY_HINT_KEY, "1"); } catch (e) { /* in-memory flag still guards this session */ }
}
function liteIsLowBattery(batt) {
  return !!batt && batt.charging === false && typeof batt.level === "number" && batt.level <= 0.2;
}
function liteOfferForBattery(batt) {
  if (liteOn() || liteBatteryHinted() || !liteIsLowBattery(batt)) return false;
  var shown = liteToast(
    "Battery is low - turn on lite mode to save power?",
    { undoLabel: "Enable lite", undo: function () { liteMarkBatteryHinted(); setLite(true); } });
  if (!shown) return false;
  liteMarkBatteryHinted();
  return true;
}
function liteEnsureBatteryListener(batt) {
  if (liteBatteryWired) return;
  if (!batt || typeof batt.addEventListener !== "function") return;
  try {
    batt.addEventListener("levelchange", function () { liteOfferForBattery(batt); });
    batt.addEventListener("chargingchange", function () { liteOfferForBattery(batt); });
    liteBatteryWired = true;
  } catch (e) { /* battery surface present but unlistenable */ }
}
function liteBatteryFetch() {
  if (liteBatteryPromise) return liteBatteryPromise;
  var nav = (typeof navigator !== "undefined") ? navigator : null;
  if (!nav || typeof nav.getBattery !== "function" || typeof Promise !== "function") return null;
  try { liteBatteryPromise = Promise.resolve(nav.getBattery()); if (liteBatteryPromise && liteBatteryPromise.catch) liteBatteryPromise.catch(function () { liteBatteryPromise = null; }); }
  catch (e) { return null; }
  return liteBatteryPromise;
}
function maybeOfferLiteBattery() {
  if (typeof Promise !== "function") return false;
  if (liteBatteryHinted()) return Promise.resolve(false);
  var p = liteBatteryFetch();
  if (!p) return Promise.resolve(false);
  return p.then(function (batt) {
    liteEnsureBatteryListener(batt);
    return liteOfferForBattery(batt);
  }, function () { return false; }).catch(function () { return false; });
}
function liteToggleEl(node) {
  var cur = node;
  while (cur) {
    if (cur.getAttribute && cur.getAttribute("data-lite-toggle") !== null) return cur;
    cur = cur.parentNode;
  }
  return null;
}
function liteOnClick(e) {
  if (!e || !e.target) return;
  var t = liteToggleEl(e.target);
  if (!t || t.tagName === "INPUT") return;
  setLite(!liteOn());
}
function liteOnChange(e) {
  var t = e && e.target;
  if (!t || t.tagName !== "INPUT" || !liteToggleEl(t)) return;
  setLite(!!t.checked);
}
function liteWireDelegation() {
  if (liteWired || typeof document === "undefined" || !document.addEventListener) return;
  liteWired = true;
  document.addEventListener("click", liteOnClick);
  document.addEventListener("change", liteOnChange);
}
NTApp.liteOn = liteOn;
NTApp.setLite = setLite;
NTApp.applyLiteMode = applyLiteMode;
NTApp.liteEffectiveType = liteEffectiveType;
NTApp.liteIsSlow = liteIsSlow;
NTApp.maybeOfferLite = maybeOfferLite;
NTApp.maybeOfferLiteBattery = maybeOfferLiteBattery;
NTApp.confirmDownloadSize = confirmDownloadSize;
NTApp.wireLiteMode = function () {
  var on = applyLiteMode();
  liteWireDelegation();
  if (typeof MutationObserver === "function" && document.getElementById("view-missing")) {
    new MutationObserver(function () { liteSyncControls(liteOn()); }).observe(document.getElementById("view-missing"), { childList: true, subtree: true });
  }
  maybeOfferLite();
  maybeOfferLiteBattery();
  return on;
};
if (typeof document !== "undefined") {
  if (document.body) NTApp.wireLiteMode();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", NTApp.wireLiteMode);
}
