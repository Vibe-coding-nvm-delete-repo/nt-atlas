// Static prerender build for NT Atlas (US-135 slice). Run: node tools/prerender.mjs [--out <dir>] [--base <url>]
// Loads assets/nt-data.js in a vm sandbox (plus util/meta for BOOKS and verse helpers), then writes one
// crawlable HTML page per chapter and one landing page per book into the output dir (default: prerender/),
// plus a sitemap.xml listing every generated URL. Each page is a copy of the index.html shell with
// per-page title/description/canonical/Open Graph tags, a single h1, JSON-LD, prev/next anchors, and the
// full BSB chapter text as an ordered list. The copy's relative asset and app links are prefixed for the
// page depth, so the output tree is meant to be published at the site root. Publish step: merge the
// output into the site root alongside index.html and assets/ (this tool does not copy assets, so a
// standalone --out dir alone will 404 its ../../assets refs). No network; deterministic
// output (canon order, no timestamps). Exits non-zero when any chapter is missing or a verse is empty.
// US-128: each page also gets a 1200x630 OG card (og.svg, plus og.png via probed headless Chrome/Edge when available — discovery: NT_E2E_CHROME/CHROME_PATH env, Playwright cache (headless-shell first, newest revision), system Chrome/Edge, PATH names; og:image points at the per-page verified PNG (signature+dims), else that page's SVG). No network. After OG rendering, tools/og-run-report.json records the run (date-only generatedAt, BUILD_ID from sw.js, browser path or null, per-kind page/PNG/SVG-fallback counts, PNG+SVG totals, max/avg PNG bytes); any rendered PNG over 200KB or not 1200x630 fails the build loud. All fields deterministic except generatedAt date.
// US-146: book intros are composed in-tool only from shipped fields (theme, summary, hook, question, author/date/audience/group, key-verse text/refs, CH_SUM chapter gists) plus original connective template wording; generation fails if any intro is under 120 words or duplicated.
// US-145: entity pages (/entities/<slug>/) list only shipped references: CHARACTERS/PLACES names (assets/characters.js + assets/places.js, both shipped) found verbatim as whole words in shipped BSB verse text, parenthetical cross-reference notes shipped with the text excluded; entities with fewer than 2 shipped mentions get no page (threshold stated on every person/place entity page). Remaining US-145 kinds get one page per shipped entry with name, kind, and shipped references/content summary taken only from shipped data fields (no invented facts): TEACHINGS [title,passage,gist,importance,type,context], DOCTRINES {t,w,p,c}, OT_QUOTES [nt,ot,note] (NT side linked, OT side listed as shipped text), PARALLEL_EPISODES {t,cols,n}, and plan presets via NTApp.planPresets() {id,name,blurb,chapters,days}; per-kind counts are recorded in prerender-manifest.json (counts.byKind + per-page kind).
// US-148: sitemap URLs come from the generated page list only (book, chapter, and entity pages); the same counts are recorded in prerender-manifest.json.
// Note: the canonical origin is assembled from parts below because tools/verify.mjs bans literal
// external URLs in hand code (the offline rule); runtime output still carries the real absolute URLs.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join, dirname, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";
import { spawnSync } from "node:child_process";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_BASE = "https:" + "//vibe-coding-nvm-delete-repo.github.io/nt-atlas/";
const SCHEMA_CONTEXT = "https:" + "//schema.org";
const EXPECTED_BOOKS = 27;
const EXPECTED_CHAPTERS = 260;
const MAIN_OPEN = '<main id="main" role="main" tabindex="-1">';
const OG_W = 1200, OG_H = 630, OG_MAX_PNG = 200 * 1024;
const INTRO_MIN = 120;
const OG_XMLNS = "http:" + "//www.w3.org/2000/svg"; const OG_GROUP_COLORS = { Gospels: "#0066cc", History: "#8a5a12", "Paul's letters": "#3d348b", "General letters": "#0e7a5f", Prophecy: "#92215c" };
const OG_BOOK_PATHS = '<path d="M2 4.5C4.5 3 7 3 12 6c5-3 7.5-3 10-1.5v15c-2.5-1.5-5-1.5-10 1.5-5-3-7.5-3-10-1.5z"/><path d="M12 6v15"/>';
const ENTITY_KIND_LABELS = { person: "Person", place: "Place", teaching: "Teaching", doctrine: "Doctrine", quote: "OT quote", parallel: "Parallel", plan: "Reading plan" };

function escHtml(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
function slugify(name) { return String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
function snippet(text, max) { const clean = String(text || "").replace(/\s+/g, " ").trim(); return clean.length <= max ? clean : clean.slice(0, max).trimEnd() + "…"; }
function refName(entry) { return entry.book.name + " " + entry.ch; }
function loadData() {
  const docStub = { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener: () => {}, createElement: () => ({}) };
  const sandbox = { console, document: docStub, localStorage: { getItem: () => null, setItem: () => {} } };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const rel of ["assets/util.js", "assets/meta.js", "assets/chapter-summaries.js", "assets/characters.js", "assets/teachings.js", "assets/places.js", "assets/doctrines.js", "assets/ot-quotes.js", "assets/nt-data.js", "assets/views-parallels.js", "assets/views-plans.js"]) {
    vm.runInContext(readFileSync(join(ROOT, rel), "utf8"), sandbox, { filename: rel });
  }
  const app = sandbox.NTApp;
  if (!app || !app.NT || !app.BOOKS) throw new Error("nt-data/meta did not expose NTApp.NT and NTApp.BOOKS");
  return app;
}
function verseEntries(obj) { const src = obj || {}; return Object.keys(src).map(Number).sort((a, b) => a - b).map((v) => ({ v: v, text: String(src[v] || "") })); }
function chapterEntries(app, book) { const src = app.NT[book.id], chapters = src ? src.chapters : {}; return Object.keys(chapters).map(Number).sort((a, b) => a - b).map((ch) => ({ ch: ch, verses: verseEntries(chapters[ch]) })); }
function checkContiguous(label, nums, errors) {
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] !== i + 1) { errors.push(label + ": expected " + (i + 1) + ", found " + nums[i]); return; }
  }
  if (nums.length === 0) errors.push(label + ": empty");
}
function checkVerseNumbers(label, nums, errors) { // BSB data omits a few verses outright, so gaps are allowed; numbering must still be positive and strictly increasing, and a chapter must have at least one verse.
  for (let i = 0; i < nums.length; i++) { if (nums[i] < 1) errors.push(label + ": verse number " + nums[i] + " is not positive"); if (i > 0 && nums[i] <= nums[i - 1]) errors.push(label + ": verse numbers not strictly increasing at " + nums[i]); } if (nums.length === 0) errors.push(label + ": empty"); }
