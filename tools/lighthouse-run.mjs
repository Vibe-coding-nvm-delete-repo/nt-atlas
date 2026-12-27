// Documented Lighthouse-proxy run for NT Atlas (US-158; docs/feasibility-audit.md US-158).
// Run: node tools/lighthouse-run.mjs [--runs=3] [--no-throttle] [--baseline=budgets.json] [--out-dir=DIR]
// Spawns tools/server.mjs on a free port (unless --base-url) and launches headless Chromium with
// the same resolution strategy as tools/e2e-smoke.mjs: playwright/playwright-core if importable
// (ms-playwright cached chromium, else system Chrome/Edge via NT_E2E_CHROME/CHROME_PATH +
// Program Files), otherwise raw CDP over that binary. In-page PerformanceObservers collect LCP,
// CLS, FCP, an FMP proxy (= LCP), and an INP proxy (Event Timing max for a synthetic click,
// else click-to-paint wall latency) at desktop 1280x900 and mobile 390x844/DSF2, under CDP
// Lighthouse-default throttling (4x CPU, Slow 4G, cache off) unless overridden/--no-throttle.
// Outputs are labelled "field-proxy metrics, not Lighthouse scores" (no Lighthouse audit/score/
// Lantern estimate). The real lighthouse CLI is probed (PATH, node_modules/.bin); the exact
// command to run it is always emitted with present=true/false so the gap stays explicit.
// --baseline=<json>: {"budgets":{"lcpMs":..,"cls":..,"inpProxyMs":..,"fcpMs":..}} (or top-level
// keys) gates medians; a perf-baseline.mjs JSON is accepted as context (its KB total, no timings).
// Exit: 0 pass, 1 budget/console/missing-metric regression, 2 setup error (no browser/server,
// every run in a viewport failed, or bad args/baseline).
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { homedir, tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LABEL = "field-proxy metrics, not Lighthouse scores";
const VIEWPORTS = {
  desktop: { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false },
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
};
const READY_EXPR = "typeof NTApp !== 'undefined' && document.readyState === 'complete' && !!document.querySelector('#tabs button[data-view]')";
// In-page observers, installed before navigation (Page.addScriptToEvaluateOnNewDocument).
const INIT_SCRIPT = `
window.__lhProxy = { lcp: [], cls: [], events: [], paints: {}, errors: [] };
const obs = (type, fn) => { try { new PerformanceObserver(fn).observe({ type: type, buffered: true }); } catch (err) { window.__lhProxy.errors.push(type + ": " + String(err)); } };
obs("largest-contentful-paint", (list) => { for (const e of list.getEntries()) window.__lhProxy.lcp.push({ startTime: e.startTime, element: e.element ? e.element.tagName : "" }); });
obs("layout-shift", (list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__lhProxy.cls.push({ startTime: e.startTime, value: e.value }); });
obs("paint", (list) => { for (const e of list.getEntries()) window.__lhProxy.paints[e.name] = e.startTime; });
obs("event", (list) => { for (const e of list.getEntries()) if (["click", "keydown", "pointerdown", "pointerup"].includes(e.name)) window.__lhProxy.events.push({ name: e.name, startTime: e.startTime, duration: e.duration }); });
`;
function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
function round1(n) { return n === null || n === undefined ? null : Math.round(n * 10) / 10; }
function median(nums) { const s = [...nums].sort((a, b) => a - b), mid = Math.floor(s.length / 2); return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2; }
function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => { const port = srv.address().port; srv.close(() => resolve(port)); });
  });
}
const startServer = async () => {
  const port = await getFreePort();
  const child = spawn(process.execPath, [join(ROOT, "tools", "server.mjs")], { cwd: ROOT, env: { ...process.env, PORT: String(port) }, stdio: "ignore" });
  const url = "http://127.0.0.1:" + port + "/";
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try { if ((await fetch(url)).ok) return { child, url }; } catch { /* server not up yet */ }
    await sleep(150);
  }
  child.kill();
  throw new Error("local server did not come up on port " + port);
};
// Chromium resolution mirrors tools/e2e-smoke.mjs (chromeCandidates/findChrome + ms-playwright cache).
function chromeCandidates(extra) {
  const envPath = extra || process.env.NT_E2E_CHROME || process.env.CHROME_PATH || "";
  const pf = process.env.ProgramFiles || "", pf86 = process.env["ProgramFiles(x86)"] || "", lad = process.env.LOCALAPPDATA || "";
  return [envPath, join(pf, "Google", "Chrome", "Application", "chrome.exe"), join(pf86, "Google", "Chrome", "Application", "chrome.exe"), join(lad, "Google", "Chrome", "Application", "chrome.exe"), join(pf, "Microsoft", "Edge", "Application", "msedge.exe"), join(pf86, "Microsoft", "Edge", "Application", "msedge.exe"), "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
}
function findChrome(extra) { return chromeCandidates(extra).find((c) => c && existsSync(c)) || ""; }
function pwCacheBase() {
  return process.platform === "win32" ? (process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, "ms-playwright") : "") : join(homedir(), ".cache", "ms-playwright");
}
function findEngineExe() {
  const base = pwCacheBase();
  if (!base || !existsSync(base)) return "";
  const subs = ["chrome-win64/chrome.exe", "chrome-win/chrome.exe", "chrome-headless-shell-win64/chrome-headless-shell.exe", "chrome-win/headless_shell.exe", "chrome-linux/chrome"];
  for (const dir of readdirSync(base)) {
    if (!dir.startsWith("chromium-") && !dir.startsWith("chromium_headless_shell-")) continue;
    for (const sub of subs) { const cand = join(base, dir, sub); if (existsSync(cand)) return cand; }
  }
  return "";
}
function browserExe(opts) { return findEngineExe() || findChrome(opts.chrome); }
const importFirst = async (names) => {
  for (const name of names) { try { return await import(name); } catch { /* not installed; try next */ } }
  return null;
};
// Real-Lighthouse probe (honest present/absent; never downloads anything).
function probeLighthouse() {
  const binDir = join(ROOT, "node_modules", ".bin");
  const local = ["lighthouse", "lighthouse.cmd"].map((n) => join(binDir, n)).find((p) => existsSync(p)) || "";
  if (local) return { present: true, path: local, source: "node_modules/.bin" };
  const probe = spawnSync(process.platform === "win32" ? "where" : "which", ["lighthouse"], { encoding: "utf8", timeout: 10000 });
  const found = probe.status === 0 ? String(probe.stdout || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean)[0] || "" : "";
  return found ? { present: true, path: found, source: "PATH" } : { present: false, path: "", source: "none (not on PATH, not in node_modules/.bin)" };
}
function lighthouseCommands(url) {
  return ["npx lighthouse " + url + ' --output=json --output=html --output-path=./lighthouse-report --chrome-flags="--headless=new"', "npx lighthouse " + url + ' --preset=desktop --output=json --output=html --output-path=./lighthouse-report-desktop --chrome-flags="--headless=new"'];
}

