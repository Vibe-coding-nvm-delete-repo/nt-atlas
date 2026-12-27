"use strict";
/* US-104 study packet builder, first slice (EPIC.md US-104): one printable
   packet for a single passage. NTApp.openPacket() opens a bottom sheet
   (dialog housekeeping mirroring kids-print.js: backdrop, role=dialog,
   Escape/outside-click close, Tab trap, focus return) with a passage
   picker -- book select from NTApp.BOOKS ids, chapter number, and
   start/end verse inputs -- defaulting to the current read chapter
   (NTApp.state book/ch) verses 1-10. Build preview assembles the packet:
   a title from the reference range, BSB verse lines via NTApp.verseText
   (each guarded by NTApp.verseExists when present), the chapter summary
   when NTApp.CH_SUM has one (guarded), discussion questions when
   NTApp.DISCUSSION_QS has them for the chapter (guarded), and blank
   ruled lines for notes. Print adds the packet-printing class to the
   sheet, calls window.print(), and removes the class after 800ms; the
   injected <style id="packetPrintStyle"> scopes @media print with
   body:has(>#packetSheet.packet-printing) so only the packet prints
   (the class-gated pattern from kids-print.js, not a body hijack).
   Opening is by delegation: any click on [data-packet-open] opens it.
   This slice is the single-passage printable packet only; the wider
   US-104 leader/participant versions, ePub export, template
   duplication, sermon capture, and seeded memorization deck remain
   future slices. API: NTApp.openPacket(), NTApp.closePacket(),
   NTApp.isPacketOpen(), NTApp.wirePacket(), NTApp.packetPanelHtml(),
   NTApp.buildPacketHtml(book, ch, startV, endV),
   NTApp.packetRange(book, ch, startV, endV) -> normalized range or null,
   NTApp.packetRefLabel(book, ch, startV, endV), NTApp.printPacket(). */
window.NTApp = window.NTApp || {};

var PACKET_NOTE_LINES = 8;
var PACKET_CSS = "#packetBackdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9100}"
  + "#packetSheet{position:fixed;left:0;right:0;bottom:0;z-index:9101;max-height:88vh;overflow:auto;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25);font-size:17px}"
  + "#packetSheet[hidden],#packetBackdrop[hidden]{display:none!important}"
  + "#packetSheet .packet-act{min-height:48px;min-width:48px;padding:10px 18px;margin:2px 6px 2px 0;font:inherit;font-size:17px;cursor:pointer}"
    + "#packetSheet .packet-head{position:sticky;top:0;background:var(--card,#fff);z-index:2;padding:6px 0}"
  + "#packetSheet .packet-picker{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin:12px 0}"
  + "#packetSheet .packet-field{display:flex;flex-direction:column;gap:4px;font-weight:600}"
  + "#packetSheet .packet-field input,#packetSheet .packet-field select{min-height:48px;padding:8px 10px;font:inherit;font-size:17px;border:1px solid var(--line,#c9c9cf);border-radius:10px;background:var(--card,#fff);color:inherit}"
  + "#packetSheet .packet-field input{width:96px}"
  + "#packetSheet .packet-error{color:var(--destructive,#b00020);min-height:1.4em;margin:4px 0 8px}"
  + "#packetSheet .packet-doc{border-top:1px solid var(--line,#e6e6ea);padding-top:12px}"
  + "#packetSheet .packet-title{margin:0 0 2px;font-size:24px}"
  + "#packetSheet .packet-sub{margin:0 0 10px;color:var(--muted,#555)}"
  + "#packetSheet .packet-verse{margin:0 0 8px;line-height:1.55}"
  + "#packetSheet .packet-vnum{font-weight:700;margin-right:6px}"
  + "#packetSheet .packet-doc h3{margin:16px 0 6px;font-size:19px}"
  + "#packetSheet .packet-doc ol{margin:0;padding-left:22px}"
  + "#packetSheet .packet-doc li{margin:0 0 8px;line-height:1.5}"
  + "#packetSheet .packet-lines{margin-top:4px}"
  + "#packetSheet .packet-line{height:30px;border-bottom:1px solid var(--line,#9a9aa2)}"
  + "@media print{"
  + "body:has(>#packetSheet.packet-printing)>*:not(.packet-printing){display:none!important}"
  + "#packetSheet.packet-printing{display:block!important;position:static!important;max-height:none!important;overflow:visible!important;box-shadow:none!important;border-radius:0!important;background:#fff!important;color:#000!important;font-size:17px;padding:0!important}"
  + "#packetSheet.packet-printing[hidden]{display:block!important}"
  + "#packetSheet .packet-no-print{display:none!important}"
  + "#packetSheet .packet-doc{border-top:none;padding-top:0}"
  + "#packetSheet .packet-title{font-size:26px}"
  + "#packetSheet .packet-line{border-bottom:1px solid #000}"
  + "}";
