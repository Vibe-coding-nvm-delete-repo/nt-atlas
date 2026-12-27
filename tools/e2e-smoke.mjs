// Browser smoke harness for NT Atlas (US-163/US-192/US-193/US-194/US-204/US-205 slice).
// Run: node tools/e2e-smoke.mjs [--mode=auto|playwright|cdp|http] [--base-url=URL] [--matrix[=engines]] [--engine=firefox] [--baseline]   (env NT_E2E_ENGINE=chromium|firefox selects that single engine, like --engine=; CLI flags override)
// Spawns tools/server.mjs on a free port unless --base-url. Auto: Playwright/Puppeteer if installed, else raw CDP over found Chrome, else labelled HTTP fallback.
// US-192 file:// leg (Playwright driver only): loads index.html via file://, visits all 18 views with per-view PASS/FAIL; SW/fetch-on-file failures there are labelled EXPECTED-FAIL verbatim, never hidden or counted as view failures.
// --baseline captures committed PNG baselines to tools/baselines/ (every view at 1280x900+390x844; read is captured seeded as read-john3); default browser runs compare them (exact hash/dims, BRITTLE: no pngjs resolvable). --matrix runs each available engine (chromium/firefox/webkit), SKIP per unavailable engine; --matrix=<list> / --engine=<one> / NT_E2E_ENGINE=<one> narrows it (US-194 Firefox pass: cached-binary probe evidence on SKIP, system Firefox never substituted for Playwright's patched build).
// Exit 0 pass, 1 check failed, 2 harness/setup error. Smoke screenshots: OS temp folder.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer as createHttpServer, request as httpRequest } from "node:http";
import { createServer } from "node:net";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXPECTED_TITLE = "New Testament Atlas - All 27 Books, Visualized";
const JOHN3_VERSES = 36;
const BASE_DIR = join(ROOT, "tools", "baselines");
const BASE_SIZES = [{ vw: 1280, vh: 900 }, { vw: 390, vh: 844 }];
const ALL_VIEWS = ["overview", "read", "parallels", "characters", "teachings", "places", "doctrines", "quotes", "memorize", "plans", "search", "missing", "symbols", "difficult", "speeches", "map", "trails", "bookmarks"];
const FILE_VIEWS = ALL_VIEWS;
const BASE_VIEWS = ALL_VIEWS.map((v) => (v === "read" ? "read-john3" : v));

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
function record(results, name, ok, detail) {
  results.push({ name, ok, detail: detail || "" });
  console.log((ok === null ? "SKIP" : ok ? "PASS" : "FAIL") + " " + name + (detail ? " - " + detail : ""));
}
function getFreePort() {
  return new Promise((resolve, reject) => { const srv = createServer(); srv.on("error", reject); srv.listen(0, "127.0.0.1", () => { const port = srv.address().port; srv.close(() => resolve(port)); }); }); }
