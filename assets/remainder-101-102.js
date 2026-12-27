"use strict";
/* US-101 + US-102 remainder slices (static, local-only). Parent integrates:
   add a [data-us101-open] button (e.g. Plans) and a [data-us102-open] button
   (e.g. Overview) and load this file after the view scripts.

   US-101 audit (EPIC.md:161): the plan-certificate acceptance text is
   ALREADY met in assets/views-plans.js (certHtml/printCertificate: name,
   plan, start/finish dates, pct, print shows only the certificate, offered
   when a plan completes). The uncovered remainder of the story sentence --
   milestone celebration for a first mastered/finished book, a 30-day
   memorization streak, and a finished deck -- is what this sheet adds:
   it lists milestones computed live from NTApp.S and offers a print-ready
   certificate (name, milestone, dates, completion %) only for milestones
   already earned. Definitions are stated in the sheet and are honest
   local ones: "first finished book" = first book (canonical order) with
   every chapter marked read; "finished deck" = at least one card and
   every stored card at rep >= 3 (the mastered definition in
   views-memorize.js deckStats). A certificate's finish date is the day
   it is issued (today), not a stored completion timestamp -- none exists.
   Limits: plans are certified from S.done/S.planSkipped day counts and
   S.planStart/custom start dates; custom plans without stored day lists
   (days) are listed as not certifiable here (use the Plans certificate).
   No sharing/upload: printing is the share path, as in views-plans.js.

   US-102 audit (EPIC.md:162): ALREADY met in assets/views-overview.js --
   per-book [data-reset-book] buttons, window.confirm, and
   NTApp.resetBook(bookId), which deletes only that book's S.read and
   S.visited keys (prefix bookId|") and S.cards entries whose parsed book
   matches, then persists. This sheet is the accessible remainder:
   pick any book from anywhere, see the exact counts that will clear,
   confirm in-sheet (two taps), then delegate to NTApp.resetBook when
   present (own scoped copy with identical semantics as fallback).
   Honest limits (stated in the sheet): chapter notes (S.chNotes),
   favourites/stars, highlights and bookmarks in their separate
   nt-atlas-* keys are NOT progress and are kept; because a kept
   favourite re-adds its verse to deckRefs(), its card can be recreated
   on demand after a reset. Other books, plans, prayers and activity
   days are untouched.

   Dialog housekeeping mirrors comfort.js/notices.js: role=dialog +
   aria-modal, Tab trapped in the top sheet, Escape closes the top sheet
   (US-102 over US-101 when both are open), backdrop/outside clicks
   close, focus returns to the opener. Z-order 9100/9101 below
   shortcuts (10000). Sheets created: #us101Sheet/#us101Backdrop and
   #us102Sheet/#us102Backdrop (style #remainderStyle). Parent Esc-guard
   list: if the app keeps a central Escape handler, skip handling when
   NTApp.isUs101Open() or NTApp.isUs102Open() is true.
   API: NTApp.openUs101(), NTApp.closeUs101(), NTApp.isUs101Open(),
   NTApp.us101PanelHtml(), NTApp.us101Milestones(),
   NTApp.openUs102(bookId?), NTApp.closeUs102(), NTApp.isUs102Open(),
   NTApp.us102PanelHtml(), NTApp.us102BookCounts(bookId),
   NTApp.us102ResetBook(bookId). Openers: [data-us101-open] and
   [data-us102-open] (optional value = book id to preselect). */
window.NTApp = window.NTApp || {};

