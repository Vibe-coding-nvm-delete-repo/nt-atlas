"use strict";
/* One-tap deck file export/import (US-105): verses only, no progress or
   journal, so a group can share verses without a full backup.
   API: NTApp.buildDeckFile(opts?) -> pretty JSON string
        NTApp.downloadDeckFile() -> boolean
        NTApp.importDeckFile(file|text|object) -> Promise<{added, skipped}>
   File: {app:"nt-atlas-deck", v:1, exported:<ISO date>, refs:[...],
          cards:{<ref>:{mode?, cloze?}}} — refs are "Book C:V" labels.
   Export set: the starred deck (S.favs) first — that is the verses the
   user chose to share. Only when nothing is starred do we fall back to
   NTApp.deckRefs() (built-in KEY_VERSES + cards + favs), so an empty-favs
   deck still exports instead of an empty file. opts may inject
   {refs|favs, cloze, exported} for headless probes.
   Card sidecars (views-memorize.js, file-local mzSideGet/mzSideSet — no
   NTApp sidecar API is exposed, so the exact localStorage keys are reused):
     nt-atlas-cloze {ref:"blanked phrase"}  exported + merged (deck structure)
     nt-atlas-mnemonics {ref:"hook text"}   EXCLUDED — personal note / journal
     nt-atlas-leech {ref:{fails,suspended,hintFirst,split}}  EXCLUDED — progress
     nt-atlas-mem-prefs {mode}              EXCLUDED — global pref, not per-ref
   Per-ref mode has no persistent store (cardMode is global, modeRef is
   ephemeral), so on export mode is emitted only when derivable for that
   ref: "cloze" when a usable cloze phrase exists, else the live
   state.modeRef/cardMode for the one ref being practised. On import a
   mode alone writes nothing (there is nowhere per-ref to put it); a
   cloze phrase is merged into nt-atlas-cloze when the ref has none yet
   (existing phrases are never overwritten). Stale cloze phrases that the
   memorize view itself would ignore (not found past position 0 of the
   verse text) are not exported.
   Import merges refs into S.favs (direct push + one persist, mirroring
   toggleFav's default due-0 card for new refs; existing cards/favs are
   left untouched) and never touches read/visited/done/activity/notes/
   journal fields. Whole files that fail validation (unparseable, wrong
   app tag or version, refs not an array, over 1000 refs) are rejected;
   individual unresolvable, duplicate, or already-starred refs are
   counted as skipped. Extra fields in an incoming file (progress,
   mnemonics, ...) are ignored, never imported. */
