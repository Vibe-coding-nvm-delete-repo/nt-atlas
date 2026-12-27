"use strict";
/* Bookmarks tab (US-052): saved passages grouped by book, each with a Go-to
   ref chip (NTApp.refChip / wireOpenChips in util.js) and a Remove button.
   Independent of starred flashcards: this reads NTApp.listBookmarks()
   (bookmarks.js) and never NTApp.S.favs. Verse snippets use NTApp.verseText.
   PENDING HOOK (parent wiring): the Reader bookmark toggle button that calls
   NTApp.toggleBookmark(book, ch, v) is not in views-read.js yet; the empty
   state below describes that intended action. Load bookmarks.js before this
   file. No search filter: US-052 does not ask for one. */
window.NTApp = window.NTApp || {};
function bmBookName(book) {
  if (!NTApp.bookById) return book;
  var b = NTApp.bookById(book);
  return b && b.name ? b.name : book;
}
function bmSnippet(item) {
  var t = "";
  if (NTApp.verseText) t = NTApp.verseText(item.book, item.ch, item.v) || "";
  if (t.length > 220) t = t.slice(0, 220) + "…";
  return t;
}
function bmChipHtml(item) {
  if (NTApp.refChip) return NTApp.refChip(item.ref);
  return NTApp.esc(item.ref);
}
function bmItemHtml(item) {
  var key = NTApp.bookmarkKey(item.book, item.ch, item.v) || "";
  var when = item.ts ? " · saved " + new Date(item.ts).toLocaleDateString() : "";
  return "<li><p>" + bmChipHtml(item) + " <span class='muted'>" + NTApp.esc(when.trim()) + "</span></p>" +
    "<p>" + NTApp.esc(bmSnippet(item)) + "</p>" +
    "<p><button type='button' class='btn' style='min-height:44px;min-width:44px' data-remove-bookmark='" + NTApp.esc(key) +
    "' aria-label='Remove bookmark for " + NTApp.esc(item.ref) + "'>Remove</button></p></li>";
}
function bmGroupsHtml(list) {
  var h = "", cur = null;
  list.forEach(function (item) {
    if (item.book !== cur) {
      if (h) h += "</ul>";
      h += "<h3>" + NTApp.esc(bmBookName(item.book)) + "</h3><ul class='bm-list'>";
      cur = item.book;
    }
    h += bmItemHtml(item);
  });
  if (h) h += "</ul>";
  return h;
}
function bmCountText(list) {
  return list.length + (list.length === 1 ? " bookmark" : " bookmarks");
}
function bmEmptyHtml() {
  var act = "<p class='row'><button type='button' class='btn' style='min-height:44px;min-width:44px' data-open='JHN|1'>Open a passage in Read</button></p>";
  var fall = "<div class='card'><h3>No bookmarks yet</h3>" +
    "<p class='muted'>Open a passage in Read and tap Bookmark on the verse you want to return to, and it will be saved here. " +
    "Bookmarks are separate from starred verses, so saving a place never adds a flashcard to your Memorize deck.</p>" + act + "</div>";
  if (typeof NTApp.emptyStateHtml === "function") return NTApp.emptyStateHtml("bookmarks", { why: "Open a passage in Read and tap Bookmark on the verse you want to return to, and it will be saved here. Bookmarks are separate from starred verses, so saving a place never adds a flashcard to your Memorize deck.", actionHtml: act });
  return fall;
}
function bmBodyHtml(list) {
  if (!list.length) return bmEmptyHtml();
  return "<div class='card'>" + bmGroupsHtml(list) + "</div>" +
    "<p><button type='button' class='btn' style='min-height:44px;min-width:44px' id='bmClearBtn' data-armed=''>Clear all bookmarks</button></p>";
}
function bmBtnKey(btn) {
  if (btn.dataset && btn.dataset.removeBookmark) return btn.dataset.removeBookmark;
  if (btn.getAttribute) return btn.getAttribute("data-remove-bookmark") || "";
  return "";
}
function bmFocusStatus(el) {
  if (!el || !el.querySelector) return;
  var s = el.querySelector("[data-bookmarks-status]");
  if (s && s.focus) s.focus();
}
function bmClearClick(btn, el) {
  if (!btn.dataset) btn.dataset = {};
  if (btn.dataset.armed === "1") {
    NTApp.clearBookmarks();
    NTApp.renderBookmarks(el);
    bmFocusStatus(el);
    return;
  }
  btn.dataset.armed = "1";
  btn.textContent = "Tap again to clear all";
}
function bmWire(el) {
  if (!el.querySelectorAll) return;
  if (NTApp.wireOpenChips) NTApp.wireOpenChips(el);
  el.querySelectorAll("[data-remove-bookmark]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (NTApp.removeBookmark(bmBtnKey(btn))) { NTApp.renderBookmarks(el); bmFocusStatus(el); }
    });
  });
  if (!el.querySelector) return;
  var clear = el.querySelector("#bmClearBtn");
  if (!clear) return;
  clear.addEventListener("click", function () { bmClearClick(clear, el); });
}
function bmResolveEl(elArg) {
  if (elArg) return elArg;
  if (typeof document === "undefined") return null;
  return document.getElementById("view-bookmarks") || document.getElementById("view-saved");
}
function bmWireChanged() {
  if (NTApp._bookmarksWired || typeof document === "undefined" || !document.addEventListener) return;
  NTApp._bookmarksWired = true;
  document.addEventListener("nt-bookmarks-changed", function () {
    if (NTApp._bookmarksEl) NTApp.renderBookmarks(NTApp._bookmarksEl);
  });
}
NTApp.renderBookmarks = function (elArg) {
  var el = bmResolveEl(elArg);
  if (!el) return false;
  var list = NTApp.listBookmarks ? NTApp.listBookmarks() : [];
  NTApp._bookmarksEl = el;
  el.innerHTML = "<h2 tabindex='-1'>Bookmarks</h2>" +
    "<p><span tabindex='-1' role='status' data-bookmarks-status>" + NTApp.esc(bmCountText(list)) + "</span></p>" +
    "<p class='muted'>Places you saved to return to. These are separate from starred verses: bookmarking never adds a flashcard to Memorize.</p>" +
    bmBodyHtml(list);
  bmWire(el);
  bmWireChanged();
  return true;
};
