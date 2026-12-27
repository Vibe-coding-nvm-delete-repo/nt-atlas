"use strict";
/* US-053 verse action sheet (bottom sheet for one verse).
   Design decisions (deviate from EPIC tap wording on purpose, per task spec):
   - LONG-PRESS is the touch trigger: pointerdown on a chapter verse for
     VA_LONG_MS (550ms). A plain tap still stars via the existing click
     handler in views-read.js wireReadExtras, and Enter/Space still star.
     The click that follows a fired long-press is suppressed in capture
     phase so lifting the finger never also stars/un-stars the verse.
   - Keyboard trigger: Shift+Enter on a focused verse (capture phase, so
     plain-Enter star handling in wireVerseKeys never runs). Ignored while
     typing or when the event starts inside a term/open chip; Ctrl/Meta/Alt
     variants are left to the browser. NTApp._lastFocusV (set by focusin in
     wireReadExtras) is the fallback verse when focus is not on the verse.
   - API reuse (all read-only inspection, nothing edited here): copy text
     replicates the private copyRef formula in views-read.js using
     NTApp.refText/verseText/copyText; Share uses navigator.share and falls
     back to copying the verse link; Listen-from-here reuses the existing
     [data-listen-from] buttons (their wired handler reads dataset at click
     time, so the nearest such button is re-pointed at this verse, clicked,
     then restored); Highlight/Bookmark/Star call NTApp.toggleHighlight /
     toggleBookmark / toggleFav and keep the wireVerseActions scroll-
     preserve re-render pattern; notes jump expands the inline verse-note
     toggle for the verse's section; toasts via NTApp.toast.
   Boot (parent wires it): NTApp.wireVerseActionsSheet() — idempotent.
   Pure helpers are exposed as NTApp._verseActionsHelpers for tests.
   US-023: pubLinksOn() on => ESV/NRSVue anchors + footer toggle; off => empty pub box.
   US-127 clean share links: vaShareUrlFor emits origin+site-root/<slug>/<ch>/#verse-<v> (the prerender canonical shape, base+slug/ch/ with trailing slash) ONLY when href is already a prerender book/chapter path (known book-slug segment). prerender/ is not yet merged at the site root and 404.html has no redirect into the app, so a clean URL from the app root would 404 today; app-root hrefs therefore keep the legacy #BOOK.ch.v hash, which app.js parseHash still opens. Unknown clean paths (slug segment not a known book slug) also keep that hash but on the origin root (origin + "/#BOOK.ch.v"), never path+hash (404); /nt-atlas/ subpath loss is acceptable there only. Origin/site-root derive from href (no hardcoded origin), so local clean paths stay local. */
window.NTApp = window.NTApp || {};
var VA_LONG_MS = 550;
var VA_MOVE_PX = 10;
var vaCtx = null;
var vaSheet = null;
var vaBackdrop = null;
var vaPress = { timer: null, x: 0, y: 0, v: 0, el: null };
var vaSuppress = { v: 0, until: 0 };

