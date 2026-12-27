"use strict";
/* Read view: book/chapter pickers, chapter text (keyboard-operable verses), read-aloud, mark-read, outline, about + scholars, starred verses. */
window.NTApp = window.NTApp || {};
var speakSeq = 0;
var LS = { playing: false, paused: false, list: [], idx: 0, timer: null, endAtChapter: false };
function stopSpeech() { haltListen(true); syncTransportUI(); }
function chapterControls(book, chs) {
  var h = "<p><label class='muted' for='bookSel'>Book</label> <select id='bookSel'>";
  NTApp.BOOKS.forEach(function (b) { h += "<option value='" + b.id + "'" + (b.id === NTApp.state.book ? " selected" : "") + ">" + NTApp.esc(b.name) + " (" + NTApp.chapterCount(b.id) + " ch)</option>"; });
  h += "</select> <span class='muted bookmeta'>" + NTApp.esc(book.group) + " - " + NTApp.esc(book.author) + " - " + NTApp.esc(book.date) + "</span></p><div class='pills' id='chPills'>";
  for (var i = 1; i <= chs; i++) { var isRead = NTApp.isRead(NTApp.state.book, i); var lbl = "Chapter " + i + (isRead ? ", read" : ", not marked read") + (i === NTApp.state.ch ? ", current chapter" : ""); h += "<button type='button' class='pill" + (isRead ? " read" : "") + "' data-ch='" + i + "' aria-pressed='" + (i === NTApp.state.ch) + "' aria-label='" + NTApp.esc(lbl) + "' title='" + (isRead ? "Read" : "Not marked read") + "'>" + i + "</button>"; }
  return h + "</div>";
}
function navRow() {
  var read = NTApp.isRead(NTApp.state.book, NTApp.state.ch);
  return "<div class='row no-print'>" +
    "<button type='button' class='btn' id='prevCh'>" + NTApp.icon("arrowL") + "Previous</button>" +
    "<button type='button' class='btn' id='nextCh'>Next" + NTApp.icon("arrowR") + "</button>" +
    "<button type='button' class='btn tonal' id='speakBtn' aria-pressed='false'>" + NTApp.icon("volume") + "Listen</button>" +
    "<button type='button' class='btn' id='copyChBtn'>" + NTApp.icon("copy") + "Copy chapter</button>" +
    "<button type='button' class='btn" + (read ? " primary" : "") + "' id='markReadBtn' aria-pressed='" + read + "' aria-label='" + (read ? "Remove read mark" : "Mark chapter as read") + "'>" +
    NTApp.icon("check") + (read ? "Marked read" : "Mark read") + "</button>" +
    "<button type='button' class='btn' id='linkBtn'>" + NTApp.icon("link") + "Copy link</button>" +
    "<button type='button' class='btn' id='printBtn'>" + NTApp.icon("print") + "Print</button>" +
    "<span class='row' style='flex-wrap:nowrap'><label class='muted' for='voiceSelR1'>Voice</label><select id='voiceSelR1' class='voiceSelR' aria-label='Read-aloud voice'><option value=''>Default voice</option></select>" +
    "<label class='muted' for='rateSelR1'>Speed</label><select id='rateSelR1' class='rateSelR' aria-label='Read-aloud speed'>" +
    "<option value='0.8'>0.8x</option><option value='0.95'>0.95x</option><option value='1.1'>1.1x</option><option value='1.25'>1.25x</option><option value='1.4'>1.4x</option></select></span>" +
    "<span class='row' style='flex-wrap:nowrap'><label class='muted' for='fontSelR1'>Font</label><select id='fontSelR1' class='fontSelR' aria-label='Reading font'>" +
    "<option value='serif'>Serif</option><option value='sans'>Sans</option><option value='easy'>Easy read</option></select>" +
    "<label class='muted' for='sizeSelR1'>Size</label><select id='sizeSelR1' class='sizeSelR' aria-label='Text size'>" +
    "<option value='s'>Small</option><option value='m'>Medium</option><option value='l'>Large</option></select></span></div>" +
    "<p class='row no-print'><button type='button' class='btn' id='prevVerseBtn' disabled>Prev verse</button><button type='button' class='btn' id='nextVerseBtn' disabled>Next verse</button><button type='button' class='btn' id='stopSpeakBtn' disabled>Stop</button><label class='muted' for='sleepSelR'>Sleep timer</label><select id='sleepSelR' aria-label='Sleep timer'>" + sleepOptionsHtml() + "</select><label class='muted'><input type='checkbox' id='autoNextChk'" + ((NTApp.S.ui || {}).autoNext ? " checked" : "") + "> Next chapter automatically</label></p>" +
    "<p class='muted'>About " + NTApp.readingMinutes(NTApp.state.book, NTApp.state.ch) + " min to read. Tap a verse to star it (adds it to flashcards); arrow keys move between verses. Green dots mean chapters you marked read. Use Listen from here on a section heading to start listening mid-chapter; the sleep timer and auto-next options sit with the Listen controls.</p>";
}
function bottomBarHtml() {
  return "<div class='reader-bottombar no-print'>" +
    "<button type='button' class='btn' data-act='prev'>" + NTApp.icon("arrowL") + "Prev</button>" +
    "<button type='button' class='btn tonal' data-act='listen' id='listenBarBtn' aria-pressed='false'>" + NTApp.icon("volume") + "Listen</button>" +
    "<button type='button' class='btn' data-act='next'>Next" + NTApp.icon("arrowR") + "</button>" +
    "<button type='button' class='btn" + (NTApp.isRead(NTApp.state.book, NTApp.state.ch) ? " primary" : "") + "' data-act='mark' aria-pressed='" + NTApp.isRead(NTApp.state.book, NTApp.state.ch) + "' aria-label='" + (NTApp.isRead(NTApp.state.book, NTApp.state.ch) ? "Remove read mark" : "Mark chapter as read") + "'>" + NTApp.icon("check") + (NTApp.isRead(NTApp.state.book, NTApp.state.ch) ? "Read" : "Mark") + "</button></div>";
}
function verseSpan(v, text, isFirst) {
  var ref = NTApp.refText(NTApp.state.book, NTApp.state.ch, v), starred = NTApp.isFav(NTApp.state.book, NTApp.state.ch, v);
  return "<span class='v" + (starred ? " starred" : "") + "' data-v='" + v + "' tabindex='" + (isFirst ? "0" : "-1") + "' aria-label='" + NTApp.esc(ref + (starred ? ", starred" : "")) + "' title='" + NTApp.esc(ref) + "'>" + "<span class='vnum'>" + v + "</span>" + (NTApp.termWrapHtml ? NTApp.termWrapHtml(text) : NTApp.esc(text)) + (NTApp.xrefsHtml ? NTApp.xrefsHtml(NTApp.state.book, NTApp.state.ch, v) : "") + " </span>";
}
function sectionHeadHtml(sec) {
  var range = sec.start === sec.end ? "v. " + sec.start : "vv. " + sec.start + "-" + sec.end;
  return "</p><h4 class='sec-head' id='sec-" + NTApp.state.book + "-" + NTApp.state.ch + "-" + sec.start + "'>" + NTApp.esc(sec.title) + " <span class='sec-meta'>" + range + " - about " + sec.minutes + " min</span> <button type='button' class='chip no-print' data-listen-from='" + sec.start + "' aria-label='Listen from verse " + sec.start + "'>Listen from here</button></h4><p class='para'>";
}
function chapterTextCard() {
  var vs = NTApp.verses(NTApp.state.book, NTApp.state.ch); if (NTApp.resetTermSeen) NTApp.resetTermSeen();
  var vnums = Object.keys(vs).map(Number).sort(function (a, b) { return a - b; }), secByStart = {};
  NTApp.sections(NTApp.state.book, NTApp.state.ch).forEach(function (s) { secByStart[s.start] = s; });
  var paraStarts = new Set(NTApp.paras(NTApp.state.book, NTApp.state.ch)), h = "<div class='bare-text'><div class='chapter-text' id='chapterText'><p class='para'>";
  vnums.forEach(function (v, i) { if (i > 0 && secByStart[v]) h += sectionHeadHtml(secByStart[v]); else if (i > 0 && paraStarts.has(v)) h += "</p><p class='para'>"; h += verseSpan(v, vs[String(v)], i === 0); });
  return h + "</p></div></div>";
}
function chapterIntroCard(book) {
  var secs = NTApp.sections(NTApp.state.book, NTApp.state.ch), summary = NTApp.chapSummary(NTApp.state.book, NTApp.state.ch);
  var h = "<div class='card' id='chapIntro'><h3>" + NTApp.esc(book.name) + " " + NTApp.state.ch + " in one breath</h3>" + (summary ? "<p style='font-size:17px'>" + NTApp.esc(summary) + "</p>" : "<p class='muted'>No summary yet for this chapter.</p>");
  var chips = secs.filter(function (s, idx) { return s.title && idx > 0; }).map(function (s) { return "<button type='button' class='chip' data-sec='sec-" + NTApp.state.book + "-" + NTApp.state.ch + "-" + s.start + "'>" + NTApp.esc(s.title) + "</button>"; }).join(" ");
  return h + "<p class='muted' style='margin-bottom:2px'>Jump to a section (" + secs.length + " in this chapter, headings from this translation):</p><p>" + chips + "</p></div>";
}
function nextPos() { var idx = NTApp.NT_ORDER.indexOf(NTApp.state.book); if (NTApp.state.ch < NTApp.chapterCount(NTApp.state.book)) return { book: NTApp.state.book, ch: NTApp.state.ch + 1 }; if (idx < NTApp.NT_ORDER.length - 1) return { book: NTApp.NT_ORDER[idx + 1], ch: 1 }; return null; }
function nextTeaserCard() {
  var n = nextPos();
  if (!n) return "<div class='card'><h3>End of the New Testament</h3><p class='muted'>That was Revelation 22, the last chapter. Well read.</p></div>";
  var nb = NTApp.bookById(n.book), sum = NTApp.chapSummary(n.book, n.ch);
  return "<div class='card no-print'><h3>Next: " + NTApp.esc(nb.name) + " " + n.ch + "</h3>" + (sum ? "<p>" + NTApp.esc(sum) + "</p>" : "") + "<button type='button' class='btn primary' id='nextTeaserBtn'>Open " + NTApp.esc(nb.name) + " " + n.ch + "</button></div>";
}
function aboutCard(book) { return "<div class='card'><h3>About this book</h3><p><b>Theme:</b> " + NTApp.esc(book.theme) + "</p><p><b>For:</b> " + NTApp.esc(book.audience) + "</p><p><b>Memory hook:</b> " + NTApp.esc(book.hook) + "</p><p><b>Key verse:</b> <button type='button' class='btn' id='keyBtn'>" + NTApp.esc(book.key) + "</button></p><p><b>Reflect:</b> " + NTApp.esc(book.question) + "</p></div>"; }
function keyVerseCard(book) {
  var p = NTApp.parseRef(book.key);
  if (!p) return "";
  var txt = NTApp.verseText(p.book, p.ch, p.v);
  var h = "<div class='card no-print' id='keyCard' hidden><h3>" + NTApp.esc(book.key) + "</h3><p style='font-family:var(--font-read);font-size:19px'>" + NTApp.esc(txt) + "</p><div class='row'><button type='button' class='btn' id='keyCopy'>Copy verse</button><button type='button' class='btn' id='keyGo'>Open chapter</button></div>";
  var xrefs = NTApp.XREFS[book.key] || [];
  if (xrefs.length) {
    h += "<p class='muted'>See also: " + xrefs.map(function (r) {
      var q = NTApp.parseRef(r);
      return q ? "<button type='button' class='chip' data-xref='" + q.book + "|" + q.ch + "|" + q.v + "'>" + NTApp.esc(r) + "</button>" : NTApp.esc(r);
    }).join(" ") + "</p>";
  }
  return h + "</div>";
}
function scholarsCard(book) { return "<div class='card'><h3>From the scholars (summarized here in short own words)</h3><p class='muted'>" + NTApp.esc(book.scholar) + "</p><p>" + NTApp.esc(book.summary) + "</p><p class='muted'>This app summarizes; it does not copy those commentaries. Open one for the full verse-by-verse work.</p></div>"; }
function starredCard() {
  var favs = NTApp.S.favs.filter(function (f) { return f.book === NTApp.state.book && f.ch === NTApp.state.ch; });
  var h = "<div class='card no-print'><h3>Your starred verses in this chapter</h3>";
  if (!favs.length) return h + "<p class='muted'>None yet. Tap a verse above to star it.</p></div>";
  favs.forEach(function (f) { h += "<div class='kv'><span><b>" + NTApp.esc(NTApp.refText(f.book, f.ch, f.v)) + "</b> " + NTApp.esc(NTApp.verseText(f.book, f.ch, f.v)) + "</span><span class='row'><button type='button' class='btn' data-copyfav='" + NTApp.esc(String(f.v)) + "'>Copy</button><button type='button' class='btn' data-unfav='" + NTApp.esc(String(f.v)) + "'>Remove</button></span></div>"; });
  return h + "</div>";
}
function stepChapter(delta) { var idx = NTApp.NT_ORDER.indexOf(NTApp.state.book); if (delta < 0 && NTApp.state.ch > 1) NTApp.state.ch--; else if (delta > 0 && NTApp.state.ch < NTApp.chapterCount(NTApp.state.book)) NTApp.state.ch++; else if (delta < 0 && idx > 0) { NTApp.state.book = NTApp.NT_ORDER[idx - 1]; NTApp.state.ch = NTApp.chapterCount(NTApp.state.book); } else if (delta > 0 && idx < NTApp.NT_ORDER.length - 1) { NTApp.state.book = NTApp.NT_ORDER[idx + 1]; NTApp.state.ch = 1; } NTApp.S.last = { book: NTApp.state.book, ch: NTApp.state.ch }; NTApp.persist(); NTApp.state._wantResume = true; stopSpeech(); NTApp.renderRead(); }
function wireRead(el, book) {
  el.querySelector("#bookSel").addEventListener("change", function (e) {
    stopSpeech();
    NTApp.state.book = e.target.value;
    NTApp.state.ch = 1;
    NTApp.rememberPosition(); NTApp.state._wantResume = true;
    NTApp.renderRead();
  });
  el.querySelectorAll("[data-ch]").forEach(function (b) {
    b.addEventListener("click", function () {
      stopSpeech();
      NTApp.state.ch = +b.dataset.ch;
      NTApp.rememberPosition(); NTApp.state._wantResume = true;
      NTApp.renderRead();
    });
  });
  el.querySelector("#prevCh").addEventListener("click", function () { stepChapter(-1); });
  el.querySelector("#nextCh").addEventListener("click", function () { stepChapter(1); });
  el.querySelector("#markReadBtn").addEventListener("click", function () {
    var now = !NTApp.isRead(NTApp.state.book, NTApp.state.ch);
    NTApp.setRead(NTApp.state.book, NTApp.state.ch, now);
    NTApp.toast(now ? "Chapter marked read" : "Read mark removed");
    NTApp.renderRead();
    var mb = document.getElementById("markReadBtn");
    if (mb) mb.focus();
  });
  var speak = el.querySelector("#speakBtn");
  speak.addEventListener("click", function () { toggleSpeak(speak); window.setTimeout(syncListenBtns, 30); });
  el.querySelector("#copyChBtn").addEventListener("click", copyChapter);
  el.querySelectorAll("[data-sec]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = document.getElementById(b.dataset.sec);
      if (t) t.scrollIntoView({ block: "start" });
    });
  });
  var ntBtn = el.querySelector("#nextTeaserBtn");
  if (ntBtn) ntBtn.addEventListener("click", function () {
    var n = nextPos();
    if (n) NTApp.openBook(n.book, n.ch);
  });
  wireReadExtras(el, book);
}
function wireReadTail(el, book) { wireChNotes(el); if (NTApp.wireTermTap) NTApp.wireTermTap(el);
  if (NTApp.wireContextChips) NTApp.wireContextChips(el); wireStarredButtons(el); wireKeyCard(el, book); }
