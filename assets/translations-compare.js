"use strict";
/* US-024 parallel translations PILOT (EPIC.md:60): the reader's default text
   is BSB; this file adds one freely redistributable second text — the King
   James Version (public domain) — for a handful of key verses only, shown
   under the BSB verse when the reader turns Compare KJV on. No other
   translation text ships in the repo, and no diff engine is involved: the
   two wordings sit together and the reader can see where they differ.

   Editor-marked differing phrases (this slice): NTApp.COMPARE_DIFFS is a
   small hand-authored table for the pilot verses only. Each entry quotes
   short phrases verbatim from the bundled texts themselves (BSB in
   nt-data.js; KJV pilot below) as {bsbText, kjvText, kind} with kind
   "archaic" or "wording" (no pilot verse differs by numbering, so no
   "numbering" entry is claimed). A phrase is wrapped in <mark> only when
   found verbatim in its own text, with a title naming the counterpart
   phrase; an entry whose phrase is absent marks nothing. JHN|1|1 has no
   entry because the BSB and KJV wording there is identical, so that verse
   renders clean with no marks. All other verses have no entries either and
   would render no compare line at all (pilot scope is the verses below).

   Licence badges: NTApp.COMPARE_LICENCES + compareLicenceHtml() put a
   per-text badge line at the top of every compare row — BSB "free to
   copy/share as bundled [BSB-2020]" (bibliography.js BSB-2020 wording)
   and KJV "public domain [KJV-1611]" (bibliography.js KJV-1611 wording).

   Third text: checked, none bundled. nt-data.js is BSB only, the
   bibliography lists only BSB and this KJV pilot, and translation-links.js
   (US-023) is outbound ESV/NRSVue links with no text. The pilot is
   therefore honestly 2 texts only, stated on screen in the badge line; a
   third text needs its own bundled, freely redistributable text first.

   - NTApp.PARALLEL_PILOT  "BOOK|chapter|verse" -> KJV text (standard KJV
     wording, public domain). Pilot scope is these verses only; a chapter
     with none of them shows nothing extra.
   - NTApp.COMPARE_DIFFS  "BOOK|chapter|verse" -> [{bsbText, kjvText, kind}]
     editor-marked differing phrases for pilot verses only (see above).
   - NTApp.compareKJVOn() / NTApp.setCompareKJV(on): SESSION-ONLY toggle.
     There is deliberately no persisted pref key: the flag lives in a
     closure variable, is never written to NTApp.S.ui, and resets on reload.
   - NTApp.parallelPilotText(book, ch, v): the KJV line for a ref, or ""
     when the verse is not in the pilot or does not exist (verseExists
     guard, so a stale key can never render under a missing verse).
   - NTApp.compareLineHtml(book, ch, v): guarded render branch used by
     views-read.js verseSpan — "" unless compare is on AND pilot data
     exists for that exact verse; otherwise licence badges plus the marked
     BSB and KJV rows for that verse.
   - NTApp.compareBsbHtml(book, ch, v): marked BSB html for a pilot verse
     (same toggle/guards), for any caller that wants the marks on the BSB
     line itself; "" when compare is off or the verse is not in the pilot.
   - NTApp.compareDiffHtml(text, book, ch, v, side): mark editor phrases
     of side "bsb"/"kjv" inside arbitrary text for that ref; text with no
     matching phrase comes back escaped with no <mark>.

   Wiring is in place: index.html loads this file and views-read.js
   verseSpan calls compareLineHtml when present (it degrades gracefully,
   button inert, if this file is absent). */
window.NTApp = window.NTApp || {};
NTApp.PARALLEL_PILOT = {
  "JHN|1|1": "In the beginning was the Word, and the Word was with God, and the Word was God.",
  "JHN|3|16": "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.",
  "MAT|11|28": "Come unto me, all ye that labour and are heavy laden, and I will give you rest.",
  "ROM|8|28": "And we know that all things work together for good to them that love God, to them who are the called according to his purpose.",
  "PHP|4|13": "I can do all things through Christ which strengtheneth me.",
  "1CO|13|4": "Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up,"
};
/* Hand-authored, pilot verses only. Phrases are quoted verbatim from the
   bundled BSB (nt-data.js) and KJV pilot texts above; verify by search
   before adding an entry. JHN|1|1 is absent on purpose: identical wording. */
