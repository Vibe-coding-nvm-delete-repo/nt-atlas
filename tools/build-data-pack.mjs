// US-246 (data-pack slice): build a versioned, reproducible data pack from
// the shipped app data. Regenerate: node tools/build-data-pack.mjs [--out PATH] [--date=YYYY-MM-DD]
// Default output: dist/nt-data-pack.json (parent-owned; see gitignore note
// printed by this tool). Pure Node, no dependencies, no network.
//
// Payload scope (honest): the pack embeds the BSB text as a USFM 3.x
// subset (\\id / \\c / \\s5 section headings / \\v lines - no paragraphs or
// note markers; headings come from the per-book headings already shipped in
// assets/nt-data.js, anchored on their first verse), the merged verse
// notes, the OT-quotes rows and the cross-references, all under their
// shipped passage keys. Alongside the JSON pack this tool also writes, into
// the same output directory: nt-atlas.usfm (the same USFM text as a
// standalone file), LICENCE.txt (a verbatim copy of the repo LICENSE),
// CITATION.txt (the recommended dataset citation), checksums.sha256 and a
// portable ZIP beside --out (US-169 remainder; <out>.zip, store method, DOS
// timestamps from --date) holding the USFM, pack JSON, LICENCE, CITATION,
// checksums and a manifest.json with ready/not-ready status per item.
// The sidecar checksums.sha256 pins every source file (LICENSE and
// NOTICE included) plus the JSON pack and sidecars by repo path; the
// ZIP-internal copy lists only bundled entries by ZIP entry name
// (portable after unzip; itself/manifest/"payload/usfm" excluded). Every file listed in NTApp.DATA_PACK
// (assets/bibliography.js) plus assets/meta.js, LICENSE and NOTICE is pinned
// by a sha256 checksum in the manifest, but the remaining DATA_PACK groups
// (translation pilot, glossary/lexicon, lectionary, bibliography records and
// the ot-quote UI module) are checksum-pinned only, not embedded.
//
// Determinism: object keys are sorted recursively, books/chapters/verses are
// emitted in canonical order, and no timestamp is written into the pack, so
// identical inputs produce byte-identical pack output. CITATION.txt alone
// carries an emitted date ("--date=YYYY-MM-DD", default today UTC; invalid
// values fall back to today), so pin --date for a byte-identical CITATION.txt.
// ZIP DOS timestamps derive from that same date (midnight UTC); store method (no deflate) keeps bytes independent of zlib version.
// Self-gate: exits non-zero without
// writing the pack if the verse count is not 7,941 or any checksum is bad.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXPECTED_VERSES = 7941;
// Mirrors NTApp.DATA_PACK in assets/bibliography.js, used only if that file
// cannot be loaded. Keep the two in sync when DATA_PACK changes.
const FALLBACK_PACK = {
  name: "NT Atlas data pack",
  version: "1",
  includes: [
    { group: "text", files: ["assets/nt-data.js"], licence: "Berean Standard Bible text; free to copy/share as bundled [BSB-2020]." },
    { group: "verse-notes", files: ["assets/verse-notes-gospels.js", "assets/verse-notes-acts.js", "assets/verse-notes-paul.js", "assets/verse-notes-paul2.js", "assets/verse-notes-hebrews.js", "assets/verse-notes-revelation.js"], licence: "NT Atlas original wording, informed by named commentaries [COM-TRAD, NTA-2026]." },
    { group: "ot-quotes-and-cross-refs", files: ["assets/ot-quotes.js", "assets/ot-quote.js", "assets/cross-refs.js"], licence: "NT Atlas original notes keyed by passage [NTA-2026]." },
    { group: "translation-pilot", files: ["assets/translations-compare.js"], licence: "King James Version pilot verses only; public domain [KJV-1611]." },
    { group: "glossary-and-lexicon", files: ["assets/glossary-terms.js", "assets/lexicon.js", "assets/greek-occurrences.js"], licence: "Own wording; Strong's G-numbers used as reference keys only [STR-1890]." },
    { group: "lectionary", files: ["assets/lectionary.js"], licence: "Pattern credit: Revised Common Lectionary pattern, NT readings only; no RCL text reproduced [LEC-RCL]." },
    { group: "bibliography", files: ["assets/bibliography.js"], licence: "Structured records in this file; per-book notes above are original [COM-TRAD]." }
  ]
};