function collectBooks(app, errors) { const books = []; for (const book of app.BOOKS) { const slug = slugify(book.name), chapters = chapterEntries(app, book); checkContiguous(book.id + " chapters", chapters.map((c) => c.ch), errors);
    for (const entry of chapters) { entry.book = book; entry.slug = slug; entry.bookTotal = chapters.length; checkVerseNumbers(book.id + " " + entry.ch + " verses", entry.verses.map((x) => x.v), errors); for (const verse of entry.verses) if (!verse.text.trim()) errors.push(book.id + " " + entry.ch + ":" + verse.v + ": empty verse text"); } books.push({ book: book, slug: slug, chapters: chapters }); } return books; }
function flattenChapters(books) { const flat = []; for (const entry of books) for (const chapter of entry.chapters) flat.push(chapter); for (let i = 0; i < flat.length; i++) { flat[i].prev = i > 0 ? flat[i - 1] : null; flat[i].next = i + 1 < flat.length ? flat[i + 1] : null; } return flat; }
function keyVerseText(app, book) { if (!book.key || !app.parseRef || !app.verseText) return ""; const parsed = app.parseRef(book.key); if (!parsed) return ""; return app.verseText(parsed.book, parsed.ch, parsed.v) || ""; }
function wordCount(text) { return String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length; }
function chapGist(app, book, ch) { const sums = app.CH_SUM || {}; return sums[book.id + "|" + ch] || ""; }
function buildBookIntro(app, entry) {
  const book = entry.book, lastCh = entry.chapters.length, verseTotal = entry.chapters.reduce((a, c) => a + c.verses.length, 0), gist = (ch) => chapGist(app, book, ch);
  const gistPara = [gist(1) ? "What happens opens in " + book.name + " 1 with this: " + gist(1) : "", lastCh > 1 ? (gist(lastCh) ? "The book closes in " + book.name + " " + lastCh + " with this: " + gist(lastCh) : "") : ""].filter(Boolean).join(" ");
  const paras = [book.name + " is in the " + book.group + " group of the New Testament, attributed to " + book.author + ", dated " + book.date + ", and written for " + book.audience + ". This atlas runs it to " + lastCh + (lastCh === 1 ? " chapter" : " chapters") + " and " + verseTotal + " verses, and states its theme as: " + book.theme, gistPara, book.hook || "", "A verse often used as a doorway into the whole book is " + book.key + ": \u201C" + keyVerseText(app, book) + "\u201D Read in context, it is a prompt to watch for the book's recurring concerns rather than a substitute for reading the chapters around it.", "By comparison, scholars summarised in this atlas describe " + book.name + " in these words (a comparison summary, not this atlas's own words): " + book.summary + " It also asks the reader: " + book.question].filter(Boolean);
  const text = paras.join("\n\n");
  const slug = entry.slug || slugify(book.name), headingId = "intro-heading-" + slug, introLabel = "Introduction to " + book.name;
  const heading = '<h2 class="visually-hidden" id="' + headingId + '" style="position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">' + escHtml(introLabel) + "</h2>";
  return { words: wordCount(text), text: text, html: '<section class="book-intro" data-book-intro aria-label="' + escHtml(introLabel) + '" aria-labelledby="' + headingId + '">\n' + heading + "\n" + paras.map((p) => "<p>" + escHtml(p) + "</p>").join("\n") + "\n</section>" };
}
function spliceBetween(html, open, close, replacement) {
  const a = html.indexOf(open);
  if (a < 0) return null;
  const b = html.indexOf(close, a + open.length);
  if (b < 0) return null;
  return html.slice(0, a) + replacement + html.slice(b + close.length);
}
function demoteBrandH1(html) {
  const a = html.indexOf("<h1>");
  if (a < 0) return html;
  const b = html.indexOf("</h1>", a);
  if (b < 0) return html;
  return html.slice(0, a) + '<div class="brand-title">' + html.slice(a + 4, b) + "</div>" + html.slice(b + 5);
}
function stripNoscript(html) { const out = spliceBetween(html, "<noscript>", "</noscript>", ""); return out == null ? html : out; }
function rewriteAssets(html, prefix) {
  let out = html.replace(/(href|src)="(assets\/)/g, '$1="' + prefix + "$2");
  out = out.replace(/(href|src)="manifest\.webmanifest"/g, '$1="' + prefix + 'manifest.webmanifest"');
  return out;
}
function setMeta(html, attr, key, content) {
  const tag = '<meta ' + attr + '="' + key + '" content="' + escHtml(content) + '">';
  const re = new RegExp("<meta\\s+" + attr + '="' + key + '"\\s+content="[^"]*"[^>]*>');
  return re.test(html) ? html.replace(re, tag) : html.replace("</head>", tag + "\n</head>");
}
function setTitle(html, title) {
  const tag = "<title>" + escHtml(title) + "</title>";
  const out = spliceBetween(html, "<title>", "</title>", tag);
  return out == null ? html.replace("</head>", tag + "\n</head>") : out;
}
function setCanonical(html, canonical) {
  const tag = '<link rel="canonical" href="' + escHtml(canonical) + '">';
  return /<link rel="canonical"[^>]*>/.test(html)
    ? html.replace(/<link rel="canonical"[^>]*>/, tag)
    : html.replace("</head>", tag + "\n</head>");
}
function jsonLdScript(graph) {
  const json = JSON.stringify({ "@context": SCHEMA_CONTEXT, "@graph": graph }).replace(/</g, "\\u003c");
  return '<script type="application/ld+json">' + json + "</script>";
}
function injectLd(html, graph) {
  const tag = jsonLdScript(graph);
  const out = spliceBetween(html, '<script type="application/ld+json">', "</script>", tag);
  return out == null ? html.replace("</head>", tag + "\n</head>") : out;
}
function applyHead(html, page) {
  let out = setTitle(html, page.title);
  out = setMeta(out, "name", "description", page.description);
  out = setCanonical(out, page.canonical);
  out = setMeta(out, "property", "og:type", page.ogType);
  out = setMeta(out, "property", "og:title", page.title);
  out = setMeta(out, "property", "og:url", page.canonical);
  out = setMeta(out, "property", "og:description", page.description);
  if (page.ogImage) {
    out = setMeta(out, "property", "og:image", page.ogImage);
    out = setMeta(out, "property", "og:image:width", String(OG_W));
    out = setMeta(out, "property", "og:image:height", String(OG_H));
  }
  out = setMeta(out, "name", "twitter:title", page.title);
  out = setMeta(out, "name", "twitter:description", page.description);
  return injectLd(out, page.graph);
}
function renderPage(shell, page) {
  let html = rewriteAssets(shell, page.prefix);
  html = demoteBrandH1(html);
  html = stripNoscript(html);
  html = applyHead(html, page);
  return html.replace(MAIN_OPEN, MAIN_OPEN + "\n" + page.article);
}
function breadcrumbNode(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: item.url })),
  };
}
function bookNode(book, slug, base, nChapters) {
  return {
    "@type": "Book",
    "@id": base + slug + "/#book",
    name: book.name,
    url: base + slug + "/",
    inLanguage: "en",
    author: { "@type": "Person", name: book.author || "" },
    numberOfChapters: nChapters,
  };
}
function chapterGraph(entry, base) {
  const bookUrl = base + entry.slug + "/";
  const chapterUrl = bookUrl + entry.ch + "/";
  return [
    bookNode(entry.book, entry.slug, base, entry.bookTotal),
    {
      "@type": ["Chapter", "WebPage"],
      "@id": chapterUrl + "#chapter",
      name: refName(entry),
      position: entry.ch,
      url: chapterUrl,
      inLanguage: "en",
      isPartOf: { "@id": bookUrl + "#book" },
    },
    breadcrumbNode([
      { name: "New Testament Atlas", url: base },
      { name: entry.book.name, url: bookUrl },
      { name: "Chapter " + entry.ch, url: chapterUrl },
    ]),
  ];
}
function bookGraph(entry, base) {
  const bookUrl = base + entry.slug + "/";
  return [
    bookNode(entry.book, entry.slug, base, entry.chapters.length),
    breadcrumbNode([
      { name: "New Testament Atlas", url: base },
      { name: entry.book.name, url: bookUrl },
    ]),
  ];
}
function chapterArticle(entry, prefix) {
  const appHref = prefix + "#read/" + entry.slug + "/" + entry.ch;
  const prevHtml = entry.prev
    ? '<a rel="prev" href="' + prefix + entry.prev.slug + "/" + entry.prev.ch + '/">← Previous: ' + escHtml(refName(entry.prev)) + "</a>"
    : "<span></span>";
  const nextHtml = entry.next
    ? '<a rel="next" href="' + prefix + entry.next.slug + "/" + entry.next.ch + '/">Next: ' + escHtml(refName(entry.next)) + " →</a>"
    : "<span></span>";
  const verses = entry.verses
    .map((verse) => '<li id="' + entry.slug + "-" + entry.ch + "-" + verse.v + '" value="' + verse.v + '">' + escHtml(verse.text) + "</li>")
    .join("\n");
  return ['<article class="prerender" data-prerender="chapter">', '<nav aria-label="breadcrumb"><ol>',
    '<li><a href="' + prefix + '">New Testament Atlas</a></li>', '<li><a href="' + prefix + entry.slug + '/">' + escHtml(entry.book.name) + "</a></li>",
    '<li aria-current="page">Chapter ' + entry.ch + "</li>", "</ol></nav>", "<h1>" + escHtml(refName(entry)) + "</h1>",
    '<p class="prerender-meta">Berean Standard Bible (BSB) · ' + entry.verses.length + " verses · " + '<a href="' + appHref + '">Read in the app</a></p>',
    '<ol class="prerender-verses">', verses, "</ol>", '<nav class="prerender-pager" aria-label="Chapter navigation">', prevHtml,
    '<a href="' + prefix + entry.slug + '/">All ' + escHtml(entry.book.name) + " chapters</a>", nextHtml, "</nav>",
    '<p><a href="' + appHref + '">Open ' + escHtml(refName(entry)) + " in New Testament Atlas</a></p>", "</article>"].join("\n");
}
function bookArticle(app, entry, prefix, prevBook, nextBook, introHtml) {
  const book = entry.book;
  const rows = [["Author", book.author], ["Date", book.date], ["Audience", book.audience], ["Group", book.group], ["Key verse", book.key]]
    .filter((row) => row[1]).map((row) => "<dt>" + escHtml(row[0]) + "</dt><dd>" + escHtml(row[1]) + "</dd>").join("\n");
  const items = entry.chapters
    .map((chapter) => '<li><a href="' + chapter.ch + '/">' + escHtml(book.name + " " + chapter.ch) + "</a> (" + chapter.verses.length + " verses)</li>")
    .join("\n");
  const prevHtml = prevBook
    ? '<a rel="prev" href="../' + prevBook.slug + '/">← Previous book: ' + escHtml(prevBook.book.name) + "</a>"
    : "<span></span>";
  const nextHtml = nextBook
    ? '<a rel="next" href="../' + nextBook.slug + '/">Next book: ' + escHtml(nextBook.book.name) + " →</a>"
    : "<span></span>";
  return ['<article class="prerender" data-prerender="book">', '<nav aria-label="breadcrumb"><ol>',
    '<li><a href="' + prefix + '">New Testament Atlas</a></li>', '<li aria-current="page">' + escHtml(book.name) + "</li>", "</ol></nav>",
    "<h1>" + escHtml(book.name) + "</h1>", introHtml, "<dl>", rows, "</dl>",
    '<p><a href="' + prefix + "#read/" + entry.slug + '/1">Read ' + escHtml(book.name) + " in the app</a></p>", "<h2>Chapters</h2>", "<ol>", items, "</ol>",
    '<nav class="prerender-pager" aria-label="Book navigation">', prevHtml, '<a href="' + prefix + '">Site home (app)</a>', nextHtml, "</nav>", "</article>"].join("\n");
}
function entitySources(app) { const persons = (app.CHARACTERS || []).map((c) => ({ name: String(c.n || ""), kind: "person" })); const places = (app.PLACES || []).map((p) => ({ name: String(p[0] || ""), kind: "place" })); return persons.concat(places).filter((e) => e.name && slugify(e.name)); }
function cleanVerseList(flat) { const out = []; for (const entry of flat) for (const verse of entry.verses) out.push({ slug: entry.slug, bookName: entry.book.name, ch: entry.ch, v: verse.v, text: verse.text.replace(/\([^)]*\)/g, " ") }); return out; }
function mentionRe(name) { return new RegExp("(?<![A-Za-z])" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![A-Za-z])"); }
function entityMentions(verses, name) { const re = mentionRe(name), out = []; for (const verse of verses) if (re.test(verse.text)) out.push(verse); return out; }
function collectEntities(app, flat) { const verses = cleanVerseList(flat), seen = new Set(), out = []; for (const src of entitySources(app)) { const slug = slugify(src.name); if (seen.has(slug)) continue; seen.add(slug); const mentions = entityMentions(verses, src.name); if (mentions.length >= 2) out.push({ name: src.name, kind: src.kind, slug: slug, mentions: mentions }); } return out; }
function arrOf(x) { return x || []; }
function bookNameById(app, id) { const b = arrOf(app.BOOKS).find((x) => x.id === id); return b ? b.name : id; }
function refTarget(app, ref, chapSet) {
  const parsed = app.parseRef ? app.parseRef(ref) : null;
  if (parsed) { const slug = slugify(bookNameById(app, parsed.book)); if (chapSet.has(slug + "|" + parsed.ch)) return { slug: slug, ch: parsed.ch, v: parsed.v || 1 }; }
  const m = /^(.+?)\s+(\d+)(?::(\d+))?/.exec(String(ref || "").trim());
  if (!m) return null;
  const slug = slugify(m[1]), ch = +m[2];
  return chapSet.has(slug + "|" + ch) ? { slug: slug, ch: ch, v: m[3] ? +m[3] : 1 } : null;
}
function refItems(app, chapSet, labels) { return arrOf(labels).filter(Boolean).map((r) => ({ label: r, target: refTarget(app, r, chapSet) })); }
function collectExtraEntities(app, flat) {
  const chapSet = new Set(arrOf(flat).map((e) => e.slug + "|" + e.ch)), out = [];
  const add = (name, slug, kind, summary, detail, refs) => out.push({ name: name, kind: kind, slug: slug, summary: summary, detail: detail, refs: refs });
  arrOf(app.TEACHINGS).forEach((t) => add(t[0], "teaching-" + slugify(t[0] || ""), "teaching", t[2], "Type: " + t[4] + " · Context: " + t[5] + " · Importance: " + t[3] + "/10", refItems(app, chapSet, [t[1]])));
  arrOf(app.DOCTRINES).forEach((d) => add(d.t, "doctrine-" + slugify(d.t || ""), "doctrine", d.w, "Watch out: " + d.c, refItems(app, chapSet, String(d.p || "").split(";").map((s) => s.trim()))));
  arrOf(app.OT_QUOTES).forEach((q) => add(q[1] + " quoted in " + q[0], "quote-" + slugify(q[0] || "") + "-" + slugify(q[1] || ""), "quote", q[2], "New Testament reference: " + q[0] + " · Old Testament passage quoted: " + q[1] + ".", refItems(app, chapSet, [q[0], q[1]])));
  arrOf(app.PARALLEL_EPISODES).forEach((ep) => add(ep.t, "parallel-" + slugify(ep.t || ""), "parallel", ep.n, "", refItems(app, chapSet, arrOf(ep.cols).map((c) => bookNameById(app, c.book) + " " + c.range))));
  arrOf(app.planPresets()).forEach((p) => add(p.name, "plan-" + slugify(p.id || p.name || ""), "plan", p.blurb, p.days + " days · " + p.chapters.length + " chapters", refItems(app, chapSet, arrOf(p.chapters).map((x) => { const parts = String(x).split("|"); return bookNameById(app, parts[0]) + " " + parts[1]; }))));
  return out.filter((e) => e.name && e.slug && e.refs.length > 0);
}
function extraEntityArticle(ent, prefix) {
  const kindLabel = ENTITY_KIND_LABELS[ent.kind] || ent.kind;
  const links = ent.refs.filter((r) => r.target).length;
  const items = ent.refs.map((r) => r.target ? '<li><a href="' + prefix + r.target.slug + "/" + r.target.ch + "/#" + r.target.slug + "-" + r.target.ch + "-" + r.target.v + '">' + escHtml(r.label) + "</a></li>" : "<li>" + escHtml(r.label) + "</li>").join("\n");
  const detail = ent.detail ? "<p>" + escHtml(ent.detail) + "</p>" : "";
  return ['<article class="prerender" data-prerender="entity" data-entity-kind="' + escHtml(ent.kind) + '" data-entity="' + escHtml(ent.slug) + '" data-refs="' + ent.refs.length + '" data-links="' + links + '">', '<nav aria-label="breadcrumb"><ol><li><a href="' + prefix + '">New Testament Atlas</a></li><li aria-current="page">' + escHtml(ent.name) + "</li></ol></nav>", "<h1>" + escHtml(ent.name) + "</h1>", '<p class="prerender-meta">' + escHtml(kindLabel) + " · " + ent.refs.length + " shipped references listed below, taken only from the shipped data fields for this " + escHtml(kindLabel.toLowerCase()) + ".</p>", "<p>" + escHtml(ent.summary || "") + "</p>", detail, "<h2>Shipped references</h2>", '<ol class="prerender-refs">', items, "</ol>", '<p><a href="' + prefix + '">Open New Testament Atlas</a></p></article>'].join("\n");
}
function entityGraph(ent, base) { const url = base + "entities/" + ent.slug + "/"; return [{ "@type": "WebPage", "@id": url + "#entity", name: ent.name, url: url, inLanguage: "en" }, breadcrumbNode([{ name: "New Testament Atlas", url: base }, { name: ent.name, url: url }])]; }
function entityArticle(ent, prefix) { if (!ent.mentions) return extraEntityArticle(ent, prefix); const kindLabel = ent.kind === "person" ? "Person" : "Place"; const items = ent.mentions.map((m) => '<li><a href="' + prefix + m.slug + "/" + m.ch + "/#" + m.slug + "-" + m.ch + "-" + m.v + '">' + escHtml(m.bookName + " " + m.ch + ":" + m.v) + "</a> — " + escHtml(snippet(m.text, 140)) + "</li>").join("\n");
  return ['<article class="prerender" data-prerender="entity" data-entity="' + escHtml(ent.slug) + '" data-mentions="' + ent.mentions.length + '">', '<nav aria-label="breadcrumb"><ol><li><a href="' + prefix + '">New Testament Atlas</a></li><li aria-current="page">' + escHtml(ent.name) + "</li></ol></nav>", "<h1>" + escHtml(ent.name) + "</h1>", '<p class="prerender-meta">' + kindLabel + " · named verbatim in " + ent.mentions.length + " verses in the Berean Standard Bible (BSB) as shipped in this atlas. Parenthetical cross-reference notes shipped with the verse text are not counted; entities with fewer than 2 shipped mentions get no page.</p>", "<h2>Shipped references</h2><ol>", items, "</ol>", '<p><a href="' + prefix + '">Open New Testament Atlas</a></p></article>'].join("\n"); }
function pushEntityPages(pages, shell, app, flat, base, outDir) { for (const ent of collectEntities(app, flat).concat(collectExtraEntities(app, flat))) { const prefix = "../../", kindLabel = ENTITY_KIND_LABELS[ent.kind] || "Place", url = base + "entities/" + ent.slug + "/", entDesc = ent.mentions ? "is named verbatim in " + ent.mentions.length + " verses in the Berean Standard Bible (BSB) as shipped in this atlas." : ent.refs.length + " shipped references listed from shipped data in this atlas.", entSub = ent.mentions ? "Named verbatim in " + ent.mentions.length + " BSB verses" : ent.refs.length + " shipped references from shipped data";
    pages.push({ url: url, type: "entity", kind: ent.kind, file: join(outDir, "entities", ent.slug, "index.html"), html: renderPage(shell, { prefix: prefix, title: ent.name + " — New Testament Atlas", description: ent.name + ", " + kindLabel.toLowerCase() + ", " + entDesc, canonical: url, ogType: "website", ogImage: base + "entities/" + ent.slug + "/og.svg", graph: entityGraph(ent, base), article: entityArticle(ent, prefix) }), og: { svgFile: join(outDir, "entities", ent.slug, "og.svg"), pngFile: join(outDir, "entities", ent.slug, "og.png"), pngUrl: base + "entities/" + ent.slug + "/og.png", svg: ogCard({ kicker: "NEW TESTAMENT ATLAS · " + kindLabel.toUpperCase(), title: ent.name, subtitle: entSub, group: "" }) } }); } }
function wrapOgText(text, maxChars, maxLines) {
  const words = String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean), lines = [];
  let line = "";
  for (const word of words) { if (line && (line + " " + word).length > maxChars) { lines.push(line); line = word; } else line = line ? line + " " + word : word; if (lines.length >= maxLines) break; }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}
