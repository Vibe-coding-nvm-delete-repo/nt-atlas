"use strict";
/* Difficult passages tab (US-020): searchable library of flagged hard texts, each with why it is
   hard and how to handle it, main readings stated fairly. Follows the views-symbols.js pattern. */
window.NTApp = window.NTApp || {};
function difficultEntries() {
  return Object.keys(NTApp.DIFFICULT || {}).map(function (key) {
    var p = key.split("|");
    return { key: key, book: p[0], ch: +p[1], start: +p[2], e: NTApp.DIFFICULT[key] };
  });
}
function difficultRefText(entry) {
  return NTApp.refText(entry.book, entry.ch, entry.start);
}
function difficultText(entry) {
  return (entry.e.t + " " + entry.e.w + " " + entry.e.h + " " + difficultRefText(entry) + " " + entry.key).toLowerCase();
}
function difficultMatches(entry, query) {
  return !query || difficultText(entry).indexOf(query) >= 0;
}
function difficultCard(entry, open) {
  return "<details class='card difficult-card'" + (open ? " open" : "") + "><summary><b>" +
    NTApp.esc(entry.e.t) + "</b> <span class='muted'>(" + NTApp.esc(difficultRefText(entry)) + ")</span></summary>" +
    "<p><b>Why it is hard.</b> " + NTApp.esc(entry.e.w) + "</p>" +
    "<p><b>How to handle it.</b> " + NTApp.esc(entry.e.h) + "</p>" +
    "<p><b>Passage:</b> " + NTApp.refChip(difficultRefText(entry)) + "</p></details>";
}
function difficultHtml(query) {
  var list = difficultEntries().filter(function (entry) { return difficultMatches(entry, query); });
  if (!list.length) {
    return { html: "<p class='muted'>No difficult passages match that search. Clear it to see all " + difficultEntries().length + ".</p>", shown: 0 };
  }
  var first = true;
  var html = list.map(function (entry) { var open = !!query && first; first = false; return difficultCard(entry, open); }).join("");
  return { html: html, shown: list.length };
}
function difficultCountText(shown, query) {
  var total = difficultEntries().length;
  return query ? "Showing " + shown + " of " + total + " difficult passages" : total + " difficult passages, each with its main readings and a teaching caution";
}
function refreshDifficult(el, input) {
  var query = (input.value || "").trim().toLowerCase();
  var built = difficultHtml(query);
  var body = el.querySelector("#difficultBody");
  if (body) body.innerHTML = built.html;
  var count = el.querySelector("#difficultCount");
  if (count) count.textContent = difficultCountText(built.shown, query);
  NTApp.wireOpenChips(el);
}
NTApp.renderDifficult = function (el) {
  el = el || document.getElementById("view-difficult");
  if (!el) return;
  var built = difficultHtml("");
  el.innerHTML = "<h2 tabindex='-1'>Difficult passages, handled honestly</h2>" +
    "<p class='muted'>Some texts trouble even faithful readers: head coverings and commanded silence, slavery texts, Judas's two deaths, a census that will not sit still, and hard words about judgment, divorce, and hardening. Each entry says why the passage is hard, states the main readings fairly with their texts, and ends with a teaching caution you can use in the room. Tap a passage to open it.</p>" +
    "<p><label for='difficultQ'>Search difficult passages</label> " +
    "<input type='text' id='difficultQ' style='width:min(460px,100%)' placeholder='Search e.g. Judas, slavery, divorce, census, submit...'></p>" +
    "<p><span id='difficultCount' role='status'>" + NTApp.esc(difficultCountText(built.shown, "")) + "</span></p>" +
    "<div id='difficultBody'>" + built.html + "</div>" +
    "<p class='muted'>A steady way to teach any of these: read the whole section first, name the difficulty before resolving it, present both readings with their evidence, and leave room for hearers the text touches personally.</p>";
  var input = el.querySelector("#difficultQ");
  input.addEventListener("input", function () { refreshDifficult(el, input); });
  NTApp.wireOpenChips(el);
};
