"use strict";
/* Reader context strip: key people, teachings, and places tied to the open chapter.
   Index built once from each entry's key references (parsed book+chapter mentions), then
   supplemented per chapter by direct name/phrase scans of the chapter text. */
window.NTApp = window.NTApp || {};
var CTX_ALIASES = {
  "Jesus Christ": ["jesus"],
  "John the Baptist": ["john the baptist", "john testified", "testimony of john", "john bore witness"],
  "Paul the Apostle": ["paul"],
  "Peter": ["peter", "simon peter", "cephas"],
  "John the Apostle": ["apostle john", "john the apostle", "beloved disciple", "disciple whom jesus loved"],
  "Mary (mother of Jesus)": ["mary the mother", "mother of jesus"],
  "Mary Magdalene": ["mary magdalene", "magdalene"],
  "Satan (the Devil)": ["satan", "the devil"],
  "Judas Iscariot": ["judas iscariot", "iscariot"],
  "Herod Agrippa I": ["agrippa"],
  "Gabriel": ["gabriel"],
  "Michael the Archangel": ["michael the archangel", "archangel michael"]
};
var CTX_COMMON_FIRST = ["john", "james", "mary", "peter", "paul", "jesus", "god", "joseph", "simon",
  "judas", "herod", "abraham", "david", "moses", "adam", "noah", "samuel", "luke", "mark", "thomas",
  "andrew", "philip", "eve", "isaac", "jacob", "ruth", "esther", "jonah", "daniel", "isaiah",
  "jeremiah", "elijah", "solomon", "saul", "jonathan", "hannah", "abigail", "nathan", "deborah"];