// Args.
const VALUE_FLAGS = { "--base-url": "baseUrl", "--out-dir": "outDir", "--baseline": "baseline", "--chrome": "chrome" };
const NUMBER_FLAGS = { "--runs": "runs", "--cpu": "cpu", "--rtt-ms": "rttMs", "--down-kbps": "downKbps", "--up-kbps": "upKbps" };
function parseArgs(rawArgv) {
  const argv = rawArgv.flatMap((a) => (/^--[^=]+=/.test(a) ? a.split(/=(.*)/s).slice(0, 2) : [a]));
  const opts = { baseUrl: "", outDir: "", baseline: "", chrome: "", runs: 3, cpu: 4, rttMs: 150, downKbps: 1600, upKbps: 750, noThrottle: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--no-throttle") opts.noThrottle = true;
    else if (VALUE_FLAGS[a] || NUMBER_FLAGS[a]) {
      const v = argv[i + 1];
      if (!v || v.startsWith("--")) throw new Error("flag " + a + " needs a value");
      const key = VALUE_FLAGS[a] || NUMBER_FLAGS[a];
      opts[key] = NUMBER_FLAGS[a] ? Number(v) : v;
      i++;
    } else throw new Error("unknown flag: " + a);
  }
  validateOpts(opts);
  return opts;
}
function validateOpts(o) {
  if (!Number.isInteger(o.runs) || o.runs < 1 || o.runs > 5) throw new Error("--runs must be an integer 1..5");
  if (!(o.cpu >= 0)) throw new Error("--cpu must be a number >= 0 (0 = no CPU throttle)");
  if (!(o.rttMs >= 0) || !(o.downKbps >= 0) || !(o.upKbps >= 0)) throw new Error("--rtt-ms/--down-kbps/--up-kbps must be numbers >= 0 (0 = no network throttle)");
}
function usage() {
  return [
    "Usage: node tools/lighthouse-run.mjs [options]",
    "  --base-url <url>   measure this URL instead of spawning tools/server.mjs   --out-dir <path>  JSON+MD output dir (default docs/lighthouse)",
    "  --runs <n>         repetitions per viewport, median taken (default 3, max 5)   --cpu <n>       CPU throttle factor (default 4; 0 = off)",
    "  --rtt-ms <n>       network RTT ms (default 150 Slow 4G; 0 with 0 kbps = off)   --down-kbps <n> download kbps (default 1600)   --up-kbps <n> upload kbps (default 750)",
    "  --no-throttle      no CPU/network throttling, cache left enabled   --baseline <path> budgets JSON {\"budgets\":{\"lcpMs\":2500,\"cls\":0.1,\"inpProxyMs\":200,\"fcpMs\":1800}}",
    "  --chrome <path>    Chromium/Chrome/Edge exe (else NT_E2E_CHROME/CHROME_PATH, ms-playwright cache, system installs)   --help  this text",
    "Outputs are labelled \"" + LABEL + "\". Exit: 0 pass, 1 budget/metric regression, 2 setup error.",
  ].join("\n");
}
function throttleSettings(opts) {
  if (opts.noThrottle) return { cpuRate: 0, rttMs: 0, downBps: -1, upBps: -1, cacheDisabled: false };
  const netOff = opts.rttMs === 0 && opts.downKbps === 0;
  const bps = (kbps) => (netOff || kbps === 0 ? -1 : Math.round((kbps * 1024) / 8));
  return { cpuRate: opts.cpu, rttMs: netOff ? 0 : opts.rttMs, downBps: bps(opts.downKbps), upBps: bps(opts.upKbps), cacheDisabled: true };
}
function pickBudgets(data) {
  const src = data.budgets && typeof data.budgets === "object" ? data.budgets : data;
  const picked = {};
  for (const k of ["lcpMs", "cls", "inpProxyMs", "fcpMs"]) if (Number.isFinite(src[k])) picked[k] = src[k];
  return picked;
}
function loadBaseline(path) {
  if (!path) return { budgets: null, perfBaselineTotalKb: null, note: "no --baseline supplied; budgets not gated" };
  const full = isAbsolute(path) ? path : join(ROOT, path);
  let data;
  try { data = JSON.parse(readFileSync(full, "utf8")); } catch (err) { throw new Error("--baseline " + full + " unreadable/not JSON: " + String(err).slice(0, 140)); }
  const picked = pickBudgets(data);
  const perfKb = data.buckets && data.buckets.total ? data.buckets.total.kb : null;
  const note = Object.keys(picked).length ? "budgets gated: " + JSON.stringify(picked) : "baseline carries no timing budgets (perf-baseline shape); totals reported as context only";
  return { budgets: Object.keys(picked).length ? picked : null, perfBaselineTotalKb: Number.isFinite(perfKb) ? perfKb : null, note };
}
// Page-side collection (serialized into the browser).
function pageCollect() {
  const p = window.__lhProxy || { lcp: [], cls: [], paints: {}, errors: ["collect ran without init"] };
  const lcpLast = p.lcp.length ? p.lcp[p.lcp.length - 1] : null;
  const cls = p.cls.reduce((a, e) => a + e.value, 0);
  const nav = performance.getEntriesByType("navigation")[0] || null;
  const resources = performance.getEntriesByType("resource");
  const ms = (v) => (v === undefined ? null : Math.round(v * 10) / 10);
  return {
    lcpMs: lcpLast ? ms(lcpLast.startTime) : null,
    lcpElement: lcpLast ? lcpLast.element : "",
    cls: Math.round(cls * 10000) / 10000,
    clsShifts: p.cls.length,
    fcpMs: ms(p.paints["first-contentful-paint"]),
    firstPaintMs: ms(p.paints["first-paint"]),
    fmpProxyMs: lcpLast ? ms(lcpLast.startTime) : null,
    navDurationMs: nav ? ms(nav.duration) : null,
    resourceCount: resources.length,
    transferBytes: resources.reduce((a, r) => a + (r.encodedBodySize || r.decodedBodySize || 0), 0),
    observerErrors: p.errors || [],
  };
}
const pageInteract = async () => {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const before = (window.__lhProxy ? window.__lhProxy.events.length : 0);
  const t0 = performance.now();
  const tab = document.querySelector("#tab-read"); if (tab) tab.click();
  const host = document.querySelector("#chapterText"); if (host) void host.offsetHeight;
  await frames();
  await wait(250);
  const wallMs = Math.round((performance.now() - t0) * 10) / 10;
  const all = window.__lhProxy ? window.__lhProxy.events : [];
  const evs = all.slice(before);
  const eventMaxMs = evs.length ? Math.round(Math.max(...evs.map((e) => e.duration)) * 10) / 10 : null;
  return {
    clickedTabRead: !!tab,
    wallToPaintMs: wallMs,
    eventMaxMs,
    eventCount: evs.length,
    inpProxyMs: eventMaxMs === null ? wallMs : eventMaxMs,
    inpProxySource: eventMaxMs === null ? "click-to-paint wall latency (no Event Timing entry for synthetic click)" : "Event Timing max duration (synthetic click)",
  };
};
function applyThrottle(send, vp, th) {
  return (async () => {
    for (const m of ["Page.enable", "Runtime.enable", "Network.enable"]) await send(m, {}, true);
    await send("Emulation.setDeviceMetricsOverride", { width: vp.width, height: vp.height, deviceScaleFactor: vp.deviceScaleFactor, mobile: vp.mobile }, true);
    if (th.cacheDisabled) await send("Network.setCacheDisabled", { cacheDisabled: true }, true);
    if (th.cpuRate > 0) await send("Emulation.setCPUThrottlingRate", { rate: th.cpuRate }, true);
    if (th.rttMs > 0 || th.downBps > 0 || th.upBps > 0) {
      await send("Network.emulateNetworkConditions", { offline: false, latency: th.rttMs, downloadThroughput: th.downBps, uploadThroughput: th.upBps }, true);
    }
    await send("Page.addScriptToEvaluateOnNewDocument", { source: INIT_SCRIPT }, true);
  })();
}
const waitForExpr = async (evaluate, expr, timeoutMs) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try { if (await evaluate(expr)) return true; } catch { /* page still loading */ }
    await sleep(150);
  }
  return false;
};
const collectRun = async (evaluate, gotoPage) => {
  await gotoPage();
  const ready = await waitForExpr(evaluate, READY_EXPR, 60000);
  if (!ready) throw new Error("app never became ready after navigation");
  await sleep(1500);
  const interaction = await evaluate("(" + pageInteract.toString() + ")()");
  await sleep(400);
  const base = await evaluate("(" + pageCollect.toString() + ")()");
  return { ...base, interaction };
};
// Driver 1: playwright/playwright-core over CDP sessions (mirrors e2e-smoke createPlaywrightDriver).
const createPlaywrightRun = async (pw, exe, chromePath, url, vpName, th) => {
  const vp = VIEWPORTS[vpName];
  let browser = null;
  try { browser = await pw.chromium.launch({ headless: true, executablePath: exe || undefined }); }
  catch { /* retry below with the system Chrome/Edge from findChrome, as in e2e-smoke */ }
  if (!browser && chromePath && chromePath !== exe) {
    try { browser = await pw.chromium.launch({ headless: true, executablePath: chromePath }); } catch { /* reported by caller */ }
  }
  if (!browser) throw new Error("playwright chromium launch failed (exe=" + (exe || "bundled") + ", system=" + (chromePath || "none") + ")");
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.deviceScaleFactor, isMobile: vp.mobile, hasTouch: vp.mobile });
    const page = await context.newPage();
    page.on("console", (msg) => { if (msg.type() === "error") errors.push("console: " + msg.text()); });
    page.on("pageerror", (err) => errors.push("pageerror: " + err.message));
    const cdp = await context.newCDPSession(page);
    await applyThrottle((m, p) => cdp.send(m, p), vp, th);
    const metrics = await collectRun((e) => page.evaluate(e), () => page.goto(url, { waitUntil: "load", timeout: 60000 }));
    await context.close();
    return { metrics, errors };
  } finally { await browser.close(); }
};
const runPlaywright = async (pw, exe, chromePath, url, vpName, th) => {
  try { return await createPlaywrightRun(pw, exe, chromePath, url, vpName, th); }
  catch (err) { return { error: String((err && err.message) || err).slice(0, 300), errors: [] }; }
};
// Driver 2: raw CDP over the resolved Chromium binary (mirrors e2e-smoke createCdpSession).
function waitForWsUrl(port, timeoutMs) {
  return (async () => {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      try { const body = await (await fetch("http://127.0.0.1:" + port + "/json/version")).json(); if (body.webSocketDebuggerUrl) return body.webSocketDebuggerUrl; } catch { /* chrome starting */ }
      await sleep(150);
    }
    return "";
  })();
}
const createCdpDriver = async (exe) => {
  const port = await getFreePort();
  const profile = mkdtempSync(join(tmpdir(), "nt-atlas-lh-"));
  const proc = spawn(exe, ["--headless=new", "--disable-gpu", "--no-first-run", "--remote-debugging-port=" + port, "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" });
  const st = { errors: [], pending: new Map(), seq: 0, sessionId: "", loadResolve: null };
  const wsUrl = await waitForWsUrl(port, 15000);
  if (!wsUrl) { proc.kill(); throw new Error("DevTools endpoint never came up on port " + port); }
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error("WebSocket to Chrome failed")); });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data), w = st.pending.get(msg.id);
    if (w) { st.pending.delete(msg.id); w(msg); return; }
    const p = msg.params || {};
    if (msg.method === "Runtime.exceptionThrown") st.errors.push("exception: " + JSON.stringify(p.exceptionDetails).slice(0, 200));
    if (msg.method === "Log.entryAdded" && p.entry && p.entry.level === "error") st.errors.push("log: " + p.entry.text + " @ " + p.entry.url);
    if (msg.method === "Page.loadEventFired" && st.loadResolve) st.loadResolve();
  };
  const send = (method, params, useSession) => new Promise((resolve) => {
    const id = ++st.seq;
    st.pending.set(id, (msg) => resolve(msg.result || {}));
    const payload = { id, method, params: params || {} };
    if (useSession && st.sessionId) payload.sessionId = st.sessionId;
    ws.send(JSON.stringify(payload));
  });
  const target = await send("Target.createTarget", { url: "about:blank" }, false);
  st.sessionId = (await send("Target.attachToTarget", { targetId: target.targetId, flatten: true }, false)).sessionId;
  const evaluate = async (expr) => {
    const res = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }, true);
    if (res.exceptionDetails) throw new Error("page evaluate failed: " + JSON.stringify(res.exceptionDetails).slice(0, 200));
    return res.result ? res.result.value : undefined;
  };
  const gotoPage = async (url) => {
    const loaded = new Promise((resolve) => { st.loadResolve = resolve; });
    await send("Page.navigate", { url }, true);
    await Promise.race([loaded, sleep(60000)]);
  };
  const close = async () => {
    try { await send("Browser.close", {}, false); } catch { /* fall through to kill */ }
    ws.close();
    proc.kill();
    await sleep(400);
    try { rmSync(profile, { recursive: true, force: true }); } catch { /* OS temp cleanup owns leftovers */ }
  };
  return { send, evaluate, gotoPage, close, errors: st.errors };
};
const runCdpRun = async (driver, url, vpName, th) => {
  const errorsBefore = driver.errors.length;
  try {
    await applyThrottle(driver.send, VIEWPORTS[vpName], th);
    const metrics = await collectRun(driver.evaluate, () => driver.gotoPage(url));
    return { metrics, errors: driver.errors.slice(errorsBefore) };
  } catch (err) { return { error: String((err && err.message) || err).slice(0, 300), errors: driver.errors.slice(errorsBefore) }; }
};
// Aggregation, budgets, rendering.
function medianOf(runs, pick, rounder) { const vals = runs.map(pick).filter((v) => typeof v === "number" && Number.isFinite(v)); return vals.length ? (rounder || round1)(median(vals)) : null; }
function summarizeViewport(okRuns) {
  return {
    runsOk: okRuns.length,
    lcpMs: medianOf(okRuns, (r) => r.metrics.lcpMs),
    cls: medianOf(okRuns, (r) => r.metrics.cls, (v) => Math.round(v * 10000) / 10000),
    fcpMs: medianOf(okRuns, (r) => r.metrics.fcpMs),
    fmpProxyMs: medianOf(okRuns, (r) => r.metrics.fmpProxyMs),
    inpProxyMs: medianOf(okRuns, (r) => r.metrics.interaction.inpProxyMs),
    inpEventMaxMs: medianOf(okRuns, (r) => r.metrics.interaction.eventMaxMs),
    inpWallMs: medianOf(okRuns, (r) => r.metrics.interaction.wallToPaintMs),
    navDurationMs: medianOf(okRuns, (r) => r.metrics.navDurationMs),
    transferBytes: medianOf(okRuns, (r) => r.metrics.transferBytes),
    resourceCount: medianOf(okRuns, (r) => r.metrics.resourceCount),
  };
}
const BUDGET_KEYS = [["lcpMs", "LCP"], ["cls", "CLS"], ["inpProxyMs", "INP proxy"], ["fcpMs", "FCP"]];
function budgetChecks(vpName, med, budgets, checks) {
  if (!budgets) return;
  for (const [key, label] of BUDGET_KEYS) {
    if (!Number.isFinite(budgets[key])) continue;
    const val = med[key];
    if (val === null) checks.push({ name: vpName + " " + label + " within budget", ok: false, detail: "metric missing (median null), budget " + budgets[key] });
    else checks.push({ name: vpName + " " + label + " within budget", ok: val <= budgets[key], detail: "median " + val + " <= budget " + budgets[key] });
  }
}
function viewportChecks(vpName, vpResult, budgets, checks) {
  const { runs, median } = vpResult;
  for (const r of runs.filter((x) => x.error)) checks.push({ name: vpName + " run", ok: false, detail: "run error: " + r.error });
  const consoleErrs = runs.flatMap((r) => r.errors || []);
  checks.push({ name: vpName + " no console/page errors", ok: consoleErrs.length === 0, detail: consoleErrs.length ? consoleErrs.slice(0, 3).join(" | ") : "0 errors" });
  if (median.lcpMs === null) checks.push({ name: vpName + " LCP collected", ok: false, detail: "no largest-contentful-paint entry before collection (observer error or paint never happened)" });
  if (median.fcpMs === null) checks.push({ name: vpName + " FCP collected", ok: false, detail: "no first-contentful-paint entry before collection" });
  budgetChecks(vpName, median, budgets, checks);
}
function fmt(v) { return v === null || v === undefined ? "n/a" : String(v); }
function mdRow(label, desktopMed, mobileMed, key) { return "| " + label + " | " + fmt(desktopMed[key]) + " | " + fmt(mobileMed[key]) + " |"; }
function renderMarkdown(s) {
  const lines = [
    "# Lighthouse-proxy run (US-158) - " + LABEL,
    "",
    "Generated by `tools/lighthouse-run.mjs` at " + s.generatedAt + ". Do not edit by hand; re-run the tool.",
    "",
    "> " + LABEL + ". These are in-browser PerformanceObserver measurements under CDP throttling,",
    "> not Lighthouse audits, category scores, or Lantern simulations. For real Lighthouse scores,",
    "> run the command in \"Real Lighthouse\" below.",
    "",
    "## Run",
    "",
    "- URL: " + s.url + (s.serverSpawned ? " (spawned tools/server.mjs on an ephemeral port for this run)" : " (supplied via --base-url)"),
    "- Browser driver: " + s.browser.driver + " (" + (s.browser.executable || "playwright bundled chromium") + ")",
    "- Runs per viewport: " + s.runs + " (median reported); viewports: desktop 1280x900, mobile 390x844 DSF 2",
    "- Throttling: CPU " + (s.throttling.cpuRate > 0 ? s.throttling.cpuRate + "x" : "off") + ", RTT " + s.throttling.rttMs + " ms, down " + s.throttling.downBps + " B/s, up " + s.throttling.upBps + " B/s, cache " + (s.throttling.cacheDisabled ? "disabled" : "enabled"),
    "- Baseline: " + s.baseline.note,
    "- Verdict: " + s.verdict + " (exit " + s.exitCode + ")",
    "",
    "## Metrics (medians)",
    "",
    "| Metric | Desktop | Mobile |",
    "|---|---|---|",
    mdRow("LCP ms", s.viewports.desktop.median, s.viewports.mobile.median, "lcpMs"),
    mdRow("CLS", s.viewports.desktop.median, s.viewports.mobile.median, "cls"),
    mdRow("FCP ms", s.viewports.desktop.median, s.viewports.mobile.median, "fcpMs"),
    mdRow("FMP proxy ms (= LCP)", s.viewports.desktop.median, s.viewports.mobile.median, "fmpProxyMs"),
    mdRow("INP proxy ms", s.viewports.desktop.median, s.viewports.mobile.median, "inpProxyMs"),
    mdRow("INP event-timing max ms", s.viewports.desktop.median, s.viewports.mobile.median, "inpEventMaxMs"),
    mdRow("INP wall click-to-paint ms", s.viewports.desktop.median, s.viewports.mobile.median, "inpWallMs"),
    mdRow("Navigation duration ms", s.viewports.desktop.median, s.viewports.mobile.median, "navDurationMs"),
    mdRow("Transfer bytes (resource entered size)", s.viewports.desktop.median, s.viewports.mobile.median, "transferBytes"),
    mdRow("Resource count", s.viewports.desktop.median, s.viewports.mobile.median, "resourceCount"),
    "",
    "## Checks",
    "",
    ...s.checks.map((c) => "- " + (c.ok ? "PASS" : "FAIL") + " " + c.name + " - " + c.detail),
    "",
    "## Method",
    "",
    "- Observers are installed via Page.addScriptToEvaluateOnNewDocument before navigation: largest-contentful-paint (LCP = last entry), layout-shift excluding hadRecentInput (CLS = sum of shift values), paint (FCP/first-paint), event (INP proxy).",
    "- INP proxy: after load settles, #tab-read is clicked synthetically; inpProxyMs is the max Event Timing duration for that interaction when an entry exists, otherwise click-to-paint wall latency (labelled per run in the JSON interaction.inpProxySource). Synthetic clicks are not trusted input, so this understates real INP; treat as a regression proxy only.",
    "- FMP proxy is LCP time (no separate first-meaningful-paint entry exists in modern Chrome); labelled as a proxy, never as FMP.",
    "- Throttling mirrors Lighthouse defaults via CDP (Emulation.setCPUThrottlingRate, Network.emulateNetworkConditions Slow 4G: 150 ms RTT, 1.6 Mbps down / 750 Kbps up, cache disabled). It is applied to localhost, so absolute numbers include loopback + simulated latency and are comparable run-to-run on the same machine, not to field data.",
    "",
    "## Real Lighthouse",
    "",
    "lighthouse CLI present: " + (s.lighthouseCli.present ? "yes (" + s.lighthouseCli.path + ", " + s.lighthouseCli.source + ")" : "no (" + s.lighthouseCli.source + ")"),
    "",
    "Start the app (in another terminal) and run:",
    "",
    "```",
    "node tools/server.mjs",
    ...s.lighthouseCli.commands,
    "```",
    "",
    "The measured run above used the ephemeral URL " + s.url + "; the commands target the default server URL (" + s.lighthouseCli.targetUrl + ") because the ephemeral server stops when the tool exits. `npx lighthouse` downloads the package on first use if it is not installed; nothing was downloaded by this proxy run.",
    "",
  ];
  return lines.join("\n");
}

