"use strict";
/* US-110 kids/family printable chapter checklist (EPIC.md US-110).
   A Sunday-school teacher wants a printable checklist and a class
   completion sheet collected by hand, with no accounts. This module
   adds a kid-friendly sheet (#kidsSheet, mirroring comfort.js dialog
   housekeeping: backdrop, role=dialog, Escape/outside-click close,
   focus trap + return) listing every New Testament book (27) with
   each chapter as a big checkbox row (>=44px tap targets). Checked
   chapters persist in localStorage under "nt-atlas-kids-checks" as a
   JSON array of "BOOK|ch" keys (e.g. "MAT|1"). The header shows
   progress as "x of 260 chapters" (260 derived from the book data via
   NTApp.chapterCount, falling back to the canonical chapter counts).
   The Print button calls window.print(); the injected
   <style id="kidsPrintStyle"> carries @media print rules scoped to
   #kidsSheet that hide everything else on the page, print only the
   checklist at >=16px under the title "My New Testament Adventure",
   and leave a "Name:" line so a teacher can collect sheets by hand.
   Opening is by delegation: any click on [data-kids-print] (the
   button the parent page adds) opens the sheet.
   API: NTApp.openKidsChecklist(), NTApp.closeKidsChecklist(),
   NTApp.isKidsOpen(), NTApp.kidsChecklistHtml(), NTApp.wireKidsPrint(),
   NTApp.kidsTotalChapters(), NTApp.kidsChecks(), NTApp.toggleKidsCheck(key, on). */
window.NTApp = window.NTApp || {};

var KIDS_STORAGE_KEY = "nt-atlas-kids-checks";
var KIDS_TITLE = "My New Testament Adventure";
/* Canonical chapter counts, used only when NTApp.chapterCount / NTApp.NT
   are unavailable (e.g. this file loads before nt-data.js). Sums to 260. */
var KIDS_FALLBACK_COUNTS = {
  MAT: 28, MRK: 16, LUK: 24, JHN: 21, ACT: 28, ROM: 16, "1CO": 16, "2CO": 13,
  GAL: 6, EPH: 6, PHP: 4, COL: 4, "1TH": 5, "2TH": 3, "1TI": 6, "2TI": 4,
  TIT: 3, PHM: 1, HEB: 13, JAS: 5, "1PE": 5, "2PE": 3, "1JN": 5, "2JN": 1,
  "3JN": 1, JUD: 1, REV: 22
};
var KIDS_FALLBACK_BOOKS = [
  ["MAT", "Matthew"], ["MRK", "Mark"], ["LUK", "Luke"], ["JHN", "John"],
  ["ACT", "Acts"], ["ROM", "Romans"], ["1CO", "1 Corinthians"], ["2CO", "2 Corinthians"],
  ["GAL", "Galatians"], ["EPH", "Ephesians"], ["PHP", "Philippians"], ["COL", "Colossians"],
  ["1TH", "1 Thessalonians"], ["2TH", "2 Thessalonians"], ["1TI", "1 Timothy"], ["2TI", "2 Timothy"],
  ["TIT", "Titus"], ["PHM", "Philemon"], ["HEB", "Hebrews"], ["JAS", "James"],
  ["1PE", "1 Peter"], ["2PE", "2 Peter"], ["1JN", "1 John"], ["2JN", "2 John"],
  ["3JN", "3 John"], ["JUD", "Jude"], ["REV", "Revelation"]
];
var KIDS_CSS = "#kidsBackdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9100}"
  + "#kidsSheet{position:fixed;left:0;right:0;bottom:0;z-index:9101;max-height:85vh;overflow:auto;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25);font-size:18px}"
  + "#kidsSheet[hidden],#kidsBackdrop[hidden]{display:none!important}"
  + "#kidsSheet .kids-book{margin:18px 0 0}"
  + "#kidsSheet .kids-book h3{margin:0 0 6px;font-size:22px}"
  + "#kidsSheet .kids-row{display:flex;align-items:center;gap:12px;min-height:48px;padding:6px 8px;border:1px solid var(--line,#e6e6ea);border-radius:12px;margin:0 0 8px;cursor:pointer;font-size:18px}"
  + "#kidsSheet .kids-row input{width:28px;height:28px;flex:0 0 auto;accent-color:var(--primary,#2563eb)}"
  + "#kidsSheet .kids-act{min-height:48px;padding:10px 18px;margin:2px 6px 2px 0;font:inherit;font-size:18px;cursor:pointer}"
  + "#kidsSheet .kids-name{font-size:18px;margin:10px 0 0}"
  + "#kidsSheet .kids-name .kids-line{display:inline-block;min-width:55%;border-bottom:2px solid currentColor}"
  + "#kidsSheet .kids-print-title{display:none}"
  + "@media print{"
  + "body:has(>#kidsSheet.kids-printing)>*:not(.kids-printing){display:none!important}"
  + "#kidsSheet.kids-printing{display:block!important;position:static!important;max-height:none!important;overflow:visible!important;box-shadow:none!important;border-radius:0!important;background:#fff!important;color:#000!important;font-size:18px;padding:0!important}"
  + "#kidsSheet.kids-printing[hidden]{display:block!important}"
  + "#kidsSheet .kids-no-print{display:none!important}"
  + "#kidsSheet h2{font-size:28px;margin:0 0 8px}"
  + "#kidsSheet .kids-print-title{display:block!important}"
  + "#kidsSheet .kids-book{break-inside:avoid;page-break-inside:avoid;margin-top:16px}"
  + "#kidsSheet .kids-book h3{font-size:20px}"
  + "#kidsSheet .kids-row{font-size:18px;min-height:0;border:none;border-bottom:1px solid #999;border-radius:0;padding:4px 0;margin:0;cursor:default}"
  + "#kidsSheet .kids-row input{width:18px;height:18px}"
  + "#kidsSheet .kids-progress,#kidsSheet .kids-name{font-size:16px}"
  + "}";