function sha256Hex(data) {
  return createHash("sha256").update(data).digest("hex");
}

function sortDeep(value) {
  if (Array.isArray(value)) return value.map(sortDeep);
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = sortDeep(value[key]);
    return out;
  }
  return value;
}

function relToRoot(absPath) {
  return relative(ROOT, absPath).split(sep).join("/");
}

function objectCount(obj) {
  return obj ? Object.keys(obj).length : 0;
}

function makeSandbox() {
  const sandbox = { console };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.document = {
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: () => null,
    addEventListener: () => {},
    createElement: () => ({})
  };
  vm.createContext(sandbox);
  return sandbox;
}

function runFile(sandbox, relPath) {
  vm.runInContext(readFileSync(join(ROOT, relPath), "utf8"), sandbox, { filename: relPath });
}

function shortError(err) {
  return String(err && err.message).split("\n")[0].slice(0, 200);
}

function loadRequired(sandbox, relPath) {
  try {
    runFile(sandbox, relPath);
  } catch (err) {
    throw new Error("failed to load " + relPath + ": " + shortError(err));
  }
}

function loadOptional(sandbox, relPath, warnings) {
  try {
    runFile(sandbox, relPath);
  } catch (err) {
    warnings.push(relPath + ": " + shortError(err));
  }
}

function packIncludes(app) {
  if (app && app.DATA_PACK && Array.isArray(app.DATA_PACK.includes)) return app.DATA_PACK.includes;
  return FALLBACK_PACK.includes;
}

function groupFiles(includes, group) {
  for (const entry of includes) {
    if (entry.group === group) return entry.files;
  }
  return [];
}

function generatedFromOf(includes) {
  const set = new Set(["assets/meta.js", "LICENSE", "NOTICE"]);
  for (const entry of includes) {
    for (const file of entry.files) set.add(file);
  }
  return [...set].sort();
}

function buildChecksums(files) {
  const out = {};
  for (const relPath of files) {
    const absPath = join(ROOT, relPath);
    out[relPath] = existsSync(absPath) ? sha256Hex(readFileSync(absPath)) : "";
  }
  return out;
}

function findBadChecksums(checksums) {
  const bad = [];
  for (const key of Object.keys(checksums)) {
    if (!/^[0-9a-f]{64}$/.test(checksums[key])) bad.push(key);
  }
  return bad;
}

function loadNotes(sandbox, files, warnings) {
  const byFile = {};
  for (const file of files) {
    const before = objectCount(sandbox.NTApp && sandbox.NTApp.VERSE_NOTES);
    loadOptional(sandbox, file, warnings);
    byFile[file] = objectCount(sandbox.NTApp && sandbox.NTApp.VERSE_NOTES) - before;
  }
  return byFile;
}

function countNt(nt) {
  let chapters = 0;
  let verses = 0;
  for (const id of Object.keys(nt)) {
    const chs = nt[id].chapters;
    chapters += Object.keys(chs).length;
    for (const ch of Object.keys(chs)) verses += Object.keys(chs[ch]).length;
  }
  return { books: Object.keys(nt).length, chapters, verses };
}

function buildCounts(app, ntCounts) {
  return {
    books: ntCounts.books,
    chapters: ntCounts.chapters,
    verses: ntCounts.verses,
    verseNotes: objectCount(app.VERSE_NOTES),
    otQuotes: Array.isArray(app.OT_QUOTES) ? app.OT_QUOTES.length : 0,
    xrefs: objectCount(app.XREFS_V2)
  };
}

function cleanText(text) {
  return String(text).replace(/\s+/g, " ").trim();
}

function headingsByVerse(bookRec, ch) {
  const out = {};
  const rows = (bookRec.headings && bookRec.headings[ch]) || [];
  for (const row of rows) {
    const title = cleanText((row && row.t) || "");
    if (!title || !row || row.v == null) continue;
    const key = String(row.v);
    if (!out[key]) out[key] = [];
    out[key].push(title);
  }
  return out;
}

function countHeadings(nt) {
  let total = 0;
  for (const id of Object.keys(nt)) {
    const headings = nt[id].headings || {};
    for (const ch of Object.keys(headings)) {
      for (const row of headings[ch] || []) {
        if (row && cleanText(row.t || "")) total++;
      }
    }
  }
  return total;
}

