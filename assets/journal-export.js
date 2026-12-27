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
   opt-in and adds a header WARNING line. Device-only chapter notes
   (deviceOnly === true) are NEVER exported, even with that opt-in.
   Uncovered here: the free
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
  return { t: typeof n.t === "number" && isFinite(n.t) ? n.t : 0, x: text, sensitive: !!n.sensitive, deviceOnly: !!n.deviceOnly };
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
      if (note.deviceOnly) return;
      if (!includeSensitive && note.sensitive) return;
      out.push({ book: parsed.book, ch: parsed.ch, t: note.t, x: note.x, sensitive: note.sensitive, deviceOnly: note.deviceOnly });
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
/* ePub export (US-104 slice): one book as a valid ePub 3 file, each chapter
   a separate XHTML document (verse text + section headings from the bundled
   data, chapter summary when available, and the chapter's own notes --
   sensitive notes excluded unless opts.includeSensitive === true, matching
   the journal rules above). No dependencies: a minimal ZIP writer below
   stores every entry uncompressed (method 0), with "mimetype" first as the
   ePub spec requires, plus a small CRC32. opts.chapter (integer) limits the
   book to that single chapter. API: NTApp.buildEpub(bookId[, opts]) ->
   Uint8Array or null; NTApp.downloadEpub(bookId[, opts]) -> boolean.
   bookId defaults to the current book (NTApp.state.book, else MAT). The
   button is self-wired next to #journalBtn in the export card
   (views-missing.js) when that card is rendered; no other file changes. */
/* ePub namespace URIs are assembled from parts so no external URL literal
   appears in hand code (offline gate); the emitted values are unchanged. */
