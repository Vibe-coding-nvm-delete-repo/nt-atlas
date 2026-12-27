// US-178/US-179/US-181/US-182: batch-generate Luna art assets with
// gpt-6-luna at low reasoning via `codex exec`, then resize/compress
// every output into assets/img-luna/<slug>.webp|png under hard budgets.
//
// Prompts are file-driven (tools/luna-prompts.json): id, slug, US refs,
// slot, prompt, palette, target format and per-asset KB budget. The locked
// style template in that file (US-179) forbids text or fake lettering,
// literal faces for God/Jesus, and white-box borders, and samples the app
// token palette. There is no OCR dependency, so baked-in text is rejected
// at human review (US-180): every manifest row ships approved:false and
// review:pending-human-review, and nothing here wires assets into views.
//
// Generation route (proven wave 43): codex exec --skip-git-repo-check
// --model gpt-6-luna -c model_reasoning_effort="low". The Codex agent is
// asked to use its image tool once and save raw.png in a temp staging dir;
// this tool then owns resizing, budgets, naming and the manifest.
//
// Compress route: Chrome headless canvas via playwright-core when it
// resolves (system Chrome as the browser exe), encoding WebP with a
// width/quality ladder until the per-asset budget is met. Fallback:
// PowerShell System.Drawing resize to PNG (no WebP encoder there).
//
// Usage (from repo root):
//   node tools/gen-luna-assets.mjs --dry-run
//   node tools/gen-luna-assets.mjs --contact-sheet  (US-180 review sheet -> docs/luna-contact-sheet.html)
//   node tools/gen-luna-assets.mjs --check-style [--only slug,id]  (US-179, read-only, see below)
//   node tools/gen-luna-assets.mjs [--only slug,id] [--limit N] [--force]
// Per-asset failures are recorded in the manifest, never fatal.
// APPROVE-BEFORE-WRITE GUARD: any selected slug whose manifest row is approved:true is a hard fail naming the slug (dry-run and run mode); nothing is generated, overwritten, or rewritten for it. Prompts are likewise validated upfront (dry-run and run): maxWidth/width > 800 or budgetKB > 60 (cfg.caps may only tighten these) hard-fails naming the slug.
// US-179 --check-style (read-only, writes nothing, so the approve guard does not apply): decode each webp/png via the same browser Image->canvas path as encodeInBrowser, build a dominant-colour histogram (16-step buckets, top 3 reported) and count opaque pixels whose Euclidean RGB distance to the nearest locked palette colour (per-asset palette else cfg.palette in luna-prompts.json) exceeds STYLE_TOLERANCE. FAIL (exit 1, slug+numbers) when off-palette > STYLE_MAX_OFF_PCT%, the file is missing/undecodable/no row, or manifest bytes/sha256 mismatch the file; PASS summary otherwise.
// Env overrides for isolated probes: LUNA_PROMPTS_FILE, LUNA_OUT_DIR, LUNA_MANIFEST_FILE (defaults: tools/luna-prompts.json, assets/img-luna/), LUNA_STYLE_TOLERANCE, LUNA_STYLE_MAX_OFF_PCT.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const PROMPTS_FILE = process.env.LUNA_PROMPTS_FILE || join(HERE, "luna-prompts.json");
const OUT_DIR = process.env.LUNA_OUT_DIR || join(ROOT, "assets", "img-luna");
const MANIFEST_FILE = process.env.LUNA_MANIFEST_FILE || join(OUT_DIR, "manifest.json");
const CONTACT_SHEET_FILE = process.env.LUNA_CONTACT_SHEET_FILE || join(ROOT, "docs", "luna-contact-sheet.html");
const HARD_CAP_BYTES = 60 * 1024; // parent spec: every output <= 60KB and <= 800px wide
const MAX_WIDTH = 800;
const MAX_BUDGET_KB = 60;
const APPROVED_GUARD = "APPROVED_GUARD";
const WIDTH_LADDER = [800, 640, 480, 320, 240];
const QUALITIES = [0.82, 0.66, 0.52, 0.4, 0.3];
const CODEX_TIMEOUT_MS = 480000;
// US-179 tolerance (documented, printed by --check-style, never silent): Euclidean RGB distance 64 is ~2x the spacing of adjacent neutral tokens (#ffffff<->#e6e6ea ~43), so antialiasing/WebP ringing passes while hues (gethsemane sage, loaves gold/teal) fail honestly. Retune only via the printed env overrides.
const _styleTol = Number(process.env.LUNA_STYLE_TOLERANCE), _styleMax = Number(process.env.LUNA_STYLE_MAX_OFF_PCT);
const STYLE_TOLERANCE = Number.isFinite(_styleTol) && _styleTol > 0 ? _styleTol : 64;
const STYLE_MAX_OFF_PCT = Number.isFinite(_styleMax) && _styleMax >= 0 ? _styleMax : 2;

