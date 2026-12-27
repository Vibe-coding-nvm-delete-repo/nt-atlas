"use strict";
/* Prayer/request tracker (US-061, tracker slice): private, separate from the
   freeform journal (NTApp.S.notes in views-memorize.js) and chapter notes
   (NTApp.S.chNotes). Store shape (parent whitelist in state.js normalizeStore,
   mirroring pickChNotes):
     NTApp.S.prayers = [{ id, person, text, added, prayed, status, updated }]
       id:     string /^[A-Za-z0-9_-]{1,40}$/
       person: string, trimmed, <= 80 chars
       text:   string, trimmed, <= 1000 chars (the request; kept when answered)
       added:  "YYYY-MM-DD" local day the request was added
       prayed: ["YYYY-MM-DD", ...] deduped, sorted ascending, max 365
       status: "open" (continuing) | "answered"
       updated: number (ms since epoch of last change)
   List cap 500 entries. Primary persistence is NTApp.S.prayers + NTApp.persist();
   a guarded mirror under localStorage key "nt-atlas-prayers-v1" is written on
   every mutation and read back only when S.prayers is missing/not an array
   (e.g. an older normalizeStore stripped the unknown key), so requests survive
   until the state.js whitelist lands. Once whitelisted, S.prayers wins and the
   mirror is a harmless spare copy.
   Privacy: prayers are NOT part of the study-journal export
   (journal-export.js reads favs/highlights/bookmarks/chNotes/notes only) and
   never appear in share cards or progress; backupPayload() in views-missing.js
   carries S wholesale, so a deliberate backup/restore does round-trip them.
   API: NTApp.prayersList(), NTApp.addPrayer(person, text, opts),
        NTApp.prayToday(id, when), NTApp.setPrayerStatus(id, status),
        NTApp.deletePrayer(id) -> removed entry | null,
        NTApp.prayPassagePrompts(book, ch) -> [3 prompt strings] | [],
        NTApp.savePassagePrayer(book, ch, promptIndex, response) -> entry | null
        (empty response safely returns null), NTApp.prayerCardHtml(),
        NTApp.wirePrayers(root).
   US-062 passage prayers save through addPrayer like any request: person is
   "{label} prayer" (the ref tag in this shape) and text is the prompt then
   the reader's own words, so they stay private in S.prayers and never required.
   opts/when may inject {id, added, today, now} or a day/ts for headless probes. */
