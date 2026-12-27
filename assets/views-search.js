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
function normSearchWords(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
}
function escapeRegExpLit(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function contiguousHit(hay, words) {
  if (!words.length) return true;
  for (var i = 0; i + words.length <= hay.length; i++) {
    var ok = true;
    for (var j = 0; j < words.length; j++) {
      if (hay[i + j] !== words[j]) { ok = false; break; }
    }
    if (ok) return true;
  }
  return false;
}
function splitQueryPhrases(q) {
  var src = String(q || "").replace(/[“”]/g, '"');
  var phrases = [];
  var phraseBuf = "";
  var restBuf = "";
  var inQuote = false;
  for (var i = 0; i < src.length; i++) {
    var ch = src[i];
    if (ch === '"') {
      if (inQuote) phrases.push(phraseBuf);
      phraseBuf = "";
      inQuote = !inQuote;
    } else if (inQuote) {
      phraseBuf += ch;
    } else {
      restBuf += ch;
    }
  }
  if (inQuote) phrases.push(phraseBuf);
  var clean = phrases.map(function (p) { return p.trim(); }).filter(function (p) { return normSearchWords(p).length > 0; });
  var rest = restBuf.replace(/\s+/g, " ").trim();
  return { phrases: clean, phraseWords: clean.map(normSearchWords), rest: rest, restStems: queryStems(rest), hasPhrase: clean.length > 0 };
}
function searchPhraseOf(q) {
  var parsed = splitQueryPhrases(q);
  return parsed.phrases.length ? parsed.phrases[0] : null;
}
function searchPhraseHit(text, words) {
  var list = Array.isArray(words) ? words : [words];
  return contiguousHit(normSearchWords(text), normSearchWords(list.join(" ")));
}
function phraseHit(text, phrases, phraseWords) {
  if (!phrases.length) return true;
  var hay = normSearchWords(text);
  for (var i = 0; i < phrases.length; i++) {
    var words = (phraseWords && phraseWords[i]) || normSearchWords(phrases[i]);
    if (!contiguousHit(hay, words)) return false;
  }
  return true;
}
function wordHit(text, rest, restStems) {
  if (!rest) return true;
  return verseMatches(text, String(rest).toLowerCase(), restStems || queryStems(rest));
}
function verseMatchesQuery(text, parsed) {
  if (!parsed || (!parsed.phrases.length && !parsed.rest)) return false;
  if (!phraseHit(text, parsed.phrases, parsed.phraseWords)) return false;
  return wordHit(text, parsed.rest, parsed.restStems);
}
function highlightPhraseOnSafe(safe, words) {
  var list = Array.isArray(words) ? words : [words];
  var w = normSearchWords(list.join(" "));
  if (!w.length) return safe;
  var pat = w.map(escapeRegExpLit).join("[^a-zA-Z0-9]+");
  return safe.replace(new RegExp("(" + pat + ")", "ig"), "<mark>$1</mark>");
}
function highlightPhrase(text, words) {
  return highlightPhraseOnSafe(NTApp.esc(text), words);
}
function bookInFilter(id) {
  return NTApp.state.searchFilter === "All" || NTApp.bookById(id).group === NTApp.state.searchFilter;
}
function collectParsed(q, phraseWords) {
  if (q && typeof q === "object") return q;
  if (phraseWords) {
    var pw = normSearchWords(Array.isArray(phraseWords) ? phraseWords.join(" ") : phraseWords);
    return { phrases: [pw.join(" ")], phraseWords: pw.length ? [pw] : [], rest: "", restStems: [] };
  }
  return splitQueryPhrases(q);
}
function collectResults(q, phraseWords) {
  var parsed = collectParsed(q, phraseWords);
  var res = [];
  for (var bi = 0; bi < NTApp.NT_ORDER.length; bi++) {
    var id = NTApp.NT_ORDER[bi];
    if (!bookInFilter(id)) continue;
    var chs = NTApp.NT[id].chapters;
    var chKeys = Object.keys(chs);
    for (var ci = 0; ci < chKeys.length; ci++) {
      var vs = chs[chKeys[ci]];
      var vKeys = Object.keys(vs);
      for (var vi = 0; vi < vKeys.length; vi++) {
        if (verseMatchesQuery(vs[vKeys[vi]], parsed)) {
          res.push({ id: id, ch: chKeys[ci], v: vKeys[vi], t: vs[vKeys[vi]] });
          if (res.length >= 200) return res;
        }
      }
    }
  }
  return res;
}
function highlightStemsOnSafe(safe, stems) {
  var pats = [];
  (stems || []).forEach(function (s) {
    if (pats.indexOf(s) < 0) pats.push(s);
    (SEARCH_SYNONYMS[s] || []).forEach(function (x) { if (pats.indexOf(x) < 0) pats.push(x); });
  });
  if (!pats.length) return safe;
  pats.sort(function (a, b) { return b.length - a.length; });
  var rx = new RegExp("\\b(?:" + pats.map(escapeRegExpLit).join("|") + ")\\w*", "ig");
  return safe.replace(rx, function (m, off, full) {
    return full.lastIndexOf("<", off) > full.lastIndexOf(">", off) ? m : "<mark>" + m + "</mark>";
  });
}
function highlightStems(text, stems) {
  return highlightStemsOnSafe(NTApp.esc(text), stems);
}
function highlightQuery(text, parsed) {
  if (!parsed || !parsed.phrases.length) {
    return highlightStems(text, parsed && parsed.rest ? (parsed.restStems || queryStems(parsed.rest)) : []);
  }
  var out = NTApp.esc(text);
  parsed.phrases.forEach(function (p, i) {
    out = highlightPhraseOnSafe(out, (parsed.phraseWords && parsed.phraseWords[i]) || p);
  });
  if (parsed.rest) out = highlightStemsOnSafe(out, parsed.restStems || queryStems(parsed.rest));
  return out;
}
function highlight(text, q) {
  var safe = NTApp.esc(text);
  var eq = NTApp.esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!eq) return safe;
  return safe.replace(new RegExp("(" + eq + ")", "ig"), "<mark>$1</mark>");
}
function summaryResultsHtml(q) {
  if (!NTApp.CH_SUM) return "";
  var parsed = q && typeof q === "object" ? q : splitQueryPhrases(q);
  var hits = [];
  NTApp.BOOKS.forEach(function (b) {
    if (hits.length >= 10) return;
    if (NTApp.state.searchFilter !== "All" && b.group !== NTApp.state.searchFilter) return;
    for (var ch = 1; ch <= NTApp.chapterCount(b.id); ch++) {
      var sum = NTApp.CH_SUM[b.id + "|" + ch] || "";
      if (verseMatchesQuery(sum, parsed)) hits.push({ book: b, ch: ch, sum: sum });
      if (hits.length >= 10) return;
    }
  });
  if (!hits.length) return "";
  var h = "<h3 style='margin-top:16px'>Chapter summaries matching</h3>";
  hits.forEach(function (x) {
    h += "<div class='result'><button type='button' data-schap='" + x.book.id + "|" + x.ch + "'>" +
      NTApp.esc(x.book.name + " " + x.ch) + "</button> <span class='muted'>" + highlightQuery(x.sum, parsed) + "</span></div>";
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
function searchRefOutcome(code, out) {
  if (code === true) return true;
  if (code === "ot") { out.innerHTML = searchOtNoteHtml(); return true; }
  if (code && code.ambiguous) { out.innerHTML = searchAmbiguousHtml(code); NTApp.wireOpenChips(out); return true; }
  return false;
}
function searchRun(el, out) {
  var q = el.querySelector("#sq").value.trim().toLowerCase();
  NTApp.state.searchQ = q;
  if (q.length < 2) { out.innerHTML = "<p class='muted'>Type at least 2 letters.</p>"; return; }
  var parsed = splitQueryPhrases(q);
  if (parsed.phrases.length) { showTextResults(out, parsed); return; }
  if (!parsed.rest) { out.innerHTML = "<p class='muted'>Type at least 2 letters.</p>"; return; }
  var code = tryReference(parsed.rest);
  if (searchRefOutcome(code, out)) return;
  if (NTApp.resolveGoto) { var gr = NTApp.resolveGoto(parsed.rest); if (gr && (/\d/.test(parsed.rest) || gr.verse) && NTApp.openBook) { NTApp.openBook(gr.book, gr.ch, gr.verse); return; } }
  if (parsed.rest.length < 3) { out.innerHTML = "<p class='muted'>Type at least 3 letters, or a reference like John 3.</p>"; return; }
  showTextResults(out, parsed);
}
NTApp.renderSearch = function () {
  var el = document.getElementById("view-search");
  el.innerHTML = "<h2 tabindex='-1'>Search every verse</h2>" +
    "<p class='muted'>Try a word (love, faith, kingdom, grace, shepherd) or a reference (John 3, Romans 8:28 opens that chapter). Wrap words in &quot;double quotes&quot; for the exact phrase (&quot;born again&quot;). References can be abbreviated (Phil 4:13), slightly misspelled (Mathew 5), spoken (john three sixteen), or in Spanish or Arabic (Juan 3:16). Word forms count too: loved finds love, and faith also finds believe. Results cap at 200 - narrow your words or pick a group if you hit the cap.</p>" +
    "<p class='row'><input type='text' id='sq' style='width:min(480px,100%)' placeholder='Word, phrase, or reference...' value='" +
    NTApp.esc(NTApp.state.searchQ) + "' aria-label='Search text' aria-describedby='searchQuoteHint'> " +
    "<button type='button' class='btn primary' id='sbtn'>Search</button></p>" +
    "<p class='muted' id='searchQuoteHint'>Tip: put words in &quot;double quotes&quot; for an exact phrase — &quot;born again&quot; finds only those words together, in order. Add words outside the quotes, like &quot;born again&quot; Jesus, to require them too.</p>" +
    filterChipsHtml() + "<div id='sout' aria-live='polite'><p class='muted'>No search yet. Try a word like kingdom, or a reference like Romans 8:28. Press / anywhere to jump here.</p></div>";
  var out = el.querySelector("#sout");
  function run() { searchRun(el, out); }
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
  if (!count) return "";
  return "<p class='muted'>" + count + capNote + " phrase result(s) for '" + NTApp.esc(phrase) + "' — exact contiguous phrase</p>";
}
function searchHeadHtml(count, capNote, parsed, q) {
  if (!parsed.phrases.length) {
    return "<p class='muted'>" + count + capNote + " result(s) for '" + NTApp.esc(q) + "'</p>";
  }
  if (!parsed.rest && parsed.phrases.length === 1) return searchPhraseHeadHtml(count, capNote, parsed.phrases[0]);
  var phraseText = parsed.phrases.map(function (p) { return '"' + p + '"'; }).join(" ");
  if (!parsed.rest) {
    return "<p class='muted'>" + count + capNote + " phrase result(s) for '" + NTApp.esc(phraseText) + "' — exact contiguous phrase</p>";
  }
  return "<p class='muted'>" + count + capNote + " phrase result(s) for '" + NTApp.esc(phraseText) + "' + '" + NTApp.esc(parsed.rest) + "' — exact contiguous phrase plus every other word</p>";
}
function searchNoResultsHtml(parsed, q) {
  if (parsed.phrases.length) {
    return "<p class='muted'>No results for that exact phrase. Try removing the quotes to search the words separately" +
      (parsed.rest ? ", or drop some words" : "") + ".</p>";
  }
  return "<p class='muted'>No results for '" + NTApp.esc(q) + "'. Try fewer or different words, or a reference like John 3.</p>";
}
function showTextResults(out, q, phrase) {
  var parsed = q && typeof q === "object" ? q : splitQueryPhrases(phrase ? '"' + phrase + '"' : q);
  var qText = parsed.phrases.length && !parsed.rest ? parsed.phrases.join(" ") : (parsed.rest || parsed.phrases.join(" "));
  var res = collectResults(parsed);
  var capNote = res.length >= 200 ? "+ (cap reached - narrow the words or pick a group)" : "";
  var html = searchHeadHtml(res.length, capNote, parsed, qText);
  res.forEach(function (r) {
    var short = r.t.length > 180 ? r.t.slice(0, 180) + "..." : r.t;
    html += "<div class='result'><button type='button' data-r='" + r.id + "|" + r.ch + "|" + r.v + "'>" +
      NTApp.esc(NTApp.refText(r.id, +r.ch, +r.v)) + "</button><span>" + highlightQuery(short, parsed) + "</span></div>";
  });
  var summaryHtml = summaryResultsHtml(parsed);
  if (!res.length && !summaryHtml) html += searchNoResultsHtml(parsed, qText);
  html += summaryHtml;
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