function sha256(buf) { return createHash("sha256").update(buf).digest("hex"); }

function escHtml(s) { return String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"); }

function loadPrompts() {
  const cfg = JSON.parse(readFileSync(PROMPTS_FILE, "utf8"));
  if (!cfg.assets || !cfg.assets.length) throw new Error("luna-prompts.json: no assets");
  const caps = cfg.caps || {};
  const maxWidth = Math.min(MAX_WIDTH, caps.maxWidth || MAX_WIDTH);
  const maxBudgetKB = Math.min(MAX_BUDGET_KB, caps.maxBudgetKB ?? caps.budgetKB ?? MAX_BUDGET_KB);
  for (const a of cfg.assets) validateAsset(a, maxWidth, maxBudgetKB);
  return cfg;
}

function validateAsset(a, maxWidth = MAX_WIDTH, maxBudgetKB = MAX_BUDGET_KB) {
  const need = ["id", "slug", "prompt", "budgetKB"];
  for (const k of need) {
    if (!a[k]) throw new Error("luna-prompts.json: asset missing " + k + " (" + JSON.stringify(a).slice(0, 80) + ")");
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(a.slug)) throw new Error("luna-prompts.json: bad slug " + a.slug);
  if (!(a.budgetKB > 0)) throw new Error("luna-prompts.json: budgetKB must be positive for " + a.slug);
  if (a.budgetKB > maxBudgetKB) throw new Error("luna-prompts.json: " + a.slug + " budgetKB " + a.budgetKB + " exceeds cap " + maxBudgetKB + "; refusing to generate");
  const width = a.maxWidth ?? a.width;
  if (width != null && !(width > 0)) throw new Error("luna-prompts.json: width must be positive for " + a.slug);
  if (width > maxWidth) throw new Error("luna-prompts.json: " + a.slug + " width " + width + " exceeds cap " + maxWidth + "; refusing to generate");
}

function budgetBytes(a) { return Math.min(HARD_CAP_BYTES, Math.round(a.budgetKB * 1024)); }

function targetWidth(a) { return Math.min(MAX_WIDTH, a.maxWidth || MAX_WIDTH); }

function composePrompt(cfg, a) { return cfg.styleTemplate + " Subject: " + a.prompt + "."; }

function codexPrompt(cfg, a, slug) {
  const head = "Use your image generation tool exactly once to create this illustration, then reply with the single word DONE. Do not copy files and do not write code; the calling tool harvests the generated image itself. Illustration prompt: ";
  return (head + composePrompt(cfg, a)).replaceAll('"', "'");
}

function runCodex(cfg, a, stageDir) {
  const prompt = codexPrompt(cfg, a, a.slug);
  const quoted = '"' + prompt.replaceAll('"', "'") + '"';
  const cmd = ["codex exec", "--skip-git-repo-check", "--model " + (cfg.model || "gpt-6-luna"), '-c model_reasoning_effort="low"', "--sandbox workspace-write", '-C "' + stageDir + '"', quoted].join(" ");
  const out = execFileSync(cmd, { shell: true, encoding: "utf8", timeout: CODEX_TIMEOUT_MS, maxBuffer: 16 * 1024 * 1024 });
  return String(out);
}

function codexHome() { return process.env.CODEX_HOME || join(process.env.USERPROFILE || "", ".codex"); }

function sessionIdFrom(text) { const m = String(text).match(/session id:\s*([0-9a-f-]{36})/i); return m ? m[1] : ""; }

function newestImageIn(dir, sinceMs) {
  if (!dir || !existsSync(dir)) return null;
  let best = null;
  for (const name of readdirSync(dir)) {
    if (!/\.(png|webp|jpg|jpeg)$/i.test(name)) continue;
    const p = join(dir, name), st = statSync(p);
    if (!st.size || st.mtimeMs < sinceMs) continue;
    if (!best || st.mtimeMs > best.mtimeMs) best = { path: p, mtimeMs: st.mtimeMs };
  }
  return best;
}

function harvestRaw(stageDir, outputText, startedAt) {
  const since = startedAt - 10000;
  const staged = newestImageIn(stageDir, 0);
  if (staged) return readFileSync(staged.path);
  const sid = sessionIdFrom(outputText);
  const bySession = newestImageIn(join(codexHome(), "generated_images", sid), since);
  if (bySession) return readFileSync(bySession.path);
  const root = join(codexHome(), "generated_images");
  if (!existsSync(root)) return null;
  let best = null;
  for (const sub of readdirSync(root)) { const hit = newestImageIn(join(root, sub), since); if (hit && (!best || hit.mtimeMs > best.mtimeMs)) best = hit; }
  return best ? readFileSync(best.path) : null;
}

function generateRaw(cfg, a) {
  const stageDir = mkdtempSync(join(tmpdir(), "nt-atlas-luna-" + a.slug + "-"));
  try {
    const startedAt = Date.now();
    const out = runCodex(cfg, a, stageDir);
    const buf = harvestRaw(stageDir, out, startedAt);
    if (!buf || !buf.length) throw new Error("codex finished without a harvestable image; output tail: " + String(out).replace(/\s+/g, " ").slice(-300));
    return buf;
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
  }
}

function chromeExePath() {
  const bases = [process.env.CHROME_PATH, join(process.env.ProgramFiles || "", "Google\\Chrome\\Application\\chrome.exe"), join(process.env["ProgramFiles(x86)"] || "", "Google\\Chrome\\Application\\chrome.exe"), join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe")];
  return bases.find((p) => p && existsSync(p)) || "";
}

async function loadChromium() {
  const candidates = ["playwright-core", pathToFileURL(join(ROOT, "..", "node_modules", "playwright-core", "index.js")).href];
  for (const spec of candidates) {
    try {
      const mod = await import(spec);
      if (mod.chromium) return mod.chromium;
    } catch (e) {
      console.log("  playwright-core unavailable via " + spec + ": " + String(e && e.message).slice(0, 120));
    }
  }
  return null;
}

async function launchBrowser(chromium) {
  const exe = chromeExePath();
  const opts = { headless: true };
  if (exe) opts.executablePath = exe;
  return chromium.launch(opts);
}

async function encodeInBrowser(page, rawBuf, width, quality, mime) {
  const dataUrl = "data:image/png;base64," + rawBuf.toString("base64");
  const res = await page.evaluate(async (args) => {
    const img = new Image();
    img.src = args.dataUrl;
    await img.decode();
    const scale = Math.min(1, args.width / img.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, args.mime, args.quality));
    const reader = new FileReader();
    const text = await new Promise((resolve) => { reader.onload = () => resolve(String(reader.result)); reader.readAsDataURL(blob); });
    return { b64: text.slice(text.indexOf(",") + 1), width: canvas.width, height: canvas.height };
  }, { dataUrl, width, quality, mime });
  return { buf: Buffer.from(res.b64, "base64"), width: res.width, height: res.height };
}

function widthLadder(a) { const top = targetWidth(a); return WIDTH_LADDER.filter((w) => w <= top).concat(top).filter((w, i, arr) => arr.indexOf(w) === i).sort((x, y) => y - x); }

async function compressWithBrowser(browser, rawBuf, a) {
  const mime = a.targetFormat === "png" ? "image/png" : "image/webp";
  const budget = budgetBytes(a);
  const page = await browser.newPage();
  let best = null;
  try {
    for (const width of widthLadder(a)) {
      for (const q of QUALITIES) {
        const enc = await encodeInBrowser(page, rawBuf, width, q, mime);
        if (!best || enc.buf.length < best.buf.length) best = enc;
        if (enc.buf.length <= budget) return { ...enc, withinBudget: true };
      }
    }
    return { ...best, withinBudget: false };
  } finally {
    await page.close();
  }
}

function pngDims(buf) { return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }; }

