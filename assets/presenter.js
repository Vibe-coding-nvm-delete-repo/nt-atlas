"use strict";
/* US-114 presenter mode: fullscreen large-text chapter display for a group
   or projector, with verse stepping, prev/next chapter, font-size toggle
   and a link to the current verse attendees can open on their own phones
   (the hash updates as the verse advances; works offline once loaded).
   The overlay covers the screen with the whole current chapter, one verse
   per line in large serif text at a clamp() size, and steps a highlight
   through the verses (scrolling it into view). Dialog housekeeping mirrors
   comfort.js: role=dialog + aria-modal, Tab trapped among sheet buttons,
   Escape closes, focus returns to the element that opened the sheet, and
   the header Present button is self-wired (guarded, idempotent) before
   #themeBtn. Z-index 9300 sits below the shortcuts dialog (10000).
   API: NTApp.openPresenter([book, ch, v]), NTApp.closePresenter(),
   NTApp.isPresenterOpen(), NTApp.wirePresenter(),
   NTApp.presenterStep(dir), NTApp.presenterChapter(dir). */
window.NTApp = window.NTApp || {};

var PRESENTER_CSS = "#presenterSheet{position:fixed;inset:0;z-index:9300;overflow:auto;background:var(--card,#fff);color:var(--ink,#161617);padding:14px 18px calc(14px + env(safe-area-inset-bottom,0px))}"
  + "#presenterSheet[hidden]{display:none!important}"
  + "#presenterSheet .pres-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px;position:sticky;top:0;background:var(--card,#fff);z-index:2;padding:6px 0}"
  + "#presenterSheet .pres-ref{font-size:1.4rem;font-weight:700;margin:0 auto 0 0}"
  + "#presenterBody{--presFs:2.3rem}"
  + "#presenterSheet .pres-verse{font-family:Georgia,'Times New Roman',serif;font-size:var(--presFs,clamp(1.8rem,4vw,3.2rem));line-height:1.35;margin:0 0 14px;padding:10px 14px;border-radius:10px}"
  + "#presenterSheet .pres-verse.is-active{background:var(--ink,#161617);color:var(--card,#fff)}"
  + "#presenterSheet .pres-num{font-size:.45em;font-weight:700;vertical-align:super;margin-right:.35em;opacity:.75}"
  + "#presenterSheet .pres-controls{display:flex;flex-wrap:wrap;gap:8px;position:sticky;bottom:0;padding:10px 0;background:var(--card,#fff)}"
  + "#presenterSheet .pres-act{min-height:48px;min-width:48px;padding:10px 16px;font:inherit;font-size:1.15rem;cursor:pointer}"
  + "#presenterSheet .pres-act[disabled]{opacity:.4;cursor:default}"
  + "#presenterLink{display:block;font-size:1rem;word-break:break-all;margin:6px 0}"
  + ".presenter-headbtn{min-height:44px}"
  + "@media print{#presenterBtn,#presenterSheet{display:none!important}}";
var PRESENTER_FONTS = [1.5, 1.9, 2.3, 2.8, 3.4, 4.2];
var presenterSheetEl = null;
var presenterHeaderBtn = null;
var presenterReturnEl = null;
var presenterWired = false;
var presenterFontIdx = 2;
var presenterCur = { book: "", ch: 1, verses: [], idx: 0 };

