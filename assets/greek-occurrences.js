"use strict";
/* US-014/US-015 core: fixed starter set of 25 Greek key terms with KEY occurrences
   (theologically/literarily important passages, aim 4-10 per term) — NOT an
   exhaustive concordance; no morphology database is implied. Each occ entry is a
   verse where the Greek lemma itself (not merely the English sense) occurs.
   Strong's numbers and transliterations/glosses align with NTApp.GREEK (meta.js)
   plus the two TERM_EXTRA_GREEK terms in views-terms.js (503 anothen, 3874 parakletos).
   Helpers: NTApp.greekTermHtml(strongs) -> escaped card, gloss + occurrence chips
   grouped Gospels / Paul's letters / General Letters / Acts / Revelation (empty
   groups omitted, "" for an unknown Strong's number). NTApp.greekWordForVerse
   (book, ch, v) -> transliterated word for a verse in any occ list (book may be a
   book id like "JHN" or a display name like "John" / "1 Corinthians"), "" if none.
   Occurrence chips reuse NTApp.refChip when available, else escaped text. */
window.NTApp = window.NTApp || {};
NTApp.GREEK_TERMS_25 = [
{s:"4102",w:"pistis",g:"faith",occ:["Matthew 17:20","Mark 5:34","Acts 3:16","Romans 3:28","Romans 5:1","Galatians 2:16","Ephesians 2:8","Hebrews 11:1","James 2:17","Revelation 2:13"]},
{s:"5485",w:"charis",g:"grace - gift unearned",occ:["Luke 2:40","John 1:14","Acts 4:33","Romans 3:24","Romans 5:15","1 Corinthians 15:10","Ephesians 2:8","Titus 2:11"]},
{s:"26",w:"agapē",g:"love (God's love that acts for others)",occ:["Matthew 24:12","Romans 5:8","Romans 8:39","1 Corinthians 13:13","Galatians 5:6","Ephesians 2:4","1 John 4:8","Jude 1:21"]},
{s:"4151",w:"pneuma",g:"Spirit / spirit / wind",occ:["Matthew 3:16","John 3:5","John 3:8","Acts 1:8","Romans 8:9","Romans 8:11","Galatians 5:16","1 Thessalonians 4:8"]},
{s:"4561",w:"sarx",g:"flesh",occ:["John 1:14","John 3:6","Romans 7:18","Romans 8:5","Romans 8:13","Galatians 5:17","Galatians 5:19","Ephesians 2:3"]},
{s:"3056",w:"logos",g:"Word - reason/message; Jesus is the Logos (John 1:1)",occ:["Luke 8:11","John 1:1","John 1:14","Acts 4:31","1 Corinthians 1:18","Philippians 2:16","Hebrews 4:12","1 John 1:1","Revelation 19:13"]},
{s:"2222",w:"zōē",g:"life (full, eternal life)",occ:["John 1:4","John 3:16","John 10:10","John 11:25","Acts 17:25","Romans 6:23","Galatians 6:8","1 John 5:13"]},
{s:"266",w:"hamartia",g:"sin - missing the mark",occ:["Matthew 1:21","John 1:29","John 8:34","Romans 5:12","Romans 6:12","1 Corinthians 15:3","Hebrews 9:28","1 John 1:8"]},
{s:"1343",w:"dikaiosynē",g:"righteousness",occ:["Matthew 5:6","Matthew 6:33","Romans 1:17","Romans 3:21","Romans 4:3","Romans 10:3","2 Corinthians 5:21","Philippians 3:9"]},
{s:"4991",w:"sōtēria",g:"salvation",occ:["Luke 1:69","Acts 4:12","Romans 1:16","Romans 10:10","Romans 13:11","Philippians 1:28","Hebrews 2:3","1 Peter 1:9"]},
{s:"1577",w:"ekklēsia",g:"church - assembly called out",occ:["Matthew 16:18","Acts 5:11","Acts 11:26","1 Corinthians 12:28","Ephesians 5:25","Colossians 1:18","1 Timothy 3:15","Revelation 2:7"]},
{s:"652",w:"apostolos",g:"apostle - one sent",occ:["Matthew 10:2","Mark 6:30","Luke 6:13","Acts 2:42","Romans 1:1","Galatians 1:1","Ephesians 2:20","Revelation 2:2"]},
{s:"3341",w:"metanoia",g:"repentance - change of mind/heart",occ:["Matthew 3:8","Mark 1:4","Acts 5:31","Acts 11:18","Acts 20:21","Romans 2:4","2 Corinthians 7:10","2 Timothy 2:25"]},
{s:"4100",w:"pisteuō",g:"believe, trust",occ:["Matthew 21:32","John 3:16","John 3:18","John 11:26","John 20:31","Acts 16:31","Romans 1:16","Romans 4:5"]},
{s:"1391",w:"doxa",g:"glory",occ:["Luke 2:14","John 1:14","John 17:5","Acts 7:2","Romans 3:23","2 Corinthians 4:6","Hebrews 1:3","Revelation 21:23"]},
{s:"503",w:"anōthen",g:"again; from above (John 3:3)",occ:["Luke 1:3","John 3:3","John 3:7","John 19:11","James 1:17","James 3:15","James 3:17"]},
{s:"3874",w:"paraklētos",g:"advocate, comforter, helper (John 14-16)",occ:["John 14:16","John 14:26","John 15:26","John 16:7","1 John 2:1"]},
{s:"2098",w:"euangelion",g:"gospel - good news",occ:["Matthew 4:23","Mark 1:1","Mark 1:14","Romans 1:9","Romans 10:16","1 Corinthians 15:1","Galatians 1:6","Philippians 1:27","1 Peter 4:17"]},
{s:"40",w:"hagios",g:"holy",occ:["Matthew 3:11","Luke 1:35","John 17:11","Acts 2:4","Romans 12:1","1 Corinthians 6:19","1 Peter 1:16","Revelation 4:8"]},
{s:"4982",w:"sōzō",g:"save",occ:["Matthew 1:21","Matthew 8:25","Luke 19:10","John 3:17","Acts 4:12","Acts 16:30","Romans 10:9","Ephesians 2:8","Titus 3:5"]},
{s:"5547",w:"Christos",g:"Christ - the Anointed One",occ:["Matthew 1:1","Matthew 16:16","Luke 2:11","John 1:17","Acts 2:36","Romans 10:4","1 Corinthians 15:3","Philippians 1:21"]},
{s:"2889",w:"kosmos",g:"world",occ:["Matthew 4:8","John 1:10","John 3:16","John 3:17","John 12:31","John 17:18","1 John 2:15","1 John 5:19"]},
{s:"2842",w:"koinōnia",g:"fellowship - sharing together",occ:["Acts 2:42","1 Corinthians 1:9","1 Corinthians 10:16","2 Corinthians 13:14","Galatians 2:9","Philippians 1:5","Philippians 2:1"]},
{s:"2307",w:"thelēma",g:"will / purpose",occ:["Matthew 6:10","Matthew 7:21","Matthew 26:42","John 4:34","John 6:38","Romans 12:2","Ephesians 5:17","1 John 2:17"]},
{s:"3952",w:"parousia",g:"coming/presence (Jesus' return)",occ:["Matthew 24:3","Matthew 24:27","1 Corinthians 15:23","1 Thessalonians 4:15","2 Thessalonians 2:8","James 5:8","2 Peter 1:16","2 Peter 3:4"]}
];
var GREEK_GROUPS = ["Gospels", "Paul's letters", "General Letters", "Acts", "Revelation"];
var GREEK_BOOK_GROUP = {
  "Matthew": "Gospels", "Mark": "Gospels", "Luke": "Gospels", "John": "Gospels",
  "Romans": "Paul's letters", "1 Corinthians": "Paul's letters", "2 Corinthians": "Paul's letters",
  "Galatians": "Paul's letters", "Ephesians": "Paul's letters", "Philippians": "Paul's letters",
  "Colossians": "Paul's letters", "1 Thessalonians": "Paul's letters", "2 Thessalonians": "Paul's letters",
  "1 Timothy": "Paul's letters", "2 Timothy": "Paul's letters", "Titus": "Paul's letters", "Philemon": "Paul's letters",
  "Hebrews": "General Letters", "James": "General Letters", "1 Peter": "General Letters",
  "2 Peter": "General Letters", "1 John": "General Letters", "2 John": "General Letters",
  "3 John": "General Letters", "Jude": "General Letters",
  "Acts": "Acts", "Revelation": "Revelation"
};
function greekEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function greekEntry(strongs) {
  var s = String(strongs || "").replace(/^G/i, "").trim(), hit = null;
  (NTApp.GREEK_TERMS_25 || []).forEach(function (t) {
    if (!hit && String(t.s) === s) hit = t;
  });
  return hit;
}
function greekBookOfRef(ref) {
  var m = String(ref || "").match(/^([123]?\s*[A-Za-z]+)\s+\d+:\d+$/);
  return m ? m[1].replace(/\s+/g, " ").trim() : "";
}
function greekGroupOfRef(ref) {
  return GREEK_BOOK_GROUP[greekBookOfRef(ref)] || "Other";
}
function greekChip(ref) {
  return NTApp.refChip ? NTApp.refChip(ref) : greekEsc(ref);
}
NTApp.greekTermHtml = function (strongs) {
  var t = greekEntry(strongs);
  if (!t) return "";
  var h = "<div class='greek-term-card'><p class='greek-term-kind'>Greek word &middot; Strong's G" +
    greekEsc(t.s) + "</p><h4 class='greek-term-word'>" + greekEsc(t.w) + "</h4><p>" + greekEsc(t.g) + "</p>";
  GREEK_GROUPS.concat(["Other"]).forEach(function (group) {
    var refs = (t.occ || []).filter(function (r) { return greekGroupOfRef(r) === group; });
    if (refs.length) {
      h += "<p class='greek-occ-group'><b>" + greekEsc(group) + ":</b> " + refs.map(greekChip).join(" ") + "</p>";
    }
  });
  return h + "</div>";
};
var greekVerseMap = null;
function greekFoldName(name) {
  return String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}
function greekFoldBook(book) {
  var b = String(book || ""), books = NTApp.BOOKS || [], i;
  for (i = 0; i < books.length; i++) {
    if (books[i].id === b) return greekFoldName(books[i].name);
  }
  return greekFoldName(b);
}
function greekBuildVerseMap() {
  var map = {}, m, key;
  (NTApp.GREEK_TERMS_25 || []).forEach(function (t) {
    (t.occ || []).forEach(function (ref) {
      m = String(ref).match(/^(.+?)\s+(\d+):(\d+)$/);
      if (!m) return;
      key = greekFoldName(m[1]) + "|" + (+m[2]) + "|" + (+m[3]);
      if (!map[key]) map[key] = t.w;
    });
  });
  return map;
}
/* First term (in GREEK_TERMS_25 order) whose occ list includes the verse wins. */
NTApp.greekWordForVerse = function (book, ch, v) {
  if (!greekVerseMap) greekVerseMap = greekBuildVerseMap();
  return greekVerseMap[greekFoldBook(book) + "|" + (+ch) + "|" + (+v)] || "";
};
