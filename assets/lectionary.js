"use strict";
/* Sunday lectionary pilot (US-103, narrowed honestly for this NT-only reader):
   a curated 12-Sunday sample season following the Revised Common Lectionary
   pattern, carrying only its New Testament gospel and epistle readings. There
   are no Old Testament, psalm, daily-office, or collect readings here - the
   panel says so in those words. Each entry is
   {week, gospel:{book,ch,start,end}, epistle:{...}, theme} with both ranges
   inside a single chapter, and every endpoint is verseExists-valid in the
   bundled text (re-checked at render: an invalid ref falls back to plain
   text instead of a dead button).
   "This week" is deterministic, no server and no stored state: the week
   index is whole weeks since the epic epoch (2026-01-04, a Sunday) modulo 12,
   computed in UTC calendar days so the same local date always gives the same
   Sunday, across month and year boundaries alike. The panel is hooked into
   the Plans view by views-plans.js (minimal hook: lectionaryHtml +
   wireLectionary, each guarded so the view works if this file is absent).
   API: NTApp.LECTIONARY, NTApp.LECTIONARY_EPOCH,
        NTApp.lectionaryIndex(date?) -> 0..11,
        NTApp.lectionaryForDate(date?) -> the week's entry,
        NTApp.lectionaryHtml(), NTApp.wireLectionary(el).
   date may be a Date, a ms timestamp, or a "YYYY-MM-DD" string; omitted
   means today. */
