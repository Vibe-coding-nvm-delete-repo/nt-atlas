"use strict";
/* US-249/US-251/US-252 reader notices slice: a plain-language sheet of
   factual statements about privacy, local data, text licences,
   accessibility features, and how to reach the project.
   Scope: this file states only what the app demonstrably does (see the
   matching code in assets/diagnostics.js, assets/bibliography.js and
   assets/translation-links.js). It asserts no legal entitlement, names
   no contact address or response time that is not published elsewhere in
   the project, and contains no external URL literal: the contact section
   deliberately omits a URL and points readers to the project page where
   they found this reader (a missing or guessed address would mislead).
   Dialog housekeeping mirrors comfort.js / bibliography.js: role=dialog
   + aria-modal, Tab trapped among sheet buttons, Escape and backdrop /
   outside clicks close, focus returns to the opener. Z-order 9100/9101
   sits below the shortcuts dialog (10000).
   API: NTApp.openNotices(), NTApp.closeNotices(), NTApp.isNoticesOpen(),
   NTApp.wireNotices(), NTApp.noticesPanelHtml(). Any element carrying
   [data-notices-open] opens the sheet (delegation wired here; the parent
   integration adds the button). */
window.NTApp = window.NTApp || {};

var NOTICES_CSS = "#noticesBackdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9100}"
  + "#noticesSheet{position:fixed;left:0;right:0;bottom:0;z-index:9101;max-height:82vh;overflow:auto;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25)}"
  + "#noticesSheet[hidden],#noticesBackdrop[hidden]{display:none!important}"
  + "#noticesSheet .notices-sec{margin:0 0 18px}"
  + "#noticesSheet .notices-sec h3{margin:0 0 6px}"
  + "#noticesSheet .notices-sec p,#noticesSheet .notices-sec li{line-height:1.55}"
  + "#noticesSheet .notices-sec ul{margin:0 0 0 18px;padding:0}"
  + "#noticesSheet .notices-sec li{margin:0 0 6px}"
  + "#noticesSheet .notices-act{min-height:48px;padding:10px 16px;font:inherit;cursor:pointer}"
  + "@media print{#noticesSheet,#noticesBackdrop{display:none!important}}";
var noticesSheetEl = null;
var noticesBackdropEl = null;
var noticesReturnEl = null;
var noticesWired = false;

