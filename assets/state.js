"use strict";
/* App state + persistence. One store object, saved to localStorage; a failed save shows a visible warning (never silently dropped). US-225 sensitive notes: chNotes entries and prayers carry sensitive (only ===true sets it; normalize defaults absent/non-true to false); NTApp.setEntrySensitive(id,on) sets it via id "book|ch|index" (chapter note) or prayer id; NTApp.stripSensitive(store,opts)/NTApp.buildBackupData(opts) drop sensitive entries unless opts.includeSensitive===true; deviceOnly (US-225 device-only): chNotes {t,x,deviceOnly} + prayers {deviceOnly} (only ===true sets it, normalize defaults absent/non-true to false); NTApp.setEntryDeviceOnly(kind,id,on) sets it for kind chNotes|prayers via entryById; stripSensitive(store,{deviceOnly:true}) drops deviceOnly entries regardless of includeSensitive (in addition to sensitive behaviour, partitions included); buildBackupData(opts) ALWAYS excludes deviceOnly (forces deviceOnly:true even when opts.includeSensitive===true -- explicit sensitive opt-in never carries device-only entries). Backup coverage: this file has NO backup builder -- the live builder backupPayload() is in views-missing.js (not owned here) and stays UNCOVERED until the parent wires NTApp.stripSensitive there; S.notes free-journal text has no per-entry flag (uncovered). US-106 profiles: partitions[profileId] holds cards/read/favs/chNotes/prayers/activityDays/recent/done/visited/todayReviews/todayNew/freezesUsed per profile (notes journal stays shared top-level only), active profile mirrored on S top level and synced at persist/switch/backup (persisted+backup JSON therefore carries active progress twice: top level + its partition); profiles/activeProfileId normalize (absent->main only, malformed filtered/deduped cap 20, active forced valid); optional PINs NOT implemented in this slice; backup includes partitions as-is and stripSensitive strips sensitive entries in every partition. US-115 guest session: NTApp.startGuestSession() deep-clones (JSON) the entire store S after syncPart into an in-memory-only guestSnapFull snapshot (never persisted, so a reload drops guest mode entirely); during guest mode persist() serializes a fresh clone of that whole-store snapshot, byte-identical to the pre-guest persist output, so no guest mutation (notes journal, decks, ui, plans, profiles incl. non-active partitions) reaches storage, and switchProfile/createProfile/createDeck/renameDeck/deleteDeck refuse (false) during guest while NTApp.isGuestSession() exposes the flag for separate-key writers; NTApp.endGuestSession() restores the whole store field-by-field onto NTApp.S (deleting keys absent from the snapshot, assigning clones), clears the guest flag before persisting, calls updateOverallProgress, and persists the restored state, and re-starting while already guest is a no-op that keeps the original snapshot. US-090 tail: NTApp.deleteDeck(id) refuses "main" and unknown ids (false), otherwise moves that deck's cards to "main" in every partition, removes the deck, persists, and returns true. US-112 pseudonym defaults + report-and-hide: own keys nt-atlas-pseudonym ({profileId:{name,sharing,minor}}) and nt-atlas-hidden-shares ({entries:[{kind,id,at}]}, no journal/note text); new profiles get a generated "Reader-XXXX" pseudonym (blank name uses it as the profile name; under-13 bands 6-9/10-12 default sharing:false) via NTApp.pseudonymFor/profileIdentity/setPseudonym/setSharingEnabled/generatePseudonym; NTApp.reportAndHide(target)/unhide/isHidden/hiddenShares hide a deck or card ref locally, decksList() filters hidden decks, and deck-share export excludes hidden refs by default. Guest sessions keep both sets memory-only like co-read. */
window.NTApp = window.NTApp || {};
NTApp.BOOK_INDEX = {};
NTApp.NAME_INDEX = {};
NTApp.BOOKS.forEach(function (b) {
  NTApp.BOOK_INDEX[b.id] = b;
  NTApp.NAME_INDEX[b.name.replace(/\s+/g, "").toLowerCase()] = b.id; });
