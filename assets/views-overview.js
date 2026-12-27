"use strict";
/* Overview view: totals, continue-reading, book grid by group, size chart, timeline, list hooks. */
window.NTApp = window.NTApp || {};
function rT(key, fallback) { if (typeof NTApp.t !== "function") return fallback; var v = NTApp.t(key); return v && v !== key ? v : fallback; }
/* US-070 (overview scope): hero is informative here; the other illustrations.js
   scenes are decorative whenever this view uses them. Icons from NTApp.icon()
   already carry aria-hidden and always sit beside a text label. */
NTApp.ILLO_ALT = {
  hero: "Illustration of an open hilltop scene with a bright star above it, suggesting the light of the New Testament story.",
  dove: "Illustration of a dove in flight.",
  lampstand: "Illustration of a seven-branched lampstand with lit lamps.",
  scroll: "Illustration of an open scroll with lines of writing."
};
function overviewIllo(name) {
  var svg = NTApp.illo(name), alt = name === "hero" ? rT("overview.illoHero", NTApp.ILLO_ALT[name]) : NTApp.ILLO_ALT[name];
  if (name === "hero" && alt) return svg.replace('aria-hidden="true"', 'role="img" aria-label="' + NTApp.esc(alt) + '"');
  return svg; /* decorative: illustrations.js svg keeps aria-hidden="true" */
}
/* US-073: pref key ui.simpleHome (boolean, default off; whitelisted in state.js). */
function simpleHomeOn() { return !!(NTApp.S && NTApp.S.ui && NTApp.S.ui.simpleHome === true); }
NTApp.simpleHomeOn = simpleHomeOn;
/* US-108: kids bands must not see broken-streak copy on Overview. Hide the
   reset message, streak pills, and freeze counts when the minors API says
   to suppress; absent API (or any error) shows as today. */
function ovStreakSuppressed() {
  try { return typeof NTApp.brokenStreakSuppressedForMinor === "function" && !!NTApp.brokenStreakSuppressedForMinor(); } catch (e) { return false; }
}
function lastChapter() {
  var l = NTApp.S && NTApp.S.last;
  return l && NTApp.bookById && NTApp.bookById(l.book) ? { book: l.book, ch: l.ch || 1 } : { book: "MAT", ch: 1 };
}
function clickSpeakGuarded(left) {
  var b = document.getElementById("speakBtn");
  try {
    if (b && b.click) { b.click(); return; }
    if (typeof NTApp.toggleSpeak === "function") { NTApp.toggleSpeak(b); return; }
    if (typeof toggleSpeak === "function") { toggleSpeak(b); return; }
  } catch (e) { return; }
  if (left > 0) window.setTimeout(function () { clickSpeakGuarded(left - 1); }, 50); else if (NTApp.toast) NTApp.toast(rT("overview.listenUnavailable", "Listen is not available right now — open a chapter and tap Listen."));
}
/* US-125 welcome back: after an absence of 14+ days, the overview opens
   with last position, streak, and a single one-day catch-up step. The
   absence is measured from the last overview visit day stored in
   localStorage ("nt-atlas-lastvisit", updated on every overview render
   after the card is computed); when no stored day exists yet, the most
   recent activityDays entry before today is the fallback. The stored
   day wins when present so the card shows once, not on every render. */
