"use strict";
/* US-046 one-handed phone reader: thumb-reach bottom sheet.
   EPIC.md US-046 -- a floating thumb button (bottom-right, at least 44px)
   opens a bottom sheet holding the reader controls that otherwise sit at
   the top of the screen: mark read/unread, text size cycle, font cycle,
   Listen (plus speed cycle), focus mode, and the reading ruler. Every
   action delegates to the existing control/API -- #markReadBtn,
   #sizeSelR1 / #fontSelR1 / #rateSelR1 (value + change event),
   #speakBtn, NTApp.toggleFocusMode, NTApp.toggleRuler -- so there is one
   source of truth per behaviour and nothing here re-implements them.
   API (parent wiring: parent adds the script tag/SW entry and calls the
   boot hook once; this file also self-wires when a body is present):
   - NTApp.wireThumbSheet()   idempotent; injects #thumbStyle, #thumbBtn,
                              #thumbBackdrop and #thumbSheet, listeners and
                              a MutationObserver on #view-read.
   - NTApp.openThumbSheet()   opens only in the read view; returns bool.
   - NTApp.closeThumbSheet()  hides the sheet (focus stays where it is).
   - NTApp.toggleThumbSheet() open when closed, close when open.
   - NTApp.isThumbSheetOpen() -> bool.
   Visibility: the thumb button and sheet exist only in the read view.
   thumbSyncVisibility() re-checks NTApp.state.view (falling back to the
   #view-read hidden attribute) on every document click, on open, and from
   the #view-read observer (hidden flips on view switch, childList churn
   on renderRead), and closes any open sheet when the view leaves "read".
   Focus mode: html[data-focus="on"] hides the button/sheet in the injected
   #thumbStyle sheet (the focus-mode exit button stays reachable), and the
   Focus action closes this sheet before handing focus to it.
   Dialog housekeeping mirrors verse-actions.js: role=dialog +
   aria-modal=true, Tab trapped among the sheet buttons, Escape and
   backdrop/outside clicks close, focus returns to the thumb button.
   Z-order: backdrop 8999, sheet 9000, button 8998 -- below the shortcuts
   dialog (10000) and verse-actions sheet (10001); while either foreign
   dialog is open this sheet yields keydown handling to it.
   Styling is injected once as <style id="thumbStyle"> (same pattern as
   reading-ruler.js) so this file is self-contained. */
window.NTApp = window.NTApp || {};

var THUMB_CSS = "#thumbBtn{position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:8998;min-width:64px;min-height:48px;padding:10px 18px;border-radius:999px;border:1px solid var(--line,#e6e6ea);background:var(--card,#fff);color:var(--ink,#161617);box-shadow:0 4px 16px rgba(0,0,0,.18);font:inherit;font-size:15px;cursor:pointer}"
  + "#thumbBackdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:8999}"
  + "#thumbSheet{position:fixed;left:0;right:0;bottom:0;z-index:9000;max-height:75vh;overflow:auto;padding:12px 16px calc(16px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25)}"
  + "#thumbSheet .thumb-act{display:flex;align-items:center;gap:8px;width:100%;min-height:48px;margin:4px 0;padding:10px 14px;text-align:left;font:inherit;font-size:16px;border-radius:10px;border:1px solid var(--line,#e6e6ea);background:var(--card,#fff);color:var(--ink,#161617);cursor:pointer}"
  + "#thumbBtn[hidden],#thumbSheet[hidden],#thumbBackdrop[hidden]{display:none!important}"
  + "html[data-focus=\"on\"] #thumbBtn,html[data-focus=\"on\"] #thumbSheet,html[data-focus=\"on\"] #thumbBackdrop{display:none!important}"
  + "@media (max-width:760px){#thumbBtn{bottom:calc(76px + env(safe-area-inset-bottom,0px))}}"
  + "body:has(#rangeBar:not([hidden])) #thumbBtn{bottom:calc(168px + env(safe-area-inset-bottom,0px))}"
  + "@media print{#thumbBtn,#thumbSheet,#thumbBackdrop{display:none!important}}";