function termActivationKey(e) { return e.key === "Enter" || e.key === " "; }
function wireVerseKeys(textEl) { textEl.addEventListener("keydown", function (e) {
  var s = e.target.closest(".v");
  if (!s) return; if ((e.target.closest("[data-term]") || e.target.closest("[data-open]")) && termActivationKey(e)) return;
  if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); moveVerseFocus(s, 1); }
  else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); moveVerseFocus(s, -1); }
  else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); starVerse(+s.dataset.v); } }); }
function wireReadExtras(el, book) {
  var textEl = el.querySelector("#chapterText");
  textEl.addEventListener("click", function (e) {
    var s = e.target.closest(".v");
    if (s) starVerse(+s.dataset.v);
  });
  wireVerseKeys(textEl);
  textEl.addEventListener("focusin", function (e) {
    var s = e.target.closest(".v");
    if (!s) return;
    textEl.querySelectorAll(".v").forEach(function (x) { x.tabIndex = -1; });
    s.tabIndex = 0;
  });
  wireReaderPrefs(el); NTApp.wireResumeScroll();
  wireBottomBar(el); wireTransport(el);
  wireReadTail(el, book);
}
function wireStarredButtons(el) {
  el.querySelectorAll("[data-unfav]").forEach(function (b) {
    b.addEventListener("click", function () {
      NTApp.toggleFav(NTApp.state.book, NTApp.state.ch, +b.dataset.unfav);
      NTApp.toast("Star removed");
      NTApp.renderRead();
    });
  });
  el.querySelectorAll("[data-copyfav]").forEach(function (b) {
    b.addEventListener("click", function () { copyRef(NTApp.state.book, NTApp.state.ch, +b.dataset.copyfav); });
  });
}
function wireKeyCard(el, book) {
  var key = NTApp.parseRef(book.key);
  var kb = el.querySelector("#keyBtn");
  if (kb && key) kb.addEventListener("click", function () {
    var kc = el.querySelector("#keyCard");
    if (kc) kc.hidden = !kc.hidden;
  });
  var kcBtn = el.querySelector("#keyCopy");
  if (kcBtn && key) kcBtn.addEventListener("click", function () { copyRef(key.book, key.ch, key.v); });
  var goBtn = el.querySelector("#keyGo");
  if (goBtn && key) goBtn.addEventListener("click", function () { NTApp.openBook(key.book, key.ch, key.v); });
  el.querySelectorAll("[data-xref]").forEach(function (b) {
    b.addEventListener("click", function () {
      var p = b.dataset.xref.split("|");
      NTApp.openBook(p[0], +p[1], p[2] ? +p[2] : undefined);
    });
  });
}
function moveVerseFocus(current, delta) {
  var all = Array.from(document.querySelectorAll("#chapterText .v"));
  var i = all.indexOf(current);
  var next = all[i + delta];
  if (next) next.focus();
}
function syncListenBtns() { syncTransportUI(); }
function wireBottomBar(el) {
  el.querySelectorAll("[data-act]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.dataset.act === "prev") stepChapter(-1);
      else if (b.dataset.act === "next") stepChapter(1);
      else if (b.dataset.act === "listen") {
        var top = el.querySelector("#speakBtn");
        if (top) toggleSpeak(top);
        window.setTimeout(syncListenBtns, 30);
      } else if (b.dataset.act === "mark") { var nR = !NTApp.isRead(NTApp.state.book, NTApp.state.ch); NTApp.setRead(NTApp.state.book, NTApp.state.ch, nR); NTApp.toast(nR ? "Chapter marked read" : "Read mark removed"); NTApp.renderRead(); var mb = el.querySelector("[data-act='mark']"); if (mb) mb.focus(); }
    });
  });
}
function wireReaderPrefs(el) {
  el.querySelectorAll(".fontSelR").forEach(function (s) {
    s.addEventListener("change", function () {
      NTApp.S.ui = NTApp.S.ui || {};
      NTApp.S.ui.font = s.value;
      NTApp.applyUiPrefs();
      NTApp.persist();
    });
  });
  el.querySelectorAll(".sizeSelR").forEach(function (s) {
    s.addEventListener("change", function () {
      NTApp.S.ui = NTApp.S.ui || {};
      NTApp.S.ui.size = s.value;
      NTApp.applyUiPrefs();
      NTApp.persist();
    });
  });
  el.querySelectorAll(".voiceSelR").forEach(function (s) {
    fillVoiceSelect(s);
    s.addEventListener("change", function () {
      NTApp.S.ui = NTApp.S.ui || {};
      NTApp.S.ui.voiceURI = s.value;
      NTApp.persist();
    });
  });
  if (window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = function () {
      document.querySelectorAll(".voiceSelR").forEach(fillVoiceSelect);
    };
  }
  el.querySelectorAll(".rateSelR").forEach(function (s) {
    s.addEventListener("change", function () {
      NTApp.S.ui = NTApp.S.ui || {};
      NTApp.S.ui.rate = +s.value;
      NTApp.persist();
    });
  });
  var linkBtn = el.querySelector("#linkBtn");
  if (linkBtn) linkBtn.addEventListener("click", function () {
    NTApp.copyText(window.location.href).then(function (ok) {
      NTApp.toast(ok ? "Link to this chapter copied" : "Copy failed in this browser");
    });
  });
  var printBtn = el.querySelector("#printBtn");
  if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
}
function starVerse(v) {
  var added = NTApp.toggleFav(NTApp.state.book, NTApp.state.ch, v);
  var ref = NTApp.refText(NTApp.state.book, NTApp.state.ch, v);
  NTApp.toast(added ? ref + " starred - added to flashcards" : ref + " star removed");
  var sy = window.scrollY;
  NTApp.renderRead();
  if (NTApp.updateBadges) NTApp.updateBadges();
  window.scrollTo(0, sy);
  var el2 = document.querySelector("#chapterText .v[data-v='" + v + "']");
  if (el2) el2.focus({ preventScroll: true });
}
function copyChapter() {
  var vs = NTApp.verses(NTApp.state.book, NTApp.state.ch); var title = NTApp.bookById(NTApp.state.book).name + " " + NTApp.state.ch; var lines = Object.keys(vs).map(Number).sort(function (a, b) { return a - b; })
    .map(function (v) { return v + ". " + vs[String(v)]; }); var text = title + " (Berean Standard Bible)\n\n" + lines.join("\n"); NTApp.copyText(text).then(function (ok) {
    NTApp.toast(ok ? "Chapter copied" : "Copy failed in this browser - long-press the text to select it instead");
  });
}
function copyRef(bookId, ch, v) {
  var text = NTApp.refText(bookId, ch, v) + " - " + NTApp.verseText(bookId, ch, v) + " (Berean Standard Bible)"; NTApp.copyText(text).then(function (ok) {
    NTApp.toast(ok ? "Verse copied" : "Copy failed in this browser - long-press to select the text instead");
  });
}
function clearSpeakHighlight() { document.querySelectorAll("#chapterText .v.vspeaking").forEach(function (s) { s.classList.remove("vspeaking"); }); }
function haltListen(clearPos) {
  speakSeq++; if (window.speechSynthesis) window.speechSynthesis.cancel();
  if (LS.timer) { clearTimeout(LS.timer); LS.timer = null; }
  if (clearPos) { LS.playing = false; LS.paused = false; LS.list = []; LS.idx = 0; LS.endAtChapter = false; clearSpeakHighlight(); }
}
function syncMediaState() { try { if ("mediaSession" in navigator) navigator.mediaSession.playbackState = LS.paused ? "paused" : (LS.playing ? "playing" : "none"); } catch (e) { /* unsupported */ } }
function pickSpeakVoice() {
  var uri = (NTApp.S.ui || {}).voiceURI;
  if (!window.speechSynthesis) return null; var voices = window.speechSynthesis.getVoices() || [];
  for (var i = 0; i < voices.length; i++) if (voices[i].voiceURI === uri) return voices[i];
  var local = voices.filter(function (v) { return v.localService; }); return local.filter(function (v) { return /^en/i.test(v.lang); })[0] || local[0] || null;
}
function markSpeakVerse(v) {
  clearSpeakHighlight(); var el = document.querySelector("#chapterText .v[data-v='" + v + "']");
  if (!el) return; el.classList.add("vspeaking"); var r = el.getBoundingClientRect();
  if (r.bottom < 90 || r.top > window.innerHeight - 90) el.scrollIntoView({ block: "center" });
}
function chapterVerseList(startV) {
  var vs = NTApp.verses(NTApp.state.book, NTApp.state.ch);
  var list = Object.keys(vs).sort(function (a, b) { return +a - +b; }).map(function (v) { return { v: +v, text: vs[v] }; }); var i = 0; while (i < list.length && list[i].v < (startV || 1)) i++; return list.slice(i);
}
function speakAdvance(list, i, btn, seq) {
  if (seq !== speakSeq) return;
  if (i + 1 < list.length) speakVerseList(list, i + 1, btn, seq); else handleChapterEnd();
}
function handleChapterEnd() {
  if (LS.endAtChapter || ((NTApp.S.ui || {}).autoNext && nextPos())) {
    if (LS.endAtChapter) { stopSpeech(); return; }
    var n = nextPos(); NTApp.state.book = n.book; NTApp.state.ch = n.ch;
    NTApp.S.last = { book: n.book, ch: n.ch }; NTApp.persist(); NTApp.state._wantResume = true; NTApp.renderRead(); var btn = document.getElementById("speakBtn"); if (btn) startListen(btn, 1);
  } else stopSpeech();
}
function speakVerseList(list, i, btn, seq) {
  if (seq !== speakSeq) return;
  if (i >= list.length) { handleChapterEnd(); return; }
  LS.idx = i; LS.playing = true; LS.paused = false; var item = list[i]; var u = new SpeechSynthesisUtterance(item.text);
  var voice = pickSpeakVoice(); if (voice) u.voice = voice; u.rate = (NTApp.S.ui || {}).rate || 0.95; u.onstart = function () { if (seq === speakSeq) { markSpeakVerse(item.v); syncTransportUI(btn); } };
  u.onend = function () { speakAdvance(list, i, btn, seq); }; u.onerror = function () { speakAdvance(list, i, btn, seq); }; window.speechSynthesis.speak(u);
  /* Fallback highlight if onstart never fires (known Chrome stall): mark after 1.5s if this verse is still the one playing. */
  window.setTimeout(function () { if (seq === speakSeq && document.querySelector(".vspeaking") === null) markSpeakVerse(item.v); }, 1500); syncTransportUI(btn);
}
function startListen(btn, startV) {
  if (!window.speechSynthesis) { NTApp.toast("Read-aloud is not available in this browser"); return; }
  LS.list = chapterVerseList(startV); LS.idx = 0;
  if (!LS.list.length) { NTApp.toast("No verses to listen to here"); return; }
  window.speechSynthesis.cancel(); speakSeq++; LS.playing = true; LS.paused = false; armSleepTimer(); updateMediaMeta(); syncTransportUI(btn); speakVerseList(LS.list, 0, btn, speakSeq);
}
function pauseListen() {
  if (!LS.playing || LS.paused) return; speakSeq++; if (window.speechSynthesis) window.speechSynthesis.cancel(); if (LS.timer) { clearTimeout(LS.timer); LS.timer = null; } LS.playing = false; LS.paused = true; var cur = LS.list[LS.idx]; if (cur) markSpeakVerse(cur.v); syncTransportUI();
}
function resumeListen(btn) {
  if (!LS.paused || !LS.list.length) return; speakSeq++; LS.playing = true; LS.paused = false; armSleepTimer(); syncTransportUI(btn); speakVerseList(LS.list, LS.idx, btn, speakSeq);
}
function toggleSpeak(btn) {
  if (!window.speechSynthesis) { NTApp.toast("Read-aloud is not available in this browser"); return; }
  if (LS.paused) resumeListen(btn); else if (LS.playing) pauseListen(); else startListen(btn, 1);
}
function skipVerse(delta) {
  if (!LS.list.length) return; var i = LS.idx + delta; if (i < 0) i = 0; if (i > LS.list.length - 1) i = LS.list.length - 1; LS.idx = i;
  if (LS.paused) { markSpeakVerse(LS.list[i].v); syncTransportUI(); return; }
  if (!LS.playing) return; speakSeq++; window.speechSynthesis.cancel(); speakVerseList(LS.list, i, document.getElementById("speakBtn"), speakSeq);
}
function armSleepTimer() {
  if (LS.timer) { clearTimeout(LS.timer); LS.timer = null; } LS.endAtChapter = false; var mode = (NTApp.S.ui || {}).sleep || "off";
  if (mode === "chapter") { LS.endAtChapter = true; return; } if (mode === "off") return;
  LS.timer = window.setTimeout(function () { LS.timer = null; stopSpeech(); NTApp.toast("Sleep timer stopped listening"); }, (+mode) * 60000);
}
function sleepOptionsHtml() {
  var cur = (NTApp.S.ui || {}).sleep || "off";
  return [["off", "Off"], ["10", "10 min"], ["20", "20 min"], ["30", "30 min"], ["chapter", "End of chapter"]].map(function (o) { return "<option value='" + o[0] + "'" + (o[0] === cur ? " selected" : "") + ">" + o[1] + "</option>"; }).join("");
}
function updateMediaMeta() {
  try {
    if (!("mediaSession" in navigator)) return;
    if (typeof MediaMetadata === "undefined") return; navigator.mediaSession.metadata = new MediaMetadata({ title: NTApp.bookById(NTApp.state.book).name + " " + NTApp.state.ch, artist: "NT Atlas" });
  } catch (e) { /* unsupported */ }
}
function syncTransportUI(btn) {
  var label = LS.paused ? "Resume" : (LS.playing ? "Pause" : "Listen"); [btn || document.getElementById("speakBtn"), document.getElementById("listenBarBtn")].forEach(function (el) {
    if (!el) return; el.setAttribute("aria-pressed", LS.playing ? "true" : "false"); el.innerHTML = NTApp.icon("volume") + " " + label;
  }); ["stopSpeakBtn", "prevVerseBtn", "nextVerseBtn"].forEach(function (id) { var b = document.getElementById(id); if (!b) return; var dis = !(LS.playing || LS.paused); if (dis && document.activeElement === b) { var sb = document.getElementById("speakBtn"); if (sb) sb.focus(); } b.disabled = dis; }); syncMediaState(); updateMediaPosition();
}
function updateMediaPosition() {
  try {
    if (!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState || !LS.list.length) return;
    navigator.mediaSession.setPositionState({ duration: LS.list.length, position: Math.min(LS.idx + 1, LS.list.length), playbackRate: (NTApp.S.ui || {}).rate || 0.95 });
  } catch (e) { /* unsupported */ }
}
function mediaSkip(delta) { if (LS.list.length) skipVerse(delta); else stepChapter(delta); }
function wireMediaSession() {
  try {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.setActionHandler("play", function () { var b = document.getElementById("speakBtn"); if (LS.paused) resumeListen(b); else if (!LS.playing) startListen(b, 1); });
    navigator.mediaSession.setActionHandler("pause", function () { pauseListen(); }); navigator.mediaSession.setActionHandler("stop", function () { stopSpeech(); });
    navigator.mediaSession.setActionHandler("previoustrack", function () { mediaSkip(-1); }); navigator.mediaSession.setActionHandler("nexttrack", function () { mediaSkip(1); });
  } catch (e) { /* unsupported */ }
  updateMediaMeta();
}
function wireTransport(el) {
  var stopB = el.querySelector("#stopSpeakBtn"); if (stopB) stopB.addEventListener("click", function () { stopSpeech(); });
  var pv = el.querySelector("#prevVerseBtn"); if (pv) pv.addEventListener("click", function () { skipVerse(-1); }); var nx = el.querySelector("#nextVerseBtn"); if (nx) nx.addEventListener("click", function () { skipVerse(1); });
  var ss = el.querySelector("#sleepSelR"); if (ss) ss.addEventListener("change", function () { NTApp.S.ui = NTApp.S.ui || {}; NTApp.S.ui.sleep = ss.value; NTApp.persist(); if (LS.playing || LS.paused) armSleepTimer(); });
  var an = el.querySelector("#autoNextChk"); if (an) an.addEventListener("change", function () { NTApp.S.ui = NTApp.S.ui || {}; NTApp.S.ui.autoNext = an.checked; NTApp.persist(); });
  el.querySelectorAll("[data-listen-from]").forEach(function (b) { b.addEventListener("click", function () { var btn = el.querySelector("#speakBtn"); if (btn) startListen(btn, +b.dataset.listenFrom); }); });
  wireMediaSession(); syncTransportUI(el.querySelector("#speakBtn"));
}
function fillVoiceSelect(sel) {
  if (!sel || !window.speechSynthesis) return; var voices = (window.speechSynthesis.getVoices() || []).slice(); var current = (NTApp.S.ui || {}).voiceURI || "";
  var h = "<option value=''>Default voice</option>"; voices.sort(function (a, b) { return (b.localService ? 1 : 0) - (a.localService ? 1 : 0); });
  voices.forEach(function (v) { h += "<option value='" + NTApp.esc(v.voiceURI) + "'>" + NTApp.esc(v.name + " (" + v.lang + ")") + "</option>"; });
  sel.innerHTML = h; try { sel.value = voices.some(function (v) { return v.voiceURI === current; }) ? current : ""; } catch (e) { /* value not in list yet */ }
}
NTApp.stopSpeech = stopSpeech;
function chNotesCard() {
  var list = NTApp.chNotesFor(NTApp.state.book, NTApp.state.ch); var h = "<div class='card no-print'><h3>Notes on this chapter</h3>";
  if (!list.length) {
    h += "<p class='muted'>No notes on this chapter yet. Jot what stood out while it is fresh; notes save in this browser and travel in your backup file.</p>";
  } else {
    list.forEach(function (n, i) {
      var when = new Date(n.t).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
      h += "<div class='kv'><span><span class='muted'>" + NTApp.esc(when) + "</span><br>" + NTApp.esc(n.x) + "</span>" +
        "<button type='button' class='btn' data-delnote='" + i + "' aria-label='Delete note from " + NTApp.esc(when) + "'>Delete</button></div>";
    });
  }
  var bk = NTApp.bookById(NTApp.state.book); h += "<p><textarea id='chNoteText' rows='3' style='width:100%' placeholder='What stood out in " +
    NTApp.esc((bk ? bk.name : NTApp.state.book) + " " + NTApp.state.ch) + "? (saved with the date)' aria-label='New note on this chapter'></textarea></p>" +
    "<p><button type='button' class='btn primary' id='chNoteAdd'>Add note</button></p></div>"; return h;
}
function wireChNotes(el) {
  var add = el.querySelector("#chNoteAdd");
  if (add) add.addEventListener("click", function () {
    var box = el.querySelector("#chNoteText"); var text = box ? box.value.trim() : "";
    if (!text) { NTApp.toast("Write a note first"); return; }
    NTApp.S.chNotes = NTApp.S.chNotes || {}; var key = NTApp.chKey(NTApp.state.book, NTApp.state.ch); NTApp.S.chNotes[key] = NTApp.S.chNotes[key] || [];
    while (NTApp.S.chNotes[key].length >= 50) NTApp.S.chNotes[key].shift();
    NTApp.S.chNotes[key].push({ t: Date.now(), x: text.slice(0, 2000) }); NTApp.persist(); NTApp.recordActivity(); var sy = window.scrollY; NTApp.renderRead(); window.scrollTo(0, sy); NTApp.toast("Note saved on this chapter");
  }); el.querySelectorAll("[data-delnote]").forEach(function (b) {
    b.addEventListener("click", function () {
      var key = NTApp.chKey(NTApp.state.book, NTApp.state.ch); var list = NTApp.S.chNotes[key] || []; list.splice(+b.dataset.delnote, 1);
      if (list.length) NTApp.S.chNotes[key] = list; else delete NTApp.S.chNotes[key]; NTApp.persist(); var sy2 = window.scrollY; NTApp.renderRead(); window.scrollTo(0, sy2); NTApp.toast("Note deleted");
    });
  });
}
/* US-042 exact resume + US-045 within-chapter progress. Storage: NTApp.S.ui.resume {book,ch,v,y} (state.js pickResume validates it; v=first visible verse, y=scrollY) — older shapes read defensively. Pace: VERSES_PER_MIN verses/min (fixed estimate for minutes left). */
var VERSES_PER_MIN = 12, progTimer = null, progWired = false;
function verseEls() { return Array.prototype.slice.call(document.querySelectorAll("#chapterText .v")); }
function scanVerses(list) { var vh = window.innerHeight || 0, centre = vh / 2, first = null, read = 0; list.forEach(function (el) { var r = el.getBoundingClientRect(); if (first === null && r.bottom > 0 && r.top < vh) first = +el.dataset.v; if (r.bottom <= centre) read++; }); return { first: first, read: read, total: list.length }; }
function resumeSaveBlocked() { return (NTApp.state || {}).view !== "read" || NTApp._restoring; }
function resumeSameAs(old, s, y) { return old.book === NTApp.state.book && old.ch === NTApp.state.ch && old.v === s.first && Math.abs((old.y || 0) - y) < 5; }
function saveExactResume() { if (resumeSaveBlocked()) return; var list = verseEls(); if (!list.length) return; var s = scanVerses(list), y = window.scrollY || 0; NTApp.S.ui = NTApp.S.ui || {}; var old = NTApp.S.ui.resume || {}; if (resumeSameAs(old, s, y)) return; NTApp.S.ui.resume = { book: NTApp.state.book, ch: NTApp.state.ch, v: s.first, y: y }; NTApp.persist(); }
function progPct(read, total) { if (!total) return 0; if (read >= total) return 100; return Math.min(99, Math.round(100 * read / total)); }
function progLabel(pct, rem) { var mins = rem <= 0 ? 0 : Math.max(1, Math.ceil(rem / VERSES_PER_MIN)); return pct + "% read \u00b7 " + rem + " verses left \u00b7 " + (rem <= 0 ? "done" : mins + " min left"); }
function updateChapProgress() { var el = document.getElementById("chapProg"); if (!el) return; var list = verseEls(), text = document.getElementById("chapterText"); if (!list.length || !text || text.getBoundingClientRect().height <= (window.innerHeight || 0)) { el.hidden = true; return; } el.hidden = false; var s = scanVerses(list), pct = progPct(s.read, s.total), label = progLabel(pct, s.total - s.read); el.querySelector(".cp-txt").textContent = label; el.querySelector(".cp-fill").style.width = pct + "%"; }
function onProgScroll() { window.clearTimeout(progTimer); progTimer = window.setTimeout(function () { saveExactResume(); updateChapProgress(); }, 250); }
NTApp.wireResumeScroll = function () { if (progWired || typeof window.addEventListener !== "function") return; progWired = true; window.addEventListener("scroll", onProgScroll, { passive: true }); };
function hashExplicitVerse() { try { var h = window.location.hash || "", m = h.match(/^#read\/[^/]+\/\d+\/(\d+)/i) || h.match(/^#[A-Z0-9]+\.\d+\.(\d+)/); return m ? +m[1] : null; } catch (e) { return null; } }
function resumeEligible(r) { if (!r || r.book !== NTApp.state.book || r.ch !== NTApp.state.ch) return false; if (hashExplicitVerse() || NTApp._explicitV) return false; return true; }
function resumeParts(r) { var y = typeof r.y === "number" && isFinite(r.y) && r.y > 0 ? r.y : 0; var v = Number.isInteger(r.v) && r.v >= 1 ? r.v : null; return { y: y, v: v }; }
function doResumeScroll(y, v) { try { window.scrollTo(0, y); if (v) { var el = document.querySelector("#chapterText .v[data-v='" + v + "']"); if (el) el.focus({ preventScroll: true }); } } finally { NTApp._restoring = false; } updateChapProgress(); }
function applyResumeScroll(y, v) { NTApp._restoring = true; doResumeScroll(y, v); }
NTApp.restoreResume = function () { var key = NTApp.state.book + "|" + NTApp.state.ch, want = NTApp.state._wantResume; NTApp.state._wantResume = false; if (!want && NTApp._resumeDoneKey === key) return; NTApp._resumeDoneKey = key; var r = (NTApp.S.ui || {}).resume; if (!resumeEligible(r)) return; var p = resumeParts(r); if (!p.y && !p.v) return; applyResumeScroll(p.y, p.v); };
var _origHighlightVerse = NTApp.highlightVerse;
NTApp.highlightVerse = function (v) { NTApp._explicitV = v; if (_origHighlightVerse) _origHighlightVerse(v); window.setTimeout(function () { if (NTApp._explicitV === v) NTApp._explicitV = null; }, 3000); };
function chapProgHtml() { return "<div class='chap-prog no-print' id='chapProg' role='status' aria-live='off'><span class='cp-bar' aria-hidden='true'><span class='cp-fill'></span></span><span class='cp-txt'></span></div>"; }
NTApp._progHelpers = { scanVerses: scanVerses, progPct: progPct, progLabel: progLabel, saveExactResume: saveExactResume, hashExplicitVerse: hashExplicitVerse, updateChapProgress: updateChapProgress, resumeEligible: resumeEligible, resumeParts: resumeParts, resumeSameAs: resumeSameAs, resumeSaveBlocked: resumeSaveBlocked, applyResumeScroll: applyResumeScroll, doResumeScroll: doResumeScroll };
NTApp.renderRead = function () {
  NTApp.markVisited(NTApp.state.book, NTApp.state.ch); NTApp.recordActivity(); NTApp.pushRecent(NTApp.state.book, NTApp.state.ch);
  if (NTApp.updateOverallProgress) NTApp.updateOverallProgress(); var el = document.getElementById("view-read");
  var book = NTApp.bookById(NTApp.state.book); var chs = NTApp.chapterCount(NTApp.state.book); el.innerHTML = "<h2 tabindex='-1'>Read: " + NTApp.esc(book.name) + " " + NTApp.state.ch + "</h2>" +
    chapterControls(book, chs) + navRow() + chapProgHtml() + chapterIntroCard(book) + (NTApp.verseNotesCard ? NTApp.verseNotesCard() : "") + chapterTextCard() +
    (NTApp.contextCardHtml ? NTApp.contextCardHtml(book) : "") + chNotesCard() +
    "<div class='two'>" + aboutCard(book) + scholarsCard(book) + "</div>" +
    keyVerseCard(book) + starredCard() + nextTeaserCard() + bottomBarHtml();
  if (NTApp.applyUiPrefs) NTApp.applyUiPrefs(); wireRead(el, book); NTApp.restoreResume(); updateChapProgress();
}; 