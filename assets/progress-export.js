"use strict";
/* Progress export beyond the JSON backup (US-176): a CSV of completed
   chapters and an Anki-ready tab-separated verse deck, both in open
   formats that other tools can open directly.
   API: NTApp.buildProgressCsv(opts?) -> CSV text (CRLF-free, LF rows)
        NTApp.buildAnkiExport(opts?) -> TSV text (one card per line)
        NTApp.downloadProgressCsv() -> boolean
        NTApp.downloadAnkiDeck() -> boolean
        NTApp.downloadDeploymentBundle() / downloadCohortReportCsv(report) -> boolean
        NTApp.wireProgressExportButtons() -> boolean (self-wires the study-bundle
        and cohort-roster buttons into the data card; see end of file)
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
function peStore() { return (NTApp.S && typeof NTApp.S === "object" && !Array.isArray(NTApp.S)) ? NTApp.S : {}; }
function peBookOrder() {
  var ids = (Array.isArray(NTApp.NT_ORDER) && NTApp.NT_ORDER.length) ? NTApp.NT_ORDER : (Array.isArray(NTApp.BOOKS) ? NTApp.BOOKS.map(function (b) { return b.id; }) : []);
  var order = {}; ids.forEach(function (id, i) { order[id] = i; }); return order;
}
function peOrd(order, book) { return order[book] === undefined ? 9999 : order[book]; }
function peCmp(order, a, b) {
  return peOrd(order, a.book) - peOrd(order, b.book) || String(a.book).localeCompare(String(b.book)) || a.ch - b.ch || (a.v || 0) - (b.v || 0);
}
function peBookName(book) {
  var meta = typeof NTApp.bookById === "function" ? NTApp.bookById(book) : null; if (meta && meta.name) return meta.name;
  if (Array.isArray(NTApp.BOOKS)) { for (var i = 0; i < NTApp.BOOKS.length; i++) if (NTApp.BOOKS[i].id === book) return NTApp.BOOKS[i].name || book; }
  return book;
}
function peDayOf(ts) {
  if (typeof NTApp.localDay === "function") { try { return NTApp.localDay(ts); } catch (e) { /* fall through */ } }
  var d = new Date(ts); if (isNaN(d.getTime())) return "";
  var p = function (n) { return n < 10 ? "0" + n : String(n); };
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function peCsvField(v) {
  var s = String(v === null || v === undefined ? "" : v);
  if (/^\s*[=+\-@]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function peReadRaw(opts) {
  if (opts && Object.prototype.hasOwnProperty.call(opts, "read")) return opts.read;
  return peStore().read;
}
function peIsReadMap(raw) { if (!raw) return false; if (typeof raw !== "object") return false; return !Array.isArray(raw); }
function peReadKeyOk(p, ch) {
  if (p.length !== 2 || !p[0] || !Number.isInteger(ch) || ch < 1) return false; return true;
}
function peBookKnown(book) { if (!NTApp.BOOK_INDEX) return true; return !!NTApp.BOOK_INDEX[book]; }
function peChapterOk(book, ch) {
  if (typeof NTApp.chapterCount !== "function") return true; var count = NTApp.chapterCount(book);
  if (!count) return false; return ch <= count;
}
function peReadEntry(key, val) {
  if (!val) return null; var p = String(key).split("|"), ch = Number(p[1]);
  if (!peReadKeyOk(p, ch) || !peBookKnown(p[0]) || !peChapterOk(p[0], ch)) return null;
  return { book: p[0], ch: ch, val: val };
}
function peReadEntries(opts) {
  var raw = peReadRaw(opts); if (!peIsReadMap(raw)) return []; var out = [];
  Object.keys(raw).forEach(function (key) { var e = peReadEntry(key, raw[key]); if (e) out.push(e); });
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
  if (typeof NTApp.parseRef === "function") { try { var p = NTApp.parseRef(s); if (p) return { book: p.book, ch: p.ch, v: p.v }; } catch (e) { /* fall through */ } }
  var m = String(s || "").match(/^(.+?)\s+(\d+):(\d+)$/); if (!m) return null; var book = null;
  if (Array.isArray(NTApp.BOOKS)) { for (var i = 0; i < NTApp.BOOKS.length; i++) { if (NTApp.BOOKS[i].name === m[1] || NTApp.BOOKS[i].id === m[1]) { book = NTApp.BOOKS[i].id; break; } } }
  return book ? { book: book, ch: +m[2], v: +m[3] } : null;
}
function peNormRef(e) {
  if (!e) return null; if (typeof e === "string") return peParseRefString(e);
  if (typeof e.book === "string" && Number.isInteger(e.ch) && Number.isInteger(e.v) && e.ch >= 1 && e.v >= 1) { return { book: e.book, ch: e.ch, v: e.v }; }
  return null;
}
function peCardKeys(cards) { if (!(cards && typeof cards === "object")) return []; return Object.keys(cards); }
function peInjectedRefs(opts) { if (!opts) return null; if (Array.isArray(opts.refs)) return opts.refs; return null; }
function peHasFavsOpt(opts) { if (!opts) return false; return Object.prototype.hasOwnProperty.call(opts, "favs"); }
function peFavEntries(opts) { var favs = Array.isArray(opts.favs) ? opts.favs : []; return favs.concat(peCardKeys(opts.cards)); }
function peDeckRefs() {
  if (typeof NTApp.deckRefs !== "function") return null;
  try { var refs = NTApp.deckRefs(); if (Array.isArray(refs) && refs.length) return refs; } catch (e) { /* fall through */ } return null;
}
function peStoreRefs() {
  var store = peStore(), favs = Array.isArray(store.favs) ? store.favs : []; return favs.concat(peCardKeys(store.cards));
}
function peSources(opts) {
  var refs = peInjectedRefs(opts); if (refs) return refs; if (peHasFavsOpt(opts)) return peFavEntries(opts);
  var deck = peDeckRefs(); if (deck) return deck; return peStoreRefs();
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
  var v = map ? map[ref] : null; if (typeof v !== "string") return ""; return peCleanField(v.slice(0, PE_MAX_MNEM));
}
function peCleanField(s) {
  return String(s === null || s === undefined ? "" : s).replace(/[\t\r\n]+/g, " ").replace(/\s{2,}/g, " ").trim();
}
function peVerseText(p) { if (typeof NTApp.verseText !== "function") return ""; try { return String(NTApp.verseText(p.book, p.ch, p.v) || ""); } catch (e) { return ""; } }
function peRefLabel(p) {
  if (typeof NTApp.refText === "function") { try { return NTApp.refText(p.book, p.ch, p.v); } catch (e) { /* fall through */ } }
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
/* US-219 deployment bundle + US-220 cohort report. This export/CSV owner (loaded after state.js) hosts both.
   US-219: buildDeploymentBundle(opts?) -> {app,kind:"deployment-bundle",format:1,bundle:{name,version,exportedAt},defaults:{startPassage?,startPlan?,offlinePacks?,display?,startView?},checksum} (FNV-1a/stableStringify, as views-missing backups; integrity only).
   validateDeploymentBundle(input) is pure; applyDeploymentBundle(input,target?) validates+sanitises before any assignment, so corrupt/checksum-mismatched input returns false changing nothing. On success sets display, ui.offlinePacks/startView/startPlan, last, deploymentBundle{name,version,exportedAt} (NTApp.S default, then persist()); absent startView/startPlan clear stale ui values so a later bundle cannot inherit an earlier bundle's start; deploymentBundleInfo(store?) reads it for settings; a live apply then dxAfterBundleApply()->NTApp.consumeBundleStart() (app.js). opts inject {store,defaults,name,version,exportedAt}.
   US-220: parseLearnerRoster(array|JSON|CSV id,name) -> [{id,name}]; parseProgressShare -> whitelisted counts only (chapters/read count, plans, mastered) + identity, never journal/note text; buildCohortReport(roster,shares) -> {rows,unmatched,totals} (first share wins); buildCohortReportCsv/cohortReportHtml -> CSV/print HTML.
   Done (US-219 remainder): app.js consumes ui.startView/startPlan at boot (explicit hash/search/assignment still win) and a live apply lands it via NTApp.consumeBundleStart(); the bundle name/version/date line self-wires into the Missing data card below from S.deploymentBundle. offlinePacks records selection only. Bundle/roster buttons self-wire at end of file. */
function dxObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
function dxStr(v, max) { return typeof v !== "string" ? "" : v.trim().slice(0, max || 80); }
function dxStable(x) {
  if (x === null || typeof x !== "object") return JSON.stringify(x);
  if (Array.isArray(x)) return "[" + x.map(dxStable).join(",") + "]";
  return "{" + Object.keys(x).sort().map(function (k) { return JSON.stringify(k) + ":" + dxStable(x[k]); }).join(",") + "}";
}
function dxChecksum(text) { var h = 2166136261; for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ("0000000" + (h >>> 0).toString(16)).slice(-8); }
function dxChecksumOk(payload, sum) { if (typeof sum !== "string" || !sum) return false; return dxChecksum(dxStable(payload)) === sum || dxChecksum(JSON.stringify(payload)) === sum; }
function dxNumOrNull(v) { return (typeof v === "number" && isFinite(v) && v >= 0) ? Math.floor(v) : null; }
function dxFirstNum(d, keys) { for (var i = 0; i < keys.length; i++) { var n = dxNumOrNull(d[keys[i]]); if (n !== null) return n; } return null; }
function dxFirstStr(d, keys, max) { for (var i = 0; i < keys.length; i++) { var s = dxStr(d[keys[i]], max); if (s) return s; } return ""; }
var DX_VIEWS = ["overview", "read", "parallels", "characters", "teachings", "places", "doctrines", "quotes", "memorize", "plans", "search", "missing", "symbols", "difficult", "speeches", "map", "trails", "bookmarks"];
var DX_DISPLAY_ENUMS = { font: ["serif", "sans", "easy"], theme: ["light", "dark", "sepia", "contrast", "auto"], size: ["s", "m", "l", "xl", "xxl"], lh: ["compact", "std", "loose"], ls: ["normal", "wide", "widest"], ws: ["normal", "wide", "widest"], para: ["compact", "std", "loose"], col: ["narrow", "std", "wide"], tint: ["none", "warm", "cool"], preset: ["default", "relaxed", "maximum", "custom"] };
function dxPassage(p) {
  if (!dxObj(p) || typeof p.book !== "string" || !p.book) return null;
  if (!Number.isInteger(p.ch) || p.ch < 1) return null;
  if (NTApp.BOOK_INDEX && !NTApp.BOOK_INDEX[p.book]) return null;
  if (typeof NTApp.chapterCount === "function") { var n = NTApp.chapterCount(p.book); if (!n || p.ch > n) return null; }
  return { book: p.book, ch: p.ch };
}
function dxPlanOk(v, store) {
  if (typeof v !== "string" || !v) return false;
  if (/^(plan(7|30|90)|preset-[a-z]+)$/.test(v)) return true;
  return (store && Array.isArray(store.customPlans) ? store.customPlans : []).some(function (p) { return p && p.id === v; });
}
function dxPacks(x) { if (!Array.isArray(x)) return null; var seen = {}, out = []; x.forEach(function (v) { var s = dxStr(v, 60); if (s && !seen[s]) { seen[s] = 1; out.push(s); } }); return out.slice(0, 50); }
function dxDisplay(ui) {
  var out = {}; if (!dxObj(ui)) return out;
  Object.keys(DX_DISPLAY_ENUMS).forEach(function (k) { if (DX_DISPLAY_ENUMS[k].indexOf(ui[k]) >= 0) out[k] = ui[k]; });
  if (typeof ui.bold === "boolean") out.bold = ui.bold;
  if (typeof ui.artOff === "boolean") out.artOff = ui.artOff;
  return out;
}
function dxCleanDefaults(raw, store) {
  var out = {}, src = dxObj(raw) ? raw : {}, passage = dxPassage(src.startPassage);
  if (passage) out.startPassage = passage;
  if (dxPlanOk(src.startPlan, store)) out.startPlan = src.startPlan;
  var packs = dxPacks(src.offlinePacks); if (packs) out.offlinePacks = packs;
  var disp = dxDisplay(src.display); if (Object.keys(disp).length) out.display = disp;
  if (DX_VIEWS.indexOf(src.startView) >= 0) out.startView = src.startView;
  return out;
}
function dxDefaultsFromStore(store) { var ui = dxObj(store.ui) ? store.ui : {}; return dxCleanDefaults({ startPassage: store.last, startPlan: ui.startPlan, offlinePacks: ui.offlinePacks, display: ui, startView: ui.startView }, store); }
function dxBundleMeta(opts) { var o = dxObj(opts) ? opts : {}, at = dxStr(o.exportedAt, 40); if (!at) { try { at = new Date().toISOString(); } catch (e) { at = ""; } } return { name: dxStr(o.name, 80) || "NT Atlas deployment", version: dxStr(o.version, 40) || "1", exportedAt: at }; }
NTApp.buildDeploymentBundle = function (opts) {
  var o = dxObj(opts) ? opts : {}, store = dxObj(o.store) ? o.store : peStore(), meta = dxBundleMeta(o);
  var defaults = dxObj(o.defaults) ? dxCleanDefaults(o.defaults, store) : dxDefaultsFromStore(store);
  return { app: "nt-atlas", kind: "deployment-bundle", format: 1, bundle: meta, defaults: defaults, checksum: dxChecksum(dxStable({ bundle: meta, defaults: defaults })) };
};
function dxBundleParse(input) { if (typeof input !== "string") return dxObj(input) ? input : null; try { var p = JSON.parse(input); return dxObj(p) ? p : null; } catch (e) { return null; } }
NTApp.validateDeploymentBundle = function (input) {
  var w = dxBundleParse(input);
  if (!w) return { ok: false, error: "corrupt bundle - not a JSON object" };
  if (w.app !== "nt-atlas" || w.kind !== "deployment-bundle" || w.format !== 1) return { ok: false, error: "not a deployment bundle (format 1)" };
  if (!dxObj(w.bundle) || !dxObj(w.defaults)) return { ok: false, error: "bundle is missing its name/version block or defaults" };
  var meta = { name: dxStr(w.bundle.name, 80), version: dxStr(w.bundle.version, 40), exportedAt: dxStr(w.bundle.exportedAt, 40) };
  if (!meta.name || !meta.version) return { ok: false, error: "bundle name and version are required" };
  if (!dxChecksumOk({ bundle: w.bundle, defaults: w.defaults }, w.checksum)) return { ok: false, error: "checksum mismatch - bundle rejected" };
  return { ok: true, bundle: meta, defaults: dxCleanDefaults(w.defaults, peStore()) };
};
NTApp.applyDeploymentBundle = function (input, target) {
  var v = NTApp.validateDeploymentBundle(input); if (!v.ok) return false;
  var t = dxObj(target) ? target : peStore(); if (!dxObj(t)) return false;
  var d = v.defaults; if (!dxObj(t.ui)) t.ui = {};
  if (d.display) Object.keys(d.display).forEach(function (k) { t.ui[k] = d.display[k]; });
  if (d.offlinePacks) t.ui.offlinePacks = d.offlinePacks.slice();
  if (d.startView) t.ui.startView = d.startView; else delete t.ui.startView;
  if (d.startPlan) t.ui.startPlan = d.startPlan; else delete t.ui.startPlan;
  if (d.startPassage) t.last = { book: d.startPassage.book, ch: d.startPassage.ch };
  t.deploymentBundle = { name: v.bundle.name, version: v.bundle.version, exportedAt: v.bundle.exportedAt };
  if (t === NTApp.S && typeof NTApp.persist === "function") NTApp.persist(); dxAfterBundleApply(t);
  return true;
};
NTApp.deploymentBundleInfo = function (store) {
  var s = dxObj(store) ? store : peStore(), b = dxObj(s.deploymentBundle) ? s.deploymentBundle : null;
  if (!b) return null;
  var name = dxStr(b.name, 80), version = dxStr(b.version, 40);
  return (name && version) ? { name: name, version: version, exportedAt: dxStr(b.exportedAt, 40) } : null;
};
function dxAfterBundleApply(t) {
  if (t !== NTApp.S || !dxObj(t)) return null;
  if (typeof document !== "undefined" && document.getElementById) { var bb = document.getElementById("studyBundleBtn"); if (bb) peWireBundleInfo(bb.parentNode); }
  if (typeof NTApp.consumeBundleStart !== "function") return null;
  try { return NTApp.consumeBundleStart(); } catch (e) { return null; }
}
NTApp.downloadDeploymentBundle = function (opts) {
  var text = JSON.stringify(NTApp.buildDeploymentBundle(opts), null, 2) + "\n";
  if (!peDownload(text, "application/json;charset=utf-8", "nt-atlas-deployment-bundle", ".json")) return false;
  if (typeof NTApp.toast === "function") NTApp.toast("Deployment bundle downloaded");
  return true;
};
function dxCsvLine(line) {
  var out = [], cur = "", quoted = false;
  for (var i = 0; i < line.length; i++) {
    var c = line[i];
    if (quoted && c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
    else if (c === '"') quoted = !quoted;
    else if (c === "," && !quoted) { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out;
}
function dxRosterEntry(e) { if (!dxObj(e)) return null; var id = dxFirstStr(e, ["id", "learnerId", "learner_id"], 60), name = dxFirstStr(e, ["name", "displayName", "display_name", "learnerName"], 80); return (id && name) ? { id: id, name: name } : null; }
function dxRosterFromCsv(text) {
  var lines = String(text).split(/\r?\n/).filter(function (l) { return l.trim(); }); if (!lines.length) return [];
  var head = dxCsvLine(lines[0]).map(function (h) { return h.trim().toLowerCase(); });
  var idCol = head.indexOf("learner_id") >= 0 ? head.indexOf("learner_id") : head.indexOf("id"), nameCol = head.indexOf("name");
  var hasHead = idCol >= 0 && nameCol >= 0, rows = hasHead ? lines.slice(1) : lines;
  if (!hasHead) { idCol = 0; nameCol = 1; }
  var out = [];
  rows.slice(0, 500).forEach(function (l) { var cells = dxCsvLine(l), e = dxRosterEntry({ id: cells[idCol], name: cells[nameCol] }); if (e) out.push(e); });
  return out;
}
function dxRosterList(input) {
  if (Array.isArray(input)) return input;
  if (dxObj(input)) return Array.isArray(input.learners) ? input.learners : [];
  if (typeof input !== "string") return [];
  var t = input.trim();
  if (t.charAt(0) !== "[" && t.charAt(0) !== "{") return dxRosterFromCsv(input);
  try { var p = JSON.parse(t); return Array.isArray(p) ? p : (dxObj(p) && Array.isArray(p.learners) ? p.learners : []); } catch (e) { return []; }
}
NTApp.parseLearnerRoster = function (input) {
  var seen = {}, out = [];
  dxRosterList(input).slice(0, 500).forEach(function (e) { var r = dxRosterEntry(e); if (r && !seen[r.id.toLowerCase()]) { seen[r.id.toLowerCase()] = 1; out.push(r); } });
  return out;
};
function dxReadCount(read) {
  if (!dxObj(read)) return null;
  var n = 0, seenAny = false;
  Object.keys(read).forEach(function (k) {
    if (!read[k]) return;
    var p = k.split("|"), ch = +p[1];
    if (p.length !== 2 || !Number.isInteger(ch) || ch < 1) return;
    if (NTApp.BOOK_INDEX && !NTApp.BOOK_INDEX[p[0]]) return;
    seenAny = true; n++;
  });
  return seenAny ? n : 0;
}
function dxCardMastered(cards) { if (!dxObj(cards)) return null; var n = 0; Object.keys(cards).forEach(function (k) { if (dxObj(cards[k]) && (cards[k].rep || 0) >= 3) n++; }); return n; }
function dxShareCounts(d) {
  var fromRead = dxReadCount(d.read);
  var chapters = (fromRead !== null && fromRead > 0) ? fromRead : dxFirstNum(d, ["chapters", "chaptersRead"]);
  if (chapters === null) chapters = fromRead;
  var done = dxObj(d.done) ? Object.keys(d.done).filter(function (k) { return !!d.done[k]; }).length : null;
  var plans = done !== null ? done : dxFirstNum(d, ["plansCompleted", "planCompletions", "plans"]);
  var mastered = dxFirstNum(d, ["mastered"]);
  if (mastered === null) mastered = dxCardMastered(d.cards);
  return { chapters: chapters, plans: plans, mastered: mastered };
}
function dxShareUnwrap(p) {
  if (p.app === "nt-atlas" && p.kind === "deployment-bundle") return { error: "not a progress share (deployment bundle)" };
  if (p.app === "nt-atlas" && dxObj(p.data)) {
    if (p.checksum && !dxChecksumOk(p.data, p.checksum)) return { error: "checksum mismatch - share file rejected" };
    return { data: p.data };
  }
  if (dxObj(p.data) && dxFirstNum(p, ["chapters"]) === null && !dxObj(p.read)) return { data: p.data };
  return { data: p };
}
function dxShareInput(input, idx) {
  var label = "file " + (idx + 1);
  if (typeof input === "string") return { label: label, value: input };
  if (!dxObj(input)) return { label: label, value: null };
  label = dxStr(input.fileName, 120) || label;
  if (input.app === "nt-atlas") return { label: label, value: input };
  if (typeof input.text === "string") return { label: label, value: input.text };
  if (input.data !== undefined && (dxObj(input.data) || typeof input.data === "string")) return { label: label, value: input.data };
  return { label: label, value: input };
}
function dxCohortShareIn(s, i) {
  if (typeof s === "string") return { fileName: "file " + (i + 1), text: s };
  if (dxObj(s) && !s.fileName && !s.text && s.data === undefined) return Object.assign({ fileName: "file " + (i + 1) }, s);
  return s;
}
function dxCohortRowFor(parsed, byId, byName) { return (parsed.id && byId[parsed.id.toLowerCase()]) || (parsed.name && byName[parsed.name.toLowerCase()]) || null; }
function dxCohortAdd(parsed, byId, byName, unmatched) {
  if (!parsed.ok) { unmatched.push({ label: parsed.label, reason: parsed.error }); return; }
  var row = dxCohortRowFor(parsed, byId, byName);
  if (!row) { unmatched.push({ label: parsed.label, reason: "no matching learner on the roster" }); return; }
  if (row.status === "received") { unmatched.push({ label: parsed.label, reason: "duplicate share for learner " + row.id }); return; }
  row.status = "received"; row.chapters = parsed.chapters; row.plans = parsed.plans; row.mastered = parsed.mastered;
}
NTApp.parseProgressShare = function (input) {
  var box = dxShareInput(input, 0);
  var p = box.value;
  if (typeof p === "string") {
    try { p = JSON.parse(p); } catch (e) { return { ok: false, label: box.label, error: "corrupt JSON" }; }
  }
  if (!dxObj(p)) return { ok: false, label: box.label, error: "not a progress file" };
  var un = dxShareUnwrap(p);
  if (un.error) return { ok: false, label: un.label || box.label, error: un.error };
  var d = un.data, c = dxShareCounts(d);
  var hasAny = c.chapters !== null || c.plans !== null || c.mastered !== null;
  if (!hasAny) return { ok: false, label: box.label, error: "no progress fields found" };
  var id = dxFirstStr(d, ["learnerId", "learner_id", "profileId", "id"], 60);
  var name = dxFirstStr(d, ["name", "displayName", "display_name", "learnerName"], 80);
  return { ok: true, label: dxStr(p.fileName, 120) || name || box.label, id: id, name: name, chapters: c.chapters, plans: c.plans, mastered: c.mastered };
};
function dxCohortSum(rows, key) { return rows.reduce(function (a, r) { return a + (typeof r[key] === "number" ? r[key] : 0); }, 0); }
NTApp.buildCohortReport = function (rosterInput, shares) {
  var rows = NTApp.parseLearnerRoster(rosterInput).map(function (r) { return { id: r.id, name: r.name, status: "not_received", chapters: null, plans: null, mastered: null }; });
  var byId = {}, byName = {}, unmatched = [];
  rows.forEach(function (r) { byId[r.id.toLowerCase()] = r; if (!byName[r.name.toLowerCase()]) byName[r.name.toLowerCase()] = r; });
  (Array.isArray(shares) ? shares : []).forEach(function (s, i) { dxCohortAdd(NTApp.parseProgressShare(dxCohortShareIn(s, i)), byId, byName, unmatched); });
  var received = rows.filter(function (r) { return r.status === "received"; }).length;
  return { rows: rows, unmatched: unmatched, totals: { learners: rows.length, received: received, notReceived: rows.length - received, chapters: dxCohortSum(rows, "chapters"), plans: dxCohortSum(rows, "plans"), mastered: dxCohortSum(rows, "mastered") } };
};
function dxCell(v) { return typeof v === "number" ? String(v) : ""; }
NTApp.buildCohortReportCsv = function (report) {
  var rep = dxObj(report) && Array.isArray(report.rows) ? report : { rows: [], unmatched: [], totals: { learners: 0, received: 0, notReceived: 0, chapters: 0, plans: 0, mastered: 0 } };
  var t = dxObj(rep.totals) ? rep.totals : {}, lines = ["learner_id,learner_name,status,chapters,plan_completions,mastered"];
  rep.rows.forEach(function (r) { lines.push([peCsvField(r.id), peCsvField(r.name), peCsvField(r.status), dxCell(r.chapters), dxCell(r.plans), dxCell(r.mastered)].join(",")); });
  (Array.isArray(rep.unmatched) ? rep.unmatched : []).forEach(function (u) { lines.push([peCsvField(""), peCsvField(u.label), peCsvField("unmatched"), "", "", ""].join(",")); });
  lines.push([peCsvField(""), peCsvField("TOTAL"), peCsvField("total"), dxCell(dxNumOrNull(t.chapters) || 0), dxCell(dxNumOrNull(t.plans) || 0), dxCell(dxNumOrNull(t.mastered) || 0)].join(","));
  return lines.join("\n") + "\n";
};
function dxEsc(s) { return String(s === null || s === undefined ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
NTApp.cohortReportHtml = function (report) {
  var rep = dxObj(report) && Array.isArray(report.rows) ? report : { rows: [], unmatched: [], totals: {} }, t = dxObj(rep.totals) ? rep.totals : {};
  var rows = rep.rows.map(function (r) { return "<tr><td>" + dxEsc(r.id) + "</td><td>" + dxEsc(r.name) + "</td><td>" + dxEsc(r.status) + "</td><td>" + dxEsc(dxCell(r.chapters)) + "</td><td>" + dxEsc(dxCell(r.plans)) + "</td><td>" + dxEsc(dxCell(r.mastered)) + "</td></tr>"; }).join("");
  var un = (Array.isArray(rep.unmatched) ? rep.unmatched : []).map(function (u) { return "<li>" + dxEsc(u.label) + " - " + dxEsc(u.reason) + "</li>"; }).join("");
  return "<h2>Cohort completion report</h2><p>Learners: " + dxEsc(dxCell(dxNumOrNull(t.learners))) + " &middot; Received: " + dxEsc(dxCell(dxNumOrNull(t.received))) + " &middot; Not received: " + dxEsc(dxCell(dxNumOrNull(t.notReceived))) + "</p>" +
    "<table><thead><tr><th>Learner ID</th><th>Name</th><th>Status</th><th>Chapters</th><th>Plan completions</th><th>Mastered</th></tr></thead><tbody>" + rows + "</tbody></table>" +
    "<h3>Unmatched files</h3><ul>" + (un || "<li>None</li>") + "</ul>";
};
NTApp.downloadCohortReportCsv = function (a, b) {
  var rep = arguments.length > 1 ? NTApp.buildCohortReport(a, b) : a;
  if (!peDownload(NTApp.buildCohortReportCsv(rep), "text/csv;charset=utf-8", "nt-atlas-cohort-report", ".csv")) return false;
  if (typeof NTApp.toast === "function") NTApp.toast("Cohort report CSV downloaded");
  return true;
};
/* Wave-32 UI wiring: no render/wire card lives in this file, so (like
   journal-export.js) the two export buttons self-wire into the data
   card's export row after #csvBtn, guarded and idempotent, with a
   MutationObserver re-wiring after renderMissing() re-renders the
   card (innerHTML wipes injected buttons). If #csvBtn/#ankiBtn are
   absent but a #dataCard element exists, buttons append inside it;
   otherwise wiring is a no-op and NTApp.wireProgressExportButtons
   stays exposed for a parent view to call. CSV fields are
   formula-neutralised in peCsvField (leading = + - @ after optional
   whitespace gets a ' prefix), covering progress and cohort CSVs. */
function peExportMsg(text) {
  var m = document.getElementById("dataMsg");
  if (m) m.textContent = text;
}
function peBundleClick() {
  var ok = typeof NTApp.downloadDeploymentBundle === "function" && !!NTApp.downloadDeploymentBundle();
  peExportMsg(ok ? "Study bundle downloaded." : "Could not create the study bundle.");
  return ok;
}
function peRosterReport() {
  if (typeof NTApp.buildCohortReport !== "function") return null;
  var roster = typeof NTApp.profilesList === "function" ? NTApp.profilesList() : [];
  return NTApp.buildCohortReport(roster, []);
}
function peRosterClick() {
  var ok = false, rep = peRosterReport();
  if (typeof NTApp.downloadCohortReportCsv === "function") ok = !!NTApp.downloadCohortReportCsv(rep || undefined);
  peExportMsg(ok ? "Cohort roster downloaded." : "Could not create the cohort roster.");
  return ok;
}
function peMakeExportButton(id, label, handler) {
  var b = document.createElement("button");
  b.type = "button"; b.className = "btn"; b.id = id; b.textContent = label;
  b.addEventListener("click", handler);
  return b;
}
function peExportAnchor() {
  var a = document.getElementById("csvBtn") || document.getElementById("ankiBtn");
  if (a && a.parentNode) return { parent: a.parentNode, before: a.nextSibling || null };
  var card = document.getElementById("dataCard");
  return card ? { parent: card, before: null } : null;
}
function peBundleInfoText(info) { return "Deployment bundle: " + info.name + " · version " + info.version + (info.exportedAt ? " · " + info.exportedAt : ""); }
function peWireBundleInfo(parent) {
  var el = document.getElementById("bundleInfo"), info = typeof NTApp.deploymentBundleInfo === "function" ? NTApp.deploymentBundleInfo() : null;
  if (!info) { if (el && el.parentNode && el.parentNode.removeChild) el.parentNode.removeChild(el); return false; }
  if (!el) { if (!parent || !parent.appendChild) return false; el = document.createElement("p"); el.className = "muted"; el.id = "bundleInfo"; parent.appendChild(el); }
  el.textContent = peBundleInfoText(info); return true;
}
function peWireProgressExportButtons() {
  if (typeof document === "undefined" || !document.getElementById || !document.createElement) return false;
  var existingBundleBtn = document.getElementById("studyBundleBtn");
  if (existingBundleBtn) { peWireBundleInfo(existingBundleBtn.parentNode); return true; }
  var anchor = peExportAnchor();
  if (!anchor || !anchor.parent) return false;
  var bundle = peMakeExportButton("studyBundleBtn", "Export study bundle", peBundleClick);
  var roster = peMakeExportButton("cohortRosterBtn", "Export cohort roster", peRosterClick);
  if (anchor.before && anchor.parent.insertBefore) { anchor.parent.insertBefore(bundle, anchor.before); anchor.parent.insertBefore(roster, anchor.before); }
  else { anchor.parent.appendChild(bundle); anchor.parent.appendChild(roster); }
  peWireBundleInfo(anchor.parent);
  return true;
}
NTApp.wireProgressExportButtons = peWireProgressExportButtons;
if (typeof document !== "undefined") {
  var peExportObserver = null;
  function peExportBoot() {
    peWireProgressExportButtons();
    if (peExportObserver || typeof MutationObserver !== "function" || !document.body) return;
    peExportObserver = new MutationObserver(function () { peWireProgressExportButtons(); });
    peExportObserver.observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) peExportBoot();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", peExportBoot);
}