function countUsfmMarkers(usfm, marker) {
  let total = 0;
  for (const line of usfm.split("\n")) {
    if (line.startsWith(marker + " ")) total++;
  }
  return total;
}

function buildUsfm(nt, bookMeta) {
  const lines = [];
  const metaNames = new Map(bookMeta.map((b) => [b.id, b.name]));
  const metaIds = bookMeta.map((b) => b.id).filter((id) => nt[id]);
  const seen = new Set(metaIds);
  const ordered = metaIds.concat(Object.keys(nt).filter((id) => !seen.has(id)).sort());
  for (const id of ordered) {
    lines.push("\\id " + id + " " + (metaNames.get(id) || id));
    const chs = nt[id].chapters;
    for (const ch of Object.keys(chs).sort((a, b) => Number(a) - Number(b))) {
      lines.push("\\c " + ch);
      const byVerse = headingsByVerse(nt[id], ch);
      for (const verse of Object.keys(chs[ch]).sort((a, b) => Number(a) - Number(b))) {
        for (const title of byVerse[verse] || []) lines.push("\\s5 " + title);
        lines.push("\\v " + verse + " " + cleanText(chs[ch][verse]));
      }
    }
  }
  return lines.join("\n") + "\n";
}

function licenceByGroup(includes) { return includes.map((e) => ({ files: e.files, group: e.group, licence: e.licence })); }

function buildCitation(dataPack, pkgVersion, counts) {
  return dataPack.name + " v" + dataPack.version + " (NT Atlas " + pkgVersion + "): " +
    "Berean Standard Bible text, " + counts.books + " books / " + counts.chapters +
    " chapters / " + counts.verses + " verses [BSB-2020], with NT Atlas verse " +
    "notes, OT quotes and cross-references [NTA-2026]. Cite the data-pack " +
    "version and the checksums in this file with any quotation.";
}

function isValidISODate(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const p = s.split("-");
  const y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
  const dt = new Date(Date.UTC(2000, m - 1, d));
  dt.setUTCFullYear(y);
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

function parseDateArg(argv) {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--date" && argv[i + 1]) return isValidISODate(argv[i + 1]) ? argv[i + 1] : todayUTC();
    if (arg.startsWith("--date=")) {
      const v = arg.slice(7);
      return isValidISODate(v) ? v : todayUTC();
    }
  }
  return todayUTC();
}

function parseOutArg(argv) {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--out" && argv[i + 1]) return resolve(argv[i + 1]);
    if (arg.startsWith("--out=")) return resolve(arg.slice(6));
  }
  return join(ROOT, "dist", "nt-data-pack.json");
}

function gitignoreNote() {
  const path = join(ROOT, ".gitignore");
  if (!existsSync(path)) return "no .gitignore file exists";
  return readFileSync(path, "utf8").includes("dist") ? ".gitignore mentions dist" : ".gitignore exists but does not mention dist";
}

function printLines(prefix, lines) {
  for (const line of lines) console.log(prefix + line);
}

function booksOf(app) {
  return Array.isArray(app.BOOKS) ? app.BOOKS : [];
}

function collectFailures(counts, checksums, usfmVerses, usfmHeadings, sourceHeadings) {
  const failures = [];
  if (counts.verses !== EXPECTED_VERSES) failures.push("verse count " + counts.verses + " != " + EXPECTED_VERSES);
  if (usfmVerses !== EXPECTED_VERSES) failures.push("USFM verse lines " + usfmVerses + " != " + EXPECTED_VERSES);
  if (usfmVerses !== counts.verses) failures.push("USFM verse lines " + usfmVerses + " != pack verses " + counts.verses);
  if (usfmHeadings !== sourceHeadings) failures.push("USFM \\s5 headings " + usfmHeadings + " != source headings " + sourceHeadings);
  for (const key of findBadChecksums(checksums)) failures.push("bad or empty checksum for " + key);
  return failures;
}

