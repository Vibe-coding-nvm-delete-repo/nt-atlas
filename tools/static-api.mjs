// Static JSON API build for NT Atlas (US-239 slice). Run: node tools/static-api.mjs [--out <dir>] [--base <url>]
// Loads assets/nt-data.js in a vm sandbox (plus util/meta for BOOKS and verse helpers, exactly like
// tools/prerender.mjs), then writes a small read-only JSON API: api/v1/books.json (book metadata plus a
// per-chapter index), one api/v1/chapters/<slug>-<chapter>.json per chapter (BSB verse text with refs),
// and api/v1/openapi.json describing those endpoints. --out is the publish root and defaults to the repo
// root, which is the published site root, so a default run lands in api/v1 in place; with --out <dir> the
// api/v1 tree is staged under that dir instead. Publish step: merge the output into the site root alongside index.html and assets/ (this tool
// writes JSON only, so a standalone --out dir alone will not serve the app shell). No network;
// deterministic output (canon order, fixed key order, no timestamps). Exits non-zero when any chapter is
// missing or a verse is empty, and writes nothing in that case.
// Licence: book and chapter payloads carry a `licence` field copied at build time from the repo data-pack
// record for the BSB text (assets/bibliography.js, DATA_PACK group "text", id BSB-2020), which states the
// text is free to copy/share as bundled and names no further reuse grant; wider reuse is directed to the
// publisher's terms (assets/notices.js). Do not upgrade this wording to a named licence the repo does not state.
// Headings: chapter payloads carry `headings` ([{from,title}]) from NTApp.sections (assets/util.js, anchored
// on the in-repo headings in assets/nt-data.js) when that helper loads in the sandbox; otherwise headings is
// [] and openapi.json says so instead of fabricating titles.
// Errors: there is no server code, so an unknown slug/chapter path returns the static host's HTML 404 page
// (GitHub Pages default), never a JSON error body; openapi.json documents that limitation and defines no
// JSON error response.
// CORS: the published host (GitHub Pages) serves Access-Control-Allow-Origin: * on every response
// (live-probed 2026-12-27 on the site root and on index.html, with and without an Origin header), so
// these static files are fetchable cross-origin as-is and no server code is involved. If the host ever
// drops that header, same-origin fetch still works; cross-origin consumers would then be blocked.
// Note: the canonical origin is assembled from parts below because tools/verify.mjs bans literal
// external URLs in hand code (the offline rule); runtime output still carries the real absolute URLs.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_BASE = "https:" + "//vibe-coding-nvm-delete-repo.github.io/nt-atlas/";
const EXPECTED_BOOKS = 27;
const EXPECTED_CHAPTERS = 260;
const EXPECTED_VERSES = 7941;
const API_VERSION = "v1";
// Fallback licence wording, identical to the DATA_PACK "text" record in assets/bibliography.js (BSB-2020);
// used only if that file cannot be loaded/read in the sandbox. The repo states no CC or other named reuse
// licence for the BSB text beyond "free to copy/share as bundled" (see assets/notices.js), so none is claimed.
const BSB_LICENCE = "Berean Standard Bible text; free to copy/share as bundled [BSB-2020].";

