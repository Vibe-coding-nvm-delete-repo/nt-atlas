"use strict"; /* Decorative inline SVG illustrations (geometric, minimal). Classes: .a = accent fill, .s = soft fill, .l = line stroke.
   US-208 slice (this file only): per-state empty artwork + why/action metadata
   (NTApp.emptyArt / NTApp.emptyState / NTApp.emptyStateHtml, keys search,
   favourites, bookmarks, notes, due, plan, quizComplete), each a unique
   aria-hidden SVG. REMAINDER (parent hook, not done here): call emptyStateHtml
   from the views that own those states so each keeps its existing text/action
   (views-search initial/no-results, views-memorize no-cards + due (replaces
   dove), views-bookmarks bmEmptyHtml, the notes/journal empty, views-plans
   no-plan/overview-today, chapter-quiz all-answered), and verify in the
   browser suite once one exists (US-192); TEMP probe only until then. */
window.NTApp = window.NTApp || {}; function illoWrap(body, viewBox) { return '<svg class="illo" viewBox="' + viewBox + '" fill="none" aria-hidden="true" focusable="false">' + body + "</svg>"; }
/* US-208: one unique aria-hidden SVG per listed empty state, plus the why
   text and the first working action each view should offer. Caller-supplied
   why/actionHtml in emptyStateHtml lets each view retain its existing copy
   and buttons verbatim; the action itself stays the caller's (working)
   control, never a dead button invented here. */
var EMPTY_ART = { search: '<circle class="l" cx="52" cy="52" r="26"/>' + '<path class="l" d="M70 70l22 22"/>' + '<path class="l" d="M38 46h28M38 58h20"/>' + '<path class="a" d="M82 24l2.5 5 5 2.5-5 2.5L82 39l-2.5-5-5-2.5 5-2.5z"/>',
  favourites: '<path class="l" d="M60 18l12 26 28 3-20 20 5 28-25-14-25 14 5-28L20 47l28-3z"/>' + '<circle class="s" cx="96" cy="88" r="14"/>' + '<path class="a" d="M90 88l4 4 8-8"/>',
  bookmarks: '<path class="l" d="M38 16h44v88l-22-16-22 16z"/>' + '<path class="l" d="M48 32h24M48 46h24"/>' + '<path class="a" d="M60 58l2.5 5 5 2.5-5 2.5L60 73l-2.5-5-5-2.5 5-2.5z"/>',
  notes: '<rect class="l" x="30" y="20" width="60" height="80" rx="4"/>' + '<path class="l" d="M42 38h36M42 52h36M42 66h22"/>' + '<path class="a" d="M78 84l10-10 6 6-10 10h-8z"/>',
  due: '<rect class="s" x="24" y="36" width="58" height="44" rx="4"/>' + '<rect class="l" x="38" y="24" width="58" height="44" rx="4"/>' + '<path class="a" d="M54 48l7 7 14-14"/>' + '<path class="l" d="M48 60h18"/>',
  plan: '<path class="l" d="M16 92c20-4 24-28 44-32 16-3 24 6 40 4"/>' + '<circle class="a" cx="16" cy="92" r="5"/>' + '<circle class="l" cx="60" cy="60" r="5"/>' + '<circle class="l" cx="100" cy="64" r="5"/>' + '<path class="a" d="M100 64V34h16l-5 6 5 6h-16z"/>',
  quizComplete: '<circle class="l" cx="60" cy="52" r="26"/>' + '<path class="a" d="M48 52l8 8 18-18"/>' + '<path class="s" d="M44 70l-8 30 16-10 8 14V74zM76 70l8 30-16-10-8 14V74z"/>'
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
  if (name === "hero") return illoWrap('<path class="l" d="M16 168h208"/>' + '<path class="s" d="M78 168a42 42 0 0 1 84 0z"/>' + '<path class="l" d="M78 168a42 42 0 0 1 84 0"/>' + '<path class="a" d="M120 96l3.2 7.3L131 106l-7.3 3.2L120 117l-3.2-7.8L109 106l7.8-2.7z"/>' + '<path class="l" d="M44 168c14-10 28-10 42 0v24c-14-10-28-10-42 0z"/>' + '<path class="l" d="M196 168c-14-10-28-10-42 0v24c14-10 28-10 42 0z"/>' + '<path class="l" d="M86 168v24M154 168v24"/>', "0 0 240 210");
  if (name === "dove") return illoWrap('<circle class="s" cx="60" cy="60" r="34"/>' + '<path class="a" d="M30 66c10-14 24-22 38-20 6-8 16-12 24-10-4 3-5 7-4 11 8 2 13 9 12 18-1 12-12 20-26 21-18 1-36-6-44-20z"/>' + '<path class="l" d="M84 84c-6 10-16 16-28 18"/>' + '<path class="l" d="M52 92c8 2 16 1 24-3"/>' + '<circle cx="82" cy="58" r="2.5" fill="var(--card)"/>', "0 0 120 120");
  if (name === "lampstand") return illoWrap('<path class="l" d="M20 96h200"/>' + '<path class="l" d="M30 96c0-26 14-40 30-44M210 96c0-26-14-40-30-44M90 96V58M150 96V58M60 96V74M180 96V74M120 96V50"/>' + '<circle class="a" cx="30" cy="46" r="5"/><circle class="a" cx="60" cy="38" r="5"/>' + '<circle class="a" cx="90" cy="50" r="5"/><circle class="a" cx="120" cy="42" r="5"/>' + '<circle class="a" cx="150" cy="50" r="5"/><circle class="a" cx="180" cy="38" r="5"/>' + '<circle class="a" cx="210" cy="46" r="5"/>' + '<path class="l" d="M98 96h44l6 14H92z"/>', "0 0 240 120");
  if (name === "scroll") return illoWrap('<circle class="s" cx="60" cy="60" r="36"/>' + '<rect class="l" x="34" y="34" width="52" height="52" rx="4"/>' + '<path class="l" d="M34 44h-8M34 76h-8M86 44h8M86 76h8"/>' + '<path class="a" d="M48 52h24M48 62h24M48 72h16"/>', "0 0 120 120");
  return NTApp.illo("scroll");
};
/* US-185: chapter-head illustrations. John keeps its 21 unique per-chapter
   scenes (the EPIC pilot); every other book now has one unique per-book
   motif (BOOK_HEAD_ART below, <=8 SVG elements, classes .a/.s/.l) shown at
   each of its chapters, so no chapter shows borrowed art from another book.
   Per-chapter scenes beyond John are NOT claimed: the EPIC proved the pilot
   first "before scaling to all 260 chapters", and the alt text says "(book
   motif)" rather than inventing a chapter scene. Unknown books and chapters
   outside BOOK_CHAPTERS return "". Alt text lives in NTApp.ILLO_ALT under
   keys JHN1..JHN21 and per-book ids. views-overview.js replaces ILLO_ALT
   wholesale after this file loads, so chapterHeadArt re-merges the head-art
   entries on each call (chapterHeadMergeAlt) and wraps the SVG with
   role="img" (art-off hiding is the existing .chapter-head CSS pattern). */
