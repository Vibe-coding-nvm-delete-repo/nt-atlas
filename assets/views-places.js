"use strict";
/* Places tab: NT geography in words. Tag filters (must match every selected tag), sortable Place/Importance headers, live count. Updates touch only the table body. */
window.NTApp = window.NTApp || {};
var PLACE_TAG_ORDER = ["Jerusalem area", "Galilee", "Judea & Jordan", "Samaria", "Levant coast & Syria",
  "Greece", "Turkey & Asia", "Italy & Rome", "Islands", "Sea & coast",
  "Jesus' ministry", "Paul's journeys", "Church city", "Revelation church"];
function placeSortState() {
  NTApp.state.placeSort = NTApp.state.placeSort || { key: "imp", dir: -1 };
  return NTApp.state.placeSort;
}
function sortedPlaces() {
  var s = placeSortState();
  return NTApp.PLACES.slice().sort(function (a, b) {
    if (s.key === "name") return a[0].localeCompare(b[0]) * s.dir;
    return (b[4] - a[4] || a[0].localeCompare(b[0])) * (s.dir === -1 ? 1 : -1);
  });
}
function placeTagCounts() {
  if (NTApp._placeTagCounts) return NTApp._placeTagCounts;
  var counts = {};
  NTApp.PLACES.forEach(function (p) { (p[5] || []).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; }); });
  NTApp._placeTagCounts = counts;
  return counts;
}
function placePasses(p, q, tags) {
  if (tags.length && !tags.every(function (t) { return (p[5] || []).indexOf(t) >= 0; })) return false;
  if (q && (p[0] + " " + p[1] + " " + p[2] + " " + p[3] + " " + (p[5] || []).join(" ")).toLowerCase().indexOf(q) < 0) return false;
  return true;
}
function placeArtHtml(p) {
  if (typeof NTApp.placeArtFigure !== "function") return "";
  return NTApp.placeArtFigure(p[0], p[5]) || "";
}
function placeRowHtml(p) {
  var tags = (p[5] || []).map(function (t) { return "<span class='badge'>" + NTApp.esc(t) + "</span>"; }).join(" ");
  return "<tr><td><b>" + NTApp.esc(p[0]) + "</b>" + placeArtHtml(p) + "</td><td>" + NTApp.esc(p[1]) + "</td><td>" + NTApp.esc(p[2]) +
    "</td><td>" + NTApp.esc(p[3]) + "</td><td><b>" + p[4] + "/10</b></td><td>" + tags + "</td></tr>";
}
function placeRowsHtml() {
  var q = (NTApp.state.placeQ || "").toLowerCase();
  var tags = NTApp.state.placeTags || [];
  var list = sortedPlaces().filter(function (p) { return placePasses(p, q, tags); });
  var html = list.map(placeRowHtml).join("");
  if (!list.length) html = "<tr><td colspan='6' class='muted'>No places match those filters. Clear filters to see all 60.</td></tr>";
  return { html: html, shown: list.length, total: NTApp.PLACES.length };
}
function placeIsFiltered() {
  return !!(NTApp.state.placeQ || (NTApp.state.placeTags && NTApp.state.placeTags.length));
}
function placeCountText(shown, total) {
  return placeIsFiltered() ? "Showing " + shown + " of " + total + " places" : total + " places";
}
function placeHeadHtml() {
  var s = placeSortState();
  function th(key, label) {
    var sorted = s.key === key;
    var arrow = sorted ? (s.dir === 1 ? " ↑" : " ↓") : "";
    var ariaSort = sorted ? (s.dir === 1 ? "ascending" : "descending") : "none";
    return "<th aria-sort='" + ariaSort + "'><button type='button' class='thbtn' data-plsort='" + key + "'>" +
      NTApp.esc(label) + "<span>" + arrow + "</span></button></th>";
  }
  return th("name", "Place") + "<th>Where it is now (?)</th><th>Why it matters</th><th>Key passages</th>" +
    th("imp", "Importance") + "<th>Tags</th>";
}
function placeTagChipsHtml() {
  var counts = placeTagCounts();
  var selected = NTApp.state.placeTags || [];
  return PLACE_TAG_ORDER.map(function (t) {
    var on = selected.indexOf(t) >= 0;
    return "<button type='button' class='chip' data-placetag='" + NTApp.esc(t) + "' aria-pressed='" + on + "'>" +
      NTApp.esc(t) + " <span class='muted'>" + counts[t] + "</span></button>";
  }).join(" ");
}
function refreshPlaceBody(el) {
  var built = placeRowsHtml();
  var body = el.querySelector("#placeBody");
  if (body) body.innerHTML = built.html;
  var count = el.querySelector("#placeCount");
  if (count) count.textContent = placeCountText(built.shown, built.total);
  var clear = el.querySelector("#placeClear");
  if (clear) clear.hidden = !placeIsFiltered();
}
function plSortClick(el, b) {
  var s = placeSortState();
  var key = b.dataset.plsort;
  if (s.key === key) s.dir = -s.dir;
  else { s.key = key; s.dir = key === "name" ? 1 : -1; }
  var head = el.querySelector("#placeHead");
  if (head) head.innerHTML = placeHeadHtml();
  wirePlaceSortButtons(el);
  refreshPlaceBody(el);
}
function wirePlaceSortButtons(el) {
  el.querySelectorAll("[data-plsort]").forEach(function (b) {
    b.addEventListener("click", function () { plSortClick(el, b); });
  });
}
NTApp.renderPlaces = function () {
  var el = document.getElementById("view-places");
  NTApp.state.placeTags = NTApp.state.placeTags || [];
  var built = placeRowsHtml();
  el.innerHTML = "<h2 tabindex='-1'>Places of the New Testament</h2>" +
    "<p><span id='placeCount'>" + NTApp.esc(placeCountText(built.shown, built.total)) + "</span></p>" +
    "<p class='muted'>Where it happened, in plain geography. Importance rates how much of the story happens there: 10 = Jerusalem, Rome, temple/golgotha-class centers; lower = single-episode towns.</p>" +
    "<p><input type='text' id='placeQ' style='width:min(460px,100%)' placeholder='Filter places (e.g. Greece, Galilee, island)...' value='" +
    NTApp.esc(NTApp.state.placeQ || "") + "' aria-label='Filter places'></p>" +
    "<p class='row' id='placeTags' role='group' aria-label='Filter places by tag'>" + placeTagChipsHtml() +
    " <button type='button' class='btn tonal' id='placeClear' " + (placeIsFiltered() ? "" : "hidden") + ">Clear filters</button></p>" +
    "<p class='muted'>Tap tags to filter (a place must match every selected tag). Tap Place or Importance to sort.</p>" +
    "<div class='card scrollx'><table class='wide'><thead><tr id='placeHead'>" + placeHeadHtml() + "</tr></thead>" +
    "<tbody id='placeBody'>" + built.html + "</tbody></table></div>" +
    "<p class='muted'>Where it is now (?) means the modern location or ruin a traveler would find, with one honest caveat where the exact ancient site is debated (Bethabara/Aenon, traditional tomb identifications).</p>";
  var input = el.querySelector("#placeQ");
  input.addEventListener("input", function () {
    NTApp.state.placeQ = input.value;
    refreshPlaceBody(el);
  });
  el.querySelector("#placeTags").addEventListener("click", function (e) {
    var chip = e.target.closest("[data-placetag]");
    if (!chip) return;
    var tag = chip.dataset.placetag;
    NTApp.state.placeTags = NTApp.state.placeTags || [];
    var i = NTApp.state.placeTags.indexOf(tag);
    if (i >= 0) NTApp.state.placeTags.splice(i, 1);
    else NTApp.state.placeTags.push(tag);
    chip.setAttribute("aria-pressed", i >= 0 ? "false" : "true");
    refreshPlaceBody(el);
  });
  el.querySelector("#placeClear").addEventListener("click", function () {
    NTApp.state.placeQ = "";
    NTApp.state.placeTags = [];
    input.value = "";
    el.querySelectorAll("[data-placetag]").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
    refreshPlaceBody(el);
  });
  wirePlaceSortButtons(el);
};
