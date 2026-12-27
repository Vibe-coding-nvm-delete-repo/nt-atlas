"use strict";
/* US-068 keyboard shortcuts: Home/End/PageUp/PageDown in the reader, "g"
   go-to-verse/find focus, and a "?" shortcuts help dialog.
   "/" (search jump) stays owned by app.js wireKeys -- not duplicated here.
   Home/End on the tab bar stay owned by app.js tabKeys -- skipped here. */
window.NTApp = window.NTApp || {};

var PAGE_STEP = 10;
var shortcutsTrigger = null;

function isReadViewActive() {
  if (NTApp.state && NTApp.state.view === "read") return true;
  var el = document.getElementById("view-read");
  return !!(el && !el.hidden);
}
function closestOf(target, sel) {
  return target && target.closest ? target.closest(sel) : null;
}
function isTypingTarget(target) {
  if (!target) return false;
  var tag = target.tagName || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return !!closestOf(target, "[contenteditable]");
}
function verseList() {
  var list = document.querySelectorAll("#chapterText .v");
  if (!list || !list.length) list = document.querySelectorAll("#view-read .v");
  return Array.prototype.slice.call(list || []);
}
function currentVerseIndex(list, e) {
  var hit = null;
  if (document.activeElement && list.indexOf(document.activeElement) >= 0) hit = document.activeElement;
  else {
    var near = closestOf(e.target, ".v");
    if (near && list.indexOf(near) >= 0) hit = near;
  }
  return hit ? list.indexOf(hit) : -1;
}
function focusVerseAt(list, idx) {
  var clamped = Math.max(0, Math.min(list.length - 1, idx));
  var el = list[clamped];
  if (!el) return false;
  list.forEach(function (v, i) { v.tabIndex = i === clamped ? 0 : -1; });
  try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); }
  if (el.scrollIntoView) el.scrollIntoView({ block: "center" });
  return true;
}
function moveByKey(list, e) {
  var cur = currentVerseIndex(list, e);
  if (e.key === "Home") return focusVerseAt(list, 0);
  if (e.key === "End") return focusVerseAt(list, list.length - 1);
  if (e.key === "PageDown") return focusVerseAt(list, cur + PAGE_STEP);
  if (e.key === "PageUp") return cur < 0 ? false : focusVerseAt(list, cur - PAGE_STEP);
  return false;
}
function isNavKey(key) {
  return key === "Home" || key === "End" || key === "PageDown" || key === "PageUp";
}
function hasBrowserModifier(e) {
  return !!(e.ctrlKey || e.metaKey || e.altKey);
}
function shortcutsDialogEl() {
  return document.querySelector(".shortcuts-dialog");
}
function closeShortcutsDialog(returnFocus) {
  var el = shortcutsDialogEl();
  if (!el) return false;
  if (el.remove) el.remove();
  else if (el.parentNode && el.parentNode.removeChild) el.parentNode.removeChild(el);
  var trig = shortcutsTrigger;
  shortcutsTrigger = null;
  if (returnFocus !== false && trig && trig.focus && document.contains && document.contains(trig)) trig.focus();
  return true;
}
function openShortcutsDialog() {
  if (shortcutsDialogEl()) return true;
  shortcutsTrigger = document.activeElement || null;
  var holder = document.createElement("div");
  holder.innerHTML = NTApp.shortcutsDialogHtml();
  var node = holder.firstChild || holder;
  document.body.appendChild(node);
  var btn = node.querySelector ? node.querySelector("[data-shortcuts-close]") : null;
  if (btn && btn.addEventListener) btn.addEventListener("click", function () { closeShortcutsDialog(true); });
  if (btn && btn.focus) btn.focus();
  return true;
}

