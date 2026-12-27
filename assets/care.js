"use strict";
/* US-223/US-224/US-226 slice: bedside care/visit resources (EPIC.md §22).
   Bedside passages, pre-visit checklist, and this slice's additions:
   US-223 situation picker/generator — pick a situation (grief, anxiety,
   illness, new baby, loneliness, thanksgiving, crisis, reconciliation)
   and NTApp.generateCarePlan() builds a caregiver-only plan: 2-3
   verseExists-valid passages with original one-line reasons, an original
   opening line, 3 original listening prompts, and an original avoid-list.
   No discussion questions, leader answers, quiz, or memorization cards.
   NTApp.carePrintHtml() is the participant print view: ONLY the chosen
   passages (title, reference, text) — never opening/prompts/avoid-list.
   US-226 dated check-in intentions {text, due} with Complete (stamps
   completedDate, clears from pending) / Snooze (+7 days from the later
   of due date and today, so a snoozed item drops out of the due list),
   persisted device-side; NTApp.dueCheckins() returns pending items due
   on/before today for the parent's on-open Overview hook (gentle only:
   no streak or plan-penalty language anywhere). US-224 care requests {text, name, scope, created, legacy} live under their own key "nt-atlas-care-requests", every entry sensitive:true, add/revoke guest-gated, revoke deletes the entry, capped at the newest 200; the list accessor returns [] in a guest session. Scope taxonomy (requester's chosen sharing scope): anonymous | first-name | named | follow-up. The full entry stays device-private; share/print/handover outputs are generated from it filtered by scope at generation time (anonymous = counts only, first-name = first name only, named = full name + text, follow-up = named + matching check-in intention status), so widening via setCareRequestScope or revoking changes the next output without editing the original text. MIGRATION (safest): pre-taxonomy entries (scope private|shared|missing|unknown) normalize to anonymous with legacy:true, labelled "migrated: anonymous until upgraded" in the panel, until the caregiver explicitly upgrades them. Non-anonymous entries also appear in a "My shared requests (this device)" list on the panel (visible on this device only).
   SENSITIVE-NOTE INTERPLAY (wave25/US-225): intention text is free text
   about OTHER people, stored ONLY under the care module's own key
   "nt-atlas-care-intentions" (NOT in S), every entry flagged
   sensitive:true. state.js stripSensitive()/buildBackupData and the
   journal export cover S.chNotes/prayers ONLY — they do NOT see this
   key, so nothing here is auto-stripped. Treat the key as device-only
   sensitive data: the parent must exclude it from every export/backup
   (as it does sensitive S entries) before any export can be called
   safe; until then it must never be exported. Generator plans and the
   checklist (ids only) hold no sensitive text and are not persisted
   beyond the in-memory plan. Generic, non-medical content only.
   Parent wiring still to do: load this script in index.html, add a
   [data-care-open] button, add "#careSheet:not([hidden])" to the parent
   Escape guards (NTApp.isCareOpen(); the sheet also handles its own
   Escape/Tab), render NTApp.dueCheckins() on open (Overview), and
   exclude CARE_INT_STORAGE_KEY and CARE_REQ_STORAGE_KEY from exports (see above).
   API: NTApp.CARE_PASSAGES, NTApp.CARE_GROUPS, NTApp.CARE_CHECKS,
   NTApp.CARE_STORAGE_KEY, NTApp.CARE_SITUATIONS,
   NTApp.CARE_INT_STORAGE_KEY, NTApp.openCare(), NTApp.closeCare(),
   NTApp.isCareOpen(), NTApp.wireCare(), NTApp.carePanelHtml(),
   NTApp.careChecks(), NTApp.toggleCareCheck(id, on),
   NTApp.resetCareChecks(), NTApp.generateCarePlan(id),
   NTApp.carePlanHtml(plan?), NTApp.carePrintHtml(planOrId),
   NTApp.careIntentionHtml(), NTApp.careIntentions(),
   NTApp.addCareIntention(text, due), NTApp.completeCareIntention(id),
   NTApp.snoozeCareIntention(id), NTApp.dueCheckins(today?), NTApp.CARE_REQ_STORAGE_KEY, NTApp.careRequestHtml(), NTApp.careRequests(), NTApp.sharedCareRequests(), NTApp.addCareRequest(text, scope, name?), NTApp.revokeCareRequest(id), NTApp.CARE_REQ_SCOPES, NTApp.careScopeLabel(scope), NTApp.setCareRequestScope(id, scope), NTApp.careSharePayload(), NTApp.careShareText(), NTApp.careHandoverHtml(). */
window.NTApp = window.NTApp || {};

var CARE_STORAGE_KEY = "nt-atlas-care-checks";
var CARE_CSS = "#careBackdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9100}"
  + "#careSheet{position:fixed;left:0;right:0;bottom:0;z-index:9101;max-height:85vh;overflow:auto;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25)}"
  + "#careSheet[hidden],#careBackdrop[hidden]{display:none!important}"
  + "#careSheet .care-group{margin:18px 0 0}"
  + "#careSheet .care-item{border-top:1px solid var(--line,#e6e6ea);padding:14px 0}"
  + "#careSheet .care-ref{font-weight:700;margin:0 0 4px}"
  + "#careSheet .care-why{margin:0 0 8px}"
  + "#careSheet .care-text{font-size:1.2rem;line-height:1.55;margin:0 0 10px}"
  + "#careSheet .care-act{min-height:48px;padding:10px 16px;margin:2px 6px 2px 0;font:inherit;font-size:1.05rem;cursor:pointer}"
  + "#careSheet .care-row{display:flex;align-items:center;gap:12px;min-height:48px;padding:6px 8px;border:1px solid var(--line,#e6e6ea);border-radius:12px;margin:0 0 8px;cursor:pointer}"
  + "#careSheet .care-row input{width:26px;height:26px;flex:0 0 auto;accent-color:var(--primary,#2563eb)}"
  + "#careSheet .care-row{flex-wrap:wrap}#careSheet div.care-row>span{flex:1 1 100%;min-width:0}#careSheet label.care-row>span{flex:1 1 0;min-width:0}#careSheet .care-row .care-act{flex:0 1 auto;white-space:normal;max-width:100%}#careSheet .care-row>label{flex:0 1 auto;min-width:0;max-width:100%}#careSheet .care-row select{max-width:100%}"
  + "#careSheet .care-prayer{border-left:3px solid var(--line,#e6e6ea);padding:6px 12px;margin:12px 0;font-style:italic}"
  + "#careSheet .care-print{display:none}"
  + "#careSheet .care-int-in{min-height:48px;padding:10px;font:inherit}"
  + "@media print{body>*:not(#careSheet){display:none!important}header,[id^='view-'],footer,#careBackdrop{display:none!important}#careSheet{position:static;max-height:none;overflow:visible;box-shadow:none;border:0}#careSheet>*:not(.care-print){display:none!important}#careSheet .care-print{display:block!important}}";
