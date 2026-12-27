// Perf baseline report for the NT Atlas (US-158/US-163). Run: node tools/perf-baseline.mjs
// Measures per-file KB (raw + gzip), the upfront/lazy/total split (index.html scripts +
// style.css = upfront, LAZY_SCRIPTS in assets/app.js not already upfront = lazy, same
// parsing as tools/verify.mjs checkBudget), the top-20 heaviest scripts, a parse-time
// proxy (vm.Script compile) and a vm sandbox load time, plus script/verse/DOM-id counts.
// Default: writes docs/perf-baseline.md and prints a JSON summary to stdout.
// This is a report, not a gate: exit 0 unless measurement itself fails. The budget
// gate stays in tools/verify.mjs. All byte/KB/count figures are deterministic for a
// given tree; timings are indicative only (machine- and load-dependent).
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync } from "node:fs";
import { join, dirname, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import zlib from "node:zlib";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
function parseVerifyBudgetKb() {
  const src = readFileSync(join(ROOT, "tools/verify.mjs"), "utf8");
  const m = src.match(/\bBUDGET_KB\s*=\s*(\d+(?:\.\d+)?)/);
  if (!m) throw new Error("BUDGET_KB not found in tools/verify.mjs");
  return Number(m[1]);
}
const DEFAULT_BUDGET_KB = parseVerifyBudgetKb(); // parsed from BUDGET_KB in tools/verify.mjs checkBudget
const TIMING_RUNS = 3;
const FENCE = String.fromCharCode(96).repeat(3);

function kb(bytes) { return Math.round((bytes / 1024) * 10) / 10; }
function median(nums) {
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
function round1(n) { return Math.round(n * 10) / 10; }

function parseUpfrontScripts(html) {
  return [...html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
}
function parseLazyScripts(appSrc) {
  const m = appSrc.match(/LAZY_SCRIPTS\s*=\s*\[([^\]]+)\]/);
  if (!m) return [];
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
}
function parseDomIds(html) {
  const found = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  return { occurrences: found.length, unique: [...new Set(found)].sort() };
}
function gzipBytes(buf) { return zlib.gzipSync(buf, { level: 9 }).length; }

function sizeRow(rel, bucket, missing) {
  const p = join(ROOT, rel);
  if (!existsSync(p)) { missing.push(rel); return null; }
  const buf = readFileSync(p);
  return { file: rel, bucket, bytes: buf.length, kb: kb(buf.length), gzipBytes: gzipBytes(buf), code: buf.toString("utf8") };
}
function sumBucket(rows, bucket) {
  const mine = rows.filter((r) => r.bucket === bucket);
  const bytes = mine.reduce((a, r) => a + r.bytes, 0);
  const gz = mine.reduce((a, r) => a + r.gzipBytes, 0);
  return { files: mine.length, bytes, kb: kb(bytes), gzipBytes: gz, gzipKb: kb(gz) };
}

// Parse-time proxy: compile each script with vm.Script (parse only, no execution),
// TIMING_RUNS passes; per-file median plus median/min totals. Indicative only.
function parseTimings(scriptRows) {
  const perFile = new Map(scriptRows.map((r) => [r.file, []]));
  const totals = [];
  for (let run = 0; run < TIMING_RUNS; run++) {
    const t0 = performance.now();
    for (const r of scriptRows) {
      const s = performance.now();
      new vm.Script("//perf-parse-" + run + "\n" + r.code, { filename: r.file });
      perFile.get(r.file).push(performance.now() - s);
    }
    totals.push(performance.now() - t0);
  }
  const medians = new Map([...perFile].map(([f, ts]) => [f, round1(median(ts))]));
  return { perFile: medians, totalMedianMs: round1(median(totals)), totalMinMs: round1(Math.min(...totals)) };
}

function stubElement() {
  return {
    style: {}, dataset: {}, hidden: false, textContent: "", innerHTML: "",
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {}, getAttribute: () => null, appendChild() {}, removeChild() {},
    addEventListener() {}, removeEventListener() {}, focus() {}, click() {}, remove() {},
    closest: () => null,
    querySelector: () => stubElement(), querySelectorAll: () => [],
    getBoundingClientRect: () => ({ top: 0, left: 0, bottom: 0, right: 0, width: 0, height: 0 }),
  };
}
function makeSandbox() {
  const el = () => stubElement();
  const documentStub = {
    querySelector: el, querySelectorAll: () => [], getElementById: el,
    addEventListener() {}, removeEventListener() {}, createElement: el,
    body: stubElement(), documentElement: stubElement(), hidden: false, readyState: "complete",
  };
  const sandbox = {
    console, document: documentStub, performance, URL, URLSearchParams,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: { userAgent: "perf-baseline" },
    location: { hash: "", search: "", pathname: "/" },
    innerWidth: 1024, innerHeight: 768,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0,
    addEventListener() {}, removeEventListener() {},
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  return sandbox;
}
// Sandbox load time of the full accounted script set in load order (upfront index
// order, then lazy), fresh sandbox per run, per-file try/catch so one stubbed-out
// browser API cannot abort the measurement. App data comes from the first run.
function sandboxLoadOnce(scriptRows, run) {
  const sandbox = makeSandbox();
  const failures = [];
  const t0 = performance.now();
  for (const r of scriptRows) {
    try { vm.runInContext("//perf-load-" + run + "\n" + r.code, sandbox, { filename: r.file }); }
    catch (e) { failures.push(r.file + ": " + String((e && e.message) || e).slice(0, 160)); }
  }
  return { ms: performance.now() - t0, failures, app: sandbox.NTApp };
}
function sandboxTimings(scriptRows) {
  const totals = [];
  let first = null;
  for (let run = 0; run < TIMING_RUNS; run++) {
    const r = sandboxLoadOnce(scriptRows, run);
    totals.push(r.ms);
    if (!first) first = r;
  }
  return { totalMedianMs: round1(median(totals)), totalMinMs: round1(Math.min(...totals)), failures: first.failures, app: first.app };
}
function countApp(app) {
  const empty = { books: null, chapters: null, verses: null, words: null };
  if (!app || !app.NT_ORDER || !app.NT) return empty;
  try {
    return {
      books: Object.keys(app.NT).length,
      chapters: app.NT_ORDER.reduce((a, id) => a + app.chapterCount(id), 0),
      verses: app.NT_ORDER.reduce((a, id) => a + app.vcount(id), 0),
      words: app.WORDCOUNT || null,
    };
  } catch { return empty; }
}

function collectRows(opts) {
  const html = readFileSync(join(ROOT, "index.html"), "utf8");
  const appSrc = readFileSync(join(ROOT, "assets/app.js"), "utf8");
  const upfrontScripts = parseUpfrontScripts(html);
  const upSet = new Set(upfrontScripts);
  const lazyAll = parseLazyScripts(appSrc);
  const lazyScripts = lazyAll.filter((f) => !upSet.has(f));
  const missing = [];
  const rows = [];
  for (const f of upfrontScripts) { const r = sizeRow(f, "upfront", missing); if (r) rows.push(r); }
  const styleRow = sizeRow("assets/style.css", "upfront", missing);
  if (styleRow) rows.push(styleRow);
  for (const f of lazyScripts) { const r = sizeRow(f, "lazy", missing); if (r) rows.push(r); }
  const accounted = new Set(rows.map((r) => r.file));
  const onDisk = readdirSync(join(ROOT, "assets")).filter((f) => f.endsWith(".js")).map((f) => "assets/" + f).sort();
  const orphans = onDisk.filter((f) => !accounted.has(f));
  for (const f of orphans) { const r = sizeRow(f, "other", missing); if (r) rows.push(r); }
  const scriptRows = rows.filter((r) => r.file.endsWith(".js") && r.bucket !== "other");
  return { html, upfrontScripts, lazyAll, lazyScripts, rows, scriptRows, missing, orphans, onDisk, opts };
}

function top20Of(rows) {
  return [...rows].sort((a, b) => b.bytes - a.bytes).slice(0, 20)
    .map((r) => ({ file: r.file, bucket: r.bucket, bytes: r.bytes, kb: r.kb, gzipKb: kb(r.gzipBytes), sharePct: null }));
}

function buildSummary(c) {
  const upfront = sumBucket(c.rows, "upfront");
  const lazy = sumBucket(c.rows, "lazy");
  const other = sumBucket(c.rows, "other");
  const totalBytes = upfront.bytes + lazy.bytes;
  const totalGz = upfront.gzipBytes + lazy.gzipBytes;
  const total = { files: upfront.files + lazy.files, bytes: totalBytes, kb: kb(totalBytes), gzipBytes: totalGz, gzipKb: kb(totalGz) };
  const parse = parseTimings(c.scriptRows);
  const load = sandboxTimings(c.scriptRows);
  const counts = countApp(load.app);
  const ids = parseDomIds(c.html);
  const top = top20Of(c.rows);
  for (const t of top) t.sharePct = round1((t.bytes / totalBytes) * 100);
  const files = c.rows.map((r) => ({
    file: r.file, bucket: r.bucket, bytes: r.bytes, kb: r.kb,
    gzipBytes: r.gzipBytes, gzipKb: kb(r.gzipBytes),
    parseMsMedian: r.file.endsWith(".js") ? (parse.perFile.get(r.file) ?? null) : null,
  }));
  const dupCount = c.upfrontScripts.length - new Set(c.upfrontScripts).size;
  return {
    tool: "tools/perf-baseline.mjs",
    generatedAt: new Date().toISOString(),
    budgetKb: c.opts.budgetKb,
    budgetStatus: total.kb <= c.opts.budgetKb ? "PASS" : "OVER",
    overBudgetKb: round1(Math.max(0, total.kb - c.opts.budgetKb)),
    buckets: { upfront, lazy, total, other },
    counts: {
      scriptsUpfront: c.upfrontScripts.length,
      scriptsLazy: c.lazyScripts.length,
      scriptsTotalBudget: c.upfrontScripts.length + c.lazyScripts.length,
      assetsJsOnDisk: c.onDisk.length,
      orphanScripts: c.orphans.length,
      duplicateUpfrontScripts: dupCount,
      lazyListedButAlreadyUpfront: c.lazyAll.length - c.lazyScripts.length,
      books: counts.books, chapters: counts.chapters, verses: counts.verses, words: counts.words,
      domIdsUnique: ids.unique.length, domIdsOccurrences: ids.occurrences,
      indexHtmlBytes: statSync(join(ROOT, "index.html")).size,
      serviceWorkerBytes: existsSync(join(ROOT, "sw.js")) ? statSync(join(ROOT, "sw.js")).size : null,
    },
    timings: {
      indicative: true,
      runs: TIMING_RUNS,
      parseMsMedian: parse.totalMedianMs, parseMsMin: parse.totalMinMs,
      sandboxLoadMsMedian: load.totalMedianMs, sandboxLoadMsMin: load.totalMinMs,
      sandboxFailures: load.failures,
    },
    top20: top,
    files,
    domIds: ids.unique,
    orphans: c.orphans,
    missing: c.missing,
  };
}

function mdTable(headers, rows) {
  const head = "| " + headers.join(" | ") + " |";
  const sep = "| " + headers.map(() => "---").join(" | ") + " |";
  return [head, sep, ...rows.map((r) => "| " + r.join(" | ") + " |")].join("\n");
}
function bucketRows(s) {
  const b = s.buckets;
  const row = (name, v) => [name, String(v.files), String(v.bytes), String(v.kb), String(v.gzipKb)];
  return [row("Upfront (index.html scripts + style.css)", b.upfront), row("Lazy (LAZY_SCRIPTS deferred)", b.lazy), row("Total (upfront + lazy, budget scope)", b.total), row("Other (on disk, unreferenced)", b.other)];
}
function countRows(s) {
  const c = s.counts;
  const row = (k, v) => [k, String(v)];
  return [
    row("Scripts upfront (index.html)", c.scriptsUpfront),
    row("Scripts lazy (LAZY_SCRIPTS, not upfront)", c.scriptsLazy),
    row("Scripts in budget total", c.scriptsTotalBudget),
    row("assets/*.js on disk", c.assetsJsOnDisk),
    row("Orphan scripts (unreferenced)", c.orphanScripts),
    row("Duplicate upfront script entries", c.duplicateUpfrontScripts),
    row("LAZY_SCRIPTS entries already upfront", c.lazyListedButAlreadyUpfront),
    row("Books", c.books), row("Chapters", c.chapters), row("Verses", c.verses), row("Words", c.words),
    row("DOM ids in index.html (unique)", c.domIdsUnique),
    row("DOM id occurrences in index.html", c.domIdsOccurrences),
    row("index.html bytes (excluded from budget total)", c.indexHtmlBytes),
    row("sw.js bytes (excluded from budget total)", c.serviceWorkerBytes),
  ];
}
function timingRows(s) {
  const t = s.timings;
  const row = (k, v) => [k, String(v)];
  return [
    row("Runs per timing (fresh sandbox each)", t.runs),
    row("Parse proxy, all budget scripts (median ms)", t.parseMsMedian),
    row("Parse proxy, all budget scripts (min ms)", t.parseMsMin),
    row("Sandbox load, all budget scripts (median ms)", t.sandboxLoadMsMedian),
    row("Sandbox load, all budget scripts (min ms)", t.sandboxLoadMsMin),
    row("Sandbox load failures (first run)", t.sandboxFailures.length),
  ];
}
function top20Rows(s) {
  return s.top20.map((t, i) => [String(i + 1), "`" + t.file + "`", t.bucket, String(t.kb), String(t.gzipKb), String(t.sharePct)]);
}
function fileRows(s) {
  return s.files.map((f, i) => [String(i + 1), "`" + f.file + "`", f.bucket, String(f.kb), String(f.gzipKb), f.parseMsMedian === null ? "-" : String(f.parseMsMedian)]);
}
function renderMarkdown(s) {
  const date = s.generatedAt.slice(0, 10);
  const failures = s.timings.sandboxFailures.length ? s.timings.sandboxFailures.map((f) => "- `" + f + "`").join("\n") : "- none";
  const orphans = s.orphans.length ? s.orphans.map((f) => "`" + f + "`").join(", ") : "none";
  const missing = s.missing.length ? s.missing.join(", ") : "none";
  const lines = [
    "# Perf baseline (US-158/US-163)",
    "",
    "Generated by `tools/perf-baseline.mjs` on " + date + " (full timestamp in the JSON summary). Do not edit by hand; re-run the tool instead.",
    "",
    "## How to re-run",
    "",
    FENCE,
    "node tools/perf-baseline.mjs",
    FENCE,
    "",
    "That rewrites this file and prints the JSON summary to stdout. Variants:",
    "",
    FENCE,
    "node tools/perf-baseline.mjs --md-stdout --no-write",
    "node tools/perf-baseline.mjs --json-out perf-baseline.json",
    "node tools/perf-baseline.mjs --out docs/perf-baseline.md --budget-kb " + s.budgetKb,
    FENCE,
    "",
    "Exit code is 0 unless measurement itself fails (missing index.html, app.js, or an accounted file). Being over budget does not fail this report; the gate is the budget check in `node tools/verify.mjs`.",
    "",
    "## Method",
    "",
    "- Upfront = every `<script src>` in index.html (in document order) plus assets/style.css. Lazy = LAZY_SCRIPTS entries in assets/app.js that are not already upfront. Total = upfront + lazy. This matches the parsing in tools/verify.mjs checkBudget. index.html and sw.js bytes are reported for context and excluded from the total.",
    "- KB = bytes / 1024, one decimal. Gzip KB = gzip level 9 size / 1024, one decimal.",
    "- Parse-time proxy = time to compile every budget script with vm.Script (parse only, no execution), median of 3 passes. Sandbox load = time to execute all budget scripts in one vm context with a stub DOM (load order: upfront, then lazy), median of 3 fresh contexts. Each pass runs a uniquely prefixed copy of the source so the vm compile cache cannot reuse bytecode across passes. Timings are indicative only: they depend on machine and load and are not browser timings.",
    "- Counts: books/chapters/verses/words come from the sandbox-loaded NTApp (NT_ORDER, chapterCount, vcount); DOM ids are the id attributes in index.html.",
    "",
    "## Budget",
    "",
    "- Budget ceiling: " + s.budgetKb + " KB (parsed from BUDGET_KB in tools/verify.mjs)",
    "- Total: " + s.buckets.total.kb + " KB raw, " + s.buckets.total.gzipKb + " KB gzip",
    "- Status: " + s.budgetStatus + " (over by " + s.overBudgetKb + " KB)",
    "",
    mdTable(["Bucket", "Files", "Bytes", "KB", "Gzip KB"], bucketRows(s)),
    "",
    "## Counts",
    "",
    mdTable(["Count", "Value"], countRows(s)),
    "",
    "## Timings (indicative)",
    "",
    mdTable(["Measure", "Value"], timingRows(s)),
    "",
    "Sandbox load failures:",
    "",
    failures,
    "",
    "## Top 20 heaviest scripts",
    "",
    mdTable(["#", "File", "Bucket", "KB", "Gzip KB", "Share of total %"], top20Rows(s)),
    "",
    "## Per-file (load order)",
    "",
    mdTable(["#", "File", "Bucket", "KB", "Gzip KB", "Parse ms (median)"], fileRows(s)),
    "",
    "## Notes",
    "",
    "- Orphan scripts (on disk, not upfront or lazy): " + orphans,
    "- Missing accounted files: " + missing,
    "- Per-file parse ms is the median vm.Script compile time over 3 passes; style.css has no parse time (-). Timings are indicative; sizes and counts are exact for this tree.",
    "",
  ];
  return lines.join("\n");
}

const VALUE_FLAGS = { "--out": "out", "--json-out": "jsonOut", "--budget-kb": "budgetKb" };
function parseArgs(argv) {
  const opts = { out: "docs/perf-baseline.md", jsonOut: null, budgetKb: DEFAULT_BUDGET_KB, mdStdout: false, noWrite: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--md-stdout") opts.mdStdout = true;
    else if (a === "--no-write") opts.noWrite = true;
    else if (VALUE_FLAGS[a]) {
      const v = argv[i + 1];
      if (!v || v.startsWith("--")) throw new Error("flag " + a + " needs a value");
      opts[VALUE_FLAGS[a]] = a === "--budget-kb" ? Number(v) : v;
      i++;
    } else throw new Error("unknown flag: " + a);
  }
  if (!Number.isFinite(opts.budgetKb) || opts.budgetKb <= 0) throw new Error("--budget-kb must be a positive number");
  return opts;
}
function usage() {
  return [
    "Usage: node tools/perf-baseline.mjs [options]",
    "",
    "  --out <path>        Markdown report path (default docs/perf-baseline.md)",
    "  --json-out <path>   Also write the JSON summary to this file",
    "  --budget-kb <n>     Budget ceiling in KB (default: BUDGET_KB parsed from tools/verify.mjs)",
    "  --md-stdout         Print Markdown to stdout instead of JSON",
    "  --no-write          Do not write the Markdown file",
    "  --help              Show this help",
    "",
    "Default: writes the Markdown report and prints the JSON summary to stdout.",
  ].join("\n");
}
function writeOut(relPath, content) {
  const p = isAbsolute(relPath) ? relPath : join(ROOT, relPath);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content.endsWith("\n") ? content : content + "\n", "utf8");
}
function main() {
  let opts;
  try { opts = parseArgs(process.argv.slice(2)); }
  catch (e) { console.error("perf-baseline: " + e.message); console.error(usage()); process.exitCode = 2; return; }
  if (opts.help) { console.log(usage()); return; }
  const collected = collectRows(opts);
  const summary = buildSummary(collected);
  const markdown = renderMarkdown(summary);
  const json = JSON.stringify(summary, null, 2);
  if (!opts.noWrite) writeOut(opts.out, markdown);
  if (opts.jsonOut) writeOut(opts.jsonOut, json);
  console.log(opts.mdStdout ? markdown : json);
  const problems = [];
  if (summary.missing.length) problems.push("missing accounted files: " + summary.missing.join(", "));
  if (!collected.lazyAll.length) problems.push("LAZY_SCRIPTS not found or empty in assets/app.js");
  if (problems.length) { console.error("perf-baseline: " + problems.join("; ")); process.exitCode = 1; }
}
main();
