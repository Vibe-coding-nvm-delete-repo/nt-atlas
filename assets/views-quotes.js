"use strict";
/* OT quotes tab: where each NT quotation or echo comes from in the Old Testament, tiered
   (Tier 1 direct quote, Tier 2 citation, Tier 3 allusion/echo; see quote-tiers.js).
   NT side links to the verse; text only (no OT in this app). */
window.NTApp = window.NTApp || {};
function quoteTierInfo(idx) {
  var all = NTApp.QUOTE_TIERS || [];
  var t = all[idx];
  return t && (t.tier === 1 || t.tier === 2 || t.tier === 3) ? t : null;
}
function quoteTierCounts() {
  var c = { all: 0, "1": 0, "2": 0, "3": 0 };
  (NTApp.OT_QUOTES || []).forEach(function (_row, i) {
    c.all++;
    var t = quoteTierInfo(i);
    if (t) c[String(t.tier)]++;
  });
  return c;
}
function quoteTierFilter() {
  var v = String((NTApp.state && NTApp.state.quoteTier) || "all");
  return ["1", "2", "3"].indexOf(v) >= 0 ? v : "all";
}
function quoteTierName(info) {
  if (!info) return "No tier";
  return (NTApp.QUOTE_TIER_NAMES || {})[info.tier] || info.label || "Tier " + info.tier;
}
function quoteCountText(shown, total) {
  var tier = quoteTierFilter();
  var filtered = !!NTApp.state.quoteQ || tier !== "all";
  var text = filtered ? "Showing " + shown + " of " + total + " connections" : total + " connections";
  return tier !== "all" ? text + " · Tier " + tier : text;
}
function quoteMatches(row, info, q) {
  if (!q) return true;
  var hay = row[0] + " " + row[1] + " " + row[2] + " " + (info ? info.label + " " + info.why + " " + info.context : "");
  return hay.toLowerCase().indexOf(q) >= 0;
}
function quoteBadgeHtml(info) {
  if (!info) return "<span class='badge' style='color:var(--ink)'>No tier</span>";
  return "<span class='badge' style='color:var(--ink)'>Tier " + info.tier + " · " + NTApp.esc(info.label || quoteTierName(info)) + "</span>";
}
function quoteRowHtml(item) {
  var row = item.row, info = item.info;
  var tierCell = quoteBadgeHtml(info);
  if (info) tierCell += "<div class='muted'>" + NTApp.esc(info.why) + "</div>";
  var conn = NTApp.esc(row[2]);
  if (info && info.context) conn += "<div class='muted'>In its OT setting: " + NTApp.esc(info.context) + "</div>";
  return "<tr data-qidx='" + item.idx + "' data-tier='" + (info ? info.tier : "") + "'><td>" + NTApp.refChip(row[0]) +
    "</td><td>" + NTApp.esc(row[1]) + "</td><td>" + conn + "</td><td>" + tierCell + "</td></tr>";
}
function quoteFilteredItems() {
  var q = (NTApp.state.quoteQ || "").toLowerCase();
  var tier = quoteTierFilter();
  var items = [];
  NTApp.OT_QUOTES.forEach(function (row, i) {
    var info = quoteTierInfo(i);
    if (tier !== "all" && (!info || String(info.tier) !== tier)) return;
    if (!quoteMatches(row, info, q)) return;
    items.push({ row: row, info: info, idx: i });
  });
  items.sort(function (a, b) {
    return ((a.info ? a.info.tier : 9) - (b.info ? b.info.tier : 9)) || (a.idx - b.idx);
  });
  return items;
}
function quoteRowsHtml() {
  var items = quoteFilteredItems();
  var rows = "", last = null;
  items.forEach(function (item) {
    var t = item.info ? item.info.tier : 0;
    if (t !== last) {
      var n = items.filter(function (x) { return (x.info ? x.info.tier : 0) === t; }).length;
      var name = t ? quoteTierName(item.info) : "No tier";
      rows += "<tr class='quotegroup'><th scope='rowgroup' colspan='4' style='text-align:left'><b>" + (t ? "Tier " + t + " — " : "") + NTApp.esc(name) + "</b> <span class='muted'>(" + n + " shown)</span></th></tr>";
      last = t;
    }
    rows += quoteRowHtml(item);
  });
  if (!rows) rows = "<tr><td colspan='4' class='muted'>No connections match. " + (quoteTierFilter() !== "all" ? "Clear the tier filter" : "Clear the search") + " to see all " + NTApp.OT_QUOTES.length + ".</td></tr>";
  return { html: rows, shown: items.length, total: NTApp.OT_QUOTES.length };
}
function quoteTierChipsHtml() {
  var c = quoteTierCounts();
  var sel = quoteTierFilter();
  var defs = [["all", "All", c.all], ["1", "Tier 1 · Direct quote", c["1"]], ["2", "Tier 2 · Citation", c["2"]], ["3", "Tier 3 · Allusion / echo", c["3"]]];
  return defs.map(function (d) {
    return "<button type='button' class='chip' data-quotetier='" + d[0] + "' aria-pressed='" + (sel === d[0]) + "'>" +
      NTApp.esc(d[1]) + " <span class='muted'>" + d[2] + "</span></button>";
  }).join(" ");
}
function refreshQuoteBody(el) {
  var built = quoteRowsHtml();
  var body = el.querySelector("#quoteBody");
  if (body) body.innerHTML = built.html;
  var count = el.querySelector("#quoteCount");
  if (count) count.textContent = quoteCountText(built.shown, built.total);
  el.querySelectorAll("[data-quotetier]").forEach(function (chip) {
    chip.setAttribute("aria-pressed", chip.dataset.quotetier === quoteTierFilter() ? "true" : "false");
  });
  NTApp.wireOpenChips(el);
}
NTApp.renderQuotes = function () {
  var el = document.getElementById("view-quotes");
  var built = quoteRowsHtml();
  el.innerHTML = "<h2 tabindex='-1'>Old Testament quotes in the New Testament</h2>" +
    "<p><span id='quoteCount' role='status'>" + NTApp.esc(quoteCountText(built.shown, built.total)) + "</span></p>" +
    "<p class='muted'>The New Testament writers quote or echo the Old Testament constantly, usually to show Jesus and the church standing in a story God told long before. " +
    "Tap a New Testament reference to open that verse here; the Old Testament side is text only, since this app carries the 27 New Testament books.</p>" +
    "<p class='muted'>Tiers: <b>1 Direct quote</b> is sustained close wording, usually with a formula such as fulfilled or it is written. " +
    "<b>2 Citation</b> invokes an identifiable passage but shortens, adapts or paraphrases it. <b>3 Allusion / echo</b> carries over only a phrase, image or pattern.</p>" +
    "<p id='quoteTierChips'>" + quoteTierChipsHtml() + "</p>" +
    "<p><input type='text' id='quoteQ' style='width:min(460px,100%)' placeholder='Filter by book or keyword (e.g. Isaiah, Psalm 2, cornerstone)...' value='" +
    NTApp.esc(NTApp.state.quoteQ || "") + "' aria-label='Filter OT quotes'></p>" +
    "<div class='card scrollx'><table class='wide quotesrow'><thead><tr><th scope='col'>New Testament</th><th scope='col'>Old Testament source</th><th scope='col'>The connection</th><th scope='col'>Tier</th></tr></thead>" +
    "<tbody id='quoteBody'>" + built.html + "</tbody></table></div>" +
    "<p class='muted'>Shortest version: follow the Isaiah thread (the Servant, the suffering king, the coming light) and Psalm 2. Most NT sermons stand on those two.</p>";
  var input = el.querySelector("#quoteQ");
  var jqT = null;
  input.addEventListener("input", function () {
    NTApp.state.quoteQ = input.value;
    clearTimeout(jqT); jqT = setTimeout(function () { refreshQuoteBody(el); }, 300);
  });
  el.querySelector("#quoteTierChips").addEventListener("click", function (e) {
    var chip = e.target.closest("[data-quotetier]");
    if (!chip) return;
    NTApp.state.quoteTier = chip.dataset.quotetier;
    refreshQuoteBody(el);
  });
  NTApp.wireOpenChips(el);
};
