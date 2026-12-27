"use strict";
/* US-051 go-to resolver: abbreviations, typos, spoken and roman references.
   Reuses NTApp.BOOKS / NTApp.resolveBookId / NTApp.refAmbiguous from meta.js+util.js
   when loaded; falls back to small local maps otherwise. NT books only: an
   Old Testament book name resolves to null (never fuzzy-matched into the NT).
   API: NTApp.resolveGoto(text, ctx?) -> {book, ch, verse?} | null
        NTApp.gotoSuggestions(text, ctx?) -> up to 5 {label, book, ch, verse?}
   ctx may be a book id/name string or {book|bookId|currentBook|id: ...};
   it only supplies the book for bare references like "3:16" or "three sixteen". */
(function () {
  var root = typeof window !== "undefined" ? window : globalThis;
  root.NTApp = root.NTApp || {};
  var NTApp = root.NTApp;

  var ONES = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  var TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  var PREFIX_WORDS = { one: "1", two: "2", three: "3", first: "1", second: "2", third: "3", i: "1", ii: "2", iii: "3" };
  var FAMILY = { john: ["1JN", "2JN", "3JN"], corinthians: ["1CO", "2CO"], thessalonians: ["1TH", "2TH"], timothy: ["1TI", "2TI"], peter: ["1PE", "2PE"] };
  var AMBIG = { cor: ["1CO", "2CO"], thes: ["1TH", "2TH"], thess: ["1TH", "2TH"], tim: ["1TI", "2TI"], pet: ["1PE", "2PE"], phil: ["PHP", "PHM"] };
  var ABBREV = {
    mat: "MAT", mt: "MAT", matt: "MAT", mrk: "MRK", mk: "MRK", luk: "LUK", lk: "LUK", lu: "LUK",
    jhn: "JHN", jn: "JHN", joh: "JHN", act: "ACT", rom: "ROM", ro: "ROM",
    "1co": "1CO", "2co": "2CO", "1cor": "1CO", "2cor": "2CO", gal: "GAL", ga: "GAL", eph: "EPH", ep: "EPH",
    php: "PHP", phlm: "PHM", phm: "PHM", col: "COL", co: "COL",
    "1th": "1TH", "2th": "2TH", "1thes": "1TH", "2thes": "2TH", "1thess": "1TH", "2thess": "2TH",
    "1ti": "1TI", "2ti": "2TI", "1tim": "1TI", "2tim": "2TI", tit: "TIT", heb: "HEB", he: "HEB",
    jas: "JAS", ja: "JAS", "1pe": "1PE", "2pe": "2PE", "1pet": "1PE", "2pet": "2PE", "1p": "1PE", "2p": "2PE",
    "1jn": "1JN", "2jn": "2JN", "3jn": "3JN", "1jhn": "1JN", "2jhn": "2JN", "3jhn": "3JN",
    "1joh": "1JN", "2joh": "2JN", "3joh": "3JN", jud: "JUD", jde: "JUD", rev: "REV", re: "REV", rv: "REV", apoc: "REV",
    actsoftheapostles: "ACT", actsapostles: "ACT"
  };
  var OT_NAMES = "genesis|exodus|leviticus|numbers|deuteronomy|joshua|judges|ruth|1samuel|2samuel|1kings|2kings|1chronicles|2chronicles|ezra|nehemiah|esther|job|psalms|psalm|proverbs|ecclesiastes|songofsolomon|songsolomon|isaiah|jeremiah|lamentations|ezekiel|daniel|hosea|joel|amos|obadiah|jonah|micah|nahum|habakkuk|zephaniah|haggai|zech­ariah|malachi";
  var OT_ABBREV = "gen|ex|exod|lev|lv|num|nu|deut|dt|josh|jos|judg|rut|sam|sa|ki|chr|ezr|neh|est|ps|psa|pro|pr|eccl|ecc|song|sol|isa|jer|lam|ezek|dan|hos|obad|mic|nah|hab|zeph|hag|zech|mal";
  var OT_KEYS = {};
  (OT_NAMES + "|" + OT_ABBREV).split("|").forEach(function (k) { OT_KEYS[normKey(k)] = 1; });
  var MAXCH = {};
  "MAT:28 MRK:16 LUK:24 JHN:21 ACT:28 ROM:16 1CO:16 2CO:13 GAL:6 EPH:6 PHP:4 COL:4 1TH:5 2TH:3 1TI:6 2TI:4 TIT:3 PHM:1 HEB:13 JAS:5 1PE:5 2PE:3 1JN:5 2JN:1 3JN:1 JUD:1 REV:22".split(/\s+/).forEach(function (p) {
    var kv = p.split(":"); MAXCH[kv[0]] = +kv[1];
  });

  function normKey(s) {
    var t = String(s == null ? "" : s).toLowerCase();
    if (t.normalize) t = t.normalize("NFD").replace(/[̀-ͯ]/g, "");
    return t.replace(/[^a-z0-9\u0621-\u064a\u066e-\u06d3]/g, "");
  }
  function normalizeDigitsLocal(s) {
    if (typeof NTApp.normalizeDigits === "function") return NTApp.normalizeDigits(s);
    return String(s).replace(/[\u0660-\u0669\u06f0-\u06f9]/g, function (c) {
      var code = c.charCodeAt(0);
      return String(code <= 0x669 ? code - 0x660 : code - 0x6f0);
    });
  }
  function books() { return (NTApp.BOOKS && NTApp.BOOKS.length) ? NTApp.BOOKS : []; }
  function bookName(id) {
    try {
      var b = typeof NTApp.bookById === "function" ? NTApp.bookById(id) : null;
      if (b && b.name) return b.name;
    } catch (e) { /* fall through */ }
    for (var i = 0; i < books().length; i++) if (books()[i].id === id) return books()[i].name;
    return id;
  }
  function maxChapters(id) {
    try {
      if (NTApp.NT && typeof NTApp.chapterCount === "function") {
        var n = NTApp.chapterCount(id);
        if (n > 0) return n;
      }
    } catch (e) { /* NT data not loaded: use local map */ }
    return MAXCH[id] || 0;
  }
  var exactCache = { forBooks: null, idx: null };
  function indexBook(bs, idx, i) {
    idx[normKey(bs[i].name)] = bs[i].id;
    idx[String(bs[i].id).toLowerCase()] = bs[i].id;
    if (NTApp.ES_NAMES && NTApp.ES_NAMES.length === bs.length && NTApp.ES_NAMES[i]) idx[normKey(NTApp.ES_NAMES[i])] = bs[i].id;
    if (NTApp.AR_NAMES && NTApp.AR_NAMES.length === bs.length && NTApp.AR_NAMES[i]) idx[normKey(NTApp.AR_NAMES[i])] = bs[i].id;
  }
  function indexBooks(bs) {
    var idx = {}, i;
    for (i = 0; i < bs.length; i++) indexBook(bs, idx, i);
    return idx;
  }
  function mergeNamedIndex(idx) {
    var k;
    if (NTApp.NAME_INDEX) for (k in NTApp.NAME_INDEX) idx[normKey(k)] = NTApp.NAME_INDEX[k];
  }
  function mergeAbbrev(idx) {
    var k;
    for (k in ABBREV) if (!idx[k]) idx[k] = ABBREV[k];
  }
  function exactIndex() {
    var bs = books();
    if (exactCache.idx && exactCache.forBooks === bs) return exactCache.idx;
    var idx = indexBooks(bs);
    mergeNamedIndex(idx);
    mergeAbbrev(idx);
    exactCache = { forBooks: bs, idx: idx };
    return idx;
  }
  function lev(a, b) {
    var prev = [], cur = [], i, j;
    for (i = 0; i <= b.length; i++) prev.push(i);
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
      prev = cur;
    }
    return prev[b.length];
  }
  function fuzzyBookId(key) {
    if (key.length < 4) return null;
    var limit = key.length >= 8 ? 2 : 1, best = null, bestD = limit + 1, bs = books(), i;
    for (i = 0; i < bs.length; i++) {
      var cand = [normKey(bs[i].name), normKey(bs[i].id)];
      if (NTApp.ES_NAMES && NTApp.ES_NAMES.length === bs.length) cand.push(normKey(NTApp.ES_NAMES[i] || ""));
      for (var j = 0; j < cand.length; j++) {
        if (cand[j].length < 4) continue;
        var d = lev(key, cand[j]);
        if (d < bestD) { bestD = d; best = bs[i].id; }
      }
    }
    return best;
  }
  function numberedId(key) {
    var m = key.match(/^([123])(.+)$/);
    if (!m) return null;
    var fam = FAMILY[m[2]] || AMBIG[m[2]];
    return fam ? (fam[+m[1] - 1] || null) : null;
  }
  function bookTokensOf(tokens) {
    return tokens.filter(function (t) { return t !== "of" && t !== "the"; });
  }
  function keyVariants(bt) {
    var joined = bt.join(""), out = [joined];
    if (bt.length > 1 && PREFIX_WORDS[bt[0]]) out.push(PREFIX_WORDS[bt[0]] + bt.slice(1).join(""));
    return out;
  }
  function isOtBook(bt) {
    var vs = keyVariants(bt.length ? bt : []);
    for (var i = 0; i < vs.length; i++) if (OT_KEYS[vs[i]]) return true;
    return bt.length === 1 && !!OT_KEYS[bt[0]];
  }
  function resolveExactId(bt) {
    var idx = exactIndex(), vs = keyVariants(bt), i;
    for (i = 0; i < vs.length; i++) if (idx[vs[i]]) return idx[vs[i]];
    for (i = 0; i < vs.length; i++) { var nid = numberedId(vs[i]); if (nid) return nid; }
    return null;
  }
  function ambiguousFor(bt) {
    var raw = bt.join(" ");
    try {
      if (typeof NTApp.refAmbiguous === "function") {
        var a = NTApp.refAmbiguous(raw);
        if (a && a.length) return a;
      }
    } catch (e) { /* use local maps */ }
    var key = normKey(raw);
    if (AMBIG[key]) return AMBIG[key];
    if (FAMILY[key] && !exactIndex()[key]) return FAMILY[key];
    return null;
  }
  function fuzzyAmbiguousFor(bt) {
    var key = normKey(bt.join(""));
    if (key.length < 5 || /\d/.test(key)) return null;
    var limit = key.length >= 8 ? 2 : 1, maps = [AMBIG, FAMILY], found = null, bestD = limit + 1, i, k, d;
    for (i = 0; i < maps.length; i++) for (k in maps[i]) {
      if (k.length < 5) continue;
      d = lev(key, k);
      if (d >= 1 && d < bestD) { bestD = d; found = maps[i][k]; }
    }
    return bestD <= limit ? found : null;
  }
  function resolveFuzzyId(bt) {
    var raw = bt.join(" ");
    try {
      if (typeof NTApp.resolveBookId === "function") {
        var id = NTApp.resolveBookId(raw);
        if (id) return id;
        if (bt.length > 1 && PREFIX_WORDS[bt[0]]) return NTApp.resolveBookId(PREFIX_WORDS[bt[0]] + " " + bt.slice(1).join(" "));
        return null;
      }
    } catch (e) { /* use local fuzzy */ }
    var vs = keyVariants(bt);
    for (var i = 0; i < vs.length; i++) { var f = fuzzyBookId(vs[i]); if (f) return f; }
    return null;
  }
  function romanValue(tok) {
    if (!/^(m{0,3})(cm|cd|d?c{0,3})(xc|xl|l?x{0,3})(ix|iv|v?i{0,3})$/.test(tok) || !tok) return 0;
    var vals = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 }, total = 0, prev = 0, i;
    for (i = tok.length - 1; i >= 0; i--) {
      var v = vals[tok[i]];
      total += v < prev ? -v : v;
      if (v > prev) prev = v;
    }
    return total >= 1 && total <= 200 ? total : 0;
  }
  function has(map, tok) { return Object.prototype.hasOwnProperty.call(map, tok); }
  function parseSpokenAt(tokens, i) {
    var t = tokens[i];
    if (t === undefined) return null;
    if (has(TENS, t)) {
      var tv = TENS[t]; i++;
      if (tokens[i] !== undefined && has(ONES, tokens[i]) && ONES[tokens[i]] >= 1 && ONES[tokens[i]] <= 9) { tv += ONES[tokens[i]]; i++; }
      return { v: tv, n: i };
    }
    if (!has(ONES, t)) return null;
    var one = ONES[t]; i++;
    if (tokens[i] !== "hundred" || !one) return { v: one, n: i };
    i++;
    if (tokens[i] === "and") i++;
    var rest = parseSpokenAt(tokens, i), hv = one * 100;
    if (rest) { hv += rest.v; i = rest.n; }
    return { v: hv, n: i };
  }
  function parseNumberAt(tokens, i) {
    var t = tokens[i];
    if (/^\d+$/.test(t)) return { v: +t, n: i + 1 };
    var spoken = parseSpokenAt(tokens, i);
    if (spoken && spoken.v > 0) return spoken;
    var r = romanValue(t);
    return r ? { v: r, n: i + 1 } : null;
  }
  var NUM_SKIP = { chapter: 1, chapters: 1, verse: 1, verses: 1, ch: 1, v: 1, vs: 1 };
  function parseNumberSeq(tokens) {
    var nums = [], colon = false, i = 0;
    while (i < tokens.length) {
      var t = tokens[i];
      if (NUM_SKIP[t]) { i++; continue; }
      if (t === ":") {
        if (colon || nums.length !== 1) return null;
        colon = true; i++; continue;
      }
      var p = parseNumberAt(tokens, i);
      if (!p) return null;
      nums.push(p.v); i = p.n;
    }
    if (!nums.length || nums.length > 2 || (colon && nums.length !== 2)) return null;
    return nums;
  }
  function tokenize(text) {
    var s = normalizeDigitsLocal(String(text)).trim().toLowerCase();
    if (s.normalize) s = s.normalize("NFD").replace(/[̀-ͯ]/g, "");
    s = s.replace(/['’]s\b/g, "").replace(/(\d)\.(\d)/g, "$1:$2");
    s = s.replace(/:/g, " : ").replace(/[-\u2010-\u2015]/g, " ");
    s = s.replace(/[.!?;,()\[\]{}"']/g, " ");
    var tokens = s.split(/\s+/).filter(Boolean);
    var lead = { go: 1, open: 1, turn: 1, to: 1, show: 1, find: 1, read: 1, please: 1, the: 1 };
    while (tokens.length && lead[tokens[0]]) tokens.shift();
    while (tokens.length && (tokens[0] === "gospel" || tokens[0] === "epistle" || tokens[0] === "book" || tokens[0] === "letter")) {
      tokens.shift();
      if (tokens[0] === "of") tokens.shift();
    }
    return tokens;
  }
  function ctxRawValue(ctx) {
    if (typeof ctx === "object") return ctx.book || ctx.bookId || ctx.currentBook || ctx.current || ctx.id || null;
    return null;
  }
  function ctxRaw(ctx) {
    if (typeof ctx === "string" || typeof ctx === "number") return String(ctx);
    return ctxRawValue(ctx);
  }
  function ctxUpperId(raw) {
    var up = String(raw).toUpperCase(), bs = books(), i;
    for (i = 0; i < bs.length; i++) if (bs[i].id === up) return up;
    return null;
  }
  function ctxBookId(ctx) {
    if (!ctx) return null;
    var raw = ctxRaw(ctx);
    if (!raw) return null;
    var up = ctxUpperId(raw);
    if (up) return up;
    var bt = bookTokensOf(tokenize(String(raw)));
    return bt.length ? (resolveExactId(bt) || resolveFuzzyId(bt)) : null;
  }
  function candidateScore(c) {
    return (c.exact ? 10 : c.amb ? 6 : 3) + (c.nums ? c.nums.length : 0) + (c.bookToks.length > 1 ? 1 : 0) - (c.bare ? 2 : 0);
  }
  function hasTrailingDigit(bt) {
    for (var ti = 1; ti < bt.length; ti++) if (/^\d+$/.test(bt[ti])) return true;
    return false;
  }
  function numsForRest(rest) {
    return rest.length ? parseNumberSeq(rest) : null;
  }
  function bareCandidate(bt, nums, ctxBook) {
    if (bt.length) return null;
    if (ctxBook && nums) return { bookToks: bt, nums: nums, id: ctxBook, amb: null, exact: true, bare: true };
    return null;
  }
  function pickBookId(bt, amb, exact) {
    if (!amb && !exact) amb = fuzzyAmbiguousFor(bt);
    var id = amb ? null : (exact || resolveFuzzyId(bt));
    return { id: id, amb: amb };
  }
  function bookCandidate(bt, nums) {
    if (isOtBook(bt)) return null;
    var amb = ambiguousFor(bt), exact = resolveExactId(bt);
    var picked = pickBookId(bt, amb, exact);
    if (!picked.amb && !picked.id) return null;
    if (!nums && !picked.amb && !exact && bt.length > 1) return null;
    return { bookToks: bt, nums: nums, id: picked.id, amb: picked.amb, exact: !!exact && !picked.amb, bare: false };
  }
  function candidateForSlice(tokens, s, ctxBook) {
    var bt = bookTokensOf(tokens.slice(0, s));
    if (hasTrailingDigit(bt)) return null;
    var rest = tokens.slice(s);
    var nums = numsForRest(rest);
    if (rest.length && !nums) return null;
    if (!bt.length) return bareCandidate(bt, nums, ctxBook);
    return bookCandidate(bt, nums);
  }
  function parseCandidates(tokens, ctxBook) {
    var out = [], s;
    for (s = 0; s <= tokens.length; s++) {
      var c = candidateForSlice(tokens, s, ctxBook);
      if (c) out.push(c);
    }
    out.sort(function (a, b) { return candidateScore(b) - candidateScore(a); });
    return out;
  }
  function refOutOfRange(ch, v) {
    return ch < 1 || (v !== undefined && v < 1);
  }
  function chapterOverflow(id, ch, v) {
    var max = maxChapters(id);
    if (max > 0 && ch > max) {
      if (max === 1 && v === undefined) return { book: id, ch: 1, verse: ch };
      return null;
    }
    return undefined;
  }
  function validateRef(id, nums) {
    if (!id) return null;
    if (!nums || !nums.length) return { book: id, ch: 1 };
    var ch = nums[0], v = nums.length > 1 ? nums[1] : undefined;
    if (refOutOfRange(ch, v)) return null;
    var over = chapterOverflow(id, ch, v);
    if (over !== undefined) return over;
    if (v !== undefined && NTApp.verseExists && !NTApp.verseExists(id, ch, v)) return null;
    var out = { book: id, ch: ch };
    if (v !== undefined) out.verse = v;
    return out;
  }
  function pickAmbiguous(amb, nums) {
    if (!nums || !nums.length) return amb[0];
    var ch = nums[0], i, max;
    for (i = 0; i < amb.length; i++) { max = maxChapters(amb[i]); if (!max || max >= ch) return amb[i]; }
    for (i = 0; i < amb.length; i++) if (maxChapters(amb[i]) === 1 && nums.length === 1) return amb[i];
    return null;
  }
  function finalizeCandidate(c) {
    if (c.amb) return validateRef(pickAmbiguous(c.amb, c.nums), c.nums);
    return validateRef(c.id, c.nums);
  }
  function labelOf(r) {
    return bookName(r.book) + " " + r.ch + (r.verse !== undefined ? ":" + r.verse : "");
  }
  function withLabel(r) {
    if (!r) return null;
    var out = { label: labelOf(r), book: r.book, ch: r.ch };
    if (r.verse !== undefined) out.verse = r.verse;
    return out;
  }
  function pushUnique(list, seen, r) {
    if (!r) return;
    var k = r.book + "|" + r.ch + "|" + (r.verse === undefined ? "" : r.verse);
    if (seen[k]) return;
    seen[k] = 1;
    list.push(withLabel(r));
  }
  function familySiblings(id) {
    var out = [], famKeys = Object.keys(FAMILY), i;
    for (i = 0; i < famKeys.length; i++) {
      var fam = FAMILY[famKeys[i]];
      if (fam.indexOf(id) >= 0) out = out.concat(fam.filter(function (x) { return x !== id; }));
    }
    if (id === "JHN") out = out.concat(FAMILY.john);
    return out;
  }
  function fuzzyAlternatives(bt, nums) {
    var key = normKey(bt.join("")), scored = [], bs = books(), i;
    for (i = 0; i < bs.length; i++) {
      var d = Math.min(lev(key, normKey(bs[i].name)), lev(key, normKey(bs[i].id)));
      var lim = key.length >= 8 ? 2 : 1;
      if (d <= lim && candIdUnused(bs[i].id, scored)) scored.push({ id: bs[i].id, d: d, order: i });
    }
    scored.sort(function (a, b) { return a.d - b.d || a.order - b.order; });
    var out = [];
    for (i = 0; i < scored.length; i++) { var r = validateRef(scored[i].id, nums); if (r) out.push(r); }
    return out;
  }
  function candIdUnused(id, scored) {
    for (var i = 0; i < scored.length; i++) if (scored[i].id === id) return false;
    return true;
  }
  function collectCandidates(text, ctx) {
    if (typeof text !== "string" && typeof text !== "number") return null;
    var str = String(text).trim();
    if (!str) return null;
    var tokens = tokenize(str);
    if (!tokens.length) return null;
    return { tokens: tokens, cands: parseCandidates(tokens, ctxBookId(ctx)) };
  }

  NTApp.resolveGoto = function (text, ctx) {
    try {
      var got = collectCandidates(text, ctx);
      if (!got) return null;
      for (var i = 0; i < got.cands.length; i++) {
        var r = finalizeCandidate(got.cands[i]);
        if (r) return r;
      }
      return null;
    } catch (e) { return null; }
  };
  function pushValidated(list, seen, ids, nums) {
    for (var i = 0; i < ids.length; i++) pushUnique(list, seen, validateRef(ids[i], nums));
  }
  function pushRefs(list, seen, refs) {
    for (var i = 0; i < refs.length; i++) pushUnique(list, seen, refs[i]);
  }
  function addAmbiguousSuggestions(out, seen, top) {
    if (!top.amb) return;
    pushValidated(out, seen, top.amb, top.nums);
  }
  function addFuzzySuggestions(out, seen, top) {
    if (top.exact || top.amb || top.bare || !top.bookToks.length) return;
    pushRefs(out, seen, fuzzyAlternatives(top.bookToks, top.nums));
  }
  function wantsSiblings(out, top) {
    if (!out.length) return false;
    if (!top.nums || !top.nums.length) return true;
    return ["JHN", "1JN", "2JN", "3JN"].indexOf(out[0].book) >= 0 && top.exact;
  }
  function addSiblingSuggestions(out, seen, top) {
    if (!wantsSiblings(out, top)) return;
    pushValidated(out, seen, familySiblings(out[0].book), top.nums);
  }
  NTApp.gotoSuggestions = function (text, ctx) {
    try {
      var got = collectCandidates(text, ctx);
      if (!got || !got.cands.length) return [];
      var out = [], seen = {}, top = got.cands[0];
      pushUnique(out, seen, finalizeCandidate(top));
      addAmbiguousSuggestions(out, seen, top);
      addFuzzySuggestions(out, seen, top);
      addSiblingSuggestions(out, seen, top);
      return out.slice(0, 5);
    } catch (e) { return []; }
  };
})();
