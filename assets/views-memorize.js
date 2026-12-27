"use strict";
/* Memorize view: spaced-repetition flashcards (due cards first), type-the-verse test, book quizzes, Greek glossary, hooks, journal.
   US-081: Listen on the revealed card speaks that card's verse directly (see mzListenToggle) because Read's startListen(btn,startV) builds its playlist from the current Read chapter, not from a card ref. US-081 tail: on the unrevealed card, "Hear first words" (explicit tap) speaks only the first 3 words via mzListenToggle(btn,ref,true), sharing its guards (already-listening toast, stop on grade/reveal) so nothing beyond the cue leaks; Auto-advance after a set pause (US-081 remainder: ui.mzAutoAdvancePause select Off/3/5/8 on the cue row, default Off) is armed by mzAutoArm only on cue onend (not speak-start), cancels speechSynthesis when the timer fires before reveal, and is cancelled on reveal/grade/manual stop/view-leave/tab-hidden via mzAutoCancel. US-082 audit: no utterance onboundary handler exists anywhere in assets and Read verses render as one .v span with no word spans, so word highlighting needs a views-read edit — deferred; verse-level .vspeaking highlight is untouched. */
window.NTApp = window.NTApp || {};
/* Sidecar stores (state.js cards only hold due/ef/rep/gap, so these live in dedicated keys): nt-atlas-mnemonics {ref: "hook text"}; nt-atlas-leech {ref: {fails, suspended, hintFirst, split}};
   nt-atlas-cloze {ref: "blanked phrase"}; nt-atlas-mem-prefs {mode};
   nt-atlas-image-cues {ref: "image cue text"}. Parsed safely; corrupt data falls back to {}. Card tags differ: S.cards[ref].tags (comma-separated string) survives normalizeStore because pickCards copies card objects whole and validCard only checks due/ef/rep/gap. */
var MZ_MNEM_KEY = "nt-atlas-mnemonics", MZ_LEECH_KEY = "nt-atlas-leech", MZ_CLOZE_KEY = "nt-atlas-cloze", MZ_PREF_KEY = "nt-atlas-mem-prefs", MZ_IMG_KEY = "nt-atlas-image-cues", mzCache = {};
var mzListenSeq = 0, mzListenRef = "", mzAutoTimer = null, mzAutoSeq = 0; function mT(key, fallback) { if (typeof NTApp.t !== "function") return fallback; var v = NTApp.t(key); return v && v !== key ? v : fallback; }
function mzListenVoice() { var ui = NTApp.S.ui || {}, vs = (window.speechSynthesis && window.speechSynthesis.getVoices()) || []; for (var i = 0; i < vs.length; i++) if (vs[i].voiceURI === ui.voiceURI) return vs[i]; var loc = vs.filter(function (v) { return v.localService; }); return loc.filter(function (v) { return /^en/i.test(v.lang); })[0] || loc[0] || null; }
function mzListenToggle(btn, ref, cue) { var sb = document.getElementById("speakBtn"), idle = cue ? mT("memorize.hearFirstWords", "Hear first words") : mT("action.listen", "Listen"); if (mzListenRef === ref) { mzListenStop(btn, idle); return; } if (sb && sb.getAttribute("aria-pressed") === "true") { NTApp.toast(mT("memorize.alreadyListening", "Already listening")); return; } var text = mzListenText(ref, cue); if (mzListenGate(btn, ref, cue, text)) return; if (!mzListenReady(text)) { NTApp.toast(mT("memorize.listenUnavailableCard", "Listen is not available for this card")); return; } mzAutoCancel(); window.speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text), seq = ++mzListenSeq, voice = mzListenVoice(); mzListenRef = ref; if (voice) u.voice = voice; u.rate = (NTApp.S.ui || {}).rate || 0.95; u.onend = function () { if (seq === mzListenSeq) { mzListenRef = ""; btn.setAttribute("aria-pressed", "false"); btn.textContent = idle; mzAutoArm(ref, cue); } }; u.onerror = function () { if (seq === mzListenSeq) { mzAutoCancel(); mzListenRef = ""; btn.setAttribute("aria-pressed", "false"); btn.textContent = idle; } }; btn.setAttribute("aria-pressed", "true"); btn.textContent = mT("action.stop", "Stop"); window.speechSynthesis.speak(u);
function mzListenText(ref, cue) { var text = mzVerseText(ref); if (cue) text = text.trim().split(/\s+/).slice(0, 3).join(" "); return text; }
function mzListenReady(text) { return !!(window.speechSynthesis && text); }
function mzListenGate(btn, ref, cue, text) { var lb = text ? "" : mzBookToLoad(ref); if (!lb) return false; NTApp.loadBookData(lb).then(function () { mzListenToggle(btn, ref, cue); }, function () {}); return true; }
function mzListenStop(btn, idle) { mzAutoCancel(); mzListenSeq++; mzListenRef = ""; if (window.speechSynthesis) window.speechSynthesis.cancel(); btn.setAttribute("aria-pressed", "false"); btn.textContent = idle; } }
function mzAutoPauseSec() { var v = Number((NTApp.S.ui || {}).mzAutoAdvancePause); return [3, 5, 8].indexOf(v) >= 0 ? v : 0; } function mzAutoCancel() { mzAutoSeq++; if (mzAutoTimer) { clearTimeout(mzAutoTimer); mzAutoTimer = null; } } function mzAutoAdvOptionsHtml() { var cur = mzAutoPauseSec(); return [0, 3, 5, 8].map(function (v) { return "<option value='" + v + "'" + (v === cur ? " selected" : "") + ">" + (v ? v + "s" : "Off") + "</option>"; }).join(""); }
function mzAutoArm(ref, cue) { mzAutoCancel(); if (NTApp.state.cardShown) return; var sec = cue ? mzAutoPauseSec() : 0; if (!sec) return; var seq = ++mzAutoSeq; mzAutoTimer = setTimeout(function () { mzAutoTimer = null; if (seq !== mzAutoSeq || NTApp.state.cardShown) return; if (NTApp.state.view && NTApp.state.view !== "memorize") return; mzListenSeq++; mzListenRef = ""; if (window.speechSynthesis) window.speechSynthesis.cancel(); NTApp.state.cardShown = true; NTApp.renderMemorize(); }, sec * 1000); }
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("visibilitychange", function () { if (document.hidden) mzAutoCancel(); });
function mzSideGet(k) { if (mzCache[k]) return mzCache[k]; var o = {}, p = null; try { var r = localStorage.getItem(k); p = r ? JSON.parse(r) : null; o = (p && typeof p === "object" && !Array.isArray(p)) ? p : {}; } catch (e) { o = {}; } mzCache[k] = o; return o; }
function mzSideSet(k, o) { mzCache[k] = o; try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) { if (NTApp.toast) NTApp.toast(mT("memorize.savingFailedBrowser", "Saving failed in this browser.")); } }
function mzLeechEntry(ref) { var e = mzSideGet(MZ_LEECH_KEY)[ref] || {}; return { fails: Number.isInteger(e.fails) ? e.fails : 0, suspended: !!e.suspended, hintFirst: !!e.hintFirst, split: !!e.split }; }
function mzIsSuspended(ref) { return mzLeechEntry(ref).suspended; } function mzIsLeech(ref) { return mzLeechEntry(ref).fails >= 3; }
function mzSetPrefMode(mode) { var o = mzSideGet(MZ_PREF_KEY); o.mode = mode; mzSideSet(MZ_PREF_KEY, o); }
if (NTApp.state && !NTApp.state.cardMode) { var mzPrefMode = mzSideGet(MZ_PREF_KEY).mode; if (mzPrefMode === "cloze" || mzPrefMode === "reverse") NTApp.state.cardMode = mzPrefMode; }
function mzGradeNote(ref, q) { var a = mzSideGet(MZ_LEECH_KEY), e = mzLeechEntry(ref); e.fails = q === 0 ? e.fails + 1 : (q === 3 ? e.fails : 0); a[ref] = e; mzSideSet(MZ_LEECH_KEY, a); }
function mzFuzzGap(d) { return Math.round(d * (0.9 + Math.random() * 0.2) * 10) / 10; }
function mzMiddayDue(gap) { var d = new Date(Date.now() + gap * 86400000); d.setHours(12, 0, 0, 0); d.setMinutes(d.getMinutes() + Math.floor(Math.random() * 181) - 90); if (d.getTime() <= Date.now()) d.setTime(d.getTime() + 86400000); return d.getTime(); }
function mzApplyGap(c, base) { if (base < 1) { c.gap = base; c.due = Date.now() + base * 86400000; return; } c.gap = mzFuzzGap(base); c.due = mzMiddayDue(c.gap); }
function mzHardGap(c) { if (!c.rep) return 0.5; var h = Math.max(1, Math.round(c.gap || 1)), g = mzGoodGap(c); return h >= g ? Math.max(0.5, g - 1) : h; }
function mzGoodGap(c) { if (!c.rep) return 1; if (c.rep === 1) return 3; return Math.round((c.gap || 1) * (c.ef || 2.5)); }
function mzEasyGap(c) { var ef = Math.max(1.3, (c.ef || 2.5) + 0.15), e = Math.round((c.gap || 1) * ef * 1.4), g = mzGoodGap(c); return Math.max(e, g < 1 ? 4 : g + 1); }
function mzRelearnQueue(ref, on) { var q = NTApp.state._relearn || []; NTApp.state._relearn = on ? (q.indexOf(ref) < 0 ? q.concat(ref) : q) : q.filter(function (r) { return r !== ref; }); }
/* US-085 grades: 0 Again, 3 Hard, 1 Good, 2 Easy. Codes 0/1/2 keep state.js meanings (type-test Good = 1).
   Hard is new (3). This replaces NTApp.gradeCard from state.js for this view's calls and replicates
   its wave-1 counters (recordReview/recordActivity/persist) so daily limits still advance. */
