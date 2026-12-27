// Browser smoke harness for NT Atlas (US-192/US-193/US-194 slice).
// Run: node tools/e2e-smoke.mjs [--mode=auto|playwright|cdp|http] [--base-url=URL]
// Spawns tools/server.mjs on a free port unless --base-url is given. Auto order:
// Playwright/Puppeteer if installed, else raw Chrome DevTools Protocol over a
// found Chrome/Chromium (no dependencies), else a labelled HTTP fallback.
// Exit 0 = pass, 1 = a check failed, 2 = harness/setup error. Screenshots: OS temp folder.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXPECTED_TITLE = "New Testament Atlas - All 27 Books, Visualized";
const JOHN3_VERSES = 36;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function record(results, name, ok, detail) {
  results.push({ name, ok, detail: detail || "" });
  const verdict = ok === null ? "SKIP" : ok ? "PASS" : "FAIL";
  console.log(verdict + " " + name + (detail ? " - " + detail : "")); }
function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => { const port = srv.address().port; srv.close(() => resolve(port)); });
  });
}
async function startServer() {
  const port = await getFreePort();
  const child = spawn(process.execPath, [join(ROOT, "tools", "server.mjs")], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port) },
    stdio: "ignore",
  });
  return { child, url: "http://127.0.0.1:" + port + "/" };
}
async function waitForHttp(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // server not up yet
    }
    await sleep(150);
  }
  return false;
}
function stopChild(child) { if (child) child.kill(); }
function chromeCandidates() {
  const envPath = process.env.NT_E2E_CHROME || process.env.CHROME_PATH || "";
  const pf = process.env.ProgramFiles || "", pf86 = process.env["ProgramFiles(x86)"] || "", lad = process.env.LOCALAPPDATA || "";
  return [
    envPath, join(pf, "Google", "Chrome", "Application", "chrome.exe"), join(pf86, "Google", "Chrome", "Application", "chrome.exe"),
    join(lad, "Google", "Chrome", "Application", "chrome.exe"), join(pf, "Microsoft", "Edge", "Application", "msedge.exe"),
    join(pf86, "Microsoft", "Edge", "Application", "msedge.exe"), "/usr/bin/google-chrome", "/usr/bin/chromium",
    "/usr/bin/chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ];
}
function findChrome() {
  for (const candidate of chromeCandidates()) { if (candidate && existsSync(candidate)) return candidate; }
  return "";
}

async function importFirst(names) {
  for (const name of names) {
    try {
      return await import(name);
    } catch {
      // not installed; try the next name
    }
  }
  return null;
}
async function waitFor(driver, expr, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if (await driver.evaluateExpr(expr)) return true;
    } catch {
      // page still loading
    }
    await sleep(120);
  }
  return false;
}

// --- Page-side flows (serialized and run in the browser) ---
function pageProbe() {
  const h1 = document.querySelector("h1");
  return {
    title: document.title,
    h1: h1 ? h1.textContent.trim() : "",
    tabs: document.querySelectorAll("#tabs button[data-view]").length,
  };
}

async function pageReadJohn3() {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const txt = (sel) => {
    const el = document.querySelector(sel);
    return el ? el.textContent.trim() : "";
  };
  document.querySelector("#tab-read").click();
  await wait(200);
  const sel = document.querySelector("#bookSel");
  sel.value = "JHN";
  sel.dispatchEvent(new Event("change", { bubbles: true }));
  await wait(200);
  const pill = document.querySelector("[data-ch='3']");
  if (pill) pill.click();
  await wait(350);
  const verses = Array.from(document.querySelectorAll("#chapterText .v[data-v]"));
  return {
    count: verses.length,
    first: verses.length ? verses[0].textContent.trim().slice(0, 60) : "",
    lastV: verses.length ? verses[verses.length - 1].dataset.v : "",
  };
}

