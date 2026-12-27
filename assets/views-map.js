"use strict";
/* Places map tab (US-032): offline inline-SVG schematic map of the 60 places.
   The SVG base (bands, seas, routes) is aria-hidden; dots are focusable
   buttons, and the searchable list below is the primary accessible path. */
window.NTApp = window.NTApp || {};
function mapCoordByName() {
  var by = {};
  (NTApp.PLACE_COORDS || []).forEach(function (c) { by[c[0]] = c; });
  return by;
}
function mapPlaceByName() {
  var by = {};
  (NTApp.PLACES || []).forEach(function (p) { by[p[0]] = p; });
  return by;
}
function mapMotionAllowed() {
  return !window.matchMedia || !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function mapLabelOffset(anchor) {
  var o = { n: [0, -10, "middle"], s: [0, 18, "middle"], e: [10, 4, "start"],
    w: [-10, 4, "end"], ne: [8, -8, "start"], nw: [-8, -8, "end"],
    se: [8, 14, "start"], sw: [-8, 14, "end"] };
  return o[anchor] || o.e;
}
function mapBaseSvg() {
  var svg = "<rect x='0' y='0' width='1000' height='700' fill='currentColor' fill-opacity='0.05'/>";
  svg += (NTApp.MAP_BANDS || []).map(function (b) {
    return "<rect x='" + b[1] + "' y='" + b[2] + "' width='" + b[3] + "' height='" + b[4] +
      "' rx='14' fill='currentColor' fill-opacity='0.07' stroke='currentColor' stroke-opacity='0.25'/>" +
      "<text x='" + b[5] + "' y='" + b[6] + "' font-size='13' font-weight='700' fill='currentColor' fill-opacity='0.55'>" + NTApp.esc(b[0]) + "</text>";
  }).join("");
  svg += "<text x='150' y='440' font-size='15' font-style='italic' fill='currentColor' fill-opacity='0.45'>Mediterranean Sea</text>" +
    "<text x='255' y='140' font-size='12' font-style='italic' fill='currentColor' fill-opacity='0.45'>Aegean Sea</text>" +
    "<ellipse cx='622' cy='262' rx='26' ry='34' fill='currentColor' fill-opacity='0.18'/>" +
    "<ellipse cx='652' cy='525' rx='22' ry='50' fill='currentColor' fill-opacity='0.18'/>" +
    "<text x='652' y='530' font-size='11' text-anchor='middle' fill='currentColor' fill-opacity='0.6'>Dead Sea</text>" +
    "<path d='M635,322 C645,370 642,420 648,398' fill='none' stroke='currentColor' stroke-opacity='0.35' stroke-width='3'/>" +
    "<text x='85' y='128' font-size='11' font-style='italic' fill='currentColor' fill-opacity='0.55'>Italy &amp; Rome (inset, far NW)</text>" +
    "<text x='500' y='688' font-size='12' font-style='italic' fill='currentColor' fill-opacity='0.6'>Schematic map: relative geography, not scale or exact sites. Jerusalem sits NE of Bethlehem; Nazareth is west of the Sea of Galilee.</text>";
  return svg;
}
function mapRouteSvg(route, color, animate) {
  var by = mapCoordByName();
  var pts = route.map(function (n) { return by[n]; }).filter(Boolean);
  if (pts.length < 2) return "";
  var d = pts.map(function (c, i) { return (i ? "L" : "M") + c[1] + "," + c[2]; }).join(" ");
  var anim = animate ? "<animate attributeName='stroke-dashoffset' from='0' to='-24' dur='3s' repeatCount='indefinite'/>" : "";
  return "<path d='" + d + "' fill='none' style='stroke:" + color + "' stroke-width='3' stroke-dasharray='7 5' stroke-linecap='round' opacity='0.85'>" + anim + "</path>";
}
function mapDotSvg(c, selected, shown, boost) {
  var o = mapLabelOffset(c[4]);
  var label = c[5] || c[0];
  var r = c[0] === selected ? 8 : 5;
  var op = shown ? "1" : "0.12";
  return "<g role='button' tabindex='" + (shown ? "0" : "-1") + "' data-place='" + NTApp.esc(c[0]) + "' aria-label='" +
    NTApp.esc(c[0] + ", " + c[3]) + "' opacity='" + op + "' style='cursor:pointer" + (shown ? "" : ";pointer-events:none") + "'>" +
    "<circle cx='" + c[1] + "' cy='" + c[2] + "' r='" + (r + boost) + "' fill='transparent'/>" +
    "<circle cx='" + c[1] + "' cy='" + c[2] + "' r='" + r + "' fill='currentColor'/>" +
    "<text x='" + (c[1] + o[0]) + "' y='" + (c[2] + o[1]) + "' font-size='12' text-anchor='" + o[2] +
    "' fill='currentColor' style='pointer-events:none'>" + NTApp.esc(label) + "</text></g>";
}
function mapDetailHtml(place, coord) {
  if (!place) return "<p class='muted'>Tap a dot on the map, or pick a place from the list below.</p>";
  var refs = String(place[3] || "").split(";").map(function (s) { return s.trim(); }).filter(Boolean)
    .map(function (s) { return NTApp.refChip ? NTApp.refChip(s) : NTApp.esc(s); }).join(" ");
  return "<p><b>" + NTApp.esc(place[0]) + "</b> <span class='muted'>· " + NTApp.esc(coord ? coord[3] : "") +
    " · " + NTApp.esc(place[1]) + "</span></p><p>" + NTApp.esc(place[2]) + "</p>" +
    (refs ? "<p><b>Key passages:</b> " + refs + "</p>" : "");
}
function mapMatches(p, coord, q, region) {
  if (region !== "All" && (!coord || coord[3] !== region)) return false;
  if (!q) return true;
  return (p[0] + " " + p[1] + " " + p[2] + " " + p[3] + " " + (coord ? coord[3] : "")).toLowerCase().indexOf(q) >= 0;
}
function wireMapControls(el, state, refreshAll, refreshSvg, select) {
  var mapT = null;
  el.querySelector("#mapQ").addEventListener("input", function (e) { state.q = e.target.value.trim().toLowerCase(); clearTimeout(mapT); mapT = setTimeout(refreshAll, 200); });
  el.querySelectorAll("[data-region]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.region = b.dataset.region;
      el.querySelectorAll("[data-region]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      refreshAll();
    });
  });
  el.querySelector("#mapJesus").addEventListener("change", function (e) { state.jesus = e.target.checked; refreshSvg(); });
  el.querySelector("#mapPaul").addEventListener("change", function (e) { state.paul = e.target.checked; refreshSvg(); });
  el._mapSelect = select;
  if (!el.dataset.mapWired) {
    el.dataset.mapWired = "1";
    el.addEventListener("click", function (e) {
      if (!el._mapSelect) return;
      var t = e.target.closest && e.target.closest("[data-place]");
      if (t && !t.closest("#mapDetail")) el._mapSelect(t.dataset.place);
    });
    el.addEventListener("keydown", function (e) {
      if (!el._mapSelect) return;
      if ((e.key === "Enter" || e.key === " ") && e.target.dataset && e.target.dataset.place) {
        e.preventDefault(); el._mapSelect(e.target.dataset.place);
      }
    });
  }
}
NTApp.renderMap = function (el) {
  el = el || document.getElementById("view-map");
  if (!el) return;
  var coords = mapCoordByName();
  var places = mapPlaceByName();
  var state = { q: "", region: "All", selected: "", jesus: true, paul: true };
  var animate = mapMotionAllowed();
  function visiblePlaces() {
    return (NTApp.PLACES || []).filter(function (p) { return mapMatches(p, coords[p[0]], state.q, state.region); });
  }
  function refreshSvg() {
    var wrap = el.querySelector("#mapSvgWrap");
    if (!wrap) return;
    var shown = {};
    visiblePlaces().forEach(function (p) { shown[p[0]] = true; });
    var boost = el.clientWidth && el.clientWidth < 600 ? 60 : 12;
    var routes = (state.jesus ? mapRouteSvg(NTApp.MAP_ROUTES.jesus, "var(--accent)", animate) : "") +
      (state.paul ? mapRouteSvg(NTApp.MAP_ROUTES.paul, "var(--ok)", animate) : "");
    wrap.innerHTML = "<svg viewBox='0 0 1000 700' width='100%' role='group' aria-label='Schematic map of New Testament places. Use the list below for the same places as text.'>" +
      "<g aria-hidden='true'>" + mapBaseSvg() + routes + "</g>" +
      (NTApp.PLACE_COORDS || []).map(function (c) { return mapDotSvg(c, state.selected, !!shown[c[0]], boost); }).join("") + "</svg>";
  }
  function refreshList() {
    var list = visiblePlaces();
    var body = el.querySelector("#mapList");
    var count = el.querySelector("#mapCount");
    if (body) body.innerHTML = list.length ? list.map(function (p) {
      var c = coords[p[0]];
      return "<button type='button' class='chip' data-place='" + NTApp.esc(p[0]) + "'>" + NTApp.esc(p[0]) +
        " <span class='muted'>" + NTApp.esc(c ? c[3] : "") + "</span></button>";
    }).join(" ") : "<span class='muted'>No places match that search / region. Clear it to see all 60.</span>";
    if (count) count.textContent = "Showing " + list.length + " of " + (NTApp.PLACES || []).length + " places";
  }
  function select(name) {
    state.selected = name;
    var detail = el.querySelector("#mapDetail");
    if (detail) detail.innerHTML = mapDetailHtml(places[name], coords[name]);
    NTApp.wireOpenChips && NTApp.wireOpenChips(detail || el);
    refreshSvg();
    el.querySelectorAll("[data-place='" + String(name).replace(/'/g, "\\'") + "']").forEach(function (g) { if (g.focus) g.focus(); });
  }
  function refreshAll() { refreshSvg(); refreshList(); }
  var chips = ["All"].concat(NTApp.PLACE_MAP_REGIONS || []).map(function (r) {
    return "<button type='button' class='chip' data-region='" + NTApp.esc(r) + "' aria-pressed='" + (r === "All") + "'>" + NTApp.esc(r) + "</button>";
  }).join(" ");
  el.innerHTML = "<h2 tabindex='-1'>Map of the 60 Places</h2>" +
    "<p class='muted'>An offline schematic map (not to scale): Galilee in the north, Samaria in the middle, Judea and Jerusalem in the south, the Decapolis east of the Jordan, the coastal plain to the west, and Rome inset at the far north-west across the sea. Dashed lines trace Jesus' ministry and Paul's journeys" + (animate ? "; they animate only because your device allows motion" : " (animation is off because reduced motion is on)") + ". Tap a dot — or use the list, which says the same thing in text.</p>" +
    "<p><label for='mapQ'>Search places</label> <input type='text' id='mapQ' style='width:min(460px,100%)' placeholder='Search e.g. Galilee, Rome, well...'></p>" +
    "<p class='row' role='group' aria-label='Filter map places by region'>" + chips + "</p>" +
    "<p class='row'><label><input type='checkbox' id='mapJesus' checked> Jesus route (dashed line)</label> " +
    "<label><input type='checkbox' id='mapPaul' checked> Paul routes (dashed line)</label></p>" +
    "<p><span id='mapCount' role='status'></span></p>" +
    "<div id='mapSvgWrap' class='card'></div>" +
    "<div id='mapDetail' class='card' aria-live='polite'>" + mapDetailHtml(null, null) + "</div>" +
    "<h3>All places, as a list</h3><div id='mapList' class='row'>" + "</div>" +
    "<p class='muted'>Jerusalem's own sites (Temple Mount, Golgotha, Gethsemane, the Mount of Olives…) are spread a little wider than life here so their labels stay readable; treat the cluster as one small area.</p>";
  wireMapControls(el, state, refreshAll, refreshSvg, select);
  refreshAll();
};
