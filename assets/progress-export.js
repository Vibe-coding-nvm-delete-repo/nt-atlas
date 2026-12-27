"use strict";
/* Progress export beyond the JSON backup (US-176): a CSV of completed
   chapters and an Anki-ready tab-separated verse deck, both in open
   formats that other tools can open directly.
   API: NTApp.buildProgressCsv(opts?) -> CSV text (CRLF-free, LF rows)
        NTApp.buildAnkiExport(opts?) -> TSV text (one card per line)
        NTApp.downloadProgressCsv() -> boolean
        NTApp.downloadAnkiDeck() -> boolean
   Store shapes read live (state.js): S.read is
   { "BOOK|ch": <ms timestamp> | true } for marked-read chapters and
   S.favs is [{ book, ch, v }]; the deck is NTApp.deckRefs() when
   available (built-in KEY_VERSES + cards + favs), else favs + card
   keys. opts may inject { read } for buildProgressCsv or
   { refs | favs | cards } for buildAnkiExport (headless probes), plus
   { mnemonics } to inject the per-card hook map instead of reading the
   nt-atlas-mnemonics sidecar store (views-memorize.js).
   CSV columns: book,chapter,completed — book is the book name when
   resolvable else the book id; completed is the local day the chapter
   was marked read (YYYY-MM-DD from its timestamp) or "true".
   Anki columns: Front<TAB>Back<TAB>Tags<TAB>Mnemonic — Front is the
   reference plus a short cue (first words of the verse); Back is the
   full verse text; Tags is "nt-atlas"; Mnemonic (US-089 tail, added
   fourth column) is the card's own recall hook from the
   nt-atlas-mnemonics sidecar {ref: "hook text"}, trimmed to 500 chars
   like the store that writes it, or empty when the card has none.
   The generated first-letters acronym is not exported: it is derived
   display text, not the saved personal hook. There is no header row.
   FORMAT CHANGE: rows now carry a 4th field. The first three columns
   keep their positions, so an existing Front/Back/Tags mapping still
   imports the verse cards; map the 4th column to a Mnemonic field to
   keep the hooks, or leave it unmapped to drop them on import. Tabs
   and newlines are stripped from every field so separators can never
   break a row. (The JSON deck file in deck-share.js still excludes
   mnemonics by design: it is for sharing verses with a group.) */