async function pageSearchLove() {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  document.querySelector("#tab-search").click();
  await wait(250);
  const sq = document.querySelector("#sq");
  sq.value = "love";
  sq.dispatchEvent(new Event("input", { bubbles: true }));
  await wait(600);
  const btn = document.querySelector("#sbtn");
  if (btn) btn.click();
  await wait(350);
  const out = document.querySelector("#sout");
  const text = out ? out.innerText : "";
  return {
    results: document.querySelectorAll("#sout [data-r]").length,
    hasJohn316: text.indexOf("John 3:16") >= 0,
    snippet: text.slice(0, 120).replace(/\s+/g, " "),
  };
}

async function pageMemorizeFlow() {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const txt = (sel) => {
    const el = document.querySelector(sel);
    return el ? el.textContent.trim() : "";
  };
  const steps = [];
  document.querySelector("#tab-memorize").click();
  await wait(300);
  const anyway = document.querySelector("#fcBtns #fcAnyway");
  if (anyway) {
    anyway.click();
    steps.push("anyway");
    await wait(300);
  }
  const before = { ref: txt("#fcRef"), txt: txt("#fcTxt").slice(0, 100) };
  const reveal = document.querySelector("#fcBtns #fcReveal");
  if (reveal) {
    reveal.click();
    steps.push("reveal");
    await wait(300);
  }
  const grades = document.querySelectorAll("#fcBtns [data-g]");
  let graded = false;
  if (grades.length) {
    grades[Math.min(2, grades.length - 1)].click();
    graded = true;
    steps.push("grade");
    await wait(350);
  }
  return {
    steps,
    refBefore: before.ref,
    txtBefore: before.txt,
    grades: grades.length,
    graded,
    refAfter: txt("#fcRef"),
    txtAfter: txt("#fcTxt").slice(0, 100),
  };
}

// --- Drivers: one interface (goto / evaluateExpr / evaluateFn / setViewport / screenshot / errors / close) ---
function driverShell(label, errors) { return { label, errors }; }
async function createPlaywrightDriver(pw, chromePath) {
  let browser = null;
  try {
    browser = await pw.chromium.launch({ headless: true });
  } catch {
    browser = await pw.chromium.launch({ headless: true, executablePath: chromePath });
  }
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push("console: " + msg.text() + " @ " + msg.location().url);
  });
  page.on("pageerror", (err) => errors.push("pageerror: " + err.message));
  return {
    ...driverShell("playwright", errors),
    goto: (url) => page.goto(url, { waitUntil: "load", timeout: 30000 }),
    evaluateExpr: (expr) => page.evaluate(expr),
    evaluateFn: (fn) => page.evaluate("(" + fn.toString() + ")()"),
    setViewport: (w, h) => page.setViewportSize({ width: w, height: h }),
    screenshot: (path) => page.screenshot({ path }),
    close: () => browser.close(),
  };
}

async function createPuppeteerDriver(pup, chromePath) {
  const browser = await pup.launch({ headless: true, executablePath: chromePath || undefined });
  const errors = [];
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push("console: " + msg.text() + " @ " + msg.location().url);
  });
  page.on("pageerror", (err) => errors.push("pageerror: " + err.message));
  return {
    ...driverShell("puppeteer", errors),
    goto: (url) => page.goto(url, { waitUntil: "load", timeout: 30000 }),
    evaluateExpr: (expr) => page.evaluate(expr),
    evaluateFn: (fn) => page.evaluate("(" + fn.toString() + ")()"),
    setViewport: (w, h) => page.setViewport({ width: w, height: h }),
    screenshot: (path) => page.screenshot({ path }),
    close: () => browser.close(),
  };
}

async function waitForWsUrl(port, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch("http://127.0.0.1:" + port + "/json/version");
      const body = await res.json();
      if (body.webSocketDebuggerUrl) return body.webSocketDebuggerUrl;
    } catch {
      // chrome still starting
    }
    await sleep(150);
  }
  return "";
}