/* US-108: in kids bands (6-9/10-12, see minors.js) a NEW card is refused when
   its verse is over the labelled short-verse limit (<=12 words; EPIC names no
   number). Cards already in progress (rep>0) or already introduced today keep
   working; adult bands are unaffected. Streak display is suppressed in kids
   bands via mzStreakSuppressed(); freezes in state.js still work. */
function mzKidsBlock(ref) { if (!NTApp.kidsNewCardBlock) return ""; return NTApp.kidsNewCardBlock(mzVerseText(ref)); }
function mzKidsNewBlock(ref) { var c = NTApp.cardFor(ref); if ((c.rep || 0) > 0) return ""; if (NTApp.todayNewRefs && NTApp.todayNewRefs().indexOf(ref) >= 0) return ""; return mzKidsBlock(ref); }
function mzStreakSuppressed() { return !!(NTApp.brokenStreakSuppressedForMinor && NTApp.brokenStreakSuppressedForMinor()); } var mzKidsSkipped = 0;
function mzGradeBlocked(ref, wasNew) { return (NTApp.atReviewLimit && NTApp.atReviewLimit()) || (wasNew && NTApp.atNewLimit && NTApp.atNewLimit() && NTApp.todayNewRefs().indexOf(ref) < 0) || (wasNew && !!mzKidsNewBlock(ref)); }
NTApp.gradeCard = function (ref, q) {
  var c = NTApp.cardFor(ref), wasNew = !c.rep;
  if (mzGradeBlocked(ref, wasNew)) return false;
  if (q === 0) { c.rep = 0; c.gap = 0; c.due = Date.now() + 600000; }
  else if (q === 3) { var hg = mzHardGap(c); c.ef = Math.max(1.3, (c.ef || 2.5) - 0.15); c.rep += 1; mzApplyGap(c, hg); }
  else if (q === 2) { var eg = mzEasyGap(c); c.ef = Math.max(1.3, (c.ef || 2.5) + 0.15); c.rep += 1; mzApplyGap(c, eg); }
  else { var gg = mzGoodGap(c); c.rep += 1; mzApplyGap(c, gg); }
  mzRelearnQueue(ref, q === 0 && wasNew);
  if (wasNew) mzMarkIntroduced(ref);
  mzGradeNote(ref, q); return true;
  NTApp.recordReview(); NTApp.recordActivity(); NTApp.persist();
};
/* Suspended cards are excluded from due counts everywhere (badge/overview use dueInfo from state.js). */
NTApp.dueInfo = function () {
  var refs = NTApp.deckRefs(), now = Date.now(), due = 0, next = null;
  refs.forEach(function (r) {
    if (mzIsSuspended(r)) return;
    var d = NTApp.cardFor(r).due || 0;
    if (d <= now) due++; else if (next === null || d < next) next = d;
  });
  return { due: due, nextInMins: next === null ? null : Math.max(1, Math.round((next - now) / 60000)) };
};
function mzGradeButtonsHtml(ref) {
  var c = NTApp.cardFor(ref);
  var opts = [[0, mT("memorize.gradeAgain", "Again"), "10 min"], [3, mT("memorize.gradeHard", "Hard"), mzHardGap(c)], [1, mT("memorize.gradeGood", "Good"), mzGoodGap(c)], [2, mT("memorize.gradeEasy", "Easy"), mzEasyGap(c)]];
  return "<div class='grade'>" + opts.map(function (o) { var lab = o[2] === "10 min" ? mT("memorize.tenMin", "10 min") : (o[2] < 1 ? Math.round(o[2] * 1440) + mT("memorize.minSuffix", " min") : o[2] + mT("memorize.daysSuffix", " day(s)")); return "<button type='button' class='btn' data-g='" + o[0] + "'>" + o[1] + " (" + NTApp.esc(lab) + ")</button>"; }).join("") + "</div>";
}
function mzVerseText(ref) { var p = NTApp.parseRef(ref); return p ? NTApp.verseText(p.book, p.ch, p.v) : ""; }
function mzBookToLoad(ref) { var p = NTApp.parseRef(ref); return p && NTApp.loadBookData && NTApp.bookDataLoaded && !NTApp.bookDataLoaded(p.book) ? p.book : ""; }
function mzRecallHint(ref) {
  var parts = [], note = mzSideGet(MZ_MNEM_KEY)[ref]; if (note) parts.push(mT("memorize.hookPre", "Hook: ") + note);
  var le = mzLeechEntry(ref); if (le.hintFirst || le.split) parts.push((le.split ? mT("memorize.splitFirstChunk", "Split, first chunk: ") : mT("memorize.firstWordsPre", "First words: ")) + mzVerseText(ref).split(/\s+/).slice(0, le.split ? 4 : 3).join(" ")); return parts.join(" ");
}
function mzChunkText(text) { var w = String(text || "").split(/\s+/).filter(Boolean), out = []; for (var i = 0; i < w.length; i += 4) out.push(w.slice(i, i + 4).join(" ")); return out.join(" / "); }
function mzMetaFor(ref) {
  var c = NTApp.cardFor(ref), le = mzLeechEntry(ref);
  var flag = mzIsLeech(ref) ? mT("memorize.leechFailedPre", "Leech: failed ") + le.fails + mT("memorize.leechFailedSuffix", " times in a row - see the leech list below to suspend, split, or hint first. ") : "";
  var base = flag + (c.rep ? (mzStreakSuppressed() ? mT("memorize.nextWaitPre", "Next wait about ") + (c.gap || 0) + mT("memorize.nextWaitSuffix", " day(s) after a Good grade.") : mT("memorize.streakPre", "Streak: ") + c.rep + mT("memorize.streakMid", " - after a Good grade, next wait about ") + (c.gap || 0) + mT("memorize.streakSuffix", " day(s).")) : mT("memorize.newCardRecallFirst", "New card. Recall it first, then grade yourself honestly."));
  var tg = mzCardTags(ref); if (tg.length) base += " Tag: " + tg.join(", ") + ".";
  if (NTApp.state.cardShown) { var ac = mzAcronymHint(ref); return base + (ac ? " " + ac : ""); }
  if (NTApp.state.cardMode === "cloze" && NTApp.state.clozeHint) return mT("memorize.missingPhrasePre", "Missing phrase: ") + mzClozePhrase(ref, mzVerseText(ref)) + " | " + base;
  var hint = mzRecallHint(ref); return hint ? hint + " | " + base : base;
}
function mzRefLabel(ref) { return NTApp.state.cardMode === "reverse" && !NTApp.state.cardShown ? mT("memorize.reverseCard", "Reverse card") : ref; }
function mzPromptText(ref) {
  var text = mzVerseText(ref), mode = NTApp.state.cardMode || "forward";
  var shownText = mzLeechEntry(ref).split ? mzChunkText(text) : text;
  if (mode === "reverse" && !NTApp.state.cardShown) return shownText + mT("memorize.whatIsReference", " What is the reference for this verse?");
  if (mode === "cloze" && !NTApp.state.cardShown) return mzBlanked(text, mzClozePhrase(ref, text));
  if (NTApp.state.cardShown) return mode === "reverse" ? ref + " - " + shownText : shownText;
  return mT("memorize.recallThenReveal", "(Recall, then reveal)");
}
function mzFavRefs() { return (NTApp.S.favs || []).map(function (f) { return NTApp.refText(f.book, f.ch, f.v); }); }
function mzAutoPhrase(text) { /* Deterministic by verse text hash: same verse always blanks the same 1-2 content words, never the first word. */
  var toks = [], m, re = /\S+/g; while ((m = re.exec(text))) toks.push({ w: m[0].replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ""), i: m.index, e: m.index + m[0].length });
  var cand = toks.filter(function (t, idx) { return idx > 0 && t.w.length >= 4; }); if (!cand.length) cand = toks.filter(function (t, idx) { return idx > 0 && t.w.length >= 3; }); if (!cand.length) cand = toks.slice(1); if (!cand.length) return "";
  var h = 0; for (var k = 0; k < text.length; k++) h = (h * 31 + text.charCodeAt(k)) >>> 0;
  var start = cand[h % cand.length], si = toks.indexOf(start), n = ((h >> 4) % 2 === 1 && si < toks.length - 1) ? 2 : 1; return text.slice(start.i, toks[si + n - 1].e);
}
function mzClozePhrase(ref, text) { var s = mzSideGet(MZ_CLOZE_KEY)[ref]; return s && text.indexOf(s) > 0 ? s : mzAutoPhrase(text); }
function mzBlanked(text, ph) { if (!ph) return text; var i = text.indexOf(ph); if (i === 0) i = text.indexOf(ph, 1); return i < 0 ? text : text.slice(0, i) + "_____" + text.slice(i + ph.length); }
function mzNormalizePhrase(text, entered) { var t = String(entered || "").trim(); if (!t) return mzAutoPhrase(text); var lo = text.toLowerCase(), q = t.toLowerCase(), i = lo.indexOf(q); if (i === 0) i = lo.indexOf(q, 1); return i > 0 ? text.slice(i, i + t.length) : mzAutoPhrase(text); }
function mzPracticeRef(refs) {
  var want = NTApp.state.modeRef || null; if (want && refs.indexOf(want) >= 0 && !mzIsSuspended(want)) return want;
  if (NTApp.state.cardMode === "cloze") return mzFavRefs().filter(function (r) { return !mzIsSuspended(r); })[0] || null; return null;
}
function mzStubbornRefs(refs) { return refs.filter(function (r) { return mzIsLeech(r); }).sort(function (a, b) { return mzLeechEntry(b).fails - mzLeechEntry(a).fails; }); }
function mzStubbornAction(act, ref) {
  var a = mzSideGet(MZ_LEECH_KEY), e = mzLeechEntry(ref); if (act === "suspend") e.suspended = true; else if (act === "resume") e.suspended = false; else if (act === "hint") e.hintFirst = true; else if (act === "split") e.split = !e.split;
  a[ref] = e; mzSideSet(MZ_LEECH_KEY, a); NTApp.state._restoreScroll = true; NTApp.renderMemorize();
}
function mzStubbornHtml(refs) {
  var bad = mzStubbornRefs(refs);
  if (!bad.length) return "<div class='card'><h3>" + mT("memorize.leechTitle", "Leech list - stubborn verses") + "</h3><p class='muted'>" + mT("memorize.leechEmpty", "No verse has failed three times in a row. Cards that fail 3x in a row appear here as leeches.") + "</p></div>";
  var rows = bad.map(function (ref) { var e = mzLeechEntry(ref); var acts = e.suspended ? "<button type='button' class='btn' data-leech-act='resume' data-leech-ref='" + NTApp.esc(ref) + "' aria-label='" + mT("memorize.leechResumeAria", "Resume ") + NTApp.esc(ref) + "'>" + mT("memorize.resume", "Resume") + "</button>" : "<button type='button' class='btn' data-leech-act='suspend' data-leech-ref='" + NTApp.esc(ref) + "' aria-label='" + mT("memorize.leechSuspendAria", "Suspend ") + NTApp.esc(ref) + "'>" + mT("memorize.suspend", "Suspend") + "</button> <button type='button' class='btn tonal' data-leech-act='hint' data-leech-ref='" + NTApp.esc(ref) + "' aria-label='" + mT("memorize.leechHintAria", "Hint first for ") + NTApp.esc(ref) + "'>" + mT("memorize.hintFirst", "Hint first") + "</button> <button type='button' class='btn tonal' data-leech-act='split' data-leech-ref='" + NTApp.esc(ref) + "' aria-label='" + mT("memorize.leechSplitAriaPre", "Split ") + NTApp.esc(ref) + mT("memorize.leechSplitAriaSuffix", " into chunks") + "'>" + (e.split ? mT("memorize.unsplit", "Unsplit") : mT("memorize.split", "Split")) + "</button>"; return "<li><b>" + NTApp.esc(ref) + "</b> - " + mT("memorize.leechRowFailedPre", "failed ") + e.fails + mT("memorize.leechTimesSuffix", " times in a row") + (e.suspended ? mT("memorize.suspendedSuffix", " (suspended)") : "") + " " + acts + "</li>"; }).join("");
  return "<div class='card'><h3>" + mT("memorize.leechTitle", "Leech list - stubborn verses") + "</h3><p class='muted'>" + mT("memorize.leechBody", "Failed 3 times in a row. Suspend removes a card from due until you resume it (reversible here); hint first shows its first words on the recall side; split shows the verse in small chunks with the first chunk first.") + "</p><ul>" + rows + "</ul></div>";
}
function mzWireStubborn(el) { el.querySelectorAll("[data-leech-act]").forEach(function (b) { b.addEventListener("click", function () { mzStubbornAction(b.dataset.leechAct, b.dataset.leechRef); }); }); }
function mzClozeHtml() {
  var favs = mzFavRefs();
  var body = favs.length ? "<ul>" + favs.map(function (ref) { return "<li>" + NTApp.esc(ref) + " <button type='button' class='btn' data-cloze-ref='" + NTApp.esc(ref) + "' aria-label='" + mT("memorize.clozeCardForAria", "Make cloze card for ") + NTApp.esc(ref) + "'>" + mT("memorize.makeClozeCard", "Make cloze card") + "</button> <button type='button' class='btn tonal' data-rev-ref='" + NTApp.esc(ref) + "' aria-label='" + mT("memorize.reversePracticeForAria", "Reverse practice for ") + NTApp.esc(ref) + "'>" + mT("memorize.reversePractice", "Reverse practice") + "</button></li>"; }).join("") + "</ul>" : mT("memorize.noStarredYet", "<p class='muted'>No starred verses yet. Star a verse while reading, then make a cloze or reverse card from it here.</p>");
  return "<div class='card'><h3>" + mT("memorize.clozeTitle", "Cloze &amp; reverse cards") + "</h3><p class='muted'>" + mT("memorize.clozeBody", "Cloze blanks one key phrase (you choose it, or we auto-pick the same 1-2 content words every time for a verse - never its first word); tap Cloze hint on the flashcard to reveal the missing phrase. Reverse shows the verse text and asks the reference; both grade into the same schedule.") + "</p>" + body + "</div>";
}
function mzMakeCloze(ref) {
  var text = mzVerseText(ref); var mzLb2 = mzBookToLoad(ref); if (!text && mzLb2) { NTApp.loadBookData(mzLb2).then(function () { mzMakeCloze(ref); }, function () {}); return; } if (!text) return;
  var kb = mzKidsNewBlock(ref); if (kb) { if (NTApp.toast) NTApp.toast(kb); return; }
  var entered = window.prompt(mT("memorize.phraseToBlankPre", "Phrase to blank in ") + ref + mT("memorize.phraseToBlankPost", " (leave empty for auto-pick):"), ""); if (entered === null) return;
  var a = mzSideGet(MZ_CLOZE_KEY); a[ref] = mzNormalizePhrase(text, entered); mzSideSet(MZ_CLOZE_KEY, a);
  NTApp.state.cardMode = "cloze"; mzSetPrefMode("cloze"); NTApp.state.modeRef = ref; NTApp.state.cardShown = false; NTApp.state.clozeHint = false; NTApp.state._restoreScroll = true; NTApp.renderMemorize();
}
function mzWireCloze(el) {
  el.querySelectorAll("[data-cloze-ref]").forEach(function (b) { b.addEventListener("click", function () { mzMakeCloze(b.dataset.clozeRef); }); });
  el.querySelectorAll("[data-rev-ref]").forEach(function (b) { b.addEventListener("click", function () { var kb = mzKidsNewBlock(b.dataset.revRef); if (kb) { if (NTApp.toast) NTApp.toast(kb); return; } NTApp.state.cardMode = "reverse"; mzSetPrefMode("reverse"); NTApp.state.modeRef = b.dataset.revRef; NTApp.state.cardShown = false; NTApp.state._restoreScroll = true; NTApp.renderMemorize(); }); });
}
function mzSetCardMode(mode) { NTApp.state.cardMode = mode; mzSetPrefMode(mode); NTApp.state.modeRef = null; NTApp.state.cardShown = false; NTApp.state.clozeHint = false; NTApp.state._restoreScroll = true; NTApp.renderMemorize(); }
function mzSetMnemonic(ref, text) { var a = mzSideGet(MZ_MNEM_KEY), t = String(text || "").trim(); if (t) a[ref] = t.slice(0, 500); else delete a[ref]; mzSideSet(MZ_MNEM_KEY, a); }
function mzSetImageCue(ref, text) { var a = mzSideGet(MZ_IMG_KEY), t = String(text || "").trim(); if (t) a[ref] = t.slice(0, 500); else delete a[ref]; mzSideSet(MZ_IMG_KEY, a); }
function mzCardTags(ref) { return String((NTApp.cardFor(ref) || {}).tags || "").split(",").map(function (x) { return x.trim().slice(0, 60); }).filter(Boolean); } function mzAllTags(refs) { var seen = {}, out = []; (refs || []).forEach(function (r) { mzCardTags(r).forEach(function (t) { if (!seen[t]) { seen[t] = 1; out.push(t); } }); }); return out.sort(); }
function mzSetTag(ref, text) { var c = NTApp.cardFor(ref), t = String(text || "").split(",").map(function (x) { return x.trim().slice(0, 60); }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(", "); if (t) c.tags = t; else delete c.tags; NTApp.persist(); if (NTApp.toast && NTApp.storeOK === false) NTApp.toast(mT("memorize.tagNotSaved", "Tag not saved - storage unavailable.")); }
function mzTagOk(ref) { var want = NTApp.state.cardTag || ""; return !want || mzCardTags(ref).indexOf(want) >= 0; }
function mzDeckOk(ref) { var want = NTApp.state.cardDeck || ""; return !want || (NTApp.cardFor(ref).deckId || "main") === want; } function mzDeckRefsFor(id) { return NTApp.deckRefs().filter(function (r) { return (NTApp.cardFor(r).deckId || "main") === id; }); } function mzDeckMoveHtml(ref) { if (!NTApp.decksList) return ""; var decks = NTApp.decksList(), cur = ((NTApp.cardFor(ref) || {}).deckId || "main"); if (decks.length < 2) return ""; return "<label>" + mT("memorize.moveToDeck", "Move to deck ") + "<select id='fcDeckMove' aria-label='" + mT("memorize.moveCardToDeckAria", "Move this card to deck") + "' style='min-height:44px'>" + decks.map(function (d) { return "<option value='" + NTApp.esc(d.id) + "'" + (d.id === cur ? " selected" : "") + ">" + NTApp.esc(d.name) + "</option>"; }).join("") + "</select></label>"; }
function mzWireDeckMove(wrap, ref) { if (!wrap) return; wrap.innerHTML = mzDeckMoveHtml(ref); var ms = wrap.querySelector("#fcDeckMove"); if (ms) ms.addEventListener("change", function () { if (NTApp.setCardDeck) NTApp.setCardDeck(ref, ms.value); var dn = ((NTApp.decksList() || []).filter(function (d) { return d.id === ms.value; })[0] || {}).name || mT("memorize.deckFallback", "deck"); if (NTApp.toast) NTApp.toast(mT("memorize.movedToPre", "Moved to ") + dn); NTApp.state._restoreScroll = true; NTApp.renderMemorize(); }); }
function mzAcronym(text) { var stop = { the:1,a:1,an:1,and:1,or:1,of:1,to:1,in:1,on:1,for:1,with:1,by:1,at:1,from:1,is:1,are:1,was:1,were:1,be:1,it:1,its:1,his:1,her:1,their:1,he:1,she:1,they:1,i:1,you:1,we:1,my:1,me:1,that:1,this:1,not:1,no:1,as:1,but:1,if:1,then:1,so:1,into:1,over:1 }, words = String(text || "").split(/\s+/).map(function (w) { return w.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ""); }).filter(Boolean), pick = words.filter(function (w) { return !stop[w.toLowerCase()]; }); if (!pick.length) pick = words; return pick.slice(0, 24).map(function (w) { return w.charAt(0).toUpperCase(); }).join(""); }
function mzAcronymHint(ref) { var a = mzAcronym(mzVerseText(ref)); return a.length > 1 ? mT("memorize.acronymPre", "Generated memory aid - first letters: ") + a + mT("memorize.acronymSuffix", " (a generated hook, not part of the verse).") : ""; }
function mzWireTagFilter(el, refs, refresh) { var tagSel = el.querySelector("#fcTagFilter"); if (tagSel) { var cur = NTApp.state.cardTag || "", opts = mzAllTags(refs); tagSel.innerHTML = "<option value=''>" + mT("memorize.allTags", "All tags") + "</option>" + opts.map(function (t) { return "<option" + (t === cur ? " selected" : "") + ">" + NTApp.esc(t) + "</option>"; }).join(""); if (cur && opts.indexOf(cur) < 0) { NTApp.state.cardTag = ""; tagSel.value = ""; } tagSel.addEventListener("change", function () { NTApp.state.cardTag = tagSel.value || ""; NTApp.state.cardShown = false; refresh(); }); } }
function mzDeckOptionsHtml(cur) { return "<option value=''>" + mT("memorize.allDecks", "All decks") + "</option>" + NTApp.decksList().map(function (d) { return "<option value='" + NTApp.esc(d.id) + "'" + (d.id === cur ? " selected" : "") + ">" + NTApp.esc(d.name) + " (" + dueCards(mzDeckRefsFor(d.id)).length + mT("memorize.dueSuffix", " due") + ")</option>"; }).join(""); }
function mzWireDeckAdd(el, inp, hint) { var add = el.querySelector("#fcDeckAdd"); function submitDeck() { var d = NTApp.createDeck(inp.value); if (!d) { if (hint) hint.textContent = mT("memorize.nameDeckFirst", "Name the deck first"); return; } NTApp.state.cardDeck = d.id; NTApp.state.cardShown = false; NTApp.state._restoreScroll = true; NTApp.renderMemorize(); var s2 = el.querySelector("#fcDeckFilter"); if (s2) s2.focus(); } if (add) add.addEventListener("click", submitDeck); if (inp) inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); submitDeck(); } }); }
function mzWireDeckDelete(el, hint) { var del = el.querySelector("#fcDeckDel"); if (del) del.addEventListener("click", function () { var id = NTApp.state.cardDeck || ""; if (!id || id === "main") { if (hint) hint.textContent = mT("memorize.chooseDeckDelete", "Choose a custom deck in the deck filter above, then delete it. Its cards move to the main deck."); return; } if (NTApp.deleteDeck && NTApp.deleteDeck(id)) { NTApp.state.cardDeck = ""; NTApp.state.cardShown = false; NTApp.state._restoreScroll = true; NTApp.renderMemorize(); } }); }
function mzWireDeckFilter(el, refresh) { var sel = el.querySelector("#fcDeckFilter"); if (!sel || !NTApp.decksList) return; sel.innerHTML = mzDeckOptionsHtml(NTApp.state.cardDeck || ""); sel.addEventListener("change", function () { NTApp.state.cardDeck = sel.value || ""; NTApp.state.cardShown = false; refresh(); }); var inp = el.querySelector("#fcDeckIn"), hint = el.querySelector("#fcDeckHint"); mzWireDeckAdd(el, inp, hint); mzWireDeckDelete(el, hint); }
function mzWireImageCue(el, getRef) { var inp = el.querySelector("#fcImgCue"); if (!inp) return; var ref0 = getRef(); inp.value = ref0 ? (mzSideGet(MZ_IMG_KEY)[ref0] || "") : ""; function saveImg() { var r = getRef(); if (r) mzSetImageCue(r, inp.value); } inp.addEventListener("change", saveImg); inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); saveImg(); } }); }
function mzWireCardTools(el, getRef, refresh, refs) {
  var modeEl = el.querySelector("#fcMode"); if (modeEl) modeEl.value = NTApp.state.cardMode || "forward"; if (modeEl) modeEl.addEventListener("change", function () { mzSetCardMode(modeEl.value); }); mzWireTagFilter(el, refs, refresh); mzWireDeckFilter(el, refresh);
  var tagBtn = el.querySelector("#fcTagBtn"), tagEdit = el.querySelector("#fcTagEdit"), tagIn = el.querySelector("#fcTagIn");
  if (tagBtn) tagBtn.addEventListener("click", function () { var ref = getRef(); if (!ref || !tagEdit) return; tagEdit.hidden = false; tagIn.value = mzCardTags(ref).join(", "); tagIn.focus(); tagIn.select(); });
  function saveTag() { var ref = getRef(); if (!ref || !tagIn) return; mzSetTag(ref, tagIn.value); NTApp.state._restoreScroll = true; NTApp.renderMemorize(); } var tagSave = el.querySelector("#fcTagSave"); if (tagSave) tagSave.addEventListener("click", saveTag);
  if (tagIn) tagIn.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); saveTag(); } });
  el.querySelector("#fcMnemBtn").addEventListener("click", function () { var ref = getRef(); if (!ref) return; var entered = window.prompt(mT("memorize.mnemonicPromptPre", "Mnemonic / why it matters for ") + ref + mT("memorize.mnemonicPromptPost", " (shown on the recall side only):"), mzSideGet(MZ_MNEM_KEY)[ref] || ""); if (entered === null) return; mzSetMnemonic(ref, entered); NTApp.state._restoreScroll = true; NTApp.renderMemorize(); }); mzWireImageCue(el, getRef);
  el.querySelector("#fcHintBtn").addEventListener("click", function () { NTApp.state.clozeHint = !NTApp.state.clozeHint; this.setAttribute("aria-pressed", String(!!NTApp.state.clozeHint)); refresh(); var hb = el.querySelector("#fcHintBtn"); if (hb) hb.focus(); }); }
