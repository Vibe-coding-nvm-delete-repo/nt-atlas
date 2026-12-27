"use strict";
/* Places map tab (US-032): offline inline-SVG schematic map of the 60 places.
   The SVG base (bands, seas) is aria-hidden; dots are focusable buttons, and
   the searchable list below is the primary accessible path.
   US-033 journey routes: numbered, dashed <polyline> stop layers drawn over
   the same 1000x700 viewBox in <g class='journey-route'>, driven by the route
   selector above the map (All / Jesus' ministry / Paul's journeys). Stops are
   curated in-file because NTApp.ITINERARIES (evangelist-itineraries.js) and
   NTApp.PAUL_CHRONOLOGY (paul-chronology.js) are prose legs (t/r/n), not
   place arrays; the sequences cross-check NTApp.MAP_ROUTES (places-map.js).
   Places with no PLACE_COORDS dot are filtered out of the line and reported
   as skipped. Animation (SMIL dashoffset) is added only when motion allowed. */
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
/* Curated stops: [place (exact PLACE_COORDS name where one exists), ref, note]. */
var MAP_JOURNEY_STOPS = {
  jesus: [
    ["Nazareth", "Luke 4:16-30", "Home town; Galilee ministry opens."],
    ["Cana", "John 2:1-11; 4:46-54", "Wedding first sign; official's son healed from here."],
    ["Capernaum", "Matthew 4:13; Mark 1:14-34", "Galilee base by the sea; first disciples called."],
    ["Bethsaida", "Mark 8:22-26", "North-east shore home of Peter, Andrew and Philip."],
    ["Sea of Galilee (Tiberias)", "Matthew 4:18-22; John 6", "Sea ministry: calling, storm, feedings, Bread of Life."],
    ["Gerasenes / Gadarenes", "Mark 5:1-20", "East shore: healed man sent home to tell all."],
    ["Caesarea Philippi", "Matthew 16:13-20", "Peter's confession; journey toward Jerusalem begins."],
    ["Decapolis", "Mark 7:31-8:10", "Ten-towns region: healings and a feeding."],
    ["Sychar / Jacob's Well", "John 4:1-42; Luke 9:51-56", "Through Samaria: well conversation; village refusal on Luke's road."],
    ["Jericho", "Luke 18:35-19:10", "Blind beggar healed; Zacchaeus in a tree, roadside up."],
    ["Bethany", "Luke 10:38-42; John 11", "Martha and Mary at home; Lazarus raised nearby."],
    ["Jerusalem", "Matthew 21:1-25:46; John 12", "Final week: entry, temple teaching, cross, empty tomb."]
  ],
  paul: [
    ["Damascus", "Acts 9:1-19", "Conversion on the Damascus road."],
    ["Jerusalem", "Galatians 1:17-18; Acts 9:26-30", "First post-conversion visit with the apostles."],
    ["Antioch (Syria)", "Acts 11:26; 13:1-3", "Teaching year; church sends Barnabas and Paul."],
    ["Tarsus", "Acts 9:30", "Quiet Syria/Cilicia years before the sending."],
    ["Cyprus", "Acts 13:4-12", "First-journey island leg by sea."],
    ["Paphos", "Acts 13:6-12", "Sergius Paulus believes; Elymas blinded."],
    ["Pisidian Antioch", "Acts 13:14-52", "First Pisidian city inland (no schematic dot)."],
    ["Iconium", "Acts 14:1-7", "South Galatia church planted, revisited homeward."],
    ["Lystra", "Acts 14:8-23; 16:1-3", "Healing and stoning; Timothy taken on here."],
    ["Derbe", "Acts 14:20-23", "Southernmost first-journey church (no schematic dot)."],
    ["Troas", "Acts 16:8-10", "Macedonian vision turns the route toward Europe."],
    ["Ephesus", "Acts 18:19-21", "Brief pass on the way west; long stay comes later."],
    ["Philippi", "Acts 16:12-40", "First European church: Lydia and the jailer."],
    ["Thessalonica", "Acts 17:1-9; 1 Thessalonians 1:1", "Model church amid persecution."],
    ["Berea", "Acts 17:10-15", "Noble hearers examine the Scriptures daily."],
    ["Athens", "Acts 17:16-34", "Mars Hill sermon: unknown God, resurrection."],
    ["Corinth", "Acts 18:1-17", "Long stay; Gallio hearing anchors the dating."],
    ["Cenchreae", "Romans 16:1-2", "Corinth's east port; Phoebe carries Romans."],
    ["Ephesus", "Acts 19:1-10; 20:31", "Third-journey base: two years teaching Asia."],
    ["Miletus", "Acts 20:17-38", "Farewell to the Ephesian elders, summoned to the coast."],
    ["Jerusalem", "Acts 21:17-36", "Collection delivered; arrest in the temple riot."],
    ["Caesarea Maritima", "Acts 23:23-24:27", "Two years in custody; appeal to Caesar."],
    ["Malta", "Acts 27:44-28:2", "Shipwreck and winter after the appeal."],
    ["Syracuse", "Acts 28:12", "Three days in Sicily's chief port."],
    ["Rhegium / Puteoli", "Acts 28:13-14", "One day on, then Puteoli; brothers meet Paul."],
    ["Rome", "Acts 28:16-31", "Preaching openly under guard; end of Acts."]
  ]
};
var MAP_JOURNEY_META = {
  jesus: { label: "Jesus' ministry", color: "var(--accent)" },
  paul: { label: "Paul's journeys", color: "var(--ok)" }
};
function mapJourneyStops(key) {
  var by = mapCoordByName();
  var stops = [], skipped = [];
  (MAP_JOURNEY_STOPS[key] || []).forEach(function (s) {
    var c = by[s[0]];
    if (c) stops.push({ place: s[0], ref: s[1], note: s[2], coord: c });
    else skipped.push(s[0]);
  });
  return { stops: stops, skipped: skipped };
}
NTApp.mapJourneyStops = mapJourneyStops;
function mapJourneyKeys(route) {
  return route === "jesus" ? ["jesus"] : route === "paul" ? ["paul"] : ["jesus", "paul"];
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
function mapJourneySvg(key, selectedStop, animate, tapR) {
  var meta = MAP_JOURNEY_META[key];
  var res = mapJourneyStops(key);
  if (!meta || res.stops.length < 2) return "";
  var pts = res.stops.map(function (s) { return s.coord[1] + "," + s.coord[2]; }).join(" ");
  var anim = animate ? "<animate attributeName='stroke-dashoffset' from='0' to='-24' dur='3s' repeatCount='indefinite'/>" : "";
  var seenAt = {};
  var markers = res.stops.map(function (s, i) {
    var occ = seenAt[s.place] || 0; seenAt[s.place] = occ + 1;
    var c = [s.coord[0], s.coord[1] + occ * 26, s.coord[2] + occ * 18];
    var sel = !!selectedStop && selectedStop.route === key && selectedStop.idx === i;
    return "<g class='journey-stop" + (sel ? " is-selected" : "") + "' data-place='" + NTApp.esc(s.place) +
      "' data-journey-route='" + key + "' data-stop='" + i + "' role='button' tabindex='-1' aria-label='" +
      NTApp.esc("Stop " + (i + 1) + " of " + res.stops.length + ": " + s.place + ", " + s.ref) +
      "' style='cursor:pointer'><circle cx='" + c[1] + "' cy='" + c[2] + "' r='" + tapR +
      "' fill='transparent'/><circle cx='" + c[1] + "' cy='" + c[2] + "' r='" + (sel ? 10 : 8) +
      "' style='fill:" + meta.color + "' stroke='currentColor' stroke-width='" + (sel ? 3 : 1.5) +
      "'/><text x='" + c[1] + "' y='" + c[2] + "' font-size='" + (tapR > 40 ? 16 : 9) +
      "' font-weight='700' text-anchor='middle' dominant-baseline='central' fill='currentColor' style='pointer-events:none'>" +
      (i + 1) + "</text></g>";
  }).join("");
  return "<g class='journey-route' data-route='" + key + "'><polyline points='" + pts +
    "' fill='none' aria-hidden='true' style='stroke:" + meta.color +
    "' stroke-width='3' stroke-dasharray='7 5' stroke-linecap='round' stroke-linejoin='round' opacity='0.85'>" +
    anim + "</polyline>" + markers + "</g>";
}
function mapJourneyListHtml(state) {
  var sel = state.selectedStop;
  return mapJourneyKeys(state.route).map(function (key) {
    var meta = MAP_JOURNEY_META[key];
    var res = mapJourneyStops(key);
    var items = res.stops.map(function (s, i) {
      var isSel = !!sel && sel.route === key && sel.idx === i;
      return "<li><button type='button' class='chip journey-stop-btn" + (isSel ? " is-selected" : "") +
        "' data-place='" + NTApp.esc(s.place) + "' data-journey-route='" + key + "' data-stop='" + i +
        "' aria-pressed='" + isSel + "'>" + (i + 1) + ". " + NTApp.esc(s.place) +
        " <span class='muted'>" + NTApp.esc(s.ref) + "</span></button></li>";
    }).join("");
    var skip = res.skipped.length ? "<p class='muted'>No dot on this schematic map for: " +
      NTApp.esc(res.skipped.join(", ")) + " — in the texts but omitted from the line.</p>" : "";
    return "<section class='journey-stops' aria-label='" + NTApp.esc(meta.label + " stops") + "'><h3>" +
      NTApp.esc(meta.label) + " — " + res.stops.length + " stops</h3>" +
      (res.stops.length ? "<ol class='journey-stop-list'>" + items + "</ol>"
        : "<p class='muted'>No stops have map coordinates.</p>") + skip + "</section>";
  }).join("");
}
function mapDotSvg(c, selected, shown, boost) {
  var o = mapLabelOffset(c[4]);
  var label = c[5] || c[0];
  var r = c[0] === selected ? 8 : 5;
  var op = shown ? "1" : "0.12";
  return "<g role='button' tabindex='" + (shown ? "0" : "-1") + "' data-place='" + NTApp.esc(c[0]) + "' aria-label='" +
    NTApp.esc((c[0].indexOf(label) >= 0 ? c[0] : label + " (" + c[0] + ")") + ", " + c[3]) + "' opacity='" + op + "' style='cursor:pointer" + (shown ? "" : ";pointer-events:none") + "'>" +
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
  el.querySelector("#mapQ").addEventListener("input", onMapInput);
  el.querySelectorAll("[data-region]").forEach(onMapRegionButton);
  el.querySelectorAll("input[name='mapRoute']").forEach(onMapRouteRadio);
  el._mapSelect = select;
  if (!el.dataset.mapWired) {
    el.dataset.mapWired = "1";
    el.addEventListener("click", onMapDelegatedClick);
    el.addEventListener("keydown", onMapDelegatedKeydown);
  }
  function onMapInput(e) {
    state.q = e.target.value.trim().toLowerCase(); clearTimeout(mapT); mapT = setTimeout(refreshAll, 200);
  }
  function onMapRegionButton(b) {
    b.addEventListener("click", function () {
      state.region = b.dataset.region;
      el.querySelectorAll("[data-region]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      refreshAll();
    });
  }
  function onMapRouteRadio(r) {
    r.addEventListener("change", function () {
      if (!r.checked) return;
      state.route = r.value; state.selectedStop = null; refreshAll();
    });
  }
  function onMapDelegatedClick(e) {
    if (!el._mapSelect) return;
    var t = e.target.closest && e.target.closest("[data-place]");
    if (t && !t.closest("#mapDetail")) selectMapStopFromDataset(t.dataset);
  }
  function onMapDelegatedKeydown(e) {
    if (!el._mapSelect) return;
    if ((e.key === "Enter" || e.key === " ") && e.target.dataset && e.target.dataset.place) {
      e.preventDefault();
      selectMapStopFromDataset(e.target.dataset);
    }
  }
  function selectMapStopFromDataset(ds) {
    el._mapSelect(ds.place, ds.journeyRoute || null, ds.stop != null ? +ds.stop : null);
  }
}
NTApp.renderMap = function (el) {
  el = el || document.getElementById("view-map");
  if (!el) return;
  var coords = mapCoordByName();
  var places = mapPlaceByName();
  var state = { q: "", region: "All", selected: "", route: "all", selectedStop: null };
  var animate = mapMotionAllowed();
  function visiblePlaces() {
    return (NTApp.PLACES || []).filter(function (p) { return mapMatches(p, coords[p[0]], state.q, state.region); });
  }
  function refreshSvg() {
    var wrap = el.querySelector("#mapSvgWrap");
    if (!wrap) return;
    var shown = {};
    visiblePlaces().forEach(function (p) { shown[p[0]] = true; });
    var small = el.clientWidth && el.clientWidth < 600;
    var boost = small ? 60 : 12;
    var tapR = Math.max(30, Math.min(90, Math.round(26000 / Math.max(200, el.clientWidth || 600))));
    var routes = mapJourneyKeys(state.route).map(function (k) {
      return mapJourneySvg(k, state.selectedStop, animate, tapR);
    }).join("");
    wrap.innerHTML = "<svg viewBox='0 0 1000 700' width='100%' role='group' aria-label='Schematic map of New Testament places. Use the list below for the same places as text.'>" +
      "<g aria-hidden='true'>" + mapBaseSvg() + "</g>" + routes +
      (NTApp.PLACE_COORDS || []).map(function (c) { return mapDotSvg(c, state.selected, !!shown[c[0]], boost); }).join("") + "</svg>";
  }
  function refreshJourneyList() {
    var body = el.querySelector("#mapJourneyStops");
    if (body) body.innerHTML = mapJourneyListHtml(state);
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
  function findStop(name) {
    var found = null;
    mapJourneyKeys(state.route).forEach(function (k) {
      if (found) return;
      mapJourneyStops(k).stops.forEach(function (s, i) {
        if (!found && s.place === name) found = { route: k, idx: i, place: name };
      });
    });
    return found;
  }
  function select(name, route, idx) {
    state.selected = name;
    state.selectedStop = route ? { route: route, idx: +idx, place: name } : findStop(name);
    var detail = el.querySelector("#mapDetail");
    if (detail) detail.innerHTML = mapDetailHtml(places[name], coords[name]);
    NTApp.wireOpenChips && NTApp.wireOpenChips(detail || el);
    refreshSvg();
    refreshJourneyList();
    var sg = route ? el.querySelector("[data-journey-route='" + route + "'][data-stop='" + idx + "']") : null; if (sg && sg.focus) sg.focus({ preventScroll: true });
  }
  function refreshAll() { refreshSvg(); refreshList(); refreshJourneyList(); }
  var chips = ["All"].concat(NTApp.PLACE_MAP_REGIONS || []).map(function (r) {
    return "<button type='button' class='chip' data-region='" + NTApp.esc(r) + "' aria-pressed='" + (r === "All") + "'>" + NTApp.esc(r) + "</button>";
  }).join(" ");
  el.innerHTML = "<style>.journey-stop-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:6px}" +
    ".journey-stop-btn{min-height:44px;text-align:left}.journey-stop-btn.is-selected{outline:2px solid currentColor}" +
    "@media (max-width:760px){.journey-stop-list{grid-template-columns:1fr}}</style>" +
    "<h2 tabindex='-1'>Map of the 60 Places</h2>" +
    "<p class='muted'>An offline schematic map (not to scale): Galilee in the north, Samaria in the middle, Judea and Jerusalem in the south, the Decapolis east of the Jordan, the coastal plain to the west, and Rome inset at the far north-west across the sea. Pick a journey route above the map: the dashed line joins its numbered stops in story order" + (animate ? "; it animates only because your device allows motion" : " (animation is off because reduced motion is on)") + ". Tap a numbered stop or a dot — or use the stop list and places list, which say the same thing in text.</p>" +
    "<p><label for='mapQ'>Search places</label> <input type='text' id='mapQ' style='width:min(460px,100%)' placeholder='Search e.g. Galilee, Rome, well...'></p>" +
    "<p class='row' role='group' aria-label='Filter map places by region'>" + chips + "</p>" +
    "<p class='row' role='group' aria-label='Journey route to draw on the map'>" +
    "<label><input type='radio' name='mapRoute' id='mapAll' value='all' checked> All</label> " +
    "<label><input type='radio' name='mapRoute' id='mapJesus' value='jesus'> Jesus' ministry</label> " +
    "<label><input type='radio' name='mapRoute' id='mapPaul' value='paul'> Paul's journeys</label></p>" +
    "<p><span id='mapCount' role='status'></span></p>" +
    "<div id='mapSvgWrap' class='card'></div>" +
    "<div id='mapJourneyStops'></div>" +
    "<div id='mapDetail' class='card' aria-live='polite'>" + mapDetailHtml(null, null) + "</div>" +
    "<h3>All places, as a list</h3><div id='mapList' class='row'>" + "</div>" +
    "<p class='muted'>Jerusalem's own sites (Temple Mount, Golgotha, Gethsemane, the Mount of Olives…) are spread a little wider than life here so their labels stay readable; treat the cluster as one small area.</p>" +
    "<p class='muted'>Journey stop sequences are curated in this file from the evangelist itineraries and the Pauline chronology datasets, cross-checked with the schematic route lists in places-map.js. A repeated stop (e.g. Ephesus, Jerusalem for Paul) is visited more than once in the story, so it keeps its place in the order.</p>";
  wireMapControls(el, state, refreshAll, refreshSvg, select);
  refreshAll();
};


