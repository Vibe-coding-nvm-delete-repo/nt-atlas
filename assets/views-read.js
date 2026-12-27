"use strict"; /* Read view: book/chapter pickers, chapter text (keyboard-operable verses), read-aloud, mark-read, outline, about + scholars, starred verses. US-072 easy-read PILOT (honest scope): toggle persists ui.easyRead; only John (JHN) gets sentence spans + hard-word symbols + roomier spacing; other books toast and stay plain. Listen/print unchanged (spans print as text). US-076 braille: ui.braille toggle (state pickUi whitelists it); injected #brailleStyle (verse-per-line, decorative chips hidden) wins over easy-read when both on; ASCII punctuation only, Grade-1-friendly — real Grade-2 contraction is device-side. US-024 compare pilot: session-only Compare KJV toggle (no pref key; NTApp.PARALLEL_PILOT in translations-compare.js) puts a labelled KJV (public domain) line under pilot verses only. US-082 listen word highlight: lazy .vword spans wrapped on the speaking verse only, synced via utterance.onboundary where supported (guarded best-effort; unsupported browsers keep verse-level highlight), unwrapped on pause/stop/advance so re-renders never fight it. US-227 flagged preview: with a minor band active, a verse listed by NTApp.flaggedPassages()/minorFlaggedPassages() or NTApp.S.minorFlagged ("BOOK|ch|v") renders as a preview card (ref + Flagged — ask a grown-up + Continue with a grown-up + Skip for now) instead of text; Skip records a persisted deferral (minors own key nt-atlas-minor-flagged-deferred via NTApp.minorDeferFlagged, guardian-resettable via NTApp.resetMinorDeferred, chapter not marked read); Continue never opens directly for a minor-band viewer — with a guardian PIN set it prompts for the PIN (NTApp.checkGuardianPin) and only then opens that verse once in this session, with recorded guardian consent and no PIN it asks for an honest confirm, and with neither — or on a wrong PIN, a declined consent-confirm, or a set PIN whose checker is unavailable — it queues a grown-up signal (NTApp.queueGrownUpSignal) and opens nothing (prompt-cancel stays silent); opening moves focus to the new verse span. Listen excludes flagged verses and Copy chapter is blocked while a flagged verse is in the chapter (minor band active) and Copy verse is likewise blocked for a flagged verse in a minor band even with the share PIN; print is not gated. US-109 co-read: Reader bar with alternating Parent/Child narrator turns (Next turn advances+highlights), one typed discussion-prompt answer (voice answer deferred in this slice), PIN exit via minors checkGuardianPin when a guardian PIN is set else honestly-labelled plain exit; while active this view locks book/chapter/star-removal/note buttons and verse taps highlight instead of starring. US-230 sharing gate: Copy link/Copy chapter/Copy verse in ANY minor band (6-9/10-12/13-17) prompt for the guardian PIN (guarded NTApp.checkGuardianPin) and copy only that once on a correct PIN; wrong PIN, prompt-cancel, missing checker, or no PIN set blocks with a labelled toast and copies nothing (no-PIN: sharing stays off until a guardian sets a PIN); adult band copies directly. */
window.NTApp = window.NTApp || {}; var speakSeq = 0;
var LS = { playing: false, paused: false, list: [], idx: 0, timer: null, endAtChapter: false };
function rT(key, fallback) { if (typeof NTApp.t !== "function") return fallback; var v = NTApp.t(key); return v && v !== key ? v : fallback; }
function stopSpeech() { haltListen(true); syncTransportUI(); } function markReadToast(now) { NTApp.toast(now && NTApp.prayPassagePrompts && NTApp.prayPassagePrompts(NTApp.state.book, NTApp.state.ch).length ? "Chapter marked read — pray this passage: three prompts waiting in the prayer card" : now ? "Chapter marked read" : "Read mark removed"); }
function chapterControls(book, chs) {
  var h = "<p><label class='muted' for='bookSel'>" + rT("missing.book", "Book") + "</label> <select id='bookSel'>"; NTApp.BOOKS.forEach(function (b) { h += "<option value='" + b.id + "'" + (b.id === NTApp.state.book ? " selected" : "") + ">" + NTApp.esc(b.name) + " (" + NTApp.chapterCount(b.id) + rT("read.chaptersSuffix", " ch)") + "</option>"; });
  h += "</select> <span class='muted bookmeta'>" + NTApp.esc(book.group) + " - " + NTApp.esc(book.author) + " - " + NTApp.esc(book.date) + "</span></p><div class='pills' id='chPills'>"; for (var i = 1; i <= chs; i++) { var isRead = NTApp.isRead(NTApp.state.book, i); var lbl = rT("read.chapterPrefix", "Chapter ") + i + (isRead ? rT("read.chapterReadSuffix", ", read") : rT("read.chapterNotReadSuffix", ", not marked read")) + (i === NTApp.state.ch ? rT("read.currentChapterSuffix", ", current chapter") : ""); h += "<button type='button' class='pill" + (isRead ? " read" : "") + "' data-ch='" + i + "' aria-pressed='" + (i === NTApp.state.ch) + "' aria-label='" + NTApp.esc(lbl) + "' title='" + (isRead ? rT("read.chapterRead", "Read") : rT("read.chapterNotRead", "Not marked read")) + "'>" + i + "</button>"; }
  return h + "</div>"; }
function navRow() {
  var read = NTApp.isRead(NTApp.state.book, NTApp.state.ch); return "<div class='row no-print'>" +
    "<button type='button' class='btn' id='prevCh'>" + NTApp.icon("arrowL") + rT("action.previous", "Previous") + "</button>" +
    "<button type='button' class='btn' id='nextCh'>" + rT("action.next", "Next") + NTApp.icon("arrowR") + "</button>" +
    "<button type='button' class='btn tonal' id='speakBtn' aria-pressed='false'>" + NTApp.icon("volume") + rT("action.listen", "Listen") + "</button>" + "<button type='button' class='btn' data-pip-open aria-haspopup='dialog' aria-label='" + rT("read.floatingReaderAria", "Floating reader: open picture-in-picture reader (Chromium-based browsers only)") + "' title='" + rT("read.floatingReaderTitle", "Floating reader (picture-in-picture) - Chromium-based browsers only; unsupported browsers show a message") + "'>" + NTApp.icon("layers") + rT("read.floatingReader", "Floating reader") + "</button>" + "<button type='button' class='btn' data-packet-open aria-haspopup='dialog'>" + NTApp.icon("copy") + rT("read.packet", "Packet") + "</button>" +
    "<button type='button' class='btn' id='copyChBtn'>" + NTApp.icon("copy") + rT("read.copyChapter", "Copy chapter") + "</button>" +
    "<button type='button' class='btn" + (read ? " primary" : "") + "' id='markReadBtn' aria-pressed='" + read + "' aria-label='" + (read ? rT("read.removeReadMark", "Remove read mark") : rT("read.markChapterAsRead", "Mark chapter as read")) + "'>" +
    NTApp.icon("check") + (read ? rT("read.markedRead", "Marked read") : rT("action.markRead", "Mark read")) + "</button>" +
    "<button type='button' class='btn' id='linkBtn'>" + NTApp.icon("link") + rT("read.copyLink", "Copy link") + "</button>" +
    "<button type='button' class='btn' id='printBtn'>" + NTApp.icon("print") + rT("action.print", "Print") + "</button>" +
    "<span class='row' style='flex-wrap:nowrap'><label class='muted' for='voiceSelR1'>" + rT("read.voice", "Voice") + "</label><select id='voiceSelR1' class='voiceSelR' aria-label='" + rT("read.voiceAria", "Read-aloud voice") + "'><option value=''>" + rT("read.defaultVoice", "Default voice") + "</option></select>" +
    "<label class='muted' for='rateSelR1'>" + rT("read.speed", "Speed") + "</label><select id='rateSelR1' class='rateSelR' aria-label='" + rT("read.speedAria", "Read-aloud speed") + "'>" +
    "<option value='0.8'>0.8x</option><option value='0.95'>0.95x</option><option value='1.1'>1.1x</option><option value='1.25'>1.25x</option><option value='1.4'>1.4x</option></select></span>" +
    "<span class='row' style='flex-wrap:nowrap'><label class='muted' for='fontSelR1'>" + rT("read.font", "Font") + "</label><select id='fontSelR1' class='fontSelR' aria-label='" + rT("read.fontAria", "Reading font") + "'>" +
    "<option value='serif'>" + rT("read.fontSerif", "Serif") + "</option><option value='sans'>" + rT("read.fontSans", "Sans") + "</option><option value='easy'>" + rT("read.fontEasy", "Easy read") + "</option></select>" +
    "<label class='muted' for='sizeSelR1'>" + rT("read.sizeLabel", "Size") + "</label><select id='sizeSelR1' class='sizeSelR' aria-label='" + rT("read.sizeAria", "Text size") + "'>" +
    "<option value='s'>" + rT("read.sizeSmall", "Small") + "</option><option value='m'>" + rT("read.sizeMedium", "Medium") + "</option><option value='l'>" + rT("read.sizeLarge", "Large") + "</option><option value='xl'>" + rT("read.sizeXl", "Extra large (28px)") + "</option><option value='xxl'>" + rT("read.sizeXxl", "Largest (32px)") + "</option></select></span></div>" +
    "<p class='row no-print'><label class='muted' for='presetSelR'>" + rT("read.spacingPreset", "Spacing preset") + "</label><select id='presetSelR' class='presetSelR' aria-label='" + rT("read.spacingPreset", "Spacing preset") + "'><option value=''>" + rT("read.presetCustom", "Custom") + "</option><option value='default'>" + rT("read.presetDefault", "Default") + "</option><option value='relaxed'>" + rT("read.presetRelaxed", "Relaxed") + "</option><option value='maximum'>" + rT("read.presetMaximum", "Maximum spacing") + "</option></select>" +
    "<label class='muted' for='lhSelR'>" + rT("read.lineSpacing", "Line spacing") + "</label><select id='lhSelR' class='lhSelR' aria-label='" + rT("read.lineSpacing", "Line spacing") + "'><option value='compact'>" + rT("read.optCompact", "Compact") + "</option><option value='std'>" + rT("read.optStandard", "Standard") + "</option><option value='loose'>" + rT("read.optLoose", "Loose") + "</option></select><label class='muted' for='lsSelR'>" + rT("read.letterSpacing", "Letter spacing") + "</label><select id='lsSelR' class='lsSelR' aria-label='" + rT("read.letterSpacing", "Letter spacing") + "'><option value='normal'>" + rT("read.optNormal", "Normal") + "</option><option value='wide'>" + rT("read.optWide", "Wide") + "</option><option value='widest'>" + rT("read.optWidest", "Widest") + "</option></select><label class='muted' for='wsSelR'>" + rT("read.wordSpacing", "Word spacing") + "</label><select id='wsSelR' class='wsSelR' aria-label='" + rT("read.wordSpacing", "Word spacing") + "'><option value='normal'>" + rT("read.optNormal", "Normal") + "</option><option value='wide'>" + rT("read.optWide", "Wide") + "</option><option value='widest'>" + rT("read.optWidest", "Widest") + "</option></select>" +
    "<label class='muted' for='paraSelR'>" + rT("read.paragraphSpacing", "Paragraph spacing") + "</label><select id='paraSelR' class='paraSelR' aria-label='" + rT("read.paragraphSpacing", "Paragraph spacing") + "'><option value='compact'>" + rT("read.optCompact", "Compact") + "</option><option value='std'>" + rT("read.optStandard", "Standard") + "</option><option value='loose'>" + rT("read.optLoose", "Loose") + "</option></select><label class='muted' for='colSelR'>" + rT("read.columnWidth", "Column width") + "</label><select id='colSelR' class='colSelR' aria-label='" + rT("read.columnWidth", "Column width") + "'><option value='narrow'>" + rT("read.optNarrow", "Narrow") + "</option><option value='std'>" + rT("read.optStandard", "Standard") + "</option><option value='wide'>" + rT("read.optWide", "Wide") + "</option></select><label class='muted' for='tintSelR'>" + rT("read.backgroundTint", "Background tint") + "</label><select id='tintSelR' class='tintSelR' aria-label='" + rT("read.backgroundTintAria", "Reading background tint") + "'><option value='none'>" + rT("read.tintNone", "None") + "</option><option value='warm'>" + rT("read.tintWarm", "Warm") + "</option><option value='cool'>" + rT("read.tintCool", "Cool") + "</option></select><label class='muted'><input type='checkbox' id='boldChkR' class='boldChkR'" + ((NTApp.S.ui || {}).bold ? " checked" : "") + "> " + rT("read.boldText", "Bold text") + "</label><button type='button' class='btn' id='resetReadBtn'>" + rT("read.resetDefaults", "Reset to defaults") + "</button></p>" +
    "<p class='row no-print'><button type='button' class='btn' id='prevVerseBtn' disabled>" + rT("action.prevVerse", "Prev verse") + "</button><button type='button' class='btn' id='nextVerseBtn' disabled>" + rT("action.nextVerse", "Next verse") + "</button><button type='button' class='btn' id='stopSpeakBtn' disabled>" + rT("action.stop", "Stop") + "</button><label class='muted' for='sleepSelR'>" + rT("read.sleepTimer", "Sleep timer") + "</label><select id='sleepSelR' aria-label='" + rT("read.sleepTimer", "Sleep timer") + "'>" + sleepOptionsHtml() + "</select><label class='muted'><input type='checkbox' id='autoNextChk'" + ((NTApp.S.ui || {}).autoNext ? " checked" : "") + "> " + rT("read.autoNext", "Next chapter automatically") + "</label><button type='button' class='btn' id='hlVerseBtn'>" + rT("action.highlightVerse", "Highlight verse") + "</button><button type='button' class='btn' id='bmVerseBtn'>" + rT("action.bookmarkVerse", "Bookmark verse") + "</button><button type='button' class='btn' id='rulerBtn' aria-pressed='false' aria-label='" + rT("read.readingRulerAria", "Reading ruler: dim other verses") + "'>" + rT("read.readingRuler", "Reading ruler") + "</button><button type='button' class='btn' id='printTextBtn'>" + rT("read.printTextOnly", "Print text only") + "</button>" + "<button type='button' class='btn' id='easyReadBtn' aria-pressed='" + (easyActive() ? "true" : "false") + "' aria-label='" + rT("read.easyReadAria", "Easy-read pilot, John only") + "'>" + rT("read.easyRead", "Easy-read (pilot: John)") + "</button>" + "<button type='button' class='btn' id='brailleBtn' aria-pressed='" + (brailleActive() ? "true" : "false") + "' aria-label='" + rT("read.brailleModeAria", "Braille mode: plain verse-per-line layout for screen readers and refreshable Braille displays") + "'>" + rT("read.brailleMode", "Braille mode") + "</button>" + "<button type='button' class='btn' id='compareBtn' aria-pressed='" + (NTApp.compareKJVOn && NTApp.compareKJVOn() ? "true" : "false") + "' aria-label='" + rT("read.compareKjvAria", "Compare pilot: show KJV (public domain) beside BSB for pilot verses") + "'>" + rT("read.compareKjv", "Compare KJV") + "</button><label class='muted' title='" + rT("read.bookCoversTitle", "Cover page for normal chapter printing (not for Print text only)") + "'><input type='checkbox' id='printCoversChk'> " + rT("read.bookCovers", "Book covers") + "</label></p>" +
    "<p class='muted'>About " + NTApp.readingMinutes(NTApp.state.book, NTApp.state.ch) + " min to read. Tap a verse to star it (adds it to flashcards); arrow keys move between verses. Green dots mean chapters you marked read. Use Listen from here on a section heading to start listening mid-chapter; the sleep timer and auto-next options sit with the Listen controls. Long-press a verse (or press Shift+Enter) for more actions — copy, highlight, bookmark. Hold Shift and tap/click verses, or use Shift+arrow keys, to select a range to copy or print. In easy-read, a bulb marks a word with a short explanation. Braille mode puts one verse per line with plain [number] prefixes and hides decorative chips. Compare KJV is a pilot: it shows KJV (public domain) under a few key verses only.</p>"; }
