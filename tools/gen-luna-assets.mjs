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
//   node tools/gen-luna-assets.mjs [--only slug,id] [--limit N] [--force]
// Per-asset failures are recorded in the manifest, never fatal.
// APPROVE-BEFORE-WRITE GUARD: any selected slug whose manifest row is
// approved:true is a hard fail naming the slug (dry-run and run mode);
// nothing is generated, overwritten, or rewritten for it. Prompts are
// likewise validated upfront (dry-run and run): maxWidth/width > 800 or
// budgetKB > 60 (cfg.caps may only tighten these) hard-fails naming the slug.
// Env overrides for isolated probes: LUNA_PROMPTS_FILE, LUNA_OUT_DIR,
// LUNA_MANIFEST_FILE (defaults: tools/luna-prompts.json, assets/img-luna/).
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
const HARD_CAP_BYTES = 60 * 1024; // parent spec: every output <= 60KB and <= 800px wide
const MAX_WIDTH = 800;
const MAX_BUDGET_KB = 60;
const APPROVED_GUARD = "APPROVED_GUARD";
const WIDTH_LADDER = [800, 640, 480, 320, 240];
const QUALITIES = [0.82, 0.66, 0.52, 0.4, 0.3];
const CODEX_TIMEOUT_MS = 480000;

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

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

function budgetBytes(a) {
  return Math.min(HARD_CAP_BYTES, Math.round(a.budgetKB * 1024));
}

function targetWidth(a) {
  return Math.min(MAX_WIDTH, a.maxWidth || MAX_WIDTH);
}

function composePrompt(cfg, a) {
  return cfg.styleTemplate + " Subject: " + a.prompt + ".";
}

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

function codexHome() {
  return process.env.CODEX_HOME || join(process.env.USERPROFILE || "", ".codex");
}

function sessionIdFrom(text) {
  const m = String(text).match(/session id:\s*([0-9a-f-]{36})/i);
  return m ? m[1] : "";
}

function newestImageIn(dir, sinceMs) {
  if (!dir || !existsSync(dir)) return null;
  let best = null;
  for (const name of readdirSync(dir)) {
    if (!/\.(png|webp|jpg|jpeg)$/i.test(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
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
  for (const sub of readdirSync(root)) {
    const hit = newestImageIn(join(root, sub), since);
    if (hit && (!best || hit.mtimeMs > best.mtimeMs)) best = hit;
  }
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

function widthLadder(a) {
  const top = targetWidth(a);
  return WIDTH_LADDER.filter((w) => w <= top).concat(top).filter((w, i, arr) => arr.indexOf(w) === i).sort((x, y) => y - x);
}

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

function pngDims(buf) {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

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
  try {
    return JSON.parse(readFileSync(MANIFEST_FILE, "utf8")).assets || [];
  } catch (e) {
    return [];
  }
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
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(MANIFEST_FILE, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  return manifest;
}

function selectAssets(cfg, opts) {
  let list = cfg.assets;
  if (opts.only.length) list = list.filter((a) => opts.only.includes(a.slug) || opts.only.includes(a.id));
  if (opts.limit > 0) list = list.slice(0, opts.limit);
  return list;
}

function printSelection(cfg, list) {
  console.log("Luna batch " + cfg.batch + " model=" + cfg.model + " effort=" + cfg.reasoningEffort + " assets=" + list.length);
  for (const a of list) console.log("  " + a.id + " " + a.slug + " us=" + (a.us || []).join(",") + " budgetKB=" + a.budgetKB + " maxWidth=" + targetWidth(a) + " format=" + (a.targetFormat || "webp"));
  const budgeted = list.reduce((s, a) => s + a.budgetKB, 0);
  console.log("  batch budget total = " + budgeted + " KB (headroom note: verify BUDGET_KB 3750 minus measured ~3635 = ~115 KB)");
}

function parseOnlyArg(value) {
  return String(value || "").split(",").map((s) => s.trim()).filter(Boolean);
}

function applyArg(opts, argv, i) {
  if (argv[i] === "--dry-run") opts.dryRun = true;
  else if (argv[i] === "--force") opts.force = true;
  else if (argv[i] === "--limit") opts.limit = parseInt(argv[i + 1] || "0", 10) || 0;
  else if (argv[i] === "--only") opts.only = parseOnlyArg(argv[i + 1]);
}

function parseArgs(argv) {
  const opts = { dryRun: false, force: false, limit: 0, only: [] };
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
      const row = baseRow(cfg, a);
      row.status = "failed";
      row.error = String(e && e.message || e).slice(0, 500);
      rows.push(row);
      console.log("  failed " + a.slug + ": " + row.error);
    }
  }
  return rows;
}

const main = async () => {
  const opts = parseArgs(process.argv.slice(2));
  const cfg = loadPrompts();
  const list = selectAssets(cfg, opts);
  assertNotApproved(list);
  printSelection(cfg, list);
  if (opts.dryRun) {
    console.log("dry-run: no generation, no files written");
    return;
  }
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
