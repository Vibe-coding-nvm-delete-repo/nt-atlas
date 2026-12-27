"use strict";
/* US-124 one-tap comfort: a distressed-moment path with no plan/streak demands.
   EPIC.md US-124 -- from cold open, the header Comfort button (self-wired
   before #themeBtn when present) plus one Listen tap starts audio within
   seconds. The bottom sheet shows curated NT comfort passages in large
   text, each with Read (NTApp.openBook at the passage), Listen (the
   reader's #speakBtn / [data-listen-from], guarded with retries), and
   Share (navigator.share, copy fallback) actions. No streak or due
   information appears anywhere on this path. OT texts (e.g. Psalm 23,
   Isaiah) are deliberately excluded: the atlas text is NT only, and every
   passage is re-checked with NTApp.verseExists at its start and end
   verse before it is shown -- an invalid passage is skipped, not shown.
   Dialog housekeeping mirrors thumb-sheet.js: role=dialog + aria-modal,
   Tab trapped among sheet buttons, Escape and backdrop/outside clicks
   close, and focus returns to the element that opened the sheet.
   Z-order 9100/9101 sits below the shortcuts dialog (10000).
   API: NTApp.comfortPanelHtml(), NTApp.openComfort(), NTApp.closeComfort(),
   NTApp.isComfortOpen(), NTApp.wireComfort(), NTApp.comfortPassages. */
window.NTApp = window.NTApp || {};

var COMFORT_CSS = "#comfortBackdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9100}"
  + "#comfortSheet{position:fixed;left:0;right:0;bottom:0;z-index:9101;max-height:82vh;overflow:auto;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25)}"
  + "#comfortSheet .comfort-item{border-top:1px solid var(--line,#e6e6ea);padding:14px 0}"
  + "#comfortSheet .comfort-ref{font-weight:700;margin:0 0 6px}"
  + "#comfortSheet .comfort-text{font-size:1.3rem;line-height:1.55;margin:0 0 10px}"
  + "#comfortSheet .comfort-act{min-height:48px;padding:10px 16px;margin:2px 6px 2px 0;font:inherit;font-size:1.05rem;cursor:pointer}"
  + "#comfortSheet[hidden],#comfortBackdrop[hidden]{display:none!important}"
  + ".comfort-headbtn{min-height:44px}"
  + "@media print{#comfortBtn,#comfortSheet,#comfortBackdrop{display:none!important}}";
var COMFORT_PASSAGES = [
  { book: "JHN", ch: 14, from: 1, to: 6, title: "When your heart is troubled" },
  { book: "MAT", ch: 11, from: 28, to: 30, title: "Rest for the weary" },
  { book: "ROM", ch: 8, from: 38, to: 39, title: "Nothing can separate us from God's love" },
  { book: "PHP", ch: 4, from: 6, to: 7, title: "Peace in anxious thoughts" },
  { book: "2CO", ch: 1, from: 3, to: 4, title: "The God of all comfort" },
  { book: "REV", ch: 21, from: 4, to: 4, title: "He will wipe every tear away" },
  { book: "1PE", ch: 5, from: 7, to: 7, title: "Cast your cares on him" },
  { book: "HEB", ch: 4, from: 15, to: 16, title: "Come boldly to find mercy" }
];
var comfortSheetEl = null;
var comfortBackdropEl = null;
var comfortHeaderBtn = null;
var comfortReturnEl = null;
var comfortWired = false;

