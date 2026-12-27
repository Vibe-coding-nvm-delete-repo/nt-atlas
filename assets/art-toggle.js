"use strict";
/* Hide decorative art (US-069, EPIC.md:120): a settings toggle that hides
   decorative illustrations/spots/covers while keeping informative and
   interactive graphics; also respects prefers-reduced-motion and Save-Data.

   API (plain functions on NTApp; all safe before wireArtOff is called):
   - NTApp.artOffOn()       effective state: the stored ui.artOff when it is
                            a boolean, otherwise the auto-default below.
   - NTApp.setArtOff(on)    persists ui.artOff via NTApp.S.ui + NTApp.persist()
                            (both guarded), applies data-art on <html>, and
                            returns the stored boolean. Works in memory even
                            if the state.js pickUi whitelist lacks artOff
                            (persistence then simply does not round-trip
                            until the whitelist picks it up).
   - NTApp.applyArtOff()    applies the effective state to <html> and syncs
                            any [data-art-toggle] controls; returns it.
   - NTApp.wireArtOff()     idempotent; applies on load. Auto-wired on load,
                            following focus-mode.js.
   - NTApp.artAutoOff()     the no-stored-pref default (see below).

   Auto-default: with no stored pref, art is off when the user asked for
   reduced motion (matchMedia "(prefers-reduced-motion: reduce)") or when
   Save-Data is on (navigator.connection.saveData). The auto-default is
   NOT persisted: it only mirrors data-art, so an explicit toggle always
   wins, and losing Save-Data / reduced-motion restores art again.

   CSS side (style.css, @media screen): html[data-art="off"] sets
   visibility:hidden on the decorative-only selectors (.illo, .brandmark,
   .tl-dot, .tl-line, the map's aria-hidden base group, #printCover).
   visibility (not display:none) keeps every box, so there is no layout
   shift. Informative/interactive graphics stay: map dots and the place
   list, timeline labels, control icons (.icon in buttons/tabs), progress
   bars. Print is unaffected: the rules are screen-only and the opt-in
   print cover/spots keep their own US-058 toggle.

   Parent wiring still to do: add the <script> tag after state.js (the
   views-missing checkbox already calls NTApp.setArtOff(checked) and reads
   NTApp.artOffOn() for its initial state). */
window.NTApp = window.NTApp || {};
var artWired = false;

function artUi() {
  NTApp.S = NTApp.S || {};
  if (!NTApp.S.ui || typeof NTApp.S.ui !== "object") NTApp.S.ui = {};
  return NTApp.S.ui;
}
function artStored() {
  var ui = NTApp.S && NTApp.S.ui;
  return (ui && typeof ui.artOff === "boolean") ? ui.artOff : undefined;
}
function artSaveData() {
  try {
    var nav = (typeof navigator !== "undefined") ? navigator : null;
    return !!(nav && nav.connection && nav.connection.saveData === true);
  } catch (e) { return false; }
}
function artReducedMotion() {
  try {
    var w = (typeof window !== "undefined") ? window : null;
    if (!w || typeof w.matchMedia !== "function") return false;
    return !!w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) { return false; }
}
function artAutoOff() {
  return artSaveData() || artReducedMotion();
}
function artEffective() {
  var stored = artStored();
  return stored !== undefined ? stored : artAutoOff();
}
function artDocEl() {
  return (typeof document !== "undefined" && document.documentElement) || null;
}
function artSetAttr(on) {
  var root = artDocEl();
  if (!root) return;
  var val = on ? "off" : "on";
  if (root.setAttribute) root.setAttribute("data-art", val);
  else if (root.dataset) root.dataset.art = val;
}
function artSyncControls(on) {
  if (typeof document === "undefined" || !document.querySelectorAll) return;
  document.querySelectorAll("[data-art-toggle]").forEach(function (el) {
    if (!el) return;
    if (el.type === "checkbox" || el.tagName === "INPUT") el.checked = on;
    else if (el.setAttribute) el.setAttribute("aria-pressed", on ? "true" : "false");
  });
}
function artEmit(on) {
  if (typeof document === "undefined" || !document.dispatchEvent) return;
  var Ctor = window.CustomEvent || (typeof CustomEvent !== "undefined" ? CustomEvent : null);
  if (!Ctor) return;
  try {
    document.dispatchEvent(new Ctor("nt-art-off-changed", { detail: { on: on } }));
  } catch (e) { /* no event surface, e.g. a minimal mock document */ }
}
function applyArtOff() {
  var on = artEffective();
  artSetAttr(on);
  artSyncControls(on);
  return on;
}
function setArtOff(on) {
  on = !!on;
  artUi().artOff = on;
  if (NTApp.persist) { try { NTApp.persist(); } catch (e) { /* in-memory value still set */ } }
  artSetAttr(on);
  artSyncControls(on);
  artEmit(on);
  return on;
}
function artWatchMotion() {
  try {
    var w = (typeof window !== "undefined") ? window : null;
    if (!w || typeof w.matchMedia !== "function") return;
    var mql = w.matchMedia("(prefers-reduced-motion: reduce)");
    var again = function () { if (artStored() === undefined) applyArtOff(); };
    if (mql && mql.addEventListener) mql.addEventListener("change", again);
    else if (mql && mql.addListener) mql.addListener(again);
  } catch (e) { /* no media-query surface, e.g. a minimal mock */ }
}
NTApp.artOffOn = function () { return artEffective(); };
NTApp.artAutoOff = artAutoOff;
NTApp.applyArtOff = applyArtOff;
NTApp.setArtOff = setArtOff;
NTApp.wireArtOff = function () {
  if (artWired) return applyArtOff();
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  artWired = true;
  var on = applyArtOff();
  artWatchMotion();
  return on;
};
if (typeof document !== "undefined") {
  if (document.body) NTApp.wireArtOff();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", function () { NTApp.wireArtOff(); });
}