function vaShouldOpenKey(k) { return k.key === "Enter" && k.shiftKey && !k.ctrlKey && !k.metaKey && !k.altKey && !k.typing && !k.inTermOrOpen; }
function vaIsLongDue(start, cur, elapsed) { if (elapsed < VA_LONG_MS) return false; return !vaMovedTooFar(start, cur); }
function vaMovedTooFar(a, b) { var dx = (b.clientX || 0) - (a.clientX || 0); var dy = (b.clientY || 0) - (a.clientY || 0); return dx * dx + dy * dy > VA_MOVE_PX * VA_MOVE_PX; }
function vaCopyTextFor(ref, text) { return ref + " - " + text + " (Berean Standard Bible)"; }
function vaSlugOf(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
function vaKnownSlugs() { var out = []; (NTApp.BOOKS || []).forEach(function (b) { out.push(vaSlugOf(b.name)); }); return out; }
function vaBookSlug(book, fb) { var hit = ""; (NTApp.BOOKS || []).forEach(function (b) { if (String(b.id).toUpperCase() === String(book || "").toUpperCase() || vaSlugOf(b.name) === vaSlugOf(book)) hit = vaSlugOf(b.name); }); return hit || fb || vaSlugOf(book); }
function vaCleanBase(href) {
  var raw = String(href || "").split("#")[0].split("?")[0], origin = "", path = raw, hi = raw.indexOf("://");
  if (hi >= 0) { var sl = raw.indexOf("/", hi + 3); if (sl < 0) sl = raw.length; origin = raw.slice(0, sl); path = raw.slice(sl); }
  var segs = path.split("/").filter(Boolean), known = vaKnownSlugs(), at = -1, last = segs[segs.length - 1];
  if (segs.length >= 2 && /^\d+$/.test(last) && known.indexOf(String(segs[segs.length - 2]).toLowerCase()) >= 0) at = segs.length - 2;
  else if (segs.length >= 1 && known.indexOf(String(last).toLowerCase()) >= 0) at = segs.length - 1;
  if (at < 0) return null;
  var root = segs.slice(0, at).join("/");
  return { base: origin + "/" + (root ? root + "/" : ""), slug: String(segs[at]).toLowerCase() };
}
function vaShareUrlFor(href, book, ch, v) {
  var clean = vaCleanBase(href);
  if (clean) return clean.base + vaBookSlug(book, clean.slug) + "/" + ch + "/#" + vaBookSlug(book, clean.slug) + "-" + ch + "-" + v;
  var raw = String(href || "").split("#")[0].split("?")[0], origin = "", path = raw, hi = raw.indexOf("://");
  if (hi >= 0) { var sl = raw.indexOf("/", hi + 3); if (sl < 0) sl = raw.length; origin = raw.slice(0, sl); path = raw.slice(sl); }
  var segs = path.split("/").filter(Boolean), known = vaKnownSlugs(), last = segs[segs.length - 1];
  var slugSeg = segs.length >= 2 ? (/^\d+$/.test(last) ? segs[segs.length - 2] : last) : "";
  if (slugSeg && /^[a-z0-9-]+$/i.test(slugSeg) && known.indexOf(String(slugSeg).toLowerCase()) < 0) return origin + "/#" + book + "." + ch + "." + v;
  return String(href || "").split("#")[0] + "#" + book + "." + ch + "." + v;
}
function vaResolveNoteStart(sections, v) {
  var best = null;
  if (!sections) return v;
  sections.forEach(function (s) { if (s.start <= v) best = s.start; });
  if (best === null) return v;
  return best;
}
function vaActionLabels(s) {
  return [ { act: "copy", label: "Copy verse", pressed: false },
    { act: "share", label: "Share verse", pressed: false },
    { act: "listen", label: "Listen from here", pressed: false },
    { act: "highlight", label: s.highlighted ? "Remove highlight" : "Highlight verse", pressed: !!s.highlighted },
    { act: "bookmark", label: s.bookmarked ? "Remove bookmark" : "Bookmark verse", pressed: !!s.bookmarked },
    { act: "star", label: s.starred ? "Remove star" : "Star verse", pressed: !!s.starred },
    { act: "notes", label: "Go to verse in notes", pressed: false },
    { act: "close", label: "Close", pressed: false }
  ];
}
function vaRefOf(book, ch, v) { if (NTApp.refText) return NTApp.refText(book, ch, v); return book + " " + ch + ":" + v; }
function vaVerseTextOf(book, ch, v) { if (typeof NTApp.verseText === "function") return NTApp.verseText(book, ch, v) || ""; return ""; }
function vaStateOf(v) {
  if (!NTApp.state) return null;
  if (!v) return null;
  return { book: NTApp.state.book, ch: NTApp.state.ch, v: v, ref: vaRefOf(NTApp.state.book, NTApp.state.ch, v) };
}
function vaIsStarred(ctx) {
  if (!NTApp.isFav) return false;
  return !!NTApp.isFav(ctx.book, ctx.ch, ctx.v);
}
function vaIsHighlighted(ctx) {
  if (NTApp.isHighlighted) return !!NTApp.isHighlighted(ctx.book, ctx.ch, ctx.v);
  if (NTApp.highlightColor) return NTApp.highlightColor(ctx.book, ctx.ch, ctx.v) !== null;
  return false;
}
function vaIsBookmarked(ctx) {
  if (!NTApp.isBookmarked) return false;
  return !!NTApp.isBookmarked(ctx.book, ctx.ch, ctx.v);
}
function vaPubLinksOn() { if (typeof NTApp.pubLinksOn === "function") return !!NTApp.pubLinksOn(); return !!(NTApp.S && NTApp.S.ui && NTApp.S.ui.pubLinks === true); }
function vaPubSet(on) { if (typeof NTApp.setPubLinks === "function") return !!NTApp.setPubLinks(on); NTApp.S = NTApp.S || {}; NTApp.S.ui = NTApp.S.ui || {}; NTApp.S.ui.pubLinks = !!on; if (NTApp.persist) NTApp.persist(); return !!on; }
function vaEscAttr(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
function vaPubAnchor(url, label, ref) { var aria = vaEscAttr("View " + ref + " in " + label + " (opens in a new tab)"); return "<a class='btn' href='" + vaEscAttr(url) + "' target='_blank' rel='noopener' aria-label='" + aria + "' style='display:block;width:100%;min-height:44px;margin:4px 0;padding:10px 14px'>" + label + " ↗ (new tab)</a>"; }
function vaPubLinkHtml(ctx) { if (!ctx) return ""; if (!vaPubLinksOn()) return ""; if (typeof NTApp.esvUrl !== "function") return ""; if (typeof NTApp.nrsvueUrl !== "function") return ""; var esv = NTApp.esvUrl(ctx.ref), nrs = NTApp.nrsvueUrl(ctx.ref); if (!esv || !nrs) return ""; return vaPubAnchor(esv, "ESV", ctx.ref) + vaPubAnchor(nrs, "NRSVue via BibleGateway", ctx.ref); }
function vaSyncPubLinks() { if (!vaSheet) return; var box = vaSheet.querySelector("[data-va-pub]"); if (box) box.innerHTML = vaPubLinksOn() ? vaPubLinkHtml(vaCtx) : ""; var tog = vaSheet.querySelector("[data-va-pub-toggle]"); if (!tog) return; var on = vaPubLinksOn(); tog.textContent = on ? "Hide publisher links" : "Show publisher links"; tog.setAttribute("aria-pressed", on ? "true" : "false"); }
function vaActPubToggle() { var on = vaPubSet(!vaPubLinksOn()); vaSyncSheet(); vaToast(typeof NTApp.esvUrl !== "function" ? "Publisher links are not available in this build" : on ? "Publisher links shown" : "Publisher links hidden"); var tog = vaSheet ? vaSheet.querySelector("[data-va-pub-toggle]") : null; if (tog && tog.focus) tog.focus(); }
function vaToast(msg) { if (NTApp.toast) NTApp.toast(msg); }
function vaVerseEl(v) { return document.querySelector("#chapterText .v[data-v='" + v + "']"); }
function vaFocusVerse(v) {
  var el = vaVerseEl(v);
  if (!el) return false;
  if (!el.focus) return false;
  try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  return true;
}
function vaButtonHtml(act, label) {
  return "<button type='button' class='btn' data-va-act='" + act + "' aria-pressed='false' style='display:block;width:100%;min-height:44px;text-align:left;margin:4px 0;padding:10px 14px'>" + label + "</button>";
}
function vaSheetHtml() {
  var labels = vaActionLabels({ highlighted: false, bookmarked: false, starred: false });
  var h = "<h2 data-va-title style='font-size:18px;margin:4px 0'>Verse actions</h2>";
  h += "<p class='muted' data-va-excerpt style='margin:4px 0 8px'></p><div data-va-pub></div><button type='button' class='btn muted' data-va-pub-toggle aria-pressed='false' style='display:block;width:100%;min-height:44px;text-align:left;margin:4px 0 8px;padding:10px 14px;font-size:13px'>Show publisher links</button>";
  labels.forEach(function (it) { h += vaButtonHtml(it.act, it.label); });
  return h;
}
function vaEnsureSheet() {
  if (vaSheet) return vaSheet;
  vaBackdrop = document.createElement("div");
  vaBackdrop.setAttribute("aria-hidden", "true");
  vaBackdrop.setAttribute("data-va-backdrop", "");
  vaBackdrop.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:10000";
  vaSheet = document.createElement("div");
  vaSheet.setAttribute("data-va-sheet", "");
  vaSheet.setAttribute("role", "dialog");
  vaSheet.setAttribute("aria-modal", "true");
  vaSheet.setAttribute("aria-label", "Verse actions");
  vaSheet.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:10001;max-height:75vh;overflow:auto;padding:12px 16px 16px;background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25)";
  vaSheet.innerHTML = vaSheetHtml();
  vaSheet.hidden = true;
  vaBackdrop.hidden = true;
  document.body.appendChild(vaBackdrop);
  document.body.appendChild(vaSheet);
  vaSheet.addEventListener("click", vaOnSheetClick);
  return vaSheet;
}
function vaApplyLabel(btn, item) {
  btn.textContent = item.label;
  btn.setAttribute("aria-pressed", item.pressed ? "true" : "false");
  btn.setAttribute("aria-label", item.label);
}
function vaSyncSheet() {
  if (!vaSheet) return;
  if (!vaCtx) return;
  vaSheet.setAttribute("aria-label", "Verse " + vaCtx.ref + " actions");
  var title = vaSheet.querySelector("[data-va-title]");
  if (title) title.textContent = vaCtx.ref;
  var ex = vaSheet.querySelector("[data-va-excerpt]");
  if (ex) ex.textContent = vaVerseTextOf(vaCtx.book, vaCtx.ch, vaCtx.v);
  var labels = vaActionLabels({ starred: vaIsStarred(vaCtx), highlighted: vaIsHighlighted(vaCtx), bookmarked: vaIsBookmarked(vaCtx) });
  var byAct = {};
  labels.forEach(function (it) { byAct[it.act] = it; });
  vaSheet.querySelectorAll("[data-va-act]").forEach(function (btn) { vaApplyButton(btn, byAct); }); vaSyncPubLinks();
}
function vaApplyButton(btn, byAct) {
  var item = byAct[btn.dataset.vaAct];
  if (!item) return;
  vaApplyLabel(btn, item);
}
function vaFocusSheetButton(act) {
  if (!vaSheet) return false;
  var btn = vaSheet.querySelector("[data-va-act='" + act + "']");
  if (!btn) return false;
  if (!btn.focus) return false;
  btn.focus();
  return true;
}
function vaIsOpen() {
  if (!vaSheet) return false;
  return !vaSheet.hidden;
}
function vaOpenSheet(ctx) {
  vaEnsureSheet();
  vaCtx = ctx;
  NTApp._lastFocusV = ctx.v;
  vaSyncSheet();
  vaSheet.hidden = false;
  vaBackdrop.hidden = false;
  vaFocusSheetButton("copy");
  return true;
}
function vaOpenForVerse(v, el) {
  var ctx = vaStateOf(v);
  if (!ctx) return false;
  return vaOpenSheet(ctx);
}
function vaOpenForElement(el) {
  if (!el) return false;
  return vaOpenForVerse(+el.dataset.v, el);
}
function vaCloseSheet(returnFocus) {
  vaCancelPress();
  if (vaSheet) vaSheet.hidden = true;
  if (vaBackdrop) vaBackdrop.hidden = true;
  if (returnFocus === false) return;
  if (!vaCtx) return;
  vaFocusVerse(vaCtx.v);
}
function vaScrollTo0(y) {
  if (!window.scrollTo) return;
  window.scrollTo(0, y);
}
function vaRerenderKeepSheet() {
  var sy = window.scrollY || 0;
  if (NTApp.renderRead) NTApp.renderRead();
  vaScrollTo0(sy);
}
function vaCopyLink(url) {
  if (!NTApp.copyText) { vaToast("Copy failed in this browser"); return; }
  NTApp.copyText(url).then(function (ok) { vaToast(ok ? "Link copied" : "Copy failed in this browser"); });
}
function vaActCopy(ctx) {
  if (!NTApp.copyText) { vaToast("Copy failed in this browser - long-press to select the text instead"); return; }
  var text = vaCopyTextFor(ctx.ref, vaVerseTextOf(ctx.book, ctx.ch, ctx.v));
  vaCloseSheet(true);
  NTApp.copyText(text).then(function (ok) { vaToast(ok ? "Verse copied" : "Copy failed in this browser - long-press to select the text instead"); });
}
function vaShareFailed(url, err) {
  if (err) {
    if (err.name === "AbortError") return;
  }
  vaCopyLink(url);
}
function vaActShare(ctx) {
  var url = vaShareUrlFor(window.location.href, ctx.book, ctx.ch, ctx.v);
  var text = vaCopyTextFor(ctx.ref, vaVerseTextOf(ctx.book, ctx.ch, ctx.v));
  vaCloseSheet(true);
  if (!navigator.share) { vaCopyLink(url); return; }
  navigator.share({ title: ctx.ref, text: text, url: url }).then(function () {}, function (err) { vaShareFailed(url, err); });
}
function vaPickListenBtn(v) {
  var btns = document.querySelectorAll("[data-listen-from]");
  var best = null;
  var bestV = -1;
  btns.forEach(function (b) { vaConsiderListenBtn(b, v, function (n) { if (n > bestV) { bestV = n; best = b; } }); });
  return best;
}
function vaConsiderListenBtn(b, v, take) {
  var n = +b.dataset.listenFrom;
  if (!n) return;
  if (n > v) return;
  take(n);
}
function vaClickListenFrom(btn, v) {
  var old = btn.dataset.listenFrom;
  btn.dataset.listenFrom = String(v);
  btn.click();
  btn.dataset.listenFrom = old;
}
function vaActListen(ctx) {
  var btn = vaPickListenBtn(ctx.v);
  if (!btn) { var all = document.querySelectorAll("[data-listen-from]"); btn = all.length ? all[0] : null; }
  vaCloseSheet(true);
  if (!btn) { vaToast("Listen from here is unavailable in this view"); return; }
  vaClickListenFrom(btn, ctx.v);
}
function vaActHighlight(ctx) {
  if (!NTApp.toggleHighlight) { vaToast("Highlight is unavailable here"); return; }
  var prev = NTApp.highlightColor ? NTApp.highlightColor(ctx.book, ctx.ch, ctx.v) : null;
  var on = NTApp.toggleHighlight(ctx.book, ctx.ch, ctx.v);
  vaToast(on ? "Highlighted " + ctx.ref : "Highlight removed: " + ctx.ref, { undo: function () { if (NTApp.setHighlightColor) NTApp.setHighlightColor(ctx.book, ctx.ch, ctx.v, prev); else NTApp.toggleHighlight(ctx.book, ctx.ch, ctx.v); vaRerenderKeepSheet(); vaSyncSheet(); } });
  vaRerenderKeepSheet();
  vaSyncSheet();
  vaFocusSheetButton("highlight");
}
function vaActBookmark(ctx) {
  if (!NTApp.toggleBookmark) { vaToast("Bookmark is unavailable here"); return; }
  var on = NTApp.toggleBookmark(ctx.book, ctx.ch, ctx.v);
  vaToast(on ? "Bookmarked " + ctx.ref : "Bookmark removed: " + ctx.ref, { undo: function () { NTApp.toggleBookmark(ctx.book, ctx.ch, ctx.v); vaSyncSheet(); } });
  vaSyncSheet();
  vaFocusSheetButton("bookmark");
}
function vaActStar(ctx) {
  if (!NTApp.toggleFav) { vaToast("Star is unavailable here"); return; }
  var added = NTApp.toggleFav(ctx.book, ctx.ch, ctx.v);
  vaToast(added ? ctx.ref + " starred - added to flashcards" : ctx.ref + " star removed", { undo: function () { NTApp.toggleFav(ctx.book, ctx.ch, ctx.v); if (NTApp.updateBadges) NTApp.updateBadges(); vaRerenderKeepSheet(); vaSyncSheet(); } });
  if (NTApp.updateBadges) NTApp.updateBadges();
  vaRerenderKeepSheet();
  vaSyncSheet();
  vaFocusSheetButton("star");
}
function vaSectionsOf(ctx) {
  if (!NTApp.sections) return [];
  return NTApp.sections(ctx.book, ctx.ch) || [];
}
function vaFindNoteToggle(ctx) {
  var start = vaResolveNoteStart(vaSectionsOf(ctx), ctx.v);
  var exact = document.querySelector("[data-note-toggle='" + start + "']");
  if (exact) return exact;
  return vaNearestNoteToggle(ctx.v);
}
function vaNearestNoteToggle(v) {
  var best = null;
  var bestN = -1;
  document.querySelectorAll("[data-note-toggle]").forEach(function (b) { vaConsiderNoteToggle(b, v, function (n) { if (n > bestN) { bestN = n; best = b; } }); });
  return best;
}
function vaConsiderNoteToggle(b, v, take) {
  var n = +b.dataset.noteToggle;
  if (!n) return;
  if (n > v) return;
  take(n);
}
function vaScrollEl(el, block) {
  if (!el) return false;
  if (!el.scrollIntoView) return false;
  el.scrollIntoView({ block: block });
  return true;
}
function vaFocusEl(el) {
  if (!el) return false;
  if (!el.focus) return false;
  try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  return true;
}
function vaGoToVerseInNotes(ctx) {
  var toggle = vaFindNoteToggle(ctx);
  if (toggle) {
    if (toggle.getAttribute("aria-expanded") !== "true") toggle.click();
    vaScrollEl(toggle, "start");
    vaFocusEl(toggle);
    return "opened-note";
  }
  vaScrollEl(vaVerseEl(ctx.v), "center");
  vaFocusVerse(ctx.v);
  vaToast(ctx.ref + " has no verse note here");
  return "no-note";
}
function vaActNotes(ctx) {
  vaCloseSheet(false);
  vaGoToVerseInNotes(ctx);
}
function vaActClose(ctx) {
  vaCloseSheet(true);
}
var vaActions = { copy: vaActCopy, share: vaActShare, listen: vaActListen, highlight: vaActHighlight, bookmark: vaActBookmark, star: vaActStar, notes: vaActNotes, close: vaActClose };
function vaOnSheetClick(e) {
  if (!e.target) return;
  if (!e.target.closest) return;
  var tog = e.target.closest("[data-va-pub-toggle]"); if (tog) { vaActPubToggle(); return; }
  var btn = e.target.closest("[data-va-act]");
  if (!btn) return;
  var fn = vaActions[btn.dataset.vaAct];
  if (!fn) return;
  if (!vaCtx) return;
  fn(vaCtx);
}
function vaInTermOrOpen(t) {
  if (!t) return false;
  if (!t.closest) return false;
  if (t.closest("[data-term]")) return true;
  return !!(t.closest("[data-open]") || t.closest(".single-note-btn,[data-otquote]"));
}
function vaIsTypingTarget(t) {
  if (!t) return false;
  var tag = t.tagName || "";
  if (tag === "INPUT") return true;
  if (tag === "TEXTAREA") return true;
  if (tag === "SELECT") return true;
  if (t.isContentEditable) return true;
  return vaInContentEditable(t);
}
function vaInContentEditable(t) {
  if (!t.closest) return false;
  return !!t.closest("[contenteditable]");
}
function vaEventVerse(e) {
  if (!e.target) return null;
  if (!e.target.closest) return null;
  var el = e.target.closest(".v");
  if (!el) return null;
  if (el.closest("#chapterText")) return el;
  if (document.querySelector("#chapterText")) return null;
  return el;
}
function vaKeyboardVerse(e) {
  var el = vaEventVerse(e);
  if (el) return el;
  if (!NTApp._lastFocusV) return null;
  return vaVerseEl(NTApp._lastFocusV);
}
function vaKeyInfo(e) {
  return { key: e.key, shiftKey: !!e.shiftKey, ctrlKey: !!e.ctrlKey, metaKey: !!e.metaKey, altKey: !!e.altKey, typing: vaIsTypingTarget(e.target), inTermOrOpen: vaInTermOrOpen(e.target) };
}
function vaStopEvent(e) {
  if (e.preventDefault) e.preventDefault();
  if (e.stopPropagation) e.stopPropagation();
}
function vaTrapTab(e) { var btns = vaSheet ? vaSheet.querySelectorAll("button, a[href]") : []; if (!btns.length) return; var first = btns[0], last = btns[btns.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
function vaOnDocumentKeydown(e) {
  if (vaIsOpen()) {
    if (e.key === "Escape") { vaStopEvent(e); vaCloseSheet(true); return; } if (e.key === "Tab") { vaTrapTab(e); return; }
  }
  if (!vaShouldOpenKey(vaKeyInfo(e))) return;
  var el = vaKeyboardVerse(e);
  if (!el) return;
  vaStopEvent(e);
  vaOpenForElement(el);
}
function vaCancelPress() { if (!vaPress.timer) return; clearTimeout(vaPress.timer); vaPress.timer = null; vaPress.v = 0; vaPress.el = null; }
function vaFireLongPress() {
  var v = vaPress.v;
  vaPress.timer = null;
  if (!v) return;
  vaSuppress.v = v;
  vaSuppress.until = Date.now() + 1000;
  vaOpenForVerse(v, vaPress.el);
}
function vaMaybeStartPress(e) {
  if (typeof e.button === "number") {
    if (e.button !== 0) return;
  }
  if (e.shiftKey) return;
  var el = vaEventVerse(e);
  if (!el) return;
  if (vaInTermOrOpen(e.target)) return;
  vaCancelPress();
  vaPress.x = e.clientX || 0;
  vaPress.y = e.clientY || 0;
  vaPress.v = +el.dataset.v;
  vaPress.el = el;
  vaPress.timer = setTimeout(vaFireLongPress, VA_LONG_MS);
}
function vaIsOutsideSheet(e) {
  if (!vaSheet) return false;
  if (!e.target) return false;
  if (vaSheet.contains(e.target)) return false;
  return true;
}
function vaOnPointerDown(e) {
  if (vaIsOpen()) {
    if (vaIsOutsideSheet(e)) vaCloseSheet(false);
  }
  vaMaybeStartPress(e);
}
function vaOnPointerMove(e) {
  if (!vaPress.timer) return;
  if (vaMovedTooFar(vaPress, e)) vaCancelPress();
}
function vaEventVerseNum(e) {
  var el = vaEventVerse(e);
  if (!el) return 0;
  return +el.dataset.v;
}
function vaOnClickCapture(e) {
  if (Date.now() >= vaSuppress.until) return;
  if (vaEventVerseNum(e) !== vaSuppress.v) return;
  vaSuppress.until = 0;
  vaStopEvent(e);
}
function vaOnContextMenu(e) {
  if (Date.now() >= vaSuppress.until) return;
  if (vaEventVerseNum(e) !== vaSuppress.v) return;
  vaStopEvent(e);
}
function vaAdd(type, fn) {
  document.addEventListener(type, fn, true);
}
NTApp.wireVerseActionsSheet = function () {
  if (NTApp._verseActionsWired) return true;
  NTApp._verseActionsWired = true;
  vaAdd("keydown", vaOnDocumentKeydown);
  vaAdd("pointerdown", vaOnPointerDown);
  vaAdd("pointermove", vaOnPointerMove);
  vaAdd("pointerup", vaCancelPress);
  vaAdd("pointercancel", vaCancelPress);
  vaAdd("click", vaOnClickCapture);
  vaAdd("contextmenu", vaOnContextMenu);
  return true;
};
NTApp.openVerseActions = function (v) {
  return vaOpenForVerse(+v, vaVerseEl(+v));
};
NTApp.closeVerseActions = function () {
  vaCloseSheet(true);
};
NTApp._verseActionsHelpers = {
  longMs: VA_LONG_MS,
  movePx: VA_MOVE_PX,
  shouldOpenKey: vaShouldOpenKey,
  isLongDue: vaIsLongDue,
  movedTooFar: vaMovedTooFar,
  copyTextFor: vaCopyTextFor,
  shareUrlFor: vaShareUrlFor, resolveNoteStart: vaResolveNoteStart, actionLabels: vaActionLabels,
  goToVerseInNotes: vaGoToVerseInNotes, pubLinksOn: vaPubLinksOn, pubLinkHtml: vaPubLinkHtml
};