/* Standard abbreviations used in the parallels table. */
NTApp.NAME_INDEX.matt = "MAT";
NTApp.NAME_INDEX.mrk = "MRK";
NTApp.NAME_INDEX.luk = "LUK";
NTApp.NAME_INDEX.jhn = "JHN";
NTApp.NT_ORDER = NTApp.BOOKS.map(function (b) { return b.id; });
var STORE_KEY = "nt-atlas-v2";
var LEGACY_KEY = "nt-atlas-v1";
function showSaveWarn() { if (typeof document === "undefined") return; var el = document.getElementById("saveWarn"); if (el) el.style.display = "block"; NTApp.storeOK = false; }
function readStore(key) { try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { showSaveWarn(); return null; } }
function defaultTheme() { try { if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark"; } catch (e) { /* no media info available */ } return "light"; }
function emptyStore() {
  return { cards: {}, decks: [{ id: "main", name: "Main deck" }], done: {}, favs: [], notes: "", chNotes: {}, read: {}, visited: {}, planStart: {}, customPlans: [], planPause: {}, planOffset: {}, planSkipped: {}, planSpread: {}, activityDays: [], recent: [], prayers: [], todayReviews: { date: "", count: 0 }, todayNew: { date: "", refs: [] }, freezesUsed: 0, profiles: [{ id: "main", name: "Main" }], activeProfileId: "main", partitions: { main: { cards: {}, read: {}, favs: [], chNotes: {}, prayers: [], activityDays: [], recent: [], done: {}, visited: {}, todayReviews: { date: "", count: 0 }, todayNew: { date: "", refs: [] }, freezesUsed: 0 } }, ui: { font: "serif", theme: defaultTheme(), size: "m", newLimit: 10, reviewLimit: 50, comeback: false, comebackCap: 15, weeklyGoal: 5, resume: null } };
}
function isPlainObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
function verseExists(book, ch, v) {
  if (!NTApp.verses) return false;
  var vs = NTApp.verses(book, ch);
  return Object.prototype.hasOwnProperty.call(vs, String(v));
} NTApp.verseExists = verseExists;
function validCardKey(k) { if (!NTApp.parseRef) return false; var p = NTApp.parseRef(k); return !!p && !!p.v && verseExists(p.book, p.ch, p.v); }
function validFav(f) { if (!isPlainObj(f)) return false; return validReadKey(f.book + "|" + f.ch) && Number.isInteger(f.v) && f.v >= 1 && verseExists(f.book, f.ch, f.v); }
var CARD_FIELD_OK = {
  due: function (v) { return typeof v === "number" && isFinite(v); },
  ef: function (v) { return typeof v === "number" && v >= 1 && v <= 5; },
  rep: function (v) { return Number.isInteger(v) && v >= 0 && v <= 1000; },
  gap: function (v) { return typeof v === "number" && v >= 0 && v <= 3650; }
};
function validCard(c) { if (!isPlainObj(c)) return false; return Object.keys(CARD_FIELD_OK).every(function (k) { return c[k] === undefined || CARD_FIELD_OK[k](c[k]); }); }
function safeKeys(obj) {
  return Object.keys(obj).filter(function (k) { return k !== "__proto__" && k !== "constructor" && k !== "prototype"; });
}
function pickCards(raw, s) { if (!isPlainObj(raw.cards)) return; safeKeys(raw.cards).slice(0, 5000).forEach(function (k) { if (validCardKey(k) && validCard(raw.cards[k])) { var c = Object.assign({}, raw.cards[k]); c.deckId = normDeckId(s, c.deckId); s.cards[k] = c; } }); }
function normDeckId(s, id) { return typeof id === "string" && (s.decks || []).some(function (d) { return d.id === id; }) ? id : "main"; }
function validDeck(d) { return isPlainObj(d) && typeof d.id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(d.id) && typeof d.name === "string" && !!d.name.trim(); }
function pickDecks(raw, s) { var seen = {}, out = []; if (Array.isArray(raw.decks)) raw.decks.slice(0, 50).forEach(function (d) { if (validDeck(d) && !seen[d.id]) { seen[d.id] = 1; out.push({ id: d.id, name: d.name.trim().slice(0, 80) }); } }); s.decks = out.length ? out : [{ id: "main", name: "Main deck" }]; if (out.length && !seen.main) s.decks.unshift({ id: "main", name: "Main deck" }); }
var PROG_KEYS = ["cards", "read", "favs", "chNotes", "prayers", "activityDays", "recent", "done", "visited", "todayReviews", "todayNew", "freezesUsed"]; function emptyPartition() { return { cards: {}, read: {}, favs: [], chNotes: {}, prayers: [], activityDays: [], recent: [], done: {}, visited: {}, todayReviews: { date: "", count: 0 }, todayNew: { date: "", refs: [] }, freezesUsed: 0 }; } /* notes journal is shared top-level only, never partitioned */
function validProfile(p) { return isPlainObj(p) && typeof p.id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(p.id) && p.id !== "__proto__" && p.id !== "constructor" && p.id !== "prototype" && typeof p.name === "string" && !!p.name.trim(); }
function pickProfiles(raw, s) { var seen = {}, out = []; if (Array.isArray(raw.profiles)) raw.profiles.slice(0, 500).forEach(function (p) { if (validProfile(p) && !seen[p.id]) { seen[p.id] = 1; out.push({ id: p.id, name: p.name.trim().slice(0, 80) }); } }); if (!seen.main) out.unshift({ id: "main", name: "Main" }); out = out.slice(0, 20); if (!out.some(function (p) { return p.id === "main"; })) { out.unshift({ id: "main", name: "Main" }); out = out.slice(0, 20); } s.profiles = out; s.activeProfileId = typeof raw.activeProfileId === "string" && out.some(function (p) { return p.id === raw.activeProfileId; }) ? raw.activeProfileId : "main"; }
function normPartition(rawP, decks) { var p = emptyPartition(); if (!isPlainObj(rawP)) return p; var t = emptyPartition(); t.decks = decks; pickCards(rawP, t); pickRead(rawP, t); pickChNotes(rawP, t); pickDone(rawP, t); pickActivityDays(rawP, t); pickRecent(rawP, t); pickPrayers(rawP, t); pickVisited(rawP, t); pickTodayReviews(rawP, t); pickTodayNew(rawP, t); if (Number.isInteger(rawP.freezesUsed) && rawP.freezesUsed >= 0) t.freezesUsed = Math.min(rawP.freezesUsed, 100); if (Array.isArray(rawP.favs)) t.favs = rawP.favs.filter(validFav).slice(0, 5000); PROG_KEYS.forEach(function (k) { p[k] = t[k]; }); return p; }
function syncPart(s) { if (!isPlainObj(s) || typeof s.activeProfileId !== "string") return null; if (!isPlainObj(s.partitions)) s.partitions = {}; var p = s.partitions[s.activeProfileId]; if (!isPlainObj(p)) p = s.partitions[s.activeProfileId] = emptyPartition(); PROG_KEYS.forEach(function (k) { p[k] = s[k] === undefined ? emptyPartition()[k] : s[k]; }); return p; }
function pickPartitions(raw, s) { var parts = isPlainObj(raw.partitions) ? raw.partitions : null; s.partitions = {}; s.profiles.forEach(function (pr) { var sp = parts ? parts[pr.id] : null; if (isPlainObj(sp)) s.partitions[pr.id] = normPartition(sp, s.decks); else if (pr.id === s.activeProfileId) s.partitions[pr.id] = normPartition(raw, s.decks); else s.partitions[pr.id] = emptyPartition(); }); var a = s.partitions[s.activeProfileId]; PROG_KEYS.forEach(function (k) { s[k] = a[k]; }); }
function validReadKey(k) { var p = k.split("|"); if (p.length !== 2 || !NTApp.BOOK_INDEX[p[0]]) return false; var ch = +p[1]; return Number.isInteger(ch) && ch >= 1 && ch <= NTApp.chapterCount(p[0]); }
function pickRead(raw, s) { if (!isPlainObj(raw.read)) return; safeKeys(raw.read).slice(0, 1000).forEach(function (k) { if (!validReadKey(k)) return; if (typeof raw.read[k] === "number" && isFinite(raw.read[k])) s.read[k] = raw.read[k]; else if (raw.read[k]) s.read[k] = true; }); }
function pickVisited(raw, s) { if (!isPlainObj(raw.visited)) return; safeKeys(raw.visited).slice(0, 1000).forEach(function (k) { if (!validReadKey(k)) return; if (typeof raw.visited[k] === "number" && isFinite(raw.visited[k])) s.visited[k] = raw.visited[k]; else if (raw.visited[k]) s.visited[k] = true; }); }
function pickDone(raw, s) { if (!isPlainObj(raw.done)) return; safeKeys(raw.done).slice(0, 500).forEach(function (k) { if (/^(plan(7|30|90)|preset-[a-z]+)-\d+$/.test(k) && typeof raw.done[k] === "boolean") s.done[k] = raw.done[k]; }); }
function planKeyOk(k) { return /^(plan(7|30|90)|preset-[a-z]+)$/.test(k); }
function validPlanIdxList(x) { if (!Array.isArray(x)) return []; var seen = {}, out = []; x.slice(0, 500).forEach(function (i) { if (Number.isInteger(i) && i >= 0 && i < 1000 && !seen[i]) { seen[i] = 1; out.push(i); } }); out.sort(function (a, b) { return a - b; }); return out; }
function validPlanDays(x) { if (!Array.isArray(x)) return null; var out = []; x.slice(0, 400).forEach(function (d) { if (!Array.isArray(d)) return; var day = d.filter(function (k) { return typeof k === "string" && validReadKey(k); }).slice(0, 60); if (day.length) out.push(day); }); return out.length ? out : null; }
function validPlanItems(x) { if (!Array.isArray(x)) return []; return x.filter(function (it) { return isPlainObj(it) && !!NTApp.BOOK_INDEX[it.b] && Number.isInteger(it.c) && it.c >= 1 && it.c <= NTApp.chapterCount(it.b); }).slice(0, 260).map(function (it) { return { b: it.b, c: it.c }; }); }
function planClampNum(v, lo, hi, def) { return typeof v === "number" && isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : def; }
function validPlanDates(x) { return Array.isArray(x) ? x.slice(0, 400).filter(function (d) { return validDay(d); }) : []; }
function validCustomPlan(x) { if (!isPlainObj(x) || typeof x.id !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(x.id)) return null; var items = validPlanItems(x.items); if (!items.length) return null;
  var out = { id: x.id, name: typeof x.name === "string" ? x.name.slice(0, 80) : "", items: items, perWeek: Number.isInteger(x.perWeek) ? Math.min(7, Math.max(1, x.perWeek)) : 7, perDay: planClampNum(x.perDay, 1, 480, 15), start: validDay(x.start) ? x.start : "", doneDays: validPlanIdxList(x.doneDays), skippedDays: validPlanIdxList(x.skippedDays), paused: validDay(x.paused) ? x.paused : null, offsetDays: planClampNum(x.offsetDays, 0, 3650, 0) };
  var dd = validPlanDays(x.days); if (dd) out.days = dd; out.dates = validPlanDates(x.dates); return out; }
function pickCustomPlans(raw, s) { if (Array.isArray(raw.customPlans)) s.customPlans = raw.customPlans.slice(0, 20).map(validCustomPlan).filter(Boolean); }
function pickPlanSpread(raw, s) { if (isPlainObj(raw.planSpread)) Object.keys(raw.planSpread).slice(0, 100).forEach(function (k) { var v = raw.planSpread[k]; if (planKeyOk(k) && isPlainObj(v)) { var d = validPlanDays(v.days); if (d) s.planSpread[k] = { perDay: planClampNum(v.perDay, 1, 480, 15), days: d, dates: validPlanDates(v.dates) }; } }); }
function pickPlanMaps(raw, s) { pickPlanSpread(raw, s);
  if (isPlainObj(raw.planPause)) Object.keys(raw.planPause).slice(0, 100).forEach(function (k) { if (planKeyOk(k) && validDay(raw.planPause[k])) s.planPause[k] = raw.planPause[k]; }); if (isPlainObj(raw.planSkipped)) Object.keys(raw.planSkipped).slice(0, 100).forEach(function (k) { if (planKeyOk(k)) { var v = validPlanIdxList(raw.planSkipped[k]); if (v.length) s.planSkipped[k] = v; } }); if (isPlainObj(raw.planOffset)) Object.keys(raw.planOffset).slice(0, 100).forEach(function (k) { if (planKeyOk(k)) s.planOffset[k] = planClampNum(raw.planOffset[k], 0, 3650, 0); }); }
function pickUi(raw, s) {
  if (isPlainObj(raw.planStart)) s.planStart = raw.planStart;
  if (!isPlainObj(raw.ui)) return;
  if (["serif", "sans", "easy"].indexOf(raw.ui.font) >= 0) s.ui.font = raw.ui.font;
  if (["light", "dark", "sepia", "contrast", "auto"].indexOf(raw.ui.theme) >= 0) s.ui.theme = raw.ui.theme;
  if (["s", "m", "l", "xl", "xxl"].indexOf(raw.ui.size) >= 0) s.ui.size = raw.ui.size; pickUiReading(raw, s);
  if (typeof raw.ui.voiceURI === "string" && raw.ui.voiceURI.length <= 200) s.ui.voiceURI = raw.ui.voiceURI;
  if (typeof raw.ui.rate === "number" && raw.ui.rate >= 0.5 && raw.ui.rate <= 2) {
    var opts = [0.8, 0.95, 1.1, 1.25, 1.4];
    s.ui.rate = opts.reduce(function (best, o) {
      return Math.abs(o - raw.ui.rate) < Math.abs(best - raw.ui.rate) ? o : best;
    }, opts[1]);
  }
  pickUiProgress(raw, s);
}
function pickUiNum(u, key, lo, hi, s) { var v = u[key]; if (Number.isInteger(v) && v >= lo && v <= hi) s.ui[key] = v; }
function pickUiReading(raw, s) { var u = raw.ui;
  if (["compact", "std", "loose"].indexOf(u.lh) >= 0) s.ui.lh = u.lh; if (["normal", "wide", "widest"].indexOf(u.ls) >= 0) s.ui.ls = u.ls; if (["normal", "wide", "widest"].indexOf(u.ws) >= 0) s.ui.ws = u.ws;
  if (["compact", "std", "loose"].indexOf(u.para) >= 0) s.ui.para = u.para; if (["narrow", "std", "wide"].indexOf(u.col) >= 0) s.ui.col = u.col; if (["none", "warm", "cool"].indexOf(u.tint) >= 0) s.ui.tint = u.tint;
  if (typeof u.bold === "boolean") s.ui.bold = u.bold; if (["default", "relaxed", "maximum", "custom"].indexOf(u.preset) >= 0) s.ui.preset = u.preset; }
function pickUiBool(u, key, s) { if (typeof u[key] === "boolean") s.ui[key] = u[key]; }
function pickUiProgress(raw, s) { pickUiNum(raw.ui, "newLimit", 0, 500, s); pickUiNum(raw.ui, "reviewLimit", 0, 5000, s); pickUiNum(raw.ui, "comebackCap", 1, 500, s); pickUiNum(raw.ui, "weeklyGoal", 1, 7, s);
  pickUiBool(raw.ui, "comeback", s); if (validDay(raw.ui.comebackPushedDay)) s.ui.comebackPushedDay = raw.ui.comebackPushedDay; if (["off", "10", "20", "30", "chapter"].indexOf(raw.ui.sleep) >= 0) s.ui.sleep = raw.ui.sleep; pickUiBool(raw.ui, "autoNext", s); pickResume(raw.ui.resume, s);
  pickUiBool(raw.ui, "focusMode", s); pickUiBool(raw.ui, "ruler", s); pickUiBool(raw.ui, "printCovers", s); pickUiBool(raw.ui, "artOff", s); pickUiBool(raw.ui, "easyRead", s); pickUiBool(raw.ui, "simpleHome", s); pickUiBool(raw.ui, "braille", s); pickUiBool(raw.ui, "pubLinks", s); pickUiBool(raw.ui, "rtl", s); pickUiBool(raw.ui, "lite", s); pickUiBool(raw.ui, "prefetchNextBook", s); if (typeof raw.ui.lang === "string" && /^[a-z]{2}(-[A-Za-z]{2})?$/.test(raw.ui.lang)) s.ui.lang = raw.ui.lang; if (["none", "6-9", "10-12", "13-17"].indexOf(raw.ui.minorBand) >= 0) s.ui.minorBand = raw.ui.minorBand; if ([3, 5, 8].indexOf(raw.ui.mzAutoAdvancePause) >= 0) s.ui.mzAutoAdvancePause = raw.ui.mzAutoAdvancePause; }
function pickResume(r, s) { if (!isPlainObj(r) || !NTApp.BOOK_INDEX[r.book] || !Number.isInteger(r.ch) || r.ch < 1 || r.ch > NTApp.chapterCount(r.book)) return;
  var y = typeof r.y === "number" && isFinite(r.y) && r.y >= 0 ? Math.min(r.y, 10000000) : 0;
  s.ui.resume = { book: r.book, ch: r.ch, v: Number.isInteger(r.v) && r.v >= 1 && verseExists(r.book, r.ch, r.v) ? r.v : null, y: y }; }
function validChNote(e) { return isPlainObj(e) && typeof e.t === "number" && isFinite(e.t) && typeof e.x === "string" && e.x.length > 0; }
function pickChNotes(raw, s) { if (!isPlainObj(raw.chNotes)) return; safeKeys(raw.chNotes).slice(0, 500).forEach(function (k) { if (!validReadKey(k) || !Array.isArray(raw.chNotes[k])) return; var list = raw.chNotes[k].filter(validChNote).slice(0, 50) .map(function (e) { return { t: e.t, x: e.x.slice(0, 2000), sensitive: e.sensitive === true, deviceOnly: e.deviceOnly === true }; }); if (list.length) s.chNotes[k] = list; }); }
function pickPrayers(raw, s) { if (!Array.isArray(raw.prayers)) return; var seen = {}; s.prayers = raw.prayers.filter(function (e) { return isPlainObj(e) && typeof e.id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(e.id) && !seen[e.id] && (seen[e.id] = 1); }).slice(0, 500).map(function (e) { return { id: e.id, person: String(e.person || "").trim().slice(0, 80), text: String(e.text || "").trim().slice(0, 1000), added: validDay(e.added) ? e.added : "", prayed: dayListOf(e.prayed).filter(function (d, i, a) { return a.indexOf(d) === i; }).sort().slice(0, 365), status: e.status === "answered" ? "answered" : "open", updated: Number.isFinite(e.updated) ? e.updated : 0, sensitive: e.sensitive === true, deviceOnly: e.deviceOnly === true }; }); }
function pickLast(raw, s) { if (!isPlainObj(raw.last) || !NTApp.BOOK_INDEX[raw.last.book]) return; if (Number.isInteger(raw.last.ch) && raw.last.ch >= 1 && raw.last.ch <= NTApp.chapterCount(raw.last.book)) s.last = { book: raw.last.book, ch: raw.last.ch }; }
function validDay(s) { if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; var y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10), t = new Date(y, m - 1, d); return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d; }
function dayListOf(x) { if (Array.isArray(x)) return x.filter(validDay); if (isPlainObj(x)) return Object.keys(x).filter(function (k) { return validDay(k) && !!x[k]; }); return []; }
function pickActivityDays(raw, s) { var seen = {}, out = []; dayListOf(raw.activityDays).slice(0, 5000).forEach(function (d) { if (!seen[d]) { seen[d] = true; out.push(d); } }); out.sort(); s.activityDays = out.slice(-400); }
function pickRecent(raw, s) {
  if (!Array.isArray(raw.recent)) return;
  var seen = {}, out = [];
  raw.recent.slice(0, 100).forEach(function (e) {
    if (!isPlainObj(e)) return;
    var b = e.b || e.book, c = e.c || e.ch;
    if (!NTApp.BOOK_INDEX[b] || !Number.isInteger(c) || c < 1 || c > NTApp.chapterCount(b)) return;
    if (!seen[b + "|" + c]) { seen[b + "|" + c] = true; out.push({ b: b, c: c }); }
  });
  s.recent = out.slice(0, 5);
}
function pickTodayReviews(raw, s) { if (isPlainObj(raw.todayReviews) && validDay(raw.todayReviews.date) && Number.isInteger(raw.todayReviews.count) && raw.todayReviews.count >= 0) s.todayReviews = { date: raw.todayReviews.date, count: Math.min(raw.todayReviews.count, 100000) }; } function pickTodayNew(raw, s) { if (isPlainObj(raw.todayNew) && validDay(raw.todayNew.date) && Array.isArray(raw.todayNew.refs)) s.todayNew = { date: raw.todayNew.date, refs: raw.todayNew.refs.filter(function (x) { return typeof x === "string" && x.length <= 40; }).slice(0, 500) }; }
function normalizeStore(raw) {
  var s = emptyStore();
  if (!isPlainObj(raw)) return s;
  pickDecks(raw, s); pickProfiles(raw, s); pickPartitions(raw, s); pickUi(raw, s);
  pickLast(raw, s); pickCustomPlans(raw, s); pickPlanMaps(raw, s);
  if (typeof raw.notes === "string") s.notes = raw.notes.slice(0, 200000);
  return s;
}
NTApp.normalizeStore = normalizeStore;
NTApp.chNotesFor = function (bookId, ch) {
  var all = NTApp.S.chNotes || {};
  return all[NTApp.chKey(bookId, ch)] || [];
};
/* Positional chapter-note ids shift when an entry is deleted; resolve by index at call time. */
function entryPosMatch(id) { return /^([A-Za-z0-9_-]+)\|(\d+)\|(\d+)$/.exec(typeof id === "string" ? id : ""); }
function entryByPos(m) { return ((NTApp.S.chNotes || {})[NTApp.chKey(m[1], +m[2])] || [])[+m[3]] || null; }
function entryByPrayerId(id) { var ps = NTApp.S.prayers || []; for (var i = 0; i < ps.length; i++) if (ps[i].id === id) return ps[i]; return null; }
function entryById(id) { var m = entryPosMatch(id); return m ? entryByPos(m) : entryByPrayerId(id); }
NTApp.setEntrySensitive = function (id, on) { var e = entryById(id); if (!e) return false; e.sensitive = on === true; NTApp.persist(); return true; };
NTApp.setEntryDeviceOnly = function (kind, id, on) { var isCh = ["chNotes", "chNote", "chapter", "note", "notes"].indexOf(kind) >= 0; var isPr = ["prayers", "prayer"].indexOf(kind) >= 0; if (!isCh && !isPr) return false; var pos = !!entryPosMatch(id); if (isCh !== pos) return false; var e = entryById(id); if (!e) return false; e.deviceOnly = on === true; NTApp.persist(); return true; };
function stripKeep(e, inc, dev) { return (inc || !(e && e.sensitive)) && !(dev && e && e.deviceOnly); }
function stripHolder(h, inc, dev) { if (!isPlainObj(h)) return; Object.keys(h.chNotes || {}).forEach(function (k) { var list = (h.chNotes[k] || []).filter(function (e) { return stripKeep(e, inc, dev); }); if (list.length) h.chNotes[k] = list; else delete h.chNotes[k]; }); if (Array.isArray(h.prayers)) h.prayers = h.prayers.filter(function (e) { return stripKeep(e, inc, dev); }); }
NTApp.stripSensitive = function (store, opts) { var s = JSON.parse(JSON.stringify(isPlainObj(store) ? store : {})); var inc = !!(opts && opts.includeSensitive === true); var dev = !!(opts && opts.deviceOnly === true); if (inc && !dev) return s; stripHolder(s, inc, dev); if (isPlainObj(s.partitions)) Object.keys(s.partitions).forEach(function (k) { stripHolder(s.partitions[k], inc, dev); }); return s; };
NTApp.buildBackupData = function (opts) { syncPart(NTApp.S); return NTApp.stripSensitive(NTApp.S, Object.assign({}, opts, { deviceOnly: true })); }; NTApp.syncActivePartition = function () { return syncPart(NTApp.S); };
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
function mergeDecks(cur, inc) { var seen = {}, list = []; (cur || []).concat(inc || []).forEach(function (d) { if (d && d.id && !seen[d.id]) { seen[d.id] = 1; list.push({ id: d.id, name: String(d.name || d.id).slice(0, 80) }); } }); if (!seen.main) list.unshift({ id: "main", name: "Main deck" }); return list; }
function mergeChNoteList(a, b) {
  var seen = {};
  var out = [];
  (a || []).concat(b || []).forEach(function (e) {
    var k = e.t + "|" + e.x;
    if (!seen[k]) { seen[k] = e; out.push(e); } else { seen[k].sensitive = !!(seen[k].sensitive || e.sensitive); seen[k].deviceOnly = !!(seen[k].deviceOnly || e.deviceOnly); }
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
function mergePartPrayers(a, b) { return NTApp.mergePrayers ? NTApp.mergePrayers(a.prayers, b.prayers) : (a.prayers || []); }
function mergePartitionTail(a, b) { return { visited: mergeRead(a.visited || {}, b.visited || {}), todayReviews: mergeTodayReviews(a.todayReviews, b.todayReviews), todayNew: mergeTodayNew(a.todayNew, b.todayNew), freezesUsed: mergeMaxNum(a.freezesUsed, b.freezesUsed) }; }
function mergePartition(a, b) { a = isPlainObj(a) ? a : emptyPartition(); b = isPlainObj(b) ? b : emptyPartition(); return Object.assign({ cards: mergeCards(a.cards || {}, b.cards || {}), read: mergeRead(a.read || {}, b.read || {}), favs: mergeFavs(a.favs || [], b.favs || []), chNotes: mergeChNotes(a.chNotes || {}, b.chNotes || {}), prayers: mergePartPrayers(a, b), activityDays: mergeDayLists(a.activityDays, b.activityDays), recent: mergeRecentLists(a.recent, b.recent), done: mergeDone(a.done, b.done) }, mergePartitionTail(a, b)); }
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
  out.planStart = mergePlanStart(cur.planStart, inc.planStart);
  out.customPlans = mergeCustomPlans(cur.customPlans, inc.customPlans); out.planPause = mergePlanKeyed(cur.planPause, inc.planPause, "min"); out.planSkipped = mergePlanKeyed(cur.planSkipped, inc.planSkipped, "union"); out.planSpread = mergePlanKeyed(cur.planSpread, inc.planSpread, "cur"); out.planOffset = NTApp.mergePlanOffset ? NTApp.mergePlanOffset(cur.planOffset, inc.planOffset) : (cur.planOffset || {});
  mergeStoreProfiles(out, cur, inc); mergeStorePartitions(out, cur, inc); mergeRest(out, cur, inc); applyPartition(out, out.partitions[out.activeProfileId]);
  return out;
};
function mergeRest(out, cur, inc) { out.notes = mergeNotesText(cur.notes, inc.notes); out.ui = cur.ui || out.ui; out.last = cur.last; out.decks = mergeDecks(cur.decks, inc.decks); }
function mergeStoreProfiles(out, cur, inc) { pickProfiles({ profiles: (cur.profiles || []).concat(inc.profiles || []), activeProfileId: (cur.profiles || []).some(function (p) { return p && p.id === cur.activeProfileId; }) ? cur.activeProfileId : inc.activeProfileId }, out); }
function hasParts(s) { return isPlainObj(s.partitions) && Object.keys(s.partitions).some(function (k) { return isPlainObj(s.partitions[k]); }); } function effPartition(s, pid) { if (!isPlainObj(s)) return emptyPartition(); var p = isPlainObj(s.partitions) ? s.partitions[pid] : null; if (isPlainObj(p)) return p; if (pid === s.activeProfileId && !hasParts(s)) { var t = emptyPartition(); PROG_KEYS.forEach(function (k) { if (s[k] !== undefined) t[k] = s[k]; }); return t; } return emptyPartition(); } function applyPartition(out, p) { p = isPlainObj(p) ? p : emptyPartition(); PROG_KEYS.forEach(function (k) { out[k] = p[k] === undefined ? emptyPartition()[k] : p[k]; }); } function mergeStorePartitions(out, cur, inc) { out.partitions = {}; out.profiles.forEach(function (pr) { out.partitions[pr.id] = mergePartition(effPartition(cur, pr.id), effPartition(inc, pr.id)); }); }
function loadStore() {
  var s = readStore(STORE_KEY);
  if (s) return normalizeStore(s);
  var legacy = readStore(LEGACY_KEY);
  if (legacy) return normalizeStore({ cards: legacy.cards, done: legacy.done, favs: legacy.favs, notes: legacy.notes });
  return emptyStore();
}
NTApp.S = loadStore();
var guestSnapFull = null; NTApp.storeOK = true; NTApp.persist = function () {
  try {
    syncPart(NTApp.S); var out = guestSnapFull ? JSON.parse(JSON.stringify(guestSnapFull)) : NTApp.S; localStorage.setItem(STORE_KEY, JSON.stringify(out));
    NTApp.storeOK = true; var el = document.getElementById("saveWarn"); if (el) el.style.display = "none";
  } catch (e) {
    showSaveWarn();
  }
};
function storageApi() { try { if (window.location && window.location.protocol === "file:") return null; var s = navigator && navigator.storage; return s || null; } catch (e) { return null; } }
NTApp.storageStatus = function () { var s = storageApi(); if (!s || typeof s.persisted !== "function" || typeof s.estimate !== "function") return Promise.resolve({ persisted: null, estimate: null, supported: false }); function per() { return Promise.resolve().then(function () { return s.persisted(); }).then(function (v) { return typeof v === "boolean" ? v : null; }, function () { return null; }); } function est() { return Promise.resolve().then(function () { return s.estimate(); }).then(function (e) { return e ? { usage: typeof e.usage === "number" && isFinite(e.usage) ? e.usage : null, quota: typeof e.quota === "number" && isFinite(e.quota) ? e.quota : null } : null; }, function () { return null; }); } return Promise.all([per(), est()]).then(function (r) { return { persisted: r[0], estimate: r[1], supported: true }; }); };
NTApp.requestPersistence = function () { var s = storageApi(); if (!s || typeof s.persist !== "function") return Promise.resolve(false); return Promise.resolve().then(function () { return s.persist(); }).then(function (v) { return v === true; }, function () { return false; }); };
NTApp.state = {
  book: "JHN", ch: 1, view: "overview",
  cardIdx: 0, cardShown: false,
  quiz: 0, quizMsg: "", searchQ: "", searchFilter: "All",
  charQ: "", charTags: [], charSort: { key: "rank", dir: 1 }, quoteQ: "",
  placeTags: [], placeSort: { key: "imp", dir: -1 }
};
NTApp.chKey = function (bookId, ch) { return bookId + "|" + ch; }; NTApp.isRead = function (bookId, ch) { return !!NTApp.S.read[NTApp.chKey(bookId, ch)]; };
NTApp.setRead = function (bookId, ch, value) {
  var k = NTApp.chKey(bookId, ch);
  if (value) { NTApp.S.read[k] = Date.now(); NTApp.recordActivity(); } else delete NTApp.S.read[k];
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
function pad2(n) { return n < 10 ? "0" + n : String(n); }
NTApp.localDay = function (ts) { var d = new Date(ts); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); };
NTApp.todayKey = function () { return NTApp.localDay(Date.now()); };
NTApp.activeDaySet = function () {
  var set = new Set(dayListOf(NTApp.S.activityDays));
  Object.values(NTApp.S.read || {}).forEach(function (v) { if (typeof v === "number") set.add(NTApp.localDay(v)); });
  return set;
};
function bridgedGap(set) { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 1); var y1 = NTApp.localDay(d.getTime()); d.setDate(d.getDate() - 1); return !set.has(y1) && set.has(NTApp.localDay(d.getTime())); }
NTApp.recordActivity = function () {
  NTApp.S.activityDays = dayListOf(NTApp.S.activityDays);
  var t = NTApp.todayKey();
  if (NTApp.S.activityDays.indexOf(t) >= 0) return;
  if (bridgedGap(NTApp.activeDaySet()) && NTApp.freezesRemaining() > 0) NTApp.S.freezesUsed = (NTApp.S.freezesUsed || 0) + 1;
  NTApp.S.activityDays.push(t); NTApp.S.activityDays.sort(); NTApp.S.activityDays = NTApp.S.activityDays.slice(-400); NTApp.persist();
};
NTApp.pushRecent = function (bookId, ch) {
  if (!NTApp.BOOK_INDEX[bookId]) return;
  NTApp.S.recent = NTApp.S.recent || [];
  if (NTApp.S.recent.length && NTApp.S.recent[0].b === bookId && NTApp.S.recent[0].c === ch) return;
  NTApp.S.recent = NTApp.S.recent.filter(function (e) { return e.b !== bookId || e.c !== ch; });
  NTApp.S.recent.unshift({ b: bookId, c: ch }); NTApp.S.recent = NTApp.S.recent.slice(0, 5); NTApp.persist();
};
NTApp.freezesRemaining = function () { return Math.max(0, Math.min(2, Math.floor(dayListOf(NTApp.S.activityDays).length / 7)) - (NTApp.S.freezesUsed || 0)); };
NTApp.weeklyActiveCount = function () {
  var set = NTApp.activeDaySet(), n = 0, d = new Date();
  for (var i = 0; i < 7; i++) { if (set.has(NTApp.localDay(d.getTime()))) n++; d.setDate(d.getDate() - 1); }
  return n;
};
NTApp.streakDays = function () {
  var days = NTApp.activeDaySet(), cursor = new Date(), streak = 0, skips = 0, missed = false, bal = NTApp.freezesRemaining();
  cursor.setHours(0, 0, 0, 0);
  if (!days.has(NTApp.localDay(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1);
  while (streak + skips < 800) {
    if (days.has(NTApp.localDay(cursor.getTime()))) { streak++; missed = false; }
    else if (!missed && skips < bal) { skips++; missed = true; } else break;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};
NTApp.todayReviewCount = function () { var t = NTApp.S.todayReviews || {}; return t.date === NTApp.todayKey() && Number.isInteger(t.count) ? t.count : 0; };
NTApp.recordReview = function () {
  var tk = NTApp.todayKey();
  if (!isPlainObj(NTApp.S.todayReviews) || NTApp.S.todayReviews.date !== tk) NTApp.S.todayReviews = { date: tk, count: 0 };
  NTApp.S.todayReviews.count++;
};
function uiLimit(key, def) { var lim = (NTApp.S.ui || {})[key]; return lim === undefined ? def : lim; }
NTApp.atReviewLimit = function () { var lim = uiLimit("reviewLimit", 50); return lim > 0 && NTApp.todayReviewCount() >= lim; };
NTApp.todayNewRefs = function () { var t = NTApp.S.todayNew || {}; return t.date === NTApp.todayKey() && Array.isArray(t.refs) ? t.refs : []; };
NTApp.atNewLimit = function () { var lim = uiLimit("newLimit", 10); return lim > 0 && NTApp.todayNewRefs().length >= lim; };
NTApp.noteNewIntroduced = function (ref) {
  var tk = NTApp.todayKey();
  if (!isPlainObj(NTApp.S.todayNew) || NTApp.S.todayNew.date !== tk) NTApp.S.todayNew = { date: tk, refs: [] };
  if (NTApp.S.todayNew.refs.indexOf(ref) < 0) NTApp.S.todayNew.refs.push(ref);
};
NTApp.dueInfoFor = function (deckId) {
  var refs = [], now = Date.now(), due = 0, next = null;
  try { refs = NTApp.deckRefs(); } catch (e) { refs = Object.keys(NTApp.S.cards || {}); }
  refs.forEach(function (r) { var c = NTApp.cardFor(r); if (deckId && (c.deckId || "main") !== deckId) return; var d = c.due || 0; if (d <= now) due++; else if (next === null || d < next) next = d; });
  return { due: due, nextInMins: next === null ? null : Math.max(1, Math.round((next - now) / 60000)) };
};
NTApp.dueInfo = function () { return NTApp.dueInfoFor(); };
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
  if (!NTApp.S.cards[ref]) NTApp.S.cards[ref] = { due: 0, ef: 2.5, rep: 0, gap: 0, deckId: "main" };
  NTApp.persist();
  return true;
};
NTApp.deckRefs = function () { var set = new Set(NTApp.KEY_VERSES);
  Object.keys(NTApp.S.cards).forEach(function (r) { set.add(r); }); NTApp.S.favs.forEach(function (f) { set.add(NTApp.refText(f.book, f.ch, f.v)); });
  return Array.from(set).filter(function (r) { return NTApp.parseRef(r); }); };
NTApp.cardFor = function (ref) { if (!NTApp.S.cards[ref]) NTApp.S.cards[ref] = { due: 0, ef: 2.5, rep: 0, gap: 0, deckId: "main" }; return NTApp.S.cards[ref]; };
function liveDecks() { if (!Array.isArray(NTApp.S.decks) || !NTApp.S.decks.length) NTApp.S.decks = [{ id: "main", name: "Main deck" }]; return NTApp.S.decks; }
NTApp.decksList = function (opts) { var hidden = {}; if (!(opts && opts.includeHidden === true)) hiddenEntries().forEach(function (e) { if (e.kind === "deck") hidden[e.id] = true; }); return liveDecks().filter(function (d) { return !hidden[d.id]; }).map(function (d) { return { id: d.id, name: d.name }; }); };
NTApp.createDeck = function (name) { if (guestSnapFull) return false; var n = String(name || "").trim().slice(0, 80); if (!n) return null; var decks = liveDecks(), base = n.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24) || "deck", id = base, k = 2; while (decks.some(function (d) { return d.id === id; })) id = base + "-" + k++; var deck = { id: id, name: n }; decks.push(deck); NTApp.persist(); return { id: deck.id, name: deck.name }; };
NTApp.renameDeck = function (id, name) { if (guestSnapFull) return false; var d = liveDecks().filter(function (x) { return x.id === id; })[0], n = String(name || "").trim().slice(0, 80); if (!d || !n) return false; d.name = n; NTApp.persist(); return true; };
NTApp.setCardDeck = function (ref, deckId) { if (!ref || !NTApp.parseRef || !NTApp.parseRef(ref) || !liveDecks().some(function (d) { return d.id === deckId; })) return false; NTApp.cardFor(ref).deckId = deckId; NTApp.persist(); return true; };
NTApp.deleteDeck = function (id) { if (guestSnapFull) return false; var decks = liveDecks(); if (id === "main" || !decks.some(function (d) { return d.id === id; })) return false; decks.splice(decks.findIndex(function (d) { return d.id === id; }), 1); function move(cards) { Object.keys(cards || {}).forEach(function (k) { if (cards[k] && cards[k].deckId === id) cards[k].deckId = "main"; }); } Object.keys(NTApp.S.partitions || {}).forEach(function (pid) { move(NTApp.S.partitions[pid] && NTApp.S.partitions[pid].cards); }); move(NTApp.S.cards); NTApp.persist(); return true; };
function liveProfiles() { if (!Array.isArray(NTApp.S.profiles) || !NTApp.S.profiles.length) NTApp.S.profiles = [{ id: "main", name: "Main" }]; if (!isPlainObj(NTApp.S.partitions)) NTApp.S.partitions = {}; if (!NTApp.S.profiles.some(function (p) { return p.id === NTApp.S.activeProfileId; })) NTApp.S.activeProfileId = "main"; return NTApp.S.profiles; } NTApp.profilesList = function () { return liveProfiles().map(function (p) { return { id: p.id, name: p.name }; }); }; NTApp.renameProfile = function (id, name) { var p = liveProfiles().filter(function (x) { return x.id === id; })[0], n = String(name || "").trim().slice(0, 80); if (!p || !n) return false; p.name = n; NTApp.persist(); return true; };
NTApp.createProfile = function (name) { if (guestSnapFull) return false; var n = String(name || "").trim().slice(0, 80), auto = !n; if (!n) n = pseudonymGenerate(); var list = liveProfiles(); if (list.length >= 20) return null; var base = n.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24) || "profile"; if (base === "__proto__" || base === "constructor" || base === "prototype") base += "-p"; var id = base, k = 2; while (list.some(function (p) { return p.id === id; })) id = base + "-" + k++; var pr = { id: id, name: n }; list.push(pr); NTApp.S.partitions[id] = emptyPartition(); var rec = ensurePseudonymRecord(id); if (auto) { rec.name = n; pseudoPersistRecords(); } NTApp.persist(); return { id: pr.id, name: pr.name, pseudonym: rec.name }; };
NTApp.switchProfile = function (id) { if (guestSnapFull) return false; if (!liveProfiles().some(function (p) { return p.id === id; })) return false; if (id === NTApp.S.activeProfileId) return true; syncPart(NTApp.S); NTApp.S.activeProfileId = id; var t = NTApp.S.partitions[id]; if (!isPlainObj(t)) t = NTApp.S.partitions[id] = emptyPartition(); PROG_KEYS.forEach(function (k) { if (t[k] === undefined) t[k] = emptyPartition()[k]; NTApp.S[k] = t[k]; }); NTApp.persist(); if (NTApp.updateOverallProgress) NTApp.updateOverallProgress(); return true; };
NTApp.startGuestSession = function () { if (guestSnapFull) return true; syncPart(NTApp.S); guestSnapFull = JSON.parse(JSON.stringify(NTApp.S)); return true; }; NTApp.isGuestSession = function () { return !!guestSnapFull; }; NTApp.endGuestSession = function () { if (!guestSnapFull) return false; var snap = JSON.parse(JSON.stringify(guestSnapFull)); guestSnapFull = null; Object.keys(NTApp.S).forEach(function (k) { if (!Object.prototype.hasOwnProperty.call(snap, k)) delete NTApp.S[k]; }); Object.keys(snap).forEach(function (k) { NTApp.S[k] = snap[k]; }); NTApp.persist(); if (NTApp.updateOverallProgress) NTApp.updateOverallProgress(); return true; };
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
  NTApp.recordReview();
  NTApp.recordActivity();
  NTApp.persist();
};
NTApp.rememberPosition = function () {
  NTApp.S.last = { book: NTApp.state.book, ch: NTApp.state.ch };
  NTApp.S.ui = NTApp.S.ui || {};
  var old = NTApp.S.ui.resume;
  var same = !!old && old.book === NTApp.state.book && old.ch === NTApp.state.ch;
  NTApp.S.ui.resume = { book: NTApp.state.book, ch: NTApp.state.ch, v: same ? old.v : null, y: same ? (old.y || 0) : 0 };
  NTApp.persist();
};
NTApp.openBook = function (bookId, ch, verse) {
  if (!NTApp.bookById(bookId)) return;
  var clamped = Math.max(1, Math.min(NTApp.chapterCount(bookId), ch || 1));
  NTApp.state.book = bookId;
  NTApp.state.ch = clamped;
  NTApp.rememberPosition();
  NTApp.state._wantResume = !verse;
  NTApp.pushRecent(bookId, clamped);
  NTApp.recordActivity();
  var hash = "#" + bookId + "." + clamped + (verse ? "." + verse : "");
  try { window.history.replaceState(null, "", hash); } catch (e) { /* file:// may refuse */ }
  NTApp.switchView("read");
  var resume = (NTApp.S.ui || {}).resume, restoring = !verse && resume && resume.book === bookId && resume.ch === clamped;
  if (!restoring) window.scrollTo(0, 0);
  if (verse) NTApp.highlightVerse(verse);
};
NTApp.highlightVerse = function (v) {
  window.setTimeout(function () { var el = document.querySelector("#chapterText .v[data-v='" + v + "']"); if (!el) return; el.scrollIntoView({ block: "center" }); el.classList.add("vflash"); window.setTimeout(function () { el.classList.remove("vflash"); }, 2400); }, 60);
}; /* US-109 co-read session: own storage key nt-atlas-coread-session + memory fallback (install-dismissal pattern in app.js), so it survives the pickUi whitelist stripping unknown ui keys on load. NTApp.startCoRead(book,ch,verse)/coReadSession()/coReadActive()/advanceCoReadTurn(nextVerse)/setCoReadAnswer(text)/coReadExitGated()/exitCoRead(pin)->Promise<boolean> (guardian PIN via minors checkGuardianPin/hasGuardianPin when set, else plain exit the caller labels honestly). Finished record is retained (active:false, completed:true) with both turn counts + promptAnswer. Guest session writes memory-only (no own-key write). */
var COREAD_KEY = "nt-atlas-coread-session", coReadMem = null; function coReadTurns(r) { var t = { parent: 0, child: 0 }; if (r.turns && typeof r.turns === "object") { if (Number.isFinite(r.turns.parent)) t.parent = Math.max(0, Math.floor(r.turns.parent)); if (Number.isFinite(r.turns.child)) t.child = Math.max(0, Math.floor(r.turns.child)); } return t; } function coReadPos(v, d) { return Number.isInteger(v) && v >= 1 ? v : d; } function coReadText(v, n) { return typeof v === "string" ? v.slice(0, n) : ""; }
function coReadNorm(r) { if (!r || typeof r !== "object") return null; return { active: r.active === true, completed: r.completed === true, book: typeof r.book === "string" ? r.book : null, ch: coReadPos(r.ch, null), verse: coReadPos(r.verse, 1), turn: r.turn === "child" ? "child" : "parent", turns: coReadTurns(r), prompt: coReadText(r.prompt, 200), promptAnswer: coReadText(r.promptAnswer, 500), startedAt: +r.startedAt || 0, updatedAt: +r.updatedAt || 0 }; }
function coReadRead() { var guest = typeof NTApp.isGuestSession === "function" && !!NTApp.isGuestSession(); var r = null; if (!guest) { try { var raw = localStorage.getItem(COREAD_KEY); if (raw) r = JSON.parse(raw); } catch (e) { /* memory fallback */ } } var n = guest ? coReadNorm(coReadMem) : (coReadNorm(r) || coReadNorm(coReadMem)); if (n) coReadMem = n; return n; }
function coReadWrite(r) { var n = coReadNorm(r); if (!n) return null; coReadMem = n; if (!guestSnapFull) { try { localStorage.setItem(COREAD_KEY, JSON.stringify(n)); } catch (e) { /* memory fallback keeps this session */ } } return n; }
NTApp.coReadSession = function () { return coReadRead(); };
NTApp.coReadActive = function () { var r = coReadRead(); return !!(r && r.active); };
NTApp.coReadExitGated = function () { return typeof NTApp.hasGuardianPin === "function" && !!NTApp.hasGuardianPin(); };
NTApp.startCoRead = function (book, ch, verse) { return coReadWrite({ active: true, completed: false, book: typeof book === "string" ? book : null, ch: Number.isInteger(ch) && ch >= 1 ? ch : null, verse: Number.isInteger(verse) && verse >= 1 ? verse : 1, turn: "parent", turns: { parent: 0, child: 0 }, prompt: "In your own words: what stood out in these verses?", promptAnswer: "", startedAt: Date.now(), updatedAt: Date.now() }); };
NTApp.advanceCoReadTurn = function (nextVerse) { var r = coReadRead(); if (!r || !r.active) return null; var cur = r.turn === "child" ? "child" : "parent"; r.turns[cur]++; r.turn = cur === "parent" ? "child" : "parent"; if (Number.isInteger(nextVerse) && nextVerse >= 1) r.verse = nextVerse; r.updatedAt = Date.now(); return coReadWrite(r); };
NTApp.setCoReadAnswer = function (text) { var r = coReadRead(); if (!r) return null; r.promptAnswer = String(text || "").trim().slice(0, 500); r.updatedAt = Date.now(); return coReadWrite(r); };
function coReadFinish() { var r = coReadRead(); if (!r || !r.active) return false; r.active = false; r.completed = true; r.updatedAt = Date.now(); coReadWrite(r); return true; }
NTApp.exitCoRead = function (pin) { var r = coReadRead(); if (!r || !r.active) return Promise.resolve(false); if (!NTApp.coReadExitGated() || typeof NTApp.checkGuardianPin !== "function") return Promise.resolve(coReadFinish()); return NTApp.checkGuardianPin(pin).then(function (ok) { return ok ? coReadFinish() : false; }, function () { return false; }); };
/* US-112 pseudonym defaults + report-and-hide. Own keys (like co-read above):
   nt-atlas-pseudonym {profileId:{name,sharing,minor}} and
   nt-atlas-hidden-shares {entries:[{kind:"deck"|"card",id,at}]}. Hidden
   entries store only kind+id+timestamp -- never journal/note text. Guest
   sessions keep both in memory only. Under-13 = minor bands 6-9/10-12 via
   NTApp.minorBand() (US-228) when loaded, else S.ui.minorBand read-only. */
var PSEUDONYM_KEY = "nt-atlas-pseudonym", HIDDEN_SHARES_KEY = "nt-atlas-hidden-shares", pseudoMemMap = null, hiddenMem = [];
function pseudoStorage() { try { if (typeof localStorage !== "undefined" && localStorage) return localStorage; } catch (e) { /* no storage */ } return null; }
function pseudoReadOwn(key) { var st = pseudoStorage(), raw = null; if (!st || !st.getItem) return null; try { raw = st.getItem(key); } catch (e) { return null; } if (!raw) return null; try { var v = JSON.parse(raw); return v && typeof v === "object" && !Array.isArray(v) ? v : null; } catch (e) { return null; } }
function pseudoWriteOwn(key, val) { var st = pseudoStorage(); if (!st || !st.setItem) return false; try { st.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
function pseudoMinorBand() { try { if (typeof NTApp.minorBand === "function") { var b = NTApp.minorBand(); if (typeof b === "string" && b) return b; } } catch (e) { /* fall through to ui */ } var ui = NTApp.S && NTApp.S.ui, v = ui ? ui.minorBand : null; return v === "off" ? "none" : (typeof v === "string" && v ? v : "none"); }
function pseudoIsMinorBand(b) { return b === "6-9" || b === "10-12"; }
function pseudoRecords() { if (!guestSnapFull) { var raw = pseudoReadOwn(PSEUDONYM_KEY); if (raw) { pseudoMemMap = raw; return raw; } } if (!pseudoMemMap || typeof pseudoMemMap !== "object") pseudoMemMap = {}; return pseudoMemMap; }
function pseudoPersistRecords() { if (!pseudoMemMap || typeof pseudoMemMap !== "object") pseudoMemMap = {}; if (guestSnapFull) return; pseudoWriteOwn(PSEUDONYM_KEY, pseudoMemMap); }
function pseudoRandom4() { try { var c = (typeof window !== "undefined" && window.crypto) || (typeof crypto !== "undefined" ? crypto : null); if (c && typeof c.getRandomValues === "function" && typeof Uint8Array !== "undefined") { var a = new Uint8Array(2); c.getRandomValues(a); return (a[0] * 256 + a[1]) % 10000; } } catch (e) { /* fall through */ } return Math.floor(Math.random() * 10000); }
function pseudonymGenerate() { var recs = pseudoRecords(), tries = 0; while (tries < 24) { var cand = "Reader-" + ("0000" + pseudoRandom4()).slice(-4), clash = false; Object.keys(recs).forEach(function (k) { if (recs[k] && recs[k].name === cand) clash = true; }); if (!clash) return cand; tries++; } return "Reader-" + ("0000" + (Date.now() % 10000)).slice(-4); }
function pseudoProfileId(pid) { if (typeof pid === "string" && pid) return pid; return (NTApp.S && NTApp.S.activeProfileId) || "main"; }
function ensurePseudonymRecord(pid) { var id = pseudoProfileId(pid), recs = pseudoRecords(), cur = recs[id]; if (cur && typeof cur.name === "string" && cur.name.trim()) { cur.name = cur.name.trim().slice(0, 40); cur.sharing = cur.sharing === true; cur.minor = cur.minor === true; return cur; } var minor = pseudoIsMinorBand(pseudoMinorBand()); var rec = { name: pseudonymGenerate(), sharing: !minor, minor: minor }; recs[id] = rec; pseudoPersistRecords(); return rec; }
function hiddenClean(list) { var seen = {}, out = []; (Array.isArray(list) ? list : []).forEach(function (e) { if (!e || typeof e.id !== "string" || !e.id.trim()) return; var kind = e.kind === "card" ? "card" : "deck", id = e.id.trim().slice(0, 120), key = kind + "|" + id; if (seen[key]) return; seen[key] = true; out.push({ kind: kind, id: id, at: typeof e.at === "number" && isFinite(e.at) ? e.at : 0 }); }); return out.slice(-500); }
function hiddenEntries() { if (!guestSnapFull) { var raw = pseudoReadOwn(HIDDEN_SHARES_KEY); if (raw && Array.isArray(raw.entries)) { hiddenMem = hiddenClean(raw.entries); return hiddenMem; } } return hiddenMem; }
function hiddenPersist() { hiddenMem = hiddenClean(hiddenMem); if (!guestSnapFull) pseudoWriteOwn(HIDDEN_SHARES_KEY, { entries: hiddenMem }); }
function hiddenNormString(t) { var s = t.trim(); if (!s) return null; var isRef = false; try { isRef = typeof NTApp.parseRef === "function" && !!NTApp.parseRef(s); } catch (e) { isRef = false; } return { kind: isRef ? "card" : "deck", id: s.slice(0, 120) }; }
function hiddenNormBook(target) { if (!(typeof target.book === "string" && Number.isInteger(target.ch) && Number.isInteger(target.v))) return null; var label = ""; try { label = typeof NTApp.refText === "function" ? NTApp.refText(target.book, target.ch, target.v) : ""; } catch (e) { label = ""; } return { kind: "card", id: String(label || (target.book + " " + target.ch + ":" + target.v)).slice(0, 120) }; }
function hiddenNormRef(target) { if (!(typeof target.ref === "string" && target.ref.trim())) return null; return { kind: "card", id: target.ref.trim().slice(0, 120) }; }
function hiddenNormId(target) { var id = target.deckId || target.id || target.deck; if (!(typeof id === "string" && id.trim())) return null; return { kind: target.kind === "card" ? "card" : "deck", id: id.trim().slice(0, 120) }; }
function hiddenNorm(target) { if (!target) return null; if (typeof target === "string") return hiddenNormString(target); if (typeof target !== "object") return null; return hiddenNormBook(target) || hiddenNormRef(target) || hiddenNormId(target); }
function hiddenHas(list, n) { return list.some(function (e) { return e.kind === n.kind && e.id === n.id; }); }
NTApp.PSEUDONYM_KEY = PSEUDONYM_KEY; NTApp.HIDDEN_SHARES_KEY = HIDDEN_SHARES_KEY;
NTApp.generatePseudonym = function () { return pseudonymGenerate(); };
NTApp.pseudonymFor = function (pid) { return ensurePseudonymRecord(pid).name; };
NTApp.profileIdentity = function (pid) { var id = pseudoProfileId(pid), r = ensurePseudonymRecord(id); return { id: id, pseudonym: r.name, sharing: r.sharing === true, minor: r.minor === true }; };
NTApp.setPseudonym = function (name, pid) { var n = String(name || "").trim().slice(0, 40); if (!n) return false; var id = pseudoProfileId(pid), rec = ensurePseudonymRecord(id); rec.name = n; pseudoPersistRecords(); return n; };
NTApp.setSharingEnabled = function (on, pid) { var id = pseudoProfileId(pid), rec = ensurePseudonymRecord(id); rec.sharing = on === true; pseudoPersistRecords(); return rec.sharing; };
NTApp.hiddenShares = function () { return hiddenEntries().map(function (e) { return { kind: e.kind, id: e.id, at: e.at }; }); };
NTApp.hiddenDeckIds = function () { return hiddenEntries().filter(function (e) { return e.kind === "deck"; }).map(function (e) { return e.id; }); };
NTApp.isHidden = function (target) { var n = hiddenNorm(target); return !!n && hiddenHas(hiddenEntries(), n); };
NTApp.reportAndHide = function (target) { var n = hiddenNorm(target); if (!n) return false; var list = hiddenEntries().slice(); if (!hiddenHas(list, n)) list.push({ kind: n.kind, id: n.id, at: Date.now() }); hiddenMem = list; hiddenPersist(); return true; };
NTApp.unhide = function (target) { var n = hiddenNorm(target); if (!n) return false; var before = hiddenEntries().length; hiddenMem = hiddenEntries().filter(function (e) { return !(e.kind === n.kind && e.id === n.id); }); hiddenPersist(); return hiddenMem.length < before; };
NTApp.visibleDecksList = function () { return NTApp.decksList(); };
