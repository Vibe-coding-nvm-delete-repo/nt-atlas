"use strict";
/* Verse range selection + range/text-only printing (US-056, US-057).
   US-056 (EPIC.md:104): select a verse range (first verse, last verse) and copy,
   share, or print just that range. A copied range includes its reference (e.g.
   John 1:1-5), verse numbers, and the BSB credit.
   US-057 (EPIC.md:105): print a selected range or a clean text-only chapter
   without the intro, scholars, and context cards. A 3-verse print preview shows
   only those verses, their reference, and the BSB credit.

   Triggers (normal click still stars a verse - see starVerse in views-read.js):
   - Shift+click a verse: sets the end of the range. The anchor (first verse) is
     the existing range anchor if one is set in this chapter, else the focused
     verse (NTApp._lastFocusV, maintained by views-read.js focusin), else the
     clicked verse itself (a single-verse range). The clicked verse is focused
     afterwards so the keyboard can extend the range from there.
   - Shift+ArrowDown / Shift+ArrowRight: extend the end one verse forward.
   - Shift+ArrowUp / Shift+ArrowLeft: extend the end one verse back.
     The anchor stays fixed while extending; with no range yet, the focused
     verse becomes the anchor. Focus moves with the end verse.
   - Escape (outside a form field) or the bar's Clear button: clears the range
     and resets the anchor, so the next Shift+interaction starts a new range.
   - The floating bar (#rangeBar, injected here) shows while a range is active:
     "<ref> - Copy Share Print Clear", every button at least 44px tall/wide.

   API (plain functions on NTApp; all safe before wireVerseRange is called):
   - NTApp.wireVerseRange()      idempotent; injects #rangeStyle, #rangeBar,
                                #rangePrintHead and the listeners; call once.
   - NTApp.getVerseRange()       {book, ch, start, end} copy, or null.
   - NTApp.setVerseRange(b,c,a,b) validates both endpoints with
                                NTApp.verseExists; returns the normalized range
                                copy or null (previous selection kept on reject).
   - NTApp.clearVerseRange()     drops the selection; returns true if one existed.
   - NTApp.rangeRef()            "John 3:16-18" (single: "John 3:16"), or "".
   - NTApp.rangeText()           plain text for copy/share: reference line with
                                BSB credit, blank line, then "16. <text>" lines
                                (same shape as copyChapter in views-read.js).
   - NTApp.copyVerseRange()      Promise<boolean>; NTApp.copyText (util.js).
   - NTApp.shareVerseRange()     Promise<boolean>; navigator.share when present,
                                otherwise falls back to copyVerseRange().
   - NTApp.printVerseRange()     prints only the selected verses (see Print).
   - NTApp.printChapterTextOnly() prints the whole chapter text, no cards.
   Emits CustomEvent "nt-verse-range-changed" (detail {range}) on every change,
   following the nt-bookmarks-changed pattern in bookmarks.js.

   Selection is stored as {book, ch, start, end, anchor} in memory only (never
   persisted). Selected verses carry the class "range-sel"; the look comes from
   the injected <style id="rangeStyle"> so this file is self-contained (parent
   may later move the rules into style.css and drop the tag safely). A
   MutationObserver on #view-read (childList only, debounced, class writes do
   not loop) reapplies "range-sel" after renderRead rebuilds the chapter DOM;
   classes are only applied when the open chapter matches the selection, but
   the selection itself survives chapter changes until cleared.

   Print approach: printVerseRange/printChapterTextOnly add a body class
   ("printing-range" / "printing-text"), fill the print-only #rangePrintHead
   ("<ref> (Berean Standard Bible)"), call window.print(), and clean up on
   afterprint (plus the 800ms fallback restore used by printCertificate in
   views-plans.js). The injected @media print rules hide #view-read .card
   (intro, scholars, context, notes; the chapter text itself is .bare-text,
   not .card - see chapterTextCard in views-read.js) and, for a range, every
   non-selected verse and section heading. They reuse the existing style.css
   print block's conventions (header/footer/.no-print already hidden there)
   and honor the reading size: html[data-size] l/xl/xxl print at 14/18/20pt
   instead of the default 12pt, so "large print" survives to paper. */
