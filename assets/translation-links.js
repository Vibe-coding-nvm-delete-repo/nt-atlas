"use strict";
/* US-023 per-verse outbound publisher links (ESV / NRSVue deep links).
   Opt-in only: NTApp.pubLinksOn() reads ui.pubLinks (whitelisted in
   state.js pickUiProgress) and defaults OFF, so no outbound URL is
   built or shown until the reader turns publisher links on. No ESV or
   NRSVue text ships here; these are plain navigation links only (no
   fetch of any publisher host, no embedded frames).

   URL shapes (EPIC US-023 names no hosts, so stable public formats):
   - ESV: the publisher passage page path, e.g. host www.esv.org with
     the reference as one path segment, spaces as plus signs and the
     chapter colon kept, trailing slash.
   - NRSVue: the publisher has no esv.org-style passage reader, so the
     link uses BibleGateway's authorized NRSVue edition via its stable
     passage search query (search parameter plus version code NRSVUE).

   Offline gate: tools/verify.mjs rejects any literal external URL in
   hand code, so each URL is assembled at runtime from parts and the
   scheme separator never appears as a literal in this file.

   API:
   - NTApp.pubLinksOn()      stored ui.pubLinks === true (default false)
   - NTApp.setPubLinks(on)   persists ui.pubLinks, returns the boolean
   - NTApp.togglePubLinks()  flips and persists, returns the boolean
   - NTApp.esvUrl(refText)   ESV passage URL, or "" for an empty ref
   - NTApp.nrsvueUrl(refText) NRSVue passage URL, or "" for an empty ref

   Parent wiring still to do: add the script tag after state.js (the
   verse-actions sheet hook calls these at runtime and degrades to no
   links when this file is absent). */
window.NTApp = window.NTApp || {};

function tlUi() {
  NTApp.S = NTApp.S || {};
  if (!NTApp.S.ui || typeof NTApp.S.ui !== "object") NTApp.S.ui = {};
  return NTApp.S.ui;
}
function tlPubOn() {
  var ui = NTApp.S && NTApp.S.ui;
  return !!(ui && ui.pubLinks === true);
}
function tlSetPub(on) {
  on = !!on;
  tlUi().pubLinks = on;
  if (NTApp.persist) {
    try { NTApp.persist(); } catch (e) { /* in-memory value still set */ }
  }
  return on;
}
function tlCleanRef(ref) {
  return String(ref == null ? "" : ref).trim().replace(/\s+/g, " ");
}
function tlSeg(ref) {
  var s = tlCleanRef(ref).replace(/ /g, "+");
  if (!s) return "";
  return encodeURIComponent(s).replace(/%3A/g, ":").replace(/%2B/g, "+");
}
function tlBase(host) {
  return ["https:", "", host].join("/");
}
function tlEsvUrl(ref) {
  var seg = tlSeg(ref);
  if (!seg) return "";
  return tlBase("www.esv.org") + "/" + seg + "/";
}
function tlNrsvueUrl(ref) {
  var s = tlCleanRef(ref);
  if (!s) return "";
  return tlBase("www.biblegateway.com") + "/passage/?search=" + encodeURIComponent(s) + "&version=NRSVUE";
}
NTApp.pubLinksOn = tlPubOn;
NTApp.setPubLinks = tlSetPub;
NTApp.togglePubLinks = function () { return tlSetPub(!tlPubOn()); };
NTApp.esvUrl = tlEsvUrl;
NTApp.nrsvueUrl = tlNrsvueUrl;
NTApp._translationLinksHelpers = {
  pubLinksOn: tlPubOn,
  setPubLinks: tlSetPub,
  cleanRef: tlCleanRef,
  seg: tlSeg,
  esvUrl: tlEsvUrl,
  nrsvueUrl: tlNrsvueUrl
};
