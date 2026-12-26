"use strict";
/* OT quotes tab: where each NT quotation or echo comes from in the Old Testament. NT side links to the verse; text only (no OT in this app). */
window.NTApp = window.NTApp || {};
function quoteCountText(shown, total) {
  return NTApp.state.quoteQ ? "Showing " + shown + " of " + total + " connections" : total + " connections";
}
function quoteRowsHtml() {
  var q = (NTApp.state.quoteQ || "").toLowerCase();
  var rows = "";
  NTApp.OT_QUOTES.forEach(function (row) {
    if (q && (row[0] + " " + row[1] + " " + row[2]).toLowerCase().indexOf(q) < 0) return;
    rows += "<tr><td>" + NTApp.refChip(row[0]) + "</td><td>" + NTApp.esc(row[1]) + "</td><td>" + NTApp.esc(row[2]) + "</td></tr>";
  });
  var shown = rows ? NTApp.OT_QUOTES.filter(function (row) {
    return !q || (row[0] + " " + row[1] + " " + row[2]).toLowerCase().indexOf(q) >= 0;
  }).length : 0;
  if (!rows) rows = "<tr><td colspan='3' class='muted'>No connections match that filter. Clear it to see all " + NTApp.OT_QUOTES.length + ".</td></tr>";
  return { html: rows, shown: shown, total: NTApp.OT_QUOTES.length };
}
function refreshQuoteBody(el) {
  var built = quoteRowsHtml();
  var body = el.querySelector("#quoteBody");
  if (body) body.innerHTML = built.html;
  var count = el.querySelector("#quoteCount");
  if (count) count.textContent = quoteCountText(built.shown, built.total);
  NTApp.wireOpenChips(el);
}
NTApp.renderQuotes = function () {
  var el = document.getElementById("view-quotes");
  var built = quoteRowsHtml();
  el.innerHTML = "<h2 tabindex='-1'>Old Testament quotes in the New Testament</h2>" +
    "<p><span id='quoteCount'>" + NTApp.esc(quoteCountText(built.shown, built.total)) + "</span></p>" +
    "<p class='muted'>The New Testament writers quote or echo the Old Testament constantly, usually to show Jesus and the church standing in a story God told long before. " +
    "Tap a New Testament reference to open that verse here; the Old Testament side is text only, since this app carries the 27 New Testament books.</p>" +
    "<p><input type='text' id='quoteQ' style='width:min(460px,100%)' placeholder='Filter by book or keyword (e.g. Isaiah, Psalm 2, cornerstone)...' value='" +
    NTApp.esc(NTApp.state.quoteQ || "") + "' aria-label='Filter OT quotes'></p>" +
    "<div class='card scrollx'><table class='wide quotesrow'><thead><tr><th>New Testament</th><th>Old Testament source</th><th>The connection</th></tr></thead>" +
    "<tbody id='quoteBody'>" + built.html + "</tbody></table></div>" +
    "<p class='muted'>Shortest version: follow the Isaiah thread (the Servant, the suffering king, the coming light) and Psalm 2. Most NT sermons stand on those two.</p>";
  var input = el.querySelector("#quoteQ");
  input.addEventListener("input", function () {
    NTApp.state.quoteQ = input.value;
    refreshQuoteBody(el);
  });
  NTApp.wireOpenChips(el);
};