var CARE_GROUPS = [
  { id: "patient", title: "For the patient" },
  { id: "family", title: "For family keeping vigil" },
  { id: "visitor", title: "For the visitor's own strength" }
];
var CARE_PASSAGES = [
  { book: "JHN", ch: 14, from: 1, to: 3, group: "patient", title: "Do not let your hearts be troubled", why: "Jesus' own reassurance for a troubled heart, spoken while he prepared his friends for his leaving." },
  { book: "MAT", ch: 11, from: 28, to: 30, title: "Rest for the weary", group: "patient", why: "An invitation to rest, offered without any demand to feel better first." },
  { book: "REV", ch: 21, from: 4, to: 4, group: "patient", title: "He will wipe every tear away", why: "Hope held gently for suffering: tears are seen, and grief is not the last word." },
  { book: "PHP", ch: 4, from: 6, to: 7, group: "patient", title: "Peace guarding heart and mind", why: "For anxious hours: prayer instead of rumination, and a peace that guards rather than explains." },
  { book: "JHN", ch: 11, from: 33, to: 35, group: "family", title: "Jesus wept", why: "Grief is shared, not hurried: Jesus wept with his friends before he acted." },
  { book: "ROM", ch: 8, from: 38, to: 39, group: "family", title: "Nothing can separate us from God's love", why: "For a long vigil: no suffering or waiting puts anyone beyond God's love." },
  { book: "2CO", ch: 1, from: 3, to: 4, group: "family", title: "The God of all comfort", why: "Comfort received becomes comfort to give; sitting with others is itself a gentle ministry." },
  { book: "GAL", ch: 6, from: 9, to: 10, group: "visitor", title: "Do not grow weary in doing good", why: "For the visitor who feels their staying makes no difference: quiet good is not wasted." },
  { book: "HEB", ch: 4, from: 15, to: 16, group: "visitor", title: "Mercy and help in time of need", why: "A sympathetic high priest who understands weakness: an anchor for the visitor's own prayer." },
  { book: "1PE", ch: 5, from: 7, to: 7, group: "visitor", title: "Cast your cares on him", why: "The visitor also carries cares home; this verse names handing them over, not carrying them alone." }
];
var CARE_CHECKS = [
  { id: "passage", label: "Chosen a passage to read aloud — or to simply sit with quietly" },
  { id: "ribbon", label: "Placed a bookmark ribbon or marker at the passage" },
  { id: "water", label: "Water and tissues within easy reach" },
  { id: "prayer", label: "Read through the short prayer below, ready to say only if welcome" },
  { id: "phone", label: "Phone silenced" },
  { id: "time", label: "Decided roughly how long you can stay, so leaving can be unhurried" }
];
var CARE_PRAYER = "Lord Jesus, you wept with your friends and stayed close. Be close now. Give rest where there is pain, peace where there is fear, and comfort to everyone keeping vigil. Amen.";
/* US-223 situations: opening/prompts/avoid/reasons are original wording.
   refs = [book, ch, from, to, why]; title reused from CARE_PASSAGES on a
   match, otherwise the reference itself. All refs are verseExists-checked
   again at generation time (invalid ones are dropped, never shown). */
var CARE_SITUATIONS = [
  { id: "grief", label: "Grief", opening: "I am so very sorry. I came to be with you, and there is no need to find words for me.", prompts: ["What has this loss been like, hour by hour, since it happened?", "Who do you miss most in the ordinary moments of the day?", "What would feel like real help from the people around you this week?"], avoid: ["Promising that everything will feel better soon", "Explaining why this had to happen", "Comparing this loss with anyone else's"], refs: [["JHN", 11, 33, 35, "Jesus wept with his friends: grief is met with tears, not hurry."], ["REV", 21, 4, 4, "A promise that tears are wiped away — held out gently, not pressed."], ["ROM", 8, 38, 39, "Nothing in this loss can separate anyone from God's love."]] },
  { id: "anxiety", label: "Anxiety", opening: "You don't have to hold this together while I'm here. We can just sit with it for a while.", prompts: ["What tends to crowd into your thoughts when the house goes quiet?", "What has felt even slightly steady on the harder days?", "Is there anything practical I can take off your plate today?"], avoid: ["Telling them not to worry", "Listing reasons they should feel calm", "Rushing to fix what cannot be fixed in one visit"], refs: [["PHP", 4, 6, 7, "Prayer in place of rumination, and a peace that guards rather than explains."], ["JHN", 14, 27, 27, "Jesus leaves his own peace — a gift, not a demand to feel better."], ["1PE", 5, 7, 7, "Cares are handed over, one by one, to one who cares."]] },
  { id: "illness", label: "Illness", opening: "I'm glad you let me come. Rest as much as you need — I'll be right here.", prompts: ["How are you sleeping, and what does the day feel like now?", "What do the treatments or appointments ask of you most?", "What small thing would make today feel a little more bearable?"], avoid: ["Offering medical advice or comparing treatments", "Saying how strong they look if it isn't true", "Treating a bad day as a lack of faith"], refs: [["MAT", 11, 28, 30, "Rest offered to the weary, without any condition attached."], ["2CO", 1, 3, 4, "Comfort that is received quietly becomes comfort that can be given."], ["JHN", 14, 1, 3, "A room being prepared: hope held steady in a long illness."]] },
  { id: "new-baby", label: "New baby", opening: "Congratulations — what a wonder. How are you both doing in these first days?", prompts: ["How are the nights going, honestly?", "What has surprised you most so far?", "What can I do, cook, or carry for you this week?"], avoid: ["Unsolicited sleep or feeding advice", "Comparing this baby with other children", "Staying past the point where rest is needed"], refs: [["MRK", 10, 13, 16, "Jesus welcomes children close: this little one is received with blessing."], ["MAT", 18, 5, 6, "Welcoming a little one is welcoming Jesus himself."], ["1TH", 5, 16, 18, "A short thanksgiving for a new life, morning by morning."]] },
  { id: "loneliness", label: "Loneliness", opening: "I was glad of the chance to come by. You don't need company to be entertaining — I'm happy to just be here.", prompts: ["What does an ordinary day look like for you now?", "When do you feel the loneliness most keenly?", "Who else would you like to see or hear from more often?"], avoid: ["Suggesting they simply get out more", "Filling every silence with your own stories", "Promising visits you may not keep"], refs: [["JHN", 14, 18, 18, "'I will not leave you as orphans' — presence promised, not advice."], ["MAT", 28, 20, 20, "'I am with you always': the promise outlasts every quiet evening."], ["ROM", 8, 38, 39, "No distance or silence puts anyone beyond God's love."]] },
  { id: "thanksgiving", label: "Thanksgiving", opening: "It does my heart good to see you. Shall we give thanks together for what lies before us?", prompts: ["What gift from the past season do you find yourself thanking God for?", "Where have you noticed his kindness in small, ordinary ways?", "Who else shared in that goodness, and can we name them in thanks?"], avoid: ["Turning thanks into a lesson for others", "Rushing past simple gratitude to requests", "Assuming joy means nothing is still hard"], refs: [["1TH", 5, 16, 18, "Rejoice, pray, give thanks — thanksgiving as a daily habit."], ["2CO", 9, 15, 15, "Thanks for a gift too great for words."], ["COL", 3, 17, 17, "Everything done in Jesus' name, with gratitude."]] },
  { id: "crisis", label: "Crisis", opening: "I'm here, and I'm not going anywhere. We will take this one step at a time.", prompts: ["What is the hardest part of this moment for you right now?", "What feels most urgent, and what can wait until tomorrow?", "Who else should we call, and what can I take over today?"], avoid: ["Long explanations or theology in the first minutes", "Asking for details they are not ready to give", "Promising outcomes nobody can promise"], refs: [["PHP", 4, 6, 7, "In the crisis itself: prayer, and a peace that guards heart and mind."], ["ROM", 8, 38, 39, "Even now, nothing separates them from God's love."], ["HEB", 4, 15, 16, "A high priest who understands weakness — mercy right when it is needed."]] },
  { id: "reconciliation", label: "Reconciliation", opening: "Thank you for letting me come. I would rather we spoke honestly than stayed apart.", prompts: ["What has this strained relationship cost you, day by day?", "What do you wish the other person understood about those days?", "What would a first small step toward peace look like, if any?"], avoid: ["Taking sides or rehearsing the other person's faults", "Pressing forgiveness as a deadline", "Minimising hurt with quick reassurance"], refs: [["MAT", 5, 23, 24, "Leave the gift and be reconciled first — peace repaired before worship."], ["COL", 3, 13, 13, "Forgive as the Lord forgave — held out as possibility, never pressure."], ["ROM", 12, 18, 18, "Do what depends on you: live peaceably, in your own part."]] }
];
var CARE_INT_STORAGE_KEY = "nt-atlas-care-intentions"; var CARE_REQ_STORAGE_KEY = "nt-atlas-care-requests";
var CARE_REQ_SCOPES = ["anonymous", "first-name", "named", "follow-up"]; var CARE_REQ_SCOPE_LABELS = { anonymous: "Anonymous", "first-name": "First name only", named: "Named", "follow-up": "Named + follow-up" };
var careSituationId = "grief"; var careIntentionsCache = null; var careRequestsCache = null;
var careSheetEl = null; var careBackdropEl = null; var careReturnEl = null;
var careWired = false; var careChecksCache = null;

