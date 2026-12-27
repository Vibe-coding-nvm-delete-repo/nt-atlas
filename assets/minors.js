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
   - US-229 "Tell a grown-up" button / guardian-visible signal queue:
     NOT implemented.
   - US-230 blocking share sheets / external links behind a guardian PIN:
     NOT implemented. hideAdultSurfaces only hides the three in-app surfaces
     listed in MINOR_CSS; it does not block native share or outbound links.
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
   data-minor-band="6-9" / "10-12" / "13-17" / "off"). */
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