function buildCitationText(dataPack, pkgVersion, counts, usfmHeadings, emittedDate) {
  const lines = [
    buildCitation(dataPack, pkgVersion, counts) + ", emitted " + emittedDate,
    "",
    "Release: NT Atlas " + pkgVersion + "; data pack " + dataPack.name + " v" + dataPack.version + ".",
    "Contents: " + counts.books + " books / " + counts.chapters + " chapters / " + counts.verses +
      " verses of Berean Standard Bible text [BSB-2020] in nt-atlas.usfm (\\id / \\c / \\s5 / \\v lines; " +
      usfmHeadings + " section headings), plus " + counts.verseNotes + " verse notes, " + counts.otQuotes +
      " OT-quotes rows and " + counts.xrefs + " cross-references in nt-data-pack.json.",
    "Licence: see LICENCE.txt in this directory (verbatim copy of the repo LICENSE) and the NOTICE file" +
      " pinned in checksums.sha256; third-party texts keep their own terms ([BSB-2020] free to copy/share as bundled).",
    "Integrity: verify every file against checksums.sha256 from the repository root (sha256sum -c dist/checksums.sha256)," +
      " then cite the data-pack version and the file checksums with any quotation."
  ];
  return lines.join("\n") + "\n";
}

function buildChecksumsFile(sourceChecksums, generatedFrom, outputs) {
  const entries = {};
  for (const relPath of generatedFrom) entries[relPath] = sourceChecksums[relPath];
  for (const out of outputs) entries[out.relPath] = out.sha256;
  return Object.keys(entries).sort().map((key) => entries[key] + "  " + key).join("\n") + "\n";
}
function buildZipChecksumsFile(entries) { return entries.slice().sort((a, b) => (a.name < b.name ? -1 : 1)).map((e) => sha256Hex(e.data) + "  " + e.name).join("\n") + "\n"; }

// US-169 remainder: portable ZIP, hand-rolled store-method writer (no deps).
// Store (not deflate) is deliberate: bytes stay identical across zlib versions.
let crcTable = null;
function crc32(buf) {
  if (!crcTable) { crcTable = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; } }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function dosTimestamp(isoDate) {
  const p = String(isoDate).split("-"), clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v || lo));
  const year = clamp(Number(p[0]), 1980, 2107), month = clamp(Number(p[1]), 1, 12), day = clamp(Number(p[2]), 1, 31);
  return { date: ((year - 1980) << 9) | (month << 5) | day, time: 0 };
}
function buildZip(entries, dos) {
  const locals = [], centrals = []; let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data);
    if (data.length >= 0xffffffff || offset >= 0xffffffff) throw new Error("zip entry too large: " + entry.name);
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(0, 8);
    local.writeUInt16LE(dos.time, 10); local.writeUInt16LE(dos.date, 12); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(name.length, 26); local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x0800, 8); central.writeUInt16LE(0, 10);
    central.writeUInt16LE(dos.time, 12); central.writeUInt16LE(dos.date, 14); central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(name.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, name, data); centrals.push(central, name);
    offset += local.length + name.length + data.length;
  }
  const cd = Buffer.concat(centrals), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}
