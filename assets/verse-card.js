"use strict";
/* Shareable card images (US-129 verse card, US-130 progress card):
   1200x630 PNGs rendered fully in-browser from a generated SVG string —
   no network, no external images or fonts, no screenshots of the page.
   API: NTApp.verseCardSvg(ref, opts?) -> SVG string (1200x630)
        NTApp.downloadVerseCard(ref, opts?) -> Promise<boolean>
        NTApp.progressCardSvg(opts?) -> SVG string (1200x630)
        NTApp.downloadProgressCard(opts?) -> Promise<boolean>
   ref is a "Book C:V" string or { book, ch, v }. Verse text comes from
   NTApp.verseText (opts.text overrides it, for headless probes).
   Downloads resolve true only after the PNG <a download> click fires;
   they toast ("Card image downloaded" / a failure reason) and resolve
   false when the verse is missing or canvas/blob is unavailable.
   Filenames: nt-atlas-<book>-<ch>-<v>.png, nt-atlas-progress.png.
   Theme: colors are resolved to solid hex at generation time (an SVG
   loaded as an <img> cannot use page CSS variables). Precedence:
   explicit opts colors (opts.paper|bg, card, ink, muted, line, accent,
   accentSoft) > opts.theme ("light"|"dark"|"sepia"|"contrast",
   palettes copied from style.css) > computed --paper/--card/--ink/
   ... on the root element > S.ui.theme > light palette.
   opts.credit: string appended after the wordmark (default "BSB",
   false omits it).
   Progress card (US-130, opt-in only — nothing is shared until the user
   taps download): shows overall % complete, chapters read, and day
   streak by default; mastered count only when explicitly enabled.
   opts.show ({percent, chapters, streak, mastered}) turns a field off
   by setting it false (mastered needs true). Only S.read / S.visited /
   S.activityDays / card rep counts are read — never notes, journal,
   chapter notes, or prayers, so the card holds zero journal text.
   opts may inject { percent, chapters, total, streak, mastered }.
   Parent wiring: verse actions add e.g.
     NTApp.downloadVerseCard(ref) on a "Card image" button, and the
   progress view adds NTApp.downloadProgressCard({ show: {...} }) on a
   button fed by the user's field checkboxes. */