function bottomBarHtml() {
  return "<div class='reader-bottombar no-print'>" +
    "<button type='button' class='btn' data-act='prev'>" + NTApp.icon("arrowL") + rT("read.prevShort", "Prev") + "</button>" +
    "<button type='button' class='btn tonal' data-act='listen' id='listenBarBtn' aria-pressed='false'>" + NTApp.icon("volume") + rT("action.listen", "Listen") + "</button>" +
    "<button type='button' class='btn' data-act='next'>" + rT("read.nextShort", "Next") + NTApp.icon("arrowR") + "</button>" +
    "<button type='button' class='btn" + (NTApp.isRead(NTApp.state.book, NTApp.state.ch) ? " primary" : "") + "' data-act='mark' aria-pressed='" + NTApp.isRead(NTApp.state.book, NTApp.state.ch) + "' aria-label='" + (NTApp.isRead(NTApp.state.book, NTApp.state.ch) ? rT("read.removeReadMark", "Remove read mark") : rT("read.markChapterAsRead", "Mark chapter as read")) + "'>" + NTApp.icon("check") + (NTApp.isRead(NTApp.state.book, NTApp.state.ch) ? rT("read.readShort", "Read") : rT("read.markShort", "Mark")) + "</button></div>"; }
NTApp.setEasyRead = function (on) { NTApp.S.ui = NTApp.S.ui || {}; NTApp.S.ui.easyRead = !!on; NTApp.persist(); return !!on; }; NTApp.setBraille = function (on) { NTApp.S.ui = NTApp.S.ui || {}; NTApp.S.ui.braille = !!on; if (NTApp.persist) NTApp.persist(); ensureBrailleStyle(); return !!on; };
function easyActive(book) { return !!((NTApp.S.ui || {}).easyRead && (book || NTApp.state.book) === "JHN"); } function brailleActive() { return !!((NTApp.S.ui || {}).braille); } function brailleText(t) { var m = { "\u2018": "'", "\u2019": "'", "\u201C": '"', "\u201D": '"', "\u2013": "-", "\u2014": "-", "\u2026": "...", "\u00A0": " " }; return String(t == null ? "" : t).replace(/[\u2018\u2019\u201C\u201D\u2013\u2014\u2026\u00A0]/g, function (c) { return m[c]; }); } NTApp.brailleText = brailleText; NTApp.brailleActive = brailleActive; function ensureBrailleStyle() { if (typeof document === "undefined" || document.getElementById("brailleStyle")) return; var s = document.createElement("style"); s.id = "brailleStyle"; s.textContent = "#chapterText.braille-mode{letter-spacing:normal}#chapterText.braille-mode .v{display:block;margin:0 0 1em;line-height:1.9;letter-spacing:normal;word-spacing:normal}#chapterText.braille-mode .vnum{font-size:1em;vertical-align:baseline}#chapterText.braille-mode .easy-sent{display:inline}#chapterText.braille-mode .single-note-btn,#chapterText.braille-mode .xrefs,#chapterText.braille-mode [data-otquote],#chapterText.braille-mode .easy-sym{display:none!important}#chapterText.braille-mode [data-term]{display:none!important}"; (document.head || document.documentElement).appendChild(s); }
function easyIsAbbr(s, start, i) { var j = i - 1; while (j >= start && /[A-Za-z]/.test(s[j])) j--; var w = s.slice(j + 1, i); return (i - j === 2 && /[A-Z]/.test(w)) || /^(Mr|Mrs|Ms|Dr|St|Rev)$/.test(w); }
function easySplitSentences(t) { var s = String(t || ""), out = [], start = 0; for (var i = 0; i < s.length; i++) { var c = s[i]; if (!".!?".includes(c)) continue; var end = i + 1; if (/["\u201d)]/.test(s[end] || "")) end++; if (end < s.length && s[end] !== " ") continue; if (c === "." && easyIsAbbr(s, start, i)) continue; out.push(s.slice(start, end)); start = end; while (start < s.length && s[start] === " ") start++; } if (start < s.length) out.push(s.slice(start)); return out.filter(Boolean); }
function easyWrapText(text, book) { text = brailleActive() ? brailleText(text) : text; if (!easyActive(book)) return NTApp.termWrapHtml ? NTApp.termWrapHtml(text) : NTApp.esc(text); var sym = "<span aria-hidden='true' class='easy-sym'>" + NTApp.icon("bulb") + "</span>"; return easySplitSentences(text).map(function (s) { var h = NTApp.termWrapHtml ? NTApp.termWrapHtml(s) : NTApp.esc(s); return "<span class='easy-sent'>" + h.replace(/<button([^>]*\bdata-term=)/g, sym + "<button$1") + "</span>"; }).join(" "); } NTApp.easyWrapText = easyWrapText; NTApp._easySplit = easySplitSentences;
function verseAnchorId(v) { var b = NTApp.bookById ? NTApp.bookById(NTApp.state.book) : null; return String((b && b.name) || NTApp.state.book).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") + "-" + NTApp.state.ch + "-" + v; } var flaggedSkipped = new Set(); var flaggedOpenedOnce = new Set(); function flaggedKey(book, ch, v) { return book + "|" + ch + "|" + v; }
function flaggedIsDeferred(key) { if (typeof NTApp.minorDeferred === "function") { try { return NTApp.minorDeferred().indexOf(key) >= 0; } catch (e) { /* fall through to session set */ } } return flaggedSkipped.has(key); }
function flaggedPersistDefer(key) { flaggedSkipped.add(key); if (typeof NTApp.minorDeferFlagged === "function") { try { NTApp.minorDeferFlagged(key); } catch (e) { /* session set still hides it */ } } }
function minorBandActive() { var b = "none"; try { b = NTApp.minorBand ? NTApp.minorBand() : ((((NTApp.S || {}).ui || {}).minorBand) || "none"); } catch (e) { b = "none"; } return !!b && b !== "none" && b !== "off"; }
function minorShareGateActive() { if (minorBandActive()) return true; try { return !!(NTApp.shareBlockedForMinor && NTApp.shareBlockedForMinor()); } catch (e) { return false; } }
function gateShareToast(msg) { if (NTApp.toast) NTApp.toast(msg); }
function gateShareHasPin() { try { return typeof NTApp.hasGuardianPin === "function" && !!NTApp.hasGuardianPin(); } catch (e) { return false; } }
function gateMinorShare(proceed) { if (!minorShareGateActive()) { proceed(); return; } if (!gateShareHasPin()) { gateShareToast("Sharing is turned off in this reading band — no guardian PIN is set. Ask a grown-up to set a guardian PIN, then share once with that PIN."); return; } if (typeof NTApp.checkGuardianPin !== "function") { gateShareToast("Sharing cancelled — guardian PIN check isn't available on this device."); return; } if (typeof window.prompt !== "function") { gateShareToast("Sharing cancelled — ask a grown-up to enter the guardian PIN."); return; } var pin = window.prompt("Grown-up only: enter the guardian PIN to share once."); if (pin === null || pin === undefined) { gateShareToast("Sharing cancelled"); return; } var attempt = null; try { attempt = NTApp.checkGuardianPin(pin); } catch (e) { gateShareToast("Sharing cancelled — PIN check unavailable."); return; } Promise.resolve(attempt).then(function (ok) { if (ok) proceed(); else gateShareToast("That PIN did not match — sharing cancelled"); }, function () { gateShareToast("Sharing cancelled — PIN check unavailable."); }); }
NTApp.minorShareGateActive = minorShareGateActive; NTApp.gateMinorShare = gateMinorShare; NTApp.copyChapter = copyChapter; NTApp.copyRef = copyRef;
function flaggedEntries() { var out = []; try { var src = null; if (typeof NTApp.flaggedPassages === "function") src = NTApp.flaggedPassages(); else if (typeof NTApp.minorFlaggedPassages === "function") src = NTApp.minorFlaggedPassages(); else if (Array.isArray(NTApp.flaggedPassages)) src = NTApp.flaggedPassages; else if (Array.isArray(NTApp.minorFlaggedPassages)) src = NTApp.minorFlaggedPassages; if (Array.isArray(src)) out = out.concat(src); } catch (e) { /* fall through to the local list */ } if (NTApp.S && Array.isArray(NTApp.S.minorFlagged)) out = out.concat(NTApp.S.minorFlagged); return out; }
function flaggedAddRange(s, book, ch, a, b2) { if (b2 > a + 199) b2 = a + 199; for (var n = a; n <= b2; n++) s.add(flaggedKey(book, ch, n)); }
function flaggedAddString(s, e) { var p = e.split("|"); if (p.length === 3 && /^\d+$/.test(p[2])) s.add(flaggedKey(p[0], +p[1], +p[2])); else if (p.length === 3 && /^\d+-\d+$/.test(p[2])) { var r = p[2].split("-"); flaggedAddRange(s, p[0], +p[1], +r[0], +r[1]); } else { var m = /^(.*:\d+)\s*-\s*(\d+)$/.exec(e), q = (m && NTApp.parseRef) ? NTApp.parseRef(m[1]) : null; if (q) flaggedAddRange(s, q.book, q.ch, q.v, +m[2]); else if (NTApp.parseRef) { q = NTApp.parseRef(e); if (q) s.add(flaggedKey(q.book, q.ch, q.v)); } } }
function flaggedAddObject(s, e) { if (e.book && e.ch && e.v) s.add(flaggedKey(e.book, +e.ch, +e.v)); else if (e.book && e.ch && e.start) flaggedAddRange(s, e.book, +e.ch, +e.start, +(e.end || e.start)); else if (e.ref) flaggedAddString(s, e.ref); }
function flaggedKeySet() { var s = new Set(); flaggedEntries().forEach(function (e) { if (typeof e === "string") flaggedAddString(s, e); else if (e && typeof e === "object") flaggedAddObject(s, e); }); return s; }
function flaggedCardHtml(v, ref, isFirst) { return "<span class='v flagged-card' id='" + verseAnchorId(v) + "' role='listitem' data-v='" + v + "' data-tell-item='" + NTApp.esc(ref) + "' tabindex='" + (isFirst ? "0" : "-1") + "' aria-label='" + NTApp.esc(ref + ", flagged") + "' title='" + NTApp.esc(ref) + "'>" + (brailleActive() ? "[" + v + "] " : "<span class='vnum'>" + v + "</span>") + " <strong>" + NTApp.esc(ref) + "</strong> Flagged — ask a grown-up <button type='button' class='btn sm flag-continue-btn no-print' data-flag-continue='" + v + "' data-flag-key='" + NTApp.esc(flaggedKey(NTApp.state.book, NTApp.state.ch, v)) + "' aria-label='Continue with a grown-up: " + NTApp.esc(ref) + " (needs a guardian PIN or recorded guardian consent)'>Continue with a grown-up</button> <button type='button' class='btn sm flag-skip-btn no-print' data-flag-skip='" + v + "' data-flag-key='" + NTApp.esc(flaggedKey(NTApp.state.book, NTApp.state.ch, v)) + "' aria-label='Skip for now: " + NTApp.esc(ref) + "'>Skip for now</button>" + (NTApp.tellGrownUpHtml ? NTApp.tellGrownUpHtml(ref, {tabbable:true}) : "") + " </span>"; } NTApp.flaggedKeySet = flaggedKeySet; NTApp.minorBandActive = minorBandActive; NTApp._flaggedSkipped = flaggedSkipped; NTApp._flaggedOpenedOnce = flaggedOpenedOnce; NTApp.flaggedIsDeferred = flaggedIsDeferred;
function flaggedPreviewHtml(v, ref, isFirst, fSet) { var fkey = flaggedKey(NTApp.state.book, NTApp.state.ch, v); if (!minorBandActive() || !(fSet ? fSet.has(fkey) : flaggedKeySet().has(fkey))) return null; if (flaggedOpenedOnce.has(fkey)) return null; return flaggedIsDeferred(fkey) ? "" : flaggedCardHtml(v, ref, isFirst); }
function verseSpan(v, text, isFirst, fSet) {
  var ref = NTApp.refText(NTApp.state.book, NTApp.state.ch, v), starred = NTApp.isFav(NTApp.state.book, NTApp.state.ch, v), hlOn = NTApp.isHighlighted && NTApp.isHighlighted(NTApp.state.book, NTApp.state.ch, v); var preview = flaggedPreviewHtml(v, ref, isFirst, fSet); if (preview !== null) return preview; return "<span class='v" + (starred ? " starred" : "") + (hlOn ? " hl-" + NTApp.highlightColor(NTApp.state.book, NTApp.state.ch, v) : "") + "' id='" + verseAnchorId(v) + "' role='listitem' data-v='" + v + "' data-tell-item='" + NTApp.esc(ref) + "' tabindex='" + (isFirst ? "0" : "-1") + "' aria-label='" + NTApp.esc(ref + (starred ? ", starred" : "") + (hlOn ? ", highlighted" : "")) + "' title='" + NTApp.esc(ref) + "'>" + (brailleActive() ? "[" + v + "] " : "<span class='vnum'>" + v + "</span>") + (starred && NTApp.icon ? NTApp.icon("star", true) : "") + verseTailHtml(v, text) + " </span>"; }
function verseTailHtml(v, text) { return ((NTApp.compareBsbHtml && NTApp.compareBsbHtml(NTApp.state.book, NTApp.state.ch, v)) || easyWrapText(text, NTApp.state.book)) + (NTApp.xrefsHtml ? NTApp.xrefsHtml(NTApp.state.book, NTApp.state.ch, v) : "") + singleNoteHtml(v) + (NTApp.otQuoteButtonHtml ? NTApp.otQuoteButtonHtml(NTApp.state.book, NTApp.state.ch, v) : "") + (NTApp.compareLineHtml ? NTApp.compareLineHtml(NTApp.state.book, NTApp.state.ch, v) : "") + (NTApp.tellGrownUpHtml ? NTApp.tellGrownUpHtml(NTApp.refText(NTApp.state.book, NTApp.state.ch, v)) : ""); }
function singleNoteHtml(v) { var m = NTApp.SINGLE_VERSE_NOTES, e = m && m[NTApp.state.book + "|" + NTApp.state.ch + "|" + v]; if (!e || !e.n) return ""; var id = "vsn-" + NTApp.state.book + "-" + NTApp.state.ch + "-" + v; return " <button type='button' class='btn sm single-note-btn no-print' data-note-v='" + v + "' tabindex='-1' aria-expanded='false' aria-controls='" + id + "' aria-label='" + NTApp.esc("Note on " + NTApp.refText(NTApp.state.book, NTApp.state.ch, v)) + "'>Note</button><span class='vnote-single' id='" + id + "' role='note' hidden>" + NTApp.esc(brailleActive() ? brailleText(e.n) : e.n) + (NTApp.noteAttributionHtml ? NTApp.noteAttributionHtml() : "") + "</span>"; }
function flagSkipFocus(sp) { try { var sAll = Array.prototype.slice.call(document.querySelectorAll("#chapterText .v[data-v]")), sNx = null; for (var sJ = sAll.indexOf(sp) + 1; sJ < sAll.length; sJ++) { if (!sAll[sJ].hidden && !(sAll[sJ].style && sAll[sJ].style.display === "none")) { sNx = sAll[sJ]; break; } } if (!sNx) sNx = document.querySelector("h2[tabindex='-1']") || document.querySelector("#chapIntro h3"); if (sNx) { sNx.tabIndex = -1; sNx.focus({ preventScroll: true }); } } catch (sE) { /* focus rescue best-effort */ } }
function wireFlaggedSkips(el) { el.querySelectorAll("[data-flag-skip]").forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); flaggedPersistDefer(b.getAttribute("data-flag-key") || flaggedKey(NTApp.state.book, NTApp.state.ch, b.getAttribute("data-flag-skip"))); var sp = b.closest ? b.closest(".v") : null; if (sp) { if (sp.style) sp.style.display = "none"; sp.hidden = true; flagSkipFocus(sp); } }); }); }
function flaggedContinueOpen(btn, key, v) { flaggedOpenedOnce.add(key); var sp = btn.closest ? btn.closest(".v") : null; if (!sp) return; var html = verseSpan(v, NTApp.verseText(NTApp.state.book, NTApp.state.ch, v), false, flaggedKeySet()); if (!html || html.indexOf("flagged-card") !== -1) return; sp.outerHTML = html; var ns = document.getElementById(verseAnchorId(v)); if (ns && NTApp.wireTellGrownUp) NTApp.wireTellGrownUp(ns); if (ns) { try { ns.tabIndex = -1; ns.focus({ preventScroll: true }); } catch (e) { /* focus rescue best-effort, flagSkipFocus pattern */ } } }
function flaggedContinueRef(btn, key, v) { var sp = btn.closest ? btn.closest(".v") : null; var ref = sp && sp.getAttribute ? sp.getAttribute("data-tell-item") : null; return ref || NTApp.refText(NTApp.state.book, NTApp.state.ch, v); }
function flaggedQueueSignal(ref) { if (typeof NTApp.queueGrownUpSignal !== "function") return false; try { return NTApp.queueGrownUpSignal(ref) !== null; } catch (e) { return false; } }
function flaggedSignalToast(ref, prefix) { var queued = flaggedQueueSignal(ref); if (NTApp.toast) NTApp.toast(prefix + (queued ? " We queued a signal for a grown-up." : " Ask a grown-up to help with " + ref + ".")); }
function flaggedContinueRequest(ref) { flaggedQueueSignal(ref); if (NTApp.toast) NTApp.toast("Ask a grown-up: set a guardian PIN (or record guardian consent), then Continue with a grown-up opens " + ref + " once."); }
function flaggedConsentGiven() { if (typeof NTApp.minorConsent !== "function") return false; try { var c = NTApp.minorConsent(); return !!(c && c.given === true); } catch (e) { return false; } }
function flaggedPinContinue(btn, key, v, ref, hasPin) { if (!hasPin) return false; if (typeof NTApp.checkGuardianPin !== "function") { flaggedSignalToast(ref, "Guardian PIN check isn't available on this device — " + ref + " stays flagged."); return true; } if (typeof window.prompt !== "function") { flaggedContinueRequest(ref); return true; } var pin = window.prompt("Grown-up only: enter the guardian PIN to open " + ref + " once."); if (pin === null || pin === undefined) return true; NTApp.checkGuardianPin(pin).then(function (ok) { if (ok) flaggedContinueOpen(btn, key, v); else flaggedSignalToast(ref, "That PIN did not match — " + ref + " stays flagged."); }, function () { flaggedSignalToast(ref, "PIN check unavailable — " + ref + " stays flagged."); }); return true; }
function onFlaggedContinue(btn) {
  var v = +btn.getAttribute("data-flag-continue"), key = btn.getAttribute("data-flag-key") || flaggedKey(NTApp.state.book, NTApp.state.ch, v), ref = flaggedContinueRef(btn, key, v);
  var hasPin = false; try { hasPin = typeof NTApp.hasGuardianPin === "function" && !!NTApp.hasGuardianPin(); } catch (e) { hasPin = false; }
  if (flaggedPinContinue(btn, key, v, ref, hasPin)) return;
  if (flaggedConsentGiven()) {
    if (typeof window.confirm === "function" && window.confirm("Guardian consent is recorded on this device, but no guardian PIN is set. Only a grown-up should confirm opening " + ref + " once. Open it?")) flaggedContinueOpen(btn, key, v);
    else flaggedSignalToast(ref, "Opening cancelled — " + ref + " stays flagged.");
    return;
  }
  flaggedContinueRequest(ref);
}
function wireFlaggedContinue(el) { el.querySelectorAll("[data-flag-continue]").forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); if (e.preventDefault) e.preventDefault(); onFlaggedContinue(b); }); }); }
function wireSingleNotes(el) { el.querySelectorAll(".single-note-btn").forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); var open = b.getAttribute("aria-expanded") !== "true", n = document.getElementById(b.getAttribute("aria-controls")); b.setAttribute("aria-expanded", open ? "true" : "false"); if (n) n.hidden = !open; }); }); if (NTApp.wireTellGrownUp) NTApp.wireTellGrownUp(el); wireFlaggedSkips(el); wireFlaggedContinue(el); if (NTApp.wireMinorDeferred) NTApp.wireMinorDeferred(el); }
function sectionHeadHtml(sec) { var range = sec.start === sec.end ? "v. " + sec.start : "vv. " + sec.start + "-" + sec.end; return "</p><h4 class='sec-head' id='sec-" + NTApp.state.book + "-" + NTApp.state.ch + "-" + sec.start + "'>" + NTApp.esc(brailleActive() ? brailleText(sec.title) : sec.title) + " <span class='sec-meta'>" + range + rT("read.sectionAboutPre", " - about ") + sec.minutes + rT("read.sectionMinSuffix", " min") + "</span> <button type='button' class='chip no-print' data-listen-from='" + sec.start + "' aria-label='" + rT("read.listenFromVerse", "Listen from verse ") + sec.start + "'>" + rT("read.listenFromHere", "Listen from here") + "</button></h4><p class='para'>"; }
function chapterTextCard() {
  var vs = NTApp.verses(NTApp.state.book, NTApp.state.ch); if (NTApp.resetTermSeen) NTApp.resetTermSeen(); var vnums = Object.keys(vs).map(Number).sort(function (a, b) { return a - b; }), secByStart = {}, fSet = minorBandActive() ? flaggedKeySet() : null; NTApp.sections(NTApp.state.book, NTApp.state.ch).forEach(function (s) { secByStart[s.start] = s; });
  var paraStarts = new Set(NTApp.paras(NTApp.state.book, NTApp.state.ch)), easyOn = easyActive(), brailleOn = brailleActive(), h = "<div class='bare-text'><div class='chapter-text" + (easyOn ? " easy-mode" : "") + (brailleOn ? " braille-mode" : "") + "' id='chapterText' role='list'" + (brailleOn ? " style='line-height:1.9;letter-spacing:normal'" : easyOn ? " style='line-height:1.9'" : "") + "><p class='para'>"; if (brailleOn) ensureBrailleStyle();
  vnums.forEach(function (v, i) { if (i > 0 && secByStart[v]) h += sectionHeadHtml(secByStart[v]); else if (i > 0 && paraStarts.has(v)) h += "</p><p class='para'>"; h += verseSpan(v, vs[String(v)], i === 0, fSet); }); return h + "</p></div></div>";
}
function chapterIntroCard(book) {
  var secs = NTApp.sections(NTApp.state.book, NTApp.state.ch), summary = NTApp.chapSummary(NTApp.state.book, NTApp.state.ch); var h = "<div class='card' id='chapIntro'><h3>" + NTApp.esc(book.name) + " " + NTApp.state.ch + " in one breath</h3>" + (summary ? "<p style='font-size:17px'>" + NTApp.esc(summary) + "</p>" : "<p class='muted'>No summary yet for this chapter.</p>");
  var chips = secs.filter(function (s, idx) { return s.title && idx > 0; }).map(function (s) { return "<button type='button' class='chip' data-sec='sec-" + NTApp.state.book + "-" + NTApp.state.ch + "-" + s.start + "'>" + NTApp.esc(s.title) + "</button>"; }).join(" "); return h + "<p class='muted' style='margin-bottom:2px'>Jump to a section (" + secs.length + " in this chapter, headings from this translation):</p><p>" + chips + "</p></div>";
}
function nextPos() { var idx = NTApp.NT_ORDER.indexOf(NTApp.state.book); if (NTApp.state.ch < NTApp.chapterCount(NTApp.state.book)) return { book: NTApp.state.book, ch: NTApp.state.ch + 1 }; if (idx < NTApp.NT_ORDER.length - 1) return { book: NTApp.NT_ORDER[idx + 1], ch: 1 }; return null; }
function nextTeaserCard() {
  var n = nextPos(); if (!n) return "<div class='card'><h3>End of the New Testament</h3><p class='muted'>That was Revelation 22, the last chapter. Well read.</p></div>";
  var nb = NTApp.bookById(n.book), sum = NTApp.chapSummary(n.book, n.ch);
  return "<div class='card no-print'><h3>Next: " + NTApp.esc(nb.name) + " " + n.ch + "</h3>" + (sum ? "<p>" + NTApp.esc(sum) + "</p>" : "") + "<button type='button' class='btn primary' id='nextTeaserBtn'>Open " + NTApp.esc(nb.name) + " " + n.ch + "</button></div>";
}
function aboutCard(book) { return "<div class='card'><h3>About this book</h3><p><b>Theme:</b> " + NTApp.esc(book.theme) + "</p><p><b>For:</b> " + NTApp.esc(book.audience) + "</p><p><b>Memory hook:</b> " + NTApp.esc(book.hook) + "</p><p><b>Key verse:</b> <button type='button' class='btn' id='keyBtn'>" + NTApp.esc(book.key) + "</button></p><p><b>Reflect:</b> " + NTApp.esc(book.question) + "</p></div>"; }
function keyVerseCard(book) {
  var p = NTApp.parseRef(book.key); if (!p) return "";
  var txt = NTApp.verseText(p.book, p.ch, p.v); var h = "<div class='card no-print' id='keyCard' hidden><h3>" + NTApp.esc(book.key) + "</h3><p style='font-family:var(--font-read);font-size:19px'>" + NTApp.esc(txt) + "</p><div class='row'><button type='button' class='btn' id='keyCopy'>Copy verse</button><button type='button' class='btn' id='keyGo'>Open chapter</button></div>";
  var xrefs = NTApp.XREFS[book.key] || [];
  if (xrefs.length) h += "<p class='muted'>See also: " + xrefs.map(function (r) { var q = NTApp.parseRef(r); return q ? "<button type='button' class='chip' data-xref='" + q.book + "|" + q.ch + "|" + q.v + "'>" + NTApp.esc(r) + "</button>" : NTApp.esc(r); }).join(" ") + "</p>";
  return h + "</div>";
}
function scholarsCard(book) { return "<div class='card'><h3>From the scholars (summarized here in short own words)</h3><p class='muted'>" + NTApp.esc(book.scholar) + "</p><p>" + NTApp.esc(book.summary) + "</p><p class='muted'>This app summarizes; it does not copy those commentaries. Open one for the full verse-by-verse work.</p></div>"; }
function starredCard() {
  var favs = NTApp.S.favs.filter(function (f) { return f.book === NTApp.state.book && f.ch === NTApp.state.ch; });
  var h = "<div class='card no-print'><h3>Your starred verses in this chapter</h3>";
  if (!favs.length) { var curT = starredTarget(); var act = "<p class='row'><button type='button' class='btn' style='min-height:44px;min-width:44px' data-open='" + NTApp.esc(curT) + "'>Open a passage in Read</button></p>"; if (typeof NTApp.emptyStateHtml === "function") { var st = NTApp.emptyStateHtml("favourites", { why: "None yet. Tap a verse above to star it.", actionHtml: act }); if (st) return h + st + "</div>"; } return h + "<p class='muted'>None yet. Tap a verse above to star it.</p>" + act + "</div>"; }
  favs.forEach(function (f) { h += "<div class='kv'><span><b>" + NTApp.esc(NTApp.refText(f.book, f.ch, f.v)) + "</b> " + NTApp.esc(NTApp.verseText(f.book, f.ch, f.v)) + "</span><span class='row'><button type='button' class='btn' data-copyfav='" + NTApp.esc(String(f.v)) + "'>Copy</button><button type='button' class='btn' data-unfav='" + NTApp.esc(String(f.v)) + "'>Remove</button></span></div>"; });
  return h + "</div>";
  function starredTarget() { var curB = (NTApp.S && NTApp.S.book) || (NTApp.state && NTApp.state.book); var curC = (NTApp.S && NTApp.S.book && NTApp.S.ch != null) ? NTApp.S.ch : (NTApp.state && NTApp.state.ch); return (typeof curB === "string" && curB && isFinite(+curC) && +curC >= 1) ? curB + "|" + (+curC) : "JHN|1"; }
}
function stepChapter(delta) { var idx = NTApp.NT_ORDER.indexOf(NTApp.state.book); if (delta < 0 && NTApp.state.ch > 1) NTApp.state.ch--; else if (delta > 0 && NTApp.state.ch < NTApp.chapterCount(NTApp.state.book)) NTApp.state.ch++; else if (delta < 0 && idx > 0) { NTApp.state.book = NTApp.NT_ORDER[idx - 1]; NTApp.state.ch = NTApp.chapterCount(NTApp.state.book); } else if (delta > 0 && idx < NTApp.NT_ORDER.length - 1) { NTApp.state.book = NTApp.NT_ORDER[idx + 1]; NTApp.state.ch = 1; } NTApp.S.last = { book: NTApp.state.book, ch: NTApp.state.ch }; NTApp.persist(); NTApp.state._wantResume = true; stopSpeech(); NTApp.renderRead(); }
function wireRead(el, book) {
  el.querySelector("#bookSel").addEventListener("change", function (e) {
    stopSpeech(); NTApp.state.book = e.target.value; NTApp.state.ch = 1; NTApp.rememberPosition(); NTApp.state._wantResume = true; NTApp.renderRead();
  });
  el.querySelectorAll("[data-ch]").forEach(function (b) { b.addEventListener("click", function () { stopSpeech(); NTApp.state.ch = +b.dataset.ch; NTApp.rememberPosition(); NTApp.state._wantResume = true; NTApp.renderRead(); }); });
  el.querySelector("#prevCh").addEventListener("click", function () { stepChapter(-1); });
  el.querySelector("#nextCh").addEventListener("click", function () { stepChapter(1); });
  el.querySelector("#markReadBtn").addEventListener("click", function () {
    var now = !NTApp.isRead(NTApp.state.book, NTApp.state.ch); NTApp.setRead(NTApp.state.book, NTApp.state.ch, now); markReadToast(now); NTApp.renderRead();
    var mb = document.getElementById("markReadBtn"); if (mb) mb.focus();
  });
  var speak = el.querySelector("#speakBtn"); speak.addEventListener("click", function () { toggleSpeak(speak); window.setTimeout(syncListenBtns, 30); });
  el.querySelector("#copyChBtn").addEventListener("click", copyChapter);
  el.querySelectorAll("[data-sec]").forEach(function (b) { b.addEventListener("click", function () { var t = document.getElementById(b.dataset.sec); if (t) t.scrollIntoView({ block: "start" }); }); });
  var ntBtn = el.querySelector("#nextTeaserBtn"); if (ntBtn) ntBtn.addEventListener("click", function () { var n = nextPos(); if (n) NTApp.openBook(n.book, n.ch); });
  wireReadExtras(el, book);
}
function wireReadTail(el, book) { wireChNotes(el); wireSingleNotes(el); if (NTApp.wireTermTap) NTApp.wireTermTap(el);
  if (NTApp.wireContextChips) NTApp.wireContextChips(el); wireStarredButtons(el); wireKeyCard(el, book); }
