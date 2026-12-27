"use strict";
/* US-227..US-230 slice: age-band reading-comfort profiles for younger readers.
   HONEST SCOPE: this file delivers only a single device-level age-band preset
   (no accounts, no per-child profiles). It does NOT implement the full epic
   acceptance for these stories:
   - US-227 flagged preview cards/skip live in views-read.js; this file
     exposes NTApp.flaggedPassages() (guardian-editable list: deduped union
     of own key "nt-atlas-minor-flagged" when present and well-formed and
     S.minorFlagged; an absent/malformed own key contributes nothing and
     never hides S entries). state.js does not yet whitelist
     S.minorFlagged, so the own key is the durable store. US-227 remainder:
     Continue/Skip-for-now and persisted deferral live in views-read.js;
     this file owns the durable deferred set under own key
     "nt-atlas-minor-flagged-deferred" (NTApp.MINOR_DEFERRED_KEY) via
     NTApp.minorDeferred()/minorDeferFlagged(key)/minorUndeferFlagged(key)/
     isFlaggedDeferred(key)/minorDeferredCount(), plus the guardian-list
     fragment NTApp.minorDeferredHtml() + NTApp.wireMinorDeferred(el) and
     NTApp.resetMinorDeferred(pin) (PIN-checked when a PIN is set, plain
     reset honestly when none is; Promise<boolean>). Deferral is not a
     read mark and never opens a verse by itself.
   - US-228 slice (this file): NTApp.minorConsent()/setMinorConsent(given, by?)
     under own key "nt-atlas-minor-consent" ({given, by, at}; only the band
     string lives in ui.minorBand, never a birthdate) and async
     setGuardianPin(pin)/checkGuardianPin(pin) + hasGuardianPin() under own
     key "nt-atlas-guardian-pin" ({salt, hash, algo}). PIN = local deterrent
     only (SHA-256+salt via crypto.subtle when present, else labelled
     "fallback-fnv1a"): NOT security vs the device owner/storage reader.
     checkGuardianPin() is false when unset or wrong. setMinorConsent(false)
     refuses (returns false, consent kept) while a guardian PIN is set;
     NTApp.withdrawMinorConsent(pin) (async) verifies checkGuardianPin(pin),
     then clears the signals queue + consent record and deletes tracked
     child partitions/profiles (ids recorded by childProfileId under own
     key "nt-atlas-minor-children"; "main" is never deleted; state.js has
     no deleteProfile, so deletion edits S.partitions/S.profiles directly,
     guarded and guest-refused, and persists when NTApp.persist exists).
     With no PIN set, withdraw needs no PIN. Still NOT here: any PIN or
     consent prompt UI (callers render it and pass the pin). Also:
     NTApp.childProfileId(name) get-or-creates-and-selects a profile via
     guarded NTApp.createProfile()/switchProfile() (null when
     absent/refused, incl. when S.activeProfileId does not match the id
     after switching, e.g. guest-refused switches).
   - US-229 slice (this file): NTApp.queueGrownUpSignal(ref, note?) +
     NTApp.minorSignals()/guardianSignalCount() + tellGrownUpHtml(ref, opts?)
     (opts.tabbable renders tabindex="0" instead of "-1"; shown for any
     minor band incl. "13-17") +
     wireTellGrownUp(el). FLAG - NEW STORAGE KEY: verified read-only that
     state.js normalizeStore() builds the store from emptyStore() plus
     pick* whitelists and DROPS unknown top-level keys on load, so
     S.minorSignals alone would not persist. Durable source is therefore
     the separate localStorage key "nt-atlas-minor-signals"
     (NTApp.MINOR_SIGNALS_KEY); S.minorSignals is kept only as an
     in-memory mirror. Parent/state follow-up still needed: whitelist
     minorSignals in normalizeStore/backup so signals travel with the
     main store. NOT enforced here: minorSignals() is callable by any
     code in the page; callers must gate showing the queue behind
     checkGuardianPin() (US-228 slice below). Acknowledgement:
     NTApp.acknowledgeMinorSignal(signalOrRef, t?) (sync boolean;
     false on wrong shape, and false writing nothing when no live
     (unacked) signal matches or a ref-only/string match is ambiguous
     (>1 live match); a unique match acks exactly that signal with
     its live t/note) records {ref, ackAt ISO} (+t/note) under own
     key "nt-atlas-minor-acks" (guest: memory only, cleared when the
     guest session ends), and acked signals leave minorSignals()/count;
     the API itself is not PIN-gated (the queue UI PIN-unlocks first).
   - US-230 (this file + views-read.js): NTApp.shareBlockedForMinor() is
     true for EVERY minor band ("6-9"/"10-12"/"13-17") — outward sharing
     stays sync-blocked until the guardian PIN gate passes (adult "none"
     is false). NTApp.minorShareGateState() is "off" | "no-pin" |
     "pin-required"; NTApp.authorizeMinorSharePin(pin) Promise<boolean>
     uses guarded checkGuardianPin (adult true; no-PIN/wrong/unavailable
     false; no caching, one call = one share). views-read.js prompts and
     aborts on cancel/wrong/no-PIN. MINOR_CSS hiding is unchanged.
   - US-108 remainder (this file): NTApp.KIDS_MAX_VERSE_WORDS (12; EPIC names
     no number, so <=12 words is the labelled limit),
     NTApp.kidsNewCardBlock(textOrRef)/kidsVerseTooLong() for new-card
     creation in kids bands, and NTApp.brokenStreakSuppressedForMinor() so
     streak display can be suppressed while freezes still work in state.js.
     Enforcement lives in views-memorize.js at grade/cloze/type-test/session.
   What IS delivered: NTApp.MINOR_BANDS, NTApp.setMinorBand()/minorBand()
   persisted as ui.minorBand (already whitelisted in state.js pickUiProgress:
   "none"|"6-9"|"10-12"|"13-17"), html[data-minor="<band>"] mirroring (plus
   body[data-minor] = "young" for the two youngest bands), injected CSS hiding
   adult surfaces for those bands, forcing ui.simpleHome for simpleHome bands,
   and delegated [data-minor-band] selector handling. Larger tap targets are
   already global in style.css, so no target CSS is duplicated here.
   listenDefault is declarative metadata for a future Listen default; this
   slice never auto-starts audio. Parent wiring still to do: load after
   state.js, and add the segmented control in the missing view (buttons
   data-minor-band="6-9" / "10-12" / "13-17" / "off"). EXACT HOOK for
   US-229 in Reader later: render NTApp.tellGrownUpHtml(ref) inside the
   item, then call NTApp.wireTellGrownUp(rootEl) once on the reader root
   (or document); the handler delegates from the click target up to
   [data-tell-grown-up], queues the signal, and hides the item (the
   [data-tell-item] ancestor if present, else the button itself). */
window.NTApp = window.NTApp || {};