function noticesEsc(s) {
  if (typeof NTApp.esc === "function") return NTApp.esc(s);
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function noticesKeysSummaryHtml() {
  var known = [
    ["nt-atlas-v2", "main store: cards, favourites, reading progress, plans, prayers, notes, display preferences"],
    ["nt-atlas-v1", "earlier main store, kept only for migration"],
    ["nt-atlas-bookmarks-v1", "bookmarked verses"],
    ["nt-atlas-highlights-v1", "highlight colour per verse"],
    ["nt-atlas-prayers-v1", "the prayer tracker's copy of your prayers"],
    ["nt-atlas-mnemonics", "your memory hooks for verses"],
    ["nt-atlas-leech", "hard-card flags per verse"],
    ["nt-atlas-cloze", "your chosen cloze phrases per verse"],
    ["nt-atlas-mem-prefs", "memorize mode preference"],
    ["nt-atlas-preimport", "temporary snapshot held while an import is applied"],
    ["nt-atlas-care-checks", "care & visiting checklist ticks"],
    ["nt-atlas-changelog-seen", "which What's new entry you last saw"],
    ["nt-atlas-kids-checks", "kids printable checklist ticks"],
    ["nt-atlas-lastbackup", "day you last exported a backup"],
    ["nt-atlas-lastvisit", "day you last opened the reader"],
    ["nt-atlas-lite-hinted", "whether the lite-mode suggestion was shown"],
    ["nt-atlas-welcomed", "whether the welcome-back note was shown"],
    ["nt-atlas-lite-battery-hinted", "whether the low-battery lite suggestion was shown"],
    ["nt-atlas-backup-snooze", "day until the next backup reminder"]
  ];
  return "<ul>" + known.map(function (k) {
    return "<li><code>" + noticesEsc(k[0]) + "</code> — " + noticesEsc(k[1]) + "</li>";
  }).join("") + "</ul>";
}
function noticesPanelHtml() {
  return "<div class='row' style='align-items:center;justify-content:space-between'>" +
    "<h2 id='noticesSheetTitle' style='margin:0'>Notices</h2>" +
    "<button type='button' class='btn tonal notices-act' data-notices-act='close'>Close</button></div>" +
    "<p class='muted'>Plain facts about how this reader handles your reading and your device. Nothing on this page is a legal promise; where a point is decided elsewhere in the project, it says so.</p>" +

    "<section class='notices-sec'><h3>Privacy</h3>" +
    "<p><b>No accounts, no analytics, everything local.</b> This reader sends no data anywhere: no analytics and no account are involved, and nothing you read, highlight, bookmark or write leaves this device. Once the app has loaded it works fully offline, and the reader itself makes no requests to outside services.</p>" +
    "<p>The only copy of your notes and prayers is on this device unless you export a backup yourself. A backup file you download can contain your prayers, notes and other study data, so treat it like a diary.</p>" +
    "<p>Optional publisher links (in verse actions, only if you turn them on) are plain navigation: tapping one takes your browser to that publisher's own site, and that site then handles the visit under its own terms. No publisher text is fetched into this app.</p></section>" +

    "<section class='notices-sec'><h3>Your data</h3>" +
    "<p>Everything this reader stores lives in this browser's local storage, under keys beginning <code>nt-atlas</code>. The known keys are:</p>" +
    noticesKeysSummaryHtml() +
    "<p>To see what is stored here right now, with sizes and entry counts (never the stored words), open the <b>What am I missing?</b> tab: its privacy panel lists every key live. The diagnostic bundle there is counts, sizes, version and browser facts only — no notes, prayers or journal text.</p>" +
    "<p><b>Erase:</b> that same privacy panel has an <b>Erase everything stored by NT Atlas</b> button. It asks you to tap twice to confirm, removes the <code>nt-atlas</code> keys from this browser, then reloads the page so nothing held in memory can bring the data back. Erasing here cannot delete backup files you already downloaded, and it removes nothing belonging to other sites or apps.</p></section>" +

    "<section class='notices-sec'><h3>Text &amp; licences</h3>" +
    "<ul>" +
    "<li><b>Reader text — Berean Standard Bible (BSB).</b> The bundled New Testament text is the Berean Standard Bible [BSB-2020 in Sources]. The app's own source record describes that bundled text as free to copy and share as bundled; for any wider reuse, check the BSB publisher's own terms.</li>" +
    "<li><b>Compare pilot verses — King James Version (KJV).</b> A handful of key verses in the Compare pilot use public-domain KJV wording [KJV-1611]. The full KJV text is not bundled and is not the reader text.</li>" +
    "<li><b>Notes and study data.</b> Verse notes, chapter summaries and study data in this app are its own original short wording [NTA-2026], informed by the commentaries named per book — those named works are credited, not copied. Greek terms use Strong's G-numbers as reference keys only [STR-1890].</li>" +
    "<li><b>Publisher links.</b> Links to publisher sites (shown only when you turn publisher links on) are outbound navigation only; no ESV, NRSVue or other publisher text ships in this app.</li>" +
    "</ul>" +
    "<p>Full source records with stable citation ids are in <b>Sources &amp; bibliography</b>, opened from the reader's data card.</p></section>" +

    "<section class='notices-sec'><h3>Accessibility</h3>" +
    "<p>Ways to make reading easier that this reader provides:</p>" +
    "<ul>" +
    "<li>Adjustable text size, three reading fonts, and themes including sepia, high contrast, and auto (follow system).</li>" +
    "<li>Focus mode (text-only reading) and a reading ruler that dims every verse except the current one.</li>" +
    "<li>Listen: read-aloud with your device voice, so a chapter can be heard hands-free.</li>" +
    "<li>Keyboard shortcuts for tab and verse navigation.</li>" +
    "<li>Hide decorative art; decorative art also starts hidden when your device asks for reduced motion, until you choose otherwise.</li>" +
    "<li>Lite mode for slow or metered connections, switch scanning, right-to-left layout, and an English / Español language toggle.</li>" +
    "</ul></section>" +

    "<section class='notices-sec'><h3>Contact &amp; feedback</h3>" +
    "<p>This reader publishes no separate contact address of its own, so none is printed here. To send feedback, raise a licensing objection to any bundled text or excerpt, or report a problem you suspect is a security flaw, use the feedback route on <b>the project page where you found this reader</b>.</p>" +
    "<p>Please do not include the text of your notes or prayers in a report. If you are helping with a problem, the diagnostic bundle from the <b>What am I missing?</b> tab (counts and sizes only) is the safe thing to attach. No acknowledgement or resolution time is promised on this page, because none is stated here; any such commitment would have to be published by the project itself.</p></section>";
}
function noticesIsOpen() { return !!(noticesSheetEl && !noticesSheetEl.hidden); }
function noticesClose(returnFocus) {
  if (noticesSheetEl) noticesSheetEl.hidden = true;
  if (noticesBackdropEl) noticesBackdropEl.hidden = true;
  if (!returnFocus) return;
  if (noticesReturnEl && noticesReturnEl.focus) noticesReturnEl.focus();
}
function noticesOpen() {
  if (!noticesEnsureEls()) return false;
  noticesReturnEl = document.activeElement || null;
  noticesSheetEl.innerHTML = noticesPanelHtml();
  noticesBackdropEl.hidden = false;
  noticesSheetEl.hidden = false;
  var btns = noticesSheetEl.querySelectorAll ? noticesSheetEl.querySelectorAll("button") : [];
  if (btns[0] && btns[0].focus) btns[0].focus();
  return true;
}
function noticesTrapTab(e) {
  var btns = noticesSheetEl.querySelectorAll ? noticesSheetEl.querySelectorAll("button") : [];
  var visible = [];
  for (var i = 0; i < btns.length; i++) { if (!btns[i].hidden && !btns[i].disabled) visible.push(btns[i]); }
  if (!visible.length) return;
  if (noticesSheetEl && !noticesSheetEl.contains(document.activeElement)) { e.preventDefault(); visible[0].focus(); return; }
  var first = visible[0], last = visible[visible.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function noticesOnKeydown(e) {
  if (!noticesIsOpen() || !e) return;
  if (e.key === "Escape") {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    noticesClose(true);
    return;
  }
  if (e.key === "Tab") noticesTrapTab(e);
}
function noticesOpenerOf(target) {
  var el = target;
  while (el && el.nodeType === 1) {
    if (el.getAttribute && el.getAttribute("data-notices-open") !== null) return el;
    el = el.parentNode;
  }
  return null;
}
function noticesInside(target) {
  var el = target;
  while (el) {
    if (el === noticesSheetEl || el === noticesBackdropEl) return true;
    el = el.parentNode;
  }
  return false;
}
function noticesOnDocClick(e) {
  if (!e || !e.target) return;
  if (noticesOpenerOf(e.target)) {
    if (e.preventDefault) e.preventDefault();
    noticesOpen();
    return;
  }
  if (noticesIsOpen() && !noticesInside(e.target)) noticesClose(false);
}
function noticesOnSheetClick(e) {
  if (!e || !e.target) return;
  var el = e.target;
  while (el && el !== noticesSheetEl) {
    if (el.dataset && el.dataset.noticesAct === "close") { noticesClose(true); return; }
    el = el.parentNode;
  }
}
function noticesEnsureStyle() {
  if (document.getElementById("noticesStyle")) return true;
  var el = document.createElement("style");
  el.id = "noticesStyle";
  el.type = "text/css";
  el.textContent = NOTICES_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function noticesEnsureEls() {
  if (noticesSheetEl && noticesBackdropEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  noticesEnsureStyle();
  noticesBackdropEl = document.createElement("div");
  noticesBackdropEl.id = "noticesBackdrop";
  noticesBackdropEl.className = "notices-backdrop";
  noticesBackdropEl.setAttribute("aria-hidden", "true");
  noticesBackdropEl.hidden = true;
  noticesBackdropEl.addEventListener("click", function () { noticesClose(true); });
  noticesSheetEl = document.createElement("div");
  noticesSheetEl.id = "noticesSheet";
  noticesSheetEl.className = "notices-sheet";
  noticesSheetEl.setAttribute("role", "dialog");
  noticesSheetEl.setAttribute("aria-modal", "true");
  noticesSheetEl.setAttribute("aria-labelledby", "noticesSheetTitle");
  noticesSheetEl.hidden = true;
  noticesSheetEl.addEventListener("click", noticesOnSheetClick);
  document.body.appendChild(noticesBackdropEl);
  document.body.appendChild(noticesSheetEl);
  return true;
}
function noticesWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!noticesEnsureEls()) return false;
  if (noticesWired) return true;
  noticesWired = true;
  document.addEventListener("click", noticesOnDocClick, false);
  document.addEventListener("keydown", noticesOnKeydown, false);
  return true;
}
NTApp.noticesPanelHtml = noticesPanelHtml;
NTApp.openNotices = noticesOpen;
NTApp.closeNotices = function () { noticesClose(true); };
NTApp.isNoticesOpen = noticesIsOpen;
NTApp.wireNotices = noticesWire;
if (typeof document !== "undefined") {
  if (document.body) noticesWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", noticesWire);
}