function zipPathOf(outPath) { return outPath.endsWith(".json") ? outPath.slice(0, -5) + ".zip" : outPath + ".zip"; }
const EMBEDDED_GROUPS = new Set(["text", "verse-notes", "ot-quotes-and-cross-refs"]);
function zipManifestItems(entries, includes) {
  const items = [{ bytes: null, note: "self-entry: bytes/sha256 omitted (a manifest cannot pin itself); verify via zip CRCs, checksums.sha256 and the printed zip sha256", path: "manifest.json", role: "this manifest (self-entry)", sha256: null, status: "ready" }];
  for (const e of entries) items.push({ bytes: e.data.length, path: e.name, role: e.role, sha256: sha256Hex(e.data), status: "ready" });
  for (const g of includes) { const embedded = EMBEDDED_GROUPS.has(g.group);
    items.push({ files: g.files, group: g.group, note: embedded ? "embedded in nt-data-pack.json / nt-atlas.usfm" : "checksum-pinned only (pack checksums + sidecar checksums.sha256); not embedded in this zip or pack", path: "group:" + g.group, sha256: null, status: embedded ? "ready" : "not-ready" }); }
  return items;
}
function buildZipManifest(dataPack, pkgVersion, counts, includes, entries, generatedFrom, emittedDate) {
  const items = zipManifestItems(entries, includes);
  const ready = items.filter((i) => i.status === "ready").length;
  const manifest = { citation: buildCitation(dataPack, pkgVersion, counts), counts, emittedDate,
    format: "portable ZIP (store method; DOS timestamps at midnight UTC on emittedDate, so pin --date for byte-identical output) containing manifest.json, nt-atlas.usfm, nt-data-pack.json, LICENCE.txt, CITATION.txt and checksums.sha256; per-item ready/not-ready status in items (checksum-pinned-only groups are honestly not-ready: not embedded)",
    generatedFrom, items, licenceByGroup: licenceByGroup(includes), name: dataPack.name,
    summary: { notReady: items.length - ready, ready, total: items.length }, version: dataPack.version,
    zip: { compression: "store", entries: entries.map((e) => e.name), timestampDate: emittedDate } };
  return JSON.stringify(sortDeep(manifest), null, 2) + "\n";
}
function buildPack(app, dataPack, includes, counts, usfm, checksums, generatedFrom, notesByFile, pkgVersion) {
  const manifest = {
    citation: buildCitation(dataPack, pkgVersion, counts),
    format: "USFM 3.x subset (\\id, \\c, \\s5 headings, \\v lines); standalone copy in nt-atlas.usfm alongside this pack, with LICENCE.txt, CITATION.txt and checksums.sha256 sidecars, plus a portable store-method ZIP beside this pack holding those files, this pack JSON and manifest.json (ready/not-ready per item)",
    generatedFrom,
    licenceByGroup: licenceByGroup(includes),
    name: dataPack.name,
    notesByFile,
    scope: "Embedded: BSB text as USFM (with \\s5 section headings from the shipped nt-data headings), merged verse notes, OT-quotes rows, cross-references. Sidecars written alongside this pack: nt-atlas.usfm (same USFM text), LICENCE.txt (verbatim copy of repo LICENSE), CITATION.txt (recommended citation), checksums.sha256 (source pins incl LICENSE/NOTICE plus pack and sidecars by repo path; excludes itself and the payload/usfm pseudo-entry; the ZIP-internal copy lists bundled entries only, by ZIP entry name). Checksum-pinned only (see generatedFrom): remaining DATA_PACK groups and the ot-quote UI module. Licence texts are pinned by checksum (LICENSE, NOTICE) and copied as LICENCE.txt. No timestamp is emitted in the pack, for byte-determinism; CITATION.txt carries an emitted date (default today UTC, pin with --date=YYYY-MM-DD).",
    version: dataPack.version
  };
  return {
    checksums,
    counts,
    manifest,
    otQuotes: Array.isArray(app.OT_QUOTES) ? app.OT_QUOTES : [],
    usfm,
    verseNotes: app.VERSE_NOTES || {},
    xrefs: app.XREFS_V2 || {}
  };
}