var MINOR_GUARDIAN_NOTE = "Reading-comfort profile: this setting only simplifies the home screen and hides a few adult-oriented buttons (discussion, visiting-someone care, and publisher links) for younger readers. It is not parental controls and it does not filter, hide, or edit any Scripture text, and sharing/copying out of the app in a minor band needs the guardian PIN (blocked when no PIN is set). Only the age band below is stored on this device; no birthdate is stored.";
var MINOR_CSS = "@media screen{"
  + "html[data-minor=\"6-9\"] #discussionBtn,html[data-minor=\"10-12\"] #discussionBtn,"
  + "html[data-minor=\"6-9\"] [data-care-open],html[data-minor=\"10-12\"] [data-care-open],"
  + "html[data-minor=\"6-9\"] [data-va-pub-toggle],html[data-minor=\"10-12\"] [data-va-pub-toggle],"
  + "body[data-minor=\"young\"] #discussionBtn,body[data-minor=\"young\"] [data-care-open],"
  + "body[data-minor=\"young\"] [data-va-pub-toggle]{display:none!important}"
  + ".minor-deferred{scroll-margin-top:calc(var(--anchor-offset,150px) + 104px)}}";

NTApp.MINOR_BANDS = {
  "none": { label: "Off", simpleHome: false, hideAdultSurfaces: false, listenDefault: false, kidsShortVerses: false, suppressBrokenStreak: false },
  "6-9": { label: "Ages 6-9", simpleHome: true, hideAdultSurfaces: true, listenDefault: true, kidsShortVerses: true, suppressBrokenStreak: true },
  "10-12": { label: "Ages 10-12", simpleHome: true, hideAdultSurfaces: true, listenDefault: false, kidsShortVerses: true, suppressBrokenStreak: true },
  "13-17": { label: "Ages 13-17", simpleHome: false, hideAdultSurfaces: false, listenDefault: false, kidsShortVerses: false, suppressBrokenStreak: false }
};
NTApp.MINOR_GUARDIAN_NOTE = MINOR_GUARDIAN_NOTE;

var minorWired = false;

function minorUi() { NTApp.S = NTApp.S || {}; if (!NTApp.S.ui || typeof NTApp.S.ui !== "object") NTApp.S.ui = {}; return NTApp.S.ui; }
function minorNormalize(band) { if (band === "off") return "none"; return (typeof band === "string" && NTApp.MINOR_BANDS.hasOwnProperty(band)) ? band : null; }
function minorBand() { var ui = NTApp.S && NTApp.S.ui; var v = ui ? minorNormalize(ui.minorBand) : null; return v || "none"; }
function minorSettings(band) { var b = (band === undefined) ? minorBand() : minorNormalize(band); if (!b) return null; var s = NTApp.MINOR_BANDS[b]; return { label: s.label, simpleHome: s.simpleHome, hideAdultSurfaces: s.hideAdultSurfaces, listenDefault: s.listenDefault, kidsShortVerses: !!s.kidsShortVerses, suppressBrokenStreak: !!s.suppressBrokenStreak }; }
function minorDocEl() { return (typeof document !== "undefined" && document.documentElement) || null; }
function minorEnsureStyle() { if (typeof document === "undefined" || !document.createElement) return; try { if (document.getElementById && document.getElementById("minorStyle")) return; var el = document.createElement("style"); el.id = "minorStyle"; el.textContent = MINOR_CSS; var host = document.head || document.documentElement || document.body; if (host && host.appendChild) host.appendChild(el); } catch (e) { /* minimal mock document: CSS is best-effort */ } }
function minorSetElAttr(el, value) { if (!el) return; if (el.setAttribute) el.setAttribute("data-minor", value); else if (el.dataset) el.dataset.minor = value; }
function minorSetAttrs(band) { minorSetElAttr(minorDocEl(), band); var isYoung = band === "6-9" || band === "10-12"; minorSetElAttr((typeof document !== "undefined" && document.body) || null, isYoung ? "young" : band); var root = minorDocEl(); if (root && root.classList) { if (isYoung && root.classList.add) root.classList.add("minor-simple-home"); if (!isYoung && root.classList.remove) root.classList.remove("minor-simple-home"); } }
function minorSyncControls(band) { if (typeof document === "undefined" || !document.querySelectorAll) return; document.querySelectorAll("[data-minor-band]").forEach(function (el) { if (!el || !el.setAttribute) return; var v = minorNormalize(el.getAttribute ? el.getAttribute("data-minor-band") : null); el.setAttribute("aria-pressed", v === band ? "true" : "false"); }); }
function minorEmit(band) { if (typeof document === "undefined" || !document.dispatchEvent) return; var Ctor = window.CustomEvent || (typeof CustomEvent !== "undefined" ? CustomEvent : null); if (!Ctor) return; try { document.dispatchEvent(new Ctor("nt-minor-band-changed", { detail: { band: band } })); } catch (e) { /* no event surface, e.g. a minimal mock document */ } }
function minorApplySimpleHome(band) { var s = NTApp.MINOR_BANDS[band]; if (s) minorUi().simpleHome = !!s.simpleHome; }
function minorPersist() { if (!NTApp.persist) return; try { NTApp.persist(); } catch (e) { /* in-memory band still set */ } }
function applyMinorBand() { var band = minorBand(); minorApplySimpleHome(band); minorEnsureStyle(); minorSetAttrs(band); minorSyncControls(band); return band; }
function setMinorBand(band) { var next = minorNormalize(band); if (!next) return minorBand(); minorUi().minorBand = next; minorApplySimpleHome(next); minorPersist(); minorEnsureStyle(); minorSetAttrs(next); minorSyncControls(next); minorEmit(next); return next; }
function minorBandEl(node) { var cur = node; while (cur) { if (cur.getAttribute && cur.getAttribute("data-minor-band") !== null) return cur; cur = cur.parentNode; } return null; }
function minorOnClick(e) { if (!e || !e.target) return; var t = minorBandEl(e.target); if (!t) return; setMinorBand(t.getAttribute("data-minor-band")); }
function minorWireDelegation() { if (minorWired || typeof document === "undefined" || !document.addEventListener) return; minorWired = true; document.addEventListener("click", minorOnClick); }
var MINOR_SIGNALS_KEY = "nt-atlas-minor-signals";
function minorFlaggedOwn() { try { var st = minorSignalsStorage(); var rawKey = (st && st.getItem) ? st.getItem("nt-atlas-minor-flagged") : null; if (rawKey === null || rawKey === undefined) return []; var parsed = JSON.parse(rawKey); return Array.isArray(parsed) ? parsed : []; } catch (e) { return []; } }
function minorFlaggedUnion(own, fromS) { var seen = {}, out = []; own.concat(fromS).forEach(function (e) { if (e === null || e === undefined) return; var k = null; try { k = (typeof e === "string") ? "s:" + e : "j:" + JSON.stringify(e); } catch (err) { return; } if (!seen[k]) { seen[k] = 1; out.push(e); } }); return out; }
NTApp.flaggedPassages = function () {
  var fromS = (NTApp.S && Array.isArray(NTApp.S.minorFlagged)) ? NTApp.S.minorFlagged : [];
  return minorFlaggedUnion(minorFlaggedOwn(), fromS);
};
/* US-227 remainder: persisted Skip-for-now deferral. Own key (state.js
   pick* whitelists drop unknown S keys on load, same constraint as the
   signals queue). Keys are canonical "BOOK|ch|v" strings; the stored set
   wins when the own key is present, the in-memory copy is the fallback
   (and the only store in a guest session, which never writes the key). */
