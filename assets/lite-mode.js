"use strict";
/* US-232 (EPIC.md:359) slow-connection / low-data lite mode: a text-first
   mode for prepaid 2G/3G readers. Detection is via the Network Information
   API (navigator.connection.effectiveType), not only Save-Data; declarative
   book/offline-pack download confirmation is a parent-integration slice.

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

   Parent wiring still to do: load after state.js/util.js, add
   pickUiBool(raw.ui, "lite", s) in pickUiProgress, and add the
   missing-view control carrying [data-lite-toggle]; delegation here
   handles clicks/changes on it (re-render safe, no inline handler). */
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
  + "-webkit-backdrop-filter:none!important;backdrop-filter:none!important}}";
var LITE_HINT_KEY = "nt-atlas-lite-hinted";
var liteWired = false;
var liteHintedMem = false;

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
NTApp.wireLiteMode = function () {
  var on = applyLiteMode();
  liteWireDelegation();
  if (typeof MutationObserver === "function" && document.getElementById("view-missing")) {
    new MutationObserver(function () { liteSyncControls(liteOn()); }).observe(document.getElementById("view-missing"), { childList: true, subtree: true });
  }
  maybeOfferLite();
  return on;
};
if (typeof document !== "undefined") {
  if (document.body) NTApp.wireLiteMode();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", NTApp.wireLiteMode);
}
