"use strict";
/* Decorative inline SVG illustrations (geometric, minimal). Classes: .a = accent fill, .s = soft fill, .l = line stroke.
   US-208 slice (this file only): per-state empty artwork + why/action metadata
   (NTApp.emptyArt / NTApp.emptyState / NTApp.emptyStateHtml, keys search,
   favourites, bookmarks, notes, due, plan, quizComplete), each a unique
   aria-hidden SVG. REMAINDER (parent hook, not done here): call emptyStateHtml
   from the views that own those states so each keeps its existing text/action
   (views-search initial/no-results, views-memorize no-cards + due (replaces
   dove), views-bookmarks bmEmptyHtml, the notes/journal empty, views-plans
   no-plan/overview-today, chapter-quiz all-answered), and verify in the
   browser suite once one exists (US-192); TEMP probe only until then. */
window.NTApp = window.NTApp || {};
function illoWrap(body, viewBox) {
  return '<svg class="illo" viewBox="' + viewBox + '" fill="none" aria-hidden="true" focusable="false">' + body + "</svg>";
}
/* US-208: one unique aria-hidden SVG per listed empty state, plus the why
   text and the first working action each view should offer. Caller-supplied
   why/actionHtml in emptyStateHtml lets each view retain its existing copy
   and buttons verbatim; the action itself stays the caller's (working)
   control, never a dead button invented here. */
