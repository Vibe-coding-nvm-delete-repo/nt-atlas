"use strict";
/* Shared helpers: escaping, references, NT access, toast, clipboard, sampling. */
window.NTApp = window.NTApp || {};
NTApp.esc = function (s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
};
NTApp.bookById = function (id) {
  return NTApp.BOOK_INDEX ? NTApp.BOOK_INDEX[id] : NTApp.BOOKS.find(function (b) { return b.id === id; });
};
NTApp.refText = function (bookId, ch, v) {
  var b = NTApp.bookById(bookId);
  return (b ? b.name : bookId) + " " + ch + ":" + v;
};
/* Spanish and Arabic book names, aligned to NTApp.BOOKS canonical order (27 entries each). */
NTApp.ES_NAMES = ["Mateo", "Marcos", "Lucas", "Juan", "Hechos", "Romanos", "1 Corintios", "2 Corintios", "Gálatas", "Efesios", "Filipenses", "Colosenses", "1 Tesalonicenses", "2 Tesalonicenses", "1 Timoteo", "2 Timoteo", "Tito", "Filemón", "Hebreos", "Santiago", "1 Pedro", "2 Pedro", "1 Juan", "2 Juan", "3 Juan", "Judas", "Apocalipsis"];
NTApp.AR_NAMES = ["متى", "مرقس", "لوقا", "يوحنا", "أعمال الرسل", "رومية", "كورنثوس الأولى", "كورنثوس الثانية", "غلاطية", "أفسس", "فيلبي", "كولوسي", "تسالونيكي الأولى", "تسالونيكي الثانية", "تيموثاوس الأولى", "تيموثاوس الثانية", "تيطس", "فليمون", "عبرانيين", "يعقوب", "بطرس الأولى", "بطرس الثانية", "يوحنا الأولى", "يوحنا الثانية", "يوحنا الثالثة", "يهوذا", "رؤيا يوحنا"];
var REF_EXTRA = {
  mat: "MAT", matt: "MAT", mk: "MRK", mrk: "MRK", luk: "LUK", lk: "LUK",
  jn: "JHN", jhn: "JHN", rom: "ROM", gal: "GAL", eph: "EPH", phil: "PHP", php: "PHP",
  phlm: "PHM", phm: "PHM", col: "COL", cor: "1CO", "1cor": "1CO", "2cor": "2CO",
  thes: "1TH", "1thes": "1TH", "2thes": "2TH", thess: "1TH", "1thess": "1TH", "2thess": "2TH",
  tim: "1TI", "1tim": "1TI", "2tim": "2TI", tit: "TIT", heb: "HEB", jas: "JAS",
  jud: "JUD", rev: "REV", apoc: "REV", pet: "1PE", "1pet": "1PE", "2pet": "2PE",
  "1jn": "1JN", "2jn": "2JN", "3jn": "3JN", "1jhn": "1JN", "2jhn": "2JN", "3jhn": "3JN",
  "1كورنثوس": "1CO", "2كورنثوس": "2CO", "1تسالونيكي": "1TH", "2تسالونيكي": "2TH",
  "1تيموثاوس": "1TI", "2تيموثاوس": "2TI", "1بطرس": "1PE", "2بطرس": "2PE",
  "1يوحنا": "1JN", "2يوحنا": "2JN", "3يوحنا": "3JN"
};
var REF_FAMILY = {
  john: ["1JN", "2JN", "3JN"], juan: ["1JN", "2JN", "3JN"],
  corinthians: ["1CO", "2CO"], corintios: ["1CO", "2CO"],
  thessalonians: ["1TH", "2TH"], tesalonicenses: ["1TH", "2TH"],
  timothy: ["1TI", "2TI"], timoteo: ["1TI", "2TI"],
  peter: ["1PE", "2PE"], pedro: ["1PE", "2PE"],
  "يوحنا": ["1JN", "2JN", "3JN"], "كورنثوس": ["1CO", "2CO"],
  "تسالونيكي": ["1TH", "2TH"], "تيموثاوس": ["1TI", "2TI"], "بطرس": ["1PE", "2PE"]
};
var REF_OT = { ps: 1, psalm: 1, psalms: 1, salmo: 1, salmos: 1, "مزامير": 1, "مزمور": 1 };
var REF_NUM_ONES = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19
};
var REF_NUM_TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
function normalizeDigits(s) {
  return String(s).replace(/[\u0660-\u0669\u06f0-\u06f9]/g, function (c) {
    var code = c.charCodeAt(0);
    return String(code <= 0x669 ? code - 0x660 : code - 0x6f0);
  });
}
NTApp.normalizeDigits = normalizeDigits;
function refBookKey(s) {
  var t = String(s || "").toLowerCase();
  if (t.normalize) t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return t.replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/[^a-z0-9\u0621-\u064a\u066e-\u06d3]/g, "");
}
function refLev(a, b) {
  var prev = [], cur = [], i, j;
  for (i = 0; i <= b.length; i++) prev.push(i);
  for (i = 1; i <= a.length; i++) {
    cur = [i];
    for (j = 1; j <= b.length; j++) {
      var cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost));
    }
    prev = cur;
  }
  return prev[b.length];
}
function refIsSwap(a, b) {
  if (a.length !== b.length) return false;
  for (var i = 0; i < a.length - 1; i++) {
    if (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(0, i) + a[i + 1] + a[i] + a.slice(i + 2) === b) return true;
  }
  return false;
}
function refFuzzyOk(key, cand, d) {
  if (d > 2 || key.length < 4) return false;
  if (d <= 1) return true;
  if (key.length >= 8) return true;
  return refIsSwap(key, cand);
}
function refFuzzyBookId(key) {
  if (key.length < 4) return null;
  var best = null, bestD = 3, i, j;
  var books = NTApp.BOOKS || [];
  for (i = 0; i < books.length; i++) {
    var cands = [refBookKey(books[i].name), books[i].id.toLowerCase()];
    var es = refBookKey(NTApp.ES_NAMES[i] || ""), ar = refBookKey(NTApp.AR_NAMES[i] || "");
    if (es.length >= 6) cands.push(es);
    if (ar.length >= 6) cands.push(ar);
    for (j = 0; j < cands.length; j++) {
      var d = refLev(key, cands[j]);
      if (d < bestD && refFuzzyOk(key, cands[j], d)) { bestD = d; best = books[i].id; }
    }
  }
  return best;
}
function buildRefIndex() {
  var idx = {}, books = NTApp.BOOKS || [], i, k;
  for (i = 0; i < books.length; i++) {
    idx[refBookKey(books[i].name)] = books[i].id;
    idx[books[i].id.toLowerCase()] = books[i].id;
    if (NTApp.ES_NAMES[i]) idx[refBookKey(NTApp.ES_NAMES[i])] = books[i].id;
    if (NTApp.AR_NAMES[i]) idx[refBookKey(NTApp.AR_NAMES[i])] = books[i].id;
  }
  if (NTApp.NAME_INDEX) {
    for (k in NTApp.NAME_INDEX) idx[k] = NTApp.NAME_INDEX[k];
  }
  for (k in REF_EXTRA) idx[k] = REF_EXTRA[k];
  return idx;
}
function refIndex() {
  var books = NTApp.BOOKS || null;
  if (!NTApp._refIdx || NTApp._refIdxFor !== books) {
    NTApp._refIdx = buildRefIndex();
    NTApp._refIdxFor = books;
  }
  return NTApp._refIdx;
}
function refNumberedId(key) {
  var m = key.match(/^([123])(.+)$/);
  if (!m) return null;
  var fam = REF_FAMILY[m[2]];
  if (!fam) return null;
  return fam[+m[1] - 1] || null;
}
function resolveBookId(raw) {
  var key = refBookKey(raw);
  if (!key) return null;
  var idx = refIndex();
  if (idx[key]) return idx[key];
  var nid = refNumberedId(key);
  if (nid) return nid;
  var fam = REF_FAMILY[key];
  if (fam) return fam[0];
  return refFuzzyBookId(key);
}
function refIsOtBook(raw) {
  return REF_OT[refBookKey(raw)] === 1;
}
var REF_AMBIG = {
  cor: ["1CO", "2CO"], thes: ["1TH", "2TH"], thess: ["1TH", "2TH"],
  tim: ["1TI", "2TI"], pet: ["1PE", "2PE"], phil: ["PHP", "PHM"]
};
function refAmbiguous(raw) {
  var key = refBookKey(raw);
  if (REF_AMBIG[key]) return REF_AMBIG[key];
  if (REF_FAMILY[key] && !refIndex()[key]) return REF_FAMILY[key];
  return null;
}
NTApp.refAmbiguous = refAmbiguous;
function refHasWord(map, tok) {
  return Object.prototype.hasOwnProperty.call(map, tok);
}
function refSmallOne(tok) {
  return refHasWord(REF_NUM_ONES, tok) && REF_NUM_ONES[tok] >= 1 && REF_NUM_ONES[tok] <= 9;
}
function refIsNumToken(tok) {
  return /^\d+$/.test(tok) || refHasWord(REF_NUM_ONES, tok) || refHasWord(REF_NUM_TENS, tok) || tok === "hundred";
}
function parseSpokenAt(tokens, i) {
  var t = tokens[i];
  if (t === undefined) return null;
  if (refHasWord(REF_NUM_TENS, t)) {
    var tv = REF_NUM_TENS[t];
    i++;
    if (refSmallOne(tokens[i])) { tv += REF_NUM_ONES[tokens[i]]; i++; }
    return { v: tv, n: i };
  }
  if (!refHasWord(REF_NUM_ONES, t)) return null;
  var one = REF_NUM_ONES[t];
  i++;
  if (tokens[i] !== "hundred" || !one) return { v: one, n: i };
  i++;
  if (tokens[i] === "and") i++;
  var rest = parseSpokenAt(tokens, i);
  var hv = one * 100;
  if (rest) { hv += rest.v; i = rest.n; }
  return { v: hv, n: i };
}
function collectSpokenNumbers(tokens) {
  var nums = [], i = 0;
  while (i < tokens.length) {
    if (tokens[i] === "and") { i++; continue; }
    if (/^\d+$/.test(tokens[i])) { nums.push(+tokens[i]); i++; continue; }
    var p = parseSpokenAt(tokens, i);
    if (!p) return null;
    nums.push(p.v);
    i = p.n;
  }
  return nums;
}
function parseSpokenRef(s) {
  var tokens = String(s).toLowerCase().split(/\s+/).filter(Boolean);
  var start = /^[123]$/.test(tokens[0] || "") ? 1 : 0;
  var at = -1, i;
  for (i = start; i < tokens.length; i++) {
    if (refIsNumToken(tokens[i])) { at = i; break; }
  }
  if (at < 0) return null;
  var nums = collectSpokenNumbers(tokens.slice(at));
  if (!nums || nums.length < 1 || nums.length > 2) return null;
  var out = { bookRaw: tokens.slice(0, at).join(" "), ch: nums[0] };
  if (nums.length === 2) out.v = nums[1];
  return out;
}
function parseDigitRef(s) {
  var m = String(s).match(/^(.+?)\s+(\d+)\s*[:.]\s*(\d+)$/);
  if (m) return { bookRaw: m[1], ch: +m[2], v: +m[3] };
  m = String(s).match(/^(.+?)\s+(\d+)\s+(\d+)$/);
  if (m) return { bookRaw: m[1], ch: +m[2], v: +m[3] };
  m = String(s).match(/^(.+?)\s+(\d+)$/);
  if (m) return { bookRaw: m[1], ch: +m[2] };
  return null;
}
/* Resolves a reference in English, Spanish, or Arabic; with abbreviations, small typos, or spoken numbers.
   Returns {book, ch, v?}, {ot:true, book:null, ch, v} for Old Testament books (Psalms), or null. */
