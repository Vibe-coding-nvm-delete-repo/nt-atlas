"use strict";
/* US-074 switch-access scanning + voice navigation (honest slice).
   Parent wiring: load after util.js; add a <button data-switch-toggle> in
   the header (wired here by delegation) and add NTApp.isSwitchNavOn() to
   Escape arbiter lists. This file also exits on a clean Escape itself.
   HONEST SCOPE: active view's buttons/links/inputs (+ verses in Read),
   then this bar's controls last. Starts in the current view and travels
   between views. Voice: Web Speech where offered. Session only. */
window.NTApp = window.NTApp || {};

var SWITCH_MIN_MS = 400;
var SWITCH_MAX_MS = 4000;
var SWITCH_STEP_MS = 200;
var SWITCH_DEFAULT_MS = 1200;
var SWITCH_CSS = ".switch-scan-current{outline:3px solid var(--accent)!important;outline-offset:2px}"
  + "#switchNavBar{position:fixed;left:0;right:0;bottom:0;z-index:10000;background:var(--card);color:var(--ink,#111);border-top:2px solid var(--accent);padding:10px 14px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}"
  + "#switchNavBar[hidden]{display:none!important}#switchNavBar .switch-nav-status{flex-basis:100%}@media print{#switchNavBar{display:none!important}}";

var switchOnState = false;
var switchWired = false;
var switchTimer = null;
var switchItems = [];
var switchIndex = -1;
var switchHighlightedEl = null;
var switchRecognition = null;
var switchVoiceOn = false; var switchScanView = ""; var switchTravelToastShown = false;