NTApp.COMPARE_DIFFS = {
  "JHN|3|16": [
    { bsbText: "His one and only Son", kjvText: "his only begotten Son", kind: "wording" },
    { bsbText: "everyone who believes in Him", kjvText: "whosoever believeth in him", kind: "archaic" },
    { bsbText: "eternal life", kjvText: "everlasting life", kind: "wording" }
  ],
  "MAT|11|28": [
    { bsbText: "all you who are weary and burdened", kjvText: "all ye that labour and are heavy laden", kind: "archaic" }
  ],
  "ROM|8|28": [
    { bsbText: "God works all things together for the good of those who love Him", kjvText: "all things work together for good to them that love God", kind: "wording" }
  ],
  "PHP|4|13": [
    { bsbText: "who gives me strength", kjvText: "which strengtheneth me", kind: "archaic" }
  ],
  "1CO|13|4": [
    { bsbText: "Love is patient", kjvText: "Charity suffereth long", kind: "wording" },
    { bsbText: "it does not boast", kjvText: "vaunteth not itself", kind: "archaic" },
    { bsbText: "is not proud", kjvText: "is not puffed up", kind: "wording" }
  ]
};
NTApp.COMPARE_LICENCES = {
  BSB: "BSB: free to copy/share as bundled [BSB-2020]",
  KJV: "KJV: public domain [KJV-1611]"
};
var compareKJVOn = false;
function pilotKey(book, ch, v) { return book + "|" + ch + "|" + v; }
function pilotText(book, ch, v) {
  var t = NTApp.PARALLEL_PILOT[pilotKey(book, ch, v)];
  if (!t) return "";
  if (NTApp.verseExists && !NTApp.verseExists(book, ch, v)) return "";
  return t;
}
function bsbPilotText(book, ch, v) {
  if (NTApp.verseText) {
    try { return String(NTApp.verseText(book, ch, v) || ""); } catch (e) { return ""; }
  }
  var b = NTApp.NT && NTApp.NT[book], c = b && b.chapters && b.chapters[ch];
  return c ? String(c[v] || "") : "";
}
function pilotEsc(s) { return NTApp.esc ? NTApp.esc(s) : String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function pilotEscAttr(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function diffTitle(e) {
  return "Editor-marked differing phrase (" + (e.kind || "wording") + "): BSB \"" +
    e.bsbText + "\" vs KJV \"" + e.kjvText + "\"";
}
function compareMarkedHtml(text, book, ch, v, side) {
  var entries = NTApp.COMPARE_DIFFS[pilotKey(book, ch, v)] || [];
  var segs = [{ t: String(text == null ? "" : text), mark: null }];
  entries.forEach(function (e) {
    var phrase = side === "kjv" ? e.kjvText : e.bsbText;
    if (!phrase) return;
    var next = [];
    segs.forEach(function (seg) {
      if (seg.mark || seg.t.indexOf(phrase) === -1) { next.push(seg); return; }
      seg.t.split(phrase).forEach(function (part, i) {
        if (i) next.push({ t: phrase, mark: e });
        if (part) next.push({ t: part, mark: null });
      });
    });
    segs = next;
  });
  return segs.map(function (seg) {
    if (!seg.mark) return pilotEsc(seg.t);
    return "<mark class='vcompare-mark' data-diff-kind='" + pilotEscAttr(seg.mark.kind || "wording") +
      "' title=\"" + pilotEscAttr(diffTitle(seg.mark)) + "\">" + pilotEsc(seg.t) + "</mark>";
  }).join("");
}
function compareLicenceHtml() {
  return "<span class='vcompare-licences' style='display:block'>" +
    "<span class='badge vcompare-badge'>" + pilotEsc(NTApp.COMPARE_LICENCES.BSB) + "</span> " +
    "<span class='badge vcompare-badge'>" + pilotEsc(NTApp.COMPARE_LICENCES.KJV) + "</span> " +
    "<span class='vcompare-scope'>Compare pilot: 2 texts only (BSB + KJV); no third bundled text.</span></span>";
}
NTApp.parallelPilotText = pilotText;
NTApp.setCompareKJV = function (on) { compareKJVOn = !!on; return compareKJVOn; };
NTApp.compareKJVOn = function () { return compareKJVOn; };
NTApp.compareLicenceHtml = compareLicenceHtml;
NTApp.compareDiffHtml = function (text, book, ch, v, side) {
  return compareMarkedHtml(text, book, ch, v, side === "kjv" ? "kjv" : "bsb");
};
NTApp.compareBsbHtml = function (book, ch, v) {
  if (!compareKJVOn || !pilotText(book, ch, v)) return "";
  var t = bsbPilotText(book, ch, v);
  if (!t) return "";
  if (NTApp.brailleActive && NTApp.brailleActive() && NTApp.brailleText) t = NTApp.brailleText(t);
  return compareMarkedHtml(t, book, ch, v, "bsb");
};
NTApp.compareLineHtml = function (book, ch, v) {
  if (!compareKJVOn) return "";
  var t = pilotText(book, ch, v);
  if (!t) return "";
  var braille = !!(NTApp.brailleActive && NTApp.brailleActive() && NTApp.brailleText);
  if (braille) t = NTApp.brailleText(t);
  var bsb = bsbPilotText(book, ch, v);
  if (braille && bsb) bsb = NTApp.brailleText(bsb);
  var h = " <span class='vcompare muted' style='display:block;font-size:0.85em;border-left:3px solid currentColor;padding-left:8px;margin:4px 0' data-kjv-ref='" + pilotEsc(pilotKey(book, ch, v)) + "'>" + compareLicenceHtml() + " <span class='muted'>Highlighted = wording differs between the texts.</span>";
  /* BSB repeat row removed: the main verse line carries the marked BSB text (verseSpan via compareBsbHtml). */
  h += "<span class='vcompare-kjv' style='display:block'><span class='vcompare-label'>KJV:</span> <span class='vcompare-text'>" + compareMarkedHtml(t, book, ch, v, "kjv") + "</span></span></span>";
  return h;
};
NTApp._translationsCompareHelpers = {
  pilotKey: pilotKey,
  compareMarkedHtml: compareMarkedHtml,
  bsbPilotText: bsbPilotText
};