function dueCards(refs) { var now = Date.now(); return refs.map(function (r) { return { ref: r, due: NTApp.cardFor(r).due || 0 }; }).filter(function (x) { return x.due <= now && !mzIsSuspended(x.ref); }).sort(function (a, b) { return a.due - b.due; }).map(function (x) { return x.ref; }); }
function deckStats(refs) { return { due: dueCards(refs).length, mastered: refs.filter(function (r) { return (NTApp.cardFor(r).rep || 0) >= 3; }).length, total: refs.length }; }
function mzGapDays() { /* days since last activity day before today; 0 if none */
  var tk = NTApp.todayKey(), days = (NTApp.S.activityDays || []).filter(function (d) { return d < tk; }).sort(); if (!days.length) return 0;
  var p = days[days.length - 1].split("-"), t = tk.split("-"); return Math.round((new Date(+t[0], +t[1] - 1, +t[2]) - new Date(+p[0], +p[1] - 1, +p[2])) / 86400000);
}
function mzComebackOn() { return !!(NTApp.S.ui || {}).comeback && mzGapDays() >= 7; }
function mzEasiest(a, b) { var ca = NTApp.cardFor(a), cb = NTApp.cardFor(b); if ((ca.rep || 0) !== (cb.rep || 0)) return (ca.rep || 0) - (cb.rep || 0); return (ca.due || 0) - (cb.due || 0); }
function mzWeekText() { var goal = (NTApp.S.ui || {}).weeklyGoal || 5, wk = NTApp.weeklyActiveCount(), fr = NTApp.freezesRemaining(); var head = mT("memorize.weeklyGoalPre", "Weekly goal: <b>") + wk + mT("memorize.weeklyGoalOf", " of ") + goal + mT("memorize.weeklyGoalDaysMid", " days</b> in the last 7 days") + (wk >= goal ? mT("memorize.weeklyGoalMet", " (met)") : ""); if (mzStreakSuppressed()) return head + "."; return head + mT("memorize.streakFreezesPre", ". Streak freezes: <b>") + fr + mT("memorize.streakLeft", " left</b> (") + (NTApp.S.freezesUsed || 0) + mT("memorize.streakUsedSuffix", " used; earn 1 per 7 active days, auto-applied across one missed day; max 2 held)."); }
function mzForecastCounts(refs) { /* real S.cards due timestamps only; new cards (no due) not counted */
  var counts = [0, 0, 0, 0, 0, 0, 0], total = 0, today = new Date(); today.setHours(0, 0, 0, 0);
  refs.forEach(function (r) { var c = NTApp.S.cards[r]; if (!c || !c.due || mzIsSuspended(r)) return;
    for (var i = 0; i < 7; i++) { var s = new Date(today); s.setDate(s.getDate() + i); var e = new Date(s); e.setDate(e.getDate() + 1);
      if (c.due < e.getTime() && (i === 0 || c.due >= s.getTime())) { counts[i]++; total++; break; } }
  }); return { counts: counts, total: total };
}
function mzDayLabel(d, i) { var wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], mo = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], lang = (NTApp.S.ui || {}).lang, today = mT("memorize.today", "Today"); try { if (lang && typeof Intl !== "undefined" && Intl.DateTimeFormat) { var w = new Intl.DateTimeFormat(lang, { weekday: "short" }).format(d), m = new Intl.DateTimeFormat(lang, { month: "short", day: "numeric" }).format(d); if (w && m) return (i === 0 ? today : w) + " " + m; } } catch (e) { /* fallback below */ } return (i === 0 ? today : wd[d.getDay()]) + " " + mo[d.getMonth()] + " " + d.getDate(); }
function forecastHtml(refs) {
  var f = mzForecastCounts(refs), today = new Date(), rows = []; today.setHours(0, 0, 0, 0);
  for (var i = 0; i < 7; i++) {
    var d = new Date(today); d.setDate(d.getDate() + i); var lab = mzDayLabel(d, i);
    rows.push(lab + ": " + f.counts[i] + mT("memorize.dueSuffix", " due"));
  }
  return "<div class='card'><h3>" + mT("memorize.next7Title", "Next 7 days") + "</h3><p class='muted'>" + rows.join("<br>") + "</p>" + mT("memorize.forecastTotalPre", "<p><b>Total load next 7 days: ") + f.total + mT("memorize.dueSuffix", " due") + mT("memorize.forecastNote", "</b> <span class='muted'>(new, unintroduced cards are not counted; overdue counts under Today)</span></p>") + "</div>";
}
function limitsHtml() {
  var ui = NTApp.S.ui || {};
  var kidsNote = (NTApp.isKidsMinorBand && NTApp.isKidsMinorBand()) ? "<p class='muted'>" + mT("memorize.kidsLimitPre", "Kids mode: new cards are limited to short verses (") + (NTApp.KIDS_MAX_VERSE_WORDS || 12) + mT("memorize.kidsLimitSuffix", " words or fewer).") + "</p>" : "";
  return "<div class='card'><h3>" + mT("memorize.dailyLimitsTitle", "Daily limits &amp; comeback") + "</h3>" + kidsNote + "<p class='muted'><label for='newLimitIn'>" + mT("memorize.newCardsPerDay", "New cards per day:") + "</label> <input id='newLimitIn' inputmode='numeric' type='number' min='0' value='" + (ui.newLimit === undefined ? 10 : ui.newLimit) + "' style='width:70px'>" + mT("memorize.noLimitNote", " (0 = no limit). ") +
    "<label for='reviewLimitIn'>" + mT("memorize.reviewsPerDay", "Reviews per day:") + "</label> <input id='reviewLimitIn' inputmode='numeric' type='number' min='0' value='" + (ui.reviewLimit === undefined ? 50 : ui.reviewLimit) + "' style='width:70px'>" + mT("memorize.noLimitNote", " (0 = no limit). ") + "<label for='weeklyGoalIn'>" + mT("memorize.weeklyGoalLabel", "Weekly goal (active days):") + "</label> <input id='weeklyGoalIn' inputmode='numeric' type='number' min='1' max='7' value='" + (ui.weeklyGoal || 5) + "' style='width:50px'>.</p>" +
    "<p><label><input type='checkbox' id='comebackIn'" + (ui.comeback ? " checked" : "") + "> " + mT("memorize.comebackMode", "Comeback mode") + "</label> " + "<label for='comebackCapIn'>" + mT("memorize.comebackCapLabel", "Cap today's session at") + "</label> <input id='comebackCapIn' inputmode='numeric' type='number' min='1' value='" + (ui.comebackCap || 15) + "' style='width:70px'>" + mT("memorize.comebackCapNote", " cards (after a 7+ day gap: easiest/new first, the rest spread over the following days, nothing is deleted). ") +
    "<button type='button' class='btn' id='limitsSave'>" + mT("memorize.saveLimits", "Save limits") + "</button> <span class='muted' id='limitsSaved' role='status'></span></p></div>";
}
function clampGoal(v, lo, hi, def) { var n = parseInt(v, 10); return isNaN(n) ? def : Math.max(lo, Math.min(hi, n)); }
function wireLimits(el) {
  el.querySelector("#limitsSave").addEventListener("click", function () {
    NTApp.S.ui = NTApp.S.ui || {};
    NTApp.S.ui.newLimit = clampGoal(el.querySelector("#newLimitIn").value, 0, 500, 10);
    NTApp.S.ui.reviewLimit = clampGoal(el.querySelector("#reviewLimitIn").value, 0, 5000, 50);
    NTApp.S.ui.weeklyGoal = clampGoal(el.querySelector("#weeklyGoalIn").value, 1, 7, 5);
    NTApp.S.ui.comeback = el.querySelector("#comebackIn").checked;
    NTApp.S.ui.comebackCap = clampGoal(el.querySelector("#comebackCapIn").value, 1, 500, 15);
    NTApp.persist();
    NTApp.state._restoreScroll = true;
    NTApp.renderMemorize();
    var saved = el.querySelector("#limitsSaved");
    if (saved) saved.textContent = mT("memorize.saved", "Saved.");
    var saveBtn = el.querySelector("#limitsSave");
    if (saveBtn) saveBtn.focus();
  });
}
function isNewCard(r) { return (NTApp.cardFor(r).rep || 0) === 0; }
function mzMarkIntroduced(ref) { var known = NTApp.todayNewRefs().slice(); if (known.indexOf(ref) < 0) known.push(ref); NTApp.S.todayNew = { date: NTApp.todayKey(), refs: known }; }
function capNewCards(list) {
  var lim = (NTApp.S.ui || {}).newLimit;
  if (lim === undefined) lim = 10;
  var knownAll = NTApp.todayNewRefs().slice(); mzKidsSkipped = 0;
  if (lim === 0) return list.filter(function (r) { var drop = isNewCard(r) && knownAll.indexOf(r) < 0 && !!mzKidsBlock(r); if (drop) mzKidsSkipped++; return !drop; });
  var out = [], allowance = lim, known = knownAll;
  list.forEach(function (r) {
    if (!isNewCard(r)) { out.push(r); return; }
    if (known.indexOf(r) >= 0) { out.push(r); return; }
    if (mzKidsBlock(r)) { mzKidsSkipped++; return; }
    if (allowance > 0) { allowance--; out.push(r); }
  });
  return out;
} function mzKidsSkippedText() { return mzKidsSkipped > 0 ? mzKidsSkipped + mT("memorize.kidsSkippedSuffix", " verses are too long for Kids mode (12 words or fewer) and were skipped.") : ""; }
function sessionDue(refs) {
  if (NTApp.atReviewLimit()) return [];
  var ui = NTApp.S.ui || {}, cap = ui.comebackCap || 15;
  if (mzComebackOn() && ui.comebackPushedDay !== NTApp.todayKey()) {
    dueCards(refs).sort(mzEasiest).slice(cap).forEach(function (r, i) { var t = new Date(Date.now() + 86400000 * (1 + Math.floor(i / cap))); t.setHours(12, 0, 0, 0); NTApp.cardFor(r).due = t.getTime(); });
    ui.comebackPushedDay = NTApp.todayKey(); NTApp.persist();
  }
  var list = dueCards(refs);
  if (mzComebackOn()) list = list.sort(mzEasiest).slice(0, cap);
  return capNewCards(list);
}
function mzComebackDoneToday(refs, ui) { return mzComebackOn() && ui.comebackPushedDay === NTApp.todayKey() && NTApp.todayReviewCount() > 0 && !dueCards(refs).length; }
function mzNewLimitDone(refs) { return NTApp.atNewLimit() && dueCards(refs).every(isNewCard); }
function doneTodayText(refs) {
  var ui = NTApp.S.ui || {};
  if (mzComebackDoneToday(refs, ui)) return mT("memorize.doneComebackCapPre", "Done for today - comeback cap reached (") + (ui.comebackCap || 15) + mT("memorize.doneComebackCapSuffix", " cards). The remaining backlog was spread over the next day(s), not deleted - see the 7-day forecast below.");
  if (!dueCards(refs).length) return "";
  if (NTApp.atReviewLimit()) return mT("memorize.doneReviewLimitPre", "Done for today - you have reached today's review limit (") + ((NTApp.S.ui || {}).reviewLimit || 50) + mT("memorize.doneReviewLimitSuffix", "). More cards remain due; they will wait until tomorrow.");
  if (mzNewLimitDone(refs)) return mT("memorize.doneNewLimitPre", "Done for today - you have reached today's new-card limit (") + ((NTApp.S.ui || {}).newLimit || 10) + mT("memorize.doneNewLimitSuffix", "). No review cards are due; new cards wait until tomorrow.");
  if (mzComebackOn()) return mT("memorize.doneComebackSpread", "Done for today - comeback cap reached. The remaining cards were spread over the next day(s), not deleted.");
  return "";
}
function flashCardHtml() {
  return "<div class='card flash'><div class='ref' id='fcRef'>" + mT("memorize.card", "Card") + "</div>" + "<div class='txt' id='fcTxt'>" + mT("memorize.pressStart", "Press start.") + "</div><div id='fcBtns'></div>" + "<p class='row' style='flex-wrap:nowrap'><label for='fcTagFilter' style='flex:none;white-space:nowrap'>" + mT("memorize.sessionTag", "Session tag ") + "</label><select id='fcTagFilter' aria-label='" + mT("memorize.sessionTagAria", "Filter session by tag") + "' style='min-width:0;flex:1 1 auto'><option value=''>" + mT("memorize.allTags", "All tags") + "</option></select></p>" + "<p class='row'><span class='row' style='flex-wrap:nowrap;min-width:0;max-width:100%'><label for='fcDeckFilter' style='flex:none;white-space:nowrap'>" + mT("memorize.deck", "Deck ") + "</label><select id='fcDeckFilter' aria-label='" + mT("memorize.deckAria", "Filter session by deck") + "' style='min-height:44px;min-width:0;flex:1 1 auto'><option value=''>" + mT("memorize.allDecks", "All decks") + "</option></select></span> <label for='fcDeckIn'>" + mT("memorize.newDeckName", "New deck name") + "</label> <input type='text' id='fcDeckIn' placeholder='" + mT("memorize.newDeckName", "New deck name") + "' maxlength='80' style='min-height:44px'> <button type='button' class='btn' id='fcDeckAdd' style='min-height:44px'>" + mT("memorize.newDeck", "New deck") + "</button> <button type='button' class='btn' id='fcDeckDel' style='min-height:44px'>" + mT("memorize.deleteSelectedDeck", "Delete selected deck") + "</button> <span id='fcDeckHint' aria-live='polite'></span></p><span id='fcDeckMoveWrap'></span>" +
    "<p class='row'><label>" + mT("memorize.cardType", "Card type ") + "<select id='fcMode' aria-label='" + mT("memorize.cardType", "Card type") + "'><option value='forward'>" + mT("memorize.modeForward", "Forward (reference to verse)") + "</option><option value='reverse'>" + mT("memorize.modeReverse", "Reverse (verse to reference)") + "</option><option value='cloze'>" + mT("memorize.modeCloze", "Cloze (blanked verse)") + "</option></select></label> <button type='button' class='btn tonal' id='fcMnemBtn'>" + mT("memorize.editHook", "Edit hook") + "</button> <label>" + mT("memorize.imageCue", "Image cue") + " <input type='text' id='fcImgCue' maxlength='500' style='min-height:44px'></label> <button type='button' class='btn tonal' id='fcHintBtn'>" + mT("memorize.clozeHint", "Cloze hint") + "</button> <button type='button' class='btn tonal' id='fcTagBtn'>" + mT("memorize.tag", "Tag") + "</button> <span id='fcTagEdit' hidden><input type='text' id='fcTagIn' aria-label='" + mT("memorize.cardTagsAria", "Card tags, comma separated") + "' placeholder='" + mT("memorize.tagPlaceholder", "e.g. Sermon, Kids") + "' maxlength='120'> <button type='button' class='btn' id='fcTagSave'>" + mT("memorize.saveTag", "Save tag") + "</button></span> <span id='fcTagCur' class='muted'></span></p>" + "<p class='muted' id='fcKidsSkipped' aria-live='polite'>" + NTApp.esc(mzKidsSkippedText()) + "</p><p class='muted' id='fcMeta' aria-live='polite'></p></div>";
}
function typeTestHtml() {
  var opts = NTApp.KEY_VERSES.map(function (r) { return "<option>" + NTApp.esc(r) + "</option>"; }).join("");
  return "<div class='card'><h3>" + mT("memorize.typeTestTitle", "Test yourself: type the verse") + "</h3>" + mT("memorize.typeTestBody", "<p class='muted'>Type it from memory. We score distinct-word overlap (order-free, on purpose for honesty about what it measures). Scoring 80%+ counts as a Good flashcard grade, once per day per verse.</p>") +
    "<p><select id='typeSel' aria-label='" + mT("memorize.chooseVerseAria", "Choose a verse") + "'>" + opts + "</select></p>" + "<textarea id='typeBox' rows='4' style='width:100%' aria-label='" + mT("memorize.typeVerseAria", "Type the verse from memory") + "' placeholder='" + mT("memorize.typeVersePlaceholder", "Type the verse here...") + "'></textarea>" +
    "<p class='row'><button type='button' class='btn' id='typeCheck'>" + mT("memorize.checkMyWords", "Check my words") + "</button>" + "<button type='button' class='btn' id='typeShow'>" + mT("memorize.showAnswer", "Show answer") + "</button></p>" +
    "<div id='typeOut' class='muted' aria-live='polite'></div></div>";
}
function hooksHtml() {
  return "<div class='card'><h3>" + mT("memorize.hooksTitle", "Memory hooks that actually stick") + "</h3><ul>" + mT("memorize.hookGroups", "<li><b>5 groups:</b> 4 Gospels (Jesus) - 1 History (Acts) - 13 Paul - 8 General - 1 Prophecy. 4+1+13+8+1 = 27.</li>") +
    mT("memorize.hookPrepared", "<li><b>Each Person Comes Prepared:</b> Ephesians, Philippians, Colossians, Philemon (Paul in prison, in that order).</li>") + mT("memorize.hookJohnSigns", "<li><b>John's 7 signs:</b> water to wine (2), healing official's son (4), lame man (5), feeding 5,000 (6), walking on water (6), man born blind (9), Lazarus raised (11). Point: believe (20:31).</li>") +
    mT("memorize.hookJohnIAm", "<li><b>John's 7 'I am':</b> bread (6:35), light (8:12), door (10:9), good shepherd (10:11), resurrection and life (11:25), way/truth/life (14:6), true vine (15:1).</li>") + mT("memorize.hookMatthewSermons", "<li><b>Matthew's 5 sermons:</b> ch 5-7 kingdom ethics, ch 10 mission, ch 13 parables, ch 18 church life, ch 23-25 judgment. Count to 5.</li>") +
    mT("memorize.hookPaulJourney", "<li><b>Paul's journey in Acts:</b> called (9) - first trip (13-14) - Jerusalem Council (15) - second trip (16-18) - third trip (19-21) - arrested to Rome (22-28).</li></ul></div>");
}
function greekHtml() {
  var rows = NTApp.GREEK.map(function (g) { return "<tr><td>G" + NTApp.esc(g[0]) + "</td><td><b>" + NTApp.esc(g[1]) + "</b></td><td>" + NTApp.esc(g[2]) + "</td></tr>"; }).join("");
  return "<div class='card'><h3>" + mT("memorize.greekTitle", "Greek words worth knowing") + "</h3>" +
    mT("memorize.greekBody", "<p class='muted'>Strong's number - Greek word - plain meaning. You do not need Greek to trust a translation; these unlock repeated keywords.</p>") +
    "<div class='scrollx'><table><tr><th>" + mT("memorize.greekNum", "G#") + "</th><th>" + mT("memorize.word", "Word") + "</th><th>" + mT("memorize.means", "Means") + "</th></tr>" + rows + "</table></div></div>";
}
function journalHtml() {
  return "<div class='card' id='journalCard'><h3>" + mT("memorize.journalTitle", "Your journal (private, this browser only)") + "</h3><div id='journalMount'></div><div id='journalFieldsWrap'><textarea id='journal' rows='6' style='width:100%' aria-label='" + mT("memorize.journalAria", "Journal") + "' placeholder='" + mT("memorize.journalPlaceholder", "What struck you today? A question to bring back...") + "'>" +
    NTApp.esc(NTApp.S.notes) + "</textarea></div><p><button type='button' class='btn' id='journalSave'>" + mT("memorize.saveJournal", "Save journal") + "</button> " +
    "<button type='button' class='btn tonal' id='journalExport'>" + mT("memorize.downloadJournal", "Download dated journal (.md)") + "</button> <span class='muted' id='jsaved'></span></p>" +
    mT("memorize.journalDownloadBody", "<p class='muted'>The download groups your chapter notes by date under their chapters, newest first, ready to paste into any notes app.</p></div>");
}
NTApp.renderMemorize = function () {
  var el = document.getElementById("view-memorize"); var refs = NTApp.deckRefs();
  var st = deckStats(refs);
  var sy = window.scrollY;
  el.innerHTML = "<h2 tabindex='-1'>" + mT("memorize.title", "Memorize what matters most") + "</h2>" +
    "<p class='muted'>" + mT("memorize.deckPre", "Deck: <b>") + st.total + mT("memorize.versesMid", " verses</b> (") + NTApp.KEY_VERSES.length + mT("memorize.builtInMid", " built in + starred verses). ") +
    mT("memorize.dueNowPre", "Due now: <b>") + st.due + mT("memorize.masteredPre", "</b>. Mastered (3+ correct in a row): <b>") + st.mastered + "</b>. " +
    mT("memorize.sessionNote", "Spaced repetition: Again/Hard/Good/Easy grades, learning steps for new cards, fuzzed intervals anchored near midday. Saved in this browser only. ") + mzWeekText() + "</p>" +
    flashCardHtml() + mzClozeHtml() + mzStubbornHtml(refs) + forecastHtml(refs) + limitsHtml() + typeTestHtml() +
    "<div class='card'><h3>" + mT("memorize.quizTitle", "Quiz: books, groups, teachings, and people") + "</h3><p id='quizQ'></p><div class='pills' id='quizOpts'></div>" +
    "<p class='muted' id='quizMsg' aria-live='polite'>" + NTApp.esc(NTApp.state.quizMsg) + "</p></div>" +
    hooksHtml() + greekHtml() + journalHtml();
  wireFlashcards(el, refs);
  wireTypeTest(el);
  wireQuiz(el);
  wireJournal(el);
  wireLimits(el);
  mzWireCloze(el);
  mzWireStubborn(el);
  if (NTApp.state._restoreScroll) { window.scrollTo(0, sy); NTApp.state._restoreScroll = false; }
};
function weakestCard(refs) {
  return refs.filter(function (r) { return !mzIsSuspended(r); }).sort(function (a, b) { var ca = NTApp.cardFor(a), cb = NTApp.cardFor(b); if ((ca.rep || 0) !== (cb.rep || 0)) return (ca.rep || 0) - (cb.rep || 0); return (ca.due || 0) - (cb.due || 0); })[0] || null;
}
function nextDueText(refs) {
  var dues = refs.filter(function (r) { return !mzIsSuspended(r); }).map(function (r) { return NTApp.cardFor(r).due || 0; }).filter(function (d) { return d > Date.now(); });
  if (!dues.length) return "";
  var mins = Math.round((Math.min.apply(null, dues) - Date.now()) / 60000);
  return mins < 60 ? mT("memorize.nextCardDuePre", "Next card due in about ") + mins + " min." : mT("memorize.nextCardDuePre", "Next card due in about ") + Math.round(mins / 60) + " h.";
}
function mzPracticeOk(pr) { return pr && NTApp.state.cardMode !== "forward" && !NTApp.atReviewLimit() && !mzKidsNewBlock(pr) && !(!NTApp.cardFor(pr).rep && NTApp.atNewLimit() && NTApp.todayNewRefs().indexOf(pr) < 0); }
function wireFlashcards(el, refs) {
  var refEl = el.querySelector("#fcRef");
  var txtEl = el.querySelector("#fcTxt");
  var btnsEl = el.querySelector("#fcBtns");
  var metaEl = el.querySelector("#fcMeta"); refs = refs.filter(mzDeckOk); var mzBookTried = {};
  function currentRef() {
    var rq = NTApp.state._relearn || [];
    while (rq.length && mzIsSuspended(rq[0])) rq.shift();
    if (rq.length && !NTApp.atReviewLimit()) return rq[0];
    var pr = mzPracticeRef(refs);
    if (mzPracticeOk(pr)) return pr;
    var due = sessionDue(refs).filter(mzTagOk); if (due.length) return due[0];
    if (NTApp.state.reviewAnyway && !NTApp.atReviewLimit()) return capNewCards([weakestCard(refs.filter(mzTagOk))].filter(Boolean))[0] || null;
    return null;
  }
  function show() {
    var ref = currentRef(); var mzLb3 = ref ? mzBookToLoad(ref) : ""; if (mzLb3 && !mzBookTried[mzLb3]) { mzBookTried[mzLb3] = true; NTApp.loadBookData(mzLb3).then(show, show); return; } var skEl = el.querySelector("#fcKidsSkipped"); if (skEl) skEl.textContent = mzKidsSkippedText();
    var hb = el.querySelector("#fcHintBtn"); if (hb) { hb.disabled = NTApp.state.cardMode !== "cloze"; hb.setAttribute("aria-pressed", String(!!NTApp.state.clozeHint)); }
    if (mzShowEmpty(ref)) return;
    mzShowCard(ref);
    function mzShowEmpty(ref) { var mw0 = el.querySelector("#fcDeckMoveWrap"); if (mw0) mw0.innerHTML = "";
      if (!refs.length) { var mzAct0 = "<p class='row'><button type='button' class='btn' style='min-height:44px;min-width:44px' data-open='JHN|1'>" + mT("memorize.openPassageInRead", "Open a passage in Read") + "</button></p>"; if (typeof NTApp.emptyStateHtml === "function") { txtEl.innerHTML = NTApp.emptyStateHtml("due", { why: mT("memorize.noCardsYet", "No cards yet. Star a verse while reading."), actionHtml: mzAct0 }); if (NTApp.wireOpenChips) NTApp.wireOpenChips(el); } else { txtEl.innerHTML = "<p class='muted'>" + mT("memorize.noCardsYet", "No cards yet. Star a verse while reading.") + "</p>" + mzAct0; if (NTApp.wireOpenChips) NTApp.wireOpenChips(el); } btnsEl.innerHTML = ""; return true; }
      if (!ref) {
        var doneTxt = doneTodayText(refs);
        if (doneTxt) { refEl.textContent = mT("memorize.doneForToday", "Done for today"); txtEl.textContent = doneTxt; metaEl.textContent = ""; btnsEl.innerHTML = ""; return true; }
        var mzHas = typeof NTApp.emptyStateHtml === "function", mzAct1 = "<button type='button' class='btn' id='fcAnyway'>" + mT("memorize.reviewWeakestAnyway", "Review weakest anyway") + "</button>"; refEl.textContent = mT("memorize.allCaughtUp", "All caught up"); txtEl.innerHTML = mzHas ? NTApp.emptyStateHtml("due", { why: mT("memorize.nothingDue", "Nothing is due right now. ") + nextDueText(refs), actionHtml: mzAct1 }) : '<div style="max-width:130px;margin:0 auto">' + NTApp.illo("dove") + "</div><div style='margin-top:8px'>" + mT("memorize.nothingDue", "Nothing is due right now. ") + NTApp.esc(nextDueText(refs)) + "</div>";
        metaEl.textContent = mT("memorize.allCaughtUpMeta", "Come back when the next card is due, or review the weakest cards anyway."); btnsEl.innerHTML = mzHas ? "" : mzAct1;
        var mzAnyway = el.querySelector("#fcAnyway"); if (mzAnyway) mzAnyway.addEventListener("click", function () { NTApp.state.reviewAnyway = true; NTApp.state.cardShown = false; show(); });
        return true;
      }
      return false;
    }
    function mzShowCard(ref) {
      refEl.textContent = mzRefLabel(ref); var tcEl = el.querySelector("#fcTagCur"); if (tcEl) tcEl.textContent = mzCardTags(ref).length ? "Tag: " + mzCardTags(ref).join(", ") : ""; txtEl.textContent = mzPromptText(ref); metaEl.textContent = mzMetaFor(ref); mzWireDeckMove(el.querySelector("#fcDeckMoveWrap"), ref);
      if (NTApp.state.cardShown) {
        btnsEl.innerHTML = "<button type='button' class='btn tonal' id='fcListen' aria-pressed='false'>" + mT("action.listen", "Listen") + "</button> " + mzGradeButtonsHtml(ref);
        btnsEl.querySelectorAll("[data-g]").forEach(function (b) { b.addEventListener("click", function () {
          mzStopListen(null);
          if (!NTApp.gradeCard(ref, +b.dataset.g)) { NTApp.toast(mzKidsNewBlock(ref) || mT("memorize.dailyLimitToast", "Daily limit reached — today's session is done. Raise it in Daily limits below.")); return; }
          NTApp.state.cardShown = false; NTApp.state._restoreScroll = true; NTApp.renderMemorize(); var nb = el.querySelector("#fcBtns [data-g], #fcBtns button"); if (nb) nb.focus();
        }); });
        mzWireListen("#fcListen");
      } else {
        btnsEl.innerHTML = "<button type='button' class='btn tonal' id='fcCue' aria-pressed='false'>" + mT("memorize.hearFirstWords", "Hear first words") + "</button> <button type='button' class='btn primary' id='fcReveal'>" + mT("memorize.revealVerse", "Reveal verse") + "</button> <span class='row' style='flex-wrap:nowrap'><label for='fcAutoAdv' style='flex:none;white-space:nowrap'>" + mT("memorize.autoAdvancePause", "Auto-advance pause") + "</label><select id='fcAutoAdv' style='min-height:44px;min-width:0;flex:1 1 auto'>" + mzAutoAdvOptionsHtml() + "</select></span>";
        btnsEl.querySelector("#fcReveal").addEventListener("click", function () { mzStopListen(""); NTApp.state.cardShown = true; show(); var gb = btnsEl.querySelector("[data-g]"); if (gb) gb.focus(); }); mzWireListen("#fcCue", true); var aa = btnsEl.querySelector("#fcAutoAdv"); if (aa) aa.addEventListener("change", function () { NTApp.S.ui.mzAutoAdvancePause = +aa.value; NTApp.persist(); if (!mzAutoPauseSec()) mzAutoCancel(); });
      }
      function mzStopListen(empty) { mzAutoCancel(); if (mzListenRef) { mzListenSeq++; mzListenRef = empty; if (window.speechSynthesis) window.speechSynthesis.cancel(); } }
      function mzWireListen(id, cue) { var b = btnsEl.querySelector(id); if (b) { if (mzListenRef === ref) { b.setAttribute("aria-pressed", "true"); b.textContent = mT("action.stop", "Stop"); } b.addEventListener("click", function () { mzListenToggle(b, ref, cue); }); } }
    }
  }
  show();
  mzWireCardTools(el, currentRef, show, refs);
  if (NTApp.updateBadges) NTApp.updateBadges();
}
function mzTypeBlocked(ref, card, pct) { if (pct >= 80 && mzIsSuspended(ref)) return mT("memorize.typeBlockedSuspended", "That verse is suspended in Stubborn verses, so it was not graded."); if (pct >= 80 && NTApp.atReviewLimit()) return mT("memorize.typeBlockedReview", "Done for today - you have reached today's review limit, so it was not graded."); if (pct >= 80 && !card.rep && NTApp.atNewLimit() && NTApp.todayNewRefs().indexOf(ref) < 0) return mT("memorize.typeBlockedNew", "Done for today - you have reached today's new-card limit, so it was not graded."); var kb = (pct >= 80 && !card.rep) ? mzKidsNewBlock(ref) : ""; if (kb) return kb + mT("memorize.notGradedSuffix", " It was not graded."); return ""; }
function mzTypeVerdict(ref, card, pct, today) { var blocked = mzTypeBlocked(ref, card, pct); if (blocked) return blocked; if (pct >= 80 && card._typedDay !== today) { card._typedDay = today; NTApp.gradeCard(ref, 1); return mT("memorize.verdictStrong", "Strong - counted as a Good flashcard grade (once per day per verse)."); } if (pct >= 80) return mT("memorize.verdictStrongAgain", "Strong again - already counted today, so no extra grade (anti-farming)."); if (pct >= 50) return mT("memorize.verdictGoodStart", "Good start. Reveal it below, read once aloud, retry tomorrow."); return mT("memorize.verdictReveal", "Reveal it, say it out loud three times, then retry."); }
function wireTypeTest(el) {
  var out = el.querySelector("#typeOut");
  function mzTypeAnswer(cb) { var mzLb4 = mzBookToLoad(el.querySelector("#typeSel").value); if (mzLb4) NTApp.loadBookData(mzLb4).then(cb, cb); else cb(); }
  el.querySelector("#typeCheck").addEventListener("click", function () { mzTypeAnswer(function () {
    var ref = el.querySelector("#typeSel").value, p = NTApp.parseRef(ref), ans = p ? NTApp.verseText(p.book, p.ch, p.v) : "";
    var got = NTApp.normWords(el.querySelector("#typeBox").value), wantUnique = Array.from(new Set(NTApp.normWords(ans)));
    if (!got.length) { out.textContent = mT("memorize.typeSomethingFirst", "Type something first."); return; }
    var hit = wantUnique.filter(function (w) { return got.indexOf(w) >= 0; }).length, pct = Math.round(hit / Math.max(1, wantUnique.length) * 100); NTApp.recordActivity();
    var msg = mT("memorize.recalledPre", "You recalled about ") + pct + mT("memorize.recalledMid", "% of the distinct words (") + hit + mT("memorize.recalledOf", " of ") + wantUnique.length + mT("memorize.recalledSuffix", "). ") + mzTypeVerdict(ref, NTApp.cardFor(ref), pct, new Date().toISOString().slice(0, 10));
    out.textContent = msg; }); });
  el.querySelector("#typeShow").addEventListener("click", function () { mzTypeAnswer(function () { var ref = el.querySelector("#typeSel").value, p = NTApp.parseRef(ref); out.innerHTML = "<b>" + NTApp.esc(ref) + ":</b> " + NTApp.esc(p ? NTApp.verseText(p.book, p.ch, p.v) : ""); }); });
}
function makeQuiz() {
  var kinds = ["order", "group", "count", "teach", "char"];
  var kind = kinds[NTApp.state.quiz % kinds.length];
  if (kind === "order") return orderQuiz();
  if (kind === "group") return groupQuiz();
  if (kind === "teach") return teachQuiz();
  if (kind === "char") return charQuiz();
  return countQuiz();
}
function teachQuiz() {
  var pool = NTApp.TEACHINGS.filter(function (t) { return t[3] >= 7; });
  var pick = pool[Math.floor(Math.random() * pool.length)];
  var wrong = NTApp.sample(NTApp.TEACHINGS.filter(function (t) { return t[0] !== pick[0]; }), 2).map(function (t) { return t[0]; });
  return { prompt: mT("memorize.quizTeachingPre", "Which teaching of Jesus is this? - ") + pick[2], answer: pick[0], opts: shuffle3([pick[0]].concat(wrong)) };
}
function charQuiz() {
  var pool = NTApp.CHARACTERS.filter(function (c) { return c.r >= 5; });
  var pick = pool[Math.floor(Math.random() * pool.length)];
  var wrong = NTApp.sample(NTApp.CHARACTERS.filter(function (c) { return c.n !== pick.n; }), 2).map(function (c) { return c.n; });
  return { prompt: mT("memorize.quizWhoAmIPre", "Who am I? ") + pick.w, answer: pick.n, opts: shuffle3([pick.n].concat(wrong)) };
}
function orderQuiz() {
  var i = 1 + Math.floor(Math.random() * (NTApp.BOOKS.length - 1));
  var answer = NTApp.BOOKS[i].name;
  var wrong = NTApp.sample(NTApp.BOOKS.filter(function (b) { return b.name !== answer; }), 2)
    .map(function (b) { return b.name; });
  return { prompt: mT("memorize.quizNextBookPre", "What book comes right after ") + NTApp.BOOKS[i - 1].name + mT("memorize.quizNextBookSuffix", "?"), answer: answer, opts: shuffle3([answer].concat(wrong)) };
}
function groupQuiz() {
  var b = NTApp.BOOKS[Math.floor(Math.random() * NTApp.BOOKS.length)];
  var wrong = NTApp.sample(NTApp.GROUPS.filter(function (g) { return g !== b.group; }), 2);
  return { prompt: mT("memorize.quizGroupPre", "Which group is ") + b.name + mT("memorize.quizGroupSuffix", " in?"), answer: b.group, opts: shuffle3([b.group].concat(wrong)) };
}
function countQuiz() {
  var b = NTApp.BOOKS[Math.floor(Math.random() * NTApp.BOOKS.length)];
  var n = NTApp.chapterCount(b.id);
  var pool = Array.from(new Set([n + 1, n + 2, Math.max(1, n - 1), n + 3])).filter(function (x) { return x !== n; });
  var wrong = NTApp.sample(pool, 2).map(String);
  return { prompt: mT("memorize.quizChaptersPre", "How many chapters does ") + b.name + mT("memorize.quizChaptersSuffix", " have?"), answer: String(n), opts: shuffle3([String(n)].concat(wrong)) };
}
function shuffle3(a) { return NTApp.sample(a, a.length); }
function wireQuiz(el) {
  if (!NTApp.state.pendingQuiz) NTApp.state.pendingQuiz = makeQuiz();
  var q = NTApp.state.pendingQuiz;
  el.querySelector("#quizQ").textContent = q.prompt;
  var optsEl = el.querySelector("#quizOpts");
  optsEl.innerHTML = q.opts.map(function (o) { return "<button type='button' class='pill'>" + NTApp.esc(o) + "</button>"; }).join("");
  optsEl.querySelectorAll("button").forEach(function (b) {
    b.addEventListener("click", function () {
      NTApp.recordActivity();
      if (b.textContent === q.answer) {
        NTApp.state.quiz += 1;
        NTApp.state.pendingQuiz = null;
        NTApp.state.quizMsg = "Correct: " + q.answer + ". Next one.";
      } else {
        NTApp.state.quizMsg = mT("memorize.quizNotQuitePre", "Not quite - answer was ") + q.answer + mT("memorize.quizNotQuiteSuffix", ". Same question again until correct.");
      }
      NTApp.state._restoreScroll = true;
      NTApp.renderMemorize();
    });
  });
}
function journalMarkdown() {
  var lines = ["# NT Atlas journal", ""];
  if (NTApp.S.notes) lines.push("## General journal", "", NTApp.S.notes, "");
  var all = NTApp.S.chNotes || {};
  var entries = [];
  Object.keys(all).forEach(function (key) {
    (all[key] || []).forEach(function (n) { entries.push({ key: key, t: n.t, x: n.x }); });
  });
  entries.sort(function (a, b) { return b.t - a.t; });
  if (entries.length) {
    lines.push("## Chapter notes (newest first)", "");
    entries.forEach(function (e) {
      var p = e.key.split("|");
      var book = NTApp.bookById(p[0]);
      var ref = book ? book.name + " " + p[1] : e.key;
      var when = new Date(e.t).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
      lines.push("### " + ref + " - " + when, "", e.x, "");
    });
  }
  if (lines.length <= 2) lines.push(mT("memorize.journalEmptyLine", "_Nothing recorded yet. Star verses, write chapter notes in the reader, or scribble in the journal above._"));
  return lines.join("\n");
}
function journalCommitOrLegacy(el) {
  var r = typeof NTApp.journalCommitComposer === "function" ? NTApp.journalCommitComposer(el) : null;
  if (r) return r;
  var t = el.querySelector("#journal"); NTApp.S.notes = t ? t.value : NTApp.S.notes || ""; return { ok: true, msg: "" };
}
function wireJournal(el) {
  if (typeof NTApp.wireJournalTemplates === "function") NTApp.wireJournalTemplates(el);
  else if (!el.dataset.jtLoading) { el.dataset.jtLoading = "1"; var s = document.createElement("script"); s.src = "assets/journal-templates.js"; s.onload = function () { if (NTApp.wireJournalTemplates) NTApp.wireJournalTemplates(el); }; s.onerror = function () { delete el.dataset.jtLoading; var m = el.querySelector("#jsaved"); if (m) m.textContent = mT("memorize.journalTemplatesUnavailable", "Journal templates unavailable - free write still works."); }; document.body.appendChild(s); }
  el.querySelector("#journalExport").addEventListener("click", function () {
    journalCommitOrLegacy(el); NTApp.persist();
    var blob = new Blob([journalMarkdown()], { type: "text/markdown" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "nt-atlas-journal.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    NTApp.toast(mT("memorize.journalDownloaded", "Dated journal downloaded"));
  });
  el.querySelector("#journalSave").addEventListener("click", function () {
    var r = journalCommitOrLegacy(el);
    NTApp.persist(); NTApp.recordActivity();
    if (NTApp.journalRenderList) NTApp.journalRenderList(el);
    el.querySelector("#jsaved").textContent = r.ok ? (NTApp.storeOK ? mT("memorize.savedInBrowser", "Saved in this browser.") : mT("memorize.savingFailedWarning", "Saving failed - see the warning at the top.")) : r.msg;
    NTApp.toast(r.ok ? (NTApp.storeOK ? mT("memorize.journalSaved", "Journal saved") : mT("memorize.journalSaveFailed", "Save failed")) : mT("memorize.journalNotSaved", "Journal not saved"));
  });
}
NTApp.mzClearListen = function () { mzAutoCancel(); if (mzListenRef) { mzListenSeq++; mzListenRef = null; try { window.speechSynthesis.cancel(); } catch (e) { /* no synth */ } } }; NTApp.mzAutoAdvancePauseSec = mzAutoPauseSec; NTApp.mzAutoAdvanceCancel = mzAutoCancel; NTApp.mzAutoAdvanceArm = mzAutoArm;