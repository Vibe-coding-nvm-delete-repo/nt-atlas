"use strict";
/* US-227..US-230 slice: age-band reading-comfort profiles for younger readers.
   HONEST SCOPE: this file delivers only a single device-level age-band preset
   (no accounts, no per-child profiles). It does NOT implement the full epic
   acceptance for these stories:
   - US-227 flagged-passage preview cards / skip-for-now / guardian-editable
     flag list: NOT implemented (no passage gating in the reader).
   - US-228 consent step, guardian PIN, withdraw-consent data deletion:
     NOT implemented. No date of birth is stored (only the band string in
     ui.minorBand), but there is no PIN and no per-child data partition.
   - US-229 slice (this file): NTApp.queueGrownUpSignal(ref, note?) +
     NTApp.minorSignals()/guardianSignalCount() + tellGrownUpHtml(ref) +
     wireTellGrownUp(el). FLAG - NEW STORAGE KEY: verified read-only that
     state.js normalizeStore() builds the store from emptyStore() plus
     pick* whitelists and DROPS unknown top-level keys on load, so
     S.minorSignals alone would not persist. Durable source is therefore
     the separate localStorage key "nt-atlas-minor-signals"
     (NTApp.MINOR_SIGNALS_KEY); S.minorSignals is kept only as an
     in-memory mirror. Parent/state follow-up still needed: whitelist
     minorSignals in normalizeStore/backup so signals travel with the
     main store. NOT enforced here: no guardian PIN exists (US-228), so
     "shown only after PIN" is not gated - minorSignals() is callable by
     any code in the page until US-228 lands.
   - US-230 API slice (this file): NTApp.shareBlockedForMinor() consults
     the existing minor band only (true for the kids bands "6-9"/"10-12";
     no PIN is invented or consulted). NOT implemented here: no share
     sheet or external link is actually blocked by this file - callers
     (share actions, outbound-link rendering) must check
     shareBlockedForMinor() and abort/prompt. hideAdultSurfaces only hides
     the three in-app surfaces listed in MINOR_CSS.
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

var MINOR_GUARDIAN_NOTE = "Reading-comfort profile: this setting only simplifies the home screen and hides a few adult-oriented buttons (discussion, visiting-someone care, and publisher links) for younger readers. It is not parental controls and it does not filter, hide, or edit any Scripture text, and it does not block sharing or links outside the app. Only the age band below is stored on this device; no birthdate is stored.";
var MINOR_CSS = "@media screen{"
  + "html[data-minor=\"6-9\"] #discussionBtn,html[data-minor=\"10-12\"] #discussionBtn,"
  + "html[data-minor=\"6-9\"] [data-care-open],html[data-minor=\"10-12\"] [data-care-open],"
  + "html[data-minor=\"6-9\"] [data-va-pub-toggle],html[data-minor=\"10-12\"] [data-va-pub-toggle],"
  + "body[data-minor=\"young\"] #discussionBtn,body[data-minor=\"young\"] [data-care-open],"
  + "body[data-minor=\"young\"] [data-va-pub-toggle]{display:none!important}}";

NTApp.MINOR_BANDS = {
  "none": { label: "Off", simpleHome: false, hideAdultSurfaces: false, listenDefault: false },
  "6-9": { label: "Ages 6-9", simpleHome: true, hideAdultSurfaces: true, listenDefault: true },
  "10-12": { label: "Ages 10-12", simpleHome: true, hideAdultSurfaces: true, listenDefault: false },
  "13-17": { label: "Ages 13-17", simpleHome: false, hideAdultSurfaces: false, listenDefault: false }
};
NTApp.MINOR_GUARDIAN_NOTE = MINOR_GUARDIAN_NOTE;

var minorWired = false;

function minorUi() {
  NTApp.S = NTApp.S || {};
  if (!NTApp.S.ui || typeof NTApp.S.ui !== "object") NTApp.S.ui = {};
  return NTApp.S.ui;
}
function minorNormalize(band) {
  if (band === "off") return "none";
  return (typeof band === "string" && NTApp.MINOR_BANDS.hasOwnProperty(band)) ? band : null;
}
function minorBand() {
  var ui = NTApp.S && NTApp.S.ui;
  var v = ui ? minorNormalize(ui.minorBand) : null;
  return v || "none";
}
function minorSettings(band) {
  var b = (band === undefined) ? minorBand() : minorNormalize(band);
  if (!b) return null;
  var s = NTApp.MINOR_BANDS[b];
  return { label: s.label, simpleHome: s.simpleHome, hideAdultSurfaces: s.hideAdultSurfaces, listenDefault: s.listenDefault };
}
function minorDocEl() {
  return (typeof document !== "undefined" && document.documentElement) || null;
}
function minorEnsureStyle() {
  if (typeof document === "undefined" || !document.createElement) return;
  try {
    if (document.getElementById && document.getElementById("minorStyle")) return;
    var el = document.createElement("style");
    el.id = "minorStyle";
    el.textContent = MINOR_CSS;
    var host = document.head || document.documentElement || document.body;
    if (host && host.appendChild) host.appendChild(el);
  } catch (e) { /* minimal mock document: CSS is best-effort */ }
}
function minorSetElAttr(el, value) {
  if (!el) return;
  if (el.setAttribute) el.setAttribute("data-minor", value);
  else if (el.dataset) el.dataset.minor = value;
}
function minorSetAttrs(band) {
  minorSetElAttr(minorDocEl(), band);
  var isYoung = band === "6-9" || band === "10-12";
  minorSetElAttr((typeof document !== "undefined" && document.body) || null, isYoung ? "young" : band);
  var root = minorDocEl();
  if (root && root.classList) {
    if (isYoung && root.classList.add) root.classList.add("minor-simple-home");
    if (!isYoung && root.classList.remove) root.classList.remove("minor-simple-home");
  }
}
function minorSyncControls(band) {
  if (typeof document === "undefined" || !document.querySelectorAll) return;
  document.querySelectorAll("[data-minor-band]").forEach(function (el) {
    if (!el || !el.setAttribute) return;
    var v = minorNormalize(el.getAttribute ? el.getAttribute("data-minor-band") : null);
    el.setAttribute("aria-pressed", v === band ? "true" : "false");
  });
}
function minorEmit(band) {
  if (typeof document === "undefined" || !document.dispatchEvent) return;
  var Ctor = window.CustomEvent || (typeof CustomEvent !== "undefined" ? CustomEvent : null);
  if (!Ctor) return;
  try { document.dispatchEvent(new Ctor("nt-minor-band-changed", { detail: { band: band } })); }
  catch (e) { /* no event surface, e.g. a minimal mock document */ }
}
function minorApplySimpleHome(band) {
  var s = NTApp.MINOR_BANDS[band];
  if (s) minorUi().simpleHome = !!s.simpleHome;
}
function minorPersist() {
  if (!NTApp.persist) return;
  try { NTApp.persist(); } catch (e) { /* in-memory band still set */ }
}
function applyMinorBand() {
  var band = minorBand();
  minorApplySimpleHome(band);
  minorEnsureStyle();
  minorSetAttrs(band);
  minorSyncControls(band);
  return band;
}
function setMinorBand(band) {
  var next = minorNormalize(band);
  if (!next) return minorBand();
  minorUi().minorBand = next;
  minorApplySimpleHome(next);
  minorPersist();
  minorEnsureStyle();
  minorSetAttrs(next);
  minorSyncControls(next);
  minorEmit(next);
  return next;
}
function minorBandEl(node) {
  var cur = node;
  while (cur) {
    if (cur.getAttribute && cur.getAttribute("data-minor-band") !== null) return cur;
    cur = cur.parentNode;
  }
  return null;
}
function minorOnClick(e) {
  if (!e || !e.target) return;
  var t = minorBandEl(e.target);
  if (!t) return;
  setMinorBand(t.getAttribute("data-minor-band"));
}
function minorWireDelegation() {
  if (minorWired || typeof document === "undefined" || !document.addEventListener) return;
  minorWired = true;
  document.addEventListener("click", minorOnClick);
}
var MINOR_SIGNALS_KEY = "nt-atlas-minor-signals";
var MINOR_SIGNALS_MAX = 200;
function minorSignalsStorage() {
  try { return (typeof localStorage === "undefined") ? null : localStorage; }
  catch (e) { return null; }
}
function minorNormalizeSignal(e) {
  if (!e || typeof e !== "object" || Array.isArray(e)) return null;
  var ref = (typeof e.ref === "string") ? e.ref.trim().slice(0, 200) : "";
  if (!ref) return null;
  return {
    t: (typeof e.t === "number" && isFinite(e.t)) ? e.t : 0,
    ref: ref,
    note: (typeof e.note === "string") ? e.note.trim().slice(0, 280) : ""
  };
}
function minorNormalizeSignals(raw) {
  if (!Array.isArray(raw)) return [];
  var out = [];
  raw.forEach(function (e) { var s = minorNormalizeSignal(e); if (s) out.push(s); });
  return out.slice(-MINOR_SIGNALS_MAX);
}
function minorReadStoredSignals() {
  var st = minorSignalsStorage();
  if (!st || !st.getItem) return [];
  var raw = null;
  try { raw = st.getItem(MINOR_SIGNALS_KEY); } catch (e) { return []; }
  if (!raw) return [];
  try { return minorNormalizeSignals(JSON.parse(raw)); } catch (e) { return []; }
}
function minorSignalsList() {
  var seen = {}, out = [];
  function add(list) {
    list.forEach(function (e) {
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
function tellGrownUpHtml(refText) {
  if (!shareBlockedForMinor()) return "";
  var escRef = minorEsc((refText == null) ? "" : String(refText).trim().slice(0, 200));
  return "<button type=\"button\" tabindex=\"-1\" class=\"tell-grown-up\" data-tell-grown-up data-ref=\"" + escRef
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
function shareBlockedForMinor() {
  var b = minorBand();
  return b === "6-9" || b === "10-12";
}
NTApp.MINOR_SIGNALS_KEY = MINOR_SIGNALS_KEY;
NTApp.queueGrownUpSignal = queueGrownUpSignal;
NTApp.minorSignals = minorSignalsList;
NTApp.guardianSignalCount = function () { return minorSignalsList().length; };
NTApp.tellGrownUpHtml = tellGrownUpHtml;
NTApp.wireTellGrownUp = wireTellGrownUp;
NTApp.shareBlockedForMinor = shareBlockedForMinor;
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