window.NTApp = window.NTApp || {};
var VR_STYLE_ID = "rangeStyle";
var VR_BAR_ID = "rangeBar";
var VR_HEAD_ID = "rangePrintHead";
var VR_CREDIT = " (Berean Standard Bible)";
var vrSel = null;        /* {book, ch, start, end, anchor} */
var vrWired = false;
var vrBarEl = null;
var vrHeadEl = null;
var vrObsTimer = null;
var VR_CSS = [
  "#chapterText .v.range-sel{background:var(--accent-soft,#e8e8e8);border-radius:3px}",
  "#" + VR_BAR_ID + "{position:fixed;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 76px);z-index:60;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;padding:8px;background:var(--card,#fff);color:var(--ink,#111);border:1px solid var(--line,#bbb);border-radius:12px;box-shadow:0 4px 18px rgba(0,0,0,.25);font-size:15px}",
  "#" + VR_BAR_ID + "[hidden]{display:none !important}",
  "#" + VR_BAR_ID + " button{min-height:44px;min-width:44px;padding:0 14px;cursor:pointer}",
  "#" + VR_HEAD_ID + "{display:none}",
  "@media print{",
  "  #" + VR_BAR_ID + "{display:none !important}",
  "  body.printing-range #" + VR_HEAD_ID + ",body.printing-text #" + VR_HEAD_ID + "{display:block;font-weight:700;margin:0 0 10px}",
  "  body.printing-range #view-read .card,body.printing-text #view-read .card{display:none !important}",
  "  body.printing-range #miniBar,body.printing-range #findBar,body.printing-text #miniBar,body.printing-text #findBar{display:none !important}",
  "  body.printing-range #chapterText .v{display:none !important}",
  "  body.printing-range #chapterText .v.range-sel{display:inline !important;background:none !important}",
  "  body.printing-range #chapterText .sec-head{display:none !important}",
  "  body.printing-range .chapter-text,body.printing-text .chapter-text{font-size:12pt}",
  "  html[data-size=\"s\"] body.printing-range .chapter-text,html[data-size=\"s\"] body.printing-text .chapter-text{font-size:11pt}",
  "  html[data-size=\"l\"] body.printing-range .chapter-text,html[data-size=\"l\"] body.printing-text .chapter-text{font-size:14pt}",
  "  html[data-size=\"xl\"] body.printing-range .chapter-text,html[data-size=\"xl\"] body.printing-text .chapter-text{font-size:18pt}",
  "  html[data-size=\"xxl\"] body.printing-range .chapter-text,html[data-size=\"xxl\"] body.printing-text .chapter-text{font-size:20pt}",
  "}"
].join("\n");

