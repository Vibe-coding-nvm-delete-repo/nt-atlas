"use strict";
/* "What am I missing?" view: translation honesty, text notes, reading letters, places, free resources, habits, and data export/import. */
window.NTApp = window.NTApp || {};
function section(title, bodyHtml) {
  return "<div class='card'><h3>" + title + "</h3>" + bodyHtml + "</div>";
}
function translationCard() {
  return section("1. The translation choice (and its honest trade-off)",
    "<p>This app uses the <b>Berean Standard Bible (BSB)</b>: modern English, easy to read, translated from the best Greek manuscripts (the NA28 critical text family, the same base used by modern scholarly translations). It is also <b>free to copy and share</b>, which is why every verse can live in this one offline folder.</p>" +
    "<p>If you want the most trusted print translation, scholars and churches most often name the <b>ESV</b> (essentially literal, very readable) and the <b>NRSVue</b> (the scholarly standard, slightly more formal). The <b>CSB</b> sits between them. Those are copyrighted, so their full text cannot be bundled here; read them free in portions at BibleGateway or in the YouVersion app, and use this file for the offline atlas, search and memory work. For most verses BSB and ESV say nearly the same thing.</p>");
}
function verseCountCard() {
  return section("2. Why verse counts differ (16 verses)",
    "<p>You may own a Bible with 7,957 New Testament verses; this translation has <b>7,941</b>. The difference is not missing pages. Older printed Greek texts (Textus Receptus, behind the King James) include about 16 longer readings that the oldest manuscripts do not have: for example an angel stirring the water in John 5:4, a short prayer added in Matthew 18:11, and the famous 'three that bear record in heaven' at 1 John 5:7 (inside verse 7, so it changes wording, not the count). Modern translations follow the older manuscripts and drop or bracket those spots. Mark's longer ending (16:9-20) and John 7:53-8:11 are included here, as in most modern Bibles. Nothing doctrinal hinges on any of these 16.</p>");
}
function lettersCard() {
  return section("3. Reading the letters back-to-front is normal",
    "<p>The epistles were letters first: greetings, thanks, main teaching, personal requests at the end. When a letter confuses you, ask: <b>Who wrote it, to whom, in what trouble, and what is the one main point?</b> Dates and authorship for a few books (Hebrews' author is unnamed; 2 Peter is debated even among faithful scholars) are honestly ranges here, not fake certainty. Disagreement among good scholars is a feature of the data, not a bug.</p>" +
    "<p>Per-chapter commentary does not exist in this app beyond each book's outline headings and scholar summary. For verse-by-verse depth, follow the named commentaries (Keener on background customs, Carson/Fee/Moo/France on the text) in a library or app.</p>");
}
function placesCard() {
  return section("4. Places and journeys worth picturing",
    "<p><b>Jesus:</b> Bethlehem (birth), Nazareth (hometown that rejected him, Luke 4), Capernaum (his Galilee base), Jerusalem (temple, cross). Galilee in the north, Judea in the south, Samaria in between: the shortcut Jews avoided, which is why the Samaritan stories land.</p>" +
    "<p><b>Paul:</b> Damascus (conversion), Antioch (first church that sent missionaries), then three loops around the Aegean (Galatia, Macedonia, Achaia), shipwreck (Acts 27), Rome. Read Acts 13-28 as a travel diary and the letters slot into its stops.</p>");
}
function resourcesCard() {
  return section("5. Free next-step resources (real, no paywall for basics)",
    "<ul>" +
    "<li><b>Berean.Bible / BibleHub</b>: this same BSB text with interlinear Greek word-by-word and Strong's numbers.</li>" +
    "<li><b>STEP Bible (stepbible.org)</b>: free scholarly tool with Greek/Hebrew and commentaries.</li>" +
    "<li><b>Blue Letter Bible</b>: Strong's lexicon entries for the Greek words in the Memorize tab.</li>" +
    "<li><b>N.T. Wright's free videos/lectures and Craig Keener's IVP Background Commentary</b> (library or purchase) for first-century customs behind each passage.</li>" +
    "<li><b>YouVersion Bible App</b>: ESV/NRSVue/CSB free reading and audio plans.</li></ul>" +
    "<p class='muted'>Commentary summaries in the Read tab point to real scholars (Carson, Keener, Fee, France, Moo, Bock, Beale and others) but are this app's own short summaries. Always check the originals for study you will teach or publish.</p>");
}
function habitsCard() {
  return section("6. Habits that make it stick (the part most people skip)",
    "<ul>" +
    "<li><b>Read the letter's ending first</b> (greetings and requests reveal the situation), then chapter 1.</li>" +
    "<li><b>One chapter, one sentence:</b> after reading, say its main point in 10 words. The outline headings in Read help.</li>" +
    "<li><b>Listen while you walk:</b> the Listen button reads the chapter aloud with your device voice.</li>" +
    "<li><b>Memorize by book:</b> finish one book's key verse (Memorize tab), then move on. Star verses while reading to grow your own deck.</li>" +
    "<li><b>Back up your progress:</b> export below before changing browsers or phones.</li>" +
    "<li><b>Print:</b> this page prints cleanly (Ctrl+P): navigation and buttons are hidden, chapter text is not.</li></ul>");
}
function dataCard() {
  return section("7. Your data (backup and restore)",
    "<p class='muted'>Cards, stars, read marks, plans, chapter notes and journal live only in this browser. Export a backup file, keep it somewhere safe, and import it on a new device or browser to restore. Tick Merge to combine two backups instead of replacing: progress from both devices is kept, and the stronger flashcard schedule wins per verse.</p>" +
    "<div class='row'><button type='button' class='btn' id='exportBtn'>Export backup (JSON)</button>" +
    "<label class='btn' for='importFile' style='display:inline-flex;align-items:center'>Import backup</label>" +
    "<input type='file' id='importFile' accept='application/json,.json' hidden>" +
    "<label class='muted'><input type='checkbox' id='mergeImport'> Merge with current progress (keep both)</label></div>" +
    "<p class='muted' id='dataMsg' aria-live='polite'></p>");
}
NTApp.renderMissing = function () {
  var el = document.getElementById("view-missing");
  el.innerHTML = "<h2 tabindex='-1'>What else am I missing?</h2>" +
    translationCard() + verseCountCard() + lettersCard() + placesCard() + resourcesCard() + habitsCard() + dataCard();
  wireData(el);
};
function wireExport(el, msg) {
  el.querySelector("#exportBtn").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify(NTApp.S, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "nt-atlas-backup.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    msg.textContent = "Backup downloaded.";
  });
}
function validBackupShape(parsed) {
  return !!parsed && typeof parsed === "object" && !Array.isArray(parsed) &&
    !!parsed.cards && typeof parsed.cards === "object" && !Array.isArray(parsed.cards);
}
function applyImport(parsed, msg, merge) {
  var incoming = NTApp.normalizeStore(parsed);
  NTApp.S = merge ? NTApp.mergeStore(NTApp.S, incoming) : incoming;
  NTApp.persist();
  if (NTApp.updateOverallProgress) NTApp.updateOverallProgress();
  NTApp.state.pendingQuiz = null;
  NTApp.state.reviewAnyway = false;
  if (NTApp.applyUiPrefs) NTApp.applyUiPrefs();
  msg.textContent = NTApp.storeOK
    ? (merge ? "Backup merged into your current progress and saved." : "Backup imported and saved. Theme and font re-applied.")
    : "Imported in memory, but saving failed - see the warning at the top.";
  NTApp.toast(merge ? "Backup merged" : "Backup imported");
}
function wireImport(el, msg) {
  el.querySelector("#importFile").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 2000000) {
      msg.textContent = "Import failed: file is over 2 MB. Nothing was changed.";
      return;
    }
    file.text().then(function (text) {
      try {
        var parsed = JSON.parse(text);
        if (!validBackupShape(parsed)) throw new Error("not an NT Atlas backup");
        /* normalizeStore drops malformed fields and invalid favorites, so a corrupt or crafted backup cannot crash the app or inject markup. */
        var mergeBox = el.querySelector("#mergeImport");
        applyImport(parsed, msg, !!(mergeBox && mergeBox.checked));
      } catch (err) {
        msg.textContent = "Import failed: that file is not a valid NT Atlas backup (" + err.message + "). Nothing was changed.";
      }
    }).catch(function (err) {
      msg.textContent = "Import failed: could not read that file (" + err.message + "). Nothing was changed.";
    });
  });
}
function wireData(el) {
  var msg = el.querySelector("#dataMsg");
  wireExport(el, msg);
  wireImport(el, msg);
}
