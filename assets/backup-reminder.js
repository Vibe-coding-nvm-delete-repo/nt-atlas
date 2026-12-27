"use strict";
/* US-126 (EPIC.md): gentle backup reminder, escalated. Nudges once per
   session when saved progress exists in this browser but no backup has
   been taken in over 30 days, so loss from clearing browser data is
   prevented before it happens. Content only: the backup itself stays
   the existing "Export backup (JSON)" button (#exportBtn) in
   views-missing.js.

   API (plain functions on NTApp, guarded like lite-mode.js):
   - NTApp.backupStale(now?)    true when localStorage "nt-atlas-v2" holds
                               any progress (read/favs/cards non-empty,
                               guarded JSON parse, no normalize) AND
                               "nt-atlas-lastbackup" is absent/unparsable
                               or its day is more than 30 days before now,
                               AND no active snooze (below). `now` is an
                               optional ms timestamp (tests).
   - NTApp.backupHasProgress()  the stored-progress half of backupStale.
   - NTApp.backupHasStar()      true when stored favs is a non-empty array.
   - NTApp.backupDaysSince(now?) whole days from the last-backup local day
                               to `now`'s local day (DST-rounded), or null
                               when there is no parsable last backup.
   - NTApp.backupMessage(now?)  the standard nudge text, or the stronger
                               "<n> days since your last backup" variant
                               once n reaches 90 (same toast action).
   - NTApp.backupSnoozed(now?)  true while "nt-atlas-backup-snooze" holds
                               a parsable day strictly after today's.
   - NTApp.snoozeBackup(now?)   writes the snooze day as today + 30 days
                               (YYYY-MM-DD); returns it, or null on refusal.
   - NTApp.stampBackup(now?)    writes "nt-atlas-lastbackup" as today's
                               local day (YYYY-MM-DD), clears any snooze
                               and cancels a pending snooze timer; returns
                               that string, or null when storage refused.
   - NTApp.maybeNudgeBackup(now?) shows one toast (and sets the
                               session-once flag) when the missing view is
                               open: the first-star prompt first (below),
                               otherwise the standard/escalated stale
                               nudge; returns true that it showed.
   - NTApp.maybeNudgeFirstStar(now?) the first-star prompt on its own;
                               returns true that it showed.
   - NTApp.wireBackupReminder() idempotent: capture-phase click delegation
                               stamps the backup on #exportBtn clicks, and
                               a MutationObserver on #view-missing nudges
                               when that view opens.

   Escalation: 31-89 days since the last backup (or a last backup that is
   absent/unparsable) uses the existing standard wording; at 90+ days the
   message names the actual day count ("90 days since your last backup",
   "142 days since your last backup", ...) with clearing-data wording.
   The toast action is identical in every variant.

   Snooze (chosen mechanism): NTApp.toast in util.js supports a single
   undo action, has no on-close hook, and its DOM is rebuilt on every
   call, so injecting a "Remind me later" button next to its action was
   judged too fragile. Safer fallback, used here: when a backup toast is
   shown, a setTimeout matching the toast's nominal duration (14s) is
   armed; acting cancels it ("Back up now" undo, or a manual #exportBtn
   click via stampBackup, also clears any stored snooze). If the timer
   fires first, the snooze day (today + 30d) is stamped and backupStale
   stays false until that day arrives. Known limit: util.js pauses its
   timer while the toast is hovered/focused, so a long-hovered toast can
   outlive this nominal timer and be snoozed while still visible; acting
   on it afterwards still cancels/clears the snooze. A real second
   "Remind me later" button needs a second-action/on-close option in
   util.js's toast — deferred, not faked here.

   First-star prompt: when the missing view opens (same observer as the
   nudge, not at star-tap time in the Reader), stored favs is non-empty
   and no backup has ever been taken (no parsable "nt-atlas-lastbackup"),
   it toasts "Your first starred verse is saved only in this browser —
   back it up?" with the same "Back up now" action. Stored state carries
   no first-star timestamp or transition, so a non-empty favs array is
   the proxy. Session-once, skipped when a standard prompt already
   showed this session, and suppressed while a snooze is active.

   Notes:
   - Stamping is capture-phase and never calls preventDefault or
     stopPropagation, so the existing export handler runs untouched.
   - The toast action mirrors the undo pattern in util.js:
     NTApp.toast(msg, { undo, undoLabel }) with label "Back up now"; it
     clicks the same #exportBtn (guarded) instead of duplicating export.
   - Wiring: already loaded after util.js in index.html via
     <script defer src="assets/backup-reminder.js"></script>. */
window.NTApp = window.NTApp || {};