function switchClampMs(v) {
  var n = Math.round(+v);
  if (!Number.isFinite(n)) return SWITCH_DEFAULT_MS;
  if (n < SWITCH_MIN_MS) return SWITCH_MIN_MS;
  if (n > SWITCH_MAX_MS) return SWITCH_MAX_MS;
  return n;
}
function switchIntervalMs() { return switchClampMs(NTApp.switchIntervalMs); }
function switchActiveViewName() { return (NTApp.state && NTApp.state.view) ? String(NTApp.state.view) : ""; }
function switchRoot() { var v = switchActiveViewName(), el = (v && typeof document !== "undefined" && document.getElementById) ? document.getElementById("view-" + v) : null; if (el) return el; var panels = switchQueryAll(typeof document !== "undefined" ? document : null, "[id^='view-']"); for (var i = 0; i < panels.length; i++) if (panels[i] && !panels[i].hidden) return panels[i]; return (typeof document !== "undefined" && document.getElementById) ? document.getElementById("view-read") : null; }
function switchViewId() { var r = switchRoot(); return (r && r.id) || (switchActiveViewName() ? "view-" + switchActiveViewName() : ""); }
function switchIsReadRoot(root) { return (root && root.id) ? root.id === "view-read" : (switchActiveViewName() === "read" || !switchActiveViewName()); }
function switchVerseNum(el) {
  if (!el) return null;
  var raw = (el.dataset && el.dataset.v) || (el.getAttribute ? el.getAttribute("data-v") : null);
  var n = raw === null || raw === undefined || raw === "" ? NaN : +raw;
  return Number.isInteger(n) && n >= 1 ? n : null;
}
function switchLabelNorm(value) { return String(value || "").replace(/\s+/g, " ").trim(); }
function switchLabelPrimary(el) { return switchLabelNorm((el.getAttribute ? el.getAttribute("aria-label") : null) || el.textContent); }
function switchLabelVerse(el, text) { var v = switchVerseNum(el); if (v === null) return null; return "Verse " + v + (text && text !== String(v) ? ": " + text.slice(0, 60) : ""); }
function switchLabelElemText(el) { try { var lab = (el.labels && el.labels[0]) ? el.labels[0] : switchClosest(el, "label"); return lab ? switchLabelNorm(lab.textContent) : ""; } catch (e) { return ""; } }
function switchLabel(el) {
  if (!el) return "";
  var text = switchLabelPrimary(el), verse = switchLabelVerse(el, text);
  if (verse !== null) return verse;
  if (!text) text = switchLabelElemText(el);
  return text.slice(0, 60) || el.id || "Button";
}
function switchInHidden(el) { try { var h = el.closest ? el.closest("[hidden]") : null; if (h && h.id && h.id === switchViewId()) return false; return !!h; } catch (e) { return true; } }
function switchHasNoRects(el) { try { return !!(el.getClientRects && el.getClientRects().length === 0); } catch (e) { return false; } }
function switchZeroRect(el) { try { var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null; return !!(r && r.width === 0 && r.height === 0); } catch (e) { return false; } }
function switchVisible(el) {
  if (!el || el.disabled || el.hidden) return false;
  if (switchInHidden(el) || switchHasNoRects(el) || switchZeroRect(el)) return false;
  return true;
}
function switchDedupeVisible(list) {
  var out = [];
  (list || []).forEach(function (el) {
    if (el && out.indexOf(el) < 0 && switchVisible(el)) out.push(el);
  });
  return out;
}
function switchQueryAll(root, sel) {
  if (!root || !root.querySelectorAll) return [];
  try { return Array.prototype.slice.call(root.querySelectorAll(sel) || []); }
  catch (e) { return []; }
}
function switchGenericOk(el) { var t = el && el.tagName ? String(el.tagName).toUpperCase() : ""; if (t === "A" && !((el.getAttribute && el.getAttribute("href")) || el.href)) return false; if (t === "TEXTAREA") return false; if (t === "INPUT") { var ty = el.type ? String(el.type).toLowerCase() : "text"; if (ty !== "checkbox" && ty !== "radio") return false; } return !switchClosest(el, "#switchNavBar"); }
function switchOrderInDoc(list) { if (!list || list.length < 2 || !list[0] || typeof list[0].compareDocumentPosition !== "function") return list || []; try { return list.slice().sort(function (a, b) { var p = (a && a.compareDocumentPosition) ? a.compareDocumentPosition(b) : 0; return (p & 4) ? -1 : (p & 2) ? 1 : 0; }); } catch (e) { return list; } }
function switchCollectGeneric(root) { var out = []; ["button", "a[href]", "a", "input", "select", "textarea"].forEach(function (tag) { out = out.concat(switchQueryAll(root, tag)); }); return switchDedupeVisible(switchOrderInDoc(out.filter(switchGenericOk))); }
function switchCollectButtons(root) {
  var sels = ["#speakBtn", "#listenBarBtn", "#markReadBtn", "#prevCh", "#nextCh", "#nextTeaserBtn", "#hlVerseBtn", "#bmVerseBtn", "[data-act='listen']", "[data-act='mark']", "[data-act='prev']", "[data-act='next']"];
  var found = [];
  sels.forEach(function (sel) { found = found.concat(switchQueryAll(root, sel)); });
  return switchDedupeVisible(found.concat(switchCollectGeneric(root)));
}
function switchCollectVerses(root) {
  if (!switchIsReadRoot(root)) return [];
  var verses = switchQueryAll(root, "#chapterText .v");
  if (!verses.length) verses = switchQueryAll(root, ".v");
  return switchDedupeVisible(verses);
}
function switchCollectBarButtons() {
  var bar = switchBarEl();
  if (!bar || bar.hidden) return [];
  return switchDedupeVisible(switchQueryAll(bar, "button"));
}
function switchCollectItems() {
  var root = switchRoot();
  if (!root) return [];
  return switchCollectButtons(root).concat(switchIsReadRoot(root) ? switchCollectVerses(root) : [], switchCollectBarButtons());
}
function switchEnsureStyle() {
  if (typeof document === "undefined" || !document.createElement) return;
  if (document.getElementById && document.getElementById("switchNavStyle")) return;
  try {
    var el = document.createElement("style");
    el.id = "switchNavStyle"; el.type = "text/css"; el.textContent = SWITCH_CSS;
    var host = document.head || document.documentElement;
    if (host && host.appendChild) host.appendChild(el);
  } catch (e) { /* highlight falls back to focus/scroll only */ }
}
function switchBarEl() {
  return (typeof document !== "undefined" && document.getElementById) ? document.getElementById("switchNavBar") : null;
}
function switchMakeButton(id, label, onClick) {
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn";
  btn.id = id;
  btn.textContent = label;
  btn.addEventListener("click", onClick);
  return btn;
}
function switchIntervalText() { return "Scan speed: " + switchIntervalMs() + " ms"; }
function switchSyncIntervalLabel() {
  var el = document.getElementById ? document.getElementById("switchNavInterval") : null;
  if (el) el.textContent = switchIntervalText();
}
function switchSyncMicButton() {
  var btn = document.getElementById ? document.getElementById("switchVoiceBtn") : null;
  if (!btn) return;
  btn.textContent = switchVoiceOn ? "Stop voice" : "Start voice";
  btn.setAttribute("aria-pressed", switchVoiceOn ? "true" : "false");
}
function switchEnsureBar() {
  var bar = switchBarEl();
  if (bar) return bar;
  if (typeof document === "undefined" || !document.body || !document.createElement) return null;
  bar = document.createElement("div");
  bar.id = "switchNavBar";
  bar.className = "no-print";
  bar.hidden = true;
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Switch scanning controls");
  var head = document.createElement("span");
  head.textContent = "Switch scanning: buttons, links and inputs on this screen, plus verses in Read, then these controls. Space or Enter chooses the highlighted item; Esc exits.";
  bar.appendChild(head);
  var status = document.createElement("span");
  status.id = "switchNavStatus";
  status.className = "switch-nav-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  bar.appendChild(status);
  bar.appendChild(switchMakeButton("switchFasterBtn", "Faster", function () { switchAdjustInterval(-SWITCH_STEP_MS); }));
  bar.appendChild(switchMakeButton("switchSlowerBtn", "Slower", function () { switchAdjustInterval(SWITCH_STEP_MS); }));
  var interval = document.createElement("span");
  interval.id = "switchNavInterval";
  interval.textContent = switchIntervalText();
  bar.appendChild(interval);
  bar.appendChild(switchMakeButton("switchVoiceBtn", "Start voice", function () { NTApp.toggleSwitchVoice(); }));
  bar.appendChild(switchMakeButton("switchExitBtn", "Exit scanning", function () { NTApp.setSwitchNav(false); }));
  document.body.appendChild(bar);
  return bar;
}
function switchStatus(msg) {
  var el = document.getElementById ? document.getElementById("switchNavStatus") : null;
  if (el) el.textContent = msg || "";
}
function switchToast(msg) { if (NTApp.toast) NTApp.toast(msg); else switchStatus(msg); }
function switchSyncToggleButtons() {
  if (typeof document === "undefined" || !document.querySelectorAll) return;
  document.querySelectorAll("[data-switch-toggle]").forEach(function (b) {
    if (b && b.setAttribute) b.setAttribute("aria-pressed", switchOnState ? "true" : "false");
  });
}
function switchAddClass(el, cls) {
  if (!el) return;
  if (el.classList && el.classList.add) { el.classList.add(cls); return; }
  if (typeof el.className === "string" && (" " + el.className + " ").indexOf(" " + cls + " ") < 0) {
    el.className += (el.className ? " " : "") + cls;
  }
}
function switchRemoveClass(el, cls) {
  if (!el) return;
  if (el.classList && el.classList.remove) { el.classList.remove(cls); return; }
  if (typeof el.className === "string") el.className = (" " + el.className + " ").replace(" " + cls + " ", " ").trim();
}
function switchClearHighlight() {
  switchRemoveClass(switchHighlightedEl, "switch-scan-current");
  switchHighlightedEl = null;
}
function switchScrollTo(el) {
  if (!el || !el.scrollIntoView) return;
  try { el.scrollIntoView({ block: "nearest" }); }
  catch (e) { try { el.scrollIntoView(); } catch (e2) { /* nothing to scroll */ } }
  try { var bh = switchBarEl() ? switchBarEl().offsetHeight : 0; if (bh && el.getBoundingClientRect && window.innerHeight) { var r2 = el.getBoundingClientRect(), lim = window.innerHeight - bh - 8; if (r2.bottom > lim) window.scrollBy(0, r2.bottom - lim); } } catch (e3) { /* bar optional */ }
}
function switchApplyHighlight() {
  var el = switchItems[switchIndex] || null;
  if (switchHighlightedEl && switchHighlightedEl !== el) switchRemoveClass(switchHighlightedEl, "switch-scan-current");
  switchHighlightedEl = el;
  if (!el) { switchStatus(""); return null; }
  switchAddClass(el, "switch-scan-current");
  switchStatus("Highlighted: " + switchLabel(el));
  switchScrollTo(el);
  return el;
}
function switchFindByKey(items, el) {
  if (!el) return -1;
  var direct = items.indexOf(el);
  if (direct >= 0) return direct;
  var v = switchVerseNum(el);
  if (v !== null) {
    for (var i = 0; i < items.length; i++) if (switchVerseNum(items[i]) === v) return i;
    return -1;
  }
  if (!el.id) return -1;
  for (var j = 0; j < items.length; j++) if (items[j].id === el.id) return j;
  return -1;
}
function switchDialogOpen() {
  if (typeof document === "undefined" || !document.querySelector) return false;
  var sels = [".shortcuts-dialog", "dialog[open]", "#termPopover", "[data-va-sheet]:not([hidden])", "#thumbSheet:not([hidden])", "#comfortSheet:not([hidden])", "#presenterSheet:not([hidden])", "#welcomeSheet:not([hidden])", "#discussionSheet:not([hidden])", "#kidsSheet:not([hidden])", "#audioExtrasPanel:not([hidden])", "#careSheet:not([hidden])", "#biblioSheet:not([hidden])", "#changelogSheet:not([hidden])", "#packetSheet:not([hidden])", "#migrationSheet:not([hidden])", "#noticesSheet:not([hidden])", "#us101Sheet:not([hidden])", "#us102Sheet:not([hidden])", "#qrSheet:not([hidden])"];
  for (var i = 0; i < sels.length; i++) {
    var el = null;
    try { el = document.querySelector(sels[i]); } catch (e) { el = null; }
    if (el && !el.hidden) return true;
  }
  return false;
}
function switchAdvance() {
  if (!switchOnState) return null;
  var viewId = switchViewId();
  if (viewId && switchScanView && viewId !== switchScanView && !switchTravelToastShown) { switchTravelToastShown = true; switchToast("Scanning travels with you between screens"); }
  if (viewId) switchScanView = viewId;
  if (switchDialogOpen()) { switchClearHighlight(); switchStatus("A dialog is open — scanning paused. Close it to resume."); return null; }
  var previousEl = switchItems[switchIndex] || switchHighlightedEl;
  switchItems = switchCollectItems();
  if (!switchItems.length) {
    switchClearHighlight();
    switchIndex = -1;
    switchStatus("No scannable items found on this screen.");
    return null;
  }
  var base = switchFindByKey(switchItems, previousEl);
  switchIndex = (base + 1) % switchItems.length;
  return switchApplyHighlight();
}
function switchRestartTimer() {
  if (switchTimer !== null && typeof clearInterval === "function") clearInterval(switchTimer);
  switchTimer = null;
  if (!switchOnState) return;
  var setIv = (typeof window !== "undefined" && window.setInterval) || (typeof setInterval === "function" ? setInterval : null);
  if (!setIv) return;
  switchTimer = setIv(function () { switchAdvance(); }, switchIntervalMs());
}
function switchAdjustInterval(delta) {
  NTApp.switchIntervalMs = switchClampMs(switchIntervalMs() + delta);
  switchSyncIntervalLabel();
  switchRestartTimer();
  switchStatus(switchIntervalText());
  return NTApp.switchIntervalMs;
}
function switchActivateHighlighted() {
  var el = switchItems[switchIndex] || switchHighlightedEl;
  if (!el) return false;
  try { if (el.click) el.click(); } catch (e) { return false; }
  return true;
}
function switchSetOnStart(bar) {
  switchScanView = switchViewId(); switchTravelToastShown = false;
  if (bar) bar.hidden = false;
  switchSyncIntervalLabel(); switchSyncMicButton();
  switchItems = switchCollectItems();
  switchIndex = switchItems.length ? 0 : -1;
  if (!switchDialogOpen()) switchApplyHighlight(); switchRestartTimer();
}
function switchSetOnStop(bar) {
  if (switchTimer !== null && typeof clearInterval === "function") clearInterval(switchTimer);
  switchTimer = null; switchClearHighlight();
  switchItems = []; switchIndex = -1; switchScanView = "";
  if (bar) bar.hidden = true;
  switchStopVoice();
}
function switchSetOn(on) {
  on = !!on;
  var changed = on !== switchOnState;
  switchOnState = on;
  switchEnsureStyle();
  var bar = switchEnsureBar();
  if (on) switchSetOnStart(bar); else switchSetOnStop(bar);
  switchSyncToggleButtons();
  if (changed) switchToast(on ? "Switch scanning on — Space or Enter chooses the highlighted item" : "Switch scanning off");
  return switchOnState;
}
function switchIsTypingTarget(target) {
  if (!target) return false;
  var tag = target.tagName || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return !!(target.closest && target.closest("[contenteditable]"));
}
function switchHasModifier(e) { return !!(e && (e.ctrlKey || e.metaKey || e.altKey)); }
function switchKeyBlocked(e) { return switchIsTypingTarget(e.target) || switchDialogOpen(); }
function switchOnKeydown(e) {
  if (!switchOnState || !e || switchHasModifier(e)) return;
  if (e.key === "Escape") {
    if (switchDialogOpen()) return;
    if (e.preventDefault) e.preventDefault(); if (e.stopPropagation) e.stopPropagation();
    switchSetOn(false);
    return;
  }
  if (e.key !== " " && e.key !== "Enter") return;
  if (switchKeyBlocked(e)) return;
  if (e.preventDefault) e.preventDefault();
  switchActivateHighlighted();
}
function switchClosest(el, sel) {
  if (!el) return null;
  try { return el.closest ? el.closest(sel) : null; } catch (e) { return null; }
}
function switchOnDocumentClick(e) {
  if (!e || !switchClosest(e.target, "[data-switch-toggle]")) return;
  NTApp.toggleSwitchNav();
}
function switchRecognitionCtor() {
  if (typeof window === "undefined") return null;
  try { return window.SpeechRecognition || window.webkitSpeechRecognition || null; }
  catch (e) { return null; }
}
function switchNormalizeCommand(text) { return String(text === null || text === undefined ? "" : text).toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim(); }
/* Phrase table in precedence (document) order: earlier wins. Keep compound phrases before their parts ("stop scanning" before bare "stop", "mark read"/"read that again"/go-to-view before bare "read"). */
var SWITCH_VOICE_PHRASES = [[" stop scanning ", "stopScanning"], [" turn off scanning ", "stopScanning"], [" start scanning ", "startScanning"], [" stop voice ", "stopVoice"], [" stop listening ", "stopSpeech"], [" stop reading ", "stopSpeech"], [" stop ", "stopSpeech"], [" previous verse ", "previousVerse"], [" prev verse ", "previousVerse"], [" prior verse ", "previousVerse"], [" next verse ", "nextVerse"], [" previous chapter ", "previousChapter"], [" prev chapter ", "previousChapter"], [" next chapter ", "nextChapter"], [" mark as read ", "markRead"], [" mark read ", "markRead"], [" read that again ", "readAgain"], [" read again ", "readAgain"], [" say that again ", "readAgain"], [" repeat that ", "readAgain"], [" pause ", "pause"], [" resume ", "resume"], [" faster ", "faster"], [" speed up ", "faster"], [" slower ", "slower"], [" slow down ", "slower"], [" memorize ", "memorize"], [" memorise ", "memorize"], [" listen ", "listen"], [" read ", "read"]];
var SWITCH_GO_TO_VIEWS = [["overview", "overview"], ["home", "overview"], ["read", "read"], ["search", "search"], ["memorize", "memorize"], ["memorise", "memorize"], ["plans", "plans"], ["bookmarks", "bookmarks"], ["map", "map"], ["passages", "difficult"], ["difficult passages", "difficult"], ["hard passages", "difficult"], ["parallels", "parallels"], ["gospel parallels", "parallels"], ["characters", "characters"], ["teachings", "teachings"], ["places", "places"], ["doctrines", "doctrines"], ["quotes", "quotes"], ["symbols", "symbols"], ["speeches", "speeches"], ["trails", "trails"], ["missing", "missing"]];
function switchParseGoToRef(raw) { var m = String(raw === null || raw === undefined ? "" : raw).match(/go\s+to\s+(.+)$/i), parts, r = null, out = null, n = 0;
  if (!m || !NTApp.resolveRef) return null;
  parts = m[1].replace(/^(first|second|third)\s+/i, function (w, p1) { return { first: "1 ", second: "2 ", third: "3 " }[p1.toLowerCase()]; }).replace(/[.!?,;]+$/, "").trim().split(/\s+/);
  while (parts.length && n < 4) { r = NTApp.resolveRef(parts.join(" ")); out = switchRefResult(r); if (out) return out; parts.pop(); n++; }
  return null;
function switchRefResult(r) { if (r && !r.ot && !r.ambiguous && r.book) return "ref:" + r.book + ":" + r.ch + (r.v ? ":" + r.v : ""); if (r && r.ambiguous) return "refAmbiguous"; return null; }
}
function switchParseCommand(text) {
  var t = " " + switchNormalizeCommand(text) + " ";
  if (t.indexOf(" go to ") >= 0) {
    t = t.replace(" go to the ", " go to ").replace(" go to a ", " go to ").replace(" go to an ", " go to ").replace(" go to my ", " go to ").replace(" go to your ", " go to ").replace(" go to our ", " go to "); for (var i = 0; i < SWITCH_GO_TO_VIEWS.length; i++) if (t.indexOf(" go to " + SWITCH_GO_TO_VIEWS[i][0] + " ") >= 0) return "view:" + SWITCH_GO_TO_VIEWS[i][1];
    var refCmd = switchParseGoToRef(text); if (refCmd) return refCmd;
  }
  for (var j = 0; j < SWITCH_VOICE_PHRASES.length; j++) if (t.indexOf(SWITCH_VOICE_PHRASES[j][0]) >= 0) return SWITCH_VOICE_PHRASES[j][1];
  return null;
}
function switchCurrentVerseIndex(verses) {
  var hi = switchHighlightedEl ? verses.indexOf(switchHighlightedEl) : -1;
  if (hi >= 0) return hi;
  var ai = (typeof document !== "undefined" && document.activeElement) ? verses.indexOf(document.activeElement) : -1;
  if (ai >= 0) return ai;
  var wanted = switchVerseNum(switchHighlightedEl) || NTApp._lastFocusV || null;
  for (var i = 0; wanted !== null && i < verses.length; i++) if (switchVerseNum(verses[i]) === +wanted) return i;
  return -1;
}
function switchFocusVerse(el) {
  if (!el) return false;
  try { if (el.focus) el.focus({ preventScroll: true }); } catch (e) { try { if (el.focus) el.focus(); } catch (e2) { /* unfocusable mock */ } }
  try { if (el.scrollIntoView) el.scrollIntoView({ block: "center" }); } catch (e) { switchScrollTo(el); }
  var v = switchVerseNum(el); if (v !== null) NTApp._lastFocusV = v;
  return true;
}
function switchMoveVerseByVoice(delta) {
  var verses = switchCollectVerses(switchRoot());
  if (!verses.length) { switchToast("No verses here — open the Read view to use voice commands"); return false; }
  var cur = switchCurrentVerseIndex(verses), target = cur < 0 ? 0 : Math.max(0, Math.min(verses.length - 1, cur + delta)), el = verses[target];
  switchFocusVerse(el);
  if (switchOnState) { switchItems = switchCollectItems(); var at = switchItems.indexOf(el); if (at >= 0) { switchIndex = at; switchApplyHighlight(); } }
  var v = switchVerseNum(el);
  switchToast((v !== null && NTApp.refText) ? NTApp.refText(NTApp.state && NTApp.state.book, NTApp.state && NTApp.state.ch, v) : ("Verse " + v));
  return true;
}
function switchSpeakBtn() { return (typeof document !== "undefined" && document.getElementById) ? (document.getElementById("speakBtn") || document.getElementById("listenBarBtn")) : null; }
function switchSpeakState(btn) { if (!btn) return ""; if (btn.getAttribute && btn.getAttribute("aria-pressed") === "true") return "playing"; var tx = String(btn.textContent || ""); if (/resume/i.test(tx)) return "paused"; return /pause/i.test(tx) ? "playing" : "idle"; }
function switchStopBtn() { var b = (typeof document !== "undefined" && document.getElementById) ? document.getElementById("stopSpeakBtn") : null; return (b && !b.disabled && b.click) ? b : null; }
function switchClickSpeak(cmd) {
  var btn = switchSpeakBtn(), st = switchSpeakState(btn);
  if (st === "playing") { switchToast("Already listening"); return true; }
  if (!btn || !btn.click) { switchToast("Listen button not found here — open the Read view"); return false; }
  try { btn.click(); } catch (e) { return false; }
  switchToast(st === "paused" ? "Resumed" : (cmd === "read" ? "Read aloud" : "Listen")); return true;
}
function switchPauseSpeech() { var btn = switchSpeakBtn(), st = switchSpeakState(btn); if (!btn || !btn.click) { switchToast("Listen button not found here — open the Read view"); return false; } if (st === "playing") { try { btn.click(); } catch (e) { return false; } switchToast("Paused"); } else switchToast(st === "paused" ? "Already paused" : "Nothing playing to pause"); return true; }
function switchResumeSpeech() { var btn = switchSpeakBtn(), st = switchSpeakState(btn); if (!btn || !btn.click) { switchToast("Listen button not found here — open the Read view"); return false; } if (st === "paused") { try { btn.click(); } catch (e) { return false; } switchToast("Resumed"); } else switchToast(st === "playing" ? "Already playing" : "Nothing to resume — say listen"); return true; }
function switchStopSpeech() { if (!switchSpeakBtn()) { switchToast("Listen button not found here — open the Read view"); return false; } var sb = switchStopBtn(); if (!sb) { switchToast("Nothing playing to stop"); return true; } try { sb.click(); } catch (e) { return false; } switchToast("Stopped"); return true; }
function switchReadAgain() { var btn = switchSpeakBtn(), st = switchSpeakState(btn); if (!btn || !btn.click) { switchToast("Listen button not found here — open the Read view"); return false; } try { var sb = switchStopBtn(); if (st !== "idle" && sb) sb.click(); btn.click(); } catch (e) { return false; } switchToast("Reading again"); return true; }
function switchMarkRead() { var btn = (typeof document !== "undefined" && document.getElementById) ? (document.getElementById("markReadBtn") || switchQueryAll(document, "[data-act='mark']")[0] || null) : null; if (!btn || !btn.click) { switchToast("Mark read button not found here — open the Read view"); return false; } if (btn.getAttribute && btn.getAttribute("aria-pressed") === "true") { switchToast("Chapter already marked read"); return true; } try { btn.click(); } catch (e) { return false; } switchToast("Marked read"); return true; }
function switchChapterByVoice(dir) { var btn = (typeof document !== "undefined" && document.getElementById) ? document.getElementById(dir > 0 ? "nextCh" : "prevCh") : null; if (!btn || !btn.click) { switchToast("Chapter buttons not found here — open the Read view"); return false; } if (btn.disabled) { switchToast(dir > 0 ? "No next chapter" : "No previous chapter"); return true; } try { btn.click(); } catch (e) { return false; } switchToast(dir > 0 ? "Next chapter" : "Previous chapter"); return true; }
function switchRunView(view) {
  if (!NTApp.switchView) { switchToast("That view is not available here"); return false; }
  try { NTApp.switchView(view); } catch (e) { return false; }
  switchToast(view === "difficult" ? "Hard passages" : view.charAt(0).toUpperCase() + view.slice(1)); return true;
}
function switchRunRef(ref) { var p = ref.split(":"), book = p[0], ch = +p[1], v = p[2] ? +p[2] : 0, b = NTApp.bookById ? NTApp.bookById(book) : null, err = null;
  if (!NTApp.openBook) { switchToast("Passage navigation is not available here"); return false; }
  err = switchRefError(); if (err) { switchToast(err); return false; }
  try { NTApp.openBook(book, ch, v || undefined); } catch (e) { return false; }
  switchToast(switchRefToast()); return true;
function switchRefError() { if (NTApp.chapterCount && (ch < 1 || ch > NTApp.chapterCount(book))) return "That chapter is not in " + (b ? b.name : book); if (v && NTApp.verseExists && !NTApp.verseExists(book, ch, v)) return "That verse is not in " + (b ? b.name : book) + " " + ch; return null; }
function switchRefToast() { return v && NTApp.refText ? NTApp.refText(book, ch, v) : (b ? b.name : book) + " " + ch; }
}
function switchDispatchCommand(cmd) {
  var map = { nextVerse: function () { return switchMoveVerseByVoice(1); }, previousVerse: function () { return switchMoveVerseByVoice(-1); }, nextChapter: function () { return switchChapterByVoice(1); }, previousChapter: function () { return switchChapterByVoice(-1); }, read: function () { return switchClickSpeak("read"); }, listen: function () { return switchClickSpeak("listen"); }, memorize: function () { return switchRunView("memorize"); }, pause: switchPauseSpeech, resume: switchResumeSpeech, stopSpeech: switchStopSpeech, readAgain: switchReadAgain, markRead: switchMarkRead, faster: function () { switchAdjustInterval(-SWITCH_STEP_MS); switchToast(switchIntervalText()); return true; }, slower: function () { switchAdjustInterval(SWITCH_STEP_MS); switchToast(switchIntervalText()); return true; }, startScanning: function () { if (switchOnState) switchToast("Scanning already on"); else switchSetOn(true); return true; }, stopScanning: function () { if (!switchOnState) switchToast("Scanning already off"); else switchSetOn(false); return true; }, stopVoice: function () { if (!switchVoiceOn) switchToast("Voice already off"); else { switchStopVoice(); switchToast("Voice off"); } return true; }, refAmbiguous: function () { switchToast("Which book? Say the full name, like first John 3"); return true; } };
  if (cmd && cmd.indexOf("view:") === 0) return switchRunView(cmd.slice(5));
  if (cmd && cmd.indexOf("ref:") === 0) return switchRunRef(cmd.slice(4));
  return map[cmd] ? map[cmd]() : false;
}
function switchRunVoiceCommand(text) {
  var cmd = switchParseCommand(text);
  return cmd && switchDispatchCommand(cmd) ? cmd : null;
}
function switchStopVoice() {
  var rec = switchRecognition;
  switchRecognition = null;
  switchVoiceOn = false;
  switchSyncMicButton();
  if (!rec) return false;
  try { if (rec.stop) rec.stop(); } catch (e) { /* already stopped */ }
  return true;
}
function switchStartVoice() {
  var Ctor = switchRecognitionCtor();
  if (!Ctor) {
    switchToast("Voice commands are not supported in this browser — switch scanning still works by Space/Enter");
    return false;
  }
  try {
    var rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = false;
    if (typeof navigator !== "undefined" && navigator.language) rec.lang = navigator.language;
    rec.onresult = function (e) {
      var transcript = "";
      try { transcript = e.results[0][0].transcript; } catch (err) { transcript = ""; }
      if (!transcript) return;
      if (!switchRunVoiceCommand(transcript)) switchToast("I did not recognize that command");
    };
    rec.onerror = function () {
      switchRecognition = null;
      switchVoiceOn = false;
      switchSyncMicButton();
      switchToast("Voice listening stopped — microphone unavailable or not allowed");
    };
    rec.onend = function () {
      if (switchRecognition === rec) switchRecognition = null;
      switchVoiceOn = false;
      switchSyncMicButton();
    };
    switchRecognition = rec;
    rec.start();
  } catch (e) {
    switchRecognition = null;
    switchVoiceOn = false;
    switchSyncMicButton();
    switchToast("Voice could not start in this browser — switch scanning still works by Space/Enter");
    return false;
  }
  switchVoiceOn = true;
  switchSyncMicButton();
  switchStatus("Voice listening — say: next verse, previous verse, read, listen, memorize, pause, mark read, go to search, stop scanning, or faster");
  return true;
}
function switchToggleVoice() {
  if (switchVoiceOn) { switchStopVoice(); return false; }
  return switchStartVoice();
}
function switchWire() {
  if (switchWired || typeof document === "undefined" || !document.addEventListener) return false;
  switchWired = true; if (typeof MutationObserver === "function" && document.getElementById("view-missing")) { new MutationObserver(function () { switchSyncToggleButtons(); }).observe(document.getElementById("view-missing"), { childList: true, subtree: true }); }
  document.addEventListener("click", switchOnDocumentClick, false);
  document.addEventListener("keydown", switchOnKeydown, true);
  return true;
}

if (typeof NTApp.switchIntervalMs !== "number" || !Number.isFinite(NTApp.switchIntervalMs)) {
  NTApp.switchIntervalMs = SWITCH_DEFAULT_MS;
}
NTApp.isSwitchNavOn = function () { return switchOnState; };
NTApp.setSwitchNav = function (on) { return switchSetOn(on); };
NTApp.toggleSwitchNav = function () { return switchSetOn(!switchOnState); };
NTApp.wireSwitchNav = function () { return switchWire(); };
NTApp.collectSwitchScanItems = function () { return switchCollectItems(); };
NTApp.advanceSwitchScan = function () { return switchAdvance(); };
NTApp.adjustSwitchInterval = function (delta) { return switchAdjustInterval(+delta || 0); };
NTApp.parseSwitchVoiceCommand = switchParseCommand;
NTApp.runSwitchVoiceCommand = switchRunVoiceCommand;
NTApp.startSwitchVoice = switchStartVoice;
NTApp.stopSwitchVoice = switchStopVoice;
NTApp.toggleSwitchVoice = switchToggleVoice;
NTApp.isSwitchVoiceOn = function () { return switchVoiceOn; };

if (typeof document !== "undefined") {
  if (document.body) switchWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", switchWire);
}