let swProxy = null;
async function startServer() {
  const port = await getFreePort(), child = spawn(process.execPath, [join(ROOT, "tools", "server.mjs")], { cwd: ROOT, env: { ...process.env, PORT: String(port) }, stdio: "ignore" }), state = { body: null }; const proxy = createHttpServer((req, res) => { if (state.body && (req.url || "").split("?")[0] === "/sw.js") { res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" }); res.end(state.body); return; } const up = httpRequest({ host: "127.0.0.1", port, path: req.url, method: req.method }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }); up.on("error", () => { res.writeHead(502); res.end("proxy upstream error"); }); req.pipe(up); }); const proxyPort = await getFreePort(); await new Promise((resolve) => proxy.listen(proxyPort, "127.0.0.1", resolve)); swProxy = { url: "http://127.0.0.1:" + proxyPort + "/", arm: (b) => { state.body = b; } }; return { child, proxy, url: swProxy.url }; }
async function waitForHttp(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs; while (Date.now() < deadline) { try { if ((await fetch(url)).ok) return true; } catch { /* server not up yet */ } await sleep(150); } return false; }
function stopChild(child) { if (child) child.kill(); }
function stopServer(server) { stopChild(server ? server.child : null); if (server && server.proxy) server.proxy.close(); }
function browserNote(driver, chromePath) { return driver && chromePath ? " (browser: " + chromePath + ")" : ""; }
function chromeCandidates() {
  const envPath = process.env.NT_E2E_CHROME || process.env.CHROME_PATH || "";
  const pf = process.env.ProgramFiles || "", pf86 = process.env["ProgramFiles(x86)"] || "", lad = process.env.LOCALAPPDATA || "";
  return [envPath, join(pf, "Google", "Chrome", "Application", "chrome.exe"), join(pf86, "Google", "Chrome", "Application", "chrome.exe"), join(lad, "Google", "Chrome", "Application", "chrome.exe"), join(pf, "Microsoft", "Edge", "Application", "msedge.exe"), join(pf86, "Microsoft", "Edge", "Application", "msedge.exe"), "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
}
function findChrome() {
  for (const candidate of chromeCandidates()) { if (candidate && existsSync(candidate)) return candidate; } return ""; }
async function importFirst(names) {
  for (const name of names) { try { return await import(name); } catch { /* not installed; try next */ } }
  return null;
}
async function waitFor(driver, expr, timeoutMs) {
  const deadline = Date.now() + timeoutMs; while (Date.now() < deadline) { try { if (await driver.evaluateExpr(expr)) return true; } catch { /* page loading */ } await sleep(120); } return false; }

// --- Page-side flows (serialized and run in the browser) ---
function pageProbe() {
  const h1 = document.querySelector("h1"); return { title: document.title, h1: h1 ? h1.textContent.trim() : "", tabs: document.querySelectorAll("#tabs button[data-view]").length }; }
async function pageReadJohn3() {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  document.querySelector("#tab-read").click(); await wait(200); for (let i = 0; i < 50 && !document.querySelector("#bookSel"); i++) await wait(100); const sel = document.querySelector("#bookSel"); if (!sel) return { count: 0, first: "(#bookSel never appeared)", lastV: "" }; sel.value = "JHN"; sel.dispatchEvent(new Event("change", { bubbles: true })); await wait(200); const pill = document.querySelector("[data-ch='3']"); if (pill) pill.click(); await wait(350); for (let i = 0; i < 60 && !document.querySelectorAll("#chapterText .v[data-v]").length; i++) await wait(100); const verses = Array.from(document.querySelectorAll("#chapterText .v[data-v]")); return { count: verses.length, first: verses.length ? verses[0].textContent.trim().slice(0, 60) : "", lastV: verses.length ? verses[verses.length - 1].dataset.v : "" };
}
async function pageSearchLove() {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  document.querySelector("#tab-search").click(); await wait(250); for (let i = 0; i < 50 && !document.querySelector("#sq"); i++) await wait(100); const sq = document.querySelector("#sq"); if (!sq) return { results: 0, hasJohn316: false, snippet: "(#sq never appeared)" }; sq.value = "love"; sq.dispatchEvent(new Event("input", { bubbles: true })); await wait(600); const btn = document.querySelector("#sbtn"); if (btn) btn.click(); await wait(350); const out = document.querySelector("#sout"); return { results: document.querySelectorAll("#sout [data-r]").length, hasJohn316: out && out.innerText.indexOf("John 3:16") >= 0, snippet: (out ? out.innerText : "").slice(0, 120).replace(/\s+/g, " ") };
}
async function pageMemorizeFlow() {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const txt = (sel) => { const el = document.querySelector(sel); return el ? el.textContent.trim() : ""; };
  const steps = []; document.querySelector("#tab-memorize").click(); await wait(300); for (let i = 0; i < 50 && !document.querySelector("#fcBtns #fcReveal") && !document.querySelector("#fcBtns #fcAnyway"); i++) await wait(100); const anyway = document.querySelector("#fcBtns #fcAnyway"); if (anyway) { anyway.click(); steps.push("anyway"); await wait(300); } const before = { ref: txt("#fcRef"), txt: txt("#fcTxt").slice(0, 100) }, reveal = document.querySelector("#fcBtns #fcReveal"); if (reveal) { reveal.click(); steps.push("reveal"); await wait(300); } const grades = document.querySelectorAll("#fcBtns [data-g]"); let graded = false; if (grades.length) { grades[Math.min(2, grades.length - 1)].click(); graded = true; steps.push("grade"); await wait(350); } return { steps, refBefore: before.ref, txtBefore: before.txt, grades: grades.length, graded, refAfter: txt("#fcRef"), txtAfter: txt("#fcTxt").slice(0, 100) };
}
// US-204: synthetic KeyboardEvent journey, uniform across engines (same document keydown handlers fire).
// Skip link activation uses click() as the Enter-equivalent (synthetic events cannot trigger anchor activation).
async function pageKeyboardJourney() {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  try { localStorage.setItem("nt-atlas-welcomed", "1"); } catch (e) { /* storage unavailable; welcome auto-open may still race - see docs/testing.md */ }
  if (NTApp.closeWelcome) NTApp.closeWelcome();
  const key = (k, target) => (target || document.body).dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  const skip = document.querySelector("a.skip-nav"); let skipOk = false;
  const ctReady = () => { const c = document.querySelector("#chapterText"); return !!c && c.getBoundingClientRect().height > 0; };
  if (skip) { skip.focus(); skip.click(); await wait(300); for (let i = 0; i < 40 && !ctReady(); i++) await wait(100); skipOk = ctReady(); }
  const trig = document.querySelector("#tab-read"); if (trig) trig.focus();
  const kbDialogLeg = async (trig) => { await wait(120); key("?", trig); let dlg = null, focusInDialog = false; for (let i = 0; i < 10 && !focusInDialog; i++) { await wait(150); dlg = document.querySelector(".shortcuts-dialog"); focusInDialog = !!(dlg && dlg.contains(document.activeElement)); } if (document.activeElement) key("Escape", document.activeElement); await wait(250); const closed = !document.querySelector(".shortcuts-dialog"), restored = document.activeElement === trig, ae = document.activeElement; if (ae && typeof ae.blur === "function") ae.blur(); return { dlg, focusInDialog, closed, restored }; };
  const dlgLeg = await kbDialogLeg(trig);
  key("/", document.body); await wait(350);
  const sqReady = () => { const s = document.querySelector("#sq"); return !!s && document.activeElement === s; };
  for (let i = 0; i < 50 && !sqReady(); i++) await wait(100);
  const sq = document.querySelector("#sq");
  const out = { skip: !!skip, skipOk, dlg: !!dlgLeg.dlg, focusInDialog: dlgLeg.focusInDialog, closed: dlgLeg.closed, restored: dlgLeg.restored, searchFocused: !!(sq && document.activeElement === sq) };
  out.ok = [out.skip, out.skipOk, out.dlg, out.focusInDialog, out.closed, out.restored, out.searchFocused].every(Boolean);
  return out;
}
// US-205 probe: document horizontal scroll + visible control target sizes (44px = style.css --tap).
function pageNarrowProbe() {
  const de = document.documentElement;
  const vis = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden"; };
  const btns = Array.from(document.querySelectorAll("button, a.btn")).filter(vis); const small = btns.filter((el) => { const r = el.getBoundingClientRect(); return r.height < 44 || r.width < 24; }); return { sw: de.scrollWidth, cw: de.clientWidth, targets: btns.length, small: small.length, smallNames: small.slice(0, 3).map((el) => (el.getAttribute("aria-label") || el.textContent || el.className || "").trim().slice(0, 24)) };
}
function pageEmptyStates() { return (async function () { const wait = (ms) => new Promise((r) => setTimeout(r, ms)); const until = async (sel) => { for (let i = 0; i < 50 && !document.querySelector(sel); i++) await wait(100); }; const tab = async (id, sel) => { document.querySelector(id).click(); await until(sel); await wait(200); }; const snap = (sel, key) => { const el = document.querySelector(sel); const svg = el ? el.querySelector("svg[data-empty-state='" + key + "']") : null; const r = el ? el.getBoundingClientRect() : null; return { found: !!el, text: el ? el.innerText.replace(/\s+/g, " ").trim().slice(0, 420) : "", svgKids: svg ? svg.children.length : 0, aria: svg ? svg.getAttribute("aria-hidden") : "", vis: r ? r.height > 0 : false }; }; const out = {}; await tab("#tab-search", "#sout .empty-state[data-empty-state='search']"); out.search = snap("#sout .empty-state[data-empty-state='search']", "search"); await tab("#tab-read", "#bookSel"); const sel = document.querySelector("#bookSel"); sel.value = "JHN"; sel.dispatchEvent(new Event("change", { bubbles: true })); await until("#chapterText .v[data-v]"); await wait(250); out.favourites = snap(".empty-state[data-empty-state='favourites']", "favourites"); const seen = {}; document.querySelectorAll("[data-quiz-choice]").forEach(function (b) { const q = b.getAttribute("data-quiz-q"); if (seen[q]) return; seen[q] = 1; b.click(); }); await wait(350); out.quizComplete = snap("[data-quiz-complete] .empty-state[data-empty-state='quizComplete']", "quizComplete"); await tab("#tab-memorize", "#fcDeckIn"); const din = document.querySelector("#fcDeckIn"); din.value = "E2E empty deck"; document.querySelector("#fcDeckAdd").click(); await wait(450); out.due = snap("#fcTxt .empty-state[data-empty-state='due']", "due"); await tab("#tab-bookmarks", ".empty-state[data-empty-state='bookmarks']"); out.bookmarks = snap(".empty-state[data-empty-state='bookmarks']", "bookmarks"); await tab("#tab-plans", "#view-plans .card"); await tab("#tab-overview", ".empty-state[data-empty-state='plan']"); out.plan = snap(".empty-state[data-empty-state='plan']", "plan"); NTApp.VERSE_NOTES = {}; NTApp.CONTESTED = {}; NTApp.DIFFICULT = {}; NTApp.variantHtml = function () { return ""; }; document.querySelector("#tab-read").click(); await until("#chapterText .v[data-v]"); await wait(250); document.querySelector("[data-ch='1']").click(); await wait(450); out.notes = snap("#verseNotesCard .empty-state[data-empty-state='notes']", "notes"); return out; })(); } // US-208: public tabs/controls only, except the in-memory notes-data seed just above (all 260 chapters ship note rows, so notes-empty is unreachable from data alone; leg reloads page after to restore real data)
const runEmptyStatesLeg = async (driver, baseUrl, results, prefix) => { const px = prefix || ""; try { await driver.goto(baseUrl); await waitFor(driver, "!!document.querySelector('#tab-read')", 15000); const o = await driver.evaluateFn(pageEmptyStates); const want = [["search", "No search yet. Try a word like kingdom", "Open John 1"], ["favourites", "None yet. Tap a verse above to star it.", "Open a passage in Read"], ["quizComplete", "Quiz complete: every question on this chapter has been answered.", "Try again"], ["due", "No cards yet. Star a verse while reading.", "Open a passage in Read"], ["bookmarks", "Bookmarks are separate from starred verses", "Open a passage in Read"], ["plan", "No plan started yet: pick a plan and its first day will appear here.", "Open reading plans"], ["notes", "No notes yet for this chapter", "Write a note"]]; for (const [k, frag, act] of want) { const s = o[k]; record(results, px + "US-208 empty-state " + k + " renders (visible card, aria-hidden icon, why + action)", !!(s && s.found && s.vis && s.svgKids > 0 && s.aria === "true" && s.text.indexOf(frag) >= 0 && s.text.indexOf(act) >= 0), s ? "svgKids=" + s.svgKids + " aria=" + s.aria + " vis=" + s.vis + " text=" + JSON.stringify(s.text.slice(0, 90)) : "no snapshot"); } } catch (err) { record(results, px + "US-208 empty-states leg", false, String(err).slice(0, 180)); } finally { await driver.goto(baseUrl).catch(function () {}); await waitFor(driver, "!!document.querySelector('#tab-read')", 15000); } }; // US-208 leg: relies on the fresh harness profile (no earlier leg stars/bookmarks/starts a plan, so all states are naturally empty); finally reload restores real data after the notes seed

// US-192 file:// probes (serialized expressions; PW evaluateExpr awaits promises).
function pageVisitViewExpr(view) {
  return "new Promise(function (res) { var t = document.querySelector('#tab-" + view + "'); if (!t) { res({ missing: true }); return; } t.click(); var n = 0; (function poll() { var p = document.querySelector('#view-" + view + "'), r = p ? p.getBoundingClientRect() : null, len = p ? p.innerText.trim().length : 0; if ((len >= 100 && p && !p.hidden) || ++n > 40) { res({ hidden: !p || p.hidden, h: r ? Math.round(r.height) : 0, len: len, sel: t.getAttribute('aria-selected'), head: p ? p.innerText.trim().slice(0, 60).replace(/\\s+/g, ' ') : '' }); return; } setTimeout(poll, 150); })(); })";
}
const PAGE_FILE_ENV_EXPR = "new Promise(function (res) { var out = { secure: window.isSecureContext, sw: 'serviceWorker' in navigator, geo: 'geolocation' in navigator }; if (!out.sw) { out.swReg = 'absent'; res(out); return; } navigator.serviceWorker.register('sw.js').then(function () { out.swReg = 'registered'; res(out); }).catch(function (e) { out.swReg = 'failed: ' + String(e && e.message || e).slice(0, 140); res(out); }); })";

// --- Drivers: one interface (goto / evaluateExpr / evaluateFn / setViewport / screenshot / errors / close) ---
function driverShell(label, errors) { return { label, errors }; }
function pwCacheBase() {
  if (process.env.PLAYWRIGHT_BROWSERS_PATH) return process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (process.platform === "win32") return process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, "ms-playwright") : ""; return join(homedir(), ".cache", "ms-playwright"); }
function engineSubs(engine) { return engine === "chromium" ? ["chrome-win64/chrome.exe", "chrome-win/chrome.exe", "chrome-headless-shell-win64/chrome-headless-shell.exe", "chrome-win/headless_shell.exe", "chrome-linux/chrome"] : engine === "webkit" ? ["Playwright.exe", "Playwright"] : ["firefox/firefox.exe", "firefox/firefox"]; }
function findEngineExe(engine) {
  const base = pwCacheBase();
  if (!base || !existsSync(base)) return "";
  const prefs = engine === "chromium" ? ["chromium-", "chromium_headless_shell-"] : [engine + "-"];
  const subs = engineSubs(engine);
  for (const pref of prefs) for (const dir of readdirSync(base)) {
    if (!dir.startsWith(pref)) continue; for (const sub of subs) { const cand = join(base, dir, sub); if (existsSync(cand)) return cand; } } return "";
}
function cacheDirList() {
  const base = pwCacheBase();
  if (!base || !existsSync(base)) return "cache base " + (base || "<none>") + " missing"; try { return "cache " + base + " contains: " + (readdirSync(base).join(", ") || "empty"); } catch { return "cache " + base + " unreadable"; }
}
function probeEngine(pwMod, engine) {
  const exe = findEngineExe(engine); let reason = "";
  if (!pwMod) reason = "no playwright/playwright-core module resolvable";
  else if (!pwMod[engine]) reason = "playwright module has no ." + engine + " launcher";
  else if (!exe) reason = "no cached " + engine + " build (" + cacheDirList() + "; searched subpaths " + engineSubs(engine).join(", ") + ")";
  return { engine, exe, available: !reason, reason };
}
function probeDetail(probe, launchError) {
  let detail = probe.reason || "cached executable present (" + probe.exe + ") but launch failed"; if (launchError) detail += "; launchError=" + launchError;
  return detail;
}
function createPlaywrightDriver(pw, chromePath, engine) { return (async () => {
  const eng = engine || "chromium", exe = findEngineExe(eng);
  let browser = null, launchErr = null;
  try { browser = await pw[eng].launch({ headless: true, executablePath: exe || undefined }); } catch (e) { launchErr = e; if (eng === "chromium" && chromePath) browser = await pw.chromium.launch({ headless: true, executablePath: chromePath }); } if (!browser) throw new Error("playwright " + eng + " unavailable (no launchable binary" + (launchErr ? ": " + String(launchErr.message || launchErr).slice(0, 220) : "") + ")");
  const errors = []; const context = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const page = await context.newPage(); page.on("console", (msg) => { if (msg.type() === "error") errors.push("console: " + msg.text() + " @ " + msg.location().url); }); page.on("pageerror", (err) => errors.push("pageerror: " + err.message)); return { ...driverShell("playwright-" + eng, errors), goto: (url) => page.goto(url, { waitUntil: "load", timeout: 30000 }), evaluateExpr: (expr) => page.evaluate(expr), evaluateFn: (fn) => page.evaluate("(" + fn.toString() + ")()"), setViewport: (w, h) => page.setViewportSize({ width: w, height: h }), pressKey: (key) => page.keyboard.press(key), screenshot: (path) => page.screenshot({ path }), close: () => browser.close() };
})(); }
function createPuppeteerDriver(pup, chromePath) { return (async () => {
  const browser = await pup.launch({ headless: true, executablePath: chromePath || undefined });
  const errors = []; const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 900 }); page.on("console", (msg) => { if (msg.type() === "error") errors.push("console: " + msg.text() + " @ " + msg.location().url); }); page.on("pageerror", (err) => errors.push("pageerror: " + err.message)); return { ...driverShell("puppeteer", errors), goto: (url) => page.goto(url, { waitUntil: "load", timeout: 30000 }), evaluateExpr: (expr) => page.evaluate(expr), evaluateFn: (fn) => page.evaluate("(" + fn.toString() + ")()"), setViewport: (w, h) => page.setViewport({ width: w, height: h }), pressKey: (key) => page.keyboard.press(key), screenshot: (path) => page.screenshot({ path }), close: () => browser.close() };
})(); }
async function waitForWsUrl(port, timeoutMs) {
  const deadline = Date.now() + timeoutMs; while (Date.now() < deadline) { try { const body = await (await fetch("http://127.0.0.1:" + port + "/json/version")).json(); if (body.webSocketDebuggerUrl) return body.webSocketDebuggerUrl; } catch { /* chrome starting */ } await sleep(150); } return ""; }
const CDP_KEYS = { Tab: { key: "Tab", code: "Tab", vk: 9, text: "", down: "rawKeyDown" }, Enter: { key: "Enter", code: "Enter", vk: 13, text: "\r", down: "keyDown" }, Space: { key: " ", code: "Space", vk: 32, text: " ", down: "keyDown" }, " ": { key: " ", code: "Space", vk: 32, text: " ", down: "keyDown" }, ArrowRight: { key: "ArrowRight", code: "ArrowRight", vk: 39, text: "", down: "rawKeyDown" }, ArrowLeft: { key: "ArrowLeft", code: "ArrowLeft", vk: 37, text: "", down: "rawKeyDown" }, ArrowUp: { key: "ArrowUp", code: "ArrowUp", vk: 38, text: "", down: "rawKeyDown" }, ArrowDown: { key: "ArrowDown", code: "ArrowDown", vk: 40, text: "", down: "rawKeyDown" }, Escape: { key: "Escape", code: "Escape", vk: 27, text: "", down: "rawKeyDown" }, "/": { key: "/", code: "Slash", vk: 191, text: "/", down: "keyDown" } };
function createCdpDriver(chromePath) { return createCdpSession(chromePath); }
async function createCdpSession(chromePath) {
  const port = await getFreePort(), profile = mkdtempSync(join(tmpdir(), "nt-atlas-e2e-"));
  const proc = spawn(chromePath, ["--headless=new", "--disable-gpu", "--no-first-run", "--remote-debugging-port=" + port, "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" }); const errors = [], pending = new Map(); let seq = 0, sessionId = "", loadResolve = null; const wsUrl = await waitForWsUrl(port, 15000); if (!wsUrl) throw new Error("Chrome DevTools endpoint never came up on port " + port); const ws = new WebSocket(wsUrl); await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error("WebSocket to Chrome failed")); });
  const noteEvent = (msg) => {
    const params = msg.params || {}, detail = params.entry ? params.entry.text + " @ " + params.entry.url : ""; if (msg.method === "Runtime.exceptionThrown") errors.push("exception: " + JSON.stringify(params.exceptionDetails).slice(0, 200)); if (msg.method === "Log.entryAdded" && params.entry && params.entry.level === "error") errors.push("log: " + detail); if (msg.method === "Page.loadEventFired" && loadResolve) loadResolve(); }; ws.onmessage = (ev) => { const msg = JSON.parse(ev.data), waiter = pending.get(msg.id); if (waiter) { pending.delete(msg.id); waiter(msg); return; } noteEvent(msg); };
  const send = (method, params, useSession) => new Promise((resolve) => {
    const id = ++seq; pending.set(id, (msg) => resolve(msg.result || {})); const payload = { id, method, params: params || {} }; if (useSession && sessionId) payload.sessionId = sessionId; ws.send(JSON.stringify(payload)); }); const target = await send("Target.createTarget", { url: "about:blank" }, false); sessionId = (await send("Target.attachToTarget", { targetId: target.targetId, flatten: true }, false)).sessionId; await send("Runtime.enable", {}, true); await send("Log.enable", {}, true); await send("Page.enable", {}, true);
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, true);
  const driver = {
    label: "cdp", errors,
    goto: async (url) => { const loaded = new Promise((resolve) => { loadResolve = resolve; }); await send("Page.navigate", { url }, true); await Promise.race([loaded, sleep(10000)]); }, evaluateExpr: async (expr) => { const res = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }, true); if (res.exceptionDetails) throw new Error("page evaluate failed: " + JSON.stringify(res.exceptionDetails).slice(0, 200)); return res.result ? res.result.value : undefined; }, evaluateFn: (fn) => driver.evaluateExpr("(" + fn.toString() + ")()"), setViewport: (w, h) => send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 }, true), pressKey: async (key) => { const k = CDP_KEYS[key] || { key, code: key, vk: key.toUpperCase().charCodeAt(0), text: key, down: "keyDown" }; const params = (type) => ({ type, key: k.key, code: k.code, windowsVirtualKeyCode: k.vk, nativeVirtualKeyCode: k.vk, text: k.text }); await send("Input.dispatchKeyEvent", params(k.down), true); await send("Input.dispatchKeyEvent", params("keyUp"), true); }, screenshot: async (path) => { const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }, true); writeFileSync(path, Buffer.from(shot.data, "base64")); }, close: async () => { try { await send("Browser.close", {}, false); } catch { /* fall through to kill */ } ws.close(); stopChild(proc); await sleep(400); try { rmSync(profile, { recursive: true, force: true }); } catch { /* temp profile may linger; OS temp cleanup owns it */ } },
  };
  return driver;
}
function tryDriver(make) { return Promise.resolve().then(make).catch(() => null); }
function pickCdp(chromePath) {
  return (async () => { const d = chromePath ? await tryDriver(() => createCdpDriver(chromePath)) : null; return d ? { driver: d, label: "cdp" } : { driver: null, label: "", missing: "cdp" }; })();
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
const takeScreenshots = async (driver, results, prefix) => {
  const shots = [{ name: "nt-atlas-e2e-desktop.png", w: 1280, h: 900 }, { name: "nt-atlas-e2e-mobile.png", w: 390, h: 844 }];
  for (const shot of shots) {
    const path = join(tmpdir(), shot.name);
    try {
      await driver.setViewport(shot.w, shot.h); await sleep(250); await driver.screenshot(path);
      const size = statSync(path).size; record(results, prefix + "screenshot " + shot.name, size > 1000, path + " (" + size + " bytes, temp folder, not a committed baseline)");
    } catch (err) { record(results, prefix + "screenshot " + shot.name, false, String(err).slice(0, 160)); }
  }
};
const runNarrowChecks = async (driver, results, prefix) => {
  const passes = [{ label: "320px", w: 320, h: 568 }, { label: "200% zoom proxy (640 CSS px, half of 1280)", w: 640, h: 450 }];
  for (const p of passes) {
    try {
      await driver.setViewport(p.w, p.h); await sleep(250);
      const probe = await driver.evaluateFn(pageNarrowProbe);
      record(results, prefix + "US-205 " + p.label + ": no horizontal scroll", probe.sw <= probe.cw + 1, "scrollW=" + probe.sw + " clientW=" + probe.cw);
      record(results, prefix + "US-205 " + p.label + ": targets >=44px tall / >=24px wide", probe.small === 0, "controls=" + probe.targets + " small=" + probe.small + (probe.smallNames.length ? " e.g. " + probe.smallNames.join(",") : ""));
      if (p.w === 320) { const path = join(tmpdir(), "nt-atlas-e2e-320.png"); await driver.screenshot(path); record(results, prefix + "screenshot nt-atlas-e2e-320.png", statSync(path).size > 1000, path + " (temp folder)"); }
    } catch (err) { record(results, prefix + "US-205 " + p.label, false, String(err).slice(0, 160)); }
  }
};
const tabUntil = async (driver, expr, pred, max, keyName) => { for (let i = 0; i < max; i++) { if (pred(await driver.evaluateExpr(expr))) return true; await driver.pressKey(keyName || "Tab"); } return pred(await driver.evaluateExpr(expr)); };
const tabToMemo = async (driver) => { for (let i = 0; i < 160; i++) { const id = await driver.evaluateExpr("document.activeElement && document.activeElement.id"); if (id === "tab-memorize") return true; await driver.pressKey(id && id.indexOf("tab-") === 0 ? "ArrowRight" : "Tab"); } return false; };
const tabHit = async (driver, ids) => { for (let i = 0; i < 40; i++) { const id = await driver.evaluateExpr("document.activeElement && document.activeElement.id"); if (ids.includes(id)) return id; await driver.pressKey("Tab"); } return ""; };
const revealGrade = async (driver) => { let acted = await tabHit(driver, ["fcAnyway", "fcReveal"]); if (acted === "fcAnyway") { await driver.pressKey("Enter"); await sleep(400); acted = await tabHit(driver, ["fcReveal"]); } let gid = ""; if (acted === "fcReveal") { await driver.pressKey("Enter"); await sleep(400); await tabUntil(driver, "(document.activeElement && document.activeElement.dataset.g) || ''", (g) => !!g && g !== "0", 8); gid = await driver.evaluateExpr("(document.activeElement && document.activeElement.dataset.g) || ''"); await driver.pressKey("Space"); await sleep(500); } return { acted, gid }; };
// US-204 grade leg: real driver key presses only, no clicks/mouse. Tab to the tab bar, ArrowRight across roving-tabindex tabs (app pattern, automatic activation; Tab re-enters the tab bar if a renderer such as Read steals focus to a verse), Tab to fcAnyway/fcReveal, Enter (reveal focuses Again data-g=0), Tab to a rep-advancing grade, Space grades; assert total rep advanced.
function gradeLegOk(o) { return !!(o.onTab && o.memo && o.acted === "fcReveal" && o.gid && o.gid !== "0" && o.after > o.before); }
const runKeyboardGradeLeg = async (driver, baseUrl, results, prefix) => {
  const name = prefix + "US-204 keyboard-only Memorize grade (real keys, no clicks)";
  if (!driver.pressKey) { record(results, name, null, "SKIP: driver lacks real-key pressKey (Playwright/Puppeteer keyboard.press; CDP Input.dispatchKeyEvent - see docs/testing.md)"); return; }
  try {
    await driver.goto(baseUrl); await waitFor(driver, "!!document.querySelector('#tab-read')", 15000);
    await driver.evaluateExpr("try { localStorage.setItem('nt-atlas-welcomed', '1'); } catch (e) {} if (NTApp.closeWelcome) NTApp.closeWelcome(); if (document.activeElement) document.activeElement.blur(); false");
    const rep = () => driver.evaluateExpr("Object.keys(NTApp.S.cards || {}).reduce((a, r) => a + (+NTApp.S.cards[r].rep || 0), 0)");
    const onTab = await tabUntil(driver, "document.activeElement && document.activeElement.id", (id) => !!id && id.indexOf("tab-") === 0, 30), memo = await tabToMemo(driver);
    if (memo) await driver.pressKey("Enter");
    await sleep(400);
    await waitFor(driver, "!!document.querySelector('#fcBtns #fcReveal') || !!document.querySelector('#fcBtns #fcAnyway')", 10000);
    const before = await rep(), { acted, gid } = await revealGrade(driver);
    const after = await rep();
    record(results, name, gradeLegOk({ onTab, memo, acted, gid, before, after }), "tabbar=" + onTab + " memorizeTab=" + memo + " revealVia=" + acted + " gradeFocus=" + gid + " repTotal " + before + "->" + after);
    await driver.goto(baseUrl); await waitFor(driver, "!!document.querySelector('#tab-read')", 15000);
  } catch (err) { record(results, name, false, String(err).slice(0, 180)); }
};
// US-163: Playwright route and CDP Fetch both miss SW script fetches (probed: zero hits), so the harness proxy (startServer) serves a BUILD_ID-bumped sw.js when armed; reg.update() installs it, app banner shows, Reload posts SKIP_WAITING, new cache activates and old is deleted. Cleanup disarms + unregisters + deletes caches.
function swUpdateOk(before, now, banner, shell, oldCache, newCache) { return !!(before.includes(oldCache) && banner && now.includes(newCache) && !now.includes(oldCache) && shell); }
async function swBumpPlan() { const served = await (await fetch(new URL("sw.js", swProxy.url))).text(), m = served.match(/BUILD_ID = "(v\d+)"/); return m ? { served, tag: m[1], oldCache: "nt-atlas-" + m[1], newCache: "nt-atlas-" + m[1] + "-e2e" } : null; }
async function swCleanup(driver, baseUrl) { try { await driver.evaluateExpr("(async () => { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); for (const k of await caches.keys()) await caches.delete(k); return true; })()"); } catch { /* controllerchange reload may race cleanup evaluate */ } await driver.goto(baseUrl); await waitFor(driver, "!!document.querySelector('#tab-read')", 15000); }
const runSwUpdateLeg = async (driver, baseUrl, results, prefix) => {
  const name = prefix + "US-163 SW update v1->v2 (BUILD_ID bump via harness proxy)";
  if (!swProxy) { record(results, name, null, "SKIP: needs harness-spawned server (proxy sw.js override unavailable with --base-url)"); return; }
  let hasSw = false;
  try { hasSw = !!(await driver.evaluateExpr("'serviceWorker' in navigator")); } catch { hasSw = false; }
  if (!hasSw) { record(results, name, null, "SKIP: navigator.serviceWorker unsupported in this engine/driver"); return; }
  try {
    const plan = await swBumpPlan();
    if (!plan) { record(results, name, null, "SKIP: no BUILD_ID vNN in served sw.js"); return; }
    const oldCache = plan.oldCache, newCache = plan.newCache, before = await driver.evaluateExpr("caches.keys()");
    swProxy.arm(plan.served.replace('"' + plan.tag + '"', '"' + plan.tag + '-e2e"'));
    await driver.evaluateExpr("(async () => { const r = (await navigator.serviceWorker.getRegistrations())[0]; if (r) await r.update(); return !!r; })()");
    const banner = await waitFor(driver, "!!document.getElementById('updateBar')", 9000);
    if (banner) await driver.evaluateExpr("(() => { const b = document.querySelector('#updateBar button'); if (b) b.click(); return !!b; })()");
    await waitFor(driver, "caches.keys().then((k) => k.includes('" + newCache + "') && !k.includes('" + oldCache + "'))", 9000);
    await waitFor(driver, "!!document.querySelector('#tab-read')", 9000);
    const now = await driver.evaluateExpr("caches.keys()"), shell = !!(await driver.evaluateExpr("(async () => { const r = await fetch('index.html'); const t = await r.text(); return r.ok && t.indexOf('New Testament Atlas') >= 0; })()"));
    record(results, name, swUpdateOk(before, now, banner, shell, oldCache, newCache), "caches " + before.join(",") + " -> " + now.join(",") + " banner=" + banner + " fetchShell=" + shell);
    swProxy.arm(null);
    await swCleanup(driver, baseUrl);
  } catch (err) { swProxy.arm(null); record(results, name, false, String(err).slice(0, 180)); }
};
// US-192: only sw.js / verse-hashes / scheme|protocol|fetch-type errors on file:// are expected platform limits, labelled verbatim in the EXPECTED-FAIL record below and removed from the generic tally; anything else - including a generic "Failed to load resource" for assets/*.js - stays and fails "no console errors".
function fileExpectedError(err) { return /sw\.js|verse-hashes|scheme|protocol|\bfetch\b/i.test(err); }
const settleFileErrors = async (driver, mark) => { let last = -1; for (let i = 0; i < 12 && driver.errors.length !== last; i++) { last = driver.errors.length; await sleep(250); } };
function takeFileErrors(errors, mark) {
  const found = errors.slice(mark), expected = [], unexpected = [];
  for (let i = errors.length - 1; i >= mark; i--) { if (fileExpectedError(errors[i])) expected.unshift(errors.splice(i, 1)[0]); }
  for (const e of found) { if (!fileExpectedError(e)) unexpected.push(e); }
  return { expected, unexpected };
}
function fileEnvFail(env) { return !env || env.swReg !== "registered" || !env.geo; }
function fileExpectedDetail(env, taken) { return "EXPECTED-FAIL (labelled, not hidden): swReg=" + (env ? env.swReg : "?") + " geoPresent=" + (env ? env.geo : "?") + " secureContext=" + (env ? env.secure : "?") + (taken.expected.length ? " errors: " + taken.expected.join(" | ").slice(0, 300) : " errors: none logged (probe-derived)"); }
function recordFileConsole(driver, mark, env, results, name) {
  const taken = takeFileErrors(driver.errors, mark), envFail = fileEnvFail(env);
  if (taken.unexpected.length) { record(results, name, false, "unexpected file:// errors: " + taken.unexpected.join(" | ").slice(0, 300) + (taken.expected.length ? " labelled-expected: " + taken.expected.join(" | ").slice(0, 200) : "")); return; }
  if (taken.expected.length || envFail) { record(results, name, null, fileExpectedDetail(env, taken)); return; }
  record(results, name, true, "file:// SW registered + geolocation present; 0 console errors (no expected failure observed on this engine)");
}
const runFileView = async (driver, view, results, px) => {
  try {
    const r = await driver.evaluateExpr(pageVisitViewExpr(view));
    const ok = !r.missing && r.hidden === false && r.h > 0 && r.len >= 100 && r.sel === "true";
    record(results, px + "US-192 file:// view " + view, ok, "len=" + r.len + " h=" + r.h + " selected=" + r.sel + " head=" + JSON.stringify(r.head || ""));
  } catch (err) { record(results, px + "US-192 file:// view " + view, false, String(err).slice(0, 160)); }
};
const runFileLeg = async (driver, baseUrl, results, prefix) => {
  const px = prefix || "", name = px + "US-192 file:// leg";
  if (!driver.label || driver.label.indexOf("playwright-") !== 0) { record(results, name, null, "SKIP: file:// leg runs on the Playwright driver only (driver=" + driver.label + "); HTTP checks above still ran"); return; }
  const url = pathToFileURL(join(ROOT, "index.html")).href, mark = driver.errors.length;
  try {
    await driver.goto(url);
    record(results, px + "US-192 file:// boot (index.html via file://)", await waitFor(driver, "!!document.querySelector('#tab-read')", 15000), url);
    for (const view of FILE_VIEWS) await runFileView(driver, view, results, px);
    let env = null;
    try { env = await driver.evaluateExpr(PAGE_FILE_ENV_EXPR); } catch { env = null; }
    await settleFileErrors(driver, mark);
    recordFileConsole(driver, mark, env, results, name + " SW/geolocation expected-failures");
  } catch (err) { record(results, name, false, String(err).slice(0, 180)); }
  try { await driver.goto(baseUrl); await waitFor(driver, "!!document.querySelector('#tab-read')", 15000); } catch { /* baseline setup re-gotos baseUrl anyway */ }
};
const runBrowserChecks = async (driver, baseUrl, results, prefix) => {
  const px = prefix || "";
  await driver.goto(baseUrl);
  const ready = await waitFor(driver, "!!document.querySelector('#tab-read')", 15000);
  record(results, px + "app boots (tabs rendered)", ready, "");
  await waitFor(driver, "(() => { const p = document.querySelector('#view-overview'); return !!p && p.innerText.trim().length > 100; })()", 15000);
  const probe = await driver.evaluateFn(pageProbe);
  const servedHtml = await (await fetch(baseUrl)).text();
  const servedTitle = (servedHtml.match(/<title>([^<]+)<\/title>/) || [])[1] || "";
  record(results, px + "title (served + in-page)", servedTitle === EXPECTED_TITLE && probe.title.indexOf("NT Atlas") >= 0, "served=" + JSON.stringify(servedTitle) + " document=" + JSON.stringify(probe.title));
  record(results, px + "h1 brand rendered", probe.h1.length > 0, JSON.stringify(probe.h1));
  const read = await driver.evaluateFn(pageReadJohn3);
  record(results, px + "Reader John 3 renders 36 verses", read.count === JOHN3_VERSES && read.lastV === String(JOHN3_VERSES), "count=" + read.count + " lastV=" + read.lastV + " first=" + JSON.stringify(read.first));
  const search = await driver.evaluateFn(pageSearchLove);
  record(results, px + "search finds results for 'love'", search.results >= 10, "results=" + search.results + " hasJohn316=" + search.hasJohn316);
  const memo = await driver.evaluateFn(pageMemorizeFlow);
  record(results, px + "memorize card flow renders and grades", memo.refBefore.length > 0 && memo.grades >= 1 && memo.graded, "steps=" + memo.steps.join(">") + " ref=" + JSON.stringify(memo.refBefore) + " grades=" + memo.grades);
  const kb = await driver.evaluateFn(pageKeyboardJourney);
  record(results, px + "US-204 keyboard journey (skip link, ? Help dialog + focus restore, / search focus)", kb.ok, "skip=" + kb.skip + "/" + kb.skipOk + " dlg=" + kb.dlg + " focusIn=" + kb.focusInDialog + " closed=" + kb.closed + " restored=" + kb.restored + " searchFocused=" + kb.searchFocused + " (synthetic KeyboardEvent; returning-user welcome preseed)");
  await runKeyboardGradeLeg(driver, baseUrl, results, px); await runEmptyStatesLeg(driver, baseUrl, results, px);
  await runNarrowChecks(driver, results, px);
  await takeScreenshots(driver, results, px);
  await runSwUpdateLeg(driver, baseUrl, results, px);
  await runFileLeg(driver, baseUrl, results, px);
  record(results, px + "no console errors", driver.errors.length === 0, driver.errors.length ? driver.errors.join(" | ").slice(0, 400) : "0 errors");
};
function noteHttpMode() {
  console.log("NOTE: HTTP mode (forced, or no Playwright/Puppeteer package and no Chrome/Chromium available).");
  console.log("NOTE: DOM flows (Reader/search/memorize/console) are NOT exercised here; see docs/testing.md to enable the browser mode.");
}
function readAsyncText() { try { return String(statSync(join(ROOT, "assets", "nt-data.js")).size); } catch { return "0"; } }
async function runHttpChecks(baseUrl, results) {
  noteHttpMode();
  const homeRes = await fetch(baseUrl), home = await homeRes.text();
  const titleMatch = home.match(/<title>([^<]+)<\/title>/);
  record(results, "GET / 200 with expected title", homeRes.ok && !!titleMatch && titleMatch[1] === EXPECTED_TITLE, titleMatch ? titleMatch[1] : "no title");
  const assetRefs = [...home.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)].map((m) => m[1]);
  let assetBad = 0;
  for (const ref of assetRefs) { const res = await fetch(new URL(ref, baseUrl)); if (!res.ok) assetBad++; }
  record(results, "index assets all 200 (" + assetRefs.length + " refs)", assetBad === 0, assetBad ? assetBad + " failed" : "all 200");
  const preRes = await fetch(new URL("prerender/john/3/index.html", baseUrl)), pre = preRes.ok ? await preRes.text() : "";
  const verseNote = pre.match(/\((\d+) verses\)/);
  record(results, "prerender John 3 page 200 and says 36 verses", preRes.ok && !!verseNote && verseNote[1] === String(JOHN3_VERSES), "status=" + preRes.status);
  record(results, "search/memorize DOM flows (skipped in http mode)", null, "not exercised without a browser; data spot-check: nt-data bytes=" + readAsyncText());
  record(results, "US-192 file:// views (skipped in http mode)", null, "SKIP: no browser driver; file:// leg needs Playwright (--mode=playwright)");
  record(results, "US-163/US-193/US-194/US-204/US-205/US-208 browser checks (skipped in http mode)", null, "SKIP: no browser driver; run --mode=cdp, --mode=playwright, --matrix or --baseline with a browser");
}