var BR_STORE_KEY = "nt-atlas-v2";
var BR_LAST_KEY = "nt-atlas-lastbackup";
var BR_SNOOZE_KEY = "nt-atlas-backup-snooze";
var BR_EXPORT_ID = "exportBtn";
var BR_DAY_MS = 86400000;
var BR_STALE_DAYS = 30;
var BR_ESCALATE_DAYS = 90;
var BR_SNOOZE_DAYS = 30;
var BR_TOAST_MS = 14000;
var brWired = false;
var brNudged = false;
var brStarNudged = false;
var brSnoozeTimer = null;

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
function brStoredData() {
  var store = brStorage();
  if (!store || !store.getItem) return null;
  var raw;
  try { raw = store.getItem(BR_STORE_KEY); } catch (e) { return null; }
  if (!raw) return null;
  var data;
  try { data = JSON.parse(raw); } catch (e) { return null; }
  return brPlainObj(data) ? data : null;
}
function brHasProgress() {
  var data = brStoredData();
  if (!data) return false;
  return brNonEmptyObj(data.read) || brNonEmptyObj(data.cards) ||
    (Array.isArray(data.favs) && data.favs.length > 0);
}
function brHasStar() {
  var data = brStoredData();
  return !!data && Array.isArray(data.favs) && data.favs.length > 0;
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
function brPlusDaysKey(ts, days) {
  var d = new Date(ts);
  d.setDate(d.getDate() + days);
  return brDayKey(d.getTime());
}
function brLastBackupTs() {
  var store = brStorage();
  if (!store || !store.getItem) return null;
  var raw;
  try { raw = store.getItem(BR_LAST_KEY); } catch (e) { return null; }
  return raw ? brParseBackupDay(raw) : null;
}
function backupDaysSince(now) {
  var last = brLastBackupTs();
  if (last === null) return null;
  return Math.round((brDayStart(brNow(now)) - brDayStart(last)) / BR_DAY_MS);
}
function backupMessage(now) {
  var days = backupDaysSince(now);
  if (days !== null && days >= BR_ESCALATE_DAYS) {
    return days + " days since your last backup — clearing browser data erases everything. Back up now?";
  }
  return "No recent backup of your progress in this browser.";
}
function backupSnoozed(now) {
  var store = brStorage();
  if (!store || !store.getItem) return false;
  var raw;
  try { raw = store.getItem(BR_SNOOZE_KEY); } catch (e) { return false; }
  if (!raw) return false;
  var until = brParseBackupDay(raw);
  if (until === null) return false;
  return brDayStart(until) > brDayStart(brNow(now));
}
function snoozeBackup(now) {
  var store = brStorage();
  if (!store || !store.setItem) return null;
  var day = brPlusDaysKey(brNow(now), BR_SNOOZE_DAYS);
  try { store.setItem(BR_SNOOZE_KEY, day); } catch (e) { return null; }
  return day;
}
function brClearSnooze() {
  var store = brStorage();
  if (!store) return;
  try {
    if (store.removeItem) store.removeItem(BR_SNOOZE_KEY);
    else if (store.setItem) store.setItem(BR_SNOOZE_KEY, "");
  } catch (e) { /* guarded: a stuck snooze only delays the next nudge */ }
}
function brCancelSnoozeTimer() {
  if (brSnoozeTimer !== null && typeof clearTimeout === "function") {
    try { clearTimeout(brSnoozeTimer); } catch (e) { /* already gone */ }
  }
  brSnoozeTimer = null;
}
function backupStale(now) {
  if (!brHasProgress()) return false;
  if (backupSnoozed(now)) return false;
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
  brCancelSnoozeTimer();
  try { store.setItem(BR_LAST_KEY, day); } catch (e) { return null; }
  brClearSnooze();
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
function brArmSnoozeTimer() {
  brCancelSnoozeTimer();
  if (typeof setTimeout !== "function") return;
  brSnoozeTimer = setTimeout(function () {
    brSnoozeTimer = null;
    snoozeBackup();
  }, BR_TOAST_MS);
}
function brBackupUndo() {
  brCancelSnoozeTimer();
  brClearSnooze();
  brTriggerBackup();
}
function brShowBackupToast(msg) {
  if (typeof NTApp.toast !== "function") return false;
  try {
    NTApp.toast(msg,
      { undoLabel: "Back up now", doneLabel: "Backup downloaded", duration: BR_TOAST_MS, undo: brBackupUndo });
  } catch (e) { return false; }
  brArmSnoozeTimer();
  return true;
}
function maybeNudgeFirstStar(now) {
  if (brNudged || brStarNudged || !brMissingOpen()) return false;
  if (!brHasStar() || backupSnoozed(now)) return false;
  if (brLastBackupTs() !== null) return false;
  if (!brShowBackupToast("Your first starred verse is saved only in this browser — back it up?")) return false;
  brStarNudged = true;
  brNudged = true;
  return true;
}
function maybeNudgeBackup(now) {
  if (brNudged || !brMissingOpen()) return false;
  if (maybeNudgeFirstStar(now)) return true;
  if (!backupStale(now)) return false;
  if (!brShowBackupToast(backupMessage(now))) return false;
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
NTApp.backupHasStar = brHasStar;
NTApp.backupDaysSince = backupDaysSince;
NTApp.backupMessage = backupMessage;
NTApp.backupSnoozed = backupSnoozed;
NTApp.snoozeBackup = snoozeBackup;
NTApp.stampBackup = stampBackup;
NTApp.maybeNudgeBackup = maybeNudgeBackup;
NTApp.maybeNudgeFirstStar = maybeNudgeFirstStar;
NTApp.wireBackupReminder = wireBackupReminder;

if (typeof document !== "undefined") {
  if (document.body) wireBackupReminder();
  else if (document.addEventListener) {
    document.addEventListener("DOMContentLoaded", wireBackupReminder);
  }
}