var packetSheetEl = null;
var packetBackdropEl = null;
var packetReturnEl = null;
var packetWired = false;

function packetEsc(s) {
  if (typeof NTApp.esc === "function") return NTApp.esc(s);
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function packetBooks() {
  return (NTApp.BOOKS && NTApp.BOOKS.length) ? NTApp.BOOKS : [];
}
function packetBookName(bookId) {
  var meta = null;
  try { meta = (typeof NTApp.bookById === "function") ? NTApp.bookById(bookId) : null; } catch (e) { meta = null; }
  if (!meta) {
    var books = packetBooks();
    for (var i = 0; i < books.length; i++) { if (books[i].id === bookId) { meta = books[i]; break; } }
  }
  return meta ? (meta.name || meta.id) : String(bookId || "");
}
function packetBookKnown(bookId) {
  if (!bookId) return false;
  var books = packetBooks();
  if (books.length) {
    for (var i = 0; i < books.length; i++) { if (books[i].id === bookId) return true; }
    return false;
  }
  try { return !!(typeof NTApp.bookById === "function" && NTApp.bookById(bookId)); } catch (e) { return false; }
}
function packetInt(x) {
  var n = (typeof x === "string") ? Number(x.trim()) : Number(x);
  return Number.isInteger(n) ? n : NaN;
}
function packetVerseOk(bookId, ch, v) {
  if (!Number.isInteger(v) || v < 1) return false;
  try {
    if (typeof NTApp.verseExists === "function") return !!NTApp.verseExists(bookId, ch, v);
  } catch (e) { return false; }
  try {
    if (typeof NTApp.verseText === "function") return !!NTApp.verseText(bookId, ch, v);
  } catch (e) { return false; }
  return true;
}
function packetVerseText(bookId, ch, v) {
  if (typeof NTApp.verseText !== "function") return "";
  try { return String(NTApp.verseText(bookId, ch, v) || ""); } catch (e) { return ""; }
}
function packetRefLabel(bookId, ch, startV, endV) {
  var name = packetBookName(bookId);
  if (startV === endV) return name + " " + ch + ":" + startV;
  return name + " " + ch + ":" + startV + "-" + endV;
}
function packetRangeIntsOk(c, s, e) {
  return Number.isInteger(c) && Number.isInteger(s) && Number.isInteger(e);
}
function packetRangeMaxCh(bookId) {
  var maxCh = 0;
  try { maxCh = (typeof NTApp.chapterCount === "function") ? NTApp.chapterCount(bookId) : 0; } catch (err) { maxCh = 0; }
  return maxCh;
}
function packetValidateRange(bookId, ch, startV, endV) {
  var c = packetInt(ch), s = packetInt(startV), e = packetInt(endV);
  if (!packetBookKnown(bookId)) return null;
  if (!packetRangeIntsOk(c, s, e)) return null;
  if (c < 1 || s < 1 || e < s) return null;
  var maxCh = packetRangeMaxCh(bookId);
  if (maxCh > 0 && c > maxCh) return null;
  if (!packetVerseOk(bookId, c, s) || !packetVerseOk(bookId, c, e)) return null;
  return { book: bookId, ch: c, start: s, end: e, label: packetRefLabel(bookId, c, s, e) };
}
function packetSummary(bookId, ch) {
  var key = bookId + "|" + ch, text = "";
  try {
    if (NTApp.CH_SUM && NTApp.CH_SUM[key]) text = String(NTApp.CH_SUM[key]);
    else if (typeof NTApp.chapterSummary === "function") text = String(NTApp.chapterSummary(bookId, ch) || "");
  } catch (e) { text = ""; }
  return text.trim();
}
function packetQuestions(bookId, ch) {
  var raw = null;
  try { raw = NTApp.DISCUSSION_QS ? NTApp.DISCUSSION_QS[bookId + "|" + ch] : null; } catch (e) { raw = null; }
  if (!Array.isArray(raw)) return [];
  var out = [];
  raw.forEach(function (item) {
    var q = (item && typeof item === "object") ? String(item.q || item.text || "") : String(item || "");
    if (q.trim()) out.push(q.trim());
  });
  return out;
}
function packetVersesHtml(range) {
  var html = "";
  for (var v = range.start; v <= range.end; v++) {
    if (!packetVerseOk(range.book, range.ch, v)) continue;
    var text = packetVerseText(range.book, range.ch, v);
    if (!text) continue;
    html += "<p class='packet-verse'><span class='packet-vnum'>" + v + "</span>" + packetEsc(text) + "</p>";
  }
  return html;
}
function packetNotesHtml() {
  var lines = "";
  for (var i = 0; i < PACKET_NOTE_LINES; i++) lines += "<div class='packet-line'></div>";
  return "<h3>Notes</h3><div class='packet-lines'>" + lines + "</div>";
}
function packetDocHtml(range) {
  var html = "<div class='packet-doc'><h2 class='packet-title'>" + packetEsc(range.label) + "</h2>" +
    "<p class='packet-sub'>Berean Standard Bible</p>" + packetVersesHtml(range);
  var summary = packetSummary(range.book, range.ch);
  if (summary) html += "<h3>Chapter summary</h3><p>" + packetEsc(summary) + "</p>";
  var qs = packetQuestions(range.book, range.ch);
  if (qs.length) {
    html += "<h3>Discussion questions</h3><ol>";
    qs.forEach(function (q) { html += "<li>" + packetEsc(q) + "</li>"; });
    html += "</ol>";
  }
  return html + packetNotesHtml() + "</div>";
}
function packetBuildHtml(bookId, ch, startV, endV) {
  var range = packetValidateRange(bookId, ch, startV, endV);
  return range ? packetDocHtml(range) : "";
}
function packetDefaultRange() {
  var state = NTApp.state || {};
  var bookId = packetBookKnown(state.book) ? state.book : (packetBooks()[0] || {}).id;
  var ch = packetInt(state.ch);
  if (!Number.isInteger(ch) || ch < 1) ch = 1;
  var end = 1;
  for (var v = 10; v >= 1; v--) { if (packetVerseOk(bookId, ch, v)) { end = v; break; } }
  return packetValidateRange(bookId, ch, 1, end);
}
function packetOptionsHtml(selectedId) {
  var html = "";
  packetBooks().forEach(function (b) {
    html += "<option value='" + packetEsc(b.id) + "'" + (b.id === selectedId ? " selected" : "") + ">" + packetEsc(b.name || b.id) + "</option>";
  });
  return html;
}
function packetPanelHtml() {
  var d = packetDefaultRange();
  var bookId = d ? d.book : ((packetBooks()[0] || {}).id || "");
  var ch = d ? d.ch : 1, start = d ? d.start : 1, end = d ? d.end : 10;
  var preview = d ? packetDocHtml(d) : "<p>Pick a passage above, then choose Build.</p>";
  return "<div class='row packet-no-print packet-head' style='align-items:center;justify-content:space-between'>" +
    "<h2 id='packetSheetTitle' tabindex='-1' style='margin:0'>Study packet</h2>" +
    "<span><button type='button' class='btn tonal packet-act' data-packet-act='print'>Print</button>" +
    "<button type='button' class='btn tonal packet-act' data-packet-act='close'>Close</button></span></div>" +
    "<div class='packet-picker packet-no-print'>" +
    "<label class='packet-field'>Book<select id='packetBook'>" + packetOptionsHtml(bookId) + "</select></label>" +
    "<label class='packet-field'>Chapter<input id='packetCh' type='number' min='1' value='" + ch + "'></label>" +
    "<label class='packet-field'>Start verse<input id='packetStart' type='number' min='1' value='" + start + "'></label>" +
    "<label class='packet-field'>End verse<input id='packetEnd' type='number' min='1' value='" + end + "'></label>" +
    "<button type='button' class='btn packet-act' data-packet-act='build'>Build</button></div>" +
    "<p class='packet-error packet-no-print' aria-live='polite'></p>" +
    "<div class='packet-preview'>" + preview + "</div>";
}
function packetFieldValue(id) {
  if (!packetSheetEl || !packetSheetEl.querySelector) return "";
  var el = packetSheetEl.querySelector("#" + id);
  return el ? String(el.value || "") : "";
}
function packetBuildFromFields() {
  if (!packetSheetEl || !packetSheetEl.querySelector) return false;
  var range = packetValidateRange(packetFieldValue("packetBook"), packetFieldValue("packetCh"),
    packetFieldValue("packetStart"), packetFieldValue("packetEnd"));
  var err = packetSheetEl.querySelector(".packet-error");
  if (!range) {
    if (err) err.textContent = "Check the passage: book, chapter, and verses must exist, with the end verse at or after the start.";
    return false;
  }
  if (err) err.textContent = "";
  var preview = packetSheetEl.querySelector(".packet-preview");
  if (preview) preview.innerHTML = packetDocHtml(range);
  return true;
}
function packetIsOpen() { return !!(packetSheetEl && !packetSheetEl.hidden); }
function packetClose(returnFocus) {
  if (packetSheetEl) packetSheetEl.hidden = true;
  if (packetBackdropEl) packetBackdropEl.hidden = true;
  if (!returnFocus) return;
  if (packetReturnEl && packetReturnEl.focus) packetReturnEl.focus();
}
function packetOpen() {
  if (!packetEnsureEls()) return false;
  packetReturnEl = (typeof document !== "undefined" && document.activeElement) || null;
  packetSheetEl.innerHTML = packetPanelHtml();
  if (packetBackdropEl) packetBackdropEl.hidden = false;
  packetSheetEl.hidden = false;
  var hd = packetSheetEl.querySelector ? packetSheetEl.querySelector("#packetSheetTitle") : null;
  if (hd && hd.focus) hd.focus({ preventScroll: true });
  return true;
}
function packetPrint() {
  if (typeof window === "undefined" || !window.print) return false;
  if (packetBuildFromFields() === false) return false;
  var sh = (typeof document !== "undefined") ? document.getElementById("packetSheet") : null;
  if (sh && sh.classList) sh.classList.add("packet-printing");
  var done = function () { if (sh && sh.classList) sh.classList.remove("packet-printing"); };
  if (window.addEventListener) window.addEventListener("afterprint", done, { once: true });
  window.print();
  if (window.setTimeout) window.setTimeout(done, 800);
  return true;
}
function packetActOf(target) {
  var el = target;
  while (el && el !== packetSheetEl) {
    if (el.dataset && el.dataset.packetAct) return el;
    el = el.parentNode;
  }
  return null;
}
function packetOnSheetClick(e) {
  if (!e || !e.target) return;
  var btn = packetActOf(e.target);
  if (!btn) return;
  if (e.preventDefault) e.preventDefault();
  if (btn.dataset.packetAct === "close") packetClose(true);
  else if (btn.dataset.packetAct === "print") packetPrint();
  else if (btn.dataset.packetAct === "build") packetBuildFromFields();
}
function packetTabVisible(nodes) {
  var visible = [];
  for (var i = 0; i < nodes.length; i++) { if (!nodes[i].hidden && !nodes[i].disabled) visible.push(nodes[i]); }
  return visible;
}
function packetTrapTab(e) {
  if (!packetSheetEl || !packetSheetEl.querySelectorAll) return;
  var visible = packetTabVisible(packetSheetEl.querySelectorAll("button,input,select"));
  if (!visible.length) return;
  var first = visible[0], last = visible[visible.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function packetOnKeydown(e) {
  if (!packetIsOpen() || !e) return;
  if (e.key === "Escape") {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    packetClose(true);
  } else if (e.key === "Tab") packetTrapTab(e);
}
function packetIsTrigger(el) {
  var node = el;
  while (node) {
    if (node.dataset && ("packetOpen" in node.dataset)) return true;
    node = node.parentNode;
  }
  return false;
}
function packetInsideSheet(target) {
  var el = target;
  while (el) {
    if (el === packetSheetEl || el === packetBackdropEl) return true;
    el = el.parentNode;
  }
  return false;
}
function packetOnDocClick(e) {
  if (!e || !e.target) return;
  if (packetIsTrigger(e.target)) { packetOpen(); return; }
  if (!packetIsOpen() || packetInsideSheet(e.target)) return;
  packetClose(!!(document.activeElement && packetSheetEl && packetSheetEl.contains(document.activeElement)));
}
function packetEnsureStyle() {
  if (typeof document === "undefined" || !document.getElementById) return false;
  if (document.getElementById("packetPrintStyle")) return true;
  var el = document.createElement("style");
  el.id = "packetPrintStyle";
  el.type = "text/css";
  el.textContent = PACKET_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function packetEnsureEls() {
  if (packetSheetEl && packetBackdropEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  packetEnsureStyle();
  packetBackdropEl = document.createElement("div");
  packetBackdropEl.id = "packetBackdrop";
  packetBackdropEl.className = "packet-backdrop";
  packetBackdropEl.setAttribute("aria-hidden", "true");
  packetBackdropEl.hidden = true;
  packetBackdropEl.addEventListener("click", function () { packetClose(true); });
  packetSheetEl = document.createElement("div");
  packetSheetEl.id = "packetSheet";
  packetSheetEl.className = "packet-sheet";
  packetSheetEl.setAttribute("role", "dialog");
  packetSheetEl.setAttribute("aria-modal", "true");
  packetSheetEl.setAttribute("aria-labelledby", "packetSheetTitle");
  packetSheetEl.hidden = true;
  packetSheetEl.addEventListener("click", packetOnSheetClick);
  document.body.appendChild(packetBackdropEl);
  document.body.appendChild(packetSheetEl);
  return true;
}
function packetWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!packetEnsureEls()) return false;
  if (packetWired) return true;
  packetWired = true;
  document.addEventListener("click", packetOnDocClick, false);
  document.addEventListener("keydown", packetOnKeydown, false);
  return true;
}
NTApp.openPacket = packetOpen;
NTApp.closePacket = function () { packetClose(true); };
NTApp.isPacketOpen = packetIsOpen;
NTApp.wirePacket = packetWire;
NTApp.packetPanelHtml = packetPanelHtml;
NTApp.buildPacketHtml = packetBuildHtml;
NTApp.packetRange = packetValidateRange;
NTApp.packetRefLabel = packetRefLabel;
NTApp.printPacket = packetPrint;
if (typeof document !== "undefined") {
  if (document.body) packetWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", packetWire);
}
