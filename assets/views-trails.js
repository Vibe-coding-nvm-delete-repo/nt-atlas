"use strict";
/* Theme trails tab (US-027): curated trails in NTApp.THEME_TRAILS (theme-trails.js),
   each rendered with NTApp.trailHtml(id) inside a card. Follows the views-speeches.js
   pattern: searchable <details class="card"> list, first shown card open. */
window.NTApp = window.NTApp || {};

function trailsViewEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function trailsViewList() {
  return NTApp.THEME_TRAILS || [];
}
function trailsViewText(tr) {
  var stops = (tr.stops || []).map(function (st) { return st.r + " " + st.n; }).join(" ");
  return (tr.t + " " + tr.d + " " + stops).toLowerCase();
}
function trailsViewMatches(tr, query) {
  if (!query) return true;
  var text = trailsViewText(tr);
  return query.split(/\s+/).every(function (tok) { return text.indexOf(tok) >= 0; });
}
function trailsViewCard(tr, open) {
  var count = (tr.stops || []).length;
  var body = NTApp.trailHtml ? NTApp.trailHtml(tr.id) : "";
  return "<details class='card trail-card' data-trail-card='" + trailsViewEsc(tr.id) + "'" + (open ? " open" : "") + ">" +
    "<summary><b>" + trailsViewEsc(tr.t) + "</b> <span class='muted'>(" + count + " stops)</span></summary>" +
    body + "</details>";
}
function trailsViewHtml(query) {
  var all = trailsViewList();
  var list = all.filter(function (tr) { return trailsViewMatches(tr, query); });
  if (!list.length) {
    return { html: "<p class='muted'>No theme trails match '" + trailsViewEsc(query) + "'. Clear the search to see all " + all.length + ".</p>", shown: 0 };
  }
  var first = true;
  var html = list.map(function (tr) { var open = first; first = false; return trailsViewCard(tr, open); }).join("");
  return { html: html, shown: list.length };
}
function trailsCountText(shown, query) {
  var total = trailsViewList().length;
  return query ? "Showing " + shown + " of " + total + " theme trails" : total + " theme trails, each following one thread from its Old Testament roots to Revelation";
}
function refreshTrailsView(el, input) {
  var query = (input.value || "").trim().toLowerCase();
  var built = trailsViewHtml(query);
  var body = el.querySelector("#trailBody");
  if (body) body.innerHTML = built.html;
  var count = el.querySelector("#trailCount");
  if (count) count.textContent = trailsCountText(built.shown, query);
  NTApp.wireOpenChips(el);
}
NTApp.renderTrails = function (el) {
  el = el || document.getElementById("view-trails");
  if (!el) return;
  var built = trailsViewHtml("");
  el.innerHTML = "<h2 tabindex='-1'>Theme trails through the whole New Testament</h2>" +
    "<p class='muted'>Follow one thread at a time — New Exodus, God's temple presence, the suffering Servant, the kingdom, and more — from its Old Testament roots through the Gospels and letters to Revelation. Grey references are Old Testament roots, shown as plain text, not links.</p>" +
    "<p><label for='trailQ'>Search theme trails</label> " +
    "<input type='text' id='trailQ' style='width:min(460px,100%)' placeholder='Search e.g. exodus, temple, servant, kingdom...'></p>" +
    "<p><span id='trailCount' role='status'>" + trailsViewEsc(trailsCountText(built.shown, "")) + "</span></p>" +
    "<div id='trailBody'>" + built.html + "</div>";
  var input = el.querySelector("#trailQ");
  var timer = null;
  if (input) {
    input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { refreshTrailsView(el, input); }, 250);
    });
  }
  NTApp.wireOpenChips(el);
};
