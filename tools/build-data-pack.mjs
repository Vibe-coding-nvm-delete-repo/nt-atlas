// US-246 (data-pack slice): build a versioned, reproducible data pack from
// the shipped app data. Regenerate: node tools/build-data-pack.mjs [--out PATH]
// Default output: dist/nt-data-pack.json (parent-owned; see gitignore note
// printed by this tool). Pure Node, no dependencies, no network.
//
// Payload scope (honest): the pack embeds the BSB text as a minimal USFM
// subset (\\id / \\c / \\v lines only - no paragraphs or note markers), the
// merged verse notes, the OT-quotes rows and the cross-references, all under
// their shipped passage keys. Every file listed in NTApp.DATA_PACK
// (assets/bibliography.js) plus assets/meta.js, LICENSE and NOTICE is pinned
// by a sha256 checksum in the manifest, but the remaining DATA_PACK groups
// (translation pilot, glossary/lexicon, lectionary, bibliography records and
// the ot-quote UI module) are checksum-pinned only, not embedded.
//
// Determinism: object keys are sorted recursively, books/chapters/verses are
// emitted in canonical order, and no timestamp is written, so identical
// inputs produce byte-identical output. Self-gate: exits non-zero without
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
      for (const verse of Object.keys(chs[ch]).sort((a, b) => Number(a) - Number(b))) {
        lines.push("\\v " + verse + " " + cleanText(chs[ch][verse]));
      }
    }
  }
  return lines.join("\n") + "\n";
}

function licenceByGroup(includes) {
  const out = [];
  for (const entry of includes) out.push({ files: entry.files, group: entry.group, licence: entry.licence });
  return out;
}

function buildCitation(dataPack, pkgVersion, counts) {
  return dataPack.name + " v" + dataPack.version + " (NT Atlas " + pkgVersion + "): " +
    "Berean Standard Bible text, " + counts.books + " books / " + counts.chapters +
    " chapters / " + counts.verses + " verses [BSB-2020], with NT Atlas verse " +
    "notes, OT quotes and cross-references [NTA-2026]. Cite the data-pack " +
    "version and the checksums in this file with any quotation.";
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

function collectFailures(counts, checksums) {
  const failures = [];
  if (counts.verses !== EXPECTED_VERSES) failures.push("verse count " + counts.verses + " != " + EXPECTED_VERSES);
  for (const key of findBadChecksums(checksums)) failures.push("bad or empty checksum for " + key);
  return failures;
}

function buildPack(app, dataPack, includes, counts, usfm, checksums, generatedFrom, notesByFile, pkgVersion) {
  const manifest = {
    citation: buildCitation(dataPack, pkgVersion, counts),
    format: "USFM minimal subset (\\id, \\c, \\v lines only)",
    generatedFrom,
    licenceByGroup: licenceByGroup(includes),
    name: dataPack.name,
    notesByFile,
    scope: "Embedded: BSB text as USFM, merged verse notes, OT-quotes rows, cross-references. Checksum-pinned only (see generatedFrom): remaining DATA_PACK groups and the ot-quote UI module. Licence texts are pinned by checksum (LICENSE, NOTICE), not embedded. No timestamp is emitted, for byte-determinism.",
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
  const generatedFrom = generatedFromOf(includes);
  const checksums = buildChecksums(generatedFrom);
  checksums["payload/usfm"] = sha256Hex(usfm);
  const failures = collectFailures(counts, checksums);
  if (warnings.length) printLines("WARN: ", warnings);
  if (failures.length) {
    printLines("FAIL: ", failures);
    console.log("data pack NOT written (self-gate)");
    process.exit(1);
  }
  const pack = buildPack(app, dataPack, includes, counts, usfm, checksums, generatedFrom, notesByFile, pkg.version || "unknown");
  const outPath = parseOutArg(process.argv.slice(2));
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(sortDeep(pack), null, 2) + "\n", "utf8");
  console.log("data pack written: " + relToRoot(outPath));
  console.log("books/chapters/verses: " + counts.books + "/" + counts.chapters + "/" + counts.verses);
  console.log("verseNotes/otQuotes/xrefs: " + counts.verseNotes + "/" + counts.otQuotes + "/" + counts.xrefs);
  printLines("sha256 ", Object.keys(checksums).sort().map((key) => checksums[key] + "  " + key));
  console.log("NOTE gitignore: " + gitignoreNote() + " - dist/ is ignored when .gitignore mentions dist; the generated pack is a build artefact, regenerate with this tool.");
}

main();