function comfortIcon(name, label) {
  if (!name || typeof NTApp.icon !== "function") return label;
  return NTApp.icon(name) + " " + label;
}
function comfortIsValid(p) {
  if (!p || !p.book || !p.ch || !p.from || !p.to || p.to < p.from) return false;
  if (typeof NTApp.verseExists === "function") {
    return !!NTApp.verseExists(p.book, p.ch, p.from) && !!NTApp.verseExists(p.book, p.ch, p.to);
  }
  if (typeof NTApp.verseText === "function") return !!NTApp.verseText(p.book, p.ch, p.from);
  return false;
}
function comfortValidPassages() {
  return COMFORT_PASSAGES.filter(comfortIsValid);
}
function comfortRef(p) {
  var book = NTApp.bookById ? NTApp.bookById(p.book) : null;
  var name = book ? book.name : p.book;
  return p.from === p.to ? name + " " + p.ch + ":" + p.from : name + " " + p.ch + ":" + p.from + "-" + p.to;
}
function comfortPassageText(p) {
  if (typeof NTApp.verseText !== "function") return "";
  var parts = [];
  for (var v = p.from; v <= p.to; v++) {
    var t = NTApp.verseText(p.book, p.ch, v);
    if (t) parts.push(t);
  }
  return parts.join(" ");
}
function comfortItemHtml(p) {
  var data = "data-comfort-book='" + p.book + "' data-comfort-ch='" + p.ch + "' data-comfort-from='" + p.from + "' data-comfort-to='" + p.to + "'";
  return "<section class='comfort-item'><h3 style='margin:0 0 4px'>" + NTApp.esc(p.title) + "</h3>" +
    "<p class='comfort-ref'>" + NTApp.esc(comfortRef(p)) + "</p>" +
    "<p class='comfort-text'>" + NTApp.esc(comfortPassageText(p)) + "</p>" +
    "<div class='row'>" +
    "<button type='button' class='btn primary comfort-act' data-comfort-act='listen' " + data + ">" + comfortIcon("volume", "Listen") + "</button>" +
    "<button type='button' class='btn tonal comfort-act' data-comfort-act='read' " + data + ">" + comfortIcon("read", "Read") + "</button>" +
    "<button type='button' class='btn tonal comfort-act' data-comfort-act='share' " + data + ">" + comfortIcon("users", "Share with family") + "</button>" +
    "</div></section>";
}
function comfortPanelHtml() {
  var items = comfortValidPassages().map(comfortItemHtml).join("");
  return "<div class='row' style='align-items:center;justify-content:space-between'>" +
    "<h2 id='comfortSheetTitle' style='margin:0'>Comfort now</h2>" +
    "<button type='button' class='btn tonal comfort-act' data-comfort-act='close'>" + comfortIcon("check", "Close") + "</button></div>" +
    "<p class='muted' style='font-size:1.05rem'>Nothing to catch up on here — just pick a passage and listen. Tap Listen and it starts right away, in large text.</p>" +
    items +
    "<p class='muted'>Text: Berean Standard Bible. Share passes a passage to family or a friend who can pray with you.</p>";
}
function comfortToast(msg) { if (typeof NTApp.toast === "function") NTApp.toast(msg); }
function comfortShareText(p) {
  var text = comfortPassageText(p);
  return comfortRef(p) + (text ? " - " + text : "") + " (Berean Standard Bible)";
}
function comfortCopyFallback(text) {
  if (typeof NTApp.copyText !== "function") { comfortToast("Copy failed in this browser - long-press to select the text instead"); return; }
  var done = function (ok) { comfortToast(ok ? "Comfort passage copied" : "Copy failed in this browser - long-press to select the text instead"); };
  var result = NTApp.copyText(text);
  if (result && typeof result.then === "function") result.then(done, function () { done(false); });
  else done(!!result);
}
function comfortShare(p) {
  var text = comfortShareText(p);
  var href = (typeof window !== "undefined" && window.location && window.location.href) || "";
  var url = String(href).split("#")[0] + "#" + p.book + "." + p.ch + "." + p.from;
  if (typeof navigator !== "undefined" && navigator.share) {
    var shared = navigator.share({ title: comfortRef(p), text: text, url: url });
    if (shared && typeof shared.then === "function") {
      shared.then(function () {}, function (err) { if (!err || err.name !== "AbortError") comfortCopyFallback(text); });
    }
    return;
  }
  comfortCopyFallback(text);
}
function comfortBestListenFrom(from) {
  if (typeof document.querySelectorAll !== "function") return null;
  var best = null, bestV = 0;
  document.querySelectorAll("[data-listen-from]").forEach(function (b) {
    var v = b.dataset ? +b.dataset.listenFrom : 0;
    if (v && v <= from && v > bestV) { bestV = v; best = b; }
  });
  return best;
}
function comfortClickListen(from, left) {
  var fromBtn = comfortBestListenFrom(from);
  if (fromBtn && fromBtn.click) { fromBtn.click(); return true; }
  var btn = document.getElementById("speakBtn");
  if (btn && btn.click) { btn.click(); return true; }
  if (typeof NTApp.toggleSpeak === "function") {
    try { NTApp.toggleSpeak(btn); return true; } catch (e) { /* fall through to retry */ }
  }
  if (typeof toggleSpeak === "function") {
    try { toggleSpeak(btn); return true; } catch (e2) { /* fall through to retry */ }
  }
  if (left > 0) {
    window.setTimeout(function () { comfortClickListen(from, left - 1); }, 60);
    return true;
  }
  comfortToast("Listen is not available right now - open a chapter and tap Listen.");
  return false;
}
function comfortOpenBook(p) {
  comfortClose(false);
  if (typeof NTApp.openBook === "function") NTApp.openBook(p.book, p.ch, p.from);
}
function comfortRead(p) { comfortOpenBook(p); }
function comfortListen(p) {
  comfortOpenBook(p);
  comfortClickListen(p.from, 8);
}
function comfortActOf(target) {
  var el = target;
  while (el && el !== comfortSheetEl) {
    if (el.dataset && el.dataset.comfortAct) return el;
    el = el.parentNode;
  }
  return null;
}
function comfortPassageOf(btn) {
  return {
    book: btn.dataset.comfortBook, ch: +btn.dataset.comfortCh,
    from: +btn.dataset.comfortFrom, to: +btn.dataset.comfortTo
  };
}
function comfortOnSheetClick(e) {
  if (!e || !e.target) return;
  var btn = comfortActOf(e.target);
  if (!btn) return;
  if (e.preventDefault) e.preventDefault();
  var act = btn.dataset.comfortAct;
  if (act === "close") { comfortClose(true); return; }
  var p = comfortPassageOf(btn);
  if (act === "read") comfortRead(p);
  else if (act === "listen") comfortListen(p);
  else if (act === "share") comfortShare(p);
}
function comfortIsOpen() { return !!(comfortSheetEl && !comfortSheetEl.hidden); }
function comfortClose(returnFocus) {
  if (comfortSheetEl) comfortSheetEl.hidden = true;
  if (comfortBackdropEl) comfortBackdropEl.hidden = true;
  if (comfortHeaderBtn && comfortHeaderBtn.setAttribute) comfortHeaderBtn.setAttribute("aria-expanded", "false");
  if (!returnFocus) return;
  var target = comfortReturnEl && comfortReturnEl.focus ? comfortReturnEl : comfortHeaderBtn;
  if (target && target.focus) target.focus();
}
function comfortOpen() {
  if (!comfortEnsureEls()) return false;
  comfortReturnEl = document.activeElement || null;
  comfortSheetEl.innerHTML = comfortPanelHtml();
  comfortBackdropEl.hidden = false;
  comfortSheetEl.hidden = false;
  if (comfortHeaderBtn && comfortHeaderBtn.setAttribute) comfortHeaderBtn.setAttribute("aria-expanded", "true");
  var btns = comfortSheetEl.querySelectorAll ? comfortSheetEl.querySelectorAll("button") : [];
  if (btns[0] && btns[0].focus) btns[0].focus();
  return true;
}
function comfortTrapTab(e) {
  var btns = [];
  if (comfortSheetEl.querySelectorAll) btns = comfortSheetEl.querySelectorAll("button");
  var visible = [];
  for (var i = 0; i < btns.length; i++) { if (!btns[i].hidden && !btns[i].disabled) visible.push(btns[i]); }
  if (!visible.length) return;
  var first = visible[0], last = visible[visible.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function comfortOnKeydown(e) {
  if (!comfortIsOpen() || !e) return;
  if (e.key === "Escape") {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    comfortClose(true);
    return;
  }
  if (e.key === "Tab") comfortTrapTab(e);
}
function comfortInsideSheet(target) {
  var el = target;
  while (el) {
    if (el === comfortSheetEl || el === comfortBackdropEl || el === comfortHeaderBtn) return true;
    el = el.parentNode;
  }
  return false;
}
function comfortOnDocClick(e) {
  if (!comfortIsOpen() || !e || !e.target) return;
  if (comfortInsideSheet(e.target)) return;
  comfortClose(false);
}
function comfortEnsureStyle() {
  if (document.getElementById("comfortStyle")) return true;
  var el = document.createElement("style");
  el.id = "comfortStyle";
  el.type = "text/css";
  el.textContent = COMFORT_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function comfortEnsureEls() {
  if (comfortSheetEl && comfortBackdropEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  comfortEnsureStyle();
  comfortBackdropEl = document.createElement("div");
  comfortBackdropEl.id = "comfortBackdrop";
  comfortBackdropEl.className = "comfort-backdrop";
  comfortBackdropEl.setAttribute("aria-hidden", "true");
  comfortBackdropEl.hidden = true;
  comfortBackdropEl.addEventListener("click", function () { comfortClose(true); });
  comfortSheetEl = document.createElement("div");
  comfortSheetEl.id = "comfortSheet";
  comfortSheetEl.className = "comfort-sheet";
  comfortSheetEl.setAttribute("role", "dialog");
  comfortSheetEl.setAttribute("aria-modal", "true");
  comfortSheetEl.setAttribute("aria-labelledby", "comfortSheetTitle");
  comfortSheetEl.hidden = true;
  comfortSheetEl.addEventListener("click", comfortOnSheetClick);
  document.body.appendChild(comfortBackdropEl);
  document.body.appendChild(comfortSheetEl);
  return true;
}
function comfortWireHeader() {
  var existing = document.getElementById("comfortBtn");
  if (existing) { comfortHeaderBtn = existing; return true; }
  var themeBtn = document.getElementById("themeBtn");
  if (!themeBtn || !themeBtn.parentNode || !themeBtn.parentNode.insertBefore) return false;
  var btn = document.createElement("button");
  btn.type = "button";
  btn.id = "comfortBtn";
  btn.className = "btn tonal comfort-headbtn no-print";
  btn.setAttribute("aria-label", "I need comfort now");
  btn.setAttribute("aria-haspopup", "dialog");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "comfortSheet");
  btn.innerHTML = comfortIcon("moon", "Comfort");
  btn.addEventListener("click", function () { comfortOpen(); });
  themeBtn.parentNode.insertBefore(btn, themeBtn);
  comfortHeaderBtn = btn;
  return true;
}
function comfortWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!comfortEnsureEls()) return false;
  comfortWireHeader();
  if (comfortWired) return true;
  comfortWired = true;
  document.addEventListener("click", comfortOnDocClick, false);
  document.addEventListener("keydown", comfortOnKeydown, false);
  return true;
}
NTApp.comfortPanelHtml = comfortPanelHtml;
NTApp.openComfort = comfortOpen;
NTApp.closeComfort = function () { comfortClose(true); };
NTApp.isComfortOpen = comfortIsOpen;
NTApp.wireComfort = comfortWire;
NTApp.comfortPassages = COMFORT_PASSAGES.slice();
if (typeof document !== "undefined") {
  if (document.body) comfortWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", comfortWire);
}
