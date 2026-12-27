"use strict";
/* US-223-US-226 slice: bedside care/visit resources (EPIC.md).
   Exact scope of THIS slice: NTApp.CARE_PASSAGES (~10 short NT bedside
   passages, verseExists-validated, grouped "For the patient" / "For family
   keeping vigil" / "For the visitor's own strength", each with a one-line
   why), NTApp.openCare() bottom sheet (#careSheet, mirroring comfort.js
   dialog housekeeping) with guarded Read/Listen per passage, and a generic
   pre-visit checklist with a short prayer shown in the sheet, persisted in
   localStorage under "nt-atlas-care-checks" as a JSON array of item ids,
   with a Reset action. Opening is by delegation: any click on
   [data-care-open] (button added by the parent, e.g. missing/overview)
   opens the sheet. Generic, non-medical content only: no medical advice,
   no diagnosis/treatment language, presence and listening first.
   OUT of scope for this slice (still to build, not implied here):
   US-223 situation picker/generator (grief + hospital/home -> opening
   line, listening prompts, avoid-list, print of chosen passage only);
   US-224 care requests with requester-chosen sharing scope and revoke;
   US-225 device-only sensitive notes excluded from exports; US-226 dated
   check-in intentions with Complete/Snooze surfaced on open.
   Parent wiring still to do: load this script in index.html, add a
   [data-care-open] button, and add "#careSheet:not([hidden])" to the
   parent Escape guards (NTApp.isCareOpen() is exported for that guard;
   this sheet also handles its own Escape/Tab as comfort.js does).
   API: NTApp.CARE_PASSAGES, NTApp.CARE_GROUPS, NTApp.CARE_CHECKS,
   NTApp.CARE_STORAGE_KEY, NTApp.openCare(), NTApp.closeCare(),
   NTApp.isCareOpen(), NTApp.wireCare(), NTApp.carePanelHtml(),
   NTApp.careChecks(), NTApp.toggleCareCheck(id, on),
   NTApp.resetCareChecks(). */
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
  + "#careSheet .care-prayer{border-left:3px solid var(--line,#e6e6ea);padding:6px 12px;margin:12px 0;font-style:italic}"
  + "@media print{#careSheet,#careBackdrop{display:none!important}}";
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
var careSheetEl = null;
var careBackdropEl = null;
var careReturnEl = null;
var careWired = false;
var careChecksCache = null;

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
  if (typeof NTApp.verseExists === "function") {
    return !!NTApp.verseExists(p.book, p.ch, p.from) && !!NTApp.verseExists(p.book, p.ch, p.to);
  }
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
function carePanelHtml() {
  var valid = careValidPassages();
  var groups = "";
  CARE_GROUPS.forEach(function (g) { groups += careGroupHtml(g, valid); });
  return "<div class='row' style='align-items:center;justify-content:space-between'>" +
    "<h2 id='careSheetTitle' tabindex='-1' style='margin:0'>Care and visiting</h2>" +
    "<button type='button' class='btn tonal care-act' data-care-act='close'>" + careIcon("check", "Close") + "</button></div>" +
    "<p class='muted'>Presence and listening first. Choose one passage, read it slowly or listen, and let quiet be enough. This sheet offers Scripture and practical reminders only — no medical advice. Follow the patient's and the care team's guidance.</p>" +
    groups +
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
function careOnSheetClick(e) {
  if (!e || !e.target) return;
  var btn = careActOf(e.target);
  if (!btn) return;
  if (e.preventDefault) e.preventDefault();
  var act = btn.dataset.careAct;
  if (act === "close") { careClose(true); return; }
  if (act === "reset") { careResetChecks(); careToast("Care checklist reset"); return; }
  var p = carePassageOf(btn);
  if (act === "read") careRead(p);
  else if (act === "listen") careListen(p);
}
function careOnSheetChange(e) {
  if (!e || !e.target || !e.target.dataset || !e.target.dataset.careKey) return;
  careToggle(e.target.dataset.careKey, !!e.target.checked);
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
  var nodes = careSheetEl.querySelectorAll("button,input");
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
if (typeof document !== "undefined") {
  if (document.body) careWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", careWire);
}