var EMPTY_ART = {
  search: '<circle class="l" cx="52" cy="52" r="26"/>' +
    '<path class="l" d="M70 70l22 22"/>' +
    '<path class="l" d="M38 46h28M38 58h20"/>' +
    '<path class="a" d="M82 24l2.5 5 5 2.5-5 2.5L82 39l-2.5-5-5-2.5 5-2.5z"/>',
  favourites: '<path class="l" d="M60 18l12 26 28 3-20 20 5 28-25-14-25 14 5-28L20 47l28-3z"/>' +
    '<circle class="s" cx="96" cy="88" r="14"/>' +
    '<path class="a" d="M90 88l4 4 8-8"/>',
  bookmarks: '<path class="l" d="M38 16h44v88l-22-16-22 16z"/>' +
    '<path class="l" d="M48 32h24M48 46h24"/>' +
    '<path class="a" d="M60 58l2.5 5 5 2.5-5 2.5L60 73l-2.5-5-5-2.5 5-2.5z"/>',
  notes: '<rect class="l" x="30" y="20" width="60" height="80" rx="4"/>' +
    '<path class="l" d="M42 38h36M42 52h36M42 66h22"/>' +
    '<path class="a" d="M78 84l10-10 6 6-10 10h-8z"/>',
  due: '<rect class="s" x="24" y="36" width="58" height="44" rx="4"/>' +
    '<rect class="l" x="38" y="24" width="58" height="44" rx="4"/>' +
    '<path class="a" d="M54 48l7 7 14-14"/>' +
    '<path class="l" d="M48 60h18"/>',
  plan: '<path class="l" d="M16 92c20-4 24-28 44-32 16-3 24 6 40 4"/>' +
    '<circle class="a" cx="16" cy="92" r="5"/>' +
    '<circle class="l" cx="60" cy="60" r="5"/>' +
    '<circle class="l" cx="100" cy="64" r="5"/>' +
    '<path class="a" d="M100 64V34h16l-5 6 5 6h-16z"/>',
  quizComplete: '<circle class="l" cx="60" cy="52" r="26"/>' +
    '<path class="a" d="M48 52l8 8 18-18"/>' +
    '<path class="s" d="M44 70l-8 30 16-10 8 14V74zM76 70l8 30-16-10-8 14V74z"/>'
};
var EMPTY_META = {
  search: { label: "Search", why: "No results yet: nothing has been searched, or no verse matched those words. Try a word like kingdom, or a reference like Romans 8:28.", actionLabel: "Try a word or a reference" },
  favourites: { label: "Favourites", why: "No starred verses yet: star a verse while reading and it will be saved here and added to Memorize.", actionLabel: "Star a verse while reading" },
  bookmarks: { label: "Bookmarks", why: "No bookmarks yet: open a passage in Read and tap Bookmark on the verse you want to return to, and it will be saved here.", actionLabel: "Open a passage in Read" },
  notes: { label: "Notes", why: "No notes yet: write a note under a passage while reading and it will be saved here.", actionLabel: "Write a note while reading" },
  due: { label: "Due cards", why: "Nothing is due right now: every card has been reviewed, so the next one will appear here when it is due.", actionLabel: "Review weakest anyway" },
  plan: { label: "Reading plan", why: "No plan started yet: pick a plan and its first day will appear here.", actionLabel: "Pick a plan" },
  quizComplete: { label: "Quiz complete", why: "Quiz complete: every question on this chapter has been answered. Reread the passage to check yourself.", actionLabel: "Reread the chapter" }
};
var EMPTY_ALIAS = { stars: "favourites", favourite: "favourites", favorites: "favourites", favorite: "favourites", dueCards: "due", "due-cards": "due", quiz: "quizComplete", "quiz-complete": "quizComplete" };
function emptyKey(key) {
  var k = String(key || "").replace(/^empty-/, "");
  return EMPTY_ALIAS[k] || k;
}
NTApp.emptyArt = function (key) {
  var k = emptyKey(key);
  if (!EMPTY_ART[k]) return "";
  return '<svg class="illo empty-illo" viewBox="0 0 120 120" fill="none" aria-hidden="true" focusable="false" data-empty-state="' + k + '">' + EMPTY_ART[k] + "</svg>";
};
NTApp.emptyState = function (key) {
  var k = emptyKey(key);
  if (!EMPTY_META[k]) return null;
  return { key: k, label: EMPTY_META[k].label, why: EMPTY_META[k].why, actionLabel: EMPTY_META[k].actionLabel, art: NTApp.emptyArt(k) };
};
NTApp.emptyStateHtml = function (key, opts) {
  var m = NTApp.emptyState(key);
  if (!m) return "";
  opts = opts || {};
  var why = (typeof opts.why === "string" && opts.why) ? opts.why : m.why;
  if (NTApp.esc) why = NTApp.esc(why);
  var action = (typeof opts.actionHtml === "string") ? opts.actionHtml : "";
  return "<div class='empty-state' data-empty-state='" + m.key + "'><div style='max-width:130px;margin:0 auto'>" + m.art + "</div><p class='muted'>" + why + "</p>" + action + "</div>";
};
NTApp.illo = function (name) {
  if (EMPTY_ART[emptyKey(name)]) return NTApp.emptyArt(name);
  if (name === "hero") return illoWrap(
    '<path class="l" d="M16 168h208"/>' +
    '<path class="s" d="M78 168a42 42 0 0 1 84 0z"/>' +
    '<path class="l" d="M78 168a42 42 0 0 1 84 0"/>' +
    '<path class="a" d="M120 96l3.2 7.3L131 106l-7.3 3.2L120 117l-3.2-7.8L109 106l7.8-2.7z"/>' +
    '<path class="l" d="M44 168c14-10 28-10 42 0v24c-14-10-28-10-42 0z"/>' +
    '<path class="l" d="M196 168c-14-10-28-10-42 0v24c14-10 28-10 42 0z"/>' +
    '<path class="l" d="M86 168v24M154 168v24"/>',
    "0 0 240 210");
  if (name === "dove") return illoWrap(
    '<circle class="s" cx="60" cy="60" r="34"/>' +
    '<path class="a" d="M30 66c10-14 24-22 38-20 6-8 16-12 24-10-4 3-5 7-4 11 8 2 13 9 12 18-1 12-12 20-26 21-18 1-36-6-44-20z"/>' +
    '<path class="l" d="M84 84c-6 10-16 16-28 18"/>' +
    '<path class="l" d="M52 92c8 2 16 1 24-3"/>' +
    '<circle cx="82" cy="58" r="2.5" fill="var(--card)"/>',
    "0 0 120 120");
  if (name === "lampstand") return illoWrap(
    '<path class="l" d="M20 96h200"/>' +
    '<path class="l" d="M30 96c0-26 14-40 30-44M210 96c0-26-14-40-30-44M90 96V58M150 96V58M60 96V74M180 96V74M120 96V50"/>' +
    '<circle class="a" cx="30" cy="46" r="5"/><circle class="a" cx="60" cy="38" r="5"/>' +
    '<circle class="a" cx="90" cy="50" r="5"/><circle class="a" cx="120" cy="42" r="5"/>' +
    '<circle class="a" cx="150" cy="50" r="5"/><circle class="a" cx="180" cy="38" r="5"/>' +
    '<circle class="a" cx="210" cy="46" r="5"/>' +
    '<path class="l" d="M98 96h44l6 14H92z"/>',
    "0 0 240 120");
  if (name === "scroll") return illoWrap(
    '<circle class="s" cx="60" cy="60" r="36"/>' +
    '<rect class="l" x="34" y="34" width="52" height="52" rx="4"/>' +
    '<path class="l" d="M34 44h-8M34 76h-8M86 44h8M86 76h8"/>' +
    '<path class="a" d="M48 52h24M48 62h24M48 72h16"/>',
    "0 0 120 120");
  return NTApp.illo("scroll");
};
/* US-185 pilot: chapter-head illustrations for John only (21 chapters).
   Each scene is a small original geometric motif in the same stroke style
   as hero/dove above (classes .a/.s/.l), at most 8 SVG elements. Books
   other than JHN, and chapters outside 1-21, return "" so the Reader shows
   no art rather than borrowed art. Alt text lives in NTApp.ILLO_ALT under
   keys JHN1..JHN21. views-overview.js replaces ILLO_ALT wholesale after
   this file loads, so chapterHeadArt re-merges the John entries on each
   call (chapterHeadMergeAlt) and wraps the SVG with role="img". */