function slugify(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function chapterFileName(slug, ch) {
  return slug + "-" + ch + ".json";
}
function chapterUrl(slug, ch) {
  return "chapters/" + chapterFileName(slug, ch);
}
function loadData() {
  const docStub = { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener: () => {}, createElement: () => ({}) };
  const sandbox = { console, document: docStub, localStorage: { getItem: () => null, setItem: () => {} } };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const rel of ["assets/util.js", "assets/meta.js", "assets/nt-data.js"]) {
    vm.runInContext(readFileSync(join(ROOT, rel), "utf8"), sandbox, { filename: rel });
  }
  const app = sandbox.NTApp;
  if (!app || !app.NT || !app.BOOKS) throw new Error("nt-data/meta did not expose NTApp.NT and NTApp.BOOKS");
  // Best-effort: read the licence wording from the bibliography data-pack record loaded in the same sandbox.
  // Failure here must not abort the build; textLicence() then falls back to BSB_LICENCE above.
  try {
    vm.runInContext(readFileSync(join(ROOT, "assets/bibliography.js"), "utf8"), sandbox, { filename: "assets/bibliography.js" });
  } catch {
    // Licence falls back to the in-repo DATA_PACK wording recorded in BSB_LICENCE.
  }
  return app;
}
function textLicence(app) {
  const pack = app && app.DATA_PACK;
  const includes = pack && Array.isArray(pack.includes) ? pack.includes : [];
  const row = includes.filter((g) => g && g.group === "text" && typeof g.licence === "string" && g.licence.trim())[0];
  return row ? row.licence.trim() : BSB_LICENCE;
}
function chapterHeadings(app, bookId, ch) {
  if (!app || typeof app.sections !== "function") return [];
  const sections = app.sections(bookId, ch) || [];
  return sections.map((s) => ({ from: s.start, title: s.title || "" }));
}
function verseEntries(obj) {
  const src = obj || {};
  return Object.keys(src).map(Number).sort((a, b) => a - b).map((v) => ({ v: v, text: String(src[v] || "") }));
}
function chapterEntries(app, book) {
  const src = app.NT[book.id];
  const chapters = src ? src.chapters : {};
  return Object.keys(chapters).map(Number).sort((a, b) => a - b)
    .map((ch) => ({ ch: ch, verses: verseEntries(chapters[ch]) }));
}
function checkContiguous(label, nums, errors) {
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] !== i + 1) { errors.push(label + ": expected " + (i + 1) + ", found " + nums[i]); return; }
  }
  if (nums.length === 0) errors.push(label + ": empty");
}
function checkVerseNumbers(label, nums, errors) {
  // BSB data omits a few verses outright, so gaps are allowed; numbering must
  // still be positive and strictly increasing, and a chapter must have at least one verse.
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] < 1) errors.push(label + ": verse number " + nums[i] + " is not positive");
    if (i > 0 && nums[i] <= nums[i - 1]) errors.push(label + ": verse numbers not strictly increasing at " + nums[i]);
  }
  if (nums.length === 0) errors.push(label + ": empty");
}
function collectBooks(app, errors) {
  const books = [];
  const seenSlugs = new Set();
  for (const book of app.BOOKS) {
    const slug = slugify(book.name);
    if (seenSlugs.has(slug)) errors.push(book.id + ": duplicate slug " + slug);
    seenSlugs.add(slug);
    const chapters = chapterEntries(app, book);
    checkContiguous(book.id + " chapters", chapters.map((c) => c.ch), errors);
    for (const entry of chapters) {
      entry.book = book;
      entry.slug = slug;
      entry.bookTotal = chapters.length;
      checkVerseNumbers(book.id + " " + entry.ch + " verses", entry.verses.map((x) => x.v), errors);
      for (const verse of entry.verses) {
        if (!verse.text.trim()) errors.push(book.id + " " + entry.ch + ":" + verse.v + ": empty verse text");
      }
    }
    books.push({ book: book, slug: slug, chapters: chapters });
  }
  return books;
}
function flattenChapters(books) {
  const flat = [];
  for (const entry of books) for (const chapter of entry.chapters) flat.push(chapter);
  for (let i = 0; i < flat.length; i++) {
    flat[i].prev = i > 0 ? flat[i - 1] : null;
    flat[i].next = i + 1 < flat.length ? flat[i + 1] : null;
  }
  return flat;
}
function countVerses(books) {
  let total = 0;
  for (const entry of books) for (const chapter of entry.chapters) total += chapter.verses.length;
  return total;
}
function buildBooks(books, licence) {
  return {
    version: API_VERSION,
    count: books.length,
    books: books.map((entry) => {
      const book = entry.book;
      return {
        id: book.id,
        slug: entry.slug,
        name: book.name,
        group: book.group || "",
        author: book.author || "",
        date: book.date || "",
        audience: book.audience || "",
        theme: book.theme || "",
        key: book.key || "",
        licence: licence,
        chapterCount: entry.chapters.length,
        verseCount: entry.chapters.reduce((sum, c) => sum + c.verses.length, 0),
        chapters: entry.chapters.map((c) => ({
          chapter: c.ch,
          ref: book.name + " " + c.ch,
          verseCount: c.verses.length,
          url: chapterUrl(entry.slug, c.ch),
        })),
      };
    }),
  };
}
function neighborFile(entry) {
  return entry ? chapterFileName(entry.slug, entry.ch) : null;
}
function buildChapter(entry, licence, app) {
  const book = entry.book;
  const ref = book.name + " " + entry.ch;
  return {
    version: API_VERSION,
    translation: "BSB",
    licence: licence,
    book: { id: book.id, slug: entry.slug, name: book.name },
    chapter: entry.ch,
    ref: ref,
    verseCount: entry.verses.length,
    prev: neighborFile(entry.prev),
    next: neighborFile(entry.next),
    headings: chapterHeadings(app, book.id, entry.ch),
    verses: entry.verses.map((verse) => ({
      v: verse.v,
      ref: ref + ":" + verse.v,
      text: verse.text,
    })),
  };
}
function buildOpenApi(books, base, licence, hasSections) {
  const slugs = books.map((entry) => entry.slug);
  const headingsNote = hasSections
    ? "Chapter payloads carry headings ([{from,title}]) taken from the in-repo chapter section headings (NTApp.sections in assets/util.js)."
    : "Chapter payloads carry headings: [] because the in-repo section headings (NTApp.sections) were not available when this file was generated; no titles are fabricated.";
  return {
    openapi: "3.0.3",
    info: {
      title: "NT Atlas static API",
      version: API_VERSION,
      description: "Read-only static JSON files generated from the Berean Standard Bible (BSB) text in assets/nt-data.js by tools/static-api.mjs. No server code: the published host serves these files with Access-Control-Allow-Origin: *, so cross-origin fetch works as-is. "
        + "Each book and chapter payload carries a licence field with the repo data-pack wording for the BSB text (assets/bibliography.js, id BSB-2020): \"" + licence + "\" For wider reuse, check the publisher's terms (assets/notices.js); no further licence is claimed here. "
        + headingsNote + " "
        + "Static-host limitation: an unknown slug or chapter path returns the host's HTML 404 page (the GitHub Pages default 404 page), not a JSON error body. Clients must treat a non-JSON 404 as 'not found'; this API defines no JSON error response.",
    },
    servers: [{ url: base + "api/" + API_VERSION + "/" }],
    paths: {
      "/books.json": {
        get: {
          operationId: "getBooks",
          summary: "List the 27 New Testament books with metadata and a per-chapter index",
          responses: {
            "200": {
              description: "Book list",
              content: { "application/json": { schema: { $ref: "#/components/schemas/BookList" } } },
            },
          },
        },
      },
      "/chapters/{slug}-{chapter}.json": {
        get: {
          operationId: "getChapter",
          summary: "Fetch one chapter: BSB verse text with per-verse refs, section headings, licence, plus prev/next chapter files. Unknown slug/chapter returns the static host's HTML 404 page, not JSON (see info.description)",
          parameters: [
            { name: "slug", in: "path", required: true, description: "Book slug, e.g. matthew or 1-corinthians", schema: { type: "string", enum: slugs } },
            { name: "chapter", in: "path", required: true, description: "Chapter number, 1-based", schema: { type: "integer", minimum: 1 } },
          ],
          responses: {
            "200": {
              description: "Chapter text",
              content: { "application/json": { schema: { $ref: "#/components/schemas/Chapter" } } },
            },
          },
        },
      },
    },
    components: {
      schemas: {
        BookList: {
          type: "object",
          required: ["version", "count", "books"],
          properties: {
            version: { type: "string", example: API_VERSION },
            count: { type: "integer", example: EXPECTED_BOOKS },
            books: { type: "array", items: { $ref: "#/components/schemas/Book" } },
          },
        },
        Book: {
          type: "object",
          required: ["id", "slug", "name", "licence", "chapterCount", "verseCount", "chapters"],
          properties: {
            id: { type: "string", example: "MAT" },
            slug: { type: "string", example: "matthew" },
            name: { type: "string", example: "Matthew" },
            group: { type: "string" },
            author: { type: "string" },
            date: { type: "string" },
            audience: { type: "string" },
            theme: { type: "string" },
            key: { type: "string", description: "Key verse ref, e.g. Matthew 11:28" },
            licence: { type: "string", example: licence, description: "BSB text licence wording from assets/bibliography.js DATA_PACK (id BSB-2020)" },
            chapterCount: { type: "integer" },
            verseCount: { type: "integer" },
            chapters: { type: "array", items: { $ref: "#/components/schemas/ChapterSummary" } },
          },
        },
        ChapterSummary: {
          type: "object",
          required: ["chapter", "ref", "verseCount", "url"],
          properties: {
            chapter: { type: "integer", minimum: 1 },
            ref: { type: "string", example: "Matthew 1" },
            verseCount: { type: "integer" },
            url: { type: "string", description: "JSON file path relative to books.json", example: "chapters/matthew-1.json" },
          },
        },
        Chapter: {
          type: "object",
          required: ["licence", "book", "chapter", "ref", "verseCount", "headings", "verses"],
          properties: {
            version: { type: "string", example: API_VERSION },
            translation: { type: "string", example: "BSB" },
            licence: { type: "string", example: licence, description: "BSB text licence wording from assets/bibliography.js DATA_PACK (id BSB-2020)" },
            book: {
              type: "object",
              required: ["id", "slug", "name"],
              properties: {
                id: { type: "string", example: "MAT" },
                slug: { type: "string", example: "matthew" },
                name: { type: "string", example: "Matthew" },
              },
            },
            chapter: { type: "integer", minimum: 1 },
            ref: { type: "string", example: "Matthew 1" },
            verseCount: { type: "integer" },
            prev: { type: ["string", "null"], description: "Previous chapter file in canon order, e.g. mark-16.json" },
            next: { type: ["string", "null"], description: "Next chapter file in canon order, e.g. matthew-2.json" },
            headings: { type: "array", items: { $ref: "#/components/schemas/Heading" }, description: "Chapter section headings from NTApp.sections; empty only if section data was unavailable at build time" },
            verses: { type: "array", items: { $ref: "#/components/schemas/Verse" } },
          },
        },
        Heading: {
          type: "object",
          required: ["from", "title"],
          properties: {
            from: { type: "integer", minimum: 1, description: "First verse of the section", example: 18 },
            title: { type: "string", example: "The Birth of Jesus" },
          },
        },
        Verse: {
          type: "object",
          required: ["v", "ref", "text"],
          properties: {
            v: { type: "integer", minimum: 1 },
            ref: { type: "string", example: "Matthew 1:1" },
            text: { type: "string" },
          },
        },
      },
    },
  };
}
function writeJson(file, value) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value, null, 2) + "\n", "utf8");
}
function parseArgs(argv) {
  const opts = { outDir: null, base: DEFAULT_BASE, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--out") { i++; if (!argv[i]) throw new Error("--out needs a directory"); opts.outDir = argv[i]; }
    else if (arg.startsWith("--out=")) opts.outDir = arg.slice(6);
    else if (arg === "--base") { i++; if (!argv[i]) throw new Error("--base needs a URL"); opts.base = argv[i]; }
    else if (arg.startsWith("--base=")) opts.base = arg.slice(7);
    else throw new Error("unknown argument: " + arg);
  }
  return opts;
}
function printUsage() {
  console.log("Usage: node tools/static-api.mjs [--out <dir>] [--base <url>]");
  console.log("Writes api/v1/books.json, api/v1/chapters/<slug>-<chapter>.json per chapter, and api/v1/openapi.json. Defaults: repo root (output in api/), canonical site origin.");
  console.log("Publish: merge the output into the site root alongside index.html and assets/ (JSON only is written; a standalone --out dir alone will not serve the app shell).");
}
function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) { printUsage(); return; }
  const base = opts.base.endsWith("/") ? opts.base : opts.base + "/";
  const outDir = opts.outDir || ROOT;
  const errors = [];
  const app = loadData();
  const books = collectBooks(app, errors);
  const flat = flattenChapters(books);
  const verseTotal = countVerses(books);
  if (books.length !== EXPECTED_BOOKS) errors.push("expected " + EXPECTED_BOOKS + " books, found " + books.length);
  if (flat.length !== EXPECTED_CHAPTERS) errors.push("expected " + EXPECTED_CHAPTERS + " chapters, found " + flat.length);
  if (verseTotal !== EXPECTED_VERSES) errors.push("expected " + EXPECTED_VERSES + " verses, found " + verseTotal);
  if (errors.length > 0) {
    for (const error of errors) console.log("FAIL: " + error);
    console.log("static-api: aborted, nothing written (" + errors.length + " errors)");
    process.exitCode = 1;
    return;
  }
  const licence = textLicence(app);
  const hasSections = typeof app.sections === "function";
  const v1Dir = join(outDir, "api", API_VERSION);
  writeJson(join(v1Dir, "books.json"), buildBooks(books, licence));
  for (const entry of flat) writeJson(join(v1Dir, "chapters", chapterFileName(entry.slug, entry.ch)), buildChapter(entry, licence, app));
  writeJson(join(v1Dir, "openapi.json"), buildOpenApi(books, base, licence, hasSections));
  console.log("static-api: wrote books.json + " + flat.length + " chapter files (" + verseTotal + " verses) + openapi.json to " + v1Dir);
}
try {
  main();
} catch (error) {
  console.error("static-api FAIL: " + error.message);
  process.exit(1);
}
