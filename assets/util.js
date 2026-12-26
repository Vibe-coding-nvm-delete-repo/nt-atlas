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
NTApp.parseRef = function (s) {
  var m = String(s).trim().match(/^([123]?\s*[A-Za-z]+)\s+(\d+):(\d+)$/);
  if (!m) return null;
  if (!NTApp.NAME_INDEX) return null;
  var id = NTApp.NAME_INDEX[m[1].replace(/\s+/g, "").toLowerCase()];
  if (!id) return null;
  return { book: id, ch: +m[2], v: +m[3] };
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
  var m = String(text).match(/([123]?\s*[A-Za-z]+)\s+(\d+)(?::(\d+))?/);
  if (!m) return NTApp.esc(text);
  var id = NTApp.NAME_INDEX ? NTApp.NAME_INDEX[m[1].replace(/\s+/g, "").toLowerCase()] : null;
  if (!id) return NTApp.esc(text);
  var target = id + "|" + m[2] + (m[3] ? "|" + m[3] : "");
  return "<button type='button' class='chip' data-open='" + target + "'>" + NTApp.esc(text) + "</button>";
};
NTApp.wireOpenChips = function (root) {
  root.querySelectorAll("[data-open]").forEach(function (b) {
    b.addEventListener("click", function () {
      var p = b.dataset.open.split("|");
      NTApp.openBook(p[0], +p[1], p[2] ? +p[2] : undefined);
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
NTApp.toast = function (msg) {
  var el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  window.clearTimeout(NTApp._toastTimer);
  NTApp._toastTimer = window.setTimeout(function () { el.classList.remove("show"); }, 2600);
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