const PS_SCRIPT = [
  "Add-Type -AssemblyName System.Drawing",
  "$img = [System.Drawing.Image]::FromFile($env:LUNA_SRC)",
  "$w = [int]$env:LUNA_W",
  "$h = [int][Math]::Round($img.Height * $w / $img.Width)",
  "$bmp = New-Object System.Drawing.Bitmap($w, $h)",
  "$g = [System.Drawing.Graphics]::FromImage($bmp)",
  "$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic",
  "$g.DrawImage($img, 0, 0, $w, $h)",
  "$bmp.Save($env:LUNA_DST, [System.Drawing.Imaging.ImageFormat]::Png)",
  "$g.Dispose()",
  "$bmp.Dispose()",
  "$img.Dispose()",
].join("\n");

function fallbackOne(rawPath, outPath, width) {
  execFileSync("powershell", ["-NoProfile", "-Command", PS_SCRIPT], { encoding: "utf8", env: { ...process.env, LUNA_SRC: rawPath, LUNA_DST: outPath, LUNA_W: String(width) } });
}

function compressFallback(rawBuf, a, stageDir) {
  const rawPath = join(stageDir, "raw.png");
  const outPath = join(stageDir, "out.png");
  writeFileSync(rawPath, rawBuf);
  const budget = budgetBytes(a);
  let best = null;
  for (const width of widthLadder(a)) {
    fallbackOne(rawPath, outPath, width);
    const buf = readFileSync(outPath);
    const dims = pngDims(buf);
    if (!best || buf.length < best.buf.length) best = { buf, width: dims.width, height: dims.height };
    if (buf.length <= budget) return { ...best, withinBudget: true };
  }
  return { ...best, withinBudget: false };
}

