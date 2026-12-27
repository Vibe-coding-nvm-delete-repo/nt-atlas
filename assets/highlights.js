"use strict";
/* Colour highlights on verses (US-055), kept distinct from stars/favs.
   Highlighting never touches NTApp.S.favs or cards, so a highlight never
   creates a flashcard. Scope: verse-level only. The story title also
   mentions phrases; phrase-level highlights (a {book,ch,v,start,end}
   substring spec) are deferred future work -- the acceptance checks are
   verse-scoped ("at least four colours persist per verse").
   Storage: own localStorage key, NOT a field on NTApp.S. state.js
   normalizeStore() rebuilds the store from known fields only, so an
   added S.highlights key would be silently stripped on next load/save
   and on backup merge. Own key survives that; the parent wires it into
   the backup export via exportHighlights()/listHighlights() and lists
   highlights separately from starred verses using listHighlights().
   Stored shape: { "BOOK|ch|v": colourId } under KEY below.
   Mutations dispatch window CustomEvent "nt-highlights-changed" with
   detail {action, key, book, ch, v, color, highlights}; the parent hook
   re-renders verse spans from that (or from highlightColor()). */
window.NTApp = window.NTApp || {};
var HL_KEY = "nt-atlas-highlights-v1";
var HL_MAX = 5000;
NTApp.HIGHLIGHTS_KEY = HL_KEY;
NTApp.HIGHLIGHT_COLORS = [
  { id: "yellow", label: "Yellow" },
  { id: "green", label: "Green" },
  { id: "blue", label: "Blue" },
  { id: "pink", label: "Pink" }
];
var HL_COLOR_IDS = { yellow: 1, green: 1, blue: 1, pink: 1 };
var HL_DEFAULT = "yellow";
var hlCache = null; /* null = not loaded yet; loaded lazily on first use so script order vs meta/state/util cannot drop entries before book data exists. */
NTApp.highlightsOK = true;

function hlStorage() {
  try { return typeof localStorage !== "undefined" ? localStorage : null; } catch (e) { return null; }
}
function hlIsColor(c) { return typeof c === "string" && !!HL_COLOR_IDS[c]; }
function hlBookOk(book) {
  if (typeof book !== "string" || !book) return false;
  if (NTApp.BOOK_INDEX) return !!NTApp.BOOK_INDEX[book];
  if (NTApp.BOOKS) return NTApp.BOOKS.some(function (b) { return b.id === book; });
  return /^[A-Z][A-Z0-9]*$/.test(book);
}
function hlNum(n) {
  if (typeof n === "string" && /^\d+$/.test(n)) n = +n;
  return Number.isInteger(n) && n >= 1 && n <= 1000 ? n : null;
}
/* Returns {book,ch,v} for a valid verse ref, else null. Chapter/verse
   upper bounds are enforced only when NT text data is already loaded,
   so an early load (before nt-data.js) cannot reject real verses. */
function hlRef(book, ch, v) {
  if (!hlBookOk(book) || typeof book !== "string") return null;
  var ci = hlNum(ch), vi = hlNum(v);
  if (ci === null || vi === null) return null;
  if (NTApp.NT && NTApp.NT[book]) {
    if (NTApp.chapterCount && ci > NTApp.chapterCount(book)) return null;
    if (NTApp.verseExists && !NTApp.verseExists(book, ci, vi)) return null;
  }
  return { book: book, ch: ci, v: vi };
}
function hlKeyOf(r) { return r.book + "|" + r.ch + "|" + r.v; }
function hlParseStored(raw) {
  var out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  Object.keys(raw).slice(0, HL_MAX).forEach(function (k) {
    if (!hlIsColor(raw[k])) return;
    var p = String(k).split("|");
    if (p.length !== 3) return;
    var r = hlRef(p[0], p[1], p[2]);
    if (r) out[hlKeyOf(r)] = raw[k];
  });
  return out;
}
function hlLoad() {
  if (hlCache !== null) return hlCache;
  var st = hlStorage(), raw = null;
  try { raw = st ? JSON.parse(st.getItem(HL_KEY) || "null") : null; } catch (e) { raw = null; }
  hlCache = hlParseStored(raw);
  return hlCache;
}
function hlShowSaveWarn() {
  NTApp.highlightsOK = false;
  try {
    if (typeof document !== "undefined") {
      var el = document.getElementById("saveWarn");
      if (el) el.style.display = "block";
    }
  } catch (e) { /* headless: flag above still records the failure */ }
}
function hlSave() {
  var st = hlStorage();
  try {
    if (!st) throw new Error("storage unavailable");
    st.setItem(HL_KEY, JSON.stringify(hlCache));
    NTApp.highlightsOK = true;
  } catch (e) { hlShowSaveWarn(); }
}
function hlDispatch(action, r, color) {
  try {
    if (typeof window === "undefined" || typeof CustomEvent === "undefined") return;
    window.dispatchEvent(new CustomEvent("nt-highlights-changed", {
      detail: {
        action: action,
        key: r ? hlKeyOf(r) : null,
        book: r ? r.book : null, ch: r ? r.ch : null, v: r ? r.v : null,
        color: color,
        highlights: NTApp.listHighlights()
      }
    }));
  } catch (e) { /* event is a rendering hint; state itself is already saved */ }
}
function hlRefText(r) {
  return typeof NTApp.refText === "function" ? NTApp.refText(r.book, r.ch, r.v) : r.book + " " + r.ch + ":" + r.v;
}
function hlBookOrder() {
  var order = NTApp.NT_ORDER || (NTApp.BOOKS || []).map(function (b) { return b.id; });
  var idx = {};
  order.forEach(function (id, i) { idx[id] = i; });
  return idx;
}

