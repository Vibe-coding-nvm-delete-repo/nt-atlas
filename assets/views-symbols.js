"use strict";
/* Revelation symbols tab (US-018): searchable glossary of Revelation's pictures, with main readings side by side. */
window.NTApp = window.NTApp || {};
function symbolText(sym) {
  return (sym.s + " " + sym.d + " " + (sym.r || []).join(" ")).toLowerCase();
}
function symbolRefs(sym) {
  var refs = (sym.r || []).map(function (r) { return NTApp.refChip(r); }).join(" ");
  return refs ? "<p><b>Key passages:</b> " + refs + "</p>" : "";
}
function symbolCard(sym, open) {
  return "<details class='card symbol-card'" + (open ? " open" : "") + "><summary><b>" + NTApp.esc(sym.s) + "</b></summary>" +
    "<p>" + NTApp.esc(sym.d) + "</p>" + symbolRefs(sym) + "</details>";
}
function symbolMatches(sym, query) {
  return !query || symbolText(sym).indexOf(query) >= 0;
}
function symbolsHtml(query) {
  var list = (NTApp.REV_SYMBOLS || []).filter(function (sym) { return symbolMatches(sym, query); });
  if (!list.length) {
    return { html: "<p class='muted'>No symbols match that search. Clear it to see all " + (NTApp.REV_SYMBOLS || []).length + ".</p>", shown: 0 };
  }
  var first = true;
  var html = list.map(function (sym) { var open = !!query && first; first = false; return symbolCard(sym, open); }).join("");
  return { html: html, shown: list.length };
}
function motifLabelText(alt) {
  var clause = String(alt || "").replace(/^Illustration \(concept\):\s*/, "").split(/[,;:]/)[0].split(". ")[0].trim().replace(/\.$/, "").trim();
  if (!clause) clause = "Motif";
  if (clause.length > 48) {
    clause = clause.slice(0, 48);
    var cut = clause.lastIndexOf(" ");
    if (cut > 0) clause = clause.slice(0, cut);
    clause = clause.replace(/[\s,;:.-]+$/, "").replace(/\s+(with|by|and|a|an|the|containing|surrounded|between)$/i, "") + "…";
  }
  return clause.charAt(0).toUpperCase() + clause.slice(1);
}
function motifLegendHtml() {
  var imgs = NTApp.LUNA_IMAGES || {};
  var keys = Object.keys(imgs);
  if (!keys.length) return "";
  var items = keys.map(function (key) {
    var img = imgs[key];
    var meaning = String(img.alt || "").replace(/^Illustration \(concept\):\s*/, "").split(". ")[0];
    if (meaning && meaning.slice(-1) !== ".") meaning += ".";
    var label = motifLabelText(img.alt);
    return "<li class='motif-item'><img class='motif-thumb' src='assets/img-luna/" + img.file + "' alt='' width='" + img.width + "' height='" + img.height + "' loading='lazy' decoding='async'><span class='motif-text'><b class='motif-label'>" + NTApp.esc(label) + "</b><span class='motif-caption'>" + NTApp.esc(meaning) + "</span></span></li>";
  }).join("");
  return "<section class='card' id='motifLegend'><h3>Motif legend</h3>" +
    "<p class='muted'>Concept illustrations — symbolic artwork used in this app, not photographs or portraits.</p>" +
    "<ul class='motif-legend'>" + items + "</ul></section>";
}
function symbolsCountText(shown, query) {
  var total = (NTApp.REV_SYMBOLS || []).length;
  return query ? "Showing " + shown + " of " + total + " symbols" : total + " symbols, each with its main readings";
}
function refreshSymbols(el, input) {
  var query = (input.value || "").trim().toLowerCase();
  var built = symbolsHtml(query);
  var body = el.querySelector("#symbolBody");
  if (body) body.innerHTML = built.html;
  var count = el.querySelector("#symbolCount");
  if (count) count.textContent = symbolsCountText(built.shown, query);
  NTApp.wireOpenChips(el);
}
NTApp.renderSymbols = function (el) {
  el = el || document.getElementById("view-symbols");
  if (!el) return;
  var built = symbolsHtml("");
  el.innerHTML = "<h2 tabindex='-1'>Revelation symbols, in plain words</h2>" +
    "<p class='muted'>Beasts, horns, crowns, the mark and 666 mean little until you see the pictures behind them. Each entry gives the picture in plain language and, where readers disagree, the main interpretation families side by side — so you can recognise options instead of being captured by one confidently taught scheme. Tap a passage to open it.</p>" +
    "<p><label for='symbolQ'>Search symbols</label> " +
    "<input type='text' id='symbolQ' style='width:min(460px,100%)' placeholder='Search e.g. beast, 666, temple, bride...'></p>" +
    "<p><span id='symbolCount' role='status'>" + NTApp.esc(symbolsCountText(built.shown, "")) + "</span></p>" +
    "<div id='symbolBody'>" + built.html + "</div>" + motifLegendHtml() +
    "<p class='muted'>A short way to follow the book: watch what changes hands — crowns cast down, a scroll opened by a slain Lamb, a city that is also a bride. The pictures argue with each other before they argue with us.</p>";
  var input = el.querySelector("#symbolQ");
  input.addEventListener("input", function () { refreshSymbols(el, input); });
  NTApp.wireOpenChips(el);
};