function termActivationKey(e) { return e.key === "Enter" || e.key === " "; }
function wireVerseKeys(textEl) { textEl.addEventListener("keydown", function (e) {
  var s = e.target.closest(".v"); if (!s || e.shiftKey) return; if (e.target.closest("[data-term],[data-open],.single-note-btn,[data-otquote],[data-flag-skip],.flagged-card") && termActivationKey(e)) return;
  if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); moveVerseFocus(s, 1); } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); moveVerseFocus(s, -1); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); starVerse(+s.dataset.v); } }); }
function wireReadExtras(el, book) {
  var textEl = el.querySelector("#chapterText"); textEl.addEventListener("click", function (e) { var s = e.target.closest(".v"); if (s && !e.target.closest(".flagged-card") && !(s.classList && s.classList.contains("flagged-card"))) starVerse(+s.dataset.v); });
  wireVerseKeys(textEl);
  textEl.addEventListener("focusin", function (e) {
    var s = e.target.closest(".v"); if (!s) return; textEl.querySelectorAll(".v").forEach(function (x) { x.tabIndex = -1; }); s.tabIndex = 0; NTApp._lastFocusV = +s.dataset.v; syncVerseActionLabels(s.dataset.v);
  });
  wireReaderPrefs(el); NTApp.wireResumeScroll(); wireBottomBar(el); wireTransport(el); wireMiniBar(el);
  wireReadTail(el, book);
}
function wireStarredButtons(el) {
  el.querySelectorAll("[data-unfav]").forEach(function (b) { b.addEventListener("click", function () { var bk = NTApp.state.book, ch = NTApp.state.ch, v = +b.dataset.unfav; NTApp.toggleFav(bk, ch, v); NTApp.toast("Star removed", { undo: function () { NTApp.toggleFav(bk, ch, v); if (NTApp.state.book !== bk || NTApp.state.ch !== ch) { if (NTApp.updateBadges) NTApp.updateBadges(); return; } var uy = window.scrollY; NTApp.renderRead(); if (NTApp.updateBadges) NTApp.updateBadges(); window.scrollTo(0, uy); var ue = document.querySelector("#chapterText .v[data-v='" + v + "']"); if (ue) ue.focus({ preventScroll: true }); } }); var sy = window.scrollY; NTApp.renderRead(); if (NTApp.updateBadges) NTApp.updateBadges(); window.scrollTo(0, sy); var fe = document.querySelector("#chapterText .v[data-v='" + v + "']"); if (fe) fe.focus({ preventScroll: true }); }); });
  el.querySelectorAll("[data-copyfav]").forEach(function (b) { b.addEventListener("click", function () { copyRef(NTApp.state.book, NTApp.state.ch, +b.dataset.copyfav); }); });
}
function wireKeyCard(el, book) {
  var key = NTApp.parseRef(book.key); var kb = el.querySelector("#keyBtn");
  if (kb && key) kb.addEventListener("click", function () { var kc = el.querySelector("#keyCard"); if (kc) kc.hidden = !kc.hidden; });
  var kcBtn = el.querySelector("#keyCopy");
  if (kcBtn && key) kcBtn.addEventListener("click", function () { copyRef(key.book, key.ch, key.v); });
  var goBtn = el.querySelector("#keyGo");
  if (goBtn && key) goBtn.addEventListener("click", function () { NTApp.openBook(key.book, key.ch, key.v); });
  el.querySelectorAll("[data-xref]").forEach(function (b) { b.addEventListener("click", function () { var p = b.dataset.xref.split("|"); NTApp.openBook(p[0], +p[1], p[2] ? +p[2] : undefined); }); });
}
function moveVerseFocus(current, delta) {
  var all = Array.from(document.querySelectorAll("#chapterText .v")), next = all[all.indexOf(current) + delta]; if (next) next.focus();
} function syncListenBtns() { syncTransportUI(); }
function wireBottomBar(el) {
  el.querySelectorAll("[data-act]").forEach(function (b) { b.addEventListener("click", function () {
    if (b.dataset.act !== "listen" && NTApp.coReadActive && NTApp.coReadActive()) { if (NTApp.toast) NTApp.toast("Locked while co-read is on"); return; }
    if (b.dataset.act === "prev") stepChapter(-1); else if (b.dataset.act === "next") stepChapter(1);
    else if (b.dataset.act === "listen") { var top = el.querySelector("#speakBtn"); if (top) toggleSpeak(top); window.setTimeout(syncListenBtns, 30); }
    else if (b.dataset.act === "mark") { var nR = !NTApp.isRead(NTApp.state.book, NTApp.state.ch); NTApp.setRead(NTApp.state.book, NTApp.state.ch, nR); markReadToast(nR); NTApp.renderRead(); var mb = el.querySelector("[data-act='mark']"); if (mb) mb.focus(); }
  }); });
}
var READ_SPACING_PRESETS = { default: { lh: "std", ls: "normal", ws: "normal", para: "std", col: "std", tint: "none" }, relaxed: { lh: "loose", ls: "wide", ws: "wide", para: "loose", col: "narrow", tint: "warm" }, maximum: { lh: "loose", ls: "widest", ws: "widest", para: "loose", col: "narrow", tint: "cool" } };
function readPrefVal(key, allowed, dflt) { var v = (NTApp.S.ui || {})[key]; return allowed.indexOf(v) > -1 ? v : dflt; }
function syncReadPrefs() {
  var ui = NTApp.S.ui = NTApp.S.ui || {}, root = document.documentElement; var lh = readPrefVal("lh", ["compact", "std", "loose"], "std"), ls = readPrefVal("ls", ["normal", "wide", "widest"], "normal"), ws = readPrefVal("ws", ["normal", "wide", "widest"], "normal"), para = readPrefVal("para", ["compact", "std", "loose"], "std"), col = readPrefVal("col", ["narrow", "std", "wide"], "std"), tint = readPrefVal("tint", ["none", "warm", "cool"], "none");
  root.setAttribute("data-lh", lh); root.setAttribute("data-ls", ls); root.setAttribute("data-ws", ws); root.setAttribute("data-para", para); root.setAttribute("data-col", col); root.setAttribute("data-tint", tint); root.setAttribute("data-bold", ui.bold ? "1" : "0");
  document.querySelectorAll(".lhSelR").forEach(function (s) { s.value = lh; }); document.querySelectorAll(".lsSelR").forEach(function (s) { s.value = ls; }); document.querySelectorAll(".wsSelR").forEach(function (s) { s.value = ws; }); document.querySelectorAll(".paraSelR").forEach(function (s) { s.value = para; }); document.querySelectorAll(".colSelR").forEach(function (s) { s.value = col; }); document.querySelectorAll(".tintSelR").forEach(function (s) { s.value = tint; });
  document.querySelectorAll(".presetSelR").forEach(function (s) { s.value = READ_SPACING_PRESETS[ui.preset] ? ui.preset : ""; }); document.querySelectorAll(".boldChkR").forEach(function (c) { c.checked = !!ui.bold; });
}
NTApp.syncReadPrefs = syncReadPrefs;
function wireReaderPrefs(el) {
  syncReadPrefs();
  [["lhSelR", "lh"], ["lsSelR", "ls"], ["wsSelR", "ws"], ["paraSelR", "para"], ["colSelR", "col"], ["tintSelR", "tint"]].forEach(function (pair) { wirePrefSelect("." + pair[0], pair[1], "spacing"); });
  wirePresetSelect(); wirePrefCheck(".boldChkR", "bold");
  wireResetBtn();
  wirePrefSelect(".fontSelR", "font", "ui"); wirePrefSelect(".sizeSelR", "size", "ui");
  wirePrefSelect(".voiceSelR", "voiceURI", "voice"); wirePrefSelect(".rateSelR", "rate", "rate");
  wireMiscButtons();
  function wirePrefSelect(sel, key, mode) {
    el.querySelectorAll(sel).forEach(function (s) {
      if (mode === "voice") fillVoiceSelect(s);
      s.addEventListener("change", function () {
        NTApp.S.ui = NTApp.S.ui || {}; NTApp.S.ui[key] = mode === "rate" ? +s.value : s.value;
        if (mode === "spacing") { NTApp.S.ui.preset = ""; syncReadPrefs(); }
        if (mode === "ui") NTApp.applyUiPrefs();
        NTApp.persist();
      });
    });
  }
  function wirePresetSelect() {
    el.querySelectorAll(".presetSelR").forEach(function (s) {
      s.addEventListener("change", function () {
        NTApp.S.ui = NTApp.S.ui || {}; var p = READ_SPACING_PRESETS[s.value];
        if (p) { Object.keys(p).forEach(function (k) { NTApp.S.ui[k] = p[k]; }); NTApp.S.ui.preset = s.value; } else NTApp.S.ui.preset = "";
        syncReadPrefs(); NTApp.persist();
      });
    });
  }
  function wirePrefCheck(sel, key) {
    el.querySelectorAll(sel).forEach(function (c) {
      c.addEventListener("change", function () { NTApp.S.ui = NTApp.S.ui || {}; NTApp.S.ui[key] = c.checked; syncReadPrefs(); NTApp.persist(); });
    });
  }
  function wireResetBtn() {
    var resetBtn = el.querySelector("#resetReadBtn");
    if (resetBtn) resetBtn.addEventListener("click", function () {
      NTApp.S.ui = NTApp.S.ui || {}; var d = READ_SPACING_PRESETS.default;
      Object.keys(d).forEach(function (k) { NTApp.S.ui[k] = d[k]; });
      NTApp.S.ui.bold = false; NTApp.S.ui.preset = "default"; syncReadPrefs(); NTApp.persist();
      if (NTApp.toast) NTApp.toast("Reading spacing reset to defaults");
    });
  }
  function wireMiscButtons() {
    if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = function () { document.querySelectorAll(".voiceSelR").forEach(fillVoiceSelect); };
    var linkBtn = el.querySelector("#linkBtn");
    if (linkBtn) linkBtn.addEventListener("click", function () { gateMinorShare(function () { NTApp.copyText(window.location.href).then(function (ok) { NTApp.toast(ok ? "Link to this chapter copied" : "Copy failed in this browser"); }); }); });
    var printBtn = el.querySelector("#printBtn");
    if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
  }
}
function starVerse(v) {
  var bk = NTApp.state.book, ch = NTApp.state.ch; if (NTApp.coReadActive && NTApp.coReadActive()) { jumpToVerse(v); if (NTApp.toast) NTApp.toast("Co-read on: use Next turn to hand over - stars are locked while reading together"); return; }
  var added = NTApp.toggleFav(bk, ch, v); var ref = NTApp.refText(bk, ch, v);
  NTApp.toast(added ? ref + " starred - added to flashcards" : ref + " star removed", { undo: function () { NTApp.toggleFav(bk, ch, v); var uy = window.scrollY; NTApp.renderRead(); if (NTApp.updateBadges) NTApp.updateBadges(); window.scrollTo(0, uy); var ue = document.querySelector("#chapterText .v[data-v='" + v + "']"); if (ue) ue.focus({ preventScroll: true }); } });
  var sy = window.scrollY; NTApp.renderRead(); if (NTApp.updateBadges) NTApp.updateBadges(); window.scrollTo(0, sy);
  var el2 = document.querySelector("#chapterText .v[data-v='" + v + "']"); if (el2) el2.focus({ preventScroll: true }); }