NTApp.highlightVerseKey = function (book, ch, v) {
  var r = hlRef(book, ch, v);
  return r ? hlKeyOf(r) : null;
};
NTApp.highlightColor = function (book, ch, v) {
  var r = hlRef(book, ch, v);
  if (!r) return null;
  var c = hlLoad()[hlKeyOf(r)];
  return c === undefined ? null : c;
};
NTApp.isHighlighted = function (book, ch, v) {
  return NTApp.highlightColor(book, ch, v) !== null;
};
/* Sets (creating if needed) or, with colour null, clears one verse.
   Returns the resulting colour id, or null when not highlighted.
   An unknown colour id is a no-op returning the current colour. */
NTApp.setHighlightColor = function (book, ch, v, color) {
  var r = hlRef(book, ch, v);
  if (!r) return null;
  var map = hlLoad(), k = hlKeyOf(r), cur = map[k] === undefined ? null : map[k];
  if (color === null || color === undefined) {
    if (cur === null) return null;
    delete map[k]; hlSave(); hlDispatch("set", r, null);
    return null;
  }
  if (!hlIsColor(color)) return cur;
  if (cur === color) return cur;
  if (cur === null && Object.keys(map).length >= HL_MAX) return null;
  map[k] = color; hlSave(); hlDispatch("set", r, color);
  return color;
};
/* Toggles one verse. Highlighted -> removed (returns null), even when a
   colour is passed. Not highlighted -> set to colour, or the default
   yellow when colour is omitted/invalid (returns that colour id).
   Re-colouring an already-highlighted verse is setHighlightColor's job. */
NTApp.toggleHighlight = function (book, ch, v, color) {
  var r = hlRef(book, ch, v);
  if (!r) return null;
  var cur = NTApp.highlightColor(book, ch, v);
  if (cur !== null) {
    delete hlLoad()[hlKeyOf(r)]; hlSave(); hlDispatch("toggle", r, null);
    return null;
  }
  var want = hlIsColor(color) ? color : HL_DEFAULT;
  return NTApp.setHighlightColor(book, ch, v, want);
};
/* Canonical order: NT book order, then chapter, then verse. */
NTApp.listHighlights = function () {
  var map = hlLoad(), idx = hlBookOrder(), out = [];
  Object.keys(map).forEach(function (k) {
    var p = k.split("|"), r = { book: p[0], ch: +p[1], v: +p[2] };
    out.push({ book: r.book, ch: r.ch, v: r.v, color: map[k], ref: hlRefText(r) });
  });
  out.sort(function (a, b) {
    var ba = idx[a.book] === undefined ? 999 : idx[a.book];
    var bb = idx[b.book] === undefined ? 999 : idx[b.book];
    return ba - bb || a.ch - b.ch || a.v - b.v;
  });
  return out;
};
NTApp.clearHighlights = function () {
  var n = Object.keys(hlLoad()).length;
  if (!n) return 0;
  hlCache = {}; hlSave(); hlDispatch("clear", null, null);
  return n;
};
/* For the backup export (US-055 acceptance): a plain copy of the stored
   map, safe to embed/serialise by the parent's backup writer. */
NTApp.exportHighlights = function () {
  var map = hlLoad(), out = {};
  Object.keys(map).forEach(function (k) { out[k] = map[k]; });
  return out;
};
/* Restores a map from exportHighlights() (or the bare stored object).
   Default merges (existing entries win on conflict unless mode is
   "replace"); returns how many entries were applied. Corrupt entries
   are skipped, never thrown. */
NTApp.importHighlights = function (data, mode) {
  var src = data && typeof data === "object" && data.highlights && typeof data.highlights === "object" ? data.highlights : data;
  var parsed = hlParseStored(src);
  var map = mode === "replace" ? {} : hlLoad();
  var applied = 0;
  Object.keys(parsed).forEach(function (k) {
    if (mode === "replace" || map[k] === undefined) { map[k] = parsed[k]; applied++; }
  });
  if (mode === "replace") hlCache = map;
  if (applied || mode === "replace") { hlSave(); hlDispatch("import", null, null); }
  return applied;
};