NTApp.resolveRef = function (s) {
  if (s === null || s === undefined) return null;
  var t = normalizeDigits(String(s)).trim().replace(/\s+/g, " ").replace(/[：﹕]/g, ":").replace(/[!?;]+$/, "");
  var p = parseDigitRef(t) || parseSpokenRef(t);
  if (!p) return null;
  if (refIsOtBook(p.bookRaw)) return { ot: true, book: null, ch: p.ch, v: p.v === undefined ? null : p.v };
  var amb = refAmbiguous(p.bookRaw);
  if (amb) return { ambiguous: amb, book: null, ch: p.ch, v: p.v === undefined ? null : p.v };
  var id = resolveBookId(p.bookRaw);
  if (!id) return null;
  var out = { book: id, ch: p.ch };
  if (p.v !== undefined) out.v = p.v;
  return out;
};
NTApp.resolveBookId = resolveBookId;
NTApp.parseRef = function (s) {
  var r = NTApp.resolveRef(s);
  if (!r || r.ot || !r.book || !r.v) return null;
  return { book: r.book, ch: r.ch, v: r.v };
};
NTApp.verses = function (bookId, ch) {
  var b = NTApp.NT[bookId];
  if (!b) return {};
  return b.chapters[String(ch)] || {};
};
NTApp.verseText = function (bookId, ch, v) {
  return NTApp.verses(bookId, ch)[String(v)] || "";
};
NTApp.chapterCount = function (bookId) {
  var b = NTApp.NT[bookId];
  return b ? Object.keys(b.chapters).length : 0;
};
NTApp._vcountCache = {};
NTApp.vcount = function (bookId) {
  if (NTApp._vcountCache[bookId] !== undefined) return NTApp._vcountCache[bookId];
  var b = NTApp.NT[bookId];
  var n = 0;
  if (b) Object.values(b.chapters).forEach(function (c) { n += Object.keys(c).length; });
  NTApp._vcountCache[bookId] = n;
  return n;
};
/* Shared reference chip: first book/ch(/verse) in text becomes a button opening that passage (verse-anchored when present). */
NTApp.refChip = function (text) {
  var whole = NTApp.resolveRef(text);
  if (whole && whole.ambiguous) return NTApp.esc(text);
  if (whole && !whole.ot) {
    var target0 = whole.book + "|" + whole.ch + (whole.v ? "|" + whole.v : "");
    return "<button type='button' class='chip' data-open='" + target0 + "'>" + NTApp.esc(text) + "</button>";
  }
  var m = String(NTApp.normalizeDigits(text)).match(/([123]?\s*[\p{L}]+)\s+(\d+)(?::(\d+))?/u);
  if (!m) return NTApp.esc(text);
  var id = resolveBookId(m[1]);
  if (!id) return NTApp.esc(text);
  var target = id + "|" + m[2] + (m[3] ? "|" + m[3] : "");
  return "<button type='button' class='chip' data-open='" + target + "'>" + NTApp.esc(text) + "</button>";
};
NTApp.wireOpenChips = function (root) {
  root.querySelectorAll("[data-open]").forEach(function (b) {
    if (b.dataset.chipWired) return; b.dataset.chipWired = "1";
    b.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      var p = b.dataset.open.split("|");
      NTApp.openBook(p[0], +p[1], p[2] ? +p[2] : undefined); var fv = p[2] ? document.querySelector("#view-read .v[data-v='" + p[2] + "']") : document.querySelector("#view-read .v"); if (fv) fv.focus();
    });
  });
};
NTApp.headings = function (bookId, ch) {
  var b = NTApp.NT[bookId];
  if (!b || !b.headings) return [];
  return b.headings[String(ch)] || [];
};
NTApp.paras = function (bookId, ch) {
  var b = NTApp.NT[bookId];
  if (!b || !b.paras) return [];
  return b.paras[String(ch)] || [];
};
NTApp.chapSummary = function (bookId, ch) {
  if (!NTApp.CH_SUM) return "";
  return NTApp.CH_SUM[NTApp.chKey(bookId, ch)] || "";
};
/* Sections of a chapter: [{title,start,end,minutes}] from anchored headings. */
NTApp.sections = function (bookId, ch) {
  var vs = NTApp.verses(bookId, ch);
  var vnums = Object.keys(vs).map(Number).sort(function (a, b) { return a - b; });
  if (!vnums.length) return [];
  var heads = NTApp.headings(bookId, ch).filter(function (h) { return vs[String(h.v)]; });
  var starts = heads.length ? heads : [{ v: vnums[0], t: "" }];
  return starts.map(function (h, i) {
    var end = i + 1 < starts.length ? starts[i + 1].v - 1 : vnums[vnums.length - 1];
    var words = 0;
    for (var v = h.v; v <= end; v++) words += (vs[String(v)] || "").split(/\s+/).filter(Boolean).length;
    return { title: h.t, start: h.v, end: end, minutes: Math.max(1, Math.round(words / 130)) };
  });
};
NTApp.chapterWords = function (bookId, ch) {
  var vs = NTApp.verses(bookId, ch);
  var n = 0;
  Object.values(vs).forEach(function (t) { n += t.split(/\s+/).filter(Boolean).length; });
  return n;
};
NTApp.readingMinutes = function (bookId, ch) {
  return Math.max(1, Math.round(NTApp.chapterWords(bookId, ch) / 130));
};
/* US-054: toast(msg, opts) stays backward-compatible for existing 1-arg callers.
   opts.undo (fn) renders an Undo button; opts.undoLabel overrides its label;
   opts.duration (ms) overrides the auto-dismiss (default 2600, or 8000 with undo).
   Single-toast element: a new toast replaces the old one and drops its undo.
   The timer pauses while the toast is hovered/focused and resumes after. */