window.NTApp = window.NTApp || {};
var DS_TAG = "nt-atlas-deck", DS_VERSION = 1, DS_MAX_REFS = 1000, DS_MAX_CLOZE = 500;
var DS_CLOZE_KEY = "nt-atlas-cloze";
function dsIsPlainObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
function dsStore() {
  return dsIsPlainObj(NTApp.S) ? NTApp.S : null;
}
function dsDayOf(ts) {
  if (typeof NTApp.localDay === "function") {
    try { return NTApp.localDay(ts); } catch (e) { /* fall through */ }
  }
  var d = new Date(ts);
  if (isNaN(d.getTime())) return "";
  var p = function (n) { return n < 10 ? "0" + n : String(n); };
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function dsParseRefString(s) {
  if (typeof NTApp.parseRef === "function") {
    try {
      var p = NTApp.parseRef(s);
      if (p) return { book: p.book, ch: p.ch, v: p.v };
    } catch (e) { /* fall through */ }
  }
  var m = String(s || "").match(/^(.+?)\s+(\d+):(\d+)$/);
  if (!m || !Array.isArray(NTApp.BOOKS)) return null;
  for (var i = 0; i < NTApp.BOOKS.length; i++) {
    if (NTApp.BOOKS[i].name === m[1] || NTApp.BOOKS[i].id === m[1]) {
      return { book: NTApp.BOOKS[i].id, ch: +m[2], v: +m[3] };
    }
  }
  return null;
}
function dsNormRef(e) {
  if (!e) return null;
  if (typeof e === "string") return dsParseRefString(e);
  if (typeof e === "object" && typeof e.book === "string" &&
      Number.isInteger(e.ch) && Number.isInteger(e.v) && e.ch >= 1 && e.v >= 1) {
    return { book: e.book, ch: e.ch, v: e.v };
  }
  return null;
}
function dsVerseOk(p) {
  if (typeof NTApp.verseExists !== "function") return true;
  try { return !!NTApp.verseExists(p.book, p.ch, p.v); } catch (e) { return false; }
}
function dsRefLabel(p) {
  if (typeof NTApp.refText === "function") {
    try { return NTApp.refText(p.book, p.ch, p.v); } catch (e) { /* fall through */ }
  }
  var name = p.book;
  if (Array.isArray(NTApp.BOOKS)) {
    for (var i = 0; i < NTApp.BOOKS.length; i++) if (NTApp.BOOKS[i].id === p.book) name = NTApp.BOOKS[i].name || p.book;
  }
  return name + " " + p.ch + ":" + p.v;
}
function dsVerseText(p) {
  if (typeof NTApp.verseText !== "function") return "";
  try { return String(NTApp.verseText(p.book, p.ch, p.v) || ""); } catch (e) { return ""; }
}
function dsBookOrder() {
  var ids = (Array.isArray(NTApp.NT_ORDER) && NTApp.NT_ORDER.length)
    ? NTApp.NT_ORDER
    : (Array.isArray(NTApp.BOOKS) ? NTApp.BOOKS.map(function (b) { return b.id; }) : []);
  var order = {};
  ids.forEach(function (id, i) { order[id] = i; });
  return order;
}
function dsCmpRefs(order, a, b) {
  var oa = order[a.book] === undefined ? 9999 : order[a.book];
  var ob = order[b.book] === undefined ? 9999 : order[b.book];
  return oa - ob || String(a.book).localeCompare(String(b.book)) || a.ch - b.ch || a.v - b.v;
}
function dsClozeUsable(p, phrase) {
  if (typeof phrase !== "string") return null;
  var t = phrase.trim();
  if (!t || t.length > DS_MAX_CLOZE) return null;
  var text = dsVerseText(p);
  if (text && text.indexOf(t) <= 0) return null;
  return t;
}
function dsClozeMap(opts) {
  if (opts && dsIsPlainObj(opts.cloze)) return opts.cloze;
  if (typeof localStorage === "undefined") return {};
  try {
    var p = JSON.parse(localStorage.getItem(DS_CLOZE_KEY) || "null");
    return dsIsPlainObj(p) ? p : {};
  } catch (e) { return {}; }
}
function dsFallbackRefs() {
  if (typeof NTApp.deckRefs === "function") {
    try {
      var refs = NTApp.deckRefs();
      if (Array.isArray(refs) && refs.length) return refs;
    } catch (e) { /* fall through */ }
  }
  var store = dsStore();
  return (store && store.cards && typeof store.cards === "object") ? Object.keys(store.cards) : [];
}
function dsSourceRefs(opts) {
  if (opts && Array.isArray(opts.refs)) return opts.refs;
  if (opts && Array.isArray(opts.favs)) return opts.favs;
  var store = dsStore();
  var favs = (store && Array.isArray(store.favs)) ? store.favs : [];
  return favs.length ? favs : dsFallbackRefs();
}
function dsCardEntry(ref, p, clozeMap) {
  var entry = {};
  var cloze = dsClozeUsable(p, clozeMap[ref]);
  var st = NTApp.state || {};
  var liveMode = (st.modeRef === ref && (st.cardMode === "cloze" || st.cardMode === "reverse")) ? st.cardMode : null;
  if (cloze) { entry.mode = "cloze"; entry.cloze = cloze; }
  else if (liveMode) entry.mode = liveMode;
  return entry;
}
NTApp.buildDeckFile = function (opts) {
  var order = dsBookOrder(), seen = {}, picked = [];
  dsSourceRefs(opts).forEach(function (e) {
    var p = dsNormRef(e);
    if (!p || !dsVerseOk(p)) return;
    var key = p.book + "|" + p.ch + "|" + p.v;
    if (seen[key]) return;
    seen[key] = true;
    picked.push(p);
  });
  picked.sort(function (a, b) { return dsCmpRefs(order, a, b); });
  var clozeMap = dsClozeMap(opts), refs = [], cards = {};
  picked.forEach(function (p) {
    var ref = dsRefLabel(p);
    refs.push(ref);
    var entry = dsCardEntry(ref, p, clozeMap);
    if (Object.keys(entry).length) cards[ref] = entry;
  });
  var exported = (opts && typeof opts.exported === "string" && opts.exported)
    ? opts.exported : new Date().toISOString();
  return JSON.stringify({ app: DS_TAG, v: DS_VERSION, exported: exported, refs: refs, cards: cards }, null, 2) + "\n";
};
function dsDownload(text) {
  if (typeof document === "undefined" || typeof Blob === "undefined" || typeof URL === "undefined") return false;
  var blob = new Blob([text], { type: "application/json;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "nt-atlas-deck-" + dsDayOf(Date.now()) + ".json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  var href = a.href;
  window.setTimeout(function () { URL.revokeObjectURL(href); }, 2000);
  return true;
}
NTApp.downloadDeckFile = function () {
  var text = NTApp.buildDeckFile();
  if (!dsDownload(text)) return false;
  var n = 0; try { n = (JSON.parse(text).refs || []).length; } catch (e) { n = 0; }
  if (typeof NTApp.toast === "function") NTApp.toast(n ? "Deck file downloaded (" + n + " verses)" : "Deck file downloaded");
  return true;
};
function dsReadInput(input) {
  if (typeof input === "string") return Promise.resolve(input);
  if (input && typeof input.text === "function") return Promise.resolve(input.text());
  if (input && typeof input === "object") return Promise.resolve(input);
  return Promise.reject(new Error("No deck file given"));
}
function dsParseDeck(data) {
  var obj = data;
  if (typeof data === "string") {
    try { obj = JSON.parse(data); } catch (e) { throw new Error("Invalid deck file: not JSON"); }
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw new Error("Invalid deck file: not an object");
  if (obj.app !== DS_TAG) throw new Error("Invalid deck file: not an NT Atlas deck file");
  if (obj.v !== DS_VERSION) throw new Error("Invalid deck file: unsupported version");
  if (!Array.isArray(obj.refs)) throw new Error("Invalid deck file: refs must be an array");
  if (obj.refs.length > DS_MAX_REFS) throw new Error("Invalid deck file: too many refs (max " + DS_MAX_REFS + ")");
  return { refs: obj.refs, cards: dsIsPlainObj(obj.cards) ? obj.cards : {} };
}
function dsFavKey(f) { return f.book + "|" + f.ch + "|" + f.v; }
function dsMergeCloze(ref, p, cardEntry, clozeMap) {
  if (!cardEntry || typeof cardEntry !== "object") return false;
  if (typeof clozeMap[ref] === "string" && clozeMap[ref] && dsClozeUsable(p, clozeMap[ref])) return false;
  var cloze = dsClozeUsable(p, cardEntry.cloze);
  if (!cloze) return false;
  clozeMap[ref] = cloze;
  return true;
}
function dsWriteCloze(clozeMap) {
  if (typeof localStorage === "undefined") return;
  try { localStorage.setItem(DS_CLOZE_KEY, JSON.stringify(clozeMap)); }
  catch (e) { if (typeof NTApp.toast === "function") NTApp.toast("Saving failed in this browser."); }
}
function dsInitStore(store) {
  if (!Array.isArray(store.favs)) store.favs = [];
  if (!dsIsPlainObj(store.cards)) store.cards = {};
}
function dsFavSet(store) {
  var have = {};
  store.favs.forEach(function (f) { if (f) have[dsFavKey(f)] = true; });
  return have;
}
function dsPushFav(store, have, ref, p) {
  have[dsFavKey(p)] = true;
  store.favs.push({ book: p.book, ch: p.ch, v: p.v });
  if (!store.cards[ref]) store.cards[ref] = { due: 0, ef: 2.5, rep: 0, gap: 0 };
}
function dsAfterImport(added, clozeDirty, clozeMap) {
  if (added && typeof NTApp.persist === "function") NTApp.persist();
  if (clozeDirty) dsWriteCloze(clozeMap);
  if (added && typeof NTApp.updateBadges === "function") NTApp.updateBadges();
}
function dsApplyDeck(deck) {
  var store = dsStore();
  if (!store) throw new Error("No app store available to import into");
  dsInitStore(store);
  var have = dsFavSet(store), seen = {}, added = 0, skipped = 0, clozeDirty = false;
  var clozeMap = dsClozeMap(null);
  deck.refs.forEach(function (e) {
    var p = dsNormRef(e);
    if (!p || !dsVerseOk(p)) { skipped++; return; }
    var key = dsFavKey(p), ref = dsRefLabel(p);
    if (seen[key]) { skipped++; return; }
    seen[key] = true;
    if (dsMergeCloze(ref, p, deck.cards[ref], clozeMap)) clozeDirty = true;
    if (have[key]) { skipped++; return; }
    dsPushFav(store, have, ref, p);
    added++;
  });
  dsAfterImport(added, clozeDirty, clozeMap);
  return { added: added, skipped: skipped };
}
NTApp.importDeckFile = function (input) {
  return dsReadInput(input).then(function (data) {
    var result = dsApplyDeck(dsParseDeck(data));
    if (typeof NTApp.toast === "function") {
      NTApp.toast("Deck imported: " + result.added + " added" +
        (result.skipped ? ", " + result.skipped + " skipped" : ""));
    }
    return result;
  });
};
