"use strict";
/* Timeline era bands (US-034): groups NTApp.TIMELINE events into six story eras with
   icon-marked band headers. Events keep their date labels and wording from meta.js;
   era assignment is by keyword, then date year, since TIMELINE entries are [date, text]. */
window.NTApp = window.NTApp || {};
NTApp.TIMELINE_ERAS = [
  { id: "john", name: "John the Baptist", range: "c. 5 BC - AD 30", icon: "users",
    blurb: "Jesus is born near Bethlehem; John later heralds him at the Jordan.",
    anchors: [["c. AD 27-30", "John the Baptist baptizes Jesus; the public story opens"]] },
  { id: "ministry", name: "Jesus' Ministry", range: "AD 27-30", icon: "read",
    blurb: "About three and a half years of teaching, healing, and gathering disciples.", anchors: [] },
  { id: "crucifixion", name: "Crucifixion & Resurrection", range: "AD 30 or 33", icon: "moon",
    blurb: "Jesus is crucified and raised; Pentecost follows soon after (next band).", anchors: [] },
  { id: "pentecost", name: "Pentecost", range: "AD 30 or 33, soon after", icon: "flame",
    blurb: "The Spirit falls at Jerusalem and the church begins.", 
    anchors: [["AD 30 or 33", "Pentecost: the Spirit falls; Peter preaches (Acts 2)"]] },
  { id: "paul", name: "Paul's Journeys", range: "AD 34-68", icon: "pin",
    blurb: "Saul converted, the gospel crosses to the Gentiles, and Paul travels, writes, and is imprisoned.", anchors: [] },
  { id: "fall", name: "Fall of Jerusalem & After", range: "AD 70 - c. 95+", icon: "scroll",
    blurb: "The Temple falls in AD 70; post-70 books follow, including Revelation on Patmos.", anchors: [] }
];
function tlEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function tlIcon(name) {
  return NTApp.icon ? NTApp.icon(name) : "";
}
function tlYear(dateLabel) {
  var m = String(dateLabel || "").match(/(AD\s*)?(\d+)/);
  if (!m) return null;
  var year = parseInt(m[2], 10);
  return /BC/.test(dateLabel) ? -year : year;
}
/* Keyword rules first (combined labels), then year fallback. Returns an era id. */
NTApp.timelineEraFor = function (ev) {
  var date = String((ev && ev[0]) || ""), text = String((ev && ev[1]) || "");
  var keywords = [
    [/Patmos|Temple destroyed|Jerusalem and the Temple/i, "fall"],
    [/Paul|Saul|Jerusalem Council|Nero/i, "paul"],
    [/Crucifixion/i, "crucifixion"],
    [/public ministry/i, "ministry"],
    [/Jesus born/i, "john"]
  ];
  for (var i = 0; i < keywords.length; i++) {
    if (keywords[i][0].test(text)) return keywords[i][1];
  }
  var y = tlYear(date);
  var years = [[70, "fall"], [34, "paul"], [30, "crucifixion"], [27, "ministry"]];
  for (var j = 0; j < years.length; j++) {
    if (y >= years[j][0]) return years[j][1];
  }
  return "john";
};
NTApp.groupTimelineByEra = function (events) {
  var src = events || NTApp.TIMELINE || [];
  return NTApp.TIMELINE_ERAS.map(function (era) {
    return { era: era, events: src.filter(function (ev) { return NTApp.timelineEraFor(ev) === era.id; }) };
  });
};
NTApp.TL_ERA_CSS = [
  ".tl-era-wrap{display:flex;gap:12px;overflow-x:auto;padding:4px 2px 8px;-webkit-overflow-scrolling:touch}",
  ".tl-era{flex:1 0 190px;min-width:190px;border-top:3px solid var(--accent);background:var(--card);border-radius:0 0 8px 8px;padding:10px 10px 12px}",
  ".tl-era-head{display:flex;gap:8px;align-items:flex-start}",
  ".tl-era-head .icon{width:20px;height:20px;flex:0 0 auto;margin-top:2px}",
  ".tl-era-name{font-weight:700;line-height:1.25}",
  ".tl-era-range{color:var(--muted);font-size:12px}",
  ".tl-era-blurb{color:var(--muted);font-size:12px;line-height:1.4;margin:6px 0 0}",
  ".tl-era-list{margin-top:10px;display:flex;flex-direction:column;gap:10px}",
  ".tl-era .tl-ev{position:static;width:auto;height:auto;transform:none;text-align:left;display:flex;gap:10px;align-items:flex-start}",
  ".tl-era .tl-dot{position:static;transform:none;flex:0 0 auto;margin-top:3px}",
  ".tl-era .tl-lab{position:static}",
  ".tl-era-anchor{opacity:.85}",
  "@media (max-width:760px){.tl-era-wrap{flex-direction:column;overflow:visible}.tl-era{flex:none;min-width:0;width:auto}}"
].join("\n");
function tlEventHtml(ev, anchor) {
  return "<div class='tl-ev tl-era-ev" + (anchor ? " tl-era-anchor" : "") + "'><div class='tl-dot'></div>" +
    "<div class='tl-lab'><b>" + tlEsc(ev[0]) + "</b><div class='muted'>" + tlEsc(ev[1]) + "</div></div></div>";
}
NTApp.timelineErasHtml = function (events) {
  var bands = NTApp.groupTimelineByEra(events).map(function (g) {
    var era = g.era;
    var items = (era.anchors || []).map(function (a) { return tlEventHtml(a, true); })
      .concat(g.events.map(function (ev) { return tlEventHtml(ev, false); })).join("");
    if (!items) items = "<p class='muted'>No dated events in this band.</p>";
    var grow = Math.max(1, g.events.length + (era.anchors || []).length);
    return "<section class='tl-era' data-era='" + tlEsc(era.id) + "' style='flex-grow:" + grow + "'>" +
      "<header class='tl-era-head'>" + tlIcon(era.icon) +
      "<div><div class='tl-era-name'>" + tlEsc(era.name) + "</div>" +
      "<div class='tl-era-range'>" + tlEsc(era.range) + "</div></div></header>" +
      "<p class='tl-era-blurb'>" + tlEsc(era.blurb) + "</p>" +
      "<div class='tl-era-list'>" + items + "</div></section>";
  }).join("");
  return "<style id='tlEraStyle'>" + NTApp.TL_ERA_CSS + "</style>" +
    "<div class='card'><h3>Timeline: from Bethlehem to Patmos (roughly 100 years)</h3>" +
    "<div class='tl-era-wrap' tabindex='0' aria-label='Eras timeline' role='group'>" + bands + "</div>" +
    "<p class='muted'>Six era bands read as one story: John the Baptist, Jesus&#39; ministry, the crucifixion, Pentecost, Paul&#39;s journeys, and the fall of Jerusalem (with post-70 books after it). Dates are the usual scholarly ranges, not certainties.</p></div>";
};
/* Full-view renderer if a #view-timeline panel exists; overview keeps its own panel. */
NTApp.renderTimeline = function (el) {
  el = el || (typeof document !== "undefined" ? document.getElementById("view-timeline") : null);
  if (!el) return;
  el.innerHTML = NTApp.timelineErasHtml();
};
/* If loaded after views-overview.js, upgrade its timeline card in place (same call site). */
if (typeof window !== "undefined" && typeof window.timelineCard === "function") {
  window.timelineCard = function () { return NTApp.timelineErasHtml(); };
}
