"use strict";
/* Decorative inline SVG illustrations (geometric, minimal). Classes: .a = accent fill, .s = soft fill, .l = line stroke. */
window.NTApp = window.NTApp || {};
function illoWrap(body, viewBox) {
  return '<svg class="illo" viewBox="' + viewBox + '" fill="none" aria-hidden="true" focusable="false">' + body + "</svg>";
}
NTApp.illo = function (name) {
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
