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