function createCdpDriver(chromePath) { return createCdpSession(chromePath); }
async function createCdpSession(chromePath) {
  const port = await getFreePort();
  const profile = mkdtempSync(join(tmpdir(), "nt-atlas-e2e-"));
  const proc = spawn(chromePath, [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--remote-debugging-port=" + port,
    "--user-data-dir=" + profile,
    "about:blank",
  ], { stdio: "ignore" });
  const errors = [];
  const pending = new Map();
  let seq = 0;
  let sessionId = "";
  let loadResolve = null;
  const wsUrl = await waitForWsUrl(port, 15000);
  if (!wsUrl) throw new Error("Chrome DevTools endpoint never came up on port " + port);
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(new Error("WebSocket to Chrome failed"));
  });
  const noteEvent = (msg) => {
    const params = msg.params || {};
    const detail = params.entry ? params.entry.text + " @ " + params.entry.url : "";
    if (msg.method === "Runtime.exceptionThrown") errors.push("exception: " + JSON.stringify(params.exceptionDetails).slice(0, 200));
    if (msg.method === "Log.entryAdded" && params.entry && params.entry.level === "error") errors.push("log: " + detail);
    if (msg.method === "Page.loadEventFired" && loadResolve) loadResolve();
  };
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    const waiter = pending.get(msg.id);
    if (waiter) {
      pending.delete(msg.id);
      waiter(msg);
      return;
    }
    noteEvent(msg);
  };
  const send = (method, params, useSession) =>
    new Promise((resolve) => {
      const id = ++seq;
      pending.set(id, (msg) => resolve(msg.result || {}));
      const payload = { id, method, params: params || {} };
      if (useSession && sessionId) payload.sessionId = sessionId;
      ws.send(JSON.stringify(payload));
    });
  const target = await send("Target.createTarget", { url: "about:blank" }, false);
  const attached = await send("Target.attachToTarget", { targetId: target.targetId, flatten: true }, false);
  sessionId = attached.sessionId;
  await send("Runtime.enable", {}, true);
  await send("Log.enable", {}, true);
  await send("Page.enable", {}, true);
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, true);
  const driver = {
    label: "cdp",
    errors,
    goto: async (url) => {
      const loaded = new Promise((resolve) => {
        loadResolve = resolve;
      });
      await send("Page.navigate", { url }, true);
      await Promise.race([loaded, sleep(10000)]);
    },
    evaluateExpr: async (expr) => {
      const res = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }, true);
      if (res.exceptionDetails) throw new Error("page evaluate failed: " + JSON.stringify(res.exceptionDetails).slice(0, 200));
      return res.result ? res.result.value : undefined;
    },
    evaluateFn: (fn) => driver.evaluateExpr("(" + fn.toString() + ")()"),
    setViewport: (w, h) => send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 }, true),
    screenshot: async (path) => {
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }, true);
      writeFileSync(path, Buffer.from(shot.data, "base64"));
    },
    close: async () => {
      try {
        await send("Browser.close", {}, false);
      } catch {
        // falling through to kill
      }
      ws.close();
      stopChild(proc);
      await sleep(400);
      try {
        rmSync(profile, { recursive: true, force: true });
      } catch {
        // temp profile may linger if Chrome is slow to release it; OS temp cleanup owns it now
      }
    },
  };
  return driver;
}

