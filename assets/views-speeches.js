"use strict";
/* Acts speeches tab (US-035): searchable index of the set-piece addresses in Acts, in canonical order,
   so the same gospel can be compared as it is argued to different hearers. */
window.NTApp = window.NTApp || {};
function speechText(sp) {
  return (sp.t + " " + sp.r + " " + sp.sp + " " + sp.aud + " " + sp.n + " " + sp.th).toLowerCase();
}
function speechThemes(sp) {
  return String(sp.th || "").split(",").map(function (t) { return t.trim(); }).filter(Boolean).map(function (t) {
    return "<span class='statpill'>" + NTApp.esc(t) + "</span>";
  }).join(" ");
}
function speechRefs(sp) {
  return sp.r ? "<p><b>Passage:</b> " + NTApp.refChip(sp.r) + "</p>" : "";
}
function speechCard(sp, open) {
  return "<details class='card speech-card'" + (open ? " open" : "") + "><summary><b>" + NTApp.esc(sp.t) + "</b></summary>" +
    "<p><b>Speaker:</b> " + NTApp.esc(sp.sp) + " &middot; <b>Audience:</b> " + NTApp.esc(sp.aud) + "</p>" +
    "<p>" + NTApp.esc(sp.n) + "</p>" + speechRefs(sp) +
    (speechThemes(sp) ? "<p>" + speechThemes(sp) + "</p>" : "") + "</details>";
}
function speechMatches(sp, query) {
  if (!query) return true;
  var text = speechText(sp);
  return query.split(/\s+/).every(function (tok) { return text.indexOf(tok) >= 0; });
}
function speechesHtml(query) {
  var list = (NTApp.ACT_SPEECHES || []).filter(function (sp) { return speechMatches(sp, query); });
  if (!list.length) {
    return { html: "<p class='muted'>No speeches match that search. Clear it to see all " + (NTApp.ACT_SPEECHES || []).length + ".</p>", shown: 0 };
  }
  var first = true;
  var html = list.map(function (sp) { var open = !!query && first; first = false; return speechCard(sp, open); }).join("");
  return { html: html, shown: list.length };
}
function speechesCountText(shown, query) {
  var total = (NTApp.ACT_SPEECHES || []).length;
  return query ? "Showing " + shown + " of " + total + " speeches" : total + " speeches, in the order they occur in Acts";
}
function refreshSpeeches(el, input) {
  var query = (input.value || "").trim().toLowerCase();
  var built = speechesHtml(query);
  var body = el.querySelector("#speechBody");
  if (body) body.innerHTML = built.html;
  var count = el.querySelector("#speechCount");
  if (count) count.textContent = speechesCountText(built.shown, query);
  NTApp.wireOpenChips(el);
}
NTApp.renderSpeeches = function (el) {
  el = el || document.getElementById("view-speeches");
  if (!el) return;
  var built = speechesHtml("");
  el.innerHTML = "<h2 tabindex='-1'>Speeches in Acts, argued to different hearers</h2>" +
    "<p class='muted'>Acts tells one gospel many times, each time shaped for the room: Peter to pilgrims, to the temple crowd, and to a Roman officer's household; Stephen and Paul before councils and kings. " +
    "Each entry names the speaker and audience, sums up the argument — its claim, the Scripture it leans on, and how hearers respond — and tags its themes, in the order they occur in Acts. Tap a passage to open it.</p>" +
    "<p><label for='speechQ'>Search speeches</label> " +
    "<input type='text' id='speechQ' style='width:min(460px,100%)' placeholder='Search e.g. Athens, Cornelius, resurrection, farewell...'></p>" +
    "<p><span id='speechCount' role='status'>" + NTApp.esc(speechesCountText(built.shown, "")) + "</span></p>" +
    "<div id='speechBody'>" + built.html + "</div>" +
    "<p class='muted'>Follow one speaker across the book — Peter in Acts 2–5 and again in Acts 10–11, Paul from Pisidian Antioch to Agrippa — and watch the same claims retold for each new audience.</p>";
  var input = el.querySelector("#speechQ");
  var spT = null;
  input.addEventListener("input", function () { clearTimeout(spT); spT = setTimeout(function () { refreshSpeeches(el, input); }, 300); });
  NTApp.wireOpenChips(el);
};