// --- US-193 baselines: exact SHA-256 + PNG IHDR dims. BRITTLE by design: pngjs/pixelmatch are not resolvable on this machine (probed), so no per-pixel tolerance threshold exists; any byte change fails and the actual PNG is saved to TEMP for eyeballing. ---
function pngDims(buf) { return buf.length >= 24 ? { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) } : { w: 0, h: 0 }; }
function sha256(buf) { return createHash("sha256").update(buf).digest("hex"); }
function baselineManifestPath() { return join(BASE_DIR, "manifest.json"); }
function baselineJobs() {
  const jobs = [];
  for (const view of BASE_VIEWS) for (const size of BASE_SIZES) jobs.push({ view, vw: size.vw, vh: size.vh, key: view + "-" + size.vw + "x" + size.vh + ".png" });
  return jobs;
}
function setupBaselineView(driver, baseUrl, view) { return (async () => {
  await driver.goto(baseUrl); const ready = await waitFor(driver, "!!document.querySelector('#tab-read')", 15000);
  if (!ready) throw new Error("app never booted for baseline view " + view); await driver.evaluateExpr("document.documentElement.style.scrollBehavior = 'auto'; true"); await driver.evaluateExpr("(()=>{ const s=document.createElement('style'); s.textContent='*{animation:none!important;transition:none!important}'; (document.head||document.documentElement).appendChild(s); return true; })()"); if (view === "read-john3") await driver.evaluateFn(pageReadJohn3);
  else if (view !== "overview") { await driver.evaluateExpr("document.querySelector('#tab-" + view + "') && document.querySelector('#tab-" + view + "').click(); true"); await sleep(700); }
  await waitFor(driver, "(() => { const p = document.querySelector('#view-" + (view === "read-john3" ? "read" : view) + "'); return !!p && p.innerText.trim().length > 100; })()", 15000);
  await driver.evaluateExpr("(()=>{ const el=document.querySelector('" + (view === "read-john3" ? "#chapterText" : "#view-" + view) + "'); if(el) el.scrollIntoView({behavior:'instant',block:'start'}); return true; })()"); await driver.evaluateExpr("(()=>{ document.querySelectorAll('svg').forEach(function(s){ try{ if(s.setCurrentTime) s.setCurrentTime(0); if(s.pauseAnimations) s.pauseAnimations(); }catch(e){} }); return true; })()"); await sleep(250);
})(); }
function captureBaselines(driver, baseUrl, results) { return (async () => {
  mkdirSync(BASE_DIR, { recursive: true }); const manifest = {}; let current = "";
  for (const job of baselineJobs()) {
    if (job.view !== current) { await setupBaselineView(driver, baseUrl, job.view); current = job.view; }
    const path = join(BASE_DIR, job.key);
    await driver.setViewport(job.vw, job.vh); await sleep(300); await driver.screenshot(path);
    const buf = readFileSync(path), dims = pngDims(buf); manifest[job.key] = { view: job.view, vw: job.vw, vh: job.vh, w: dims.w, h: dims.h, sha256: sha256(buf), bytes: buf.length, driver: driver.label };
  }
  writeFileSync(baselineManifestPath(), JSON.stringify(manifest, null, 2) + "\n");
  record(results, "US-193 baseline capture (" + Object.keys(manifest).length + " PNGs)", true, BASE_DIR + " manifest.json (exact-hash BRITTLE compare; pngjs unavailable - see docs/testing.md)");
})(); }
function baselineProblems(buf, w) { const dims = pngDims(buf), hash = sha256(buf), problems = []; if (buf.length !== w.bytes) problems.push("bytes=" + buf.length + " want=" + w.bytes); if (dims.w !== w.w || dims.h !== w.h) problems.push("dims=" + dims.w + "x" + dims.h + " want=" + w.w + "x" + w.h); if (hash !== w.sha256) problems.push("sha=" + hash.slice(0, 12) + " wantSha=" + String(w.sha256).slice(0, 12)); return problems; }
function baselineFileProblem(key, want) {
  const path = join(BASE_DIR, key); if (!existsSync(path)) return "missing baseline file " + path; let buf;
  try { buf = readFileSync(path); } catch (err) { return "unreadable baseline file " + path + ": " + String(err).slice(0, 120); }
  const w = want && typeof want === "object" ? want : {}, problems = baselineProblems(buf, w);
  return problems.length ? "baseline file mismatch (" + problems.join(" ") + ") file=" + path : "";
}
function readBaselineManifest() {
  let manifest; try { manifest = JSON.parse(readFileSync(baselineManifestPath(), "utf8")); } catch (err) { return { error: String(err).slice(0, 160) }; }
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return { error: "manifest.json must be a JSON object keyed by PNG filename" };
  return { manifest };
}
function baselineExtraProblems(manifest) {
  const problems = [], known = new Set(); for (const j of baselineJobs()) known.add(j.key);
  for (const key of Object.keys(manifest)) {
    if (known.has(key)) continue;
    const p = baselineFileProblem(key, manifest[key]);
    problems.push("unexpected manifest entry " + key + (p ? ": " + p : " (not an expected baseline; re-run --baseline)"));
  }
  let orphans = []; try { orphans = readdirSync(BASE_DIR).filter((f) => f.toLowerCase().endsWith(".png") && !Object.prototype.hasOwnProperty.call(manifest, f)); } catch { orphans = []; }
  for (const f of orphans) problems.push("PNG file not in manifest.json: " + join(BASE_DIR, f));
  return problems;
}
function baselineDetail(ok, liveOk, want, driverLabel, actualPath, buf, dims, hash, fileProblem) {
  if (ok) return "exact sha256+dims match (" + dims.w + "x" + dims.h + ", " + buf.length + " bytes) BRITTLE-exact"; if (!liveOk) return "MISMATCH dims=" + dims.w + "x" + dims.h + " want=" + want.w + "x" + want.h + " sha=" + hash.slice(0, 12) + " wantSha=" + String(want.sha256).slice(0, 12) + " wantDriver=" + (want.driver || "?") + " gotDriver=" + driverLabel + " actual=" + actualPath + " BRITTLE-exact (no pixel tolerance; pngjs unavailable; compare with the capturing driver)" + (fileProblem ? " " + fileProblem : ""); return fileProblem + " (live screenshot matched manifest; committed baseline file does not) BRITTLE-exact";
}
async function checkBaseline(driver, key, size, want, results) {
  const actualPath = join(tmpdir(), "nt-atlas-diff-" + key);
  await driver.setViewport(size.vw, size.vh); await sleep(300); await driver.screenshot(actualPath);
  const buf = readFileSync(actualPath), dims = pngDims(buf), hash = sha256(buf), liveOk = dims.w === want.w && dims.h === want.h && hash === want.sha256, fileProblem = baselineFileProblem(key, want), ok = liveOk && !fileProblem;
  record(results, "US-193 baseline " + key, ok, baselineDetail(ok, liveOk, want, driver.label, actualPath, buf, dims, hash, fileProblem));
}
function compareBaselines(driver, baseUrl, results) { return (async () => {
  if (!existsSync(baselineManifestPath())) { record(results, "US-193 baseline compare", null, "SKIP: no baselines in tools/baselines/; run node tools/e2e-smoke.mjs --baseline once, then commit tools/baselines/"); return; }
  const loaded = readBaselineManifest(); if (loaded.error) { record(results, "US-193 baseline compare", false, "manifest.json is not valid JSON (" + baselineManifestPath() + "): " + loaded.error + " (re-run --baseline)"); return; }
  const manifest = loaded.manifest; let current = "";
  for (const job of baselineJobs()) {
    if (job.view !== current) { await setupBaselineView(driver, baseUrl, job.view); current = job.view; }
    const want = manifest[job.key];
    if (!want) { record(results, "US-193 baseline " + job.key, false, "missing from manifest.json (re-run --baseline)"); continue; }
    await checkBaseline(driver, job.key, job, want, results);
  }
  const extra = baselineExtraProblems(manifest); if (extra.length) record(results, "US-193 baseline files match manifest.json", false, extra.join("; ").slice(0, 400));
})(); }

