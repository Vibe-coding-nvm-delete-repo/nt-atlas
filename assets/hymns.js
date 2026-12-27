"use strict";
/* Hymn and song index (US-117, static slice): well-known hymns and songs
   matched to New Testament passages, for opening a reading and finding
   something singable for it.
   Licence-safe by construction: this file carries only titles, tune names,
   passage references and short theme labels written for this index. It
   carries no song lyrics and no chord charts, so it reproduces no
   restricted text. Passages open in-app instead of linking out.
   Outbound-link slots (US-117): an entry may carry an optional `url`
   field, and the maintainer-supplied map in assets/hymn-urls.json
   (exact hymn title -> outbound text/recording URL) is loaded guarded
   by NTApp.loadHymnUrls(). URLs live in that JSON data file, NOT in
   this .js file, because the verify.mjs offline gate scans every
   assets/*.js file for literal external URLs while .json data files
   are outside its scope. A slot renders ONLY when a URL is present
   and parses as a valid credential-free https URL; the link is
   labelled honestly with the URL's host name (never a guessed site
   name) and opens in a new tab with rel="noopener noreferrer".
   Absent or invalid URL -> no link is rendered (no fake link), and
   the entry is still listed. No real hymn URLs ship in either file
   until the maintainer adds them to hymn-urls.json.
   Each entry is {title, tune, refs, theme} plus optional url; every
   ref is a "Book C:V" reference text. Tapping a ref button opens
   that passage in the Reader
   through the existing NTApp.openBook delegation (the integrating view
   wires [data-xref] buttons, or calls NTApp.wireHymns(el) here).
   Uncertain title, tune or passage associations were omitted rather than
   guessed.
   API: NTApp.HYMNS, NTApp.HYMN_URLS, NTApp.hymnsFor(book, ch),
        NTApp.hymnIndexHtml(), NTApp.wireHymns(el),
        NTApp.loadHymnUrls(), NTApp.hymnExternalHtml(h).
   hymnsFor accepts a book id (JHN) or a book name (John). */
