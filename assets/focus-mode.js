"use strict";
/* US-047 Focus/declutter mode: text-only reading for the reader view.
   State: boolean NTApp.S.ui.focusMode, mirrored to data-focus="on"/"off"
   on <html> (same attribute-on-documentElement pattern as data-size), so the
   hide rules in style.css are inert unless focus is on. Persisted via
   NTApp.persist() when available. Parent wiring still to do: load this
   script after state.js and (later) a Focus toggle button carrying
   [data-focus-toggle]; applyFocusMode() here runs on load regardless. */
window.NTApp = window.NTApp || {};

var focusKeysWired = false;

function focusUi() {
  NTApp.S = NTApp.S || {};
  if (!NTApp.S.ui || typeof NTApp.S.ui !== "object") NTApp.S.ui = {};
  return NTApp.S.ui;
}
function focusDocEl() {
  return (typeof document !== "undefined" && document.documentElement) || null;
}
function storedFocusMode() {
  var ui = NTApp.S && NTApp.S.ui;
  if (ui && typeof ui.focusMode === "boolean") return ui.focusMode;
  var root = focusDocEl();
  return !!(root && root.getAttribute && root.getAttribute("data-focus") === "on");
}
function setFocusAttr(on) {
  var root = focusDocEl();
  if (!root) return;
  var val = on ? "on" : "off";
  if (root.setAttribute) root.setAttribute("data-focus", val);
  else if (root.dataset) root.dataset.focus = val;
}
function syncFocusButtons(on) {
  if (typeof document === "undefined" || !document.querySelectorAll) return;
  document.querySelectorAll("[data-focus-toggle], #focusBtn").forEach(function (b) {
    if (b && b.setAttribute) b.setAttribute("aria-pressed", on ? "true" : "false");
  });
}
function ensureFocusExitButton() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return;
  if (document.getElementById && document.getElementById("focusExitBtn")) return;
  var btn = document.createElement("button");
  btn.type = "button";
  btn.id = "focusExitBtn";
  btn.className = "btn focus-exit no-print";
  btn.textContent = "Exit focus mode";
  btn.setAttribute("aria-label", "Exit focus mode");
  btn.addEventListener("click", function () { NTApp.setFocusMode(false); });
  document.body.appendChild(btn);
}
function announceFocusMode(on) {
  var msg = on ? "Focus mode on" : "Focus mode off";
  if (NTApp.toast) { NTApp.toast(msg); return; }
  if (typeof document === "undefined" || !document.body || !document.createElement) return;
  var el = document.getElementById && document.getElementById("focusAnnouncer");
  if (!el) {
    el = document.createElement("div");
    el.id = "focusAnnouncer";
    el.className = "sr-gen";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  el.textContent = msg;
}
function applyFocusMode() {
  var on = storedFocusMode();
  setFocusAttr(on);
  syncFocusButtons(on);
  ensureFocusExitButton();
  wireFocusKeys();
  return on;
}
function setFocusMode(on) {
  on = !!on;
  var anchor = null;
  try { var vh = window.innerHeight || 0; var all = document.querySelectorAll ? document.querySelectorAll("#chapterText .v") : []; for (var i = 0; i < all.length; i++) { var r = all[i].getBoundingClientRect(); if (r.bottom > 0 && r.top < vh) { anchor = { v: all[i].getAttribute("data-v"), top: r.top }; break; } } } catch (e) { anchor = null; }
  focusUi().focusMode = on;
  setFocusAttr(on);
  syncFocusButtons(on);
  ensureFocusExitButton();
  if (NTApp.persist) NTApp.persist();
  announceFocusMode(on);
  /* Toggling changes layout height above the text; re-anchor scroll to the
     same verse so the reader keeps their place (US-047 acceptance). */
  try { if (anchor) { var nel = document.querySelector("#chapterText .v[data-v='" + anchor.v + "']"); if (nel && window.scrollBy) window.scrollBy(0, nel.getBoundingClientRect().top - anchor.top); } } catch (e) { /* no viewport to restore */ }
  return on;
}
function isTypingTarget(target) {
  if (!target) return false;
  var tag = target.tagName || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return !!(target.closest && target.closest("[contenteditable]"));
}
function focusDialogOpen() {
  var sels = [".shortcuts-dialog", "dialog[open]", "#termPopover", "[data-va-sheet]:not([hidden])", "#thumbSheet:not([hidden])", "#comfortSheet:not([hidden])", "#presenterSheet:not([hidden])", "#welcomeSheet:not([hidden])", "#discussionSheet:not([hidden])", "#kidsSheet:not([hidden])", "#audioExtrasPanel:not([hidden])", "#careSheet:not([hidden])", "#biblioSheet:not([hidden])", "#changelogSheet:not([hidden])", "#packetSheet:not([hidden])", "#migrationSheet:not([hidden])", "#noticesSheet:not([hidden])", "#us101Sheet:not([hidden])", "#us102Sheet:not([hidden])", "#qrSheet:not([hidden])"];
  for (var i = 0; i < sels.length; i++) {
    var el = document.querySelector && document.querySelector(sels[i]);
    if (el && !el.hidden) return true;
  }
  return false;
}
function onFocusKeydown(e) {
  if (!e || e.key !== "Escape" || !NTApp.isFocusMode()) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (isTypingTarget(e.target) || focusDialogOpen() || (NTApp.getVerseRange && NTApp.getVerseRange())) return;
  if (e.preventDefault) e.preventDefault();
  NTApp.setFocusMode(false);
}
function wireFocusKeys() {
  if (focusKeysWired || typeof document === "undefined" || !document.addEventListener) return;
  focusKeysWired = true;
  /* Capture phase: an open term/shortcuts dialog sees Escape first and
     keeps it; only a clean Escape with no dialog exits focus mode. */
  document.addEventListener("keydown", onFocusKeydown, true);
}

NTApp.isFocusMode = function () { return storedFocusMode(); };
NTApp.applyFocusMode = applyFocusMode;
NTApp.setFocusMode = setFocusMode;
NTApp.toggleFocusMode = function () { return setFocusMode(!storedFocusMode()); };
NTApp.wireFocusMode = function () { return applyFocusMode(); };

if (typeof document !== "undefined") {
  if (document.body) applyFocusMode();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", applyFocusMode);
}