function presenterIcon(name, label) {
  if (!name || typeof NTApp.icon !== "function") return label;
  return NTApp.icon(name) + " " + label;
}
function presenterEsc(s) {
  return typeof NTApp.esc === "function" ? NTApp.esc(s) : String(s == null ? "" : s);
}
function presenterBookName(id) {
  var book = typeof NTApp.bookById === "function" ? NTApp.bookById(id) : null;
  return book && book.name ? book.name : id;
}
function presenterChapterCount(book) {
  return typeof NTApp.chapterCount === "function" ? NTApp.chapterCount(book) || 0 : 0;
}
function presenterVerseList(book, ch) {
  var out = [];
  if (typeof NTApp.verses !== "function") return out;
  var vs = NTApp.verses(book, ch) || {};
  Object.keys(vs).forEach(function (k) {
    var v = +k;
    if (Number.isInteger(v) && v >= 1) out.push(v);
  });
  out.sort(function (a, b) { return a - b; });
  return out.filter(function (v) { return !NTApp.verseText || !!NTApp.verseText(book, ch, v); });
}
function presenterResolveBook(book, st) {
  if (book && typeof NTApp.bookById === "function" && NTApp.bookById(book)) return book;
  if (book && typeof NTApp.bookById !== "function") return book;
  return st.book || "JHN";
}
function presenterStartVerse(v, b, c) {
  var start = +v || 1;
  if (!v && NTApp.S && NTApp.S.ui && NTApp.S.ui.resume && NTApp.S.ui.resume.book === b && NTApp.S.ui.resume.ch === c) {
    start = NTApp.S.ui.resume.v || 1;
  }
  return start;
}
function presenterResolveIdx(list, start) {
  var idx = list.indexOf(start);
  if (idx < 0) { idx = 0; for (var i2 = 0; i2 < list.length; i2++) if (list[i2] <= start) idx = i2; }
  return idx;
}
function presenterResolve(book, ch, v) {
  var st = NTApp.state || {};
  var b = presenterResolveBook(book, st);
  var maxCh = presenterChapterCount(b);
  var c = Math.max(1, Math.min(maxCh || 1, +ch || +st.ch || 1));
  var list = presenterVerseList(b, c);
  var start = presenterStartVerse(v, b, c);
  var idx = presenterResolveIdx(list, start);
  return { book: b, ch: c, verses: list, idx: Math.max(0, idx) };
}
function presenterCurrentVerse() {
  return presenterCur.verses.length ? presenterCur.verses[presenterCur.idx] : null;
}
function presenterRefText() {
  var v = presenterCurrentVerse();
  return presenterBookName(presenterCur.book) + " " + presenterCur.ch + (v ? ":" + v : "");
}
function presenterVerseHtml(v) {
  var active = v === presenterCurrentVerse();
  var text = typeof NTApp.verseText === "function" ? NTApp.verseText(presenterCur.book, presenterCur.ch, v) : "";
  return "<p class='pres-verse" + (active ? " is-active" : "") + "' data-pres-v='" + v + "'" +
    (active ? " aria-current='true'" : "") + "><span class='pres-num'>" + v + "</span>" +
    presenterEsc(text) + "</p>";
}
function presenterBodyHtml() {
  if (!presenterCur.verses.length) return "<p class='pres-verse'>No verses found for this chapter.</p>";
  return presenterCur.verses.map(presenterVerseHtml).join("");
}
function presenterEl(id) {
  return typeof document !== "undefined" && document.getElementById ? document.getElementById(id) : null;
}
function presenterLinkHref() {
  var href = (typeof window !== "undefined" && window.location && window.location.href) || "";
  var v = presenterCurrentVerse();
  return String(href).split("#")[0] + "#" + presenterCur.book + "." + presenterCur.ch + (v ? "." + v : "");
}
function presenterPaintControls() {
  var map = { prevVerse: presenterCur.idx <= 0, nextVerse: presenterCur.idx >= presenterCur.verses.length - 1, prevChapter: presenterCur.ch <= 1, nextChapter: presenterCur.ch >= presenterChapterCount(presenterCur.book) };
  Object.keys(map).forEach(function (act) {
    var btn = presenterSheetEl && presenterSheetEl.querySelectorAll ? presenterSheetEl.querySelectorAll("[data-pres-act='" + act + "']")[0] : null;
    if (btn) btn.disabled = !!map[act];
  });
}
function presenterPaintHeader() {
  var ref = presenterEl("presenterRef");
  if (ref) ref.textContent = presenterRefText() + (presenterCur.verses.length ? "  (verse " + (presenterCur.idx + 1) + " of " + presenterCur.verses.length + ")" : "");
  var link = presenterEl("presenterLink");
  if (link) {
    link.textContent = presenterLinkHref();
    if (link.setAttribute) link.setAttribute("href", presenterLinkHref());
  }
}
function presenterPaintBody(scroll) {
  var body = presenterEl("presenterBody");
  if (body) body.innerHTML = presenterBodyHtml();
  presenterPaintHeader();
  presenterPaintControls();
  if (scroll) presenterScrollActive();
}
function presenterScrollActive() {
  if (!presenterSheetEl || !presenterSheetEl.querySelectorAll) return;
  var rows = presenterSheetEl.querySelectorAll(".pres-verse");
  var v = presenterCurrentVerse();
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].dataset && +rows[i].dataset.presV === v) {
      var el = rows[i];
      if (el.scrollIntoView) { try { el.scrollIntoView({ block: "center" }); } catch (e) { /* older browser */ } }
      return;
    }
  }
}
function presenterStep(dir) {
  if (!presenterIsOpen() || !presenterCur.verses.length) return false;
  var next = Math.max(0, Math.min(presenterCur.verses.length - 1, presenterCur.idx + (dir > 0 ? 1 : -1)));
  if (next === presenterCur.idx) return false;
  presenterCur.idx = next;
  presenterPaintBody(true);
  return true;
}
function presenterChapterStep(dir) {
  if (!presenterIsOpen()) return false;
  var maxCh = presenterChapterCount(presenterCur.book);
  var next = Math.max(1, Math.min(maxCh || 1, presenterCur.ch + (dir > 0 ? 1 : -1)));
  if (next === presenterCur.ch) return false;
  presenterCur = presenterResolve(presenterCur.book, next, 1);
  presenterPaintBody(false);
  return true;
}
function presenterFontStep(dir) {
  var next = Math.max(0, Math.min(PRESENTER_FONTS.length - 1, presenterFontIdx + (dir > 0 ? 1 : -1)));
  if (next === presenterFontIdx) return false;
  presenterFontIdx = next;
  var body = presenterEl("presenterBody");
  if (body && body.style) {
    var val = PRESENTER_FONTS[presenterFontIdx] + "rem";
    if (body.style.setProperty) body.style.setProperty("--presFs", val);
    else body.style.cssText = (body.style.cssText || "") + "--presFs:" + val + ";";
  }
  return true;
}
function presenterActOf(target) {
  var el = target;
  while (el && el !== presenterSheetEl) {
    if (el.dataset && el.dataset.presAct) return el;
    el = el.parentNode;
  }
  return null;
}
function presenterPreventDefault(e) {
  if (e && e.preventDefault) e.preventDefault();
}
function presenterIsPresenterLink(target) {
  return target.id === "presenterLink" && presenterSheetEl && presenterSheetEl.contains && presenterSheetEl.contains(target);
}
function presenterRunAct(act) {
  if (act === "close") presenterClose(true);
  else if (act === "prevVerse") presenterStep(-1);
  else if (act === "nextVerse") presenterStep(1);
  else if (act === "prevChapter") presenterChapterStep(-1);
  else if (act === "nextChapter") presenterChapterStep(1);
  else if (act === "fontDown") presenterFontStep(-1);
  else if (act === "fontUp") presenterFontStep(1);
}
function presenterOnSheetClick(e) {
  if (!e || !e.target) return;
  if (presenterIsPresenterLink(e.target)) {
    presenterPreventDefault(e);
    return;
  }
  var btn = presenterActOf(e.target);
  if (!btn) return;
  presenterPreventDefault(e);
  presenterRunAct(btn.dataset.presAct);
}
function presenterIsOpen() { return !!(presenterSheetEl && !presenterSheetEl.hidden); }
function presenterClose(returnFocus) {
  if (presenterSheetEl) presenterSheetEl.hidden = true;
  if (presenterHeaderBtn && presenterHeaderBtn.setAttribute) presenterHeaderBtn.setAttribute("aria-expanded", "false");
  if (!returnFocus) return;
  var target = presenterReturnEl && presenterReturnEl.focus ? presenterReturnEl : presenterHeaderBtn;
  if (target && target.focus) target.focus();
}
function presenterOpen(book, ch, v) {
  if (!presenterEnsureEls()) return false;
  if (presenterIsOpen() && !book) return true;
  if (!presenterIsOpen()) presenterReturnEl = document.activeElement || null;
  presenterCur = presenterResolve(book, ch, v);
  presenterSheetEl.hidden = false;
  presenterPaintBody(false);
  if (presenterHeaderBtn && presenterHeaderBtn.setAttribute) presenterHeaderBtn.setAttribute("aria-expanded", "true");
  var btns = presenterSheetEl.querySelectorAll ? presenterSheetEl.querySelectorAll("button") : [];
  if (btns[0] && btns[0].focus) btns[0].focus();
  presenterScrollActive();
  return true;
}
function presenterTrapTab(e) {
  var btns = [];
  if (presenterSheetEl.querySelectorAll) btns = presenterSheetEl.querySelectorAll("button");
  var visible = [];
  for (var i = 0; i < btns.length; i++) { if (!btns[i].hidden && !btns[i].disabled) visible.push(btns[i]); }
  if (!visible.length) return;
  var first = visible[0], last = visible[visible.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function presenterStopPropagation(e) {
  if (e && e.stopPropagation) e.stopPropagation();
}
function presenterStepKey(e) {
  if (e.key === "ArrowRight" || e.key === "ArrowDown") {
    presenterPreventDefault(e);
    presenterStep(1);
    return true;
  }
  if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
    presenterPreventDefault(e);
    presenterStep(-1);
    return true;
  }
  return false;
}
function presenterOnKeydown(e) {
  if (!presenterIsOpen() || !e) return;
  if (e.key === "Escape") {
    presenterPreventDefault(e);
    presenterStopPropagation(e);
    presenterClose(true);
    return;
  }
  if (presenterStepKey(e)) return;
  if (e.key === "Tab") presenterTrapTab(e);
}
function presenterEnsureStyle() {
  if (document.getElementById("presenterStyle")) return true;
  var el = document.createElement("style");
  el.id = "presenterStyle";
  el.type = "text/css";
  el.textContent = PRESENTER_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function presenterSkeleton() {
  return "<div class='pres-head'><h2 id='presenterTitle' style='margin:0'>Present</h2>" +
    "<p class='pres-ref' id='presenterRef'></p>" +
    "<button type='button' class='btn tonal pres-act' data-pres-act='close'>" + presenterIcon("check", "Exit") + "</button></div>" +
    "<div id='presenterBody'></div>" +
    "<a id='presenterLink' href='#'></a>" +
    "<div class='pres-controls'>" +
    "<button type='button' class='btn tonal pres-act' data-pres-act='prevChapter'>Prev chapter</button>" +
    "<button type='button' class='btn tonal pres-act' data-pres-act='prevVerse'>" + presenterIcon("arrowL", "Prev verse") + "</button>" +
    "<button type='button' class='btn primary pres-act' data-pres-act='nextVerse'>" + presenterIcon("arrowR", "Next verse") + "</button>" +
    "<button type='button' class='btn tonal pres-act' data-pres-act='nextChapter'>Next chapter</button>" +
    "<button type='button' class='btn tonal pres-act' data-pres-act='fontDown' aria-label='Smaller text'>A-</button>" +
    "<button type='button' class='btn tonal pres-act' data-pres-act='fontUp' aria-label='Larger text'>A+</button>" +
    "</div>";
}
function presenterEnsureEls() {
  if (presenterSheetEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  presenterEnsureStyle();
  presenterSheetEl = document.createElement("div");
  presenterSheetEl.id = "presenterSheet";
  presenterSheetEl.className = "presenter-sheet";
  presenterSheetEl.setAttribute("role", "dialog");
  presenterSheetEl.setAttribute("aria-modal", "true");
  presenterSheetEl.setAttribute("aria-labelledby", "presenterTitle");
  presenterSheetEl.hidden = true;
  presenterSheetEl.innerHTML = presenterSkeleton();
  presenterSheetEl.addEventListener("click", presenterOnSheetClick);
  document.body.appendChild(presenterSheetEl);
  return true;
}
function presenterWireHeader() {
  var existing = document.getElementById("presenterBtn");
  if (existing) {
    presenterHeaderBtn = existing;
    if (!(existing.dataset && existing.dataset.presWired)) {
      if (existing.dataset) existing.dataset.presWired = "1";
      existing.addEventListener("click", function () { presenterOpen(); });
    }
    return true;
  }
  var themeBtn = document.getElementById("themeBtn");
  if (!themeBtn || !themeBtn.parentNode || !themeBtn.parentNode.insertBefore) return false;
  var btn = document.createElement("button");
  btn.type = "button";
  btn.id = "presenterBtn";
  btn.className = "btn tonal presenter-headbtn no-print";
  btn.setAttribute("aria-label", "Present this chapter full screen");
  btn.setAttribute("aria-haspopup", "dialog");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "presenterSheet");
  btn.innerHTML = presenterIcon("play", "Present");
  if (btn.dataset) btn.dataset.presWired = "1";
  btn.addEventListener("click", function () { presenterOpen(); });
  themeBtn.parentNode.insertBefore(btn, themeBtn);
  presenterHeaderBtn = btn;
  return true;
}
function presenterWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!presenterEnsureEls()) return false;
  presenterWireHeader();
  if (presenterWired) return true;
  presenterWired = true;
  document.addEventListener("keydown", presenterOnKeydown, false);
  return true;
}
NTApp.openPresenter = presenterOpen;
NTApp.closePresenter = function () { presenterClose(true); };
NTApp.isPresenterOpen = presenterIsOpen;
NTApp.wirePresenter = presenterWire;
NTApp.presenterStep = presenterStep;
NTApp.presenterChapter = presenterChapterStep;
if (typeof document !== "undefined") {
  if (document.body) presenterWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", presenterWire);
}
