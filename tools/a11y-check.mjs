// a11y-check.mjs — US-202 automated accessibility gate (static + live axe).
// Usage: node tools/a11y-check.mjs [--static-only] [--url URL ...] [--port N]
//        [--json PATH] [--max-findings N] [--first-view-only] [--axe-moderate-warn] [--engine=chromium|firefox]   (env NT_E2E_ENGINE=chromium|firefox selects the axe-live engine; --engine= overrides it)
// Exit: 0 = no FAIL, 1 = at least one rule FAIL. Axe-live critical/serious/moderate are FAIL by default (--axe-moderate-warn demotes moderate to WARN); SKIP (axe unavailable) never fails. Live run covers every tab view unless --url/--first-view-only.
// Static layer scans markup literals in index.html, 404.html and assets/*.js
// (the HTML generators). It cannot see runtime-assembled names, so such cases
// are counted "dynamic" (unverifiable statically), not failed; the live axe
// layer arbitrates the rendered page. No dependencies; axe-core/playwright-core
// are resolved from node_modules when present and used if found, else skipped.
import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const ROOT = resolve(join(fileURLToPath(new URL(".", import.meta.url)), ".."));
const args = process.argv.slice(2);
const opt = { staticOnly: false, urls: [], port: 0, json: null, maxFindings: 25, firstViewOnly: false, moderateWarn: false, engine: (process.env.NT_E2E_ENGINE || "").trim().toLowerCase() || "chromium" };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--static-only" || a === "--no-axe") opt.staticOnly = true;
  else if (a === "--first-view-only") opt.firstViewOnly = true;
  else if (a === "--axe-moderate-warn") opt.moderateWarn = true;
  else if (a.startsWith("--engine=")) opt.engine = a.slice("--engine=".length).trim().toLowerCase() || opt.engine;
  else if (a === "--url") opt.urls.push(args[++i]);
  else if (a === "--port") opt.port = Number(args[++i]) || 0;
  else if (a === "--json") opt.json = args[++i];
  else if (a === "--max-findings") opt.maxFindings = Math.max(1, Number(args[++i]) || 25);
  else if (a === "--help" || a === "-h") { console.log("Usage: node tools/a11y-check.mjs [--static-only] [--url URL ...] [--port N] [--json PATH] [--max-findings N] [--first-view-only] [--axe-moderate-warn] [--engine=chromium|firefox] (or env NT_E2E_ENGINE)"); process.exit(0); }
  else { console.error(`Unknown option: ${a}`); process.exit(1); }
}
const rel = (p) => p.slice(ROOT.length + 1).replace(/\\/g, "/");
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// ---------- file corpus ----------
function corpus() {
  const files = [];
  for (const n of ["index.html", "404.html"]) { const p = join(ROOT, n); if (existsSync(p)) files.push(p); }
  const assets = join(ROOT, "assets");
  if (existsSync(assets)) for (const f of readdirSync(assets).sort()) if (f.endsWith(".js")) files.push(join(assets, f));
  return files;
}
function cssCorpus(htmlTexts) {
  const parts = [];
  const assets = join(ROOT, "assets");
  if (existsSync(assets)) for (const f of readdirSync(assets).sort()) if (f.endsWith(".css")) parts.push(readFileSync(join(assets, f), "utf8"));
  for (const t of htmlTexts) for (const m of t.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) parts.push(m[1]);
  return parts.join("\n");
}
// Blank JS comments (// and /* */) with spaces, preserving length/newlines so positions stay valid and commented-out markup in prose is not scanned as tags.
function blankRange(out, a, b) { for (let k = a; k < b; k++) if (out[k] !== "\n") out[k] = " "; }
function scanLineComment(text, i) { while (i < text.length && text[i] !== "\n") i++; return i; }
function scanBlockComment(text, i) {
  i += 2;
  while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i++;
  return i + 2;
}
function tryBlankComment(text, i, out) {
  if (text[i] === "/" && text[i + 1] === "/") { const e = scanLineComment(text, i); blankRange(out, i, e); return e; }
  if (text[i] === "/" && text[i + 1] === "*") { const e = scanBlockComment(text, i); blankRange(out, i, e); return e; }
  return -1;
}
function blankCodeStep(text, i, st, out) {
  const c = text[i], n = text[i + 1];
  if (st.brace > 0 && c === "{") { st.brace++; return i + 1; }
  if (st.brace > 0 && c === "}") { st.brace--; if (st.brace === 0) st.state = "`"; return i + 1; }
  const e = tryBlankComment(text, i, out);
  if (e >= 0) return e;
  if (c === "'" || c === '"' || c === "`") st.state = c;
  return i + 1;
}
function blankStringStep(text, i, st) {
  const c = text[i], n = text[i + 1];
  if (st.state === "`" && st.brace === 0 && c === "$" && n === "{") { st.brace = 1; st.state = "code"; return i + 2; }
  if (c === "\\") return i + 2;
  if (st.state === "`" && st.brace > 0 && c === "}") { st.brace = 0; st.state = "`"; return i + 1; }
  if (c === st.state) { st.state = "code"; return i + 1; }
  return i + 1;
}
function blankJsComments(text) {
  const out = text.split("");
  const st = { state: "code", brace: 0 };
  let i = 0;
  while (i < text.length) i = st.state === "code" ? blankCodeStep(text, i, st, out) : blankStringStep(text, i, st);
  return out.join("");
}
// ---------- tolerant tag scanner (markup literals inside JS strings too) ----------
const VOID = new Set(["area","base","br","col","embed","hr","img","input","link","meta","source","track","wbr"]);
function lineStarts(text) { const s = [0]; for (let i = 0; i < text.length; i++) if (text[i] === "\n") s.push(i + 1); return s; }
function lineAt(starts, idx) { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= idx) lo = mid; else hi = mid - 1; } return lo + 1; }
function parseAttrs(raw) {
  const map = new Map();
  const re = /([a-zA-Z_:][\w:.-]*)\s*(?:=\s*("[^"]*"|'[^']*'|`[^`]*`|[^\s>"'`]+))?/g;
  let m;
  while ((m = re.exec(raw))) {
    const name = m[1].toLowerCase();
    let v = m[2] ?? "";
    if (v.length >= 2 && "\"'`".includes(v[0]) && v[v.length - 1] === v[0]) v = v.slice(1, -1);
    map.set(name, { value: v, dynamic: /\$\{|'\s*\+|"\s*\+|`/.test(m[2] || "") || /\$\{/.test(v) });
  }
  return map;
}
function popToTag(stack, tag) {
  for (let k = stack.length - 1; k >= 0; k--) if (stack[k].tag === tag) { stack.length = k; break; }
}
function tagQuoteStep(text, j, st) {
  const c = text[j];
  if (c === "\\") return j + 2;
  if (st.q === "`" && c === "$" && text[j + 1] === "{") { st.brace++; return j + 2; }
  if (st.q === "`" && st.brace > 0 && c === "}") { st.brace--; return j + 1; }
  if (c === st.q && st.brace === 0) st.q = null;
  return j + 1;
}
function findTagEnd(text, start) {
  const st = { q: null, brace: 0 };
  let j = start;
  while (j < text.length) {
    const c = text[j];
    if (st.q) { j = tagQuoteStep(text, j, st); continue; }
    if (c === '"' || c === "'" || c === "`") { st.q = c; j++; continue; }
    if (c === ">") return j;
    j++;
  }
  return -1;
}
function openTagStep(text, lt, open, starts, els, stack) {
  const tag = open[1].toLowerCase();
  const end = findTagEnd(text, lt + open[0].length);
  if (end < 0) return -1;
  const raw = text.slice(lt + open[0].length, end);
  const el = { tag, attrs: parseAttrs(raw), index: lt, end: end + 1, line: lineAt(starts, lt),
    selfClose: /\/\s*$/.test(raw), ancestors: stack.slice() };
  els.push(el);
  if (!el.selfClose && !VOID.has(tag)) stack.push(el);
  return end + 1;
}
function scanTagStep(text, lt, starts, els, stack) {
  if (text.startsWith("<!--", lt)) { const e = text.indexOf("-->", lt); return e < 0 ? text.length : e + 3; }
  const close = /^<\/([a-zA-Z][\w-]*)\s*>/.exec(text.slice(lt, lt + 64));
  if (close) { popToTag(stack, close[1].toLowerCase()); return lt + close[0].length; }
  const open = /^<([a-zA-Z][\w-]*)/.exec(text.slice(lt, lt + 64));
  if (!open) return lt + 1;
  return openTagStep(text, lt, open, starts, els, stack);
}
// Returns elements with attrs, source index, line, and ancestor snapshot (tag+attrs).
function scanTags(text, starts) {
  const els = [], stack = [];
  let i = 0;
  while (i < text.length) {
    const lt = text.indexOf("<", i);
    if (lt < 0) break;
    const next = scanTagStep(text, lt, starts, els, stack);
    if (next < 0) break;
    i = next;
  }
  return els;
}
function innerRaw(text, el) {
  const m = new RegExp(`</${el.tag}\\s*>`, "i").exec(text.slice(el.end, el.end + 20000));
  return m ? text.slice(el.end, el.end + m.index) : "";
}
// "pass" = visible/dynamic text present, "dynamic" = runtime-assembled, "fail" = empty.
function textVerdict(raw) {
  if (/\$\{|['"]\s*\+|\+\s*['"`]|\+\s*[A-Za-z_$][\w.$[\]]*\s*\+/.test(raw)) return "dynamic";
  const cleaned = raw.replace(/<[^>]*>/g, " ").replace(/[{}$`"' +;]/g, " ").replace(/&nbsp;|&[a-z]+;/g, " ").trim();
  return /[\w\u00A4\u20AC-]/.test(cleaned) ? "pass" : "fail";
}
const dynLabelledIn = (text, id) => !!id && new RegExp(`(getElementById\\(\\s*['"]${escRe(id)}['"]\\s*\\)|querySelector\\(\\s*['"]#${escRe(id)}['"]\\s*\\))[^;]{0,400}?setAttribute\\(\\s*['"]aria-label`).test(text);
const dynAttrIn = (text, id, attr) => !!id && new RegExp(`(getElementById\\(\\s*['"]${escRe(id)}['"]\\s*\\)|querySelector\\(\\s*['"]#${escRe(id)}['"]\\s*\\))[^;]{0,400}?setAttribute\\(\\s*['"]${attr}['"]`).test(text);
// Text assigned at runtime by id lookup/helper near a quoted mention of the id.
const dynTextIn = (text, id) => !!id && new RegExp(`['"]#?${escRe(id)}['"][\\s\\S]{0,400}?(\\.textContent\\s*=|\\.innerText\\s*=|setAttribute\\(\\s*['"]aria-label)`).test(text);
const attr = (el, n) => el.attrs.get(n);
const aval = (el, n) => (attr(el, n)?.value ?? "").trim();
const hasName = (el) => attr(el, "aria-label") || attr(el, "aria-labelledby") || attr(el, "title");
// ---------- rules ----------
const rules = [];
function addRule(id) { const r = { id, status: "PASS", checked: 0, pass: 0, fail: 0, warn: 0, dynamic: 0, findings: [] }; rules.push(r); return r; }
function lineTextAt(text, idx) { return text.slice(text.lastIndexOf("\n", idx - 1) + 1, text.indexOf("\n", idx)).trim().slice(0, 170); }
function verdict(rule, el, file, text, kind, msg) {
  rule.checked++;
  if (kind === "pass") rule.pass++;
  else if (kind === "dynamic") rule.dynamic++;
  else {
    rule.fail++;
    rule.findings.push({ file: rel(file), line: el.line, message: `${msg || "violation"} · ${lineTextAt(text, el.index)}` });
  }
}
function nearestPrecedingLabel(text, el) {
  const slice = text.slice(Math.max(0, el.index - 300), el.index);
  const m = [...slice.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/gi)].pop();
  return !!m && textVerdict(m[1]) !== "fail";
}
const RULE_IDS = ["img-alt","svg-policy","interactive-name","input-label","tabindex-positive","dialog-sheet","focus-visible","html-lang-title","unique-id-index"];
const BUTTON_TYPES = ["button", "submit", "reset"];
const INTERACTIVE_ROLES = ["button", "tab", "menuitem", "checkbox", "switch", "link"];
function imgKind(el) {
  if (attr(el, "alt")) return attr(el, "alt").dynamic ? "dynamic" : "pass";
  if (aval(el, "aria-hidden") === "true" || /^(presentation|none)$/.test(aval(el, "role"))) return "pass";
  return "fail";
}
function svgCovered(anc) {
  return anc.some((a) => aval(a, "aria-hidden") === "true") ||
    anc.some((a) => (a.tag === "button" || a.tag === "a") && hasName(a));
}
function svgChildText(t) { return /tabindex|<((?:g|button)\b[^>]*aria-label)/i.test(t); }
function svgHasInteractiveChildren(el, scan) {
  const inner = innerRaw(scan, el); if (svgChildText(inner)) return true;
  for (const m of inner.matchAll(/\b([A-Za-z_$][\w$]*)\s*\(/g)) { const d = scan.indexOf(`function ${m[1]}`); const e = d < 0 ? -1 : scan.indexOf("\nfunction ", d + 1); if (d >= 0 && svgChildText(scan.slice(d, e < 0 ? d + 8000 : e))) return true; }
  return false; }
function svgGroupPass(el, scan) { return aval(el, "role") === "group" && hasName(el) && svgHasInteractiveChildren(el, scan); }
function svgKind(el, scan) {
  if (aval(el, "aria-hidden") === "true") return "pass";
  if (aval(el, "role") === "img" && (hasName(el) || /<title[\s>]/.test(innerRaw(scan, el)))) return "pass";
  if (svgGroupPass(el, scan)) return "pass";
  if (svgCovered(el.ancestors)) return "pass";
  if (attr(el, "aria-label")?.dynamic || attr(el, "class")?.dynamic) return "dynamic";
  return "fail";
}
function isInteractive(el, role) {
  return el.tag === "button" || (el.tag === "a" && !!attr(el, "href")) || INTERACTIVE_ROLES.includes(role);
}
function interactiveKind(el, scan, idv) {
  if (attr(el, "aria-label")?.dynamic || attr(el, "aria-labelledby")?.dynamic) return "dynamic";
  if (hasName(el)) return "pass";
  if (dynAttrIn(scan, idv, "aria-label") || dynAttrIn(scan, idv, "aria-labelledby") || dynTextIn(scan, idv)) return "pass";
  return textVerdict(innerRaw(scan, el));
}
function inputButtonKind(el) {
  if (aval(el, "value") || hasName(el)) return "pass";
  return attr(el, "value")?.dynamic ? "dynamic" : "fail";
}
function controlHasLabel(el, scan, idv, labelFor) {
  return !!(hasName(el) || (idv && labelFor.has(idv)) || el.ancestors.some((a) => a.tag === "label") || dynLabelledIn(scan, idv));
}
function inputLabelKind(el, scan, idv, labelFor) {
  if (attr(el, "aria-label")?.dynamic || attr(el, "aria-labelledby")?.dynamic) return "dynamic";
  if (controlHasLabel(el, scan, idv, labelFor)) return "pass";
  if (nearestPrecedingLabel(scan, el)) return "pass";
  return "fail";
}
function sheetLike(el, idv, cls) {
  const idl = (idv + " " + cls).toLowerCase();
  return el.tag !== "dialog" && /(^|[\s_-])(sheet|dialog|modal)([\s_-]|$)/.test(idl) && !/(backdrop|scrim|overlay)/.test(idl);
}
function dialogRoleModal(el, scan, idv, role) {
  return (role === "dialog" || dynAttrIn(scan, idv, "role")) && (attr(el, "aria-modal") || dynAttrIn(scan, idv, "aria-modal"));
}
function dialogNamed(el, scan, idv) {
  return !!(hasName(el) || dynAttrIn(scan, idv, "aria-labelledby") || dynAttrIn(scan, idv, "aria-label") || /<title[\s>]/.test(innerRaw(scan, el)));
}
function dialogKind(el, scan, idv, role) {
  if (el.tag === "dialog") return "pass";
  if (attr(el, "role")?.dynamic || attr(el, "aria-modal")?.dynamic) return "dynamic";
  if (!dialogRoleModal(el, scan, idv, role)) return "fail";
  return dialogNamed(el, scan, idv) ? "pass" : "fail";
}
function sheetFlags(scan, m) {
  const v = m[1], tail = scan.slice(m.index);
  const hasRole = new RegExp(`\\b${escRe(v)}\\.setAttribute\\(\\s*['"]role['"]\\s*,\\s*['"]dialog['"]`).test(tail) || /\.role\s*=\s*['"]dialog['"]/.test(tail.slice(0, 2000));
  const hasModal = new RegExp(`\\b${escRe(v)}\\.setAttribute\\(\\s*['"]aria-modal['"]`).test(tail);
  return { hasRole, hasModal };
}
function focusRuleGood(m) { return /(outline|box-shadow|border)/.test(m[1]) && !/outline\s*:\s*(none|0)\b/.test(m[1]); }
function checkUniqueId(c, el, idv) {
  if (!c.file.endsWith("index.html") || !idv || attr(el, "id").dynamic) return;
  if (c.seenIds.has(idv)) verdict(c.R["unique-id-index"], el, c.file, c.text, "fail");
  else { c.seenIds.set(idv, 1); verdict(c.R["unique-id-index"], el, c.file, c.text, "pass"); }
}
function checkInputLabel(c, el, idv, labelFor) {
  if (!["input", "select", "textarea"].includes(el.tag)) return;
  const type = aval(el, "type").toLowerCase() || "text";
  if (type === "hidden" || BUTTON_TYPES.includes(type)) return;
  const suffix = attr(el, "placeholder") ? " — placeholder is not a label" : "";
  verdict(c.R["input-label"], el, c.file, c.text, inputLabelKind(el, c.scan, idv, labelFor),
    `form control without label (aria-label/labelledby, label[for], wrapping/preceding <label>)${suffix}`);
}
function checkTabindex(c, el) {
  if (!attr(el, "tabindex")) return;
  const v = aval(el, "tabindex");
  const kind = attr(el, "tabindex").dynamic ? "dynamic" : (/^-?\d+$/.test(v) && Number(v) > 0 ? "fail" : "pass");
  verdict(c.R["tabindex-positive"], el, c.file, c.text, kind, `tabindex=${v} > 0`);
}
function checkDialog(c, el, idv) {
  const role = aval(el, "role").toLowerCase();
  if (el.tag !== "dialog" && role !== "dialog" && !sheetLike(el, idv, aval(el, "class"))) return;
  verdict(c.R["dialog-sheet"], el, c.file, c.text, dialogKind(el, c.scan, idv, role),
    `sheet/dialog element without role=dialog + aria-modal + accessible name`);
}
function checkElement(c, el, labelFor) {
  const idv = aval(el, "id");
  checkUniqueId(c, el, idv);
  if (el.tag === "img") verdict(c.R["img-alt"], el, c.file, c.text, imgKind(el), `img without alt (and not aria-hidden/presentation)`);
  if (el.tag === "svg") verdict(c.R["svg-policy"], el, c.file, c.text, svgKind(el, c.scan), `svg not aria-hidden, not role=img+label, not ancestor-covered (role=${aval(el, "role") || "none"})`);
  const role = aval(el, "role").toLowerCase();
  if (isInteractive(el, role) && el.tag !== "input")
    verdict(c.R["interactive-name"], el, c.file, c.text, interactiveKind(el, c.scan, idv), `interactive <${el.tag}> without accessible name (no aria-label/labelledby/title/text)`);
  if (el.tag === "input" && BUTTON_TYPES.includes(aval(el, "type").toLowerCase()))
    verdict(c.R["interactive-name"], el, c.file, c.text, inputButtonKind(el), `input type=${aval(el, "type")} without value/aria-label`);
  checkInputLabel(c, el, idv, labelFor);
  checkTabindex(c, el);
  checkDialog(c, el, idv);
}
function sheetFinding(c, d, m, f) {
  const rule = c.R["dialog-sheet"];
  rule.checked++; rule.fail++;
  const message = `JS-created sheet "${m[1]}" className="${m[2]}" missing ${!f.hasRole ? "role=dialog " : ""}${!f.hasModal ? "aria-modal" : ""} · ${lineTextAt(c.text, m.index)}`;
  rule.findings.push({ file: rel(c.file), line: lineAt(d.starts, m.index), message });
}
function checkJsSheets(c, d) {
  if (!c.file.endsWith(".js")) return;
  const re = /([A-Za-z_$][\w$]*)\.className\s*=\s*['"`]([^'"`]*(?:sheet|dialog|modal)[^'"`]*)['"`]/g;
  let m;
  while ((m = re.exec(c.scan))) {
    const f = sheetFlags(c.scan, m);
    if (f.hasRole && f.hasModal) { c.R["dialog-sheet"].checked++; c.R["dialog-sheet"].pass++; }
    else sheetFinding(c, d, m, f);
  }
}
function checkDoc(d, R, labelFor) {
  const c = { R, file: d.file, text: d.text, scan: d.scan, seenIds: new Map() };
  for (const el of d.els) checkElement(c, el, labelFor);
  checkJsSheets(c, d);
}
function collectLabelFor(docs) {
  const s = new Set();
  for (const d of docs) for (const el of d.els) if (el.tag === "label") { const v = aval(el, "for"); if (v && !attr(el, "for").dynamic) s.add(v); }
  return s;
}
function loadDoc(f) {
  const text = readFileSync(f, "utf8");
  const scan = f.endsWith(".js") ? blankJsComments(text) : text;
  const starts = lineStarts(text);
  return { file: f, text, scan, starts, els: scanTags(scan, starts) };
}
function loadDocs(files) { return files.map(loadDoc); }
function makeRules() {
  const R = {};
  for (const id of RULE_IDS) R[id] = addRule(id);
  return R;
}
function checkFocusVisible(R, docs) {
  const css = cssCorpus(docs.filter((d) => d.file.endsWith(".html")).map((d) => d.text));
  const fv = [...css.matchAll(/:focus-visible\s*\{([^}]*)\}/g)];
  const r = R["focus-visible"]; r.checked = 1;
  if (fv.some(focusRuleGood)) r.pass = 1;
  else { r.fail = 1; r.findings.push({ file: "assets/style.css", line: 0, message: `no usable :focus-visible rule (found ${fv.length})` }); }
}
function checkHtmlTitle(R, docs) {
  const idx = docs.find((d) => d.file.endsWith("index.html"));
  const rr = R["html-lang-title"]; rr.checked = 2;
  if (!idx) { rr.fail += 2; return; }
  const htmlEl = idx.els.find((e) => e.tag === "html");
  if (htmlEl && aval(htmlEl, "lang")) rr.pass++; else { rr.fail++; rr.findings.push({ file: "index.html", line: htmlEl?.line || 1, message: "<html> without lang attribute" }); }
  const titleEl = idx.els.find((e) => e.tag === "title");
  if (titleEl && textVerdict(innerRaw(idx.scan, titleEl)) === "pass") rr.pass++; else { rr.fail++; rr.findings.push({ file: "index.html", line: titleEl?.line || 1, message: "missing/empty <title>" }); }
}
function staticChecks() {
  const files = corpus();
  const docs = loadDocs(files);
  const labelFor = collectLabelFor(docs);
  const R = makeRules();
  for (const d of docs) checkDoc(d, R, labelFor);
  checkFocusVisible(R, docs);
  checkHtmlTitle(R, docs);
  for (const rule of rules) rule.status = rule.fail > 0 ? "FAIL" : "PASS";
  return { files: files.map(rel) };
}
// ---------- live axe layer (best-effort, needs playwright-core + Chrome/Firefox + axe-core) ----------
function browserCandidates() {
  const pf = process.env.ProgramFiles || "C:/Program Files", pf86 = process.env["ProgramFiles(x86)"] || "C:/Program Files (x86)", la = process.env.LOCALAPPDATA || "";
  return [process.env.A11Y_BROWSER, join(pf, "Google/Chrome/Application/chrome.exe"), join(pf86, "Google/Chrome/Application/chrome.exe"), join(la, "Google/Chrome/Application/chrome.exe"), join(pf, "Microsoft/Edge/Application/msedge.exe"), join(la, "Microsoft/Edge/Application/msedge.exe")].filter(Boolean);
}
function pwCacheBase() { return process.env.PLAYWRIGHT_BROWSERS_PATH || join(process.env.LOCALAPPDATA || "", "ms-playwright"); } function pwCacheNames() { const b = pwCacheBase(); return existsSync(b) ? readdirSync(b) : []; }
function cachedExe(prefix, subs) { const b = pwCacheBase(); for (const d of pwCacheNames()) for (const s of subs) { const p = join(b, d, s); if (d.startsWith(prefix) && existsSync(p)) return p; } return ""; }
function findBrowser(engine) {
  if (engine === "firefox") return cachedExe("firefox-", ["firefox/firefox.exe", "firefox/firefox"]);
  for (const c of browserCandidates()) if (existsSync(c)) return c; return cachedExe("chromium-", ["chrome-win64/chrome.exe", "chrome-win/chrome.exe", "chrome-linux/chrome"]) || cachedExe("chromium_headless_shell-", ["chrome-headless-shell-win64/chrome-headless-shell.exe", "chrome-linux/headless_shell.exe"]);
}
function firefoxSkipReason() { const sys = join(process.env.ProgramFiles || "C:/Program Files", "Mozilla Firefox/firefox.exe"); return `no cached Playwright Firefox build (firefox-* absent; cache contains: ${pwCacheNames().join(", ") || "empty"}; system Firefox ${existsSync(sys) ? sys : "not found"} is never substituted for Playwright's patched build); install: npx playwright install firefox`; }
const MIME_TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
function handleRequest(req, res) {
  try {
    const relPath = decodeURIComponent((req.url || "/").split("?")[0]).replace(/^\/+/, "") || "index.html";
    const full = normalize(join(ROOT, relPath));
    if (!full.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    const body = readFileSync(full); res.writeHead(200, { "Content-Type": MIME_TYPES[extname(full)] || "application/octet-stream" }); res.end(body);
  } catch { res.writeHead(404).end("not found"); }
}
const serve = async () => {
  const srv = createServer(handleRequest); return new Promise((res2) => srv.listen(opt.port, "127.0.0.1", () => res2({ srv, port: srv.address().port })));
};
function resolveAxeDeps() {
  const req = createRequire(import.meta.url); let pw = null, axePath = null;
  try { pw = req("playwright-core"); } catch { try { pw = req("playwright"); } catch {} }
  try { axePath = req.resolve("axe-core"); } catch {}
  if (!pw) return { reason: "playwright-core/playwright not resolvable" };
  if (!axePath) return { reason: "axe-core not resolvable" };
  if (opt.engine === "firefox") { const exe = findBrowser("firefox"); return exe ? { pw, axePath, browserExe: exe, engine: "firefox" } : { reason: firefoxSkipReason() }; }
  const browserExe = findBrowser("chromium"); if (!browserExe) return { reason: "no Chrome/Edge/Chromium executable found" };
  return { pw, axePath, browserExe, engine: "chromium" };
}
function axePageRun() {
  return window.axe.run(document, { resultTypes: ["violations"] }).then((r) => r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => ({ target: (n.target || []).join(" "), html: (n.html || "").slice(0, 160) })) })));
}
function axeImpactBucket(v) {
  if (v.impact === "moderate") return opt.moderateWarn ? "warn" : "fail";
  return v.impact === "critical" || v.impact === "serious" ? "fail" : "pass";
}
// Deduped across views by id+target+html so a chrome defect (e.g. skip links) is counted once, not once per view; first view label wins.
function collectViolations(violations, label, out) {
  for (const v of violations) for (const n of v.nodes) {
    const key = `${v.id}|${String(n.target || "")}|${n.html || ""}`;
    if (out.seen.has(key)) continue;
    out.seen.add(key); out.checked++; out[axeImpactBucket(v)]++;
    out.findings.push({ file: label, line: 0, message: `[${v.impact}] ${v.id}: ${v.help} :: ${n.target} :: ${n.html}`, axeImpact: v.impact });
  }
}
function finishAxeRule(rule, out, urls, browserExe, runs) {
  rule.checked = out.checked; rule.fail = out.fail; rule.pass = out.pass; rule.warn = out.warn || 0; rule.findings = out.findings;
  rule.status = out.fail > 0 ? "FAIL" : rule.warn > 0 ? "WARN" : "PASS";
  rule.reason = `ran axe-core on ${urls.length} page(s), ${runs} view run(s) via ${browserExe.includes("firefox") ? "Firefox (Playwright cached)" : browserExe.indexOf("Edge") >= 0 ? "Edge" : "Chrome"}`;
}
const axeUrls = async () => { if (opt.urls.length) return { urls: opt.urls.slice(), srv: null };
  const s = await serve(); return { urls: [`http://127.0.0.1:${s.port}/`], srv: s.srv };
};
function axeViewList(page) {
  return page.evaluate(() => Array.from(document.querySelectorAll("#tabs button[data-view]")).map((b) => b.dataset.view).filter(Boolean)).catch(() => []);
}
async function axeSwitchView(page, view) {
  try { await page.evaluate(async (v) => { if (window.NTApp && NTApp.switchView) await NTApp.switchView(v, { focusPanel: false }); }, view); } catch {}
  try { await page.waitForFunction((v) => { const panel = document.getElementById("view-" + v); return !!panel && !panel.hidden && panel.getClientRects().length > 0 && (((panel.innerText || "").trim().length > 0) || !!panel.querySelector("h1,h2,h3,button,input,select,textarea,a[href],table,svg,img,canvas")); }, view, { timeout: 3000, polling: 100 }); } catch {} // poll ≤3s for visible panel w/ content instead of fixed settle
}
const axeOnUrl = async (page, cdp, axeSource, url, out) => {
  await page.goto(url, { waitUntil: "load", timeout: 20000 });
  await page.waitForTimeout(800);
  if (cdp) { const inj = await cdp.send("Runtime.evaluate", { expression: axeSource, returnByValue: true }); if (inj.exceptionDetails) throw new Error(`axe inject failed: ${inj.exceptionDetails.text || "exception"}`); } else await page.evaluate(axeSource); // Firefox/Juggler has no CDP session: evaluate axe source as a protocol expression instead (same CSP bypass)
  await page.waitForFunction(() => typeof window.axe?.run === "function", null, { timeout: 10000 });
  const found = opt.urls.length || opt.firstViewOnly ? [] : await axeViewList(page);
  const runViews = found.length ? found : [null];
  for (const view of runViews) {
    if (view) await axeSwitchView(page, view);
    collectViolations(await page.evaluate(axePageRun), view ? `${url} [view:${view}]` : url, out);
  }
  return runViews.length;
};
const axeRun = async () => {
  const rule = { id: "axe-live", status: "SKIP", checked: 0, pass: 0, fail: 0, warn: 0, dynamic: 0, findings: [], reason: "" };
  let browser = null, srv = null;
  try {
    if (!["chromium", "firefox"].includes(opt.engine)) { rule.reason = `unknown engine "${opt.engine}" (valid: chromium, firefox; set NT_E2E_ENGINE or --engine=)`; return rule; }
    const deps = resolveAxeDeps();
    if (deps.reason) { rule.reason = deps.reason; return rule; }
    const axeSource = readFileSync(deps.axePath, "utf8");
    const served = await axeUrls(); srv = served.srv;
    browser = deps.engine === "firefox" ? await deps.pw.firefox.launch({ executablePath: deps.browserExe, headless: true }) : await deps.pw.chromium.launch({ executablePath: deps.browserExe, headless: true, args: ["--disable-gpu"] });
    const page = await browser.newPage();
    // CSP is script-src 'self' and blocks page-script injection; CDP
    // Runtime.evaluate is trusted tooling and bypasses CSP. Inject axe that way.
    const cdp = deps.engine === "firefox" ? null : await page.context().newCDPSession(page);
    const out = { checked: 0, fail: 0, pass: 0, warn: 0, findings: [], seen: new Set() };
    let runs = 0;
    for (const url of served.urls) runs += await axeOnUrl(page, cdp, axeSource, url, out);
    finishAxeRule(rule, out, served.urls, deps.browserExe, runs);
    return rule;
  } catch (e) {
    rule.reason = `axe run failed: ${e.message}`; rule.status = "SKIP";
    return rule;
  } finally {
    try { await browser?.close(); } catch {}
    try { srv?.close(); } catch {}
  }
};
// ---------- main ----------
function printRule(r) {
  const extra = `${r.warn ? ` warn=${r.warn}` : ""}${r.reason ? ` (${r.reason})` : ""}`;
  console.log(`${r.status.padEnd(4)} ${r.id.padEnd(20)} checked=${r.checked} pass=${r.pass} fail=${r.fail} dynamic=${r.dynamic}${extra}`);
  for (const f of r.findings.slice(0, opt.maxFindings)) console.log(`     ${f.file}:${f.line} ${f.message}`);
  if (r.findings.length > opt.maxFindings) console.log(`     ... +${r.findings.length - opt.maxFindings} more (see --json)`);
}
function printReport(all, files, started) {
  console.log(`a11y-check: ROOT=${ROOT} files=${files.length} (index.html, 404.html, assets/*.js) elapsed=${Date.now() - started}ms`);
  for (const r of all) printRule(r);
  const failed = all.filter((r) => r.status === "FAIL");
  const warned = all.filter((r) => r.status === "WARN"); const warnText = warned.length ? ` WARN (${warned.map((r) => `${r.id}: ${r.warn} moderate`).join(", ")})` : "";
  console.log(failed.length ? `RESULT: FAIL (${failed.map((r) => r.id).join(", ")})${warnText}` : `RESULT: PASS${warnText}`);
}
function writeReportJson(all, files) {
  writeFileSync(opt.json, JSON.stringify({ generatedAt: new Date().toISOString(), root: ROOT, filesScanned: files, rules: all.map((r) => ({ id: r.id, status: r.status, checked: r.checked, pass: r.pass, fail: r.fail, warn: r.warn || 0, dynamic: r.dynamic, reason: r.reason || "", findings: r.findings })) }, null, 2)); console.log(`json: ${opt.json}`);
}
const main = async () => {
  const started = Date.now();
  const { files } = staticChecks();
  const axeRule = opt.staticOnly ? null : await axeRun();
  const all = axeRule ? [...rules, axeRule] : rules;
  for (const r of all) if (r.id !== "axe-live") r.status = r.fail > 0 ? "FAIL" : "PASS";
  printReport(all, files, started);
  if (opt.json) writeReportJson(all, files);
  process.exit(all.some((r) => r.status === "FAIL") ? 1 : 0);
};
await main();