var JOHN_HEAD_ART = {
  1: '<path class="l" d="M16 100h208"/>' +
    '<path class="l" d="M36 18l7 9M58 12v11M80 18l-7 9"/>' +
    '<path class="a" d="M58 30l3.4 7.6L69 41l-7.6 3.4L58 52l-3.4-7.6L47 41l7.6-3.4z"/>' +
    '<path class="s" d="M120 88c0-12 12-20 28-20s28 8 28 20-12 12-28 12-28 0-28-12z"/>' +
    '<path class="l" d="M174 78c7-3 13 2 12 9-1 6-7 9-12 7M186 82l6 4M134 99v-9M162 99v-9"/>' +
    '<path class="l" d="M204 100V26M204 26h30l-9 11 9 11h-30"/>',
  2: '<path class="l" d="M16 100h208"/>' +
    '<path class="l" d="M40 100V78c0-5 3-8 8-8s8 3 8 8v22zM68 100V74c0-5 3-8 8-8s8 3 8 8v26zM96 100V78c0-5 3-8 8-8s8 3 8 8v22z"/>' +
    '<path class="a" d="M150 62h36c0 12-7 20-18 20s-18-8-18-20z"/>' +
    '<path class="l" d="M168 82v12M156 100h24"/>' +
    '<path class="l" d="M124 44c18 4 30 10 40 16"/>' +
    '<path class="a" d="M140 58l3 6-3 4-3-4zM154 68l3 6-3 4-3-4z"/>',
  3: '<path class="s" d="M16 100C70 76 170 76 224 100z"/>' +
    '<path class="a" d="M176 18a22 22 0 1 0 14 38 17 17 0 1 1-14-38z"/>' +
    '<path class="a" d="M48 22l2.5 5L56 29l-5.5 2L48 36l-2.5-5L40 29l5.5-2zM96 14l2.5 5 5.5 2-5.5 2L96 28l-2.5-5L88 21l5.5-2z"/>' +
    '<path class="l" d="M28 62h52c10 0 16-6 14-13-2-6-10-8-15-4M120 78h64c10 0 15-6 13-12-2-6-9-7-13-3M52 84h38"/>',
  4: '<path class="l" d="M16 100h208"/>' +
    '<path class="l" d="M72 100V32M168 100V32M64 32h112"/>' +
    '<path class="l" d="M78 70h84M84 70v30h72V70M84 70c10-8 62-8 72 0-10 8-62 8-72 0"/>' +
    '<path class="l" d="M120 34v28M108 44h24l-4 18h-16z"/>' +
    '<circle class="a" cx="192" cy="20" r="9"/>' +
    '<path class="s" d="M54 100v-14c0-4 3-6 7-6s7 2 7 6v14z"/>',
  5: '<path class="l" d="M16 100h208"/>' +
    '<path class="l" d="M48 100V36M76 100V36M164 100V36M192 100V36M36 36h168"/>' +
    '<path class="l" d="M88 100v-12h64v12M100 88v-10h40v10"/>' +
    '<path class="l" d="M70 84c8-6 18-6 26 0M146 84c8-6 18-6 26 0M104 68c8-6 24-6 32 0"/>' +
    '<path class="a" d="M120 44l6 10c0 5-3 8-6 8s-6-3-6-8z"/>',
  6: '<path class="l" d="M16 98c14-12 28-12 42 0s28 10 42 0 28-12 42 0 28 12 42 0 28-10 40-2"/>' +
    '<path class="l" d="M80 66h80M88 66l10 20h44l10-20"/>' +
    '<path class="l" d="M120 66V28M120 30l26 26h-26"/>' +
    '<path class="s" d="M52 52c0-7 8-11 16-11s16 4 16 11-8 9-16 9-16-2-16-9zM92 44c0-7 8-11 16-11s16 4 16 11-8 9-16 9-16-2-16-9z"/>' +
    '<path class="a" d="M164 52c10-8 22-8 30 0l12 8-12 8c-8 8-20 8-30 0-4-5-4-11 0-16z"/>',
  7: '<path class="l" d="M16 100h208"/>' +
    '<path class="l" d="M76 100V56l44-26 44 26v44M120 30v70M96 100l24-34 24 34"/>' +
    '<path class="l" d="M120 30c-14-14-30-20-46-18M120 30c14-14 30-20 46-18M120 30c-4-16-2-28 4-38"/>' +
    '<path class="l" d="M16 110c14-8 28-8 42 0s28 8 42 0 28-8 42 0 28 8 42 0 24-6 40-2"/>' +
    '<path class="a" d="M56 44l4 7c0 3-2 5-4 5s-4-2-4-5zM184 44l4 7c0 3-2 5-4 5s-4-2-4-5z"/>',
  8: '<path class="l" d="M16 100h208"/>' +
    '<circle class="s" cx="120" cy="46" r="30"/>' +
    '<path class="l" d="M104 100h32M120 100V48M98 48l22-20 22 20z"/>' +
    '<path class="a" d="M120 28c5 7 7 10 5 15-2 4-8 4-10 0-2-5 0-8 5-15z"/>' +
    '<path class="l" d="M120 18v-8M86 30l-8-8M154 30l8-8"/>',
  9: '<path class="l" d="M52 60c18-24 46-36 68-36s50 12 68 36c-18 24-46 36-68 36s-50-12-68-36z"/>' +
    '<circle class="a" cx="120" cy="60" r="16"/>' +
    '<circle cx="120" cy="60" r="6" fill="var(--card)"/>' +
    '<path class="l" d="M84 18l6 10M120 10v12M156 18l-6 10"/>' +
    '<path class="a" d="M196 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
  10: '<path class="l" d="M16 100h208"/>' +
    '<path class="s" d="M56 78c0-14 14-24 32-24s32 10 32 24-14 18-32 18-32-4-32-18z"/>' +
    '<path class="l" d="M118 64c8-5 17-1 17 7-1 7-9 10-15 6M72 96v-10M102 96v-10"/>' +
    '<path class="l" d="M168 100V34c0-10 8-16 16-14 7 2 10 9 6 14"/>' +
    '<path class="l" d="M196 100V52M220 100V52M192 64h32M192 84h32"/>',
  11: '<path class="s" d="M24 100c10-40 44-64 96-64s86 24 96 64z"/>' +
    '<path class="l" d="M96 100V66c0-14 10-24 24-24s24 10 24 24v34"/>' +
    '<path class="a" d="M108 100V72c0-9 5-16 12-16s12 7 12 16v28z"/>' +
    '<circle class="l" cx="168" cy="92" r="10"/>' +
    '<path class="a" d="M120 12v10M92 18l6 9M148 18l-6 9"/>',
  12: '<path class="l" d="M16 100h208"/>' +
    '<path class="l" d="M100 100V84c0-6 4-10 4-16 0-9 7-14 16-14s16 5 16 14c0 6 4 10 4 16v16zM110 54h20"/>' +
    '<path class="l" d="M126 40c4 8 4 12 2 18"/>' +
    '<path class="a" d="M124 62l4 7c0 3-2 5-4 5s-4-2-4-5z"/>' +
    '<path class="l" d="M176 100c0-24 8-42 26-54M202 46c-10-8-22-12-34-12M202 46c2-12 8-22 18-28M202 46c12-6 24-6 34-2"/>',
  13: '<path class="l" d="M16 100h208"/>' +
    '<path class="l" d="M72 62h96c0 20-14 34-48 34s-48-14-48-34z"/>' +
    '<path class="s" d="M84 62c10-10 62-10 72 0-10 6-62 6-72 0z"/>' +
    '<path class="l" d="M156 62v26c8 0 14-4 16-10M156 88h16"/>' +
    '<path class="a" d="M108 30l5 9c0 4-2 6-5 6s-5-2-5-6zM132 30l5 9c0 4-2 6-5 6s-5-2-5-6z"/>' +
    '<path class="l" d="M92 96l-6 8M148 96l6 8"/>',
  14: '<path class="l" d="M16 100h208"/>' +
    '<path class="l" d="M104 100l12-44M136 100l-12-44M108 78h24M112 64h16"/>' +
    '<path class="s" d="M88 66V42l32-20 32 20v24z"/>' +
    '<path class="a" d="M112 66V52h16v14z"/>' +
    '<circle class="a" cx="196" cy="26" r="10"/>',
  15: '<path class="l" d="M16 100h208"/>' +
    '<path class="l" d="M36 100c10-28 26-44 52-52 30-9 62-4 92 10M60 84c-6-14-18-24-32-28M108 52c2-14 10-24 24-30"/>' +
    '<path class="a" d="M120 62m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0zM106 76m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0zM134 76m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0zM120 90m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0z"/>' +
    '<path class="l" d="M84 40c-10-2-18 2-22 10 8 4 18 2 24-4zM150 34c8-8 18-10 26-6-3 9-12 14-22 12z"/>' +
    '<path class="l" d="M176 40c10 0 16 6 14 14-2 7-10 10-16 6"/>',
  16: '<path class="s" d="M16 100c40-22 80-26 120-12 34 12 64 10 88-4v16H16z"/>' +
    '<path class="a" d="M96 88a24 24 0 0 1 48 0z"/>' +
    '<path class="l" d="M120 44V30M88 52l-10-10M152 52l10-10"/>' +
    '<path class="l" d="M168 22c16 2 28 10 34 24M186 30c-2-8 0-14 6-18M196 38c6-6 14-8 20-6M190 36c-6-6-8-14-6-22"/>',
  17: '<path class="l" d="M40 108h160"/>' +
    '<circle class="s" cx="120" cy="70" r="36"/>' +
    '<path class="l" d="M78 100c-4-30 6-52 28-66M162 100c4-30-6-52-28-66M104 88c2-16 8-28 16-36M136 88c-2-16-8-28-16-36M70 100h28M142 100h28"/>' +
    '<path class="a" d="M120 12l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/>',
  18: '<path class="l" d="M16 100h208"/>' +
    '<path class="l" d="M60 100c2-22-2-40-10-56M50 44c-12-8-24-10-34-6M50 44c8-14 20-22 34-24M58 62c-14-4-26-4-36 2"/>' +
    '<path class="s" d="M16 36m-14 0a14 14 0 1 0 28 0a14 14 0 1 0-28 0zM44 24m-16 0a16 16 0 1 0 32 0a16 16 0 1 0-32 0zM74 32m-14 0a14 14 0 1 0 28 0a14 14 0 1 0-28 0z"/>' +
    '<path class="l" d="M128 8h96M150 14v18M196 30v18"/>' +
    '<circle class="a" cx="150" cy="40" r="7"/>' +
    '<circle class="a" cx="196" cy="56" r="7"/>',
  19: '<path class="s" d="M16 100c36-24 72-30 104-18 36 13 72 10 104-6v24H16z"/>' +
    '<path class="l" d="M120 84V28M100 44h40M64 90V44M48 58h32M176 90V44M160 58h32"/>' +
    '<circle class="a" cx="196" cy="24" r="10"/>' +
    '<path class="l" d="M40 22c5-5 10-5 14 0M54 22c4-5 9-5 14 0"/>',
  20: '<path class="l" d="M16 100h208"/>' +
    '<path class="l" d="M40 100c0-10 2-16 6-22M34 82c-6-2-8-8-6-14 6 0 10 4 10 10M60 100c-2-8-1-14 2-20"/>' +
    '<path class="l" d="M120 100V58c0-16 12-28 28-28s28 12 28 28v42"/>' +
    '<circle class="l" cx="104" cy="92" r="9"/>' +
    '<path class="a" d="M36 52a20 20 0 0 1 40 0z"/>' +
    '<path class="l" d="M24 30l8 8M88 30l-8 8M56 12v10"/>',
  21: '<path class="l" d="M16 100h208"/>' +
    '<path class="l" d="M156 72h68l-12 18h-44zM152 72h76M190 72V36M190 38l20 20h-20"/>' +
    '<path class="a" d="M64 78c10-9 24-9 34 0l12 8-12 8c-10 9-24 9-34 0-4-5-4-11 0-16z"/>' +
    '<path class="a" d="M116 100c-3-12 1-22 9-30 1 7 4 11 9 13-1-7 2-12 8-17 7 11 10 20 8 29-2 7-9 11-18 11h-12c-5 0-8-2-9-6z"/>' +
    '<path class="l" d="M104 102l52-6M104 96l52 6"/>' +
    '<circle class="a" cx="36" cy="24" r="9"/>'
};
var JOHN_HEAD_ALT = {
  JHN1: "Illustration for John 1: a lamb beneath a banner and a bright star, recalling the Lamb of God and the Word made flesh.",
  JHN2: "Illustration for John 2: three stone water jars beside a cup, recalling water turned to wine at Cana.",
  JHN3: "Illustration for John 3: a crescent moon and stars over wind-blown hills, recalling Nicodemus coming by night and the wind of the Spirit.",
  JHN4: "Illustration for John 4: a well with a hanging bucket at midday, recalling the Samaritan woman at the well.",
  JHN5: "Illustration for John 5: a colonnade with steps into still pool water, recalling the pool of Bethesda.",
  JHN6: "Illustration for John 6: a small boat with loaves and a fish beside waves, recalling the feeding of the five thousand and the crossing of the sea.",
  JHN7: "Illustration for John 7: a leafy feast booth above flowing water, recalling Tabernacles and rivers of living water.",
  JHN8: "Illustration for John 8: a standing lamp with a bright flame, recalling Jesus as the light of the world.",
  JHN9: "Illustration for John 9: an open eye with a bright iris, recalling the man born blind receiving sight.",
  JHN10: "Illustration for John 10: a sheep beside a shepherd crook and a gate, recalling the Good Shepherd and his gate.",
  JHN11: "Illustration for John 11: an arched tomb hollow in a hill with light inside and the stone rolled aside, recalling Lazarus called out of the tomb.",
  JHN12: "Illustration for John 12: an alabaster jar pouring drops beside a palm branch, recalling the anointing at Bethany and the entry into Jerusalem.",
  JHN13: "Illustration for John 13: a basin of water with a towel, recalling Jesus washing the feet of his disciples.",
  JHN14: "Illustration for John 14: a road leading to a house with a shining door, recalling the way to the Father and his house with many rooms.",
  JHN15: "Illustration for John 15: a vine branch with grapes and leaves, recalling the true vine and its branches.",
  JHN16: "Illustration for John 16: the sun rising behind a hill with an olive branch, recalling sorrow turning to joy.",
  JHN17: "Illustration for John 17: uplifted hands beneath a bright star, recalling the high priestly prayer.",
  JHN18: "Illustration for John 18: an olive tree with two hanging lanterns, recalling the arrest in the garden at night.",
  JHN19: "Illustration for John 19: three crosses on a hill under a dimmed sun, recalling the crucifixion.",
  JHN20: "Illustration for John 20: an empty arched tomb at sunrise beside garden flowers, recalling the resurrection morning.",
  JHN21: "Illustration for John 21: a boat, a fish and a charcoal fire on the shore, recalling breakfast by the sea and the restoration of Peter."
};
NTApp.ILLO_ALT = Object.assign({}, NTApp.ILLO_ALT || {}, JOHN_HEAD_ALT);
function chapterHeadMergeAlt() {
  NTApp.ILLO_ALT = Object.assign({}, NTApp.ILLO_ALT || {}, JOHN_HEAD_ALT);
}
NTApp.chapterHeadArt = function (bookId, ch) {
  if (String(bookId || "").toUpperCase() !== "JHN") return "";
  var n = Number(ch);
  if (n !== Math.floor(n) || n < 1 || n > 21) return "";
  var body = JOHN_HEAD_ART[n];
  if (!body) return "";
  chapterHeadMergeAlt();
  var altTxt = JOHN_HEAD_ALT["JHN" + n] || "";
  if (NTApp.esc) altTxt = NTApp.esc(altTxt);
  return '<svg class="illo chapter-head" viewBox="0 0 240 120" fill="none" role="img" aria-label="' + altTxt + '" focusable="false">' + body + "</svg>";
};
NTApp.chapterHeadAlt = function (bookId, ch) {
  if (String(bookId || "").toUpperCase() !== "JHN") return "";
  var n = Number(ch);
  if (n !== Math.floor(n) || n < 1 || n > 21) return "";
  return JOHN_HEAD_ALT["JHN" + n] || "";
};
/* US-041 hand-SVG slice. BLOCKED remainder: EPIC acceptance asks for real
   licensed photographs (Pool of Bethesda) and a manuscript facsimile
   (Mark 16 longer ending) with photographer/archive credit+licence. No
   photo/generated-art tooling and no licence-verified image assets exist
   in this repo, so that literal acceptance is NOT met here; it needs
   externally sourced, licence-checked files. What ships instead, in the
   same .a/.s/.l stroke style: shared place-scene motifs (specific names
   mapped to an archetype, every other place covered by tag or generic
   fallback) and a manuscript-page medallion for textual variants. Every
   SVG is inline (lazy, no network, no-JS-safe: absent if uncalled),
   role="img" with a real aria-label (US-070), credit via
   NTApp.placeArtFigure. Choice: illustrations.js ONLY; NTApp.PLACES and
   textual-variant views consume placeArt/variantArt when wired. */