var MINOR_DEFERRED_KEY = "nt-atlas-minor-flagged-deferred";
var MINOR_DEFERRED_MAX = 500;
var minorDeferredMem = [];
function minorNormalizeDeferredKey(key) { if (typeof key !== "string") return null; var m = /^([A-Za-z0-9]{2,4})\|(\d{1,3})\|(\d{1,3})$/.exec(key.trim().slice(0, 40)); if (!m) return null; return m[1].toUpperCase() + "|" + (+m[2]) + "|" + (+m[3]); }
function minorNormalizeDeferred(raw) { var seen = {}, out = []; (Array.isArray(raw) ? raw : []).forEach(function (e) { var k = minorNormalizeDeferredKey(e); if (k && !seen[k]) { seen[k] = 1; out.push(k); } }); return out.slice(-MINOR_DEFERRED_MAX); }
function minorDeferredKeys() { if (minorIsGuest()) return minorDeferredMem.slice(); var st = minorSignalsStorage(), raw = null; if (st && st.getItem) { try { raw = st.getItem(MINOR_DEFERRED_KEY); } catch (e) { raw = null; } } if (raw === null || raw === undefined) return minorDeferredMem.slice(); var parsed = null; try { parsed = JSON.parse(raw); } catch (e) { return []; } return minorNormalizeDeferred(parsed); }
function minorWriteDeferred(list) { var out = minorNormalizeDeferred(list); minorDeferredMem = out.slice(); var st = minorSignalsStorage(); if (st && st.setItem && !minorIsGuest()) { try { st.setItem(MINOR_DEFERRED_KEY, JSON.stringify(out)); } catch (e) { /* mem copy still holds the set */ } } return out; }
function minorEmitDeferred(keys) { if (typeof document === "undefined" || !document.dispatchEvent) return; var Ctor = window.CustomEvent || (typeof CustomEvent !== "undefined" ? CustomEvent : null); if (!Ctor) return; try { document.dispatchEvent(new Ctor("nt-minor-flagged-deferred-changed", { detail: { keys: keys.slice(), count: keys.length } })); } catch (e) { /* no event surface */ } }
function minorDeferFlagged(key) { var k = minorNormalizeDeferredKey(key); if (!k) return minorDeferredKeys(); var list = minorDeferredKeys(); if (list.indexOf(k) === -1) list.push(k); var out = minorWriteDeferred(list); minorEmitDeferred(out); return out.slice(); }
function minorUndeferFlagged(key) { var k = minorNormalizeDeferredKey(key); if (!k) return minorDeferredKeys(); var out = minorWriteDeferred(minorDeferredKeys().filter(function (e) { return e !== k; })); minorEmitDeferred(out); return out.slice(); }
function minorClearDeferred() { minorDeferredMem = []; minorRemoveOwn(MINOR_DEFERRED_KEY); minorEmitDeferred([]); }
function minorBandActiveForDeferred() { try { if (typeof NTApp.minorBandActive === "function" && NTApp.minorBandActive()) return true; } catch (e) { /* fall through to band */ } var b = minorBand(); return b !== "none" && b !== "off"; }
function minorRefTextTry(book, ch, v) { try { if (typeof NTApp.refText !== "function") return ""; var t = String(NTApp.refText(book, ch, v) || "").trim(); if (!t) return ""; if (t === book + " " + ch + ":" + v) return ""; return t; } catch (e) { return ""; } }
function minorBookNameTry(key, book, ch, v) { try { if (typeof NTApp.bookById !== "function") return key; var b = NTApp.bookById(book); if (!b) return key; if (!b.name) return key; return b.name + " " + ch + ":" + v; } catch (e) { return key; } }
function minorHumanRef(key) { var parts = String(key).split("|"); if (parts.length !== 3) return key; var book = parts[0]; var ch = +parts[1]; var v = +parts[2]; if (!book) return key; if (!isFinite(ch)) return key; if (!isFinite(v)) return key; var t = minorRefTextTry(book, ch, v); if (t) return t; return minorBookNameTry(key, book, ch, v); }
function minorDeferredHtml() { var keys = minorDeferredKeys(); if (!keys.length && !minorBandActiveForDeferred()) return ""; var esc = function (s) { return minorEsc(s); }; var items = keys.length ? keys.map(function (k) { return "<li>" + esc(minorHumanRef(k)) + "</li>"; }).join("") : "<li>No deferred passages.</li>"; var pinNote = hasGuardianPin() ? "Enter the guardian PIN to reset." : "No guardian PIN is set, so this reset has no PIN protection."; return "<div class='minor-deferred'><h3>Deferred flagged passages</h3><ul>" + items + "</ul>" + "<p><label>Guardian PIN <input type='password' data-minor-deferred-pin autocomplete='current-password'></label> " + "<button type='button' class='btn' data-minor-deferred-reset>Reset deferred passages</button></p>" + "<p class='muted'>" + esc(pinNote) + "</p></div>"; }
function minorWireResetButton(btn, root) { if (!btn || !btn.addEventListener || btn.__ntDeferredBtnWired) return; try { btn.__ntDeferredBtnWired = true; } catch (e) { /* wire anyway */ } btn.addEventListener("click", function (e) { minorDeferredClick(root, e); }); }
function minorHasClass(el, cls) { try { return !!(el && el.classList && el.classList.contains && el.classList.contains(cls)); } catch (e) { return false; } }
function minorQueryOne(root, sel) { try { if (!root) return null; if (!root.querySelector) return null; return root.querySelector(sel) || null; } catch (e) { return null; } }
function minorDeferredFragment(root, pinEl) { if (minorHasClass(root, "minor-deferred")) return root; var f = minorQueryOne(root, ".minor-deferred"); if (f) return f; var c = null; try { if (pinEl && pinEl.closest) c = pinEl.closest(".minor-deferred"); } catch (e) { c = null; } if (c) return c; var cur = pinEl; while (cur) { if (minorHasClass(cur, "minor-deferred")) return cur; cur = cur.parentNode; } return null; }
function minorFindResetButton(root, frag) { var btn = minorQueryOne(root, "[data-minor-deferred-reset]"); if (btn) return btn; btn = minorQueryOne(frag.parentNode, "[data-minor-deferred-reset]"); if (btn) return btn; return minorQueryOne(frag, "[data-minor-deferred-reset]"); }
function minorDeferredRerenderBtn(root, frag) { var btn = minorFindResetButton(root, frag); if (!btn) return null; minorWireResetButton(btn, root); try { if (btn.focus) btn.focus(); } catch (e) { /* focus best-effort */ } return btn; }
function minorDeferredRerender(root, pinEl) { var frag = minorDeferredFragment(root, pinEl); if (!frag) return null; var html = minorDeferredHtml(); try { frag.outerHTML = html; } catch (e) { try { frag.innerHTML = html; } catch (e2) { return null; } } return minorDeferredRerenderBtn(root, frag); }
function minorFocusResetButton(root) { var btn = minorQueryOne(root, "[data-minor-deferred-reset]"); if (!btn) return; try { if (btn.focus) btn.focus(); } catch (e) { /* ignore */ } }
function minorDeferredFailToast(reason) { if (!NTApp.toast) return; if (reason === "guest") { NTApp.toast("Deferred passages not reset — guest sessions cannot reset deferred passages."); return; } if (reason === "unavailable") { NTApp.toast("Deferred passages not reset — PIN check unavailable, try again."); return; } NTApp.toast("Deferred passages not reset — guardian PIN did not match."); }
function minorDeferredResetDone(reason, pinEl, root) { var ok = (reason === true); if (reason === "ok") ok = true; if (!ok) { minorDeferredFailToast(reason); return; } if (pinEl) pinEl.value = ""; var btn = minorDeferredRerender(root, pinEl); if (!btn) minorFocusResetButton(root); if (NTApp.toast) NTApp.toast("Deferred passages reset — flagged verses show their preview cards again."); }
function minorDeferredPin(pinEl) { var pin = pinEl ? (pinEl.value || "") : ""; if (!pinEl && typeof window.prompt === "function" && hasGuardianPin()) pin = window.prompt("Grown-up only: enter the guardian PIN to reset deferred passages.") || ""; return pin; }
function minorDeferredClick(el, e) { if (e && e.stopPropagation) { try { e.stopPropagation(); } catch (err) { /* ignore */ } } var pinEl = el.querySelector ? el.querySelector("[data-minor-deferred-pin]") : null; var pin = minorDeferredPin(pinEl); resetMinorDeferredReason(pin).then(function (reason) { minorDeferredResetDone(reason, pinEl, el); }, function () { minorDeferredResetDone("unavailable", pinEl, el); }); }
function minorFixCardRole(el) { try { if (!el) return; if (!el.getAttribute) return; if (el.getAttribute("role") !== "listitem") return; if (!el.setAttribute) return; el.setAttribute("role", "group"); } catch (e) { /* ignore */ } }
function minorFixFlaggedCardRoles(root) {
  if (minorHasClass(root, "flagged-card")) minorFixCardRole(root);
  try { if (root && root.querySelectorAll) root.querySelectorAll(".flagged-card").forEach(minorFixCardRole); } catch (e) { /* ignore */ }
}
function wireMinorDeferred(el) {
  if (!el || !el.querySelectorAll) return false;
  minorFixFlaggedCardRoles(el);
  if (el.__ntDeferredWired) return true;
  try { el.__ntDeferredWired = true; } catch (e) { /* unfrozen guard unavailable; wire anyway */ }
  el.querySelectorAll("[data-minor-deferred-reset]").forEach(function (b) { minorWireResetButton(b, el); });
  return true;
}
function resetMinorDeferredReason(pin) {
  if (minorIsGuest()) return Promise.resolve("guest");
  var gate = (typeof NTApp.hasGuardianPin === "function") ? NTApp.hasGuardianPin : hasGuardianPin;
  var hasPin = false; try { hasPin = !!gate(); } catch (e) { hasPin = false; }
  if (!hasPin) { minorClearDeferred(); return Promise.resolve("ok"); }
  var checker = (typeof NTApp.checkGuardianPin === "function") ? NTApp.checkGuardianPin : checkGuardianPin;
  var attempt = null; try { attempt = checker(pin); } catch (e) { return Promise.resolve("unavailable"); }
  return Promise.resolve(attempt).then(function (ok) { if (ok) { minorClearDeferred(); return "ok"; } return "wrongpin"; }, function () { return "unavailable"; });
}
function resetMinorDeferred(pin) { return resetMinorDeferredReason(pin).then(function (reason) { return reason === "ok"; }, function () { return false; }); }
var MINOR_SIGNALS_MAX = 200;
function minorSignalsStorage() {
  try { return (typeof localStorage === "undefined") ? null : localStorage; }
  catch (e) { return null; }
}
function minorNormalizeSignal(e) { if (!e || typeof e !== "object" || Array.isArray(e)) return null; var ref = (typeof e.ref === "string") ? e.ref.trim().slice(0, 200) : ""; if (!ref) return null; return { t: (typeof e.t === "number" && isFinite(e.t)) ? e.t : 0, ref: ref, note: (typeof e.note === "string") ? e.note.trim().slice(0, 280) : "" }; }
function minorNormalizeSignals(raw) { if (!Array.isArray(raw)) return []; var out = []; raw.forEach(function (e) { var s = minorNormalizeSignal(e); if (s) out.push(s); }); return out.slice(-MINOR_SIGNALS_MAX); }
function minorReadStoredSignals() { var st = minorSignalsStorage(); if (!st || !st.getItem) return []; var raw = null; try { raw = st.getItem(MINOR_SIGNALS_KEY); } catch (e) { return []; } if (!raw) return []; try { return minorNormalizeSignals(JSON.parse(raw)); } catch (e) { return []; } }
function minorSignalsList() {
  var seen = {}, out = [], acks = minorReadAcks();
  function add(list) {
    list.forEach(function (e) {
      if (minorSignalIsAcked(e, acks)) return;
      var k = e.t + "\u0000" + e.ref + "\u0000" + e.note;
      if (!seen[k]) { seen[k] = 1; out.push({ t: e.t, ref: e.ref, note: e.note }); }
    });
  }
  add(minorReadStoredSignals());
  add(minorNormalizeSignals(NTApp.S && NTApp.S.minorSignals));
  return out.slice(-MINOR_SIGNALS_MAX);
}
function minorWriteSignals(list) {
  var copies = list.map(function (e) { return { t: e.t, ref: e.ref, note: e.note }; });
  NTApp.S = NTApp.S || {};
  NTApp.S.minorSignals = copies;
  var st = minorSignalsStorage();
  if (st && st.setItem) {
    try { st.setItem(MINOR_SIGNALS_KEY, JSON.stringify(copies)); } catch (e) { /* S mirror still holds the queue */ }
  }
  minorPersist();
  return copies;
}
var MINOR_ACKS_KEY = "nt-atlas-minor-acks";
var MINOR_ACKS_MAX = 200;
var minorAcksMem = [];
var minorAcksLastGuest = false;
function minorAckT(v) { return (typeof v === "number" && isFinite(v)) ? v : null; }
function minorNormalizeAck(e) { if (!e || typeof e !== "object" || Array.isArray(e)) return null; var ref = (typeof e.ref === "string") ? e.ref.trim().slice(0, 200) : ""; if (!ref || typeof e.ackAt !== "string" || !e.ackAt) return null; var out = { ref: ref, ackAt: e.ackAt.slice(0, 40) }; var t = minorAckT(e.t); if (t !== null) out.t = t; if (typeof e.note === "string" && e.note.trim()) out.note = e.note.trim().slice(0, 280); return out; }
function minorNormalizeAcks(raw) { var out = []; (Array.isArray(raw) ? raw : []).forEach(function (e) { var a = minorNormalizeAck(e); if (a) out.push(a); }); return out.slice(-MINOR_ACKS_MAX); }
function minorReadAcks() { var guest = minorIsGuest(); if (!guest && minorAcksLastGuest) minorAcksMem = []; minorAcksLastGuest = guest; if (guest) return minorNormalizeAcks(minorAcksMem); var st = minorSignalsStorage(), raw = null; if (st && st.getItem) { try { raw = st.getItem(MINOR_ACKS_KEY); } catch (e) { raw = null; } } if (raw === null || raw === undefined) return minorNormalizeAcks(minorAcksMem); try { return minorNormalizeAcks(JSON.parse(raw)); } catch (e) { return []; } }
function minorWriteAcks(list) { var out = minorNormalizeAcks(list); minorAcksMem = out.slice(); var st = minorSignalsStorage(); if (st && st.setItem && !minorIsGuest()) { try { st.setItem(MINOR_ACKS_KEY, JSON.stringify(out)); } catch (e) { /* mem copy still holds acks */ } } return out; }
function minorSignalIsAcked(sig, acks) { if (!sig) return false; for (var i = 0; i < acks.length; i++) { var a = acks[i]; var at = minorAckT(a.t); if (a.ref === sig.ref && (at === null || at === sig.t) && (!a.note || a.note === (sig.note || ""))) return true; } return false; }
function minorAckExists(acks, target) { for (var i = 0; i < acks.length; i++) { var a = acks[i]; if (a.ref === target.ref && minorAckT(a.t) === target.t && (a.note || "") === target.note) return true; } return false; }
function minorAckFromObject(o, tArg) { var ref = (typeof o.ref === "string") ? o.ref.trim().slice(0, 200) : ""; if (!ref) return null; if (o.note !== undefined && typeof o.note !== "string") return null; var t = null; if (o.t !== undefined) { t = minorAckT(o.t); if (t === null) return null; } if (tArg !== undefined) { var t2 = minorAckT(tArg); if (t2 === null || (t !== null && t !== t2)) return null; t = t2; } return { ref: ref, t: t, note: (typeof o.note === "string") ? o.note.trim().slice(0, 280) : "", hasT: t !== null, hasNote: o.note !== undefined }; }
function minorAckTarget(src, tArg) { if (typeof src === "string") { var ref = src.trim().slice(0, 200), t = null; if (!ref) return null; if (tArg !== undefined) { t = minorAckT(tArg); if (t === null) return null; } return { ref: ref, t: t, note: "", hasT: t !== null, hasNote: false }; } if (!src || typeof src !== "object" || Array.isArray(src)) return null; return minorAckFromObject(src, tArg); }
function minorAckLiveMatches(live, target) { var out = []; for (var i = 0; i < live.length; i++) { var s = live[i]; if (s.ref !== target.ref) continue; if (target.hasT && s.t !== target.t) continue; if (target.hasNote && (s.note || "") !== target.note) continue; out.push(s); } return out; }
function minorAckRecord(target) { var r = { ref: target.ref, ackAt: new Date().toISOString() }; if (target.t !== null) r.t = target.t; if (target.note) r.note = target.note; return r; }
function minorClearAcks() { minorAcksMem = []; minorRemoveOwn(MINOR_ACKS_KEY); }
function acknowledgeMinorSignal(signalOrRef, tArg) { var target = minorAckTarget(signalOrRef, tArg); if (!target) return false; var matches = minorAckLiveMatches(minorSignalsList(), target); if (matches.length !== 1) return false; var sig = matches[0]; var resolved = { ref: sig.ref, t: sig.t, note: sig.note || "" }; var acks = minorReadAcks(); if (!minorAckExists(acks, resolved)) minorWriteAcks(acks.concat([minorAckRecord(resolved)])); if (minorIsGuest()) { NTApp.S = NTApp.S || {}; NTApp.S.minorSignals = minorSignalsList(); } else { minorWriteSignals(minorSignalsList()); } return true; }
function minorEmitSignal(sig) {
  if (typeof document === "undefined" || !document.dispatchEvent) return;
  var Ctor = window.CustomEvent || (typeof CustomEvent !== "undefined" ? CustomEvent : null);
  if (!Ctor) return;
  try { document.dispatchEvent(new Ctor("nt-minor-signal-queued", { detail: { signal: sig, ref: sig.ref, t: sig.t } })); }
  catch (e) { /* no event surface, e.g. a minimal mock document */ }
}
function queueGrownUpSignal(refText, note) {
  if (NTApp.isGuestSession && NTApp.isGuestSession()) return null;
  var ref = (refText == null) ? "" : String(refText).trim().slice(0, 200);
  if (!ref) return null;
  var sig = { t: Date.now(), ref: ref, note: (typeof note === "string") ? note.trim().slice(0, 280) : "" };
  var list = minorSignalsList();
  list.push(sig);
  minorWriteSignals(list.slice(-MINOR_SIGNALS_MAX));
  minorEmitSignal(sig);
  return { t: sig.t, ref: sig.ref, note: sig.note };
}
function minorEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function tellGrownUpHtml(refText, opts) {
  if (minorBand() === "none") return "";
  var tab = (opts && opts.tabbable) ? "0" : "-1";
  var escRef = minorEsc((refText == null) ? "" : String(refText).trim().slice(0, 200));
  return "<button type=\"button\" tabindex=\"" + tab + "\" class=\"tell-grown-up\" data-tell-grown-up data-ref=\"" + escRef
    + "\" aria-label=\"Tell a grown-up about " + escRef + "\">Tell a grown-up</button>";
}
function minorAttr(el, name, dsKey) {
  if (!el) return null;
  var v = null;
  if (el.getAttribute) { try { v = el.getAttribute(name); } catch (e) { v = null; } }
  if ((v === null || v === undefined) && el.dataset) v = el.dataset[dsKey];
  return (v === undefined) ? null : v;
}
function minorTellButton(node) {
  var cur = node;
  while (cur) {
    if (minorAttr(cur, "data-tell-grown-up", "tellGrownUp") !== null) return cur;
    cur = cur.parentNode;
  }
  return null;
}
function minorTellRef(btn, root) {
  var ref = minorAttr(btn, "data-ref", "ref");
  if (ref === null || ref === "") ref = minorAttr(btn, "data-tell-grown-up", "tellGrownUp");
  if ((ref === null || ref === "") && root && root !== btn) ref = minorAttr(root, "data-ref", "ref");
  return ref ? String(ref).trim().slice(0, 200) : "";
}
function minorTellItem(btn) {
  if (btn && btn.closest) {
    try { var c = btn.closest("[data-tell-item]"); if (c) return c; } catch (e) { /* fall through to walk */ }
  }
  var cur = btn ? btn.parentNode : null;
  while (cur) {
    if (minorAttr(cur, "data-tell-item", "tellItem") !== null) return cur;
    cur = cur.parentNode;
  }
  return btn;
}
function minorHideEl(el) {
  if (!el) return;
  if (el.style && typeof el.style === "object") { try { el.style.display = "none"; } catch (e) { /* ignore */ } }
  try { el.hidden = true; } catch (e) { /* frozen element: hiding is best-effort */ }
}
function minorTellStopPropagation(found, root, e) {
  if ((found || (e && e.target === root)) && e && e.stopPropagation) {
    try { e.stopPropagation(); } catch (err) { /* ignore */ }
  }
}
function minorTellClick(root, e) {
  var found = minorTellButton(e && e.target);
  var btn = found || root;
  minorTellStopPropagation(found, root, e);
  var ref = minorTellRef(btn, root);
  if (!ref) return;
  if (e && e.preventDefault) { try { e.preventDefault(); } catch (err) { /* ignore */ } }
  var note = minorAttr(btn, "data-note", "note") || "";
  if (queueGrownUpSignal(ref, note)) minorHideEl(minorTellItem(btn));
}
function wireTellGrownUp(el) {
  if (!el || !el.addEventListener) return false;
  if (el.__ntTellWired) return true;
  try { el.__ntTellWired = true; } catch (e) { /* unfrozen guard unavailable; wire anyway */ }
  el.addEventListener("click", function (e) { minorTellClick(el, e); });
  return true;
}
function shareBlockedForMinor() { var b = minorBand(); return b === "6-9" || b === "10-12" || b === "13-17"; }
function minorShareGateState() { if (!shareBlockedForMinor()) return "off"; if (!hasGuardianPin()) return "no-pin"; return "pin-required"; }
function authorizeMinorSharePin(pin) { if (!shareBlockedForMinor()) return Promise.resolve(true); if (!hasGuardianPin()) return Promise.resolve(false); if (typeof NTApp.checkGuardianPin !== "function") return Promise.resolve(false); var attempt = null; try { attempt = NTApp.checkGuardianPin(pin); } catch (e) { return Promise.resolve(false); } return Promise.resolve(attempt).then(function (ok) { return !!ok; }, function () { return false; }); }
/* US-108 remainder: kids modes (bands "6-9"/"10-12") limit NEW cards to short
   verses and suppress broken-streak display. EPIC US-108 names no word limit,
   so the labelled limit here is <=12 words (KIDS_MAX_VERSE_WORDS). Existing
   cards and adult bands ("none"/"13-17") are unaffected; streak freezes in
   state.js still work, only their display is suppressed in kids bands.
   Callers (views-memorize.js) enforce this at new-card creation. */
