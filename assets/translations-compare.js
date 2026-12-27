"use strict";
/* US-024 parallel translations PILOT (EPIC.md:60): the reader's default text
   is BSB; this file adds one freely redistributable second text — the King
   James Version (public domain) — for a handful of key verses only, shown
   under the BSB verse when the reader turns Compare KJV on. No other
   translation text ships in the repo, and no diff engine is involved: the
   two wordings sit together and the reader can see where they differ.
   Editor-marked differing phrases and a third text remain future work.

   - NTApp.PARALLEL_PILOT  "BOOK|chapter|verse" -> KJV text (standard KJV
     wording, public domain). Pilot scope is these verses only; a chapter
     with none of them shows nothing extra.
   - NTApp.compareKJVOn() / NTApp.setCompareKJV(on): SESSION-ONLY toggle.
     There is deliberately no persisted pref key: the flag lives in a
     closure variable, is never written to NTApp.S.ui, and resets on reload.
   - NTApp.parallelPilotText(book, ch, v): the KJV line for a ref, or ""
     when the verse is not in the pilot or does not exist (verseExists
     guard, so a stale key can never render under a missing verse).
   - NTApp.compareLineHtml(book, ch, v): guarded render branch used by
     views-read.js verseSpan — "" unless compare is on AND pilot data
     exists for that exact verse; otherwise a compact labelled line.

   Parent wiring still to do: add
   <script defer src="assets/translations-compare.js"></script>
   to index.html after views-read.js (views-read degrades gracefully,
   button inert, until then). */
window.NTApp = window.NTApp || {};
NTApp.PARALLEL_PILOT = {
  "JHN|1|1": "In the beginning was the Word, and the Word was with God, and the Word was God.",
  "JHN|3|16": "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.",
  "MAT|11|28": "Come unto me, all ye that labour and are heavy laden, and I will give you rest.",
  "ROM|8|28": "And we know that all things work together for good to them that love God, to them who are the called according to his purpose.",
  "PHP|4|13": "I can do all things through Christ which strengtheneth me.",
  "1CO|13|4": "Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up,"
};
var compareKJVOn = false;
function pilotKey(book, ch, v) { return book + "|" + ch + "|" + v; }
function pilotText(book, ch, v) {
  var t = NTApp.PARALLEL_PILOT[pilotKey(book, ch, v)];
  if (!t) return "";
  if (NTApp.verseExists && !NTApp.verseExists(book, ch, v)) return "";
  return t;
}
function pilotEsc(s) { return NTApp.esc ? NTApp.esc(s) : String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
NTApp.parallelPilotText = pilotText;
NTApp.setCompareKJV = function (on) { compareKJVOn = !!on; return compareKJVOn; };
NTApp.compareKJVOn = function () { return compareKJVOn; };
NTApp.compareLineHtml = function (book, ch, v) {
  if (!compareKJVOn) return "";
  var t = pilotText(book, ch, v);
  if (!t) return "";
  if (NTApp.brailleActive && NTApp.brailleActive() && NTApp.brailleText) t = NTApp.brailleText(t);
  return " <span class='vcompare muted' style='display:block;font-size:0.85em;border-left:3px solid currentColor;padding-left:8px;margin:4px 0' data-kjv-ref='" + pilotEsc(pilotKey(book, ch, v)) + "'><span class='vcompare-label'>KJV (public domain):</span> <span class='vcompare-text'>" + pilotEsc(t) + "</span></span>";
};
