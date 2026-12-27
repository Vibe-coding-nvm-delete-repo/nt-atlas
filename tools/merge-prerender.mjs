// Publish merge for NT Atlas prerender output (US-135 slice). Run:
//   node tools/merge-prerender.mjs --out <target-root> [--src <dir>] [--apply] [--force-root] [--force-partial]
// Copies the prerender build (287 book/chapter pages plus og.svg/og.png assets) into a target
// site root and merges its sitemap.xml additions into the target sitemap (existing entries kept,
// new <loc> entries appended). Dry-run by default: lists every planned action and writes nothing.
// --out is required and explicit (point a trial merge at a TEMP dir). Writing into the repo root
// itself additionally needs --force-root. App files are never overwritten: source entries under
// assets/, api/, tools/, docs/, dist/, prerender/ or named like index.html, sw.js, etc. are
// reported as collision-protected and skipped, and the run exits non-zero when any exist.
// Protected matching is case-insensitive (Windows-safe). With --apply, collisions are reported
// before any write and nothing is written (fail-fast) unless --force-partial labels a partial apply.
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname, resolve, relative, isAbsolute, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PROTECTED_DIRS = new Set(["assets", "api", "tools", "docs", "dist", "prerender", ".git"]);
const PROTECTED_FILES = new Set(["index.html", "404.html", "sw.js", "manifest.webmanifest", "robots.txt", "package.json", "package-lock.json", "README.md", "CONTRIBUTING.md", "LICENSE", "NOTICE", "EPIC.md", ".gitignore"]);