function baseRow(cfg, a) {
  return {
    id: a.id,
    slug: a.slug,
    us: a.us || [],
    slot: a.slot || "",
    file: "",
    prompt: composePrompt(cfg, a),
    palette: a.palette || cfg.palette || [],
    targetFormat: a.targetFormat || "webp",
    budgetKB: a.budgetKB,
    bytes: 0,
    width: 0,
    height: 0,
    sha256: "",
    model: (cfg.model || "gpt-6-luna") + " low",
    generatedAt: new Date().toISOString(),
    approved: false,
    review: "pending-human-review",
    textCheck: "prompt forbids text and fake lettering; verify visually before approval",
    licence: a.licenceNote || "AI-generated via gpt-6-luna low; pending human review",
    status: "pending",
    error: "",
  };
}

function existingRow(a) {
  const exts = ["webp", "png"];
  for (const ext of exts) {
    const p = join(OUT_DIR, a.slug + "." + ext);
    if (existsSync(p)) {
      const buf = readFileSync(p);
      return { file: "assets/img-luna/" + a.slug + "." + ext, bytes: buf.length, sha256: sha256(buf), ext };
    }
  }
  return null;
}

async function processAsset(cfg, a, browser, force) {
  assertNotApproved([a]);
  const row = baseRow(cfg, a);
  const prior = existingRow(a);
  if (prior && !force) {
    const priorRow = loadExistingRows().find((r) => r.slug === a.slug);
    if (priorRow) return { ...priorRow, status: "skipped-existing" };
    row.file = prior.file;
    row.bytes = prior.bytes;
    row.sha256 = prior.sha256;
    row.status = "skipped-existing";
    return row;
  }
  const rawBuf = generateRaw(cfg, a);
  const stageDir = mkdtempSync(join(tmpdir(), "nt-atlas-luna-out-"));
  let enc = null;
  try {
    enc = browser ? await compressWithBrowser(browser, rawBuf, a) : compressFallback(rawBuf, a, stageDir);
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
  }
  const ext = a.targetFormat === "png" ? "png" : enc.buf.subarray(0, 4).toString("ascii") === "RIFF" ? "webp" : "png";
  row.bytes = enc.buf.length;
  row.width = enc.width;
  row.height = enc.height;
  row.sha256 = sha256(enc.buf);
  if (!enc.withinBudget) {
    row.status = "over-budget";
    row.error = "smallest ladder output " + enc.buf.length + " bytes exceeds budget " + budgetBytes(a) + " bytes; file not kept";
    return row;
  }
  row.file = "assets/img-luna/" + a.slug + "." + ext;
  row.targetFormat = ext;
  row.status = "generated-pending-review";
  writeFileSync(join(OUT_DIR, a.slug + "." + ext), enc.buf);
  return row;
}