var JOHN_HEAD_ART = {
  1: '<path class="l" d="M16 100h208"/>' + '<path class="l" d="M36 18l7 9M58 12v11M80 18l-7 9"/>' + '<path class="a" d="M58 30l3.4 7.6L69 41l-7.6 3.4L58 52l-3.4-7.6L47 41l7.6-3.4z"/>' +
    '<path class="s" d="M120 88c0-12 12-20 28-20s28 8 28 20-12 12-28 12-28 0-28-12z"/>' + '<path class="l" d="M174 78c7-3 13 2 12 9-1 6-7 9-12 7M186 82l6 4M134 99v-9M162 99v-9"/>' + '<path class="l" d="M204 100V26M204 26h30l-9 11 9 11h-30"/>',
  2: '<path class="l" d="M16 100h208"/>' + '<path class="l" d="M40 100V78c0-5 3-8 8-8s8 3 8 8v22zM68 100V74c0-5 3-8 8-8s8 3 8 8v26zM96 100V78c0-5 3-8 8-8s8 3 8 8v22z"/>' + '<path class="a" d="M150 62h36c0 12-7 20-18 20s-18-8-18-20z"/>' +
    '<path class="l" d="M168 82v12M156 100h24"/>' + '<path class="l" d="M124 44c18 4 30 10 40 16"/>' + '<path class="a" d="M140 58l3 6-3 4-3-4zM154 68l3 6-3 4-3-4z"/>',
  3: '<path class="s" d="M16 100C70 76 170 76 224 100z"/>' + '<path class="a" d="M176 18a22 22 0 1 0 14 38 17 17 0 1 1-14-38z"/>' +
    '<path class="a" d="M48 22l2.5 5L56 29l-5.5 2L48 36l-2.5-5L40 29l5.5-2zM96 14l2.5 5 5.5 2-5.5 2L96 28l-2.5-5L88 21l5.5-2z"/>' + '<path class="l" d="M28 62h52c10 0 16-6 14-13-2-6-10-8-15-4M120 78h64c10 0 15-6 13-12-2-6-9-7-13-3M52 84h38"/>',
  4: '<path class="l" d="M16 100h208"/>' + '<path class="l" d="M72 100V32M168 100V32M64 32h112"/>' + '<path class="l" d="M78 70h84M84 70v30h72V70M84 70c10-8 62-8 72 0-10 8-62 8-72 0"/>' +
    '<path class="l" d="M120 34v28M108 44h24l-4 18h-16z"/>' + '<circle class="a" cx="192" cy="20" r="9"/>' + '<path class="s" d="M54 100v-14c0-4 3-6 7-6s7 2 7 6v14z"/>',
  5: '<path class="l" d="M16 100h208"/>' + '<path class="l" d="M48 100V36M76 100V36M164 100V36M192 100V36M36 36h168"/>' + '<path class="l" d="M88 100v-12h64v12M100 88v-10h40v10"/>' +
    '<path class="l" d="M70 84c8-6 18-6 26 0M146 84c8-6 18-6 26 0M104 68c8-6 24-6 32 0"/>' + '<path class="a" d="M120 44l6 10c0 5-3 8-6 8s-6-3-6-8z"/>',
  6: '<path class="l" d="M16 98c14-12 28-12 42 0s28 10 42 0 28-12 42 0 28 12 42 0 28-10 40-2"/>' + '<path class="l" d="M80 66h80M88 66l10 20h44l10-20"/>' + '<path class="l" d="M120 66V28M120 30l26 26h-26"/>' +
    '<path class="s" d="M52 52c0-7 8-11 16-11s16 4 16 11-8 9-16 9-16-2-16-9zM92 44c0-7 8-11 16-11s16 4 16 11-8 9-16 9-16-2-16-9z"/>' + '<path class="a" d="M164 52c10-8 22-8 30 0l12 8-12 8c-8 8-20 8-30 0-4-5-4-11 0-16z"/>',
  7: '<path class="l" d="M16 100h208"/>' + '<path class="l" d="M76 100V56l44-26 44 26v44M120 30v70M96 100l24-34 24 34"/>' + '<path class="l" d="M120 30c-14-14-30-20-46-18M120 30c14-14 30-20 46-18M120 30c-4-16-2-28 4-38"/>' +
    '<path class="l" d="M16 110c14-8 28-8 42 0s28 8 42 0 28-8 42 0 28 8 42 0 24-6 40-2"/>' + '<path class="a" d="M56 44l4 7c0 3-2 5-4 5s-4-2-4-5zM184 44l4 7c0 3-2 5-4 5s-4-2-4-5z"/>',
  8: '<path class="l" d="M16 100h208"/>' + '<circle class="s" cx="120" cy="46" r="30"/>' + '<path class="l" d="M104 100h32M120 100V48M98 48l22-20 22 20z"/>' +
    '<path class="a" d="M120 28c5 7 7 10 5 15-2 4-8 4-10 0-2-5 0-8 5-15z"/>' + '<path class="l" d="M120 18v-8M86 30l-8-8M154 30l8-8"/>',
  9: '<path class="l" d="M52 60c18-24 46-36 68-36s50 12 68 36c-18 24-46 36-68 36s-50-12-68-36z"/>' + '<circle class="a" cx="120" cy="60" r="16"/>' + '<circle cx="120" cy="60" r="6" fill="var(--card)"/>' +
    '<path class="l" d="M84 18l6 10M120 10v12M156 18l-6 10"/>' + '<path class="a" d="M196 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
  10: '<path class="l" d="M16 100h208"/>' + '<path class="s" d="M56 78c0-14 14-24 32-24s32 10 32 24-14 18-32 18-32-4-32-18z"/>' + '<path class="l" d="M118 64c8-5 17-1 17 7-1 7-9 10-15 6M72 96v-10M102 96v-10"/>' +
    '<path class="l" d="M168 100V34c0-10 8-16 16-14 7 2 10 9 6 14"/>' + '<path class="l" d="M196 100V52M220 100V52M192 64h32M192 84h32"/>',
  11: '<path class="s" d="M24 100c10-40 44-64 96-64s86 24 96 64z"/>' + '<path class="l" d="M96 100V66c0-14 10-24 24-24s24 10 24 24v34"/>' + '<path class="a" d="M108 100V72c0-9 5-16 12-16s12 7 12 16v28z"/>' +
    '<circle class="l" cx="168" cy="92" r="10"/>' + '<path class="a" d="M120 12v10M92 18l6 9M148 18l-6 9"/>',
  12: '<path class="l" d="M16 100h208"/>' + '<path class="l" d="M100 100V84c0-6 4-10 4-16 0-9 7-14 16-14s16 5 16 14c0 6 4 10 4 16v16zM110 54h20"/>' + '<path class="l" d="M126 40c4 8 4 12 2 18"/>' +
    '<path class="a" d="M124 62l4 7c0 3-2 5-4 5s-4-2-4-5z"/>' + '<path class="l" d="M176 100c0-24 8-42 26-54M202 46c-10-8-22-12-34-12M202 46c2-12 8-22 18-28M202 46c12-6 24-6 34-2"/>',
  13: '<path class="l" d="M16 100h208"/>' + '<path class="l" d="M72 62h96c0 20-14 34-48 34s-48-14-48-34z"/>' + '<path class="s" d="M84 62c10-10 62-10 72 0-10 6-62 6-72 0z"/>' +
    '<path class="l" d="M156 62v26c8 0 14-4 16-10M156 88h16"/>' + '<path class="a" d="M108 30l5 9c0 4-2 6-5 6s-5-2-5-6zM132 30l5 9c0 4-2 6-5 6s-5-2-5-6z"/>' + '<path class="l" d="M92 96l-6 8M148 96l6 8"/>',
  14: '<path class="l" d="M16 100h208"/>' + '<path class="l" d="M104 100l12-44M136 100l-12-44M108 78h24M112 64h16"/>' + '<path class="s" d="M88 66V42l32-20 32 20v24z"/>' +
    '<path class="a" d="M112 66V52h16v14z"/>' + '<circle class="a" cx="196" cy="26" r="10"/>',
  15: '<path class="l" d="M16 100h208"/>' + '<path class="l" d="M36 100c10-28 26-44 52-52 30-9 62-4 92 10M60 84c-6-14-18-24-32-28M108 52c2-14 10-24 24-30"/>' +
    '<path class="a" d="M120 62m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0zM106 76m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0zM134 76m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0zM120 90m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0z"/>' + '<path class="l" d="M84 40c-10-2-18 2-22 10 8 4 18 2 24-4zM150 34c8-8 18-10 26-6-3 9-12 14-22 12z"/>' + '<path class="l" d="M176 40c10 0 16 6 14 14-2 7-10 10-16 6"/>',
  16: '<path class="s" d="M16 100c40-22 80-26 120-12 34 12 64 10 88-4v16H16z"/>' + '<path class="a" d="M96 88a24 24 0 0 1 48 0z"/>' +
    '<path class="l" d="M120 44V30M88 52l-10-10M152 52l10-10"/>' + '<path class="l" d="M168 22c16 2 28 10 34 24M186 30c-2-8 0-14 6-18M196 38c6-6 14-8 20-6M190 36c-6-6-8-14-6-22"/>',
  17: '<path class="l" d="M40 108h160"/>' + '<circle class="s" cx="120" cy="70" r="36"/>' +
    '<path class="l" d="M78 100c-4-30 6-52 28-66M162 100c4-30-6-52-28-66M104 88c2-16 8-28 16-36M136 88c-2-16-8-28-16-36M70 100h28M142 100h28"/>' + '<path class="a" d="M120 12l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/>',
  18: '<path class="l" d="M16 100h208"/>' + '<path class="l" d="M60 100c2-22-2-40-10-56M50 44c-12-8-24-10-34-6M50 44c8-14 20-22 34-24M58 62c-14-4-26-4-36 2"/>' + '<path class="s" d="M16 36m-14 0a14 14 0 1 0 28 0a14 14 0 1 0-28 0zM44 24m-16 0a16 16 0 1 0 32 0a16 16 0 1 0-32 0zM74 32m-14 0a14 14 0 1 0 28 0a14 14 0 1 0-28 0z"/>' +
    '<path class="l" d="M128 8h96M150 14v18M196 30v18"/>' + '<circle class="a" cx="150" cy="40" r="7"/>' + '<circle class="a" cx="196" cy="56" r="7"/>',
  19: '<path class="s" d="M16 100c36-24 72-30 104-18 36 13 72 10 104-6v24H16z"/>' + '<path class="l" d="M120 84V28M100 44h40M64 90V44M48 58h32M176 90V44M160 58h32"/>' +
    '<circle class="a" cx="196" cy="24" r="10"/>' + '<path class="l" d="M40 22c5-5 10-5 14 0M54 22c4-5 9-5 14 0"/>',
  20: '<path class="l" d="M16 100h208"/>' + '<path class="l" d="M40 100c0-10 2-16 6-22M34 82c-6-2-8-8-6-14 6 0 10 4 10 10M60 100c-2-8-1-14 2-20"/>' + '<path class="l" d="M120 100V58c0-16 12-28 28-28s28 12 28 28v42"/>' +
    '<circle class="l" cx="104" cy="92" r="9"/>' + '<path class="a" d="M36 52a20 20 0 0 1 40 0z"/>' + '<path class="l" d="M24 30l8 8M88 30l-8 8M56 12v10"/>',
  21: '<path class="l" d="M16 100h208"/>' + '<path class="l" d="M156 72h68l-12 18h-44zM152 72h76M190 72V36M190 38l20 20h-20"/>' + '<path class="a" d="M64 78c10-9 24-9 34 0l12 8-12 8c-10 9-24 9-34 0-4-5-4-11 0-16z"/>' +
    '<path class="a" d="M116 100c-3-12 1-22 9-30 1 7 4 11 9 13-1-7 2-12 8-17 7 11 10 20 8 29-2 7-9 11-18 11h-12c-5 0-8-2-9-6z"/>' + '<path class="l" d="M104 102l52-6M104 96l52 6"/>' + '<circle class="a" cx="36" cy="24" r="9"/>'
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
/* US-185 scaling slice: one unique hand-SVG motif per remaining book (John
   above keeps per-chapter scenes), same 240x120 viewBox and .a/.s/.l stroke
   style, at most 8 elements and a few hundred bytes each (limit 10 KB). */
var BOOK_HEAD_ART = {
  MAT: '<path class="l" d="M16 100h208"/><path class="l" d="M70 96V56l24 16 26-30 26 30 24-16v40z"/><path class="l" d="M92 84h56"/><path class="a" d="M120 20l3 6 6 3-6 3-3 6-3-6-6-3 6-3z"/>',
  MRK: '<path class="l" d="M16 100h208"/><path class="l" d="M34 58h60M26 74h64M40 90h52"/><path class="l" d="M168 100V30M146 52h44"/><path class="a" d="M200 68l3 6 6 3-6 3-3 6-3-6-6-3 6-3z"/>',
  LUK: '<path class="l" d="M16 100h208"/><path class="l" d="M104 100l10-34h12l10 34M116 84h8M118 72h4"/><circle class="a" cx="192" cy="30" r="12"/>',
  ACT: '<path class="l" d="M16 100h208"/><path class="l" d="M104 100l14-48M136 100l-14-48M120 84v-6M120 68v-6"/><path class="l" d="M48 40c10-8 22-8 30 0M162 40c10-8 22-8 30 0"/><path class="a" d="M120 14c8 10 12 16 10 24-2 7-8 10-10 10s-8-3-10-10c-2-8 2-14 10-24z"/>',
  ROM: '<path class="l" d="M16 100h208"/><path class="l" d="M120 100V38M96 100h48"/><path class="l" d="M72 38h96M72 38l-10 16M72 38l10 16M168 38l-10 16M168 38l10 16"/><path class="s" d="M54 54h36c0 10-8 16-18 16s-18-6-18-16zM150 54h36c0 10-8 16-18 16s-18-6-18-16z"/><circle class="a" cx="120" cy="30" r="6"/>',
  "1CO": '<path class="l" d="M16 100h208"/><path class="a" d="M80 44h48c0 18-10 30-24 30s-24-12-24-30z"/><path class="l" d="M104 74v16M92 96h24"/><path class="s" d="M140 96c-4-14 6-26 20-26 12 0 20 10 18 26z"/><path class="l" d="M152 82l6 6M164 80l5 6"/>',
  "2CO": '<path class="l" d="M16 100h208"/><path class="l" d="M104 100V62c0-8 6-12 16-12s16 4 16 12v38zM100 50h40"/><path class="l" d="M120 58l-6 12 8 8-4 12"/><path class="l" d="M94 26l6 10M146 26l-6 10"/><path class="a" d="M120 12l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
  GAL: '<path class="l" d="M16 100h208"/><path class="l" d="M64 100V44M176 100V44"/><path class="l" d="M64 44h44M132 44h44M112 44l-8 12 10 8M128 44l8 12-10 8"/><path class="a" d="M116 74l3 6-3 8-3-8zM132 70l3 6-3 8-3-8z"/>',
  EPH: '<path class="l" d="M16 100h208"/><path class="l" d="M94 48h52v28c0 14-12 22-26 28-14-6-26-14-26-28z"/><path class="a" d="M120 62v24M108 72h24"/><path class="l" d="M196 100V40M188 52h16"/>',
  PHP: '<path class="l" d="M16 100h208"/><path class="l" d="M52 96c18-30 48-46 84-46"/><path class="l" d="M84 68c-12-2-20 2-24 10 8 4 18 2 24-4zM112 56c-10-6-20-6-27 0 6 7 16 8 23 4zM140 52c-6-10-6-20-1-27 7 6 9 16 6 25z"/><circle class="a" cx="104" cy="84" r="7"/><circle class="a" cx="128" cy="74" r="7"/><circle class="a" cx="152" cy="64" r="7"/>',
  COL: '<path class="l" d="M40 108h160"/><path class="l" d="M120 96V58M120 72c-8-6-14-14-16-24M120 66c8-6 14-14 16-24M120 58V40"/><circle class="s" cx="102" cy="36" r="16"/><circle class="s" cx="138" cy="36" r="16"/><circle class="s" cx="120" cy="24" r="15"/><path class="l" d="M120 96c-8 6-16 8-24 6M120 96c8 6 16 8 24 6M120 96v12"/>',
  "1TH": '<path class="l" d="M16 100h208"/><path class="a" d="M44 62l52-10v28L44 78z"/><path class="l" d="M96 52v28M44 56v28M30 50v40"/><path class="s" d="M150 100c-14 0-24-8-24-18 0-9 7-16 16-17 3-8 11-13 20-13 10 0 18 7 20 16 9 1 15 8 15 16 0 9-9 16-21 16z"/>',
  "2TH": '<path class="l" d="M16 100h208"/><path class="l" d="M96 100l10-52h28l10 52M106 48h28"/><path class="l" d="M100 40h6v8h-6zM117 40h6v8h-6zM134 40h6v8h-6z"/><path class="a" d="M120 14c6 8 9 13 7 19-2 5-6 7-7 7s-5-2-7-7c-2-6 1-11 7-19z"/><path class="l" d="M70 32c6-6 14-8 22-6M170 26c8-2 16 0 22 6"/>',
  "1TI": '<path class="l" d="M16 100h208"/><path class="l" d="M64 84c-14-16-14-38 0-54M128 84c14-16 14-38 0-54M88 92h16"/><circle class="a" cx="96" cy="58" r="8"/><rect class="l" x="150" y="36" width="52" height="56" rx="4"/><path class="a" d="M162 52h28M162 64h28M162 76h18"/>',
  "2TI": '<path class="l" d="M16 100h208"/><circle class="l" cx="64" cy="64" r="12"/><circle class="l" cx="90" cy="64" r="12"/><path class="l" d="M136 92V56l18 12 18-22 18 22 18-12v36z"/><path class="a" d="M136 80h72M172 18l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
  TIT: '<path class="s" d="M36 100c16-20 36-28 58-26 26 2 44 12 56 26z"/><path class="l" d="M96 88c-2-14 0-26 6-36"/><path class="l" d="M102 52c-10-8-22-10-32-6M102 52c-4-12-2-22 6-30M102 52c8-10 18-14 28-12M102 52c10-4 20-3 28 3"/><circle class="a" cx="190" cy="32" r="13"/><path class="l" d="M16 108c14-7 28-7 42 0s28 7 42 0 28-7 42 0 28 7 42 0 24-5 40-2"/>',
  PHM: '<path class="l" d="M16 108h208"/><rect class="l" x="56" y="44" width="96" height="56" rx="4"/><path class="l" d="M56 48l48 32 48-32"/><path class="a" d="M104 92c-10-8-14-14-10-20 3-5 10-4 10 2 0-6 7-7 10-2 4 6 0 12-10 20z"/><path class="l" d="M176 52c10-8 22-8 32 0M184 62c8-5 16-5 24 0"/>',
  HEB: '<path class="l" d="M16 108h208"/><path class="s" d="M56 16h52v72H56zM184 16h-52v72h52z"/><path class="l" d="M120 34v52M104 52h32M120 86c-14 0-24-8-26-20M120 86c14 0 24-8 26-20"/><path class="l" d="M94 66l-2 10 10-4M146 66l2 10-10-4"/><circle class="a" cx="120" cy="26" r="7"/>',
  JAS: '<path class="l" d="M16 108h208"/><rect class="l" x="88" y="22" width="64" height="72" rx="6"/><path class="l" d="M112 94h16l4 14H108zM100 74l28-28"/><path class="a" d="M128 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
  "1PE": '<path class="s" d="M40 104c26-14 120-20 160-8v8H40z"/><path class="l" d="M84 96V58l36-24 36 24v38M104 96V70h32v26"/><path class="a" d="M120 22v12M114 28h12"/><rect class="a" x="162" y="78" width="16" height="16"/>',
  "2PE": '<path class="l" d="M16 104h208"/><path class="l" d="M96 96V52h48v44M104 52l16-22 16 22M96 70h48"/><path class="a" d="M120 62c5 7 7 10 5 15-2 4-8 4-10 0-2-5 0-8 5-15z"/><path class="l" d="M108 96h24l4 10h-32z"/><path class="a" d="M184 24l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/>',
  "1JN": '<path class="l" d="M40 104h160"/><path class="l" d="M120 8v10M80 18l6 8M160 18l-6 8"/><path class="a" d="M120 92c-26-16-42-32-42-50 0-14 10-24 22-24 9 0 16 5 20 12 4-7 11-12 20-12 12 0 22 10 22 24 0 18-16 34-42 50z"/>',
  "2JN": '<path class="l" d="M72 100V36M168 100V36M64 36h112M64 100h112"/><path class="l" d="M120 36v6"/><path class="a" d="M120 76c-14-9-22-17-22-26 0-7 5-12 11-12 5 0 9 3 11 7 2-4 6-7 11-7 6 0 11 5 11 12 0 9-8 17-22 26z"/>',
  "3JN": '<path class="l" d="M76 104h96"/><path class="s" d="M96 100V34h48v66z"/><path class="l" d="M92 100V28h56v72M148 100V32l34-8v76z"/><circle class="a" cx="156" cy="64" r="4"/>',
  JUD: '<path class="l" d="M40 100V64h160v36M40 82h160M70 64v18M100 82v18M130 64v18M160 82v18"/><path class="l" d="M120 64V48M108 40h24l-6 12h-12z"/><path class="a" d="M120 8c8 10 11 16 9 24-2 6-7 9-9 9s-7-3-9-9c-2-8 1-14 9-24z"/>',
  REV: '<path class="l" d="M48 104V40c0-20 32-36 72-36s72 16 72 36v64"/><path class="l" d="M84 100c0-32 14-54 36-66 22 12 36 34 36 66M100 100c0-22 8-38 20-48 12 10 20 26 20 48"/><path class="l" d="M76 100h88"/><circle class="a" cx="120" cy="72" r="9"/><path class="a" d="M72 24l3 6-3 4-3-4zM96 18l3 6-3 4-3-4zM120 16l3 6-3 4-3-4zM144 18l3 6-3 4-3-4zM168 24l3 6-3 4-3-4z"/>'
};
var BOOK_HEAD_ALT = {
  MAT: "a crown over a banded scroll, recalling Jesus as King and Teacher in Matthew.",
  MRK: "speed strokes racing toward a cross, recalling the fast-paced story of the suffering Son of God in Mark.",
  LUK: "a road climbing toward the sun, recalling the Savior who seeks the lost in Luke.",
  ACT: "a road narrowing toward a flame, recalling the Spirit-filled journeys of Acts.",
  ROM: "balanced scales, recalling righteousness and the gospel in Romans.",
  "1CO": "a cup and a loaf, recalling the Lord's table and the church's shared life in 1 Corinthians.",
  "2CO": "a cracked clay jar with light shining above it, recalling treasure in jars of clay in 2 Corinthians.",
  GAL: "a snapped wooden yoke, recalling freedom from the law in Galatians.",
  EPH: "a shield and sword, recalling the armor of God in Ephesians.",
  PHP: "an olive branch with ripe olives, recalling joy and partnership in Philippians.",
  COL: "a rooted tree, recalling being rooted and built up in Christ in Colossians.",
  "1TH": "a trumpet beside a cloud, recalling the Lord's coming in 1 Thessalonians.",
  "2TH": "a watchtower beacon, recalling watchfulness in 2 Thessalonians.",
  "1TI": "a laurel wreath beside a written scroll, recalling disciplined ministry in 1 Timothy.",
  "2TI": "a chain beside a crown, recalling enduring faithfulness in 2 Timothy.",
  TIT: "a palm on an island under the sun, recalling good works in Crete in Titus.",
  PHM: "a sealed letter with a heart, recalling Paul's appeal for Onesimus in Philemon.",
  HEB: "parted curtains with an anchor in the light, recalling the veil and our sure hope in Hebrews.",
  JAS: "a hand mirror with a bright star, recalling looking into the mirror of the word in James.",
  "1PE": "a house built on rock with a cornerstone, recalling living stones in 1 Peter.",
  "2PE": "a shaded lamp under a bright morning star, recalling the prophetic word in 2 Peter.",
  "1JN": "a heart shining with light, recalling God as light and love in 1 John.",
  "2JN": "a heart hanging in a gateway, recalling truth and love together in 2 John.",
  "3JN": "an open door with light inside, recalling hospitality in 3 John.",
  JUD: "a torch flame over a city wall, recalling contending for the faith in Jude.",
  REV: "a throne within an open doorway ringed with lamps, recalling the throne room and the open door in Revelation."
};
NTApp.ILLO_ALT = Object.assign({}, NTApp.ILLO_ALT || {}, JOHN_HEAD_ALT, BOOK_HEAD_ALT);
/* Chapter counts per book (sum 260, matching nt-data.js); used only to reject
   out-of-range chapters, so this file need not wait for nt-data.js to load. */
var BOOK_CHAPTERS = { MAT: 28, MRK: 16, LUK: 24, JHN: 21, ACT: 28, ROM: 16, "1CO": 16, "2CO": 13, GAL: 6, EPH: 6, PHP: 4, COL: 4, "1TH": 5, "2TH": 3, "1TI": 6, "2TI": 4, TIT: 3, PHM: 1, HEB: 13, JAS: 5, "1PE": 5, "2PE": 3, "1JN": 5, "2JN": 1, "3JN": 1, JUD: 1, REV: 22 };
function bookHeadAltText(bookId, ch) {
  var book = NTApp.bookById ? NTApp.bookById(bookId) : null;
  var name = book && book.name ? book.name : bookId;
  return "Illustration for " + name + " " + ch + " (book motif): " + (BOOK_HEAD_ALT[bookId] || "book motif.");
}
function chapterHeadMergeAlt() {
  NTApp.ILLO_ALT = Object.assign({}, NTApp.ILLO_ALT || {}, JOHN_HEAD_ALT, BOOK_HEAD_ALT);
}
/* Luna batch-1 WebP concepts (assets/img-luna/, manifest.json): WIRED into
   the existing slots below, but wiring is NOT approval: every manifest entry
   keeps approved:false / pending-human-review (US-180), and US-041 ship
   acceptance still needs a licensed real photograph (Bethesda) and a real
   manuscript facsimile (Mark) with archive credit. These concepts are
   therefore alt-labelled "Illustration (concept): ..." and never described
   as a photograph or facsimile. Wired: place-bethesda-pool-concept ->
   placeArt (Bethesda name) + chapterHeadArt JHN5; manuscript-mark-pages-
   concept -> variantArt MRK|16|9; scene-good-samaritan-road ->
   chapterHeadArt LUK10 + parableArt("Good Samaritan"); medallion-peter-net
   -> characterArt("Peter") (helper ready; views-characters.js has no art
   slot yet, so no live caller). Documented available assets with NO slot
   in this file (not rendered): app-icon-hero-book-dove.webp (800x800, hero/
   app-icon exploration; committed SVG/PNG icon set unchanged) and
   cover-revelation-throne-door.webp (400x600, Revelation cover exploration;
   REV book-motif SVG remains the chapter-head art).
   Luna batch-2 WebP concepts (same manifest, approved:false retained):
   medallion-paul-road -> characterArt("Paul") (mirrors Peter; still no
   art slot in views-characters.js, so no live caller);
   scene-loaves-and-fishes -> chapterHeadArt JHN6;
   scene-sermon-on-the-mount -> chapterHeadArt MAT5 (both via
   chapterHeadLuna, so the visible <figcaption> caption below applies);
   spot-teachings-seedling-book -> NTApp.teachingsSpotArt("teachings")
   helper only: views-teachings.js has no section-spot slot (only the
   per-row parableArt figure), so no live caller and nothing renders yet.
   NOT wired: cover-luke-road.webp and cover-matthew-star-house.webp
   (400x600 book-cover explorations, kept in LUNA_IMAGES like the
   Revelation cover above); the prerender/OG and chapter-head paths keep
   using the SVG book motifs, so LUK/MAT SVG fallbacks are unchanged
   except at the wired JHN6/MAT5 Luna heads.
   Luna batch-3 WebP concepts (same manifest, approved:false retained):
   scene-gethsemane-garden -> chapterHeadArt MAT26 + LUK22 (both Gethsemane
   chapters; the chapterHeadLuna per-chapter slot pattern supports one
   image at several chapters, so both are wired, MRK14 is not);
   chapter-john1-dawn-light -> chapterHeadArt JHN1 (the John 1 SVG scene
   stays in JOHN_HEAD_ART as the fallback body, simply no longer rendered
   at JHN1); medallion-john-eagle -> characterArt("John") (mirrors
   Peter/Paul: bare medallion tag, still no live caller in
   views-characters.js, so a future caller adds any visible caption);
   spot-parallels-two-columns -> NTApp.parallelsSpotArt("parallels")
   helper, called guarded from views-parallels.js with its caption figure.
   NOT wired in batch 3: cover-mark-desert-dawn.webp (400x600 Mark cover
   exploration) and legend-lampstand-motif.webp (320x320 lampstand legend
   thumbnail), both kept in LUNA_IMAGES like the other covers, with no
   caller; the MRK book-motif SVG and the lampstand SVG motif remain the
   rendered art at those slots.
   Luna batch-4 WebP concepts (luna-019..030, same manifest,
   approved:false retained): twelve cover explorations (Acts, Romans,
   1-2 Corinthians, Galatians, Ephesians, Philippians, Colossians,
   1-2 Thessalonians, 1-2 Timothy; all 400x600 except 2 Timothy
   400x438) registered in LUNA_IMAGES below like the other covers,
   NOT wired: no caller yet, so the SVG book motifs remain the
   rendered art at those slots.
   Luna batch-5 WebP concepts (luna-031..041, same manifest,
   approved:false retained): the eleven covers still missing for
   US-184 (Titus, Philemon, Hebrews, James, 1-2 Peter, 1-3 John,
   Jude, plus the John Gospel eagle-wings cover, which no earlier
   batch made) plus a bolder/darker regeneration of the Acts cover
   (luna-019 prompt revised; wave-48 illegible verdict on the pale
   original). All twelve were visually inspected and read clearly
   at the 56px card size (400px wide, heights 438/500/600,
   each <=12KB); the first John attempt merged into one crescent
   and was regenerated once. All twelve are wired into
   OV_BOOK_COVERS in views-overview.js (decorative alt=""), so all
   27 overview book cards now show a cover thumbnail; the eleven
   new covers are also registered in LUNA_IMAGES below (41 entries
   total, which is what the motif legend in views-symbols.js
   lists). Wiring is not approval: manifest approved:false stands. */
var LUNA_IMAGES = {
  bethesda: { file: "place-bethesda-pool-concept.webp", width: 600, height: 300, alt: "Illustration (concept): a rectangular stone pool surrounded by colonnade arcs suggesting five porticoes, recalling the Pool of Bethesda (John 5). Concept artwork, not a photograph of the site." },
  manuscript: { file: "manuscript-mark-pages-concept.webp", width: 600, height: 338, alt: "Illustration (concept): two manuscript pages side by side with abstract decorative ink marks and a bookmark ribbon, for the Mark 16 longer ending (16:9-20). Concept artwork, not a facsimile photograph." },
  samaritan: { file: "scene-good-samaritan-road.webp", width: 800, height: 400, alt: "Illustration (concept): a winding road descending between hills toward a distant town, with a small donkey and a cloaked figure beside the road, recalling the Good Samaritan parable (Luke 10:25-37)." },
  peterMedallion: { file: "medallion-peter-net.webp", width: 320, height: 320, alt: "Illustration (concept): a circular medallion containing a fishing net gathered at the top with a small fish below, recalling Peter the fisherman. Symbolic motif, not a portrait." },
  appIcon: { file: "app-icon-hero-book-dove.webp", width: 800, height: 800, alt: "Illustration (concept): an open book with a small abstract dove above it." },
  revelationCover: { file: "cover-revelation-throne-door.webp", width: 400, height: 600, alt: "Illustration (concept): a throne shape before a tall arched doorway with soft rays, recalling Revelation." },
  paulMedallion: { file: "medallion-paul-road.webp", width: 320, height: 320, alt: "Illustration (concept): a circular medallion containing a winding road as a single S-curve ribbon running from the bottom of the ring to a small horizon dot at the top, recalling Paul's journeys. Symbolic motif, not a portrait." },
  loaves: { file: "scene-loaves-and-fishes.webp", width: 800, height: 400, alt: "Illustration (concept): a woven basket with five round loaves on top and two small fish beside it, recalling the feeding of the five thousand (John 6). Concept artwork, not a photograph." },
  sermon: { file: "scene-sermon-on-the-mount.webp", width: 800, height: 400, alt: "Illustration (concept): a broad low hill with rows of tiny seated figures and one small cloaked figure standing above them seen from behind, recalling the Sermon on the Mount (Matthew 5). Concept artwork, not a photograph." },
  teachingsSpot: { file: "spot-teachings-seedling-book.webp", width: 600, height: 338, alt: "Illustration (concept): a small seedling with two curved leaves rising from the centre of an open book, for the Teachings section. Concept artwork, not a photograph." },
  lukeCover: { file: "cover-luke-road.webp", width: 400, height: 600, alt: "Illustration (concept): a winding road of milestones receding toward a distant horizon arch, recalling the journey motif in Luke." },
  matthewCover: { file: "cover-matthew-star-house.webp", width: 400, height: 600, alt: "Illustration (concept): a simple house with a small four-point star above its roof, recalling the star over the house in Matthew." },
  gethsemane: { file: "scene-gethsemane-garden.webp", width: 800, height: 450, alt: "Illustration (concept): three olive trees behind a low stone wall with a narrow path and a small cloaked figure kneeling beside it seen from behind, recalling Gethsemane (Matthew 26; Luke 22). Concept artwork, not a photograph." },
  john1Dawn: { file: "chapter-john1-dawn-light.webp", width: 600, height: 338, alt: "Illustration (concept): a pale dawn semicircle low on a horizon above three wavy water bands, recalling the light theme of John 1. Concept artwork, not a photograph." },
  johnMedallion: { file: "medallion-john-eagle.webp", width: 320, height: 320, alt: "Illustration (concept): a circular medallion containing two symmetric curved wing arcs spreading from a small diamond body shape, recalling John the eagle. Symbolic motif, not a portrait." },
  parallelsSpot: { file: "spot-parallels-two-columns.webp", width: 600, height: 338, alt: "Illustration (concept): two tall pale columns side by side bridged by an arc at the top, for the Parallels section. Concept artwork, not a photograph." },
  markCover: { file: "cover-mark-desert-dawn.webp", width: 400, height: 600, alt: "Illustration (concept): three layered desert dune arcs with a small dawn semicircle behind them, recalling Mark." },
  legendLampstand: { file: "legend-lampstand-motif.webp", width: 320, height: 320, alt: "Illustration (concept): a seven-branched lampstand with curved branches and one small flame above the centre cup." },
  actsCover: { file: "cover-acts-wind-road.webp", width: 400, height: 600, alt: "Illustration (concept): one very large accent-blue flame teardrop over a wide dark road base, with three thick dark wind bands sweeping horizontally above it, recalling Acts. Regenerated bolder/darker in batch 5 after the wave-48 illegible verdict on the pale original." },
  romansCover: { file: "cover-romans-gate-columns.webp", width: 400, height: 600, alt: "Illustration (concept): two tall pale stone columns flanking a wide open archway gate with one small accent-blue circle above the arch centre, recalling Romans." },
  corinthians1Cover: { file: "cover-1corinthians-cross-waves.webp", width: 400, height: 600, alt: "Illustration (concept): one simple geometric cross in a muted stone tone standing above three wide accent-blue wavy wave bands, recalling 1 Corinthians." },
  corinthians2Cover: { file: "cover-2corinthians-clay-jar.webp", width: 400, height: 600, alt: "Illustration (concept): one large clay jar with one thin accent-blue light wedge ray shining from a small crack notch on its side, recalling 2 Corinthians." },
  galatiansCover: { file: "cover-galatians-stacked-stones.webp", width: 400, height: 600, alt: "Illustration (concept): a short tower of four stacked pale stone rectangles of decreasing width with one small accent-blue semicircle sun arc behind the top stone, recalling Galatians." },
  ephesiansCover: { file: "cover-ephesians-shield-helmet.webp", width: 400, height: 600, alt: "Illustration (concept): one large shield tapering to a bottom point with a thin inner outline band and one small accent-blue horizontal sword-bar across its centre, recalling Ephesians." },
  philippiansCover: { file: "cover-philippians-joy-sun.webp", width: 400, height: 600, alt: "Illustration (concept): one large pale semicircle sun low on a horizon line flanked by two symmetric curved laurel branch arcs, with one small accent-blue circle above the sun centre, recalling Philippians." },
  colossiansCover: { file: "cover-colossians-anchor.webp", width: 400, height: 600, alt: "Illustration (concept): one simple geometric anchor with a vertical bar, a short horizontal crossbar near the top and one wide curved hook arc at the bottom, with the crossbar in accent blue, recalling Colossians." },
  thessalonians1Cover: { file: "cover-1thessalonians-trumpet-cloud.webp", width: 400, height: 600, alt: "Illustration (concept): one simple trumpet widening to a round bell circle below three stacked pale cloud arcs, with one small accent-blue sound arc at the bell mouth, recalling 1 Thessalonians." },
  thessalonians2Cover: { file: "cover-2thessalonians-watchtower.webp", width: 400, height: 600, alt: "Illustration (concept): one tall watchtower topped with a wider flat platform, with one small accent-blue teardrop lamp flame above the platform centre, recalling 2 Thessalonians." },
  timothy1Cover: { file: "cover-1timothy-chalice-flame.webp", width: 400, height: 600, alt: "Illustration (concept): one simple chalice with one wide cup semicircle on a short stem above a flat base bar, and one small accent-blue teardrop flame floating above the cup rim, recalling 1 Timothy." },
  timothy2Cover: { file: "cover-2timothy-scroll-ribbon.webp", width: 400, height: 438, alt: "Illustration (concept): one horizontal scroll curling into two end roll circles with short abstract decorative stroke marks, below one small accent-blue vertical finish ribbon hanging from the scroll centre, recalling 2 Timothy." },
  titusCover: { file: "cover-titus-palm-island.webp", width: 400, height: 600, alt: "Illustration (concept): one bold palm tree with five thick dark fronds standing on a wide island mound before one large accent-blue sun disc, recalling Titus." },
  philemonCover: { file: "cover-philemon-sealed-letter.webp", width: 400, height: 438, alt: "Illustration (concept): one sealed letter envelope with thick dark outlines and one very large accent-blue heart sealed at its centre, recalling Philemon." },
  hebrewsCover: { file: "cover-hebrews-curtain-anchor.webp", width: 400, height: 600, alt: "Illustration (concept): two thick dark curtain panels parted to reveal one large accent-blue disc of light above one bold dark anchor, recalling Hebrews." },
  jamesCover: { file: "cover-james-mirror-star.webp", width: 400, height: 600, alt: "Illustration (concept): one large hand mirror with a thick dark oval outline and handle, with one large accent-blue four-point star beside it, recalling James." },
  peter1Cover: { file: "cover-1peter-house-rock.webp", width: 400, height: 438, alt: "Illustration (concept): one bold house with an accent-blue door and cornerstone square standing on a wide dark rock base, recalling 1 Peter." },
  peter2Cover: { file: "cover-2peter-lamp-star.webp", width: 400, height: 600, alt: "Illustration (concept): one standing lamp with a thick dark shade, stem and base, an accent-blue flame beneath the shade and a large accent-blue morning star above, recalling 2 Peter." },
  johnEpistle1Cover: { file: "cover-1john-heart-light.webp", width: 400, height: 438, alt: "Illustration (concept): one very large accent-blue heart with a thick dark outline and short radiating light rays, recalling 1 John." },
  johnEpistle2Cover: { file: "cover-2john-heart-gateway.webp", width: 400, height: 500, alt: "Illustration (concept): one thick dark gateway frame of two posts and a lintel with one large accent-blue heart hanging in its centre, recalling 2 John." },
  johnEpistle3Cover: { file: "cover-3john-open-door.webp", width: 400, height: 600, alt: "Illustration (concept): one open doorway with a thick dark frame and door panel swung open, with an accent-blue wedge of light spilling out, recalling 3 John." },
  judeCover: { file: "cover-jude-torch-wall.webp", width: 400, height: 600, alt: "Illustration (concept): one very large accent-blue torch flame on a short dark handle above a wide dark crenellated city wall, recalling Jude." },
  johnGospelCover: { file: "cover-john-eagle-wings.webp", width: 400, height: 438, alt: "Illustration (concept): two distinct layered eagle wings of thick dark curved bands spreading from one small accent-blue diamond body above a large accent-blue dawn semicircle, recalling John." }
};
NTApp.LUNA_IMAGES = LUNA_IMAGES;
function lunaImg(img, cls, style, prio) {
  return '<img class="' + cls + '" src="assets/img-luna/' + img.file + '" alt="' + escAlt(img.alt) + '" width="' + img.width + '" height="' + img.height + '"' + (prio ? ' loading="eager" fetchpriority="high" decoding="async"' : ' loading="lazy" decoding="async"') + (style ? ' style="' + style + '"' : "") + ">";
}
function chapterHeadRef(bookId, ch) {
  var id = String(bookId || "").toUpperCase();
  var n = Number(ch);
  if (n !== Math.floor(n) || n < 1) return null;
  var body = id === "JHN" ? JOHN_HEAD_ART[n] : BOOK_HEAD_ART[id];
  var max = BOOK_CHAPTERS[id];
  if (!body || !max || n > max) return null;
  return { id: id, n: n, body: body };
}
/* Visible caption for Luna chapter-head concepts (JHN5/LUK10/JHN6/MAT5/JHN1/MAT26/LUK22): plain EN
   text, matching the existing plain <figcaption> style in
   placeArtFigure; no i18n key, as adding one would need edits outside
   this file. The <figure class="chapter-head"> wrapper reuses the
   existing .chapter-head sizing (max-width/margin, art-off hiding)
   and the <img> keeps its width/height + .chapter-head class, so the
   reserved aspect-ratio space is unchanged. */
var LUNA_CHAPTER_CAPTION = "Concept illustration — not a photograph";
var LUNA_CHAPTER_IMAGES = { "JHN|5": LUNA_IMAGES.bethesda, "LUK|10": LUNA_IMAGES.samaritan, "JHN|6": LUNA_IMAGES.loaves, "MAT|5": LUNA_IMAGES.sermon, "JHN|1": LUNA_IMAGES.john1Dawn, "MAT|26": LUNA_IMAGES.gethsemane, "LUK|22": LUNA_IMAGES.gethsemane };
function chapterHeadLuna(id, n) {
  var key = id + "|" + n;
  if (!Object.prototype.hasOwnProperty.call(LUNA_CHAPTER_IMAGES, key)) return "";
  return '<figure class="chapter-head">' + lunaImg(LUNA_CHAPTER_IMAGES[key], "illo chapter-head", null, true) + "<figcaption>" + LUNA_CHAPTER_CAPTION + "</figcaption></figure>";
}
NTApp.chapterHeadArt = function (bookId, ch) {
  var ref = chapterHeadRef(bookId, ch);
  if (!ref) return "";
  var luna = chapterHeadLuna(ref.id, ref.n);
  if (luna) return luna;
  chapterHeadMergeAlt();
  var altTxt = ref.id === "JHN" ? (JOHN_HEAD_ALT["JHN" + ref.n] || "") : bookHeadAltText(ref.id, ref.n);
  if (NTApp.esc) altTxt = NTApp.esc(altTxt);
  return '<svg class="illo chapter-head" viewBox="0 0 240 120" fill="none" role="img" aria-label="' + altTxt + '" focusable="false">' + ref.body + "</svg>";
};
function chapterHeadLunaAlt(id, n) {
  var key = id + "|" + n;
  return Object.prototype.hasOwnProperty.call(LUNA_CHAPTER_IMAGES, key) ? LUNA_CHAPTER_IMAGES[key].alt : null;
}
NTApp.chapterHeadAlt = function (bookId, ch) {
  var id = String(bookId || "").toUpperCase();
  var n = Number(ch);
  if (n !== Math.floor(n) || n < 1) return "";
  var max = BOOK_CHAPTERS[id];
  if (!max || n > max) return "";
  var lunaAlt = chapterHeadLunaAlt(id, n);
  if (lunaAlt !== null) return lunaAlt;
  return id === "JHN" ? (JOHN_HEAD_ALT["JHN" + n] || "") : bookHeadAltText(id, n);
};
/* US-041 hand-SVG slice. BLOCKED remainder: EPIC acceptance asks for real
   licensed photographs (Pool of Bethesda) and a manuscript facsimile
   (Mark 16 longer ending) with photographer/archive credit+licence. Luna
   batch-1 WebP concepts now exist in assets/img-luna/ and are wired below
   (see LUNA_IMAGES), but they are unapproved concepts (manifest
   approved:false), not licence-verified assets, so that literal acceptance
   is still NOT met here; it needs externally sourced, licence-checked
   files. What ships instead, in the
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
  if (/bethesda/i.test(String(name || ""))) return lunaImg(LUNA_IMAGES.bethesda, "illo place-art");
  var key = NTApp.placeMotifFor(name, tags);
  var body = PLACE_MOTIFS[key] || PLACE_MOTIFS.town;
  return placeArtWrap(body, "Illustration of " + (name || "place") + ": " + key + " scene motif.");
};
NTApp.placeArtFigure = function (name, tags) {
  var art = NTApp.placeArt(name, tags);
  var credit = art.indexOf("<" + "img") === 0 ? "Concept illustration — not a photograph." : NTApp.placeArtCredit();
  return "<figure>" + art + "<figcaption>" + escAlt(credit) + "</figcaption></figure>";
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
  if (String(key || "") === "MRK|16|9") return lunaImg(LUNA_IMAGES.manuscript, "illo place-art");
  var v = VARIANT_ART[String(key || "")];
  if (!v) return "";
  return placeArtWrap(VARIANT_MOTIFS[v.motif], "Manuscript-page medallion illustration for " + v.label + ". " + NTApp.placeArtCredit() + " Not a facsimile photograph.");
};
NTApp.variantArtKeys = function () { return Object.keys(VARIANT_ART); };
/* Named helpers for Luna scenes:
   parableArt matches the TEACHINGS title "Good Samaritan" (Luke 10:25-37);
   characterArt matches the CHARACTERS names "Peter"/"Paul"/"John" exactly
   (bare medallion image tag, mirroring batch 1; a future characters caller
   adds any visible caption, as views-teachings.js does for parableArt);
   teachingsSpotArt matches the section name "teachings" (or no argument)
   and returns a <figure> with the same visible caption as chapter heads,
   since no Teachings caller exists to add one; parallelsSpotArt mirrors
   it for "parallels" and IS called (guarded) from views-parallels.js.
   All return "" for anything else so callers can use them unguarded. */
NTApp.parableArt = function (title) {
  if (!/good samaritan/i.test(String(title || ""))) return "";
  return lunaImg(LUNA_IMAGES.samaritan, "illo scene-art", "max-width:480px;width:100%;height:auto");
};
NTApp.characterArt = function (name) {
  var n = String(name || "").trim().toLowerCase();
  if (n === "peter") return lunaImg(LUNA_IMAGES.peterMedallion, "luna-medallion", "width:96px;max-width:100%;height:auto");
  if (n === "paul") return lunaImg(LUNA_IMAGES.paulMedallion, "luna-medallion", "width:96px;max-width:100%;height:auto");
  if (n === "john") return lunaImg(LUNA_IMAGES.johnMedallion, "luna-medallion", "width:96px;max-width:100%;height:auto");
  return "";
};
NTApp.teachingsSpotArt = function (section) {
  if (section && String(section).trim().toLowerCase() !== "teachings") return "";
  return '<figure class="teachings-spot">' + lunaImg(LUNA_IMAGES.teachingsSpot, "illo teachings-spot") + "<figcaption>" + LUNA_CHAPTER_CAPTION + "</figcaption></figure>";
};
NTApp.parallelsSpotArt = function (section) {
  if (section && String(section).trim().toLowerCase() !== "parallels") return "";
  return '<figure class="parallels-spot">' + lunaImg(LUNA_IMAGES.parallelsSpot, "illo parallels-spot", "max-width:480px;width:100%;height:auto") + "<figcaption>" + LUNA_CHAPTER_CAPTION + "</figcaption></figure>";
};
