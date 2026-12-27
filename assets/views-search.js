"use strict";
/* Search view: full-text substring search with group filter; also accepts a reference like "John 3" or "Romans 8:28". */
window.NTApp = window.NTApp || {};
var FILTERS = ["All", "Gospels", "History", "Paul's letters", "General letters", "Prophecy"];
function filterChipsHtml() {
  return "<div class='pills' id='filterChips'>" + FILTERS.map(function (f) {
    return "<button type='button' class='chip' data-filter='" + NTApp.esc(f) + "' aria-pressed='" +
      (NTApp.state.searchFilter === f) + "'>" + NTApp.esc(f) + "</button>";
  }).join("") + "</div>";
}
var DERIV_SUFFIXES = ["ingly", "edly", "ious", "ness", "ment", "ance", "ence", "ism", "ist", "dom", "est", "er", "ly"];
var INFL_SUFFIXES = [["ing", 3], ["ed", 3], ["ize", 3], ["er", 4], ["es", 4], ["s", 3], ["e", 3]];
var SEARCH_SYNONYMS = {
  faith: ["believ", "trust"], believ: ["faith", "trust"], trust: ["faith", "believ"],
  king: ["reign"], reign: ["king"], grac: ["favor"], favor: ["grac"],
  discipl: ["follow"], follow: ["discipl"]
};
function stripSuffixOnce(s, suffixes, isPair) {
  for (var i = 0; i < suffixes.length; i++) {
    var suf = isPair ? suffixes[i][0] : suffixes[i];
    var minRem = isPair ? suffixes[i][1] : 4;
    if (s.slice(-suf.length) === suf && s.length - suf.length >= minRem) {
      if (suf === "s" && s.slice(-3) === "ous") continue;
      return s.slice(0, s.length - suf.length);
    }
  }
  return s;
}
function izStrip(s, last) {
  if (s.slice(-2) !== "iz" || s.length - 2 < 3) return null;
  if (last !== "ed" && last !== "ing") return null;
  return s.slice(0, s.length - 2);
}
function sStripBlocked(s, last, rem) {
  if (s.slice(-3) === "ous") return true;
  return last === "e" && rem === 3;
}
function inflBlocked(suf, s, last, rem) {
  if (suf === last) return true;
  if (suf === "s") return sStripBlocked(s, last, rem);
  if (suf === "e" && last === "s" && rem === 3) return /[sl]$/.test(s.slice(0, rem));
  return false;
}
function pickInfl(s, last) {
  for (var i = 0; i < INFL_SUFFIXES.length; i++) {
    var suf = INFL_SUFFIXES[i][0];
    var rem = s.length - suf.length;
    if (suf === "ize") {
      var iz = izStrip(s, last);
      if (iz) return ["ize", iz];
    }
    if (s.slice(-suf.length) !== suf || rem < INFL_SUFFIXES[i][1]) continue;
    if (inflBlocked(suf, s, last, rem)) continue;
    return [suf, s.slice(0, rem)];
  }
  return null;
}
function stripInflectional(s) {
  var last = "";
  for (var iter = 0; iter < 2; iter++) {
    var hit = pickInfl(s, last);
    if (!hit) break;
    s = hit[1];
    last = hit[0];
  }
  return s;
}
function stemWord(w) {
  var s = String(w || "").toLowerCase().replace(/[^a-z]/g, "");
  if (s.length <= 3) return s;
  s = stripSuffixOnce(s, DERIV_SUFFIXES, false);
  return stripInflectional(s);
}
function queryStems(q) {
  return String(q || "").split(/\s+/).filter(Boolean).map(stemWord).filter(function (s) { return s.length >= 2; });
}
function stemSetFor(textLow) {
  var set = {};
  (textLow.match(/[a-z']+/g) || []).forEach(function (w) { set[stemWord(w)] = true; });
  return set;
}
function stemHit(set, stem) {
  if (set[stem]) return true;
  var syns = SEARCH_SYNONYMS[stem] || [];
  return syns.some(function (s) { return !!set[s]; });
}
function verseMatches(text, q, stems) {
  var low = text.toLowerCase();
  if (low.indexOf(q) >= 0) return true;
  if (!stems.length) return false;
  var set = stemSetFor(low);
  return stems.every(function (s) { return stemHit(set, s); });
}
function searchPhraseOf(q) {
  var m = String(q).match(/^"(.*)"$/) || String(q).match(/^“(.*)”$/);
  if (!m) return null;
  var inner = m[1].trim();
  if (!NTApp.normWords(inner).length) return null;
  return inner;
}
function searchPhraseHit(text, words) {
  var hay = NTApp.normWords(text);
  for (var i = 0; i + words.length <= hay.length; i++) {
    var ok = true;
    for (var j = 0; j < words.length; j++) {
      if (hay[i + j] !== words[j]) { ok = false; break; }
    }
    if (ok) return true;
  }
  return false;
}
function highlightPhrase(text, words) {
  var safe = NTApp.esc(text);
  if (!words.length) return safe;
  var pat = words.join("[^a-zA-Z0-9]+");
  return safe.replace(new RegExp("(" + pat + ")", "ig"), "<mark>$1</mark>");
}
function collectResults(q, phraseWords) {
  var res = [];
  var stems = queryStems(q);
  for (var bi = 0; bi < NTApp.NT_ORDER.length; bi++) {
    var id = NTApp.NT_ORDER[bi];
    if (NTApp.state.searchFilter !== "All" && NTApp.bookById(id).group !== NTApp.state.searchFilter) continue;
    var chs = NTApp.NT[id].chapters;
    var chKeys = Object.keys(chs);
    for (var ci = 0; ci < chKeys.length; ci++) {
      var vs = chs[chKeys[ci]];
      var vKeys = Object.keys(vs);
      for (var vi = 0; vi < vKeys.length; vi++) {
        if (phraseWords ? searchPhraseHit(vs[vKeys[vi]], phraseWords) : verseMatches(vs[vKeys[vi]], q, stems)) {
          res.push({ id: id, ch: chKeys[ci], v: vKeys[vi], t: vs[vKeys[vi]] });
          if (res.length >= 200) return res;
        }
      }
    }
  }
  return res;
}
function highlightStems(text, stems) {
  var safe = NTApp.esc(text);
  var pats = [];
  stems.forEach(function (s) {
    if (pats.indexOf(s) < 0) pats.push(s);
    (SEARCH_SYNONYMS[s] || []).forEach(function (x) { if (pats.indexOf(x) < 0) pats.push(x); });
  });
  if (!pats.length) return safe;
  pats.sort(function (a, b) { return b.length - a.length; });
  var rx = new RegExp("\\b(?:" + pats.map(function (p) { return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")\\w*", "ig");
  return safe.replace(rx, "<mark>$&</mark>");
}
function highlight(text, q) {
  var safe = NTApp.esc(text);
  var eq = NTApp.esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!eq) return safe;
  return safe.replace(new RegExp("(" + eq + ")", "ig"), "<mark>$1</mark>");
}
function summaryResultsHtml(q) {
  if (!NTApp.CH_SUM) return "";
  var hits = [];
  NTApp.BOOKS.forEach(function (b) {
    if (hits.length >= 10) return;
    if (NTApp.state.searchFilter !== "All" && b.group !== NTApp.state.searchFilter) return;
    for (var ch = 1; ch <= NTApp.chapterCount(b.id); ch++) {
      var sum = NTApp.CH_SUM[b.id + "|" + ch] || "";
      if (sum.toLowerCase().indexOf(q) >= 0) hits.push({ book: b, ch: ch, sum: sum });
      if (hits.length >= 10) return;
    }
  });
  if (!hits.length) return "";
  var h = "<h3 style='margin-top:16px'>Chapter summaries matching</h3>";
  hits.forEach(function (x) {
    h += "<div class='result'><button type='button' data-schap='" + x.book.id + "|" + x.ch + "'>" +
      NTApp.esc(x.book.name + " " + x.ch) + "</button> <span class='muted'>" + highlight(x.sum, q) + "</span></div>";
  });
  return h;
}
function validRefTarget(r) {
  if (r.ch < 1 || r.ch > NTApp.chapterCount(r.book)) return false;
  if (!r.v) return true;
  return r.v >= 1 && r.v <= Object.keys(NTApp.verses(r.book, r.ch)).length;
}
function resolvedLabel(r) {
  var name = NTApp.bookById(r.book).name;
  return r.v ? name + " " + r.ch + ":" + r.v : name + " " + r.ch;
}
function tryReference(q) {
  if (!NTApp.resolveRef) return false;
  var r = NTApp.resolveRef(q);
  if (!r) return false;
  if (r.ot) return "ot";
  if (r.ambiguous) return r;
  if (!validRefTarget(r)) return false;
  if (NTApp.toast) NTApp.toast("Opening " + resolvedLabel(r));
  NTApp.openBook(r.book, r.ch, r.v);
  return true;
}
NTApp.renderSearch = function () {
  var el = document.getElementById("view-search");
  el.innerHTML = "<h2 tabindex='-1'>Search every verse</h2>" +
    "<p class='muted'>Try a word (love, faith, kingdom, grace, shepherd) or a reference (John 3, Romans 8:28 opens that chapter). Wrap words in &quot;double quotes&quot; for the exact phrase (&quot;born again&quot;). References can be abbreviated (Phil 4:13), slightly misspelled (Mathew 5), spoken (john three sixteen), or in Spanish or Arabic (Juan 3:16). Word forms count too: loved finds love, and faith also finds believe. Results cap at 200 - narrow your words or pick a group if you hit the cap.</p>" +
    "<p class='row'><input type='text' id='sq' style='width:min(480px,100%)' placeholder='Word, phrase, or reference...' value='" +
    NTApp.esc(NTApp.state.searchQ) + "' aria-label='Search text'> " +
    "<button type='button' class='btn primary' id='sbtn'>Search</button></p>" +
    filterChipsHtml() + "<div id='sout' aria-live='polite'><p class='muted'>No search yet. Try a word like kingdom, or a reference like Romans 8:28. Press / anywhere to jump here.</p></div>";
  var out = el.querySelector("#sout");
  function run() {
    var q = el.querySelector("#sq").value.trim().toLowerCase();
    NTApp.state.searchQ = q;
    if (q.length < 2) { out.innerHTML = "<p class='muted'>Type at least 2 letters.</p>"; return; }
    var phrase = searchPhraseOf(q);
    if (phrase !== null) { showTextResults(out, q, phrase); return; }
    var code = tryReference(q);
    if (code === true) return;
    if (code === "ot") { out.innerHTML = searchOtNoteHtml(); return; }
    if (code && code.ambiguous) { out.innerHTML = searchAmbiguousHtml(code); NTApp.wireOpenChips(out); return; }
    if (q.length < 3) { out.innerHTML = "<p class='muted'>Type at least 3 letters, or a reference like John 3.</p>"; return; }
    showTextResults(out, q, null);
  }
  el.querySelector("#sbtn").addEventListener("click", run);
  el.querySelector("#sq").addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
  el.querySelectorAll("[data-filter]").forEach(function (c) {
    c.addEventListener("click", function () {
      NTApp.state.searchFilter = c.dataset.filter;
      NTApp.renderSearch();
      var v = el.querySelector("#sq");
      if (v && NTApp.state.searchQ) {
        v.value = NTApp.state.searchQ;
        v.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      }
    });
  });
  if (NTApp.state.searchQ) run();
};
function searchAmbiguousHtml(r) {
  var btns = "";
  r.ambiguous.forEach(function (id) {
    if (r.ch > NTApp.chapterCount(id)) return;
    if (r.v && !NTApp.verseExists(id, r.ch, r.v)) return;
    var label = NTApp.bookById(id).name + " " + r.ch + (r.v ? ":" + r.v : "");
    btns += "<button type='button' class='chip' data-open='" + id + "|" + r.ch + (r.v ? "|" + r.v : "") + "'>" + NTApp.esc(label) + "</button> ";
  });
  if (!btns) return "<p class='muted'>That reference does not exist in any of those books (chapter " + r.ch + (r.v ? ", verse " + r.v : "") + "). Check the chapter number and try again, for example with the full book name.</p>";
  return "<p class='muted'>That abbreviation could be more than one book. Pick one:</p><p class='row'>" + btns + "</p>";
}
function searchOtNoteHtml() {
  return "<p class='muted'>Psalms is in the Old Testament. NT Atlas covers the New Testament only, so that reference cannot be opened here. Try a New Testament reference like John 3:16.</p>";
}
function searchPhraseHeadHtml(count, capNote, phrase) {
  return "<p class='muted'>" + count + capNote + " phrase result(s) for '" + NTApp.esc(phrase) + "' — exact contiguous phrase</p>";
}
function showTextResults(out, q, phrase) {
  var words = phrase ? NTApp.normWords(phrase) : null;
  var qq = phrase || q;
  var res = collectResults(qq, words);
  var capNote = res.length >= 200 ? "+ (cap reached - narrow the words or pick a group)" : "";
  var html = phrase ? searchPhraseHeadHtml(res.length, capNote, phrase)
    : "<p class='muted'>" + res.length + capNote + " result(s) for '" + NTApp.esc(q) + "'</p>";
  res.forEach(function (r) {
    var short = r.t.length > 180 ? r.t.slice(0, 180) + "..." : r.t;
    var marked = phrase ? highlightPhrase(short, words) : highlightStems(short, queryStems(q));
    html += "<div class='result'><button type='button' data-r='" + r.id + "|" + r.ch + "|" + r.v + "'>" +
      NTApp.esc(NTApp.refText(r.id, +r.ch, +r.v)) + "</button><span>" + marked + "</span></div>";
  });
  html += summaryResultsHtml(qq);
  out.innerHTML = html;
  out.querySelectorAll("[data-r]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var p = btn.dataset.r.split("|");
      NTApp.openBook(p[0], +p[1], p[2] ? +p[2] : undefined);
    });
  });
  out.querySelectorAll("[data-schap]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var p = btn.dataset.schap.split("|");
      NTApp.openBook(p[0], +p[1]);
    });
  });
}
