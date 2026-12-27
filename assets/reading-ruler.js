"use strict";
/* US-048 reading ruler / focus mode: dims every verse in #chapterText except
   the current one, so the eye can track line by line (keyboard and touch).
   API: NTApp.setRuler(on) -> bool, NTApp.toggleRuler() -> bool,
   NTApp.rulerOn() -> bool, NTApp.wireRuler() (idempotent boot; parent calls,
   and it self-applies a saved pref when NTApp.S is already loaded).
   The pref persists as NTApp.S.ui.ruler via NTApp.persist(), guarded. Note:
   state.js normalizeStore currently strips unknown ui fields on load, so the
   parent must whitelist `ruler` in pickUi (state.js) or the pref only lasts
   for the session; this file cannot edit state.js.
   Styling: ordinary verses get inline opacity .35 and the current verse
   opacity 1 plus a .ruler-current class, all set/cleared from JS. The small
   injected sheet (#rulerStyle, added once) carries only what inline styles
   cannot express: the opacity transition, the prefers-reduced-motion
   override, the current-verse background (theme var, so dark mode needs no
   colour assumptions), and the @media print reset -- print must use
   !important in a sheet because a normal author rule loses to inline
   opacity, and inline transition would likewise defeat the reduced-motion
   sheet rule. That is why the transition/background live in the sheet while
   opacity is set inline: disabling clears the inline values, removes the
   classes, and disables the sheet, leaving verses exactly as they were.
   Current-verse tracking reuses existing events, delegated at document
   level (registered once): focusin on a .v (arrow-key moves in views-read /
   shortcuts.js move DOM focus, so they land here), click/tap on a .v (update
   only -- never preventDefault, so the existing star-the-verse flow in
   views-read keeps working), and a 150ms-throttled scroll that promotes the
   verse nearest the viewport centre. The current verse is remembered by its
   data-v number, and a guarded MutationObserver on #view-read re-applies
   after views-read re-renders #chapterText (chapter change, star toggle),
   which would otherwise drop inline styles. */
window.NTApp = window.NTApp || {};

var RULER_CSS = "#chapterText.ruler-on .v{-webkit-transition:opacity .25s ease;transition:opacity .25s ease}"
  + "#chapterText.ruler-on .v.ruler-current{background-color:var(--accent-soft,rgba(136,136,136,.15))}"
  + "@media (prefers-reduced-motion:reduce){#chapterText.ruler-on .v{-webkit-transition:none;transition:none}}"
  + "@media print{#chapterText.ruler-on .v{opacity:1!important}#chapterText.ruler-on .v.ruler-current{background:none!important;box-shadow:none!important}}";
var rulerOnState = false;
var rulerWired = false;
var rulerScrollTimer = null;
var rulerObsTimer = null;
var rulerCurrentEl = null;
var rulerCurrentV = null;
var rulerLastFocusAt = 0;
var rulerObserver = null;

