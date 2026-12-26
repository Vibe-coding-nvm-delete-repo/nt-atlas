"use strict";
/* App state + persistence. One store object, saved to localStorage; a failed save shows a visible warning (never silently dropped). */
window.NTApp = window.NTApp || {};
NTApp.BOOK_INDEX = {};
NTApp.NAME_INDEX = {};
NTApp.BOOKS.forEach(function (b) {
  NTApp.BOOK_INDEX[b.id] = b;
  NTApp.NAME_INDEX[b.name.replace(/\s+/g, "").toLowerCase()] = b.id;
});
/* Standard abbreviations used in the parallels table. */
NTApp.NAME_INDEX.matt = "MAT";
NTApp.NAME_INDEX.mrk = "MRK";
NTApp.NAME_INDEX.luk = "LUK";
NTApp.NAME_INDEX.jhn = "JHN";
NTApp.NT_ORDER = NTApp.BOOKS.map(function (b) { return b.id; });

var STORE_KEY = "nt-atlas-v2";
var LEGACY_KEY = "nt-atlas-v1";
function showSaveWarn() {
  if (typeof document === "undefined") return;
  var el = document.getElementById("saveWarn");
  if (el) el.style.display = "block";
  NTApp.storeOK = false;
}
function readStore(key) {
  try {
    var raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    showSaveWarn();
    return null;
  }
}
function defaultTheme() {
  try {
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
  } catch (e) { /* no media info available */ }
  return "light";
}
function emptyStore() {
  return { cards: {}, done: {}, favs: [], notes: "", chNotes: {}, read: {}, visited: {}, planStart: {}, ui: { font: "serif", theme: defaultTheme(), size: "m" } };
}
function isPlainObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
function verseExists(book, ch, v) {
  if (!NTApp.verses) return false;
  var vs = NTApp.verses(book, ch);
  return Object.prototype.hasOwnProperty.call(vs, String(v));
}
function validCardKey(k) {
  if (!NTApp.parseRef) return false;
  var p = NTApp.parseRef(k);
  return !!p && !!p.v && verseExists(p.book, p.ch, p.v);
}
function validFav(f) {
  if (!isPlainObj(f)) return false;
  return validReadKey(f.book + "|" + f.ch) && Number.isInteger(f.v) && f.v >= 1 &&
    verseExists(f.book, f.ch, f.v);
}
var CARD_FIELD_OK = {
  due: function (v) { return typeof v === "number" && isFinite(v); },
  ef: function (v) { return typeof v === "number" && v >= 1 && v <= 5; },
  rep: function (v) { return Number.isInteger(v) && v >= 0 && v <= 1000; },
  gap: function (v) { return typeof v === "number" && v >= 0 && v <= 3650; }
};
function validCard(c) {
  if (!isPlainObj(c)) return false;
  return Object.keys(CARD_FIELD_OK).every(function (k) {
    return c[k] === undefined || CARD_FIELD_OK[k](c[k]);
  });
}
function safeKeys(obj) {
  return Object.keys(obj).filter(function (k) { return k !== "__proto__" && k !== "constructor" && k !== "prototype"; });
}
function pickCards(raw, s) {
  if (!isPlainObj(raw.cards)) return;
  var keys = safeKeys(raw.cards).slice(0, 5000);
  keys.forEach(function (k) { if (validCardKey(k) && validCard(raw.cards[k])) s.cards[k] = raw.cards[k]; });
}
function validReadKey(k) {
  var p = k.split("|");
  if (p.length !== 2 || !NTApp.BOOK_INDEX[p[0]]) return false;
  var ch = +p[1];
  return Number.isInteger(ch) && ch >= 1 && ch <= NTApp.chapterCount(p[0]);
}
function pickRead(raw, s) {
  if (!isPlainObj(raw.read)) return;
  safeKeys(raw.read).slice(0, 1000).forEach(function (k) {
    if (!validReadKey(k)) return;
    if (typeof raw.read[k] === "number" && isFinite(raw.read[k])) s.read[k] = raw.read[k];
    else if (raw.read[k]) s.read[k] = true;
  });
}
function pickVisited(raw, s) {
  if (!isPlainObj(raw.visited)) return;
  safeKeys(raw.visited).slice(0, 1000).forEach(function (k) {
    if (!validReadKey(k)) return;
    if (typeof raw.visited[k] === "number" && isFinite(raw.visited[k])) s.visited[k] = raw.visited[k];
    else if (raw.visited[k]) s.visited[k] = true;
  });
}
function pickDone(raw, s) {
  if (!isPlainObj(raw.done)) return;
  safeKeys(raw.done).slice(0, 500).forEach(function (k) {
    if (/^plan(7|30|90)-\d+$/.test(k) && typeof raw.done[k] === "boolean") s.done[k] = raw.done[k];
  });
}
function pickUi(raw, s) {
  if (isPlainObj(raw.planStart)) s.planStart = raw.planStart;
  if (!isPlainObj(raw.ui)) return;
  if (["serif", "sans", "easy"].indexOf(raw.ui.font) >= 0) s.ui.font = raw.ui.font;
  if (["light", "dark"].indexOf(raw.ui.theme) >= 0) s.ui.theme = raw.ui.theme;
  if (["s", "m", "l"].indexOf(raw.ui.size) >= 0) s.ui.size = raw.ui.size;
  if (typeof raw.ui.voiceURI === "string" && raw.ui.voiceURI.length <= 200) s.ui.voiceURI = raw.ui.voiceURI;
  if (typeof raw.ui.rate === "number" && raw.ui.rate >= 0.5 && raw.ui.rate <= 2) {
    var opts = [0.8, 0.95, 1.1, 1.25, 1.4];
    s.ui.rate = opts.reduce(function (best, o) {
      return Math.abs(o - raw.ui.rate) < Math.abs(best - raw.ui.rate) ? o : best;
    }, opts[1]);
  }
}
function validChNote(e) {
  return isPlainObj(e) && typeof e.t === "number" && isFinite(e.t) && typeof e.x === "string" && e.x.length > 0;
}
function pickChNotes(raw, s) {
  if (!isPlainObj(raw.chNotes)) return;
  safeKeys(raw.chNotes).slice(0, 500).forEach(function (k) {
    if (!validReadKey(k) || !Array.isArray(raw.chNotes[k])) return;
    var list = raw.chNotes[k].filter(validChNote).slice(0, 50)
      .map(function (e) { return { t: e.t, x: e.x.slice(0, 2000) }; });
    if (list.length) s.chNotes[k] = list;
  });
}
function pickLast(raw, s) {
  if (!isPlainObj(raw.last) || !NTApp.BOOK_INDEX[raw.last.book]) return;
  if (Number.isInteger(raw.last.ch) && raw.last.ch >= 1 && raw.last.ch <= NTApp.chapterCount(raw.last.book)) {
    s.last = { book: raw.last.book, ch: raw.last.ch };
  }
}
function normalizeStore(raw) {
  var s = emptyStore();
  if (!isPlainObj(raw)) return s;
  pickCards(raw, s);
  pickRead(raw, s);
  pickVisited(raw, s);
  pickChNotes(raw, s);
  pickDone(raw, s);
  pickUi(raw, s);
  pickLast(raw, s);
  if (Array.isArray(raw.favs)) s.favs = raw.favs.filter(validFav).slice(0, 5000);
  if (typeof raw.notes === "string") s.notes = raw.notes.slice(0, 200000);
  return s;
}
NTApp.normalizeStore = normalizeStore;
NTApp.chNotesFor = function (bookId, ch) {
  var all = NTApp.S.chNotes || {};
  return all[NTApp.chKey(bookId, ch)] || [];
};
function mergeCards(cur, inc) {
  var out = {};
  Object.keys(cur).forEach(function (k) { out[k] = cur[k]; });
  Object.keys(inc).forEach(function (k) {
    var a = out[k];
    var b = inc[k];
    if (!a) { out[k] = b; return; }
    if ((b.rep || 0) > (a.rep || 0) || ((b.rep || 0) === (a.rep || 0) && (b.due || 0) > (a.due || 0))) out[k] = b;
  });
  return out;
}
function mergeReadVal(a, b) {
  if (typeof a === "number" && typeof b === "number") return Math.max(a, b);
  if (typeof a === "number") return a;
  if (typeof b === "number") return b;
  return a || b ? true : undefined;
}
function mergeRead(cur, inc) {
  var out = Object.assign({}, cur);
  Object.keys(inc).forEach(function (k) {
    var v = mergeReadVal(out[k], inc[k]);
    if (v !== undefined) out[k] = v;
  });
  return out;
}
function mergeFavs(cur, inc) {
  var seen = {};
  var out = [];
  cur.concat(inc).forEach(function (f) {
    var k = f.book + "|" + f.ch + "|" + f.v;
    if (!seen[k]) { seen[k] = true; out.push(f); }
  });
  return out;
}
function mergeChNoteList(a, b) {
  var seen = {};
  var out = [];
  (a || []).concat(b || []).forEach(function (e) {
    var k = e.t + "|" + e.x;
    if (!seen[k]) { seen[k] = true; out.push(e); }
  });
  out.sort(function (x, y) { return x.t - y.t; });
  return out.slice(-50);
}
function mergeChNotes(cur, inc) {
  var out = {};
  Object.keys(cur).forEach(function (k) { out[k] = cur[k]; });
  Object.keys(inc).forEach(function (k) { out[k] = mergeChNoteList(out[k], inc[k]); });
  return out;
}
function mergeDone(cur, inc) {
  var out = Object.assign({}, cur || {});
  Object.keys(inc || {}).forEach(function (k) { out[k] = out[k] || inc[k]; });
  return out;
}
function mergePlanStart(cur, inc) {
  var out = Object.assign({}, cur || {});
  Object.keys(inc || {}).forEach(function (k) {
    var a = out[k];
    var b = inc[k];
    out[k] = typeof a === "number" && typeof b === "number" ? Math.min(a, b) : (a || b);
  });
  return out;
}
function trimMiddle(s, cap) {
  if (s.length <= cap) return s;
  var half = Math.floor(cap / 2);
  return s.slice(0, half) + "\n\n[... middle trimmed to fit ...]\n\n" + s.slice(-half);
}
function mergeNotesText(cur, inc) {
  var base = cur || "";
  if (!inc || inc === base) return base;
  var joined = (base ? base + "\n\n--- imported backup ---\n" : "") + inc;
  return trimMiddle(joined, 200000);
}
/* Merge an imported (already normalized) backup into the current store without losing either side. UI prefs and last position stay with the current device. */
NTApp.mergeStore = function (cur, inc) {
  var out = emptyStore();
  out.cards = mergeCards(cur.cards || {}, inc.cards || {});
  out.read = mergeRead(cur.read || {}, inc.read || {});
  out.visited = mergeRead(cur.visited || {}, inc.visited || {});
  out.chNotes = mergeChNotes(cur.chNotes || {}, inc.chNotes || {});
  out.done = mergeDone(cur.done, inc.done);
  out.planStart = mergePlanStart(cur.planStart, inc.planStart);
  out.favs = mergeFavs(cur.favs || [], inc.favs || []);
  out.notes = mergeNotesText(cur.notes, inc.notes);
  out.ui = cur.ui || out.ui;
  out.last = cur.last;
  return out;
};
function loadStore() {
  var s = readStore(STORE_KEY);
  if (s) return normalizeStore(s);
  var legacy = readStore(LEGACY_KEY);
  if (legacy) {
    return normalizeStore({
      cards: legacy.cards, done: legacy.done, favs: legacy.favs, notes: legacy.notes
    });
  }
  return emptyStore();
}
NTApp.S = loadStore();
NTApp.storeOK = true;
NTApp.persist = function () {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(NTApp.S));
    NTApp.storeOK = true;
    var el = document.getElementById("saveWarn");
    if (el) el.style.display = "none";
  } catch (e) {
    showSaveWarn();
  }
};
NTApp.state = {
  book: "JHN", ch: 1, view: "overview",
  cardIdx: 0, cardShown: false,
  quiz: 0, quizMsg: "", searchQ: "", searchFilter: "All",
  charQ: "", charTags: [], charSort: { key: "rank", dir: 1 }, quoteQ: "",
  placeTags: [], placeSort: { key: "imp", dir: -1 }
};
NTApp.chKey = function (bookId, ch) { return bookId + "|" + ch; };
NTApp.isRead = function (bookId, ch) { return !!NTApp.S.read[NTApp.chKey(bookId, ch)]; };
NTApp.setRead = function (bookId, ch, value) {
  var k = NTApp.chKey(bookId, ch);
  if (value) NTApp.S.read[k] = Date.now(); else delete NTApp.S.read[k];
  NTApp.persist();
  if (NTApp.updateOverallProgress) NTApp.updateOverallProgress();
};
/* Chapters reached in the reader count toward overall completion alongside marked-read chapters. */
NTApp.markVisited = function (bookId, ch) {
  if (!NTApp.S.visited) NTApp.S.visited = {};
  var k = NTApp.chKey(bookId, ch);
  if (!NTApp.S.visited[k]) { NTApp.S.visited[k] = Date.now(); NTApp.persist(); }
};
NTApp.completedCount = function () {
  var seen = {};
  Object.keys(NTApp.S.read || {}).forEach(function (k) { seen[k] = true; });
  Object.keys(NTApp.S.visited || {}).forEach(function (k) { seen[k] = true; });
  return Math.min(260, Object.keys(seen).length);
};
NTApp.readLast7 = function () {
  var cutoff = Date.now() - 7 * 86400000;
  return Object.values(NTApp.S.read).filter(function (v) { return typeof v === "number" && v >= cutoff; }).length;
};
NTApp.dayKey = function (ts) {
  var d = new Date(ts);
  return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
};
NTApp.streakDays = function () {
  var days = new Set(Object.values(NTApp.S.read).filter(function (v) { return typeof v === "number"; }).map(NTApp.dayKey));
  var streak = 0;
  var cursor = new Date();
  if (!days.has(NTApp.dayKey(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(NTApp.dayKey(cursor.getTime()))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};
NTApp.dueInfo = function () {
  var refs = NTApp.deckRefs();
  var now = Date.now();
  var due = 0;
  var next = null;
  refs.forEach(function (r) {
    var d = NTApp.cardFor(r).due || 0;
    if (d <= now) due++;
    else if (next === null || d < next) next = d;
  });
  return { due: due, nextInMins: next === null ? null : Math.max(1, Math.round((next - now) / 60000)) };
};
NTApp.readCount = function (bookId) {
  var n = 0;
  for (var c = 1; c <= NTApp.chapterCount(bookId); c++) {
    if (NTApp.isRead(bookId, c)) n++;
  }
  return n;
};
NTApp.isFav = function (bookId, ch, v) {
  return NTApp.S.favs.some(function (f) { return f.book === bookId && f.ch === ch && f.v === v; });
};
/* Toggle a starred verse. Returns true if now starred. Starring also adds the verse to the flashcard deck. */
NTApp.toggleFav = function (bookId, ch, v) {
  var i = NTApp.S.favs.findIndex(function (f) { return f.book === bookId && f.ch === ch && f.v === v; });
  if (i >= 0) {
    NTApp.S.favs.splice(i, 1);
    NTApp.persist();
    return false;
  }
  NTApp.S.favs.push({ book: bookId, ch: ch, v: v });
  var ref = NTApp.refText(bookId, ch, v);
  if (!NTApp.S.cards[ref]) NTApp.S.cards[ref] = { due: 0, ef: 2.5, rep: 0, gap: 0 };
  NTApp.persist();
  return true;
};
NTApp.deckRefs = function () {
  var set = new Set(NTApp.KEY_VERSES);
  Object.keys(NTApp.S.cards).forEach(function (r) { set.add(r); });
  NTApp.S.favs.forEach(function (f) { set.add(NTApp.refText(f.book, f.ch, f.v)); });
  return Array.from(set).filter(function (r) { return NTApp.parseRef(r); });
};
NTApp.cardFor = function (ref) {
  if (!NTApp.S.cards[ref]) NTApp.S.cards[ref] = { due: 0, ef: 2.5, rep: 0, gap: 0 };
  return NTApp.S.cards[ref];
};
/* Grades: 0 = again (due in 10 minutes), 1 = good (1d, 3d, then x ef), 2 = easy (longer gap, raises ef). */
NTApp.gradeCard = function (ref, q) {
  var c = NTApp.cardFor(ref);
  if (q === 0) {
    c.rep = 0; c.gap = 0; c.due = Date.now() + 600000;
  } else if (q === 1) {
    c.rep += 1;
    c.gap = c.rep === 1 ? 1 : (c.rep === 2 ? 3 : Math.round((c.gap || 1) * c.ef));
    c.due = Date.now() + c.gap * 86400000;
  } else {
    c.ef = Math.max(1.3, (c.ef || 2.5) + 0.15);
    c.rep += 1;
    c.gap = Math.round((c.gap || 1) * c.ef * 1.4);
    c.due = Date.now() + c.gap * 86400000;
  }
  NTApp.persist();
};
NTApp.rememberPosition = function () {
  NTApp.S.last = { book: NTApp.state.book, ch: NTApp.state.ch };
  NTApp.persist();
};
NTApp.openBook = function (bookId, ch, verse) {
  if (!NTApp.bookById(bookId)) return;
  var clamped = Math.max(1, Math.min(NTApp.chapterCount(bookId), ch || 1));
  NTApp.state.book = bookId;
  NTApp.state.ch = clamped;
  NTApp.rememberPosition();
  var hash = "#" + bookId + "." + clamped + (verse ? "." + verse : "");
  try { window.history.replaceState(null, "", hash); } catch (e) { /* file:// may refuse */ }
  NTApp.switchView("read");
  window.scrollTo(0, 0);
  if (verse) NTApp.highlightVerse(verse);
};
NTApp.highlightVerse = function (v) {
  window.setTimeout(function () {
    var el = document.querySelector("#chapterText .v[data-v='" + v + "']");
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    el.classList.add("vflash");
    window.setTimeout(function () { el.classList.remove("vflash"); }, 2400);
  }, 60);
};