var PLACE_MOTIFS = {
  pool: '<path class="l" d="M16 100h208"/><path class="l" d="M48 100V36M76 100V36M164 100V36M192 100V36M36 36h168"/><path class="l" d="M88 100v-12h64v12M100 88v-10h40v10"/><path class="l" d="M70 84c8-6 18-6 26 0M146 84c8-6 18-6 26 0M104 68c8-6 24-6 32 0"/><path class="a" d="M120 44l6 10c0 5-3 8-6 8s-6-3-6-8z"/>',
  temple: '<path class="l" d="M16 104h208"/><path class="l" d="M52 104V56h136v48M40 56h160l-80-30z"/><path class="l" d="M84 104V72h72v32M80 72h80"/><path class="a" d="M120 18l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/>',
  town: '<path class="l" d="M16 104h208"/><path class="s" d="M28 104c24-34 56-46 92-40 32 5 60 18 92 40z"/><path class="l" d="M66 104V76l18-12 18 12v28M114 104V70l16-10 16 10v34"/><path class="a" d="M84 88h8v8h-8zM130 88h8v8h-8z"/><circle class="a" cx="196" cy="28" r="10"/>',
  shore: '<path class="l" d="M16 72c14-10 28-10 42 0s28 10 42 0 28-12 42 0 28 12 42 0 24-8 40-4"/><path class="l" d="M70 72l14-22h52l14 22-16 18H86zM110 50V22"/><path class="a" d="M110 22l20 8-20 8z"/><path class="s" d="M40 96c10-6 20-6 30 0M150 98c10-6 20-6 30 0"/>',
  garden: '<path class="l" d="M16 104h208"/><path class="l" d="M60 104c0-26 6-44 18-56M180 104c0-26-6-44-18-56"/><circle class="s" cx="76" cy="42" r="20"/><circle class="s" cx="164" cy="42" r="20"/><path class="a" d="M56 92c6-8 14-8 20 0M164 92c6-8 14-8 20 0M114 96c5-6 10-6 14 0"/>',
  hillcross: '<path class="s" d="M16 108c52-38 104-46 208-22v22z"/><path class="l" d="M120 88V30M102 46h36M120 88V52M150 94V58M140 70h20"/><path class="a" d="M60 36l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
  island: '<path class="l" d="M16 92c14-10 28-10 42 0s28 10 42 0 28-12 42 0 28 12 42 0 24-8 40-4"/><path class="s" d="M72 92c10-22 28-34 48-34s38 12 48 34z"/><path class="l" d="M112 92V72c0-8 4-14 10-14s10 6 10 14v20"/><path class="a" d="M196 30a14 14 0 1 0 9 24 11 11 0 1 1-9-24z"/>',
  port: '<path class="l" d="M16 96c14-10 28-10 42 0s28 10 42 0 28-12 42 0 28 12 42 0 24-8 40-4"/><path class="l" d="M48 96V34M84 96V34M36 34h60M60 96l10-18h40l10 18"/><path class="a" d="M60 52c6-8 14-8 20 0l8 6-8 6c-6 8-14 8-20 0z"/><path class="l" d="M150 96V44M138 60c8-8 16-8 24 0M162 60c-8-8-16-8-24 0"/>',
  river: '<path class="l" d="M16 104h208"/><path class="s" d="M24 104c20-24 44-34 72-32 26 2 34 12 58 14 24 2 44-6 62-16v34z"/><path class="l" d="M56 88V52M66 88V58M178 84V50M188 84V56"/><path class="a" d="M61 44l4 7c0 3-2 5-4 5s-4-2-4-5zM183 42l4 7c0 3-2 5-4 5s-4-2-4-5z"/>',
  columns: '<path class="l" d="M16 104h208"/><path class="l" d="M44 104V48M84 104V48M124 104V48M164 104V48M204 104V48M32 48h176M28 36h184l-92-24z"/><path class="a" d="M120 88h0"/>'
};
var PLACE_MOTIF_BY_NAME = {
  "Pool of Bethesda": "pool", "Bethesda": "pool", "Jerusalem": "temple",
  "Temple Mount / Temple": "temple", "Bethlehem": "town", "Nazareth": "town",
  "Capernaum": "shore", "Sea of Galilee (Tiberias)": "shore",
  "Bethsaida": "shore", "Jordan River": "river", "Sychar / Jacob's Well": "pool",
  "Gethsemane": "garden", "Garden Tomb area": "garden", "Mount of Olives": "garden",
  "Golgotha": "hillcross", "Patmos": "island",
  "Cyprus": "island", "Malta": "island", "Crete": "island", "Sicily": "island",
  "Caesarea Maritima": "port", "Joppa (Jaffa)": "port", "Rome": "columns",
  "Athens": "columns", "Ephesus": "columns", "Corinth": "columns",
  "Wilderness of Judea": "river", "Kidron Valley": "river", "Mount of Beatitudes area": "town"
};
var PLACE_MOTIF_BY_TAG = [["Islands", "island"], ["Sea & coast", "port"], ["Revelation church", "columns"], ["Galilee", "town"], ["Samaria", "town"], ["Greece", "columns"], ["Turkey & Asia", "town"], ["Levant coast & Syria", "port"], ["Italy & Rome", "columns"], ["Jerusalem area", "temple"], ["Judea & Jordan", "river"], ["Paul's journeys", "town"]];
function escAlt(t) { return NTApp.esc ? NTApp.esc(t) : String(t).replace(/["&<>]/g, ""); }
function placeArtWrap(body, label) {
  return '<svg class="illo place-art" viewBox="0 0 240 120" fill="none" role="img" aria-label="' + escAlt(label) + '" focusable="false">' + body + "</svg>";
}
NTApp.placeArtCredit = function () {
  return "Hand-drawn SVG illustration by NT Atlas contributors (project licence, see LICENSE); not a photograph.";
};
NTApp.placeMotifFor = function (name, tags) {
  var hit = PLACE_MOTIF_BY_NAME[String(name || "")];
  if (hit) return hit;
  var list = tags || [];
  for (var i = 0; i < PLACE_MOTIF_BY_TAG.length; i++)
    if (list.indexOf(PLACE_MOTIF_BY_TAG[i][0]) >= 0) return PLACE_MOTIF_BY_TAG[i][1];
  return "town";
};
NTApp.placeArt = function (name, tags) {
  var key = NTApp.placeMotifFor(name, tags);
  var body = PLACE_MOTIFS[key] || PLACE_MOTIFS.town;
  return placeArtWrap(body, "Illustration of " + (name || "place") + ": " + key + " scene motif.");
};
NTApp.placeArtFigure = function (name, tags) {
  return "<figure>" + NTApp.placeArt(name, tags) + "<figcaption>" + escAlt(NTApp.placeArtCredit()) + "</figcaption></figure>";
};
NTApp.placeArtCoverage = function (places) {
  var missing = [];
  (places || []).forEach(function (p) { if (!NTApp.placeArt(p[0], p[5])) missing.push(p[0]); });
  return { covered: (places || []).length - missing.length, total: (places || []).length, missing: missing };
};
var VARIANT_ART = {
  "MRK|16|9": { motif: "longending", label: "Mark 16 longer ending (16:9-20)" },
  "JHN|7|53": { motif: "page", label: "Pericope of the adulterous woman (John 7:53-8:11)" }
};
var VARIANT_MOTIFS = {
  longending: '<rect class="s" x="64" y="14" width="112" height="92" rx="4"/><path class="l" d="M80 32h80M80 44h80M80 56h52M80 76h80M80 88h80M80 100h56"/><path class="a" d="M140 52h36v36h-36zM140 52l18 18h-18z"/><path class="l" d="M140 88l36-36"/>',
  page: '<rect class="s" x="64" y="14" width="112" height="92" rx="4"/><path class="l" d="M80 32h80M80 44h80M80 56h80M80 68h56M80 88h80M80 100h64"/><path class="a" d="M120 74l4 8c0 3-2 5-4 5s-4-2-4-5z"/>'
};
NTApp.variantArt = function (key) {
  var v = VARIANT_ART[String(key || "")];
  if (!v) return "";
  return placeArtWrap(VARIANT_MOTIFS[v.motif], "Manuscript-page medallion illustration for " + v.label + ". " + NTApp.placeArtCredit() + " Not a facsimile photograph.");
};
NTApp.variantArtKeys = function () { return Object.keys(VARIANT_ART); };