function vrValidBook(book) {
  if (!book || typeof book !== "string") return false;
  if (NTApp.BOOK_INDEX) return !!NTApp.BOOK_INDEX[book];
  if (NTApp.BOOKS) return NTApp.BOOKS.some(function (b) { return b.id === book; });
  return true;
}
function vrValidVerse(book, ch, v) {
  if (!vrValidBook(book) || !Number.isInteger(ch) || !Number.isInteger(v) || ch < 1 || v < 1) return false;
  if (typeof NTApp.chapterCount === "function") {
    var n = NTApp.chapterCount(book);
    if (n && ch > n) return false;
  }
  if (typeof NTApp.verseExists === "function" && NTApp.NT && !NTApp.verseExists(book, ch, v)) return false;
  return true;
}
function vrRefOf(book, ch, a, b) {
  if (NTApp.refText && a === b) return NTApp.refText(book, ch, a);
  var name = NTApp.bookById ? (NTApp.bookById(book) || {}).name : null;
  if (!name && NTApp.refText) name = NTApp.refText(book, ch, a).replace(/\s+\d+:\d+$/, "");
  return (name || book) + " " + ch + ":" + a + (a === b ? "" : "-" + b);
}
function vrCurrentChapter() {
  var s = NTApp.state;
  if (s && s.book && Number.isInteger(s.ch)) return { book: s.book, ch: s.ch };
  return vrSel ? { book: vrSel.book, ch: vrSel.ch } : null;
}
function vrSameChapter(a, b) { return !!(a && b && a.book === b.book && a.ch === b.ch); }
function vrVerseNums(book, ch) {
  var out = [];
  if (typeof NTApp.verses === "function") {
    try {
      out = Object.keys(NTApp.verses(book, ch) || {}).map(Number).filter(function (v) { return Number.isInteger(v); });
    } catch (e) { out = []; }
  }
  out.sort(function (a, b) { return a - b; });
  if (out.length || typeof document === "undefined" || !document.querySelectorAll) return out;
  document.querySelectorAll("#chapterText .v").forEach(function (s) {
    var v = s.dataset ? +s.dataset.v : NaN;
    if (Number.isInteger(v)) out.push(v);
  });
  return out.sort(function (a, b) { return a - b; });
}
function vrNextVerse(book, ch, cur, delta) {
  var nums = vrVerseNums(book, ch), i = nums.indexOf(cur);
  if (i >= 0) return (nums[i + delta] === undefined ? null : nums[i + delta]);
  var cand = cur + delta;
  return vrValidVerse(book, ch, cand) ? cand : null;
}
function vrSetRange(book, ch, a, b, anchor) {
  a = +a; b = +b; anchor = +anchor;
  if (!Number.isInteger(a) || !Number.isInteger(b)) return null;
  if (!vrValidVerse(book, ch, a) || !vrValidVerse(book, ch, b)) return null;
  if (!Number.isInteger(anchor) || !vrValidVerse(book, ch, anchor)) anchor = a;
  vrSel = { book: book, ch: ch, start: Math.min(a, b), end: Math.max(a, b), anchor: anchor };
  return vrSel;
}
function vrEmit() {
  if (typeof document === "undefined" || !document.dispatchEvent) return;
  var Ctor = window.CustomEvent || (typeof CustomEvent !== "undefined" ? CustomEvent : null);
  if (!Ctor) return;
  document.dispatchEvent(new Ctor("nt-verse-range-changed", { detail: { range: NTApp.getVerseRange() } }));
}
function vrEnsureStyle() {
  if (typeof document === "undefined" || !document.head || !document.getElementById) return;
  if (document.getElementById(VR_STYLE_ID)) return;
  var st = document.createElement("style");
  st.id = VR_STYLE_ID;
  st.textContent = VR_CSS;
  document.head.appendChild(st);
}
function vrEnsurePrintHead() {
  if (typeof document === "undefined" || !document.body) return null;
  if (vrHeadEl && document.body.contains(vrHeadEl)) return vrHeadEl;
  vrHeadEl = document.getElementById ? document.getElementById(VR_HEAD_ID) : null;
  if (!vrHeadEl) {
    vrHeadEl = document.createElement("div");
    vrHeadEl.id = VR_HEAD_ID;
    vrHeadEl.className = "no-print-range-head";
    var mainEl = document.querySelector("main");
    if (mainEl && mainEl.parentNode) mainEl.parentNode.insertBefore(vrHeadEl, mainEl); else document.body.appendChild(vrHeadEl);
  }
  return vrHeadEl;
}
function vrUpdateBar() {
  if (!vrBarEl) return;
  if (!vrSel) { vrBarEl.hidden = true; return; }
  var label = vrBarEl.querySelector("[data-range-label]");
  var txt = vrRefOf(vrSel.book, vrSel.ch, vrSel.start, vrSel.end);
  if (label && label.textContent !== txt) label.textContent = txt;
  vrBarEl.hidden = false;
}
function vrApply() {
  if (typeof document === "undefined" || !document.querySelectorAll) return;
  var match = !!vrSel && vrSameChapter(vrCurrentChapter(), vrSel);
  document.querySelectorAll("#chapterText .v.range-sel").forEach(function (s) { s.classList.remove("range-sel"); });
  if (match) {
    document.querySelectorAll("#chapterText .v").forEach(function (s) {
      var v = s.dataset ? +s.dataset.v : NaN;
      if (Number.isInteger(v) && v >= vrSel.start && v <= vrSel.end) s.classList.add("range-sel");
    });
  }
  vrUpdateBar();
}
function vrChanged() { vrApply(); vrEmit(); }
function vrToastNoRange() { if (NTApp.toast) NTApp.toast("Select a verse range first - Shift+click a verse, or focus a verse and press Shift+Arrow keys."); }
function vrChapterTextEl() {
  return (typeof document !== "undefined" && document.getElementById) ? document.getElementById("chapterText") : null;
}
function vrEndPrint() {
  if (typeof document === "undefined" || !document.body) return;
  document.body.classList.remove("printing-range");
  document.body.classList.remove("printing-text");
  if (vrHeadEl) vrHeadEl.textContent = "";
}
function vrDoPrint(cls, headText) {
  if (typeof document === "undefined" || !document.body || typeof window.print !== "function") return false;
  vrEnsureStyle();
  var head = vrEnsurePrintHead();
  if (head) head.textContent = headText;
  document.body.classList.add(cls);
  window.print();
  window.setTimeout(vrEndPrint, 800); /* fallback; afterprint (wired) is primary */
  return true;
}

