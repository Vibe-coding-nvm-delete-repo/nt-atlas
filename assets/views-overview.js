"use strict";
/* Overview view: totals, continue-reading, book grid by group, size chart, timeline, list hooks. */
window.NTApp = window.NTApp || {};
function totalVerses() {
  return NTApp.NT_ORDER.reduce(function (a, id) { return a + NTApp.vcount(id); }, 0);
}
function totalChapters() {
  return NTApp.NT_ORDER.reduce(function (a, id) { return a + NTApp.chapterCount(id); }, 0);
}
function totalRead() {
  return Object.keys(NTApp.S.read).length;
}
function dailyVerse() {
  var now = new Date();
  var start = new Date(now.getFullYear(), 0, 0);
  var doy = Math.floor((now - start) / 86400000);
  return NTApp.KEY_VERSES[doy % NTApp.KEY_VERSES.length];
}
function heroHtml() {
  var ref = dailyVerse();
  var p = NTApp.parseRef(ref);
  var txt = p ? NTApp.verseText(p.book, p.ch, p.v) : "";
  var last = NTApp.S.last;
  var h = "<div class='hero'><div class='hero-grid'><div>" +
    "<h2 tabindex='-1'>Everything in the New Testament, made visible.</h2>" +
    "<p class='hero-sub'>Every book, chapter, teaching, character, and place - with scholar-guided summaries and tools that help it stick.</p>" +
    "<div class='row'><button type='button' class='btn primary ov-start'>" + NTApp.icon("read") + "Start reading</button>" +
    "<button type='button' class='btn tonal ov-quiz'>" + NTApp.icon("refresh") + "Quiz me</button></div>" +
    "<div class='statrow'>" +
    "<span class='statpill'>27 <span>books</span></span><span class='statpill'>260 <span>chapters</span></span>" +
    "<span class='statpill'>" + totalVerses().toLocaleString() + " <span>verses</span></span>" +
    "<span class='statpill'>" + NTApp.icon("flame") + " " + NTApp.streakDays() + " <span>day streak</span></span></div>" +
    "<div class='daily'><span class='ref'>Verse of the day - " + NTApp.esc(ref) + "</span>" +
    "<p class='txt'>" + NTApp.esc(txt) + "</p>" +
    "<button type='button' class='btn tonal' id='dailyCopy'>" + NTApp.icon("copy") + "Copy verse</button> " +
    (last && NTApp.bookById(last.book) ? "<button type='button' class='btn' id='resumeBtn'>Continue: " +
      NTApp.esc(NTApp.bookById(last.book).name + " " + last.ch) + "</button>" : "") +
    "</div></div><div>" + NTApp.illo("hero") + "</div></div></div>";
  return h;
}
function planTodayHtml() {
  var start = NTApp.S.planStart && NTApp.S.planStart["90"];
  if (!start || typeof planDays !== "function") {
    return "<p class='muted'>No plan started yet.</p><button type='button' class='btn tonal' id='todayPlanBtn'>Start a reading plan</button>";
  }
  var idx = Math.min(90, Math.floor((Date.now() - start) / 86400000) + 1);
  var day = planDays(90)[idx - 1] || [];
  var label = day.map(function (x) { var p = x.split("|"); return NTApp.bookById(p[0]).name + " " + p[1]; }).join(", ");
  var first = day[0] ? day[0].split("|") : null;
  var btn = first ? "<button type='button' class='btn tonal' id='todayReadBtn' data-book='" + first[0] + "' data-ch='" + first[1] + "'>" + NTApp.icon("read") + "Read today's chapters</button>" : "";
  return "<p><b>Day " + idx + " of 90</b><br><span class='muted'>" + NTApp.esc(label) + "</span></p>" + btn;
}
function todayCard() {
  var pct = Math.round(totalRead() / totalChapters() * 100);
  var due = NTApp.dueInfo();
  var dueTxt = due.due > 0 ? due.due + " card(s) due now" :
    (due.nextInMins ? "Next card in about " + due.nextInMins + " min" : "No cards yet");
  var h = "<div class='card'><h3>Today</h3>" +
    "<div class='progress' aria-hidden='true'><div style='width:" + pct + "%'></div></div>" +
    "<p class='muted' style='margin:6px 0 14px'>" + totalRead() + " of " + totalChapters() + " chapters read (" + pct + "%) - " +
    NTApp.readLast7() + " in the last 7 days.</p>" +
    "<div class='three'><div><p><b>" + NTApp.icon("refresh") + " " + NTApp.esc(dueTxt) + "</b></p>" +
    "<button type='button' class='btn tonal' id='todayMemoBtn'>Go to flashcards</button></div>" +
    "<div><p><b>" + NTApp.icon("flame") + " " + NTApp.streakDays() + "-day streak</b></p>" +
    "<p class='muted'>Chapters read this week: " + NTApp.readLast7() + ".</p></div>" +
    "<div><p><b>" + NTApp.icon("calendar") + " Reading plan</b></p>" + planTodayHtml() + "</div></div></div>";
  return h;
}
function bookCard(b) {
  var read = NTApp.readCount(b.id);
  var total = NTApp.chapterCount(b.id);
  var pct = total ? Math.round(read / total * 100) : 0;
  var doneBadge = read === total ? " <span class='badge done'>Finished</span>" : "";
  var bar = read > 0 ? "<span class='bookprog'><span style='width:" + pct + "%'></span></span>" : "";
  return "<button type='button' class='bookcard' data-open='" + b.id + "'><span><span class='bname'>" + NTApp.esc(b.name) + doneBadge + "</span>" +
    "<span class='bmeta'>" + total + " chapters - " + NTApp.vcount(b.id).toLocaleString() + " verses - " + read + "/" + total + " read<br>" +
    NTApp.esc(b.audience) + "</span>" + bar + "</span><span class='chev'>" + NTApp.icon("arrowR") + "</span></button>";
}
var GROUP_ICONS = { "Gospels": "crown", "History": "flame", "Paul's letters": "mail", "General letters": "users", "Prophecy": "sun" };
function booksCard() {
  var h = "<div class='card'><h3>The 27 books, by group</h3>";
  NTApp.GROUPS.forEach(function (g) {
    h += "<p style='margin:14px 0 6px'><b>" + NTApp.icon(GROUP_ICONS[g] || "read") + " " + NTApp.esc(g) + "</b> <span class='muted'>" +
      NTApp.esc(NTApp.GROUP_HOOKS[g]) + "</span></p><div class='grid'>";
    NTApp.BOOKS.filter(function (b) { return b.group === g; }).forEach(function (b) { h += bookCard(b); });
    h += "</div>";
  });
  return h + "</div>";
}
function sizeCard() {
  var sorted = NTApp.BOOKS.slice().sort(function (a, b) { return NTApp.vcount(b.id) - NTApp.vcount(a.id); });
  var max = NTApp.vcount(NTApp.NT_ORDER[2]); /* Luke, the longest book */
  var h = "<div class='card'><h3>How long is each book? (verses)</h3><p class='muted'>Longest first. Luke is the longest; Philemon, 2 and 3 John are postcards.</p>";
  sorted.forEach(function (b) {
    var w = Math.max(2, Math.round(NTApp.vcount(b.id) / max * 100));
    h += "<div class='bar-row'><span>" + NTApp.esc(b.name) + "</span>" +
      "<span class='bar-track'><span class='bar-fill' style='width:" + w + "%'></span></span>" +
      "<span class='muted'>" + NTApp.vcount(b.id).toLocaleString() + "</span></div>";
  });
  return h + "</div>";
}
function timelineCard() {
  var h = "<div class='card'><h3>Timeline: from Bethlehem to Patmos (roughly 100 years)</h3><div class='scrollx'><div class='tl-wrap'><div class='tl'><div class='tl-line'></div>";
  NTApp.TIMELINE.forEach(function (t, i) {
    var left = 4 + (i / (NTApp.TIMELINE.length - 1)) * 92;
    var side = i % 2 === 0 ? "up" : "down";
    h += "<div class='tl-ev " + side + "' style='left:" + left + "%'><div class='tl-dot'></div>" +
      "<div class='tl-lab'><b>" + NTApp.esc(t[0]) + "</b><div class='muted'>" + NTApp.esc(t[1]) + "</div></div></div>";
  });
  h += "</div></div></div><p class='muted'>Labels alternate above and below the line so nothing overlaps. On a phone this scrolls sideways, or stacks vertically on narrow screens. Dates are the usual scholarly ranges, not certainties.</p></div>";
  return h;
}
function listCard() {
  return "<div class='card'><h3>Learn the list in 2 minutes</h3>" +
    "<p class='biglist'>Matthew, Mark, Luke, John, Acts, Romans, 1-2 Corinthians, Galatians, Ephesians, Philippians, Colossians, 1-2 Thessalonians, 1-2 Timothy, Titus, Philemon, Hebrews, James, 1-2 Peter, 1-2-3 John, Jude, Revelation.</p>" +
    "<p class='muted'>Memory hooks: <b>4 Gospels, 1 History (Acts), 13 Paul letters (Romans through Philemon), 8 General letters (Hebrews through Jude), 1 Prophecy (Revelation).</b> In Paul's middle four: <b>E</b>ach <b>P</b>erson <b>C</b>omes <b>P</b>repared (Ephesians, Philippians, Colossians, Philemon).</p>" +
    "<div class='row'><button type='button' class='btn ov-quiz'>Quiz me on the list</button>" +
    "<button type='button' class='btn primary ov-start'>Start reading: Matthew 1</button></div></div>";
}
function wireOverviewButtons(el) {
  var resume = el.querySelector("#resumeBtn");
  if (resume) resume.addEventListener("click", function () { NTApp.openBook(NTApp.S.last.book, NTApp.S.last.ch); });
  el.querySelectorAll(".ov-start").forEach(function (b) { b.addEventListener("click", function () { NTApp.openBook("MAT", 1); }); });
  el.querySelectorAll(".ov-quiz").forEach(function (b) { b.addEventListener("click", function () { NTApp.switchView("memorize"); }); });
  var daily = el.querySelector("#dailyCopy");
  if (daily) daily.addEventListener("click", function () {
    var ref = dailyVerse();
    var p = NTApp.parseRef(ref);
    if (!p) return;
    var text = ref + " - " + NTApp.verseText(p.book, p.ch, p.v) + " (Berean Standard Bible)";
    NTApp.copyText(text).then(function (ok) { NTApp.toast(ok ? "Verse copied" : "Copy failed in this browser"); });
  });
  var memo = el.querySelector("#todayMemoBtn");
  if (memo) memo.addEventListener("click", function () { NTApp.switchView("memorize"); });
  var planBtn = el.querySelector("#todayPlanBtn");
  if (planBtn) planBtn.addEventListener("click", function () { NTApp.switchView("plans"); });
  var readBtn = el.querySelector("#todayReadBtn");
  if (readBtn) readBtn.addEventListener("click", function () { NTApp.openBook(readBtn.dataset.book, +readBtn.dataset.ch); });
}
NTApp.renderOverview = function () {
  var el = document.getElementById("view-overview");
  el.innerHTML = heroHtml() + todayCard() + booksCard() + sizeCard() + timelineCard() + listCard();
  el.querySelectorAll("[data-open]").forEach(function (b) {
    b.addEventListener("click", function () { NTApp.openBook(b.dataset.open, 1); });
  });
  wireOverviewButtons(el);
};