function toastArm() {
  var st = NTApp._toastState; if (!st) return;
  window.clearTimeout(NTApp._toastTimer); st.start = Date.now();
  NTApp._toastTimer = window.setTimeout(function () { var e = document.getElementById("toast"); if (e) e.classList.remove("show"); }, Math.max(st.left, 0));
}
function toastPause() {
  var st = NTApp._toastState; if (!st) return;
  st.left = Math.max(0, st.left - (Date.now() - st.start)); st.start = Date.now(); window.clearTimeout(NTApp._toastTimer);
}
NTApp.toast = function (msg, opts) {
  var el = document.getElementById("toast");
  if (!el) return;
  opts = opts || {};
  var undoFn = typeof opts.undo === "function" ? opts.undo : null;
  el.textContent = msg;
  el.style.pointerEvents = undoFn ? "auto" : "";
  if (undoFn) {
    var btn = document.createElement("button"), label = opts.undoLabel || "Undo";
    btn.type = "button"; btn.textContent = label; btn.setAttribute("aria-label", label);
    btn.style.cssText = "margin-left:12px;padding:6px 14px;min-height:44px;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer";
    btn.addEventListener("click", function () {
      window.clearTimeout(NTApp._toastTimer); el.classList.remove("show"); undoFn(); NTApp.toast(opts.doneLabel || "Undone");
    });
    el.appendChild(btn);
  }
  if (!NTApp._toastWired) {
    NTApp._toastWired = true;
    el.addEventListener("mouseenter", toastPause); el.addEventListener("focusin", toastPause);
    el.addEventListener("mouseleave", toastArm); el.addEventListener("focusout", toastArm);
  }
  el.classList.add("show");
  NTApp._toastState = { left: opts.duration > 0 ? opts.duration : (undoFn ? 8000 : 2600), start: Date.now() };
  toastArm();
};
NTApp.copyText = function (text) {
  function fallback() {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(function () { return true; }, fallback);
  }
  return Promise.resolve(fallback());
};
/* Fisher-Yates on a copy, then take n. Always returns n distinct items (or fewer if input is smaller). */
NTApp.sample = function (arr, n) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a.slice(0, n);
};
NTApp.normWords = function (s) {
  return String(s).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
};