function toPosix(p) { return p.split(sep).join("/"); }
function nextValue(argv, i, name) {
  if (i + 1 >= argv.length) throw new Error(name + " needs a value");
  return argv[i + 1];
}
function parseArgs(argv) {
  const opts = { outDir: null, srcDir: null, apply: false, forceRoot: false, forcePartial: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--out") { opts.outDir = nextValue(argv, i, "--out"); i++; }
    else if (arg.startsWith("--out=")) opts.outDir = arg.slice(6);
    else if (arg === "--src") { opts.srcDir = nextValue(argv, i, "--src"); i++; }
    else if (arg.startsWith("--src=")) opts.srcDir = arg.slice(6);
    else if (arg === "--apply") opts.apply = true;
    else if (arg === "--force-root") opts.forceRoot = true;
    else if (arg === "--force-partial") opts.forcePartial = true;
    else throw new Error("unknown argument: " + arg);
  }
  return opts;
}
function isProtected(rel) {
  const lower = rel.toLowerCase();
  return PROTECTED_DIRS.has(lower.split("/")[0]) || PROTECTED_FILES.has(lower);
}
function samePath(a, b) {
  const x = process.platform === "win32" ? a.toLowerCase() : a;
  const y = process.platform === "win32" ? b.toLowerCase() : b;
  return x === y;
}
function isInside(child, parent) {
  const rel = relative(parent, child);
  return !!rel && rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel);
}
function compareRel(a, b) {
  if (a.rel < b.rel) return -1;
  if (a.rel > b.rel) return 1;
  return 0;
}
function walkFiles(dir, base, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(abs, base, out);
    else if (entry.isFile() || entry.isSymbolicLink()) out.push({ abs: abs, rel: toPosix(relative(base, abs)), symlink: entry.isSymbolicLink() });
  }
  return out;
}
function locOf(block) {
  const m = block.match(/<loc>([^<]+)<\/loc>/);
  return m ? m[1] : "";
}
function entryBlocks(xml) {
  const found = xml.match(/<url>[\s\S]*?<\/url>/g);
  return found || [];
}
function srcLocs(xml) {
  return entryBlocks(xml).map(locOf).filter(Boolean);
}
function sitemapHead(headSrc) {
  const urlIdx = headSrc.indexOf("<url>");
  if (urlIdx !== -1) return headSrc.slice(0, urlIdx);
  const closeIdx = headSrc.indexOf("</urlset>");
  if (closeIdx !== -1) return headSrc.slice(0, closeIdx);
  const trimmed = headSrc.trimEnd();
  if (trimmed.endsWith("/>")) return trimmed.slice(0, -2) + ">\n";
  return headSrc;
}
function buildSitemap(destXml, srcXml) {
  const blocks = [], seen = new Set();
  for (const block of destXml ? entryBlocks(destXml) : []) { blocks.push(block); seen.add(locOf(block)); }
  let added = 0;
  for (const loc of srcLocs(srcXml)) {
    if (!seen.has(loc)) { blocks.push("  <url><loc>" + loc + "</loc></url>"); seen.add(loc); added++; }
  }
  let head = sitemapHead(destXml || srcXml);
  if (head && !head.endsWith("\n")) head += "\n";
  return { xml: head + (blocks.length ? blocks.join("\n") + "\n" : "") + "</urlset>\n", added: added };
}
function sitemapAction(srcDir, outDir) {
  const destAbs = join(outDir, "sitemap.xml");
  const srcXml = readFileSync(join(srcDir, "sitemap.xml"), "utf8");
  const destXml = existsSync(destAbs) ? readFileSync(destAbs, "utf8") : null;
  const merged = buildSitemap(destXml, srcXml);
  if (merged.added === 0) return { action: "unchanged", rel: "sitemap.xml", added: 0 };
  return { action: destXml ? "merge-sitemap" : "copy", rel: "sitemap.xml", destAbs: destAbs, xml: merged.xml, added: merged.added };
}
function sameBytes(a, b) { return readFileSync(a).equals(readFileSync(b)); }
function fileAction(entry, outDir) {
  if (entry.symlink) return { action: "skip-symlink", rel: entry.rel };
  if (isProtected(entry.rel)) return { action: "collision-protected", rel: entry.rel };
  const destAbs = join(outDir, entry.rel);
  if (!existsSync(destAbs)) return { action: "copy", rel: entry.rel, abs: entry.abs, destAbs: destAbs };
  if (sameBytes(entry.abs, destAbs)) return { action: "unchanged", rel: entry.rel };
  return { action: "overwrite", rel: entry.rel, abs: entry.abs, destAbs: destAbs };
}
function planActions(srcDir, outDir) {
  const entries = walkFiles(srcDir, srcDir, []).sort(compareRel);
  const actions = [];
  for (const entry of entries) {
    if (entry.rel === "sitemap.xml") actions.push(sitemapAction(srcDir, outDir));
    else actions.push(fileAction(entry, outDir));
  }
  return actions;
}
function emptyCounts() {
  return { copy: 0, overwrite: 0, unchanged: 0, mergeSitemap: 0, sitemapAdded: 0, collisions: 0, skipped: 0, total: 0 };
}
function sitemapAddedOf(a) {
  if (a.rel !== "sitemap.xml") return 0;
  return a.added || 0;
}
function summarize(actions) {
  const counts = emptyCounts();
  for (const a of actions) {
    counts.total++;
    counts.sitemapAdded += sitemapAddedOf(a);
    if (a.action === "copy") counts.copy++;
    else if (a.action === "overwrite") counts.overwrite++;
    else if (a.action === "unchanged") counts.unchanged++;
    else if (a.action === "collision-protected") counts.collisions++;
    else if (a.action === "merge-sitemap") counts.mergeSitemap++;
    else counts.skipped++;
  }
  return counts;
}
function actionLine(a) {
  if (a.action === "merge-sitemap") return "merge-sitemap " + a.rel + " (+" + a.added + " urls)";
  if (a.action === "collision-protected") return "collision-protected " + a.rel + " (app file, never overwritten)";
  if (a.action === "copy" && a.rel === "sitemap.xml") return "copy " + a.rel + " (+" + a.added + " urls)";
  return a.action + " " + a.rel;
}
function applyActions(actions, outDir) {
  let written = 0;
  for (const a of actions) {
    if (a.action === "merge-sitemap" || (a.action === "copy" && a.rel === "sitemap.xml")) { mkdirSync(dirname(a.destAbs), { recursive: true }); writeFileSync(a.destAbs, a.xml, "utf8"); written++; }
    else if (a.action === "copy" || a.action === "overwrite") { mkdirSync(dirname(a.destAbs), { recursive: true }); copyFileSync(a.abs, a.destAbs); written++; }
  }
  return written;
}
function validateTargets(opts, srcDir, outDir) {
  if (!opts.outDir) return "--out <dir> is required (explicit target root; use a TEMP dir for a trial merge)";
  if (!existsSync(srcDir) || !statSync(srcDir).isDirectory()) return "src dir not found: " + srcDir;
  if (samePath(srcDir, outDir)) return "--out must differ from --src (nothing to merge)";
  if (isInside(outDir, srcDir)) return "--out must not be inside --src";
  if (samePath(outDir, ROOT) && !opts.forceRoot) return "--out is the repo root; pass --force-root only for a real publish merge";
  const sm = join(srcDir, "sitemap.xml");
  if (!existsSync(sm)) return "src sitemap.xml missing: " + sm;
  if (!srcLocs(readFileSync(sm, "utf8")).length) return "src sitemap.xml has no <loc> entries: " + sm;
  return null;
}
function isCollisionBlocked(opts, counts) {
  return counts.collisions > 0 && opts.apply && !opts.forcePartial;
}
function printUsage() {
  console.log("Usage: node tools/merge-prerender.mjs --out <target-root> [--src <dir>] [--apply] [--force-root] [--force-partial]");
  console.log("Dry-run by default: lists copy/overwrite/unchanged/sitemap-merge/collision actions and writes nothing; --apply writes. --src defaults to prerender/.");
  console.log("App files (index.html, assets/, sw.js, ...) are never overwritten; collisions are reported before any write, exit non-zero, and --apply writes nothing unless --force-partial is passed (labelled partial apply). Repo-root --out needs --force-root.");
}
function finishMain(opts, counts, actions, outDir, blocked) {
  if (counts.collisions > 0) console.log("merge-prerender: COLLISION REPORT: " + counts.collisions + " protected app file(s) in src were NOT copied (see collision-protected lines above)");
  if (blocked) console.log("merge-prerender: FAIL-FAST: collisions present, nothing written (re-run with --force-partial --apply to write non-protected files as a labelled partial apply)");
  else if (opts.apply && counts.collisions > 0) console.log("merge-prerender: force-partial: labelled partial apply, writing non-protected files despite " + counts.collisions + " collision(s)");
  if (opts.apply && !blocked) console.log("merge-prerender: applied, wrote " + applyActions(actions, outDir) + " file(s) to " + outDir);
  else if (!opts.apply) console.log("merge-prerender: dry-run, nothing written (re-run with --apply to write)");
  if (counts.collisions > 0) process.exitCode = 1;
}
function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) { printUsage(); return; }
  const srcDir = resolve(opts.srcDir || join(ROOT, "prerender"));
  const outDir = resolve(opts.outDir || "");
  const err = validateTargets(opts, srcDir, outDir);
  if (err) { console.error("merge-prerender FAIL: " + err); process.exitCode = 1; return; }
  const actions = planActions(srcDir, outDir);
  const counts = summarize(actions);
  console.log("merge-prerender: src=" + srcDir + " out=" + outDir + " mode=" + (opts.apply ? "apply" : "dry-run"));
  for (const a of actions) console.log("  " + actionLine(a));
  console.log("merge-prerender: " + counts.copy + " copy, " + counts.overwrite + " overwrite, " + counts.unchanged + " unchanged, " + counts.mergeSitemap + " sitemap-merge (+" + counts.sitemapAdded + " urls), " + counts.collisions + " collisions, " + counts.skipped + " skipped, " + counts.total + " total");
  const blocked = isCollisionBlocked(opts, counts);
  finishMain(opts, counts, actions, outDir, blocked);
}
try {
  main();
} catch (error) {
  console.error("merge-prerender FAIL: " + error.message);
  process.exit(1);
}