function copyChapter() { var vs = NTApp.verses(NTApp.state.book, NTApp.state.ch); if (minorBandActive()) { var fkSet = flaggedKeySet(); for (var fkV in vs) { if (fkSet.has(flaggedKey(NTApp.state.book, NTApp.state.ch, +fkV))) { NTApp.toast("Copy chapter blocked - this chapter has a flagged verse"); return; } } } gateMinorShare(function () { var title = NTApp.bookById(NTApp.state.book).name + " " + NTApp.state.ch; var lines = Object.keys(vs).map(Number).sort(function (a, b) { return a - b; }).map(function (v) { return v + ". " + vs[String(v)]; }); var text = title + " (Berean Standard Bible)\n\n" + lines.join("\n"); NTApp.copyText(text).then(function (ok) { NTApp.toast(ok ? "Chapter copied" : "Copy failed in this browser - long-press the text to select it instead"); }); }); }
function copyRef(bookId, ch, v) { if (minorBandActive() && flaggedKeySet().has(flaggedKey(bookId, ch, +v))) { NTApp.toast("Copy verse blocked - this verse is flagged; ask a grown-up"); return; } gateMinorShare(function () { var text = NTApp.refText(bookId, ch, v) + " - " + NTApp.verseText(bookId, ch, v) + " (Berean Standard Bible)"; NTApp.copyText(text).then(function (ok) { NTApp.toast(ok ? "Verse copied" : "Copy failed in this browser - long-press to select the text instead"); }); }); }
function clearSpeakHighlight() { document.querySelectorAll("#chapterText .v.vspeaking").forEach(function (s) { s.classList.remove("vspeaking"); }); document.querySelectorAll("#chapterText .vword-on").forEach(function (s) { s.classList.remove("vword-on"); }); }
var W = { els: [], lens: [], starts: [], spoken: "", v: 0, on: -1 };
function ensureWordStyle() { if (document.getElementById("wordStyle")) return; var s = document.createElement("style"); s.id = "wordStyle"; s.textContent = "#chapterText .vword-on{background:var(--accent);color:var(--accent-ink,#fff);border-radius:3px}"; (document.head || document.documentElement).appendChild(s); }
function boundarySupported() { try { var P = window.SpeechSynthesisUtterance; return !!(P && P.prototype && "onboundary" in P.prototype); } catch (e) { return false; } }
function wordSkipEl(n) { var c = typeof n.className === "string" ? n.className : ""; return /(^| )(vnum|xrefs|vcompare|single-note-btn|vnote-single|easy-sym)( |$)/.test(c) || n.hidden || (n.hasAttribute && n.hasAttribute("data-otquote")); }
function collectWordText(node, out) { for (var i = 0; i < node.childNodes.length; i++) { var n = node.childNodes[i]; if (n.nodeType === 3) out.push(n); else if (n.nodeType === 1 && !wordSkipEl(n)) collectWordText(n, out); } }
function unwrapWords() { if (!W.els.length) return; var els = W.els; W.els = []; W.lens = []; W.starts = []; W.spoken = ""; W.v = 0; W.on = -1; try { els.forEach(function (s) { if (s.parentNode) s.parentNode.replaceChild(document.createTextNode(s.textContent), s); }); } catch (e) { /* element replaced by re-render: no-op */ } }
function wrapVerseWords(v) {
  unwrapWords(); if (!boundarySupported()) return ""; var el = document.querySelector("#chapterText .v[data-v='" + v + "']"); if (!el) return ""; var nodes = []; collectWordText(el, nodes); if (!nodes.length) return "";
  ensureWordStyle(); var words = [], lens = [], starts = [], pos = 0;
  nodes.forEach(function (node) { if (!node.parentNode || !/\S/.test(node.textContent)) return; var frag = document.createDocumentFragment(), parts = node.textContent.split(/(\s+)/); parts.forEach(function (p) { if (!p || /^\s+$/.test(p)) { if (p) frag.appendChild(document.createTextNode(p)); return; } var sp = document.createElement("span"); sp.className = "vword"; sp.textContent = p; sp.setAttribute("data-w", String(words.length)); words.push(p); lens.push(p.length); starts.push(pos); pos += p.length + 1; W.els.push(sp); frag.appendChild(sp); }); node.parentNode.replaceChild(frag, node); });
  if (!W.els.length) return ""; W.lens = lens; W.starts = starts; W.spoken = words.join(" "); W.v = v; W.on = -1; return W.spoken;
}
function highlightWordAt(ci) {
  if (typeof ci !== "number" || !W.els.length) return; var idx = W.starts.length - 1;
  for (var i = 0; i < W.starts.length; i++) { if (ci < W.starts[i] + W.lens[i]) { idx = i; break; } }
  if (idx === W.on) return; if (W.on >= 0 && W.els[W.on]) W.els[W.on].classList.remove("vword-on"); W.on = idx; if (W.els[idx]) W.els[idx].classList.add("vword-on");
}
function haltListen(clearPos) { speakSeq++; if (window.speechSynthesis) window.speechSynthesis.cancel(); if (LS.timer) { clearTimeout(LS.timer); LS.timer = null; }
  if (clearPos) { LS.playing = false; LS.paused = false; LS.list = []; LS.idx = 0; LS.endAtChapter = false; clearSpeakHighlight(); } unwrapWords(); wlRelease(); }