// Orchestration.
const setupDriver = async (opts) => {
  const exe = browserExe(opts), chromePath = findChrome(opts.chrome);
  const pwMod = await importFirst(["playwright", "playwright-core"]);
  if (pwMod) return { label: "playwright-core", exe: exe || chromePath, runOne: (url, vp, th) => runPlaywright(pwMod, exe, chromePath, url, vp, th), close: async () => {} };
  if (!exe) throw new Error("no browser: playwright/playwright-core not importable and no Chrome/Chromium/Edge found (set --chrome or NT_E2E_CHROME, or install playwright-core + chromium)");
  const driver = await createCdpDriver(exe);
  return { label: "raw-cdp", exe, runOne: (url, vp, th) => runCdpRun(driver, url, vp, th), close: () => driver.close() };
};
const measureViewport = async (driver, opts, url, vpName, th) => {
  const runs = [];
  for (let i = 0; i < opts.runs; i++) {
    const r = await driver.runOne(url, vpName, th);
    runs.push(r);
    console.log("lighthouse-proxy " + vpName + " run " + (i + 1) + "/" + opts.runs + ": " + (r.error ? "ERROR " + r.error : "LCP " + fmt(r.metrics.lcpMs) + " ms, CLS " + fmt(r.metrics.cls) + ", FCP " + fmt(r.metrics.fcpMs) + " ms, INP-proxy " + fmt(r.metrics.interaction.inpProxyMs) + " ms"));
  }
  return { runs, median: summarizeViewport(runs.filter((r) => r.metrics)) };
};
function verdictOf(viewports, checks) {
  if (Object.values(viewports).some((v) => v.median.runsOk === 0)) return { verdict: "ERROR", exitCode: 2 };
  return checks.some((c) => !c.ok) ? { verdict: "FAIL", exitCode: 1 } : { verdict: "PASS", exitCode: 0 };
}
function writeOutputs(opts, summary) {
  const dir = opts.outDir ? (isAbsolute(opts.outDir) ? opts.outDir : join(ROOT, opts.outDir)) : join(ROOT, "docs", "lighthouse");
  mkdirSync(dir, { recursive: true });
  const jsonPath = join(dir, "lighthouse-proxy.json"), mdPath = join(dir, "lighthouse-proxy.md");
  writeFileSync(jsonPath, JSON.stringify(summary, null, 2) + "\n", "utf8");
  writeFileSync(mdPath, renderMarkdown(summary), "utf8");
  return { jsonPath, mdPath };
}
function errText(e) { return String((e && e.message) || e); }
const measureAll = async (driver, opts, url, baselineCtl, th) => {
  const viewports = {};
  for (const vpName of Object.keys(VIEWPORTS)) viewports[vpName] = await measureViewport(driver, opts, url, vpName, th);
  const checks = [];
  for (const vpName of Object.keys(VIEWPORTS)) viewportChecks(vpName, viewports[vpName], baselineCtl.budgets, checks);
  const { verdict, exitCode } = verdictOf(viewports, checks);
  const targetUrl = opts.baseUrl || "http://127.0.0.1:4173/";
  const probe = probeLighthouse();
  const summary = { tool: "tools/lighthouse-run.mjs", story: "US-158", label: LABEL, generatedAt: new Date().toISOString(), url, serverSpawned: !opts.baseUrl, runs: opts.runs, browser: { driver: driver.label, executable: driver.exe }, throttling: th, baseline: { note: baselineCtl.note, budgets: baselineCtl.budgets, perfBaselineTotalKb: baselineCtl.perfBaselineTotalKb }, lighthouseCli: { ...probe, targetUrl, commands: lighthouseCommands(targetUrl) }, viewports, checks, verdict, exitCode };
  return { summary, paths: writeOutputs(opts, summary) };
};
function printSummary(summary, paths) {
  for (const c of summary.checks) console.log((c.ok ? "PASS " : "FAIL ") + c.name + " - " + c.detail);
  console.log("lighthouse-proxy: " + summary.verdict + " (exit " + summary.exitCode + "); " + LABEL);
  console.log("lighthouse CLI present: " + summary.lighthouseCli.present + " (" + summary.lighthouseCli.source + (summary.lighthouseCli.path ? ", " + summary.lighthouseCli.path : "") + ")");
  console.log("real Lighthouse: " + summary.lighthouseCli.commands[0]);
  console.log("wrote " + paths.jsonPath + " and " + paths.mdPath);
}
const main = async () => {
  let opts;
  try { opts = parseArgs(process.argv.slice(2)); } catch (e) { console.error("lighthouse-proxy: " + e.message); console.error(usage()); process.exitCode = 2; return; }
  if (opts.help) { console.log(usage()); return; }
  let baselineCtl;
  try { baselineCtl = loadBaseline(opts.baseline); } catch (e) { console.error("lighthouse-proxy: " + e.message); process.exitCode = 2; return; }
  const th = throttleSettings(opts);
  let server = null, driver = null;
  try {
    server = opts.baseUrl ? null : await startServer();
    const url = opts.baseUrl || server.url;
    driver = await setupDriver(opts);
    console.log("lighthouse-proxy: " + LABEL + "; driver=" + driver.label + " exe=" + (driver.exe || "bundled") + " url=" + url);
    const { summary, paths } = await measureAll(driver, opts, url, baselineCtl, th);
    printSummary(summary, paths);
    process.exitCode = summary.exitCode;
  } catch (e) {
    console.error("lighthouse-proxy: ERROR " + errText(e));
    console.error("hint: set --chrome <path> or NT_E2E_CHROME, or install playwright-core + a chromium (see tools/e2e-smoke.mjs header).");
    process.exitCode = 2;
  } finally {
    if (driver) await driver.close();
    if (server) server.child.kill();
  }
};
main();
