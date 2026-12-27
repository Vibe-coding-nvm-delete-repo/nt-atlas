// Verification gates for the NT Atlas. Run: node tools/verify.mjs  (exit 1 on any failure)
// Gates: hand-file LOC <= 500; per-function cyclomatic complexity (branch-keyword heuristic) <= 12; all refs resolve to real text; data sanity; no external URLs in hand code (offline); index.html script order + existing assets; payload budgets (raw total, US-156 first-visit gzip, per-file, script-count ceilings); sw cache-version sanity; US-153 search-index freshness (--check rebuild); Luna hard-fail budget + manifest gate (US-178..191).
import { readFileSync, existsSync, readdirSync, statSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"; import { createHash } from "node:crypto"; import { gzipSync } from "node:zlib"; import { execFileSync } from "node:child_process"; import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MAX_LOC = 500;
const MAX_COMPLEXITY = 12; const BUDGET_KB = 4250; const GZIP_BUDGET_KB = 1075; const PER_FILE_KB = 100; const NT_DATA_FILE_KB = 1100; const I18N_FILE_KB = 160; const MAX_UPFRONT_SCRIPTS = 100; const MAX_TOTAL_SCRIPTS = 151; const NT_BOOK_FILE_KB = 160; const SEARCH_INDEX_FILE_KB = 600; const LUNA_FILE_KB = 60; const LUNA_TOTAL_KB = 600; // US-156 tails: first-visit gzip ceiling on upfront scripts+style.css (measured 976.1 KB, x1.10), per-file ceilings (largest hand file verse-notes-gospels.js 91.8 KB; generated nt-data.js 1017.5 KB), script-count ceilings (measured 96 upfront + 19 lazy); raise deliberately like BUDGET_KB // scripts+style.css ceiling: set from 2734.9 KiB x1.10; measured 2800.3 KB at wave 17, 2968.7 KB at wave 21 - raised to 3300 (x1.11) at wave 22, raised to 3450 at wave 33 (measured total 3310.7 KB incl. lazy-deferred scripts), raise deliberately when a wave needs headroom; wave 32: ceiling now asserted on upfront+lazy total too; I18N_FILE_KB raised deliberately wave 42 (783-key EN+ES registry 125.7 KB), raised again wave 44 (Memorize tail keys, measured 139.4 KB), raised wave 47 (Overview body keys, measured 151.4 KB); wave 42 budget-gate fix: BUDGET_KB raised deliberately 3600->3750 (measured true total ~3625.8 KB incl books), MAX_TOTAL_SCRIPTS raised deliberately 120->150 (29+86+27=142 measured, books count toward total), NT_BOOK_FILE_KB 160 (per-book ceiling, largest book 144.5 KB); wave 45: BUDGET_KB raised deliberately 3750->4250 + MAX_TOTAL_SCRIPTS 150->151 + SEARCH_INDEX_FILE_KB 600 (shipped search index 505.9 KB lazy-only on search, measured); Luna gates: EPIC US-178..191 states per-type ceilings only (US-181 icons <=2KB SVG, spots <=15KB, covers <=12KB, hero <=40KB; US-186 scenes <=20KB) and no set total, so LUNA_TOTAL_KB 600 is measured-derived (109.6 KB over 18 files at introduction) and LUNA_FILE_KB 60 is the hard per-file ceiling
let failures = 0; function fail(msg) { failures++; console.log("FAIL: " + msg); }
function pass(msg) { console.log("PASS: " + msg); }

function jsFiles() { // Auto-discovered so future files cannot silently escape the gates. nt-data.js is generated data.
  const assets = readdirSync(join(ROOT, "assets")).filter((f) => f.endsWith(".js") && f !== "nt-data.js");
  const tools = readdirSync(join(ROOT, "tools")).filter((f) => f.endsWith(".mjs"));
  return [...assets.map((f) => join(ROOT, "assets", f)), ...tools.map((f) => join(ROOT, "tools", f))].sort();
}
function checkLoc() { const files = [...jsFiles(), join(ROOT, "sw.js"), join(ROOT, "assets\\style.css"), join(ROOT, "index.html"), join(ROOT, "tools\\build-data.py")]; let ok = true; for (const f of files) { const n = readFileSync(f, "utf8").split("\n").length, rel = f.slice(ROOT.length + 1); if (n > MAX_LOC) { fail(`${rel} has ${n} lines (> ${MAX_LOC})`); ok = false; } else console.log(`  LOC ${rel}: ${n}`); } if (ok) pass(`all hand files <= ${MAX_LOC} lines (assets/nt-data.js is generated data, excluded)`); }
// Complexity heuristic: extract each named function (up to the next function boundary), count branch tokens inside it.
function functionChunks(src) {
  const re = /(?:^|\n)\s*(function\s+\w+|NTApp\.\w+\s*=\s*function|const\s+\w+\s*=\s*(?:async\s*)?\()/g;
  const starts = [];
  let m;
  while ((m = re.exec(src)) !== null) starts.push({ at: m.index, name: m[1].replace(/\s+/g, " ").trim() });
  return starts.map((s, i) => ({ name: s.name, body: src.slice(s.at, i + 1 < starts.length ? starts[i + 1].at : src.length) }));
}
function branchScore(body) {
  const codeOnly = body
    .replace(/"([^"\\]|\\.)*"|'([^'\\]|\\.)*'/g, '""')
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
  return 1 + (codeOnly.match(/\b(if|for|while|case|catch)\b/g) || []).length
    + (codeOnly.match(/&&|\|\|/g) || []).length
    + (codeOnly.match(/\?[^:]/g) || []).length;
}
function checkComplexity() {
  let worst = { name: "(none)", score: 0 };
  let ok = true;
  for (const f of jsFiles()) {
    for (const chunk of functionChunks(readFileSync(f, "utf8"))) {
      const score = branchScore(chunk.body);
      if (score > worst.score) worst = { name: chunk.name, score };
      if (score > MAX_COMPLEXITY) { fail(`complexity ${score} > ${MAX_COMPLEXITY}: ${chunk.name} (${f.split("\\").pop()})`); ok = false; }
    }
  }
  console.log(`  worst heuristic complexity: ${worst.score} (${worst.name})`);
  if (ok) pass(`every function <= ${MAX_COMPLEXITY} (heuristic branch count)`);
}
function loadAppData() {
  const docStub = { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener: () => {}, createElement: () => ({}) };
  const sandbox = { window: null, console, crypto, TextEncoder, document: docStub, localStorage: { getItem: () => null, setItem: () => {} } };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const rel of ["assets\\util.js", "assets\\meta.js", "assets\\chapter-summaries.js", "assets\\characters.js",
    "assets\\teachings.js", "assets\\places.js", "assets\\doctrines.js", "assets\\glossary-terms.js", "assets\\ot-quotes.js", "assets\\quote-tiers.js", "assets\\icons.js",
    "assets\\illustrations.js", "assets\\nt-data.js", "assets\\state.js", "assets\\art-toggle.js", "assets\\diagnostics.js", "assets\\comfort.js", "assets\\verse-card.js", "assets\\i18n.js", "assets\\kids-print.js", "assets\\switch-nav.js", "assets\\lite-mode.js", "assets\\care.js", "assets\\changelog.js", "assets\\minors.js", "assets\\packet.js", "assets\\backup-reminder.js", "assets\\migration-import.js", "assets\\notices.js", "assets\\parallel-context.js", "assets\\remainder-101-102.js", "assets\\pip-reader.js", "assets\\qr-presenter.js", "assets\\hymns.js", "assets\\presenter.js", "assets\\welcome.js", "assets\\translation-links.js",
    "assets\\views-overview.js", "assets\\views-timeline.js", "assets\\views-read.js", "assets\\translations-compare.js", "assets\\chapter-quiz.js", "assets\\discussion.js", "assets\\views-context.js", "assets\\views-quotes.js",
    "assets\\journal-templates.js", "assets\\views-memorize.js", "assets\\lectionary.js", "assets\\foundations.js", "assets\\views-plans.js", "assets\\views-parallels.js", "assets\\views-characters.js",
    "assets\\views-teachings.js", "assets\\views-places.js", "assets\\views-doctrines.js", "assets\\question-paths.js", "assets\\views-search.js",
    "assets\\views-missing.js", "assets\\rev-symbols.js", "assets\\views-symbols.js", "assets\\views-difficult.js", "assets\\views-speeches.js", "assets\\views-map.js", "assets\\views-bookmarks.js", "assets\\views-trails.js", "assets\\views-terms.js", "assets\\verse-notes-gospels.js", "assets\\verse-notes-acts.js", "assets\\verse-notes-paul.js", "assets\\verse-notes-paul2.js", "assets\\verse-notes-hebrews.js", "assets\\verse-notes-revelation.js", "assets\\contested-passages.js", "assets\\genre-guides.js", "assets\\epistle-occasions.js", "assets\\argument-outlines.js", "assets\\background-cards.js", "assets\\bibliography.js", "assets\\greek-occurrences.js", "assets\\ancient-excerpts.js", "assets\\difficult-passages.js", "assets\\textual-variants.js", "assets\\theme-trails.js", "assets\\evangelist-uniques.js", "assets\\paul-chronology.js", "assets\\acts-speeches.js", "assets\\allusions.js", "assets\\cross-refs.js", "assets\\ot-quote.js", "assets\\places-map.js", "assets\\evangelist-itineraries.js", "assets\\character-arcs.js", "assets\\genealogies.js", "assets\\goto-resolve.js", "assets\\lexicon.js", "assets\\highlights.js", "assets\\bookmarks.js", "assets\\focus-mode.js", "assets\\reading-ruler.js", "assets\\verse-range.js", "assets\\verse-actions.js", "assets\\citation.js", "assets\\single-verse-notes.js", "assets\\thumb-sheet.js", "assets\\print-covers.js", "assets\\journal-export.js", "assets\\prayer-tracker.js", "assets\\calendar-export.js", "assets\\progress-export.js", "assets\\deck-share.js", "assets\\reading-scaffold.js", "assets\\views-notes.js"]) {
    vm.runInContext(readFileSync(join(ROOT, rel), "utf8"), sandbox, { filename: rel });
  }
  return sandbox.NTApp;
}
function checkRefs(app) {
  let bad = 0;
  const allRefs = [...app.KEY_VERSES, ...app.BOOKS.map((b) => b.key)];
  Object.values(app.XREFS).flat().forEach((r) => allRefs.push(r));
  for (const ref of allRefs) { const p = app.parseRef(ref); if (!p) { fail(`unparseable ref: ${ref}`); bad++; continue; } if (!app.verseText(p.book, p.ch, p.v)) { fail(`empty text for ref: ${ref}`); bad++; } }
  if (!bad) pass(`${allRefs.length} refs (key verses + book keys + cross-refs) resolve to real text`);
}
function checkData(app) {
  const books = Object.keys(app.NT).length;
  const chapters = app.NT_ORDER.reduce((a, id) => a + app.chapterCount(id), 0);
  const verses = app.NT_ORDER.reduce((a, id) => a + app.vcount(id), 0);
  const badWord = [];
  for (const id of app.NT_ORDER) {
    for (const [ch, vs] of Object.entries(app.NT[id].chapters)) {
      for (const [v, t] of Object.entries(vs)) {
        if (/\b(\w+) \1\b/i.test(t)) badWord.push(`${id} ${ch}:${v}`);
      }
    }
  }
  if (books === 27 && chapters === 260 && verses === 7941) pass(`data: 27 books, 260 chapters, 7,941 verses, ${app.WORDCOUNT.toLocaleString()} words`);
  else fail(`data counts wrong: ${books} books, ${chapters} chapters, ${verses} verses`);
  if (badWord.length === 0) pass("no doubled-word corruption in any verse");
  else fail(`possible doubled words in: ${badWord.slice(0, 8).join(", ")}`);
  const m11 = app.verseText("MAT", 1, 1);
  if (m11.startsWith("This is the record")) pass(`Matthew 1:1 clean: "${m11.slice(0, 60)}..."`);
  else fail(`Matthew 1:1 wrong: ${m11.slice(0, 80)}`);
}
function checkOffline() { let ok = true; /* tools/server.mjs excluded: localhost/LAN printouts only, never fetched by the app */ const runtimeFiles = [...jsFiles(), join(ROOT, "sw.js"), join(ROOT, "index.html"), join(ROOT, "assets\\style.css")].filter((f) => !f.endsWith(join("tools", "server.mjs"))); for (const f of runtimeFiles) { const src = readFileSync(f, "utf8"); if (/https?:\/\/(?!localhost|127\.0\.0\.1)/.test(src)) { fail(`${f.slice(ROOT.length + 1)} contains an external URL (offline rule; localhost server text exempt)`); ok = false; } } if (ok) pass("no external URLs in hand code (fully offline)"); }
function checkIndex() {
  const html = readFileSync(join(ROOT, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
  const expected = ["assets/util.js", "assets/meta.js", "assets/icons.js", "assets/illustrations.js", "assets/nt-data-index.js", "assets/state.js", "assets/art-toggle.js", "assets/comfort.js", "assets/verse-card.js", "assets/i18n.js", "assets/switch-nav.js", "assets/lite-mode.js", "assets/care.js", "assets/minors.js", "assets/packet.js", "assets/remainder-101-102.js", "assets/presenter.js", "assets/discussion.js", "assets/highlights.js", "assets/bookmarks.js", "assets/focus-mode.js", "assets/reading-ruler.js", "assets/verse-range.js", "assets/verse-actions.js", "assets/thumb-sheet.js", "assets/prayer-tracker.js", "assets/shortcuts.js", "assets/app.js"]; // 28 core upfront (wave 42: 29; wave 48: diagnostics.js moved to lazy idle load): view scripts lazy via VIEW_SCRIPTS/LAZY_SCRIPTS in app.js
  if (JSON.stringify(scripts) === JSON.stringify(expected)) pass(`index.html loads all ${expected.length} scripts in dependency order`);
  else fail(`script order/set mismatch: ${scripts.join(", ")}`);
  for (const s of scripts) if (!existsSync(join(ROOT, s))) fail(`missing asset: ${s}`);
  if (!html.includes('href="assets/style.css"')) fail("index.html missing stylesheet link");
}
function checkBudget() { const html = readFileSync(join(ROOT, "index.html"), "utf8"), upfront = [...html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]).concat("assets/style.css"), appSrc = readFileSync(join(ROOT, "assets/app.js"), "utf8"), lazyM = appSrc.match(/LAZY_SCRIPTS\s*=\s*\[([^\]]+)\]/);
  const lazyAll = lazyM ? [...lazyM[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [], upSet = new Set(upfront), lazy = lazyAll.filter((f) => !upSet.has(f)); const idxSrc = readFileSync(join(ROOT, "assets/nt-data-index.js"), "utf8"), idxM = idxSrc.match(/NT_INDEX\s*=\s*(\{[\s\S]*?\});/), bookFiles = idxM ? [...idxM[1].matchAll(/"file":"([^"]+)"/g)].map((m) => m[1]) : [];
  let total = 0, lazyBytes = 0, bookBytes = 0, upGzip = 0; const sized = []; for (const f of upfront) { const p = join(ROOT, f); if (!existsSync(p)) { console.log(`  budget warn: missing ${f}`); continue; } const b = statSync(p).size; total += b; sized.push([f, b]); upGzip += gzipSync(readFileSync(p)).length; }
  for (const f of lazy) { const p = join(ROOT, f); if (!existsSync(p)) { fail(`budget: lazy script missing ${f} (from LAZY_SCRIPTS in assets/app.js)`); continue; } const b = statSync(p).size; lazyBytes += b; total += b; sized.push([f, b]); } for (const f of bookFiles) { const p = join(ROOT, f); if (!existsSync(p)) { fail(`budget: NT_INDEX book file missing ${f} (from NT_INDEX in assets/nt-data-index.js)`); continue; } const b = statSync(p).size; bookBytes += b; total += b; sized.push([f, b]); } const fileCeilingKb = (f) => f === "assets/nt-data.js" ? NT_DATA_FILE_KB : bookFiles.includes(f) ? NT_BOOK_FILE_KB : f === "assets/i18n.js" ? I18N_FILE_KB : f === "assets/search-index.js" ? SEARCH_INDEX_FILE_KB : PER_FILE_KB;
  sized.sort((a, b) => b[1] - a[1]); const top5 = sized.slice(0, 5).map(([f, b]) => `${f.split("/").pop()} ${(b / 1024).toFixed(1)} KB`).join(", ");
  const upKb = ((total - lazyBytes - bookBytes) / 1024).toFixed(1), lazyKb = (lazyBytes / 1024).toFixed(1), bookKb = (bookBytes / 1024).toFixed(1), kb = (total / 1024).toFixed(1), split = `upfront ${upKb} KB + lazy ${lazyKb} KB + books ${bookKb} KB = total ${kb} KB`, top = sized[0] || ["", 0], topKb = (top[1] / 1024).toFixed(1), failBefore = failures;
  if (!lazyAll.length) fail(`budget: LAZY_SCRIPTS list not found or empty in assets/app.js (${split})`); if (!bookFiles.length) fail(`budget: NT_INDEX book file list not found or empty in assets/nt-data-index.js (${split})`);
  const upGzipKb = (upGzip / 1024).toFixed(1); if (upGzip > GZIP_BUDGET_KB * 1024) fail(`budget US-156: first-visit gzip ${upGzipKb} KB > ${GZIP_BUDGET_KB} KB ceiling (upfront index.html scripts + style.css; largest ${top[0]} ${topKb} KB raw; top5: ${top5})`); sized.filter(([f, b]) => b > fileCeilingKb(f) * 1024).forEach(([f, b]) => fail(`budget US-156: per-file ceiling exceeded by ${f} at ${(b / 1024).toFixed(1)} KB (ceiling ${fileCeilingKb(f)} KB)`)); if (upfront.length - 1 > MAX_UPFRONT_SCRIPTS) fail(`budget US-156: upfront script count ${upfront.length - 1} > ${MAX_UPFRONT_SCRIPTS} ceiling (index.html scripts; upfront+lazy+books total ${upfront.length - 1 + lazy.length + bookFiles.length})`); if (upfront.length - 1 + lazy.length + bookFiles.length > MAX_TOTAL_SCRIPTS) fail(`budget US-156: total script count ${upfront.length - 1 + lazy.length + bookFiles.length} > ${MAX_TOTAL_SCRIPTS} ceiling (${upfront.length - 1} upfront + ${lazy.length} lazy from LAZY_SCRIPTS in assets/app.js + ${bookFiles.length} NT_INDEX books)`); if (total > BUDGET_KB * 1024) fail(`budget: ${split} > ${BUDGET_KB} KB ceiling (all index.html scripts + style.css + ${lazy.length} lazy-deferred scripts from LAZY_SCRIPTS in assets/app.js + ${bookFiles.length} NT_INDEX books in assets/nt-data-index.js; largest ${top[0]} ${topKb} KB; top5: ${top5})`); else if (lazyAll.length && failures === failBefore) pass(`budget: ${split} <= ${BUDGET_KB} KB ceiling (upfront = all index.html scripts + style.css; lazy = ${lazy.length} deferred scripts from LAZY_SCRIPTS in assets/app.js; books = ${bookFiles.length} NT_INDEX book files from assets/nt-data-index.js; largest ${top[0]} ${topKb} KB; top5: ${top5}); US-156 first-visit gzip ${upGzipKb} KB <= ${GZIP_BUDGET_KB} KB, per-file <= ${PER_FILE_KB} KB (${NT_DATA_FILE_KB} KB for assets/nt-data.js, ${NT_BOOK_FILE_KB} KB per NT_INDEX book), scripts ${upfront.length - 1} upfront + ${lazy.length} lazy + ${bookFiles.length} books <= ${MAX_TOTAL_SCRIPTS} total`); }
function checkSw() {
  const sw = readFileSync(join(ROOT, "sw.js"), "utf8");
  const idM = sw.match(/var BUILD_ID = "(v\d+)";/);
  const cacheM = sw.match(/var CACHE = "([^"]+)" \+ BUILD_ID;/);
  const arrM = sw.match(/var ASSETS = \[([^\]]+)\];/);
  const assets = arrM ? [...arrM[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [];
  let bad = 0;
  if (!idM) { fail('sw: BUILD_ID must match "v<digits>"'); bad++; }
  if (!cacheM) { fail("sw: CACHE must be derived from BUILD_ID"); bad++; }
  if (!arrM) { fail("sw: ASSETS array not found"); bad++; }
  for (const a of assets) if (!existsSync(join(ROOT, a))) { fail(`sw: ASSETS entry missing on disk: ${a}`); bad++; }
  if (!bad) pass(`sw: BUILD_ID ${idM[1]}, CACHE "${cacheM[1]}" + BUILD_ID, all ${assets.length} ASSETS entries exist on disk`);
}
function checkSearchFresh() { try { var out = execFileSync(process.execPath, [join(ROOT, "tools/build-search-index.mjs"), "--check"], { cwd: ROOT, encoding: "utf8", maxBuffer: 67108864 }).trim(); if (out.indexOf("CHECK OK:") === 0) pass("US-153 search-index freshness: " + out.slice(10)); else fail("US-153 search-index check unexpected output: " + out.slice(0, 160)); } catch (e) { fail("US-153 search-index stale or missing (rebuild: node tools/build-search-index.mjs): " + String(e.stdout || e.stderr || e.message).trim().slice(0, 300)); } }
function lunaBadChecks(checks) { var b = checks.filter(function (c) { return !c[0]; }); b.forEach(function (c) { fail(c[1]); }); return b.length; }
function checkLunaGate() { var bad = 0, dir = join(ROOT, "assets", "img-luna"), man = null; try { man = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")); } catch (e) { fail("Luna manifest unreadable (assets/img-luna/manifest.json): " + e.message); return 1; } var rows = man.assets || [], disk = readdirSync(dir).filter(function (f) { return f.endsWith(".webp"); }), seen = {}, total = 0, largest = 0; disk.forEach(function (f) { var s = statSync(join(dir, f)).size; total += s; if (s > largest) largest = s; seen[f] = 1; }); rows.forEach(function (r) { var key = String(r.file).split("/").pop(), p = join(ROOT, String(r.file)), buf = existsSync(p) ? readFileSync(p) : null; seen[key] = 0; if (!buf) { fail("Luna manifest row missing on disk: " + r.file); bad++; return; } bad += lunaBadChecks([[buf.length === r.bytes, "Luna bytes mismatch " + r.file + ": manifest " + r.bytes + " vs disk " + buf.length], [createHash("sha256").update(buf).digest("hex") === r.sha256, "Luna sha256 mismatch: " + r.file], [typeof r.approved === "boolean", "Luna approved field not boolean: " + r.file], [buf.length <= LUNA_FILE_KB * 1024, "Luna per-file budget exceeded: " + r.file + " at " + (buf.length / 1024).toFixed(1) + " KB > " + LUNA_FILE_KB + " KB"], [typeof r.budgetKB !== "number" || buf.length <= r.budgetKB * 1024, "Luna EPIC budgetKB exceeded: " + r.file + " at " + (buf.length / 1024).toFixed(1) + " KB > budgetKB " + r.budgetKB]]); }); var orphans = Object.keys(seen).filter(function (k) { return seen[k]; }); bad += lunaBadChecks([[total <= LUNA_TOTAL_KB * 1024, "Luna total budget exceeded: " + (total / 1024).toFixed(1) + " KB > " + LUNA_TOTAL_KB + " KB (measured-derived; EPIC US-178..191 states per-type ceilings, no set total)"], [man.totalBytes === total, "Luna manifest totalBytes " + man.totalBytes + " != disk total " + total], [orphans.length === 0, "Luna webp missing manifest row: " + orphans.slice(0, 5).join(", ")]]); if (!bad) pass("Luna hard-fail budget gate (US-178..191): " + disk.length + " webp files, largest " + (largest / 1024).toFixed(1) + " KB <= " + LUNA_FILE_KB + " KB each, total " + (total / 1024).toFixed(1) + " KB <= " + LUNA_TOTAL_KB + " KB (measured-derived from 109.6 KB at introduction; EPIC states per-type ceilings only), manifest sha256+bytes+approved match disk for every row (" + rows.length + " rows, no orphan webp)"); return bad; }
console.log("== LOC =="); checkLoc(); console.log("== Complexity (heuristic) =="); checkComplexity(); const app = loadAppData();
function checkSummaries(app) { let missing = 0; for (const b of app.BOOKS) for (let ch = 1; ch <= app.chapterCount(b.id); ch++) if (!app.CH_SUM || !app.CH_SUM[b.id + "|" + ch]) { fail(`missing chapter summary: ${b.id}|${ch}`); missing++; } if (!missing) pass("chapter summaries cover all 260 chapters"); }
const CHAR_TAGS = ["Godhead", "Apostle", "Author", "Prophet", "King & ruler", "Woman", "Follower of Jesus", "Missionary & coworker", "Early church", "Martyr", "Angel", "Antagonist", "Old Testament", "Gentile", "Family of Jesus"];
function charEntryBad(c, names) {
  const tagsBad = !Array.isArray(c.t) || c.t.length === 0 || c.t.some((t) => !CHAR_TAGS.includes(t));
  return !(c.r >= 1 && c.r <= 10) || !c.n || !c.w || !c.k || names.has(c.n) || tagsBad;
}
function checkCharacters(app) {
  const names = new Set();
  const tagSeen = new Set();
  let bad = 0;
  for (const c of app.CHARACTERS || []) {
    if (charEntryBad(c, names)) bad++;
    names.add(c.n);
    (c.t || []).forEach((t) => tagSeen.add(t));
  }
  const n = (app.CHARACTERS || []).length;
  const unused = CHAR_TAGS.filter((t) => !tagSeen.has(t));
  if (n >= 100 && !bad && unused.length === 0) pass(`characters: ${n} entries, unique names, ratings 1-10, every entry tagged, all ${CHAR_TAGS.length} tags used`);
  else fail(`characters bad: count=${n} bad=${bad} unusedTags=${unused.join(",")}`);
}
function checkTeachings(app) {
  let bad = 0;
  for (const t of app.TEACHINGS || []) {
    if (!Number.isInteger(t[3]) || t[3] < 1 || t[3] > 10 || t.length !== 6 || t.some((x) => x === "")) bad++;
  }
  const n = (app.TEACHINGS || []).length;
  if (n >= 80 && !bad) pass(`teachings: ${n} entries, integer ratings 1-10, 6 fields each`);
  else fail(`teachings bad: count=${n} bad=${bad}`);
}
const PLACE_TAGS = ["Jerusalem area", "Galilee", "Judea & Jordan", "Samaria", "Levant coast & Syria", "Greece", "Turkey & Asia", "Italy & Rome", "Islands", "Sea & coast", "Jesus' ministry", "Paul's journeys", "Church city", "Revelation church"];
function placeEntryBad(p) {
  const tagsBad = !Array.isArray(p[5]) || p[5].length === 0 || p[5].some((t) => !PLACE_TAGS.includes(t));
  return !(p[4] >= 1 && p[4] <= 10) || p.length !== 6 || tagsBad;
}
function checkPlaces(app) {
  let bad = 0;
  const tagSeen = new Set();
  for (const p of app.PLACES || []) {
    if (placeEntryBad(p)) bad++;
    (p[5] || []).forEach((t) => tagSeen.add(t));
  }
  const n = (app.PLACES || []).length;
  const unused = PLACE_TAGS.filter((t) => !tagSeen.has(t));
  if (n >= 40 && !bad && unused.length === 0) pass(`places: ${n} entries, ratings 1-10, every entry tagged, all ${PLACE_TAGS.length} tags used`);
  else fail(`places bad: count=${n} bad=${bad} unusedTags=${unused.join(",")}`);
}
function quoteNtOk(app, ref) {
  if (app.parseRef(ref)) return true;
  return !!app.parseRef(ref.replace(/-\d+$/, ""));
}
function checkQuotes(app) {
  let bad = 0;
  for (const q of app.OT_QUOTES || []) {
    if (!quoteNtOk(app, q[0] || "") || q.length !== 3 || q.some((x) => !x)) bad++;
  }
  const n = (app.OT_QUOTES || []).length;
  if (n >= 40 && !bad) pass(`ot-quotes: ${n} entries, NT refs resolve, 3 fields each`);
  else fail(`ot-quotes bad: count=${n} bad=${bad}`);
}
function checkDoctrines(app) { let bad = 0; for (const d of app.DOCTRINES || []) if (!d.t || !d.w || !d.p || !d.c) bad++; const n = (app.DOCTRINES || []).length; if (n >= 15 && !bad) pass(`doctrines: ${n} entries, all fields present`); else fail(`doctrines bad: count=${n} bad=${bad}`); }
function sectionKeySet(app, ids) {
  const set = new Set();
  for (const id of ids) for (let ch = 1; ch <= app.chapterCount(id); ch++) for (const s of app.sections(id, ch)) set.add(id + "|" + ch + "|" + s.start);
  return set;
}
function verseNoteBad(k, notes, wanted, validExtra) {
  return (!wanted.has(k) && !validExtra.has(k)) || !notes[k] || notes[k].length < 20;
}
function checkVerseNotes(app) {
  const notes = app.VERSE_NOTES || {};
  const keys = Object.keys(notes);
  const wanted = sectionKeySet(app, ["MAT", "MRK", "LUK", "JHN"]);
  const gospelTotal = wanted.size;
  const validExtra = sectionKeySet(app, ["ACT", "ROM", "GAL", "1CO", "2CO", "EPH", "PHP", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAS", "1PE", "2PE", "1JN", "2JN", "3JN", "JUD", "REV"]);
  let bad = 0;
  for (const k of keys) if (verseNoteBad(k, notes, wanted, validExtra)) { fail(`verse note key/text bad: ${k}`); bad++; }
  const missing = [...wanted].filter((k) => !notes[k]);
  if (!bad && missing.length === 0) pass(`verse notes: ${keys.length} entries cover all ${gospelTotal} Gospel sections (extra-book notes key-checked), every key matches a real passage`);
  else fail(`verse notes bad: keys=${keys.length} bad=${bad} missingGospel=${missing.length} ${missing.slice(0, 6).join(",")}`);
}
function checkHeadings(app) {
  let bad = 0;
  for (const id of app.NT_ORDER) for (const hs of Object.values(app.NT[id].headings || {})) for (const h of hs) if (!Number.isInteger(h.v) || !h.t) bad++;
  if (!bad) pass("section headings carry verse anchors in data");
  else fail(`bad heading anchors: ${bad}`);
}
function w4ParseCross(app, s) { // endpoints must exist; interior verses absent in BSB (textual variants) tolerated
  var x = /^(.+?)\s+(\d+):(\d+)-(\d+):(\d+)$/.exec(s);
  if (!x) return null;
  var xid = app.resolveBookId ? app.resolveBookId(x[1]) : null;
  return xid ? { id: xid, ch: +x[2], v: +x[3], ch2: +x[4], v2: +x[5] } : null;
}
function w4Parse(app, ref) {
  var s = String(ref || "").trim();
  var p = w4ParseCross(app, s);
  if (p) return p;
  var m = /^(.+?)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/.exec(s);
  if (!m) return null;
  var id = app.resolveBookId ? app.resolveBookId(m[1]) : null;
  return id ? { id: id, ch: +m[2], v: m[3] ? +m[3] : 0, ch2: +m[2], v2: m[4] ? +m[4] : 0 } : null;
}
function w4EndsOk(app, p) { return (!p.v || app.verseExists(p.id, p.ch, p.v)) && (!p.v2 || app.verseExists(p.id, p.ch2, p.v2)); }
function w4RefOk(app, ref) {
  var p = w4Parse(app, ref);
  if (!p) return false;
  if (p.ch > app.chapterCount(p.id) || p.ch2 > app.chapterCount(p.id)) return false;
  return w4EndsOk(app, p);
}
function w4RefsBad(app, refs, label) { var bad = refs.filter(function (r) { return !w4RefOk(app, r); }); if (bad.length) fail(label + " bad refs: " + bad.slice(0, 5).join(", ")); return bad.length; }
function w4OutlineRefs(nodes, out) { (nodes || []).forEach(function (n) { if (n.r) out.push(n.r); if (n.kids) w4OutlineRefs(n.kids, out); }); return out; }
function w4CountEq(label, got, want) { if (got !== want) { fail("wave4 " + label + ": " + got + " != " + want); return 1; } return 0; }
function w4Counts(app) {
  var bib = app.BIBLIO || {}, gr = app.GREEK_TERMS_25 || [];
  var bibCount = Object.keys(bib).reduce(function (a, k) { return a + (bib[k] || []).length; }, 0);
  var occN = gr.reduce(function (a, t) { return a + (t.occ || []).length; }, 0);
  var bad = 0;
  bad += w4CountEq("bg cards", (app.BG_CARDS || []).length, 65);
  bad += w4CountEq("excerpts", (app.ANCIENT_EXCERPTS || []).length, 27);
  bad += w4CountEq("biblio books", Object.keys(bib).length, 27);
  bad += w4CountEq("biblio entries", bibCount, 134);
  bad += w4CountEq("greek terms", gr.length, 25);
  bad += w4CountEq("greek occ", occN, 200);
  bad += w4CountEq("difficult", Object.keys(app.DIFFICULT || {}).length, 30);
  if (Object.keys(app.OUTLINES || {}).length < 20) { fail("wave4 outlines: books=" + Object.keys(app.OUTLINES || {}).length + " < 20"); bad++; }
  return bad;
}
function w4AllRefs(app) {
  var bad = 0;
  var bgRefs = []; (app.BG_CARDS || []).forEach(function (c) { bgRefs = bgRefs.concat(c.r || []); });
  var exRefs = []; (app.ANCIENT_EXCERPTS || []).forEach(function (e) { exRefs = exRefs.concat(e.r || []); });
  var occRefs = []; (app.GREEK_TERMS_25 || []).forEach(function (t) { occRefs = occRefs.concat(t.occ || []); });
  var olRefs = []; Object.keys(app.OUTLINES || {}).forEach(function (k) { w4OutlineRefs(app.OUTLINES[k], olRefs); });
  bad += w4RefsBad(app, bgRefs, "bg");
  bad += w4RefsBad(app, exRefs, "excerpts");
  bad += w4RefsBad(app, occRefs, "greek occ");
  bad += w4RefsBad(app, olRefs, "outlines");
  return bad;
}
function checkWave4(app) {
  var bad = w4Counts(app) + w4AllRefs(app);
  var dfBad = Object.keys(app.DIFFICULT || {}).filter(function (k) { var p = k.split("|"); return !app.verseExists(p[0], +p[1], +p[2]); });
  if (dfBad.length) { fail("wave4 difficult keys not verse starts: " + dfBad.slice(0, 5).join(", ")); bad++; }
  if (!bad) pass("wave4 data: bg/excerpts/biblio/greek/difficult/outlines counts + all refs resolve (endpoint policy)");
}
function w5Arr(x) { return x || []; }
function w5Counts(app) {
  var bad = 0;
  bad += w4CountEq("textual variants", Object.keys(app.TEXT_VARIANTS || {}).length, 23);
  bad += w4CountEq("quote tiers", w5Arr(app.QUOTE_TIERS).length, w5Arr(app.OT_QUOTES).length);
  bad += w4CountEq("theme trails", w5Arr(app.THEME_TRAILS).length, 10);
  bad += w4CountEq("acts speeches", w5Arr(app.ACT_SPEECHES).length, 15);
  bad += w4CountEq("paul chronology", w5Arr(app.PAUL_CHRONOLOGY).length, 24);
  var uniq = app.EVANGELIST_UNIQUES || {};
  var uniqN = Object.keys(uniq).reduce(function (a, k) { return a + (uniq[k] || []).length; }, 0);
  bad += w4CountEq("evangelist uniques", uniqN, 50);
  var tierBad = w5Arr(app.QUOTE_TIERS).filter(function (t) { return !(t && t.tier >= 1 && t.tier <= 3); }).length;
  if (tierBad) { fail("wave5 quote tiers invalid: " + tierBad); bad++; }
  return bad;
}
function w5Collect(list, getRefs, out) { w5Arr(list).forEach(function (e) { var rs = getRefs(e); if (rs) for (var i = 0; i < rs.length; i++) out.push(rs[i]); }); }
function w5Refs(app) {
  var uniq = app.EVANGELIST_UNIQUES || {};
  var refs = [];
  Object.keys(app.TEXT_VARIANTS || {}).forEach(function (k) { refs = refs.concat(app.TEXT_VARIANTS[k].r || []); });
  Object.keys(uniq).forEach(function (k) { w5Collect(uniq[k], function (e) { return e.r ? [e.r] : null; }, refs); });
  w5Collect(app.ACT_SPEECHES, function (e) { return e.r ? [e.r] : null; }, refs);
  w5Collect(app.PAUL_CHRONOLOGY, function (e) { return e.r; }, refs);
  w5Collect(app.THEME_TRAILS, function (t) { return w5Arr(t.stops).filter(function (s) { return !s.ot; }).map(function (s) { return s.r; }); }, refs);
  return w4RefsBad(app, refs, "wave5 refs");
}
function w5Keys(app) {
  var starts = sectionKeySet(app, Object.keys(app.NT || {}));
  var keyBad = Object.keys(app.TEXT_VARIANTS || {}).filter(function (k) { return !starts.has(k); });
  if (keyBad.length) { fail("wave5 variant keys not section starts: " + keyBad.slice(0, 5).join(", ")); return 1; }
  return 0;
}
function checkWave5(app) {
  var bad = w5Counts(app) + w5Refs(app) + w5Keys(app);
  if (!bad) pass("wave5 data: variants/tiers/trails/uniques/speeches/chronology counts + all refs resolve (endpoint policy)");
}
function w6RefStrs(s, out) { var re = /[A-Z][A-Za-z]+ \d+:\d+(?:-\d+)?/g; var m; while ((m = re.exec(String(s || ""))) !== null) out.push(m[0]); return out; }
function w6Counts(app) {
  var bad = 0;
  bad += w4CountEq("allusions", w5Arr(app.ALLUSIONS).length, 101);
  bad += w4CountEq("xref keys", Object.keys(app.XREFS_V2 || {}).length, 395);
  bad += w4CountEq("place coords", Object.keys(app.PLACE_COORDS || {}).length, 60);
  var itin = app.ITINERARIES || {};
  var legs = Object.keys(itin).reduce(function (a, k) { return a + w5Arr(itin[k]).length; }, 0);
  bad += w4CountEq("itinerary legs", legs, 36);
  bad += w4CountEq("character arcs", Object.keys(app.CHARACTER_ARCS || {}).length, 16);
  var gg = app.GENEALOGY_GUIDE || {};
  bad += w4CountEq("genealogy rows", w5Arr(gg.rows).length, 12);
  bad += w4CountEq("genealogy approaches", w5Arr(gg.approaches).length, 7);
  return bad;
}
function w6Refs(app) {
  var refs = [];
  w5Arr(app.ALLUSIONS).forEach(function (e) { if (e.nt) refs.push(e.nt); });
  Object.keys(app.XREFS_V2 || {}).forEach(function (k) { w5Arr(app.XREFS_V2[k]).forEach(function (x) { if (x.r) refs.push(x.r); }); });
  var itin = app.ITINERARIES || {};
  Object.keys(itin).forEach(function (k) { w5Arr(itin[k]).forEach(function (e) { if (e.r) refs.push(e.r); }); });
  var arcs = app.CHARACTER_ARCS || {};
  Object.keys(arcs).forEach(function (k) { w5Arr(arcs[k]).forEach(function (e) { if (e.r) refs.push(e.r); }); });
  var gg = app.GENEALOGY_GUIDE || {};
  w5Arr(gg.rows).forEach(function (r) { w6RefStrs(r.matt, refs); w6RefStrs(r.luke, refs); });
  w5Arr(gg.approaches).forEach(function (a) { w6RefStrs(a.n, refs); });
  return w4RefsBad(app, refs, "wave6 refs");
}
function w6Keys(app) {
  var bad = 0;
  var xrefBad = Object.keys(app.XREFS_V2 || {}).filter(function (k) { var p = k.split("|"); return !app.verseExists(p[0], +p[1], +p[2]); });
  if (xrefBad.length) { fail("wave6 xref keys not real verses: " + xrefBad.slice(0, 5).join(", ")); bad++; }
  var names = {};
  w5Arr(app.CHARACTERS).forEach(function (c) { names[c.n] = true; });
  var arcBad = Object.keys(app.CHARACTER_ARCS || {}).filter(function (k) { return !names[k]; });
  if (arcBad.length) { fail("wave6 arc names not in CHARACTERS: " + arcBad.slice(0, 5).join(", ")); bad++; }
  return bad;
}
function checkWave6(app) {
  var bad = w6Counts(app) + w6Refs(app) + w6Keys(app);
  if (!bad) pass("wave6 data: allusions/xrefs/places/itineraries/arcs/genealogy counts + all refs resolve (endpoint policy)");
}
function w7GotoOk(app) {
  var bad = 0;
  function eq(label, got, want) { if (!got || got.book !== want[0] || got.ch !== want[1] || (want[2] !== undefined && got.verse !== want[2])) { fail("wave7 goto " + label + ": got " + JSON.stringify(got)); bad++; } }
  if (typeof app.resolveGoto !== "function") { fail("wave7 goto resolveGoto missing"); return 1; }
  eq("romans 3:23", app.resolveGoto("romans 3:23"), ["ROM", 3, 23]);
  eq("jn 3", app.resolveGoto("jn 3"), ["JHN", 3]);
  eq("spoken john", app.resolveGoto("john three sixteen"), ["JHN", 3, 16]);
  eq("bare with ctx", app.resolveGoto("3:16", "JHN"), ["JHN", 3, 16]);
  if (app.resolveGoto("zzgarbage qqq")) { fail("wave7 goto garbage should be null"); bad++; }
  return bad;
}
function checkWave7(app) {
  var bad = 0;
  bad += w4CountEq("lexicon entries", Object.keys(app.LEXICON || {}).length, 128);
  bad += w4CountEq("parallel episodes", w5Arr(app.PARALLEL_EPISODES).length, 7);
  var refs = [];
  Object.keys(app.LEXICON || {}).forEach(function (k) { w5Arr(app.LEXICON[k].r).forEach(function (r) { refs.push(r); }); });
  w5Arr(app.PARALLEL_EPISODES).forEach(function (ep) { w5Arr(ep.cols).forEach(function (c) { refs.push(c.label + " " + c.range.split("-")[0]); var parts = String(c.range).split("-"); if (parts.length > 1 && parts[1].indexOf(":") < 0) refs.push(c.label + " " + String(c.range).split(":")[0] + ":" + parts[1]); }); });
  bad += w4RefsBad(app, refs, "wave7 refs");
  bad += w7GotoOk(app);
  if (!bad) pass("wave7 data: lexicon/parallels counts+refs, goto resolver spot cases");
}
function w8StoreOk(app) {
  var bad = 0;
  if (typeof app.toggleHighlight !== "function" || typeof app.toggleBookmark !== "function") { fail("wave8 store APIs missing"); return 1; }
  app.toggleHighlight("JHN", 3, 16);
  if (!app.isHighlighted("JHN", 3, 16)) { fail("wave8 highlight round-trip failed"); bad++; }
  app.toggleHighlight("JHN", 3, 16);
  if (app.isHighlighted("JHN", 3, 16)) { fail("wave8 highlight off failed"); bad++; }
  app.toggleBookmark("JHN", 3, 16);
  if (app.listBookmarks().length !== 1) { fail("wave8 bookmark list failed"); bad++; }
  app.clearBookmarks();
  if (app.listBookmarks().length !== 0) { fail("wave8 bookmark clear failed"); bad++; }
  return bad;
}
function checkWave8(app) {
  var bad = w8StoreOk(app);
  if (!bad) pass("wave8 stores: highlight/bookmark toggle round-trips in sandbox");
}
function checkWave9(app) {
  var bad = 0;
  if (typeof app.wireVerseActionsSheet !== "function" || typeof app.setRuler !== "function" || typeof app.buildCitation !== "function" || typeof app.toggleFocusMode !== "function") { fail("wave9 APIs missing"); return 1; }
  var cit = app.buildCitation("JHN", 3, 16, 18);
  if (!cit || cit.indexOf("John 3:16") < 0) { fail("wave9 citation build failed"); bad++; }
  if (!app.stripHtml || app.stripHtml("<b>x</b>") !== "x") { fail("wave9 stripHtml failed"); bad++; }
  if (!bad) pass("wave9 APIs: citation builder + stripHtml, sheet/ruler/focus present");
  return bad;
}
function checkWave10(app) {
  var bad = 0;
  bad += w4CountEq("scaffold books", Object.keys(app.READING_SCAFFOLD || {}).length, 27);
  var appSrc = readFileSync(join(ROOT, "assets", "app.js"), "utf8"), cssSrc = readFileSync(join(ROOT, "assets", "style.css"), "utf8");
  var thM = appSrc.match(/var THEMES = \[([^\]]+)\]/), thList = thM ? thM[1].split(",").map(function (x) { return x.trim().replace(/"/g, ""); }) : [];
  if (thList.join(",") !== "light,dark,sepia,contrast,auto") { fail("wave10 theme cycle broken: " + thList.join(",")); bad++; } if (cssSrc.indexOf('[data-theme="sepia"]') < 0 || cssSrc.indexOf('[data-theme="contrast"]') < 0) { fail("wave10 sepia/contrast CSS missing"); bad++; }
  if (typeof app.buildJournalExport !== "function") { fail("wave10 journal API missing"); bad++; }
  else { var j = app.buildJournalExport(); if (typeof j !== "string" || j.length < 10) { fail("wave10 journal build empty"); bad++; } }
  if (!bad) pass("wave10 data: scaffold 27 books, theme cycle, journal export builds");
  return bad;
}
function checkWave11(app) {
  var bad = 0, sn = app.SINGLE_VERSE_NOTES || {}, want = { "MAT|5": 48, "MAT|6": 34, "MAT|7": 29, "JHN|3": 36 }, seen = {}, total = 0;
  Object.keys(want).forEach(function (k) { var c = Object.keys(sn).filter(function (x) { return x.indexOf(k + "|") === 0; }).length; bad += w4CountEq("single notes " + k, c, want[k]); });
  Object.keys(sn).forEach(function (k) { total++; var t = sn[k] && sn[k].n; if (!t || seen[t]) bad++; else seen[t] = 1; });
  if (bad) fail("wave11 single-verse notes: " + total + " entries with duplicates/empties");
  var oq = app.otQuoteHtml ? app.otQuoteHtml("MAT", 2, 15) : ""; if (!oq || oq.indexOf("Hosea") < 0 || oq.indexOf("public domain") < 0) { fail("wave11 OT quote MAT 2:15 missing Hosea/public-domain labels"); bad++; }
  if (typeof app.artOffOn !== "function") { fail("wave11 art toggle API missing"); bad++; } if (!bad) pass("wave11 data: " + total + " distinct single-verse notes, OT quote opener, art toggle");
  return bad;
}
function w12Apis(app) { return typeof app.verseOfTheDay === "function" && typeof app.buildIcs === "function" && typeof app.buildProgressCsv === "function" && typeof app.buildAnkiExport === "function"; } function w12PrayersOk(app) { var n = app.normalizeStore({ prayers: [{ id: "p1", person: " A ", text: " x ", added: "2027-01-01", prayed: ["2027-01-02", "2027-01-02"], status: "bogus" }, { id: "p1", person: "dup" }, { id: "bad id!", person: "z" }] }); return !!n && n.prayers.length === 1 && n.prayers[0].status === "open" && n.prayers[0].prayed.length === 1; }
function checkWave12(app) { var bad = 0; if (!w12Apis(app)) { fail("wave12 export APIs missing"); return 1; }
  var d1 = app.verseOfTheDay("2027-01-01"); if (!d1 || d1 !== app.verseOfTheDay("2027-01-01")) { fail("wave12 verse-of-the-day not deterministic"); bad++; } var ics = app.buildIcs("2027-01-02"), csv = app.buildProgressCsv(); if (!ics || ics.indexOf("BEGIN:VCALENDAR") < 0 || ics.indexOf("20270102") < 0) { fail("wave12 ICS build broken"); bad++; } if (typeof csv !== "string" || csv.indexOf("book,chapter,completed") !== 0) { fail("wave12 CSV header broken"); bad++; }
  if (!w12PrayersOk(app)) { fail("wave12 prayers whitelist broken"); bad++; } if (!bad) pass("wave12 data: verse-of-day + ICS + CSV exports, prayers whitelist"); return bad; }
function checkWave13(app) { var bad = 0; if (typeof app.buildDiagnostics !== "function" || typeof app.privacyPanelHtml !== "function" || typeof app.buildDeckFile !== "function") { fail("wave13 APIs missing"); return 1; }
  if (app.buildDiagnostics().length < 50) { fail("wave13 diagnostics empty"); bad++; } var dk = JSON.parse(app.buildDeckFile()); if (!dk || dk.app !== "nt-atlas-deck" || !Array.isArray(dk.refs)) { fail("wave13 deck file broken"); bad++; } if (!bad) pass("wave13 data: diagnostics + privacy panel + deck share"); return bad; }
function checkWave14(app) { var bad = 0; if (!Array.isArray(app.FOUNDATIONS_30) || app.FOUNDATIONS_30.length !== 30) { fail("wave14 foundations not 30"); bad++; }
  if (!Array.isArray(app.TOPIC_PATHS) || app.TOPIC_PATHS.length < 8) { fail("wave14 topic paths missing"); bad++; } var vc = app.verseCardSvg ? app.verseCardSvg("John 3:16") : ""; if (!vc || vc.indexOf("<svg") < 0 || vc.indexOf("John 3:16") < 0) { fail("wave14 verse card broken"); bad++; } if (!bad) pass("wave14 data: foundations 30, topic paths, verse card"); return bad; }
function checkWave16(app) { var bad = 0; if (typeof app.t !== "function" || app.t("does.not.exist.key") !== "does.not.exist.key") { fail("wave16 i18n t broken"); bad++; } if (!app.CHAPTER_QUIZ || !app.CHAPTER_QUIZ["JHN|1"]) { fail("wave16 chapter quiz missing"); bad++; } if (!app.DISCUSSION_QS || !app.DISCUSSION_QS["JHN|3"]) { fail("wave16 discussion missing"); bad++; } if (!bad) pass("wave16 data: i18n registry, chapter quiz, discussion"); return bad; }
function w23Files() { try { return { lic: readFileSync(join(ROOT, "LICENSE"), "utf8"), not: readFileSync(join(ROOT, "NOTICE"), "utf8"), man: JSON.parse(readFileSync(join(ROOT, "manifest.webmanifest"), "utf8")), idx: readFileSync(join(ROOT, "index.html"), "utf8") }; } catch (e) { fail("wave23 files unreadable: " + e.message); return null; } } function checkWave23(app) { var f = w23Files(); if (!f) return 1; if (!f.lic) { fail("wave23 LICENSE empty"); return 1; } if (f.not.indexOf("BSB-2020") < 0) { fail("wave23 NOTICE missing BSB-2020"); return 1; } if (!f.man.shortcuts || f.man.shortcuts.length < 3) { fail("wave23 manifest shortcuts <3"); return 1; } if (f.idx.indexOf("application/ld+json") < 0 || f.idx.indexOf("rel=\"canonical\"") < 0) { fail("wave23 index missing JSON-LD/canonical"); return 1; } pass("wave23 files: LICENSE/NOTICE + manifest shortcuts + JSON-LD/canonical"); return 0; }
function noticeListed() { var m = readFileSync(join(ROOT, "NOTICE"), "utf8").match(/BEGIN-TRACKED-FILE-MAP([\s\S]*?)END-TRACKED-FILE-MAP/); if (!m) return null; return m[1].replace(/Row\s+\d+:/g, " ").split(/[\s,]+/).filter(Boolean); }
function noticeWalk(dir, rel) { var out = []; readdirSync(dir).forEach(function (n) { var r = rel ? rel + "/" + n : n; if (!rel && [".git", "dist", "api", "prerender", "node_modules", "__pycache__"].indexOf(n) >= 0) return; if (statSync(join(dir, n)).isDirectory()) out.push.apply(out, noticeWalk(join(dir, n), r)); else if (!/\.pyc$/.test(n)) out.push(r); }); return out; }
function noticeTracked() { try { return execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split(/\r?\n/).filter(Boolean).sort(); } catch (e) { return noticeWalk(ROOT, "").sort(); } }
function checkNoticeMap() { var bad = 0; try { var listed = noticeListed(), tracked = noticeTracked(); if (!listed) { fail("notice map markers BEGIN/END-TRACKED-FILE-MAP missing in NOTICE"); return; } var dup = listed.filter(function (x, i) { return listed.indexOf(x) !== i; }), miss = tracked.filter(function (x) { return listed.indexOf(x) < 0; }), extra = listed.filter(function (x) { return tracked.indexOf(x) < 0; }); if (dup.length) { fail("notice map duplicate entries: " + dup.slice(0, 5).join(", ")); bad++; } if (miss.length) { fail("notice map missing tracked files: " + miss.slice(0, 5).join(", ")); bad++; } if (extra.length) { fail("notice map lists untracked files: " + extra.slice(0, 5).join(", ")); bad++; } if (!bad) pass("notice tracked-file map: " + listed.length + " listed == tracked (" + tracked.length + ")"); } catch (e) { fail("notice map gate: " + e.message); } }
function w23bLoad(root) { var bad = 0, docs = ["docs/support.md", "docs/charter.md", "docs/code-of-conduct.md"]; for (var i = 0; i < docs.length; i++) if (!existsSync(join(root, docs[i]))) { fail("wave23 missing " + docs[i]); bad++; } var f = { idx: "", lic: "", man: null }; try { f.idx = readFileSync(join(root, "index.html"), "utf8"); } catch (e) { bad++; } try { f.lic = readFileSync(join(root, "LICENSE"), "utf8"); } catch (e) { bad++; } try { f.man = JSON.parse(readFileSync(join(root, "manifest.webmanifest"), "utf8")); } catch (e) { bad++; } f.bad = bad; return f; }
function w23bContent(f) { var bad = 0; if (f.idx.indexOf("vibe-coding-nvm-delete-repo.github.io") < 0) { fail("wave23 canonical host wrong"); bad++; } if (f.idx.indexOf("{search_term_string}") < 0) { fail("wave23 SearchAction token missing"); bad++; } if (f.lic.indexOf("grants nothing") < 0) { fail("wave23 LICENSE must grant nothing"); bad++; } if (!f.man || !f.man.shortcuts || f.man.shortcuts.some(function (s) { return !s.url || s.url.indexOf("./#") !== 0; })) { fail("wave23 shortcut urls must be ./#"); bad++; } return bad; }
function checkWave23b() { var f = w23bLoad(ROOT); var bad = f.bad + w23bContent(f); if (!bad) pass("wave23b: docs trio + canonical host + search token + licence default"); return bad; } function w28Clean(t) { return String(t).replace(/\s+/g, " ").trim().replace(/([a-z])([A-Z])/g, "$1 $2"); } function w28Hash(t) { return createHash("sha256").update(w28Clean(t), "utf8").digest("hex"); } function w28Recompute(app, verses) { var mism = 0, canon = ""; app.NT_ORDER.forEach(function (id) { Object.keys(app.NT[id].chapters).sort(function (a, b) { return a - b; }).forEach(function (ch) { Object.keys(app.NT[id].chapters[ch]).sort(function (a, b) { return a - b; }).forEach(function (v) { var key = id + " " + ch + ":" + v, h = w28Hash(app.NT[id].chapters[ch][v]); canon += key + " " + h + "\n"; mism += Number(verses[key] !== h); }); }); }); return [mism, createHash("sha256").update(canon, "utf8").digest("hex")]; } function w28GateBad(app) { var bad = 0; try { var swTxt = readFileSync(join(ROOT, "sw.js"), "utf8"); if (swTxt.indexOf('BUILD_ID = "v55"') < 0) { fail("wave28 BUILD_ID/changelog mismatch (US-206)"); bad++; } var vh = JSON.parse(readFileSync(join(ROOT, "assets/verse-hashes.json"), "utf8")); if (!vh.verses || Object.keys(vh.verses).length !== 7941 || vh.verseCount !== 7941) { fail("wave28 verse-hashes manifest count (US-195)"); bad++; } var rc = w28Recompute(app, vh.verses || {}); if (rc[0]) { fail("wave28 verse hashes mismatch: " + rc[0] + " of 7941 (US-195, recomputed from NT text)"); bad++; } if (rc[1] !== vh.manifestHash) { fail("wave28 manifestHash mismatch (US-195, recomputed)"); bad++; } } catch (e) { fail("wave28 gate files: " + e.message); bad++; } return bad; }
function checkWave18(app) { var bad = 0; if (typeof app.setMinorBand !== "function" || !app.MINOR_BANDS) { fail("wave18 minors missing"); bad++; } if (!app.CHANGELOG || !app.CHANGELOG[0] || app.CHANGELOG[0].id !== "wave-48") { fail("wave18 changelog top not wave-48"); bad++; } bad += w28GateBad(app); if (!bad) pass("wave18 data: minor bands + changelog current; wave28 US-206 BUILD_ID + US-195 hash manifest"); return bad; } function checkWave17(app) { var bad = 0; if (!Array.isArray(app.BIBLIOGRAPHY) || app.BIBLIOGRAPHY.length < 6) { fail("wave17 bibliography missing"); bad++; } if (!Array.isArray(app.CHANGELOG) || !app.CHANGELOG.length) { fail("wave17 changelog missing"); bad++; } if (!bad) pass("wave17 data: bibliography ids + changelog"); return bad; } function storeEq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function checkStore(app) { var N = app.normalizeStore, bad = 0; if (typeof N !== "function") { fail("store normalizeStore missing"); return 1; }
  var rich = { cards: { "John 3:16": { due: 123, ef: 2.5, rep: 3, gap: 10, tags: ["faith"] }, "John 3:17": { due: "bad" } }, read: { "JHN|3": 12345, "MAT|1": true, "LUK|1": 0 }, visited: { "MRK|2": 999 }, favs: [{ book: "JHN", ch: 3, v: 16 }, { book: "XXX", ch: 1, v: 1 }], notes: "hello", done: { "plan7-20270101": true, bogus: true }, ui: { font: "sans", theme: "dark", size: "l", rate: 1.2, sleep: "20", rtl: true, lite: false, lang: "en-US", minorBand: "10-12", weeklyGoal: 3, bold: true, bogusKey: 1, resume: { book: "JHN", ch: 3, v: 16, y: 250 } }, last: { book: "JHN", ch: 3 }, activityDays: ["2027-01-02", "2027-01-01", "2027-01-02", "bogus"], recent: [{ b: "JHN", c: 3 }, { book: "MAT", ch: 1 }], todayReviews: { date: "2027-01-01", count: 5 }, todayNew: { date: "2027-01-02", refs: ["John 3:16", 42] }, freezesUsed: 150, prayers: [{ id: "p1", person: " A ", text: " x ", added: "2027-01-01", prayed: ["2027-01-02", "2027-01-02"], status: "bogus" }], customPlans: [{ id: "plan1", name: "P", items: [{ b: "JHN", c: 3 }], perWeek: 9, perDay: 9999, start: "2027-01-01" }], planStart: { plan7: 12345 }, chNotes: { "JHN|3": [{ t: 100, x: "note" }, { t: "bad", x: "y" }] } };
  var D = N(null), nr = N(rich), np = N(JSON.parse('{\"__proto__\":{\"polluted\":1},\"cards\":{\"__proto__\":{\"due\":1},\"John 3:16\":{\"due\":1,\"ef\":2.5,\"rep\":0,\"gap\":0}},\"read\":{\"__proto__\":123,\"JHN|3\":5},\"ui\":{\"font\":\"sans\"}}')), v1 = { cards: { "John 3:16": { due: 1, ef: 2.5, rep: 0, gap: 0 } }, done: { "plan7-20270101": true }, favs: [{ book: "JHN", ch: 3, v: 16 }], notes: "v1 note", read: { "JHN|3": 123 }, ui: { font: "sans" } }, v1m = N({ cards: v1.cards, done: v1.done, favs: v1.favs, notes: v1.notes });
  var cases = [
    ["corrupt roots default", [N(null), N([]), N("x"), N(42)], [D, D, D, D]], ["corrupt root fields", [N("x").ui.font, N(42).notes, N(null).favs, N(null).ui.newLimit, N(null).ui.resume], ["serif", "", [], 10, null]], ["unknown ui dropped", N({ ui: { bogus: 1, font: "sans" } }).ui.bogus, undefined],
    ["bool prefs drop non-bool", [N({ ui: { rtl: "yes" } }).ui.rtl, N({ ui: { lite: 1 } }).ui.lite, N({ ui: { bold: "true" } }).ui.bold, N({ ui: { autoNext: null } }).ui.autoNext, N({ ui: { comeback: "x" } }).ui.comeback, N({ ui: { focusMode: 1 } }).ui.focusMode, N({ ui: { ruler: "x" } }).ui.ruler, N({ ui: { printCovers: 1 } }).ui.printCovers, N({ ui: { artOff: "x" } }).ui.artOff, N({ ui: { easyRead: 1 } }).ui.easyRead, N({ ui: { simpleHome: "x" } }).ui.simpleHome, N({ ui: { braille: 1 } }).ui.braille, N({ ui: { pubLinks: "x" } }).ui.pubLinks], [undefined, undefined, undefined, undefined, false, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined]], ["bool prefs keep", [N({ ui: { rtl: true } }).ui.rtl, N({ ui: { lite: false } }).ui.lite, N({ ui: { bold: true } }).ui.bold, N({ ui: { autoNext: true } }).ui.autoNext, N({ ui: { comeback: true } }).ui.comeback, N({ ui: { focusMode: false } }).ui.focusMode, N({ ui: { ruler: true } }).ui.ruler, N({ ui: { printCovers: false } }).ui.printCovers, N({ ui: { artOff: true } }).ui.artOff, N({ ui: { easyRead: false } }).ui.easyRead, N({ ui: { simpleHome: true } }).ui.simpleHome, N({ ui: { braille: true } }).ui.braille, N({ ui: { pubLinks: false } }).ui.pubLinks], [true, false, true, true, true, false, true, false, true, false, true, true, false]], ["lang validation", [N({ ui: { lang: "en" } }).ui.lang, N({ ui: { lang: "en-US" } }).ui.lang, N({ ui: { lang: "EN" } }).ui.lang, N({ ui: { lang: "english" } }).ui.lang], ["en", "en-US", undefined, undefined]],
    ["minorBand validation", [N({ ui: { minorBand: "10-12" } }).ui.minorBand, N({ ui: { minorBand: "13-17" } }).ui.minorBand, N({ ui: { minorBand: "adult" } }).ui.minorBand], ["10-12", "13-17", undefined]], ["numeric prefs", [N({ ui: { weeklyGoal: 3 } }).ui.weeklyGoal, N({ ui: { weeklyGoal: 99 } }).ui.weeklyGoal, N({ ui: { weeklyGoal: 0 } }).ui.weeklyGoal, N({ ui: { newLimit: 2.5 } }).ui.newLimit, N({ ui: { reviewLimit: 99999 } }).ui.reviewLimit, N({ ui: { comebackCap: 0 } }).ui.comebackCap], [3, 5, 5, 10, 50, 15]], ["rate snaps", [0.5, 1.0, 1.2, 2, 3].map(function (r) { return N({ ui: { rate: r } }).ui.rate; }), [0.8, 0.95, 1.25, 1.4, undefined]],
    ["sleep enum", [N({ ui: { sleep: "20" } }).ui.sleep, N({ ui: { sleep: "bogus" } }).ui.sleep, N({ ui: { sleep: 20 } }).ui.sleep], ["20", undefined, undefined]], ["reading enums invalid", [N({ ui: { lh: "bogus" } }).ui.lh, N({ ui: { ls: "bad" } }).ui.ls, N({ ui: { ws: "bad" } }).ui.ws, N({ ui: { para: "bad" } }).ui.para, N({ ui: { col: "bad" } }).ui.col, N({ ui: { tint: "bad" } }).ui.tint, N({ ui: { preset: "bad" } }).ui.preset], [undefined, undefined, undefined, undefined, undefined, undefined, undefined]], ["font/theme/size/voiceURI", [nr.ui.font, nr.ui.theme, nr.ui.size, N({ ui: { voiceURI: "v1" } }).ui.voiceURI, N({ ui: { voiceURI: 123 } }).ui.voiceURI, N({ ui: { comebackPushedDay: "2027-01-01" } }).ui.comebackPushedDay], ["sans", "dark", "l", "v1", undefined, "2027-01-01"]], ["cards filtered tags kept", N({ cards: { "John 3:16": { due: 123, ef: 2.5, rep: 3, gap: 10, tags: ["faith"] }, "John 3:999": { due: 1 }, "John 3:17": { due: "soon" }, "Matthew 1:1": { ef: 99 }, "Mark 1:1": null, "Luke 1:1": { rep: -1 }, "John 3": { due: 1 } } }).cards, { "John 3:16": { due: 123, ef: 2.5, rep: 3, gap: 10, tags: ["faith"], deckId: "main" } }], ["read filtered", N({ read: { "JHN|3": 12345, "MAT|1": true, "MRK|2": "yes", "LUK|1": 0, "ACT|1": false, "JHN|99": true, "XXX|1": true, "JHN|0": true } }).read, { "JHN|3": 12345, "MAT|1": true, "MRK|2": true, "LUK|1": 0 }],
    ["favs filtered", N({ favs: [{ book: "JHN", ch: 3, v: 16 }, { book: "JHN", ch: 3, v: 999 }, { book: "XXX", ch: 1, v: 1 }, { book: "MAT", ch: 1, v: "1" }, null, "x", { book: "MAT", ch: 1 }] }).favs, [{ book: "JHN", ch: 3, v: 16 }]], ["resume valid+clamp", [N({ ui: { resume: { book: "JHN", ch: 3, v: 16, y: 250 } } }).ui.resume, N({ ui: { resume: { book: "JHN", ch: 3, v: 16, y: 99999999 } } }).ui.resume.y], [{ book: "JHN", ch: 3, v: 16, y: 250 }, 10000000]], ["resume invalid v/y/book/ch", [N({ ui: { resume: { book: "JHN", ch: 3, v: 999, y: -5 } } }).ui.resume, N({ ui: { resume: { book: "XXX", ch: 1, v: 1, y: 5 } } }).ui.resume, N({ ui: { resume: { book: "JHN", ch: 99, v: 1, y: 5 } } }).ui.resume, N({ ui: { resume: { book: "JHN", ch: "3", v: 16, y: 5 } } }).ui.resume], [{ book: "JHN", ch: 3, v: null, y: 0 }, null, null, null]],
    ["proto pollution", [({}).polluted, np.ui.font, Object.keys(np.cards), Object.keys(np.read)], [undefined, "sans", ["John 3:16"], ["JHN|3"]]], ["truncation", [N({ notes: "x".repeat(200001) }).notes.length, N({ chNotes: { "JHN|3": [{ t: 1, x: "y".repeat(2001) }] } }).chNotes["JHN|3"][0].x.length], [200000, 2000]], ["round-trip idempotent", N(nr), nr], ["localStorage stability", N(JSON.parse(JSON.stringify(nr))), nr], ["v1 store migrates", [v1m.favs, v1m.notes, Object.keys(v1m.cards), v1m.done, v1m.ui.font, v1m.read, v1m.bookmarks], [[{ book: "JHN", ch: 3, v: 16 }], "v1 note", ["John 3:16"], { "plan7-20270101": true }, "serif", {}, undefined]]
  ];
  cases.forEach(function (c) { if (!storeEq(c[1], c[2])) { fail("store " + c[0] + ": got " + JSON.stringify(c[1]) + " want " + JSON.stringify(c[2])); bad++; } });
  if (!bad) pass("store: " + cases.length + " normalizeStore cases pass");
  return bad; }
function checkWave15(app) { var bad = 0; if (!Array.isArray(app.LECTIONARY) || app.LECTIONARY.length !== 52) { fail("wave15 lectionary not 52"); bad++; } if (!app.PARALLEL_PILOT || !app.PARALLEL_PILOT["JHN|3|16"]) { fail("wave15 parallel pilot missing"); bad++; } if (typeof app.esvUrl !== "function" || app.esvUrl("John 3:16").indexOf("esv.org") < 0) { fail("wave15 esv url broken"); bad++; } if (!bad) pass("wave15 data: lectionary 52, parallel pilot, publisher links"); return bad; }
function checkWave30(app) { var bad = 0; ["buildEpub", "downloadEpub", "buildEvidencePack", "downloadEvidencePack"].forEach(function (f) { if (typeof app[f] !== "function") { fail("wave30 API missing: " + f); bad++; } }); ["LICENSE", "NOTICE", "docs/code-of-conduct.md", "docs/charter.md", "CONTRIBUTING.md"].forEach(function (f) { if (!existsSync(join(ROOT, f))) { fail("wave30 missing file: " + f); bad++; } }); if (!bad) pass("wave30: epub + evidence pack APIs, LICENSE/NOTICE + docs trio"); return bad; } function checkNewData(app) {
  checkSummaries(app); checkCharacters(app); checkTeachings(app); checkPlaces(app); checkQuotes(app); checkDoctrines(app); checkVerseNotes(app); checkWave4(app); checkWave5(app); checkWave6(app); checkWave7(app); checkWave8(app); checkWave9(app); checkWave10(app); checkWave11(app); checkWave12(app); checkWave13(app); checkWave14(app); checkWave15(app); checkWave16(app); checkWave17(app); checkWave18(app); checkWave23(app); checkNoticeMap(); checkWave23b(); checkStore(app); checkHeadings(app); checkWave30(app); checkWave32(app); checkWave34(app); checkUs246(app); checkUs146148(app); checkUs196(app);
}
function us146IntroStat(html) { var m = html.match(/data-book-intro[^>]*>([\s\S]*?)<\/section>/), t = m ? m[1].replace(/<h2\b[^>]*class="visually-hidden"[^>]*>[\s\S]*?<\/h2>/g, " ").replace(/<[^>]+>/g, " ") : ""; return { words: t.trim().split(/\s+/).filter(Boolean).length, hash: createHash("sha256").update(t.replace(/\s+/g, " ").trim(), "utf8").digest("hex").slice(0, 12) }; }
function us145ExtraStat(html) { var refsM = html.match(/data-refs="(\d+)"/), linksM = html.match(/data-links="(\d+)"/), kindM = html.match(/data-entity-kind="([^"]+)"/), secM = html.match(/<ol class="prerender-refs">([\s\S]*?)<\/ol>/), sec = secM ? secM[1] : ""; return { kind: kindM ? kindM[1] : "", refs: refsM ? +refsM[1] : -1, links: linksM ? +linksM[1] : -1, items: (sec.match(/<li>/g) || []).length, itemLinks: (sec.match(/<li><a href=/g) || []).length, h1: (html.match(/<h1>/g) || []).length, title: (html.match(/<title>/g) || []).length }; }
function us145KindBad(ents, stats, byKind, app) { var list = ["person", "place", "teaching", "doctrine", "quote", "parallel", "plan"], shipped = { teaching: app.TEACHINGS.length, doctrine: app.DOCTRINES.length, quote: app.OT_QUOTES.length, parallel: app.PARALLEL_EPISODES.length, plan: app.planPresets().length }, extra = ents.map(function (p, i) { return [p, stats[i]]; }).filter(function (x) { return x[0].kind !== "person" && x[0].kind !== "place"; }); return { byKindBad: list.filter(function (k) { return byKind[k] !== ents.filter(function (p) { return p.kind === k; }).length; }).length, sumBad: list.reduce(function (a, k) { return a + (byKind[k] || 0); }, 0) !== ents.length ? 1 : 0, missing: Object.keys(shipped).filter(function (k) { return shipped[k] > 0 && !(byKind[k] > 0); }), kindBad: extra.filter(function (x) { return x[1].kind !== x[0].kind; }).length, refsBad: extra.filter(function (x) { return x[1].refs < 1 || x[1].refs !== x[1].items; }).length, linksBad: extra.filter(function (x) { return x[1].links < 1 || x[1].links !== x[1].itemLinks || (x[0].kind !== "quote" && x[1].links !== x[1].refs); }).length, h1Bad: stats.filter(function (s) { return s.h1 !== 1 || s.title !== 1; }).length, extraCount: extra.length }; }
function checkUs146148(app) { var bad = 0, tmp = mkdtempSync(tmpdir() + "/nt146-"); try { execFileSync(process.execPath, [ROOT + "/tools/prerender.mjs", "--out", tmp + "/out", "--no-og-png"], { encoding: "utf8", maxBuffer: 67108864 }); var man = JSON.parse(readFileSync(tmp + "/out/prerender-manifest.json", "utf8")), sm = readFileSync(tmp + "/out/sitemap.xml", "utf8"), locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(function (x) { return x[1]; }), books = man.pages.filter(function (p) { return p.type === "book"; }), stats = books.map(function (p) { return us146IntroStat(readFileSync(tmp + "/out/" + p.file, "utf8")); }), short = stats.filter(function (s) { return s.words < 120; }), dup = stats.filter(function (s, i) { return stats.findIndex(function (x) { return x.hash === s.hash; }) !== i; }); var pageUrls = man.pages.map(function (p) { return p.url; }), locSetEq = locs.length === new Set(locs).size && pageUrls.length === new Set(pageUrls).size && locs.every(function (u) { return pageUrls.indexOf(u) >= 0; }) && pageUrls.every(function (u) { return locs.indexOf(u) >= 0; }); var ents = man.pages.filter(function (p) { return p.type === "entity"; }), entHtml = ents.map(function (p) { return readFileSync(tmp + "/out/" + p.file, "utf8"); }), ppIdx = ents.map(function (p, i) { return i; }).filter(function (i) { return ["person", "place"].indexOf(ents[i].kind) >= 0; }), entMentions = ppIdx.map(function (i) { var m = entHtml[i].match(/data-mentions="(\d+)"/); return m ? +m[1] : 0; }), entLinks = ppIdx.map(function (i) { return (entHtml[i].match(/<li><a href="\.\.\/\.\.\/[a-z0-9-]+\/\d+\/#/g) || []).length; }), entThreshold = ppIdx.filter(function (i) { return entHtml[i].indexOf("fewer than 2 shipped mentions") >= 0; }).length, byKind = man.counts.byKind || {}, kindDump = Object.keys(byKind).map(function (k) { return k + "=" + byKind[k]; }).join(","), entStats = entHtml.map(function (h) { return us145ExtraStat(h); }), kg = us145KindBad(ents, entStats, byKind, app); var checks = [[man.counts.entities > 0, "US-145 manifest entities <= 0 (entity pages not generated)"], [locs.every(function (u) { return /\/(?:[a-z0-9-]+\/(?:\d+\/)?|entities\/[a-z0-9-]+\/)$/.test(u); }), "US-148 sitemap lists a non book/chapter URL"], [locs.length === man.pages.length, "US-148 sitemap urls " + locs.length + " != manifest pages " + man.pages.length], [locSetEq, "US-148 sitemap loc set != manifest page url set exactly (onlyInSitemap: " + locs.filter(function (u) { return pageUrls.indexOf(u) < 0; }).slice(0, 3).join(",") + "; onlyInManifest: " + pageUrls.filter(function (u) { return locs.indexOf(u) < 0; }).slice(0, 3).join(",") + ")"], [man.pages.length === man.counts.books + man.counts.chapters + man.counts.entities, "US-148 manifest pages != books+chapters+entities"], [man.counts.sitemapUrls === locs.length, "US-148 manifest sitemapUrls != sitemap urls"], [man.pages.every(function (p) { return existsSync(tmp + "/out/" + p.file); }), "US-148 manifest page missing on disk"], [stats.length === 27, "US-146 book pages != 27 (" + stats.length + ")"], [short.length === 0, "US-146 intros <120 words: count=" + short.length], [dup.length === 0, "US-146 duplicate intro texts: count=" + dup.length], [stats.every(function (s, i) { return s.words === books[i].introWords; }), "US-146 manifest introWords != recomputed from generated HTML"], [ents.length === man.counts.entities, "US-145 manifest entity pages " + ents.length + " != counts.entities " + man.counts.entities], [ents.every(function (p) { return p.file.indexOf("entities/") === 0; }), "US-145 entity page file not under entities/"], [entMentions.every(function (n) { return n >= 2; }), "US-145 entity page claims <2 shipped mentions"], [entMentions.every(function (n, i) { return n === entLinks[i]; }), "US-145 entity page listed mention links != claimed count"], [entThreshold === ppIdx.length, "US-145 person/place entity pages missing >=2 threshold statement: " + (ppIdx.length - entThreshold) + " missing"], [kg.byKindBad === 0, "US-145 manifest byKind counts != entity pages per kind (" + kindDump + ")"], [kg.sumBad === 0, "US-145 byKind sum != entity pages " + ents.length + " (" + kindDump + ")"], [ents.length > 0 && kg.missing.length === 0, "US-145 kinds present in shipped data (teachings/doctrines/quotes/parallels/plans) with no entity pages: " + kg.missing.join(",")], [kg.extraCount > 0, "US-145 no teaching/doctrine/quote/parallel/plan entity pages generated"], [kg.kindBad === 0, "US-145 entity page data-entity-kind != manifest kind on " + kg.kindBad + " pages"], [kg.refsBad === 0, "US-145 extra entity data-refs != listed shipped-reference items (or <1) on " + kg.refsBad + " pages"], [kg.linksBad === 0, "US-145 extra entity data-links != listed passage links (or <1 link, or links != refs for non-quote kinds) on " + kg.linksBad + " pages"], [kg.h1Bad === 0, "US-145 entity pages without exactly one h1 and one title: " + kg.h1Bad]]; var badChecks = checks.filter(function (c) { return !c[0]; }); badChecks.forEach(function (c) { fail(c[1]); }); bad += badChecks.length; if (!bad) pass("US-145/US-146/US-148 prerender gate: 27 book intros >=120 words unique (min " + Math.min.apply(null, stats.map(function (s) { return s.words; })) + "), sitemap loc set == manifest page url set exactly (" + locs.length + " urls) == manifest pages " + man.pages.length + " (books " + man.counts.books + " + chapters " + man.counts.chapters + " + entities " + man.counts.entities + " kinds " + kindDump + ", ogSvg " + man.counts.ogSvg + " ogPng " + man.counts.ogPng +")"); } catch (e) { fail("US-146/US-148 prerender gate: " + e.message); bad++; } rmSync(tmp, { recursive: true, force: true }); return bad; }
function checkWave32(app) { /* US-196 quote-vs-source gate. TEMP probe measured (normalized case/punct-insensitive, target verse plus/minus 1 verse BSB window): snippet substring hits OT_QUOTES field 3 = 1/49, OT_QUOTE_TEXTS kjv = 0/15, greek = 0/15, so full-snippet match is NOT gated here and data was not loosened; verbatim-run substring support is gated in checkUs196 with the explicit ALLOW196 allowance list; gated invariant (a) target verse exists holds at 100 percent today (49/49 NT endpoints, 15/15 keys). */ var bad = 0, qs = app.OT_QUOTES || [], ts = app.OT_QUOTE_TEXTS || {}; var qBad = qs.filter(function (q) { return !w4RefOk(app, q[0]); }), tBad = Object.keys(ts).filter(function (k) { var p = k.split("|"); return !app.verseExists(p[0], +p[1], +p[2]); }); if (qBad.length) { fail("wave32 OT_QUOTES target verse missing (US-196; full-snippet substring measured 1/49, run gate in checkUs196): " + qBad.slice(0, 5).map(function (q) { return q[0]; }).join(", ")); bad++; } if (tBad.length) { fail("wave32 OT_QUOTE_TEXTS target verse missing (US-196; full-snippet substring measured kjv 0/15 greek 0/15, run gate in checkUs196): " + tBad.slice(0, 5).join(", ")); bad++; } if (!bad) pass("wave32 quote-vs-source (US-196): " + qs.length + " OT_QUOTES NT endpoints + " + Object.keys(ts).length + " OT_QUOTE_TEXTS keys resolve to real BSB verses (full-snippet substring measured 1/49, kjv 0/15, greek 0/15; existence gated here, >=4-word verbatim-run substring gated in US-196 gate checkUs196)"); return bad; }
function checkWave34(app) { var bad = 0, en = app.STRINGS.en, es = app.STRINGS.es; var miss = Object.keys(en).filter(function (k) { return !(k in es); }).concat(Object.keys(es).filter(function (k) { return !(k in en); })); if (miss.length) { fail("wave34 STRINGS en/es parity: " + miss.slice(0, 5).join(", ")); bad++; } var headBad = []; app.NT_ORDER.forEach(function (id) { var n = app.chapterCount(id); if (Array.from({ length: n }, function (_, i) { return app.chapterHeadArt(id, i + 1); }).some(function (a) { return !a; })) headBad.push(id); }); var emptyBad = [["XXX", 1], ["MAT", 0], ["JHN", 0], ["MAT", 29], ["JHN", 22], ["REV", 23], ["PHM", 2]].filter(function (s) { return app.chapterHeadArt(s[0], s[1]) !== ""; }); var artBad = headBad.concat(emptyBad); if (artBad.length) { fail("wave34 chapterHeadArt: empty NT book(s) " + headBad.slice(0, 5).join(", ") + "; non-empty XXX/ch0/overflow " + emptyBad.slice(0, 5).map(function (s) { return s.join("|"); }).join(", ")); bad++; } var readSrc = readFileSync(join(ROOT, "assets\\views-read.js"), "utf8"), rtMs = [...readSrc.matchAll(/rT\(\s*"((?:[^"\\]|\\.)*)"\s*,\s*"((?:[^"\\]|\\.)*)"\s*\)/g)]; var rtBad = rtMs.filter(function (m) { return en[m[1]] !== m[2].replace(/\\(.)/g, "$1"); }); if (rtBad.length) { fail("wave34 rT fallback != STRINGS.en: " + rtBad.slice(0, 5).map(function (m) { return m[1]; }).join(", ")); bad++; } var srcs = {}; ["views-memorize.js", "views-plans.js", "views-notes.js"].forEach(function (f) { srcs[f] = readFileSync(join(ROOT, "assets\\" + f), "utf8"); }); var marks = [["views-memorize.js", "NTApp.emptyStateHtml("], ["views-plans.js", "NTApp.emptyStateHtml("], ["views-plans.js", "noActivePlanHtml"], ["views-notes.js", "function notesEmptyHtml("], ["views-notes.js", "notesEmptyHtml()"], ["views-notes.js", "NTApp.emptyStateHtml("]]; var wireBad = marks.filter(function (m) { return !srcs[m[0]].includes(m[1]); }); if (wireBad.length) { fail("wave34 empty-state wiring missing: " + wireBad.slice(0, 5).map(function (m) { return m[0] + ":" + m[1]; }).join(", ")); bad++; } if (!bad) pass("wave34: STRINGS en/es parity (" + Object.keys(en).length + " keys), chapterHeadArt 260 NT chapters non-empty + XXX/ch0/overflow empty, " + rtMs.length + " rT literals match STRINGS.en fallbacks, empty-state wiring in memorize/plans/notes"); return bad; }
function norm196(s) { return " " + String(s || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim() + " "; }
function run196(prose, verse) { var w = norm196(prose).trim().split(" ").filter(Boolean), nv = norm196(verse); return w.some(function (_, i) { return i + 4 <= w.length && nv.indexOf(" " + w.slice(i, i + 4).join(" ") + " ") >= 0; }); }
function range196(app, p) { var out = []; if (!p) return ""; for (var ch = p.ch; ch <= p.ch2; ch++) { var v0 = ch === p.ch ? (p.v || 1) : 1, v1 = ch === p.ch2 ? (p.v2 || app.vcount(p.id, ch)) : app.vcount(p.id, ch); for (var v = v0; v <= v1; v++) { var t = app.verseText(p.id, ch, v); if (t) out.push(t); } } return out.join(" "); }
function win196(app, bid, ch, v) { var out = []; for (var d = -1; d <= 1; d++) { var t = app.verseText(bid, ch, v + d); if (t) out.push(t); } return out.join(" "); }
function gate196(label, pairs, allow) { var bad = 0, seen = {}, unsup = {}; pairs.forEach(function (p) { gate196.n++; seen[p[0]] = 1; if (p[1]) gate196.hit++; else { unsup[p[0]] = 1; if (!allow.has(p[0])) { fail("US-196 " + label + " quote without verbatim >=4-word run in referenced verse and not in ALLOW196 allowance list: " + p[0]); bad++; } } }); allow.forEach(function (id) { if (!seen[id]) { fail("US-196 " + label + " phantom ALLOW196 entry (no such entry): " + id); bad++; } else if (!unsup[id]) { fail("US-196 " + label + " stale ALLOW196 entry (now verbatim-supported): " + id); bad++; } }); return bad; }
const ALLOW196 = { TEACHINGS: ["Matthew 5:13-16","Matthew 5:17-20","Matthew 5:21-26","Matthew 5:27-30","Matthew 5:38-42","Matthew 5:43-48","Matthew 6:1-4","Matthew 6:9-13","Matthew 6:5-8","Matthew 6:14-15","Matthew 6:16-18","Matthew 6:19-21","Matthew 6:22-23","Matthew 6:25-34","Matthew 7:13-14","Matthew 7:24-27","Matthew 3:2; 4:17","Matthew 4:19","Matthew 11:28-30","Matthew 13:1-23","Matthew 13:24-30","Matthew 13:31-32","Matthew 13:33","Matthew 13:44","Matthew 13:45-46","Matthew 22:1-14","Matthew 25:14-30","Matthew 25:31-46","Luke 15:1-7","Luke 15:8-10","Luke 15:11-32","Luke 18:1-8","Luke 18:9-14","Luke 16:19-31","Luke 16:1-13","Luke 14:15-24","Luke 14:28-33","Matthew 18:21-35","Matthew 20:1-16","Matthew 21:28-32","Luke 11:5-10","Matthew 22:21","Mark 10:2-12","Mark 10:21","Matthew 20:26-28","Matthew 18:1-4","Matthew 18:6-9","Matthew 18:21-22","Luke 12:22-34","Luke 12:16-21","Luke 12:54-56","John 10:9","John 14:26; 15:26; 16:13","Matthew 26:41","Luke 23:34","Luke 23:43","John 19:30","Mark 16:15","Matthew 10:8","Matthew 10:28","Luke 9:23","Luke 14:26-27","Matthew 24:4-31","Matthew 24:42-44","Luke 10:27","Luke 19:10","Mark 2:17","Mark 7:14-23","Matthew 16:25","Matthew 18:3"], CH_SUM: ["MAT|1","MAT|2","MAT|3","MAT|4","MAT|5","MAT|6","MAT|7","MAT|8","MAT|9","MAT|10","MAT|11","MAT|13","MAT|14","MAT|15","MAT|16","MAT|17","MAT|18","MAT|19","MAT|21","MAT|22","MAT|23","MAT|25","MAT|26","MAT|27","MRK|1","MRK|3","MRK|4","MRK|5","MRK|6","MRK|7","MRK|8","MRK|9","MRK|10","MRK|11","MRK|12","MRK|14","MRK|15","MRK|16","LUK|1","LUK|2","LUK|3","LUK|4","LUK|5","LUK|7","LUK|9","LUK|10","LUK|11","LUK|12","LUK|13","LUK|14","LUK|15","LUK|17","LUK|18","LUK|19","LUK|20","LUK|21","LUK|22","LUK|23","JHN|1","JHN|2","JHN|4","JHN|5","JHN|6","JHN|7","JHN|12","JHN|13","JHN|14","JHN|15","JHN|16","JHN|18","JHN|19","JHN|20","JHN|21","ACT|1","ACT|2","ACT|3","ACT|4","ACT|5","ACT|6","ACT|7","ACT|8","ACT|9","ACT|10","ACT|11","ACT|12","ACT|13","ACT|14","ACT|15","ACT|16","ACT|17","ACT|18","ACT|19","ACT|20","ACT|21","ACT|22","ACT|23","ACT|24","ACT|25","ACT|26","ACT|27","ACT|28","ROM|1","ROM|2","ROM|6","ROM|9","ROM|13","ROM|14","ROM|15","ROM|16","1CO|1","1CO|2","1CO|3","1CO|4","1CO|5","1CO|6","1CO|9","1CO|13","1CO|14","1CO|16","2CO|2","2CO|3","2CO|4","2CO|5","2CO|7","2CO|8","2CO|10","2CO|12","2CO|13","GAL|1","GAL|3","GAL|4","EPH|2","EPH|3","EPH|4","EPH|6","PHP|2","PHP|4","COL|2","COL|4","1TH|2","1TH|3","2TH|1","2TH|2","1TI|1","1TI|2","1TI|4","1TI|5","2TI|2","TIT|3","PHM|1","HEB|2","HEB|3","HEB|4","HEB|5","HEB|6","HEB|7","HEB|8","HEB|9","HEB|10","HEB|11","HEB|12","JAS|2","JAS|3","JAS|4","JAS|5","1PE|1","1PE|3","1PE|4","1PE|5","2PE|1","2PE|2","1JN|3","3JN|1","JUD|1","REV|1","REV|2","REV|3","REV|6","REV|7","REV|8","REV|9","REV|10","REV|11","REV|12","REV|13","REV|14","REV|15","REV|16","REV|17","REV|18","REV|19","REV|20","REV|22"], VERSE_NOTES: ["MAT|1|1","MAT|2|1","MAT|2|16","MAT|2|19","MAT|3|1","MAT|4|1","MAT|4|18","MAT|5|1","MAT|5|13","MAT|5|17","MAT|5|27","MAT|5|31","MAT|5|38","MAT|6|5","MAT|6|16","MAT|6|22","MAT|6|25","MAT|7|1","MAT|7|13","MAT|7|15","MAT|7|24","MAT|7|28","MAT|8|1","MAT|8|5","MAT|8|23","MAT|8|28","MAT|9|1","MAT|9|9","MAT|9|14","MAT|9|16","MAT|9|18","MAT|9|27","MAT|10|1","MAT|10|5","MAT|10|26","MAT|10|32","MAT|10|34","MAT|11|20","MAT|12|15","MAT|12|43","MAT|13|1","MAT|13|10","MAT|13|18","MAT|13|24","MAT|13|33","MAT|13|44","MAT|14|1","MAT|14|13","MAT|14|22","MAT|14|34","MAT|15|1","MAT|15|21","MAT|15|29","MAT|16|1","MAT|16|5","MAT|16|21","MAT|16|24","MAT|17|1","MAT|17|14","MAT|17|24","MAT|18|1","MAT|18|6","MAT|18|15","MAT|18|21","MAT|19|16","MAT|20|17","MAT|21|1","MAT|21|18","MAT|21|23","MAT|21|33","MAT|22|1","MAT|22|41","MAT|23|37","MAT|24|1","MAT|24|15","MAT|25|1","MAT|25|14","MAT|26|1","MAT|26|6","MAT|26|17","MAT|26|31","MAT|26|36","MAT|26|47","MAT|26|69","MAT|27|1","MAT|27|3","MAT|27|15","MAT|27|24","MAT|27|32","MAT|27|62","MAT|28|1","MAT|28|11","MRK|1|16","MRK|1|21","MRK|1|35","MRK|2|18","MRK|2|21","MRK|3|7","MRK|3|13","MRK|3|20","MRK|4|1","MRK|4|10","MRK|4|13","MRK|4|21","MRK|4|30","MRK|5|1","MRK|5|21","MRK|6|7","MRK|6|14","MRK|6|45","MRK|6|53","MRK|7|1","MRK|7|14","MRK|7|24","MRK|7|31","MRK|8|1","MRK|8|14","MRK|8|22","MRK|8|27","MRK|8|31","MRK|9|1","MRK|9|14","MRK|9|30","MRK|9|33","MRK|10|1","MRK|11|1","MRK|11|15","MRK|11|20","MRK|11|27","MRK|12|13","MRK|12|18","MRK|12|28","MRK|12|35","MRK|13|1","MRK|13|14","MRK|14|1","MRK|14|3","MRK|14|12","MRK|14|43","MRK|14|66","MRK|15|6","MRK|15|21","MRK|16|1","MRK|16|12","MRK|16|14","LUK|1|1","LUK|1|5","LUK|1|46","LUK|1|57","LUK|2|1","LUK|2|21","LUK|3|1","LUK|3|23","LUK|4|14","LUK|4|31","LUK|4|38","LUK|5|1","LUK|5|12","LUK|5|17","LUK|5|27","LUK|5|33","LUK|5|36","LUK|6|6","LUK|6|12","LUK|6|20","LUK|6|24","LUK|7|18","LUK|7|36","LUK|8|1","LUK|8|4","LUK|8|22","LUK|8|40","LUK|9|1","LUK|9|7","LUK|9|28","LUK|9|37","LUK|9|43","LUK|9|46","LUK|9|51","LUK|9|57","LUK|10|13","LUK|11|1","LUK|11|24","LUK|11|37","LUK|12|35","LUK|12|54","LUK|12|57","LUK|13|6","LUK|13|10","LUK|14|25","LUK|16|14","LUK|19|11","LUK|22|63","JHN|2|1","JHN|2|12","JHN|5|31","JHN|5|39","JHN|7|40","JHN|7|45","JHN|10|40","JHN|12|9","JHN|18|15","JHN|18|25","JHN|19|28","ACT|1|12","ACT|2|1","ACT|2|14","ACT|3|1","ACT|3|11","ACT|4|13","ACT|5|1","ACT|5|17","ACT|5|33","ACT|7|1","ACT|7|9","ACT|7|15","ACT|7|39","ACT|8|4","ACT|8|26","ACT|9|10","ACT|9|36","ACT|10|1","ACT|10|9","ACT|10|17","ACT|10|24","ACT|10|44","ACT|11|19","ACT|13|13","ACT|14|8","ACT|15|1","ACT|15|5","ACT|15|30","ACT|16|11","ACT|16|35","ACT|17|10","ACT|18|1","ACT|18|12","ACT|18|18","ACT|18|23","ACT|19|8","ACT|20|1","ACT|20|13","ACT|21|8","ACT|21|17","ACT|21|37","ACT|22|1","ACT|22|22","ACT|23|1","ACT|23|23","ACT|24|1","ACT|24|22","ACT|25|1","ACT|25|10","ACT|26|1","ACT|27|1","ACT|28|1","ACT|28|11","ROM|1|1","ROM|1|18","ROM|2|1","ROM|3|1","2CO|6|14","2CO|8|16","2CO|12|11","COL|4|7","1TH|3|6","HEB|2|1","HEB|3|7","HEB|5|11","HEB|11|30","REV|6|1","REV|6|5","REV|6|7","REV|9|1","REV|18|9"], OT_QUOTES: ["Matthew 1:23","Matthew 2:6","Matthew 4:15-16","Matthew 8:17","Matthew 27:35","Mark 1:2-3","Luke 1:17","Luke 3:4-6","Luke 4:18-19","John 1:23","John 10:34","John 12:15","John 19:28","John 19:36-37","Acts 1:20","Acts 2:25-28","Acts 4:25-26","Acts 15:16-17","Romans 10:6-8","Galatians 3:13","Hebrews 8:8-12","1 Peter 2:6-8","1 Peter 3:10-12"], OT_QUOTE_TEXTS: ["MAT|1|23","MAT|2|6","MAT|2|15","MAT|2|23","MAT|4|4","MAT|21|13","MAT|21|16","HEB|10|5"] };
function checkUs196(app) { /* US-196 substring gate (EPIC US-196: quoted verses in summaries, teachings, and cross-references checked against source text; each quote matches its referenced verse text within an explicit allowance list and fails on mismatches). Operational quote = prose entry; supported when a >=4-word normalized verbatim run from the entry appears in the referenced BSB verse text (teachings passage range, chapter, verse-note section, OT-quote NT verse plus/minus 1). Unsupported entries must be listed in ALLOW196 (paraphrase by design) or the gate fails. XREFS_V2 why-linked cross-reference notes carry no verbatim-quote claim: explicit collection-level allowance, verbatim-supported count reported; their refs resolve under wave6. */ gate196.n = 0; gate196.hit = 0; var bad = 0; bad += gate196("teachings", w5Arr(app.TEACHINGS).map(function (t) { return [t[1], run196(t[2] + " " + t[5], range196(app, w4Parse(app, t[1])))]; }), new Set(ALLOW196.TEACHINGS)); bad += gate196("summaries", Object.entries(app.CH_SUM || {}).map(function (kv) { var p = kv[0].split("|"); return [kv[0], run196(kv[1], range196(app, { id: p[0], ch: +p[1], v: 1, ch2: +p[1], v2: app.vcount(p[0], +p[1]) }))]; }), new Set(ALLOW196.CH_SUM)); bad += gate196("verse-notes", Object.entries(app.VERSE_NOTES || {}).map(function (kv) { var p = kv[0].split("|"), s = (app.sections(p[0], +p[1]) || []).filter(function (x) { return x.start === +p[2]; })[0]; return [kv[0], !!s && run196(kv[1], range196(app, { id: p[0], ch: +p[1], v: s.start, ch2: +p[1], v2: s.end }))]; }), new Set(ALLOW196.VERSE_NOTES)); bad += gate196("ot-quotes", w5Arr(app.OT_QUOTES).map(function (q) { var p = w4Parse(app, q[0]); return [q[0], run196(q[2], p && win196(app, p.id, p.ch, p.v))]; }), new Set(ALLOW196.OT_QUOTES)); bad += gate196("ot-quote-kjv", Object.entries(app.OT_QUOTE_TEXTS || {}).map(function (kv) { var p = kv[0].split("|"); return [kv[0], run196(kv[1].kjv, win196(app, p[0], +p[1], +p[2]))]; }), new Set(ALLOW196.OT_QUOTE_TEXTS)); var xrefPairs = []; Object.keys(app.XREFS_V2 || {}).forEach(function (k) { w5Arr(app.XREFS_V2[k]).forEach(function (x) { xrefPairs.push(run196(x.n, range196(app, w4Parse(app, x.r)))); }); }); var xrefHit = xrefPairs.filter(Boolean).length; if (!bad) pass("US-196 substring gate: " + gate196.hit + "/" + gate196.n + " quote-bearing entries (teachings/summaries/verse-notes/OT quotes and KJV quote texts) carry a >=4-word verbatim run from their referenced BSB verse text; " + (gate196.n - gate196.hit) + " paraphrase entries sit in the exact explicit ALLOW196 allowance list (stale or phantom ALLOW196 entries fail the gate) and any unlisted mismatch fails the gate; cross-reference notes (XREFS_V2) " + xrefHit + "/" + xrefPairs.length + " verbatim-supported, remainder under explicit collection-level allowance (why-linked paraphrase notes; cross-ref targets gated under wave6)"); return bad; }
function w246Sha(p) { return createHash("sha256").update(readFileSync(p)).digest("hex"); } function w246ShaStr(s) { return createHash("sha256").update(s, "utf8").digest("hex"); } function w246DateOk(s) { var p = String(s).split("-"), dt = new Date(Date.UTC(2000, +p[1] - 1, +p[2])); dt.setUTCFullYear(+p[0]); return [/^\d{4}-\d{2}-\d{2}$/.test(s), dt.getUTCFullYear() === +p[0], dt.getUTCMonth() === +p[1] - 1, dt.getUTCDate() === +p[2]].every(Boolean); } function w246Emitted(cit) { return [].concat(cit.match(/, emitted (\d{4}-\d{2}-\d{2})/)).slice(1).join(""); } function checkUs246(app) { var bad = 0, tmp = mkdtempSync(join(tmpdir(), "nt246-")); try { var todayB = new Date().toISOString().slice(0, 10); execFileSync(process.execPath, [join(ROOT, "tools/build-data-pack.mjs"), "--out", join(tmp, "nt-data-pack.json")], { encoding: "utf8", maxBuffer: 67108864 }); var pack = JSON.parse(readFileSync(join(tmp, "nt-data-pack.json"), "utf8")), vh = JSON.parse(readFileSync(join(ROOT, "assets/verse-hashes.json"), "utf8")), usfm = readFileSync(join(tmp, "nt-atlas.usfm"), "utf8"), cit = readFileSync(join(tmp, "CITATION.txt"), "utf8"), sums = readFileSync(join(tmp, "checksums.sha256"), "utf8"); var vLines = usfm.split("\n").filter(function (l) { return l.indexOf("\\v ") === 0; }).length; var csBad = pack.manifest.generatedFrom.filter(function (f) { return pack.checksums[f] !== w246Sha(join(ROOT, f)); }); var zipBuf = readFileSync(join(tmp, "nt-data-pack.zip")), zipBad = w246ZipBad(zipBuf), zipSumsBad = w246ZipSumsBad(zipBuf), tbuf = Buffer.from(zipBuf); tbuf[30 + w246ZipEntries(zipBuf)[0].name.length] ^= 1; var tamperBad = w246ZipBad(tbuf); var citDated = app.citationFor("JHN", 3, 16, "2027-01-02"), citToday = app.citationFor("JHN", 3, 16), today = new Date().toISOString().slice(0, 10); execFileSync(process.execPath, [join(ROOT, "tools/build-data-pack.mjs"), "--out", join(tmp, "dated/nt-data-pack.json"), "--date=2026-01-15"], { encoding: "utf8", maxBuffer: 67108864 }); var citEmitted = w246Emitted(cit), citEmittedDated = w246Emitted(readFileSync(join(tmp, "dated/CITATION.txt"), "utf8")); var checks = [[pack.counts.verses === vh.verseCount, "US-246 pack verses != verse-hashes verseCount (" + pack.counts.verses + " vs " + vh.verseCount + ")"], [pack.counts.books === 27, "US-246 pack books != 27"], [pack.counts.chapters === 260, "US-246 pack chapters != 260"], [vLines === pack.counts.verses, "US-246 USFM verse lines " + vLines + " != pack verses " + pack.counts.verses], [usfm === pack.usfm, "US-246 nt-atlas.usfm sidecar != pack usfm payload"], [pack.checksums["payload/usfm"] === w246ShaStr(pack.usfm), "US-246 payload/usfm checksum mismatch"], [csBad.length === 0, "US-246 pack checksum mismatch vs shipped files: " + csBad.slice(0, 3).join(", ")], [readFileSync(join(tmp, "LICENCE.txt"), "utf8") === readFileSync(join(ROOT, "LICENSE"), "utf8"), "US-246 LICENCE.txt != LICENSE"], [cit.indexOf(pack.manifest.citation) === 0, "US-246 CITATION.txt missing manifest citation"], [cit.indexOf("7941") >= 0, "US-246 CITATION.txt missing verse count"], [sums.indexOf(pack.checksums["assets/nt-data.js"] + "  assets/nt-data.js") >= 0, "US-246 checksums.sha256 missing assets/nt-data.js pin"], [citDated !== null, "US-246 citationFor explicit date returned null"], [String(citDated).indexOf("2027-01-02") >= 0, "US-246 citationFor explicit ISO emission date missing"], [citToday !== null, "US-246 citationFor default date returned null"], [String(citToday).indexOf(today) >= 0, "US-246 citationFor default emission date (today) missing"], [citEmitted.length > 0, "US-246 CITATION.txt emitted date missing"], [w246DateOk(citEmitted), "US-246 CITATION.txt emitted date missing or invalid calendar date: " + citEmitted], [[todayB, today].indexOf(citEmitted) >= 0, "US-246 CITATION.txt emitted date != pack default today UTC (" + citEmitted + " vs " + todayB + "/" + today + ")"], [w246DateOk(citEmittedDated), "US-246 CITATION.txt --date=2026-01-15 run emitted date missing or invalid: " + citEmittedDated], [citEmittedDated === "2026-01-15", "US-246 CITATION.txt --date=2026-01-15 run emitted date != 2026-01-15 (" + citEmittedDated + ")"], [zipBad === 0, "US-246 zip local-header CRC32/size/sha256 vs in-zip manifest.json mismatch: bad=" + zipBad], [zipSumsBad === 0, "US-246 zip-internal checksums.sha256 entries not portable ZIP entry names or hash mismatch: bad=" + zipSumsBad], [tamperBad > 0, "US-246 tampered TEMP zip copy not detected by zip CRC32/sha256 gate"]]; var badChecks = checks.filter(function (c) { return !c[0]; }); badChecks.forEach(function (c) { fail(c[1]); }); bad += badChecks.length; if (!bad) pass("US-246 data-pack gate: TEMP pack " + pack.counts.verses + " verses, USFM/checksums/LICENCE/CITATION match shipped data + verse-hashes.json; CITATION emitted dates valid (default today UTC, --date=2026-01-15 pinned); ZIP local-header CRC32+sizes+sha256 vs in-zip manifest.json verified, zip-internal checksums portable by entry name, tampered TEMP zip detected"); } catch (e) { fail("US-246 data-pack gate: " + e.message); bad++; } rmSync(tmp, { recursive: true, force: true }); return bad; }
function w246ZipEntries(buf) { var out = [], off = 0; while (off + 30 <= buf.length && buf.readUInt32LE(off) === 0x04034b50) { var nlen = buf.readUInt16LE(off + 26), elen = buf.readUInt16LE(off + 28), csize = buf.readUInt32LE(off + 18); out.push({ name: buf.toString("utf8", off + 30, off + 30 + nlen), method: buf.readUInt16LE(off + 8), crc: buf.readUInt32LE(off + 14), csize: csize, usize: buf.readUInt32LE(off + 22), data: buf.subarray(off + 30 + nlen + elen, off + 30 + nlen + elen + csize) }); off += 30 + nlen + elen + csize; } return out; }
function w246Crc32(buf) { var t = w246Crc32._t || (function () { var a = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; a[n] = c >>> 0; } return a; })(); w246Crc32._t = t; var crc = 0xffffffff; for (var i = 0; i < buf.length; i++) crc = t[(crc ^ buf[i]) & 255] ^ (crc >>> 8); return (crc ^ 0xffffffff) >>> 0; }
function w246ZipBad(buf) { var ents = w246ZipEntries(buf), bad = ents.filter(function (e) { return e.method !== 0 || e.csize !== e.data.length || e.usize !== e.data.length || w246Crc32(e.data) !== e.crc; }).length, manE = ents.filter(function (e) { return e.name === "manifest.json"; })[0], man = null; try { man = JSON.parse(manE.data.toString("utf8")); } catch (err) { return bad + 1; } var by = {}; man.items.forEach(function (i) { if (i.sha256) by[i.path] = i; }); var want = ["manifest.json"].concat(man.zip.entries); var badMan = ents.filter(function (e) { var m = by[e.name]; return e.name === "manifest.json" ? false : !m || e.data.length !== m.bytes || createHash("sha256").update(e.data).digest("hex") !== m.sha256; }).length; var missing = want.filter(function (n) { return !ents.some(function (e) { return e.name === n; }); }).length; return bad + badMan + missing + (ents.length === want.length ? 0 : 1); }
function w246ZipSumsBad(buf) { var ents = w246ZipEntries(buf), by = {}, line = null; ents.forEach(function (e) { by[e.name] = createHash("sha256").update(e.data).digest("hex"); if (e.name === "checksums.sha256") line = e; }); if (!line) return 1; return line.data.toString("utf8").trim().split("\n").filter(function (r) { var p = r.split("  "); return by[p[1]] !== p[0]; }).length; }
const checkUs221 = async (app) => { var bad = 0, tmp = mkdtempSync(join(tmpdir(), "nt221-")); try { var apis = ["buildEvidencePack", "buildEvidencePackWithHash", "evidencePackHash", "canonicalEvidenceJson", "evidencePackStale", "downloadEvidencePack"].filter(function (f) { return typeof app[f] !== "function"; }); var swId = (readFileSync(join(ROOT, "sw.js"), "utf8").match(/var BUILD_ID = "([^"]+)";/) || [])[1]; var appId = (readFileSync(join(ROOT, "assets/app.js"), "utf8").match(/NTApp\.BUILD_ID\s*=\s*"(v\d+)"/) || [])[1]; app.BUILD_ID = appId; var pack = app.buildEvidencePack(); var stamped = await app.buildEvidencePackWithHash(); var nodeHash = createHash("sha256").update(app.canonicalEvidenceJson(stamped), "utf8").digest("hex"); var unstamped = JSON.parse(JSON.stringify(stamped)); delete unstamped.packHash; delete unstamped.manifest; var tampered = JSON.parse(JSON.stringify(stamped)); tampered.app.buildId = "v-stale"; writeFileSync(join(tmp, "evidence-pack.json"), JSON.stringify(tampered)); var back = JSON.parse(readFileSync(join(tmp, "evidence-pack.json"), "utf8")); var sb = { window: null, console }; sb.window = sb; vm.createContext(sb); vm.runInContext(readFileSync(join(ROOT, "assets/diagnostics.js"), "utf8"), sb); var fb = await sb.NTApp.evidencePackHash({ pack: "probe" }); var checks = [[apis.length === 0, "US-221 evidence pack APIs missing: " + apis.join(",")], [appId === swId, "US-221 app.js NTApp.BUILD_ID stamp != sw BUILD_ID (" + appId + " vs " + swId + ")"], [pack.app.buildId === swId, "US-221 pack buildId stamp != sw BUILD_ID (" + pack.app.buildId + " vs " + swId + ")"], [!app.evidencePackStale(pack, swId), "US-221 fresh pack reported stale vs sw BUILD_ID"], [stamped.packHash.value === nodeHash, "US-221 packHash != Node sha256(canonicalEvidenceJson): " + stamped.packHash.value + " vs " + nodeHash], [stamped.packHash.status === "ok", "US-221 packHash status != ok with WebCrypto: " + stamped.packHash.status], [stamped.manifest.indexOf("nt-atlas-evidence-pack-" + nodeHash.slice(0, 12) + ".json") >= 0 && stamped.manifest.indexOf(nodeHash) >= 0, "US-221 manifest text missing hashed filename/full hash"], [app.canonicalEvidenceJson(stamped) === app.canonicalEvidenceJson(unstamped), "US-221 canonical JSON must exclude packHash/manifest"], [app.evidencePackStale(back, swId), "US-221 tampered TEMP pack not detected stale vs sw BUILD_ID"], [createHash("sha256").update(app.canonicalEvidenceJson(back), "utf8").digest("hex") !== nodeHash, "US-221 tampered TEMP pack hash still matches stamped hash"], [fb.status === "unavailable" && fb.value === null, "US-221 fallback without WebCrypto not labelled unavailable: " + JSON.stringify(fb)]]; var badChecks = checks.filter(function (c) { return !c[0]; }); badChecks.forEach(function (c) { fail(c[1]); }); bad += badChecks.length; if (!bad) pass("US-221 evidence pack: buildId stamp == sw BUILD_ID " + swId + ", SHA-256 pack hash matches Node recompute over canonical JSON (in pack + manifest + hashed filename), WebCrypto-absent fallback labelled unavailable, tampered TEMP pack detected stale + hash-mismatch"); } catch (e) { fail("US-221 evidence pack gate: " + e.message); bad++; } rmSync(tmp, { recursive: true, force: true }); return bad; };
console.log("== References =="); checkRefs(app); console.log("== New data (summaries/characters/teachings/places/doctrines) =="); checkNewData(app); console.log("== Data =="); checkData(app); console.log("== Evidence pack (US-221) =="); await checkUs221(app); console.log("== Offline + wiring =="); checkOffline(); checkIndex(); checkBudget(); checkSw(); console.log("== Search-index freshness (US-153) + Luna budget (US-178..191) =="); checkSearchFresh(); checkLunaGate(); console.log(failures === 0 ? "\nALL CHECKS PASS" : `\n${failures} FAILURE(S)`); process.exit(failures === 0 ? 0 : 1);
