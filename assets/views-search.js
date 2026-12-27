"use strict"; /* Search view: full-text substring search with group filter; also accepts a reference like "John 3" or "Romans 8:28". */
window.NTApp = window.NTApp || {}; var FILTERS = ["All", "Gospels", "History", "Paul's letters", "General letters", "Prophecy"]; function filterChipsHtml() { return "<div class='pills' id='filterChips'>" + FILTERS.map(function (f) { return "<button type='button' class='chip' data-filter='" + NTApp.esc(f) + "' aria-pressed='" + (NTApp.state.searchFilter === f) + "'>" + NTApp.esc(f === "All" ? rT("search.filterAll", "All") : f) + "</button>"; }).join("") + "</div>"; } function rT(key, fallback) { if (typeof NTApp.t !== "function") return fallback; var v = NTApp.t(key); return v && v !== key ? v : fallback; }
var DERIV_SUFFIXES = ["ingly", "edly", "ious", "ness", "ment", "ance", "ence", "ism", "ist", "dom", "est", "er", "ly"]; var INFL_SUFFIXES = [["ing", 3], ["ed", 3], ["ize", 3], ["er", 4], ["es", 4], ["s", 3], ["e", 3]]; var SEARCH_SYNONYMS = { faith: ["believ", "trust"], believ: ["faith", "trust"], trust: ["faith", "believ"], king: ["reign"], reign: ["king"], grac: ["favor"], favor: ["grac"], discipl: ["follow"], follow: ["discipl"]
}; function stripSuffixOnce(s, suffixes, isPair) { for (var i = 0; i < suffixes.length; i++) { var suf = isPair ? suffixes[i][0] : suffixes[i]; var minRem = isPair ? suffixes[i][1] : 4; if (s.slice(-suf.length) === suf && s.length - suf.length >= minRem) { if (suf === "s" && s.slice(-3) === "ous") continue; return s.slice(0, s.length - suf.length); } } return s; }
function izStrip(s, last) { if (s.slice(-2) !== "iz" || s.length - 2 < 3) return null; return last === "ed" || last === "ing" ? s.slice(0, s.length - 2) : null; }
function sStripBlocked(s, last, rem) { if (s.slice(-3) === "ous") return true; return last === "e" && rem === 3; }
function inflBlocked(suf, s, last, rem) { if (suf === last) return true; if (suf === "s") return sStripBlocked(s, last, rem); if (suf === "e" && last === "s" && rem === 3) return /[sl]$/.test(s.slice(0, rem)); return false; }
function pickInfl(s, last) { for (var i = 0; i < INFL_SUFFIXES.length; i++) { var suf = INFL_SUFFIXES[i][0]; var rem = s.length - suf.length; if (suf === "ize") { var iz = izStrip(s, last); if (iz) return ["ize", iz]; } if (s.slice(-suf.length) !== suf || rem < INFL_SUFFIXES[i][1]) continue; if (inflBlocked(suf, s, last, rem)) continue; return [suf, s.slice(0, rem)]; } return null; }
function stripInflectional(s) { var last = ""; for (var iter = 0; iter < 2; iter++) { var hit = pickInfl(s, last); if (!hit) break; s = hit[1]; last = hit[0]; }
  return s; }