function syncMediaState() { try { if ("mediaSession" in navigator) navigator.mediaSession.playbackState = LS.paused ? "paused" : (LS.playing ? "playing" : "none"); } catch (e) { /* unsupported */ } }
function pickSpeakVoice() { var uri = (NTApp.S.ui || {}).voiceURI;
  if (!window.speechSynthesis) return null; var voices = window.speechSynthesis.getVoices() || [];
  for (var i = 0; i < voices.length; i++) if (voices[i].voiceURI === uri) return voices[i]; var local = voices.filter(function (v) { return v.localService; }); return local.filter(function (v) { return /^en/i.test(v.lang); })[0] || local[0] || null; }
function markSpeakVerse(v) { clearSpeakHighlight(); var el = document.querySelector("#chapterText .v[data-v='" + v + "']");
  if (!el) return; el.classList.add("vspeaking"); var r = el.getBoundingClientRect();
  if (r.bottom < 90 || r.top > window.innerHeight - 90) el.scrollIntoView({ block: "center" }); }
function chapterVerseList(startV) { var vs = NTApp.verses(NTApp.state.book, NTApp.state.ch);
  var list = Object.keys(vs).sort(function (a, b) { return +a - +b; }).map(function (v) { return { v: +v, text: vs[v] }; }); if (minorBandActive()) { var flSet = flaggedKeySet(); list = list.filter(function (x) { return !flSet.has(flaggedKey(NTApp.state.book, NTApp.state.ch, x.v)); }); } var i = 0; while (i < list.length && list[i].v < (startV || 1)) i++; return list.slice(i); }
