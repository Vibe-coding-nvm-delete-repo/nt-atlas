"use strict";
/* One-tap deck file export/import (US-105 + US-089): verses plus each
   card's deck structure (cloze phrase, personal hook/mnemonic, image
   cue) — no progress or journal, so a group can share verses without a
   full backup.
   API: NTApp.buildDeckFile(opts?) -> pretty JSON string
        NTApp.downloadDeckFile(opts?) -> boolean
        NTApp.importDeckFile(file|text|object) -> Promise<{added, skipped}>
   File: {app:"nt-atlas-deck", v:1, exported:<ISO date>, refs:[...],
          cards:{<ref>:{mode?, cloze?, hook?, imageCue?}}} — refs are
          "Book C:V" labels. hook/imageCue are plain strings (imageCue is
          a URL or file name only; nothing is ever fetched from it).
   Export set: the starred deck (S.favs) first — that is the verses the
   user chose to share. Only when nothing is starred do we fall back to
   NTApp.deckRefs() (built-in KEY_VERSES + cards + favs), so an empty-favs
   deck still exports instead of an empty file. opts may inject
   {refs|favs, cloze, hooks|mnemonics, imageCues, exported} for probes.
   Hooks export by default (US-089: a saved hook "exports with that
   card's deck"). Opt out with opts {includeHook:false} (alias
   includeMnemonics) / {includeImageCue:false}; an unchecked
   #deckIncludeHook / #deckIncludeImageCue checkbox in the document is
   also honoured if the export flow renders one. views-missing.js renders
   #deckIncludeHook / #deckIncludeImageCue (default checked) beside the
   export button and passes the opt-outs explicitly. Share the file only
   with people you intend to see your personal notes.
   Guest sessions (US-115): the main-store import (favs/cards in S) is
   unchanged — persist() in guest mode serializes the pre-guest snapshot,
   so it is discarded on exit. The three sidecar keys above are separate
   localStorage keys outside that snapshot, so dsWriteSide/dsAfterImport
   refuse to write them while NTApp.isGuestSession() (typeof-guarded);
   the import result then carries {sidecarsSkipped:true, guest:true}
   (sidecarsSkipped only when a sidecar would have been written).
   Card sidecars (views-memorize.js, file-local mzSideGet/mzSideSet — no
   NTApp sidecar API is exposed, so the exact localStorage keys are reused):
     nt-atlas-cloze {ref:"blanked phrase"}  exported + merged (deck structure)
     nt-atlas-mnemonics {ref:"hook text"}   exported + merged (US-089)
     nt-atlas-image-cues {ref:"name/URL"}   exported + merged (US-089 image cue)
     nt-atlas-leech {ref:{fails,suspended,hintFirst,split}}  EXCLUDED — progress
     nt-atlas-mem-prefs {mode}              EXCLUDED — global pref, not per-ref
   Per-ref mode has no persistent store (cardMode is global, modeRef is
   ephemeral), so on export mode is emitted only when derivable for that
   ref: "cloze" when a usable cloze phrase exists, else the live
   state.modeRef/cardMode for the one ref being practised. On import a
   mode alone writes nothing (there is nowhere per-ref to put it); a
   cloze phrase is merged into nt-atlas-cloze when the ref has none yet
   (existing phrases are never overwritten). Likewise a hook is merged
   into nt-atlas-mnemonics and an image cue into nt-atlas-image-cues,
   each only when the ref has none yet (personal notes are never
   overwritten by an import); import accepts hook|mnemonic and
   imageCue|image|imageUrl|imageName per card, plus top-level
   mnemonics/hooks and imageCues maps as a fallback. Files exported
   before US-089 (no hook fields) import unchanged. Stale cloze phrases that the
   memorize view itself would ignore (not found past position 0 of the
   verse text) are not exported.
   Import merges refs into S.favs (direct push + one persist, mirroring
   toggleFav's default due-0 card for new refs; existing cards/favs are
   left untouched) and never touches read/visited/done/activity/notes/
   journal fields. Whole files that fail validation (unparseable, wrong
   app tag or version, refs not an array, over 1000 refs) are rejected;
   individual unresolvable, duplicate, or already-starred refs are
   counted as skipped. Extra fields in an incoming file (progress,
   leech, ...) are ignored, never imported.
   US-112 pseudonym + report-and-hide: exports carry sharedBy set to
   NTApp.pseudonymFor() (state.js own-key identity, never a real-name
   assumption) when that API is present and sharing is enabled
   (NTApp.profileIdentity().sharing === true; sharing:false/minor-off
   omits sharedBy, absent identity keeps the legacy stamp), and
   exclude hidden card refs
   and cards in hidden decks by default (NTApp.hiddenShares() own-key
   set: {kind:"deck"|"card",id,at} only -- no journal/note text).
   opts {includeHidden:true} overrides; excluded count is reported
   honestly as hiddenExcluded on the file and in the download toast.
   Imports likewise skip hidden card refs (counted in skipped and
   hiddenSkipped) and merge no sidecar text for them. */
