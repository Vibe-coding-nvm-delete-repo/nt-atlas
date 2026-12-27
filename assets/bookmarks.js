"use strict";
/* Bookmarks (US-052): favourite passages saved to return to, kept separate from starred
   flashcards (NTApp.S.favs / toggleFav in state.js, which also add a deck card).
   Own storage key "nt-atlas-bookmarks-v1", following the sidecar pattern in
   views-memorize.js (nt-atlas-mnemonics/-leech/-cloze) and views-missing.js
   (nt-atlas-preimport): a dedicated key survives state.js normalizeStore (which
   strips unknown fields from the main store) and never pollutes the Memorize
   deck or the backup payload in views-missing.js. Format: [{book, ch, v, ts}].
   Emits CustomEvent "nt-bookmarks-changed" (detail {action, key, count}) on
   every change so the Reader star/bookmark buttons and the Bookmarks tab can
   stay in sync. Toggling returns true when the verse is now bookmarked
   (mirrors NTApp.toggleFav). Invalid book/chapter/verse values are rejected:
   bookmarkKey returns null and no change is saved. */
window.NTApp = window.NTApp || {};
var BM_KEY = "nt-atlas-bookmarks-v1";
var bmCache = null;
NTApp.BOOKMARK_KEY = BM_KEY;
function bmIsObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
function bmBookKnown(book) {
  if (!book || typeof book !== "string") return false;
  if (NTApp.BOOK_INDEX) return !!NTApp.BOOK_INDEX[book];
  if (NTApp.BOOKS) return NTApp.BOOKS.some(function (b) { return b.id === book; });
  return true;
}
function bmChOk(book, ch) {
  if (typeof NTApp.chapterCount !== "function") return true;
  var n = NTApp.chapterCount(book);
  return !n || ch <= n;
}
function bmNumsOk(book, ch, v) {
  if (!bmBookKnown(book)) return false;
  if (!Number.isInteger(ch) || !Number.isInteger(v) || ch < 1 || v < 1) return false;
  if (!bmChOk(book, ch)) return false;
  if (typeof NTApp.verseExists === "function" && NTApp.NT && !NTApp.verseExists(book, ch, v)) return false;
  return true;
}
function bmNorm(e) {
  if (!bmIsObj(e)) return null;
  if (!bmNumsOk(e.book, e.ch, e.v)) return null;
  return { book: e.book, ch: e.ch, v: e.v, ts: typeof e.ts === "number" && isFinite(e.ts) ? e.ts : 0 };
}
function bmLoad() {
  if (bmCache) return bmCache;
  var list = [];
  try {
    var raw = localStorage.getItem(BM_KEY);
    var p = raw ? JSON.parse(raw) : null;
    list = Array.isArray(p) ? p : (bmIsObj(p) && Array.isArray(p.items) ? p.items : []);
  } catch (e) { list = []; }
  var seen = {}, out = [];
  for (var i = 0; i < list.length && out.length < 5000; i++) {
    var e = bmNorm(list[i]);
    if (!e) continue;
    var k = e.book + "|" + e.ch + "|" + e.v;
    if (seen[k]) continue;
    seen[k] = true; out.push(e);
  }
  bmCache = out;
  return bmCache;
}
function bmSave() {
  try { localStorage.setItem(BM_KEY, JSON.stringify(bmCache || [])); } catch (e) {
    if (NTApp.toast) NTApp.toast("Saving failed in this browser.");
  }
}
function bmEmit(action, key) {
  if (typeof document === "undefined" || !document.dispatchEvent) return;
  var Ctor = window.CustomEvent || (typeof CustomEvent !== "undefined" ? CustomEvent : null);
  if (!Ctor) return;
  document.dispatchEvent(new Ctor("nt-bookmarks-changed", { detail: { action: action, key: key || null, count: bmLoad().length } }));
}
function bmFindIdx(key) {
  var list = bmLoad();
  for (var i = 0; i < list.length; i++) {
    if (list[i].book + "|" + list[i].ch + "|" + list[i].v === key) return i;
  }
  return -1;
}
function bmOrderIds() {
  if (Array.isArray(NTApp.NT_ORDER) && NTApp.NT_ORDER.length) return NTApp.NT_ORDER;
  if (Array.isArray(NTApp.BOOKS)) return NTApp.BOOKS.map(function (b) { return b.id; });
  return [];
}
function bmOrd(order, book) { var n = order[book]; return n === undefined ? 9999 : n; }
function bmCmpOf(order) {
  return function (a, b) {
    var d = bmOrd(order, a.book) - bmOrd(order, b.book);
    if (d) return d;
    d = a.ch - b.ch;
    if (d) return d;
    return a.v - b.v;
  };
}
function bmRefOf(e) {
  if (NTApp.refText) return NTApp.refText(e.book, e.ch, e.v);
  return e.book + " " + e.ch + ":" + e.v;
}
function bmKeyOf(key) {
  if (!key) return null;
  if (typeof key === "string") return key;
  if (bmIsObj(key)) return NTApp.bookmarkKey(key.book, key.ch, key.v);
  return null;
}
NTApp.bookmarkKey = function (book, ch, v) {
  if (!bmNumsOk(book, ch, v)) return null;
  return book + "|" + ch + "|" + v;
};
NTApp.isBookmarked = function (book, ch, v) {
  var k = NTApp.bookmarkKey(book, ch, v);
  if (!k) return false;
  return bmFindIdx(k) >= 0;
};
NTApp.toggleBookmark = function (book, ch, v) {
  var k = NTApp.bookmarkKey(book, ch, v);
  if (!k) return false;
  var i = bmFindIdx(k);
  if (i >= 0) {
    bmLoad().splice(i, 1);
    bmSave(); bmEmit("remove", k);
    return false;
  }
  bmLoad().push({ book: book, ch: ch, v: v, ts: Date.now() });
  bmSave(); bmEmit("add", k);
  return true;
};
NTApp.listBookmarks = function () {
  var order = {};
  bmOrderIds().forEach(function (id, i) { order[id] = i; });
  return bmLoad().map(function (e) {
    return { book: e.book, ch: e.ch, v: e.v, ref: bmRefOf(e), ts: e.ts };
  }).sort(bmCmpOf(order));
};
NTApp.removeBookmark = function (key) {
  var k = bmKeyOf(key);
  if (!k) return false;
  var i = bmFindIdx(k);
  if (i < 0) return false;
  bmLoad().splice(i, 1);
  bmSave(); bmEmit("remove", k);
  return true;
};
NTApp.clearBookmarks = function () {
  var n = bmLoad().length;
  if (!n) return 0;
  bmCache = [];
  bmSave(); bmEmit("clear", null);
  return n;
};
