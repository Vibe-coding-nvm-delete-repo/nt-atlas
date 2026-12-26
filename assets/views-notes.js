"use strict";
window.NTApp = window.NTApp || {};
/* Verse-by-verse notes card for the current chapter (Gospels). Keyed by section start verse. */
NTApp.verseNotesCard = function () {
  var notes = NTApp.VERSE_NOTES;
  if (!notes) return "";
  var book = NTApp.state.book, ch = NTApp.state.ch;
  var rows = "";
  NTApp.sections(book, ch).forEach(function (s) {
    var note = notes[book + "|" + ch + "|" + s.start];
    if (!note) return;
    var range = s.start === s.end ? "v. " + s.start : "vv. " + s.start + "–" + s.end;
    rows += "<div class='vnote'><span class='vr'>" + range + "</span><p><b>" + NTApp.esc(s.title) + ".</b> " + NTApp.esc(note) + "</p></div>";
  });
  if (!rows) return "";
  return "<section class='card' aria-label='Verse by verse notes'><h3>Verse by verse</h3>" +
    "<p class='muted'>Plain-language notes for each passage in this chapter — written for this app and informed by Keener, Carson, France, Fee, Wright and others.</p>" +
    rows + "</section>";
};
