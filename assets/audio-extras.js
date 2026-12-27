"use strict";
/* Audio extras popover for the reader's Listen controls (US-078..US-082, US-084).
   EPIC texts read in full; Listen internals in views-read.js read READ-ONLY.
   This file is the ONLY new file; it edits no existing file and no Listen
   internal. It self-wires an "Audio" button after #speakBtn (MutationObserver
   on #view-read, guarded like thumb-sheet.js) opening a small popover that
   controls the SAME prefs the core controls use, then dispatches `change`
   on the core controls so the core re-arms/uses them.

   DONE in core before this file (verified in views-read.js, not re-done here):
   - US-078 Pause/Resume remembering the verse: pauseListen/resumeListen/
     toggleSpeak keep LS.idx; Stop is separate (#stopSpeakBtn -> stopSpeech).
   - US-079 sleep timer: armSleepTimer + #sleepSelR wired in wireTransport;
     ui.sleep whitelist off/10/20/30/chapter persisted in state.js pickUiProgress.
   - US-079 skip-a-verse: skipVerse + #prevVerseBtn/#nextVerseBtn.
   - US-079/US-084-adjacent auto-continue: handleChapterEnd + #autoNextChk +
     ui.autoNext. This popover mirrors that checkbox.
   - US-080 Media Session lock-screen/headset: wireMediaSession sets play/
     pause/stop/previoustrack/nexttrack handlers; metadata + position synced.
   - Speed: utterance rate IS settable: speakVerseList sets
     u.rate = ui.rate || 0.95; .rateSelR selects persist ui.rate (wirePrefSelect).
     state.js pickUi SNAPS ui.rate to nearest of [0.8, 0.95, 1.1, 1.25, 1.4]
     on load, so presets here use exactly that canonical set. The brief's
     0.85/1/1.15/1.3 would snap away on reload; nearestRate() maps them to
     0.8/0.95/1.1/1.25 instead of pretending otherwise.

   DONE by this file:
   - Compact Audio popover next to #speakBtn: sleep timer (off/10/20/30 min +
     end-of-chapter), speed presets (canonical set above), auto-advance
     toggle. Writes ui.sleep/ui.rate/ui.autoNext, persists via NTApp.persist,
     syncs the core #sleepSelR/#autoNextChk/.rateSelR controls, and dispatches
     `change` on #sleepSelR so wireTransport re-arms the sleep timer while
     playing/paused (its handler is the public seam; no internal is called).
   - [data-audio-settings] delegation: any such element opens the popover.
   - NTApp.audioExtras pure helpers: nearestRate, sleepMs, sleepLabel,
     currentPrefs, applyPrefs (node-probeable without a DOM).

   DEFERRED (honest, with evidence):
   - US-081 audio-first flashcard prompts: views-memorize.js contains no
     speechSynthesis/speak call and exports no reveal/pre-audio hook, so this
     needs a Memorize-internal edit. Out of scope for a no-internals file.
   - US-082 karaoke word-by-word highlighting: core highlights at VERSE level
     only (markSpeakVerse/.vspeaking); no utterance onboundary wiring exists
     and boundary events are unreliable across engines. Needs a
     speakVerseList edit. Verse-level follow highlighting already works.
   - US-084 floating PiP mini-player over other apps: Listen is
     speechSynthesis with no <video>/<audio> element, and Document PiP
     requires a video element, so over-other-apps PiP is impossible via
     public seams. An in-page bar would not meet the acceptance text.
   - US-083 human narration: excluded by the brief slice; no recordings or
     licence exist in the repo to offer.

   API: NTApp.audioExtras {RATIOS, SLEEP_MODES, nearestRate, sleepMs,
   sleepLabel, currentPrefs, applyPrefs}, NTApp.openAudioExtras(),
   NTApp.closeAudioExtras(returnFocus), NTApp.isAudioExtrasOpen(),
   NTApp.wireAudioExtras(), NTApp.syncAudioExtrasBtn(). */
window.NTApp = window.NTApp || {};

var AUDIO_RATIOS = [0.8, 0.95, 1.1, 1.25, 1.4];
var AUDIO_SLEEP_MODES = ["off", "10", "20", "30", "chapter"];
var AUDIO_SLEEP_LABELS = { off: "Off", "10": "10 min", "20": "20 min", "30": "30 min", chapter: "End of chapter" };
var audioPanelEl = null, audioBtnEl = null, audioReturnEl = null;
var audioWired = false, audioObserver = null;