function loadExistingRows() {
  if (!existsSync(MANIFEST_FILE)) return [];
  try { return JSON.parse(readFileSync(MANIFEST_FILE, "utf8")).assets || []; } catch (e) { return []; }
}

function loadManifestRowsStrict() {
  if (!existsSync(MANIFEST_FILE)) return [];
  try {
    return JSON.parse(readFileSync(MANIFEST_FILE, "utf8")).assets || [];
  } catch (e) {
    throw new Error(APPROVED_GUARD + ": cannot verify approved rows, manifest unparseable at " + MANIFEST_FILE + ": " + String(e && e.message || e).slice(0, 200));
  }
}

function assertNotApproved(list) {
  const approved = new Map(loadManifestRowsStrict().filter((r) => r && r.approved === true).map((r) => [r.slug, r]));
  for (const a of list) {
    if (approved.has(a.slug)) throw new Error(APPROVED_GUARD + ": refusing to overwrite/regenerate approved asset " + a.slug + " (manifest approved:true at " + MANIFEST_FILE + ")");
  }
}
function sheetImg(a, prior, thumb) { if (thumb) return `<img width="160" height="160" style="width:160px;height:160px;object-fit:contain" alt="${escHtml(a.slug)} thumbnail" src="data:${thumb.mime};base64,${thumb.buf.toString("base64")}">`; if (prior) return `<img width="160" height="160" style="width:160px;height:160px;object-fit:contain" alt="${escHtml(a.slug)} thumbnail" src="data:image/${prior.ext};base64,${readFileSync(join(OUT_DIR, a.slug + "." + prior.ext)).toString("base64")}">`; return '<div class="missing">no image file generated yet</div>'; }
function sheetCheck(slug, k, label) { return `<label><input type="checkbox" id="${escHtml(slug)}-${k}" name="${escHtml(slug)}-${k}"> ${label}</label>`; }
function sheetChecks(slug) { return sheetCheck(slug, "approve", "Approve") + sheetCheck(slug, "reject", "Reject") + sheetCheck(slug, "regenerate", "Regenerate"); }
function sheetFields(a, row, prior, bytes, hash, state, dims) { const r = row || {}, p = prior || {}, fields = [["slug", a.slug], ["slot", r.slot || a.slot || ""], ["id", a.id], ["file", r.file || p.file || "n/a"], ["bytes", bytes], ["dimensions", dims], ["sha256 (first 12)", hash], ["approve-state", `${state} · ${r.review || "pending-human-review"}`], ["budgetKB", a.budgetKB]]; return fields.map(([k, v]) => `<div><dt>${escHtml(k)}</dt><dd>${escHtml(v)}</dd></div>`).join(""); }
function sheetCard(a, row, thumb) {
  const prior = existingRow(a), r = row || {}, p = prior || {}, bytes = r.bytes || p.bytes || 0, hashRaw = r.sha256 || p.sha256 || "";
  const hash = hashRaw.slice(0, 12) || "n/a", state = r.approved === true ? "approved:true" : "approved:false", dims = r.width ? `${r.width}×${r.height}` : "n/a";
  const dl = sheetFields(a, row, prior, bytes, hash, state, dims);
  return `<article class="card"><h2>${escHtml(a.slug)}</h2>${sheetImg(a, prior, thumb)}<dl>${dl}</dl><div class="checks">${sheetChecks(a.slug)}</div><label class="notes">Review notes<textarea id="${escHtml(a.slug)}-notes" name="${escHtml(a.slug)}-notes" rows="3" placeholder="Notes incl. theological accuracy / reverence, baked-in text or fake lettering, faces, palette…"></textarea></label></article>`;
}
const writeContactSheet = async (list) => {
  const rows = new Map(loadExistingRows().map((r) => [r.slug, r]));
  const thumbs = new Map();
  let browser = null;
  try { const chromium = await loadChromium(); if (chromium) browser = await launchBrowser(chromium); } catch (e) { console.log("contact-sheet: browser thumbnail unavailable, embedding originals capped at 160px: " + String(e && e.message).slice(0, 120)); }
  try {
    if (browser) {
      const page = await browser.newPage();
      try { for (const a of list) { const p = existingRow(a); if (!p) continue; try { const enc = await encodeInBrowser(page, readFileSync(join(OUT_DIR, a.slug + "." + p.ext)), 160, 0.72, "image/webp"); thumbs.set(a.slug, { mime: "image/webp", buf: enc.buf }); } catch { /* fallback: original embedded capped by CSS */ } } } finally { await page.close(); }
    }
  } finally { if (browser) await browser.close(); }
  const cards = list.map((a) => sheetCard(a, rows.get(a.slug), thumbs.get(a.slug))).join("\n");
  const approved = list.filter((a) => rows.get(a.slug)?.approved === true).length;
  const css = "body{font-family:system-ui,sans-serif;background:#f5f5f7;color:#161617;margin:24px}header{max-width:1100px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px;max-width:1300px}.card{background:#fff;border:1px solid #d8d8de;border-radius:12px;padding:14px}.card h2{font-size:15px;word-break:break-word}.card img{background:#ececef;border-radius:8px;display:block}.missing{width:160px;height:160px;display:grid;place-items:center;background:#ececef;color:#5c5c62;border-radius:8px}dl{font-size:12px}dl div{display:grid;grid-template-columns:105px 1fr;gap:8px;margin:3px 0}dt{color:#5c5c62}dd{margin:0;word-break:break-word}.checks{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0}.checks label{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:10px 12px;box-sizing:border-box;cursor:pointer}.notes{display:block;font-size:12px}.notes textarea{width:100%;box-sizing:border-box;margin-top:4px}";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Luna contact sheet — US-180 human review</title><style>${css}</style></head><body><header><h1>Luna contact sheet (US-180)</h1><p>${list.length} assets · ${approved} approved · ${list.length - approved} not yet approved · generated ${escHtml(new Date().toISOString())} · self-contained, no network requests.</p><ol><li>Review every thumbnail visually: reject any image with baked-in text or fake lettering, literal faces for God/Jesus, a white-box border, or anything theologically inaccurate or irreverent.</li><li>Tick <strong>Approve</strong>, <strong>Reject</strong>, or <strong>Regenerate</strong> per asset and write review notes (including a theological-accuracy note).</li><li>This sheet is paper-only — it writes nothing back. After human review, manually flip <code>approved</code> to <code>true</code> (and update <code>review</code>) in <code>assets/img-luna/manifest.json</code> for approved slugs only. Never flip rejected or regenerate slugs; regenerate those with <code>node tools/gen-luna-assets.mjs --only &lt;slug&gt;</code> (the approved guard refuses to overwrite approved assets).</li></ol></header><main class="grid">${cards}</main></body></html>\n`;
  mkdirSync(dirname(CONTACT_SHEET_FILE), { recursive: true }); writeFileSync(CONTACT_SHEET_FILE, html, "utf8"); console.log("contact-sheet: " + CONTACT_SHEET_FILE.replace(ROOT, ".") + " assets=" + list.length + " bytes=" + Buffer.byteLength(html)); return CONTACT_SHEET_FILE;
};
function hexRgb(h) { const m = String(h).trim().match(/^#?([0-9a-f]{6})$/i); if (!m) throw new Error("luna-prompts.json: bad palette colour " + h); return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); }
const decodeStyle = async (page, buf, ext, palette, tol) => { // same browser Image->canvas path as encodeInBrowser; histogram+distance counted in-page
  return page.evaluate(async (args) => {
    const img = new Image(); img.src = args.dataUrl; await img.decode();
    const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data; let total = 0, off = 0; const hist = new Map();
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; total++; const r = d[i], g = d[i + 1], b = d[i + 2]; let md = Infinity;
      for (const p of args.palette) { const dd = (r - p[0]) ** 2 + (g - p[1]) ** 2 + (b - p[2]) ** 2; if (dd < md) md = dd; }
      if (Math.sqrt(md) > args.tol) off++; const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4); hist.set(k, (hist.get(k) || 0) + 1); }
    const top = [...hist.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, v]) => { const hx = (n) => (((k >> n) & 15) * 16 + 8).toString(16).padStart(2, "0"); return "#" + hx(8) + hx(4) + hx(0) + ":" + (100 * v / total).toFixed(1) + "%"; });
    return { width: c.width, height: c.height, total, offPct: total ? 100 * off / total : 100, top };
  }, { dataUrl: "data:image/" + ext + ";base64," + buf.toString("base64"), palette, tol });
};
function styleManifestProblems(prior, row) { if (!prior) return ["missing-file bytes=0"]; if (!row) return ["manifest-missing-row bytes=" + prior.bytes + " sha256=" + prior.sha256.slice(0, 12)]; const probs = [];
  if (row.bytes !== prior.bytes) probs.push("manifest-bytes-mismatch row=" + row.bytes + " actual=" + prior.bytes); if (row.sha256 !== prior.sha256) probs.push("manifest-hash-mismatch row=" + String(row.sha256).slice(0, 12) + " actual=" + prior.sha256.slice(0, 12)); return probs; }
function styleSummary(prior, row, st, probs) { const manifest = !prior ? "n/a" : row ? (probs.some((p) => p.includes("manifest-")) ? "MISMATCH" : "OK") : "MISSING-ROW";
  return "bytes=" + (prior ? prior.bytes : 0) + " manifest=" + manifest + " off=" + (st ? st.offPct.toFixed(2) + "%" : "n/a") + " top=" + (st ? st.top.join(" ") : "n/a"); }
function stylePalette(cfg, a) { return (a.palette || cfg.palette || []).map(hexRgb); }
const checkStyleAsset = async (page, cfg, a, rows) => {
  const prior = existingRow(a), row = rows.get(a.slug);
  const probs = styleManifestProblems(prior, row);
  let st = null;
  if (prior && !page) probs.push("no-browser-decoder");
  else if (prior) { try { st = await decodeStyle(page, readFileSync(join(OUT_DIR, a.slug + "." + prior.ext)), prior.ext, stylePalette(cfg, a), STYLE_TOLERANCE); } catch (e) { probs.push("decode-error " + String(e && e.message || e).slice(0, 120)); } }
  if (st && st.offPct > STYLE_MAX_OFF_PCT) probs.push("off-palette " + st.offPct.toFixed(2) + "% > " + STYLE_MAX_OFF_PCT + "% tol=" + STYLE_TOLERANCE);
  const sum = styleSummary(prior, row, st, probs);
  return { pass: !probs.length, line: (probs.length ? "FAIL " : "PASS ") + a.slug + " " + sum + (probs.length ? " :: " + probs.join("; ") : "") };
};
const checkStyle = async (cfg, list) => {
  const rows = new Map(loadExistingRows().map((r) => [r.slug, r]));
  console.log("style-check (US-179): tolerance=" + STYLE_TOLERANCE + " maxOff=" + STYLE_MAX_OFF_PCT + "% palette=" + (cfg.palette || []).join(",") + " assets=" + list.length + " alpha<128 excluded; retune via LUNA_STYLE_TOLERANCE/LUNA_STYLE_MAX_OFF_PCT");
  let browser = null, page = null;
  try { const chromium = await loadChromium(); if (chromium) { browser = await launchBrowser(chromium); page = await browser.newPage(); } } catch (e) { console.log("style-check: browser launch failed: " + String(e && e.message).slice(0, 160)); }
  const results = [];
  try { for (const a of list) { const r = await checkStyleAsset(page, cfg, a, rows); results.push(r); console.log(r.line); } } finally { if (page) await page.close(); if (browser) await browser.close(); }
  const fails = results.filter((r) => !r.pass);
  console.log("style-check summary: " + (results.length - fails.length) + " PASS, " + fails.length + " FAIL of " + results.length + " (tol=" + STYLE_TOLERANCE + ", maxOff=" + STYLE_MAX_OFF_PCT + "%)" + (fails.length ? " FAIL slugs: " + list.filter((a, i) => !results[i].pass).map((a) => a.slug).join(",") : ""));
  if (fails.length) process.exitCode = 1;
};
function writeManifest(cfg, rows) {
  const prior = loadExistingRows().filter((r) => !rows.some((n) => n.slug === r.slug));
  const merged = [...prior, ...rows].sort((x, y) => x.slug.localeCompare(y.slug));
  const totalBytes = merged.filter((r) => r.file).reduce((s, r) => s + r.bytes, 0);
  const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    model: (cfg.model || "gpt-6-luna") + " low",
    source: "tools/luna-prompts.json via tools/gen-luna-assets.mjs",
    note: "US-182 provenance registry. approved:false until human review (US-180). Not wired into views.",
    totalBytes,
    totalKB: Math.round(totalBytes / 102.4) / 10,
    assets: merged,
  };
  mkdirSync(OUT_DIR, { recursive: true }); writeFileSync(MANIFEST_FILE, JSON.stringify(manifest, null, 2) + "\n", "utf8"); return manifest;
}

function selectAssets(cfg, opts) {
  let list = cfg.assets;
  if (opts.only.length) list = list.filter((a) => opts.only.includes(a.slug) || opts.only.includes(a.id));
  if (opts.limit > 0) list = list.slice(0, opts.limit); return list;
}

function printSelection(cfg, list) {
  console.log("Luna batch " + cfg.batch + " model=" + cfg.model + " effort=" + cfg.reasoningEffort + " assets=" + list.length);
  for (const a of list) console.log("  " + a.id + " " + a.slug + " us=" + (a.us || []).join(",") + " budgetKB=" + a.budgetKB + " maxWidth=" + targetWidth(a) + " format=" + (a.targetFormat || "webp"));
  console.log("  batch budget total = " + list.reduce((s, a) => s + a.budgetKB, 0) + " KB (headroom note: verify BUDGET_KB 3750 minus measured ~3635 = ~115 KB)");
}

function parseOnlyArg(value) { return String(value || "").split(",").map((s) => s.trim()).filter(Boolean); }

function applyArg(opts, argv, i) {
  if (argv[i] === "--dry-run") opts.dryRun = true;
  else if (argv[i] === "--contact-sheet") opts.contactSheet = true;
  else if (argv[i] === "--check-style") opts.checkStyle = true;
  else if (argv[i] === "--force") opts.force = true;
  else if (argv[i] === "--limit") opts.limit = parseInt(argv[i + 1] || "0", 10) || 0;
  else if (argv[i] === "--only") opts.only = parseOnlyArg(argv[i + 1]);
}

function parseArgs(argv) {
  const opts = { dryRun: false, contactSheet: false, checkStyle: false, force: false, limit: 0, only: [] };
  for (let i = 0; i < argv.length; i++) applyArg(opts, argv, i);
  return opts;
}

async function processBatch(cfg, list, browser, force) {
  const rows = [];
  for (const a of list) {
    try {
      const row = await processAsset(cfg, a, browser, force);
      rows.push(row);
      console.log("  " + row.status + " " + a.slug + " bytes=" + row.bytes + " " + row.width + "x" + row.height + (row.error ? " error=" + row.error : ""));
    } catch (e) {
      if (String(e && e.message || e).includes(APPROVED_GUARD)) throw e;
      const row = baseRow(cfg, a); row.status = "failed"; row.error = String(e && e.message || e).slice(0, 500); rows.push(row);
      console.log("  failed " + a.slug + ": " + row.error);
    }
  }
  return rows;
}

const main = async () => {
  const opts = parseArgs(process.argv.slice(2));
  const cfg = loadPrompts();
  const list = selectAssets(cfg, opts);
  printSelection(cfg, list);
  if (opts.contactSheet) { await writeContactSheet(list); return; }
  if (opts.checkStyle) { await checkStyle(cfg, list); return; } // read-only: approve guard (overwrite protection) intentionally not applied
  assertNotApproved(list);
  if (opts.dryRun) { console.log("dry-run: no generation, no files written"); return; }
  mkdirSync(OUT_DIR, { recursive: true });
  const chromium = await loadChromium();
  const browser = chromium ? await launchBrowser(chromium) : null;
  console.log("compressor: " + (browser ? "playwright-core + Chrome canvas WebP" : "PowerShell System.Drawing PNG fallback"));
  let rows;
  try {
    rows = await processBatch(cfg, list, browser, opts.force);
  } finally {
    if (browser) await browser.close();
  }
  const manifest = writeManifest(cfg, rows);
  const ok = rows.filter((r) => r.file).reduce((s, r) => s + r.bytes, 0);
  console.log("manifest: " + MANIFEST_FILE.replace(ROOT, ".") + " assets=" + manifest.assets.length + " runBytes=" + ok + " totalKB(incl prior rows)=" + manifest.totalKB);
};

await main();
