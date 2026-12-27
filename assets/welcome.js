"use strict";
/* US-122 guided first-run: a skippable 3-step welcome overlay (Read,
   Listen, Memorize) shown automatically once, on window load + 800ms so
   it never blocks first paint, and only once the app has booted
   (NTApp.S exists). Any dismissal -- Skip, Start, a step's Go button,
   Escape, backdrop or outside click -- persists localStorage
   nt-atlas-welcomed="1" so later loads stay clean; in private-mode
   webviews where storage throws, a per-session flag still shows it only
   once. Replay any time via NTApp.openWelcome(true) or any element
   carrying [data-welcome-replay] (e.g. a Help button added by the
   integrating view). Dialog housekeeping mirrors comfort.js: role=dialog
   + aria-modal, Tab trapped among sheet buttons, Escape and backdrop
   clicks close, focus returns to the element that opened the sheet.
   Z-order 9100/9101 sits below the shortcuts dialog (10000).
   API: NTApp.openWelcome(force?), NTApp.closeWelcome(),
   NTApp.isWelcomeOpen(), NTApp.wireWelcome(), NTApp.welcomePanelHtml(). */
window.NTApp = window.NTApp || {};

var WELCOME_KEY = "nt-atlas-welcomed";
var WELCOME_CSS = "#welcomeBackdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9100}"
  + "#welcomeSheet{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9101;width:min(480px,calc(100vw - 32px));max-height:86vh;overflow:auto;padding:18px 18px calc(18px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border:1px solid var(--line,#e6e6ea);border-radius:20px;box-shadow:0 12px 40px rgba(0,0,0,.3)}"
  + "#welcomeSheet .welcome-step{border-top:1px solid var(--line,#e6e6ea);padding:14px 0}"
  + "#welcomeSheet .welcome-step h3{margin:0 0 6px}"
  + "#welcomeSheet .welcome-act{min-height:48px;padding:10px 16px;margin:2px 6px 2px 0;font:inherit;font-size:1.05rem;cursor:pointer}"
  + "#welcomeSheet[hidden],#welcomeBackdrop[hidden]{display:none!important}"
  + "@media print{#welcomeSheet,#welcomeBackdrop{display:none!important}}";
var welcomeSheetEl = null;
var welcomeBackdropEl = null;
var welcomeReturnEl = null;
var welcomeStep = 0;
var welcomeWired = false;
var welcomeSessionDismissed = false;
var welcomeAutoShown = false;