NTApp.getVerseRange = function () {
  return vrSel ? { book: vrSel.book, ch: vrSel.ch, start: vrSel.start, end: vrSel.end } : null;
};
NTApp.setVerseRange = function (book, ch, a, b) {
  var r = vrSetRange(book, ch, a, b, a);
  if (!r) return null;
  vrChanged();
  return NTApp.getVerseRange();
};
NTApp.clearVerseRange = function () {
  var had = !!vrSel;
  if (!had) return false;
  vrSel = null;
  vrChanged();
  return true;
};
NTApp.rangeRef = function () {
  return vrSel ? vrRefOf(vrSel.book, vrSel.ch, vrSel.start, vrSel.end) : "";
};
NTApp.rangeText = function () {
  if (!vrSel || typeof NTApp.verses !== "function") return "";
  var vs = NTApp.verses(vrSel.book, vrSel.ch) || {}, lines = [];
  Object.keys(vs).map(Number).sort(function (x, y) { return x - y; }).forEach(function (v) {
    if (v >= vrSel.start && v <= vrSel.end) lines.push(v + ". " + vs[String(v)]);
  });
  if (!lines.length) return "";
  return NTApp.rangeRef() + VR_CREDIT + "\n\n" + lines.join("\n");
};
NTApp.copyVerseRange = function () {
  var text = NTApp.rangeText();
  if (!text) { vrToastNoRange(); return Promise.resolve(false); }
  if (typeof NTApp.copyText !== "function") { if (NTApp.toast) NTApp.toast("Copy failed in this browser"); return Promise.resolve(false); }
  return NTApp.copyText(text).then(function (ok) {
    if (NTApp.toast) NTApp.toast(ok ? "Verse range copied: " + NTApp.rangeRef() : "Copy failed in this browser - long-press the text to select it instead");
    return !!ok;
  });
};
NTApp.shareVerseRange = function () {
  var text = NTApp.rangeText();
  if (!text) { vrToastNoRange(); return Promise.resolve(false); }
  var nav = (typeof navigator !== "undefined") ? navigator : null;
  if (nav && typeof nav.share === "function") {
    return nav.share({ title: NTApp.rangeRef(), text: text }).then(function () { return true; }, function (err) {
      if (err && err.name === "AbortError") return false;
      return NTApp.copyVerseRange();
    });
  }
  return NTApp.copyVerseRange();
};
NTApp.printVerseRange = function () {
  if (!vrSel) { vrToastNoRange(); return false; }
  if (!vrChapterTextEl()) { if (NTApp.toast) NTApp.toast("Open a chapter in Read first, then print its verse range."); return false; }
  if (!vrSameChapter(vrCurrentChapter(), vrSel)) {
    if (NTApp.toast) NTApp.toast("Open " + NTApp.rangeRef() + " to print that range.");
    return false;
  }
  vrApply();
  return vrDoPrint("printing-range", NTApp.rangeRef() + VR_CREDIT);
};
NTApp.printChapterTextOnly = function () {
  if (!vrChapterTextEl()) { if (NTApp.toast) NTApp.toast("Open a chapter in Read first, then print its text."); return false; }
  var cur = vrCurrentChapter();
  if (!cur) return false;
  var title = vrRefOf(cur.book, cur.ch, 1, 1).replace(/:\d+$/, "");
  return vrDoPrint("printing-text", title + VR_CREDIT);
};