window.NTApp = window.NTApp || {};
var DS_TAG = "nt-atlas-deck", DS_VERSION = 1, DS_MAX_REFS = 1000, DS_MAX_CLOZE = 500;
var DS_MAX_HOOK = 500, DS_MAX_IMAGE = 500;
var DS_CLOZE_KEY = "nt-atlas-cloze", DS_HOOK_KEY = "nt-atlas-mnemonics", DS_IMAGE_KEY = "nt-atlas-image-cues";
function dsIsPlainObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
function dsStore() {
  return dsIsPlainObj(NTApp.S) ? NTApp.S : null;
}
function dsIsGuest() {
  try { return typeof NTApp.isGuestSession === "function" && !!NTApp.isGuestSession(); }
  catch (e) { return false; }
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
function dsSideMap(key, injected) {
  if (dsIsPlainObj(injected)) return injected;
  if (typeof localStorage === "undefined") return {};
  try {
    var p = JSON.parse(localStorage.getItem(key) || "null");
    return dsIsPlainObj(p) ? p : {};
  } catch (e) { return {}; }
}
function dsClozeMap(opts) { return dsSideMap(DS_CLOZE_KEY, opts && opts.cloze); }
function dsHookMap(opts) {
  return dsSideMap(DS_HOOK_KEY, opts && (dsIsPlainObj(opts.hooks) ? opts.hooks : opts.mnemonics));
}
function dsImageMap(opts) {
  return dsSideMap(DS_IMAGE_KEY, opts && (dsIsPlainObj(opts.imageCues) ? opts.imageCues : opts.imageCue));
}
function dsCleanText(v, max) {
  if (typeof v !== "string") return null;
  var t = v.trim();
  return t ? t.slice(0, max) : null;
}
function dsInclude(opts, optName, boxId) {
  if (opts && opts[optName] === false) return false;
  if (typeof document !== "undefined" && boxId) {
    var box = document.getElementById(boxId);
    if (box && box.checked === false) return false;
  }
  return true;
}
function dsIncludeHook(opts) {
  return dsInclude(opts, "includeHook", "deckIncludeHook") && dsInclude(opts, "includeMnemonics", null);
}
function dsIncludeImage(opts) { return dsInclude(opts, "includeImageCue", "deckIncludeImageCue"); }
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
function dsHiddenAdd(sets, e) {
  if (!e) return;
  if (typeof e === "string") {
    var p = dsParseRefString(e);
    if (p) { sets.cards[dsFavKey(p)] = true; sets.cards[dsRefLabel(p)] = true; }
    else sets.decks[e] = true;
    return;
  }
  if (typeof e !== "object" || typeof e.id !== "string" || !e.id) return;
  if (e.kind === "card") {
    sets.cards[e.id] = true;
    var p2 = dsParseRefString(e.id);
    if (p2) { sets.cards[dsFavKey(p2)] = true; sets.cards[dsRefLabel(p2)] = true; }
  } else sets.decks[e.id] = true;
}
function dsHiddenSets(opts) {
  var sets = { decks: {}, cards: {} };
  if (typeof NTApp.hiddenShares === "function") {
    try { (NTApp.hiddenShares() || []).forEach(function (e) { dsHiddenAdd(sets, e); }); } catch (err) { /* treat as none hidden */ }
  }
  if (opts) {
    [opts.hidden, opts.hiddenRefs, opts.hiddenCards].forEach(function (l) { if (Array.isArray(l)) l.forEach(function (e) { dsHiddenAdd(sets, e); }); });
    if (Array.isArray(opts.hiddenDecks)) opts.hiddenDecks.forEach(function (e) { dsHiddenAdd(sets, { kind: "deck", id: String(e && e.id ? e.id : e) }); });
  }
  return sets;
}
function dsRefHidden(p, ref, sets) {
  if (sets.cards[ref] || sets.cards[dsFavKey(p)]) return true;
  var store = dsStore(), card = store && store.cards ? store.cards[ref] : null;
  var deckId = card && typeof card.deckId === "string" ? card.deckId : null;
  return !!(deckId && sets.decks[deckId]);
}
function dsSharedBy() {
  if (typeof NTApp.profileIdentity === "function") {
    try {
      var ident = NTApp.profileIdentity();
      if (ident && typeof ident === "object" && ident.sharing !== true) return null;
    } catch (e) { /* absent/failed identity keeps legacy behaviour below */ }
  }
  if (typeof NTApp.pseudonymFor !== "function") return null;
  try { var s = NTApp.pseudonymFor(); return typeof s === "string" && s ? s : null; } catch (e) { return null; }
}
function dsCardEntry(ref, p, clozeMap, hookMap, imageMap, incHook, incImage) {
  var entry = {};
  var cloze = dsClozeUsable(p, clozeMap[ref]);
  var st = NTApp.state || {};
  var liveMode = (st.modeRef === ref && (st.cardMode === "cloze" || st.cardMode === "reverse")) ? st.cardMode : null;
  if (cloze) { entry.mode = "cloze"; entry.cloze = cloze; }
  else if (liveMode) entry.mode = liveMode;
  if (incHook) {
    var hook = dsCleanText(hookMap[ref], DS_MAX_HOOK);
    if (hook) entry.hook = hook;
  }
  if (incImage) {
    var image = dsCleanText(imageMap[ref], DS_MAX_IMAGE);
    if (image) entry.imageCue = image;
  }
  return entry;
}
function dsPickedRefs(opts) {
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
  return picked;
}
function dsExportCards(picked, opts) {
  var clozeMap = dsClozeMap(opts), hookMap = dsHookMap(opts), imageMap = dsImageMap(opts);
  var incHook = dsIncludeHook(opts), incImage = dsIncludeImage(opts);
  var hideSets = (opts && opts.includeHidden === true) ? null : dsHiddenSets(opts);
  var refs = [], cards = {}, hiddenExcluded = 0;
  picked.forEach(function (p) {
    var ref = dsRefLabel(p);
    if (hideSets && dsRefHidden(p, ref, hideSets)) { hiddenExcluded++; return; }
    refs.push(ref);
    var entry = dsCardEntry(ref, p, clozeMap, hookMap, imageMap, incHook, incImage);
    if (Object.keys(entry).length) cards[ref] = entry;
  });
  return { refs: refs, cards: cards, hiddenExcluded: hiddenExcluded };
}
NTApp.buildDeckFile = function (opts) {
  var picked = dsExportCards(dsPickedRefs(opts), opts);
  var exported = (opts && typeof opts.exported === "string" && opts.exported)
    ? opts.exported : new Date().toISOString();
  var file = { app: DS_TAG, v: DS_VERSION, exported: exported, refs: picked.refs, cards: picked.cards };
  var sharedBy = dsSharedBy();
  if (sharedBy) file.sharedBy = sharedBy;
  if (picked.hiddenExcluded) file.hiddenExcluded = picked.hiddenExcluded;
  return JSON.stringify(file, null, 2) + "\n";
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
NTApp.downloadDeckFile = function (opts) {
  var text = NTApp.buildDeckFile(opts);
  if (!dsDownload(text)) return false;
  var n = 0, hex = 0; try { var parsed = JSON.parse(text); n = (parsed.refs || []).length; hex = parsed.hiddenExcluded || 0; } catch (e) { n = 0; }
  if (typeof NTApp.toast === "function") NTApp.toast((n ? "Deck file downloaded (" + n + " verses)" : "Deck file downloaded") + (hex ? ", " + hex + " hidden excluded" : ""));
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
  var side = dsDeckSideMaps(obj);
  return { refs: obj.refs, cards: dsIsPlainObj(obj.cards) ? obj.cards : {}, mnemonics: side.mnemonics, imageCues: side.imageCues };
}
function dsDeckSideMaps(obj) {
  var mnem = dsIsPlainObj(obj.mnemonics) ? obj.mnemonics : obj.hooks;
  return {
    mnemonics: dsIsPlainObj(mnem) ? mnem : {},
    imageCues: dsIsPlainObj(obj.imageCues) ? obj.imageCues : {}
  };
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
function dsCardText(entry, names) {
  if (!entry || typeof entry !== "object") return null;
  for (var i = 0; i < names.length; i++) {
    if (typeof entry[names[i]] === "string" && entry[names[i]]) return entry[names[i]];
  }
  return null;
}
function dsMergeText(ref, incoming, map, max) {
  if (typeof map[ref] === "string" && map[ref].trim()) return false;
  var t = dsCleanText(incoming, max);
  if (!t) return false;
  map[ref] = t;
  return true;
}
function dsMergeHook(ref, entry, deck, hookMap) {
  var incoming = dsCardText(entry, ["hook", "mnemonic"]) || deck.mnemonics[ref] || null;
  return dsMergeText(ref, incoming, hookMap, DS_MAX_HOOK);
}
function dsMergeImage(ref, entry, deck, imageMap) {
  var incoming = dsCardText(entry, ["imageCue", "image", "imageUrl", "imageName"]) || deck.imageCues[ref] || null;
  return dsMergeText(ref, incoming, imageMap, DS_MAX_IMAGE);
}
function dsWriteSide(key, map) {
  if (dsIsGuest()) return false;
  if (typeof localStorage === "undefined") return false;
  try { localStorage.setItem(key, JSON.stringify(map)); return true; }
  catch (e) { if (typeof NTApp.toast === "function") NTApp.toast("Saving failed in this browser."); return false; }
}
function dsWriteCloze(clozeMap) { dsWriteSide(DS_CLOZE_KEY, clozeMap); }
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
function dsAfterImport(added, maps) {
  if (added && typeof NTApp.persist === "function") NTApp.persist();
  var guest = dsIsGuest();
  var dirty = !!(maps.clozeDirty || maps.hookDirty || maps.imageDirty);
  if (!guest) {
    if (maps.clozeDirty) dsWriteCloze(maps.clozeMap);
    if (maps.hookDirty) dsWriteSide(DS_HOOK_KEY, maps.hookMap);
    if (maps.imageDirty) dsWriteSide(DS_IMAGE_KEY, maps.imageMap);
  }
  if (added && typeof NTApp.updateBadges === "function") NTApp.updateBadges();
  return { sidecarsSkipped: !!(guest && dirty), guest: guest };
}
function dsApplyDeck(deck) {
  var store = dsStore();
  if (!store) throw new Error("No app store available to import into");
  dsInitStore(store);
  var have = dsFavSet(store), seen = {}, added = 0, skipped = 0, hiddenSkipped = 0;
  var hideSets = dsHiddenSets(null);
  var maps = {
    clozeMap: dsClozeMap(null), hookMap: dsHookMap(null), imageMap: dsImageMap(null),
    clozeDirty: false, hookDirty: false, imageDirty: false
  };
  deck.refs.forEach(function (e) {
    var p = dsNormRef(e);
    if (!p || !dsVerseOk(p)) { skipped++; return; }
    var key = dsFavKey(p), ref = dsRefLabel(p);
    if (seen[key]) { skipped++; return; }
    seen[key] = true;
    if (dsRefHidden(p, ref, hideSets)) { skipped++; hiddenSkipped++; return; }
    if (dsMergeCloze(ref, p, deck.cards[ref], maps.clozeMap)) maps.clozeDirty = true;
    if (dsMergeHook(ref, deck.cards[ref], deck, maps.hookMap)) maps.hookDirty = true;
    if (dsMergeImage(ref, deck.cards[ref], deck, maps.imageMap)) maps.imageDirty = true;
    if (have[key]) { skipped++; return; }
    dsPushFav(store, have, ref, p);
    added++;
  });
  var after = dsAfterImport(added, maps);
  return { added: added, skipped: skipped, hiddenSkipped: hiddenSkipped, sidecarsSkipped: after.sidecarsSkipped, guest: after.guest };
}
NTApp.importDeckFile = function (input) {
  return dsReadInput(input).then(function (data) {
    var result = dsApplyDeck(dsParseDeck(data));
    if (typeof NTApp.toast === "function") {
      NTApp.toast("Deck imported: " + result.added + " added" +
        (result.skipped ? ", " + result.skipped + " skipped" : "") +
        (result.sidecarsSkipped ? ", sidecar notes skipped in guest session" : ""));
    }
    return result;
  });
};
