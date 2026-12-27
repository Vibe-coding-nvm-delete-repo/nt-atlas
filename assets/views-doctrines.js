"use strict";
/* Core Doctrines tab: what the NT teaches on the big questions, with first passages linked to the reader. */
window.NTApp = window.NTApp || {};
function doctrinePassages(text) {
  return text.split(";").map(function (part) { return NTApp.refChip(part.trim()); }).join(" ");
}
var GLOSSARY_ALIASES = {
  justification: ["justification", "justified", "justify", "justifies"],
  sanctification: ["sanctification", "sanctified", "sanctify"],
  propitiation: ["propitiation"],
  expiation: ["expiation"],
  election: ["election", "elect"],
  adoption: ["adoption", "adopted"],
  redemption: ["redemption", "redeemed", "redeem"],
  reconciliation: ["reconciliation", "reconciled", "reconciling", "reconcile"],
  imputation: ["imputation", "imputed"],
  regeneration: ["regeneration", "regenerates", "regenerated"],
  perseverance: ["perseverance", "persevere", "perseveres"],
  mediator: ["mediator"],
  atonement: ["atonement"],
  grace: ["grace"],
  faith: ["faith"],
  repentance: ["repentance", "repent", "repents"],
};
function glossaryWords(text) {
  var seen = {};
  (String(text).toLowerCase().match(/[a-z]+/g) || []).forEach(function (w) { seen[w] = true; });
  return seen;
}
function termMentioned(term, words) {
  var names = GLOSSARY_ALIASES[term.slug] || [term.slug];
  return names.some(function (n) { return words[n]; });
}
function doctrineGlossaryTerms(d, terms) {
  var words = glossaryWords(d.t + " " + d.w + " " + d.c);
  return terms.filter(function (g) { return termMentioned(g, words); });
}
function glossaryChips(d, terms) {
  var hits = doctrineGlossaryTerms(d, terms);
  if (!hits.length) return "";
  var chips = hits.map(function (g) {
    return "<a class='chip' href='#glossary-" + NTApp.esc(g.slug) + "' data-glossary='glossary-" + NTApp.esc(g.slug) + "'>Key word: " + NTApp.esc(g.term) + "</a>";
  }).join(" ");
  return "<p><b>Key words:</b> " + chips + "</p>";
}
function glossaryEntry(g) {
  return "<details id='glossary-" + NTApp.esc(g.slug) + "' style='scroll-margin-top:180px'><summary tabindex='-1'><b>" + NTApp.esc(g.term) + "</b></summary>" +
    "<p>" + NTApp.esc(g.def) + "</p>" +
    "<p class='muted'>" + NTApp.esc(g.confusion) + "</p></details>";
}
function glossarySection(terms) {
  if (!terms.length) return "";
  return "<div class='card' id='glossary'><h3>Key words</h3>" +
    "<p class='muted'>Plain definitions for the doctrine words used on this page. Tap a word to open its entry.</p>" +
    terms.map(glossaryEntry).join("") + "</div>";
}
NTApp.renderDoctrines = function () {
  var el = document.getElementById("view-doctrines");
  var terms = NTApp.GLOSSARY_TERMS || [];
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
      glossaryChips(d, terms) +
      "<p class='muted'><b>Watch out:</b> " + NTApp.esc(d.c) + "</p></div>";
  });
  h += glossarySection(terms);
  el.innerHTML = h;
  el.querySelectorAll("[data-doc]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = document.getElementById(b.dataset.doc);
      if (t) t.scrollIntoView({ block: "start" });
    });
  });
  el.querySelectorAll("[data-glossary]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      var t = document.getElementById(a.dataset.glossary);
      if (!t) return;
      t.open = true;
      e.preventDefault();
      t.scrollIntoView({ block: "start" });
      var s = t.querySelector("summary");
      if (s && s.focus) s.focus();
    });
  });
  var h0 = (window.location.hash || "").slice(1);
  var t0 = h0 ? document.getElementById(h0) : null;
  if (t0 && t0.tagName === "DETAILS") t0.open = true;
  NTApp.wireOpenChips(el);
};