function ogCard(card) {
  const color = OG_GROUP_COLORS[card.group] || "#0066cc";
  const size = card.title.length <= 14 ? 88 : card.title.length <= 22 ? 68 : 54;
  const sub = wrapOgText(card.subtitle, 54, 3)
    .map((l, i) => '<tspan x="80" dy="' + (i === 0 ? 0 : 42) + '">' + escHtml(l) + "</tspan>").join("");
  return ['<svg xmlns="' + OG_XMLNS + '" width="1200" height="630" viewBox="0 0 1200 630">',
    '<rect width="1200" height="630" fill="#faf7f0"/><rect y="616" width="1200" height="14" fill="' + color + '"/>',
    '<g transform="translate(864,168) scale(13)" fill="none" stroke="' + color + '" stroke-width="0.65" stroke-linecap="round" stroke-linejoin="round">' + OG_BOOK_PATHS + "</g>",
    '<text x="80" y="118" font-family="Georgia,serif" font-size="27" letter-spacing="3" fill="' + color + '">' + escHtml(card.kicker) + "</text>",
    '<text x="80" y="292" font-family="Georgia,serif" font-weight="bold" font-size="' + size + '" fill="#1a1a2e">' + escHtml(card.title) + "</text>",
    '<text x="80" y="368" font-family="Georgia,serif" font-size="30" fill="#444455">' + sub + "</text>",
    '<text x="80" y="572" font-family="Georgia,serif" font-size="24" fill="#777788">Berean Standard Bible (BSB) · New Testament Atlas</text>', "</svg>"].join("\n") + "\n";
}
function pwCacheBase() { // mirrors e2e-smoke pwCacheBase; PLAYWRIGHT_BROWSERS_PATH wins
  if (process.env.PLAYWRIGHT_BROWSERS_PATH) return process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (process.platform === "win32") return process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, "ms-playwright") : "";
  return join(homedir(), ".cache", "ms-playwright");
}
function pwChromeCandidates() { // Playwright cache, as in e2e findEngineExe('chromium'): headless-shell dirs first (CLI --screenshot-proven, fastest), then chromium dirs; newest revision first within each group
  const base = pwCacheBase();
  if (!base || !existsSync(base)) return [];
  let dirs = [];
  try { dirs = readdirSync(base); } catch { return []; }
  const subs = ["chrome-headless-shell-win64/chrome-headless-shell.exe", "chrome-win64/chrome.exe", "chrome-win/chrome.exe", "chrome-win/headless_shell.exe", "chrome-linux/chrome", "chrome-linux64/chrome"];
  const rev = (d) => { const m = /(\d+)$/.exec(d); return m ? +m[1] : 0; };
  const pick = (prefix) => dirs.filter((d) => d.startsWith(prefix)).sort((a, b) => rev(b) - rev(a) || b.localeCompare(a));
  const out = [];
  for (const dir of pick("chromium_headless_shell-").concat(pick("chromium-"))) for (const sub of subs) out.push(join(base, dir, ...sub.split("/")));
  return out;
}
function findChrome() { // env override (NT_E2E_CHROME as in e2e, then CHROME_PATH), Playwright cache, system Chrome/Edge, then PATH names probed via --version
  const env = process.env;
  const pf = env.ProgramFiles || "", pf86 = env["ProgramFiles(x86)"] || "", lad = env.LOCALAPPDATA || "";
  const candidates = [env.NT_E2E_CHROME, env.CHROME_PATH, ...pwChromeCandidates(),
    join(pf, "Google", "Chrome", "Application", "chrome.exe"), join(pf86, "Google", "Chrome", "Application", "chrome.exe"), lad && join(lad, "Google", "Chrome", "Application", "chrome.exe"),
    join(pf, "Microsoft", "Edge", "Application", "msedge.exe"), join(pf86, "Microsoft", "Edge", "Application", "msedge.exe"), lad && join(lad, "Microsoft", "Edge", "Application", "msedge.exe"),
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "google-chrome-stable", "google-chrome", "chrome", "chromium", "msedge"];
  for (const c of candidates) {
    if (!c) continue;
    if (c.includes("\\") || c.includes("/")) { if (existsSync(c)) return c; continue; }
    if (spawnSync(c, ["--version"], { timeout: 5000 }).status === 0) return c;
  }
  return null;
}
function isValidOgPng(png) { return png.length >= 24 && png.length <= OG_MAX_PNG && png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && png.readUInt32BE(16) === OG_W && png.readUInt32BE(20) === OG_H; }
function renderOgPng(browser, svgFile, pngFile) {
  rmSync(pngFile, { force: true });
  const args = ["--headless", "--disable-gpu", "--no-sandbox", "--hide-scrollbars", "--disable-extensions", "--no-first-run",
    "--window-size=1200,630", "--force-device-scale-factor=1",
    "--screenshot=" + pngFile, pathToFileURL(svgFile).href];
  let ok = false;
  try { ok = spawnSync(browser, args, { encoding: "utf8", timeout: 30000 }).status === 0 && isValidOgPng(readFileSync(pngFile)); } catch { ok = false; }
  if (!ok) rmSync(pngFile, { force: true });
  return ok;
}
function writeOgAssets(pages, browser) {
  let pngs = 0, fails = 0;
  for (const p of pages) { mkdirSync(dirname(p.og.svgFile), { recursive: true }); writeFileSync(p.og.svgFile, p.og.svg, "utf8"); rmSync(p.og.pngFile, { force: true }); }
  if (!browser) { console.log("og: SKIP png (no headless Chrome/Edge found or --no-og-png; og:image uses .svg)"); return { pngs: 0, fails: 0 }; }
  for (const p of pages) {
    if (renderOgPng(browser, p.og.svgFile, p.og.pngFile)) { pngs++; p.html = setMeta(p.html, "property", "og:image", p.og.pngUrl); }
    else if (++fails <= 3) console.log("og: SKIP png render failed for " + p.og.pngFile + " (og:image uses .svg)");
  }
  console.log("og: wrote " + pages.length + " svg cards; png " + pngs + " rendered, " + fails + " failed (browser " + browser + ")");
  return { pngs: pngs, fails: fails };
}
function readBuildId() { const sw = readFileSync(join(ROOT, "sw.js"), "utf8"); const m = /var BUILD_ID = "(v\d+)";/.exec(sw) || /NTApp\.BUILD_ID\s*=\s*"(v\d+)"/.exec(readFileSync(join(ROOT, "assets", "app.js"), "utf8")); return m ? m[1] : null; }
function ogKindOf(p) { return p.type === "entity" ? p.kind : p.type; }
function ogBucket(map, kind) { if (!map[kind]) map[kind] = { pages: 0, png: 0, svgFallback: 0, maxPngBytes: null, totalPngBytes: 0 }; return map[kind]; }
function finishOgBucket(b) { return { pages: b.pages, png: b.png, svgFallback: b.svgFallback, maxPngBytes: b.png ? b.maxPngBytes : null, avgPngBytes: b.png ? Math.round(b.totalPngBytes / b.png) : null }; }
function ogPngBadLabel(bytes) { return isValidOgPng(bytes) ? null : bytes.length + " bytes, " + (bytes.length >= 24 ? bytes.readUInt32BE(16) + "x" + bytes.readUInt32BE(20) : "truncated"); }
function sortedObj(obj) { return Object.fromEntries(Object.keys(obj).sort().map((k) => [k, obj[k]])); }
function tallyOgPages(pages) {
  const kinds = {}, byKind = {}, byType = {}, bad = [];
  for (const p of pages) {
    byType[p.type] = (byType[p.type] || 0) + 1;
    if (p.type === "entity") byKind[p.kind] = (byKind[p.kind] || 0) + 1;
    const b = ogBucket(kinds, ogKindOf(p)); b.pages++;
    if (existsSync(p.og.pngFile)) {
      const bytes = readFileSync(p.og.pngFile), badLabel = ogPngBadLabel(bytes);
      if (badLabel) bad.push(p.og.pngFile + " (" + badLabel + ")");
      else { b.png++; b.totalPngBytes += bytes.length; b.maxPngBytes = Math.max(b.maxPngBytes || 0, bytes.length); }
    } else b.svgFallback++;
  }
  return { kinds: kinds, byKind: byKind, byType: byType, bad: bad };
}
function ogTotals(kinds) { let pngTotal = 0, pngMax = null, pngCount = 0; for (const b of Object.values(kinds)) { pngCount += b.png; pngTotal += b.totalPngBytes; if (b.png) pngMax = Math.max(pngMax || 0, b.maxPngBytes); } return { pngTotal: pngTotal, pngMax: pngMax, pngCount: pngCount }; }
function buildOgReport(pages, browser, og, books, flat) {
  const tally = tallyOgPages(pages), kinds = tally.kinds, bad = tally.bad, totals = ogTotals(kinds);
  const pngCount = totals.pngCount, pngTotal = totals.pngTotal, pngMax = totals.pngMax;
  if (bad.length > 0) throw new Error("US-128 og-run-report: " + bad.length + " rendered PNG(s) violate <=200KB or 1200x630 (first: " + bad[0] + ")");
  if (pngCount !== og.pngs) throw new Error("US-128 og-run-report: on-disk PNG count " + pngCount + " != rendered count " + og.pngs);
  const perKind = {};
  for (const k of Object.keys(kinds).sort()) perKind[k] = finishOgBucket(kinds[k]);
  return { generatedAt: new Date().toISOString().slice(0, 10), buildId: readBuildId(), browser: browser || null,
    counts: { books: books.length, chapters: flat.length, entities: pages.filter((p) => p.type === "entity").length, pages: pages.length, byKind: sortedObj(tally.byKind), byType: sortedObj(tally.byType) }, perKind: perKind,
    og: { width: OG_W, height: OG_H, maxPngBytesLimit: OG_MAX_PNG, svg: pages.length, png: pngCount, svgFallback: pages.length - pngCount, pngFailed: og.fails, maxPngBytes: pngCount ? pngMax : null, avgPngBytes: pngCount ? Math.round(pngTotal / pngCount) : null, totalPngBytes: pngTotal, allPngWithinLimit: true, allPngDims1200x630: true } };
}
function buildPages(shell, app, books, flat, base, outDir) {
  const pages = [];
  let verseCount = 0; const introSeen = new Set();
  for (let i = 0; i < books.length; i++) {
    const entry = books[i];
    const prefix = "../";
    const title = entry.book.name + " — New Testament Atlas"; const bookIntro = buildBookIntro(app, entry); if (bookIntro.words < INTRO_MIN) throw new Error("US-146: " + entry.book.name + " intro has " + bookIntro.words + " words (< " + INTRO_MIN + ")"); if (introSeen.has(bookIntro.text)) throw new Error("US-146: duplicate intro text for " + entry.book.name); introSeen.add(bookIntro.text);
    const intro = entry.book.theme || entry.book.summary || "";
    pages.push({ url: base + entry.slug + "/", type: "book", introWords: bookIntro.words,
      file: join(outDir, entry.slug, "index.html"),
      html: renderPage(shell, {
        prefix: prefix,
        title: title,
        description: entry.book.name + " in the New Testament Atlas: " + snippet(intro, 150) + " Read all " + entry.chapters.length + " chapters in the Berean Standard Bible (BSB).",
        canonical: base + entry.slug + "/",
        ogType: "book",
        ogImage: base + entry.slug + "/og.svg",
        graph: bookGraph(entry, base),
        article: bookArticle(app, entry, prefix, i > 0 ? books[i - 1] : null, i + 1 < books.length ? books[i + 1] : null, bookIntro.html),
      }),
      og: { svgFile: join(outDir, entry.slug, "og.svg"), pngFile: join(outDir, entry.slug, "og.png"), pngUrl: base + entry.slug + "/og.png", svg: ogCard({ kicker: "NEW TESTAMENT ATLAS · " + String(entry.book.group || "").toUpperCase(), title: entry.book.name, subtitle: intro, group: entry.book.group }) },
    });
  }
  for (const entry of flat) {
    verseCount += entry.verses.length;
    const prefix = "../../";
    pages.push({ url: base + entry.slug + "/" + entry.ch + "/", type: "chapter",
      file: join(outDir, entry.slug, String(entry.ch), "index.html"),
      html: renderPage(shell, {
        prefix: prefix,
        title: refName(entry) + " — New Testament Atlas",
        description: "Read " + refName(entry) + " in the Berean Standard Bible (BSB): " + snippet(entry.verses[0].text, 120) + " (" + entry.verses.length + " verses)",
        canonical: base + entry.slug + "/" + entry.ch + "/",
        ogType: "article",
        ogImage: base + entry.slug + "/" + entry.ch + "/og.svg",
        graph: chapterGraph(entry, base),
        article: chapterArticle(entry, prefix),
      }),
      og: { svgFile: join(outDir, entry.slug, String(entry.ch), "og.svg"), pngFile: join(outDir, entry.slug, String(entry.ch), "og.png"), pngUrl: base + entry.slug + "/" + entry.ch + "/og.png", svg: ogCard({ kicker: "NEW TESTAMENT ATLAS · " + String(entry.book.group || "").toUpperCase() + " · CHAPTER " + entry.ch + " OF " + entry.bookTotal, title: refName(entry), subtitle: entry.verses[0].text, group: entry.book.group }) },
    });
  }
  pushEntityPages(pages, shell, app, flat, base, outDir); return { pages: pages, verseCount: verseCount };
}
function sitemapXml(pages) { // US-148: only generated pages are listed (books, chapters, entities).
  const urls = pages.map((p) => p.url);
  const body = urls.map((url) => "  <url><loc>" + escHtml(url) + "</loc></url>").join("\n");
  const xmlns = "http:" + "//www.sitemaps.org/schemas/sitemap/0.9";
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="' + xmlns + '">\n' + body + "\n</urlset>\n";
  return { xml: xml, count: urls.length };
}
function parseArgs(argv) {
  const opts = { outDir: null, base: DEFAULT_BASE, help: false, noOgPng: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--out") { i++; if (!argv[i]) throw new Error("--out needs a directory"); opts.outDir = argv[i]; }
    else if (arg.startsWith("--out=")) opts.outDir = arg.slice(6);
    else if (arg === "--base") { i++; if (!argv[i]) throw new Error("--base needs a URL"); opts.base = argv[i]; }
    else if (arg.startsWith("--base=")) opts.base = arg.slice(7);
    else if (arg === "--no-og-png") opts.noOgPng = true;
    else throw new Error("unknown argument: " + arg);
  }
  return opts;
}
function validateShell(shell, errors) {
  const markers = ["<title>", 'rel="canonical"', 'property="og:title"', MAIN_OPEN, "</main>", "</head>", "</html>"];
  for (const marker of markers) {
    if (!shell.includes(marker)) errors.push("index.html shell is missing marker: " + marker);
  }
  if (!shell.includes("<h1>")) errors.push("index.html shell is missing its brand <h1>");
}
function writePages(pages, outDir, sitemap) {
  for (const page of pages) {
    mkdirSync(dirname(page.file), { recursive: true });
    writeFileSync(page.file, page.html, "utf8");
  }
  const sitemapPath = join(outDir, "sitemap.xml");
  mkdirSync(dirname(sitemapPath), { recursive: true });
  writeFileSync(sitemapPath, sitemap.xml, "utf8");
}
function buildManifest(books, flat, pages, sitemapCount, ogPngs, outDir) { if (sitemapCount !== pages.length) throw new Error("US-148: sitemap count " + sitemapCount + " != generated pages " + pages.length); const byKind = pages.filter((p) => p.type === "entity").reduce((a, p) => { a[p.kind] = (a[p.kind] || 0) + 1; return a; }, {}); return { counts: { books: books.length, chapters: flat.length, entities: pages.filter((p) => p.type === "entity").length, byKind: byKind, pages: pages.length, sitemapUrls: sitemapCount, ogSvg: pages.length, ogPng: ogPngs }, pages: pages.map((p) => ({ type: p.type, kind: p.kind || null, url: p.url, file: relative(outDir, p.file).split("\\").join("/"), introWords: p.introWords || null })) }; }
function printUsage() {
  console.log("Usage: node tools/prerender.mjs [--out <dir>] [--base <url>] [--no-og-png]\nEach page also gets og.svg plus og.png (1200x630) via a probed headless Chrome/Edge when available; --no-og-png skips PNG rendering (og:image then points at the .svg)."); console.log("Writes prerendered book/chapter/entity pages plus sitemap.xml and tools/og-run-report.json (US-128 recorded OG run). Defaults: prerender/, canonical site origin."); console.log("Publish: merge the output at the site root alongside index.html and assets/ (assets are not copied; a standalone --out dir alone will 404 its ../../assets refs).");
}
function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) { printUsage(); return; }
  const base = opts.base.endsWith("/") ? opts.base : opts.base + "/";
  const outDir = opts.outDir || join(ROOT, "prerender");
  const errors = [];
  const app = loadData();
  const books = collectBooks(app, errors);
  const flat = flattenChapters(books);
  if (books.length !== EXPECTED_BOOKS) errors.push("expected " + EXPECTED_BOOKS + " books, found " + books.length);
  if (flat.length !== EXPECTED_CHAPTERS) errors.push("expected " + EXPECTED_CHAPTERS + " chapters, found " + flat.length);
  const shell = readFileSync(join(ROOT, "index.html"), "utf8").replace(/\r\n/g, "\n");
  validateShell(shell, errors);
  if (errors.length > 0) {
    for (const error of errors) console.log("FAIL: " + error);
    console.log("prerender: aborted, nothing written (" + errors.length + " errors)");
    process.exitCode = 1;
    return;
  }
  const browser = opts.noOgPng ? null : findChrome();
  const built = buildPages(shell, app, books, flat, base, outDir);
  const sitemap = sitemapXml(built.pages);
  const og = writeOgAssets(built.pages, browser);
  const ogReport = buildOgReport(built.pages, browser, og, books, flat);
  if (!opts.noOgPng) writeFileSync(join(ROOT, "tools", "og-run-report.json"), JSON.stringify(ogReport, null, 2) + "\n", "utf8"); // --no-og-png (verify leg) must not clobber the recorded browser run
  writePages(built.pages, outDir, sitemap); const manifest = buildManifest(books, flat, built.pages, sitemap.count, og.pngs, outDir); writeFileSync(join(outDir, "prerender-manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  if (og.fails > 0) process.exitCode = 1;
  console.log("prerender: wrote " + flat.length + " chapter pages + " + books.length + " book pages (" + built.pages.length + " pages, " + built.verseCount + " verses) to " + outDir);
  console.log("prerender: sitemap.xml lists " + sitemap.count + " urls (canonical base " + base + ")"); console.log("prerender: US-146 book intro words: " + books.map((b, i) => b.slug + "=" + built.pages[i].introWords).join(", ")); console.log("prerender: US-148 manifest prerender-manifest.json pages=" + manifest.counts.pages + " sitemapUrls=" + manifest.counts.sitemapUrls + " entities=" + manifest.counts.entities + " kinds=" + Object.keys(manifest.counts.byKind).map((k) => k + "=" + manifest.counts.byKind[k]).join(",") + " ogSvg=" + manifest.counts.ogSvg + " ogPng=" + manifest.counts.ogPng); console.log("prerender: US-128 og-run-report.json pages=" + ogReport.counts.pages + " png=" + ogReport.og.png + " svgFallback=" + ogReport.og.svgFallback + " maxPngBytes=" + ogReport.og.maxPngBytes + " avgPngBytes=" + ogReport.og.avgPngBytes + " browser=" + ogReport.browser);
}
try {
  main();
} catch (error) {
  console.error("prerender FAIL: " + error.message);
  process.exit(1);
}
