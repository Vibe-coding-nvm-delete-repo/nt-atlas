"use strict";
/* US-104 study packet builder (EPIC.md US-104): NTApp.openPacket() opens a
   dialog bottom sheet (backdrop, Escape/outside close, Tab trap, focus
   return; kids-print.js pattern) with a passage picker defaulting to the
   current chapter verses 1-10. Build/print shows BSB verses (verseText/
   verseExists guarded), chapter summary, discussion questions, ruled
   notes, and for Leader only the leader answers (discussion prompts +
   chapter-quiz answers when available, else a generic plan); Participant
   hides answers. Deck seeding is opt-in (toggleFav, unstarred only);
   ePub is in journal-export.js. Templates (US-104 remainder): save or
   duplicate the current packet config as a named template under key
   "nt-atlas-packet-templates" (cap 50, name trimmed to 80 chars, guest
   writes blocked), list them, apply one as a new packet session, delete.
   API (all on NTApp): openPacket, closePacket, isPacketOpen, wirePacket,
   packetPanelHtml, buildPacketHtml, packetRange, packetRefLabel,
   printPacket, packetNormalizeVersion, packetLeaderHtml, seedPacketDeck,
   packetTemplates, savePacketTemplate, duplicatePacketTemplate,
   applyPacketTemplate, deletePacketTemplate, packetTemplateListHtml. */
window.NTApp = window.NTApp || {};

var PACKET_NOTE_LINES = 8;
var PACKET_LEADER_PLAN = ["Read the passage aloud together, slowly, twice if the group is willing.", "Ask what each person noticed first, and have them point to the verse that struck them.", "Observe together: who is speaking, to whom, and what repeated words carry the point?", "Discuss the questions above before offering answers of your own.", "Close by naming one verse to pray about or act on this week."];
var PACKET_CSS = "#packetBackdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9100}"
  + "#packetSheet{position:fixed;left:0;right:0;bottom:0;z-index:9101;max-height:88vh;overflow:auto;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25);font-size:17px}"
  + "#packetSheet[hidden],#packetBackdrop[hidden]{display:none!important}#packetSheet .packet-act{min-height:48px;min-width:48px;padding:10px 18px;margin:2px 6px 2px 0;font:inherit;font-size:17px;cursor:pointer}#packetSheet .packet-head{position:sticky;top:0;background:var(--card,#fff);z-index:2;padding:6px 0}"
  + "#packetSheet .packet-picker{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin:12px 0}#packetSheet .packet-field{display:flex;flex-direction:column;gap:4px;font-weight:600}#packetSheet .packet-field input,#packetSheet .packet-field select{min-height:48px;padding:8px 10px;font:inherit;font-size:17px;border:1px solid var(--line,#c9c9cf);border-radius:10px;background:var(--card,#fff);color:inherit}#packetSheet .packet-field input{width:96px}"
  + "#packetSheet .packet-seed{flex-direction:row;align-items:center;min-height:48px}#packetSheet .packet-seed input{width:auto;min-height:24px}#packetSheet .packet-error{color:var(--destructive,#b00020);min-height:1.4em;margin:4px 0 8px}#packetSheet .packet-templates{margin:12px 0}#packetSheet .packet-tpl-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0}#packetSheet .packet-tpl-main{flex:1;min-width:0;overflow-wrap:anywhere}"
  + "#packetSheet .packet-doc{border-top:1px solid var(--line,#e6e6ea);padding-top:12px}#packetSheet .packet-title{margin:0 0 2px;font-size:24px}#packetSheet .packet-sub{margin:0 0 10px;color:var(--muted,#555)}#packetSheet .packet-verse{margin:0 0 8px;line-height:1.55}#packetSheet .packet-vnum{font-weight:700;margin-right:6px}#packetSheet .packet-doc h3{margin:16px 0 6px;font-size:19px}#packetSheet .packet-doc ol{margin:0;padding-left:22px}#packetSheet .packet-doc li{margin:0 0 8px;line-height:1.5}#packetSheet .packet-lines{margin-top:4px}#packetSheet .packet-line{height:30px;border-bottom:1px solid var(--line,#9a9aa2)}"
  + "@media print{body:has(>#packetSheet.packet-printing)>*:not(.packet-printing){display:none!important}#packetSheet.packet-printing{display:block!important;position:static!important;max-height:none!important;overflow:visible!important;box-shadow:none!important;border-radius:0!important;background:#fff!important;color:#000!important;font-size:17px;padding:0!important}#packetSheet.packet-printing[hidden]{display:block!important}#packetSheet .packet-no-print{display:none!important}#packetSheet .packet-doc{border-top:none;padding-top:0}#packetSheet .packet-title{font-size:26px}#packetSheet .packet-line{border-bottom:1px solid #000}}";