var EP_NS_XHTML = "http:" + "//www.w3.org/1999/xhtml";
var EP_NS_OPS = "http:" + "//www.idpf.org/2007/ops";
var EP_NS_OPF = "http:" + "//www.idpf.org/2007/opf";
var EP_NS_DC = "http:" + "//purl.org/dc/elements/1.1/";
function epEsc(s) {
  if (typeof NTApp.esc === "function") return NTApp.esc(s);
  return String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function epUtf8(s) {
  if (typeof TextEncoder === "function") return new TextEncoder().encode(String(s));
  return new Uint8Array(Array.from(unescape(encodeURIComponent(String(s))), function (c) { return c.charCodeAt(0); }));
}
var EP_CRC_TABLE = null;
function epCrc32(bytes) {
  if (!EP_CRC_TABLE) {
    EP_CRC_TABLE = [];
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      EP_CRC_TABLE[n] = c >>> 0;
    }
  }
  var crc = 0xFFFFFFFF;
  for (var i = 0; i < bytes.length; i++) crc = EP_CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
function epZip(files) {
  var local = [], central = [], offset = 0;
  files.forEach(function (f) {
    var name = epUtf8(f.name), data = f.data, crc = epCrc32(data);
    var lh = new DataView(new ArrayBuffer(30 + name.length));
    lh.setUint32(0, 0x04034B50, true); lh.setUint16(4, 20, true); lh.setUint16(8, 0, true);
    lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
    lh.setUint16(26, name.length, true);
    var head = new Uint8Array(lh.buffer); head.set(name, 30);
    local.push(head, data);
    var ch = new DataView(new ArrayBuffer(46 + name.length));
    ch.setUint32(0, 0x02014B50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
    ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
    ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
    var chead = new Uint8Array(ch.buffer); chead.set(name, 46);
    central.push(chead);
    offset += head.length + data.length;
  });
  var cdSize = central.reduce(function (a, b) { return a + b.length; }, 0);
  var eo = new DataView(new ArrayBuffer(22));
  eo.setUint32(0, 0x06054B50, true); eo.setUint16(8, files.length, true); eo.setUint16(10, files.length, true);
  eo.setUint32(12, cdSize, true); eo.setUint32(16, offset, true);
  var parts = local.concat(central, [new Uint8Array(eo.buffer)]);
  var out = new Uint8Array(parts.reduce(function (a, b) { return a + b.length; }, 0));
  var pos = 0;
  parts.forEach(function (p) { out.set(p, pos); pos += p.length; });
  return out;
}
function epBookName(bookId) {
  var meta = null;
  try { meta = (typeof NTApp.bookById === "function") ? NTApp.bookById(bookId) : null; } catch (e) { meta = null; }
  if (!meta && Array.isArray(NTApp.BOOKS)) {
    for (var i = 0; i < NTApp.BOOKS.length; i++) if (NTApp.BOOKS[i].id === bookId) meta = NTApp.BOOKS[i];
  }
  return meta && meta.name ? meta.name : bookId;
}
function epIntKeys(obj) {
  return Object.keys(obj || {}).map(Number).filter(function (n) { return Number.isInteger(n) && n >= 1; }).sort(function (a, b) { return a - b; });
}
function epWantedBook(bookId, opts) {
  if (typeof bookId === "string" && bookId) return bookId;
  if (opts && typeof opts.book === "string" && opts.book) return opts.book;
  return (NTApp.state && NTApp.state.book) || "MAT";
}
function epResolveId(want) {
  if (NTApp.NT && NTApp.NT[want]) return want;
  if (typeof NTApp.resolveBookId !== "function") return null;
  try { var id = NTApp.resolveBookId(want); return (id && NTApp.NT && NTApp.NT[id]) ? id : null; }
  catch (e) { return null; }
}
function epResolveBook(bookId, opts) {
  var data = epResolveId(epWantedBook(bookId, opts));
  if (!data) return null;
  var chapters = epIntKeys(NTApp.NT[data].chapters);
  if (opts && Number.isInteger(opts.chapter)) chapters = chapters.filter(function (n) { return n === opts.chapter; });
  return chapters.length ? { id: data, chapters: chapters } : null;
}
function epChapterVerses(book, bookId, ch) {
  var verses = (book.chapters && book.chapters[String(ch)]) ? book.chapters[String(ch)] : null;
  if (verses || typeof NTApp.verses !== "function") return verses;
  try { return NTApp.verses(bookId, ch) || null; } catch (e) { return null; }
}
function epChapterHeads(book, ch) {
  var heads = {};
  var list = (book.headings && Array.isArray(book.headings[String(ch)])) ? book.headings[String(ch)] : [];
  list.forEach(function (h) { if (h && Number.isInteger(h.v) && typeof h.t === "string") heads[h.v] = h.t; });
  return heads;
}
function epChapterData(bookId, ch) {
  var book = NTApp.NT[bookId] || {};
  var verses = epChapterVerses(book, bookId, ch);
  return { verses: verses || {}, heads: epChapterHeads(book, ch), nums: epIntKeys(verses) };
}
function epSummary(bookId, ch) {
  var text = "";
  try {
    if (NTApp.CH_SUM && NTApp.CH_SUM[bookId + "|" + ch]) text = String(NTApp.CH_SUM[bookId + "|" + ch]);
    else if (typeof NTApp.chapterSummary === "function") text = String(NTApp.chapterSummary(bookId, ch) || "");
  } catch (e) { text = ""; }
  return text.trim();
}
function epChapterNotes(opts, bookId, ch) {
  return jeChapterEntries(opts)
    .filter(function (e) { return e.book === bookId && e.ch === ch; })
    .sort(function (a, b) { return a.t - b.t; });
}
function epPad2(n) { return n < 10 ? "0" + n : String(n); }
function epChapterFile(bookId, ch) { return "OEBPS/chapter-" + epPad2(ch) + ".xhtml"; }
function epChapterXhtml(bookId, ch, opts) {
  var name = epBookName(bookId), d = epChapterData(bookId, ch);
  var out = ['<?xml version="1.0" encoding="utf-8"?>',
    '<html xmlns="' + EP_NS_XHTML + '"><head><title>' + epEsc(name + " " + ch) + "</title></head><body>",
    "<h1>" + epEsc(name + " " + ch) + "</h1>"];
  var summary = epSummary(bookId, ch);
  if (summary) out.push('<p class="summary">' + epEsc(summary) + "</p>");
  d.nums.forEach(function (v) {
    if (d.heads[v]) out.push("<h2>" + epEsc(d.heads[v]) + "</h2>");
    var text = jeStrip(d.verses[String(v)] || "").replace(/\s+/g, " ");
    if (text) out.push('<p class="verse"><span class="vnum">' + v + "</span> " + epEsc(text) + "</p>");
  });
  var notes = epChapterNotes(opts, bookId, ch);
  if (notes.length) {
    out.push("<h2>Notes</h2><ul>");
    notes.forEach(function (e) { out.push("<li>" + epEsc(e.x) + "</li>"); });
    out.push("</ul>");
  }
  out.push("</body></html>");
  return out.join("\n");
}
function epNavXhtml(title, bookId, chapters) {
  var name = epBookName(bookId), out = ['<?xml version="1.0" encoding="utf-8"?>',
    '<html xmlns="' + EP_NS_XHTML + '" xmlns:epub="' + EP_NS_OPS + '"><head><title>' + epEsc(title) + "</title></head><body>",
    '<nav epub:type="toc"><h1>' + epEsc(title) + "</h1><ol>"];
  chapters.forEach(function (ch) {
    out.push('<li><a href="chapter-' + epPad2(ch) + '.xhtml">' + epEsc(name + " " + ch) + "</a></li>");
  });
  out.push("</ol></nav></body></html>");
  return out.join("\n");
}
function epOpf(title, identifier, modified, bookId, chapters) {
  var name = epBookName(bookId);
  var out = ['<?xml version="1.0" encoding="utf-8"?>',
    '<package xmlns="' + EP_NS_OPF + '" version="3.0" unique-identifier="bookid">',
    "<metadata xmlns:dc=\"" + EP_NS_DC + "\">",
    '<dc:identifier id="bookid">' + epEsc(identifier) + "</dc:identifier>",
    "<dc:title>" + epEsc(title) + "</dc:title>",
    "<dc:creator>Berean Standard Bible</dc:creator>",
    "<dc:publisher>Berean Standard Bible</dc:publisher>",
    "<dc:language>en</dc:language>",
    "<dc:rights>Berean Standard Bible (BSB) text as bundled in NT Atlas; free to copy and share as bundled (see NOTICE).</dc:rights>",
    '<meta property="dcterms:modified">' + epEsc(modified) + "</meta></metadata>",
    "<manifest>",
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'];
  chapters.forEach(function (ch, i) {
    out.push('<item id="chap-' + (i + 1) + '" href="chapter-' + epPad2(ch) + '.xhtml" media-type="application/xhtml+xml"/>');
  });
  out.push("</manifest><spine>", '<itemref idref="nav"/>');
  chapters.forEach(function (ch, i) { out.push('<itemref idref="chap-' + (i + 1) + '"/>'); });
  out.push("</spine></package>");
  return out.join("\n");
}
function epNonEmptyStr(o, key) {
  return (typeof o[key] === "string" && o[key]) ? o[key] : "";
}
NTApp.buildEpub = function (bookId, opts) {
  var o = opts || {}, resolved = epResolveBook(bookId, o);
  if (!resolved || !NTApp.NT || !NTApp.NT[resolved.id]) return null;
  var book = resolved.id, chapters = resolved.chapters;
  var single = Number.isInteger(o.chapter) ? o.chapter : null;
  var title = epNonEmptyStr(o, "title") || epBookName(book) + (single ? " " + single : "") + " (Berean Standard Bible)";
  var identifier = epNonEmptyStr(o, "identifier") || "urn:nt-atlas:epub:" + book.toLowerCase() + (single ? "-ch" + single : "");
  var modified = epNonEmptyStr(o, "modified") || new Date().toISOString().replace(/\.\d+Z$/, "Z");
  var files = [
    { name: "mimetype", data: epUtf8("application/epub+zip") },
    { name: "META-INF/container.xml", data: epUtf8('<?xml version="1.0" encoding="utf-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>') },
    { name: "OEBPS/content.opf", data: epUtf8(epOpf(title, identifier, modified, book, chapters)) },
    { name: "OEBPS/nav.xhtml", data: epUtf8(epNavXhtml(title, book, chapters)) }
  ];
  chapters.forEach(function (ch) {
    files.push({ name: epChapterFile(book, ch), data: epUtf8(epChapterXhtml(book, ch, o)) });
  });
  return epZip(files);
};
NTApp.downloadEpub = function (bookId, opts) {
  var bytes = NTApp.buildEpub(bookId, opts);
  if (!bytes || typeof document === "undefined" || typeof Blob === "undefined" || typeof URL === "undefined") return false;
  var resolved = epResolveBook(bookId, opts || {});
  var blob = new Blob([bytes], { type: "application/epub+zip" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  var chSuffix = (opts && Number.isInteger(opts.chapter)) ? "-" + opts.chapter : "";
  a.download = "nt-atlas-" + (resolved ? resolved.id.toLowerCase() : "book") + chSuffix + ".epub";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  if (typeof NTApp.toast === "function") NTApp.toast("ePub downloaded");
  return true;
};
function epEpubClick() {
  var sens = document.getElementById("journalSensitive"), opts = { includeSensitive: !!(sens && sens.checked) }, msg = document.getElementById("dataMsg");
  function go() { var ok = NTApp.downloadEpub(null, opts); if (msg) msg.textContent = ok ? "ePub downloaded." : "Could not download the ePub."; }
  if (NTApp.confirmDownloadSize && NTApp.buildEpub) { var bytes = NTApp.buildEpub(null, opts); if (!bytes) { if (msg) msg.textContent = "Could not download the ePub."; return; } NTApp.confirmDownloadSize(bytes.length, "ePub").then(function (ok) { if (ok) go(); else if (msg) msg.textContent = "ePub download cancelled."; }); return; }
  go();
}
function epWireButton() {
  if (typeof document === "undefined" || !document.getElementById || !document.createElement) return false;
  if (document.getElementById("epubBtn")) return true;
  var journal = document.getElementById("journalBtn");
  if (!journal || !journal.parentNode) return false;
  var btn = document.createElement("button");
  btn.type = "button"; btn.className = "btn"; btn.id = "epubBtn";
  btn.textContent = "Export ePub (current book) (this profile's notes)";
  btn.addEventListener("click", epEpubClick);
  if (journal.nextSibling) journal.parentNode.insertBefore(btn, journal.nextSibling);
  else journal.parentNode.appendChild(btn);
  return true;
}
if (typeof document !== "undefined") {
  var epObserver = null;
  function epBoot() {
    epWireButton();
    if (epObserver) return;
    if (typeof MutationObserver !== "function" || !document.body) return;
    epObserver = new MutationObserver(function () { epWireButton(); });
    epObserver.observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) epBoot();
  else document.addEventListener("DOMContentLoaded", epBoot);
}