var VC_ROOT = (typeof window !== "undefined" ? window : globalThis);
VC_ROOT.NTApp = VC_ROOT.NTApp || {};
var NTApp = VC_ROOT.NTApp;
var VC_W = 1200, VC_H = 630, VC_CX = 600;
var VC_FONT_SERIF = "Georgia, 'Times New Roman', Times, serif";
var VC_FONT_SANS = "-apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
var VC_COLOR_KEYS = ["paper", "card", "ink", "muted", "line", "accent", "accentSoft"];
var VC_THEMES = {
  light:    { paper: "#f5f5f7", card: "#ffffff", ink: "#161617", muted: "#5c5c62", line: "#e6e6ea", accent: "#0066cc", accentSoft: "#e8f0fe" },
  dark:     { paper: "#111113", card: "#1c1c1e", ink: "#f5f5f7", muted: "#a1a1a6", line: "#2c2c30", accent: "#2997ff", accentSoft: "#1a324d" },
  sepia:    { paper: "#f4ecd8", card: "#fbf5e6", ink: "#3b2f2f", muted: "#63503f", line: "#d3bf94", accent: "#8a4b12", accentSoft: "#e8d9b0" },
  contrast: { paper: "#ffffff", card: "#ffffff", ink: "#000000", muted: "#1a1a1a", line: "#404040", accent: "#00449e", accentSoft: "#d6e4f5" }
};
function vcEsc(s) {
  return String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function vcIsObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
function vcNum(x) { return (typeof x === "number" && isFinite(x)) ? x : null; }
function vcCopyPal(src) {
  var out = {};
  VC_COLOR_KEYS.forEach(function (k) { out[k] = src[k]; });
  return out;
}
function vcVar(style, name) {
  try { return String(style.getPropertyValue(name) || "").trim(); } catch (e) { return ""; }
}
function vcRootStyle() {
  if (typeof document === "undefined" || !document.documentElement) return null;
  if (typeof getComputedStyle !== "function" && typeof VC_ROOT.getComputedStyle !== "function") return null;
  try { return (VC_ROOT.getComputedStyle || getComputedStyle)(document.documentElement); }
  catch (e) { return null; }
}
function vcPaletteFromStyle(style) {
  var paper = vcVar(style, "--paper");
  if (!paper) return null;
  return {
    paper: paper,
    card: vcVar(style, "--card") || paper,
    ink: vcVar(style, "--ink") || "#161617",
    muted: vcVar(style, "--muted") || "#5c5c62",
    line: vcVar(style, "--line") || "#e6e6ea",
    accent: vcVar(style, "--accent") || "#0066cc",
    accentSoft: vcVar(style, "--accent-soft") || "#e8f0fe"
  };
}
function vcComputedPalette() {
  var style = vcRootStyle();
  if (!style) return null;
  return vcPaletteFromStyle(style);
}
function vcStoredTheme() {
  var t = NTApp.S && NTApp.S.ui ? NTApp.S.ui.theme : null;
  return (typeof t === "string" && VC_THEMES[t]) ? t : null;
}
function vcBasePalette(opts) {
  if (opts && typeof opts.theme === "string" && VC_THEMES[opts.theme]) return vcCopyPal(VC_THEMES[opts.theme]);
  var computed = vcComputedPalette();
  if (computed) return computed;
  var stored = vcStoredTheme();
  if (stored) return vcCopyPal(VC_THEMES[stored]);
  return vcCopyPal(VC_THEMES.light);
}
function vcPalette(opts) {
  var pal = vcBasePalette(opts);
  if (!vcIsObj(opts)) return pal;
  if (typeof opts.bg === "string" && opts.bg) pal.paper = opts.bg;
  VC_COLOR_KEYS.forEach(function (k) {
    if (typeof opts[k] === "string" && opts[k]) pal[k] = opts[k];
  });
  return pal;
}
function vcFrame(pal, title) {
  return '<svg xmlns="http' + '://www.w3.org/2000/svg" width="' + VC_W + '" height="' + VC_H +
    '" viewBox="0 0 ' + VC_W + " " + VC_H + '" role="img">' +
    "<title>" + vcEsc(title) + "</title>" +
    '<rect x="0" y="0" width="' + VC_W + '" height="' + VC_H + '" fill="' + vcEsc(pal.paper) + '"/>' +
    '<rect x="40" y="40" width="1120" height="550" rx="28" fill="' + vcEsc(pal.card) +
    '" stroke="' + vcEsc(pal.line) + '" stroke-width="2"/>' +
    '<rect x="560" y="92" width="80" height="6" rx="3" fill="' + vcEsc(pal.accent) + '"/>';
}
function vcFooter(pal, opts) {
  var credit = vcIsObj(opts) && opts.credit === false ? "" :
    (vcIsObj(opts) && typeof opts.credit === "string" ? opts.credit : "BSB");
  var text = "NT Atlas" + (credit ? " \u00b7 " + credit : "");
  return '<text x="' + VC_CX + '" y="552" text-anchor="middle" font-family="' + VC_FONT_SANS +
    '" font-size="20" fill="' + vcEsc(pal.muted) + '">' + vcEsc(text) + "</text>";
}
function vcMinimalSvg() {
  var pal = vcCopyPal(VC_THEMES.light);
  return vcFrame(pal, "NT Atlas") + vcFooter(pal, null) + "</svg>";
}
function vcParseRefString(s) {
  if (typeof NTApp.parseRef === "function") {
    try {
      var p = NTApp.parseRef(s);
      if (p) return { book: p.book, ch: p.ch, v: p.v };
    } catch (e) { /* fall through to the simple "Book C:V" match */ }
  }
  var m = String(s || "").match(/^(.+?)\s+(\d+):(\d+)$/);
  if (!m || !Array.isArray(NTApp.BOOKS)) return null;
  var wanted = m[1].toLowerCase();
  for (var i = 0; i < NTApp.BOOKS.length; i++) {
    var b = NTApp.BOOKS[i];
    if ((b.name && b.name.toLowerCase() === wanted) || b.id === m[1]) {
      return { book: b.id, ch: +m[2], v: +m[3] };
    }
  }
  return null;
}
function vcNormRef(ref) {
  if (typeof ref === "string") return vcParseRefString(ref);
  if (vcIsObj(ref) && typeof ref.book === "string" && ref.book &&
      Number.isInteger(ref.ch) && Number.isInteger(ref.v) && ref.ch >= 1 && ref.v >= 1) {
    return vcParseRefString(String(ref.book) + " " + ref.ch + ":" + ref.v) || { book: ref.book, ch: ref.ch, v: ref.v };
  }
  return null;
}
function vcBookName(book) {
  if (typeof NTApp.bookById === "function") {
    try {
      var b = NTApp.bookById(book);
      if (b && b.name) return b.name;
    } catch (e) { /* fall through */ }
  }
  if (Array.isArray(NTApp.BOOKS)) {
    for (var i = 0; i < NTApp.BOOKS.length; i++) {
      if (NTApp.BOOKS[i].id === book) return NTApp.BOOKS[i].name || book;
    }
  }
  return book;
}
function vcRefLabel(p, raw) {
  if (p && typeof NTApp.refText === "function") {
    try { return NTApp.refText(p.book, p.ch, p.v); } catch (e) { /* fall through */ }
  }
  if (p) return vcBookName(p.book) + " " + p.ch + ":" + p.v;
  return typeof raw === "string" ? raw : "";
}
function vcVerseText(p, opts) {
  if (vcIsObj(opts) && typeof opts.text === "string" && opts.text) return opts.text;
  if (!p) return "";
  if (typeof NTApp.verseText === "function") {
    try { return String(NTApp.verseText(p.book, p.ch, p.v) || ""); } catch (e) { return ""; }
  }
  if (typeof NTApp.verses === "function") {
    try { return String((NTApp.verses(p.book, p.ch) || {})[String(p.v)] || ""); }
    catch (e) { return ""; }
  }
  return "";
}
/* Greedy word wrap by estimated character width (0.5em per char): at the
   default 30px size a line holds ~46 chars (46 * 0.5 * 30 = 690px of the
   1020px text measure, leaving serif breathing room). Words longer than
   a line are hard-split. Whitespace is collapsed first. */
function vcSplitWord(word, maxChars) {
  var chunks = [], rest = word;
  while (rest.length > maxChars) { chunks.push(rest.slice(0, maxChars)); rest = rest.slice(maxChars); }
  chunks.push(rest);
  return chunks;
}
function vcWrap(text, maxChars) {
  var words = String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  var lines = [], cur = "";
  words.forEach(function (w) {
    vcSplitWord(w, maxChars).forEach(function (part, idx) {
      if (idx > 0) { lines.push(cur); cur = part; return; }
      var cand = cur ? cur + " " + part : part;
      if (cand.length <= maxChars) cur = cand;
      else { if (cur) lines.push(cur); cur = part; }
    });
  });
  if (cur) lines.push(cur);
  return lines;
}
function vcCapLines(lines, maxLines) {
  if (lines.length <= maxLines) return lines;
  var out = lines.slice(0, maxLines);
  out[maxLines - 1] = out[maxLines - 1].replace(/\s*[\w.…]*$/, "") + "\u2026";
  return out;
}
/* Largest size (30px down to 22px) whose wrap fits 7 lines; falls back to
   22px capped at 8 lines so even the longest verse stays on the card. */
function vcFit(text) {
  var sizes = [30, 28, 26, 24, 22], fit = null;
  sizes.forEach(function (size) {
    if (fit) return;
    var maxChars = Math.max(20, Math.round(46 * 30 / size));
    var lines = vcWrap(text, maxChars);
    if (lines.length <= 7) fit = { size: size, lines: lines };
  });
  if (fit) return fit;
  return { size: 22, lines: vcCapLines(vcWrap(text, Math.round(46 * 30 / 22)), 8) };
}
function vcVerseSvg(ref, opts) {
  var p = vcNormRef(ref);
  var label = vcRefLabel(p, ref);
  var pal = vcPalette(opts);
  var fit = vcFit(vcVerseText(p, opts));
  var lh = Math.round(fit.size * 1.45);
  var blockH = fit.lines.length * lh;
  var y0 = Math.round(306 - blockH / 2 + fit.size * 0.4);
  var tspans = fit.lines.map(function (line, i) {
    return '<tspan x="' + VC_CX + '" dy="' + (i === 0 ? 0 : lh) + '">' + vcEsc(line) + "</tspan>";
  }).join("");
  var verse = fit.lines.length ?
    '<text x="' + VC_CX + '" y="' + y0 + '" text-anchor="middle" font-family="' + VC_FONT_SERIF +
    '" font-size="' + fit.size + '" fill="' + vcEsc(pal.ink) + '">' + tspans + "</text>" : "";
  var refY = Math.min(504, y0 + blockH + 30);
  var refLine = label ?
    '<text x="' + VC_CX + '" y="' + refY + '" text-anchor="middle" font-family="' + VC_FONT_SANS +
    '" font-size="30" font-weight="600" fill="' + vcEsc(pal.accent) + '">' + vcEsc(label) + "</text>" : "";
  return vcFrame(pal, label || "NT Atlas verse card") + verse + refLine + vcFooter(pal, opts) + "</svg>";
}
NTApp.verseCardSvg = function (ref, opts) {
  try { return vcVerseSvg(ref, opts); } catch (e) { return vcMinimalSvg(); }
};
function vcStore() { return vcIsObj(NTApp.S) ? NTApp.S : {}; }
function vcTotalChapters(ov) {
  var injected = vcNum(ov.total);
  if (injected !== null && injected > 0) return Math.round(injected);
  var ids = (Array.isArray(NTApp.NT_ORDER) && NTApp.NT_ORDER.length) ? NTApp.NT_ORDER :
    (Array.isArray(NTApp.BOOKS) ? NTApp.BOOKS.map(function (b) { return b.id; }) : []);
  var total = 0;
  if (typeof NTApp.chapterCount === "function") {
    ids.forEach(function (id) {
      try { total += NTApp.chapterCount(id) || 0; } catch (e) { /* skip book */ }
    });
  }
  return total > 0 ? total : 260;
}
function vcChaptersRead(ov) {
  var injected = vcNum(ov.chapters);
  if (injected !== null && injected >= 0) return Math.round(injected);
  if (typeof NTApp.completedCount === "function") {
    try {
      var n = vcNum(NTApp.completedCount());
      if (n !== null && n >= 0) return Math.round(n);
    } catch (e) { /* fall through to the S.read count */ }
  }
  var read = vcStore().read;
  return vcIsObj(read) ? Object.keys(read).filter(function (k) { return !!read[k]; }).length : 0;
}
function vcLocalDay(ts) {
  if (typeof NTApp.localDay === "function") {
    try { return NTApp.localDay(ts); } catch (e) { /* fall through */ }
  }
  var d = new Date(ts), p = function (n) { return n < 10 ? "0" + n : String(n); };
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function vcStreakFromDays() {
  var set = {};
  (Array.isArray(vcStore().activityDays) ? vcStore().activityDays : []).forEach(function (d) {
    if (typeof d === "string") set[d] = true;
  });
  var read = vcStore().read;
  if (vcIsObj(read)) Object.keys(read).forEach(function (k) {
    if (typeof read[k] === "number" && isFinite(read[k]) && read[k] > 0) set[vcLocalDay(read[k])] = true;
  });
  var cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (!set[vcLocalDay(cursor.getTime())]) cursor.setDate(cursor.getDate() - 1);
  var streak = 0;
  while (set[vcLocalDay(cursor.getTime())] && streak < 800) {
    streak++; cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
function vcStreakDays(ov) {
  var injected = vcNum(ov.streak);
  if (injected !== null && injected >= 0) return Math.round(injected);
  if (typeof NTApp.streakDays === "function") {
    try {
      var n = vcNum(NTApp.streakDays());
      if (n !== null && n >= 0) return Math.round(n);
    } catch (e) { /* fall through */ }
  }
  return vcStreakFromDays();
}
function vcMasteredCount(ov) {
  var injected = vcNum(ov.mastered);
  if (injected !== null && injected >= 0) return Math.round(injected);
  var cards = vcStore().cards;
  if (!vcIsObj(cards)) return 0;
  return Object.keys(cards).filter(function (k) {
    return vcIsObj(cards[k]) && (cards[k].rep || 0) >= 3;
  }).length;
}
function vcProgressStats(opts) {
  var ov = vcIsObj(opts) && vcIsObj(opts.stats) ? opts.stats : (vcIsObj(opts) ? opts : {});
  var showRaw = vcIsObj(opts) && vcIsObj(opts.show) ? opts.show : (vcIsObj(opts) && vcIsObj(opts.fields) ? opts.fields : {});
  var total = vcTotalChapters(ov);
  var chapters = Math.max(0, Math.min(total, vcChaptersRead(ov)));
  var pctInj = vcNum(ov.percent);
  var percent = pctInj !== null ? Math.max(0, Math.min(100, Math.round(pctInj))) :
    (total > 0 ? Math.round(chapters / total * 100) : 0);
  return {
    percent: percent, chapters: chapters, total: total,
    streak: vcStreakDays(ov), mastered: vcMasteredCount(ov),
    show: {
      percent: showRaw.percent !== false, chapters: showRaw.chapters !== false,
      streak: showRaw.streak !== false, mastered: showRaw.mastered === true
    }
  };
}
function vcStatItems(stats) {
  var items = [];
  if (stats.show.percent) items.push({ value: stats.percent + "%", label: "complete" });
  if (stats.show.chapters) items.push({ value: String(stats.chapters), label: "of " + stats.total + " chapters reached" });
  if (stats.show.streak) items.push({ value: String(stats.streak), label: "day streak" });
  if (stats.show.mastered) items.push({ value: String(stats.mastered), label: "mastered verses" });
  return items;
}
function vcStatsSvg(pal, opts) {
  var stats = vcProgressStats(opts);
  var items = vcStatItems(stats);
  var cols = "";
  if (items.length) {
    var span = Math.min(1000, items.length * 300), step = span / items.length;
    items.forEach(function (it, i) {
      var cx = Math.round(VC_CX - span / 2 + step * i + step / 2);
      cols += '<text x="' + cx + '" y="300" text-anchor="middle" font-family="' + VC_FONT_SANS +
        '" font-size="84" font-weight="700" fill="' + vcEsc(pal.accent) + '">' + vcEsc(it.value) + "</text>" +
        '<text x="' + cx + '" y="344" text-anchor="middle" font-family="' + VC_FONT_SANS +
        '" font-size="24" fill="' + vcEsc(pal.muted) + '">' + vcEsc(it.label) + "</text>";
    });
  }
  var bar = "";
  if (stats.show.percent) {
    var fillW = Math.round(800 * stats.percent / 100);
    bar = '<rect x="200" y="392" width="800" height="18" rx="9" fill="' + vcEsc(pal.accentSoft) + '"/>' +
      (fillW > 0 ? '<rect x="200" y="392" width="' + fillW + '" height="18" rx="9" fill="' + vcEsc(pal.accent) + '"/>' : "");
  }
  var title = '<text x="' + VC_CX + '" y="182" text-anchor="middle" font-family="' + VC_FONT_SANS +
    '" font-size="36" font-weight="600" fill="' + vcEsc(pal.ink) + '">NT Atlas \u2014 Reading Progress</text>';
  var empty = items.length ? "" :
    '<text x="' + VC_CX + '" y="300" text-anchor="middle" font-family="' + VC_FONT_SANS +
    '" font-size="26" fill="' + vcEsc(pal.muted) + '">No fields selected</text>';
  return vcFrame(pal, "NT Atlas reading progress") + title + cols + empty + bar + vcFooter(pal, opts) + "</svg>";
}
NTApp.progressCardSvg = function (opts) {
  try { return vcStatsSvg(vcPalette(opts), opts); } catch (e) { return vcMinimalSvg(); }
};
function vcToast(msg) {
  if (typeof NTApp.toast !== "function") return;
  try { NTApp.toast(msg); } catch (e) { /* toast is best-effort */ }
}
function vcLater(fn, ms) {
  if (typeof VC_ROOT.setTimeout === "function") VC_ROOT.setTimeout(fn, ms);
  else if (typeof setTimeout === "function") setTimeout(fn, ms);
}
function vcSlug(label) {
  var slug = String(label || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug || "verse";
}
function vcEnvOk() {
  return typeof document !== "undefined" && typeof Blob !== "undefined" &&
    typeof URL !== "undefined" && typeof Image !== "undefined";
}
function vcSavePng(blob, filename, okMsg, resolve) {
  if (!blob) { vcToast("Couldn't create the card image."); resolve(false); return; }
  var url = null;
  try {
    url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    vcLater(function () { try { URL.revokeObjectURL(url); } catch (e) { /* already gone */ } }, 4000);
  } catch (e) {
    if (url) { try { URL.revokeObjectURL(url); } catch (e2) { /* already gone */ } }
    vcToast("Couldn't download the card image.");
    resolve(false);
    return;
  }
  vcToast(okMsg);
  resolve(true);
}
function vcDrawSvg(img, svgUrl, filename, okMsg, resolve) {
  var canvas;
  try {
    canvas = document.createElement("canvas");
    canvas.width = VC_W;
    canvas.height = VC_H;
    canvas.getContext("2d").drawImage(img, 0, 0, VC_W, VC_H);
  } catch (e) {
    try { URL.revokeObjectURL(svgUrl); } catch (e2) { /* already gone */ }
    vcToast("Couldn't create the card image.");
    resolve(false);
    return;
  }
  try { URL.revokeObjectURL(svgUrl); } catch (e) { /* already gone */ }
  if (typeof canvas.toBlob !== "function") {
    vcToast("Couldn't create the card image.");
    resolve(false);
    return;
  }
  canvas.toBlob(function (blob) { vcSavePng(blob, filename, okMsg, resolve); }, "image/png");
}
/* SVG string -> blob URL -> Image -> canvas -> PNG blob -> download.
   The SVG carries no external references, so drawing it cannot taint
   the canvas; the PNG export is safe. */
function vcDownloadSvg(svg, filename, okMsg) {
  return new Promise(function (resolve) {
    if (!vcEnvOk()) { vcToast("Card images aren't available in this browser."); resolve(false); return; }
    var svgUrl = null;
    try {
      svgUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
      var img = new Image();
      img.onload = function () { vcDrawSvg(img, svgUrl, filename, okMsg, resolve); };
      img.onerror = function () {
        try { URL.revokeObjectURL(svgUrl); } catch (e) { /* already gone */ }
        vcToast("Couldn't create the card image.");
        resolve(false);
      };
      img.src = svgUrl;
    } catch (e) {
      if (svgUrl) { try { URL.revokeObjectURL(svgUrl); } catch (e2) { /* already gone */ } }
      vcToast("Couldn't create the card image.");
      resolve(false);
    }
  });
}
NTApp.downloadVerseCard = function (ref, opts) {
  var p = vcNormRef(ref);
  var hasText = vcIsObj(opts) && typeof opts.text === "string" && !!opts.text;
  if (!p && !hasText) {
    vcToast("Couldn't find that verse to export.");
    return Promise.resolve(false);
  }
  if (p && !vcVerseText(p, opts)) {
    vcToast("Couldn't find that verse to export.");
    return Promise.resolve(false);
  }
  var label = vcRefLabel(p, ref);
  return vcDownloadSvg(NTApp.verseCardSvg(ref, opts),
    "nt-atlas-" + vcSlug(label) + ".png", "Card image downloaded");
};
NTApp.downloadProgressCard = function (opts) {
  return vcDownloadSvg(NTApp.progressCardSvg(opts),
    "nt-atlas-progress.png", "Progress card downloaded");
};
/* Data-card buttons (US-129/US-130): delegated so views-missing stays untouched. */
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("click", function (e) {
  var t = e.target && e.target.closest ? e.target.closest("#verseCardBtn, #progressCardBtn") : null;
  if (!t) return;
  if (t.id === "progressCardBtn") { NTApp.downloadProgressCard(); return; }
  var b = document.getElementById("citBook"), c = document.getElementById("citCh"), s = document.getElementById("citStart");
  NTApp.downloadVerseCard({ book: b ? b.value : "JHN", ch: c ? +c.value : 3, v: s ? +s.value : 16 });
});