function main() {
  const sandbox = makeSandbox();
  loadRequired(sandbox, "assets/meta.js");
  loadRequired(sandbox, "assets/nt-data.js");
  const app = sandbox.NTApp;
  if (!app || !app.NT) throw new Error("assets/nt-data.js did not define NTApp.NT");
  const warnings = [];
  const notesByFile = loadNotes(sandbox, groupFiles(packIncludes(app), "verse-notes"), warnings);
  loadOptional(sandbox, "assets/ot-quotes.js", warnings);
  loadOptional(sandbox, "assets/cross-refs.js", warnings);
  loadOptional(sandbox, "assets/bibliography.js", warnings);
  const dataPack = app.DATA_PACK || FALLBACK_PACK;
  const includes = packIncludes(app);
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  const counts = buildCounts(app, countNt(app.NT));
  const usfm = buildUsfm(app.NT, booksOf(app));
  const usfmVerses = countUsfmMarkers(usfm, "\\v");
  const usfmHeadings = countUsfmMarkers(usfm, "\\s5");
  const sourceHeadings = countHeadings(app.NT);
  const generatedFrom = generatedFromOf(includes);
  const checksums = buildChecksums(generatedFrom);
  checksums["payload/usfm"] = sha256Hex(usfm);
  const failures = collectFailures(counts, checksums, usfmVerses, usfmHeadings, sourceHeadings);
  if (warnings.length) printLines("WARN: ", warnings);
  if (failures.length) {
    printLines("FAIL: ", failures);
    console.log("data pack NOT written (self-gate)");
    process.exit(1);
  }
  // All payloads are built in memory before anything is written, so a gate
  // failure (or a missing LICENSE) leaves the output directory untouched.
  const licenceBytes = readFileSync(join(ROOT, "LICENSE"));
  const pkgVersion = pkg.version || "unknown";
  const emittedDate = parseDateArg(process.argv.slice(2));
  const citationText = buildCitationText(dataPack, pkgVersion, counts, usfmHeadings, emittedDate);
  const pack = buildPack(app, dataPack, includes, counts, usfm, checksums, generatedFrom, notesByFile, pkgVersion);
  const packJson = JSON.stringify(sortDeep(pack), null, 2) + "\n";
  const outPath = parseOutArg(process.argv.slice(2));
  const outDir = dirname(outPath);
  const sidecars = [
    { name: "nt-atlas.usfm", content: usfm },
    { name: "LICENCE.txt", content: licenceBytes },
    { name: "CITATION.txt", content: citationText }
  ];
  const checksumOutputs = [
    { relPath: relToRoot(outPath), sha256: sha256Hex(packJson) },
    ...sidecars.map((s) => ({ relPath: relToRoot(join(outDir, s.name)), sha256: sha256Hex(s.content) }))
  ];
  const checksumsText = buildChecksumsFile(checksums, generatedFrom, checksumOutputs);
  const zipEntries = [
    { name: "nt-atlas.usfm", role: "BSB text as USFM 3.x subset (\\id/\\c/\\s5/\\v)", data: Buffer.from(usfm, "utf8") },
    { name: "nt-data-pack.json", role: "embedded verse notes, OT quotes, cross-references and USFM payload", data: Buffer.from(packJson, "utf8") },
    { name: "LICENCE.txt", role: "verbatim copy of repo LICENSE", data: licenceBytes },
    { name: "CITATION.txt", role: "recommended dataset citation (carries shipped LICENCE terms)", data: Buffer.from(citationText, "utf8") },
    { name: "checksums.sha256", role: "sha256 pins for bundled ZIP entries by ZIP entry name, portable after unzip (excludes itself, manifest.json and the ZIP; source pins are in the sidecar checksums.sha256 and pack manifest)", data: Buffer.from(checksumsText, "utf8") }
  ];
  zipEntries[4].data = Buffer.from(buildZipChecksumsFile(zipEntries.slice(0, 4)), "utf8");
  const zipManifestText = buildZipManifest(dataPack, pkgVersion, counts, includes, zipEntries, generatedFrom, emittedDate);
  const zipPath = zipPathOf(outPath);
  const zipBuf = buildZip([{ name: "manifest.json", data: Buffer.from(zipManifestText, "utf8") }, ...zipEntries], dosTimestamp(emittedDate));
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, packJson, "utf8");
  for (const sidecar of sidecars) writeFileSync(join(outDir, sidecar.name), sidecar.content);
  writeFileSync(join(outDir, "checksums.sha256"), checksumsText, "utf8");
  writeFileSync(zipPath, zipBuf);
  console.log("data pack written: " + relToRoot(outPath));
  for (const sidecar of sidecars) console.log("sidecar written: " + relToRoot(join(outDir, sidecar.name)));
  console.log("checksums written: " + relToRoot(join(outDir, "checksums.sha256")));
  console.log("portable zip written: " + relToRoot(zipPath) + " (sha256 " + sha256Hex(zipBuf) + ")");
  const zipSummary = JSON.parse(zipManifestText).summary;
  console.log("zip manifest items ready/not-ready: " + zipSummary.ready + "/" + zipSummary.notReady + " of " + zipSummary.total);
  console.log("books/chapters/verses: " + counts.books + "/" + counts.chapters + "/" + counts.verses);
  console.log("usfmVerses/usfmHeadings: " + usfmVerses + "/" + usfmHeadings);
  console.log("verseNotes/otQuotes/xrefs: " + counts.verseNotes + "/" + counts.otQuotes + "/" + counts.xrefs);
  console.log("citation emitted: " + emittedDate);
  printLines("sha256 ", Object.keys(checksums).sort().map((key) => checksums[key] + "  " + key));
  console.log("NOTE gitignore: " + gitignoreNote() + " - dist/ is ignored when .gitignore mentions dist; the generated pack is a build artefact, regenerate with this tool.");
}

main();
