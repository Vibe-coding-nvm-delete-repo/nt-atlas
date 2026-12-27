// Throttled-CPU performance gate for NT Atlas (US-160). Run: node tools/perf-throttled.mjs
// Records cold-start and largest-chapter render times under CPU throttling against the
// committed budgets below and exits 1 on regression (2 = setup/browser unavailable).
// Modes: --mode=auto (default) uses a real browser over raw CDP when Chrome/Edge is found
// (Emulation.setCPUThrottlingRate, same no-dependency pattern as tools/e2e-smoke.mjs) and
// falls back to a labelled offline vm proxy, exiting 2 because the browser acceptance is
// then unmet. --mode=browser requires CDP. --mode=proxy forces the offline vm measurement
// (fresh sandbox executing the index.html + lazy scripts, chapter HTML assembled via
// NTApp.verseText) and its verdict is labelled PROXY, never browser evidence.
// Not wired into tools/verify.mjs: that file is at its 500-line ceiling, so this gate is
// run standalone (it is still auto-discovered by verify for LOC/complexity/offline checks).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const COLD_BUDGET_MS = 2500; // at --factor 4x CPU throttle, fresh profile, cache disabled; measured median 428-445 ms on the dev desktop (headroom for slower CI/low-end hosts, still catches a >5x regression)
const CHAPTER_BUDGET_MS = 600; // at 4x, largest chapter (by chars) render + 2 frames; measured median 108-127 ms (same headroom rationale)
const MAX_LARGEST_VERSES = 90; // measured max today: 80 (LUK 1); tripwire for data growth
const MAX_LARGEST_CHARS = 10000; // measured max today: 8386 (MAT 26)
const READY_EXPR = "typeof NTApp !== 'undefined' && document.readyState === 'complete' && !!document.querySelector('#tabs button[data-view]')";

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
function median(nums) {
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
function round1(n) { return Math.round(n * 10) / 10; }

// --- args ---
const VALUE_FLAGS = { "--mode": "mode", "--factor": "factor", "--runs": "runs", "--cold-budget-ms": "coldBudgetMs", "--chapter-budget-ms": "chapterBudgetMs", "--json-out": "jsonOut" };
function flagValue(argv, i, a) {
  const v = argv[i + 1];
  if (!v || v.startsWith("--")) throw new Error("flag " + a + " needs a value");
  return v;
}
function parseArgs(rawArgv) {
  const argv = rawArgv.flatMap((a) => (a.includes("=") && a.startsWith("--") ? a.split(/=(.*)/s).slice(0, 2) : [a]));
  const opts = { mode: "auto", factor: 4, runs: 3, coldBudgetMs: COLD_BUDGET_MS, chapterBudgetMs: CHAPTER_BUDGET_MS, jsonOut: "", help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") opts.help = true;
    else if (VALUE_FLAGS[a]) {
      const v = flagValue(argv, i, a);
      opts[VALUE_FLAGS[a]] = ["--mode", "--json-out"].includes(a) ? v : Number(v);
      i++;
    } else throw new Error("unknown flag: " + a);
  }
  validateOpts(opts);
  return opts;
}
function validateModeFactor(o) {
  if (!["auto", "browser", "proxy"].includes(o.mode)) throw new Error("--mode must be auto|browser|proxy");
  if (!Number.isFinite(o.factor) || o.factor < 1) throw new Error("--factor must be a number >= 1");
}
function validateRunsBudgets(o) {
  if (!Number.isInteger(o.runs) || o.runs < 1 || o.runs > 10) throw new Error("--runs must be an integer 1..10");
  if (!(o.coldBudgetMs > 0) || !(o.chapterBudgetMs > 0)) throw new Error("budgets must be positive numbers");
}
function validateOpts(o) {
  validateModeFactor(o);
  validateRunsBudgets(o);
}
function usage() {
  return [
    "Usage: node tools/perf-throttled.mjs [options]",
    "  --mode=auto|browser|proxy   auto: CDP browser if found, else labelled proxy (exit 2)",
    "  --factor <n>                CPU throttle factor (default 4)",
    "  --runs <n>                  repetitions per measure, median taken (default 3)",
    "  --cold-budget-ms <n>        cold-start budget at the given factor (default " + COLD_BUDGET_MS + ")",
    "  --chapter-budget-ms <n>     largest-chapter budget at the given factor (default " + CHAPTER_BUDGET_MS + ")",
    "  --json-out <path>           also write the JSON summary",
    "  --help                      this text",
    "Exit: 0 pass, 1 budget/guard/console-error regression, 2 setup error / browser unavailable in auto mode.",
  ].join("\n");
}

// --- local server (same pattern as tools/e2e-smoke.mjs) ---
function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => { const p = srv.address().port; srv.close(() => resolve(p)); });
  });
}
const startServer = async () => {
  const port = await getFreePort();
  const child = spawn(process.execPath, [join(ROOT, "tools", "server.mjs")], { cwd: ROOT, env: { ...process.env, PORT: String(port) }, stdio: "ignore" });
  const url = "http://127.0.0.1:" + port + "/";
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try { if ((await fetch(url)).ok) return { child, url }; } catch { /* not up yet */ }
    await sleep(150);
  }
  child.kill();
  throw new Error("local server did not come up on port " + port);
};