function stemWord(w) { var s = String(w || "").toLowerCase().replace(/[^a-z]/g, ""); if (s.length <= 3) return s; s = stripSuffixOnce(s, DERIV_SUFFIXES, false); return stripInflectional(s); }
function queryStems(q) { return String(q || "").split(/\s+/).filter(Boolean).map(stemWord).filter(function (s) { return s.length >= 2; }); }
function stemSetFor(textLow) { var set = {}; (textLow.match(/[a-z']+/g) || []).forEach(function (w) { set[stemWord(w)] = true; }); return set; }
function stemHit(set, stem) {
  if (set[stem]) return true;
  var syns = SEARCH_SYNONYMS[stem] || []; return syns.some(function (s) { return !!set[s]; });
}
function verseMatches(text, q, stems) {
  var low = text.toLowerCase();
  if (low.indexOf(q) >= 0) return true; if (!stems.length) return false;
  var set = stemSetFor(low);
  return stems.every(function (s) { return stemHit(set, s); });
}
function normSearchWords(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
}
function escapeRegExpLit(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
function contiguousHit(hay, words) {
  if (!words.length) return true; for (var i = 0; i + words.length <= hay.length; i++) { var ok = true; for (var j = 0; j < words.length; j++) { if (hay[i + j] !== words[j]) { ok = false; break; } } if (ok) return true; } return false;
}
function splitQueryPhrases(q) { var src = String(q || "").replace(/[“”]/g, '"');
  var phrases = [], phraseBuf = "", restBuf = "", inQuote = false;
  for (var i = 0; i < src.length; i++) { var ch = src[i];
    if (ch === '"') { if (inQuote) phrases.push(phraseBuf); phraseBuf = ""; inQuote = !inQuote; } else if (inQuote) phraseBuf += ch; else restBuf += ch; }
  if (inQuote) phrases.push(phraseBuf);
  var clean = phrases.map(function (p) { return p.trim(); }).filter(function (p) { return normSearchWords(p).length > 0; }); var rest = restBuf.replace(/\s+/g, " ").trim();
  return { phrases: clean, phraseWords: clean.map(normSearchWords), rest: rest, restStems: queryStems(rest), hasPhrase: clean.length > 0 }; }
function searchPhraseOf(q) { var parsed = splitQueryPhrases(q);
  return parsed.phrases.length ? parsed.phrases[0] : null;
}
function searchPhraseHit(text, words) {
  var list = Array.isArray(words) ? words : [words]; return contiguousHit(normSearchWords(text), normSearchWords(list.join(" ")));
}
function phraseHit(text, phrases, phraseWords) {
  if (!phrases.length) return true; var hay = normSearchWords(text); for (var i = 0; i < phrases.length; i++) { var words = (phraseWords && phraseWords[i]) || normSearchWords(phrases[i]); if (!contiguousHit(hay, words)) return false; } return true;
}
function wordHit(text, rest, restStems) {
  if (!rest) return true; return verseMatches(text, String(rest).toLowerCase(), restStems || queryStems(rest));
}
function verseMatchesQuery(text, parsed) {
  if (!parsed || (!parsed.phrases.length && !parsed.rest)) return false;
  if (!phraseHit(text, parsed.phrases, parsed.phraseWords)) return false; return wordHit(text, parsed.rest, parsed.restStems);
}
function highlightPhraseOnSafe(safe, words) {
  var list = Array.isArray(words) ? words : [words]; var w = normSearchWords(list.join(" "));
  if (!w.length) return safe;
  var pat = w.map(escapeRegExpLit).join("[^a-zA-Z0-9]+");
  return safe.replace(new RegExp("(" + pat + ")", "ig"), "<mark>$1</mark>"); }
function highlightPhrase(text, words) {
  return highlightPhraseOnSafe(NTApp.esc(text), words);
}
function bookInFilter(id) {
  return NTApp.state.searchFilter === "All" || NTApp.bookById(id).group === NTApp.state.searchFilter; }
function collectParsed(q, phraseWords) {
  if (q && typeof q === "object") return q;
  if (phraseWords) { var pw = normSearchWords(Array.isArray(phraseWords) ? phraseWords.join(" ") : phraseWords);
    return { phrases: [pw.join(" ")], phraseWords: pw.length ? [pw] : [], rest: "", restStems: [] };
  }
  return splitQueryPhrases(q); }
function collectResults(q, phraseWords) {
  var parsed = collectParsed(q, phraseWords);
  var res = [];
  for (var bi = 0; bi < NTApp.NT_ORDER.length; bi++) { var id = NTApp.NT_ORDER[bi];
    if (!bookInFilter(id)) continue;
    var chs = NTApp.NT[id].chapters; var chKeys = Object.keys(chs);
    for (var ci = 0; ci < chKeys.length; ci++) {
      var vs = chs[chKeys[ci]];
      var vKeys = Object.keys(vs); for (var vi = 0; vi < vKeys.length; vi++) {
        if (verseMatchesQuery(vs[vKeys[vi]], parsed)) {
          res.push({ id: id, ch: chKeys[ci], v: vKeys[vi], t: vs[vKeys[vi]] });
          if (res.length >= 200) return res; }
      }
    } }
  return res;
}
/* US-153 slice: lazy index. Built on first text-search submit (never on view open), in slices, cached after completion, discarded if the view goes away mid-build. Entries preserve collectResults scan order and precompute exactly the low/words/stems verseMatchesQuery derives, so results are identical. */
var INDEX_SLICE = 250;
var searchIndex = null, searchIndexBuild = null; var searchFetchedNote = ""; var shippedIndex = null, shippedRefTable = null, shippedCache = {}, shippedState = 0, shippedPending = null;
var shippedLoadOut = null, shippedLoadParsed = null;
NTApp.onBookDataLoaded = function () { searchIndex = null; if (searchIndexBuild) cancelSearchIndexBuild(); };
NTApp.searchIndexReady = function () { return !!searchIndex || shippedReady(); };
function indexSourceRefs() { var refs = [];
  for (var bi = 0; bi < NTApp.NT_ORDER.length; bi++) { var id = NTApp.NT_ORDER[bi]; var chs = NTApp.NT[id].chapters; var chKeys = Object.keys(chs);
    for (var ci = 0; ci < chKeys.length; ci++) { var vs = chs[chKeys[ci]]; var vKeys = Object.keys(vs);
      for (var vi = 0; vi < vKeys.length; vi++) refs.push({ id: id, ch: chKeys[ci], v: vKeys[vi], t: vs[vKeys[vi]] }); } }
  return refs; }
function indexEntryFor(ref) {
  var low = ref.t.toLowerCase();
  return { id: ref.id, ch: ref.ch, v: ref.v, t: ref.t, low: low, words: normSearchWords(ref.t), stems: stemSetFor(low) };
}
function indexPhraseOk(entry, parsed) {
  if (!parsed.phrases.length) return true; for (var i = 0; i < parsed.phrases.length; i++) { var words = (parsed.phraseWords && parsed.phraseWords[i]) || normSearchWords(parsed.phrases[i]); if (!contiguousHit(entry.words, words)) return false; } return true;
}
function indexWordOk(entry, parsed) {
  if (!parsed.rest) return true;
  if (entry.low.indexOf(String(parsed.rest).toLowerCase()) >= 0) return true;
  var stems = parsed.restStems || queryStems(parsed.rest); if (!stems.length) return false; return stems.every(function (s) { return stemHit(entry.stems, s); });
}
function indexVerseMatches(entry, parsed) {
  if (!parsed.phrases.length && !parsed.rest) return false;
  return indexPhraseOk(entry, parsed) && indexWordOk(entry, parsed);
}
function collectFromIndex(parsed) { var res = [];
  for (var i = 0; i < searchIndex.length; i++) { var entry = searchIndex[i];
    if (!bookInFilter(entry.id)) continue;
    if (indexVerseMatches(entry, parsed)) { res.push({ id: entry.id, ch: entry.ch, v: entry.v, t: entry.t }); if (res.length >= 200) return res; } }
  return res; }
/* US-153 shipped index: assets/search-index.js lazy-loaded on first text search (never on view open). Candidates from stem postings (phrase stems exact; rest stems with synonyms) union substring hits, then every candidate is verified with verseMatchesQuery against the loaded book text in canonical order with the 200 cap, so results are identical to collectResults. */
function shippedData() { var si = NTApp.SEARCH_INDEX; if (!si || si.v !== 1 || !si.stems || !si.order || !si.refs) return null; if (NTApp.NT_ORDER && si.order.join(",") !== NTApp.NT_ORDER.join(",")) return null; return si; }
function shippedReady() { if (!shippedIndex) shippedIndex = shippedData(); return !!shippedIndex; }
function shippedRefs(si) { if (shippedRefTable) return shippedRefTable; shippedRefTable = si.refs.map(function (r) { return { id: si.order[r[0]], ch: String(r[1]), v: String(r[2]) }; }); return shippedRefTable; }
function shippedVerseText(r) { var b = NTApp.NT && NTApp.NT[r.id]; var ch = b && b.chapters && b.chapters[r.ch]; return ch ? ch[r.v] : null; }
function shippedPostings(si, stem) { if (shippedCache[stem]) return shippedCache[stem]; var raw = si.stems[stem]; if (!raw) return []; var out = [], acc = 0; raw.forEach(function (d) { acc += d; out.push(acc); }); shippedCache[stem] = out; return out; }
function shippedStemUnion(si, stem) { var set = {}; [stem].concat(SEARCH_SYNONYMS[stem] || []).forEach(function (s) { shippedPostings(si, s).forEach(function (i) { set[i] = true; }); }); return set; }
function shippedIntersect(a, b) { var out = {}; Object.keys(a).forEach(function (k) { if (b[k]) out[k] = true; }); return out; }
function shippedPhraseSet(si, parsed) { var acc = null;
  for (var pi = 0; pi < parsed.phrases.length; pi++) { var words = (parsed.phraseWords && parsed.phraseWords[pi]) || normSearchWords(parsed.phrases[pi]); var stems = []; words.forEach(function (w) { var s = stemWord(w); if (s && stems.indexOf(s) < 0) stems.push(s); }); if (!stems.length) return null; stems.forEach(function (s) { var set = {}; shippedPostings(si, s).forEach(function (i) { set[i] = true; }); acc = acc ? shippedIntersect(acc, set) : set; }); }
  return acc; }
function shippedRestSet(si, parsed, refs) { var acc = null; var stems = parsed.restStems || queryStems(parsed.rest);
  stems.forEach(function (s) { var set = shippedStemUnion(si, s); acc = acc ? shippedIntersect(acc, set) : set; });
  if (parsed.rest) { var low = String(parsed.rest).toLowerCase(); refs.forEach(function (r, i) { var t = shippedVerseText(r); if (t && t.toLowerCase().indexOf(low) >= 0) { if (!acc) acc = {}; acc[i] = true; } }); }
  return acc || {}; }
function shippedCandidates(si, parsed, refs) { var cand = null;
  if (parsed.phrases.length) { cand = shippedPhraseSet(si, parsed); if (!cand) { cand = {}; refs.forEach(function (r, i) { cand[i] = true; }); } }
  if (parsed.rest) { var rset = shippedRestSet(si, parsed, refs); cand = cand ? shippedIntersect(cand, rset) : rset; } return cand; }
function collectFromShipped(parsed) { var si = shippedIndex || shippedData(); if (!si) return null; var refs = shippedRefs(si); var cand = shippedCandidates(si, parsed, refs); if (!cand) return []; var res = []; var keys = Object.keys(cand).map(Number).sort(function (a, b) { return a - b; });
  for (var ki = 0; ki < keys.length; ki++) { var r = refs[keys[ki]]; if (!r || !bookInFilter(r.id)) continue; var t = shippedVerseText(r); if (t && verseMatchesQuery(t, parsed)) { res.push({ id: r.id, ch: r.ch, v: r.v, t: t }); if (res.length >= 200) return res; } }
  return res; }
function cancelShippedLoad() {
  var p = shippedPending, out = shippedLoadOut, parsed = shippedLoadParsed;
  shippedPending = null; shippedLoadOut = null; shippedLoadParsed = null;
  if (shippedState === 1) shippedState = 3;
  if (p) { if (!indexBuildStale(p.out)) p.done(false); return; }
  if (out && !indexBuildStale(out)) ensureSearchIndex(out, parsed);
}
function showShippedLoading(out, parsed) {
  if (!out) return;
  shippedLoadOut = out; shippedLoadParsed = parsed || null;
  var html = "<div class='row' aria-busy='true'>" +
    "<span class='muted' role='progressbar' aria-busy='true' aria-live='off' aria-label='" + rT("search.loadingIndexAria", "Loading search index") + "'>" + rT("search.loadingIndex", "Loading search index…") + "</span> " +
    "<button type='button' class='btn tonal' data-shipped-cancel='1'>" + rT("action.cancel", "Cancel") + "</button></div>";
  try { out.innerHTML = html; } catch (e) { return; }
  try {
    var btn = out.querySelector ? out.querySelector("[data-shipped-cancel]") : null;
    if (btn && btn.addEventListener) btn.addEventListener("click", cancelShippedLoad);
  } catch (e) {}
}
function settleShipped(ok) { shippedState = ok ? 2 : 3; if (ok) shippedIndex = shippedData(); shippedLoadOut = null; shippedLoadParsed = null; var p = shippedPending; shippedPending = null; if (!p) return; if (indexBuildStale(p.out)) return; p.done(!!ok); }
function ensureShippedIndex(out, parsed, done) { if (shippedReady()) { done(true); return; }
  if (shippedState === 3) shippedState = 0; /* retry once per search attempt; a failed shipped load is not a permanent session latch */
  shippedPending = { out: out, parsed: parsed, done: done }; if (shippedState === 1) return;
  var doc = typeof document !== "undefined" ? document : null; if (!doc || typeof doc.createElement !== "function") { settleShipped(false); return; } showShippedLoading(out, parsed); shippedState = 1; var s = doc.createElement("script"); s.src = "assets/search-index.js";
  s.onload = function () { settleShipped(shippedData()); }; s.onerror = function () { settleShipped(false); };
  try { (doc.head || doc.body || doc.documentElement).appendChild(s); } catch (e) { settleShipped(false); } }
function ensureShippedThen(out, parsed) { ensureShippedIndex(out, parsed, function (ok) { if (indexBuildStale(out)) return; if (ok && shippedReady()) { var res = collectFromShipped(parsed); if (res) { renderTextResults(out, parsed, res); scrollSoutIntoView(out); return; } } if (searchIndex && !searchMissingBooks().length) renderTextResults(out, parsed, collectFromIndex(parsed)); else ensureSearchIndex(out, parsed); }); }
function indexStatusText(build) { var pct = build.total ? Math.floor(build.done * 100 / build.total) : 100;
  return rT("search.buildingIndexPre", "Building index… ") + pct + "% (" + build.done + "/" + build.total + rT("search.buildingIndexSuffix", " verses)"); }
function scrollSoutIntoView(out) { var el = out || null;
  if (!el && typeof document !== "undefined" && document.getElementById) el = document.getElementById("sout"); if (!el || typeof el.scrollIntoView !== "function") return;
  try { el.scrollIntoView({ block: "nearest" }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} } }
function indexAnnounceStep(build, pct) {
  if (build.lastAnnouncedPct === undefined || build.lastAnnouncedPct === null || pct >= 100) return true; return pct - build.lastAnnouncedPct >= 25; }
function makeIndexStatus(build) { var doc = typeof document !== "undefined" ? document : null;
  if (!doc || typeof doc.createElement !== "function" || typeof build.out.appendChild !== "function") return false;
  var wrap = doc.createElement("div"); wrap.setAttribute("class", "row");
  var st = doc.createElement("span"); if (typeof st.setAttribute !== "function" || typeof wrap.appendChild !== "function") return false;
  st.setAttribute("role", "progressbar"); st.setAttribute("aria-live", "off"); st.setAttribute("aria-valuemin", "0"); st.setAttribute("aria-label", rT("search.buildingIndexAria", "Building search index")); st.setAttribute("class", "muted");
  var btn = doc.createElement("button"); btn.setAttribute("type", "button"); btn.setAttribute("class", "btn tonal"); btn.textContent = rT("action.cancel", "Cancel");
  if (btn.addEventListener) btn.addEventListener("click", function () { cancelSearchIndexBuild(); });
  var ann = doc.createElement("span"); ann.setAttribute("aria-live", "polite"); ann.setAttribute("style", "position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden");
  wrap.appendChild(st); wrap.appendChild(btn); wrap.appendChild(ann); build.statusWrap = wrap; build.statusEl = st; build.cancelBtn = btn; build.announceEl = ann; return true; }
function updateIndexStatus(build) { var st = build.statusEl; if (!st) return;
  if (typeof st.setAttribute === "function") { st.setAttribute("aria-valuemin", "0"); st.setAttribute("aria-valuemax", String(build.total)); st.setAttribute("aria-valuenow", String(build.done)); } st.textContent = indexStatusText(build);
  var pct = build.total ? Math.floor(build.done * 100 / build.total) : 100;
  if (indexAnnounceStep(build, pct)) { build.lastAnnouncedPct = pct; if (build.announceEl) build.announceEl.textContent = indexStatusText(build); } }
function showIndexBuildingHtml(build) { var q = function (sel) { return build.out.querySelector ? build.out.querySelector(sel) : null; };
  if (!q("[role='progressbar']")) build.out.innerHTML = "<div class='row'><span class='muted' role='progressbar' aria-live='off' aria-valuemin='0' aria-valuemax='" + build.total + "' aria-valuenow='" + build.done + "' aria-label='" + rT("search.buildingIndexAria", "Building search index") + "'>" + indexStatusText(build) + "</span> <button type='button' class='btn tonal' data-index-cancel='1'>" + rT("action.cancel", "Cancel") + "</button><span aria-live='polite' data-index-announce='1' style='position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden'></span></div>";
  build.statusEl = q("[role='progressbar']"); build.announceEl = q("[data-index-announce]"); build.cancelBtn = q("[data-index-cancel]");
  if (build.cancelBtn && !build.cancelWired && build.cancelBtn.addEventListener) { build.cancelWired = true; build.cancelBtn.addEventListener("click", function () { cancelSearchIndexBuild(); }); }
  updateIndexStatus(build); }
function showIndexBuilding(build) { if (!build.out) return; if (!build.statusEl) makeIndexStatus(build); if (!build.statusEl) { showIndexBuildingHtml(build); return; }
  if (build.statusWrap && build.out.appendChild) build.out.appendChild(build.statusWrap); updateIndexStatus(build); }
function indexBuildStale(out) { if (typeof document === "undefined") return false;
  var panel = document.getElementById ? document.getElementById("view-search") : null;
  if (panel && panel.hidden) return true; if (out && document.contains && !document.contains(out)) return true; return false; }
function cancelSearchIndexBuild() { if (!searchIndexBuild) return;
  var build = searchIndexBuild; build.cancelled = true; searchIndexBuild = null; if (!build.out || indexBuildStale(build.out)) return;
  try { build.out.innerHTML = searchInitialHtml(); } catch (e) { build.out.innerHTML = "<p class='muted'>" + rT("search.initial", "No search yet. Try a word like kingdom, or a reference like Romans 8:28. Press / anywhere to jump here.") + "</p>"; }
  if (typeof NTApp !== "undefined" && NTApp.wireOpenChips) NTApp.wireOpenChips(build.out); }
function scheduleIndexSlice(build) {
  var runSlice = function () { indexBuildSlice(build); };
  if (typeof window !== "undefined" && window.requestIdleCallback) window.requestIdleCallback(runSlice);
  else if (typeof window !== "undefined" && window.setTimeout) window.setTimeout(runSlice, 0);
  else setTimeout(runSlice, 0);
}
function finishIndexBuild(build) {
  searchIndex = build.entries;
  searchIndexBuild = null; updateIndexStatus(build);
  if (build.out && build.parsed && !indexBuildStale(build.out)) renderTextResults(build.out, build.parsed, collectFromIndex(build.parsed)); scrollSoutIntoView(build.out);
}
function indexBuildSlice(build) {
  build.scheduled = false;
  if (build.cancelled || searchIndexBuild !== build) return;
  if (indexBuildStale(build.out)) { cancelSearchIndexBuild(); return; }
  var end = Math.min(build.next + INDEX_SLICE, build.total);
  while (build.next < end) { build.entries.push(indexEntryFor(build.refs[build.next])); build.next++; }
  build.done = build.next;
  if (build.next < build.total) { showIndexBuilding(build); build.scheduled = true; scheduleIndexSlice(build); return; }
  finishIndexBuild(build);
}
function ensureSearchIndex(out, parsed) {
  if (!searchIndexBuild) {
    var refs = indexSourceRefs();
    searchIndexBuild = { refs: refs, entries: [], next: 0, done: 0, total: refs.length, cancelled: false, out: out, parsed: parsed, scheduled: false, statusEl: null, statusWrap: null, cancelBtn: null, announceEl: null, lastAnnouncedPct: null, cancelWired: false };
  } else {
    searchIndexBuild.out = out;
    searchIndexBuild.parsed = parsed;
  }
  showIndexBuilding(searchIndexBuild); scrollSoutIntoView(searchIndexBuild.out);
  if (!searchIndexBuild.scheduled) { searchIndexBuild.scheduled = true; scheduleIndexSlice(searchIndexBuild); }
}
function highlightStemsOnSafe(safe, stems) {
  var pats = []; (stems || []).forEach(function (s) {
    if (pats.indexOf(s) < 0) pats.push(s);
    (SEARCH_SYNONYMS[s] || []).forEach(function (x) { if (pats.indexOf(x) < 0) pats.push(x); });
  }); if (!pats.length) return safe;
  pats.sort(function (a, b) { return b.length - a.length; });
  var rx = new RegExp("\\b(?:" + pats.map(escapeRegExpLit).join("|") + ")\\w*", "ig"); return safe.replace(rx, function (m, off, full) {
    return full.lastIndexOf("<", off) > full.lastIndexOf(">", off) ? m : "<mark>" + m + "</mark>";
  });
}
function highlightStems(text, stems) { return highlightStemsOnSafe(NTApp.esc(text), stems);
}
function highlightQuery(text, parsed) {
  if (!parsed || !parsed.phrases.length) {
    return highlightStems(text, parsed && parsed.rest ? (parsed.restStems || queryStems(parsed.rest)) : []); }
  var out = NTApp.esc(text);
  parsed.phrases.forEach(function (p, i) { out = highlightPhraseOnSafe(out, (parsed.phraseWords && parsed.phraseWords[i]) || p);
  });
  if (parsed.rest) out = highlightStemsOnSafe(out, parsed.restStems || queryStems(parsed.rest));
  return out; }
function highlight(text, q) {
  var safe = NTApp.esc(text);
  var eq = NTApp.esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!eq) return safe; return safe.replace(new RegExp("(" + eq + ")", "ig"), "<mark>$1</mark>");
}
function summaryResultsHtml(q) {
  if (!NTApp.CH_SUM) return ""; var parsed = q && typeof q === "object" ? q : splitQueryPhrases(q);
  var hits = [];
  NTApp.BOOKS.forEach(function (b) {
    if (hits.length >= 10) return; if (NTApp.state.searchFilter !== "All" && b.group !== NTApp.state.searchFilter) return;
    for (var ch = 1; ch <= NTApp.chapterCount(b.id); ch++) {
      var sum = NTApp.CH_SUM[b.id + "|" + ch] || "";
      if (verseMatchesQuery(sum, parsed)) hits.push({ book: b, ch: ch, sum: sum }); if (hits.length >= 10) return;
    }
  }); if (!hits.length) return "";
  var h = "<h3 style='margin-top:16px'>" + rT("search.summariesMatching", "Chapter summaries matching") + "</h3>";
  hits.forEach(function (x) {
    h += "<div class='result'><button type='button' data-schap='" + x.book.id + "|" + x.ch + "'>" +
      NTApp.esc(x.book.name + " " + x.ch) + "</button> <span class='muted'>" + highlightQuery(x.sum, parsed) + "</span></div>"; });
  return h;
}
function validRefTarget(r) {
  if (r.ch < 1 || r.ch > NTApp.chapterCount(r.book)) return false; if (!r.v) return true;
  return r.v >= 1 && r.v <= Object.keys(NTApp.verses(r.book, r.ch)).length;
}
function resolvedLabel(r) { var name = NTApp.bookById(r.book).name;
  return r.v ? name + " " + r.ch + ":" + r.v : name + " " + r.ch;
}
/* US-121: graceful Old Testament references (table: Name:maxChapters:aliases; digit, compact "Ps23", and spoken refs, chapter within count). */
function otNormKey(s) { var t = String(s || "").toLowerCase(); if (t.normalize) t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); return t.replace(/[^a-z0-9]/g, ""); }
var OT_BOOKS = "Genesis:50:gen|Exodus:40:ex,exod|Leviticus:27:lev|Numbers:36:num|Deuteronomy:34:deut,dt|Joshua:24:josh|Judges:21:judg|Ruth:4:rut|1 Samuel:31:1sam,1sa|2 Samuel:24:2sam,2sa|1 Kings:22:1ki|2 Kings:25:2ki|1 Chronicles:29:1chr|2 Chronicles:36:2chr|Ezra:10:ezr|Nehemiah:13:neh|Esther:10:est|Job:42:jb|Psalms:150:ps,psalm,psa,salmo,salmos|Proverbs:31:pro,prov|Ecclesiastes:12:eccl,ecc|Song of Solomon:8:song,sol,solomon|Isaiah:66:isa|Jeremiah:52:jer|Lamentations:5:lam|Ezekiel:48:ezek|Daniel:12:dan|Hosea:14:hos|Joel:3:jl|Amos:9:am|Obadiah:1:obad,ob|Jonah:4:jon|Micah:7:mic|Nahum:3:nah|Habakkuk:3:hab|Zephaniah:3:zeph|Haggai:2:hag|Zechariah:14:zech,zec|Malachi:4:mal"; var OT_LOOKUP = {};
OT_BOOKS.split("|").forEach(function (p) {
  var a = p.split(":"), e = { name: a[0], max: +a[1], key: otNormKey(a[0]) };
  OT_LOOKUP[e.key] = e; (a[2] || "").split(",").forEach(function (al) { if (al) OT_LOOKUP[otNormKey(al)] = e; }); });
function otBookKey(raw) {
  var toks = String(raw || "").split(/\s+/).filter(Boolean), pre = { first: "1", second: "2", third: "3", i: "1", ii: "2", iii: "3", "1": "1", "2": "2", "3": "3" };
  return toks.length > 1 && pre[toks[0]] ? pre[toks[0]] + otNormKey(toks.slice(1).join(" ")) : otNormKey(raw); }
function otEntryFor(raw) { return OT_LOOKUP[otBookKey(raw)] || null; }
function otRefOut(e, ch, v) { return e && ch >= 1 && ch <= e.max ? { name: e.name, key: e.key, ch: ch, v: v || null } : null; }
var OT_ONES = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
var OT_TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
function otSpokenAt(toks, i) {
  var t = toks[i]; if (t === undefined) return null; if (OT_TENS[t] !== undefined) { var v = OT_TENS[t]; i++; if (toks[i] !== undefined && OT_ONES[toks[i]] >= 1 && OT_ONES[toks[i]] <= 9) { v += OT_ONES[toks[i]]; i++; } return { v: v, n: i }; } if (OT_ONES[t] === undefined) return null; var one = OT_ONES[t]; i++; if (toks[i] !== "hundred" || !one) return { v: one, n: i }; i++; if (toks[i] === "and") i++; var rest = otSpokenAt(toks, i), hv = one * 100; if (rest) { hv += rest.v; i = rest.n; } return { v: hv, n: i };
}
function otSpokenRef(toks) {
  var skip = { chapter: 1, chapters: 1, verse: 1, verses: 1, ch: 1, v: 1, vs: 1 }; for (var s = 1; s < toks.length; s++) { var nums = [], i = s, ok = true; while (i < toks.length && ok) { if (skip[toks[i]]) { i++; continue; } var p = otSpokenAt(toks, i); if (!p) ok = false; else { nums.push(p.v); i = p.n; } } if (ok && nums.length >= 1 && nums.length <= 2) return { raw: toks.slice(0, s).join(" "), nums: nums }; } return null;
}
function otCleanQuery(q) {
  var t = NTApp.normalizeDigits ? NTApp.normalizeDigits(String(q)) : String(q); t = t.trim().toLowerCase(); if (t.normalize) t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  t = t.replace(/[\u2010-\u2015]/g, "-").replace(/([a-z])-([a-z])/g, "$1 $2").replace(/(\d)\.(\d)/g, "$1:$2").replace(/\.\s+/g, " ").replace(/\s*-\s*\d+\s*$/, "").replace(/[!?;.]+$/, "").replace(/\s+/g, " ").trim();
  return t.replace(/^(please\s+|go\s+|open\s+|turn\s+|show\s+|find\s+|read\s+)?(to\s+|the\s+)?/, "").replace(/^(gospel|book|epistle|letter)(\s+of)?\s+/, ""); }
function otDigitMatch(t) { return t.match(/^([123ivx]{0,3}\s*[a-z][a-z ]*?)\s*(\d+)(?::(\d+))?$/); }
function searchOtRef(q) {
  if (q === null || q === undefined) return null; var t = otCleanQuery(q), m = otDigitMatch(t);
  if (m) { var e1 = otEntryFor(m[1]); if (e1) return otRefOut(e1, +m[2], m[3] ? +m[3] : null); }
  var sp = otSpokenRef(t.split(/\s+/).filter(Boolean)); if (!sp) return null;
  var e2 = otEntryFor(sp.raw); return e2 ? otRefOut(e2, sp.nums[0], sp.nums.length > 1 ? sp.nums[1] : null) : null; }
var OT_GENERIC = [["MAT", 11, 28, "Matthew 11:28 — rest for the weary"], ["JHN", 14, 0, "John 14 — peace and home"], ["ROM", 8, 28, "Romans 8:28 — all things for good"], ["JHN", 3, 16, "John 3:16 — God so loved the world"]];
var OT_CURATED = { "psalms|23": [["JHN", 10, 11, "John 10:11 — the Good Shepherd"], ["REV", 7, 17, "Revelation 7:17 — the Lamb their shepherd"], ["LUK", 15, 0, "Luke 15 — the lost sheep"], ["MAT", 11, 28, "Matthew 11:28 — rest for the weary"]],
  "psalms|22": [["MAT", 27, 46, "Matthew 27:46 — Jesus cries Psalm 22:1"], ["MRK", 15, 34, "Mark 15:34 — the same cry in Mark"]], "psalms|91": [["MAT", 4, 6, "Matthew 4:6 — angels guard you (quoted there)"], ["JHN", 14, 27, "John 14:27 — peace, do not fear"]], "psalms|46": [["JHN", 14, 27, "John 14:27 — peace, do not fear"], ["PHP", 4, 6, "Philippians 4:6 — prayer instead of anxiety"]], "psalms|": [["JHN", 14, 27, "John 14:27 — peace, do not fear"], ["ROM", 8, 28, "Romans 8:28 — all things for good"], ["PHP", 4, 6, "Philippians 4:6 — prayer instead of anxiety"]],
  "isaiah|53": [["ACT", 8, 32, "Acts 8:32 — led like a sheep to slaughter"]], "isaiah|40": [["LUK", 3, 4, "Luke 3:4 — prepare the way"]], "isaiah|9": [["MAT", 4, 16, "Matthew 4:16 — a great light"]], "isaiah|61": [["LUK", 4, 18, "Luke 4:18 — good news to the poor"]], "isaiah|7": [["MAT", 1, 23, "Matthew 1:23 — Immanuel"]], "jeremiah|29": [["ROM", 8, 28, "Romans 8:28 — all things for good"], ["JHN", 14, 27, "John 14:27 — peace, do not fear"]], "genesis|1": [["JHN", 1, 1, "John 1:1 — in the beginning, the Word"], ["COL", 1, 15, "Colossians 1:15 — Christ above all creation"]],
  "genesis|15": [["ROM", 4, 3, "Romans 4:3 — Abraham believed God"]], "exodus|12": [["JHN", 19, 36, "John 19:36 — no bone broken"], ["1CO", 5, 7, "1 Corinthians 5:7 — Christ, our Passover"]], "daniel|7": [["REV", 1, 7, "Revelation 1:7 — coming with the clouds"]], "micah|5": [["MAT", 2, 6, "Matthew 2:6 — ruler from Bethlehem"]], "zechariah|9": [["MAT", 21, 5, "Matthew 21:5 — king on a donkey"]], "hosea|11": [["MAT", 2, 15, "Matthew 2:15 — out of Egypt"]], "habakkuk|2": [["ROM", 1, 17, "Romans 1:17 — live by faith"]] };
function otCuratedSugs(ot) { var raw = OT_CURATED[ot.key + "|" + ot.ch] || OT_CURATED[ot.key + "|"] || OT_GENERIC; return raw.map(function (a) { return { book: a[0], ch: a[1], v: a[2] || 0, label: a[3] }; }); }
function otSugOk(s) {
  if (!s || !NTApp.BOOKS || !NTApp.bookById(s.book) || s.ch < 1) return false;
  if (NTApp.chapterCount && s.ch > NTApp.chapterCount(s.book)) return false;
  if (!s.v) return true; if (NTApp.verseExists) return !!NTApp.verseExists(s.book, s.ch, s.v);
  return NTApp.verses ? s.v <= Object.keys(NTApp.verses(s.book, s.ch)).length : true;
}
function otNtLabel(id, ch, v) { return NTApp.bookById(id).name + " " + ch + (v ? ":" + v : ""); }
function otResolvedNtRef(s) { var r = NTApp.resolveRef ? NTApp.resolveRef(s) : null;
  if (r && !r.ot && !r.ambiguous && r.book && NTApp.bookById(r.book)) return { book: r.book, ch: r.ch, v: r.v || 0, label: otNtLabel(r.book, r.ch, r.v) };
  return null; }
function otFallbackNtRef(s) {
  var m = String(s).match(/^(.+?)\s+(\d+)(?:\s*:\s*(\d+))?/); if (!m || !NTApp.resolveBookId || !NTApp.bookById) return null;
  var id = NTApp.resolveBookId(m[1]); if (id && NTApp.bookById(id)) return { book: id, ch: +m[2], v: m[3] ? +m[3] : 0, label: otNtLabel(id, m[2], m[3]) };
  return null; }
function otParseNtRef(s) { return otResolvedNtRef(s) || otFallbackNtRef(s); }
function otQuoteSugFor(item, ot, m, seen) {
  var e = otEntryFor(m[1]); if (!e || e.key !== ot.key || +m[2] !== ot.ch) return null; var sug = otParseNtRef(item.nt); if (!sug || !otSugOk(sug)) return null;
  var k = sug.book + "|" + sug.ch + "|" + (sug.v || 0); if (seen[k]) return null;
  seen[k] = 1; sug.note = item.note || ""; return sug; }
function otQuoteMatches(item, ot, seen, out) { var rx = /([123 ]?[A-Za-z][A-Za-z ]*?)\s+(\d+)\s*:\s*(\d+)/g, m;
  while ((m = rx.exec(item.ot || "")) !== null) { var sug = otQuoteSugFor(item, ot, m, seen); if (sug) out.push(sug); } }
/* NT verses quoting/echoing an OT ref: NTApp.OT_QUOTES + NTApp.OT_QUOTE_TEXTS (NTApp.XREFS in meta.js is NT-to-NT only). */
function otQuoteSugs(ot) {
  var out = [], seen = {};
  (NTApp.OT_QUOTES || []).forEach(function (r) { otQuoteMatches({ nt: r[0], ot: r[1], note: r[2] }, ot, seen, out); });
  if (NTApp.OT_QUOTE_TEXTS) Object.keys(NTApp.OT_QUOTE_TEXTS).forEach(function (k) { otQuoteMatches(NTApp.OT_QUOTE_TEXTS[k], ot, seen, out); }); return out;
}
function otChipHtml(s) { return "<button type='button' class='chip' data-open='" + s.book + "|" + s.ch + (s.v ? "|" + s.v : "") + "'>" + NTApp.esc(s.label) + "</button> "; }
function otPickSugs(ot) {
  var quotes = otQuoteSugs(ot).filter(otSugOk).slice(0, 3), seen = {}, picked = [];
  quotes.forEach(function (s) { seen[s.book + "|" + s.ch + "|" + (s.v || 0)] = 1; picked.push(s); }); otCuratedSugs(ot).forEach(function (s) {
    if (picked.length >= 4 || !otSugOk(s)) return;
    var k = s.book + "|" + s.ch + "|" + (s.v || 0); if (!seen[k]) { seen[k] = 1; picked.push(s); }
  });
  return { quotes: quotes, picked: picked };
}
function tryReference(q) { if (!NTApp.resolveRef) return false;
  var r = NTApp.resolveRef(q);
  if (!r) { var ot0 = searchOtRef(q); return ot0 ? { otRef: ot0 } : false; }
  if (r.ot) { var otF = searchOtRef(q); if (otF) return { otRef: otF }; var otF2 = searchOtRef("Psalms " + r.ch); return otF2 ? { otRef: otF2 } : false; } if (r.ambiguous) return r;
  if (!validRefTarget(r)) return false;
  if (NTApp.toast) NTApp.toast(rT("search.openingPre", "Opening ") + resolvedLabel(r)); NTApp.openBook(r.book, r.ch, r.v);
  return true;
}
function searchRefOutcome(code, out) {
  if (code === true) return true; if (code && code.otRef) { out.innerHTML = searchOtNoteHtml(code.otRef); if (NTApp.wireOpenChips) NTApp.wireOpenChips(out); return true; }
  if (code && code.ambiguous) { out.innerHTML = searchAmbiguousHtml(code); NTApp.wireOpenChips(out); return true; }
  return false;
}
function searchRun(el, out) { var q = el.querySelector("#sq").value.trim().toLowerCase();
  NTApp.state.searchQ = q; if (q.length < 2) { out.innerHTML = "<p class='muted'>" + rT("search.type2", "Type at least 2 letters.") + "</p>"; return; } var parsed = splitQueryPhrases(q); if (parsed.phrases.length) { showTextResults(out, parsed); return; } if (!parsed.rest) { out.innerHTML = "<p class='muted'>" + rT("search.type2", "Type at least 2 letters.") + "</p>"; return; } var code = tryReference(parsed.rest); if (searchRefOutcome(code, out)) return; if (NTApp.resolveGoto) { var gr = NTApp.resolveGoto(parsed.rest); if (gr && (/\d/.test(parsed.rest) || gr.verse) && NTApp.openBook) { NTApp.openBook(gr.book, gr.ch, gr.verse); return; } } if (parsed.rest.length < 3) { out.innerHTML = "<p class='muted'>" + rT("search.type3", "Type at least 3 letters, or a reference like John 3.") + "</p>"; return; }
  showTextResults(out, parsed); }
NTApp.renderSearch = function () {
  cancelSearchIndexBuild();
  var el = document.getElementById("view-search"); el.innerHTML = "<h2 tabindex='-1'>" + rT("search.title", "Search every verse") + "</h2>" + (NTApp.topicChipsHtml ? NTApp.topicChipsHtml() : "") +
    "<p class='muted'>" + rT("search.help", "Try a word (love, faith, kingdom, grace, shepherd) or a reference (John 3, Romans 8:28 opens that chapter). Wrap words in &quot;double quotes&quot; for the exact phrase (&quot;born again&quot;). References can be abbreviated (Phil 4:13), slightly misspelled (Mathew 5), spoken (john three sixteen), or in Spanish or Arabic (Juan 3:16). Word forms count too: loved finds love, and faith also finds believe. Results cap at 200 - narrow your words or pick a group if you hit the cap.") + "</p>" +
    "<p class='row'><input type='text' id='sq' style='width:min(480px,100%)' placeholder='" + rT("search.placeholder", "Word, phrase, or reference...") + "' value='" +
    NTApp.esc(NTApp.state.searchQ) + "' aria-label='" + rT("search.inputAria", "Search text") + "' aria-describedby='searchQuoteHint'> " +
    "<button type='button' class='btn primary' id='sbtn'>" + rT("action.search", "Search") + "</button></p>" +
    "<p class='muted' id='searchQuoteHint'>" + rT("search.quoteHint", "Tip: put words in &quot;double quotes&quot; for an exact phrase — &quot;born again&quot; finds only those words together, in order. Add words outside the quotes, like &quot;born again&quot; Jesus, to require them too.") + "</p>" +
    filterChipsHtml() + "<div id='topicPanel'></div><div id='sout' aria-live='polite'>" + searchInitialHtml() + "</div>";
  var out = el.querySelector("#sout");
  function run() { searchRun(el, out); }
  el.querySelector("#sbtn").addEventListener("click", run);
  el.querySelector("#sq").addEventListener("keydown", function (e) { if (e.key === "Enter") run(); }); var sqT = null; el.querySelector("#sq").addEventListener("input", function () { window.clearTimeout(sqT); sqT = window.setTimeout(run, 300); });
  el.querySelectorAll("[data-filter]").forEach(function (c) {
    c.addEventListener("click", function () {
      NTApp.state.searchFilter = c.dataset.filter;
      NTApp.renderSearch(); var v = el.querySelector("#sq");
      if (v && NTApp.state.searchQ) {
        v.value = NTApp.state.searchQ; v.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      }
    });
  }); if (NTApp.wireTopicPaths) NTApp.wireTopicPaths(el); if (NTApp.wireOpenChips) NTApp.wireOpenChips(out);
  if (NTApp.state.searchQ) run();
};
function searchAmbiguousHtml(r) {
  var btns = ""; r.ambiguous.forEach(function (id) {
    if (r.ch > NTApp.chapterCount(id)) return;
    if (r.v && !NTApp.verseExists(id, r.ch, r.v)) return; var label = NTApp.bookById(id).name + " " + r.ch + (r.v ? ":" + r.v : "");
    btns += "<button type='button' class='chip' data-open='" + id + "|" + r.ch + (r.v ? "|" + r.v : "") + "'>" + NTApp.esc(label) + "</button> ";
  });
  if (!btns) return "<p class='muted'>" + rT("search.ambigPre", "That reference does not exist in any of those books (chapter ") + r.ch + (r.v ? rT("search.ambigVersePre", ", verse ") + r.v : "") + rT("search.ambigSuffix", "). Check the chapter number and try again, for example with the full book name.") + "</p>"; return "<p class='muted'>" + rT("search.ambigPick", "That abbreviation could be more than one book. Pick one:") + "</p><p class='row'>" + btns + "</p>";
}
function searchOtNoteHtml(ot) {
  if (!ot || !ot.key) return "<p><b>" + rT("search.otTitle", "That reference is Old Testament — this atlas covers the New Testament.") + "</b></p><p class='muted'>" + rT("search.otNoKey", "That reference cannot be opened here. Try a New Testament reference like John 3:16 in the search box above.") + "</p>";
  var ref = ot.name + " " + ot.ch + (ot.v ? ":" + ot.v : ""), got = otPickSugs(ot); if (!got.picked.length) return "<p><b>" + rT("search.otTitle", "That reference is Old Testament — this atlas covers the New Testament.") + "</b></p><p class='muted'>" + NTApp.esc(ref) + rT("search.otEmptySuffix", " is in the Old Testament, so it cannot be opened here. Try a New Testament reference like John 3:16 in the search box above.") + "</p>";
  var quoteChips = got.quotes.map(otChipHtml).join(""), cureChips = got.picked.slice(got.quotes.length).map(otChipHtml).join("");
  var h = "<p><b>" + rT("search.otTitle", "That reference is Old Testament — this atlas covers the New Testament.") + "</b></p>" + "<p class='muted'>" + NTApp.esc(ref) + rT("search.otNoteSuffix", " is in the Old Testament, so that reference cannot be opened here. The search box above still works — type a New Testament reference or word there.") + "</p>"; if (quoteChips) { h += "<p class='muted'>" + rT("search.otQuotesPre", "Where the New Testament quotes or echoes ") + NTApp.esc(ref) + ":</p><p class='row'>" + quoteChips + "</p>"; if (got.quotes[0] && got.quotes[0].note) h += "<p class='muted'>" + NTApp.esc(got.quotes[0].note) + "</p>"; }
  if (cureChips) h += "<p class='muted'>" + rT("search.otInstead", "New Testament passages to read instead:") + "</p><p class='row'>" + cureChips + "</p>";
  return h;
}
function searchPhraseHeadHtml(count, capNote, phrase) { if (!count) return "";
  return "<p class='muted'>" + count + capNote + rT("search.phraseResultsMid", " phrase result(s) for '") + NTApp.esc(phrase) + rT("search.phraseExactSuffix", "' — exact contiguous phrase") + "</p>";
}
function searchHeadHtml(count, capNote, parsed, q) {
  if (!parsed.phrases.length) { return "<p class='muted'>" + count + capNote + rT("search.resultsMid", " result(s) for '") + NTApp.esc(q) + "'</p>";
  }
  if (!parsed.rest && parsed.phrases.length === 1) return searchPhraseHeadHtml(count, capNote, parsed.phrases[0]); var phraseText = parsed.phrases.map(function (p) { return '"' + p + '"'; }).join(" ");
  if (!parsed.rest) {
    return "<p class='muted'>" + count + capNote + rT("search.phraseResultsMid", " phrase result(s) for '") + NTApp.esc(phraseText) + rT("search.phraseExactSuffix", "' — exact contiguous phrase") + "</p>";
  } return "<p class='muted'>" + count + capNote + rT("search.phraseResultsMid", " phrase result(s) for '") + NTApp.esc(phraseText) + "' + '" + NTApp.esc(parsed.rest) + rT("search.phrasePlusSuffix", "' — exact contiguous phrase plus every other word") + "</p>";
}
function searchInitialHtml() { var w = rT("search.initial", "No search yet. Try a word like kingdom, or a reference like Romans 8:28. Press / anywhere to jump here."); var a = "<p class='row'><button type='button' class='btn tonal' style='min-height:44px' data-open='JHN|1'>" + rT("search.openJohn1", "Open John 1") + "</button></p>"; return typeof NTApp.emptyStateHtml === "function" ? NTApp.emptyStateHtml("search", { why: w, actionHtml: a }) : "<p class='muted'>" + w + "</p>" + a; }
function searchNoResultsHtml(parsed, q) {
  var what = parsed.phrases.length ? "'" + parsed.phrases.join("' '") + "'" + (parsed.rest ? " + '" + parsed.rest + "'" : "") : "'" + q + "'";
  var tip = parsed.phrases.length ? rT("search.tipPhrasePre", "Try removing the quotes to search the words separately") + (parsed.rest ? rT("search.tipDrop", ", drop some words,") : "") + rT("search.tipSuffix", " or try shorter or different words.") : rT("search.tipPlain", "Try shorter or different words (one word instead of several), or a reference like John 3."); var st = " class='btn tonal' style='min-height:44px' data-r='";
  var fall = "<p class='muted'>" + rT("search.noResultsPre", "No results for ") + NTApp.esc(what) + ". " + tip + "</p>", act = "<p class='muted'>" + rT("search.startWithPassage", "Or start with a well-loved passage:") + "</p><p class='row'><button type='button'" + st + "JHN|1|'>John 1</button> <button type='button'" + st + "ROM|8|'>Romans 8</button> <button type='button'" + st + "MAT|5|'>Matthew 5</button></p>";
  if (typeof NTApp.emptyStateHtml === "function") return NTApp.emptyStateHtml("search", { why: rT("search.noResultsPre", "No results for ") + what + ". " + tip, actionHtml: act }); return fall + act;
}
function searchMissingBooks() { return NTApp.loadBookData && NTApp.bookDataLoaded && NTApp.NT_ORDER ? NTApp.NT_ORDER.filter(function (id) { return !NTApp.bookDataLoaded(id); }) : []; }
function searchBookName(id) { var b = NTApp.bookById ? NTApp.bookById(id) : null; return b && b.name ? b.name : id; }
function searchIncompleteHtml(failures, failedIds) { var tail = ""; if (failedIds && failedIds.length) { var names = failedIds.map(searchBookName).join(", "); var btns = failedIds.map(function (id) { return " <button type='button' class='btn tonal' data-fetch-book='" + NTApp.esc(id) + "'>" + rT("search.fetchPre", "Fetch ") + NTApp.esc(searchBookName(id)) + "</button>"; }).join(""); tail = rT("search.notDownloadedPre", " Not downloaded: ") + NTApp.esc(names) + "." + btns; } return "<p class='muted' role='status'>" + rT("search.incompletePre", "Results incomplete — ") + failures + rT("search.incompleteSuffix", " book(s) failed to load. Search again to retry the missing books.") + tail + "</p>"; }
function searchBooksStatusText(stage) { return rT("search.loadingBooksPre", "Loading book text to search… ") + stage.loaded + "/" + stage.total + rT("search.booksLoadedSuffix", " books loaded"); }
function updateSearchBooksStatus(stage) { if (stage.cancelled) return; var st = stage.statusEl;
  if (!st && stage.out && typeof stage.out.querySelector === "function") { try { st = stage.out.querySelector("[role='progressbar']"); stage.statusEl = st; } catch (e) { st = null; } }
  if (!st) { if (stage.out && typeof stage.out.innerHTML === "string") stage.out.innerHTML = "<div class='row'><span class='muted' role='progressbar' aria-live='off' aria-valuemin='0' aria-valuemax='" + stage.total + "' aria-valuenow='" + stage.loaded + "' aria-label='" + rT("search.loadingBooksAria", "Loading book text to search") + "'>" + searchBooksStatusText(stage) + "</span> <button type='button' class='btn tonal' data-books-cancel='1'>" + rT("action.cancel", "Cancel") + "</button></div>"; return; }
  if (typeof st.setAttribute === "function") { st.setAttribute("aria-valuemin", "0"); st.setAttribute("aria-valuemax", String(stage.total)); st.setAttribute("aria-valuenow", String(stage.loaded)); } st.textContent = searchBooksStatusText(stage); }
function cancelSearchBooksStage(stage) { stage.cancelled = true;
  if (!stage.out || indexBuildStale(stage.out)) return;
  try { stage.out.innerHTML = searchInitialHtml(); } catch (e) { stage.out.innerHTML = "<p class='muted'>" + rT("search.initial", "No search yet. Try a word like kingdom, or a reference like Romans 8:28. Press / anywhere to jump here.") + "</p>"; }
  if (typeof NTApp !== "undefined" && NTApp.wireOpenChips) NTApp.wireOpenChips(stage.out); }
function makeSearchBooksStatus(stage) { var doc = typeof document !== "undefined" ? document : null;
  if (!doc || typeof doc.createElement !== "function" || typeof stage.out.appendChild !== "function") return false;
  var wrap = doc.createElement("div"); wrap.setAttribute("class", "row");
  var st = doc.createElement("span"); if (typeof st.setAttribute !== "function" || typeof wrap.appendChild !== "function") return false;
  st.setAttribute("role", "progressbar"); st.setAttribute("aria-live", "off"); st.setAttribute("aria-valuemin", "0"); st.setAttribute("aria-label", rT("search.loadingBooksAria", "Loading book text to search")); st.setAttribute("class", "muted");
  var btn = doc.createElement("button"); btn.setAttribute("type", "button"); btn.setAttribute("class", "btn tonal"); btn.textContent = rT("action.cancel", "Cancel");
  if (btn.addEventListener) btn.addEventListener("click", function () { cancelSearchBooksStage(stage); });
  else btn.onclick = function () { cancelSearchBooksStage(stage); };
  wrap.appendChild(st); wrap.appendChild(btn); stage.statusWrap = wrap; stage.statusEl = st; stage.cancelBtn = btn; return true; }
function showSearchBooksHtml(stage) {
  stage.out.innerHTML = "<div class='row'><span class='muted' role='progressbar' aria-live='off' aria-valuemin='0' aria-valuemax='" + stage.total + "' aria-valuenow='" + stage.loaded + "' aria-label='" + rT("search.loadingBooksAria", "Loading book text to search") + "'>" + searchBooksStatusText(stage) + "</span> <button type='button' class='btn tonal' data-books-cancel='1'>" + rT("action.cancel", "Cancel") + "</button></div>";
  var q = typeof stage.out.querySelector === "function" ? function (sel) { return stage.out.querySelector(sel); } : function () { return null; };
  stage.statusEl = q("[role='progressbar']"); stage.cancelBtn = q("[data-books-cancel]");
  if (stage.cancelBtn && stage.cancelBtn.addEventListener) stage.cancelBtn.addEventListener("click", function () { cancelSearchBooksStage(stage); });
  updateSearchBooksStatus(stage); }
function showSearchBooksProgress(stage) { if (stage.cancelled || !stage.out) return;
  if (!stage.statusEl) { stage.out.innerHTML = ""; if (!makeSearchBooksStatus(stage)) { showSearchBooksHtml(stage); return; } }
  if (stage.statusWrap && stage.out.appendChild) stage.out.appendChild(stage.statusWrap); updateSearchBooksStatus(stage); }
function searchLoadBook(id) { try { return NTApp.loadBookData(id); } catch (e) { return Promise.reject(e); } }
function searchRenderIncomplete(out, parsed, failures, failedIds, fetchedNames) { var res = [];
  try { res = collectResults(parsed); } catch (e) { res = []; }
  renderTextResults(out, parsed, res, failures, { failedIds: failedIds, fetchedNames: fetchedNames }); }
function searchProceed(out, parsed, stage) { if (indexBuildStale(out)) return; if (stage && stage.cancelled) return;
  searchFetchedNote = stage && stage.fetchedIds && stage.fetchedIds.length ? stage.fetchedIds.map(searchBookName).join(", ") : "";
  if (stage && stage.failures > 0) { searchIndex = null; searchRenderIncomplete(out, parsed, stage.failures, stage.failedIds, searchFetchedNote ? searchFetchedNote.split(", ") : []); return; }
  if (searchIndex) renderTextResults(out, parsed, collectFromIndex(parsed)); else ensureShippedThen(out, parsed); }
function ensureSearchBooks(out, parsed) { var missing = searchMissingBooks(); var total = NTApp.NT_ORDER ? NTApp.NT_ORDER.length : 27;
  var stage = { cancelled: false, failures: 0, failedIds: [], fetchedIds: [], loaded: total - missing.length, total: total, out: out, parsed: parsed, statusEl: null, statusWrap: null, cancelBtn: null };
  showSearchBooksProgress(stage);
  Promise.all(missing.map(function (id) { return Promise.resolve(searchLoadBook(id)).then(function () { stage.loaded++; stage.fetchedIds.push(id); updateSearchBooksStatus(stage); }, function () { stage.failures++; stage.failedIds.push(id); updateSearchBooksStatus(stage); }); })).then(function () { searchProceed(out, parsed, stage); }); }
function showTextResults(out, q, phrase) { var parsed = q && typeof q === "object" ? q : splitQueryPhrases(phrase ? '"' + phrase + '"' : q), missing = NTApp.loadBookData ? searchMissingBooks() : [];
  if (searchIndex && !missing.length) { renderTextResults(out, parsed, collectFromIndex(parsed)); return; } if (!missing.length && shippedReady()) { var sres = collectFromShipped(parsed); if (sres) { renderTextResults(out, parsed, sres); return; } } if (missing.length) { ensureSearchBooks(out, parsed); return; } searchIndex = null; ensureShippedThen(out, parsed); }
function searchFetchedNames(extra) { var names = (extra && extra.fetchedNames && extra.fetchedNames.length) ? extra.fetchedNames : (searchFetchedNote ? searchFetchedNote.split(", ").filter(Boolean) : []); searchFetchedNote = ""; return names; }
function wireFetchButtons(out, parsed) { out.querySelectorAll("[data-fetch-book]").forEach(function (btn) { btn.addEventListener("click", function () { var id = btn.getAttribute("data-fetch-book"); btn.disabled = true; btn.textContent = rT("search.fetchingPre", "Fetching ") + searchBookName(id) + "…"; Promise.resolve(searchLoadBook(id)).then(function () { showTextResults(out, parsed); }, function () { btn.disabled = false; btn.textContent = rT("search.fetchPre", "Fetch ") + searchBookName(id) + rT("search.fetchAgainSuffix", " again"); if (NTApp.toast) NTApp.toast(searchBookName(id) + rT("search.fetchStillSuffix", " still could not be downloaded — check your connection and try again.")); }); }); }); }
function renderTextResults(out, parsed, res, failures, extra) {
  var qText = parsed.phrases.length && !parsed.rest ? parsed.phrases.join(" ") : (parsed.rest || parsed.phrases.join(" "));
  var fetchedNames = searchFetchedNames(extra);
  var fetchedHtml = fetchedNames.length ? "<p class='muted' role='status'>" + rT("search.fetchedPre", "Fetched to search: ") + NTApp.esc(fetchedNames.join(", ")) + rT("search.fetchedSuffix", " (these books were not downloaded before this search; they are now available offline).") + "</p>" : "";
  var capNote = res.length >= 200 ? rT("search.capNote", "+ (cap reached - narrow the words or pick a group)") : ""; var html = (failures > 0 ? searchIncompleteHtml(failures, extra && extra.failedIds) : "") + fetchedHtml + searchHeadHtml(res.length, capNote, parsed, qText);
  res.forEach(function (r) {
    var short = r.t.length > 180 ? r.t.slice(0, 180) + "..." : r.t; html += "<div class='result'><button type='button' data-r='" + r.id + "|" + r.ch + "|" + r.v + "'>" +
      NTApp.esc(NTApp.refText(r.id, +r.ch, +r.v)) + "</button><span>" + highlightQuery(short, parsed) + "</span></div>";
  });
  var summaryHtml = summaryResultsHtml(parsed);
  if (!res.length && !summaryHtml) html += searchNoResultsHtml(parsed, qText); html += summaryHtml;
  out.innerHTML = html;
  out.querySelectorAll("[data-r]").forEach(function (btn) {
    btn.addEventListener("click", function () { var p = btn.dataset.r.split("|");
      NTApp.openBook(p[0], +p[1], p[2] ? +p[2] : undefined);
    }); });
  out.querySelectorAll("[data-schap]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var p = btn.dataset.schap.split("|"); NTApp.openBook(p[0], +p[1]);
    });
  });
  wireFetchButtons(out, parsed);
}
