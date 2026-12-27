"use strict";
/* US-036: harmonised Pauline chronology (original wording, offline).
   NTApp.PAUL_CHRONOLOGY: events in story order. y = approximate era label or
   range (never a fake-precise year), t = title, r = NT refs (endpoints exist),
   n = one-line plain note with the dating basis, b = era band where named.
   All 13 Pauline letters are placed against their Acts journey stop; debated
   dates (notably Galatians) are noted neutrally in n.
   Helper: NTApp.chronologyHtml(book?) -> escaped vertical-timeline HTML with
   era-band headings; refs use NTApp.refChip when available. With a book id or
   name (e.g. "PHP" / "Philippians"), matching events gain class chron-match. */
window.NTApp = window.NTApp || {};
NTApp.PAUL_CHRONOLOGY = [
{y:"c. AD 33 (approximate)", b:"Judea years", t:"Conversion on the Damascus road", r:["Acts 9:1-19","Galatians 1:13-16"], n:"Galatians counts later visits from this turning point; AD 30 vs 33 for the crucifixion is unsettled, so the year stays approximate."},
{y:"c. AD 35-37 (approximate)", b:"Judea years", t:"Arabia, then a first visit to Jerusalem", r:["Galatians 1:17-18","Acts 9:26-30"], n:"'Three years after' (Galatians 1:18) is a relative anchor, not an absolute date; Barnabas introduces Paul to the apostles in Acts."},
{y:"c. AD 37-44 (approximate)", b:"Judea years", t:"The quiet years in Syria and Cilicia", r:["Galatians 1:21-24","Acts 9:30"], n:"Acts is largely silent here; Paul says the Judean churches had heard of their former persecutor now preaching the faith they once tried to destroy."},
{y:"c. AD 44-47 (approximate)", b:"Judea years", t:"A year teaching at Antioch; famine relief to Jerusalem", r:["Acts 11:26-30","Acts 12:25"], n:"Antioch is where disciples are first called Christians (Acts 11:26); the famine under Claudius gives a rough era, not an exact year."},
{y:"c. AD 46-49 (approximate)", b:"Judea years", t:"First missionary journey: Cyprus and South Galatia", r:["Acts 13:2-3","Acts 14:21-28"], n:"Barnabas and Saul are sent from Antioch; churches are planted at Pisidian Antioch, Iconium, Lystra and Derbe, then revisited on the way home."},
{y:"c. AD 48-57 (approximate)", b:"Judea years", t:"Galatians written (early date, beside the first journey)", r:["Galatians 1:6-9","Acts 14:21-23"], n:"Date debated neutrally: an early south-Galatia date c. AD 48, soon after this journey, or a late north-Galatia date c. AD 55-57 after the council and second journey; listed here on the early proposal and the range spans both."},
{y:"c. AD 49-50 (approximate)", b:"Judea years", t:"Jerusalem Council: Gentile believers welcomed", r:["Acts 15:6-12","Galatians 2:9-10"], n:"Dated by counting back from the Gallio anchor (AD 51-52) and from Claudius-era famine dating; whether this visit matches Galatians 2 or the Acts 11 famine visit is debated."},
{y:"c. AD 50-52 (approximate)", b:"Aegean years", t:"Second missionary journey begins; into Macedonia", r:["Acts 15:36-41","Acts 16:4-5"], n:"Paul and Barnabas part over John Mark, Silas joins Paul, Timothy is taken on at Lystra, and the Macedonian vision at Troas (Acts 16:9-10) turns the route toward Europe."},
{y:"c. AD 50-51 (approximate)", b:"Aegean years", t:"Philippi founded; Thessalonica and Berea visited", r:["Acts 16:12-15","Acts 17:1-4"], n:"Philippi is the first European church in Acts; trouble at Thessalonica sends Paul on to Berea and Athens while Silas and Timothy stay behind."},
{y:"c. AD 51-52 (approximate)", b:"Aegean years", t:"Corinth stay; Paul appears before Gallio", r:["Acts 18:11-17"], n:"The strongest absolute anchor here: the Delphi inscription dates Gallio's proconsulship of Achaia to c. AD 51-52, still allowing a year either way."},
{y:"c. AD 50-51 (approximate)", b:"Aegean years", t:"1 Thessalonians and 2 Thessalonians written from Corinth", r:["Acts 18:5","1 Thessalonians 1:1","2 Thessalonians 3:17"], n:"Timothy rejoins Paul at Corinth (Acts 18:5) and reports on Thessalonica (1 Thessalonians 3:6); 2 Thessalonians follows soon after, though its authorship is questioned by some scholars."},
{y:"c. AD 52-55 (approximate)", b:"Aegean years", t:"Third missionary journey; the long Ephesus stay", r:["Acts 19:1-10"], n:"Paul teaches in Ephesus for two years, expressly (Acts 19:10), after three months in the synagogue (Acts 19:8); the city becomes his base for the province of Asia."},
{y:"c. AD 54-55 (approximate)", b:"Aegean years", t:"1 Corinthians written from Ephesus", r:["1 Corinthians 16:8-9","1 Corinthians 1:1"], n:"Paul answers reports and questions from Corinth (1 Corinthians 1:11; 7:1), plans to stay in Ephesus until Pentecost, and sends Timothy ahead."},
{y:"c. AD 55-56 (approximate)", b:"Aegean years", t:"2 Corinthians written from Macedonia", r:["2 Corinthians 1:1","Acts 20:1"], n:"Written after a painful visit and a tearful letter, encouraged by Titus's report (2 Corinthians 2:12-13; 7:6-7), as Paul passes through Macedonia before wintering in Greece."},
{y:"c. AD 56-57 (approximate)", b:"Aegean years", t:"Romans written from Corinth (Cenchreae)", r:["Romans 16:1-2","Romans 15:24"], n:"Phoebe of Cenchreae carries the letter; Paul is about to deliver the collection to Jerusalem, then hopes to reach Rome and Spain (Romans 15:23-25)."},
{y:"c. AD 57-58 (approximate)", b:"Aegean years", t:"Farewell at Miletus; arrest in Jerusalem", r:["Acts 20:17-23","Acts 21:33"], n:"The Ephesian elders are summoned to Miletus (Acts 20:17); days later a temple riot ends in Paul's seizure and Roman custody in Jerusalem."},
{y:"c. AD 58-60 (approximate)", b:"Imprisonment years", t:"Two years in custody at Caesarea", r:["Acts 24:27","Acts 23:23"], n:"Felix keeps Paul bound for two years (Acts 24:27), then Festus succeeds him; the appeal to Caesar (Acts 25:11) sets the voyage to Rome in motion."},
{y:"c. AD 60-61 (approximate)", b:"Imprisonment years", t:"Voyage to Rome and shipwreck at Malta", r:["Acts 27:1","Acts 28:1-2"], n:"After the appeal (Acts 25:12) Paul sails under guard, survives shipwreck on Malta, and reaches Rome, where Acts ends with him preaching openly (Acts 28:16-31)."},
{y:"c. AD 60-62 (approximate)", b:"Imprisonment years", t:"Philippians written from imprisonment in Rome", r:["Acts 28:16","Philippians 1:12-13","Philippians 2:25"], n:"Paul's chains, news from Philippi, and Epaphroditus's gift frame the letter (Philippians 1:7; 4:18); Rome (Acts 28) is the mainstream setting, though Ephesus or Caesarea are also proposed and would move the date earlier."},
{y:"c. AD 60-62 (approximate)", b:"Imprisonment years", t:"Colossians, Philemon and Ephesians written from imprisonment", r:["Colossians 1:1","Philemon 1:1","Ephesians 1:1","Acts 28:16"], n:"Tychicus carries Colossians and Ephesians (Colossians 4:7; Ephesians 6:21) and Onesimus is with Paul (Philemon 1:10); Ephesians' direct authorship and first hearers are debated, but it is traditionally grouped with these prison letters."},
{y:"c. AD 62-65 (approximate)", b:"Imprisonment years", t:"Titus written after Paul's release (traditional placement)", r:["Titus 1:5"], n:"Acts ends c. AD 62, so this dating rests on Titus being left in Crete (Titus 1:5) and on tradition of a release; many scholars place the Pastorals later or question direct Pauline authorship."},
{y:"c. AD 62-66 (approximate)", b:"Imprisonment years", t:"1 Timothy written from Macedonia (traditional placement)", r:["1 Timothy 1:3"], n:"Paul asks Timothy to remain at Ephesus (1 Timothy 1:3), implying a later mission beyond Acts; the date follows the release hypothesis and its order relative to Titus is uncertain."},
{y:"c. AD 64-67 (approximate)", b:"Imprisonment years", t:"2 Timothy written from final imprisonment in Rome", r:["2 Timothy 4:6-8","2 Timothy 4:11"], n:"Paul expects his death soon, with Luke alone beside him (2 Timothy 4:6; 4:11); a final Roman imprisonment under Nero is inferred from the letter, not narrated in Acts."},
{y:"c. AD 64-68 (approximate)", b:"Imprisonment years", t:"Tradition: Paul's martyrdom in Rome", r:["2 Timothy 4:18"], n:"No canonical text narrates Paul's death; the c. AD 64-68 window follows church tradition placing it under Nero, and is held loosely."}
];
function chronEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function chronChip(ref) {
  return NTApp.refChip ? NTApp.refChip(ref) : chronEsc(ref);
}
var CHRON_BOOK_NAMES = {
  ROM: "Romans", "1CO": "1 Corinthians", "2CO": "2 Corinthians", GAL: "Galatians",
  EPH: "Ephesians", PHP: "Philippians", COL: "Colossians", "1TH": "1 Thessalonians",
  "2TH": "2 Thessalonians", "1TI": "1 Timothy", "2TI": "2 Timothy", TIT: "Titus", PHM: "Philemon"
};
function chronFold(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
function chronMatches(e, book) {
  if (!book) return false;
  var id = String(book).toUpperCase();
  if (NTApp.resolveBookId) { var rid = NTApp.resolveBookId(book); if (rid) id = rid; }
  var byRef = (e.r || []).some(function (r) { var p = NTApp.parseRef ? NTApp.parseRef(r) : null; return p && p.book === id; });
  if (byRef) return true;
  var name = CHRON_BOOK_NAMES[id];
  if (!name) return false;
  var title = " " + String(e.t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ") + " ";
  return title.indexOf(" " + name.toLowerCase() + " ") >= 0;
}
NTApp.chronologyHtml = function (book) {
  var h = "<div class='paul-chronology'><p class='chron-note'>All dates are approximate era labels, not exact years; each note gives its dating basis.</p>";
  var band = null, inList = false;
  (NTApp.PAUL_CHRONOLOGY || []).forEach(function (e) {
    if (e.b && e.b !== band) {
      if (inList) h += "</ol>";
      h += "<h4 class='chron-era'>" + chronEsc(e.b) + "</h4><ol class='chron-list'>";
      band = e.b; inList = true;
    }
    var refs = (e.r || []).map(chronChip).join(" ");
    h += "<li class='chron-event" + (chronMatches(e, book) ? " chron-match" : "") + "'>" +
      "<span class='chron-year'>" + chronEsc(e.y) + "</span> " +
      "<b class='chron-title'>" + chronEsc(e.t) + "</b> " +
      "<span class='chron-refs'>" + refs + "</span>" +
      "<p class='chron-desc'>" + chronEsc(e.n) + "</p></li>";
  });
  if (inList) h += "</ol>";
  return h + "</div>";
};