// --- browser discovery + raw CDP session ---
function chromeCandidates() {
  const envPath = process.env.NT_PERF_CHROME || process.env.CHROME_PATH || "";
  const pf = process.env.ProgramFiles || "", pf86 = process.env["ProgramFiles(x86)"] || "", lad = process.env.LOCALAPPDATA || "";
  return [envPath, join(pf, "Google", "Chrome", "Application", "chrome.exe"), join(pf86, "Google", "Chrome", "Application", "chrome.exe"),
    join(lad, "Google", "Chrome", "Application", "chrome.exe"), join(pf, "Microsoft", "Edge", "Application", "msedge.exe"),
    join(pf86, "Microsoft", "Edge", "Application", "msedge.exe"), "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
}
function findChrome() {
  for (const c of chromeCandidates()) { if (c && existsSync(c)) return c; }
  return "";
}
const waitForWsUrl = async (port, timeoutMs) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try { const body = await (await fetch("http://127.0.0.1:" + port + "/json/version")).json(); if (body.webSocketDebuggerUrl) return body.webSocketDebuggerUrl; } catch { /* starting */ }
    await sleep(150);
  }
  return "";
};
function cdpNoteEvent(st, msg) {
  const p = msg.params || {};
  if (msg.method === "Runtime.exceptionThrown") st.errors.push("exception: " + JSON.stringify(p.exceptionDetails).slice(0, 200));
  if (msg.method === "Log.entryAdded" && p.entry && p.entry.level === "error") st.errors.push("log: " + p.entry.text + " @ " + p.entry.url);
  if (msg.method === "Page.loadEventFired" && st.loadResolve) st.loadResolve();
}
function cdpOnMessage(st, ev) {
  const msg = JSON.parse(ev.data), w = st.pending.get(msg.id);
  if (w) { st.pending.delete(msg.id); w(msg); return; }
  cdpNoteEvent(st, msg);
}
function cdpSend(st, ws, method, params, useSession) {
  return new Promise((resolve) => {
    const id = ++st.seq; st.pending.set(id, (msg) => resolve(msg.result || {}));
    const payload = { id, method, params: params || {} };
    if (useSession && st.sessionId) payload.sessionId = st.sessionId;
    ws.send(JSON.stringify(payload));
  });
}
const cdpEvaluate = async (st, ws, expr) => {
  const res = await cdpSend(st, ws, "Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }, true);
  if (res.exceptionDetails) throw new Error("page evaluate failed: " + JSON.stringify(res.exceptionDetails).slice(0, 200));
  return res.result ? res.result.value : undefined;
};
const cdpGoto = async (st, ws, url) => {
  const loaded = new Promise((resolve) => { st.loadResolve = resolve; });
  await cdpSend(st, ws, "Page.navigate", { url }, true);
  await Promise.race([loaded, sleep(60000)]);
};
const cdpClose = async (st, ws, proc, profile) => {
  try { await cdpSend(st, ws, "Browser.close", {}, false); } catch { /* fall through to kill */ }
  ws.close(); proc.kill(); await sleep(400);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* temp cleanup owns it */ }
};
const enableCdp = async (send, factor) => {
  await send("Runtime.enable", {}, true);
  await send("Log.enable", {}, true);
  await send("Page.enable", {}, true);
  await send("Network.enable", {}, true);
  await send("Network.setCacheDisabled", { cacheDisabled: true }, true);
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, true);
  await send("Emulation.setCPUThrottlingRate", { rate: factor }, true);
};
const createCdpSession = async (chromePath, factor) => {
  const port = await getFreePort();
  const profile = mkdtempSync(join(tmpdir(), "nt-atlas-perf-"));
  const proc = spawn(chromePath, ["--headless=new", "--disable-gpu", "--no-first-run", "--remote-debugging-port=" + port, "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" });
  const st = { errors: [], pending: new Map(), seq: 0, sessionId: "", loadResolve: null };
  const wsUrl = await waitForWsUrl(port, 15000);
  if (!wsUrl) { proc.kill(); throw new Error("DevTools endpoint never came up on port " + port); }
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error("WebSocket to Chrome failed")); });
  ws.onmessage = (ev) => cdpOnMessage(st, ev);
  const send = (method, params, useSession) => cdpSend(st, ws, method, params, useSession);
  const target = await send("Target.createTarget", { url: "about:blank" }, false);
  st.sessionId = (await send("Target.attachToTarget", { targetId: target.targetId, flatten: true }, false)).sessionId;
  await enableCdp(send, factor);
  return {
    errors: st.errors,
    send,
    evaluate: (expr) => cdpEvaluate(st, ws, expr),
    goto: (url) => cdpGoto(st, ws, url),
    close: () => cdpClose(st, ws, proc, profile),
  };
};
const waitForExpr = async (session, expr, timeoutMs) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try { if (await session.evaluate(expr)) return true; } catch { /* page loading */ }
    await sleep(120);
  }
  return false;
};
// Page-side largest-chapter render (serialized into the browser). Renders alternate
// home/target so repeated pill clicks are real re-renders, not same-chapter no-ops.
function pageRenderProbe() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  function largest() {
    let best = null;
    for (const id of NTApp.NT_ORDER) for (const ch of Object.keys(NTApp.NT[id].chapters)) {
      const vs = Object.values(NTApp.NT[id].chapters[ch]);
      const chars = vs.reduce((a, t) => a + t.length, 0);
      if (!best || chars > best.chars) best = { book: id, ch: +ch, verses: vs.length, chars };
    }
    return best;
  }
  const until = async (fn, timeoutMs) => {
    const end = performance.now() + timeoutMs;
    while (performance.now() < end) { if (fn()) return true; await wait(25); }
    return fn();
  };
  const render = async (book, ch) => {
    document.querySelector("#tab-read").click();
    await wait(30);
    const sel = document.querySelector("#bookSel");
    sel.value = book;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    await until(() => document.querySelector("[data-ch='" + ch + "']"), 5000);
    const pill = document.querySelector("[data-ch='" + ch + "']");
    const t0 = performance.now();
    if (pill) pill.click();
    const elNow = document.querySelector("#chapterText");
    if (elNow) void elNow.offsetHeight;
    await frames();
    const el = document.querySelector("#chapterText");
    return { book, ch, ms: Math.round((performance.now() - t0) * 10) / 10, verses: el ? el.querySelectorAll(".v[data-v]").length : 0 };
  };
  return (async () => {
    const target = largest();
    const renders = [];
    renders.push(await render("JHN", 3));
    renders.push(await render(target.book, target.ch));
    renders.push(await render("JHN", 3));
    renders.push(await render(target.book, target.ch));
    return { target, renders };
  })();
}
const measureBrowser = async (opts, url, chromePath) => {
  const session = await createCdpSession(chromePath, opts.factor);
  try {
    const coldRuns = [];
    for (let i = 0; i < opts.runs; i++) {
      const t0 = Date.now();
      await session.goto(url);
      const ready = await waitForExpr(session, READY_EXPR, 60000);
      if (!ready) throw new Error("app never became ready after navigation");
      coldRuns.push(Date.now() - t0);
    }
    const navMs = await session.evaluate("(()=>{const n=performance.getEntriesByType('navigation')[0];return n?Math.round(n.duration*10)/10:null})()");
    const probe = await session.evaluate("(" + pageRenderProbe.toString() + ")()");
    const targetRenders = probe.renders.filter((r) => r.book === probe.target.book && r.ch === probe.target.ch);
    return { coldRuns, navMs, target: probe.target, targetRenders, errors: session.errors };
  } finally { await session.close(); }
};

