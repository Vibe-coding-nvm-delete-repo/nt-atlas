"use strict";
/* Audio extras popover for the reader's Listen controls (US-078..US-082, US-084).
   EPIC texts read in full; Listen internals in views-read.js read READ-ONLY.
   This file edits no existing file and no Listen internal. It self-wires
   an "Audio" button after #speakBtn (MutationObserver on #view-read,
   guarded like thumb-sheet.js) opening a small popover that controls the
   SAME prefs the core controls use, then dispatches `change` on the core
   controls so the core re-arms/uses them. Transport and Media Session
   handlers in the popover delegate by CLICKING the core buttons
   (#speakBtn/#stopSpeakBtn/#prevVerseBtn/#nextVerseBtn) - the public DOM
   seam - never by calling a Listen internal.

   PER-STORY VERDICTS (US-078/079/080):
   - US-078 DONE in core, surfaced here: pauseListen/resumeListen/toggleSpeak
     keep LS.idx so Resume continues at the paused verse; Stop stays a
     separate explicit action (#stopSpeakBtn -> stopSpeech). This popover now
     surfaces Listen/Pause/Resume + Stop + the current/last verse (the
     .vspeaking verse while paused, else ui.resume.v for this chapter) with
     a resume/go-to-verse button. Deferred: starting speech at an arbitrary
     verse while fully stopped - core only exposes section starts
     ([data-listen-from]); the popover button then focuses that verse and
     says so, rather than pretending it starts there.
   - US-079 DONE in core, surfaced here: armSleepTimer + #sleepSelR
     (off/10/20/30 min + end-of-chapter, ui.sleep persisted), skipVerse +
     #prevVerseBtn/#nextVerseBtn, handleChapterEnd + #autoNextChk +
     ui.autoNext auto-continue. This popover mirrors sleep/auto-next and now
     also surfaces prev/next-verse transport. Deferred: nothing in the
     acceptance text beyond browser timer throttling while hidden.
   - US-080 DONE in core, surfaced here: wireMediaSession sets play/pause/
     stop/previoustrack/nexttrack handlers; metadata + position synced, and
     syncTransportUI flips #speakBtn to Resume. This popover now shows a
     media-session status line, syncs playbackState, asserts equivalent
     handlers once via core-button clicks (core re-asserts its own on each
     render, incl. chapter-step when idle), and adds seekbackward/forward
     -> prev/next verse, which core did not set. Deferred: real lock-screen/
     headset verification needs a physical device.
   Speed (core, verified): speakVerseList sets u.rate = ui.rate || 0.95;
   .rateSelR persists ui.rate; state.js pickUi snaps ui.rate to nearest of
   [0.8, 0.95, 1.1, 1.25, 1.4], so presets here use exactly that canonical set.

   DONE by this file:
   - Compact Audio popover next to #speakBtn: sleep timer (off/10/20/30 min +
     end-of-chapter), speed presets (canonical set above), auto-advance
     toggle. Writes ui.sleep/ui.rate/ui.autoNext, persists via NTApp.persist,
     syncs the core #sleepSelR/#autoNextChk/.rateSelR controls, and dispatches
     `change` on #sleepSelR so wireTransport re-arms the sleep timer while
     playing/paused (its handler is the public seam; no internal is called).
   - Voice pick (core .voiceSelR/ui.voiceURI existed but was not in the
     popover): a voice <select> built from speechSynthesis.getVoices()
     (local voices first, mirroring core fillVoiceSelect), refreshed on
     voiceschanged via addEventListener (never clobbering core's
     onvoiceschanged). Writes ui.voiceURI and syncs core .voiceSelR.
   - Transport row (US-078/US-079): Listen/Pause/Resume toggle, Prev verse,
     Next verse and Stop buttons that click the matching core buttons, with
     disabled state mirrored from them; a position line naming the paused/
     playing verse or the saved resume verse for this chapter; and a
     Resume (while paused) / Go-to-verse (while stopped) button.
   - Media-session surface (US-080): status line, playbackState sync, and
     play/pause/stop/previoustrack/nexttrack/seekbackward/seekforward
     handlers delegating to core-button clicks (see verdict above).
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
var audioWired = false, audioObserver = null, audioSpeakObs = null;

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
    autoNext: !!ui.autoNext,
    voiceURI: typeof ui.voiceURI === "string" ? ui.voiceURI : ""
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
  if ("voiceURI" in patch) {
    document.querySelectorAll(".voiceSelR").forEach(function (s) {
      s.value = p.voiceURI; audioFireChange(s);
    });
  }
}
function audioApplyPrefs(patch) {
  if (!patch || typeof patch !== "object") return audioCurrentPrefs();
  var ui = audioUi(), clean = {};
  if ("sleep" in patch && AUDIO_SLEEP_MODES.indexOf(String(patch.sleep)) >= 0) { ui.sleep = String(patch.sleep); clean.sleep = ui.sleep; }
  if ("rate" in patch) { ui.rate = audioNearestRate(+patch.rate); clean.rate = ui.rate; }
  if ("autoNext" in patch) { ui.autoNext = !!patch.autoNext; clean.autoNext = ui.autoNext; }
  if ("voiceURI" in patch) { var v = String(patch.voiceURI || ""); if (v.length <= 200) { ui.voiceURI = v; clean.voiceURI = v; } }
  if (typeof NTApp.persist === "function") NTApp.persist();
  audioSyncCore(clean);
  audioRefreshPanel();
  return audioCurrentPrefs();
}
function audioEsc(s) {
  if (typeof NTApp.esc === "function") return NTApp.esc(s);
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function audioVoices() {
  var sy = typeof window !== "undefined" ? window.speechSynthesis : null;
  if (!sy || typeof sy.getVoices !== "function") return [];
  try { return (sy.getVoices() || []).slice(); } catch (e) { return []; }
}
function audioVoiceOptionsHtml() {
  var cur = audioCurrentPrefs().voiceURI;
  var voices = audioVoices().sort(function (a, b) { return (b.localService ? 1 : 0) - (a.localService ? 1 : 0); });
  var h = "<option value=''" + (cur ? "" : " selected") + ">Default voice</option>";
  voices.forEach(function (v) {
    var uri = String(v.voiceURI || ""), sel = uri === cur ? " selected" : "";
    h += "<option value='" + audioEsc(uri) + "'" + sel + ">" + audioEsc(String(v.name || uri) + " (" + String(v.lang || "") + ")") + "</option>";
  });
  return h;
}
function audioCoreBtn(id) {
  if (typeof document === "undefined" || !document.getElementById) return null;
  return document.getElementById(id);
} var audioCoreClickAt = 0;
function audioClickCore(id) {
  var el = audioCoreBtn(id);
  if (!el || el.disabled || typeof el.click !== "function") return false;
  audioCoreClickAt = Date.now(); el.click(); return true;
}
function audioTransportState() {
  var btn = audioCoreBtn("speakBtn");
  var t = btn ? String(btn.textContent || "").replace(/\s+/g, " ").trim() : "";
  var label = /Resume$/.test(t) ? "Resume" : (/Pause$/.test(t) ? "Pause" : "Listen");
  var verse = null, el = (typeof document !== "undefined" && document.querySelector) ? document.querySelector("#chapterText .v.vspeaking") : null;
  if (el && el.dataset && el.dataset.v) verse = +el.dataset.v;
  return { label: label, playing: label === "Pause", paused: label === "Resume", verse: verse };
}
function audioResumeVerse() {
  var r = (NTApp.S && NTApp.S.ui || {}).resume, st = NTApp.state || {};
  if (!r || !Number.isInteger(r.v) || r.v < 1) return null;
  return (r.book === st.book && r.ch === st.ch) ? r.v : null;
}
function audioPosText() {
  var s = audioTransportState(), rv = audioResumeVerse();
  if (s.paused && s.verse) return "Paused at verse " + s.verse + " - Resume continues there.";
  if (s.playing && s.verse) return "Playing verse " + s.verse + ".";
  if (s.paused) return "Paused - Resume continues at the paused verse.";
  if (rv) return "Last position in this chapter: verse " + rv + ".";
  return "No saved listening position in this chapter yet.";
}
function audioResumePos() {
  var s = audioTransportState();
  if (s.paused) { audioClickCore("speakBtn"); audioAfterTransport(); return; }
  var v = s.verse || audioResumeVerse();
  if (!v || typeof document === "undefined" || !document.querySelector) return;
  var el = document.querySelector("#chapterText .v[data-v='" + v + "']");
  if (!el) return;
  if (el.scrollIntoView) el.scrollIntoView({ block: "center" });
  if (el.focus) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
}
function audioMediaLine() {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return "Lock-screen/headset controls are not supported in this browser.";
  return "Lock-screen/headset controls: ready - pause and skip from the system controls while listening.";
}
function audioSyncPlaybackState(s) {
  try {
    if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
      navigator.mediaSession.playbackState = s.paused ? "paused" : (s.playing ? "playing" : "none");
    }
  } catch (e) { /* unsupported surface */ }
}
function audioWireMedia() {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return false;
  try {
    navigator.mediaSession.setActionHandler("play", function () { if (!audioTransportState().playing) audioClickCore("speakBtn"); });
    navigator.mediaSession.setActionHandler("pause", function () { if (audioTransportState().playing) audioClickCore("speakBtn"); });
    navigator.mediaSession.setActionHandler("stop", function () { audioClickCore("stopSpeakBtn"); });
    navigator.mediaSession.setActionHandler("previoustrack", function () { audioClickCore("prevVerseBtn"); });
    navigator.mediaSession.setActionHandler("nexttrack", function () { audioClickCore("nextVerseBtn"); });
    navigator.mediaSession.setActionHandler("seekbackward", function () { audioClickCore("prevVerseBtn"); });
    navigator.mediaSession.setActionHandler("seekforward", function () { audioClickCore("nextVerseBtn"); });
  } catch (e) { return false; }
  return true;
}
function audioAfterTransport() {
  var run = function () { if (audioIsOpen()) audioRefreshPanel(); };
  if (typeof setTimeout === "function") setTimeout(run, 30); else run(); }