function tryDriver(make) { return Promise.resolve().then(make).catch(() => null); }
function pickCdp(chromePath) {
  return (async () => {
    const d = chromePath ? await tryDriver(() => createCdpDriver(chromePath)) : null;
    return d ? { driver: d, label: "cdp" } : { driver: null, label: "", missing: "cdp" };
  })();
}
function attemptPlaywright(mode, chromePath) {
  return (async () => {
    const want = mode === "auto" || mode === "playwright";
    const pwMod = want ? await importFirst(["playwright", "playwright-core"]) : null;
    const d = pwMod ? await tryDriver(() => createPlaywrightDriver(pwMod, chromePath)) : null;
    return d ? { driver: d, label: "playwright" } : null;
  })();
}
function pickDriver(mode, chromePath) {
  return (async () => {
    if (mode === "http") return { driver: null, label: "http-fallback" };
    if (mode === "cdp") return pickCdp(chromePath);
    const pw = await attemptPlaywright(mode, chromePath);
    if (pw) return pw;
    if (mode === "playwright") return { driver: null, label: "", missing: "playwright" };
    const pupMod = await importFirst(["puppeteer", "puppeteer-core"]);
    const pupDriver = pupMod ? await tryDriver(() => createPuppeteerDriver(pupMod, chromePath)) : null;
    if (pupDriver) return { driver: pupDriver, label: "puppeteer" };
    const cdp = await pickCdp(chromePath);
    return cdp.driver ? cdp : { driver: null, label: "http-fallback" };
  })();
}

function missingHint(mode) {
  if (mode === "cdp") return "E2E SMOKE: ERROR --mode=cdp but no usable Chrome/Chromium was found. Set NT_E2E_CHROME to a chrome/chromium executable, or use --mode=auto.";
  return "E2E SMOKE: ERROR --mode=playwright but no playwright/playwright-core package is installed. Enable with: npm install --save-dev playwright && npx playwright install chromium (parent decision: breaks the zero-dependency rule; see docs/testing.md)";
}

// --- Checks ---
async function takeScreenshots(driver, results) {
  const shots = [
    { name: "nt-atlas-e2e-desktop.png", w: 1280, h: 900 },
    { name: "nt-atlas-e2e-mobile.png", w: 390, h: 844 },
  ];
  for (const shot of shots) {
    const path = join(tmpdir(), shot.name);
    try {
      await driver.setViewport(shot.w, shot.h);
      await sleep(250);
      await driver.screenshot(path);
      const size = statSync(path).size;
      record(results, "screenshot " + shot.name, size > 1000, path + " (" + size + " bytes, temp folder, not a committed baseline)");
    } catch (err) {
      record(results, "screenshot " + shot.name, false, String(err).slice(0, 160));
    }
  }
}

async function runBrowserChecks(driver, baseUrl, results) {
  await driver.goto(baseUrl);
  const ready = await waitFor(driver, "!!document.querySelector('#tab-read')", 15000);
  record(results, "app boots (tabs rendered)", ready, "");
  const probe = await driver.evaluateFn(pageProbe);
  const servedHtml = await (await fetch(baseUrl)).text();
  const servedTitle = (servedHtml.match(/<title>([^<]+)<\/title>/) || [])[1] || "";
  const titleOk = servedTitle === EXPECTED_TITLE && probe.title.indexOf("NT Atlas") >= 0;
  record(results, "title (served + in-page)", titleOk, "served=" + JSON.stringify(servedTitle) + " document=" + JSON.stringify(probe.title));
  record(results, "h1 brand rendered", probe.h1.length > 0, JSON.stringify(probe.h1));
  const read = await driver.evaluateFn(pageReadJohn3);
  const readOk = read.count === JOHN3_VERSES && read.lastV === String(JOHN3_VERSES);
  record(results, "Reader John 3 renders 36 verses", readOk, "count=" + read.count + " lastV=" + read.lastV + " first=" + JSON.stringify(read.first));
  const search = await driver.evaluateFn(pageSearchLove);
  record(results, "search finds results for 'love'", search.results >= 10, "results=" + search.results + " hasJohn316=" + search.hasJohn316);
  const memo = await driver.evaluateFn(pageMemorizeFlow);
  const memoOk = memo.refBefore.length > 0 && memo.grades >= 1 && memo.graded;
  record(results, "memorize card flow renders and grades", memoOk, "steps=" + memo.steps.join(">") + " ref=" + JSON.stringify(memo.refBefore) + " grades=" + memo.grades);
  await takeScreenshots(driver, results);
  record(results, "no console errors", driver.errors.length === 0, driver.errors.length ? driver.errors.join(" | ").slice(0, 400) : "0 errors");
}

