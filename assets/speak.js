"use strict";
/* Online natural-voice playback: Google Translate TTS (free, no key) per verse chunk,
   with automatic fallback to the device voice if the network/audio path fails.
   Only used when the reader voice picker is set to an "online" voice. */
window.NTApp = window.NTApp || {};
var onlineAudio = null;
NTApp.stopOnlineAudio = function () {
  if (!onlineAudio) return;
  try { onlineAudio.onended = null; onlineAudio.pause(); } catch (e) { /* already stopped */ }
  onlineAudio = null;
};
function onlineLang() {
  var u = (NTApp.S.ui || {}).voiceURI || "";
  return u === "online:en-GB" ? "en-GB" : "en";
}
function googleTtsUrl(text, lang) {
  return "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=" + lang + "&q=" + encodeURIComponent(text);
}
function ttsChunks(text) {
  var out = [], cur = "";
  var parts = text.match(/[^.!?]+[.!?]+["”)]?\s*|[^.!?]+$/g) || [text];
  parts.forEach(function (part) {
    var p = part.trim();
    if (!p) return;
    if ((cur + " " + p).trim().length <= 170) { cur = (cur + " " + p).trim(); return; }
    if (cur) out.push(cur);
    while (p.length > 170) {
      var cut = p.lastIndexOf(" ", 170);
      if (cut < 60) cut = 170;
      out.push(p.slice(0, cut).trim());
      p = p.slice(cut).trim();
    }
    cur = p;
  });
  if (cur) out.push(cur);
  return out.length ? out : [text];
}
/* Device-voice path for one verse (mirrors the reader fallback highlight). */
function deviceFallback(item, list, i, btn, seq) {
  if (seq !== window.speakSeq) return;
  var u = new SpeechSynthesisUtterance(item.text);
  u.rate = (NTApp.S.ui || {}).rate || 0.95;
  u.onstart = function () { if (seq === window.speakSeq) markSpeakVerse(item.v); };
  u.onend = function () { speakAdvance(list, i, btn, seq); };
  u.onerror = u.onend;
  window.speechSynthesis.speak(u);
  window.setTimeout(function () {
    if (seq === window.speakSeq && !document.querySelector(".vspeaking")) markSpeakVerse(item.v);
  }, 1500);
}
function playChunk(item, chunk, seq, next, fail) {
  var a = new Audio();
  a.referrerPolicy = "no-referrer";
  a.src = googleTtsUrl(chunk, onlineLang());
  var done = false;
  onlineAudio = a;
  a.playbackRate = (NTApp.S.ui || {}).rate || 0.95;
  a.onplaying = function () { if (seq === window.speakSeq) markSpeakVerse(item.v); };
  a.onended = function () { if (done) return; done = true; next(); };
  a.onerror = function () { if (done) return; done = true; fail(); };
  var p = a.play();
  if (p && p.catch) p.catch(function () { if (done) return; done = true; fail(); });
}
/* Returns true when the online voice handled this verse. */
NTApp.onlineSpeak = function (item, list, i, btn, seq) {
  var u = (NTApp.S.ui || {}).voiceURI || "";
  if (u.indexOf("online:") !== 0) return false;
  var chunks = ttsChunks(item.text), ci = 0;
  function fail() { onlineAudio = null; deviceFallback(item, list, i, btn, seq); }
  function playNext() {
    if (seq !== window.speakSeq) return;
    if (ci >= chunks.length) { speakAdvance(list, i, btn, seq); return; }
    playChunk(item, chunks[ci], seq, playNext, fail);
    ci++;
  }
  playNext();
  return true;
};