var KIDS_MAX_VERSE_WORDS = 12;
function kidsIsMinorBand() { var s = minorSettings(); return !!(s && s.kidsShortVerses); }
function brokenStreakSuppressedForMinor() { var s = minorSettings(); return !!(s && s.suppressBrokenStreak); }
function kidsVerseWordCount(text) {
  var t = String(text == null ? "" : text).trim();
  return t ? t.split(/\s+/).filter(Boolean).length : 0;
}
function kidsResolveVerseText(textOrRef) {
  var t = String(textOrRef == null ? "" : textOrRef).trim();
  if (!t || !NTApp.parseRef || !NTApp.verseText) return t;
  try {
    var p = NTApp.parseRef(t);
    if (p && p.book && p.v) { var v = NTApp.verseText(p.book, p.ch, p.v); if (v) return String(v); }
  } catch (e) { /* plain verse text, not a ref */ }
  return t;
}
function kidsVerseTooLong(textOrRef) {
  return kidsIsMinorBand() && kidsVerseWordCount(kidsResolveVerseText(textOrRef)) > KIDS_MAX_VERSE_WORDS;
}
function minorT(key, fallback) { try { if (typeof NTApp.t === "function") { var v = NTApp.t(key); if (v && v !== key) return v; } } catch (e) { /* fall through to en fallback */ } return fallback; }
function kidsNewCardBlock(textOrRef) {
  if (!kidsIsMinorBand()) return "";
  var n = kidsVerseWordCount(kidsResolveVerseText(textOrRef));
  if (n <= KIDS_MAX_VERSE_WORDS) return "";
  return minorT("minors.kidsNewCardBlockPre", "Kids mode: new cards are limited to short verses (") + KIDS_MAX_VERSE_WORDS + minorT("minors.kidsNewCardBlockMid", " words or fewer); this verse has ") + n + minorT("minors.kidsNewCardBlockSuffix", " words.");
}
var MINOR_CONSENT_KEY = "nt-atlas-minor-consent";
var GUARDIAN_PIN_KEY = "nt-atlas-guardian-pin";
var PIN_ALGO_SHA256 = "sha256";
var PIN_ALGO_FALLBACK = "fallback-fnv1a";
var minorConsentMem = null;
var minorPinMem = null;
function minorIsGuest() { try { return !!(NTApp.isGuestSession && NTApp.isGuestSession()); } catch (e) { return false; } }
function minorReadOwn(key) { var st = minorSignalsStorage(), raw = null; if (!st || !st.getItem) return null; try { raw = st.getItem(key); } catch (e) { return null; } if (!raw) return null; try { var v = JSON.parse(raw); return (v && typeof v === "object" && !Array.isArray(v)) ? v : null; } catch (e) { return null; } }
function minorWriteOwn(key, value) { var st = minorSignalsStorage(); if (!st || !st.setItem) return false; try { st.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } }
function minorRemoveOwn(key) { var st = minorSignalsStorage(); if (st && st.removeItem) { try { st.removeItem(key); } catch (e) { /* in-memory state already reset */ } } }
function minorNormalizeConsent(raw) { if (!raw || raw.given !== true) return { given: false, by: null, at: null }; return { given: true, by: (typeof raw.by === "string" && raw.by.trim()) ? raw.by.trim().slice(0, 80) : null, at: (typeof raw.at === "number" && isFinite(raw.at)) ? raw.at : null }; }
function minorConsent() { return minorNormalizeConsent(minorReadOwn(MINOR_CONSENT_KEY) || minorConsentMem); }
function minorEmitConsent(c) { if (typeof document === "undefined" || !document.dispatchEvent) return; var Ctor = window.CustomEvent || (typeof CustomEvent !== "undefined" ? CustomEvent : null); if (!Ctor) return; try { document.dispatchEvent(new Ctor("nt-minor-consent-changed", { detail: { given: c.given, by: c.by, at: c.at } })); } catch (e) { /* no event surface */ } }
function minorClearSignals() { NTApp.S = NTApp.S || {}; NTApp.S.minorSignals = []; minorRemoveOwn(MINOR_SIGNALS_KEY); minorClearAcks(); minorPersist(); }
function minorClearConsent() { minorClearSignals(); minorConsentMem = null; minorRemoveOwn(MINOR_CONSENT_KEY); var withdrawn = { given: false, by: null, at: null }; minorEmitConsent(withdrawn); return { given: false, by: null, at: null }; }
function setMinorConsent(given, by) { if (minorIsGuest()) return minorConsent(); if (given !== true) { if (hasGuardianPin()) return false; return minorClearConsent(); } var rec = { given: true, by: (typeof by === "string" && by.trim()) ? by.trim().slice(0, 80) : null, at: Date.now() }; minorConsentMem = rec; minorWriteOwn(MINOR_CONSENT_KEY, rec); minorEmitConsent(rec); return { given: rec.given, by: rec.by, at: rec.at }; }
function minorCrypto() { try { if (typeof crypto !== "undefined" && crypto) return crypto; } catch (e) { /* fall through */ } try { return (typeof window !== "undefined" && window.crypto) || null; } catch (e) { return null; } }
function minorBytesHex(bytes) { var out = ""; for (var i = 0; i < bytes.length; i++) out += ("0" + bytes[i].toString(16)).slice(-2); return out; }
function minorPinFallbackHash(salt, pin) { var s = String(salt) + ":" + String(pin), h1 = 0x811c9dc5, h2 = 0x01000193; for (var r = 0; r < 200; r++) for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i) + r; h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0; h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0; }
  function pad(n) { var t = "00000000" + n.toString(16); return t.slice(t.length - 8); }
  return pad(h1) + pad(h2) + pad(h1 ^ h2) + pad((h2 ^ 0x9e3779b9) >>> 0); }
