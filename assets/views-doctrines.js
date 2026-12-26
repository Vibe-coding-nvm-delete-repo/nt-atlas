"use strict";
/* Core Doctrines tab: what the NT teaches on the big questions, with first passages linked to the reader. */
window.NTApp = window.NTApp || {};
function doctrinePassages(text) {
  return text.split(";").map(function (part) { return NTApp.refChip(part.trim()); }).join(" ");
}
NTApp.renderDoctrines = function () {
  var el = document.getElementById("view-doctrines");
  var chips = NTApp.DOCTRINES.map(function (d, i) {
    return "<button type='button' class='chip' data-doc='doc-" + i + "'>" + NTApp.esc(d.t) + "</button>";
  }).join(" ");
  var h = "<h2 tabindex='-1'>Core doctrines, in plain words</h2>" +
    "<p class='muted'>The big beliefs underneath all 27 books. Each card: what the NT teaches, where to start reading, and the common confusion to avoid. " +
    "These are summaries for learning, not substitutes for reading the passages.</p><p>" + chips + "</p>";
  NTApp.DOCTRINES.forEach(function (d, i) {
    h += "<div class='card' id='doc-" + i + "' style='scroll-margin-top:180px'><h3>" + NTApp.esc(d.t) + "</h3>" +
      "<p>" + NTApp.esc(d.w) + "</p>" +
      "<p><b>Start:</b> " + doctrinePassages(d.p) + "</p>" +
      "<p class='muted'><b>Watch out:</b> " + NTApp.esc(d.c) + "</p></div>";
  });
  el.innerHTML = h;
  el.querySelectorAll("[data-doc]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = document.getElementById(b.dataset.doc);
      if (t) t.scrollIntoView({ block: "start" });
    });
  });
  NTApp.wireOpenChips(el);
};