// --- offline vm proxy (labelled; used only when no browser is available or forced) ---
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
  const sandbox = {
    console, performance, URL, URLSearchParams,
    document: { querySelector: el, querySelectorAll: () => [], getElementById: el, addEventListener() {}, createElement: el, body: stubElement(), documentElement: stubElement(), hidden: false, readyState: "complete" },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: { userAgent: "perf-throttled-proxy" },
    location: { hash: "", search: "", pathname: "/" },
    innerWidth: 390, innerHeight: 844,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0, addEventListener() {}, removeEventListener() {},
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  return sandbox;
}
function accountedScripts() {
  const html = readFileSync(join(ROOT, "index.html"), "utf8");
  const upfront = [...html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
  const lazyM = readFileSync(join(ROOT, "assets/app.js"), "utf8").match(/LAZY_SCRIPTS\s*=\s*\[([^\]]+)\]/);
  const lazyAll = lazyM ? [...lazyM[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [];
  const upSet = new Set(upfront);
  return [...upfront, ...lazyAll.filter((f) => !upSet.has(f))];
}
function largestChapter(app) {
  let best = null;
  for (const id of app.NT_ORDER) for (const ch of Object.keys(app.NT[id].chapters)) {
    const vs = Object.values(app.NT[id].chapters[ch]);
    const chars = vs.reduce((a, t) => a + t.length, 0);
    if (!best || chars > best.chars) best = { book: id, ch: +ch, verses: vs.length, chars };
  }
  return best;
}
function escOf(app, s) {
  if (typeof app.esc === "function") return app.esc(s);
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
}
function buildChapterHtml(app, target) {
  const parts = [];
  for (let v = 1; v <= target.verses; v++) {
    parts.push("<span class='v' data-v='" + v + "'>" + escOf(app, app.verseText(target.book, target.ch, v) || "") + "</span>");
  }
  return parts.join("");
}
function proxyErrText(e) { return String((e && e.message) || e).slice(0, 120); }
function runProxyOnce(sources, run, failures) {
  const sandbox = makeSandbox();
  const t0 = performance.now();
  for (const s of sources) {
    try { vm.runInContext("//perf-throttled-" + run + "\n" + s.code, sandbox, { filename: s.file }); }
    catch (e) { if (run === 0) failures.push(s.file + ": " + proxyErrText(e)); }
  }
  return { sandbox, ms: performance.now() - t0 };
}
function proxyRenderRuns(app, target) {
  const renderRuns = [];
  for (let i = 0; i < 5; i++) {
    const t0 = performance.now();
    const html = buildChapterHtml(app, target);
    renderRuns.push({ ms: performance.now() - t0, htmlBytes: html.length });
  }
  return renderRuns;
}
function measureProxy(opts) {
  const files = accountedScripts();
  const sources = files.map((f) => ({ file: f, code: readFileSync(join(ROOT, f), "utf8") }));
  const coldRuns = [];
  let app = null;
  const failures = [];
  for (let run = 0; run < Math.max(3, opts.runs); run++) {
    const r = runProxyOnce(sources, run, failures);
    coldRuns.push(r.ms);
    if (!app) app = r.sandbox.NTApp;
  }
  if (!app || !app.NT_ORDER) throw new Error("proxy sandbox did not load NTApp");
  const target = largestChapter(app);
  return { coldRuns, target, renderRuns: proxyRenderRuns(app, target), failures, renderedVerses: target.verses };
}

// --- verdict + main ---
function budgetLines(label, runs, budgetMs) {
  const med = round1(median(runs));
  const ok = med <= budgetMs;
  return { ok, med, line: (ok ? "PASS" : "FAIL") + " " + label + ": median " + med + " ms <= budget " + budgetMs + " ms (runs: " + runs.map((n) => round1(n)).join(", ") + ")" };
}
function guardLines(target) {
  const lines = [];
  if (target.verses > MAX_LARGEST_VERSES) lines.push("FAIL guard largest-chapter verses: " + target.verses + " > " + MAX_LARGEST_VERSES);
  if (target.chars > MAX_LARGEST_CHARS) lines.push("FAIL guard largest-chapter chars: " + target.chars + " > " + MAX_LARGEST_CHARS);
  return lines;
}
function finish(summary, opts, exitCode) {
  console.log(JSON.stringify(summary, null, 2));
  if (opts.jsonOut) writeFileSync(isAbsolute(opts.jsonOut) ? opts.jsonOut : join(ROOT, opts.jsonOut), JSON.stringify(summary, null, 2) + "\n", "utf8");
  process.exitCode = exitCode;
}
const runBrowser = async (opts) => {
  const chromePath = findChrome();
  if (!chromePath) return null;
  const server = await startServer();
  try {
    const m = await measureBrowser(opts, server.url, chromePath);
    const cold = budgetLines("cold start (browser, " + opts.factor + "x CPU)", m.coldRuns, opts.coldBudgetMs);
    const renderRuns = m.targetRenders.map((r) => r.ms);
    const chap = budgetLines("largest chapter " + m.target.book + " " + m.target.ch + " render (browser, " + opts.factor + "x CPU)", renderRuns, opts.chapterBudgetMs);
    const guards = guardLines(m.target);
    const lines = [cold.line, chap.line, ...guards];
    if (m.errors.length) lines.push("FAIL browser console/page errors: " + m.errors.slice(0, 3).join(" | "));
    if (m.targetRenders.some((r) => r.verses !== m.target.verses)) lines.push("FAIL largest-chapter rendered verse count mismatch vs data (" + m.target.verses + ")");
    for (const l of lines) console.log(l);
    console.log("info navigation duration (last load, in-page): " + m.navMs + " ms; browser: " + chromePath);
    const bad = !cold.ok || !chap.ok || guards.length > 0 || lines.some((l) => l.startsWith("FAIL"));
    return { summary: { tool: "tools/perf-throttled.mjs", story: "US-160", mode: "browser-cdp", factor: opts.factor, budgetsMs: { cold: opts.coldBudgetMs, chapter: opts.chapterBudgetMs }, coldMedMs: cold.med, chapterMedMs: chap.med, target: m.target, lines, verdict: bad ? "FAIL" : "PASS" }, exitCode: bad ? 1 : 0 };
  } finally { server.child.kill(); }
};
function runProxy(opts, why) {
  const m = measureProxy(opts);
  const coldProjected = m.coldRuns.map((n) => n * opts.factor);
  const chapProjected = m.renderRuns.map((r) => r.ms * opts.factor);
  const cold = budgetLines("cold start (PROXY vm x" + opts.factor + ", " + why + ")", coldProjected, opts.coldBudgetMs);
  const chap = budgetLines("largest chapter " + m.target.book + " " + m.target.ch + " HTML build (PROXY vm x" + opts.factor + ")", chapProjected, opts.chapterBudgetMs);
  const guards = guardLines(m.target);
  const lines = [cold.line, chap.line, ...guards];
  if (m.failures.length) lines.push("FAIL proxy sandbox load errors: " + m.failures.slice(0, 3).join(" | "));
  for (const l of lines) console.log(l);
  console.log("info proxy is NOT browser evidence; cold runs are unthrottled vm loads projected x" + opts.factor + ".");
  const bad = !cold.ok || !chap.ok || guards.length > 0 || m.failures.length > 0;
  return { summary: { tool: "tools/perf-throttled.mjs", story: "US-160", mode: "offline-proxy", factor: opts.factor, budgetsMs: { cold: opts.coldBudgetMs, chapter: opts.chapterBudgetMs }, coldMedProjectedMs: cold.med, chapterMedProjectedMs: chap.med, target: m.target, lines, verdict: bad ? "FAIL" : "PASS-PROXY" }, exitCode: bad ? 1 : 0 };
}
const runMode = async (opts) => {
  if (opts.mode === "proxy") { const r = runProxy(opts, "forced"); finish(r.summary, opts, r.exitCode); return; }
  const browser = await runBrowser(opts);
  if (browser) { finish(browser.summary, opts, browser.exitCode); return; }
  if (opts.mode === "browser") { console.error("perf-throttled: no Chrome/Edge found (set NT_PERF_CHROME)"); process.exitCode = 2; return; }
  console.log("note: no Chrome/Edge found; running labelled offline proxy. Browser acceptance unmet, exiting 2.");
  const r = runProxy(opts, "no browser found");
  r.summary.mode = "offline-proxy-no-browser";
  r.summary.verdict = r.exitCode === 0 ? "PROXY-ONLY-BROWSER-UNMET" : r.summary.verdict;
  finish(r.summary, opts, r.exitCode === 0 ? 2 : r.exitCode);
};
const main = async () => {
  let opts;
  try { opts = parseArgs(process.argv.slice(2)); }
  catch (e) { console.error("perf-throttled: " + e.message); console.error(usage()); process.exitCode = 2; return; }
  if (opts.help) { console.log(usage()); return; }
  try { await runMode(opts); }
  catch (e) {
    console.error("perf-throttled: " + e.message);
    process.exitCode = 2;
  }
};
main();