var REMAINDER_CSS = "#us101Backdrop,#us102Backdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9100}"
  + "#us101Sheet,#us102Sheet{position:fixed;left:0;right:0;bottom:0;z-index:9101;max-height:82vh;overflow:auto;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25)}"
  + "#us101Sheet[hidden],#us102Sheet[hidden],#us101Backdrop[hidden],#us102Backdrop[hidden]{display:none!important}"
  + "#us101Sheet .r-act,#us102Sheet .r-act{min-height:48px;padding:10px 16px;font:inherit;cursor:pointer}"
  + "#us101Sheet .us101-cert{border:2px solid var(--line,#e6e6ea);border-radius:12px;padding:18px;margin:14px 0;text-align:center}"
  + "#us101Sheet .us101-mile{border-top:1px solid var(--line,#e6e6ea);padding:10px 0}"
  + "#us102Sheet .r-warn{border:1px solid var(--destructive,#b3261e);border-radius:10px;padding:10px 12px}"
  + "@media print{#us101Backdrop,#us102Backdrop,#us102Sheet{display:none!important}#us101Sheet{position:static;max-height:none;box-shadow:none;border:0}#us101Sheet .us101-ctl{display:none!important}}";

var rSheets = {}, rStack = [], rWired = false;
var us101Name = "", us102Book = "", us102Armed = "";