function welcomeIcon(name, label) {
  if (!name || typeof NTApp.icon !== "function") return label;
  return NTApp.icon(name) + " " + label;
}
function welcomeStoredWelcomed() {
  try {
    return window.localStorage.getItem(WELCOME_KEY) === "1";
  } catch (e) {
    return false;
  }
}
function welcomeMarkWelcomed() {
  welcomeSessionDismissed = true;
  try {
    window.localStorage.setItem(WELCOME_KEY, "1");
  } catch (e) { /* private mode: the session flag above still stops loops */ }
}
function welcomeIsWelcomed() {
  return welcomeSessionDismissed || welcomeStoredWelcomed();
}
function welcomeStepHtml(n, icon, title, body, go) {
  return "<section class='welcome-step' data-welcome-step='" + n + "' aria-label='Step " + (n + 1) + " of 3: " + title + "'>" +
    "<h3>" + welcomeIcon(icon, (n + 1) + ". " + title) + "</h3>" +
    "<p>" + body + "</p>" +
    "<button type='button' class='btn primary welcome-act' data-welcome-go='" + go + "'>Go to " + title + "</button>" +
    "</section>";
}
function welcomePanelHtml() {
  return "<h2 id='welcomeSheetTitle' style='margin:0'>Welcome to NT Atlas</h2>" +
    "<p class='muted' style='font-size:1.05rem'>Three small steps to make this atlas yours. Skip anytime - you can replay this guide from Help.</p>" +
    "<p class='muted' id='welcomeStepLabel'>Step 1 of 3</p>" +
    welcomeStepHtml(0, "read", "Read",
      "Open a chapter and tap a verse to star it into flashcards. Starred verses gather into your own deck to review whenever you like.",
      "read") +
    welcomeStepHtml(1, "volume", "Listen",
      "Your device voice can read a chapter aloud. It is opt-in: nothing plays until you tap Listen, and you can stop it any time.",
      "listen") +
    welcomeStepHtml(2, "refresh", "Memorize",
      "Starred verses come back a few at a time as due cards each day - small steps, a handful at a time, so review never becomes a pile-up.",
      "memorize") +
    "<p class='muted'>Everything is stored on this device and works offline. Your progress, notes and bookmarks stay private; export a backup from time to time to keep them safe.</p>" +
    "<div class='row welcome-foot'>" +
    "<button type='button' class='btn tonal welcome-act' data-welcome-act='skip'>Skip</button>" +
    "<button type='button' class='btn tonal welcome-act' data-welcome-act='back' hidden>Back</button>" +
    "<button type='button' class='btn primary welcome-act' data-welcome-act='next'>Next</button>" +
    "<button type='button' class='btn primary welcome-act' data-welcome-act='start' hidden>Start</button>" +
    "</div>";
}
function welcomeSyncStep() {
  if (!welcomeSheetEl || !welcomeSheetEl.querySelectorAll) return;
  var panels = welcomeSheetEl.querySelectorAll("[data-welcome-step]");
  for (var i = 0; i < panels.length; i++) {
    panels[i].hidden = (+panels[i].dataset.welcomeStep !== welcomeStep);
  }
  var foot = welcomeSheetEl.querySelectorAll("[data-welcome-act]");
  for (var j = 0; j < foot.length; j++) {
    var act = foot[j].dataset.welcomeAct;
    if (act === "back") foot[j].hidden = welcomeStep === 0;
    else if (act === "next") foot[j].hidden = welcomeStep >= 2;
    else if (act === "start") foot[j].hidden = welcomeStep < 2;
  }
  var label = document.getElementById("welcomeStepLabel");
  if (label) label.textContent = "Step " + (welcomeStep + 1) + " of 3";
}
function welcomeSetStep(n) {
  welcomeStep = Math.max(0, Math.min(2, n));
  welcomeSyncStep();
}
function welcomeIsOpen() { return !!(welcomeSheetEl && !welcomeSheetEl.hidden); }
function welcomeClose(returnFocus) {
  if (welcomeIsOpen()) welcomeMarkWelcomed();
  if (welcomeSheetEl) welcomeSheetEl.hidden = true;
  if (welcomeBackdropEl) welcomeBackdropEl.hidden = true;
  if (!returnFocus) return;
  if (welcomeReturnEl && welcomeReturnEl.focus) welcomeReturnEl.focus();
}
function welcomeGoRead() {
  welcomeClose(false);
  if (typeof NTApp.openBook === "function" && NTApp.state && NTApp.state.book) {
    NTApp.openBook(NTApp.state.book, NTApp.state.ch || 1);
  } else if (typeof NTApp.switchView === "function") {
    NTApp.switchView("read");
  }
}
function welcomeStartListen(left) {
  var btn = document.getElementById("speakBtn");
  if (btn && btn.getAttribute && btn.getAttribute("aria-pressed") === "true") return true;
  if (btn && btn.click) { btn.click(); return true; }
  if (left > 0) {
    setTimeout(function () { welcomeStartListen(left - 1); }, 60);
    return true;
  }
  if (typeof NTApp.toast === "function") {
    NTApp.toast("Tap Listen in the reader to hear this chapter read aloud.");
  }
  return false;
}
function welcomeGoListen() {
  welcomeGoRead();
  welcomeStartListen(8);
}
function welcomeGoMemorize() {
  welcomeClose(false);
  if (typeof NTApp.switchView === "function") NTApp.switchView("memorize");
}
function welcomeActionElOf(target) {
  var el = target;
  while (el) {
    if (el.dataset && (el.dataset.welcomeAct || el.dataset.welcomeGo)) return el;
    if (el === welcomeSheetEl) return null;
    el = el.parentNode;
  }
  return null;
}
function welcomeHandleGo(go) {
  if (go === "read") welcomeGoRead();
  else if (go === "listen") welcomeGoListen();
  else if (go === "memorize") welcomeGoMemorize();
}
function welcomeHandleAct(act) {
  if (act === "skip") welcomeClose(true);
  else if (act === "start") welcomeGoMemorize();
  else if (act === "next") welcomeSetStep(welcomeStep + 1);
  else if (act === "back") welcomeSetStep(welcomeStep - 1);
}
function welcomeOnSheetClick(e) {
  if (!e || !e.target) return;
  var btn = welcomeActionElOf(e.target);
  if (!btn) return;
  if (e.preventDefault) e.preventDefault();
  if (btn.dataset.welcomeGo) {
    welcomeHandleGo(btn.dataset.welcomeGo);
    return;
  }
  welcomeHandleAct(btn.dataset.welcomeAct);
}
function welcomeOpen(force) {
  if (welcomeIsOpen()) return true;
  if (!force && welcomeIsWelcomed()) return false;
  if (!welcomeEnsureEls()) return false;
  welcomeReturnEl = document.activeElement || null;
  welcomeStep = 0;
  welcomeSheetEl.innerHTML = welcomePanelHtml();
  welcomeBackdropEl.hidden = false;
  welcomeSheetEl.hidden = false;
  welcomeSyncStep();
  var btns = welcomeSheetEl.querySelectorAll ? welcomeSheetEl.querySelectorAll("button") : [];
  for (var i = 0; i < btns.length; i++) {
    if (!btns[i].hidden && !btns[i].disabled && btns[i].focus) { btns[i].focus(); break; }
  }
  return true;
}
function welcomeTrapTab(e) {
  var btns = [];
  if (welcomeSheetEl.querySelectorAll) btns = welcomeSheetEl.querySelectorAll("button");
  var visible = [];
  for (var i = 0; i < btns.length; i++) { if (!btns[i].hidden && !btns[i].disabled) visible.push(btns[i]); }
  if (!visible.length) return;
  var first = visible[0], last = visible[visible.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function welcomeOnKeydown(e) {
  if (!welcomeIsOpen() || !e) return;
  if (e.key === "Escape") {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    welcomeClose(true);
    return;
  }
  if (e.key === "Tab") welcomeTrapTab(e);
}
function welcomeInsideSheet(target) {
  var el = target;
  while (el) {
    if (el === welcomeSheetEl || el === welcomeBackdropEl) return true;
    el = el.parentNode;
  }
  return false;
}
function welcomeReplayElOf(target) {
  var el = target;
  while (el) {
    if (el.dataset && "welcomeReplay" in el.dataset) return el;
    el = el.parentNode;
  }
  return null;
}
function welcomeOnDocClick(e) {
  if (!e || !e.target) return;
  if (welcomeReplayElOf(e.target)) return;
  if (!welcomeIsOpen()) return;
  if (welcomeInsideSheet(e.target)) return;
  welcomeClose(false);
}
function welcomeOnReplayClick(e) {
  if (!e || !e.target) return;
  if (!welcomeReplayElOf(e.target)) return;
  if (e.preventDefault) e.preventDefault();
  welcomeOpen(true);
}
function welcomeEnsureStyle() {
  if (document.getElementById("welcomeStyle")) return true;
  var el = document.createElement("style");
  el.id = "welcomeStyle";
  el.type = "text/css";
  el.textContent = WELCOME_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function welcomeEnsureEls() {
  if (welcomeSheetEl && welcomeBackdropEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  welcomeEnsureStyle();
  welcomeBackdropEl = document.createElement("div");
  welcomeBackdropEl.id = "welcomeBackdrop";
  welcomeBackdropEl.className = "welcome-backdrop";
  welcomeBackdropEl.setAttribute("aria-hidden", "true");
  welcomeBackdropEl.hidden = true;
  welcomeBackdropEl.addEventListener("click", function () { welcomeClose(true); });
  welcomeSheetEl = document.createElement("div");
  welcomeSheetEl.id = "welcomeSheet";
  welcomeSheetEl.className = "welcome-sheet";
  welcomeSheetEl.setAttribute("role", "dialog");
  welcomeSheetEl.setAttribute("aria-modal", "true");
  welcomeSheetEl.setAttribute("aria-labelledby", "welcomeSheetTitle");
  welcomeSheetEl.hidden = true;
  welcomeSheetEl.addEventListener("click", welcomeOnSheetClick);
  document.body.appendChild(welcomeBackdropEl);
  document.body.appendChild(welcomeSheetEl);
  return true;
}
function welcomeWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!welcomeEnsureEls()) return false;
  if (welcomeWired) return true;
  welcomeWired = true;
  document.addEventListener("click", welcomeOnDocClick, false);
  document.addEventListener("click", welcomeOnReplayClick, false);
  document.addEventListener("keydown", welcomeOnKeydown, false);
  return true;
}
function welcomeAutoShow() {
  if (welcomeAutoShown || !NTApp.S) return false;
  if (welcomeIsWelcomed()) return false;
  if (!welcomeOpen(false)) return false;
  welcomeAutoShown = true;
  return true;
}
function welcomeScheduleAuto() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (!window.addEventListener) return;
  if (document.readyState === "complete") {
    setTimeout(welcomeAutoShow, 800);
    return;
  }
  window.addEventListener("load", function () {
    setTimeout(welcomeAutoShow, 800);
  });
}
NTApp.openWelcome = welcomeOpen;
NTApp.closeWelcome = function () { welcomeClose(true); };
NTApp.isWelcomeOpen = welcomeIsOpen;
NTApp.wireWelcome = welcomeWire;
NTApp.welcomePanelHtml = welcomePanelHtml;
NTApp.welcomeKey = WELCOME_KEY;
if (typeof document !== "undefined") {
  if (document.body) welcomeWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", welcomeWire);
  welcomeScheduleAuto();
}