function speakAdvance(list, i, btn, seq) { if (seq !== speakSeq) return; if (i + 1 < list.length) speakVerseList(list, i + 1, btn, seq); else handleChapterEnd(); }
function handleChapterEnd() { if (LS.endAtChapter || ((NTApp.S.ui || {}).autoNext && nextPos())) {
    if (LS.endAtChapter) { stopSpeech(); return; } var n = nextPos(); NTApp.state.book = n.book; NTApp.state.ch = n.ch;
    NTApp.S.last = { book: n.book, ch: n.ch }; NTApp.persist(); NTApp.state._wantResume = true; NTApp.renderRead(); var btn = document.getElementById("speakBtn"); if (btn) startListen(btn, 1); } else stopSpeech(); }
function speakVerseList(list, i, btn, seq) {
  if (seq !== speakSeq) return;
  if (i >= list.length) { handleChapterEnd(); return; }
  LS.idx = i; LS.playing = true; LS.paused = false; var item = list[i]; var spoken = wrapVerseWords(item.v); var u = new SpeechSynthesisUtterance(spoken || item.text);
  var voice = pickSpeakVoice(); if (voice) u.voice = voice; u.rate = (NTApp.S.ui || {}).rate || 0.95; u.onstart = function () { if (seq === speakSeq) { markSpeakVerse(item.v); syncTransportUI(btn); } };
  u.onboundary = function (e) { if (seq === speakSeq) highlightWordAt(e && e.charIndex); };
  u.onend = function () { speakAdvance(list, i, btn, seq); }; u.onerror = function () { speakAdvance(list, i, btn, seq); }; window.speechSynthesis.speak(u);
  /* Fallback highlight if onstart never fires (known Chrome stall): mark after 1.5s if this verse is still the one playing. */ window.setTimeout(function () { if (seq === speakSeq && document.querySelector(".vspeaking") === null) markSpeakVerse(item.v); }, 1500); syncTransportUI(btn); }