function ctxBookId(raw) {
  if (!NTApp.NAME_INDEX) return null;
  return NTApp.NAME_INDEX[raw.replace(/\s+/g, "").toLowerCase()] || null;
}
function ctxExpandMatch(m) {
  var id = ctxBookId(m[1]);
  if (!id) return [];
  var start = +m[2];
  var end = m[3] && !m[4] ? +m[3] : start;
  if (end - start > 40) end = start;
  var keys = [];
  for (var ch = start; ch <= end; ch++) {
    if (ch >= 1 && ch <= NTApp.chapterCount(id)) keys.push(id + "|" + ch);
  }
  return keys;
}
function ctxChainedKeys(text, from, bookId) {
  var keys = [];
  var tail = String(text || "").slice(from);
  var cre = /^(?:\s*[,;]\s*|\s+and\s+)(\d+)(?::\d+)?(?:\s*[-–]\s*(\d+))?/;
  var m;
  while ((m = cre.exec(tail)) !== null) {
    var start = +m[1];
    var end = m[2] ? +m[2] : start;
    if (end - start > 40) end = start;
    for (var ch = start; ch <= end; ch++) {
      if (ch >= 1 && ch <= NTApp.chapterCount(bookId)) keys.push(bookId + "|" + ch);
    }
    tail = tail.slice(m[0].length);
    if (!m[0].length) break;
  }
  return keys;
}
function parseRefChapters(text) {
  var keys = [];
  var re = /([123]?\s*[A-Za-z]+)\s+(\d+)(?:\s*[-–]\s*(\d+))?(?::(\d+))?/g;
  var m;
  while ((m = re.exec(String(text || ""))) !== null) {
    keys = keys.concat(ctxExpandMatch(m));
    var id = ctxBookId(m[1]);
    if (id) keys = keys.concat(ctxChainedKeys(text, re.lastIndex, id));
  }
  return keys;
}
function ctxAdd(map, key, kind, item) {
  map[key] = map[key] || { people: [], teachings: [], places: [] };
  if (map[key][kind].indexOf(item) < 0) map[key][kind].push(item);
}
function buildContextIndex() {
  if (NTApp._ctxIndex) return NTApp._ctxIndex;
  var map = {};
  NTApp.CHARACTERS.forEach(function (c) {
    parseRefChapters(c.w + " " + c.k).forEach(function (k) { ctxAdd(map, k, "people", c.n); });
  });
  (NTApp.TEACHINGS || []).forEach(function (t) {
    parseRefChapters(t[1]).forEach(function (k) { ctxAdd(map, k, "teachings", t[0]); });
  });
  (NTApp.PLACES || []).forEach(function (p) {
    parseRefChapters(p[3]).forEach(function (k) { ctxAdd(map, k, "places", p[0]); });
  });
  NTApp._ctxIndex = map;
  return map;
}
function ctxChapterText(bookId, ch) {
  var vs = NTApp.verses(bookId, ch);
  var joined = Object.keys(vs).map(function (v) { return vs[v]; }).join(" ").toLowerCase();
  /* BSB verse text embeds cross-reference lists in parentheses (e.g. "(Isaiah 40:1-5; Matthew 3:1-12)"); strip those so scan hits are real mentions, not footnote pointers. */
  return joined.replace(/\([^)]*\d+:\d+[^)]*\)/g, " ");
}
function ctxTextHas(text, alias) {
  var esc = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(^|[^a-z])" + esc + "([^a-z]|$)").test(text);
}
function ctxScanPeople(text) {
  var hits = [];
  NTApp.CHARACTERS.forEach(function (c) {
    var aliases = CTX_ALIASES[c.n] || [];
    var first = c.n.split(" ")[0].toLowerCase();
    if (first.length >= 6 && CTX_COMMON_FIRST.indexOf(first) < 0) aliases = aliases.concat([first]);
    if (aliases.some(function (a) { return ctxTextHas(text, a); })) hits.push(c.n);
  });
  return hits;
}
function ctxScanPlaces(text) {
  var hits = [];
  (NTApp.PLACES || []).forEach(function (p) {
    var alias = p[0].split("(")[0].split("/")[0].trim().toLowerCase();
    if (alias.length >= 4 && ctxTextHas(text, alias)) hits.push(p[0]);
  });
  return hits;
}
function ctxRankedPeople(names) {
  var byName = {};
  NTApp.CHARACTERS.forEach(function (c) { byName[c.n] = c; });
  return names.map(function (n) { return byName[n]; }).filter(Boolean)
    .sort(function (a, b) { return b.r - a.r; });
}
function ctxRankedPlaces(names) {
  var byName = {};
  (NTApp.PLACES || []).forEach(function (p) { byName[p[0]] = p; });
  return names.map(function (n) { return byName[n]; }).filter(Boolean)
    .sort(function (a, b) { return b[4] - a[4]; });
}
NTApp.contextFor = function (bookId, ch) {
  var entry = buildContextIndex()[bookId + "|" + ch] || { people: [], teachings: [], places: [] };
  var text = ctxChapterText(bookId, ch);
  var people = ctxRankedPeople(entry.people.concat(ctxScanPeople(text).filter(function (n) { return entry.people.indexOf(n) < 0; })));
  var places = ctxRankedPlaces(entry.places.concat(ctxScanPlaces(text).filter(function (n) { return entry.places.indexOf(n) < 0; })));
  return { people: people, teachings: entry.teachings.slice(), places: places };
};
function ctxChipsHtml(items, attr, labelFn) {
  return items.map(function (x) {
    var label = labelFn(x);
    return "<button type='button' class='chip' data-" + attr + "='" + NTApp.esc(label) + "'>" + NTApp.esc(label) + "</button>";
  }).join(" ");
}
NTApp.contextCardHtml = function (book) {
  var ctx = NTApp.contextFor(book.id, NTApp.state.ch);
  if (!ctx.people.length && !ctx.teachings.length && !ctx.places.length) return "";
  var h = "<div class='card no-print'><h3>This chapter's connections</h3>" +
    "<p class='muted'>Key people, teachings, and places tied to " + NTApp.esc(book.name + " " + NTApp.state.ch) +
    ", from their key references and mentions in this chapter. Tap one to jump to its tab list.</p>";
  if (ctx.people.length) {
    h += "<p><b>People:</b> " + ctxChipsHtml(ctx.people.slice(0, 12), "ctxchar", function (c) { return c.n; }) +
      (ctx.people.length > 12 ? " <span class='muted'>+" + (ctx.people.length - 12) + " more</span>" : "") + "</p>";
  }
  if (ctx.teachings.length) {
    h += "<p><b>Teachings of Jesus:</b> " + ctxChipsHtml(ctx.teachings.slice(0, 8), "ctxteach", function (t) { return t; }) +
      (ctx.teachings.length > 8 ? " <span class='muted'>+" + (ctx.teachings.length - 8) + " more</span>" : "") + "</p>";
  }
  if (ctx.places.length) {
    h += "<p><b>Places:</b> " + ctxChipsHtml(ctx.places.slice(0, 8), "ctxplace", function (p) { return p[0]; }) +
      (ctx.places.length > 8 ? " <span class='muted'>+" + (ctx.places.length - 8) + " more</span>" : "") + "</p>";
  }
  return h + "</div>";
};
NTApp.wireContextChips = function (el) {
  el.querySelectorAll("[data-ctxchar]").forEach(function (b) {
    b.addEventListener("click", function () {
      NTApp.state.charQ = b.dataset.ctxchar;
      NTApp.state.charTags = [];
      NTApp.switchView("characters");
    });
  });
  el.querySelectorAll("[data-ctxteach]").forEach(function (b) {
    b.addEventListener("click", function () {
      NTApp.state.teachQ = b.dataset.ctxteach;
      NTApp.switchView("teachings");
    });
  });
  el.querySelectorAll("[data-ctxplace]").forEach(function (b) {
    b.addEventListener("click", function () {
      NTApp.state.placeQ = b.dataset.ctxplace;
      NTApp.state.placeTags = [];
      NTApp.switchView("places");
    });
  });
};
