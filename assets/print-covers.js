"use strict";
/* Opt-in print book cover + section spots (US-058, EPIC.md:106).
   US-058: book covers and section spots included in the print stylesheet
   only, as an opt-in, in grayscale-safe form with page-break control, so
   exported chapters look finished on paper when wanted; default print
   remains text-only. Acceptance (≤600px wide, no clipped floats) is met
   typographically: the cover is text/rules only -- no images, no external
   URLs, no floats -- capped at max-width:600px in the injected print CSS.

   API (plain functions on NTApp; all safe before wirePrintCovers is called):
   - NTApp.printCoversOn()      true only when ui.printCovers === true.
   - NTApp.setPrintCovers(on)   persists ui.printCovers via NTApp.S.ui +
                                NTApp.persist() (both guarded); returns the
                                stored boolean. Works in memory even if the
                                state.js pickUi whitelist lacks printCovers
                                (persistence then simply does not round-trip
                                until the whitelist picks it up).
   - NTApp.wirePrintCovers()    idempotent; registers window beforeprint /
                                afterprint listeners. Also auto-wired on
                                load (DOMContentLoaded when still loading),
                                following verse-range.js.

   Default OFF. When off, beforeprint is a no-op and no #printCover node is
   ever created (zero cover DOM); setPrintCovers(false) also removes any
   injected #coverStyle, cover node and body.print-covers class.

   beforeprint builds div#printCover only when print covers are on AND the
   current view is read (NTApp.state.view === "read"; when state.view is
   not a string, #view-read not hidden is the fallback, as in shortcuts.js)
   AND #chapterText exists. The cover shows the escaped book title big,
   the subtitle "New Testament Atlas", a decorative rule, and the chapter
   reference being printed (from NTApp.state book/ch). It inserts before
   <main>, like verse-range.js inserts #rangePrintHead. afterprint removes
   the cover node and the body.print-covers class. The injected
   <style id="coverStyle"> is print-only: #printCover is display:none on
   screen, display:block under @media print with page-break-after:always,
   and body.print-covers .sec-head::before adds the section spot ornament
   ("✦") in print only.

   Coexistence with verse-range printing (US-056/US-057): when the body
   carries printing-range or printing-text, the range/text print head
   (#rangePrintHead) already owns the heading, so no cover page is built
   (avoids a duplicate title page ahead of a short range). The
   body.print-covers class is still added in that case, so section spots
   apply where section heads print (text-only prints; in range prints the
   heads are hidden by verse-range.css anyway).

   Parent wiring still to do: add the <script> tag (after state.js /
   verse-range.js), call NTApp.wirePrintCovers() if auto-wiring is not
   wanted, and the navRow checkbox calls NTApp.setPrintCovers(checked);
   its initial state should read NTApp.printCoversOn(). */
window.NTApp = window.NTApp || {};
var PC_COVER_ID = "printCover";
var PC_STYLE_ID = "coverStyle";
var PC_BODY_CLASS = "print-covers";
var pcWired = false;
var PC_CSS = [
  "#" + PC_COVER_ID + "{display:none}",
  "@media print{",
  "  body." + PC_BODY_CLASS + " #" + PC_COVER_ID + "{display:block;max-width:600px;margin:0 auto 18pt;text-align:center;padding-top:72pt;color:#000;page-break-after:always;break-after:page}",
  "  body." + PC_BODY_CLASS + " #" + PC_COVER_ID + " .pc-title{font-size:36pt;font-weight:700;line-height:1.15;margin:0}",
  "  body." + PC_BODY_CLASS + " #" + PC_COVER_ID + " .pc-subtitle{font-size:14pt;letter-spacing:.14em;text-transform:uppercase;color:#333;margin:8pt 0 0}",
  "  body." + PC_BODY_CLASS + " #" + PC_COVER_ID + " .pc-rule{border:none;border-top:2pt solid #000;width:160px;margin:18pt auto}",
  "  body." + PC_BODY_CLASS + " #" + PC_COVER_ID + " .pc-ref{font-size:13pt;color:#333;margin:0}",
  "  body." + PC_BODY_CLASS + " .sec-head::before{content:\"✦\";display:inline-block;margin-right:.45em;color:#000;font-size:.8em}",
  "}"
].join("\n");