var packetSheetEl = null;
var packetBackdropEl = null;
var packetReturnEl = null;
var packetWired = false;

function packetEsc(s) {
  if (typeof NTApp.esc === "function") return NTApp.esc(s);
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function packetBooks() {
  return (NTApp.BOOKS && NTApp.BOOKS.length) ? NTApp.BOOKS : [];
}
function packetBookName(bookId) {
  var meta = null;
  try { meta = (typeof NTApp.bookById === "function") ? NTApp.bookById(bookId) : null; } catch (e) { meta = null; }
  if (!meta) {
    var books = packetBooks();
    for (var i = 0; i < books.length; i++) { if (books[i].id === bookId) { meta = books[i]; break; } }
  }
  return meta ? (meta.name || meta.id) : String(bookId || "");
}
function packetBookKnown(bookId) {
  if (!bookId) return false;
  var books = packetBooks();
  if (books.length) {
    for (var i = 0; i < books.length; i++) { if (books[i].id === bookId) return true; }
    return false;
  }
  try { return !!(typeof NTApp.bookById === "function" && NTApp.bookById(bookId)); } catch (e) { return false; }
}
function packetInt(x) {
  var n = (typeof x === "string") ? Number(x.trim()) : Number(x);
  return Number.isInteger(n) ? n : NaN;
}
function packetVerseOk(bookId, ch, v) {
  if (!Number.isInteger(v) || v < 1) return false;
  try {
    if (typeof NTApp.verseExists === "function") return !!NTApp.verseExists(bookId, ch, v);
  } catch (e) { return false; }
  try {
    if (typeof NTApp.verseText === "function") return !!NTApp.verseText(bookId, ch, v);
  } catch (e) { return false; }
  return true;
}
function packetVerseText(bookId, ch, v) {
  if (typeof NTApp.verseText !== "function") return "";
  try { return String(NTApp.verseText(bookId, ch, v) || ""); } catch (e) { return ""; }
}
function packetRefLabel(bookId, ch, startV, endV) {
  var name = packetBookName(bookId);
  if (startV === endV) return name + " " + ch + ":" + startV;
  return name + " " + ch + ":" + startV + "-" + endV;
}
function packetRangeIntsOk(c, s, e) {
  return Number.isInteger(c) && Number.isInteger(s) && Number.isInteger(e);
}
function packetRangeMaxCh(bookId) {
  var maxCh = 0;
  try { maxCh = (typeof NTApp.chapterCount === "function") ? NTApp.chapterCount(bookId) : 0; } catch (err) { maxCh = 0; }
  return maxCh;
}
function packetValidateRange(bookId, ch, startV, endV) {
  var c = packetInt(ch), s = packetInt(startV), e = packetInt(endV);
  if (!packetBookKnown(bookId)) return null;
  if (!packetRangeIntsOk(c, s, e)) return null;
  if (c < 1 || s < 1 || e < s) return null;
  var maxCh = packetRangeMaxCh(bookId);
  if (maxCh > 0 && c > maxCh) return null;
  if (!packetVerseOk(bookId, c, s) || !packetVerseOk(bookId, c, e)) return null;
  return { book: bookId, ch: c, start: s, end: e, label: packetRefLabel(bookId, c, s, e) };
}
function packetSummary(bookId, ch) {
  var key = bookId + "|" + ch, text = "";
  try {
    if (NTApp.CH_SUM && NTApp.CH_SUM[key]) text = String(NTApp.CH_SUM[key]);
    else if (typeof NTApp.chapterSummary === "function") text = String(NTApp.chapterSummary(bookId, ch) || "");
  } catch (e) { text = ""; }
  return text.trim();
}
function packetQuestions(bookId, ch) {
  var raw = null;
  try { raw = NTApp.DISCUSSION_QS ? NTApp.DISCUSSION_QS[bookId + "|" + ch] : null; } catch (e) { raw = null; }
  if (!Array.isArray(raw)) return [];
  var out = [];
  raw.forEach(function (item) {
    var q = (item && typeof item === "object") ? String(item.q || item.text || "") : String(item || "");
    if (q.trim()) out.push(q.trim());
  });
  return out;
}
function packetNormalizeVersion(version) {
  var v = (version && typeof version === "object") ? version.version : version;
  return (typeof v === "string" && v.trim().toLowerCase() === "leader") ? "leader" : "participant";
}
function packetDiscussionEntry(bookId, ch, item) {
  var q = (item && typeof item === "object") ? String(item.q || item.text || "") : String(item || "");
  if (!q.trim()) return null;
  var verse = (item && typeof item === "object") ? packetInt(item.verse != null ? item.verse : item.v) : NaN;
  if (!packetVerseOk(bookId, ch, verse)) verse = 0;
  return { q: q.trim(), verse: verse };
}
function packetDiscussionEntries(bookId, ch) {
  var raw = null;
  try { raw = NTApp.DISCUSSION_QS ? NTApp.DISCUSSION_QS[bookId + "|" + ch] : null; } catch (e) { raw = null; }
  if (!Array.isArray(raw)) return [];
  var out = [];
  raw.forEach(function (item) { var e = packetDiscussionEntry(bookId, ch, item); if (e) out.push(e); });
  return out;
}
function packetQuizEntry(item) {
  if (!item || typeof item !== "object" || !String(item.q || "").trim()) return null;
  if (!Array.isArray(item.choices) || !Number.isInteger(item.answer)) return null;
  var answer = String(item.choices[item.answer] || "").trim();
  if (!answer) return null;
  return { q: String(item.q).trim(), answer: answer, why: String(item.why || "").trim() };
}
function packetQuizItems(bookId, ch) {
  var raw = null;
  try {
    if (typeof NTApp.chapterQuizFor === "function") raw = NTApp.chapterQuizFor(bookId, ch);
    else if (NTApp.CHAPTER_QUIZ) raw = NTApp.CHAPTER_QUIZ[bookId + "|" + ch];
  } catch (e) { raw = null; }
  if (!Array.isArray(raw)) return [];
  var out = [];
  raw.forEach(function (item) { var e = packetQuizEntry(item); if (e) out.push(e); });
  return out;
}
function packetLeaderHtml(range) {
  var entries = packetDiscussionEntries(range.book, range.ch);
  var quiz = packetQuizItems(range.book, range.ch);
  var html = "<div class='packet-leader'><h3>Leader notes</h3>";
  if (entries.length) {
    html += "<h4>Discussion prompts</h4><ol>";
    entries.forEach(function (e) {
      html += "<li>" + packetEsc(e.q);
      if (e.verse) html += " <span class='packet-sub'>(" + packetEsc(packetRefLabel(range.book, range.ch, e.verse, e.verse)) + ")</span>";
      html += "</li>";
    });
    html += "</ol>";
  }
  if (quiz.length) {
    html += "<h4>Check-yourself answers</h4><ol>";
    quiz.forEach(function (item) {
      html += "<li>" + packetEsc(item.q) + "<br><strong>Answer:</strong> " + packetEsc(item.answer);
      if (item.why) html += "<br>" + packetEsc(item.why);
      html += "</li>";
    });
    html += "</ol>";
  }
  if (!entries.length && !quiz.length) {
    html += "<p>No prepared questions for this chapter yet, so use this generic reading plan:</p><ol>";
    PACKET_LEADER_PLAN.forEach(function (step) { html += "<li>" + packetEsc(step) + "</li>"; });
    html += "</ol>";
  }
  return html + "</div>";
}
function packetIsFav(bookId, ch, v) {
  try {
    if (typeof NTApp.isFav === "function") { var r = NTApp.isFav(bookId, ch, v); if (typeof r === "boolean") return r; }
  } catch (e) { /* fall through to S.favs scan */ }
  try {
    if (NTApp.S && Array.isArray(NTApp.S.favs)) {
      for (var i = 0; i < NTApp.S.favs.length; i++) {
        var f = NTApp.S.favs[i];
        if (f && f.book === bookId && f.ch === ch && f.v === v) return true;
      }
      return false;
    }
  } catch (e) { return null; }
  return null;
}
function packetSeedVerses(range) {
  if (!range || typeof NTApp.toggleFav !== "function") return 0;
  var added = 0;
  for (var v = range.start; v <= range.end; v++) {
    if (!packetVerseOk(range.book, range.ch, v) || !packetVerseText(range.book, range.ch, v)) continue;
    if (packetIsFav(range.book, range.ch, v) !== false) continue;
    try { if (NTApp.toggleFav(range.book, range.ch, v) !== false) added++; } catch (e) { /* skip this verse */ }
  }
  return added;
}
var PACKET_TPL_KEY = "nt-atlas-packet-templates", PACKET_TPL_MAX = 50, packetTplCache = null;
function packetTplGuest() { try { return !!(typeof NTApp.isGuestSession === "function" && NTApp.isGuestSession()); } catch (e) { return false; } }
function packetTplId() { return "pt-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7); }
function packetTplName(name, fallback) { return String(name == null ? "" : name).trim().slice(0, 80) || fallback; }
function packetTplNormalize(e) {
  if (!e || typeof e !== "object") return null;
  var r = packetValidateRange(e.book, e.ch, e.start, e.end);
  if (!r) return null;
  return { id: (typeof e.id === "string" && e.id) ? e.id : packetTplId(), name: packetTplName(e.name, r.label), book: r.book, ch: r.ch, start: r.start, end: r.end, version: packetNormalizeVersion(e.version), seed: e.seed === true, created: (typeof e.created === "string" && e.created) ? e.created : new Date().toISOString() };
}
function packetTplLoad() {
  if (packetTplCache) return packetTplCache;
  var out = [];
  try { var raw = (typeof localStorage !== "undefined" && localStorage) ? localStorage.getItem(PACKET_TPL_KEY) : null; var arr = raw ? JSON.parse(raw) : []; if (Array.isArray(arr)) arr.forEach(function (e) { var n = packetTplNormalize(e); if (n) out.push(n); }); } catch (e) { out = []; }
  packetTplCache = out.slice(-PACKET_TPL_MAX);
  return packetTplCache;
}
function packetTplStore() { try { if (typeof localStorage === "undefined" || !localStorage) return false; packetTplCache = (packetTplCache || []).slice(-PACKET_TPL_MAX); localStorage.setItem(PACKET_TPL_KEY, JSON.stringify(packetTplCache)); return true; } catch (e) { return false; } }
function packetTplList() { return packetTplGuest() ? [] : packetTplLoad().slice(); }
function packetTplFind(id) { var f = null; packetTplLoad().forEach(function (e) { if (e.id === id) f = e; }); return f; }
function packetTplSave(name, book, ch, start, end, version, seed) {
  if (packetTplGuest()) return null;
  var r = packetValidateRange(book, ch, start, end);
  if (!r) return null;
  var e = { id: packetTplId(), name: packetTplName(name, r.label), book: r.book, ch: r.ch, start: r.start, end: r.end, version: packetNormalizeVersion(version), seed: seed === true, created: new Date().toISOString() };
  var prev = packetTplLoad().slice();
  packetTplLoad().push(e);
  if (!packetTplStore()) { packetTplCache = prev; return null; }
  return packetTplNormalize(e);
}
function packetSaveTemplate(name, book, ch, start, end, version, seed) {
  if (book && typeof book === "object") { var c = book; return packetTplSave(name || c.name, c.book, c.ch, c.start, c.end, c.version, c.seed); }
  return packetTplSave(name, book, ch, start, end, version, seed);
}
function packetDuplicateTemplate(id, name) {
  if (packetTplGuest()) return null;
  var src = packetTplFind(id);
  if (!src) return null;
  return packetTplSave(packetTplName(name, String(src.name).slice(0, 80 - " (copy)".length).replace(/\s+$/, "") + " (copy)"), src.book, src.ch, src.start, src.end, src.version, src.seed);
}
function packetDeleteTemplate(id) {
  if (packetTplGuest()) return false;
  var prev = packetTplLoad().slice(), kept = prev.filter(function (e) { return e.id !== id; });
  if (kept.length === prev.length) return false;
  packetTplCache = kept;
  if (!packetTplStore()) { packetTplCache = prev; return false; }
  return true;
}
function packetApplyTemplate(id) {
  var t = packetTplFind(id);
  if (!t) return null;
  return { id: t.id, name: t.name, book: t.book, ch: t.ch, start: t.start, end: t.end, version: t.version, seed: t.seed, label: packetRefLabel(t.book, t.ch, t.start, t.end) };
}
function packetTplRowHtml(t) { return "<div class='packet-tpl-row'><span class='packet-tpl-main'><strong>" + packetEsc(t.name) + "</strong> <span class='packet-sub'>" + packetEsc(packetRefLabel(t.book, t.ch, t.start, t.end)) + " · " + packetEsc(t.version) + "</span></span><button type='button' class='btn tonal packet-act' data-packet-act='tpl-apply' data-packet-tpl-id='" + packetEsc(t.id) + "'>Apply</button><button type='button' class='btn tonal packet-act' data-packet-act='tpl-duplicate' data-packet-tpl-id='" + packetEsc(t.id) + "'>Duplicate as template</button><button type='button' class='btn tonal packet-act' data-packet-act='tpl-delete' data-packet-tpl-id='" + packetEsc(t.id) + "'>Delete</button></div>"; }
function packetTplListHtml() { var list = packetTplList(), html = ""; if (!list.length) return "<p class='packet-sub'>No packet templates yet. Save this packet above to reuse it.</p>"; list.forEach(function (t) { html += packetTplRowHtml(t); }); return html; }
function packetTplSectionHtml() { return "<div class='packet-templates packet-no-print'><h3>Packet templates</h3><p class='packet-sub'>Save this packet as a template, then apply it later to start a new packet with the same passage and version.</p><div class='packet-picker'><label class='packet-field'>Template name<input id='packetTplName' type='text' maxlength='80' placeholder='e.g. Sunday sermon' style='width:220px'></label><button type='button' class='btn packet-act' data-packet-act='tpl-save'>Save as template</button></div><div id='packetTplList'>" + packetTplListHtml() + "</div></div>"; }
function packetTplMsg(msg, isErr) { if (!packetSheetEl || !packetSheetEl.querySelector) return; var el = packetSheetEl.querySelector(isErr ? ".packet-error" : ".packet-status"); if (el) el.textContent = msg; }
function packetTplFail(verb) { packetTplMsg(packetTplGuest() ? ("Packet templates cannot be " + verb + " in a guest session.") : ("Could not " + verb + " that packet template. Check the passage and name, then try again."), true); }
function packetTplRenderList() { if (!packetSheetEl || !packetSheetEl.querySelector) return; var el = packetSheetEl.querySelector("#packetTplList"); if (el) el.innerHTML = packetTplListHtml(); }
function packetSetField(id, v) { var el = (packetSheetEl && packetSheetEl.querySelector) ? packetSheetEl.querySelector("#" + id) : null; if (el) el.value = String(v); return !!el; }
function packetSetChecked(id, on) { var el = (packetSheetEl && packetSheetEl.querySelector) ? packetSheetEl.querySelector("#" + id) : null; if (el) el.checked = !!on; return !!el; }
function packetTplApplyToSheet(s) {
  if (!s || !packetSheetEl || !packetSheetEl.querySelector) return false;
  packetSetField("packetBook", s.book); packetSetField("packetCh", s.ch); packetSetField("packetStart", s.start); packetSetField("packetEnd", s.end); packetSetField("packetVersion", s.version); packetSetChecked("packetSeed", s.seed);
  if (!packetBuildFromFields({ seed: false })) return false;
  packetSetChecked("packetSeed", false);
  packetTplMsg("Started a new packet from template '" + s.name + "' (" + s.label + ").", false);
  return true;
}
function packetTplActSave() { var saved = packetSaveTemplate(packetFieldValue("packetTplName"), packetFieldValue("packetBook"), packetFieldValue("packetCh"), packetFieldValue("packetStart"), packetFieldValue("packetEnd"), packetSelectedVersion(), packetFieldChecked("packetSeed")); if (!saved) { packetTplFail("saved"); return; } packetTplRenderList(); packetTplMsg("Saved packet template '" + saved.name + "'.", false); }
function packetTplActApply(id) { var s = packetApplyTemplate(id); if (!s || !packetTplApplyToSheet(s)) packetTplMsg("That template could not be applied.", true); }
function packetTplActDuplicate(id) { var d = packetDuplicateTemplate(id); if (!d) { packetTplFail("duplicated"); return; } packetTplRenderList(); packetTplMsg("Duplicated as template '" + d.name + "'.", false); }
function packetTplActDelete(id) { if (!packetDeleteTemplate(id)) { packetTplFail("deleted"); return; } packetTplRenderList(); packetTplMsg("Deleted packet template.", false); }
function packetTplOnAct(btn) { var act = btn.dataset.packetAct, id = btn.dataset.packetTplId || ""; if (act === "tpl-save") packetTplActSave(); else if (act === "tpl-apply") packetTplActApply(id); else if (act === "tpl-duplicate") packetTplActDuplicate(id); else if (act === "tpl-delete") packetTplActDelete(id); }
function packetVersesHtml(range) { var html = ""; for (var v = range.start; v <= range.end; v++) { if (!packetVerseOk(range.book, range.ch, v)) continue; var text = packetVerseText(range.book, range.ch, v); if (!text) continue; html += "<p class='packet-verse'><span class='packet-vnum'>" + v + "</span>" + packetEsc(text) + "</p>"; } return html; }
function packetNotesHtml() { var lines = ""; for (var i = 0; i < PACKET_NOTE_LINES; i++) lines += "<div class='packet-line'></div>"; return "<h3>Notes</h3><div class='packet-lines'>" + lines + "</div>"; }
function packetDocHtml(range, version) {
  var leader = packetNormalizeVersion(version) === "leader";
  var html = "<div class='packet-doc'><h2 class='packet-title'>" + packetEsc(range.label) + "</h2><p class='packet-sub'>Berean Standard Bible - " + (leader ? (packetQuizItems(range.book, range.ch).length ? "Leader version (answers included)" : "Leader version") : "Participant version") + "</p>" + packetVersesHtml(range);
  var summary = packetSummary(range.book, range.ch);
  if (summary) html += "<h3>Chapter summary</h3><p>" + packetEsc(summary) + "</p>";
  var qs = packetQuestions(range.book, range.ch);
  if (qs.length) { html += "<h3>Discussion questions</h3><ol>"; qs.forEach(function (q) { html += "<li>" + packetEsc(q) + "</li>"; }); html += "</ol>"; }
  if (leader) html += packetLeaderHtml(range);
  return html + packetNotesHtml() + "</div>";
}
function packetBuildHtml(bookId, ch, startV, endV, version) { var range = packetValidateRange(bookId, ch, startV, endV); return range ? packetDocHtml(range, version) : ""; }
function packetDefaultRange() {
  var state = NTApp.state || {};
  var bookId = packetBookKnown(state.book) ? state.book : (packetBooks()[0] || {}).id;
  var ch = packetInt(state.ch);
  if (!Number.isInteger(ch) || ch < 1) ch = 1;
  var end = 1;
  for (var v = 10; v >= 1; v--) { if (packetVerseOk(bookId, ch, v)) { end = v; break; } }
  return packetValidateRange(bookId, ch, 1, end);
}
function packetOptionsHtml(selectedId) { var html = ""; packetBooks().forEach(function (b) { html += "<option value='" + packetEsc(b.id) + "'" + (b.id === selectedId ? " selected" : "") + ">" + packetEsc(b.name || b.id) + "</option>"; }); return html; }
function packetPanelHtml() {
  var d = packetDefaultRange(), bookId = d ? d.book : ((packetBooks()[0] || {}).id || ""), ch = d ? d.ch : 1, start = d ? d.start : 1, end = d ? d.end : 10;
  var preview = d ? packetDocHtml(d) : "<p>Pick a passage above, then choose Build.</p>";
  return "<div class='row packet-no-print packet-head' style='align-items:center;justify-content:space-between'><h2 id='packetSheetTitle' tabindex='-1' style='margin:0'>Study packet</h2><span><button type='button' class='btn tonal packet-act' data-packet-act='print'>Print</button><button type='button' class='btn tonal packet-act' data-packet-act='close'>Close</button></span></div>" +
    "<div class='packet-picker packet-no-print'><label class='packet-field'>Book<select id='packetBook'>" + packetOptionsHtml(bookId) + "</select></label><label class='packet-field'>Chapter<input id='packetCh' type='number' min='1' value='" + ch + "'></label><label class='packet-field'>Start verse<input id='packetStart' type='number' min='1' value='" + start + "'></label><label class='packet-field'>End verse<input id='packetEnd' type='number' min='1' value='" + end + "'></label><label class='packet-field'>Version<select id='packetVersion'><option value='participant' selected>Participant</option><option value='leader'>Leader</option></select></label><label class='packet-field packet-seed'><input id='packetSeed' type='checkbox'> Also seed these verses into my deck</label><button type='button' class='btn packet-act' data-packet-act='build'>Build</button></div>" + packetTplSectionHtml() +
    "<p class='packet-error packet-no-print' aria-live='polite'></p><p class='packet-status packet-no-print' aria-live='polite'></p><div class='packet-preview'>" + preview + "</div>";
}
function packetFieldValue(id) { if (!packetSheetEl || !packetSheetEl.querySelector) return ""; var el = packetSheetEl.querySelector("#" + id); return el ? String(el.value || "") : ""; }
function packetFieldChecked(id) { if (!packetSheetEl || !packetSheetEl.querySelector) return false; var el = packetSheetEl.querySelector("#" + id); return !!(el && el.checked); }
function packetSelectedVersion() { return packetNormalizeVersion(packetFieldValue("packetVersion")); }
function packetMaybeSeed(range, status, opts) { if ((opts && opts.seed === false) || !packetFieldChecked("packetSeed")) return; var added = packetSeedVerses(range); if (status) status.textContent = added ? ("Seeded " + added + " verse" + (added === 1 ? "" : "s") + " into your deck.") : "Those verses are already in your deck, or seeding is unavailable here."; }
function packetBuildFromFields(opts) {
  if (!packetSheetEl || !packetSheetEl.querySelector) return false;
  var range = packetValidateRange(packetFieldValue("packetBook"), packetFieldValue("packetCh"), packetFieldValue("packetStart"), packetFieldValue("packetEnd"));
  var err = packetSheetEl.querySelector(".packet-error");
  if (!range) {
    if (err) err.textContent = "Check the passage: book, chapter, and verses must exist, with the end verse at or after the start.";
    return false;
  }
  if (err) err.textContent = "";
  var preview = packetSheetEl.querySelector(".packet-preview");
  if (preview) preview.innerHTML = packetDocHtml(range, packetSelectedVersion());
  var status = packetSheetEl.querySelector(".packet-status");
  if (status) status.textContent = "";
  packetMaybeSeed(range, status, opts);
  return true;
}
function packetOnSheetChange(e) {
  if (e && e.target && e.target.id === "packetVersion") packetBuildFromFields({ seed: false });
}
function packetIsOpen() { return !!(packetSheetEl && !packetSheetEl.hidden); }
function packetClose(returnFocus) {
  if (packetSheetEl) packetSheetEl.hidden = true;
  if (packetBackdropEl) packetBackdropEl.hidden = true;
  if (!returnFocus) return;
  if (packetReturnEl && packetReturnEl.focus) packetReturnEl.focus();
}
function packetOpen() {
  if (!packetEnsureEls()) return false;
  packetReturnEl = (typeof document !== "undefined" && document.activeElement) || null;
  packetSheetEl.innerHTML = packetPanelHtml();
  if (packetBackdropEl) packetBackdropEl.hidden = false;
  packetSheetEl.hidden = false;
  var hd = packetSheetEl.querySelector ? packetSheetEl.querySelector("#packetSheetTitle") : null;
  if (hd && hd.focus) hd.focus({ preventScroll: true });
  return true;
}
function packetPrint() {
  if (typeof window === "undefined" || !window.print) return false;
  if (packetBuildFromFields() === false) return false;
  var sh = (typeof document !== "undefined") ? document.getElementById("packetSheet") : null;
  if (sh && sh.classList) sh.classList.add("packet-printing");
  var done = function () { if (sh && sh.classList) sh.classList.remove("packet-printing"); };
  if (window.addEventListener) window.addEventListener("afterprint", done, { once: true });
  window.print();
  if (window.setTimeout) window.setTimeout(done, 800);
  return true;
}
function packetActOf(target) {
  var el = target;
  while (el && el !== packetSheetEl) {
    if (el.dataset && el.dataset.packetAct) return el;
    el = el.parentNode;
  }
  return null;
}
function packetOnSheetClick(e) {
  if (!e || !e.target) return;
  var btn = packetActOf(e.target);
  if (!btn) return;
  if (e.preventDefault) e.preventDefault();
  if (btn.dataset.packetAct === "close") packetClose(true);
  else if (btn.dataset.packetAct === "print") packetPrint();
  else if (btn.dataset.packetAct.indexOf("tpl-") === 0) packetTplOnAct(btn);
  else if (btn.dataset.packetAct === "build") packetBuildFromFields();
}
function packetTabVisible(nodes) {
  var visible = [];
  for (var i = 0; i < nodes.length; i++) { if (!nodes[i].hidden && !nodes[i].disabled) visible.push(nodes[i]); }
  return visible;
}
function packetTrapTab(e) {
  if (!packetSheetEl || !packetSheetEl.querySelectorAll) return;
  var visible = packetTabVisible(packetSheetEl.querySelectorAll("button,input,select"));
  if (!visible.length) return;
  var first = visible[0], last = visible[visible.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function packetOnKeydown(e) {
  if (!packetIsOpen() || !e) return;
  if (e.key === "Escape") {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    packetClose(true);
  } else if (e.key === "Tab") packetTrapTab(e);
}
function packetIsTrigger(el) {
  var node = el;
  while (node) {
    if (node.dataset && ("packetOpen" in node.dataset)) return true;
    node = node.parentNode;
  }
  return false;
}
function packetInsideSheet(target) {
  var el = target;
  while (el) {
    if (el === packetSheetEl || el === packetBackdropEl) return true;
    el = el.parentNode;
  }
  return false;
}
function packetOnDocClick(e) {
  if (!e || !e.target) return;
  if (packetIsTrigger(e.target)) { packetOpen(); return; }
  if (!packetIsOpen() || packetInsideSheet(e.target)) return;
  packetClose(!!(document.activeElement && packetSheetEl && packetSheetEl.contains(document.activeElement)));
}
function packetEnsureStyle() {
  if (typeof document === "undefined" || !document.getElementById) return false;
  if (document.getElementById("packetPrintStyle")) return true;
  var el = document.createElement("style");
  el.id = "packetPrintStyle";
  el.type = "text/css";
  el.textContent = PACKET_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function packetEnsureEls() {
  if (packetSheetEl && packetBackdropEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  packetEnsureStyle();
  packetBackdropEl = document.createElement("div");
  packetBackdropEl.id = "packetBackdrop";
  packetBackdropEl.className = "packet-backdrop";
  packetBackdropEl.setAttribute("aria-hidden", "true");
  packetBackdropEl.hidden = true;
  packetBackdropEl.addEventListener("click", function () { packetClose(true); });
  packetSheetEl = document.createElement("div");
  packetSheetEl.id = "packetSheet";
  packetSheetEl.className = "packet-sheet";
  packetSheetEl.setAttribute("role", "dialog");
  packetSheetEl.setAttribute("aria-modal", "true");
  packetSheetEl.setAttribute("aria-labelledby", "packetSheetTitle");
  packetSheetEl.hidden = true;
  packetSheetEl.addEventListener("click", packetOnSheetClick);
  packetSheetEl.addEventListener("change", packetOnSheetChange);
  document.body.appendChild(packetBackdropEl);
  document.body.appendChild(packetSheetEl);
  return true;
}
function packetWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!packetEnsureEls()) return false;
  if (packetWired) return true;
  packetWired = true;
  document.addEventListener("click", packetOnDocClick, false);
  document.addEventListener("keydown", packetOnKeydown, false);
  return true;
}
NTApp.openPacket = packetOpen;
NTApp.closePacket = function () { packetClose(true); };
NTApp.isPacketOpen = packetIsOpen;
NTApp.wirePacket = packetWire;
NTApp.packetPanelHtml = packetPanelHtml;
NTApp.buildPacketHtml = packetBuildHtml;
NTApp.packetRange = packetValidateRange;
NTApp.packetRefLabel = packetRefLabel;
NTApp.printPacket = packetPrint;
NTApp.packetNormalizeVersion = packetNormalizeVersion;
NTApp.packetLeaderHtml = packetLeaderHtml;
NTApp.seedPacketDeck = packetSeedVerses;
NTApp.packetTemplates = packetTplList;
NTApp.savePacketTemplate = packetSaveTemplate;
NTApp.duplicatePacketTemplate = packetDuplicateTemplate;
NTApp.applyPacketTemplate = packetApplyTemplate;
NTApp.deletePacketTemplate = packetDeleteTemplate;
NTApp.packetTemplateListHtml = packetTplListHtml;
if (typeof document !== "undefined") {
  if (document.body) packetWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", packetWire);
}