var WB_KEY = "nt-atlas-lastvisit", WB_MIN_GAP = 14;
function wbTodayKey() {
  if (typeof NTApp.todayKey === "function") { try { return NTApp.todayKey(); } catch (e) { /* fall through */ } }
  var d = new Date();
  function p2(n) { return n < 10 ? "0" + n : String(n); }
  return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
}
function wbDayNumber(key) {
  if (typeof key !== "string") return null;
  var parts = key.split("-");
  if (parts.length !== 3) return null;
  var y = +parts[0], m = +parts[1], d = +parts[2];
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  var dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return Math.round(dt.getTime() / 86400000);
}
function wbStoredDay() {
  try { return typeof localStorage !== "undefined" ? localStorage.getItem(WB_KEY) : null; } catch (e) { return null; }
}
function wbTouchLastVisit() {
  NTApp._wbTouchedDay = wbTodayKey();
  try { if (typeof localStorage !== "undefined") localStorage.setItem(WB_KEY, NTApp._wbTouchedDay); } catch (e) { /* in-memory day still suppresses repeats this session */ }
}
function wbLastActivityDay() {
  var days = (NTApp.S && NTApp.S.activityDays) || [], todayNum = wbDayNumber(wbTodayKey()), best = null, bestNum = null;
  days.forEach(function (d) {
    var n = wbDayNumber(d);
    if (n !== null && todayNum !== null && n < todayNum && (bestNum === null || n > bestNum)) { bestNum = n; best = d; }
  });
  return best;
}
function wbGapDays() {
  var todayNum = wbDayNumber(wbTodayKey());
  if (todayNum === null) return null;
  if (NTApp._wbTouchedDay === wbTodayKey()) return 0;
  var sd = wbDayNumber(wbStoredDay()), ad = wbDayNumber(wbLastActivityDay());
  var ref = (sd !== null && ad !== null) ? (sd >= ad ? wbStoredDay() : wbLastActivityDay()) : (sd !== null ? wbStoredDay() : wbLastActivityDay());
  var refNum = wbDayNumber(ref);
  if (refNum === null) return null;
  var gap = todayNum - refNum;
  return gap >= 0 ? gap : null;
}
function wbLeftOff() {
  var l = NTApp.S && NTApp.S.last;
  if (!l || !Number.isInteger(+l.ch) || +l.ch < 1 || !NTApp.bookById || !NTApp.bookById(l.book)) return null;
  return { book: l.book, ch: +l.ch, label: NTApp.bookById(l.book).name + " " + (+l.ch) };
}
function wbStreak() {
  try { return typeof NTApp.streakDays === "function" ? NTApp.streakDays() : 0; } catch (e) { return 0; }
}
function wbDueCount() {
  try { return typeof NTApp.dueInfo === "function" ? (NTApp.dueInfo().due || 0) : 0; } catch (e) { return 0; }
}
function wbCatchUpText(info) {
  var tail = rT("overview.catchUpTail", " — missed days do not need doubling up.");
  if (info.due > 0) return rT("overview.catchUpDuePre", "Review today's ") + info.due + rT("overview.catchUpDueCardMid", " due card") + (info.due === 1 ? "" : rT("overview.pluralS", "s")) + rT("overview.catchUpDueSuffix", " — one short session is the whole catch-up") + tail;
  if (NTApp.S.planStart && NTApp.S.planStart["90"]) return rT("overview.catchUpPlan", "Pick up today's reading in the plan card below") + tail;
  if (info.leftOff) return rT("overview.catchUpLeftOffPre", "Read one chapter from where you left off (") + NTApp.esc(info.leftOff.label) + rT("overview.catchUpLeftOffSuffix", ")") + tail;
  return rT("overview.catchUpStart", "Start with one short chapter") + tail;
}
function welcomeBackInfo() {
  var gap = wbGapDays();
  if (gap === null || gap < WB_MIN_GAP) return { show: false, gap: gap };
  return { show: true, gap: gap, leftOff: wbLeftOff(), streak: wbStreak(), due: wbDueCount() };
}
NTApp.welcomeBackInfo = welcomeBackInfo;
function welcomeBackHtml() {
  var info = welcomeBackInfo();
  if (!info.show) return "";
  var leftTxt = info.leftOff ? rT("overview.leftOffPre", " You left off at <b>") + NTApp.esc(info.leftOff.label) + rT("overview.leftOffSuffix", "</b>.") : rT("overview.notStartedYet", " You had not started a chapter yet.");
  var aliveMid = rT("overview.streakAliveMid", "-day streak</b> is still going — one chapter or review today keeps it alive.");
  var aliveTail = aliveMid.slice(aliveMid.indexOf("</b>"));
  if (aliveTail === aliveMid) aliveTail = "</b> is still going — one chapter or review today keeps it alive.";
  var streakTxt = ovStreakSuppressed() ? ""
    : info.streak === 1
    ? rT("overview.streakAlivePre", " Your <b>") + rT("overview.dayStreakOne", "1 day streak") + aliveTail
    : info.streak > 0
    ? rT("overview.streakAlivePre", " Your <b>") + info.streak + aliveMid
    : rT("overview.streakReset", " Your streak has reset — no penalty, just start again today.");
  var contLabel = info.leftOff ? rT("overview.continuePre", "Continue: ") + info.leftOff.label : rT("overview.startReading", "Start reading");
  var memoBtn = info.due > 0 ? " <button type='button' class='btn tonal' id='welcomeMemoBtn'>" + NTApp.icon("refresh") + rT("overview.reviewDueCards", "Review due cards") + "</button>" : "";
  return "<div class='card welcome-back' id='welcomeBackCard'><h3>" + rT("overview.welcomeBack", "Welcome back") + "</h3>" +
    rT("overview.awayPre", "<p>You've been away <b>") + info.gap + rT("overview.dayWord", " day") + (info.gap === 1 ? "" : rT("overview.pluralS", "s")) + rT("overview.awaySuffix", "</b>.") + leftTxt + streakTxt + "</p>" +
    rT("overview.catchUpHeadingPre", "<p><b>One missed-day catch-up:</b> ") + wbCatchUpText(info) + "</p>" +
    "<div class='row'><button type='button' class='btn primary' id='welcomeContinueBtn'>" + NTApp.icon("read") + NTApp.esc(contLabel) + "</button>" +
    memoBtn + " <button type='button' class='btn' id='welcomeDismissBtn'>" + rT("overview.dismiss", "Dismiss") + "</button></div></div>";
}
NTApp.welcomeBackHtml = welcomeBackHtml;
/* US-091: on-open due banner; "Later" sets NTApp._dueBannerDismissed for this session only (in-memory, never persisted — a reload shows it again while cards remain due). */
function dueBannerHtml() { var due = wbDueCount(); if (NTApp._dueBannerDismissed || due <= 0 || simpleHomeOn()) return ""; return "<div class='card due-banner' id='dueBannerCard'><p><b>" + NTApp.icon("refresh") + " " + (due === 1 ? rT("overview.cardDueOne", "1 card due") : due + rT("overview.cardsDueSuffix", " cards due")) + "</b></p><div class='row'><button type='button' class='btn primary' id='dueReviewBtn' style='min-height:44px'>" + rT("overview.reviewNow", "Review now") + "</button> <button type='button' class='btn' id='dueLaterBtn' style='min-height:44px'>" + rT("overview.later", "Later") + "</button></div></div>"; }
NTApp.dueBannerHtml = dueBannerHtml;
function wireWelcomeBackButtons(el) {
  var cont = el.querySelector("#welcomeContinueBtn");
  if (cont) cont.addEventListener("click", function () {
    var l = wbLeftOff();
    NTApp.openBook(l ? l.book : "MAT", l ? l.ch : 1);
  });
  var memo = el.querySelector("#welcomeMemoBtn");
  if (memo) memo.addEventListener("click", function () { NTApp.switchView("memorize"); });
  var dismiss = el.querySelector("#welcomeDismissBtn");
  if (dismiss) dismiss.addEventListener("click", function () {
    var card = el.querySelector("#welcomeBackCard");
    if (card && card.parentNode && card.parentNode.removeChild) card.parentNode.removeChild(card);
  });
}
function simpleHomeHtml() {
  var on = simpleHomeOn(), t = lastChapter();
  var book = NTApp.bookById ? NTApp.bookById(t.book) : null;
  var h = "<div class='card simple-home'><h2 style='font-size:20px;font-weight:650;letter-spacing:-.015em;margin:6px 0 8px'>" + rT("overview.simpleHome", "Simple home") + "</h2>" +
    "<label style='display:flex;align-items:center;gap:10px;min-height:44px;font-size:1.05rem;cursor:pointer'>" +
    "<input type='checkbox' id='simpleHomeChk' style='width:24px;height:24px;flex:0 0 auto'" + (on ? " checked" : "") + ">" + rT("overview.simpleHomeScreen", " Simple home screen") + "</label>";
  if (!on) return h + "<p class='muted'>" + rT("overview.simpleHomeOff", "Turn this on for three large buttons: Read, Look Up, and Listen.") + "</p></div>";
  var st = " style='min-height:56px;min-width:56px;font-size:1.2rem;padding:16px 22px'";
  return h + "<div class='row' role='group' aria-label='" + rT("overview.simpleHomeActionsAria", "Simple home actions") + "'>" +
    "<button type='button' class='btn primary' id='simpleReadBtn'" + st + " aria-label='" + rT("overview.readAriaPre", "Read ") + NTApp.esc(book ? book.name + " " + t.ch : "Matthew 1") + "'>" + NTApp.icon("read") + rT("view.read", "Read") + "</button>" +
    "<button type='button' class='btn primary' id='simpleLookupBtn'" + st + ">" + NTApp.icon("search") + rT("overview.lookUp", "Look Up") + "</button>" +
    "<button type='button' class='btn primary' id='simpleListenBtn'" + st + " aria-label='" + rT("overview.listenAriaPre", "Listen to ") + NTApp.esc(book ? book.name + " " + t.ch : "Matthew 1") + "'>" + NTApp.icon("volume") + rT("action.listen", "Listen") + "</button>" +
    "</div></div>";
}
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
var ovDailyTried = {};
function ovEnsureDailyBook(cb) { var p = null; try { p = NTApp.parseRef(dailyVerse()); } catch (e) { p = null; } if (!p || !NTApp.loadBookData || !NTApp.bookDataLoaded || NTApp.bookDataLoaded(p.book) || ovDailyTried[p.book]) { cb(); return; } ovDailyTried[p.book] = true; NTApp.loadBookData(p.book).then(cb, function () { delete ovDailyTried[p.book]; cb(); }); }
function heroHtml() {
  var ref = dailyVerse();
  var p = NTApp.parseRef(ref);
  var txt = p ? NTApp.verseText(p.book, p.ch, p.v) : "";
  var last = NTApp.S.last;
  var streakN = NTApp.streakDays(); var streakPill = ovStreakSuppressed() ? "" : "<span class='statpill'>" + NTApp.icon("flame") + " " + (streakN === 1 ? rT("overview.dayStreakOne", "1 day streak") : streakN + " <span>" + rT("overview.dayStreak", "day streak") + "</span>") + "</span>";
  var h = "<div class='hero'><div class='hero-grid'><div>" +
    "<h2 tabindex='-1'>" + rT("overview.heroTitle", "Everything in the New Testament, made visible.") + "</h2>" +
    "<p class='hero-sub'>" + rT("overview.heroSub", "Every book, chapter, teaching, character, and place - with scholar-guided summaries and tools that help it stick.") + "</p>" +
    "<div class='row'><button type='button' class='btn primary ov-start'>" + NTApp.icon("read") + rT("overview.startReading", "Start reading") + "</button>" +
    "<button type='button' class='btn tonal ov-quiz'>" + NTApp.icon("refresh") + rT("overview.quizMe", "Quiz me") + "</button></div>" +
    "<div class='statrow'>" +
    "<span class='statpill'>27 <span>" + rT("overview.booksWord", "books") + "</span></span><span class='statpill'>260 <span>" + rT("overview.chaptersWord", "chapters") + "</span></span>" +
    "<span class='statpill'>" + totalVerses().toLocaleString() + " <span>" + rT("overview.versesWord", "verses") + "</span></span>" +
    streakPill + "</div>" +
    "<div class='daily'><span class='ref'>" + rT("overview.verseOfDayPre", "Verse of the day - ") + NTApp.esc(ref || rT("overview.notAvailableNow", "not available right now")) + "</span>" +
    "<p class='txt'>" + NTApp.esc(txt || (ref ? rT("overview.verseUnavailable", "Verse text is unavailable right now — open the passage to read it.") : rT("overview.noVerseOfDay", "No verse of the day is available right now."))) + "</p>" +
    "<button type='button' class='btn tonal' id='dailyCopy'>" + NTApp.icon("copy") + rT("overview.copyVerse", "Copy verse") + "</button> " +
    (last && NTApp.bookById(last.book) ? "<button type='button' class='btn' id='resumeBtn'>" + rT("overview.continuePre", "Continue: ") +
      NTApp.esc(NTApp.bookById(last.book).name + " " + last.ch) + "</button>" : "") +
    "</div></div><div>" + overviewIllo("hero") + "</div></div></div>";
  return h;
}
function planTodayHtml() {
  if (typeof NTApp.activePlanToday === "function") { var active = NTApp.activePlanToday(); if (active) return active; }
  var start = NTApp.S.planStart && NTApp.S.planStart["90"]; 
  if (!start || typeof planDays !== "function") {
    return "<p class='muted'>" + rT("overview.noPlanYet", "No plan started yet.") + "</p><button type='button' class='btn tonal' id='todayPlanBtn'>" + rT("overview.startPlan", "Start a reading plan") + "</button>";
  }
  var idx = Math.min(90, Math.floor((Date.now() - start) / 86400000) + 1);
  var day = planDays(90)[idx - 1] || [];
  var label = day.map(function (x) { var p = x.split("|"); return NTApp.bookById(p[0]).name + " " + p[1]; }).join(", ");
  var first = day[0] ? day[0].split("|") : null;
  var btn = first ? "<button type='button' class='btn tonal' id='todayReadBtn' data-book='" + first[0] + "' data-ch='" + first[1] + "'>" + NTApp.icon("read") + rT("overview.readTodayChapters", "Read today's chapters") + "</button>" : "";
  return "<p><b>" + rT("overview.dayPre", "Day ") + idx + rT("overview.of90Suffix", " of 90") + "</b><br><span class='muted'>" + NTApp.esc(label) + "</span></p>" + btn;
}
function recentPair(e) {
  return { b: e.b || e.book, c: Number(e.c !== undefined ? e.c : e.ch) };
}
function recentEntryOk(p) {
  if (!p.b || !NTApp.bookById || !NTApp.bookById(p.b) || !Number.isInteger(p.c) || p.c < 1) return false;
  if (typeof NTApp.chapterCount === "function" && p.c > NTApp.chapterCount(p.b)) return false;
  return true;
}
function recentEntries() {
  var list = NTApp.S.recent || [], out = [], lastKey = "";
  for (var i = 0; i < list.length && out.length < 5; i++) {
    var p = recentPair(list[i] || {});
    if (!recentEntryOk(p)) continue;
    var key = p.b + "|" + p.c;
    if (key === lastKey) continue;
    lastKey = key; out.push(p);
  }
  return out;
}
function recentHtml() {
  var btns = recentEntries().map(function (e) {
    return "<button type='button' class='chip' data-open='" + e.b + "|" + e.c + "'>" + NTApp.esc(NTApp.bookById(e.b).name + " " + e.c) + "</button>";
  }).join(" ");
  return btns ? "<div class='card'><h3>" + rT("overview.recentlyRead", "Recently read") + "</h3><p>" + btns + "</p></div>" : "<div class='card'><h3>" + rT("overview.recentlyRead", "Recently read") + "</h3><p class='muted'>" + rT("overview.noRecent", "No chapters read yet — passages you open will appear here so you can jump back to them.") + "</p><button type='button' class='btn tonal ov-start'>" + rT("overview.startReading", "Start reading") + "</button></div>";
}
function todayCard() {
  var pct = Math.round(totalRead() / totalChapters() * 100);
  var wkGoal = (NTApp.S.ui || {}).weeklyGoal || 5;
  var wk = NTApp.weeklyActiveCount();
  var wkTxt = wk + rT("overview.activeDaysMid", " distinct active days in the last 7 days (goal ") + wkGoal + rT("overview.goalParenSuffix", ")") + (wk >= wkGoal ? rT("overview.goalMet", " - goal met") : "") + (ovStreakSuppressed() ? rT("overview.periodOnly", ".") : rT("overview.freezesPre", ". ") + NTApp.freezesRemaining() + rT("overview.freezesSuffix", " streak freeze(s) remaining."));
  var streakHead = ovStreakSuppressed() ? "" : "<p><b>" + NTApp.icon("flame") + " " + (NTApp.streakDays() === 1 ? rT("overview.dayStreakOne", "1 day streak") : NTApp.streakDays() + rT("overview.dayStreakSuffix", "-day streak")) + "</b></p>";
  var due = NTApp.dueInfo();
  var dueTxt = due.due > 0 ? due.due + rT("overview.cardsDueNowSuffix", " card(s) due now") :
    (due.nextInMins ? rT("overview.nextCardPre", "Next card in about ") + due.nextInMins + rT("overview.nextCardSuffix", " min") : rT("overview.noCardsYet", "No cards yet"));
  var h = "<div class='card'><h3>" + rT("overview.todayTitle", "Today") + "</h3>" +
    "<div class='progress' aria-hidden='true'><div style='width:" + pct + "%'></div></div>" +
    "<p class='muted' style='margin:6px 0 14px'>" + totalRead() + rT("overview.ofMid", " of ") + totalChapters() + rT("overview.chaptersReadMid", " chapters read (") + pct + rT("overview.pctSuffix", "%) - ") +
    NTApp.readLast7() + rT("overview.last7Suffix", " in the last 7 days.") + "</p>" +
    "<div class='three'><div><p><b>" + NTApp.icon("refresh") + " " + NTApp.esc(dueTxt) + "</b></p>" +
    "<button type='button' class='btn tonal' id='todayMemoBtn'>" + rT("overview.goFlashcards", "Go to flashcards") + "</button></div>" +
    "<div>" + streakHead +
    "<p class='muted'>" + rT("overview.weekPre", "Chapters read this week: ") + NTApp.readLast7() + rT("overview.weekSuffix", ".<br>") + NTApp.esc(wkTxt) + "</p></div>" +
    "<div><p><b>" + NTApp.icon("calendar") + rT("overview.readingPlan", " Reading plan") + "</b></p>" + planTodayHtml() + "</div></div></div>";
  return h;
}
/* US-184: book-cover WebP motifs by book id (assets/img-luna/, manifest approved:false). Guarded: a book with no entry keeps the text-only card; a failed image hides itself (wired in ovRenderOverviewBody) leaving the text. */
var OV_BOOK_COVERS = { MAT:["cover-matthew-star-house.webp","a simple house with a small four-point star above its roof"], MRK:["cover-mark-desert-dawn.webp","three layered desert dune arcs with a small dawn semicircle behind them"], LUK:["cover-luke-road.webp","a winding road of milestones receding toward a distant horizon arch"], REV:["cover-revelation-throne-door.webp","a throne shape before a tall arched doorway with soft rays"],
ROM:["cover-romans-gate-columns.webp","two stone columns flanking an open archway gate with a small disc above it"], "1CO":["cover-1corinthians-cross-waves.webp","a simple cross standing above three wavy wave bands"], "2CO":["cover-2corinthians-clay-jar.webp","a clay jar with a thin light wedge shining from a crack in its side"],
GAL:["cover-galatians-stacked-stones.webp","a tower of stacked stone rectangles with a small semicircle sun arc behind the top stone"], EPH:["cover-ephesians-shield-helmet.webp","a large shield shape with a small horizontal bar across its centre"], PHP:["cover-philippians-joy-sun.webp","a semicircle sun flanked by two curved laurel branch arcs"], COL:["cover-colossians-anchor.webp","a geometric anchor with a curved hook arc and small triangle flukes"],
"1TH":["cover-1thessalonians-trumpet-cloud.webp","a trumpet cone below three stacked cloud arcs with a small sound arc at its bell"], "2TH":["cover-2thessalonians-watchtower.webp","a watchtower shaft and platform with a small lamp flame shape above it"], "1TI":["cover-1timothy-chalice-flame.webp","a chalice cup on a stem with a small flame shape above its rim"], "2TI":["cover-2timothy-scroll-ribbon.webp","a horizontal scroll band with end roll circles and a small ribbon hanging from its centre",438],
JHN:["cover-john-eagle-wings.webp","two layered eagle wings spreading from a diamond body above a dawn semicircle",438], ACT:["cover-acts-wind-road.webp","a large flame over a wide road base with three thick wind bands above it"], TIT:["cover-titus-palm-island.webp","a palm tree on an island mound before a large sun disc"], PHM:["cover-philemon-sealed-letter.webp","a sealed envelope with a large heart seal in its centre",438], HEB:["cover-hebrews-curtain-anchor.webp","parted curtains revealing a disc of light above an anchor"], JAS:["cover-james-mirror-star.webp","a hand mirror oval with a handle and a four-point star beside it"],
"1PE":["cover-1peter-house-rock.webp","a house on a wide rock base with a blue door and cornerstone square",438], "2PE":["cover-2peter-lamp-star.webp","a standing lamp with a flame under its shade and a morning star above"], "1JN":["cover-1john-heart-light.webp","a large heart with a dark outline and radiating light rays",438], "2JN":["cover-2john-heart-gateway.webp","a heart hanging in an open gateway frame",500], "3JN":["cover-3john-open-door.webp","an open door with a wedge of light spilling out"], JUD:["cover-jude-torch-wall.webp","a large torch flame above a crenellated city wall"] };
function bookCoverHtml(b) {
  var c = OV_BOOK_COVERS[b.id];
  if (!c) return "";
  return "<span class='bookcover'><img class='bookcover' src='assets/img-luna/" + c[0] + "' alt='' aria-hidden='true' width='400' height='" + (c[2] || 600) + "' loading='lazy' decoding='async' style='width:56px;height:auto;border-radius:6px;display:block'></span>";
}
function bookCard(b) {
  var read = NTApp.readCount(b.id);
  var total = NTApp.chapterCount(b.id);
  var pct = total ? Math.round(read / total * 100) : 0;
  var doneBadge = read === total ? " <span class='badge done'>" + rT("overview.finishedBadge", "Finished") + "</span>" : "";
  var bar = read > 0 ? "<span class='bookprog'><span style='width:" + pct + "%'></span></span>" : "";
  return "<button type='button' class='bookcard' data-open='" + b.id + "'>" + bookCoverHtml(b) + "<span><span class='bname'>" + NTApp.esc(b.name) + doneBadge + "</span>" +
    "<span class='bmeta'>" + total + rT("overview.bookChaptersMid", " chapters - ") + NTApp.vcount(b.id).toLocaleString() + rT("overview.bookVersesMid", " verses - ") + read + "/" + total + rT("overview.bookReadSuffix", " read<br>") +
    NTApp.esc(b.audience) + "</span>" + bar + "</span><span class='chev'>" + NTApp.icon("arrowR") + "</span></button>";
}
var GROUP_ICONS = { "Gospels": "crown", "History": "flame", "Paul's letters": "mail", "General letters": "users", "Prophecy": "sun" };
function booksCard() {
  var h = "<div class='card'><h3>" + rT("overview.booksByGroup", "The 27 books, by group") + "</h3>";
  NTApp.GROUPS.forEach(function (g) {
    h += "<p style='margin:14px 0 6px'><b>" + NTApp.icon(GROUP_ICONS[g] || "read") + " " + NTApp.esc(g) + "</b> <span class='muted'>" +
      NTApp.esc(NTApp.GROUP_HOOKS[g]) + "</span></p><div class='grid'>";
    NTApp.BOOKS.filter(function (b) { return b.group === g; }).forEach(function (b) {
      h += "<span style='display:block'>" + bookCard(b) + "<button type='button' class='btn tonal' style='margin-top:4px' data-reset-book='" + b.id + "'>" + rT("overview.resetProgressPre", "Reset progress for ") + NTApp.esc(b.name) + "</button></span>";
    });
    h += "</div>";
  });
  return h + "</div>";
}
function sizeCard() {
  var sorted = NTApp.BOOKS.slice().sort(function (a, b) { return NTApp.vcount(b.id) - NTApp.vcount(a.id); });
  var max = NTApp.vcount(NTApp.NT_ORDER[2]); /* Luke, the longest book */
  var h = "<div class='card'><h3>" + rT("overview.sizeTitle", "How long is each book? (verses)") + "</h3><p class='muted'>" + rT("overview.sizeSub", "Longest first. Luke is the longest; Philemon, 2 and 3 John are postcards.") + "</p>";
  sorted.forEach(function (b) {
    var w = Math.max(2, Math.round(NTApp.vcount(b.id) / max * 100));
    h += "<div class='bar-row'><span>" + NTApp.esc(b.name) + "</span>" +
      "<span class='bar-track'><span class='bar-fill' style='width:" + w + "%'></span></span>" +
      "<span class='muted'>" + NTApp.vcount(b.id).toLocaleString() + "</span></div>";
  });
  return h + "</div>";
}
function timelineCard() {
  var h = "<div class='card'><h3>" + rT("overview.timelineTitle", "Timeline: from Bethlehem to Patmos (roughly 100 years)") + "</h3><div class='scrollx'><div class='tl-wrap'><div class='tl'><div class='tl-line'></div>";
  NTApp.TIMELINE.forEach(function (t, i) {
    var left = 4 + (i / (NTApp.TIMELINE.length - 1)) * 92;
    var side = i % 2 === 0 ? "up" : "down";
    h += "<div class='tl-ev " + side + "' style='left:" + left + "%'><div class='tl-dot'></div>" +
      "<div class='tl-lab'><b>" + NTApp.esc(t[0]) + "</b><div class='muted'>" + NTApp.esc(t[1]) + "</div></div></div>";
  });
  h += "</div></div></div><p class='muted'>" + rT("overview.timelineNote", "Labels alternate above and below the line so nothing overlaps. On a phone this scrolls sideways, or stacks vertically on narrow screens. Dates are the usual scholarly ranges, not certainties.") + "</p></div>";
  return h;
}
function listCard() {
  return "<div class='card'><h3>" + rT("overview.listTitle", "Learn the list in 2 minutes") + "</h3>" +
    "<p class='biglist'>Matthew, Mark, Luke, John, Acts, Romans, 1-2 Corinthians, Galatians, Ephesians, Philippians, Colossians, 1-2 Thessalonians, 1-2 Timothy, Titus, Philemon, Hebrews, James, 1-2 Peter, 1-2-3 John, Jude, Revelation.</p>" +
    "<p class='muted'>" + rT("overview.listHooks", "Memory hooks: <b>4 Gospels, 1 History (Acts), 13 Paul letters (Romans through Philemon), 8 General letters (Hebrews through Jude), 1 Prophecy (Revelation).</b> In Paul's middle four: <b>E</b>ach <b>P</b>erson <b>C</b>omes <b>P</b>repared (Ephesians, Philippians, Colossians, Philemon).") + "</p>" +
    "<div class='row'><button type='button' class='btn ov-quiz'>" + rT("overview.quizListBtn", "Quiz me on the list") + "</button>" +
    "<button type='button' class='btn primary ov-start'>" + rT("overview.startReadingMattPre", "Start reading: ") + "Matthew 1</button></div></div>";
}
function wireOverviewButtons(el) {
  wireWelcomeBackButtons(el);
  var dueReview = el.querySelector("#dueReviewBtn"); if (dueReview) dueReview.addEventListener("click", function () { NTApp.switchView("memorize"); });
  var dueLater = el.querySelector("#dueLaterBtn"); if (dueLater) dueLater.addEventListener("click", function () { NTApp._dueBannerDismissed = true; var c = el.querySelector("#dueBannerCard"); if (c && c.parentNode && c.parentNode.removeChild) c.parentNode.removeChild(c); });
  wireSimpleHomeButtons(el);
  wireResumeAndDailyButtons(el);
  el.querySelectorAll(".ov-start").forEach(function (b) { b.addEventListener("click", function () { NTApp.openBook("MAT", 1); }); });
  el.querySelectorAll(".ov-quiz").forEach(function (b) { b.addEventListener("click", function () { NTApp.switchView("memorize"); }); });
  wireTodayButtons(el);
  wireResetBookButtons(el);
  function wireSimpleHomeButtons(el) {
    var chk = el.querySelector("#simpleHomeChk");
    if (chk) chk.addEventListener("change", function () {
      NTApp.S.ui = NTApp.S.ui || {}; NTApp.S.ui.simpleHome = !!chk.checked;
      NTApp.persist(); NTApp.renderOverview(); var nc = document.querySelector("#simpleHomeChk"); if (nc && nc.focus) nc.focus({ preventScroll: true });
    });
    var sRead = el.querySelector("#simpleReadBtn");
    if (sRead) sRead.addEventListener("click", function () { var t = lastChapter(); NTApp.openBook(t.book, t.ch); });
    var sLook = el.querySelector("#simpleLookupBtn");
    if (sLook) sLook.addEventListener("click", function () { NTApp.switchView("search"); });
    var sListen = el.querySelector("#simpleListenBtn");
    if (sListen) sListen.addEventListener("click", function () {
      var t = lastChapter(); NTApp.openBook(t.book, t.ch); clickSpeakGuarded(5);
    });
  }
  function wireResumeAndDailyButtons(el) {
    var resume = el.querySelector("#resumeBtn");
    if (resume) resume.addEventListener("click", function () { NTApp.openBook(NTApp.S.last.book, NTApp.S.last.ch); });
    var daily = el.querySelector("#dailyCopy");
    if (daily) daily.addEventListener("click", function () { ovEnsureDailyBook(function () {
      var ref = dailyVerse();
      var p = NTApp.parseRef(ref);
      if (!p) return;
      var text = ref + " - " + NTApp.verseText(p.book, p.ch, p.v) + " (Berean Standard Bible)";
      NTApp.copyText(text).then(function (ok) { NTApp.toast(ok ? rT("overview.verseCopied", "Verse copied") : rT("overview.copyFailed", "Copy failed in this browser")); });
    }); });
  }
  function wireTodayButtons(el) {
    var memo = el.querySelector("#todayMemoBtn");
    if (memo) memo.addEventListener("click", function () { NTApp.switchView("memorize"); });
    var planBtn = el.querySelector("#todayPlanBtn");
    if (planBtn) planBtn.addEventListener("click", function () { NTApp.switchView("plans"); });
    var readBtn = el.querySelector("#todayReadBtn");
    if (readBtn) readBtn.addEventListener("click", function () { NTApp.openBook(readBtn.dataset.book, +readBtn.dataset.ch); });
  }
  function wireResetBookButtons(el) {
    el.querySelectorAll("[data-reset-book]").forEach(function (b) {
      b.addEventListener("click", function () {
        var bk = NTApp.bookById(b.dataset.resetBook);
        if (window.confirm(rT("overview.resetProgressPre", "Reset progress for ") + (bk ? bk.name : b.dataset.resetBook) + rT("overview.resetConfirmSuffix", "? This clears only that book's read chapters and cards."))) {
          NTApp.resetBook(b.dataset.resetBook);
          NTApp.renderOverview();
        }
      });
    });
  }
}
function dueCheckinsHtml() {
  if (!NTApp.dueCheckins) return "";
  var due = NTApp.dueCheckins();
  if (!due.length) return "";
  var items = due.map(function (c) { return "<li>" + NTApp.esc(c.text) + " <span class='muted'>(" + NTApp.esc(c.due || "") + ")</span> <button type='button' class='btn sm' data-checkin-done='" + NTApp.esc(c.id) + "' style='min-height:44px'>" + rT("overview.completeBtn", "Complete") + "</button> <button type='button' class='btn sm' data-checkin-snooze='" + NTApp.esc(c.id) + "' style='min-height:44px'>" + rT("overview.snoozeBtn", "Snooze") + "</button></li>"; }).join("");
  return "<div class='card' id='dueCheckinsCard'><h3>" + rT("overview.checkinsTitle", "Check-ins due") + "</h3><ul>" + items + "</ul></div>";
}
function ovRenderOverviewBody() {
  var el = document.getElementById("view-overview");
  var wbHtml = "", dueHtml = "";
  try { dueHtml = dueBannerHtml(); wbHtml = welcomeBackHtml(); } catch (e) { dueHtml = ""; wbHtml = ""; }
  wbTouchLastVisit();
  el.innerHTML = dueHtml + wbHtml + dueCheckinsHtml() + simpleHomeHtml() + heroHtml() + recentHtml() + todayCard() + booksCard() + sizeCard() + timelineCard() + listCard() + (NTApp.hymnIndexHtml ? NTApp.hymnIndexHtml() : "");
  el.querySelectorAll("[data-open]").forEach(function (b) {
    if (b.dataset.open.indexOf("|") >= 0) return; /* chapter chips are wired by wireOpenChips below */
    b.dataset.chipWired = "1"; b.addEventListener("click", function () { NTApp.openBook(b.dataset.open, 1); });
  });
  if (NTApp.wireOpenChips) NTApp.wireOpenChips(el);
  el.querySelectorAll("img.bookcover").forEach(function (i) { i.addEventListener("error", function () { i.style.display = "none"; }); });
  wireOverviewButtons(el); if (NTApp.wireHymns) NTApp.wireHymns(el);
  el.querySelectorAll("[data-checkin-done]").forEach(function (b) { b.addEventListener("click", function () { if (NTApp.completeCareIntention && NTApp.completeCareIntention(b.getAttribute("data-checkin-done"))) NTApp.renderOverview(); }); });
  el.querySelectorAll("[data-checkin-snooze]").forEach(function (b) { b.addEventListener("click", function () { if (NTApp.snoozeCareIntention && NTApp.snoozeCareIntention(b.getAttribute("data-checkin-snooze"))) NTApp.renderOverview(); }); });
}
NTApp.renderOverview = function () { ovEnsureDailyBook(ovRenderOverviewBody); };
/* Progress helpers that live here (state.js is at its LOC cap): backup merge for the new fields, per-book reset, comeback rescheduling, and exact reader resume. All run only after every script has loaded. */
function mergeDayLists(a, b) {
  var seen = {}, out = [];
  dayListOf(a).concat(dayListOf(b)).forEach(function (d) { if (!seen[d]) { seen[d] = true; out.push(d); } });
  out.sort(); return out.slice(-400);
}
function mergeRecentLists(a, b) {
  var seen = {}, out = [];
  (a || []).concat(b || []).forEach(function (e) { if (e && e.b && !seen[e.b + "|" + e.c]) { seen[e.b + "|" + e.c] = true; out.push({ b: e.b, c: e.c }); } });
  return out.slice(0, 5);
}
function mergeTodayReviews(a, b) {
  var ta = isPlainObj(a) ? a : { date: "", count: 0 }, tb = isPlainObj(b) ? b : { date: "", count: 0 };
  if (ta.date === tb.date) return { date: ta.date, count: Math.min((ta.count || 0) + (tb.count || 0), 100000) };
  return ta.date > tb.date ? ta : tb;
}
function mergeTodayNew(a, b) {
  if (!isPlainObj(a)) return isPlainObj(b) ? b : { date: "", refs: [] };
  if (!isPlainObj(b) || a.date !== b.date) return a.date >= (b.date || "") ? a : b;
  var refs = (a.refs || []).slice();
  (b.refs || []).forEach(function (r) { if (refs.indexOf(r) < 0) refs.push(r); });
  return { date: a.date, refs: refs.slice(0, 500) };
}
function mergeMaxNum(a, b) { return Math.max(a || 0, b || 0); }
function mergePlanIdx(a, b) { var seen = {}, out = []; (a || []).concat(b || []).forEach(function (i) { if (!seen[i]) { seen[i] = 1; out.push(i); } }); out.sort(function (x, y) { return x - y; }); return out.slice(0, 500); }
function mergeCustomPlans(cur, inc) {
  var byId = {};
  (cur || []).forEach(function (p) { if (p && p.id) byId[p.id] = p; });
  (inc || []).forEach(function (p) {
    if (!p || !p.id) return;
    var a = byId[p.id];
    if (!a) { byId[p.id] = p; return; }
    a = Object.assign({}, a); byId[p.id] = a;
    a.doneDays = mergePlanIdx(a.doneDays, p.doneDays); a.skippedDays = mergePlanIdx(a.skippedDays, p.skippedDays);
    a.paused = a.paused || p.paused || null; if (!a.days && p.days) { a.days = p.days; a.dates = p.dates; }
  });
  return Object.keys(byId).map(function (k) { return byId[k]; }).slice(0, 20);
}
function mergePlanKeyed(cur, inc, mode) {
  var out = {};
  Object.keys(cur || {}).forEach(function (k) { out[k] = cur[k]; });
  Object.keys(inc || {}).forEach(function (k) {
    if (out[k] === undefined) { out[k] = inc[k]; return; }
    if (mode === "union") out[k] = mergePlanIdx(out[k], inc[k]); else if (mode === "min") out[k] = out[k] < inc[k] ? out[k] : inc[k];
  });
  return out;
}
NTApp.resetBook = function (bookId) {
  if (!NTApp.BOOK_INDEX[bookId]) return;
  var prefix = bookId + "|";
  Object.keys(NTApp.S.read || {}).forEach(function (k) { if (k.indexOf(prefix) === 0) delete NTApp.S.read[k]; });
  Object.keys(NTApp.S.visited || {}).forEach(function (k) { if (k.indexOf(prefix) === 0) delete NTApp.S.visited[k]; });
  Object.keys(NTApp.S.cards || {}).forEach(function (ref) { var p = NTApp.parseRef(ref); if (p && p.book === bookId) delete NTApp.S.cards[ref]; });
  NTApp.persist(); if (NTApp.updateOverallProgress) NTApp.updateOverallProgress();
};
function easiestFirst(a, b) {
  var ca = NTApp.cardFor(a), cb = NTApp.cardFor(b);
  if ((ca.rep || 0) !== (cb.rep || 0)) return (ca.rep || 0) - (cb.rep || 0);
  return (ca.due || 0) - (cb.due || 0);
}
var resumeTimer = null, resumeWired = false;
function saveResumeNow() {
  if ((NTApp.state || {}).view !== "read") return;
  var verses = document.querySelectorAll("#chapterText .v");
  if (!verses.length) return;
  var best = null;
  verses.forEach(function (el) { if (el.getBoundingClientRect().top <= 160) best = el; });
  NTApp.S.ui = NTApp.S.ui || {};
  NTApp.S.ui.resume = { book: NTApp.state.book, ch: NTApp.state.ch, v: best ? +best.dataset.v : null, y: window.scrollY || 0 };
  NTApp.persist();
}
NTApp.wireResumeScroll = function () {
  if (resumeWired || typeof window.addEventListener !== "function") return;
  resumeWired = true;
  window.addEventListener("scroll", function () { window.clearTimeout(resumeTimer); resumeTimer = window.setTimeout(saveResumeNow, 250); }, { passive: true });
};
function resumeMatches(r) { return !!r && r.book === NTApp.state.book && r.ch === NTApp.state.ch; }
NTApp.restoreResume = function () {
  var key = NTApp.state.book + "|" + NTApp.state.ch, want = NTApp.state._wantResume;
  NTApp.state._wantResume = false;
  if (!want && NTApp._resumeDoneKey === key) return;
  NTApp._resumeDoneKey = key;
  var r = (NTApp.S.ui || {}).resume;
  if (!resumeMatches(r)) return;
  if (typeof r.y === "number" && r.y > 0) window.scrollTo(0, r.y);
  if (r.v) { var el = document.querySelector("#chapterText .v[data-v='" + r.v + "']"); if (el) el.focus({ preventScroll: true }); }
};