var THUMB_SIZES = ["s", "m", "l", "xl", "xxl"];
var THUMB_SIZE_LABELS = { s: "Small", m: "Medium", l: "Large", xl: "Extra large (28px)", xxl: "Largest (32px)" };
var THUMB_FONTS = ["serif", "sans", "easy"];
var THUMB_FONT_LABELS = { serif: "Serif", sans: "Sans", easy: "Easy read" };
var THUMB_RATES = ["0.8", "0.95", "1.1", "1.25", "1.4"];
var thumbBtn = null;
var thumbSheet = null;
var thumbBackdrop = null;
var thumbBtns = {};
var thumbSheetBtns = [];
var thumbWired = false;
var thumbObserver = null;

function thumbIconHtml(icon, label) {
  if (!icon || typeof NTApp.icon !== "function") return label;
  return NTApp.icon(icon) + " " + label;
}
function thumbIsReadView() {
  if (NTApp.state && NTApp.state.view) return NTApp.state.view === "read";
  var el = document.getElementById("view-read");
  return !!(el && !el.hidden);
}
function thumbSheetOpen() {
  return !!(thumbSheet && !thumbSheet.hidden);
}
function thumbCurVal(selId, uiKey, allowed, dflt) {
  var sel = document.getElementById(selId);
  if (sel && allowed.indexOf(sel.value) > -1) return sel.value;
  var v = NTApp.S && NTApp.S.ui ? NTApp.S.ui[uiKey] : null;
  if (v !== null && v !== undefined && allowed.indexOf(String(v)) > -1) return String(v);
  return dflt;
}
function thumbNextVal(cur, allowed) {
  return allowed[(allowed.indexOf(cur) + 1) % allowed.length];
}
function thumbSetSelect(selId, value) {
  var sel = document.getElementById(selId);
  if (!sel) return false;
  sel.value = value;
  try { sel.dispatchEvent(new Event("change", { bubbles: true })); }
  catch (e) { if (typeof sel.onchange === "function") sel.onchange(); }
  return true;
}
function thumbSetUi(key, value, numeric) {
  NTApp.S = NTApp.S || {};
  NTApp.S.ui = NTApp.S.ui || {};
  NTApp.S.ui[key] = numeric ? +value : value;
  if (NTApp.applyUiPrefs) NTApp.applyUiPrefs();
  if (NTApp.persist) NTApp.persist();
}
function thumbIsReadNow() {
  return (NTApp.state && NTApp.isRead && NTApp.state.book) ? !!NTApp.isRead(NTApp.state.book, NTApp.state.ch) : false;
}
function thumbToggleMark() {
  var btn = document.getElementById("markReadBtn");
  if (btn && btn.click) { btn.click(); return true; }
  if (NTApp.isRead && NTApp.setRead && NTApp.state) {
    var now = !NTApp.isRead(NTApp.state.book, NTApp.state.ch);
    NTApp.setRead(NTApp.state.book, NTApp.state.ch, now);
    if (NTApp.renderRead) NTApp.renderRead();
    if (NTApp.toast) NTApp.toast(now ? "Chapter marked read" : "Read mark removed");
    return true;
  }
  return false;
}
function thumbToggleListen() {
  var btn = document.getElementById("speakBtn");
  if (btn && btn.click) { btn.click(); return true; }
  if (typeof toggleSpeak === "function") { toggleSpeak(btn); return true; }
  return false;
}
function thumbListenPressed() {
  var btn = document.getElementById("speakBtn");
  return !!(btn && btn.getAttribute && btn.getAttribute("aria-pressed") === "true");
}
function thumbListenLabel() {
  var btn = document.getElementById("speakBtn");
  if (!btn) return "Listen";
  var t = (btn.textContent || "").replace(/\s+/g, " ").trim();
  if (t.indexOf("Pause") > -1) return "Pause listening";
  if (t.indexOf("Resume") > -1) return "Resume listening";
  if (t.indexOf("Stop") > -1) return "Stop listening";
  if (thumbListenPressed()) return "Pause listening";
  return "Listen";
}
function thumbFocusOn() {
  if (NTApp.isFocusMode) return !!NTApp.isFocusMode();
  var root = document.documentElement;
  return !!(root && root.getAttribute && root.getAttribute("data-focus") === "on");
}
function thumbRulerOn() {
  if (NTApp.rulerOn) return !!NTApp.rulerOn();
  var btn = document.getElementById("rulerBtn");
  return !!(btn && btn.getAttribute && btn.getAttribute("aria-pressed") === "true");
}
function thumbSetBtn(act, label, icon, pressed) {
  var btn = thumbBtns[act];
  if (!btn) return;
  btn.innerHTML = thumbIconHtml(icon, label);
  btn.setAttribute("aria-label", label);
  if (pressed === null) { if (btn.removeAttribute) btn.removeAttribute("aria-pressed"); }
  else btn.setAttribute("aria-pressed", pressed ? "true" : "false");
}
function thumbSyncSheet() {
  if (!thumbSheet) return;
  var readNow = thumbIsReadNow();
  var focusOn = thumbFocusOn();
  var rulerOn = thumbRulerOn();
  var size = thumbCurVal("sizeSelR1", "size", THUMB_SIZES, "m");
  var font = thumbCurVal("fontSelR1", "font", THUMB_FONTS, "serif");
  var rate = thumbCurVal("rateSelR1", "rate", THUMB_RATES, "0.95");
  thumbSetBtn("mark", readNow ? "Mark chapter unread" : "Mark chapter read", "check", readNow);
  thumbSetBtn("listen", thumbListenLabel(), "volume", thumbListenPressed());
  thumbSetBtn("size", "Text size: " + THUMB_SIZE_LABELS[size], "text", null);
  thumbSetBtn("font", "Font: " + THUMB_FONT_LABELS[font], "text", null);
  thumbSetBtn("speed", "Listen speed: " + rate + "x", "volume", null);
  thumbSetBtn("focus", "Focus mode: " + (focusOn ? "On" : "Off"), "read", focusOn);
  thumbSetBtn("ruler", "Reading ruler: " + (rulerOn ? "On" : "Off"), "text", rulerOn);
}
function thumbRefocus(act) {
  var btn = thumbBtns[act];
  if (btn && btn.focus) btn.focus();
}
function thumbActMark() {
  thumbToggleMark();
  thumbSyncSheet();
  thumbSyncVisibility();
  thumbRefocus("mark");
}
function thumbActListen() {
  thumbToggleListen();
  thumbSyncSheet();
  thumbRefocus("listen");
  if (typeof setTimeout === "function") setTimeout(thumbSyncSheet, 60);
}
function thumbCycleSize() {
  var next = thumbNextVal(thumbCurVal("sizeSelR1", "size", THUMB_SIZES, "m"), THUMB_SIZES);
  if (!thumbSetSelect("sizeSelR1", next)) thumbSetUi("size", next, false);
  thumbSyncSheet();
  return next;
}
function thumbCycleFont() {
  var next = thumbNextVal(thumbCurVal("fontSelR1", "font", THUMB_FONTS, "serif"), THUMB_FONTS);
  if (!thumbSetSelect("fontSelR1", next)) thumbSetUi("font", next, false);
  thumbSyncSheet();
  return next;
}
function thumbCycleSpeed() {
  var next = thumbNextVal(thumbCurVal("rateSelR1", "rate", THUMB_RATES, "0.95"), THUMB_RATES);
  if (!thumbSetSelect("rateSelR1", next)) thumbSetUi("rate", next, true);
  thumbSyncSheet();
  return next;
}
function thumbActFocus() {
  if (NTApp.toggleFocusMode) NTApp.toggleFocusMode();
  else if (NTApp.setFocusMode) NTApp.setFocusMode(!thumbFocusOn());
  thumbSyncSheet();
  if (thumbFocusOn()) {
    thumbCloseSheet(false);
    var ex = document.getElementById("focusExitBtn");
    if (ex && ex.focus) ex.focus();
  }
}
function thumbActRuler() {
  if (NTApp.toggleRuler) NTApp.toggleRuler();
  else if (NTApp.setRuler) NTApp.setRuler(!thumbRulerOn());
  thumbSyncSheet();
}
function thumbActClose() {
  thumbCloseSheet(true);
}
var THUMB_ACTS = {
  mark: thumbActMark, listen: thumbActListen, size: thumbCycleSize,
  font: thumbCycleFont, speed: thumbCycleSpeed, focus: thumbActFocus,
  ruler: thumbActRuler, close: thumbActClose
};
function thumbDispatch(act) {
  var handler = THUMB_ACTS[act];
  if (handler) handler();
}
function thumbStopEvent(e) {
  if (e.preventDefault) e.preventDefault();
  if (e.stopPropagation) e.stopPropagation();
}
function thumbCloseSheet(returnFocus) {
  if (thumbSheet) thumbSheet.hidden = true;
  if (thumbBackdrop) thumbBackdrop.hidden = true;
  if (thumbBtn) thumbBtn.setAttribute("aria-expanded", "false");
  if (returnFocus && thumbBtn && thumbBtn.focus) thumbBtn.focus();
}
function thumbSyncVisibility() {
  if (!thumbBtn) return false;
  var show = thumbIsReadView();
  thumbBtn.hidden = !show;
  if (!show && thumbSheetOpen()) thumbCloseSheet(false);
  return show;
}
function thumbOpenSheet() {
  if (!thumbEnsureEls()) return false;
  if (!thumbIsReadView()) { thumbSyncVisibility(); return false; }
  thumbSyncSheet();
  thumbBackdrop.hidden = false;
  thumbSheet.hidden = false;
  if (thumbBtn) thumbBtn.setAttribute("aria-expanded", "true");
  thumbSyncVisibility();
  var first = thumbSheetBtns[0];
  if (first && first.focus) first.focus();
  return true;
}
function thumbToggleSheet() {
  if (thumbSheetOpen()) { thumbCloseSheet(true); return false; }
  return thumbOpenSheet();
}
function thumbForeignDialogOpen() {
  if (document.querySelector && document.querySelector(".shortcuts-dialog")) return true;
  var sels = ["[data-va-sheet]", "#comfortSheet", "#presenterSheet", "#welcomeSheet", "#discussionSheet", "#kidsSheet", "#audioExtrasPanel", "#careSheet", "#biblioSheet", "#changelogSheet", "#packetSheet", "#migrationSheet", "#noticesSheet", "#us101Sheet", "#us102Sheet", "#qrSheet"];
  for (var i = 0; i < sels.length; i++) {
    var el = document.querySelector && document.querySelector(sels[i]);
    if (el && !el.hidden) return true;
  }
  return false;
}
function thumbTrapTab(e) {
  var btns = thumbSheetBtns.filter(function (b) { return !b.hidden && !b.disabled; });
  if (!btns.length) return;
  var first = btns[0], last = btns[btns.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function thumbOnDocKeydown(e) {
  if (!thumbSheetOpen() || !e) return;
  if (thumbForeignDialogOpen()) return;
  if (e.key === "Escape") { thumbStopEvent(e); thumbCloseSheet(true); return; }
  if (e.key === "Tab") thumbTrapTab(e);
}
function thumbOnDocClick(e) {
  thumbSyncVisibility();
  if (!thumbSheetOpen()) return;
  if (!e || !e.target) return;
  if (thumbSheet.contains && thumbSheet.contains(e.target)) return;
  if (e.target === thumbBtn || e.target === thumbBackdrop) return;
  thumbCloseSheet(false);
}
function thumbEnsureStyle() {
  if (document.getElementById("thumbStyle")) return true;
  var el = document.createElement("style");
  el.id = "thumbStyle";
  el.type = "text/css";
  el.textContent = THUMB_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function thumbMakeActButton(def) {
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "thumb-act";
  btn.setAttribute("data-thumb-act", def.act);
  btn.textContent = def.label;
  btn.addEventListener("click", function () { thumbDispatch(def.act); });
  thumbBtns[def.act] = btn;
  thumbSheetBtns.push(btn);
  return btn;
}
function thumbEnsureEls() {
  if (thumbBtn && thumbSheet && thumbBackdrop) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  thumbEnsureStyle();
  thumbBtn = document.createElement("button");
  thumbBtn.type = "button";
  thumbBtn.id = "thumbBtn";
  thumbBtn.className = "thumb-btn no-print";
  thumbBtn.setAttribute("aria-label", "Quick actions");
  thumbBtn.setAttribute("aria-haspopup", "dialog");
  thumbBtn.setAttribute("aria-expanded", "false");
  thumbBtn.setAttribute("aria-controls", "thumbSheet");
  thumbBtn.innerHTML = thumbIconHtml("text", "Actions");
  thumbBtn.addEventListener("click", function () { thumbToggleSheet(); });
  thumbBackdrop = document.createElement("div");
  thumbBackdrop.id = "thumbBackdrop";
  thumbBackdrop.className = "thumb-backdrop";
  thumbBackdrop.setAttribute("aria-hidden", "true");
  thumbBackdrop.hidden = true;
  thumbBackdrop.addEventListener("click", function () { thumbCloseSheet(true); });
  thumbSheet = document.createElement("div");
  thumbSheet.id = "thumbSheet";
  thumbSheet.className = "thumb-sheet";
  thumbSheet.setAttribute("role", "dialog");
  thumbSheet.setAttribute("aria-modal", "true");
  thumbSheet.setAttribute("aria-labelledby", "thumbSheetTitle");
  thumbSheet.hidden = true;
  var title = document.createElement("h2");
  title.id = "thumbSheetTitle";
  title.textContent = "Quick actions";
  thumbSheet.appendChild(title);
  [
    { act: "mark", label: "Mark chapter read" },
    { act: "listen", label: "Listen" },
    { act: "size", label: "Text size: Medium" },
    { act: "font", label: "Font: Serif" },
    { act: "speed", label: "Listen speed: 0.95x" },
    { act: "focus", label: "Focus mode: Off" },
    { act: "ruler", label: "Reading ruler: Off" },
    { act: "close", label: "Close" }
  ].forEach(function (def) { thumbSheet.appendChild(thumbMakeActButton(def)); });
  document.body.appendChild(thumbBtn);
  document.body.appendChild(thumbBackdrop);
  document.body.appendChild(thumbSheet);
  thumbSyncSheet();
  return true;
}
function thumbObserveView() {
  if (thumbObserver || typeof MutationObserver === "undefined") return;
  var root = document.getElementById("view-read") || document.body;
  if (!root) return;
  try {
    thumbObserver = new MutationObserver(function () { thumbSyncVisibility(); });
    thumbObserver.observe(root, { attributes: true, attributeFilter: ["hidden"], childList: true });
  } catch (e) { thumbObserver = null; }
}
function thumbWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (thumbWired) { thumbSyncVisibility(); return true; }
  if (!thumbEnsureEls()) return false;
  thumbWired = true;
  document.addEventListener("click", thumbOnDocClick, false);
  document.addEventListener("keydown", thumbOnDocKeydown, false);
  thumbObserveView();
  thumbSyncVisibility();
  return true;
}
NTApp.wireThumbSheet = thumbWire;
NTApp.openThumbSheet = thumbOpenSheet;
NTApp.closeThumbSheet = function () { thumbCloseSheet(true); };
NTApp.toggleThumbSheet = thumbToggleSheet;
NTApp.isThumbSheetOpen = thumbSheetOpen;
NTApp.syncThumbSheet = function () { thumbSyncSheet(); return thumbSyncVisibility(); };
if (typeof document !== "undefined") {
  if (document.body) thumbWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", thumbWire);
}