function careEsc(s) {
  if (typeof NTApp.esc === "function") return NTApp.esc(s);
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function careIcon(name, label) {
  if (!name || typeof NTApp.icon !== "function") return label;
  return NTApp.icon(name) + " " + label;
}
function careIsValid(p) {
  if (!p || !p.book || !p.ch || !p.from || !p.to || p.to < p.from) return false;
  if (typeof NTApp.verseExists === "function") { for (var v = p.from; v <= p.to; v++) { if (!NTApp.verseExists(p.book, p.ch, v)) return false; } return true; }
  if (typeof NTApp.verseText === "function") return !!NTApp.verseText(p.book, p.ch, p.from);
  return false;
}
function careValidPassages() { return CARE_PASSAGES.filter(careIsValid); }
function careRef(p) {
  var book = NTApp.bookById ? NTApp.bookById(p.book) : null;
  var name = book ? book.name : p.book;
  return p.from === p.to ? name + " " + p.ch + ":" + p.from : name + " " + p.ch + ":" + p.from + "-" + p.to;
}
function carePassageText(p) {
  if (typeof NTApp.verseText !== "function") return "";
  var parts = [];
  for (var v = p.from; v <= p.to; v++) {
    var t = NTApp.verseText(p.book, p.ch, v);
    if (t) parts.push(t);
  }
  return parts.join(" ");
}
function careValidCheckIds() {
  var valid = {};
  CARE_CHECKS.forEach(function (c) { valid[c.id] = true; });
  return valid;
}
function careLoadChecks() {
  if (careChecksCache) return careChecksCache;
  var set = {};
  try {
    var raw = (typeof localStorage !== "undefined" && localStorage) ? localStorage.getItem(CARE_STORAGE_KEY) : null;
    var arr = raw ? JSON.parse(raw) : [];
    if (Array.isArray(arr)) {
      var valid = careValidCheckIds();
      arr.forEach(function (k) { if (typeof k === "string" && valid[k]) set[k] = true; });
    }
  } catch (e) { set = {}; }
  careChecksCache = set;
  return set;
}
function careSaveChecks() {
  try {
    if (typeof localStorage !== "undefined" && localStorage) {
      localStorage.setItem(CARE_STORAGE_KEY, JSON.stringify(Object.keys(careChecksCache || {}).sort()));
    }
  } catch (e) { /* storage unavailable: checks still toggle in memory this visit */ }
}
function careChecks() { return Object.keys(careLoadChecks()).sort(); }
function careToggle(id, on) {
  if (!careValidCheckIds()[id]) return false;
  var set = careLoadChecks();
  if (on === undefined ? !set[id] : !!on) set[id] = true; else delete set[id];
  careSaveChecks();
  careRenderProgress();
  return true;
}
function careResetChecks() {
  careChecksCache = {};
  careSaveChecks();
  if (careSheetEl && careSheetEl.querySelectorAll) {
    careSheetEl.querySelectorAll("input[data-care-key]").forEach(function (i) { i.checked = false; });
  }
  careRenderProgress();
}
function careProgressText() {
  return careChecks().length + " of " + CARE_CHECKS.length + " ready";
}
function careRenderProgress() {
  if (!careSheetEl || !careSheetEl.querySelector) return;
  var el = careSheetEl.querySelector(".care-progress");
  if (el) el.textContent = careProgressText();
}
function careItemHtml(p) {
  var data = "data-care-book='" + p.book + "' data-care-ch='" + p.ch + "' data-care-from='" + p.from + "' data-care-to='" + p.to + "'";
  return "<section class='care-item'><h4 style='margin:0 0 4px'>" + careEsc(p.title) + "</h4>" +
    "<p class='care-ref'>" + careEsc(careRef(p)) + "</p>" +
    "<p class='care-why muted'>" + careEsc(p.why) + "</p>" +
    "<p class='care-text'>" + careEsc(carePassageText(p)) + "</p>" +
    "<div class='row'>" +
    "<button type='button' class='btn primary care-act' data-care-act='listen' " + data + ">" + careIcon("volume", "Listen") + "</button>" +
    "<button type='button' class='btn tonal care-act' data-care-act='read' " + data + ">" + careIcon("read", "Read") + "</button>" +
    "</div></section>";
}
function careGroupHtml(group, valid) {
  var items = "";
  valid.forEach(function (p) { if (p.group === group.id) items += careItemHtml(p); });
  if (!items) return "";
  return "<section class='care-group'><h3 style='margin:0 0 6px'>" + careEsc(group.title) + "</h3>" + items + "</section>";
}
function careCheckRowHtml(c, checked) {
  return "<label class='care-row'><input type='checkbox' data-care-key='" + careEsc(c.id) + "'" +
    (checked ? " checked" : "") + "><span>" + careEsc(c.label) + "</span></label>";
}
function careChecklistHtml() {
  var set = careLoadChecks();
  var rows = "";
  CARE_CHECKS.forEach(function (c) { rows += careCheckRowHtml(c, !!set[c.id]); });
  return "<section class='care-group'><h3 style='margin:0 0 6px'>Before you go in</h3>" +
    "<p class='care-progress' aria-live='polite'>" + careEsc(careProgressText()) + "</p>" +
    rows +
    "<blockquote class='care-prayer'>" + careEsc(CARE_PRAYER) + "</blockquote>" +
    "<p><button type='button' class='btn tonal care-act' data-care-act='reset'>Reset checklist</button></p></section>";
}
function carePad2(n) { return (n < 10 ? "0" : "") + n; }
function careTodayStr(d) { var x = d || new Date(); return x.getFullYear() + "-" + carePad2(x.getMonth() + 1) + "-" + carePad2(x.getDate()); }
function careValidDay(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof s === "string" ? s : ""); if (!m) return false; var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]; }
function careAddDays(s, n) { var p = String(s).split("-"); var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return d.getUTCFullYear() + "-" + carePad2(d.getUTCMonth() + 1) + "-" + carePad2(d.getUTCDate()); }
function careSituation(id) { var f = null; CARE_SITUATIONS.forEach(function (s) { if (s.id === id) f = s; }); return f; }
function careExpandRef(r) { var p = { book: r[0], ch: r[1], from: r[2], to: r[3], title: "", why: r[4] || "" }; CARE_PASSAGES.forEach(function (m) { if (m.book === p.book && m.ch === p.ch && m.from === p.from && m.to === p.to) p.title = m.title; }); if (!p.title) p.title = careRef(p); p.ref = careRef(p); p.text = carePassageText(p); return p; }
function careGeneratePlan(id) { var sit = careSituation(id || careSituationId); if (!sit) return null; var passages = []; sit.refs.forEach(function (r) { var p = careExpandRef(r); if (passages.length < 3 && careIsValid(p)) passages.push(p); }); if (!passages.length) return null; return { situation: sit.id, label: sit.label, opening: sit.opening, prompts: sit.prompts.slice(), avoid: sit.avoid.slice(), passages: passages }; }
function carePlanPrintHtml(plan) { var pl = plan && plan.passages ? plan : careGeneratePlan(plan); if (!pl) return ""; var items = ""; pl.passages.forEach(function (p) { items += "<section class='care-print-item'><h3 style='margin:0 0 4px'>" + careEsc(p.title) + "</h3><p class='care-ref'>" + careEsc(p.ref || careRef(p)) + "</p><p class='care-text'>" + careEsc(p.text || carePassageText(p)) + "</p></section>"; }); return "<section class='care-print'>" + items + "</section>"; }
function carePickerHtml() { var b = ""; CARE_SITUATIONS.forEach(function (s) { b += "<button type='button' class='btn tonal care-act' data-care-act='gen' data-care-sit='" + careEsc(s.id) + "' aria-pressed='" + (s.id === careSituationId ? "true" : "false") + "'>" + careEsc(s.label) + "</button>"; }); return "<section class='care-group'><h3 style='margin:0 0 6px'>Prepare for a visit</h3><p class='muted'>Pick the situation. This plan is for you alone; the print view shows only the passage.</p><div class='row'>" + b + "</div></section>"; }
function careListHtml(title, items) { var lis = ""; items.forEach(function (t) { lis += "<li>" + careEsc(t) + "</li>"; }); return "<h4 style='margin:12px 0 4px'>" + careEsc(title) + "</h4><ul style='margin:0;padding-left:22px'>" + lis + "</ul>"; }
function carePlanHtml(plan) { var pl = plan && plan.passages ? plan : careGeneratePlan(plan && plan.situation ? plan.situation : careSituationId); var head = carePickerHtml(); if (!pl) return head + "<p class='muted'>Choose a situation above to prepare.</p>"; var items = ""; pl.passages.forEach(function (p) { items += careItemHtml(p); }); return head + "<section class='care-group'><h3 style='margin:0 0 6px'>For a " + careEsc(pl.label) + " visit — for you alone</h3><blockquote class='care-prayer'>" + careEsc(pl.opening) + "</blockquote><h4 style='margin:12px 0 4px'>Passages to bring</h4>" + items + careListHtml("Listening prompts", pl.prompts) + careListHtml("Topics to avoid", pl.avoid) + "</section>" + carePlanPrintHtml(pl); }
function careRawIntentions() { try { var raw = (typeof localStorage !== "undefined" && localStorage) ? localStorage.getItem(CARE_INT_STORAGE_KEY) : null; var arr = raw ? JSON.parse(raw) : []; return Array.isArray(arr) ? arr : []; } catch (e) { return []; } }
function careNormalizeIntention(e) { if (!e || typeof e.id !== "string" || !e.id || typeof e.text !== "string" || !e.text || !careValidDay(e.due)) return null; return { id: e.id, text: e.text.slice(0, 200), due: e.due, created: careValidDay(e.created) ? e.created : "", done: e.done === true, completedDate: careValidDay(e.completedDate) ? e.completedDate : "", sensitive: true }; }
function careLoadIntentions() { if (careIntentionsCache) return careIntentionsCache; var out = []; try { careRawIntentions().forEach(function (e) { var n = careNormalizeIntention(e); if (n) out.push(n); }); } catch (e) { out = []; } careIntentionsCache = out; return out; }
function careSaveIntentions() { try { if (typeof localStorage !== "undefined" && localStorage) localStorage.setItem(CARE_INT_STORAGE_KEY, JSON.stringify(careIntentionsCache || [])); } catch (e) { /* unavailable: intentions still work in memory */ } }
function carePendingIntentions() { return careLoadIntentions().filter(function (e) { return !e.done; }).sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : (a.created < b.created ? -1 : a.created > b.created ? 1 : 0); }); }
function careDueCheckins(today) { var t = careValidDay(today) ? today : careTodayStr(); return carePendingIntentions().filter(function (e) { return e.due <= t; }); }
function careAddIntention(text, due) { if (typeof NTApp.isGuestSession === "function" && NTApp.isGuestSession()) return null; var t = String(text == null ? "" : text).trim().slice(0, 200); if (!t) return null; var e = { id: "ci-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7), text: t, due: careValidDay(due) ? due : careTodayStr(), created: careTodayStr(), done: false, completedDate: "", sensitive: true }; careLoadIntentions().push(e); careSaveIntentions(); return e; }
function careFindIntention(id) { var f = null; careLoadIntentions().forEach(function (e) { if (e.id === id) f = e; }); return f; }
function careCompleteIntention(id) { var e = careFindIntention(id); if (!e || e.done) return false; e.done = true; e.completedDate = careTodayStr(); careSaveIntentions(); careRenderIntList(); return true; }
function careSnoozeIntention(id) { var e = careFindIntention(id); if (!e || e.done) return false; var t = careTodayStr(); e.due = careAddDays(e.due > t ? e.due : t, 7); careSaveIntentions(); careRenderIntList(); return true; }
function careIntItemHtml(e) { var when = e.due < careTodayStr() ? "due " + e.due + " (overdue)" : "due " + e.due; return "<div class='care-row'><span>" + careEsc(e.text) + " <span class='muted'>— " + careEsc(when) + "</span></span><button type='button' class='btn primary care-act' data-care-act='int-complete' data-care-id='" + careEsc(e.id) + "'>Complete</button><button type='button' class='btn tonal care-act' data-care-act='int-snooze' data-care-id='" + careEsc(e.id) + "'>Snooze 7 days</button></div>"; }
function careIntListHtml() { var list = carePendingIntentions(); if (!list.length) return "<p class='muted'>No check-ins planned.</p>"; var out = ""; list.forEach(function (e) { out += careIntItemHtml(e); }); return out; }
function careIntentionHtml() { return "<section class='care-group'><h3 style='margin:0 0 6px'>Check-in intentions</h3><p class='muted'>A gentle prompt when one is due — no streaks, no penalties. Kept on this device only.</p><div class='row'><input id='careIntText' class='care-int-in' type='text' maxlength='200' placeholder='Who to call or visit, and about what' aria-label='Check-in text' style='flex:1'><input id='careIntDue' class='care-int-in' type='date' value='" + careTodayStr() + "' aria-label='Check-in date'><button type='button' class='btn primary care-act' data-care-act='int-add'>Add</button></div><div id='careIntList'>" + careIntListHtml() + "</div></section>"; }
function careRenderIntList() { if (!careSheetEl || !careSheetEl.querySelector) return; var el = careSheetEl.querySelector("#careIntList"); if (el) el.innerHTML = careIntListHtml(); }
function careRawRequests() { try { var raw = (typeof localStorage !== "undefined" && localStorage) ? localStorage.getItem(CARE_REQ_STORAGE_KEY) : null; var arr = raw ? JSON.parse(raw) : []; return Array.isArray(arr) ? arr : []; } catch (e) { return []; } }
function careNormalizeRequest(e) { if (!e || typeof e.id !== "string" || !e.id || typeof e.text !== "string" || !e.text) return null; var known = CARE_REQ_SCOPES.indexOf(e.scope) >= 0; return { id: e.id, text: e.text.slice(0, 200), name: typeof e.name === "string" ? e.name.trim().slice(0, 120) : "", scope: known ? e.scope : "anonymous", legacy: known ? e.legacy === true : true, created: careValidDay(e.created) ? e.created : "", sensitive: true }; }
function careLoadRequests() { if (careRequestsCache) return careRequestsCache; var out = []; try { careRawRequests().forEach(function (e) { var n = careNormalizeRequest(e); if (n) out.push(n); }); } catch (e) { out = []; } careRequestsCache = out.slice(-200); return careRequestsCache; }
function careSaveRequests() { try { if (typeof localStorage !== "undefined" && localStorage) { careRequestsCache = (careRequestsCache || []).slice(-200); localStorage.setItem(CARE_REQ_STORAGE_KEY, JSON.stringify(careRequestsCache)); return true; } } catch (e) { /* unavailable: caller surfaces the failure */ } return false; }
function careRequests() { if (typeof NTApp.isGuestSession === "function" && NTApp.isGuestSession()) return []; return careLoadRequests().slice().sort(function (a, b) { return a.created < b.created ? -1 : a.created > b.created ? 1 : 0; }).slice(-200); }
function careSharedRequests() { return careRequests().filter(function (e) { return e.scope !== "anonymous"; }); }
function careScopeLabel(s) { return CARE_REQ_SCOPE_LABELS[s] || CARE_REQ_SCOPE_LABELS.anonymous; } function careFirstNameOf(e) { var n = String((e && e.name) || "").trim(); return n ? n.split(/\s+/)[0] : ""; } function careFullNameOf(e) { return String((e && e.name) || "").trim(); }
function careScopeOptionsHtml(sel) { var out = ""; CARE_REQ_SCOPES.forEach(function (s) { out += "<option value='" + s + "'" + (s === sel ? " selected" : "") + ">" + careEsc(CARE_REQ_SCOPE_LABELS[s]) + "</option>"; }); return out; }
function careScopeSelectEl(id) { var el = null; if (careSheetEl.querySelector) el = careSheetEl.querySelector("select[data-care-req-scope='" + String(id).replace(/'/g, "\\'") + "']"); if (!el && careSheetEl.querySelectorAll) { var nodes = careSheetEl.querySelectorAll("select[data-care-req-scope]"); for (var i = 0; nodes && i < nodes.length; i++) { if (nodes[i].dataset && nodes[i].dataset.careReqScope === id) { el = nodes[i]; break; } } } return el; }
function careRestoreScopeFocus(id) { if (!careSheetEl || !id) return; var el = careScopeSelectEl(id); if (el && el.focus) el.focus(); }
function careIntentionStatusFor(e) { var needle = String((e && e.name) || "").trim().toLowerCase(); if (!needle) return "No check-in planned"; var ints = careLoadIntentions().filter(function (i) { return i.text.toLowerCase().indexOf(needle) >= 0; }); var pend = ints.filter(function (i) { return !i.done; }).sort(function (a, b) { return a.due < b.due ? -1 : 1; }); if (pend.length) return pend[0].due <= careTodayStr() ? "Check-in due " + pend[0].due : "Next check-in " + pend[0].due; var done = ints.filter(function (i) { return i.done && i.completedDate; }).sort(function (a, b) { return a.completedDate < b.completedDate ? 1 : -1; }); return done.length ? "Last check-in completed " + done[0].completedDate : "No check-in planned"; }
function careSharePayload() { var counts = { anonymous: 0, "first-name": 0, named: 0, "follow-up": 0, total: 0 }; var items = []; careRequests().forEach(function (e) { counts.total++; counts[e.scope]++; if (e.scope === "anonymous") return; if (e.scope === "first-name") { var fn = careFirstNameOf(e); if (fn) items.push({ scope: e.scope, name: fn }); return; } var it = { scope: e.scope, name: careFullNameOf(e), text: e.text }; if (e.scope === "follow-up") it.intentionStatus = careIntentionStatusFor(e); items.push(it); }); return { counts: counts, items: items }; }
function careShareText() { var p = careSharePayload(); var lines = ["Care requests to share (" + p.counts.total + " recorded, " + p.counts.anonymous + " anonymous: counts only)"]; p.items.forEach(function (it) { lines.push("- " + (it.name ? it.name : "No name given") + (it.text ? " \u2014 " + it.text : "") + (it.intentionStatus ? " [" + it.intentionStatus + "]" : "")); }); return lines.join("\n"); }
function careHandoverHtml() { var p = careSharePayload(); var first = "", named = "", fol = ""; p.items.forEach(function (it) { if (it.scope === "first-name") first += "<li>" + careEsc(it.name) + "</li>"; else if (it.scope === "follow-up") fol += "<li>" + careEsc(it.name ? it.name : "No name given") + (it.text ? " \u2014 " + careEsc(it.text) : "") + " <span class='muted'>\u2014 " + careEsc(it.intentionStatus || "") + "</span></li>"; else named += "<li>" + careEsc(it.name ? it.name : "No name given") + (it.text ? " \u2014 " + careEsc(it.text) : "") + "</li>"; }); var list = function (t) { return "<ul style='margin:0;padding-left:22px'>" + t + "</ul>"; }; return "<section class='care-print care-handover' id='careHandover'><h3 style='margin:0 0 6px'>Care handover</h3><p class='muted'>Each request at its chosen scope; widening or revoking a scope changes the next sheet without editing the request.</p><p>Anonymous requests: " + p.counts.anonymous + " (names and details withheld)</p>" + (first ? "<h4 style='margin:12px 0 4px'>First name only</h4>" + list(first) : "") + (named ? "<h4 style='margin:12px 0 4px'>Named</h4>" + list(named) : "") + (fol ? "<h4 style='margin:12px 0 4px'>Named, with follow-up</h4>" + list(fol) : "") + "</section>"; }
function careAddRequest(text, scope, name) { if (typeof NTApp.isGuestSession === "function" && NTApp.isGuestSession()) return null; var t = String(text == null ? "" : text).trim().slice(0, 200); if (!t) return null; var e = { id: "cr-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7), text: t, name: typeof name === "string" ? name.trim().slice(0, 120) : "", scope: CARE_REQ_SCOPES.indexOf(scope) >= 0 ? scope : "anonymous", legacy: false, created: careTodayStr(), sensitive: true }; var prev = careLoadRequests().slice(); careLoadRequests().push(e); if (!careSaveRequests()) { careRequestsCache = prev; careToast("Could not save care request. Please try again."); return null; } return e; }
function careRevokeRequest(id) { if (typeof NTApp.isGuestSession === "function" && NTApp.isGuestSession()) return false; var list = careLoadRequests(); var kept = list.filter(function (e) { return e.id !== id; }); if (kept.length === list.length) return false; careRequestsCache = kept; if (!careSaveRequests()) { careRequestsCache = list; careToast("Could not save care request. Please try again."); return false; } careRenderReqList(); return true; } function careSetRequestScope(id, scope) { if (typeof NTApp.isGuestSession === "function" && NTApp.isGuestSession()) return false; if (CARE_REQ_SCOPES.indexOf(scope) < 0) return false; var list = careLoadRequests(); var prev = list.map(function (e) { return Object.assign({}, e); }); var found = false; list.forEach(function (e) { if (e.id === id) { e.scope = scope; e.legacy = false; found = true; } }); if (!found) return false; if (!careSaveRequests()) { careRequestsCache = prev; careRenderReqList(); careToast("Could not save care request. Please try again."); careRestoreScopeFocus(id); return false; } careRenderReqList(); careRestoreScopeFocus(id); return true; }
function careReqItemHtml(e) { return "<div class='care-row'><span>" + careEsc(e.text) + " <span class='muted'>— " + careEsc(careScopeLabel(e.scope)) + (e.legacy ? " \u00b7 migrated: anonymous until upgraded" : "") + (e.created ? " · " + careEsc(e.created) : "") + "</span></span><label class='muted'>Scope <select class='care-int-in' data-care-req-scope='" + careEsc(e.id) + "' aria-label='Sharing scope for: " + careEsc(e.text) + "'>" + careScopeOptionsHtml(e.scope) + "</select></label><button type='button' class='btn tonal care-act' data-care-act='req-revoke' data-care-id='" + careEsc(e.id) + "'>Revoke</button></div>"; }
function careReqListHtml(list, emptyText) { if (!list.length) return "<p class='muted'>" + careEsc(emptyText || "No care requests yet.") + "</p>"; var out = ""; list.forEach(function (e) { out += careReqItemHtml(e); }); return out; }
function careRequestHtml() { return "<section class='care-group'><h3 style='margin:0 0 6px'>Care requests</h3><p class='muted'>Record who to pray for or check on, and the scope they agreed to: anonymous (counts only in share/print), first name only, named, or named with follow-up visits. Kept on this device only; changing scope or revoking changes the next share or print without editing the request.</p><div class='row'><input id='careReqName' class='care-int-in' type='text' maxlength='120' placeholder='Full name (optional)' aria-label='Person full name' style='flex:1'><input id='careReqText' class='care-int-in' type='text' maxlength='200' placeholder='Who to pray for or check on' aria-label='Care request text' style='flex:1'><select id='careReqScope' class='care-int-in' aria-label='Sharing scope'>" + careScopeOptionsHtml("anonymous") + "</select><button type='button' class='btn primary care-act' data-care-act='req-add'>Add</button></div><div id='careReqList'>" + careReqListHtml(careRequests()) + "</div><h3 style='margin:12px 0 6px'>My shared requests (this device)</h3><p class='muted'>Non-anonymous requests appear here on this device only; anonymous requests are counts only in share and print outputs.</p><div id='careSharedList'>" + careReqListHtml(careSharedRequests(), "No shared care requests.") + "</div><div class='row'><button type='button' class='btn tonal care-act' data-care-act='req-share'>Copy share summary</button></div></section>" + careHandoverHtml() + ""; }
function careRenderReqList() { if (!careSheetEl || !careSheetEl.querySelector) return; var el = careSheetEl.querySelector("#careReqList"); if (el) el.innerHTML = careReqListHtml(careRequests()); var sh = careSheetEl.querySelector("#careSharedList"); if (sh) sh.innerHTML = careReqListHtml(careSharedRequests(), "No shared care requests."); var hv = careSheetEl.querySelector("#careHandover"); if (hv && "outerHTML" in hv) hv.outerHTML = careHandoverHtml(); else if (hv) hv.innerHTML = careHandoverHtml(); }
function careReqField(sel) { return careSheetEl && careSheetEl.querySelector ? careSheetEl.querySelector(sel) : null; }
function careActReqAdd() { var tin = careReqField("#careReqText"); var sin = careReqField("#careReqScope"); var nin = careReqField("#careReqName"); var text = tin ? tin.value : ""; if (!String(text == null ? "" : text).trim()) { careToast("Write a care request, then tap Add."); return; } if (!careAddRequest(text, sin ? sin.value : "", nin ? nin.value : "")) return; if (tin) tin.value = ""; if (nin) nin.value = ""; careRenderReqList(); careToast("Care request added"); }
function careActReqRevoke(btn) { if (careRevokeRequest(btn.dataset.careId)) careToast("Care request revoked"); } function careActReqShare() { var t = careShareText(); if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(function () { careToast("Share summary copied"); }, function () { careToast("Could not copy \u2014 use Print for the handover sheet"); }); } else careToast("Copy unavailable \u2014 use Print for the handover sheet"); }
function carePanelHtml() {
  var valid = careValidPassages(); var groups = "";
  CARE_GROUPS.forEach(function (g) { groups += careGroupHtml(g, valid); });
  return "<div class='row' style='align-items:center;justify-content:space-between'>" +
    "<h2 id='careSheetTitle' tabindex='-1' style='margin:0'>Care and visiting</h2>" +
    "<button type='button' class='btn tonal care-act' data-care-act='print'>" + careIcon("print", "Print") + "</button>" +
    "<button type='button' class='btn tonal care-act' data-care-act='close'>" + careIcon("check", "Close") + "</button></div>" +
    "<p class='muted'>Presence and listening first. Choose one passage, read it slowly or listen, and let quiet be enough. This sheet offers Scripture and practical reminders only — no medical advice. Follow the patient's and the care team's guidance.</p>" +
    carePlanHtml() +
    groups +
    careIntentionHtml() + careRequestHtml() +
    careChecklistHtml() +
    "<p class='muted'>Text: Berean Standard Bible. Your checklist stays on this device.</p>";
}
function careToast(msg) { if (typeof NTApp.toast === "function") NTApp.toast(msg); }
function careBestListenFrom(from) {
  if (typeof document.querySelectorAll !== "function") return null;
  var best = null, bestV = 0;
  document.querySelectorAll("[data-listen-from]").forEach(function (b) {
    var v = b.dataset ? +b.dataset.listenFrom : 0;
    if (v && v <= from && v > bestV) { bestV = v; best = b; }
  });
  return best;
}
function careTryStartListen(btn, from) {
  if (typeof startListen !== "function" || !btn) return false;
  try { startListen(btn, from); return true; } catch (e) { return false; }
}
function careTryNtToggleSpeak(btn) {
  if (typeof NTApp.toggleSpeak !== "function") return false;
  try { NTApp.toggleSpeak(btn); return true; } catch (e) { return false; }
}
function careTryToggleSpeak(btn) {
  if (typeof toggleSpeak !== "function") return false;
  try { toggleSpeak(btn); return true; } catch (e) { return false; }
}
function careListenBtnFallback(from, left) {
  var btn = document.getElementById("speakBtn");
  if (careTryStartListen(btn, from)) return true;
  if (btn && btn.click) { btn.click(); return true; }
  if (careTryNtToggleSpeak(btn)) return true;
  if (careTryToggleSpeak(btn)) return true;
  if (left > 0) {
    window.setTimeout(function () { careClickListen(from, left - 1); }, 60);
    return true;
  }
  careToast("Listen is not available right now - open a chapter and tap Listen.");
  return false;
}
function careClickListen(from, left) {
  var btn0 = document.getElementById("speakBtn");
  if (btn0 && btn0.getAttribute && btn0.getAttribute("aria-pressed") === "true") { careToast("Already listening"); return true; }
  if (careTryStartListen(btn0, from)) return true;
  var fromBtn = careBestListenFrom(from);
  if (fromBtn && fromBtn.click) { fromBtn.click(); return true; }
  return careListenBtnFallback(from, left);
}
function careOpenBook(p) {
  careClose(false);
  if (typeof NTApp.openBook === "function") NTApp.openBook(p.book, p.ch, p.from);
}
function careRead(p) { careToggle("passage", true); careOpenBook(p); }
function careListen(p) { careToggle("passage", true); careOpenBook(p); careClickListen(p.from, 8); }
function careActOf(target) {
  var el = target;
  while (el && el !== careSheetEl) {
    if (el.dataset && el.dataset.careAct) return el;
    el = el.parentNode;
  }
  return null;
}
function carePassageOf(btn) {
  return {
    book: btn.dataset.careBook, ch: +btn.dataset.careCh,
    from: +btn.dataset.careFrom, to: +btn.dataset.careTo
  };
}
function careActClose() { careClose(true); }
function careActPrint() { if (typeof window !== "undefined" && window.print) window.print(); }
function careActReset() { careResetChecks(); careToast("Care checklist reset"); }
function careActGen(btn) { if (careSituation(btn.dataset.careSit)) careSituationId = btn.dataset.careSit; if (careSheetEl) careSheetEl.innerHTML = carePanelHtml(); }
function careActIntAdd() { var tin = careSheetEl && careSheetEl.querySelector ? careSheetEl.querySelector("#careIntText") : null; var din = careSheetEl && careSheetEl.querySelector ? careSheetEl.querySelector("#careIntDue") : null; if (!careAddIntention(tin ? tin.value : "", din ? din.value : "")) { careToast("Write what to check in on, then tap Add."); return; } if (tin) tin.value = ""; careRenderIntList(); careToast("Check-in added"); }
function careActIntComplete(btn) { if (careCompleteIntention(btn.dataset.careId)) careToast("Check-in complete"); }
function careActIntSnooze(btn) { if (careSnoozeIntention(btn.dataset.careId)) careToast("Snoozed for 7 days"); }
function careActRead(btn) { careRead(carePassageOf(btn)); }
function careActListen(btn) { careListen(carePassageOf(btn)); }
function careOnSheetClick(e) {
  if (!e || !e.target) return;
  var btn = careActOf(e.target);
  if (!btn) return;
  if (e.preventDefault) e.preventDefault();
  var handlers = { close: careActClose, print: careActPrint, reset: careActReset, gen: careActGen, "int-add": careActIntAdd, "int-complete": careActIntComplete, "int-snooze": careActIntSnooze, "req-add": careActReqAdd, "req-revoke": careActReqRevoke, "req-share": careActReqShare, read: careActRead, listen: careActListen };
  var act = btn.dataset.careAct;
  var handler = Object.prototype.hasOwnProperty.call(handlers, act) ? handlers[act] : null;
  if (handler) handler(btn);
}
function careOnSheetChange(e) {
  if (!e || !e.target || !e.target.dataset) return;
  if (e.target.dataset.careReqScope) { if (careSetRequestScope(e.target.dataset.careReqScope, e.target.value)) careToast("Sharing scope updated"); return; }
  if (e.target.dataset.careKey) careToggle(e.target.dataset.careKey, !!e.target.checked);
}
function careIsOpen() { return !!(careSheetEl && !careSheetEl.hidden); }
function careClose(returnFocus) {
  if (careSheetEl) careSheetEl.hidden = true;
  if (careBackdropEl) careBackdropEl.hidden = true;
  if (!returnFocus) return;
  if (careReturnEl && careReturnEl.focus) careReturnEl.focus();
}
function careOpen() {
  if (!careEnsureEls()) return false;
  careReturnEl = document.activeElement || null;
  careSheetEl.innerHTML = carePanelHtml();
  careBackdropEl.hidden = false;
  careSheetEl.hidden = false;
  var hd = careSheetEl.querySelector ? careSheetEl.querySelector("#careSheetTitle") : null;
  if (hd && hd.focus) hd.focus({ preventScroll: true });
  return true;
}
function careTrapTab(e) {
  if (!careSheetEl || !careSheetEl.querySelectorAll) return;
  var nodes = careSheetEl.querySelectorAll("button,input,select");
  var visible = [];
  for (var i = 0; i < nodes.length; i++) { if (!nodes[i].hidden && !nodes[i].disabled) visible.push(nodes[i]); }
  if (!visible.length) return;
  var first = visible[0], last = visible[visible.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function careOnKeydown(e) {
  if (!careIsOpen() || !e) return;
  if (e.key === "Escape") {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    careClose(true);
  } else if (e.key === "Tab") careTrapTab(e);
}
function careIsTrigger(el) {
  var node = el;
  while (node) {
    if (node.dataset && ("careOpen" in node.dataset)) return true;
    node = node.parentNode;
  }
  return false;
}
function careInsideSheet(target) {
  var el = target;
  while (el) {
    if (el === careSheetEl || el === careBackdropEl) return true;
    el = el.parentNode;
  }
  return false;
}
function careOnDocClick(e) {
  if (!e || !e.target) return;
  if (careIsTrigger(e.target)) { careOpen(); return; }
  if (!careIsOpen() || careInsideSheet(e.target)) return;
  careClose(false);
}
function careEnsureStyle() {
  if (typeof document === "undefined" || !document.getElementById) return false;
  if (document.getElementById("careStyle")) return true;
  var el = document.createElement("style");
  el.id = "careStyle";
  el.type = "text/css";
  el.textContent = CARE_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function careEnsureEls() {
  if (careSheetEl && careBackdropEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  careEnsureStyle();
  careBackdropEl = document.createElement("div");
  careBackdropEl.id = "careBackdrop";
  careBackdropEl.className = "care-backdrop";
  careBackdropEl.setAttribute("aria-hidden", "true");
  careBackdropEl.hidden = true;
  careBackdropEl.addEventListener("click", function () { careClose(true); });
  careSheetEl = document.createElement("div");
  careSheetEl.id = "careSheet";
  careSheetEl.className = "care-sheet";
  careSheetEl.setAttribute("role", "dialog");
  careSheetEl.setAttribute("aria-modal", "true");
  careSheetEl.setAttribute("aria-labelledby", "careSheetTitle");
  careSheetEl.hidden = true;
  careSheetEl.addEventListener("click", careOnSheetClick);
  careSheetEl.addEventListener("change", careOnSheetChange);
  document.body.appendChild(careBackdropEl);
  document.body.appendChild(careSheetEl);
  return true;
}
function careWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!careEnsureEls()) return false;
  if (careWired) return true;
  careWired = true;
  document.addEventListener("click", careOnDocClick, false);
  document.addEventListener("keydown", careOnKeydown, false);
  return true;
}
NTApp.CARE_PASSAGES = CARE_PASSAGES.slice();
NTApp.CARE_GROUPS = CARE_GROUPS.slice();
NTApp.CARE_CHECKS = CARE_CHECKS.slice();
NTApp.CARE_STORAGE_KEY = CARE_STORAGE_KEY;
NTApp.carePanelHtml = carePanelHtml;
NTApp.openCare = careOpen;
NTApp.closeCare = function () { careClose(true); };
NTApp.isCareOpen = careIsOpen;
NTApp.wireCare = careWire;
NTApp.careChecks = careChecks;
NTApp.toggleCareCheck = careToggle;
NTApp.resetCareChecks = careResetChecks;
NTApp.CARE_SITUATIONS = CARE_SITUATIONS.slice();
NTApp.CARE_INT_STORAGE_KEY = CARE_INT_STORAGE_KEY; NTApp.CARE_REQ_STORAGE_KEY = CARE_REQ_STORAGE_KEY;
NTApp.generateCarePlan = careGeneratePlan;
NTApp.carePlanHtml = carePlanHtml;
NTApp.carePrintHtml = carePlanPrintHtml;
NTApp.careIntentionHtml = careIntentionHtml; NTApp.careRequestHtml = careRequestHtml;
NTApp.careIntentions = function () { return carePendingIntentions(); };
NTApp.dueCheckins = careDueCheckins;
NTApp.addCareIntention = careAddIntention;
NTApp.completeCareIntention = careCompleteIntention;
NTApp.snoozeCareIntention = careSnoozeIntention; NTApp.careRequests = careRequests; NTApp.sharedCareRequests = careSharedRequests; NTApp.addCareRequest = careAddRequest; NTApp.revokeCareRequest = careRevokeRequest; NTApp.CARE_REQ_SCOPES = CARE_REQ_SCOPES.slice(); NTApp.careScopeLabel = careScopeLabel; NTApp.setCareRequestScope = careSetRequestScope; NTApp.careSharePayload = careSharePayload; NTApp.careShareText = careShareText; NTApp.careRequestShareText = careShareText; NTApp.careHandoverHtml = careHandoverHtml;
if (typeof document !== "undefined") {
  if (document.body) careWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", careWire);
}
