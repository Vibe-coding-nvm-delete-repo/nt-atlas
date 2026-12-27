"use strict";
/* First-30-days foundations path (US-118): a curated John 1-3 then Acts 1-2
   sequence, one short passage plus one small practice per day, for new
   believers. Day 1 opens a short John passage. Each entry is
   {day, ref, prompt}; ref uses the "JHN 1:1-18" code form so it parses
   without a wordy book name and every endpoint is verseExists-valid.
   The panel is hooked into the Plans view by views-plans.js (minimal hook:
   foundationsHtml + wireFoundations). Day check (.read) is derived from
   the existing read set: a day whose chapter is already read shows
   "chapter read" - honest, because sections of one chapter share it.
   Missed days carry no shame: the card offers "continue here / pick up
   tomorrow" under a flexible 5-days-a-week goal, and starting the plan
   materializes it as a custom plan in the same shape startPreset uses
   (items/days/perWeek/perDay/start/doneDays/skippedDays/paused/offsetDays),
   so pause, skip-as-rest, spread and certificates all work unchanged. */
window.NTApp = window.NTApp || {};
NTApp.FOUNDATIONS_30 = [
  { day: 1, ref: "JHN 1:1-5", prompt: "The Word was with God and was God - who is Jesus to you so far, in one sentence?" },
  { day: 2, ref: "JHN 1:6-18", prompt: "Light and flesh in one: name one place you need God's light this week and pray it plainly." },
  { day: 3, ref: "JHN 1:19-28", prompt: "John the Baptist says he is only a voice - what is one honest thing you can say about yourself?" },
  { day: 4, ref: "JHN 1:29-34", prompt: "Key word: Lamb of God. Thank Jesus for taking away sin; which sin do you lay down today?" },
  { day: 5, ref: "JHN 1:35-42", prompt: "Come and see: tell one trusted person today, in your own words, what drew you to Jesus." },
  { day: 6, ref: "JHN 1:43-51", prompt: "Nathanael is seen under the fig tree - pray knowing Jesus already sees you fully." },
  { day: 7, ref: "JHN 2:1-5", prompt: "Practice: when you do not know what to do, copy Mary - 'Do whatever he tells you.'" },
  { day: 8, ref: "JHN 2:6-11", prompt: "Jesus turns water to wine at a feast - he cares about ordinary joy; thank him for one." },
  { day: 9, ref: "JHN 2:12-17", prompt: "Zeal for God's house: pick one habit or corner of your life to clean up for God this week." },
  { day: 10, ref: "JHN 2:18-22", prompt: "The temple sign points to Easter - write one question about Jesus rising you would like answered." },
  { day: 11, ref: "JHN 2:23-25", prompt: "Many believed but Jesus knew hearts - be honest with him today; he already knows you fully." },
  { day: 12, ref: "JHN 3:1-5", prompt: "Born again (or from above): ask Jesus, like Nicodemus, 'How can this be?' - sit with the question." },
  { day: 13, ref: "JHN 3:6-8", prompt: "Key word: Spirit. Watch for one small prompting today and follow it quietly." },
  { day: 14, ref: "JHN 3:9-15", prompt: "The serpent lifted up: look to Jesus lifted up - name one fear you bring to the cross." },
  { day: 15, ref: "JHN 3:16-18", prompt: "Assurance: rest on 'whoever believes' - pray John 3:16 back to God in your own words." },
  { day: 16, ref: "JHN 3:19-21", prompt: "Come to the light: bring one hidden thing into honest prayer today; no shame, just truth." },
  { day: 17, ref: "JHN 3:22-24", prompt: "Jesus' disciples baptize here - baptism as a visible welcome; pray for readiness or in thanksgiving." },
  { day: 18, ref: "JHN 3:25-30", prompt: "'He must increase, I must decrease': choose one place to make Jesus bigger and yourself smaller today." },
  { day: 19, ref: "JHN 3:31-33", prompt: "From above and true witness: ask God to show you what is true about himself today." },
  { day: 20, ref: "JHN 3:34-36", prompt: "Assurance key words: believes, eternal life - write one sentence of thanks for the life Jesus gives now." },
  { day: 21, ref: "ACT 1:1-5", prompt: "Key word: baptized with the Holy Spirit - pray simply, 'Lord Jesus, fill me afresh today.'" },
  { day: 22, ref: "ACT 1:6-8", prompt: "Power to witness: name one person you could tell about Jesus this week, and pray for them." },
  { day: 23, ref: "ACT 1:9-11", prompt: "Jesus ascends: looking up in worship, thank him as present King - one sentence out loud." },
  { day: 24, ref: "ACT 1:12-14", prompt: "Practice: devote ten minutes to prayer, with others if you can or alone - they stayed devoted." },
  { day: 25, ref: "ACT 1:15-26", prompt: "Joining God's people: pray for your local church by name, and for one of its leaders, today." },
  { day: 26, ref: "ACT 2:1-4", prompt: "Waiting prayer: sit quietly for two minutes and ask the Spirit to come and speak." },
  { day: 27, ref: "ACT 2:5-13", prompt: "Every language heard God's wonders: thank God for one believer from another culture." },
  { day: 28, ref: "ACT 2:14-21", prompt: "Peter quotes Joel: ask God what dream or vision he might be stirring in you." },
  { day: 29, ref: "ACT 2:22-36", prompt: "Jesus crucified, raised, exalted: trace one proof here that God kept his promise." },
  { day: 30, ref: "ACT 2:37-47", prompt: "Capstone: baptism, breaking bread (the Lord's Table) and church life - plan one step to join a local church." }
];
var FND_NAME = "Foundations: first 30 days";
function fndParseRef(ref) {
  var m = String(ref || "").match(/^([A-Z0-9]+)\s+(\d+):(\d+)(?:-(\d+))?$/);
  if (!m) return null;
  if (NTApp.bookById && !NTApp.bookById(m[1])) return null;
  var start = +m[3], end = m[4] ? +m[4] : start;
  if (start < 1 || end < start) return null;
  if (NTApp.verseExists && (!NTApp.verseExists(m[1], +m[2], start) || !NTApp.verseExists(m[1], +m[2], end))) return null;
  return { book: m[1], ch: +m[2], start: start, end: end };
}
NTApp.foundationsParseRef = fndParseRef;
function fndLabel(p) {
  var name = NTApp.bookById && NTApp.bookById(p.book) ? NTApp.bookById(p.book).name : p.book;
  return name + " " + p.ch + ":" + p.start + (p.end > p.start ? "-" + p.end : "");
}
function fndDayDone(entry) {
  var p = fndParseRef(entry.ref);
  return !!(p && NTApp.isRead && NTApp.isRead(p.book, p.ch));
}
function fndRow(entry) {
  var p = fndParseRef(entry.ref);
  var chip = p ? "<button type='button' class='chip' data-fnd-open='" + p.book + "|" + p.ch + "|" + p.start + "'>" + NTApp.esc(fndLabel(p)) + "</button>" : NTApp.esc(entry.ref);
  var tick = fndDayDone(entry) ? " <span class='muted' title='This day is only marked from your read chapters'>\u2713 chapter read</span>" : "";
  return "<div class='kv'><span><b>Day " + entry.day + "</b> " + chip + " <span class='muted'>" + NTApp.esc(entry.prompt) + "</span>" + tick + "</span></div>";
}
function fndStarted() {
  return (NTApp.S.customPlans || []).some(function (cp) { return cp.name === FND_NAME; });
}
function fndDays() {
  return NTApp.FOUNDATIONS_30.map(function (e) { var p = fndParseRef(e.ref); return p ? [p.book + "|" + p.ch] : []; }).filter(function (d) { return d.length; });
}
NTApp.foundationsHtml = function () {
  var doneChap = {}; NTApp.FOUNDATIONS_30.filter(fndDayDone).forEach(function (e) { var p = fndParseRef(e.ref); if (p) doneChap[p.book + "|" + p.ch] = 1; }); var done = Object.keys(doneChap).length;
  var btn = fndStarted()
    ? "<span class='muted'>Already started - see it under Custom plans below.</span>"
    : "<button type='button' class='btn primary' id='fndStartBtn'>Start as plan</button>";
  return "<div class='card' id='foundationsCard'><h3>First 30 days foundations</h3>" +
    "<p class='muted'>New to the faith? Start here: John 1-3, then Acts 1-2 - one short passage and one small practice a day, with key words (Word, born again, Spirit, baptized) explained in the prompt. Day 1 is John 1:1-5. A check mark only means that day's chapter is in your read chapters. Missed a day? No shame and not behind: continue here, or pick up tomorrow - the plan runs at a flexible 5 days a week, about 10 minutes a day, and skipped days are rest days, never failures.</p>" +
    "<p class='row'>" + btn + " <span class='muted'>" + done + "/5 chapters read so far. Tap a passage to open it.</span></p>" +
    "<details><summary>All 30 days</summary>" + NTApp.FOUNDATIONS_30.map(fndRow).join("") + "</details></div>";
};
function fndStartPlan() {
  if (!NTApp.S) return false;
  NTApp.S.customPlans = NTApp.S.customPlans || [];
  if (fndStarted()) { if (NTApp.toast) NTApp.toast("\"" + FND_NAME + "\" is already started - see Custom plans below."); return false; }
  var days = fndDays(), seen = {}, items = [];
  days.forEach(function (d) { d.forEach(function (x) { if (!seen[x]) { seen[x] = 1; var p = x.split("|"); items.push({ b: p[0], c: +p[1] }); } }); });
  if (!days.length || !items.length) return false;
  var cp = { id: "c" + Date.now().toString(36) + Math.floor(Math.random() * 100000).toString(36), name: FND_NAME, items: items, perWeek: 5, perDay: 10, start: NTApp.todayKey(), doneDays: [], skippedDays: [], paused: null, offsetDays: 0, days: days };
  NTApp.S.customPlans.push(cp);
  if (NTApp.persist) NTApp.persist();
  if (NTApp.toast) NTApp.toast("Started \"" + FND_NAME + "\" - 30 days, 5 days a week, from today. It appears under Custom plans; missed days are rest days, not failures.");
  if (NTApp.renderPlans) NTApp.renderPlans();
  return true;
}
NTApp.startFoundationsPlan = fndStartPlan;
NTApp.wireFoundations = function (el) {
  if (!el || !el.querySelectorAll) return;
  el.querySelectorAll("[data-fnd-open]").forEach(function (b) {
    b.addEventListener("click", function () { var p = b.dataset.fndOpen.split("|"); NTApp.openBook(p[0], +p[1], +p[2]); });
  });
  var btn = el.querySelector ? el.querySelector("#fndStartBtn") : null;
  if (btn) btn.addEventListener("click", fndStartPlan);
};
