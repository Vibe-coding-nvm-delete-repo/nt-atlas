"use strict";
/* Study journal export (US-059): highlights, bookmarks, starred verses,
   chapter notes and the general journal combined into one readable
   Markdown/plain-text study sheet, separate from the JSON backup.
   API: NTApp.buildJournalExport(opts) -> string;
        NTApp.downloadJournalExport(opts) -> boolean.
   opts may inject { date, favs, highlights, bookmarks, chNotes, notes }
   (used by headless probes); by default every source is read live from
   NTApp.listHighlights()/listBookmarks() and NTApp.S. Only non-empty
   sections are emitted. Verse snippets come from NTApp.verseText and are
   truncated to about 200 characters. Note text is tag-stripped via
   NTApp.stripHtml when citation.js is loaded, else a naive local strip.
   US-225 sensitive notes: chapter-note entries flagged sensitive are
   EXCLUDED by default; opts.includeSensitive === true is the explicit
   opt-in and adds a header WARNING line. Uncovered here: the free
   journal string (S.notes / opts.notes) has no per-entry flag storage,
   and the live JSON backup builder backupPayload() in views-missing.js
   is not this file (state.js NTApp.stripSensitive is the wiring point). */
window.NTApp = window.NTApp || {};
function jeStrip(s) {
  var text = String(s === null || s === undefined ? "" : s);
  if (typeof NTApp.stripHtml === "function") {
    try { return NTApp.stripHtml(text) || ""; } catch (e) { /* fall through */ }
  }
  return text
    .replace(/<(script|style)[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"').replace(/&apos;|&#39;/gi, "'").replace(/&amp;/gi, "&")
    .split("\n").map(function (line) { return line.replace(/[ \t]+/g, " ").trim(); })
    .filter(function (line, i, arr) { return line || (i && arr[i - 1]); })
    .join("\n").trim();
}
function jeStore() {
  return (NTApp.S && typeof NTApp.S === "object" && !Array.isArray(NTApp.S)) ? NTApp.S : {};
}
function jeBookOrder() {
  var ids = (Array.isArray(NTApp.NT_ORDER) && NTApp.NT_ORDER.length)
    ? NTApp.NT_ORDER
    : (Array.isArray(NTApp.BOOKS) ? NTApp.BOOKS.map(function (b) { return b.id; }) : []);
  var order = {};
  ids.forEach(function (id, i) { order[id] = i; });
  return order;
}
function jeOrd(order, book) { return order[book] === undefined ? 9999 : order[book]; }
function jeCmpRef(order, a, b) {
  return jeOrd(order, a.book) - jeOrd(order, b.book) || a.ch - b.ch || a.v - b.v;
}
function jeRefText(e) {
  if (e && typeof e.ref === "string" && e.ref) return e.ref;
  if (typeof NTApp.refText === "function") {
    try { return NTApp.refText(e.book, e.ch, e.v); } catch (err) { /* fall through */ }
  }
  return e.book + " " + e.ch + ":" + e.v;
}
function jeChapterRef(book, ch) {
  var meta = typeof NTApp.bookById === "function" ? NTApp.bookById(book) : null;
  return (meta && meta.name ? meta.name : book) + " " + ch;
}
function jeSnippet(book, ch, v) {
  if (typeof NTApp.verseText !== "function") return "";
  var raw = "";
  try { raw = NTApp.verseText(book, ch, v) || ""; } catch (e) { raw = ""; }
  var text = jeStrip(raw).replace(/\s+/g, " ").trim();
  if (text.length <= 200) return text;
  return text.slice(0, 199).trimEnd() + "…";
}
function jeVerseLine(e) {
  var snippet = jeSnippet(e.book, e.ch, e.v);
  return "- " + jeRefText(e) + (snippet ? " — " + snippet : "");
}
function jeNormVerses(list) {
  var seen = {}, out = [];
  (Array.isArray(list) ? list : []).forEach(function (e) {
    if (!e || typeof e.book !== "string" || !e.book) return;
    if (!Number.isInteger(e.ch) || !Number.isInteger(e.v) || e.ch < 1 || e.v < 1) return;
    var key = e.book + "|" + e.ch + "|" + e.v;
    if (seen[key]) return;
    seen[key] = true;
    out.push({ book: e.book, ch: e.ch, v: e.v, ref: e.ref, color: e.color, ts: e.ts });
  });
  return out;
}
function jeSorted(list, order) {
  return jeNormVerses(list).sort(function (a, b) { return jeCmpRef(order, a, b); });
}
function jeSourceList(opts, key, apiName) {
  if (opts && Object.prototype.hasOwnProperty.call(opts, key)) return opts[key];
  if (typeof NTApp[apiName] === "function") {
    try { return NTApp[apiName](); } catch (e) { return []; }
  }
  return [];
}
function jeColorLabel(color) {
  var colors = Array.isArray(NTApp.HIGHLIGHT_COLORS) ? NTApp.HIGHLIGHT_COLORS : [];
  for (var i = 0; i < colors.length; i++) {
    if (colors[i].id === color) return colors[i].label || colors[i].id;
  }
  if (typeof color === "string" && color) return color.charAt(0).toUpperCase() + color.slice(1);
  return "Other";
}
function jeColorRank(color) {
  var colors = Array.isArray(NTApp.HIGHLIGHT_COLORS) ? NTApp.HIGHLIGHT_COLORS : [];
  for (var i = 0; i < colors.length; i++) if (colors[i].id === color) return i;
  return 99;
}
function jeHighlightLines(list, order) {
  var groups = [];
  jeSorted(list, order).forEach(function (e) {
    var label = jeColorLabel(e.color), found = null;
    groups.forEach(function (g) { if (g.label === label) found = g; });
    if (!found) { found = { label: label, color: e.color, lines: [] }; groups.push(found); }
    found.lines.push(jeVerseLine(e));
  });
  groups.sort(function (a, b) {
    return jeColorRank(a.color) - jeColorRank(b.color) || String(a.label).localeCompare(String(b.label));
  });
  var lines = [];
  groups.forEach(function (g) { lines.push("### " + g.label, ""); g.lines.forEach(function (l) { lines.push(l); }); lines.push(""); });
  return lines;
}
function jeChapterSource(opts) {
  return (opts && Object.prototype.hasOwnProperty.call(opts, "chNotes")) ? opts.chNotes : jeStore().chNotes;
}
function jeChapterKey(key) {
  var p = String(key).split("|");
  var ch = Number(p[1]);
  if (p.length !== 2 || !p[0] || !Number.isInteger(ch) || ch < 1) return null;
  return { book: p[0], ch: ch };
}
function jeChapterList(list) {
  return Array.isArray(list) ? list : [];
}
function jeChapterNote(n) {
  var text = n && typeof n.x === "string" ? jeStrip(n.x) : "";
  if (!text) return null;
  return { t: typeof n.t === "number" && isFinite(n.t) ? n.t : 0, x: text, sensitive: !!n.sensitive };
}
function jeChapterEntries(opts) {
  var all = jeChapterSource(opts), includeSensitive = !!(opts && opts.includeSensitive === true);
  var out = [];
  if (!all || typeof all !== "object" || Array.isArray(all)) return out;
  Object.keys(all).forEach(function (key) {
    var parsed = jeChapterKey(key);
    if (!parsed) return;
    jeChapterList(all[key]).forEach(function (n) {
      var note = jeChapterNote(n);
      if (!note) return;
      if (!includeSensitive && note.sensitive) return;
      out.push({ book: parsed.book, ch: parsed.ch, t: note.t, x: note.x, sensitive: note.sensitive });
    });
  });
  return out;
}
function jeDayOf(ts) {
  if (typeof NTApp.localDay === "function") {
    try { return NTApp.localDay(ts); } catch (e) { /* fall through */ }
  }
  return new Date(ts).toISOString().slice(0, 10);
}
function jeChapterLines(entries, order) {
  if (!entries.length) return [];
  entries.sort(function (a, b) {
    return jeOrd(order, a.book) - jeOrd(order, b.book) || a.ch - b.ch || a.t - b.t;
  });
  var lines = [], current = null;
  entries.forEach(function (e) {
    var head = jeChapterRef(e.book, e.ch);
    if (head !== current) { lines.push("### " + head, ""); current = head; }
    lines.push("- " + jeDayOf(e.t || Date.now()) + " — " + e.x);
  });
  lines.push("");
  return lines;
}
function jeExportDate(opts) {
  var raw = opts && opts.date !== undefined ? opts.date : Date.now();
  if (typeof raw === "string" && raw) return raw;
  var ts = raw instanceof Date ? raw.getTime() : Number(raw);
  return jeDayOf(isFinite(ts) ? ts : Date.now());
}
function jePushSection(lines, title, body) {
  if (!body.length) return;
  lines.push("## " + title, "");
  body.forEach(function (l) { lines.push(l); });
  if (body[body.length - 1] !== "") lines.push("");
}
NTApp.buildJournalExport = function (opts) {
  var o = opts || {}, store = jeStore(), order = jeBookOrder();
  var lines = ["# NT Atlas study journal", "", "Exported: " + jeExportDate(o), ""];
  var chEntries = jeChapterEntries(o);
  if (chEntries.some(function (e) { return e.sensitive; })) lines.push("> WARNING: sensitive (device-only) notes are included in this export at your explicit request. Handle with care - do not share this file.", "");
  var before = lines.length;
  var favs = Object.prototype.hasOwnProperty.call(o, "favs") ? o.favs : store.favs;
  jePushSection(lines, "Stars", jeSorted(favs, order).map(jeVerseLine));
  jePushSection(lines, "Highlights", jeHighlightLines(jeSourceList(o, "highlights", "listHighlights"), order));
  jePushSection(lines, "Bookmarks", jeSorted(jeSourceList(o, "bookmarks", "listBookmarks"), order).map(jeVerseLine));
  jePushSection(lines, "Chapter notes", jeChapterLines(chEntries, order));
  var journalRaw = Object.prototype.hasOwnProperty.call(o, "notes") ? o.notes : store.notes;
  var journal = typeof journalRaw === "string" ? jeStrip(journalRaw) : "";
  if (journal) jePushSection(lines, "Journal notes", journal.split("\n").concat(""));
  if (lines.length === before) lines.push("_Nothing recorded yet._", "");
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
};
NTApp.downloadJournalExport = function (opts) {
  var text = NTApp.buildJournalExport(opts);
  if (typeof document === "undefined" || typeof Blob === "undefined" || typeof URL === "undefined") return false;
  var blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "nt-atlas-journal-" + new Date().toISOString().slice(0, 10) + ".md";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  if (typeof NTApp.toast === "function") NTApp.toast("Study journal downloaded");
  return true;
};
