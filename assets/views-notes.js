"use strict";
window.NTApp = window.NTApp || {};
/* Verse notes (US-011) + contested readings (US-019): NTApp.verseNotesCard() emits one note block
   per Reader section (keyed "BOOK|chapter|startVerse", same keying as NTApp.VERSE_NOTES and
   NTApp.CONTESTED). NTApp.placeInlineNotes() then moves each block directly under its verse group
   in the chapter text, so context sits next to the text. Each note has its own show/hide button
   and the card toolbar has a show/hide-all button; toggling only flips `hidden`/'aria-expanded'
   in place (no re-render), so focus and scroll stay where they were. Contested sections also
   render a "Readings differ here" block with both NTApp.CONTESTED readings and no verdict.
   US-209: every note block ends with a per-note attribution naming the NT Atlas
   dataset (NTApp.DATA_PACK version and its bibliography id) and the BSB text. */
function noteRange(s) {
  return s.start === s.end ? "v. " + s.start : "vv. " + s.start + "–" + s.end;
}
function noteBodyId(book, ch, start) {
  return "vnote-body-" + book + "-" + ch + "-" + start;
}
function contestedBlock(c) {
  var h = "<div class='vnote-contested'><p><b>Readings differ here.</b></p>";
  if (c.a) h += "<p>" + NTApp.esc(c.a) + "</p>";
  if (c.b) h += "<p>" + NTApp.esc(c.b) + "</p>";
  h += "<p class='muted'>Teaching caution: present both readings with their texts first, and let the class weigh the evidence rather than settling it by assertion.</p>";
  return h + "</div>";
}
function difficultBlock(d) {
  return "<div class='vnote-difficult'><p><b>Hard passage: " + NTApp.esc(d.t) + ".</b></p>" +
    "<p>" + NTApp.esc(d.w) + "</p><p>" + NTApp.esc(d.h) + "</p></div>";
}
function nnB(t) { return NTApp.brailleActive && NTApp.brailleActive() && NTApp.brailleText ? NTApp.brailleText(t) : t; }
function noteSourceId(id) {
  var list = NTApp.BIBLIOGRAPHY || [];
  for (var i = 0; i < list.length; i++) {
    if (list[i] && list[i].id === id) return id;
  }
  return "";
}
NTApp.noteAttributionHtml = function () { return noteAttributionHtml(); };
function noteAttributionHtml() {
  var pack = NTApp.DATA_PACK || {};
  var version = pack.version ? " v" + NTApp.esc(pack.version) : "";
  var notesId = noteSourceId("NTA-2026");
  var textId = noteSourceId("BSB-2020");
  return "<p class='muted vnote-source'>Source: NT Atlas notes (dataset" + version +
    (notesId ? " [" + notesId + "]" : "") + ") · Text: BSB" + (textId ? " [" + textId + "]" : "") + "</p>";
}
function inlineNoteHtml(book, ch, s, note, contested, difficult, variant) {
  var bodyId = noteBodyId(book, ch, s.start);
  var label = "Note: " + noteRange(s) + (s.title ? " · " + s.title : "") + (contested ? " · Readings differ here" : "") + (difficult ? " · Hard passage" : "") + (variant ? " · Textual variant" : ""); label = nnB(label);
  var h = "<div class='vnote vnote-inline' data-note-start='" + s.start + "' data-note-end='" + s.end + "'>" +
    "<p><button type='button' class='chip vnote-toggle' data-note-toggle='" + s.start + "' aria-expanded='false' aria-controls='" +
    bodyId + "'>▸ " + NTApp.esc(label) + "</button></p><div class='vnote-body' id='" + bodyId + "' hidden>";
  if (note) h += "<p><span class='vr'>" + nnB(noteRange(s)) + "</span> " + (s.title ? "<b>" + NTApp.esc(nnB(s.title)) + ".</b> " : "") + NTApp.esc(nnB(note)) + "</p>";
  if (contested) h += contestedBlock(contested);
  if (difficult) h += difficultBlock(difficult);
  if (variant) h += variant;
  h += noteAttributionHtml();
  return h + "</div></div>";
}
function paulTimelineHtml(book) {
  var pauls = ["ROM", "1CO", "2CO", "GAL", "EPH", "PHP", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM"];
  if (pauls.indexOf(book) < 0 || !NTApp.chronologyHtml) return "";
  return "<details class='card no-print'><summary><b>Paul's life timeline - where this letter fits</b></summary>" + NTApp.chronologyHtml(book) + "</details>";
}
function allusionsDetailsHtml(book) {
  if (!NTApp.allusionsHtml) return "";
  var ah = NTApp.allusionsHtml(book);
  if (!ah) return "";
  var name = NTApp.bookById ? NTApp.bookById(book).name : book;
  return "<details class='card no-print'><summary><b>Allusions woven through " + NTApp.esc(name) + "</b></summary>" + ah + "</details>";
}
function ch1ExtrasHtml(book, hasChapterGenre) {
  var pre = "";
  if (NTApp.occasionHtml) pre += NTApp.occasionHtml(book);
  if (!hasChapterGenre && NTApp.genreGuideHtml && NTApp.GENRE_FOR_BOOK) pre += NTApp.genreGuideHtml(NTApp.GENRE_FOR_BOOK[book]);
  if (NTApp.outlineHtml) pre += NTApp.outlineHtml(book);
  if (NTApp.uniquesHtml) pre += NTApp.uniquesHtml(book);
  if (NTApp.itineraryHtml) pre += NTApp.itineraryHtml(book);
  pre += allusionsDetailsHtml(book);
  pre += paulTimelineHtml(book);
  if (NTApp.biblioHtml) pre += NTApp.biblioHtml(book);
  return pre;
}
function preExtrasHtml(book, ch) { var h = ""; if (NTApp.scaffoldHtml) h += NTApp.scaffoldHtml(book, ch); if (NTApp.excerptsHtml) h += NTApp.excerptsHtml(book, ch); return h; }
function chapterPreHtml(book, ch) {
  var pre = "";
  var gk = NTApp.GENRE_FOR_CHAPTER ? NTApp.GENRE_FOR_CHAPTER[book + "|" + ch] : null;
  if (ch === 1) pre += ch1ExtrasHtml(book, !!gk);
  if (gk && NTApp.genreGuideHtml) pre += NTApp.genreGuideHtml(gk);
  if (NTApp.bgCardsHtml) pre += NTApp.bgCardsHtml(book, ch);
  pre += preExtrasHtml(book, ch);
  if (NTApp.genealogyHtml && ((book === "MAT" && ch === 1) || (book === "LUK" && ch === 3))) pre += NTApp.genealogyHtml(book);
  return pre;
}
/* US-208: chapter-notes empty state. Guidance keeps the verse-by-verse
   attribution from the populated card; the action scrolls to the existing
   chapter-notes textarea (#chNoteText in views-read.js, wired below). */
function notesEmptyHtml() {
  var w = "No notes yet for this chapter: no verse-by-verse notes for this passage yet. Plain-language notes are written for this app and informed by Keener, Carson, France, Fee, Wright and others where a passage has one. Jot what stood out while it is fresh; notes save in this browser and travel in your backup file.";
  var act = "<p><button type='button' class='btn' data-notes-write>Write a note</button></p>";
  var head = "<section class='card' id='verseNotesCard' aria-label='Verse by verse notes'><h3>Verse by verse</h3>";
  if (typeof NTApp.emptyStateHtml === "function") {
    var st = NTApp.emptyStateHtml("notes", { why: w, actionHtml: act });
    if (st) return head + st + "</section>";
  }
  return head + "<p class='muted'>" + w + "</p>" + act + "</section>";
}
NTApp.verseNotesCard = function () {
  var notes = NTApp.VERSE_NOTES || {};
  var contestedAll = NTApp.CONTESTED || {};
  var difficultAll = NTApp.DIFFICULT || {};
  var book = NTApp.state.book, ch = NTApp.state.ch;
  var rows = "", ids = [];
  NTApp.sections(book, ch).forEach(function (s) {
    var key = book + "|" + ch + "|" + s.start;
    var note = notes[key], contested = contestedAll[key], difficult = difficultAll[key];
    var variant = NTApp.variantHtml ? NTApp.variantHtml(book, ch, s.start) : "";
    if (!note && !contested && !difficult && !variant) return;
    rows += inlineNoteHtml(book, ch, s, note, contested, difficult, variant);
    ids.push(noteBodyId(book, ch, s.start));
  });
  var pre = chapterPreHtml(book, ch);
  if (!rows) return pre + notesEmptyHtml();
  return pre + "<section class='card' id='verseNotesCard' aria-label='Verse by verse notes'><h3>Verse by verse</h3>" +
    "<p class='muted'>Plain-language notes sit under each passage below — written for this app and informed by Keener, Carson, France, Fee, Wright and others. Use a note button, or the button here, to show or hide them.</p>" +
    "<p><button type='button' class='btn' id='notesToggleBtn' aria-expanded='false' aria-controls='" + ids.join(" ") + "'>Show all notes</button></p>" +
    rows + "</section>";
};
function noteAnchorPara(textEl, endV) {
  var sp = textEl.querySelector(".v[data-v='" + endV + "']");
  return sp ? sp.closest("p") : null;
}
NTApp.placeInlineNotes = function () {
  var card = document.getElementById("verseNotesCard");
  var text = document.getElementById("chapterText");
  if (!card || !text) return;
  card.querySelectorAll("[data-note-start]").forEach(function (el) {
    var p = noteAnchorPara(text, el.dataset.noteEnd);
    if (p && p.parentNode) p.parentNode.insertBefore(el, p.nextSibling);
  });
};
function setNoteOpen(btn, open) {
  var id = btn.getAttribute("aria-controls");
  var body = id ? document.getElementById(id) : null;
  btn.setAttribute("aria-expanded", open ? "true" : "false");
  btn.textContent = (open ? "▾ " : "▸ ") + (btn.dataset.label || "");
  if (body) body.hidden = !open;
}
function syncMasterBtn() {
  var master = document.getElementById("notesToggleBtn");
  var btns = document.querySelectorAll("[data-note-toggle]");
  if (!master) return;
  var allOpen = btns.length > 0 && Array.prototype.every.call(btns, function (b) { return b.getAttribute("aria-expanded") === "true"; });
  master.setAttribute("aria-expanded", allOpen ? "true" : "false");
  master.textContent = allOpen ? "Hide all notes" : "Show all notes";
}
function toggleAllNotes(master) {
  var open = master.getAttribute("aria-expanded") !== "true";
  document.querySelectorAll("[data-note-toggle]").forEach(function (b) { setNoteOpen(b, open); });
  master.setAttribute("aria-expanded", open ? "true" : "false");
  master.textContent = open ? "Hide all notes" : "Show all notes";
}
NTApp.wireInlineNotes = function (root) {
  var scope = root || document;
  scope.querySelectorAll("[data-note-toggle]").forEach(function (b) {
    if (b.dataset.wired) return; b.dataset.wired = "1";
    b.dataset.label = b.textContent.replace(/^[▸▾]\s+/, "");
    b.addEventListener("click", function () {
      setNoteOpen(b, b.getAttribute("aria-expanded") !== "true");
      syncMasterBtn();
    });
  });
  var master = scope.querySelector("#notesToggleBtn");
  if (master) master.addEventListener("click", function () { toggleAllNotes(master); });
  scope.querySelectorAll("[data-notes-write]").forEach(function (b) {
    if (b.dataset.wired) return; b.dataset.wired = "1";
    b.addEventListener("click", function () {
      var t = scope.querySelector("#chNoteText") || (typeof document !== "undefined" ? document.getElementById("chNoteText") : null);
      if (!t) return;
      if (t.scrollIntoView) t.scrollIntoView({ block: "center" });
      if (t.focus) t.focus({ preventScroll: true });
    });
  });
};
/* The wrapper returns the original render's result and, when that result is a promise (meta.js's lazy book load still in flight), defers the inline-note placement until it settles fulfilled, so notes land on the freshly rendered DOM rather than the stale one. The synchronous path is unchanged: render, place notes, return the same result. Namespaced on NTApp so no global wrapper name exists to collide with meta.js. */
NTApp._wrapNotesRenderRead = function () {
  if (!NTApp.renderRead || NTApp._notesWrapped) return;
  NTApp._notesWrapped = true;
  var origRenderRead = NTApp.renderRead;
  NTApp.renderRead = function () {
    var r = origRenderRead.apply(this, arguments);
    var after = function (v) {
      NTApp.placeInlineNotes();
      NTApp.wireInlineNotes(document.getElementById("view-read"));
      NTApp.wireOpenChips(document.getElementById("view-read"));
      return v;
    };
    if (r && typeof r.then === "function") return r.then(after);
    return after(r);
  };
};
/* views-read.js loads before this file, so renderRead already exists; the listener covers a
   changed script order without a poll. Wrapping (instead of a re-render on toggle) is what keeps
   focus and scroll untouched while notes move inline under their verse group. */
NTApp._wrapNotesRenderRead();
if (!NTApp._notesWrapped && typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("DOMContentLoaded", NTApp._wrapNotesRenderRead);
}
