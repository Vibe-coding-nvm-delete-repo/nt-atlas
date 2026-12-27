"use strict";
/* US-133 migration import: bring references from another app or notes as
   loose text. NTApp.parseRefList(text) splits on commas/semicolons/
   newlines and resolves each token with the existing NTApp.parseRef /
   NTApp.resolveRef (assets/util.js) where present -- verse refs, chapter
   refs ("Romans 8"), and ranges ("John 3:16-18", clamped to the verses
   that exist in that chapter). A small BOOKS name/id fallback covers
   runs where util.js has not loaded. Returns
   {refs:[{book,ch,v}], invalid:[raw], chapters:[{book,ch}]} with refs and
   chapters deduped in first-seen order.
   The #migrationSheet (mirroring comfort.js housekeeping: role=dialog,
   aria-modal, Tab trapped, Escape/backdrop/outside close, focus returns
   to the opener) takes pasted text, previews counts via Parse, and on
   Import adds the verses to the starred verses (S.favs, guarded dedupe,
   same due-0 card toggleFav would create, one persist). Chapter
   references are preview-only: the sheet copy says so plainly and they
   are NOT marked read or starred. The opener is the parent's
   [data-migration-import] button, reached by document delegation.
   API: NTApp.parseRefList, NTApp.importRefList, NTApp.openMigration,
   NTApp.closeMigration, NTApp.isMigrationOpen, NTApp.wireMigration,
   NTApp.migrationPanelHtml. */
window.NTApp = window.NTApp || {};

var MIG_CSS = "#migrationBackdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9100}"
  + "#migrationSheet{position:fixed;left:0;right:0;bottom:0;z-index:9101;max-height:82vh;overflow:auto;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25)}"
  + "#migrationSheet textarea{width:100%;box-sizing:border-box;min-height:96px;font:inherit;font-size:1.05rem;padding:10px;margin:8px 0}"
  + "#migrationSheet .migration-act{min-height:48px;padding:10px 16px;margin:2px 6px 2px 0;font:inherit;font-size:1.05rem;cursor:pointer}"
  + "#migrationSheet .migration-invalid{word-break:break-word}"
  + "#migrationSheet[hidden],#migrationBackdrop[hidden]{display:none!important}"
  + "@media print{#migrationSheet,#migrationBackdrop{display:none!important}}";
var MIG_MAX_TOKENS = 5000;
var MIG_RANGE_CAP = 400;
var migrationSheetEl = null;
var migrationBackdropEl = null;
var migrationReturnEl = null;
var migrationWired = false;
var migrationLastParsed = null;

