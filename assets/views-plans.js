"use strict";
/* Reading plans: 7-day sampler, 30-day (~9 chapters/day), 90-day (~3 chapters/day), themed presets, and custom plans. Check-offs persist. */
window.NTApp = window.NTApp || {};
function allChapters() {
  var all = [];
  NTApp.BOOKS.forEach(function (b) { for (var c = 1; c <= NTApp.chapterCount(b.id); c++) all.push(b.id + "|" + c); });
  return all;
}
function planDays(n) {
  /* Distribute chapters evenly so every plan has exactly n non-empty days (7-day sampler spreads its 12 picks over 7 days). */
  var all = n === 7 ? ["JHN|1", "MAT|5", "LUK|15", "MRK|16", "ACT|2", "ROM|8", "PHP|4", "HEB|11", "JAS|1", "1JN|4", "REV|21", "REV|22"] : allChapters();
  var days = [];
  for (var d = 0; d < n; d++) {
    var a = Math.floor(d * all.length / n), b = Math.floor((d + 1) * all.length / n);
    days.push(all.slice(a, b));
  }
  return days;
}
function dayLabel(day) {
  return day.map(function (x) { var p = x.split("|"); return NTApp.bookById(p[0]).name + " " + p[1]; }).join(", ");
}
function dayReadNote(day) {
  var n = day.filter(function (x) { var p = x.split("|"); return NTApp.isRead(p[0], +p[1]); }).length;
  return n ? " - " + n + "/" + day.length + " chapters read" : "";
}
/* Reading-time estimates at ~200 words per minute, from the built-in text. */
function chapterWords(bookId, ch) {
  NTApp._planWords = NTApp._planWords || {};
  var k = bookId + "|" + ch;
  if (NTApp._planWords[k] !== undefined) return NTApp._planWords[k];
  var vs = NTApp.verses(bookId, ch), n = 0;
  Object.keys(vs).forEach(function (v) { n += vs[v].split(/\s+/).filter(Boolean).length; });
  NTApp._planWords[k] = n;
  return n;
}
function chapterMinutes(x) { var p = x.split("|"); return chapterWords(p[0], +p[1]) / 200; }
function chaptersOf(bookId, from, to) {
  var out = [], max = NTApp.chapterCount(bookId);
  var a = Math.max(1, Math.min(max, from || 1)), b = Math.max(a, Math.min(max, to || max));
  for (var c = a; c <= b; c++) out.push(bookId + "|" + c);
  return out;
}
function bookChapters(bookId) { return chaptersOf(bookId, 1, NTApp.chapterCount(bookId)); }
function groupByMinutes(chapters, minutesPerDay) {
  var days = [], cur = [], curMin = 0;
  chapters.forEach(function (x) {
    if (cur.length && curMin >= minutesPerDay) { days.push(cur); cur = []; curMin = 0; }
    cur.push(x); curMin += chapterMinutes(x);
  });
  if (cur.length) days.push(cur);
  return days;
}
function groupByCount(chapters, perDay) { var days = []; for (var i = 0; i < chapters.length; i += perDay) days.push(chapters.slice(i, i + perDay)); return days; }
function flatChapters(days) { return days.reduce(function (a, d) { return a.concat(d); }, []); }
/* Local calendar-date helpers (YYYY-MM-DD strings, so they persist as-is). */
function parseDayStr(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  var p = s.split("-");
  return new Date(+p[0], +p[1] - 1, +p[2]);
}
function addDaysStr(s, n) { var d = parseDayStr(s); if (!d) return s; d.setDate(d.getDate() + n); return NTApp.localDay(d.getTime()); }
function diffDaysStr(a, b) { var da = parseDayStr(a), db = parseDayStr(b); if (!da || !db) return 0; return Math.round((db - da) / 86400000); }
var MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function fmtDateLong(s) { var d = parseDayStr(s); return d ? d.getDate() + " " + MONTH_NAMES[d.getMonth()] + " " + d.getFullYear() : "not started"; }
function schedOffset(i, perWeek) { var pw = Math.min(7, Math.max(1, perWeek || 7)); return Math.floor(i / pw) * 7 + (i % pw); }
function planEndDate(startStr, totalDays, perWeek) { return startStr && totalDays ? addDaysStr(startStr, schedOffset(totalDays - 1, perWeek)) : ""; }
function descOverrideDates(desc) {
  if (desc.kind === "custom") return desc.custom.dates || null;
  var spread = (NTApp.S.planSpread || {})[desc.storeKey];
  return spread && spread.dates && spread.dates.length ? spread.dates : null;
}
function descDayDate(desc, i) {
  var dates = descOverrideDates(desc), d = dates && dates[i] ? dates[i] : (descStartStr(desc) ? addDaysStr(descStartStr(desc), schedOffset(i, desc.perWeek)) : "");
  return d && offsetOf(desc) ? addDaysStr(d, offsetOf(desc)) : d;
}
/* Chapters (deduped, in OT_QUOTES order) that contain a quoted OT verse. */
function otQuoteChapters() {
  var seen = {}, out = [];
  (NTApp.OT_QUOTES || []).forEach(function (row) {
    var m = String(row[0]).match(/^(.+?\s\d+:\d+)/);
    var p = m ? NTApp.resolveRef(m[1]) : null;
    if (!p || p.ot || !p.book || p.ch < 1 || p.ch > NTApp.chapterCount(p.book)) return;
    var k = p.book + "|" + p.ch;
    if (!seen[k]) { seen[k] = 1; out.push(k); }
  });
  return out;
}
/* Themed preset plans (US-100). Chapters are built from the real book data, so every entry resolves. */
function presetDefs() {
  var gospels = [], paul = [];
  ["MAT", "MRK", "LUK", "JHN"].forEach(function (b) { gospels = gospels.concat(bookChapters(b)); });
  ["ROM", "1CO", "2CO", "GAL", "EPH", "PHP", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM"].forEach(function (b) { paul = paul.concat(bookChapters(b)); });
  var lent = chaptersOf("JHN", 1, 21).concat(chaptersOf("ROM", 5, 8), ["ROM|12"], chaptersOf("GAL", 5, 6), chaptersOf("JAS", 1, 5), chaptersOf("1PE", 1, 5), ["ROM|15", "ROM|16"]);
  return [
    { id: "gospels", name: "Gospels in order", blurb: "Matthew to John in canonical order, about 15 minutes a day.", chapters: gospels, minutes: 15, perWeek: 7 },
    { id: "paul", name: "Paul's letters", blurb: "Romans to Philemon in canonical order, about 15 minutes a day.", chapters: paul, minutes: 15, perWeek: 7 },
    { id: "advent", name: "Advent (25 days)", blurb: "Luke 1-24 plus John 1: one chapter a day, ending with the Word made flesh.", chapters: chaptersOf("LUK", 1, 24).concat(["JHN|1"]), minutes: 0, perDayChapters: 1, perWeek: 7 },
    { id: "lent", name: "Lent (40 days)", blurb: "John 1-21, Romans 5-8 and 12, Galatians 5-6, James 1-5, 1 Peter 1-5, Romans 15-16: one chapter a day.", chapters: lent, minutes: 0, perDayChapters: 1, perWeek: 7 },
    { id: "daily7", name: "Short & daily (7 days)", blurb: "One loved chapter a day for a week - a verse-of-the-day pace in chapter form.", chapters: ["JHN|15", "ROM|12", "GAL|5", "EPH|3", "COL|3", "1PE|5", "REV|22"], minutes: 0, perDayChapters: 1, perWeek: 7 },
    { id: "otquotes", name: "OT quotes in the NT", blurb: "Every chapter containing one of the 49 OT quotation entries, in order, about 10 minutes a day.", chapters: otQuoteChapters(), minutes: 10, perWeek: 7 }
  ];
}
function presetDaysFor(def) { return def.perDayChapters ? groupByCount(def.chapters, def.perDayChapters) : groupByMinutes(def.chapters, def.minutes || 15); }
NTApp.planPresets = function () {
  return presetDefs().map(function (d) { return { id: d.id, name: d.name, blurb: d.blurb, chapters: d.chapters, days: presetDaysFor(d).length, perWeek: d.perWeek, minutes: d.minutes || 0 }; });
};
/* US-100 catalog: {id, name, statedays, chapters} with human refs ("Matthew 1:1") that parseRef/verseExists resolve. */
NTApp.PLAN_CATALOG = presetDefs().map(function (d) { return { id: d.id, name: d.name, statedays: presetDaysFor(d).length, chapters: d.chapters.map(function (x) { var p = x.split("|"); return NTApp.bookById(p[0]).name + " " + p[1] + ":1"; }) }; });
/* One descriptor shape for legacy, preset, and custom plans; storage differs per kind. */
function legacyDesc(n) { return { key: "plan" + n, storeKey: "plan" + n, startKey: String(n), kind: "legacy", legacyN: n, name: n + "-day plan", blurb: "", perWeek: 7, minutes: 0, def: null, custom: null }; }
function presetDesc(def) { return { key: "preset-" + def.id, storeKey: "preset-" + def.id, startKey: "preset-" + def.id, kind: "preset", legacyN: 0, name: def.name, blurb: def.blurb, perWeek: def.perWeek || 7, minutes: def.minutes || 0, def: def, custom: null }; }
function customDesc(cp) { return { key: "custom-" + cp.id, storeKey: null, startKey: null, kind: "custom", legacyN: 0, name: cp.name || "Custom plan", blurb: "", perWeek: cp.perWeek || 7, minutes: cp.perDay || 15, def: null, custom: cp }; }
function allDescriptors() {
  var out = [legacyDesc(7), legacyDesc(30), legacyDesc(90)];
  presetDefs().forEach(function (d) { out.push(presetDesc(d)); });
  (NTApp.S.customPlans || []).forEach(function (cp) { out.push(customDesc(cp)); });
  return out;
}
function descDays(desc) {
  if (desc.kind === "custom") {
    if (desc.custom.days && desc.custom.days.length) return desc.custom.days;
    return groupByMinutes(desc.custom.items.map(function (it) { return it.b + "|" + it.c; }), desc.custom.perDay || 15);
  }
  var spread = (NTApp.S.planSpread || {})[desc.storeKey];
  if (spread && spread.days && spread.days.length) return spread.days;
  return desc.kind === "legacy" ? planDays(desc.legacyN) : presetDaysFor(desc.def);
}
function descMinutes(desc) {
  if (desc.kind === "custom") return desc.custom.perDay || 15;
  var spread = (NTApp.S.planSpread || {})[desc.storeKey];
  return spread && spread.perDay ? spread.perDay : desc.minutes || 0;
}
function descStartStr(desc) {
  if (desc.kind === "custom") return desc.custom.start || NTApp.todayKey();
  var ts = (NTApp.S.planStart || {})[desc.startKey];
  return typeof ts === "number" && isFinite(ts) ? NTApp.localDay(ts) : "";
}
function isDoneDay(desc, i) { return desc.kind === "custom" ? (desc.custom.doneDays || []).indexOf(i) >= 0 : !!NTApp.S.done[desc.storeKey + "-" + i]; }
function setDoneDay(desc, i, val) {
  if (desc.kind !== "custom") { NTApp.S.done[desc.storeKey + "-" + i] = val; return; }
  desc.custom.doneDays = desc.custom.doneDays || [];
  var at = desc.custom.doneDays.indexOf(i);
  if (val && at < 0) desc.custom.doneDays.push(i);
  if (!val && at >= 0) desc.custom.doneDays.splice(at, 1);
}
function skippedList(desc) { return desc.kind === "custom" ? desc.custom.skippedDays || [] : (NTApp.S.planSkipped || {})[desc.storeKey] || []; }
function isSkippedDay(desc, i) { return skippedList(desc).indexOf(i) >= 0; }
function setSkippedDay(desc, i, val) {
  var list = skippedList(desc).slice(), at = list.indexOf(i);
  if (val && at < 0) list.push(i);
  if (!val && at >= 0) list.splice(at, 1);
  list.sort(function (a, b) { return a - b; });
  if (desc.kind === "custom") desc.custom.skippedDays = list;
  else { NTApp.S.planSkipped = NTApp.S.planSkipped || {}; NTApp.S.planSkipped[desc.storeKey] = list; }
}
function pausedOf(desc) { return desc.kind === "custom" ? desc.custom.paused || null : (NTApp.S.planPause || {})[desc.storeKey] || null; }
function setPaused(desc, val) {
  if (desc.kind === "custom") desc.custom.paused = val;
  else { NTApp.S.planPause = NTApp.S.planPause || {}; if (val) NTApp.S.planPause[desc.storeKey] = val; else delete NTApp.S.planPause[desc.storeKey]; }
}
function nextOpenIndex(desc, totalDays) { for (var i = 0; i < totalDays; i++) if (!isDoneDay(desc, i) && !isSkippedDay(desc, i)) return i; return -1; }
function planProgress(desc, totalDays) {
  var done = 0, skipped = 0;
  for (var i = 0; i < totalDays; i++) { if (isDoneDay(desc, i)) done++; else if (isSkippedDay(desc, i)) skipped++; }
  return { done: done, skipped: skipped, pct: totalDays ? Math.round(done / totalDays * 100) : 0, complete: totalDays > 0 && done + skipped >= totalDays };
}
function overdueCount(desc, totalDays) {
  if (!descStartStr(desc) || pausedOf(desc)) return 0;
  var today = NTApp.todayKey(), n = 0;
  for (var i = 0; i < totalDays; i++) { var d = descDayDate(desc, i); if (d && d < today && !isDoneDay(desc, i) && !isSkippedDay(desc, i)) n++; }
  return n;
}
function markStartIfNeeded(desc) {
  if (desc.kind === "custom") return;
  NTApp.S.planStart = NTApp.S.planStart || {};
  if (!NTApp.S.planStart[desc.startKey]) NTApp.S.planStart[desc.startKey] = Date.now();
}
function truncateProgress(desc, fromIdx, oldTotal) {
  if (desc.kind === "custom") {
    desc.custom.doneDays = (desc.custom.doneDays || []).filter(function (i) { return i < fromIdx; });
    desc.custom.skippedDays = (desc.custom.skippedDays || []).filter(function (i) { return i < fromIdx; });
    return;
  }
  for (var i = fromIdx; i < oldTotal; i++) delete NTApp.S.done[desc.storeKey + "-" + i];
  setSkippedRange(desc, fromIdx);
}
function setSkippedRange(desc, fromIdx) {
  var list = skippedList(desc).filter(function (i) { return i < fromIdx; });
  if (desc.kind === "custom") desc.custom.skippedDays = list;
  else { NTApp.S.planSkipped = NTApp.S.planSkipped || {}; NTApp.S.planSkipped[desc.storeKey] = list; }
}
var certShowKey = "", certName = "";
function refocusSel(sel) { var b = document.querySelector(sel); if (b) b.focus(); }
function toggleDone(desc, i) {
  var nowDone = !isDoneDay(desc, i);
  setDoneDay(desc, i, nowDone);
  if (nowDone) {
    NTApp.recordActivity(); markStartIfNeeded(desc);
    if (isSkippedDay(desc, i)) setSkippedDay(desc, i, false);
    /* Only marking done marks chapters read. Unchecking a day never un-reads chapters you actually read. */
    (descDays(desc)[i] || []).forEach(function (x) { var p = x.split("|"); NTApp.setRead(p[0], +p[1], true); });
    if (planProgress(desc, descDays(desc).length).complete) certShowKey = desc.key;
  }
  NTApp.persist(); NTApp.renderPlans(); refocusSel("[data-plan='" + desc.key + "-" + i + "']");
}
function skipNextDay(desc) {
  var i = nextOpenIndex(desc, descDays(desc).length);
  if (i < 0 || pausedOf(desc)) return;
  setSkippedDay(desc, i, true); NTApp.persist();
  NTApp.toast("Skipped — that day is a rest day. The next unread day is now current.");
  NTApp.renderPlans(); refocusSel("[data-act='skip'][data-pkey='" + desc.key + "']");
}
/* Pause offset (US-099): resume adds paused duration to offsetDays; descDayDate applies it. Start strings/timestamps never mutate. */
function offsetOf(desc) { return desc.kind === "custom" ? (desc.custom.offsetDays || 0) : ((NTApp.S.planOffset || {})[desc.storeKey] || 0); }
function setOffset(desc, n) { if (desc.kind === "custom") desc.custom.offsetDays = n; else { NTApp.S.planOffset = NTApp.S.planOffset || {}; NTApp.S.planOffset[desc.storeKey] = n; } }
function pauseToggle(desc) {
  var paused = pausedOf(desc);
  if (!paused) { setPaused(desc, NTApp.todayKey()); NTApp.toast("Plan paused. Resume any time — you will continue at the next unread day."); }
  else { setPaused(desc, null); var extra = diffDaysStr(paused, NTApp.todayKey()); if (extra > 0) setOffset(desc, offsetOf(desc) + extra); NTApp.toast("Plan resumed at the next unread day. Paused days do not count, and nothing was auto-marked done."); }
  NTApp.persist(); NTApp.renderPlans(); refocusSel("[data-act='pause'][data-pkey='" + desc.key + "']");
}
function setDaysOverride(desc, days, perDay, dates) {
  if (desc.kind === "custom") { desc.custom.days = days; desc.custom.perDay = perDay; desc.custom.dates = dates; }
  else { NTApp.S.planSpread = NTApp.S.planSpread || {}; NTApp.S.planSpread[desc.storeKey] = { perDay: perDay, days: days, dates: dates }; }
  setOffset(desc, 0); /* Stored dates already include any offset (baked in by descDayDate). */
}
function spreadSlotDates(desc, totalDays) {
  var today = NTApp.todayKey(), out = [];
  for (var i = 0; i < totalDays; i++) { var d = descDayDate(desc, i); if (d && d >= today) out.push(d); }
  return out;
}
function canSpread(desc, days) {
  if (pausedOf(desc)) return false;
  var firstOpen = nextOpenIndex(desc, days.length), slots = spreadSlotDates(desc, days.length).length;
  return firstOpen >= 0 && slots >= 1 && slots < days.length - firstOpen;
}
function catchupPreview(desc, days) {
  var rem = 0; days.forEach(function (d, i) { if (!isDoneDay(desc, i) && !isSkippedDay(desc, i)) rem += d.length; });
  return "Catch up preview: " + rem + " chapters spread over " + spreadSlotDates(desc, days.length).length + " remaining day(s) to the same finish date";
}
var spreadArmedKey = null;
function spreadRemaining(desc) {
  if (spreadArmedKey !== desc.key) { spreadArmedKey = desc.key; NTApp.toast("Spread remaining over the days left to your finish date? Press Spread again to apply."); NTApp.renderPlans(); refocusSel("[data-act='spread'][data-pkey='" + desc.key + "']"); return true; }
  spreadArmedKey = null;
  var days = descDays(desc), start = descStartStr(desc);
  var firstOpen = nextOpenIndex(desc, days.length);
  if (!start || firstOpen < 0) return false;
  var rem = [];
  days.forEach(function (day, i) { if (!isDoneDay(desc, i) && !isSkippedDay(desc, i)) rem = rem.concat(day); });
  if (!rem.length) return false;
  var slotDates = spreadSlotDates(desc, days.length);
  if (slotDates.length < 1 || slotDates.length >= days.length - firstOpen) return false;
  var perDay = Math.max(1, Math.ceil(rem.reduce(function (a, x) { return a + chapterMinutes(x); }, 0) / slotDates.length));
  var regrouped = groupByMinutes(rem, perDay);
  var dates = [];
  for (var i = 0; i < firstOpen; i++) dates.push(descDayDate(desc, i));
  dates = dates.concat(slotDates.slice(slotDates.length - regrouped.length));
  truncateProgress(desc, firstOpen, days.length);
  setDaysOverride(desc, days.slice(0, firstOpen).concat(regrouped), perDay, dates);
  NTApp.persist();
  NTApp.toast("Spread remaining over " + regrouped.length + " days at about " + perDay + " min a day — finish date unchanged. Days before the current day stay done.");
  NTApp.renderPlans(); refocusSel("[data-pkey='" + desc.key + "']");
  return true;
}
/* US-100 Start: materialize a preset as a custom-plan instance (same shape as builder plans) in S.customPlans. */
function startPreset(desc) {
  if (desc.kind !== "preset") return;
  NTApp.S.customPlans = NTApp.S.customPlans || [];
  if (NTApp.S.customPlans.some(function (cp) { return cp.name === desc.name; })) { NTApp.toast("\"" + desc.name + "\" is already started - see Custom plans below."); return; }
  var days = presetDaysFor(desc.def), cp = { id: "c" + Date.now().toString(36) + Math.floor(Math.random() * 100000).toString(36), name: desc.name, items: flatChapters(days).map(function (x) { var p = x.split("|"); return { b: p[0], c: +p[1] }; }), perWeek: desc.perWeek || 7, perDay: desc.minutes || 15, start: NTApp.todayKey(), doneDays: [], skippedDays: [], paused: null, offsetDays: 0, days: days };
  NTApp.S.customPlans.push(cp); NTApp.persist(); NTApp.toast("Started \"" + desc.name + "\" - " + days.length + " days from today. It appears under Custom plans."); NTApp.renderPlans();
}
function deleteCustom(desc) {
  if (desc.kind !== "custom") return;
  if (window.confirm && !window.confirm("Delete custom plan \"" + desc.name + "\"? Its day check-offs go with it; chapters you read stay read.")) return;
  NTApp.S.customPlans = (NTApp.S.customPlans || []).filter(function (cp) { return cp.id !== desc.custom.id; });
  if (certShowKey === desc.key) certShowKey = "";
  NTApp.persist(); NTApp.renderPlans();
}
/* Custom-plan scope: a whole-book select, or text like "Romans 8-12" (also "Romans 8" or just "Romans"). */
function parseRangeText(text) {
  var t = String(text || "").trim().replace(/\s+/g, " ");
  if (!t) return null;
  var m = t.match(/^(.+?)\s+(\d+)\s*-\s*(\d+)$/);
  if (m) return { bookRaw: m[1], from: +m[2], to: +m[3] };
  m = t.match(/^(.+?)\s+(\d+)$/);
  if (m) return { bookRaw: m[1], from: +m[2], to: +m[2] };
  return { bookRaw: t, from: 1, to: 0 };
}
function scopeItems(bookId, from, to) {
  var max = NTApp.chapterCount(bookId);
  var a = Math.max(1, Math.min(max, from || 1)), b = Math.max(a, Math.min(max, to || max)), items = [];
  for (var c = a; c <= b; c++) items.push({ b: bookId, c: c });
  return { items: items, from: a, to: b };
}
function scopeLabel(bookId, from, to) {
  var name = NTApp.bookById(bookId).name;
  return from === 1 && to === NTApp.chapterCount(bookId) ? name : name + " " + (from === to ? from : from + "-" + to);
}
function resolveBuilderScope(bookSelValue, rangeText) {
  var range = parseRangeText(rangeText);
  if (range) {
    var id = NTApp.resolveBookId ? NTApp.resolveBookId(range.bookRaw) : null;
    if (!id) return { error: "Could not find a book named \"" + range.bookRaw + "\". Try e.g. Romans 8-12." };
    var maxCh = NTApp.chapterCount(id);
    if (range.from > maxCh || range.to > maxCh) return { error: NTApp.bookById(id).name + " has " + maxCh + " chapters - check that range." };
    if (range.to && range.to < range.from) return { error: "The end of the range is before its start. Try e.g. Romans 8-12." };
    var s = scopeItems(id, range.from, range.to || NTApp.chapterCount(id));
    return { items: s.items, label: scopeLabel(id, s.from, s.to) };
  }
  if (!bookSelValue || !NTApp.bookById(bookSelValue)) return { error: "Pick a book or type a chapter range." };
  var whole = scopeItems(bookSelValue, 1, NTApp.chapterCount(bookSelValue));
  return { items: whole.items, label: scopeLabel(bookSelValue, 1, whole.to) };
}
function builderPreviewText(scope, perWeek, perDay, startStr) {
  if (scope.error) return scope.error;
  var chapters = scope.items.map(function (it) { return it.b + "|" + it.c; });
  var totalMin = chapters.reduce(function (a, x) { return a + chapterMinutes(x); }, 0);
  var days = groupByMinutes(chapters, perDay), end = planEndDate(startStr, days.length, perWeek);
  return scope.label + ": " + chapters.length + " chapters, about " + Math.round(totalMin) + " min total - " + days.length + (days.length === 1 ? " reading day" : " reading days") + " at about " + perDay + " min/day, " + perWeek + " day(s) a week - " + (diffDaysStr(startStr, end) + 1) + " calendar days, " + fmtDateLong(startStr) + " to " + fmtDateLong(end) + ".";
}
function isSpread(desc) { return desc.kind === "custom" ? !!(desc.custom.days && desc.custom.days.length) : !!((NTApp.S.planSpread || {})[desc.storeKey]); }
function descMetaHtml(desc, days) {
  var chapters = flatChapters(days).length, mins = descMinutes(desc), perDayTxt;
  if (mins) perDayTxt = "about " + mins + " min/day";
  else if (desc.def && desc.def.perDayChapters) perDayTxt = desc.def.perDayChapters + " chapter/day";
  else perDayTxt = "about " + Math.round(chapters / Math.max(1, days.length)) + " chapters/day";
  var start = descStartStr(desc), datesTxt;
  if (start) { var end = descDayDate(desc, days.length - 1) || planEndDate(start, days.length, desc.perWeek); datesTxt = fmtDateLong(start) + " to " + fmtDateLong(end) + " (" + (diffDaysStr(start, end) + 1) + " calendar days)"; }
  else datesTxt = "starts on the date you first mark a day done";
  var h = "<p class='muted'>" + chapters + " chapters - " + days.length + " reading days - " + perDayTxt + " - " + desc.perWeek + " day(s) a week - " + datesTxt + "</p>";
  if (desc.blurb) h += "<p class='muted'>" + NTApp.esc(desc.blurb) + "</p>";
  return h;
}
function statusHtml(desc, prog, days) {
  var lines = [], paused = pausedOf(desc);
  if (paused && !prog.complete) lines.push("Paused since " + fmtDateLong(paused) + ". Resume continues at the next unread day - paused days are not counted and nothing is auto-marked done.");
  var behind = overdueCount(desc, days.length);
  if (behind > 0) lines.push("Behind by " + behind + " day(s)." + (canSpread(desc, days) ? " " + catchupPreview(desc, days) + ". Press Spread remaining to apply." : " The original end date has passed, so spread is unavailable; pause and resume, or skip days as rest, to move the clock."));
  if (prog.skipped > 0) lines.push(prog.skipped + " rest day(s) skipped so far (skipped days are not marked done and their chapters stay unread in this plan).");
  if (isSpread(desc) && !prog.complete) lines.push("Remaining days were spread to catch up - daily load adjusted, finish date unchanged.");
  if (prog.complete) lines.push("Plan complete - well done. Print your certificate below to mark it.");
  return lines.map(function (x) { return "<p class='muted'>" + NTApp.esc(x) + "</p>"; }).join("");
}
function controlsHtml(desc, prog, days) {
  var paused = pausedOf(desc), started = !!descStartStr(desc), h = "";
  if (!prog.complete && started) h += "<button type='button' class='btn tonal' data-act='pause' data-pkey='" + desc.key + "'>" + (paused ? "Resume plan" : "Pause plan") + "</button> ";
  if (started && !paused && nextOpenIndex(desc, days.length) >= 0 && !prog.complete) h += "<button type='button' class='btn' data-act='skip' data-pkey='" + desc.key + "'>Skip today (rest day)</button> ";
  if (canSpread(desc, days)) h += "<button type='button' class='btn' data-act='spread' data-pkey='" + desc.key + "'>" + (spreadArmedKey === desc.key ? "Tap again: spread (catch up)" : "Spread remaining (catch up)") + "</button> ";
  h += planTailButtons(desc, prog);
  return h ? "<p class='row'>" + h + "</p>" : "";
}
function planTailButtons(desc, prog) { var h = ""; if (prog.complete) h += "<button type='button' class='btn primary' data-act='cert' data-pkey='" + desc.key + "'>Print certificate</button> "; if (desc.kind === "preset" && !prog.complete) h += "<button type='button' class='btn tonal' data-act='start' data-pkey='" + desc.key + "'>Start plan</button> "; if (desc.kind === "custom") h += "<button type='button' class='btn' data-act='del' data-pkey='" + desc.key + "'>Delete plan</button> "; return h; }
function cardHtml(desc) {
  var days = descDays(desc), prog = planProgress(desc, days.length);
  var h = "<div class='card'><h3>" + NTApp.esc(desc.name) + " - " + prog.done + "/" + days.length + " days done (" + prog.pct + "%)</h3>" +
    "<div class='progress'><div style='width:" + prog.pct + "%'></div></div>" + descMetaHtml(desc, days) + statusHtml(desc, prog, days) + controlsHtml(desc, prog, days);
  days.forEach(function (day, i) {
    var label = dayLabel(day) + dayReadNote(day);
    if (isSkippedDay(desc, i)) label += " - rest day (skipped)";
    if (label.length > 140) label = label.slice(0, 140) + "...";
    var isDone = isDoneDay(desc, i), first = day[0].split("|");
    h += "<div class='kv'><span><b>Day " + (i + 1) + "</b> <span class='muted'>" + NTApp.esc(label) + "</span></span><span class='row'><button type='button' class='btn' data-read='" + first[0] + "|" + first[1] + "'>Read</button><button type='button' class='btn" + (isDone ? " primary" : "") + "' data-plan='" + desc.key + "-" + i + "' aria-pressed='" + isDone + "'>" + (isDone ? "Done" : "Mark done") + "</button></span></div>";
  });
  return h + "</div>";
}
function planCard(n) { return cardHtml(legacyDesc(n)); }
function builderHtml() {
  var opts = NTApp.BOOKS.map(function (b) { return "<option value='" + b.id + "'>" + NTApp.esc(b.name) + "</option>"; }).join("");
  return "<div class='card'><h3>Build a custom plan</h3>" +
    "<p class='muted'>Pick a whole book, or type a chapter range such as \"Romans 8-12\". Reading time is estimated at 200 words a minute from the built-in text; whole chapters are grouped into days, and the calendar end date follows your days per week and start date. Saved custom plans are listed below the presets.</p>" +
    "<p class='row' style='flex-wrap:wrap'><label>Plan name <input type='text' id='cpName' placeholder='Auto from scope' style='width:min(200px,100%)'></label> " +
    "<label>Book <select id='cpBook'>" + opts + "</select></label> <label>Chapter range <input type='text' id='cpRange' placeholder='Romans 8-12' style='width:min(150px,100%)'></label> " +
    "<label>Days per week <input type='number' id='cpPerWeek' min='1' max='7' value='7' style='width:62px'></label> <label>Minutes per day <input type='number' id='cpPerDay' min='5' max='120' value='15' style='width:62px'></label> " +
    "<label>Start date <input type='date' id='cpStart' value='" + NTApp.todayKey() + "'></label> <button type='button' class='btn primary' id='cpBuild'>Build plan</button></p>" +
    "<p class='muted' id='cpPreview' aria-live='polite'></p></div>";
}
function clampInt(v, lo, hi, def) { var n = parseInt(v, 10); return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; }
function builderValues(el) {
  var startEl = el.querySelector("#cpStart");
  return { name: (el.querySelector("#cpName").value || "").trim().slice(0, 80), scope: resolveBuilderScope(el.querySelector("#cpBook").value, el.querySelector("#cpRange").value), perWeek: clampInt(el.querySelector("#cpPerWeek").value, 1, 7, 7), perDay: clampInt(el.querySelector("#cpPerDay").value, 5, 240, 15), start: startEl && parseDayStr(startEl.value) ? startEl.value : NTApp.todayKey() };
}
function updateBuilderPreview(el) { var p = el.querySelector("#cpPreview"); if (p) { var v = builderValues(el); p.textContent = builderPreviewText(v.scope, v.perWeek, v.perDay, v.start); var r = el.querySelector("#cpRange"); if (r) { if (v.scope.error) r.setAttribute("aria-invalid", "true"); else r.removeAttribute("aria-invalid"); } } }
function buildCustomFromBuilder(el) {
  var v = builderValues(el);
  if (v.scope.error) { NTApp.toast(v.scope.error); return; }
  var cp = { id: "c" + Date.now().toString(36) + Math.floor(Math.random() * 100000).toString(36), name: v.name || (v.scope.label + " custom plan"), items: v.scope.items, perWeek: v.perWeek, perDay: v.perDay, start: v.start, doneDays: [], skippedDays: [], paused: null, offsetDays: 0 };
  NTApp.S.customPlans = NTApp.S.customPlans || [];
  NTApp.S.customPlans.push(cp); NTApp.persist();
  NTApp.toast("Saved: " + builderPreviewText(v.scope, v.perWeek, v.perDay, v.start));
  NTApp.renderPlans(); refocusSel("#cpBuild");
}
/* Completion certificate (US-101): rendered in the Plans view; Print hides the other cards inline so only it prints. */
function certHtml(desc) {
  var days = descDays(desc), prog = planProgress(desc, days.length);
  var who = certName.trim() ? certName.trim() : "A reader of the New Testament";
  return "<div class='card' id='planCert'><h3 tabindex='-1'>Certificate of completion</h3>" +
    "<p>This certificate marks that <b id='certWho'>" + NTApp.esc(who) + "</b> " + (prog.done ? "completed" : "finished, with every day skipped,") + " <b>" + NTApp.esc(desc.name) + "</b>.</p>" +
    "<p class='muted'>Started " + fmtDateLong(descStartStr(desc)) + " - Finished " + fmtDateLong(NTApp.todayKey()) + " - " + prog.pct + "% complete (" + prog.done + "/" + days.length + " days done) - " + flatChapters(days).length + " chapters</p>" +
    "<p class='row no-print'><label>Your name <input type='text' id='certName' placeholder='Who should this certificate name?' value='" + NTApp.esc(certName) + "' style='width:min(260px,100%)'></label> " +
    "<button type='button' class='btn primary no-print' id='certPrintBtn'>Print certificate</button> <button type='button' class='btn no-print' id='certCloseBtn'>Close</button></p>" +
    "<p class='muted no-print'>Printing shows only this certificate. Skipped rest days count as not done in the percentage.</p></div>";
}
function printCertificate() {
  var cert = document.getElementById("planCert");
  if (!cert) return;
  var hidden = [];
  document.querySelectorAll("#view-plans .card").forEach(function (c) { if (c !== cert) { hidden.push(c); c.style.display = "none"; } });
  function restore() { hidden.forEach(function (c) { c.style.display = ""; }); }
  if (window.addEventListener) window.addEventListener("afterprint", restore, { once: true });
  window.print(); window.setTimeout(restore, 800);
}
function showCertificate(desc) { certShowKey = desc.key; NTApp.renderPlans(); var c = document.getElementById("planCert"); if (c && c.scrollIntoView) c.scrollIntoView(); var h = c ? c.querySelector("h3") : null; if (h) h.focus(); }
var planDescByKey = {};
function wireDayButtons(el) {
  el.querySelectorAll("[data-plan]").forEach(function (b) {
    b.addEventListener("click", function () { var raw = b.dataset.plan, cut = raw.lastIndexOf("-"), desc = planDescByKey[raw.slice(0, cut)]; if (desc) toggleDone(desc, +raw.slice(cut + 1)); });
  });
}
function wireReadButtons(el) {
  el.querySelectorAll("[data-read]").forEach(function (b) {
    b.addEventListener("click", function () { var p = b.dataset.read.split("|"); NTApp.openBook(p[0], +p[1]); });
  });
}
function wireControlButtons(el) {
  el.querySelectorAll("[data-act]").forEach(function (b) {
    b.addEventListener("click", function () {
      var desc = planDescByKey[b.dataset.pkey];
      if (!desc) return;
      if (b.dataset.act === "pause") pauseToggle(desc);
      else if (b.dataset.act === "start") startPreset(desc);
      else if (b.dataset.act === "skip") skipNextDay(desc);
      else if (b.dataset.act === "spread") spreadRemaining(desc);
      else if (b.dataset.act === "cert") showCertificate(desc);
      else if (b.dataset.act === "del") deleteCustom(desc);
    });
  });
}
function wireBuilder(el) {
  var btn = el.querySelector("#cpBuild");
  if (!btn) return;
  btn.addEventListener("click", function () { buildCustomFromBuilder(el); });
  var pvT = null;
  ["cpBook", "cpRange", "cpPerWeek", "cpPerDay", "cpStart"].forEach(function (id) { var inp = el.querySelector("#" + id); if (inp) inp.addEventListener("input", function () { clearTimeout(pvT); pvT = setTimeout(function () { updateBuilderPreview(el); }, 500); }); });
  updateBuilderPreview(el);
}
function wireCertButtons(el) {
  var inp = el.querySelector("#certName");
  if (inp) inp.addEventListener("input", function () { certName = inp.value; var who = el.querySelector("#certWho"); if (who) who.textContent = certName.trim() ? certName.trim() : "A reader of the New Testament"; });
  var printBtn = el.querySelector("#certPrintBtn");
  if (printBtn) printBtn.addEventListener("click", printCertificate);
  var closeBtn = el.querySelector("#certCloseBtn");
  if (closeBtn) closeBtn.addEventListener("click", function () { var k = certShowKey; certShowKey = ""; NTApp.renderPlans(); refocusSel("[data-act='cert'][data-pkey='" + k + "']"); });
}
NTApp.renderPlans = function () {
  var el = document.getElementById("view-plans");
  NTApp.S.customPlans = NTApp.S.customPlans || [];
  var descs = allDescriptors();
  planDescByKey = {};
  descs.forEach(function (d) { planDescByKey[d.key] = d; });
  var certDesc = planDescByKey[certShowKey];
  var cert = certDesc && planProgress(certDesc, descDays(certDesc).length).complete ? certHtml(certDesc) : "";
  el.innerHTML = "<h2 tabindex='-1'>Reading plans</h2>" +
    "<p class='muted'>7 days = a sampler of 12 key chapters (1-2 a day). 30 days = about 9 chapters a day. 90 days = about 3 chapters a day, the pace most people finish. Marking a day done also marks its chapters read and starts that plan's date (the Overview Today card uses it). Unchecking a day never un-reads chapters you actually read. Any plan can be paused (resume continues at the next unread day, with no days auto-marked done), skipped as a rest day, or - when you fall behind - spread over the days left to the same finish date.</p>" +
    builderHtml() + (NTApp.foundationsHtml ? NTApp.foundationsHtml() : "") + (NTApp.lectionaryHtml ? NTApp.lectionaryHtml() : "") + planCard(7) + planCard(30) + planCard(90) +
    descs.filter(function (d) { return d.kind === "preset"; }).map(cardHtml).join("") +
    descs.filter(function (d) { return d.kind === "custom"; }).map(cardHtml).join("") + cert;
  wireDayButtons(el); wireReadButtons(el); wireControlButtons(el); wireBuilder(el); wireCertButtons(el); if (NTApp.wireFoundations) NTApp.wireFoundations(el); if (NTApp.wireLectionary) NTApp.wireLectionary(el);
};
/* Overview Today card: the first started, unfinished plan (custom plans first, then 90/30/7-day, then presets). */
function activeTodayHtml(desc) {
  var days = descDays(desc), prog = planProgress(desc, days.length);
  if (prog.complete) return "<p><b>" + NTApp.esc(desc.name) + " complete</b><br><span class='muted'>Print your certificate in Plans.</span></p><button type='button' class='btn tonal' id='todayPlanBtn'>Open reading plans</button>";
  var paused = pausedOf(desc);
  if (paused) return "<p><b>" + NTApp.esc(desc.name) + " paused</b><br><span class='muted'>Paused since " + fmtDateLong(paused) + ". Resume in Plans - you will continue at the next unread day.</span></p><button type='button' class='btn tonal' id='todayPlanBtn'>Open reading plans</button>";
  var next = nextOpenIndex(desc, days.length);
  if (next < 0) return "";
  var label = dayLabel(days[next]);
  if (label.length > 160) label = label.slice(0, 160) + "...";
  var behind = overdueCount(desc, days.length), first = days[next][0].split("|");
  return "<p><b>" + NTApp.esc(desc.name) + " - Day " + (next + 1) + " of " + days.length + "</b><br><span class='muted'>" + NTApp.esc(label) + (behind ? "<br>Behind by " + behind + " day(s) - Spread remaining is in Plans." : "") + "</span></p><button type='button' class='btn tonal' id='todayReadBtn' data-book='" + first[0] + "' data-ch='" + first[1] + "'>" + NTApp.icon("read") + "Read today's chapters</button>";
}
function noActivePlanHtml() {
  var w = "No plan started yet: pick a plan and its first day will appear here.", act = "<p class='row'><button type='button' class='btn tonal' id='todayPlanBtn'>Open reading plans</button></p>";
  if (typeof NTApp.emptyStateHtml === "function") return NTApp.emptyStateHtml("plan", { why: w, actionHtml: act });
  return "<p class='muted'>" + w + "</p>" + act;
}
NTApp.activePlanToday = function () {
  var candidates = [];
  (NTApp.S.customPlans || []).forEach(function (cp) { candidates.push(customDesc(cp)); });
  candidates.push(legacyDesc(90), legacyDesc(30), legacyDesc(7));
  presetDefs().forEach(function (d) { candidates.push(presetDesc(d)); });
  var i, desc;
  for (i = 0; i < candidates.length; i++) { desc = candidates[i]; if (pausedOf(desc) && !planProgress(desc, descDays(desc).length).complete) return activeTodayHtml(desc); }
  for (i = 0; i < candidates.length; i++) { desc = candidates[i]; if (descStartStr(desc) && !planProgress(desc, descDays(desc).length).complete) return activeTodayHtml(desc); }
  return noActivePlanHtml();
};