var kidsSheetEl = null;
var kidsBackdropEl = null;
var kidsReturnEl = null;
var kidsWired = false;
var kidsChecksCache = null;

function kidsEsc(s) {
  if (typeof NTApp.esc === "function") return NTApp.esc(s);
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function kidsBooks() {
  if (NTApp.BOOKS && NTApp.BOOKS.length) return NTApp.BOOKS;
  return KIDS_FALLBACK_BOOKS.map(function (p) { return { id: p[0], name: p[1] }; });
}
function kidsChapterCount(bookId) {
  if (typeof NTApp.chapterCount === "function") {
    var n = NTApp.chapterCount(bookId);
    if (n > 0) return n;
  }
  return KIDS_FALLBACK_COUNTS[bookId] || 0;
}
function kidsTotalChapters() {
  var total = 0;
  kidsBooks().forEach(function (b) { total += kidsChapterCount(b.id); });
  return total;
}
function kidsKey(bookId, ch) { return bookId + "|" + ch; }
function kidsValidKeys() {
  var valid = {};
  kidsBooks().forEach(function (b) {
    var n = kidsChapterCount(b.id);
    for (var ch = 1; ch <= n; ch++) valid[kidsKey(b.id, ch)] = true;
  });
  return valid;
}
function kidsLoadChecks() {
  if (kidsChecksCache) return kidsChecksCache;
  var set = {};
  try {
    var raw = (typeof localStorage !== "undefined" && localStorage) ? localStorage.getItem(KIDS_STORAGE_KEY) : null;
    var arr = raw ? JSON.parse(raw) : [];
    if (Array.isArray(arr)) {
      var valid = kidsValidKeys();
      arr.forEach(function (k) { if (typeof k === "string" && valid[k]) set[k] = true; });
    }
  } catch (e) { set = {}; }
  kidsChecksCache = set;
  return set;
}
function kidsSaveChecks() {
  try {
    if (typeof localStorage !== "undefined" && localStorage) {
      localStorage.setItem(KIDS_STORAGE_KEY, JSON.stringify(Object.keys(kidsChecksCache || {}).sort()));
    }
  } catch (e) { /* storage unavailable: checks still toggle in memory */ }
}
function kidsChecks() { return Object.keys(kidsLoadChecks()).sort(); }
function kidsToggle(key, on) {
  var valid = kidsValidKeys();
  if (!valid[key]) return false;
  var set = kidsLoadChecks();
  var next = on === undefined ? !set[key] : !!on;
  if (next) set[key] = true; else delete set[key];
  kidsSaveChecks();
  kidsRenderProgress();
  return true;
}
function kidsCheckedCount() { return Object.keys(kidsLoadChecks()).length; }
function kidsProgressText() {
  return kidsCheckedCount() + " of " + kidsTotalChapters() + " chapters";
}
function kidsRenderProgress() {
  if (!kidsSheetEl || !kidsSheetEl.querySelector) return;
  var el = kidsSheetEl.querySelector(".kids-progress");
  if (el) el.textContent = kidsProgressText();
}
function kidsRowHtml(book, ch, checked) {
  var key = kidsKey(book.id, ch);
  return "<label class='kids-row'><input type='checkbox' data-kids-key='" + kidsEsc(key) + "'" +
    (checked ? " checked" : "") + "><span>" + kidsEsc(book.name) + " " + ch + "</span></label>";
}
function kidsBookHtml(book) {
  var set = kidsLoadChecks();
  var n = kidsChapterCount(book.id);
  var rows = "";
  for (var ch = 1; ch <= n; ch++) rows += kidsRowHtml(book, ch, !!set[kidsKey(book.id, ch)]);
  return "<section class='kids-book'><h3>" + kidsEsc(book.name) + "</h3>" + rows + "</section>";
}
function kidsPanelHtml() {
  var books = kidsBooks().map(kidsBookHtml).join("");
  return "<div class='row kids-no-print' style='align-items:center;justify-content:space-between'>" +
    "<h2 id='kidsSheetTitle' tabindex='-1' style='margin:0'>" + kidsEsc(KIDS_TITLE) + "</h2>" +
    "<span><button type='button' class='btn tonal kids-act' data-kids-act='print'>Print</button>" +
    "<button type='button' class='btn tonal kids-act' data-kids-act='close'>Close</button></span></div>" +
    "<h2 class='kids-print-title' style='margin:0 0 8px'>" + kidsEsc(KIDS_TITLE) + "</h2>" +
    "<p class='kids-progress' aria-live='polite'>" + kidsEsc(kidsProgressText()) + "</p>" +
    "<p>Tick each chapter when you finish it. Way to go, explorer!</p>" +
    "<p class='kids-name'>Name: <span class='kids-line'>&nbsp;</span></p>" +
    books +
    "<p class='kids-no-print'>Tip: tap Print, then choose this sheet — grown-ups can collect it by hand.</p>";
}
function kidsIsOpen() { return !!(kidsSheetEl && !kidsSheetEl.hidden); }
function kidsClose(returnFocus) {
  if (kidsSheetEl) kidsSheetEl.hidden = true;
  if (kidsBackdropEl) kidsBackdropEl.hidden = true;
  if (!returnFocus) return;
  if (kidsReturnEl && kidsReturnEl.focus) kidsReturnEl.focus();
}
function kidsOpen() {
  if (!kidsEnsureEls()) return false;
  kidsReturnEl = (typeof document !== "undefined" && document.activeElement) || null;
  kidsSheetEl.innerHTML = kidsPanelHtml();
  if (kidsBackdropEl) kidsBackdropEl.hidden = false;
  kidsSheetEl.hidden = false;
  var hd = kidsSheetEl.querySelector ? kidsSheetEl.querySelector("#kidsSheetTitle") : null;
  if (hd && hd.focus) hd.focus({ preventScroll: true });
  return true;
}
function kidsPrint() {
  if (typeof window !== "undefined" && window.print) { var sh = document.getElementById("kidsSheet"); if (sh && sh.classList) sh.classList.add("kids-printing"); window.print(); if (sh && sh.classList && window.setTimeout) window.setTimeout(function () { sh.classList.remove("kids-printing"); }, 800); }
}
function kidsActOf(target) {
  var el = target;
  while (el && el !== kidsSheetEl) {
    if (el.dataset && el.dataset.kidsAct) return el;
    el = el.parentNode;
  }
  return null;
}
function kidsOnSheetClick(e) {
  if (!e || !e.target) return;
  var btn = kidsActOf(e.target);
  if (!btn) return;
  if (e.preventDefault) e.preventDefault();
  if (btn.dataset.kidsAct === "close") kidsClose(true);
  else if (btn.dataset.kidsAct === "print") kidsPrint();
}
function kidsOnSheetChange(e) {
  if (!e || !e.target || !e.target.dataset || !e.target.dataset.kidsKey) return;
  kidsToggle(e.target.dataset.kidsKey, !!e.target.checked);
}
function kidsTabVisible(nodes) {
  var visible = [];
  for (var i = 0; i < nodes.length; i++) { if (!nodes[i].hidden && !nodes[i].disabled) visible.push(nodes[i]); }
  return visible;
}
function kidsTabWrap(e, target) {
  if (e.preventDefault) e.preventDefault();
  target.focus();
}
function kidsTrapTab(e) {
  if (!kidsSheetEl || !kidsSheetEl.querySelectorAll) return;
  var visible = kidsTabVisible(kidsSheetEl.querySelectorAll("button,input"));
  if (!visible.length) return;
  var first = visible[0], last = visible[visible.length - 1];
  if (e.shiftKey && document.activeElement === first) kidsTabWrap(e, last);
  else if (!e.shiftKey && document.activeElement === last) kidsTabWrap(e, first);
}
function kidsOnKeydown(e) {
  if (!kidsIsOpen() || !e) return;
  if (e.key === "Escape") {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    kidsClose(true);
  } else if (e.key === "Tab") kidsTrapTab(e);
}
function kidsIsTrigger(el) {
  var node = el;
  while (node) {
    if (node.dataset && ("kidsPrint" in node.dataset)) return true;
    node = node.parentNode;
  }
  return false;
}
function kidsInsideSheet(target) {
  var el = target;
  while (el) {
    if (el === kidsSheetEl || el === kidsBackdropEl) return true;
    el = el.parentNode;
  }
  return false;
}
function kidsOnDocClick(e) {
  if (!e || !e.target) return;
  if (kidsIsTrigger(e.target)) { kidsOpen(); return; }
  if (!kidsIsOpen() || kidsInsideSheet(e.target)) return;
  kidsClose(false);
}
function kidsEnsureStyle() {
  if (typeof document === "undefined" || !document.getElementById) return false;
  if (document.getElementById("kidsPrintStyle")) return true;
  var el = document.createElement("style");
  el.id = "kidsPrintStyle";
  el.type = "text/css";
  el.textContent = KIDS_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function kidsEnsureEls() {
  if (kidsSheetEl && kidsBackdropEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  kidsEnsureStyle();
  kidsBackdropEl = document.createElement("div");
  kidsBackdropEl.id = "kidsBackdrop";
  kidsBackdropEl.className = "kids-backdrop";
  kidsBackdropEl.setAttribute("aria-hidden", "true");
  kidsBackdropEl.hidden = true;
  kidsBackdropEl.addEventListener("click", function () { kidsClose(true); });
  kidsSheetEl = document.createElement("div");
  kidsSheetEl.id = "kidsSheet";
  kidsSheetEl.className = "kids-sheet";
  kidsSheetEl.setAttribute("role", "dialog");
  kidsSheetEl.setAttribute("aria-modal", "true");
  kidsSheetEl.setAttribute("aria-labelledby", "kidsSheetTitle");
  kidsSheetEl.hidden = true;
  kidsSheetEl.addEventListener("click", kidsOnSheetClick);
  kidsSheetEl.addEventListener("change", kidsOnSheetChange);
  document.body.appendChild(kidsBackdropEl);
  document.body.appendChild(kidsSheetEl);
  return true;
}
function kidsWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!kidsEnsureEls()) return false;
  if (kidsWired) return true;
  kidsWired = true;
  document.addEventListener("click", kidsOnDocClick, false);
  document.addEventListener("keydown", kidsOnKeydown, false);
  return true;
}
NTApp.openKidsChecklist = kidsOpen;
NTApp.closeKidsChecklist = function () { kidsClose(true); };
NTApp.isKidsOpen = kidsIsOpen;
NTApp.kidsChecklistHtml = kidsPanelHtml;
NTApp.wireKidsPrint = kidsWire;
NTApp.kidsTotalChapters = kidsTotalChapters;
NTApp.kidsChapterCount = kidsChapterCount;
NTApp.kidsChecks = kidsChecks;
NTApp.toggleKidsCheck = kidsToggle;
NTApp.KIDS_STORAGE_KEY = KIDS_STORAGE_KEY;
if (typeof document !== "undefined") {
  if (document.body) kidsWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", kidsWire);
}