// --- US-194 matrix: smoke suite on each available engine; unavailable engines are honest SKIPs (probe evidence verbatim), never passes. Firefox runs the same full suite (boot/read/memorize/search core legs included) when its cached Playwright build exists. ---
const MATRIX_ENGINES = ["chromium", "firefox", "webkit"];
function resolveEngines(args) {
  const wanted = args.engines.length ? args.engines : MATRIX_ENGINES, bad = wanted.filter((e) => !MATRIX_ENGINES.includes(e));
  return bad.length ? { error: "unknown engine(s): " + bad.join(",") + " (valid engines: " + MATRIX_ENGINES.join(",") + ")" } : { engines: wanted };
}
function matrixDriver(pwMod, chromePath, engine) { return (async () => {
  try {
    if (pwMod) return { driver: await createPlaywrightDriver(pwMod, chromePath, engine), error: "" }; return { driver: engine === "chromium" && chromePath ? await createCdpDriver(chromePath) : null, error: "" };
  } catch (err) { return { driver: null, error: String((err && err.message) || err).split("\n")[0].slice(0, 220) }; }
})(); }
function runMatrix(pwMod, baseUrl, results, chromePath, engines) { return (async () => {
  let run = 0, skipped = 0;
  for (const engine of engines) {
    const probe = probeEngine(pwMod, engine);
    let driver = null, launchError = "";
    if (probe.available || engine === "chromium") { const m = await matrixDriver(pwMod, chromePath, engine); driver = m.driver; launchError = m.error; }
    if (!driver) { skipped++; record(results, "matrix " + engine, null, "SKIP: engine unavailable on this machine - " + probeDetail(probe, launchError) + " (install: npx playwright install " + engine + "; see docs/testing.md)"); continue; }
    run++; console.log("MATRIX engine=" + engine + " driver=" + driver.label + " exe=" + (probe.exe || "fallback"));
    try { await runBrowserChecks(driver, baseUrl, results, engine + " "); } catch (err) { record(results, engine + " suite crashed", false, String(err).slice(0, 160)); }
    try { await driver.close(); } catch { /* browser already gone */ }
  }
  return { run, skipped };
})(); }