function pcUi() {
  NTApp.S = NTApp.S || {};
  if (!NTApp.S.ui || typeof NTApp.S.ui !== "object") NTApp.S.ui = {};
  return NTApp.S.ui;
}
function pcEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function pcState() {
  return (NTApp.state && typeof NTApp.state === "object") ? NTApp.state : {};
}
function pcBookName(bookId) {
  var book = null;
  try {
    if (bookId && typeof NTApp.bookById === "function") book = NTApp.bookById(bookId);
  } catch (e) { book = null; }
  if (book && typeof book.name === "string" && book.name) return book.name;
  return bookId ? String(bookId) : "New Testament";
}
function pcRefText() {
  var st = pcState();
  var name = pcBookName(st.book);
  return (Number.isInteger(st.ch) && st.ch >= 1) ? name + " " + st.ch : name;
}
function pcIsReadView() {
  var st = pcState();
  if (typeof st.view === "string") return st.view === "read";
  if (typeof document === "undefined" || !document.getElementById) return false;
  var el = document.getElementById("view-read");
  return !!(el && !el.hidden);
}
function pcChapterTextEl() {
  return (typeof document !== "undefined" && document.getElementById) ? document.getElementById("chapterText") : null;
}
function pcRangePrinting() {
  if (typeof document === "undefined" || !document.body || !document.body.classList) return false;
  return document.body.classList.contains("printing-range") || document.body.classList.contains("printing-text");
}
function pcEnsureStyle() {
  if (typeof document === "undefined" || !document.head || !document.getElementById || !document.createElement) return;
  if (document.getElementById(PC_STYLE_ID)) return;
  var st = document.createElement("style");
  st.id = PC_STYLE_ID;
  st.textContent = PC_CSS;
  document.head.appendChild(st);
}
function pcRemoveStyle() {
  if (typeof document === "undefined" || !document.getElementById) return;
  var st = document.getElementById(PC_STYLE_ID);
  if (st && st.parentNode) st.parentNode.removeChild(st);
}
function pcRemoveCover() {
  if (typeof document === "undefined" || !document.getElementById) return;
  var el = document.getElementById(PC_COVER_ID);
  if (el && el.parentNode) el.parentNode.removeChild(el);
}
function pcCleanup() {
  pcRemoveCover();
  if (typeof document !== "undefined" && document.body && document.body.classList) {
    document.body.classList.remove(PC_BODY_CLASS);
  }
}
function pcInsertCover(cover) {
  var mainEl = (document.querySelector ? document.querySelector("main") : null);
  if (mainEl && mainEl.parentNode) { mainEl.parentNode.insertBefore(cover, mainEl); return; }
  if (!document.body) return;
  if (document.body.firstChild) document.body.insertBefore(cover, document.body.firstChild);
  else document.body.appendChild(cover);
}
function pcBuildCover() {
  pcRemoveCover();
  var cover = document.createElement("div");
  cover.id = PC_COVER_ID;
  cover.className = "print-cover";
  cover.setAttribute("aria-hidden", "true");
  cover.innerHTML =
    "<div class='pc-title'>" + pcEsc(pcBookName(pcState().book)) + "</div>" +
    "<div class='pc-subtitle'>New Testament Atlas</div>" +
    "<hr class='pc-rule'>" +
    "<div class='pc-ref'>" + pcEsc(pcRefText()) + "</div>";
  pcInsertCover(cover);
  return cover;
}
function pcEmit() {
  if (typeof document === "undefined" || !document.dispatchEvent) return;
  var Ctor = window.CustomEvent || (typeof CustomEvent !== "undefined" ? CustomEvent : null);
  if (!Ctor) return;
  try {
    document.dispatchEvent(new Ctor("nt-print-covers-changed", { detail: { on: NTApp.printCoversOn() } }));
  } catch (e) { /* no event surface, e.g. a minimal mock document */ }
}
function pcBeforePrint() {
  if (!NTApp.printCoversOn()) return false;
  if (!pcIsReadView()) return false;
  if (!pcChapterTextEl()) return false;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  pcEnsureStyle();
  if (document.body.classList) document.body.classList.add(PC_BODY_CLASS);
  if (pcRangePrinting()) return false; /* #rangePrintHead owns the heading */
  pcBuildCover();
  if (window.setTimeout) window.setTimeout(pcCleanup, 800);
  return true;
}
function pcAfterPrint() {
  pcCleanup();
}

NTApp.printCoversOn = function () {
  var ui = NTApp.S && NTApp.S.ui;
  return !!(ui && ui.printCovers === true);
};
NTApp.setPrintCovers = function (on) {
  on = !!on;
  pcUi().printCovers = on;
  if (NTApp.persist) { try { NTApp.persist(); } catch (e) { /* in-memory value still set */ } }
  if (on) pcEnsureStyle();
  else { pcCleanup(); pcRemoveStyle(); }
  pcEmit();
  return on;
};
NTApp.wirePrintCovers = function () {
  if (pcWired) return false;
  if (typeof document === "undefined" || typeof window === "undefined" || !window.addEventListener) return false;
  pcWired = true;
  window.addEventListener("beforeprint", pcBeforePrint);
  window.addEventListener("afterprint", pcAfterPrint);
  return true;
};
if (typeof document !== "undefined" && document.addEventListener) {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { NTApp.wirePrintCovers(); });
  else NTApp.wirePrintCovers();
}