function vrAnchorFor(cur, clickedV) {
  if (vrSel && vrSameChapter(cur, vrSel) && vrValidVerse(cur.book, cur.ch, vrSel.anchor)) return vrSel.anchor;
  var f = NTApp._lastFocusV;
  if (Number.isInteger(f) && vrValidVerse(cur.book, cur.ch, f)) return f;
  return clickedV;
}
function vrOnShiftClick(e) {
  if (!e.shiftKey || !e.target || !e.target.closest) return;
  var s = e.target.closest("#chapterText .v");
  if (!s) return;
  var cur = vrCurrentChapter();
  if (!cur) return;
  var v = s.dataset ? +s.dataset.v : NaN;
  if (!Number.isInteger(v) || !vrValidVerse(cur.book, cur.ch, v)) return;
  e.preventDefault();
  e.stopPropagation(); /* capture phase: keeps views-read star-on-click from firing */
  var anchor = vrAnchorFor(cur, v);
  if (vrSetRange(cur.book, cur.ch, anchor, v, anchor)) {
    vrChanged();
    if (s.focus) s.focus({ preventScroll: true });
  }
}
function vrIsFormTarget(t) {
  return !!(t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable));
}
function vrEscapeKey(e) {
  if (!vrSel || vrIsFormTarget(e.target)) return;
  if (document.querySelector) {
    var dialogSels = [".shortcuts-dialog", "[data-va-sheet]:not([hidden])", "#thumbSheet:not([hidden])", "#comfortSheet:not([hidden])", "#presenterSheet:not([hidden])", "#welcomeSheet:not([hidden])", "#discussionSheet:not([hidden])", "#kidsSheet:not([hidden])", "#audioExtrasPanel:not([hidden])", "#careSheet:not([hidden])", "#biblioSheet:not([hidden])", "#changelogSheet:not([hidden])", "#packetSheet:not([hidden])", "#migrationSheet:not([hidden])", "#noticesSheet:not([hidden])", "#us101Sheet:not([hidden])", "#us102Sheet:not([hidden])", "#qrSheet:not([hidden])"];
    for (var i = 0; i < dialogSels.length; i++) if (document.querySelector(dialogSels[i])) return;
  }
  e.preventDefault(); if (e.stopPropagation) e.stopPropagation(); NTApp.clearVerseRange();
}
function vrRangeKeyDir(e) {
  switch (e.key) {
    case "ArrowDown":
    case "ArrowRight":
      return 1;
    case "ArrowUp":
    case "ArrowLeft":
      return -1;
    default:
      return 0;
  }
}
function vrFocusedVerseEl(t) {
  return t && t.closest ? t.closest("#chapterText .v") : null;
}
function vrVerseNumOf(el) {
  return el.dataset ? +el.dataset.v : NaN;
}
function vrFocusVerseNum(nv) {
  var el = document.querySelector("#chapterText .v[data-v='" + nv + "']");
  if (el && el.focus) el.focus({ preventScroll: true });
}
function vrExtendRange(cur, curV, dir) {
  var anchor = vrAnchorFor(cur, curV);
  var nv = vrNextVerse(cur.book, cur.ch, curV, dir);
  if (nv === null) nv = curV;
  if (!vrSetRange(cur.book, cur.ch, anchor, nv, anchor)) return;
  vrChanged();
  vrFocusVerseNum(nv);
}
function vrStepRange(e, dir) {
  var s = vrFocusedVerseEl(e.target);
  if (!s) return;
  var cur = vrCurrentChapter();
  if (!cur) return;
  var curV = vrVerseNumOf(s);
  if (!Number.isInteger(curV) || !vrValidVerse(cur.book, cur.ch, curV)) return;
  e.preventDefault();
  e.stopPropagation();
  vrExtendRange(cur, curV, dir);
}
function vrOnKeydown(e) {
  if (e.key === "Escape") return vrEscapeKey(e);
  var dir = vrRangeKeyDir(e);
  if (!dir || !e.shiftKey) return;
  vrStepRange(e, dir);
}
function vrBuildBar() {
  if (vrBarEl || typeof document === "undefined" || !document.body || !document.createElement) return vrBarEl;
  vrBarEl = document.createElement("div");
  vrBarEl.id = VR_BAR_ID;
  vrBarEl.className = "no-print";
  vrBarEl.setAttribute("role", "region");
  vrBarEl.setAttribute("aria-label", "Selected verse range");
  vrBarEl.hidden = true;
  var label = document.createElement("span");
  label.setAttribute("data-range-label", "");
  label.setAttribute("aria-live", "polite");
  vrBarEl.appendChild(label);
  [["copy", "Copy"], ["share", "Share"], ["print", "Print"], ["clear", "Clear"]].forEach(function (pair) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "btn";
    b.textContent = pair[1];
    b.setAttribute("data-range-act", pair[0]);
    vrBarEl.appendChild(b);
  });
  vrBarEl.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("[data-range-act]") : null;
    if (!b) return;
    var act = b.getAttribute("data-range-act");
    if (act === "copy") NTApp.copyVerseRange();
    else if (act === "share") NTApp.shareVerseRange();
    else if (act === "print") NTApp.printVerseRange();
    else if (act === "clear") NTApp.clearVerseRange();
  });
  document.body.appendChild(vrBarEl);
  return vrBarEl;
}
function vrObserve() {
  if (typeof MutationObserver === "undefined" || typeof document === "undefined") return;
  var target = (document.getElementById && document.getElementById("view-read")) || document.body;
  if (!target) return;
  var obs = new MutationObserver(function () {
    if (vrObsTimer) return;
    vrObsTimer = window.setTimeout(function () { vrObsTimer = null; vrApply(); }, 50);
  });
  obs.observe(target, { childList: true, subtree: true }); /* class writes are not observed: no loop */
}
NTApp.wireVerseRange = function () {
  if (vrWired) return false;
  if (typeof document === "undefined") return false;
  vrWired = true;
  vrEnsureStyle();
  vrEnsurePrintHead();
  vrBuildBar();
  document.addEventListener("click", vrOnShiftClick, true);
  document.addEventListener("keydown", vrOnKeydown, true);
  if (window.addEventListener) window.addEventListener("afterprint", vrEndPrint);
  vrObserve();
  vrApply();
  return true;
};
if (typeof document !== "undefined" && document.addEventListener) {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { NTApp.wireVerseRange(); });
  else NTApp.wireVerseRange();
}
