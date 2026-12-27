"use strict";
/* US-084 Document Picture-in-Picture floating reader: a compact always-on-top
   surface showing the current chapter (title + verse lines) with Listen/Stop
   transport and chapter stepping, so narration stays controllable while the
   listener switches apps. Audio lives in this (opener) window: every transport
   action delegates to the opener's existing read-aloud machinery (#speakBtn /
   NTApp.toggleSpeak / NTApp.stopSpeech / opener speechSynthesis), never to the
   PiP window's own speechSynthesis, so playback continues in the main tab.
   Guarded throughout: unsupported browsers toast and return false; no path
   throws. Sync: while open, a light poll re-renders when NTApp.state chapter
   changes and mirrors the opener Listen label. Wired: this script is loaded
   in index.html and the opener button lives in the Missing view. */
window.NTApp = window.NTApp || {};

var pipWin = null;
var pipPollId = null;
var pipRenderedKey = "";
var PIP_UNSUPPORTED = "Picture-in-picture reader needs a Chromium-based browser (Chrome or Edge) - try the regular Listen button instead";

function pipEsc(s) {
  if (typeof NTApp.esc === "function") return NTApp.esc(s);
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function pipToastUnsupported() {
  try { if (typeof NTApp.toast === "function") NTApp.toast(PIP_UNSUPPORTED); } catch (e) { /* toast is best-effort */ }
}
function pipToastRejected() {
  try { if (typeof NTApp.toast === "function") NTApp.toast("Picture-in-picture could not be opened - try again from a visible tab."); } catch (e) { /* toast is best-effort */ }
}
function pipSupported() {
  try {
    return !!(window.documentPictureInPicture && typeof window.documentPictureInPicture.requestWindow === "function");
  } catch (e) { return false; }
}
function pipThemeVar(name, fallback) {
  try {
    if (typeof getComputedStyle !== "function" || !document.documentElement) return fallback;
    var v = getComputedStyle(document.documentElement).getPropertyValue(name);
    v = v ? String(v).trim() : "";
    return v || fallback;
  } catch (e) { return fallback; }
}
function pipChapterKey() {
  var st = NTApp.state || {};
  return String(st.book || "?") + "|" + String(st.ch || "?");
}
function pipChapterTitle(bookId, ch) {
  var b = null;
  try { b = typeof NTApp.bookById === "function" ? NTApp.bookById(bookId) : null; } catch (e) { b = null; }
  return (b && b.name ? b.name : String(bookId || "")) + " " + ch;
}
function pipVersesHtml(bookId, ch) {
  var vs = {};
  try { vs = typeof NTApp.verses === "function" ? NTApp.verses(bookId, ch) || {} : {}; } catch (e) { vs = {}; }
  var keys = Object.keys(vs).sort(function (a, b) { return +a - +b; });
  if (!keys.length) return "<p class='pip-empty'>No verses to show here.</p>";
  return keys.map(function (k) {
    return "<p class='pip-verse'><span class='pip-vnum'>" + pipEsc(k) + "</span> " + pipEsc(vs[k]) + "</p>";
  }).join("");
}
function pipListenLabel() {
  var btn = null;
  try { btn = document.getElementById("speakBtn"); } catch (e) { btn = null; }
  if (!btn) return "Listen";
  var t = "";
  try { t = String(btn.textContent || "").trim(); } catch (e) { t = ""; }
  if (t.indexOf("Resume") >= 0) return "Resume";
  if (t.indexOf("Pause") >= 0) return "Pause";
  return "Listen";
}
function pipChapterPlainText() {
  var st = NTApp.state || {};
  var vs = {};
  try { vs = typeof NTApp.verses === "function" ? NTApp.verses(st.book, st.ch) || {} : {}; } catch (e) { vs = {}; }
  return Object.keys(vs).sort(function (a, b) { return +a - +b; }).map(function (k) { return vs[k]; }).join(" ");
}
function pipSpeakRate() {
  var ui = NTApp.S && NTApp.S.ui;
  return (ui && ui.rate) || 0.95;
}
function pipFallbackSpeak() {
  try {
    var ss = window.speechSynthesis;
    if (!ss) { pipToastUnsupported(); return false; }
    if (ss.speaking || ss.pending) { ss.cancel(); return true; }
    var text = pipChapterPlainText();
    if (!text) { if (NTApp.toast) NTApp.toast("No verses to listen to here"); return false; }
    var Ctor = window.SpeechSynthesisUtterance;
    if (!Ctor) return false;
    var u = new Ctor(text);
    u.rate = pipSpeakRate();
    ss.speak(u);
    return true;
  } catch (e) { return false; }
}
function pipToggleListen() {
  var btn = null;
  try { btn = document.getElementById("speakBtn"); } catch (e) { btn = null; }
  if (btn && btn.click) { btn.click(); return true; }
  if (typeof NTApp.toggleSpeak === "function") {
    try { NTApp.toggleSpeak(btn); return true; } catch (e) { /* fall through */ }
  }
  if (typeof toggleSpeak === "function") {
    try { toggleSpeak(btn); return true; } catch (e2) { /* fall through */ }
  }
  return pipFallbackSpeak();
}
function pipStopListen() {
  if (typeof NTApp.stopSpeech === "function") {
    try { NTApp.stopSpeech(); return true; } catch (e) { /* fall through */ }
  }
  var btn = null;
  try { btn = document.getElementById("stopSpeakBtn"); } catch (e) { btn = null; }
  if (btn && btn.click) { btn.click(); return true; }
  try { if (window.speechSynthesis) window.speechSynthesis.cancel(); return true; } catch (e3) { return false; }
}
function pipStepCrossBook(order, idx, delta) {
  if (delta < 0 && idx > 0) return { book: order[idx - 1], ch: NTApp.chapterCount(order[idx - 1]) };
  if (delta > 0 && idx < order.length - 1) return { book: order[idx + 1], ch: 1 };
  return null;
}
function pipStepTarget(delta) {
  try {
    var st = NTApp.state || {};
    var order = NTApp.NT_ORDER || [];
    var idx = order.indexOf(st.book);
    if (idx < 0) return null;
    var count = typeof NTApp.chapterCount === "function" ? NTApp.chapterCount(st.book) : 0;
    if (delta < 0 && st.ch > 1) return { book: st.book, ch: st.ch - 1 };
    if (delta > 0 && st.ch < count) return { book: st.book, ch: st.ch + 1 };
    return pipStepCrossBook(order, idx, delta);
  } catch (e) { return null; }
}
function pipStepChapter(delta) {
  var t = pipStepTarget(delta);
  if (!t) return false;
  try {
    if (typeof NTApp.openBook === "function") NTApp.openBook(t.book, t.ch);
    else { NTApp.state.book = t.book; NTApp.state.ch = t.ch; }
  } catch (e) { return false; }
  pipRenderNow();
  return true;
}
function pipStyleText() {
  var paper = pipThemeVar("--paper", "#f5f5f7");
  var ink = pipThemeVar("--ink", "#161617");
  var accent = pipThemeVar("--accent", "#0066cc");
  return "body{margin:0;background:" + paper + ";color:" + ink + ";font-family:Georgia,serif;line-height:1.5}" +
    ".pip-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px 10px;position:sticky;top:0;background:" + paper + ";border-bottom:1px solid " + accent + "}" +
    ".pip-bar button{font:inherit;font-size:14px;min-height:44px;padding:6px 12px;border-radius:999px;border:1px solid " + accent + ";background:transparent;color:" + accent + ";cursor:pointer}" +
    ".pip-bar button.pip-primary{background:" + accent + ";color:#fff}" +
    ".pip-title{font-size:17px;font-weight:700;margin:10px 12px 2px}" +
    ".pip-verse{margin:0 12px 8px;font-size:15px}" +
    ".pip-vnum{font-weight:700;color:" + accent + "}" +
    ".pip-empty{margin:10px 12px;color:" + ink + ";opacity:.75}" +
    "button:focus-visible{outline:2px solid " + accent + ";outline-offset:2px}";
}
function pipBodyHtml(title) {
  var st = NTApp.state || {};
  return "<header class='pip-bar'>" +
    "<button type='button' id='pipPrevBtn' aria-label='Previous chapter'>Prev</button>" +
    "<button type='button' id='pipListenBtn' class='pip-primary' aria-pressed='false'>Listen</button>" +
    "<button type='button' id='pipStopBtn'>Stop</button>" +
    "<button type='button' id='pipNextBtn' aria-label='Next chapter'>Next</button>" +
    "<button type='button' id='pipCloseBtn' aria-label='Close floating reader'>Close</button>" +
    "</header>" +
    "<h1 class='pip-title'>" + pipEsc(title) + "</h1>" +
    "<main>" + pipVersesHtml(st.book, st.ch) + "</main>";
}
function pipWireButtons(pdoc) {
  function on(id, fn) {
    var el = pdoc.getElementById(id);
    if (el && el.addEventListener) el.addEventListener("click", fn);
    return el;
  }
  on("pipListenBtn", function () { pipToggleListen(); pipSyncLabel(); });
  on("pipStopBtn", function () { pipStopListen(); pipSyncLabel(); });
  on("pipPrevBtn", function () { pipStepChapter(-1); });
  on("pipNextBtn", function () { pipStepChapter(1); });
  on("pipCloseBtn", function () { pipCloseReader(); });
}
function pipSyncLabel() {
  if (!pipWin || pipWin.closed || !pipWin.document) return;
  var el = pipWin.document.getElementById && pipWin.document.getElementById("pipListenBtn");
  if (!el) return;
  var label = pipListenLabel();
  el.textContent = label;
  if (el.setAttribute) el.setAttribute("aria-pressed", label === "Listen" ? "false" : "true");
}
function pipRender(win) {
  var pdoc = win.document;
  var st = NTApp.state || {};
  var title = pipChapterTitle(st.book, st.ch);
  if (pdoc.head && pdoc.createElement && !pdoc.getElementById("pipStyle")) {
    var style = pdoc.createElement("style");
    style.id = "pipStyle";
    style.textContent = pipStyleText();
    pdoc.head.appendChild(style);
  }
  if (pdoc.body) pdoc.body.innerHTML = pipBodyHtml(title);
  if ("title" in pdoc) pdoc.title = title;
  pipWireButtons(pdoc);
  pipRenderedKey = pipChapterKey();
  pipSyncLabel();
  return title;
}
function pipRenderNow() {
  if (!pipWin || pipWin.closed) return false;
  try { pipRender(pipWin); return true; } catch (e) { return false; }
}
function pipCleanup() {
  if (pipPollId !== null) { clearInterval(pipPollId); pipPollId = null; }
  pipWin = null;
  pipRenderedKey = "";
}
function pipSyncTick() {
  try {
    if (!pipWin || pipWin.closed) { pipCleanup(); return; }
    if (pipChapterKey() !== pipRenderedKey) pipRenderNow();
    else pipSyncLabel();
  } catch (e) { /* poll must never throw */ }
}
function pipStartPoll() {
  if (pipPollId !== null) return;
  pipPollId = setInterval(pipSyncTick, 500);
}
function pipOpenNow(win) {
  pipWin = win;
  try { if (win.addEventListener) win.addEventListener("pagehide", pipCleanup); } catch (e) { /* guarded */ }
  pipRender(win);
  pipStartPoll();
  return true;
}
function pipExistingWindow() {
  if (pipWin && !pipWin.closed) return pipWin;
  try {
    var w = window.documentPictureInPicture && window.documentPictureInPicture.window;
    return w && !w.closed ? w : null;
  } catch (e) { return null; }
}
function pipCloseReader() {
  var win = pipWin;
  pipCleanup();
  try { if (win && win.close) win.close(); } catch (e) { /* already gone */ }
  return true;
}
function pipOnDelegatedClick(e) {
  try {
    var t = e && e.target && e.target.closest ? e.target.closest("[data-pip-open]") : null;
    if (!t) return;
    if (e.preventDefault) e.preventDefault();
    NTApp.openPipReader();
  } catch (err) { /* delegation must never throw */ }
}
function pipWireDelegation() {
  if (typeof document === "undefined" || !document.addEventListener) return;
  document.addEventListener("click", pipOnDelegatedClick);
}

NTApp.openPipReader = function () {
  try {
    if (!pipSupported()) { pipToastUnsupported(); return false; }
    var existing = pipExistingWindow();
    if (existing) {
      var okNow = pipOpenNow(existing);
      try { if (existing.focus) existing.focus(); } catch (e) { /* focus is best-effort */ }
      return okNow;
    }
    return window.documentPictureInPicture.requestWindow({ width: 400, height: 540 }).then(function (win) {
      try { return pipOpenNow(win); } catch (e) { pipToastUnsupported(); return false; }
    }).catch(function () { pipToastRejected(); return false; });
  } catch (e) {
    pipToastUnsupported();
    return false;
  }
};
NTApp.closePipReader = pipCloseReader;
NTApp.pipReaderOpen = function () { return !!(pipWin && !pipWin.closed); };

if (typeof document !== "undefined") {
  if (document.body) pipWireDelegation();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", pipWireDelegation);
}
try { window.addEventListener("pagehide", pipCleanup); } catch (e) { /* no window events */ }