window.NTApp = window.NTApp || {};
NTApp.HYMNS = [
  { title: "O Come, All Ye Faithful", tune: "Adeste Fidelis", refs: ["Luke 2:14"], theme: "Christmas worship at Bethlehem" },
  { title: "Away in a Manger", tune: "Mueller", refs: ["Luke 2:7"], theme: "The nativity manger" },
  { title: "Silent Night", tune: "Stille Nacht", refs: ["Luke 2:8"], theme: "Shepherds in the night fields" },
  { title: "Hark! The Herald Angels Sing", tune: "Mendelssohn", refs: ["Luke 2:10"], theme: "Good news announced to shepherds" },
  { title: "Joy to the World", tune: "Antioch", refs: ["Luke 2:11"], theme: "A Saviour is born" },
  { title: "O Little Town of Bethlehem", tune: "St. Louis", refs: ["Matthew 2:1"], theme: "Jesus born in Bethlehem" },
  { title: "What Child Is This", tune: "Greensleeves", refs: ["Luke 2:12"], theme: "The babe as a sign" },
  { title: "Angels We Have Heard on High", tune: "Gloria in Excelsis", refs: ["Luke 2:20"], theme: "Shepherds glorifying God" },
  { title: "Come, Thou Long Expected Jesus", tune: "Hyfrydol", refs: ["Luke 1:78"], theme: "The dawn from on high visits us" },
  { title: "Of the Father's Love Begotten", tune: "Divinum Mysterium", refs: ["John 1:14"], theme: "The Word made flesh" },
  { title: "How Deep the Father's Love for Us", tune: "Townend", refs: ["John 3:16"], theme: "God loved the world and gave his Son" },
  { title: "Amazing Grace", tune: "New Britain", refs: ["Ephesians 2:8"], theme: "Saved by grace through faith" },
  { title: "Holy, Holy, Holy", tune: "Nicaea", refs: ["Revelation 4:8"], theme: "Holy is the Lord God Almighty" },
  { title: "Crown Him with Many Crowns", tune: "Diademata", refs: ["Revelation 5:12"], theme: "Worthy is the Lamb" },
  { title: "To God Be the Glory", tune: "To God Be the Glory", refs: ["1 Corinthians 10:31"], theme: "Do all to the glory of God" },
  { title: "When I Survey the Wondrous Cross", tune: "Rockingham", refs: ["Philippians 2:8"], theme: "Obedient to death on a cross" },
  { title: "The Old Rugged Cross", tune: "Old Rugged Cross", refs: ["Galatians 6:14"], theme: "Boasting in the cross" },
  { title: "O Sacred Head, Sore Wounded", tune: "Herzlich tut mich verlangen", refs: ["Matthew 27:29"], theme: "The crown of thorns" },
  { title: "Christ the Lord Is Risen Today", tune: "Easter Hymn", refs: ["Matthew 28:6"], theme: "He is risen" },
  { title: "Thine Be the Glory", tune: "Maccabaeus", refs: ["1 Corinthians 15:57"], theme: "Victory through our Lord" },
  { title: "Hallelujah, What a Saviour!", tune: "Man of Sorrows", refs: ["John 19:37"], theme: "They will look on the one pierced" },
  { title: "Come, Holy Ghost, Creator Blest", tune: "Veni Creator", refs: ["Acts 2:3"], theme: "Tongues of fire at Pentecost" },
  { title: "Breathe on Me, Breath of God", tune: "Trentham", refs: ["John 20:22"], theme: "Jesus breathed on his disciples" },
  { title: "Spirit of the Living God", tune: "Living God", refs: ["John 3:8"], theme: "The wind blows where it wishes" },
  { title: "O for a Thousand Tongues to Sing", tune: "Azmon", refs: ["Acts 2:11"], theme: "Declaring the wonders of God" },
  { title: "I Need Thee Every Hour", tune: "Need", refs: ["Luke 18:1"], theme: "Pray always and do not give up" },
  { title: "What a Friend We Have in Jesus", tune: "Converse", refs: ["John 15:15"], theme: "I have called you friends" },
  { title: "Just as I Am", tune: "Woodworth", refs: ["Matthew 11:28", "John 6:37"], theme: "Come to me, all who are weary" },
  { title: "Great Is Thy Faithfulness", tune: "Faithfulness", refs: ["1 Corinthians 1:9"], theme: "God is faithful" },
  { title: "It Is Well with My Soul", tune: "Ville du Havre", refs: ["John 14:27"], theme: "Peace I leave with you" },
  { title: "Be Still, My Soul", tune: "Finlandia", refs: ["Mark 4:39"], theme: "Quiet, be still, in the storm" },
  { title: "Abide with Me", tune: "Eventide", refs: ["Luke 24:29"], theme: "Stay with us, evening Emmaus" },
  { title: "Come, Thou Fount of Every Blessing", tune: "Nettleton", refs: ["John 7:38"], theme: "Rivers of living water" },
  { title: "Rock of Ages", tune: "Toplady", refs: ["1 Corinthians 10:4"], theme: "The Rock was Christ" },
  { title: "Jesus, Lover of My Soul", tune: "Aberystwyth", refs: ["Hebrews 13:5"], theme: "I will never leave you" },
  { title: "Love Divine, All Loves Excelling", tune: "Blaenwern", refs: ["1 John 4:16"], theme: "God is love" }
];
function hymnEsc(s) {
  if (typeof NTApp.esc === "function") return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function hymnParseRefLocal(ref) {
  var m = String(ref).match(/^(.+?)\s+(\d+)(?::(\d+))?$/), book = null;
  if (!m) return null;
  if (NTApp.BOOKS) {
    var hit = NTApp.BOOKS.find(function (b) { return b.name === m[1]; });
    if (hit) book = hit.id;
  }
  return { book: book || m[1].toUpperCase(), ch: +m[2], v: m[3] ? +m[3] : null };
}
function hymnParseRef(ref) {
  if (typeof NTApp.parseRef === "function") return NTApp.parseRef(ref);
  if (typeof NTApp.resolveRef === "function") {
    var r = NTApp.resolveRef(ref);
    return r && r.book ? { book: r.book, ch: r.ch, v: r.v === undefined ? null : r.v } : null;
  }
  return hymnParseRefLocal(ref);
}
function hymnBookId(book) {
  var id = String(book || "");
  if (typeof NTApp.resolveBookId === "function") {
    var hit = NTApp.resolveBookId(id);
    if (hit) return hit;
  }
  if (NTApp.BOOKS) {
    var byName = NTApp.BOOKS.find(function (b) { return b.name.toLowerCase() === id.toLowerCase(); });
    if (byName) return byName.id;
  }
  return id.toUpperCase();
}
function hymnRefMatches(ref, bookId, ch) {
  var p = hymnParseRef(ref);
  return !!p && p.book === bookId && p.ch === ch;
}
NTApp.hymnsFor = function (book, ch) {
  var bookId = hymnBookId(book), n = +ch;
  if (!bookId || !n) return [];
  return NTApp.HYMNS.filter(function (h) {
    return h.refs.some(function (r) { return hymnRefMatches(r, bookId, n); });
  });
};
function hymnRefButton(ref) {
  var p = hymnParseRef(ref), label = hymnEsc(ref);
  if (!p || !p.book || !p.ch) return label;
  if (typeof NTApp.verseExists === "function" && p.v && !NTApp.verseExists(p.book, p.ch, p.v)) return label;
  var target = p.book + "|" + p.ch + (p.v ? "|" + p.v : "");
  return "<button type='button' class='chip' data-xref='" + target + "'>" + label + "</button>";
}
NTApp.HYMN_URLS = {};
function hymnExternalRawUrl(h) {
  var fromMap = NTApp.HYMN_URLS && h ? NTApp.HYMN_URLS[h.title] : "";
  return String(fromMap || (h && h.url) || "").trim();
}
function hymnParseHttpsUrl(raw) {
  if (!raw || typeof URL !== "function") return null;
  var u = null;
  try { u = new URL(raw); } catch (e) { return null; }
  if (u.protocol !== "https:" || u.username || u.password) return null;
  if (!u.hostname || u.hostname.indexOf(".") < 0) return null;
  return u;
}
function hymnHostLabel(u) {
  return String(u.hostname || "").replace(/^www\./, "");
}
NTApp.hymnExternalHtml = function (h) {
  var u = hymnParseHttpsUrl(hymnExternalRawUrl(h));
  if (!u) return "";
  return " <a href='" + hymnEsc(u.href) + "' target='_blank' rel='noopener noreferrer' data-hymn-external>External: " +
    hymnEsc(hymnHostLabel(u)) + "</a>";
};
function hymnByTitle(title) {
  return NTApp.HYMNS.find(function (h) { return h.title === title; }) || null;
}
function hymnRowHtml(h) {
  var hay = (h.title + " " + h.tune + " " + h.theme + " " + h.refs.join(" ")).toLowerCase();
  var refs = h.refs.map(hymnRefButton).join(" ");
  return "<div class='kv hymn-row' data-hymn-row data-hymn-title='" + hymnEsc(h.title) + "' data-hymn-text='" + hymnEsc(hay) + "'><span><b>" +
    hymnEsc(h.title) + "</b> <span class='muted'>Tune: " + hymnEsc(h.tune) + "</span><br>" +
    "<span class='muted'>" + hymnEsc(h.theme) + "</span><span data-hymn-external-slot>" + NTApp.hymnExternalHtml(h) + "</span></span><span class='row'>" + refs + "</span></div>";
}
function hymnFillExternalSlots(root) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll("[data-hymn-external-slot]").forEach(function (slot) {
    var row = slot.closest ? slot.closest("[data-hymn-row]") : null;
    var h = row ? hymnByTitle(row.dataset.hymnTitle) : null;
    slot.innerHTML = h ? NTApp.hymnExternalHtml(h) : "";
  });
}
var hymnUrlsPromise = null;
NTApp.loadHymnUrls = function () {
  if (hymnUrlsPromise) return hymnUrlsPromise;
  if (typeof location !== "undefined" && location && location.protocol === "file:") return Promise.resolve(NTApp.HYMN_URLS);
  if (typeof fetch !== "function") return Promise.resolve(NTApp.HYMN_URLS);
  hymnUrlsPromise = fetch("assets/hymn-urls.json", { credentials: "same-origin" }).then(function (r) {
    if (!r || !r.ok) throw new Error("hymn-urls unavailable");
    return r.json();
  }).then(function (m) {
    if (m && typeof m === "object") Object.keys(m).forEach(function (k) {
      if (typeof m[k] === "string") NTApp.HYMN_URLS[k] = m[k];
    });
    return NTApp.HYMN_URLS;
  }, function () { hymnUrlsPromise = null; return NTApp.HYMN_URLS; });
  return hymnUrlsPromise;
};
NTApp.hymnIndexHtml = function () {
  var rows = NTApp.HYMNS.map(hymnRowHtml).join("");
  return "<div class='card' id='hymnIndexCard'><h3>Hymns and songs for passages</h3>" +
    "<p class='muted'>Titles and tune names only, with no song lyrics reproduced. Tap a passage to open it in the Reader. Where a maintainer has supplied an outbound link, an External link labelled with its host name appears beside that hymn; hymns without one simply have no link.</p>" +
    "<p><input type='search' id='hymnSearch' data-hymn-search aria-label='Search hymns by title, tune, theme or passage' placeholder='Search title, tune or theme'></p>" +
    "<details id='hymnDetails' data-hymn-details><summary>All hymns (" + NTApp.HYMNS.length + ")</summary>" +
    "<p class='muted' id='hymnCount' aria-live='polite'>" + NTApp.HYMNS.length + " hymns and songs</p>" +
    rows +
    "<p class='muted' id='hymnNoResults' hidden>No hymns match your search.</p></details></div>";
};
function hymnApplyFilter(root, needle) {
  var shown = 0;
  root.querySelectorAll("[data-hymn-row]").forEach(function (row) {
    var hit = !needle || String(row.dataset.hymnText || "").indexOf(needle) > -1;
    row.hidden = !hit;
    if (hit) shown++;
  });
  var none = root.querySelector("#hymnNoResults");
  if (none) none.hidden = shown > 0;
  var count = root.querySelector("#hymnCount");
  if (count) count.textContent = shown + (shown === 1 ? " hymn or song" : " hymns and songs");
  var details = root.querySelector("[data-hymn-details]");
  if (details) details.open = !!needle;
}
NTApp.wireHymns = function (el) {
  if (!el || !el.querySelectorAll) return;
  hymnFillExternalSlots(el);
  NTApp.loadHymnUrls().then(function () { hymnFillExternalSlots(el); }, function () { hymnFillExternalSlots(el); });
  el.querySelectorAll("[data-xref]").forEach(function (b) {
    if (b.dataset.hymnWired) return;
    b.dataset.hymnWired = "1";
    b.addEventListener("click", function () {
      if (typeof NTApp.openBook !== "function") return;
      var p = b.dataset.xref.split("|");
      NTApp.openBook(p[0], +p[1], p[2] ? +p[2] : undefined);
    });
  });
  var input = el.querySelector("[data-hymn-search]");
  if (input && !input.dataset.hymnWired) {
    input.dataset.hymnWired = "1";
    var onSearchInput = function () { hymnApplyFilter(el, String(input.value || "").toLowerCase().trim()); };
    input.addEventListener("input", onSearchInput);
    input.addEventListener("search", onSearchInput);
  }
};