window.NTApp = window.NTApp || {};
var PT_FALLBACK_KEY = "nt-atlas-prayers-v1";
var PT_ID_OK = /^[A-Za-z0-9_-]{1,40}$/;
var ptSeq = 0;
function pT(key, fallback) { if (typeof NTApp.t !== "function") return fallback; var v = NTApp.t(key); return v && v !== key ? v : fallback; }
function ptValidDay(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  var y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10), t = new Date(y, m - 1, d);
  return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
}
function ptDay(when) {
  if (typeof when === "string" && ptValidDay(when)) return when;
  var ts = typeof when === "number" && isFinite(when) ? when : Date.now();
  if (typeof NTApp.localDay === "function") { try { return NTApp.localDay(ts); } catch (e) { /* fall through */ } }
  if (typeof NTApp.todayKey === "function" && when === undefined) { try { return NTApp.todayKey(); } catch (e) { /* fall through */ } }
  var d = new Date(ts), p = function (n) { return n < 10 ? "0" + n : String(n); };
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function ptText(v, cap) { return typeof v === "string" ? v.trim().slice(0, cap) : ""; }
function ptNormPrayed(raw) {
  var seen = {}, prayed = [];
  (Array.isArray(raw) ? raw : []).forEach(function (d) {
    if (ptValidDay(d) && !seen[d]) { seen[d] = true; prayed.push(d); }
  });
  prayed.sort();
  return prayed.slice(0, 365);
}
function ptNormUpdated(v) { return typeof v === "number" && isFinite(v) ? v : Date.now(); }
function ptNormEntry(e) {
  if (!e || typeof e !== "object" || Array.isArray(e)) return null;
  if (typeof e.id !== "string" || !PT_ID_OK.test(e.id)) return null;
  var person = ptText(e.person, 80), text = ptText(e.text, 1000);
  if (!person || !text) return null;
  return {
    id: e.id, person: person, text: text,
    added: ptValidDay(e.added) ? e.added : ptDay(),
    prayed: ptNormPrayed(e.prayed),
    status: e.status === "answered" ? "answered" : "open",
    updated: ptNormUpdated(e.updated),
    sensitive: e.sensitive === true,
    deviceOnly: e.deviceOnly === true
  };
}
function ptNormList(x) {
  if (!Array.isArray(x)) return null;
  var seen = {}, out = [];
  x.slice(0, 500).forEach(function (e) {
    var n = ptNormEntry(e);
    if (n && !seen[n.id]) { seen[n.id] = true; out.push(n); }
  });
  return out;
}
function ptFallbackLoad() {
  try {
    var raw = typeof localStorage !== "undefined" ? localStorage.getItem(PT_FALLBACK_KEY) : null;
    return raw ? ptNormList(JSON.parse(raw)) : null;
  } catch (e) { return null; }
}
function ptEnsure() {
  if (!NTApp.S || typeof NTApp.S !== "object" || Array.isArray(NTApp.S)) NTApp.S = {};
  if (!Array.isArray(NTApp.S.prayers)) NTApp.S.prayers = ptFallbackLoad() || [];
  return NTApp.S.prayers;
}
function ptPersist() {
  if (typeof NTApp.persist === "function") { try { NTApp.persist(); } catch (e) { /* mirror below still guards */ } }
  try { if (typeof localStorage !== "undefined") localStorage.setItem(PT_FALLBACK_KEY, JSON.stringify(NTApp.S.prayers || [])); } catch (e) { /* storage blocked: primary S + save warning cover it */ }
}
function ptFind(id) {
  var list = ptEnsure();
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return { entry: list[i], index: i };
  return null;
}
function ptNewId() {
  ptSeq++;
  return ("p" + Date.now().toString(36) + ptSeq.toString(36) + Math.floor(Math.random() * 1296).toString(36)).slice(0, 40);
}
NTApp.prayersList = function () { return ptEnsure(); };
NTApp.addPrayer = function (person, text, opts) {
  var o = opts || {};
  var cleanPerson = ptText(person, 80), cleanText = ptText(text, 1000);
  if (!cleanPerson || !cleanText) return null;
  ptSeq++;
  var id = typeof o.id === "string" && PT_ID_OK.test(o.id) ? o.id : ptNewId();
  if (ptFind(id)) return null;
  var entry = {
    id: id, person: cleanPerson, text: cleanText,
    added: ptDay(o.added !== undefined ? o.added : o.today),
    prayed: [], status: "open", sensitive: false,
    updated: typeof o.now === "number" && isFinite(o.now) ? o.now : Date.now()
  };
  ptEnsure().push(entry);
  ptPersist();
  return entry;
};
NTApp.prayToday = function (id, when) {
  var found = ptFind(id);
  if (!found) return null;
  var day = ptDay(when);
  if (found.entry.prayed.indexOf(day) < 0) {
    found.entry.prayed.push(day);
    found.entry.prayed.sort();
    found.entry.updated = Date.now();
    ptPersist();
  }
  return found.entry;
};
NTApp.setPrayerStatus = function (id, status) {
  if (status !== "open" && status !== "answered") return null;
  var found = ptFind(id);
  if (!found) return null;
  if (found.entry.status !== status) {
    found.entry.status = status;
    found.entry.updated = Date.now();
    ptPersist();
  }
  return found.entry;
};
NTApp.deletePrayer = function (id) {
  var found = ptFind(id);
  if (!found) return null;
  ptEnsure().splice(found.index, 1);
  ptPersist();
  return found.entry;
};
/* US-062 pray-the-passage-back: three prompts modelled on the Lord's Prayer
   (adore / thank + confess / intercede + obey), each anchored to the chapter. */
function ptBookName(book) {
  if (typeof NTApp.bookById === "function") {
    try { var b = NTApp.bookById(book); if (b && b.name) return String(b.name); } catch (e) { /* fall back to the id */ }
  }
  return String(book);
}
function ptPassageLabel(book, ch) {
  var id = typeof book === "string" ? book.trim() : "";
  var n = typeof ch === "string" && /^\d+$/.test(ch.trim()) ? +ch.trim() : ch;
  if (!id || typeof n !== "number" || !isFinite(n) || Math.floor(n) !== n || n < 1) return "";
  if (typeof NTApp.bookById === "function") {
    try { if (!NTApp.bookById(id)) return ""; } catch (e) { /* keep the id form below */ }
  }
  return ptBookName(id) + " " + n;
}
function ptLastReadPassage() {
  var read = NTApp.S && NTApp.S.read && typeof NTApp.S.read === "object" ? NTApp.S.read : null;
  var best = null, bestAt = -1;
  Object.keys(read || {}).forEach(function (k) {
    var m = /^([^|]+)\|(\d+)$/.exec(k), at = read[k];
    if (m && typeof at === "number" && at > bestAt) { bestAt = at; best = { book: m[1], ch: +m[2] }; }
  });
  return best;
}
function ptResolvePassage(book, ch) {
  var label = ptPassageLabel(book, ch);
  if (label) return { book: String(book).trim(), ch: +ch, label: label };
  var st = NTApp.state || {}, last = (NTApp.S && NTApp.S.last) || {};
  var cands = [{ book: st.book, ch: st.ch }, { book: last.book, ch: last.ch }, ptLastReadPassage()];
  for (var i = 0; i < cands.length; i++) {
    if (!cands[i]) continue;
    var lb = ptPassageLabel(cands[i].book, cands[i].ch);
    if (lb) return { book: String(cands[i].book).trim(), ch: +cands[i].ch, label: lb };
  }
  return null;
}
NTApp.prayPassagePrompts = function (book, ch) {
  var p = ptResolvePassage(book, ch);
  if (!p) return [];
  var r = p.label;
  return [
    "Hallowed be your name — from " + r + ", thank God for who he shows himself to be in this chapter and praise him for it in your own words.",
    "Give us today — from " + r + ", thank God for what he gives or promises here, and confess where your response to it has fallen short.",
    "Your kingdom come, your will be done — from " + r + ", intercede for someone this chapter brings to mind, and name one step of obedience it calls you to take this week."
  ];
};
NTApp.savePassagePrayer = function (book, ch, promptIndex, response) {
  var idx = promptIndex, text = response;
  if (typeof promptIndex === "string" && response === undefined) { text = promptIndex; idx = 0; }
  var trimmed = typeof text === "string" ? text.trim() : "";
  if (!trimmed) return null;
  var p = ptResolvePassage(book, ch);
  if (!p) return null;
  var prompts = NTApp.prayPassagePrompts(p.book, p.ch);
  var prompt = prompts[idx >= 0 && idx < prompts.length ? idx : 0] || prompts[0];
  var budget = Math.max(0, 1000 - prompt.length - 1);
  var clean = trimmed.slice(0, budget);
  return NTApp.addPrayer(p.label + " prayer", prompt + "\n" + clean);
};
function ptEsc(s) { return typeof NTApp.esc === "function" ? NTApp.esc(s) : String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function ptSorted() {
  return ptEnsure().slice().sort(function (a, b) {
    if (a.status !== b.status) return a.status === "open" ? -1 : 1;
    return (b.updated || 0) - (a.updated || 0);
  });
}
function ptRowHtml(e, today) {
  var n = e.prayed.length, saidToday = e.prayed.indexOf(today) >= 0;
  var last = n ? e.prayed[n - 1] : "";
  var chip = e.status === "answered"
    ? "<span class='chip' aria-label='Status: answered'>Answered</span>"
    : "<span class='chip' aria-label='Status: continuing'>Continuing</span>";
  var prayBtn = saidToday
    ? "<button type='button' class='btn' data-pr-action='pray' data-pr-id='" + ptEsc(e.id) + "' disabled aria-label='Already prayed today for " + ptEsc(e.person) + "'>" + pT("prayer.prayedToday", "Prayed today") + " ✓</button>"
    : "<button type='button' class='btn' data-pr-action='pray' data-pr-id='" + ptEsc(e.id) + "' aria-label='Mark prayed today for " + ptEsc(e.person) + "'>" + pT("prayer.prayedToday", "Prayed today") + "</button>";
  var statusBtn = e.status === "answered"
    ? "<button type='button' class='btn' data-pr-action='reopen' data-pr-id='" + ptEsc(e.id) + "' aria-label='Reopen prayer request for " + ptEsc(e.person) + "'>" + pT("prayer.reopen", "Reopen") + "</button>"
    : "<button type='button' class='btn' data-pr-action='answered' data-pr-id='" + ptEsc(e.id) + "' aria-label='Mark prayer request answered for " + ptEsc(e.person) + "'>" + pT("prayer.markAnswered", "Mark answered") + "</button>";
  var privBtn = "<button type='button' class='btn' data-pr-action='private' data-pr-id='" + ptEsc(e.id) + "' aria-pressed='" + (e.sensitive === true ? "true" : "false") + "' aria-label='" + (e.sensitive === true ? "Mark prayer request not private for " : "Mark prayer request private for ") + ptEsc(e.person) + "'>" + pT("prayer.private", "Private") + "</button>";
  var delBtn = "<button type='button' class='btn' data-pr-action='delete' data-pr-id='" + ptEsc(e.id) + "' aria-label='Delete prayer request for " + ptEsc(e.person) + "'>" + pT("prayer.delete", "Delete") + "</button>";
  return "<div class='pr-row' style='border:1px solid var(--border, #ccc);border-radius:12px;padding:12px;margin:10px 0'>" +
    "<p><b>" + ptEsc(e.person) + "</b> " + chip + "</p>" +
    "<p>" + ptEsc(e.text) + "</p>" +
    "<p class='muted'>Added " + ptEsc(e.added) + " · Prayed " + n + (n === 1 ? " time" : " times") + (last ? " · Last prayed " + ptEsc(last) : "") + "</p>" +
    "<div class='row'>" + prayBtn + statusBtn + privBtn + delBtn + "</div></div>";
}
function ptListHtml() {
  var list = ptSorted();
  if (!list.length) return "<p class='muted'>No prayer requests yet. Add the first person you are praying for above.</p>";
  var today = ptDay();
  return list.map(function (e) { return ptRowHtml(e, today); }).join("");
}
function ptPassageHtml() {
  var p = ptResolvePassage();
  if (!p) return "<h4>Pray this passage</h4><p class='muted'>Open a chapter first — finishing it will offer the same three prompts here. Praying is always optional and stays private.</p>";
  var rows = NTApp.prayPassagePrompts(p.book, p.ch).map(function (prompt, i) {
    var n = i + 1;
    return "<p><b>Prompt " + n + ".</b> " + ptEsc(prompt) + "</p>" +
      "<p><label class='muted' for='prPassageText" + n + "'>Your prayer</label> <textarea id='prPassageText" + n + "' data-pr-passage-text='" + i + "' rows='2' maxlength='1000' style='width:100%' aria-label='Your prayer response " + n + " for " + ptEsc(p.label) + "' placeholder='Write your prayer in your own words...'></textarea></p>" +
      "<p><button type='button' class='btn' data-pr-passage-save='" + i + "' aria-label='Save prayer response " + n + " for " + ptEsc(p.label) + "'>" + pT("action.save", "Save") + "</button></p>";
  }).join("");
  return "<h4>Pray this passage — " + ptEsc(p.label) + "</h4>" +
    "<p class='muted'>Three prompts modelled on the Lord's Prayer, built from this chapter. Each response saves privately as a prayer entry for " + ptEsc(p.label) + " — never required, and blank prompts are simply skipped.</p>" + rows;
}
NTApp.prayerCardHtml = function () {
  var passage = ptResolvePassage() || {};
  return "<div class='card'><h3>Prayer tracker</h3>" +
    "<p class='muted'>A private request list: who you are praying for, the dates you prayed, and whether each request is continuing or answered. Answered requests keep their note — reopen one to carry it forward. This list stays in this browser only: it is not part of the study-journal export, share cards, or reading progress.</p>" +
    "<form id='prForm'><div class='row'><label>" + pT("prayer.person", "Person") + " <input style='margin-left:8px' type='text' id='prPerson' maxlength='80' aria-label='" + pT("prayer.personAria", "Person you are praying for") + "' placeholder='" + pT("prayer.personPlaceholder", "Name") + "' autocomplete='off'></label></div>" +
    "<p><label>" + pT("prayer.request", "Request") + " <textarea id='prText' rows='2' maxlength='1000' style='width:100%' aria-label='" + pT("prayer.requestAria", "Prayer request") + "' placeholder='What are you asking God for?'></textarea></label></p>" +
    "<p><button type='submit' class='btn' id='prAdd' aria-label='" + pT("prayer.addRequest", "Add prayer request") + "'>" + pT("prayer.addRequest", "Add prayer request") + "</button></p></form>" +
    "<p class='muted' id='prMsg' aria-live='polite'></p>" +
    "<div id='prPassage' data-pr-book='" + ptEsc(passage.book || "") + "' data-pr-ch='" + ptEsc(String(passage.ch || "")) + "'>" + ptPassageHtml() + "</div>" +
    "<div id='prList'>" + ptListHtml() + "</div></div>";
};
function ptFocusBack(root, action, id) {
  if (!root || !root.querySelector || !action || !id) return;
  var sel = "[data-pr-action='" + action + "'][data-pr-id='" + id + "']";
  var btn = root.querySelector(sel);
  if (btn && !btn.disabled && btn.focus) { btn.focus(); return; }
  var alt = root.querySelector("[data-pr-action='answered'][data-pr-id='" + id + "'],[data-pr-action='reopen'][data-pr-id='" + id + "']");
  if (alt && alt.focus) alt.focus();
}
function ptSay(msg, t) { if (msg) msg.textContent = t; }
function ptRenderList(ctx, action, id) {
  ctx.listEl.innerHTML = ptListHtml();
  ptFocusBack(ctx.scope, action, id);
}
function ptSubmitFail(ctx, personEl, textEl) {
  ptSay(ctx.msg, "Add both a person and a prayer request.");
  if (personEl && !personEl.value.trim()) personEl.focus();
  else if (textEl) textEl.focus();
}
function ptSubmitOk(ctx, personEl, textEl, entry) {
  if (personEl) personEl.value = "";
  if (textEl) textEl.value = "";
  ptSay(ctx.msg, "Prayer request added for " + entry.person + ".");
  ptRenderList(ctx);
  if (personEl) personEl.focus();
}
function ptOnSubmit(ctx, ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  var personEl = ctx.scope.querySelector("#prPerson"), textEl = ctx.scope.querySelector("#prText");
  var entry = NTApp.addPrayer(personEl ? personEl.value : "", textEl ? textEl.value : "");
  if (!entry) { ptSubmitFail(ctx, personEl, textEl); return; }
  ptSubmitOk(ctx, personEl, textEl, entry);
}
function ptActPray(ctx, id, found) {
  var before = found.entry.prayed.length;
  NTApp.prayToday(id);
  ptSay(ctx.msg, found.entry.prayed.length > before ? "Marked prayed today for " + found.entry.person + "." : "Already marked prayed today for " + found.entry.person + ".");
  ptRenderList(ctx, "pray", id);
}
function ptActAnswered(ctx, id, found) {
  NTApp.setPrayerStatus(id, "answered");
  ptSay(ctx.msg, "Marked answered for " + found.entry.person + ". The request is kept — reopen it any time to carry it forward.");
  ptRenderList(ctx, "reopen", id);
}
function ptActReopen(ctx, id, found) {
  NTApp.setPrayerStatus(id, "open");
  ptSay(ctx.msg, "Reopened the request for " + found.entry.person + ".");
  ptRenderList(ctx, "answered", id);
}
function ptActPrivate(ctx, id, found) {
  var next = !(found.entry.sensitive === true);
  if (typeof NTApp.setEntrySensitive === "function") NTApp.setEntrySensitive(id, next);
  else found.entry.sensitive = next;
  ptPersist();
  ptSay(ctx.msg, next ? "Marked private for " + found.entry.person + "." : "Marked not private for " + found.entry.person + ".");
  ptRenderList(ctx, "private", id);
}
function ptOfferUndo(ctx, idx, removed) {
  try {
    NTApp.toast("Prayer request deleted", { undo: function () {
      var list = ptEnsure();
      list.splice(Math.min(idx, list.length), 0, removed);
      ptPersist(); ptRenderList(ctx);
    } });
    if (ctx && ctx.msg && typeof document !== "undefined") { var ub = document.createElement("button"); ub.type = "button"; ub.className = "btn"; ub.textContent = "Undo delete"; ub.setAttribute("aria-label", "Undo delete prayer request"); ub.addEventListener("click", function () { var list = ptEnsure(); list.splice(Math.min(idx, list.length), 0, removed); ptPersist(); ptRenderList(ctx); }); ctx.msg.textContent = ""; ctx.msg.appendChild(document.createTextNode("Prayer request deleted. ")); ctx.msg.appendChild(ub); }
  } catch (e) { /* toast is best-effort; deletion already persisted */ }
}
function ptActDelete(ctx, id, found) {
  var idx = found.index, removed = NTApp.deletePrayer(id);
  ptSay(ctx.msg, "Deleted the prayer request for " + (removed ? removed.person : "") + ".");
  ptRenderList(ctx);
  if (removed && typeof NTApp.toast === "function") ptOfferUndo(ctx, idx, removed);
}
function ptDispatchAction(ctx, action, id, found) {
  if (action === "pray") ptActPray(ctx, id, found);
  else if (action === "answered") ptActAnswered(ctx, id, found);
  else if (action === "reopen") ptActReopen(ctx, id, found);
  else if (action === "private") ptActPrivate(ctx, id, found);
  else if (action === "delete") ptActDelete(ctx, id, found);
}
function ptOnListClick(ctx, ev) {
  var btn = ev.target && ev.target.closest ? ev.target.closest("[data-pr-action]") : null;
  if (!btn || btn.disabled) return;
  var action = btn.getAttribute("data-pr-action"), id = btn.getAttribute("data-pr-id");
  var found = ptFind(id);
  if (!found) return;
  ptDispatchAction(ctx, action, id, found);
}
function ptPassageSaveBtn(ev) {
  return ev.target && ev.target.closest ? ev.target.closest("[data-pr-passage-save]") : null;
}
function ptPassageSaveTarget(ctx, btn) {
  var idx = +btn.getAttribute("data-pr-passage-save");
  var area = ctx.passageEl.querySelector("[data-pr-passage-text='" + idx + "']");
  var book = ctx.passageEl.dataset ? ctx.passageEl.dataset.prBook : "";
  var ch = ctx.passageEl.dataset ? +ctx.passageEl.dataset.prCh : NaN;
  return { idx: idx, area: area, book: book, ch: ch };
}
function ptPassageFocus(area) {
  if (area && area.focus) area.focus();
}
function ptOnPassageSave(ctx, ev) {
  var btn = ptPassageSaveBtn(ev);
  if (!btn || !ctx.passageEl) return;
  var t = ptPassageSaveTarget(ctx, btn);
  var entry = NTApp.savePassagePrayer(t.book, t.ch, t.idx, t.area ? t.area.value : "");
  if (!entry) {
    ptSay(ctx.msg, "Write a few words in that prompt first — blank prayers are simply skipped, never required.");
    ptPassageFocus(t.area);
    return;
  }
  if (t.area) t.area.value = "";
  ptSay(ctx.msg, "Saved your prayer from " + entry.person.replace(/ prayer$/, "") + ". Find it in your list below.");
  ptRenderList(ctx);
  ptPassageFocus(t.area);
}
function ptWirePassage(ctx) {
  if (!ctx.passageEl || ctx.passageEl.dataset.prWired) return;
  ctx.passageEl.dataset.prWired = "1";
  ctx.passageEl.addEventListener("click", function (ev) { ptOnPassageSave(ctx, ev); });
}
function ptWireForm(ctx) {
  if (!ctx.form || ctx.form.dataset.prWired) return;
  ctx.form.dataset.prWired = "1";
  ctx.form.addEventListener("submit", function (ev) { ptOnSubmit(ctx, ev); });
}
function ptWireList(ctx) {
  if (ctx.listEl.dataset.prWired) return;
  ctx.listEl.dataset.prWired = "1";
  ctx.listEl.addEventListener("click", function (ev) { ptOnListClick(ctx, ev); });
}
NTApp.wirePrayers = function (root) {
  var scope = root && root.querySelector ? root : document;
  var listEl = scope.querySelector("#prList");
  if (!listEl) return false;
  var ctx = { scope: scope, listEl: listEl, form: scope.querySelector("#prForm"), msg: scope.querySelector("#prMsg"), passageEl: scope.querySelector("#prPassage") };
  ptRenderList(ctx);
  ptWireForm(ctx);
  ptWireList(ctx);
  ptWirePassage(ctx);
  return true;
};
/* Merge helpers used by state.js mergeStore (loaded long before any import runs). */
NTApp.mergePlanOffset = function (a, b) { var out = {}; [a, b].forEach(function (m) { if (!m || typeof m !== "object" || Array.isArray(m)) return; Object.keys(m).forEach(function (k) { var v = typeof m[k] === "number" && isFinite(m[k]) ? Math.min(3650, Math.max(0, Math.round(m[k]))) : 0; if (v > (out[k] || 0)) out[k] = v; }); }); return out; };
NTApp.mergePrayers = function (a, b) { var byId = {}; [a, b].forEach(function (list) { (Array.isArray(list) ? list : []).forEach(function (e) { if (!e || typeof e !== "object" || typeof e.id !== "string") return; var old = byId[e.id]; var prayed = Array.from(new Set([].concat(old ? old.prayed || [] : [], e.prayed || []))).sort().slice(0, 365); if (!old || (e.updated || 0) >= (old.updated || 0)) byId[e.id] = Object.assign({}, e, { prayed: prayed }); else old.prayed = prayed; }); }); return Object.keys(byId).map(function (k) { return byId[k]; }).slice(0, 500); };