window.NTApp = window.NTApp || {};
NTApp.LECTIONARY_EPOCH = "2026-01-04";
NTApp.LECTIONARY = [
  { week: 1, gospel: { book: "MAT", ch: 1, start: 18, end: 25 }, epistle: { book: "ROM", ch: 13, start: 11, end: 14 }, theme: "Hope: awake, salvation is near" },
  { week: 2, gospel: { book: "LUK", ch: 1, start: 68, end: 79 }, epistle: { book: "PHP", ch: 4, start: 4, end: 9 }, theme: "Peace: rejoice, do not be anxious" },
  { week: 3, gospel: { book: "JHN", ch: 1, start: 19, end: 28 }, epistle: { book: "1TH", ch: 5, start: 16, end: 24 }, theme: "Joy: a voice in the wilderness" },
  { week: 4, gospel: { book: "LUK", ch: 2, start: 8, end: 20 }, epistle: { book: "GAL", ch: 4, start: 4, end: 7 }, theme: "Love: God sent his Son" },
  { week: 5, gospel: { book: "MAT", ch: 2, start: 1, end: 12 }, epistle: { book: "EPH", ch: 3, start: 1, end: 12 }, theme: "Epiphany: light for the nations" },
  { week: 6, gospel: { book: "MRK", ch: 1, start: 4, end: 11 }, epistle: { book: "ROM", ch: 12, start: 1, end: 8 }, theme: "Baptism: renewed minds, one body" },
  { week: 7, gospel: { book: "MAT", ch: 5, start: 13, end: 20 }, epistle: { book: "1CO", ch: 2, start: 1, end: 12 }, theme: "Salt and light" },
  { week: 8, gospel: { book: "LUK", ch: 6, start: 17, end: 26 }, epistle: { book: "1CO", ch: 1, start: 18, end: 31 }, theme: "Blessing in hardship" },
  { week: 9, gospel: { book: "MRK", ch: 9, start: 2, end: 9 }, epistle: { book: "2CO", ch: 4, start: 3, end: 6 }, theme: "Transfiguration: glory revealed" },
  { week: 10, gospel: { book: "MAT", ch: 4, start: 1, end: 11 }, epistle: { book: "ROM", ch: 5, start: 12, end: 19 }, theme: "Temptation in the wilderness, grace abounding" },
  { week: 11, gospel: { book: "JHN", ch: 4, start: 43, end: 50 }, epistle: { book: "ROM", ch: 4, start: 13, end: 25 }, theme: "Faith: the official believed the word" },
  { week: 12, gospel: { book: "MAT", ch: 21, start: 1, end: 11 }, epistle: { book: "PHP", ch: 2, start: 5, end: 11 }, theme: "Hosanna: humility and praise" }
];
function lecParts(input) {
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    var sp = input.split("-"), out = { y: +sp[0], m: +sp[1], d: +sp[2] }, t = new Date(Date.UTC(out.y, out.m - 1, out.d));
    return (t.getUTCFullYear() === out.y && t.getUTCMonth() === out.m - 1 && t.getUTCDate() === out.d) ? out : null;
  }
  var dt = Object.prototype.toString.call(input) === "[object Date]" ? input : (typeof input === "number" && isFinite(input) ? new Date(input) : new Date());
  return isNaN(dt.getTime()) ? null : { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate() };
}
NTApp.lectionaryIndex = function (date) {
  var p = lecParts(date), e = lecParts(NTApp.LECTIONARY_EPOCH);
  if (!p || !e) return 0;
  var days = Math.round((Date.UTC(p.y, p.m - 1, p.d) - Date.UTC(e.y, e.m - 1, e.d)) / 86400000);
  var weeks = Math.floor(days / 7);
  return ((weeks % 12) + 12) % 12;
};
NTApp.lectionaryForDate = function (date) {
  return NTApp.LECTIONARY[NTApp.lectionaryIndex(date)] || NTApp.LECTIONARY[0];
};
function lecValid(r) {
  if (!r || !NTApp.bookById || !NTApp.bookById(r.book)) return false;
  if (r.ch < 1 || r.start < 1 || r.end < r.start) return false;
  if (NTApp.chapterCount && r.ch > NTApp.chapterCount(r.book)) return false;
  if (NTApp.verseExists) return !!NTApp.verseExists(r.book, r.ch, r.start) && !!NTApp.verseExists(r.book, r.ch, r.end);
  return true;
}
function lecLabel(r) {
  var name = NTApp.bookById && NTApp.bookById(r.book) ? NTApp.bookById(r.book).name : r.book;
  return name + " " + r.ch + ":" + r.start + (r.end > r.start ? "-" + r.end : "");
}
function lecChip(r) {
  var label = NTApp.esc(lecLabel(r));
  return lecValid(r) ? "<button type='button' class='chip' data-lectionary-open='" + r.book + "|" + r.ch + "|" + r.start + "'>" + label + "</button>" : label;
}
function lecRow(entry, current) {
  return "<div class='kv'><span><b>Week " + entry.week + " - " + NTApp.esc(entry.theme) + "</b>" + (current ? " <span class='muted'>(this week)</span>" : "") +
    "<br><span class='muted'>Gospel</span> " + lecChip(entry.gospel) + " <span class='muted'>Epistle</span> " + lecChip(entry.epistle) + "</span></div>";
}
NTApp.lectionaryHtml = function () {
  var cur = NTApp.lectionaryForDate();
  return "<div class='card' id='lectionaryCard'><h3>Sunday lectionary - this week</h3>" +
    "<p class='muted'>NT readings from the Revised Common Lectionary pattern; OT/pull-out readings not included in this NT reader. This is a 12-week sample season (a pilot), not the full three-year Lectionary, and there are no psalm, daily-office, or collect readings here.</p>" +
    lecRow(cur, true) +
    "<p class='muted'>The week shown follows the calendar and cycles every 12 weeks. Tap a reading to open its chapter at the passage.</p>" +
    "<details><summary>All 12 Sundays</summary>" + NTApp.LECTIONARY.map(function (e) { return lecRow(e, e === cur); }).join("") + "</details></div>";
};
NTApp.wireLectionary = function (el) {
  if (!el || !el.querySelectorAll) return;
  el.querySelectorAll("[data-lectionary-open]").forEach(function (b) {
    b.addEventListener("click", function () { var p = b.dataset.lectionaryOpen.split("|"); NTApp.openBook(p[0], +p[1], +p[2]); });
  });
};