function migEsc(s) {
  if (typeof NTApp.esc === "function") return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function migToast(msg) { if (typeof NTApp.toast === "function") NTApp.toast(msg); }
function migVerseOk(book, ch, v) {
  if (typeof NTApp.verseExists === "function") {
    try { return !!NTApp.verseExists(book, ch, v); } catch (e) { return false; }
  }
  if (typeof NTApp.verses === "function") {
    try { return Object.prototype.hasOwnProperty.call(NTApp.verses(book, ch) || {}, String(v)); }
    catch (e) { return false; }
  }
  return true;
}
function migChapterOk(book, ch) {
  if (!book || !Number.isInteger(ch) || ch < 1) return false;
  if (typeof NTApp.chapterCount === "function") {
    try { return NTApp.chapterCount(book) >= ch; } catch (e) { return false; }
  }
  if (typeof NTApp.verses === "function") {
    try { return Object.keys(NTApp.verses(book, ch) || {}).length > 0; } catch (e) { return false; }
  }
  return migVerseOk(book, ch, 1);
}
function migMaxVerse(book, ch, fallbackTo) {
  if (typeof NTApp.verses === "function") {
    try {
      var keys = Object.keys(NTApp.verses(book, ch) || {});
      if (keys.length) return Math.max.apply(null, keys.map(Number));
    } catch (e) { /* fall through */ }
    return 0;
  }
  if (typeof NTApp.verseExists === "function") {
    var max = 0;
    for (var v = 1; v <= MIG_RANGE_CAP && migVerseOk(book, ch, v); v++) max = v;
    return max;
  }
  return fallbackTo;
}
function migBookKey(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
function migLookupBook(raw) {
  var key = migBookKey(raw);
  if (!key) return null;
  if (NTApp.NAME_INDEX && NTApp.NAME_INDEX[key]) return NTApp.NAME_INDEX[key];
  var books = Array.isArray(NTApp.BOOKS) ? NTApp.BOOKS : [];
  for (var i = 0; i < books.length; i++) {
    if (migBookKey(books[i].id) === key || migBookKey(books[i].name) === key) return books[i].id;
  }
  return null;
}
function migManual(token) {
  var m = String(token).match(/^(.+?)\s+(\d+)\s*[:.]\s*(\d+)$/);
  if (m) {
    var id = migLookupBook(m[1]);
    return id ? { book: id, ch: +m[2], v: +m[3] } : null;
  }
  m = String(token).match(/^(.+?)\s+(\d+)$/);
  if (m) {
    var cid = migLookupBook(m[1]);
    return cid ? { book: cid, ch: +m[2] } : null;
  }
  return null;
}
function migTry(fnName, text) {
  if (typeof NTApp[fnName] !== "function") return null;
  try { return NTApp[fnName](text) || null; } catch (e) { return null; }
}
function migDisambiguate(cands, ch, v) {
  var ok = (cands || []).filter(function (book) {
    return v ? migVerseOk(book, ch, v) : migChapterOk(book, ch);
  });
  return ok.length === 1 ? ok[0] : null;
}
function migResolveParts(bookRaw, ch, v) {
  var text = String(bookRaw).trim() + " " + ch + ":" + v;
  var p = migTry("parseRef", text);
  if (p && p.book) return { book: p.book, ch: p.ch, v: p.v };
  var r = migTry("resolveRef", text);
  if (r && r.book && !r.ot) return { book: r.book, ch: r.ch, v: r.v === undefined || r.v === null ? v : r.v };
  if (r && r.ambiguous) {
    var id = migDisambiguate(r.ambiguous, ch, v);
    if (id) return { book: id, ch: ch, v: v };
  }
  var mid = migLookupBook(bookRaw);
  return mid ? { book: mid, ch: ch, v: v } : null;
}
function migPushInvalid(out, seen, raw) {
  if (seen.invalid[raw]) return;
  seen.invalid[raw] = true;
  out.invalid.push(raw);
}
function migPushVerse(out, seen, p) {
  var key = p.book + "|" + p.ch + "|" + p.v;
  if (seen.refs[key]) return;
  seen.refs[key] = true;
  out.refs.push({ book: p.book, ch: p.ch, v: p.v });
}
function migAddVerse(out, seen, p, raw) {
  if (p && migVerseOk(p.book, p.ch, p.v)) migPushVerse(out, seen, p);
  else migPushInvalid(out, seen, raw);
}
function migAddChapter(out, seen, p, raw) {
  var key = p && p.book ? p.book + "|" + p.ch : "";
  if (p && migChapterOk(p.book, p.ch)) {
    if (!seen.chapters[key]) { seen.chapters[key] = true; out.chapters.push({ book: p.book, ch: p.ch }); }
  } else migPushInvalid(out, seen, raw);
}
function migAddRange(m, raw, out, seen) {
  var base = migResolveParts(m[1], +m[2], +m[3]);
  if (!base) { migPushInvalid(out, seen, raw); return; }
  var max = migMaxVerse(base.book, base.ch, +m[4]);
  var to = Math.min(+m[4], max);
  if (!max || to < base.v) { migPushInvalid(out, seen, raw); return; }
  for (var v = base.v; v <= to; v++) {
    if (migVerseOk(base.book, base.ch, v)) migPushVerse(out, seen, { book: base.book, ch: base.ch, v: v });
  }
}
function migAddSingle(token, raw, out, seen) {
  var p = migTry("parseRef", token);
  if (p && p.book && p.v) { migAddVerse(out, seen, p, raw); return; }
  var r = migTry("resolveRef", token);
  if (r && r.book && !r.ot) { migAddResolved(r.book, r.ch, r.v, raw, out, seen); return; }
  if (r && r.ambiguous) {
    var id = migDisambiguate(r.ambiguous, r.ch, r.v);
    if (!id) { migPushInvalid(out, seen, raw); return; }
    migAddResolved(id, r.ch, r.v, raw, out, seen);
    return;
  }
  var manual = migManual(token);
  if (!manual) { migPushInvalid(out, seen, raw); return; }
  migAddResolved(manual.book, manual.ch, manual.v, raw, out, seen);
  function migAddResolved(book, ch, v, raw2, out2, seen2) {
    if (v) migAddVerse(out2, seen2, { book: book, ch: ch, v: v }, raw2);
    else migAddChapter(out2, seen2, { book: book, ch: ch }, raw2);
  }
}
function migClassify(rawToken, out, seen) {
  var raw = String(rawToken).trim();
  if (!raw) return;
  var token = raw.replace(/^[\u2022\-*]\s+/, "").replace(/[.!?]+$/, "").replace(/^["']|["']$/g, "").trim();
  if (!token) return;
  var m = token.match(/^(.+?)\s+(\d+)\s*[:.]\s*(\d+)\s*[-\u2013\u2014]\s*(\d+)$/);
  if (m) migAddRange(m, raw, out, seen);
  else migAddSingle(token, raw, out, seen);
}
function migParseRefList(text) {
  var out = { refs: [], invalid: [], chapters: [] };
  var seen = { refs: {}, chapters: {}, invalid: {} };
  var tokens = String(text === null || text === undefined ? "" : text).split(/[,;\n\r]+/);
  var n = Math.min(tokens.length, MIG_MAX_TOKENS); if (tokens.length > n) out.truncated = tokens.length - n;
  for (var i = 0; i < n; i++) migClassify(tokens[i], out, seen);
  return out;
}
function migRefLabel(p) {
  if (typeof NTApp.refText === "function") {
    try { return NTApp.refText(p.book, p.ch, p.v); } catch (e) { /* fall through */ }
  }
  var name = p.book;
  var books = Array.isArray(NTApp.BOOKS) ? NTApp.BOOKS : [];
  for (var i = 0; i < books.length; i++) if (books[i].id === p.book) name = books[i].name || p.book;
  return name + " " + p.ch + ":" + p.v;
}
function migImportParsed(parsed) {
  var store = NTApp.S && typeof NTApp.S === "object" ? NTApp.S : null;
  if (!store) return { ok: false, added: 0, already: 0, total: parsed.refs.length };
  migNormalizeStore(store);
  var have = {};
  store.favs.forEach(function (f) { if (f) have[f.book + "|" + f.ch + "|" + f.v] = true; });
  var added = 0, already = 0;
  var capped = 0;
  parsed.refs.forEach(function (p) {
    var r = migImportOne(store, have, p);
    if (r > 0) added++;
    else if (r < 0) capped++;
    else already++;
  });
  if (added && typeof NTApp.persist === "function") NTApp.persist();
  if (added && typeof NTApp.updateBadges === "function") NTApp.updateBadges();
  return { ok: true, added: added, already: already, capped: capped, total: parsed.refs.length };
  function migNormalizeStore(store2) {
    if (!Array.isArray(store2.favs)) store2.favs = [];
    if (!store2.cards || typeof store2.cards !== "object" || Array.isArray(store2.cards)) store2.cards = {};
  }
  function migImportOne(store2, have2, p) {
    var key = p.book + "|" + p.ch + "|" + p.v;
    if (have2[key]) return 0;
    if (store2.favs.length >= 5000) return -1;
    have2[key] = true;
    store2.favs.push({ book: p.book, ch: p.ch, v: p.v });
    var ref = migRefLabel(p);
    if (!store2.cards[ref]) store2.cards[ref] = { due: 0, ef: 2.5, rep: 0, gap: 0 };
    return 1;
  }
}
function migImportRefList(text) {
  return migImportParsed(migParseRefList(text));
}
function migPreviewHtml(parsed) {
  var sample = parsed.invalid.slice(0, 8);
  var extra = parsed.invalid.length > sample.length ? " and " + (parsed.invalid.length - sample.length) + " more" : "";
  return (parsed.truncated ? "<p class='muted'>Only the first 5000 references were read.</p>" : "") + "<p><strong>" + parsed.refs.length + "</strong> valid verse" + (parsed.refs.length === 1 ? "" : "s") +
    ", <strong>" + parsed.chapters.length + "</strong> chapter reference" + (parsed.chapters.length === 1 ? "" : "s") +
    ", <strong>" + parsed.invalid.length + "</strong> not recognised.</p>" +
    (parsed.chapters.length ? "<p class='muted'>Chapter references are preview-only here: they are counted above, but importing does not import or star them and does not mark them read — only verse references are imported.</p>" : "") +
    (sample.length ? "<p class='migration-invalid muted'>Not recognised: " + sample.map(migEsc).join(", ") + extra + "</p>" : "");
}
function migPanelHtml() {
  return "<div class='row' style='align-items:center;justify-content:space-between;flex-wrap:nowrap'>" +
    "<h2 id='migrationSheetTitle' style='margin:0;flex:1;min-width:0'>Bring your references</h2>" +
    "<button type='button' class='btn tonal migration-act' data-migration-act='close'>Close</button></div>" +
    "<p class='muted'>Paste references from another app or your notes — one per line, or separated by commas or semicolons. Examples: John 3:16, Romans 8, John 3:16-18.</p>" +
    "<label for='migrationTextarea'>Your references</label>" +
    "<textarea id='migrationTextarea' rows='6' placeholder='John 3:16; Rom 8:28; Phil 4:13'></textarea>" +
    "<div class='row'>" +
    "<button type='button' class='btn tonal migration-act' data-migration-act='parse'>Parse</button>" +
    "<button type='button' class='btn primary migration-act' data-migration-act='import'>Import verses</button>" +
    "</div>" +
    "<div id='migrationPreview' aria-live='polite'><p class='muted'>Tap Parse to preview before importing.</p></div>" +
    "<p class='muted'>Only the first 5,000 references are read; importing stops at 5,000 starred verses. Importing adds each valid verse to your starred verses and, like starring a verse, creates a due-now flashcard for it at import time if it does not already have one — so imported verses enter your flashcard deck the same way starred verses do. Chapter references such as Romans 8 are only counted in the preview: they are not imported, not starred, and not marked read. References that cannot be recognised are listed in the preview (the first 8 are named and any others are counted) and are not imported.</p>";
}
function migTextarea() { return document.getElementById("migrationTextarea"); }
function migRenderPreview(parsed) {
  var el = document.getElementById("migrationPreview");
  if (el) el.innerHTML = migPreviewHtml(parsed);
}
function migDoParse() {
  var ta = migTextarea();
  migrationLastParsed = migParseRefList(ta ? ta.value : "");
  migRenderPreview(migrationLastParsed);
  return migrationLastParsed;
}
function migDoImport() {
  var ta = migTextarea();
  var parsed = migParseRefList(ta ? ta.value : "");
  migrationLastParsed = parsed;
  migRenderPreview(parsed);
  if (!parsed.refs.length) {
    migToast(parsed.chapters.length ? "No verse references to import — chapter references are preview-only here." : "No valid verse references to import — check the preview.");
    return null;
  }
  var result = migImportParsed(parsed);
  if (!result.ok) { migToast("Starred verses are not available right now — nothing was imported."); return null; }
  if (!result.added) migToast(result.capped ? "No verses imported — your starred list is full at 5,000." : "Those verses are already starred — nothing new imported.");
  else migToast("Imported " + result.added + " starred verse" + (result.added === 1 ? "" : "s") + (result.already ? " (" + result.already + " already starred)" : "") + (result.capped ? " (" + result.capped + " not imported — starred list full at 5,000)" : ""));
  migClose(true);
  return result;
}
function migActOf(target) {
  var el = target;
  while (el && el !== migrationSheetEl) {
    if (el.dataset && el.dataset.migrationAct) return el;
    el = el.parentNode;
  }
  return null;
}
function migOnSheetClick(e) {
  if (!e || !e.target) return;
  var btn = migActOf(e.target);
  if (!btn) return;
  if (e.preventDefault) e.preventDefault();
  var act = btn.dataset.migrationAct;
  if (act === "close") migClose(true);
  else if (act === "parse") migDoParse();
  else if (act === "import") migDoImport();
}
function migIsOpen() { return !!(migrationSheetEl && !migrationSheetEl.hidden); }
function migClose(returnFocus) {
  if (migrationSheetEl) migrationSheetEl.hidden = true;
  if (migrationBackdropEl) migrationBackdropEl.hidden = true;
  if (migrationReturnEl && migrationReturnEl.setAttribute) migrationReturnEl.setAttribute("aria-expanded", "false");
  if (!returnFocus) { migrationReturnEl = null; return; }
  if (migrationReturnEl && migrationReturnEl.focus) migrationReturnEl.focus();
  migrationReturnEl = null;
}
function migOpen() {
  if (!migEnsureEls()) return false;
  if (!migrationReturnEl) migrationReturnEl = document.activeElement || null;
  migrationLastParsed = null;
  migrationSheetEl.innerHTML = migPanelHtml();
  migrationBackdropEl.hidden = false;
  migrationSheetEl.hidden = false;
  if (migrationReturnEl && migrationReturnEl.setAttribute) migrationReturnEl.setAttribute("aria-expanded", "true");
  var ta = migTextarea();
  if (ta && ta.focus) ta.focus();
  return true;
}
function migVisibleEls() {
  var els = migrationSheetEl.querySelectorAll ? migrationSheetEl.querySelectorAll("button, textarea") : [];
  var visible = [];
  for (var i = 0; i < els.length; i++) { if (!els[i].hidden && !els[i].disabled) visible.push(els[i]); }
  return visible;
}
function migTrapTab(e) {
  var visible = migVisibleEls();
  if (!visible.length) return;
  if (migrationSheetEl && !migrationSheetEl.contains(document.activeElement)) { if (e.preventDefault) e.preventDefault(); visible[0].focus(); return; }
  var first = visible[0], last = visible[visible.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function migOnKeydown(e) {
  if (!migIsOpen() || !e) return;
  if (e.key === "Escape") {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    migClose(true);
    return;
  }
  if (e.key === "Tab") migTrapTab(e);
}
function migInside(target) {
  var el = target;
  while (el) {
    if (el === migrationSheetEl || el === migrationBackdropEl || el === migrationReturnEl) return true;
    el = el.parentNode;
  }
  return false;
}
function migOnDocClick(e) {
  if (!e || !e.target) return;
  var opener = e.target.closest ? e.target.closest("[data-migration-import]") : null;
  if (opener) {
    if (e.preventDefault) e.preventDefault();
    migrationReturnEl = opener;
    migOpen();
    return;
  }
  if (!migIsOpen()) return;
  if (migInside(e.target)) return;
  migClose(false);
}
function migEnsureStyle() {
  if (document.getElementById("migrationStyle")) return true;
  var el = document.createElement("style");
  el.id = "migrationStyle";
  el.type = "text/css";
  el.textContent = MIG_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function migEnsureEls() {
  if (migrationSheetEl && migrationBackdropEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  migEnsureStyle();
  migrationBackdropEl = document.createElement("div");
  migrationBackdropEl.id = "migrationBackdrop";
  migrationBackdropEl.setAttribute("aria-hidden", "true");
  migrationBackdropEl.hidden = true;
  migrationBackdropEl.addEventListener("click", function () { migClose(true); });
  migrationSheetEl = document.createElement("div");
  migrationSheetEl.id = "migrationSheet";
  migrationSheetEl.setAttribute("role", "dialog");
  migrationSheetEl.setAttribute("aria-modal", "true");
  migrationSheetEl.setAttribute("aria-labelledby", "migrationSheetTitle");
  migrationSheetEl.hidden = true;
  migrationSheetEl.addEventListener("click", migOnSheetClick);
  document.body.appendChild(migrationBackdropEl);
  document.body.appendChild(migrationSheetEl);
  return true;
}
function migWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!migEnsureEls()) return false;
  if (migrationWired) return true;
  migrationWired = true;
  document.addEventListener("click", migOnDocClick, false);
  document.addEventListener("keydown", migOnKeydown, false);
  return true;
}
NTApp.parseRefList = migParseRefList;
NTApp.importRefList = migImportRefList;
NTApp.migrationPanelHtml = migPanelHtml;
NTApp.openMigration = migOpen;
NTApp.closeMigration = function () { migClose(true); };
NTApp.isMigrationOpen = migIsOpen;
NTApp.wireMigration = migWire;
if (typeof document !== "undefined") {
  if (document.body) migWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", migWire);
}