function minorPinNewSalt() { var c = minorCrypto(); if (c && c.getRandomValues && typeof Uint8Array !== "undefined") { var b = new Uint8Array(16); c.getRandomValues(b); return minorBytesHex(b); } return "s" + Date.now().toString(16) + Math.floor(Math.random() * 0xffffffff).toString(16); }
function minorPinSha256(salt, pin) { var data = new TextEncoder().encode(String(salt) + ":" + String(pin)); return minorCrypto().subtle.digest("SHA-256", data).then(function (buf) { return minorBytesHex(new Uint8Array(buf)); }); }
function minorPinDigest(salt, pin, algo) { var c = minorCrypto(); if (algo === PIN_ALGO_SHA256 && c && c.subtle && c.subtle.digest && typeof TextEncoder !== "undefined") return minorPinSha256(salt, pin); return Promise.resolve(minorPinFallbackHash(salt, pin)); }
function minorPinRecord() { var raw = minorReadOwn(GUARDIAN_PIN_KEY) || minorPinMem; if (!raw || typeof raw.salt !== "string" || !raw.salt) return null; if (typeof raw.hash !== "string" || !raw.hash) return null; return { salt: raw.salt, hash: raw.hash, algo: raw.algo === PIN_ALGO_SHA256 ? PIN_ALGO_SHA256 : PIN_ALGO_FALLBACK }; }
function hasGuardianPin() { return !!minorPinRecord(); }
function minorPinValid(pin) { return typeof pin === "string" && pin.length >= 4 && pin.length <= 64; }
function minorWritePinRecord(rec) { minorPinMem = rec; return minorWriteOwn(GUARDIAN_PIN_KEY, rec); }
function setGuardianPin(pin) { if (minorIsGuest() || !minorPinValid(pin)) return Promise.resolve(false); var salt = minorPinNewSalt(), c = minorCrypto(); var algo = (c && c.subtle && c.subtle.digest && typeof TextEncoder !== "undefined") ? PIN_ALGO_SHA256 : PIN_ALGO_FALLBACK; return minorPinDigest(salt, pin, algo).then(function (hash) { return minorWritePinRecord({ salt: salt, hash: hash, algo: algo }); }, function () { return minorWritePinRecord({ salt: salt, hash: minorPinFallbackHash(salt, pin), algo: PIN_ALGO_FALLBACK }); }); }
function checkGuardianPin(pin) { var rec = minorPinRecord(); if (!rec || typeof pin !== "string" || !pin) return Promise.resolve(false); return minorPinDigest(rec.salt, pin, rec.algo).then(function (hash) { return hash === rec.hash; }, function () { return false; }); }
var MINOR_CHILDREN_KEY = "nt-atlas-minor-children";
var minorChildrenMem = [];
function minorCleanChildIds(list) { var seen = {}, out = []; (Array.isArray(list) ? list : []).forEach(function (id) { if (typeof id === "string" && id && id !== "main" && !seen[id]) { seen[id] = 1; out.push(id); } }); return out; }
function minorReadChildIds() { var st = minorSignalsStorage(), raw = null; if (st && st.getItem) { try { raw = st.getItem(MINOR_CHILDREN_KEY); } catch (e) { raw = null; } } if (raw === null || raw === undefined) return minorCleanChildIds(minorChildrenMem); var parsed = null; try { parsed = JSON.parse(raw); } catch (e) { return []; } return minorCleanChildIds(parsed); }
function minorWriteChildIds(list) { var out = minorCleanChildIds(list); minorChildrenMem = out.slice(); var st = minorSignalsStorage(); if (st && st.setItem) { try { st.setItem(MINOR_CHILDREN_KEY, JSON.stringify(out)); } catch (e) { /* mem copy still holds ids */ } } return out; }
function minorTrackChildId(id) { if (minorIsGuest() || typeof id !== "string" || !id || id === "main") return; var list = minorReadChildIds(); if (list.indexOf(id) === -1) { list.push(id); minorWriteChildIds(list); } }
function minorDeleteChildPartition(id) { var S = NTApp.S; if (!S || typeof S !== "object") return; if (S.partitions && typeof S.partitions === "object" && !Array.isArray(S.partitions)) { try { delete S.partitions[id]; } catch (e) { /* frozen store: best-effort */ } } if (Array.isArray(S.profiles)) { S.profiles = S.profiles.filter(function (p) { return !(p && p.id === id); }); } }
function minorResetActiveIfDeleted(ids) { var S = NTApp.S; if (!S || typeof S !== "object") return; if (ids.indexOf(S.activeProfileId) === -1) return; if (NTApp.switchProfile) { try { NTApp.switchProfile("main"); } catch (e) { /* manual fallback below */ } } if (S.activeProfileId === "main") return; S.activeProfileId = "main"; var main = (S.partitions && typeof S.partitions === "object") ? S.partitions.main : null; if (main && typeof main === "object" && !Array.isArray(main)) { Object.keys(main).forEach(function (k) { S[k] = main[k]; }); } }
function minorDoWithdraw() { minorClearConsent(); minorClearDeferred(); var ids = minorReadChildIds(); minorResetActiveIfDeleted(ids); ids.forEach(minorDeleteChildPartition); minorChildrenMem = []; minorRemoveOwn(MINOR_CHILDREN_KEY); minorPersist(); return true; }
function withdrawMinorConsent(pin) { if (minorIsGuest()) return Promise.resolve(false); if (!hasGuardianPin()) return Promise.resolve(minorDoWithdraw()); return checkGuardianPin(pin).then(function (ok) { return ok ? minorDoWithdraw() : false; }, function () { return false; }); }
function minorProfilesList() {
  if (NTApp.profilesList) { try { var listed = NTApp.profilesList(); if (Array.isArray(listed)) return listed.filter(function (p) { return p && typeof p.id === "string"; }); } catch (e) { /* fall through to S.profiles */ } }
  var raw = (NTApp.S && Array.isArray(NTApp.S.profiles)) ? NTApp.S.profiles : [];
  return raw.filter(function (p) { return p && typeof p.id === "string"; });
}
function minorFindProfileByName(list, name) {
  var wanted = name.toLowerCase();
  for (var i = 0; i < list.length; i++) { var p = list[i]; if (typeof p.name === "string" && p.name.trim().toLowerCase() === wanted) return p; }
  return null;
}
function minorSwitchProfile(id) { if (NTApp.switchProfile) { try { NTApp.switchProfile(id); } catch (e) { /* selection is best-effort */ } } }
function minorCreatedProfileId(created, n) {
  var id = (created && typeof created.id === "string" && created.id) ? created.id : null;
  if (!id && created === true) { var again = minorFindProfileByName(minorProfilesList(), n); id = again ? again.id : null; }
  return id;
}
function minorSwitchAndVerify(id) {
  if (NTApp.S && NTApp.S.activeProfileId === id) return true;
  minorSwitchProfile(id);
  return !!(NTApp.S && NTApp.S.activeProfileId === id);
}
function childProfileId(name) {
  var n = (name == null) ? "" : String(name).trim().slice(0, 80);
  if (!n) return null;
  var found = minorFindProfileByName(minorProfilesList(), n);
  if (found) {
    if (!minorSwitchAndVerify(found.id)) return null;
    minorTrackChildId(found.id);
    return found.id;
  }
  if (!NTApp.createProfile) return null;
  var created = null;
  try { created = NTApp.createProfile(n); } catch (e) { return null; }
  var id = minorCreatedProfileId(created, n);
  if (!id) return null;
  if (!minorSwitchAndVerify(id)) return null;
  minorTrackChildId(id);
  return id;
}
NTApp.MINOR_DEFERRED_KEY = MINOR_DEFERRED_KEY;
NTApp.minorDeferred = function () { return minorDeferredKeys(); };
NTApp.minorDeferFlagged = minorDeferFlagged;
NTApp.minorUndeferFlagged = minorUndeferFlagged;
NTApp.isFlaggedDeferred = function (key) { var k = minorNormalizeDeferredKey(key); return !!k && minorDeferredKeys().indexOf(k) >= 0; };
NTApp.minorDeferredCount = function () { return minorDeferredKeys().length; };
NTApp.resetMinorDeferred = resetMinorDeferred;
NTApp.minorDeferredHtml = minorDeferredHtml;
NTApp.wireMinorDeferred = wireMinorDeferred;
NTApp.MINOR_SIGNALS_KEY = MINOR_SIGNALS_KEY;
NTApp.MINOR_CONSENT_KEY = MINOR_CONSENT_KEY;
NTApp.MINOR_CHILDREN_KEY = MINOR_CHILDREN_KEY;
NTApp.GUARDIAN_PIN_KEY = GUARDIAN_PIN_KEY;
NTApp.minorConsent = minorConsent;
NTApp.setMinorConsent = setMinorConsent;
NTApp.withdrawMinorConsent = withdrawMinorConsent;
NTApp.setGuardianPin = setGuardianPin;
NTApp.checkGuardianPin = checkGuardianPin;
NTApp.hasGuardianPin = hasGuardianPin;
NTApp.childProfileId = childProfileId;
NTApp.queueGrownUpSignal = queueGrownUpSignal;
NTApp.minorSignals = minorSignalsList;
NTApp.guardianSignalCount = function () { return minorSignalsList().length; };
NTApp.MINOR_ACKS_KEY = MINOR_ACKS_KEY;
NTApp.acknowledgeMinorSignal = acknowledgeMinorSignal;
NTApp.tellGrownUpHtml = tellGrownUpHtml;
NTApp.wireTellGrownUp = wireTellGrownUp;
NTApp.shareBlockedForMinor = shareBlockedForMinor; NTApp.minorShareBlockedForMinor = shareBlockedForMinor; NTApp.minorShareGateState = minorShareGateState; NTApp.authorizeMinorSharePin = authorizeMinorSharePin; NTApp.gateMinorSharePin = authorizeMinorSharePin;
NTApp.KIDS_MAX_VERSE_WORDS = KIDS_MAX_VERSE_WORDS;
NTApp.isKidsMinorBand = kidsIsMinorBand;
NTApp.brokenStreakSuppressedForMinor = brokenStreakSuppressedForMinor;
NTApp.kidsVerseWordCount = kidsVerseWordCount;
NTApp.kidsVerseTooLong = kidsVerseTooLong;
NTApp.kidsNewCardBlock = kidsNewCardBlock;
NTApp.minorBand = minorBand;
NTApp.setMinorBand = setMinorBand;
NTApp.minorSettings = minorSettings;
NTApp.applyMinorBand = applyMinorBand;
NTApp.wireMinors = function () {
  var band = applyMinorBand();
  minorWireDelegation();
  if (typeof MutationObserver === "function" && document.getElementById && document.getElementById("view-missing")) {
    new MutationObserver(function () { minorSyncControls(minorBand()); }).observe(document.getElementById("view-missing"), { childList: true, subtree: true });
  }
  return band;
};
if (typeof document !== "undefined") {
  if (document.body) NTApp.wireMinors();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", NTApp.wireMinors);
}