NTApp.shortcutsDialogHtml = function () {
  var rows = [
    ["ArrowDown / ArrowRight", "Reader: next verse"],
    ["ArrowUp / ArrowLeft", "Reader: previous verse"],
    ["Enter / Space", "Reader: star the focused verse"],
    ["Home", "Reader: first verse in the chapter"],
    ["End", "Reader: last verse in the chapter"],
    ["PageDown", "Reader: move 10 verses forward"],
    ["PageUp", "Reader: move 10 verses back"],
    ["g", "Reader: go to the go-to-verse / find box"],
    ["Shift+click / Shift+Arrows", "Reader: select a verse range to copy or print"],
    ["Long-press / Shift+Enter", "Reader: verse actions (copy, highlight, bookmark)"],
    ["/", "Search: jump to search and focus the search box"],
    ["ArrowLeft / ArrowRight, Home, End (tab bar)", "Move between tabs; first / last tab"],
    ["?", "Show or hide this shortcuts dialog"],
    ["Escape", "Close this dialog and return focus (also stops read-aloud)"]
  ];
  var h = "<div class='shortcuts-dialog card' role='dialog' aria-modal='true' aria-labelledby='shortcutsTitle' style='position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(520px,calc(100vw - 24px));max-height:80vh;overflow:auto;z-index:10000;padding:16px 18px'>";
  h += "<h2 id='shortcutsTitle'>Keyboard shortcuts</h2><table>";
  rows.forEach(function (r) {
    h += "<tr><th scope='row' style='text-align:left;padding:4px 12px 4px 0;white-space:nowrap'><kbd>" + r[0] + "</kbd></th><td style='padding:4px 0'>" + r[1] + "</td></tr>";
  });
  h += "</table><p><button type='button' class='btn' data-shortcuts-close>Close</button></p></div>";
  return h;
};
NTApp.openShortcutsDialog = openShortcutsDialog;
NTApp.closeShortcutsDialog = function () { return closeShortcutsDialog(true); };
NTApp.toggleShortcutsDialog = function () {
  if (shortcutsDialogEl()) return closeShortcutsDialog(true);
  return openShortcutsDialog();
};

function handleEscapeShortcuts(e) {
  if (e.key !== "Escape" || !shortcutsDialogEl()) return false;
  e.preventDefault(); if (e.stopPropagation) e.stopPropagation();
  closeShortcutsDialog(true);
  return true;
}
function shortcutsBlocked(e) {
  return !!(shortcutsDialogEl() || isTypingTarget(e.target) || hasBrowserModifier(e));
}
function handleGotoShortcut(e) {
  if (e.key !== "g" || e.shiftKey) return false;
  var gotoEl = document.querySelector("#findInput, #gotoVerse, [data-goto-input], [data-find-input]");
  if (!gotoEl) return false;
  e.preventDefault(); gotoEl.focus();
  return true;
}
function trapShortcutsTab(e) {
  var dlg = shortcutsDialogEl();
  var btn = dlg && dlg.querySelector ? dlg.querySelector("[data-shortcuts-close]") : null;
  if (!btn) return;
  e.preventDefault();
  btn.focus();
}
function handleReaderNavShortcut(e) {
  if (!isNavKey(e.key) || e.shiftKey) return false;
  if (closestOf(e.target, "#tabs")) return false;
  var list = verseList();
  if (!list.length) return false;
  if (moveByKey(list, e) && e.preventDefault) e.preventDefault();
  return true;
}

function onShortcutsKeydown(e) {
  if (handleEscapeShortcuts(e)) return;
  if (e.key === "?" && !isTypingTarget(e.target) && !hasBrowserModifier(e)) { e.preventDefault(); NTApp.toggleShortcutsDialog(); return; }
  if (e.key === "Tab" && shortcutsDialogEl()) { trapShortcutsTab(e); return; }
  if (shortcutsBlocked(e) || !isReadViewActive()) return;
  if (handleGotoShortcut(e)) return;
  handleReaderNavShortcut(e);
}

NTApp.wireShortcuts = function () {
  if (NTApp._shortcutsWired) return;
  NTApp._shortcutsWired = true;
  document.addEventListener("keydown", onShortcutsKeydown, false);
};