function audioTransportCoreId(act) {
  return act === "toggle" ? "speakBtn" : act === "stop" ? "stopSpeakBtn" : act === "prev" ? "prevVerseBtn" : "nextVerseBtn";
}
function audioRefreshTransportBtns(s) {
  audioPanelEl.querySelectorAll("[data-audio-transport]").forEach(function (b) {
    var act = b.dataset.audioTransport;
    if (act === "toggle") { b.textContent = s.label; return; }
    var core = audioCoreBtn(audioTransportCoreId(act));
    b.disabled = !core || !!core.disabled;
  });
}
function audioRefreshPosLine(s) {
  var pos = audioPanelEl.querySelector("[data-audio-pos]");
  if (pos) pos.textContent = audioPosText();
  var rb = audioPanelEl.querySelector("[data-audio-act='resume-pos']");
  if (!rb) return;
  var v = s.verse || audioResumeVerse();
  rb.textContent = s.paused ? "Resume" : (v ? "Go to verse " + v : "Go to last verse");
  rb.disabled = !(s.paused || v);
}
function audioRefreshTransport() {
  if (!audioPanelEl || !audioPanelEl.querySelectorAll) return;
  var s = audioTransportState();
  audioRefreshTransportBtns(s);
  audioRefreshPosLine(s);
  var md = audioPanelEl.querySelector("[data-audio-media]");
  if (md) md.textContent = audioMediaLine();
  audioSyncPlaybackState(s);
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
    "<p class='row' style='flex-wrap:wrap'><button type='button' class='btn primary' data-audio-transport='toggle'>Listen</button>" +
    "<button type='button' class='btn' data-audio-transport='prev' disabled>Prev verse</button>" +
    "<button type='button' class='btn' data-audio-transport='next' disabled>Next verse</button>" +
    "<button type='button' class='btn' data-audio-transport='stop' disabled>Stop</button>" +
    "<button type='button' class='btn tonal' data-audio-act='resume-pos' disabled>Go to last verse</button></p>" +
    "<p class='muted' data-audio-pos role='status'>" + audioPosText() + "</p>" +
    "<p class='muted' data-audio-media>" + audioMediaLine() + "</p>" +
    "<p><label class='muted' for='audioVoiceSel'>Voice</label> " +
    "<select id='audioVoiceSel' data-audio-voice aria-label='Read-aloud voice'>" + audioVoiceOptionsHtml() + "</select></p>" +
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
  var vsel = audioPanelEl.querySelector("[data-audio-voice]");
  if (vsel) { var found = false; for (var i = 0; i < vsel.options.length; i++) if (vsel.options[i].value === p.voiceURI) found = true; if (!found) vsel.innerHTML = audioVoiceOptionsHtml(); vsel.value = p.voiceURI; }
  audioRefreshTransport();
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
    if (audioPanelRateOrAct(el)) return;
    el = el.parentNode;
  }
}
function audioPanelRateOrAct(el) {
  if (!el.dataset) return false;
  if (el.dataset.audioRate) { audioApplyPrefs({ rate: +el.dataset.audioRate }); return true; }
  if (el.dataset.audioAct === "close") { audioClose(true); return true; }
  if (el.dataset.audioAct === "resume-pos") { audioResumePos(); return true; }
  if (el.dataset.audioTransport) { audioTransportClick(el.dataset.audioTransport); return true; }
  return false;
}
function audioTransportClick(act) {
  if (audioClickCore(audioTransportCoreId(act))) audioAfterTransport();
}
function audioOnPanelChange(e) {
  if (!e || !e.target || !e.target.dataset) return;
  if ("audioSleep" in e.target.dataset) audioApplyPrefs({ sleep: e.target.value });
  else if ("audioAutoNext" in e.target.dataset) audioApplyPrefs({ autoNext: e.target.checked });
  else if ("audioVoice" in e.target.dataset) audioApplyPrefs({ voiceURI: e.target.value });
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
  if (Date.now() - audioCoreClickAt < 400) return;
  if (!audioInside(e.target)) audioClose(false);
}
function audioOnDocChange(e) {
  /* Core inline controls changed elsewhere: refresh an open popover to match. */
  if (!audioIsOpen() || !e || !e.target || !e.target.id) return;
  if (e.target.id === "sleepSelR" || e.target.id === "autoNextChk" ||
    (e.target.className && (String(e.target.className).indexOf("rateSelR") >= 0 || String(e.target.className).indexOf("voiceSelR") >= 0))) audioRefreshPanel();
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
  if (existing) { audioBtnEl = existing; audioObserveSpeak(speak); return true; }
  if (!audioEnsureStyle()) return false;
  var btn = document.createElement("button");
  btn.type = "button";
  btn.id = "audioExtrasBtn";
  btn.className = "btn tonal no-print";
  btn.setAttribute("aria-haspopup", "dialog");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "audioExtrasPanel");
  btn.setAttribute("aria-label", "Audio settings: voice, sleep timer, speed, next chapter, transport");
  btn.innerHTML = audioIcon("Audio");
  btn.addEventListener("click", function () { if (audioIsOpen()) audioClose(true); else audioOpen(); });
  speak.parentNode.insertBefore(btn, speak.nextSibling);
  audioBtnEl = btn;
  audioObserveSpeak(speak);
  return true;
}
function audioObserveSpeak(speak) {
  if (audioSpeakObs || typeof MutationObserver === "undefined" || !speak) return;
  try {
    audioSpeakObs = new MutationObserver(function () { if (audioIsOpen()) audioRefreshTransport(); });
    audioSpeakObs.observe(speak, { attributes: true, attributeFilter: ["aria-pressed"], childList: true });
  } catch (e) { audioSpeakObs = null; }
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
  audioWireMedia();
  audioWireVoices();
  return true;
}
function audioWireVoices() {
  var sy = typeof window !== "undefined" ? window.speechSynthesis : null;
  if (!sy || typeof sy.addEventListener !== "function") return;
  try { sy.addEventListener("voiceschanged", function () { if (audioIsOpen()) audioRefreshPanel(); }); } catch (e) { /* core handler still fills its selects */ }
} /* voiceschanged via addEventListener: never clobbers core onvoiceschanged */
NTApp.audioExtras = {
  RATIOS: AUDIO_RATIOS.slice(),
  SLEEP_MODES: AUDIO_SLEEP_MODES.slice(),
  nearestRate: audioNearestRate,
  sleepMs: audioSleepMs,
  sleepLabel: audioSleepLabel,
  currentPrefs: audioCurrentPrefs,
  applyPrefs: audioApplyPrefs,
  transportState: audioTransportState,
  resumeVerse: audioResumeVerse,
  posText: audioPosText,
  mediaSupported: function () { return typeof navigator !== "undefined" && "mediaSession" in navigator; },
  wireMedia: audioWireMedia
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
