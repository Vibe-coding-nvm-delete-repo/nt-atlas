"use strict";
/* Citation-ready export (US-060): a passage copied with its section notes, chapter
   context and named sources as clean plain text for handouts (no app markup).
   API: NTApp.buildCitation(book, ch, startV, endV, opts, dateISO) -> string, or null when
   the book/chapter/verse range is invalid or has no text. The text ends with
   ", emitted YYYY-MM-DD": dateISO (or opts.dateISO) when a valid ISO date, else today (UTC).
   opts: { notes (default true), context (default true), sources (default true), dateISO }.
   NTApp.copyCitation(...) -> Promise<boolean>; NTApp.downloadCitation(...) -> boolean.
   NTApp.stripHtml(s) -> plain text with tags removed and entities decoded once. */
window.NTApp = window.NTApp || {};
function citDecodeEntities(s) {
  var named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…" };
  return String(s).replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]*);/g, function (m, g) {
    if (g.charAt(0) === "#") {
      var code = g.charAt(1).toLowerCase() === "x" ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
      return code >= 0 && code <= 1114111 ? String.fromCodePoint(code) : m;
    }
    return Object.prototype.hasOwnProperty.call(named, g.toLowerCase()) ? named[g.toLowerCase()] : m;
  });
}
NTApp.stripHtml = function (s) {
  var t = String(s === null || s === undefined ? "" : s)
    .replace(/<(script|style)[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<[^>]*>/g, "");
  return citDecodeEntities(t)
    .split("\n").map(function (line) { return line.replace(/[ \t]+/g, " ").trim(); })
    .filter(function (line, i, arr) { return line || (i && arr[i - 1]); })
    .join("\n").trim();
};
function citBook(book) {
  if (!book) return null;
  if (NTApp.bookById && NTApp.bookById(book)) return NTApp.bookById(book);
  if (NTApp.resolveBookId) {
    var id = NTApp.resolveBookId(book);
    if (id && NTApp.bookById) return NTApp.bookById(id);
  }
  return null;
}
function citRangeOk(meta, ch, startV, endV) {
  if (!meta || !NTApp.chapterCount || NTApp.chapterCount(meta.id) < ch) return false;
  if (!Number.isInteger(ch) || !Number.isInteger(startV) || !Number.isInteger(endV)) return false;
  if (!(ch >= 1) || !(startV >= 1) || !(endV >= startV)) return false;
  return !!NTApp.verseText(meta.id, ch, startV) && !!NTApp.verseText(meta.id, ch, endV);
}
function citRefLabel(meta, ch, startV, endV) {
  var name = meta ? meta.name : "";
  return startV === endV ? name + " " + ch + ":" + startV : name + " " + ch + ":" + startV + "-" + endV;
}
function citVerseLines(bookId, ch, startV, endV) {
  var lines = [];
  for (var v = startV; v <= endV; v++) {
    var text = NTApp.verseText(bookId, ch, v);
    if (text) lines.push(v + " " + NTApp.stripHtml(text));
  }
  return lines;
}
function citNoteLines(bookId, ch, startV, endV) {
  var notes = NTApp.VERSE_NOTES || {}, lines = [];
  (NTApp.sections ? NTApp.sections(bookId, ch) : []).forEach(function (s) {
    if (s.end < startV || s.start > endV) return;
    var note = notes[bookId + "|" + ch + "|" + s.start];
    if (!note) return;
    var label = NTApp.refText(bookId, ch, s.start) + (s.end > s.start ? "-" + s.end : "") + (s.title ? " · " + s.title : "");
    var text = NTApp.stripHtml(note);
    if (text) lines.push("[" + label + "] " + text);
  });
  return lines;
}
function citContextLines(bookId, ch) {
  var lines = [];
  var rawSummary = NTApp.CH_SUM ? NTApp.CH_SUM[bookId + "|" + ch] : "";
  var summary = NTApp.stripHtml(rawSummary || "");
  if (summary) lines.push(summary);
  var bg = NTApp.bgCardsHtml ? NTApp.stripHtml(NTApp.bgCardsHtml(bookId, ch)) : "";
  bg.split("\n").forEach(function (line) { if (line && line.indexOf("First-century background") !== 0) lines.push(line); });
  return lines;
}
function citSourceLines(meta) {
  var lines = [
    "Text: Berean Standard Bible (BSB), via NT Atlas.",
    "Notes: NT Atlas verse notes (original wording, informed by the scholars below)."
  ];
  if (meta && meta.scholar) lines.push("Scholar summary for " + meta.name + ": " + NTApp.stripHtml(meta.scholar));
  ((NTApp.BIBLIO || {})[meta.id] || []).forEach(function (e) {
    lines.push("- " + NTApp.stripHtml(e.a) + ", " + NTApp.stripHtml(e.w) + (e.y ? " (" + NTApp.stripHtml(e.y) + ")" : ""));
  });
  return lines;
}
function citEmittedDate(dateISO, opts) {
  var cand = dateISO !== undefined ? dateISO : (opts ? opts.dateISO : undefined);
  if (typeof cand === "string" && /^\d{4}-\d{2}-\d{2}$/.test(cand)) {
    var p = cand.split("-"), y = Number(p[0]), m = Number(p[1]), dnum = Number(p[2]);
    var d = new Date(Date.UTC(2000, m - 1, dnum));
    d.setUTCFullYear(y);
    if (d.getUTCFullYear() === y && d.getUTCMonth() === m - 1 && d.getUTCDate() === dnum) return cand;
  }
  return new Date().toISOString().slice(0, 10);
}
NTApp.buildCitation = function (book, ch, startV, endV, opts, dateISO) {
  var o = opts || {};
  ch = Number(ch); startV = Number(startV); endV = Number(endV);
  var meta = citBook(book);
  if (!meta || !citRangeOk(meta, ch, startV, endV)) return null;
  var id = meta.id;
  var lines = [citRefLabel(meta, ch, startV, endV) + " — NT Atlas (BSB text)", "", "Berean Standard Bible (BSB)", ""];
  lines = lines.concat(citVerseLines(id, ch, startV, endV));
  if (!lines.length) return null;
  if (o.notes !== false) {
    var notes = citNoteLines(id, ch, startV, endV);
    if (notes.length) { lines.push("", "Notes", ""); notes.forEach(function (l) { lines.push(l); }); }
  }
  if (o.context !== false) {
    var ctx = citContextLines(id, ch);
    if (ctx.length) { lines.push("", "Context", ""); ctx.forEach(function (l) { lines.push(l); }); }
  }
  if (o.sources !== false) {
    var src = citSourceLines(meta);
    if (src.length) { lines.push("", "Sources", ""); src.forEach(function (l) { lines.push(l); }); }
  }
  return lines.join("\n") + ", emitted " + citEmittedDate(dateISO, o) + "\n";
};
function citFileName(meta, ch, startV, endV) {
  var slug = (meta.name || meta.id).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug + "-" + ch + "-" + startV + (endV === startV ? "" : "-" + endV) + ".txt";
}
NTApp.copyCitation = function (book, ch, startV, endV, opts) {
  var text = NTApp.buildCitation(book, ch, startV, endV, opts);
  if (!text) return Promise.resolve(false);
  if (NTApp.copyText) return NTApp.copyText(text);
  return Promise.resolve(false);
};
NTApp.downloadCitation = function (book, ch, startV, endV, opts) {
  var text = NTApp.buildCitation(book, ch, startV, endV, opts);
  var meta = citBook(book);
  if (!text || !meta) return false;
  var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = citFileName(meta, Number(ch), Number(startV), Number(endV));
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  return true;
};