function audioNearestRate(x) {
  var n = typeof x === "number" && isFinite(x) ? x : 0.95, best = AUDIO_RATIOS[1];
  AUDIO_RATIOS.forEach(function (o) { if (Math.abs(o - n) < Math.abs(best - n)) best = o; });
  return best;
}
function audioSleepMs(mode) {
  if (mode === "10" || mode === "20" || mode === "30") return (+mode) * 60000;
  return null; /* off / chapter / unknown: no timed stop */
}
function audioSleepLabel(mode) { return AUDIO_SLEEP_LABELS[mode] || AUDIO_SLEEP_LABELS.off; }
function audioUi() { NTApp.S = NTApp.S || { ui: {} }; NTApp.S.ui = NTApp.S.ui || {}; return NTApp.S.ui; }
function audioCurrentPrefs() {
  var ui = (NTApp.S && NTApp.S.ui) || {};
  return {
    sleep: AUDIO_SLEEP_MODES.indexOf(ui.sleep) >= 0 ? ui.sleep : "off",
    rate: audioNearestRate(typeof ui.rate === "number" ? ui.rate : 0.95),
    autoNext: !!ui.autoNext
  };
}
function audioFireChange(el) {
  if (!el || typeof el.dispatchEvent !== "function" || typeof Event === "undefined") return;
  try { el.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) { /* ui already set; core re-arms on next start */ }
}
function audioSyncCore(patch) {
  if (typeof document === "undefined" || !document.querySelectorAll) return;
  var p = audioCurrentPrefs();
  if ("sleep" in patch) {
    var ss = document.getElementById("sleepSelR");
    if (ss) { ss.value = p.sleep; audioFireChange(ss); }
  }
  if ("rate" in patch) {
    document.querySelectorAll(".rateSelR").forEach(function (s) {
      s.value = String(p.rate); audioFireChange(s);
    });
  }
  if ("autoNext" in patch) {
    var an = document.getElementById("autoNextChk");
    if (an) { an.checked = p.autoNext; audioFireChange(an); }
  }
}
function audioApplyPrefs(patch) {
  if (!patch || typeof patch !== "object") return audioCurrentPrefs();
  var ui = audioUi(), clean = {};
  if ("sleep" in patch && AUDIO_SLEEP_MODES.indexOf(String(patch.sleep)) >= 0) { ui.sleep = String(patch.sleep); clean.sleep = ui.sleep; }
  if ("rate" in patch) { ui.rate = audioNearestRate(+patch.rate); clean.rate = ui.rate; }
  if ("autoNext" in patch) { ui.autoNext = !!patch.autoNext; clean.autoNext = ui.autoNext; }
  if (typeof NTApp.persist === "function") NTApp.persist();
  audioSyncCore(clean);
  audioRefreshPanel();
  return audioCurrentPrefs();
}
function audioIcon(label) {
  if (typeof NTApp.icon === "function") { try { return NTApp.icon("volume") + " " + label; } catch (e) { /* fall through */ } }
  return label;
}
function audioPanelHtml() {
  var p = audioCurrentPrefs();
  var sleepOpts = AUDIO_SLEEP_MODES.map(function (m) {
    return "<option value='" + m + "'" + (m === p.sleep ? " selected" : "") + ">" + audioSleepLabel(m) + "</option>";
  }).join("");
  var rateBtns = AUDIO_RATIOS.map(function (r) {
    return "<button type='button' class='btn audio-rate-btn' data-audio-rate='" + r + "' aria-pressed='" + (r === p.rate) + "'>" + r + "x</button>";
  }).join(" ");
  return "<div class='row' style='justify-content:space-between;align-items:center'>" +
    "<h3 id='audioExtrasTitle' style='margin:0'>Audio</h3>" +
    "<button type='button' class='btn tonal' data-audio-act='close'>Close</button></div>" +
    "<p class='muted'>Listen settings. Changes save on this device and apply to the reader's Listen controls.</p>" +
    "<p><label class='muted' for='audioSleepSel'>Sleep timer</label> " +
    "<select id='audioSleepSel' data-audio-sleep aria-label='Sleep timer'>" + sleepOpts + "</select></p>" +
    "<p><span class='muted' id='audioRateLbl'>Speed</span> " +
    "<span role='group' aria-labelledby='audioRateLbl'>" + rateBtns + "</span></p>" +
    "<p><label class='muted'><input type='checkbox' id='audioAutoNextChk' data-audio-auto-next" + (p.autoNext ? " checked" : "") + "> Next chapter automatically</label></p>" +
    "<p class='muted'>Sleep timer and auto-next take effect while listening; speed applies from the next verse spoken.</p>";
}
function audioRefreshPanel() {
  if (!audioPanelEl || !audioPanelEl.querySelectorAll) return;
  var p = audioCurrentPrefs();
  var sel = audioPanelEl.querySelector("[data-audio-sleep]");
  if (sel) sel.value = p.sleep;
  var chk = audioPanelEl.querySelector("[data-audio-auto-next]");
  if (chk) chk.checked = p.autoNext;
  audioPanelEl.querySelectorAll("[data-audio-rate]").forEach(function (b) {
    b.setAttribute("aria-pressed", String(+b.dataset.audioRate === p.rate));
  });
}
var AUDIO_CSS = "#audioExtrasPanel{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9100;max-height:70vh;overflow:auto;padding:14px;background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:16px;box-shadow:0 -8px 30px rgba(0,0,0,.25)}"
  + "#audioExtrasPanel[hidden]{display:none!important}"
  + "#audioExtrasPanel .btn{min-height:44px}"
  + "@media(min-width:640px){#audioExtrasPanel{left:auto;right:16px;bottom:16px;width:360px}}"
  + "@media print{#audioExtrasBtn,#audioExtrasPanel{display:none!important}}";