function parseArgs(argv) {
  const envEngine = (process.env.NT_E2E_ENGINE || "").trim().toLowerCase(), out = { mode: "auto", baseUrl: "", baseline: false, matrix: !!envEngine, engines: envEngine ? [envEngine] : [] };
  for (const arg of argv) {
    if (arg.startsWith("--mode=")) out.mode = arg.slice("--mode=".length); if (arg.startsWith("--base-url=")) out.baseUrl = arg.slice("--base-url=".length);
    if (arg === "--baseline") out.baseline = true; if (arg === "--matrix") { out.matrix = true; out.engines = []; }
    if (arg.startsWith("--matrix=")) { out.matrix = true; out.engines = arg.slice("--matrix=".length).split(",").map((s) => s.trim()).filter(Boolean); }
    if (arg.startsWith("--engine=")) { out.matrix = true; out.engines = [arg.slice("--engine=".length).trim()]; }
  }
  return out;
}
function failRun(msg) { console.log(msg); process.exit(2); }
function runMain() { return (async () => {
  const args = parseArgs(process.argv.slice(2)), results = []; let server = null, baseUrl = args.baseUrl;
  if (!baseUrl) {
    server = await startServer();
    baseUrl = server.url;
    const up = await waitForHttp(baseUrl, 10000);
    if (!up) { stopChild(server.child); failRun("E2E SMOKE: ERROR server never came up at " + baseUrl); }
  }
  const chromePath = findChrome(); let label = "", matrixSummary = "";
  try {
    if (args.matrix) {
      const resolved = resolveEngines(args);
      if (resolved.error) { stopServer(server); await sleep(400); failRun("E2E SMOKE: ERROR " + resolved.error); }
      const pwMod = await importFirst(["playwright", "playwright-core"]);
      label = "matrix";
      const m = await runMatrix(pwMod, baseUrl, results, chromePath, resolved.engines);
      matrixSummary = " MATRIX: attempted=" + resolved.engines.length + " run=" + m.run + " skipped=" + m.skipped + " engines=" + resolved.engines.join(",") + " (SKIP = engine binary unavailable here, NOT a pass)";
    } else {
      const picked = await pickDriver(args.mode, chromePath);
      label = picked.label;
      if (picked.missing) { stopServer(server); failRun(missingHint(picked.missing)); }
      console.log("E2E mode: " + picked.label + browserNote(picked.driver, chromePath));
      if (picked.driver) {
        try {
          await runBrowserChecks(picked.driver, baseUrl, results, "");
          if (args.baseline) await captureBaselines(picked.driver, baseUrl, results);
          else await compareBaselines(picked.driver, baseUrl, results);
        } finally { await picked.driver.close(); }
      } else await runHttpChecks(baseUrl, results);
    }
  } finally { stopServer(server); }
  const failed = results.filter((r) => r.ok === false), passed = results.filter((r) => r.ok === true);
  console.log("E2E SMOKE: " + (failed.length ? "FAIL" : "PASS") + " (mode=" + label + ", " + passed.length + "/" + results.length + " checks passed, " + failed.length + " failed)" + matrixSummary);
  process.exit(failed.length ? 1 : 0);
})(); }
function onFatal(err) { failRun("E2E SMOKE: ERROR " + err); }
runMain().catch(onFatal);


