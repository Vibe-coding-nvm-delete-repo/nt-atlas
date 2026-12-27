"use strict";
/* US-126 slice (EPIC.md): gentle backup reminder. Nudges once per session
   when saved progress exists in this browser but no backup has been taken
   in over 30 days, so loss from clearing browser data is prevented before
   it happens. Content only: the backup itself stays the existing
   "Export backup (JSON)" button (#exportBtn) in views-missing.js.

   API (plain functions on NTApp, guarded like lite-mode.js):
   - NTApp.backupStale(now?)    true when localStorage "nt-atlas-v2" holds
                               any progress (read/favs/cards non-empty,
                               guarded JSON parse, no normalize) AND
                               "nt-atlas-lastbackup" is absent/unparsable
                               or its day is more than 30 days before now.
                               `now` is an optional ms timestamp (tests).
   - NTApp.backupHasProgress()  the stored-progress half of backupStale.
   - NTApp.stampBackup(now?)    writes "nt-atlas-lastbackup" as today's
                               local day (YYYY-MM-DD); returns that string,
                               or null when storage refused the write.
   - NTApp.maybeNudgeBackup()   shows the toast (and sets the session-once
                               flag) when the missing view is open and the
                               backup is stale; returns true that it showed.
   - NTApp.wireBackupReminder() idempotent: capture-phase click delegation
                               stamps the backup on #exportBtn clicks, and
                               a MutationObserver on #view-missing nudges
                               when that view opens.

   Notes:
   - This slice follows the delegated 30-day spec (EPIC US-126 also speaks
     of 90 days, a first-star prompt, and a 30-day snooze; those remain
     parent-integration choices, not built here).
   - Stamping is capture-phase and never calls preventDefault or
     stopPropagation, so the existing export handler runs untouched.
   - The toast action mirrors the undo pattern in util.js:
     NTApp.toast(msg, { undo, undoLabel }) with label "Back up now"; it
     clicks the same #exportBtn (guarded) instead of duplicating export.
   - Parent wiring still to do: load after state.js/util.js with
     <script defer src="assets/backup-reminder.js"></script>. */
window.NTApp = window.NTApp || {};

var BR_STORE_KEY = "nt-atlas-v2";
var BR_LAST_KEY = "nt-atlas-lastbackup";
var BR_EXPORT_ID = "exportBtn";
var BR_DAY_MS = 86400000;
var BR_STALE_DAYS = 30;
var brWired = false;
var brNudged = false;

function brStorage() {
  try {
    return (typeof localStorage !== "undefined" && localStorage) ? localStorage : null;
  } catch (e) { return null; }
}
function brPlainObj(x) {
  return !!x && typeof x === "object" && !Array.isArray(x);
}
function brNonEmptyObj(x) {
  return brPlainObj(x) && Object.keys(x).length > 0;
}
function brHasProgress() {
  var store = brStorage();
  if (!store || !store.getItem) return false;
  var raw;
  try { raw = store.getItem(BR_STORE_KEY); } catch (e) { return false; }
  if (!raw) return false;
  var data;
  try { data = JSON.parse(raw); } catch (e) { return false; }
  if (!brPlainObj(data)) return false;
  return brNonEmptyObj(data.read) || brNonEmptyObj(data.cards) ||
    (Array.isArray(data.favs) && data.favs.length > 0);
}
function brPad(n) { return n < 10 ? "0" + n : String(n); }
function brDayKey(ts) {
  if (typeof NTApp.localDay === "function") {
    try { return NTApp.localDay(ts); } catch (e) { /* fall through to own formatting */ }
  }
  var d = new Date(ts);
  return d.getFullYear() + "-" + brPad(d.getMonth() + 1) + "-" + brPad(d.getDate());
}
function brDayStart(ts) {
  var d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
function brParseBackupDay(s) {
  if (typeof s !== "string") return null;
  var v = s.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    var y = +v.slice(0, 4), m = +v.slice(5, 7), d = +v.slice(8, 10);
    var t = new Date(y, m - 1, d);
    var ok = t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
    return ok ? t.getTime() : null;
  }
  if (/^\d+$/.test(v)) return +v;
  var parsed = Date.parse(v);
  return isFinite(parsed) ? parsed : null;
}
function brNow(now) {
  return (typeof now === "number" && isFinite(now)) ? now : Date.now();
}
function backupStale(now) {
  if (!brHasProgress()) return false;
  var store = brStorage();
  if (!store || !store.getItem) return true;
  var raw;
  try { raw = store.getItem(BR_LAST_KEY); } catch (e) { return true; }
  if (!raw) return true;
  var last = brParseBackupDay(raw);
  if (last === null) return true;
  return brDayStart(brNow(now)) - brDayStart(last) > BR_STALE_DAYS * BR_DAY_MS;
}
function stampBackup(now) {
  var store = brStorage();
  if (!store || !store.setItem) return null;
  var day = brDayKey(brNow(now));
  try { store.setItem(BR_LAST_KEY, day); } catch (e) { return null; }
  return day;
}
function brNodeId(node) {
  if (!node) return "";
  if (typeof node.id === "string" && node.id) return node.id;
  if (node.getAttribute) {
    try { return node.getAttribute("id") || ""; } catch (e) { return ""; }
  }
  return "";
}
function brIsExportBtn(node) {
  var cur = node;
  while (cur) {
    if (brNodeId(cur) === BR_EXPORT_ID) return true;
    cur = cur.parentNode;
  }
  return false;
}
function brOnClick(e) {
  if (!e || !e.target) return;
  if (brIsExportBtn(e.target)) stampBackup();
}
function brTriggerBackup() {
  if (typeof document === "undefined") return false;
  try {
    var btn = document.querySelector ? document.querySelector("#" + BR_EXPORT_ID) : null;
    if (!btn && document.getElementById) btn = document.getElementById(BR_EXPORT_ID);
    if (!btn || typeof btn.click !== "function") return false;
    btn.click();
    return true;
  } catch (e) { return false; }
}
function brMissingEl() {
  if (typeof document === "undefined" || !document.getElementById) return null;
  try { return document.getElementById("view-missing"); } catch (e) { return null; }
}
function brMissingOpen() {
  var el = brMissingEl();
  return !!el && el.hidden !== true;
}
function maybeNudgeBackup() {
  if (brNudged || !brMissingOpen() || !backupStale()) return false;
  if (typeof NTApp.toast !== "function") return false;
  try {
    NTApp.toast(
      "No recent backup of your progress in this browser.",
      { undoLabel: "Back up now", doneLabel: "Backup downloaded", duration: 14000, undo: function () { brTriggerBackup(); } });
  } catch (e) { return false; }
  brNudged = true;
  return true;
}
function brWireObserver() {
  var el = brMissingEl();
  if (!el || typeof MutationObserver !== "function") return false;
  new MutationObserver(function () { maybeNudgeBackup(); })
    .observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  return true;
}
function wireBackupReminder() {
  if (typeof document !== "undefined" && document.addEventListener && !brWired) {
    brWired = true;
    document.addEventListener("click", brOnClick, true);
  }
  var observed = brWireObserver();
  maybeNudgeBackup();
  return observed;
}

NTApp.backupStale = backupStale;
NTApp.backupHasProgress = brHasProgress;
NTApp.stampBackup = stampBackup;
NTApp.maybeNudgeBackup = maybeNudgeBackup;
NTApp.wireBackupReminder = wireBackupReminder;

if (typeof document !== "undefined") {
  if (document.body) wireBackupReminder();
  else if (document.addEventListener) {
    document.addEventListener("DOMContentLoaded", wireBackupReminder);
  }
}