function noteHttpMode() {
  console.log("NOTE: HTTP mode (forced, or no Playwright/Puppeteer package and no Chrome/Chromium available).");
  console.log("NOTE: DOM flows (Reader/search/memorize/console) are NOT exercised here; see docs/testing.md to enable the browser mode.");
}
async function runHttpChecks(baseUrl, results) {
  noteHttpMode();
  const homeRes = await fetch(baseUrl);
  const home = await homeRes.text();
  const titleMatch = home.match(/<title>([^<]+)<\/title>/);
  record(results, "GET / 200 with expected title", homeRes.ok && !!titleMatch && titleMatch[1] === EXPECTED_TITLE, titleMatch ? titleMatch[1] : "no title");
  const assetRefs = [...home.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)].map((m) => m[1]);
  let assetBad = 0;
  for (const ref of assetRefs) {
    const res = await fetch(new URL(ref, baseUrl));
    if (!res.ok) assetBad++;
  }
  record(results, "index assets all 200 (" + assetRefs.length + " refs)", assetBad === 0, assetBad ? assetBad + " failed" : "all 200");
  const preRes = await fetch(new URL("prerender/john/3/index.html", baseUrl));
  const pre = preRes.ok ? await preRes.text() : "";
  const verseNote = pre.match(/\((\d+) verses\)/);
  const js = readAsyncText();
  record(results, "prerender John 3 page 200 and says 36 verses", preRes.ok && !!verseNote && verseNote[1] === String(JOHN3_VERSES), "status=" + preRes.status);
  record(results, "search/memorize DOM flows (skipped in http mode)", null, "not exercised without a browser; data spot-check: nt-data bytes=" + js);
}

function readAsyncText() { try { return String(statSync(join(ROOT, "assets", "nt-data.js")).size); } catch { return "0"; } }

function parseArgs(argv) {
  const out = { mode: "auto", baseUrl: "" };
  for (const arg of argv) {
    if (arg.startsWith("--mode=")) out.mode = arg.slice("--mode=".length);
    if (arg.startsWith("--base-url=")) out.baseUrl = arg.slice("--base-url=".length);
  }
  return out;
}

function failRun(msg) { console.log(msg); process.exit(2); }
async function runMain() {
  const args = parseArgs(process.argv.slice(2));
  const results = [];
  let server = null;
  let driver = null;
  let baseUrl = args.baseUrl;
  if (!baseUrl) {
    server = await startServer();
    baseUrl = server.url;
    const up = await waitForHttp(baseUrl, 10000);
    if (!up) {
      stopChild(server.child);
      failRun("E2E SMOKE: ERROR server never came up at " + baseUrl);
    }
  }
  const chromePath = findChrome();
  const picked = await pickDriver(args.mode, chromePath);
  driver = picked.driver;
  if (picked.missing) {
    stopChild(server ? server.child : null);
    failRun(missingHint(picked.missing));
  }
  console.log("E2E mode: " + picked.label + (driver && chromePath ? " (browser: " + chromePath + ")" : ""));
  try {
    if (driver) await runBrowserChecks(driver, baseUrl, results);
    else await runHttpChecks(baseUrl, results);
  } finally {
    if (driver) await driver.close();
    stopChild(server ? server.child : null);
  }
  const failed = results.filter((r) => r.ok === false);
  const passed = results.filter((r) => r.ok === true);
  console.log("E2E SMOKE: " + (failed.length ? "FAIL" : "PASS") + " (mode=" + picked.label + ", " + passed.length + "/" + results.length + " checks passed, " + failed.length + " failed)");
  process.exit(failed.length ? 1 : 0);
}

function onFatal(err) { failRun("E2E SMOKE: ERROR " + err); }
runMain().catch(onFatal);