window.NTApp = window.NTApp || {};
function peStore() {
  return (NTApp.S && typeof NTApp.S === "object" && !Array.isArray(NTApp.S)) ? NTApp.S : {};
}
function peBookOrder() {
  var ids = (Array.isArray(NTApp.NT_ORDER) && NTApp.NT_ORDER.length)
    ? NTApp.NT_ORDER
    : (Array.isArray(NTApp.BOOKS) ? NTApp.BOOKS.map(function (b) { return b.id; }) : []);
  var order = {};
  ids.forEach(function (id, i) { order[id] = i; });
  return order;
}
function peOrd(order, book) { return order[book] === undefined ? 9999 : order[book]; }
function peCmp(order, a, b) {
  return peOrd(order, a.book) - peOrd(order, b.book) || String(a.book).localeCompare(String(b.book)) ||
    a.ch - b.ch || (a.v || 0) - (b.v || 0);
}
function peBookName(book) {
  var meta = typeof NTApp.bookById === "function" ? NTApp.bookById(book) : null;
  if (meta && meta.name) return meta.name;
  if (Array.isArray(NTApp.BOOKS)) {
    for (var i = 0; i < NTApp.BOOKS.length; i++) if (NTApp.BOOKS[i].id === book) return NTApp.BOOKS[i].name || book;
  }
  return book;
}
function peDayOf(ts) {
  if (typeof NTApp.localDay === "function") {
    try { return NTApp.localDay(ts); } catch (e) { /* fall through */ }
  }
  var d = new Date(ts);
  if (isNaN(d.getTime())) return "";
  var p = function (n) { return n < 10 ? "0" + n : String(n); };
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function peCsvField(v) {
  var s = String(v === null || v === undefined ? "" : v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function peReadRaw(opts) {
  if (opts && Object.prototype.hasOwnProperty.call(opts, "read")) return opts.read;
  return peStore().read;
}
function peIsReadMap(raw) {
  if (!raw) return false;
  if (typeof raw !== "object") return false;
  return !Array.isArray(raw);
}
function peReadKeyOk(p, ch) {
  if (p.length !== 2) return false;
  if (!p[0]) return false;
  if (!Number.isInteger(ch)) return false;
  if (ch < 1) return false;
  return true;
}
function peBookKnown(book) {
  if (!NTApp.BOOK_INDEX) return true;
  return !!NTApp.BOOK_INDEX[book];
}
function peChapterOk(book, ch) {
  if (typeof NTApp.chapterCount !== "function") return true;
  var count = NTApp.chapterCount(book);
  if (!count) return false;
  return ch <= count;
}
function peReadEntry(key, val) {
  if (!val) return null;
  var p = String(key).split("|");
  var ch = Number(p[1]);
  if (!peReadKeyOk(p, ch)) return null;
  if (!peBookKnown(p[0])) return null;
  if (!peChapterOk(p[0], ch)) return null;
  return { book: p[0], ch: ch, val: val };
}
function peReadEntries(opts) {
  var raw = peReadRaw(opts);
  if (!peIsReadMap(raw)) return [];
  var out = [];
  Object.keys(raw).forEach(function (key) {
    var e = peReadEntry(key, raw[key]);
    if (e) out.push(e);
  });
  return out;
}
NTApp.buildProgressCsv = function (opts) {
  var order = peBookOrder();
  var rows = ["book,chapter,completed"];
  peReadEntries(opts).sort(function (a, b) { return peCmp(order, a, b); }).forEach(function (e) {
    var done = (typeof e.val === "number" && isFinite(e.val) && e.val > 0) ? peDayOf(e.val) : "true";
    rows.push([peCsvField(peBookName(e.book)), peCsvField(e.ch), peCsvField(done)].join(","));
  });
  return rows.join("\n") + "\n";
};
function peParseRefString(s) {
  if (typeof NTApp.parseRef === "function") {
    try {
      var p = NTApp.parseRef(s);
      if (p) return { book: p.book, ch: p.ch, v: p.v };
    } catch (e) { /* fall through */ }
  }
  var m = String(s || "").match(/^(.+?)\s+(\d+):(\d+)$/);
  if (!m) return null;
  var book = null;
  if (Array.isArray(NTApp.BOOKS)) {
    for (var i = 0; i < NTApp.BOOKS.length; i++) {
      if (NTApp.BOOKS[i].name === m[1] || NTApp.BOOKS[i].id === m[1]) { book = NTApp.BOOKS[i].id; break; }
    }
  }
  return book ? { book: book, ch: +m[2], v: +m[3] } : null;
}
function peNormRef(e) {
  if (!e) return null;
  if (typeof e === "string") return peParseRefString(e);
  if (typeof e.book === "string" && Number.isInteger(e.ch) && Number.isInteger(e.v) && e.ch >= 1 && e.v >= 1) {
    return { book: e.book, ch: e.ch, v: e.v };
  }
  return null;
}
function peCardKeys(cards) {
  if (!(cards && typeof cards === "object")) return [];
  return Object.keys(cards);
}
function peInjectedRefs(opts) {
  if (!opts) return null;
  if (Array.isArray(opts.refs)) return opts.refs;
  return null;
}
function peHasFavsOpt(opts) {
  if (!opts) return false;
  return Object.prototype.hasOwnProperty.call(opts, "favs");
}
function peFavEntries(opts) {
  var favs = Array.isArray(opts.favs) ? opts.favs : [];
  return favs.concat(peCardKeys(opts.cards));
}
function peDeckRefs() {
  if (typeof NTApp.deckRefs !== "function") return null;
  try {
    var refs = NTApp.deckRefs();
    if (Array.isArray(refs) && refs.length) return refs;
  } catch (e) { /* fall through */ }
  return null;
}
function peStoreRefs() {
  var store = peStore();
  var favs = Array.isArray(store.favs) ? store.favs : [];
  return favs.concat(peCardKeys(store.cards));
}
function peSources(opts) {
  var refs = peInjectedRefs(opts);
  if (refs) return refs;
  if (peHasFavsOpt(opts)) return peFavEntries(opts);
  var deck = peDeckRefs();
  if (deck) return deck;
  return peStoreRefs();
}
var PE_MNEM_KEY = "nt-atlas-mnemonics", PE_MAX_MNEM = 500;
function peMnemonicMap(opts) {
  if (opts && opts.mnemonics && typeof opts.mnemonics === "object" && !Array.isArray(opts.mnemonics)) return opts.mnemonics;
  if (typeof localStorage === "undefined") return {};
  try {
    var p = JSON.parse(localStorage.getItem(PE_MNEM_KEY) || "null");
    return (p && typeof p === "object" && !Array.isArray(p)) ? p : {};
  } catch (e) { return {}; }
}
function peMnemonicFor(ref, map) {
  var v = map ? map[ref] : null;
  if (typeof v !== "string") return "";
  return peCleanField(v.slice(0, PE_MAX_MNEM));
}
function peCleanField(s) {
  return String(s === null || s === undefined ? "" : s).replace(/[\t\r\n]+/g, " ").replace(/\s{2,}/g, " ").trim();
}
function peVerseText(p) {
  if (typeof NTApp.verseText !== "function") return "";
  try { return String(NTApp.verseText(p.book, p.ch, p.v) || ""); } catch (e) { return ""; }
}
function peRefLabel(p) {
  if (typeof NTApp.refText === "function") {
    try { return NTApp.refText(p.book, p.ch, p.v); } catch (e) { /* fall through */ }
  }
  return peBookName(p.book) + " " + p.ch + ":" + p.v;
}
function peFront(p, verse) {
  var words = peCleanField(verse).split(/\s+/).filter(Boolean);
  var cue = words.length > 3 ? words.slice(0, 3).join(" ") + "…" : words.join(" ");
  return peCleanField(peRefLabel(p) + (cue ? " — " + cue : ""));
}
NTApp.buildAnkiExport = function (opts) {
  var order = peBookOrder(), seen = {}, refs = [];
  peSources(opts).forEach(function (e) {
    var p = peNormRef(e);
    if (!p) return;
    var key = p.book + "|" + p.ch + "|" + p.v;
    if (seen[key]) return;
    seen[key] = true;
    refs.push(p);
  });
  refs.sort(function (a, b) { return peCmp(order, a, b); });
  var mnemMap = peMnemonicMap(opts);
  var lines = refs.map(function (p) {
    var verse = peVerseText(p);
    return [peFront(p, verse), peCleanField(verse), "nt-atlas", peMnemonicFor(peRefLabel(p), mnemMap)].join("\t");
  });
  return lines.length ? lines.join("\n") + "\n" : "";
}
function peDownload(text, type, prefix, ext) {
  if (typeof document === "undefined" || typeof Blob === "undefined" || typeof URL === "undefined") return false;
  var blob = new Blob([text], { type: type });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = prefix + "-" + peDayOf(Date.now()) + ext;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  var href = a.href;
  window.setTimeout(function () { URL.revokeObjectURL(href); }, 2000);
  return true;
}
NTApp.downloadProgressCsv = function () {
  if (!peDownload(NTApp.buildProgressCsv(), "text/csv;charset=utf-8", "nt-atlas-progress", ".csv")) return false;
  if (typeof NTApp.toast === "function") NTApp.toast("Reading progress CSV downloaded");
  return true;
};
NTApp.downloadAnkiDeck = function () {
  if (!peDownload(NTApp.buildAnkiExport(), "text/plain;charset=utf-8", "nt-atlas-anki", ".txt")) return false;
  if (typeof NTApp.toast === "function") NTApp.toast("Anki verse deck downloaded");
  return true;
};