function audioEnsureStyle() {
  if (typeof document === "undefined" || document.getElementById("audioExtrasStyle")) return true;
  var s = document.createElement("style");
  s.id = "audioExtrasStyle"; s.type = "text/css"; s.textContent = AUDIO_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(s);
  return true;
}
function audioEnsurePanel() {
  if (audioPanelEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!audioEnsureStyle()) return false;
  audioPanelEl = document.createElement("div");
  audioPanelEl.id = "audioExtrasPanel";
  audioPanelEl.className = "audio-extras-panel";
  audioPanelEl.setAttribute("role", "dialog");
  audioPanelEl.setAttribute("aria-modal", "false");
  audioPanelEl.setAttribute("aria-labelledby", "audioExtrasTitle");
  audioPanelEl.hidden = true;
  audioPanelEl.addEventListener("click", audioOnPanelClick);
  audioPanelEl.addEventListener("change", audioOnPanelChange);
  document.body.appendChild(audioPanelEl);
  return true;
}
function audioIsOpen() { return !!(audioPanelEl && !audioPanelEl.hidden); }
function audioClose(returnFocus) {
  if (audioPanelEl) audioPanelEl.hidden = true;
  if (audioBtnEl && audioBtnEl.setAttribute) audioBtnEl.setAttribute("aria-expanded", "false");
  if (!returnFocus) return;
  var target = audioReturnEl && audioReturnEl.focus ? audioReturnEl : audioBtnEl;
  if (target && target.focus) target.focus();
}
function audioOpen() {
  if (!audioEnsurePanel()) return false;
  audioReturnEl = document.activeElement || null;
  audioPanelEl.innerHTML = audioPanelHtml();
  audioRefreshPanel();
  audioPanelEl.hidden = false;
  if (audioBtnEl && audioBtnEl.setAttribute) audioBtnEl.setAttribute("aria-expanded", "true");
  var first = audioPanelEl.querySelector ? audioPanelEl.querySelector("select,button") : null;
  if (first && first.focus) first.focus();
  return true;
}
function audioOnPanelClick(e) {
  if (!e || !e.target) return;
  var el = e.target;
  while (el && el !== audioPanelEl) {
    if (el.dataset && el.dataset.audioRate) { audioApplyPrefs({ rate: +el.dataset.audioRate }); return; }
    if (el.dataset && el.dataset.audioAct === "close") { audioClose(true); return; }
    el = el.parentNode;
  }
}
function audioOnPanelChange(e) {
  if (!e || !e.target || !e.target.dataset) return;
  if ("audioSleep" in e.target.dataset) audioApplyPrefs({ sleep: e.target.value });
  else if ("audioAutoNext" in e.target.dataset) audioApplyPrefs({ autoNext: e.target.checked });
}
function audioInside(target) {
  var el = target;
  while (el) {
    if (el === audioPanelEl || el === audioBtnEl) return true;
    if (el.dataset && el.dataset.audioSettings !== undefined) return true;
    el = el.parentNode;
  }
  return false;
}
function audioOnDocClick(e) {
  if (!audioIsOpen() || !e || !e.target) return;
  if (!audioInside(e.target)) audioClose(false);
}
function audioOnDocChange(e) {
  /* Core inline controls changed elsewhere: refresh an open popover to match. */
  if (!audioIsOpen() || !e || !e.target || !e.target.id) return;
  if (e.target.id === "sleepSelR" || e.target.id === "autoNextChk" ||
    (e.target.className && String(e.target.className).indexOf("rateSelR") >= 0)) audioRefreshPanel();
}
function audioOnKeydown(e) {
  if (!audioIsOpen() || !e || e.key !== "Escape") return;
  if (e.preventDefault) e.preventDefault();
  if (e.stopPropagation) e.stopPropagation();
  audioClose(true);
}
function audioOnDelegatedClick(e) {
  if (!e || !e.target) return;
  var el = e.target;
  while (el && el !== document.body) {
    if (el.dataset && el.dataset.audioSettings !== undefined) { audioOpen(); return; }
    el = el.parentNode;
  }
}
function audioSyncBtn() {
  if (typeof document === "undefined" || !document.getElementById) return false;
  var speak = document.getElementById("speakBtn");
  if (!speak || !speak.parentNode || !speak.parentNode.insertBefore) return false;
  var existing = document.getElementById("audioExtrasBtn");
  if (existing) { audioBtnEl = existing; return true; }
  if (!audioEnsureStyle()) return false;
  var btn = document.createElement("button");
  btn.type = "button";
  btn.id = "audioExtrasBtn";
  btn.className = "btn tonal no-print";
  btn.setAttribute("aria-haspopup", "dialog");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "audioExtrasPanel");
  btn.setAttribute("aria-label", "Audio settings: sleep timer, speed, next chapter");
  btn.innerHTML = audioIcon("Audio");
  btn.addEventListener("click", function () { if (audioIsOpen()) audioClose(true); else audioOpen(); });
  speak.parentNode.insertBefore(btn, speak.nextSibling);
  audioBtnEl = btn;
  return true;
}
function audioObserve() {
  if (audioObserver || typeof MutationObserver === "undefined") return;
  var root = document.getElementById("view-read") || document.body;
  if (!root) return;
  try {
    audioObserver = new MutationObserver(function () { audioSyncBtn(); });
    audioObserver.observe(root, { attributes: true, attributeFilter: ["hidden"], childList: true });
  } catch (e) { audioObserver = null; }
}
function audioWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!audioEnsurePanel()) return false;
  audioSyncBtn();
  if (audioWired) return true;
  audioWired = true;
  document.addEventListener("click", audioOnDocClick, false);
  document.addEventListener("click", audioOnDelegatedClick, false);
  document.addEventListener("change", audioOnDocChange, false);
  document.addEventListener("keydown", audioOnKeydown, false);
  audioObserve();
  return true;
}
NTApp.audioExtras = {
  RATIOS: AUDIO_RATIOS.slice(),
  SLEEP_MODES: AUDIO_SLEEP_MODES.slice(),
  nearestRate: audioNearestRate,
  sleepMs: audioSleepMs,
  sleepLabel: audioSleepLabel,
  currentPrefs: audioCurrentPrefs,
  applyPrefs: audioApplyPrefs
};
NTApp.openAudioExtras = audioOpen;
NTApp.closeAudioExtras = function () { audioClose(true); };
NTApp.isAudioExtrasOpen = audioIsOpen;
NTApp.wireAudioExtras = audioWire;
NTApp.syncAudioExtrasBtn = audioSyncBtn;
if (typeof document !== "undefined") {
  if (document.body) audioWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", audioWire);
}