function startListen(btn, startV) {
  if (!window.speechSynthesis) { NTApp.toast("Read-aloud is not available in this browser"); return; }
  LS.list = chapterVerseList(startV); LS.idx = 0;
  if (!LS.list.length) { NTApp.toast("No verses to listen to here"); return; }
  window.speechSynthesis.cancel(); speakSeq++; LS.playing = true; LS.paused = false; armSleepTimer(); updateMediaMeta(); syncTransportUI(btn); speakVerseList(LS.list, 0, btn, speakSeq); wlRequest();
}
function pauseListen() {
  if (!LS.playing || LS.paused) return; speakSeq++; if (window.speechSynthesis) window.speechSynthesis.cancel(); if (LS.timer) { clearTimeout(LS.timer); LS.timer = null; } LS.playing = false; LS.paused = true; wlRelease(); unwrapWords(); var cur = LS.list[LS.idx]; if (cur) markSpeakVerse(cur.v); syncTransportUI();
}
function resumeListen(btn) {
  if (!LS.paused || !LS.list.length) return; speakSeq++; LS.playing = true; LS.paused = false; armSleepTimer(); syncTransportUI(btn); speakVerseList(LS.list, LS.idx, btn, speakSeq); wlRequest();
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
  return [["off", rT("read.sleepOff", "Off")], ["10", rT("read.sleep10", "10 min")], ["20", rT("read.sleep20", "20 min")], ["30", rT("read.sleep30", "30 min")], ["chapter", rT("read.sleepEnd", "End of chapter")]].map(function (o) { return "<option value='" + o[0] + "'" + (o[0] === cur ? " selected" : "") + ">" + o[1] + "</option>"; }).join("");
}
function updateMediaMeta() {
  try {
    if (!("mediaSession" in navigator)) return;
    if (typeof MediaMetadata === "undefined") return; navigator.mediaSession.metadata = new MediaMetadata({ title: NTApp.bookById(NTApp.state.book).name + " " + NTApp.state.ch, artist: "NT Atlas" });
  } catch (e) { /* unsupported */ }
}
function syncTransportUI(btn) {
  var label = LS.paused ? rT("action.resume", "Resume") : (LS.playing ? rT("action.pause", "Pause") : rT("action.listen", "Listen")); [btn || document.getElementById("speakBtn"), document.getElementById("listenBarBtn")].forEach(function (el) {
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
  var h = "<option value=''>" + rT("read.defaultVoice", "Default voice") + "</option>"; voices.sort(function (a, b) { return (b.localService ? 1 : 0) - (a.localService ? 1 : 0); });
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
        "<button type='button' class='btn' data-privnote='" + i + "' aria-pressed='" + (n.sensitive === true) + "' aria-label='Mark note from " + NTApp.esc(when) + (n.sensitive === true ? " not private" : " private") + "'>Private</button>" +
        "<button type='button' class='btn' data-delnote='" + i + "' aria-label='Delete note from " + NTApp.esc(when) + "'>Delete</button></div>";
    });
  }
  var bk = NTApp.bookById(NTApp.state.book); h += "<p><textarea id='chNoteText' rows='3' style='width:100%' placeholder='What stood out in " +
    NTApp.esc((bk ? bk.name : NTApp.state.book) + " " + NTApp.state.ch) + "? (saved with the date)' aria-label='New note on this chapter'></textarea></p>" +
    "<p><button type='button' class='btn primary' id='chNoteAdd'>Add note</button></p></div>"; return h;
}
function wirePrivNotes(el) { el.querySelectorAll("[data-privnote]").forEach(function (b) { b.addEventListener("click", function () { var cur = NTApp.chNotesFor(NTApp.state.book, NTApp.state.ch)[+b.dataset.privnote]; var id = NTApp.state.book + "|" + NTApp.state.ch + "|" + b.dataset.privnote; if (NTApp.setEntrySensitive(id, !(cur && cur.sensitive === true))) { var sy = window.scrollY; NTApp.renderRead(); window.scrollTo(0, sy); NTApp.toast(cur && cur.sensitive ? "Note no longer private" : "Note marked private - left out of exports by default"); } }); }); }
function wireDelNotes(el) { el.querySelectorAll("[data-delnote]").forEach(function (b) { b.addEventListener("click", function () {
  var key = NTApp.chKey(NTApp.state.book, NTApp.state.ch); var list = NTApp.S.chNotes[key] || []; var idx = +b.dataset.delnote, removed = list[idx]; list.splice(idx, 1);
  if (list.length) NTApp.S.chNotes[key] = list; else delete NTApp.S.chNotes[key]; NTApp.persist(); var sy2 = window.scrollY; NTApp.renderRead(); window.scrollTo(0, sy2); NTApp.toast("Note deleted", { undo: function () { if (removed === undefined) return; NTApp.S.chNotes = NTApp.S.chNotes || {}; var cur = NTApp.S.chNotes[key] || (NTApp.S.chNotes[key] = []); cur.splice(Math.min(idx, cur.length), 0, removed); NTApp.persist(); var sy3 = window.scrollY; NTApp.renderRead(); window.scrollTo(0, sy3); } });
}); }); }
function wireChNotes(el) { var add = el.querySelector("#chNoteAdd");
  if (add) add.addEventListener("click", function () {
    if (NTApp.coReadActive && NTApp.coReadActive()) { if (NTApp.toast) NTApp.toast("Locked while co-read is on"); return; }
    var box = el.querySelector("#chNoteText"); var text = box ? box.value.trim() : "";
    if (!text) { NTApp.toast("Write a note first"); return; }
    NTApp.S.chNotes = NTApp.S.chNotes || {}; var key = NTApp.chKey(NTApp.state.book, NTApp.state.ch); NTApp.S.chNotes[key] = NTApp.S.chNotes[key] || [];
    while (NTApp.S.chNotes[key].length >= 50) NTApp.S.chNotes[key].shift(); NTApp.S.chNotes[key].push({ t: Date.now(), x: text.slice(0, 2000) }); NTApp.persist(); NTApp.recordActivity(); var sy = window.scrollY; NTApp.renderRead(); window.scrollTo(0, sy); NTApp.toast("Note saved on this chapter");
  }); wirePrivNotes(el); wireDelNotes(el);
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
function onProgScroll() { window.clearTimeout(progTimer); progTimer = window.setTimeout(function () { saveExactResume(); updateChapProgress(); updateMiniBar(); }, 250); }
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
/* US-043 sticky mini-contents + US-044 find/go-to-verse. Find choice: transient .find-hit ring on the verse span + jump per occurrence, counted on raw verse text — never <mark> surgery inside term buttons/xref chips. Tracking reuses the progTimer scroll debounce (onProgScroll). */
var miniSecs = [], miniIdx = -1, findHitsArr = [], findIdx = 0, findStepped = false;
function secLabel(s) { return s.title || "From verse " + s.start; }
function currentSectionIdx(secs, v) { if (!secs || !secs.length) return -1; if (!v) return 0; var idx = 0; secs.forEach(function (s, i) { if (s.start <= v) idx = i; }); return idx; }
function miniBarHtml() {
  miniSecs = NTApp.sections(NTApp.state.book, NTApp.state.ch); miniIdx = -1; var first = miniSecs[0] || { title: "", start: 1, end: 1 };
  var items = miniSecs.map(function (s) { return "<li><button type='button' class='btn mini-sec-btn' data-mini-sec='sec-" + NTApp.state.book + "-" + NTApp.state.ch + "-" + s.start + "' data-mini-start='" + s.start + "'>" + NTApp.esc(secLabel(s)) + " <span class='muted'>vv. " + s.start + "-" + s.end + "</span></button></li>"; }).join("");
  return "<div class='mini-bar no-print' id='miniBar' aria-live='off'><span class='mini-cur' id='miniCur' aria-label='" + rT("read.currentSectionPre", "Current section: ") + NTApp.esc(secLabel(first)) + rT("read.currentSectionMid", ", verses ") + first.start + rT("read.currentSectionTo", " to ") + first.end + "'><span class='mini-cur-txt'>" + NTApp.esc(secLabel(first)) + "</span></span><button type='button' class='btn' id='miniFindBtn'>" + rT("read.find", "Find") + "</button><details class='mini-contents' id='miniContents'><summary class='btn mini-contents-sum'>" + rT("read.contents", "Contents") + "</summary><nav class='mini-list' aria-label='" + rT("read.sectionsAria", "Sections in this chapter") + "'><ul>" + items + "</ul></nav></details></div>";
}
function findBarHtml() {
  findHitsArr = []; findIdx = 0; findStepped = false; var vs = NTApp.verses(NTApp.state.book, NTApp.state.ch), ks = Object.keys(vs).map(Number), maxV = ks.length ? Math.max.apply(null, ks) : 0;
  return "<div class='find-bar no-print' id='findBar'><label class='muted' for='findInput'>" + rT("read.findInChapter", "Find in chapter") + "</label><input type='text' id='findInput' class='find-input' placeholder='" + rT("read.findPlaceholder", "Word or phrase") + "' autocomplete='off'>" +
    "<button type='button' class='btn' id='findPrev' data-find-dir='-1' disabled aria-label='" + rT("read.prevMatch", "Previous match") + "'>" + rT("read.prevShort", "Prev") + "</button><button type='button' class='btn' id='findNext' data-find-dir='1' disabled aria-label='" + rT("read.nextMatch", "Next match") + "'>" + rT("action.next", "Next") + "</button><span class='find-count muted' id='findCount' aria-live='polite'></span>" +
    "<label class='muted' for='gotoVerse'>" + rT("read.verseLabel", "Verse") + "</label><input type='number' id='gotoVerse' class='goto-input' min='1' max='" + maxV + "' inputmode='numeric' placeholder='" + maxV + "' aria-label='" + rT("read.goToVerseAriaPre", "Go to verse number, 1 to ") + maxV + "'><button type='button' class='btn' id='gotoVerseBtn'>" + rT("read.goToVerse", "Go to verse") + "</button><span class='goto-hint muted' id='gotoHint' aria-live='polite'>" + rT("read.escClearsFind", "Esc clears Find.") + "</span></div>";
}
function verseEl(v) { return document.querySelector("#chapterText .v[data-v='" + v + "']"); }
function jumpToVerse(v) { var t = verseEl(v); if (!t) return false; t.scrollIntoView({ block: "center" }); t.focus({ preventScroll: true }); return true; }
function jumpToSection(id, v) { var t = document.getElementById(id); if (t) { t.tabIndex = -1; t.scrollIntoView({ block: "start" }); t.focus({ preventScroll: true }); return; } jumpToVerse(v); }
function updateMiniBar() {
  var bar = document.getElementById("miniBar"); if (!bar || !miniSecs.length) return; var fv0 = scanVerses(verseEls()).first; if (fv0 === null) return; var idx = currentSectionIdx(miniSecs, fv0); if (idx === miniIdx) return; miniIdx = idx; var sec = miniSecs[idx], cur = document.getElementById("miniCur"); if (!cur) return;
  cur.setAttribute("aria-label", rT("read.currentSectionPre", "Current section: ") + secLabel(sec) + rT("read.currentSectionMid", ", verses ") + sec.start + rT("read.currentSectionTo", " to ") + sec.end); var t = cur.querySelector(".mini-cur-txt"); if (t) t.textContent = secLabel(sec);
  bar.querySelectorAll("[data-mini-sec]").forEach(function (b) { if (+b.dataset.miniStart === sec.start) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
}
function countOcc(text, q) { q = String(q || "").trim().toLowerCase(); if (!q) return 0; var hay = String(text || "").toLowerCase(), n = 0, at = hay.indexOf(q); while (at !== -1) { n++; at = hay.indexOf(q, at + q.length); } return n; }
function findHitsFor(q) { var vs = NTApp.verses(NTApp.state.book, NTApp.state.ch), out = []; Object.keys(vs).map(Number).sort(function (a, b) { return a - b; }).forEach(function (v) { var n = countOcc(vs[String(v)], q); for (var i = 0; i < n; i++) out.push(v); }); return out; }
function findCountEl() { return document.getElementById("findCount"); } function setFindNav(on) { ["findPrev", "findNext"].forEach(function (id) { var b = document.getElementById(id); if (b) b.disabled = !on; }); }
function clearFindHits() { document.querySelectorAll("#chapterText .find-hit, #chapterText .find-hit-current").forEach(function (s) { s.classList.remove("find-hit", "find-hit-current"); }); }
function markFindCurrent() { clearFindHits(); var seen = {}; findHitsArr.forEach(function (v) { if (!seen[v]) { seen[v] = 1; var el = verseEl(v); if (el) el.classList.add("find-hit"); } }); var cur = verseEl(findHitsArr[findIdx]); if (cur) cur.classList.add("find-hit-current"); }
function applyFind() {
  var inp = document.getElementById("findInput"), q = inp ? inp.value.trim() : "", cnt = findCountEl(); findHitsArr = findHitsFor(q); findStepped = false; setFindNav(!!findHitsArr.length); if (!findHitsArr.length) { clearFindHits(); if (cnt) cnt.textContent = q ? "No matches" : ""; return; }
  var fv = scanVerses(verseEls()).first; findIdx = 0; while (findIdx < findHitsArr.length && findHitsArr[findIdx] < fv) findIdx++; if (findIdx >= findHitsArr.length) findIdx = 0; markFindCurrent(); if (cnt) cnt.textContent = findHitsArr.length + (findHitsArr.length === 1 ? " match" : " matches");
}
function gotoFindHit() { var el = verseEl(findHitsArr[findIdx]); if (!el) return; markFindCurrent(); el.scrollIntoView({ block: "center" }); el.focus({ preventScroll: true }); var cnt = findCountEl(); if (cnt) cnt.textContent = (findIdx + 1) + " of " + findHitsArr.length + " matches"; }
function stepFind(dir) { if (!findHitsArr.length) return; if (findStepped) findIdx = (findIdx + dir + findHitsArr.length) % findHitsArr.length; else if (dir < 0) findIdx = (findIdx - 1 + findHitsArr.length) % findHitsArr.length; findStepped = true; gotoFindHit(); }
function clearFind() { var inp = document.getElementById("findInput"); if (inp) inp.value = ""; findHitsArr = []; findIdx = 0; findStepped = false; clearFindHits(); setFindNav(false); var cnt = findCountEl(); if (cnt) cnt.textContent = ""; }
function gotoVerse() {
  var inp = document.getElementById("gotoVerse"), hint = document.getElementById("gotoHint"), raw = inp ? inp.value.trim() : "", v = parseInt(raw, 10);
  if (!raw || !/^\d+$/.test(raw) || !isFinite(v) || !NTApp.verseExists(NTApp.state.book, NTApp.state.ch, v)) { if (hint) hint.textContent = raw ? "Verse " + NTApp.esc(raw) + " is not in this chapter." : "Enter a verse number."; if (inp) inp.setAttribute("aria-invalid", "true"); return; }
  if (inp) inp.removeAttribute("aria-invalid"); if (hint) hint.textContent = rT("read.escClearsFind", "Esc clears Find."); jumpToVerse(v);
}
function syncVerseActionLabels(v) { var ref = NTApp.refText(NTApp.state.book, NTApp.state.ch, +v); var hl = document.getElementById("hlVerseBtn"), bm = document.getElementById("bmVerseBtn"); if (hl) { hl.setAttribute("aria-label", rT("read.highlightFocusedVersePre", "Highlight focused verse ") + ref); hl.setAttribute("aria-pressed", NTApp.isHighlighted && NTApp.isHighlighted(NTApp.state.book, NTApp.state.ch, +v) ? "true" : "false"); } if (bm) { bm.setAttribute("aria-label", rT("read.bookmarkFocusedVersePre", "Bookmark focused verse ") + ref); bm.setAttribute("aria-pressed", NTApp.isBookmarked && NTApp.isBookmarked(NTApp.state.book, NTApp.state.ch, +v) ? "true" : "false"); } }
function wireRulerBtn(el) { var rb = el.querySelector("#rulerBtn"); if (!rb) return; if (NTApp.rulerOn && NTApp.rulerOn()) rb.setAttribute("aria-pressed", "true"); rb.addEventListener("click", function () { rb.setAttribute("aria-pressed", NTApp.toggleRuler && NTApp.toggleRuler() ? "true" : "false"); }); }
function wireEasyReadBtn(el) { var b = el.querySelector("#easyReadBtn"); if (!b) return; b.setAttribute("aria-pressed", (NTApp.S.ui || {}).easyRead ? "true" : "false"); b.addEventListener("click", function () { var on = !((NTApp.S.ui || {}).easyRead); if (on && NTApp.state.book !== "JHN") { NTApp.toast("Easy-read pilot covers John first"); return; } NTApp.setEasyRead(on); NTApp.toast(on ? "Easy-read on (John pilot)" : "Easy-read off"); var sy = window.scrollY; NTApp.renderRead(); window.scrollTo(0, sy); var nb = document.getElementById("easyReadBtn"); if (nb) nb.focus({ preventScroll: true }); }); }
function wireBrailleBtn(el) { var b = el.querySelector("#brailleBtn"); if (!b) return; b.setAttribute("aria-pressed", brailleActive() ? "true" : "false"); b.addEventListener("click", function () { var on = !brailleActive(); NTApp.setBraille(on); NTApp.toast(on ? "Braille mode on" : "Braille mode off"); var sy = window.scrollY; NTApp.renderRead(); window.scrollTo(0, sy); var nb = document.getElementById("brailleBtn"); if (nb) nb.focus({ preventScroll: true }); }); }
function wireCompareBtn(el) { var b = el.querySelector("#compareBtn"); if (!b || !NTApp.setCompareKJV || !NTApp.compareKJVOn) return; b.setAttribute("aria-pressed", NTApp.compareKJVOn() ? "true" : "false"); b.addEventListener("click", function () { var on = !NTApp.compareKJVOn(); NTApp.setCompareKJV(on); if (NTApp.toast) NTApp.toast(on ? "Compare KJV on (pilot verses only)" : "Compare KJV off"); var sy = window.scrollY; NTApp.renderRead(); window.scrollTo(0, sy); var nb = document.getElementById("compareBtn"); if (nb) nb.focus({ preventScroll: true }); }); }
function wirePrintControls(el) { var pb = el.querySelector("#printTextBtn"); if (pb) pb.addEventListener("click", function () { if (!NTApp.printChapterTextOnly) NTApp.toast("Could not print text only"); else NTApp.printChapterTextOnly(); }); wirePipGuard(el); var pc = el.querySelector("#printCoversChk"); if (!pc) return; pc.checked = !!((NTApp.S.ui || {}).printCovers); pc.addEventListener("change", function () { if (NTApp.setPrintCovers) NTApp.setPrintCovers(pc.checked); else { NTApp.S.ui = NTApp.S.ui || {}; NTApp.S.ui.printCovers = pc.checked; if (NTApp.persist) NTApp.persist(); } }); } function wirePipGuard(el) { var b = el.querySelector("[data-pip-open]"); if (b) b.addEventListener("click", function () { if (typeof NTApp.openPipReader !== "function" && NTApp.toast) NTApp.toast("Loading the floating reader… try again in a moment"); }); }
function wireVerseActions(el) { ["hlVerseBtn", "bmVerseBtn"].forEach(function (id) { var b = el.querySelector("#" + id); if (!b) return; b.addEventListener("click", function () { var v = NTApp._lastFocusV || 1; var bk = NTApp.state.book, ch = NTApp.state.ch; if (id === "hlVerseBtn" && NTApp.toggleHighlight) { var prev = NTApp.highlightColor ? NTApp.highlightColor(bk, ch, v) : null; var on = NTApp.toggleHighlight(bk, ch, v); NTApp.toast(on ? "Highlighted " + NTApp.refText(bk, ch, v) : "Highlight removed: " + NTApp.refText(bk, ch, v), { undo: function () { if (NTApp.setHighlightColor) NTApp.setHighlightColor(bk, ch, v, prev); else NTApp.toggleHighlight(bk, ch, v); var uy = window.scrollY; NTApp.renderRead(); window.scrollTo(0, uy); var ne = document.querySelector(".v[data-v='" + v + "']"); if (ne) ne.focus({ preventScroll: true }); syncVerseActionLabels(v); } }); var sy = window.scrollY; NTApp.renderRead(); window.scrollTo(0, sy); var nv = document.querySelector(".v[data-v='" + v + "']"); if (nv) nv.focus({ preventScroll: true }); syncVerseActionLabels(v); } else if (NTApp.toggleBookmark) { var bm = NTApp.toggleBookmark(bk, ch, v); NTApp.toast(bm ? "Bookmarked " + NTApp.refText(bk, ch, v) : "Bookmark removed: " + NTApp.refText(bk, ch, v), { undo: function () { NTApp.toggleBookmark(bk, ch, v); syncVerseActionLabels(v); } }); syncVerseActionLabels(v); } }); }); }
function wireMiniBar(el) {
  el.querySelectorAll("[data-mini-sec]").forEach(function (b) { b.addEventListener("click", function () { jumpToSection(b.dataset.miniSec, +b.dataset.miniStart); var d = el.querySelector("#miniContents"); if (d) d.open = false; }); });
  var fb = el.querySelector("#miniFindBtn"); if (fb) fb.addEventListener("click", function () { var bar = el.querySelector("#findBar"), inp = el.querySelector("#findInput"); if (bar) bar.scrollIntoView({ block: "start" }); if (inp) inp.focus({ preventScroll: true }); });
  wireMiniFind(el);
}
function wireMiniFind(el) {
  var fi = el.querySelector("#findInput"); if (fi) { var ft = null; fi.addEventListener("input", function () { window.clearTimeout(ft); ft = window.setTimeout(applyFind, 300); }); }
  if (fi) fi.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); stepFind(1); } });
  el.querySelectorAll("[data-find-dir]").forEach(function (b) { b.addEventListener("click", function () { stepFind(+b.dataset.findDir); }); });
  var bar = el.querySelector("#findBar"); if (bar) bar.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); clearFind(); var i2 = el.querySelector("#findInput"); if (i2) i2.focus(); } });
  var gv = el.querySelector("#gotoVerse"); if (gv) gv.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); gotoVerse(); } });
  var gb = el.querySelector("#gotoVerseBtn"); if (gb) gb.addEventListener("click", gotoVerse);
}
NTApp._progHelpers = { scanVerses: scanVerses, progPct: progPct, progLabel: progLabel, saveExactResume: saveExactResume, hashExplicitVerse: hashExplicitVerse, updateChapProgress: updateChapProgress, resumeEligible: resumeEligible, resumeParts: resumeParts, resumeSameAs: resumeSameAs, resumeSaveBlocked: resumeSaveBlocked, applyResumeScroll: applyResumeScroll, doResumeScroll: doResumeScroll, currentSectionIdx: currentSectionIdx, countOcc: countOcc, findHitsFor: findHitsFor, updateMiniBar: updateMiniBar };
NTApp.renderRead = function () {
  NTApp.markVisited(NTApp.state.book, NTApp.state.ch); NTApp.recordActivity(); NTApp.pushRecent(NTApp.state.book, NTApp.state.ch);
  if (NTApp.updateOverallProgress) NTApp.updateOverallProgress(); var el = document.getElementById("view-read");
  var book = NTApp.bookById(NTApp.state.book); var chs = NTApp.chapterCount(NTApp.state.book); el.innerHTML = "<h2 tabindex='-1'>" + rT("view.read", "Read") + ": " + NTApp.esc(book.name) + " " + NTApp.state.ch + "</h2>" + (NTApp.chapterHeadArt && !brailleActive() ? NTApp.chapterHeadArt(NTApp.state.book, NTApp.state.ch) : "") +
    chapterControls(book, chs) + navRow() + chapProgHtml() + miniBarHtml() + coReadBarHtml() + chapterIntroCard(book) + (NTApp.verseNotesCard ? NTApp.verseNotesCard() : "") + findBarHtml() + chapterTextCard() + (NTApp.chapterQuizHtml ? NTApp.chapterQuizHtml() : "") +
    (NTApp.contextCardHtml ? NTApp.contextCardHtml(book) : "") + chNotesCard() +
    "<div class='two'>" + aboutCard(book) + scholarsCard(book) + "</div>" +
    keyVerseCard(book) + starredCard() + nextTeaserCard() + bottomBarHtml();
  if (NTApp.applyUiPrefs) NTApp.applyUiPrefs(); wireRead(el, book); wireVerseActions(el); wireRulerBtn(el); wireEasyReadBtn(el); wireBrailleBtn(el); wireCompareBtn(el); wirePrintControls(el); wireCoRead(el); if (NTApp.wireChapterQuiz) NTApp.wireChapterQuiz(el); if (NTApp.wireOpenChips) NTApp.wireOpenChips(el); NTApp.restoreResume(); updateChapProgress(); updateMiniBar();
};
/* US-237: wake lock while listening + resume sync on foreground return. */
var wlSentinel = null, wlGen = 0;
function wlRequest() { if (!navigator.wakeLock || wlSentinel) return; var gen = ++wlGen;
  navigator.wakeLock.request('screen').then(function (s) { if (gen !== wlGen || !LS.playing) { try { s.release(); } catch (e) { /* already gone */ } return; } wlSentinel = s; s.addEventListener('release', function () { if (wlSentinel === s) wlSentinel = null; if (LS.playing && document.visibilityState !== "hidden") wlRequest(); }); }).catch(function () { /* unsupported/denied: silent */ });
}
function wlRelease() { wlGen++; if (!wlSentinel) return; var s = wlSentinel; wlSentinel = null; try { s.release(); } catch (e) { /* already released */ } }
function wlOnVisible() { if (document.visibilityState && document.visibilityState !== "visible") return; if (LS.playing) wlRequest(); if (!LS.paused || !LS.list || !LS.list[LS.idx]) return; markSpeakVerse(LS.list[LS.idx].v); syncTransportUI(); } if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("visibilitychange", wlOnVisible);
if (typeof window !== "undefined" && window.addEventListener) { window.addEventListener("pageshow", wlOnVisible); window.addEventListener("pagehide", wlRelease); } /* US-109 co-read bar+wire (session logic in state.js; voice answer deferred, typed only). */
function coReadWho(t) { return t === "child" ? "Child" : "Parent"; }
function coReadBarHtml() { var r = NTApp.coReadSession ? NTApp.coReadSession() : null; var gated = !!(NTApp.coReadExitGated && NTApp.coReadExitGated()); if (!r || !r.active) return "<div class='card no-print' id='coReadBar'><h3>Read together</h3><p class='muted'>Co-read: parent and child take turns reading aloud, verse by verse, then answer one discussion prompt in their own words. " + (gated ? "Exit needs the guardian PIN." : "No guardian PIN is set, so exit is a plain labelled exit with no PIN protection.") + "</p><button type='button' class='btn' id='coReadStart'>Start co-read</button></div>"; var ref = NTApp.refText(r.book || NTApp.state.book, r.ch || NTApp.state.ch, r.verse); return "<div class='card no-print' id='coReadBar' aria-live='polite'><h3>Read together - in progress</h3><p><strong>Your turn, " + coReadWho(r.turn) + " narrator.</strong> <span class='muted'>Now at " + NTApp.esc(ref) + ". Turns so far: Parent " + r.turns.parent + ", Child " + r.turns.child + ". Stars, chapter switching and notes are locked in this view while co-read is on.</span></p><p><button type='button' class='btn primary' id='coReadNext'>Next turn - hand over to " + coReadWho(r.turn === "child" ? "parent" : "child") + "</button></p><p>" + NTApp.esc(r.prompt) + "</p><p><label class='muted' for='coReadAnswer'>Answer in your own words (type it here)</label> <input type='text' id='coReadAnswer' maxlength='500' value='" + NTApp.esc(r.promptAnswer || "") + "'> <button type='button' class='btn' id='coReadSaveAnswer'>Save answer</button></p>" + (gated ? "<p><label class='muted' for='coReadPin'>Guardian PIN to exit</label> <input id='coReadPin' type='password' autocomplete='off'> <button type='button' class='btn' id='coReadExit'>Exit co-read (PIN)</button> <span class='muted'>or long-press that Exit button.</span></p>" : "<p><button type='button' class='btn' id='coReadExit'>Exit co-read (no PIN set - plain exit)</button> <span class='muted'>No guardian PIN is set on this device, so this exit has no PIN protection.</span></p>") + "</div>"; }
function coReadWireTurn(el) { var nx = el.querySelector("#coReadNext"); if (nx) nx.addEventListener("click", function () { var s = NTApp.coReadSession(); if (!s) return; var nv = s.verse + 1; if (NTApp.verseExists && NTApp.verseExists(s.book || NTApp.state.book, s.ch || NTApp.state.ch, nv) === false) nv = s.verse; NTApp.advanceCoReadTurn(nv); NTApp.renderRead(); jumpToVerse(nv); if (NTApp.highlightVerse) NTApp.highlightVerse(nv); }); var sv = el.querySelector("#coReadSaveAnswer"); if (sv) sv.addEventListener("click", function () { var i = el.querySelector("#coReadAnswer"); if (NTApp.setCoReadAnswer) NTApp.setCoReadAnswer(i ? i.value : ""); if (NTApp.toast) NTApp.toast("Co-read answer saved"); }); }
function coReadAttemptExit(el, gated, done) { if (!gated && typeof window.confirm === "function" && !window.confirm("No guardian PIN is set, so this exit has no PIN protection. Exit co-read?")) return; var pe = el.querySelector("#coReadPin"); NTApp.exitCoRead(pe ? pe.value : "").then(done, function () { done(false); }); }
function coReadWireExit(el) { var ex = el.querySelector("#coReadExit"); if (!ex) return; var gated = !!(NTApp.coReadExitGated && NTApp.coReadExitGated()); function done(ok) { if (NTApp.toast) NTApp.toast(ok ? "Co-read ended - both turns and the answer were recorded" : "PIN not accepted - co-read stays on"); if (ok) NTApp.renderRead(); }
var swallowLp = false; function attempt() { coReadAttemptExit(el, gated, done); } ex.addEventListener("click", function () { if (swallowLp) { swallowLp = false; return; } attempt(); }); var lp = null; ex.addEventListener("pointerdown", function () { swallowLp = false; lp = (window.setTimeout || setTimeout)(function () { lp = null; swallowLp = true; attempt(); }, 900); }); ["pointerup", "pointerleave"].forEach(function (ev) { ex.addEventListener(ev, function () { if (lp) { (window.clearTimeout || clearTimeout)(lp); lp = null; } }); }); }
function coReadSetDisabled(el, on) { ["#bookSel", "#prevCh", "#nextCh", "#markReadBtn", "#chNoteAdd", "#chNoteText"].forEach(function (s) { var n = el.querySelector(s); if (n) n.disabled = on; }); el.querySelectorAll("[data-ch],[data-unfav],[data-act='prev'],[data-act='next'],[data-act='mark']").forEach(function (n) { n.disabled = on; }); }
function wireCoRead(el) { var st = el.querySelector("#coReadStart"); if (st) st.addEventListener("click", function () { if (NTApp.startCoRead) NTApp.startCoRead(NTApp.state.book, NTApp.state.ch, NTApp._lastFocusV || 1); var sy = window.scrollY; NTApp.renderRead(); window.scrollTo(0, sy); }); var r = NTApp.coReadSession ? NTApp.coReadSession() : null; if (!r || !r.active) { coReadSetDisabled(el, false); return; } coReadSetDisabled(el, true); el.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-unfav],[data-delnote],[data-privnote],.single-note-btn,#chNoteAdd,#chNoteText,[data-act='prev'],[data-act='next'],[data-act='mark']")) { e.preventDefault(); e.stopPropagation(); if (NTApp.toast) NTApp.toast("Locked while co-read is on"); } }, true); coReadWireTurn(el); coReadWireExit(el); if (NTApp.highlightVerse) NTApp.highlightVerse(r.verse); }