function rulerSavedPref() {
  return !!(NTApp.S && NTApp.S.ui && NTApp.S.ui.ruler === true);
}
function rulerPersistPref(on) {
  if (!NTApp.S || typeof NTApp.persist !== "function") return;
  if (!NTApp.S.ui || typeof NTApp.S.ui !== "object") NTApp.S.ui = {};
  NTApp.S.ui.ruler = !!on;
  try { NTApp.persist(); } catch (e) { /* guarded: state.js persist already warns on failure */ }
}
function rulerAddClass(el, cls) {
  if (!el) return;
  if (el.classList && el.classList.add) { el.classList.add(cls); return; }
  if (typeof el.className === "string" && (" " + el.className + " ").indexOf(" " + cls + " ") < 0) el.className += (el.className ? " " : "") + cls;
}
function rulerRemoveClass(el, cls) {
  if (!el) return;
  if (el.classList && el.classList.remove) { el.classList.remove(cls); return; }
  if (typeof el.className === "string") el.className = (" " + el.className + " ").replace(" " + cls + " ", " ").trim();
}
function rulerClassHas(el, cls) {
  if (!el) return false;
  if (el.classList && el.classList.contains) return !!el.classList.contains(cls);
  return typeof el.className === "string" && (" " + el.className + " ").indexOf(" " + cls + " ") >= 0;
}
function rulerMatches(el, sel) {
  if (!el || !sel) return false;
  if (sel.charAt(0) === ".") return rulerClassHas(el, sel.slice(1));
  if (sel.charAt(0) === "#") return el.id === sel.slice(1);
  return false;
}
function rulerClosest(el, sel) {
  var n = el;
  while (n) {
    if (n.closest) { try { return n.closest(sel); } catch (e) { return null; } }
    if (rulerMatches(n, sel)) return n;
    n = n.parentNode;
  }
  return null;
}
function rulerChapterEl() {
  if (typeof document === "undefined" || !document.getElementById) return null;
  return document.getElementById("chapterText");
}
function rulerVerseList() {
  var c = rulerChapterEl();
  if (!c || !c.querySelectorAll) return [];
  return Array.prototype.slice.call(c.querySelectorAll(".v") || []);
}
function rulerVerseNum(el) {
  if (!el) return null;
  var raw = (el.dataset && el.dataset.v) || (el.getAttribute ? el.getAttribute("data-v") : null);
  var n = raw === null || raw === undefined || raw === "" ? NaN : +raw;
  return Number.isInteger(n) && n >= 1 ? n : null;
}
function rulerElForNum(list, num) {
  if (num === null || num === undefined) return null;
  for (var i = 0; i < list.length; i++) if (rulerVerseNum(list[i]) === +num) return list[i];
  return null;
}
function rulerSheetEl() {
  if (typeof document === "undefined" || !document.getElementById) return null;
  return document.getElementById("rulerStyle");
}
function rulerEnsureStyle(enabled) {
  var el = null;
  try {
    el = rulerSheetEl();
    if (!el) {
      el = document.createElement("style");
      el.id = "rulerStyle";
      el.type = "text/css";
      el.textContent = RULER_CSS;
      var host = document.head || document.documentElement;
      if (host && host.appendChild) host.appendChild(el);
    }
  } catch (e) { return null; }
  try { el.disabled = !enabled; } catch (e) { /* exotic mock: class/inline clearing still disables */ }
  return el;
}
function rulerSetOpacity(el, val) {
  if (el && el.style) el.style.opacity = val;
}
function rulerClearOpacity(el) {
  if (el && el.style && (el.style.opacity === "0.35" || el.style.opacity === "1")) el.style.opacity = "";
}
function rulerResolveCurrent(list) {
  if (rulerCurrentEl && list.indexOf(rulerCurrentEl) >= 0) return rulerCurrentEl;
  return rulerElForNum(list, rulerCurrentV);
}
function rulerNearestCentre(list) {
  if (!list.length || typeof window === "undefined") return null;
  var vh = window.innerHeight || 0;
  if (!vh) return null;
  var centre = vh / 2, best = null, bestD = Infinity;
  list.forEach(function (el) {
    var r = null;
    try { r = el.getBoundingClientRect ? el.getBoundingClientRect() : null; } catch (e) { r = null; }
    if (!r || typeof r.top !== "number" || typeof r.bottom !== "number" || r.bottom <= r.top) return;
    var d = Math.abs((r.top + r.bottom) / 2 - centre);
    if (d < bestD) { bestD = d; best = el; }
  });
  return best;
}
function rulerSetCurrent(el, fromFocus) {
  if (!el) return;
  rulerCurrentEl = el;
  var n = rulerVerseNum(el);
  if (n !== null) rulerCurrentV = n;
  if (fromFocus) rulerLastFocusAt = Date.now();
  rulerApply();
}
function rulerSeedCurrent(list) {
  if (!list.length || rulerResolveCurrent(list)) return;
  var cur = null;
  if (typeof document !== "undefined" && document.activeElement && list.indexOf(document.activeElement) >= 0) cur = document.activeElement;
  if (!cur) cur = rulerElForNum(list, NTApp._lastFocusV);
  if (!cur) cur = rulerNearestCentre(list);
  if (!cur) cur = list[0];
  rulerCurrentEl = cur;
  var n = rulerVerseNum(cur);
  if (n !== null) rulerCurrentV = n;
}
function rulerApply() {
  if (!rulerOnState) return;
  var c = rulerChapterEl();
  if (!c) return;
  rulerAddClass(c, "ruler-on");
  var list = rulerVerseList();
  if (!list.length) return;
  var cur = rulerResolveCurrent(list);
  if (!cur) { rulerSeedCurrent(list); cur = rulerResolveCurrent(list); }
  list.forEach(function (v) {
    var isCur = v === cur;
    if (isCur) rulerAddClass(v, "ruler-current"); else rulerRemoveClass(v, "ruler-current");
    rulerSetOpacity(v, isCur ? "1" : "0.55");
  });
  if (cur) { rulerCurrentEl = cur; var n = rulerVerseNum(cur); if (n !== null) rulerCurrentV = n; }
}
function rulerClearStyles() {
  var list = rulerVerseList();
  list.forEach(function (v) { rulerRemoveClass(v, "ruler-current"); rulerClearOpacity(v); });
  if (rulerCurrentEl && list.indexOf(rulerCurrentEl) < 0) {
    rulerRemoveClass(rulerCurrentEl, "ruler-current"); rulerClearOpacity(rulerCurrentEl);
  }
  var c = rulerChapterEl();
  if (c) rulerRemoveClass(c, "ruler-on");
}
function rulerApplyState(on, doPersist) {
  rulerOnState = !!on;
  if (rulerOnState) {
    rulerEnsureWired();
    rulerEnsureStyle(true);
    var c = rulerChapterEl();
    if (c) rulerAddClass(c, "ruler-on");
    rulerSeedCurrent(rulerVerseList());
    rulerApply();
  } else {
    if (rulerScrollTimer) { clearTimeout(rulerScrollTimer); rulerScrollTimer = null; }
    rulerClearStyles();
    rulerEnsureStyle(false);
    rulerCurrentEl = null;
  }
  if (doPersist) { rulerPersistPref(rulerOnState); if (NTApp.toast) NTApp.toast(rulerOnState ? "Reading ruler on" : "Reading ruler off"); }
  return rulerOnState;
}
function rulerVerseFromEvent(e) {
  if (!e || !e.target) return null;
  var v = rulerClosest(e.target, ".v");
  if (!v || !rulerClosest(v, "#chapterText")) return null;
  return v;
}
function rulerOnFocusIn(e) {
  if (!rulerOnState) return;
  var v = rulerVerseFromEvent(e);
  if (v) rulerSetCurrent(v, true);
}
function rulerOnClick(e) {
  /* Update only: never preventDefault/stopPropagation -- views-read owns the
     click (star the verse, re-render, refocus; that refocus re-enters via
     focusin on the fresh node with the same data-v). */
  if (!rulerOnState) return;
  var v = rulerVerseFromEvent(e);
  if (v) rulerSetCurrent(v, false);
}
function rulerOnScroll() {
  if (!rulerOnState || rulerScrollTimer) return;
  if (Date.now() - rulerLastFocusAt < 300) return; /* let a fresh focusin win over its own scroll-into-view */
  rulerScrollTimer = setTimeout(function () {
    rulerScrollTimer = null;
    if (!rulerOnState) return;
    var el = rulerNearestCentre(rulerVerseList());
    if (el) rulerSetCurrent(el, false);
  }, 150);
}
function rulerEnsureObserver() {
  if (rulerObserver || typeof MutationObserver === "undefined" || typeof document === "undefined") return;
  var root = document.getElementById ? document.getElementById("view-read") : null;
  if (!root) root = document.body;
  if (!root || !root.nodeType) return;
  try {
    rulerObserver = new MutationObserver(function () {
      if (!rulerOnState || rulerObsTimer) return;
      rulerObsTimer = setTimeout(function () { rulerObsTimer = null; if (rulerOnState) rulerApply(); }, 0);
    });
    rulerObserver.observe(root, { childList: true, subtree: true });
  } catch (e) { rulerObserver = null; }
}
function rulerEnsureWired() {
  if (rulerWired || typeof document === "undefined" || !document.addEventListener) return;
  rulerWired = true;
  document.addEventListener("focusin", rulerOnFocusIn, false);
  document.addEventListener("click", rulerOnClick, false);
  if (typeof window !== "undefined" && window.addEventListener) {
    try { window.addEventListener("scroll", rulerOnScroll, { passive: true }); }
    catch (e) { window.addEventListener("scroll", rulerOnScroll, false); }
  }
  rulerEnsureObserver();
}
function rulerIsOn() {
  return rulerOnState || (!rulerWired && rulerSavedPref());
}
NTApp.rulerOn = rulerIsOn;
NTApp.setRuler = function (on) { return rulerApplyState(!!on, true); };
NTApp.toggleRuler = function () { return rulerApplyState(!rulerIsOn(), true); };
NTApp.wireRuler = function () {
  rulerEnsureWired();
  if (rulerSavedPref() && !rulerOnState) rulerApplyState(true, false);
  else if (rulerOnState) rulerApply();
};
if (rulerSavedPref()) NTApp.wireRuler();