function rEsc(s) {
  if (typeof NTApp.esc === "function") return NTApp.esc(s);
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function rStore() { return NTApp.S || {}; }
function rBookName(id) {
  var b = typeof NTApp.bookById === "function" ? NTApp.bookById(id) : null;
  return b ? b.name : String(id || "");
}
function rToast(msg) { if (typeof NTApp.toast === "function") NTApp.toast(msg); }
function rToday() {
  if (typeof NTApp.todayKey === "function") return NTApp.todayKey();
  if (typeof NTApp.localDay === "function") return NTApp.localDay(Date.now());
  return "";
}
var R_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function rFmtDay(s) {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return "not started";
  var p = s.split("-");
  return (+p[2]) + " " + R_MONTHS[(+p[1]) - 1] + " " + p[0];
}
function rDayOfTs(ts) {
  if (typeof ts !== "number" || !isFinite(ts)) return "";
  if (typeof NTApp.localDay === "function") return NTApp.localDay(ts);
  var d = new Date(ts), pad = function (n) { return n < 10 ? "0" + n : String(n); };
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
/* ---- US-101 milestone computation (pure reads over NTApp.S) ---- */
function rCountDone(storeKey, total, skippedList) {
  var done = rStore().done || {}, skipped = {}, n = 0;
  (skippedList || []).forEach(function (i) { skipped[i] = true; });
  for (var i = 0; i < total; i++) {
    if (done[storeKey + "-" + i]) n++;
    else if (skipped[i]) n++;
  }
  return n;
}
function rDoneOnly(storeKey, total) {
  var done = rStore().done || {}, n = 0;
  for (var i = 0; i < total; i++) if (done[storeKey + "-" + i]) n++;
  return n;
}
function rPlanItem(label, storeKey, total, start, skippedList, certifiable) {
  var done = storeKey ? rDoneOnly(storeKey, total) : 0;
  var settled = rCountDone(storeKey || "", total, skippedList);
  return {
    label: label, total: total, done: done, start: start,
    pct: total ? Math.round(done / total * 100) : 0,
    complete: !!certifiable && total > 0 && settled >= total,
    certifiable: !!certifiable
  };
}
function rLegacyPlans() {
  var starts = rStore().planStart || {}, skipped = rStore().planSkipped || {};
  return [7, 30, 90].map(function (n) {
    return rPlanItem(n + "-day plan", "plan" + n, n, rDayOfTs(starts[String(n)]), skipped["plan" + n] || [], true);
  });
}
function rPresetPlans() {
  if (typeof NTApp.planPresets !== "function") return [];
  var skipped = rStore().planSkipped || {}, starts = rStore().planStart || {};
  return NTApp.planPresets().map(function (p) {
    var key = "preset-" + p.id;
    return rPlanItem(p.name, key, p.days || 0, rDayOfTs(starts[key]), skipped[key] || [], true);
  });
}
function rCustomPlans() {
  var list = rStore().customPlans || [];
  return list.map(function (cp) {
    var total = cp.days && cp.days.length ? cp.days.length : 0;
    var item = rPlanItem(cp.name || "Custom plan", "", total, cp.start || "", cp.skippedDays || [], !!total);
    item.done = (cp.doneDays || []).filter(function (i) { return i < total; }).length;
    item.pct = total ? Math.round(item.done / total * 100) : 0;
    item.complete = !!total && (item.done + (cp.skippedDays || []).length >= total);
    return item;
  });
}
function rIsChapterRead(bookId, ch) {
  if (typeof NTApp.isRead === "function") return !!NTApp.isRead(bookId, ch);
  return !!((rStore().read || {})[bookId + "|" + ch]);
}
function rFirstFinishedBook() {
  var ids = (NTApp.NT_ORDER && NTApp.NT_ORDER.length ? NTApp.NT_ORDER :
    (NTApp.BOOKS || []).map(function (b) { return b.id; }));
  if (typeof NTApp.chapterCount !== "function") return null;
  for (var i = 0; i < ids.length; i++) {
    var total = NTApp.chapterCount(ids[i]), done = 0;
    for (var c = 1; c <= total; c++) if (rIsChapterRead(ids[i], c)) done++;
    if (total > 0 && done >= total) return { bookId: ids[i], name: rBookName(ids[i]), total: total };
  }
  return null;
}
function rStreakInfo() {
  var days = 0;
  if (typeof NTApp.streakDays === "function") {
    try { days = Math.max(0, Math.round(+NTApp.streakDays() || 0)); } catch (e) { days = 0; }
  }
  return { days: days, goal: 30, met: days >= 30, pct: Math.min(100, Math.round(days / 30 * 100)) };
}
function rDeckInfo() {
  var cards = rStore().cards || {}, keys = Object.keys(cards);
  var mastered = keys.filter(function (k) { return cards[k] && (cards[k].rep || 0) >= 3; }).length;
  return {
    total: keys.length, mastered: mastered,
    complete: keys.length > 0 && mastered >= keys.length,
    pct: keys.length ? Math.round(mastered / keys.length * 100) : 0
  };
}
function rMilestones() {
  return {
    plans: rLegacyPlans().concat(rPresetPlans(), rCustomPlans()),
    firstBook: rFirstFinishedBook(), streak: rStreakInfo(), deck: rDeckInfo()
  };
}
function rCertList(ms) {
  var out = [];
  ms.plans.forEach(function (p) {
    if (p.complete) out.push({ label: p.label, detail: p.done + "/" + p.total + " days done", start: p.start, pct: p.pct });
  });
  if (ms.firstBook) out.push({ label: "First finished book: " + ms.firstBook.name, detail: "all " + ms.firstBook.total + " chapters read (first finished, in reading order)", start: "", pct: 100 });
  if (ms.streak.met) out.push({ label: "30-day memorization streak", detail: ms.streak.days + " active days", start: "", pct: 100 });
  if (ms.deck.complete) out.push({ label: "Finished deck", detail: ms.deck.mastered + "/" + ms.deck.total + " cards mastered (3+ correct in a row)", start: "", pct: 100 });
  return out;
}
function rCertHtml(cert, idx, name) {
  var who = String(name || "").trim() || "A reader of the New Testament";
  return "<section class='us101-cert' data-us101-cert='" + idx + "'>" +
    "<h3 style='margin-top:0'>Certificate of completion</h3>" +
    "<p>This certificate marks that <b>" + rEsc(who) + "</b> completed <b>" + rEsc(cert.label) + "</b>.</p>" +
    "<p class='muted'>" + rEsc(cert.detail) + " - " + cert.pct + "% complete<br>" +
    (cert.start ? "Started " + rFmtDay(cert.start) + " - " : "") +
    "Certificate issued " + rFmtDay(rToday()) + "</p></section>";
}
function rMileHtml(p) {
  var txt = p.certifiable ? (p.complete && p.done === 0 ? "all " + p.total + " days settled by skips (0% done)" : p.done + "/" + p.total + " days done (" + p.pct + "%)") :
    "day list not stored here - use the Plans view certificate";
  return "<div class='us101-mile'><b>" + rEsc(p.label) + "</b> <span class='muted'>" + txt +
    (p.complete ? " - complete" : "") + "</span></div>";
}
function us101PanelHtml() {
  var ms = rMilestones(), certs = rCertList(ms);
  var certsHtml = certs.map(function (c, i) { return rCertHtml(c, i, us101Name); }).join("");
  var printBtns = certs.map(function (c, i) {
    return "<button type='button' class='btn tonal r-act us101-ctl' data-us101-act='print' data-us101-idx='" + i + "'>Print: " + rEsc(c.label) + "</button> ";
  }).join("");
  var head = "<div class='row us101-ctl' style='align-items:center;justify-content:space-between'>" +
    "<h2 id='us101SheetTitle' style='margin:0'>Milestones &amp; certificates</h2>" +
    "<button type='button' class='btn tonal r-act' data-us101-act='close'>Close</button></div>" +
    "<p class='muted us101-ctl'>Celebrate what is already earned, computed live from this device. A certificate appears only for a completed plan, your first finished book, a 30-day streak, or a finished deck (every stored card mastered).</p>" +
    "<p class='us101-ctl'><label>Your name for certificates<br><input type='text' id='us101Name' value='" + rEsc(us101Name) + "' placeholder='Who should this name?' style='width:100%;box-sizing:border-box'></label></p>";
  var planHtml = ms.plans.map(rMileHtml).join("");
  var extra = "<div class='us101-mile'><b>First finished book</b> <span class='muted'>" +
    (ms.firstBook ? rEsc(ms.firstBook.name) + " - all " + ms.firstBook.total + " chapters read" : "no book fully read yet") + "</span></div>" +
    "<div class='us101-mile'><b>Memorization streak</b> <span class='muted'>" + ms.streak.days + "/30 days" + (ms.streak.met ? " - reached" : "") + "</span></div>" +
    "<div class='us101-mile'><b>Deck</b> <span class='muted'>" + ms.deck.mastered + "/" + ms.deck.total + " cards mastered" + (ms.deck.complete ? " - finished" : "") + "</span></div>";
  var foot = certs.length ?
    "<p class='row us101-ctl'>" + printBtns + "</p><p class='muted us101-ctl'>Printing shows only the chosen certificate, with the dates and percentage above. The finish date is the day the certificate is issued.</p>" :
    "<p class='muted us101-ctl'>Nothing to certify yet. Finish a plan in Plans, read every chapter of a book, keep a 30-day streak, or master every card in your deck, and its certificate will appear here.</p>";
  return head + "<h3 class='us101-ctl'>Your milestones</h3>" + planHtml + extra + certsHtml + foot;
}
function us101Print(idx) {
  var sheet = rSheets.us101 && rSheets.us101.sheet;
  if (!sheet || typeof window.print !== "function") { rToast("Printing is not available in this browser"); return; }
  var input = sheet.querySelector ? sheet.querySelector("#us101Name") : null;
  if (input) us101Name = input.value || "";
  sheet.innerHTML = us101PanelHtml();
  var certs = sheet.querySelectorAll ? sheet.querySelectorAll("[data-us101-cert]") : [];
  var hidden = [];
  for (var i = 0; i < certs.length; i++) {
    if (String(i) !== String(idx)) { hidden.push(certs[i]); certs[i].style.display = "none"; }
  }
  function restore() { hidden.forEach(function (el) { el.style.display = ""; }); }
  window.addEventListener("afterprint", restore, { once: true });
  window.print();
  window.setTimeout(restore, 800);
}
function us101OnSheetClick(e) {
  var btn = rActOf(e, "us101", "us101Sheet");
  if (!btn) return;
  if (btn.dataset.us101Act === "close") { rClose("us101", true); return; }
  if (btn.dataset.us101Act === "print") us101Print(btn.dataset.us101Idx);
}
/* ---- US-102 per-book reset ---- */
function us102BookCounts(bookId) {
  var s = rStore(), prefix = bookId + "|", read = 0, visited = 0, cards = 0;
  Object.keys(s.read || {}).forEach(function (k) { if (k.indexOf(prefix) === 0) read++; });
  Object.keys(s.visited || {}).forEach(function (k) { if (k.indexOf(prefix) === 0) visited++; });
  if (typeof NTApp.parseRef === "function") {
    Object.keys(s.cards || {}).forEach(function (ref) {
      var p = NTApp.parseRef(ref);
      if (p && p.book === bookId) cards++;
    });
  }
  return { bookId: bookId, read: read, visited: visited, cards: cards };
}
function rUs102ResetTargetOk(bookId) { return !!bookId && !(NTApp.BOOK_INDEX && !NTApp.BOOK_INDEX[bookId]); }
function rDeletePrefixedKeys(obj, prefix) {
  Object.keys(obj || {}).forEach(function (k) { if (k.indexOf(prefix) === 0) delete obj[k]; });
}
function rDeleteBookCards(cards, bookId) {
  if (typeof NTApp.parseRef !== "function") return;
  Object.keys(cards || {}).forEach(function (ref) {
    var p = NTApp.parseRef(ref);
    if (p && p.book === bookId) delete cards[ref];
  });
}
function rResetBookFallback(bookId, s, prefix) {
  rDeletePrefixedKeys(s.read, prefix);
  rDeletePrefixedKeys(s.visited, prefix);
  rDeleteBookCards(s.cards, bookId);
  if (typeof NTApp.persist === "function") NTApp.persist();
}
function us102ResetBook(bookId) {
  if (!rUs102ResetTargetOk(bookId)) return null;
  var before = us102BookCounts(bookId), s = rStore(), prefix = bookId + "|";
  if (typeof NTApp.resetBook === "function") NTApp.resetBook(bookId);
  else rResetBookFallback(bookId, s, prefix);
  if (typeof NTApp.updateOverallProgress === "function") NTApp.updateOverallProgress();
  return before;
}
function rCountsText(c) {
  return c.read + " read chapter(s), " + c.visited + " visited chapter(s), " + c.cards + " card(s)";
}
function us102PanelHtml() {
  var books = NTApp.BOOKS || [];
  var opts = books.map(function (b) {
    return "<option value='" + rEsc(b.id) + "'" + (b.id === us102Book ? " selected" : "") + ">" + rEsc(b.name) + "</option>";
  }).join("");
  var counts = us102Book ? us102BookCounts(us102Book) : null;
  var armed = us102Armed && us102Armed === us102Book;
  var preview = counts ?
    "<p aria-live='polite'><b>" + rEsc(rBookName(us102Book)) + "</b> now has: " + rCountsText(counts) + ".</p>" : "";
  var confirmBtn = counts ?
    "<button type='button' class='btn r-act' data-us102-act='arm'>" +
    (armed ? "Tap again to confirm reset of " + rEsc(counts && rBookName(us102Book)) : "Reset progress for " + rEsc(rBookName(us102Book))) + "</button>" : "";
  return "<div class='row' style='align-items:center;justify-content:space-between'>" +
    "<h2 id='us102SheetTitle' style='margin:0'>Reset progress for one book</h2>" +
    "<button type='button' class='btn tonal r-act' data-us102-act='close'>Close</button></div>" +
    "<p class='muted'>Redo one book without erasing everything. Pick a book, check what will clear, then confirm.</p>" +
    "<p class='row'><label>Book <select id='us102Book' class='r-act'>" + opts + "</select></label></p>" + preview +
    "<div class='r-warn'><p style='margin:0 0 8px'><b>What clears:</b> only this book's read and visited chapters and its flashcards. <b>What stays:</b> every other book, your plans, prayers, chapter notes, favourites, highlights and bookmarks. Resetting cannot be undone on this device.</p>" +
    confirmBtn + (armed ? " <button type='button' class='btn tonal r-act' data-us102-act='cancel'>Cancel reset</button>" : "") + "</div>";
}
function us102DoReset() {
  var before = us102ResetBook(us102Book);
  us102Armed = "";
  if (!before) { rToast("Could not reset that book"); return; }
  rToast("Reset " + rBookName(before.bookId) + ": cleared " + rCountsText(before) + ". Other books untouched.");
  var sheet = rSheets.us102 && rSheets.us102.sheet;
  if (sheet) sheet.innerHTML = us102PanelHtml();
  if (typeof NTApp.renderOverview === "function") { try { NTApp.renderOverview(); } catch (e) { /* overview optional */ } }
}
function us102OnSheetClick(e) {
  var btn = rActOf(e, "us102", "us102Sheet");
  if (!btn) return;
  var act = btn.dataset.us102Act;
  if (act === "close") { rClose("us102", true); return; }
  if (act === "cancel") { us102Armed = ""; var sh = rSheets.us102.sheet; if (sh) sh.innerHTML = us102PanelHtml(); return; }
  if (act === "arm") {
    if (us102Armed === us102Book) us102DoReset();
    else { us102Armed = us102Book; var sh2 = rSheets.us102.sheet; if (sh2) sh2.innerHTML = us102PanelHtml(); }
  }
}
function us102OnSheetChange(e) {
  if (!e || !e.target || e.target.id !== "us102Book") return;
  us102Book = e.target.value || "";
  us102Armed = "";
  var sheet = rSheets.us102 && rSheets.us102.sheet;
  if (sheet) sheet.innerHTML = us102PanelHtml();
}
/* ---- shared sheet plumbing (mirrors comfort.js/notices.js) ---- */
function rActOf(e, prefix, sheetId) {
  if (!e || !e.target) return null;
  var el = e.target, sheet = rSheets[prefix] && rSheets[prefix].sheet;
  while (el && el !== sheet) {
    if (el.dataset && el.dataset[prefix + "Act"]) { if (e.preventDefault) e.preventDefault(); return el; }
    el = el.parentNode;
  }
  return null;
}
function rIsOpen(prefix) {
  var r = rSheets[prefix];
  return !!(r && r.sheet && !r.sheet.hidden);
}
function rTop() { return rStack.length ? rStack[rStack.length - 1] : null; }
function rClose(prefix, returnFocus) {
  var r = rSheets[prefix];
  if (r) { if (r.sheet) r.sheet.hidden = true; if (r.backdrop) r.backdrop.hidden = true; }
  rStack = rStack.filter(function (p) { return p !== prefix; });
  if (prefix === "us102") us102Armed = "";
  if (!returnFocus || !r) return;
  var t = r.returnEl;
  if (t && t.focus) t.focus();
}
function rPreselectUs102(prefix, preselect) {
  if (prefix === "us102" && preselect) { us102Book = preselect; us102Armed = ""; }
  if (prefix === "us102" && !us102Book && (NTApp.BOOKS || []).length) us102Book = NTApp.BOOKS[0].id;
}
function rActiveElement() { return (typeof document !== "undefined" && document.activeElement) || null; }
function rFocusFirst(sheet) {
  var btns = sheet.querySelectorAll ? sheet.querySelectorAll("button,select,input") : [];
  if (btns[0] && btns[0].focus) btns[0].focus();
}
function rOpen(prefix, render, preselect) {
  var r = rEnsure(prefix);
  if (!r) return false;
  rPreselectUs102(prefix, preselect);
  r.returnEl = rActiveElement();
  r.sheet.innerHTML = render();
  r.backdrop.hidden = false;
  r.sheet.hidden = false;
  if (rStack.indexOf(prefix) < 0) rStack.push(prefix);
  rFocusFirst(r.sheet);
  return true;
}
function rTrapTab(e, prefix) {
  var r = rSheets[prefix];
  if (!r || !r.sheet.querySelectorAll) return;
  var btns = r.sheet.querySelectorAll("button,select,input"), visible = [];
  for (var i = 0; i < btns.length; i++) if (!btns[i].hidden && !btns[i].disabled) visible.push(btns[i]);
  if (!visible.length) return;
  if (!r.sheet.contains(document.activeElement)) { e.preventDefault(); visible[0].focus(); return; }
  var first = visible[0], last = visible[visible.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function rOnKeydown(e) {
  if (!e || !rStack.length) return;
  var top = rTop();
  if (e.key === "Escape") {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    rClose(top, true);
    return;
  }
  if (e.key === "Tab") rTrapTab(e, top);
}
function rOpenerOf(target, attr) {
  var el = target;
  while (el && el.nodeType === 1) {
    if (el.getAttribute && el.getAttribute(attr) !== null) return el;
    el = el.parentNode;
  }
  return null;
}
function rInside(target, prefix) {
  var r = rSheets[prefix], el = target;
  while (el) {
    if (r && (el === r.sheet || el === r.backdrop)) return true;
    el = el.parentNode;
  }
  return false;
}
function rCloseTopIfOutside(e) {
  var top = rTop();
  if (!top) return;
  var path = (e.composedPath && e.composedPath()) || [], sh = rSheets[top];
  if (path.indexOf(sh.sheet) < 0 && path.indexOf(sh.backdrop) < 0 && !rInside(e.target, top)) rClose(top, false);
}
function rOnDocClick(e) {
  if (!e || !e.target) return;
  var o101 = rOpenerOf(e.target, "data-us101-open");
  if (o101) { if (e.preventDefault) e.preventDefault(); rOpen("us101", us101PanelHtml); return; }
  var o102 = rOpenerOf(e.target, "data-us102-open");
  if (o102) {
    if (e.preventDefault) e.preventDefault();
    rOpen("us102", us102PanelHtml, o102.getAttribute("data-us102-open") || "");
    return;
  }
  rCloseTopIfOutside(e);
}
function rEnsure(prefix) {
  if (rSheets[prefix]) return rSheets[prefix];
  if (typeof document === "undefined" || !document.body || !document.createElement) return null;
  rEnsureStyle();
  var backdrop = document.createElement("div");
  backdrop.id = prefix + "Backdrop";
  backdrop.setAttribute("aria-hidden", "true");
  backdrop.hidden = true;
  backdrop.addEventListener("click", function () { rClose(prefix, true); });
  var sheet = document.createElement("div");
  sheet.id = prefix + "Sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-labelledby", prefix + "SheetTitle");
  sheet.hidden = true;
  sheet.addEventListener("click", prefix === "us101" ? us101OnSheetClick : us102OnSheetClick);
  if (prefix === "us102") sheet.addEventListener("change", us102OnSheetChange);
  document.body.appendChild(backdrop);
  document.body.appendChild(sheet);
  rSheets[prefix] = { sheet: sheet, backdrop: backdrop, returnEl: null };
  return rSheets[prefix];
}
function rEnsureStyle() {
  if (document.getElementById("remainderStyle")) return true;
  var el = document.createElement("style");
  el.id = "remainderStyle";
  el.type = "text/css";
  el.textContent = REMAINDER_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function rWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!rEnsure("us101") || !rEnsure("us102")) return false;
  if (rWired) return true;
  rWired = true;
  document.addEventListener("click", rOnDocClick, false);
  document.addEventListener("keydown", rOnKeydown, false);
  return true;
}
NTApp.openUs101 = function () { return rOpen("us101", us101PanelHtml); };
NTApp.closeUs101 = function () { rClose("us101", true); };
NTApp.isUs101Open = function () { return rIsOpen("us101"); };
NTApp.us101PanelHtml = us101PanelHtml;
NTApp.us101Milestones = rMilestones;
NTApp.openUs102 = function (bookId) { return rOpen("us102", us102PanelHtml, bookId || ""); };
NTApp.closeUs102 = function () { rClose("us102", true); };
NTApp.isUs102Open = function () { return rIsOpen("us102"); };
NTApp.us102PanelHtml = us102PanelHtml;
NTApp.us102BookCounts = us102BookCounts;
NTApp.us102ResetBook = us102ResetBook;
NTApp.wireRemainder101102 = rWire;
if (typeof document !== "undefined") {
  if (document.body) rWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", rWire);
}
