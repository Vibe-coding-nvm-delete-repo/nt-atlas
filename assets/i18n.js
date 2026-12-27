"use strict";
/* US-022 i18n FOUNDATION slice (honest scope): externalized chrome-string
   registry (en + es) for ~40 high-traffic labels, NTApp.t/setLang, and RTL
   direction support via dir/lang on <html>. NOT full US-022: view bodies and
   dynamically built strings in app.js/views-*.js are untranslated, there is
   no settings UI here (parent wires the toggle: set ui.lang/ui.rtl, then call
   NTApp.setLang(code) / NTApp.applyDir()), and CSS logical-property flipping
   is parent scope (this file only sets dir/lang attributes).
   Bible text stays BSB English: BSB is the only bundled translation, other
   translations are link-out/user-supplied per US-022, and no hreflang is
   emitted anywhere because no translated URLs ship.
   Load after state.js (reads NTApp.S.ui.lang / ui.rtl, both already
   whitelisted by pickUiProgress). Self-wires applyDir+applyChromeStrings on
   DOMContentLoaded. applyChromeStrings touches only [data-i18n] elements and
   #tabs [data-view] buttons (keys view.<id>); never tag #speakBtn or
   #listenBarBtn, whose labels views-read.js owns (Listen/Pause/Resume). */
var NTApp = (typeof window !== "undefined" ? window : globalThis).NTApp || {};
if (typeof window !== "undefined") window.NTApp = NTApp; else globalThis.NTApp = NTApp;

var LANG_RE = /^[a-z]{2}(-[A-Za-z]{2})?$/;

NTApp.RTL_LANGS = ["ar", "he", "fa", "ur"];

NTApp.STRINGS = {
  en: {
    "brand.title": "New Testament Atlas",
    "brand.tagline": "All 27 books, visualized",
    "nav.sections": "Sections",
    "skip.content": "Skip to content",
    "view.overview": "See it all",
    "view.read": "Read",
    "view.parallels": "Gospel parallels",
    "view.characters": "Characters",
    "view.teachings": "Teachings of Jesus",
    "view.places": "Places",
    "view.doctrines": "Core doctrines",
    "view.quotes": "OT quotes in NT",
    "view.memorize": "Memorize",
    "view.plans": "Reading plans",
    "view.search": "Search",
    "view.missing": "What am I missing?",
    "view.symbols": "Symbols",
    "view.difficult": "Hard passages",
    "view.speeches": "Acts speeches",
    "view.map": "Map",
    "view.trails": "Theme trails",
    "view.bookmarks": "Bookmarks",
    "action.listen": "Listen",
    "action.pause": "Pause",
    "action.resume": "Resume",
    "action.stop": "Stop",
    "action.next": "Next",
    "action.previous": "Previous",
    "action.nextChapter": "Next chapter",
    "action.previousChapter": "Previous chapter",
    "action.nextVerse": "Next verse",
    "action.prevVerse": "Prev verse",
    "action.close": "Close",
    "action.cancel": "Cancel",
    "action.save": "Save",
    "action.print": "Print",
    "action.markRead": "Mark read",
    "action.highlightVerse": "Highlight verse",
    "action.bookmarkVerse": "Bookmark verse",
    "action.search": "Search",
    "settings.language": "Language"
  },
  es: {
    "brand.title": "Atlas del Nuevo Testamento",
    "brand.tagline": "Los 27 libros, visualizados",
    "nav.sections": "Secciones",
    "skip.content": "Saltar al contenido",
    "view.overview": "Verlo todo",
    "view.read": "Leer",
    "view.parallels": "Paralelos evangélicos",
    "view.characters": "Personajes",
    "view.teachings": "Enseñanzas de Jesús",
    "view.places": "Lugares",
    "view.doctrines": "Doctrinas esenciales",
    "view.quotes": "Citas del AT en el NT",
    "view.memorize": "Memorizar",
    "view.plans": "Planes de lectura",
    "view.search": "Buscar",
    "view.missing": "¿Qué me falta?",
    "view.symbols": "Símbolos",
    "view.difficult": "Pasajes difíciles",
    "view.speeches": "Discursos de Hechos",
    "view.map": "Mapa",
    "view.trails": "Senderos temáticos",
    "view.bookmarks": "Marcadores",
    "action.listen": "Escuchar",
    "action.pause": "Pausar",
    "action.resume": "Reanudar",
    "action.stop": "Detener",
    "action.next": "Siguiente",
    "action.previous": "Anterior",
    "action.nextChapter": "Capítulo siguiente",
    "action.previousChapter": "Capítulo anterior",
    "action.nextVerse": "Versículo siguiente",
    "action.prevVerse": "Versículo anterior",
    "action.close": "Cerrar",
    "action.cancel": "Cancelar",
    "action.save": "Guardar",
    "action.print": "Imprimir",
    "action.markRead": "Marcar como leído",
    "action.highlightVerse": "Destacar versículo",
    "action.bookmarkVerse": "Marcar versículo",
    "action.search": "Buscar",
    "settings.language": "Idioma"
  }
};

function i18nUi() {
  NTApp.S = NTApp.S || {};
  if (!NTApp.S.ui || typeof NTApp.S.ui !== "object") NTApp.S.ui = {};
  return NTApp.S.ui;
}
function validLang(code) {
  return typeof code === "string" && LANG_RE.test(code);
}
function currentLang() {
  var ui = NTApp.S && NTApp.S.ui;
  var code = ui && validLang(ui.lang) ? ui.lang : "en";
  return code;
}
function hasEn(key) {
  return Object.prototype.hasOwnProperty.call(NTApp.STRINGS.en, key);
}
function lookupLang(lang, key) {
  var dict = NTApp.STRINGS[lang];
  if (dict && Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
  var base = String(lang).split("-")[0];
  if (base !== lang) {
    dict = NTApp.STRINGS[base];
    if (dict && Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
  }
  return undefined;
}
function t(key) {
  if (typeof key !== "string" || !key) return key;
  var v = lookupLang(currentLang(), key);
  if (v !== undefined) return v;
  v = lookupLang("en", key);
  return v !== undefined ? v : key;
}
function isRtlLang(code) {
  var c = typeof code === "string" && code ? code : currentLang();
  var base = c.toLowerCase().split("-")[0];
  return NTApp.RTL_LANGS.indexOf(base) >= 0;
}
function docEl() {
  return (typeof document !== "undefined" && document.documentElement) || null;
}
function setRootAttr(root, name, val) {
  try { if (root.setAttribute) root.setAttribute(name, val); } catch (e) { /* mock/odd DOM */ }
  try { root[name] = val; } catch (e) { /* read-only mock */ }
}
function applyDir() {
  var root = docEl();
  if (!root) return "ltr";
  var ui = NTApp.S && NTApp.S.ui && typeof NTApp.S.ui === "object" ? NTApp.S.ui : {};
  var lang = validLang(ui.lang) ? ui.lang : "en";
  var dir = ui.rtl || (ui.rtl === undefined && isRtlLang(lang)) ? "rtl" : "ltr";
  setRootAttr(root, "dir", dir);
  setRootAttr(root, "lang", lang);
  return dir;
}
function elId(el) {
  if (!el) return "";
  if (el.id) return el.id;
  return el.getAttribute ? el.getAttribute("id") || "" : "";
}
function elAttr(el, name) {
  if (el.getAttribute) return el.getAttribute(name);
  return el.dataset ? el.dataset[name === "data-view" ? "view" : "i18n"] : null;
}
function labelTarget(el) {
  /* Post-decorateTabs tabs are icon + <span>label</span> + badge: write
     only the first span so the icon and memorize badge survive. */
  if (el.getAttribute && el.getAttribute("data-view") && el.querySelector) {
    var span = el.querySelector("span");
    if (span) return span;
  }
  return el;
}
function applyKnownKey(el, key) {
  if (!el || typeof key !== "string" || !hasEn(key)) return false;
  if (elId(el) === "speakBtn" || elId(el) === "listenBarBtn") return false;
  labelTarget(el).textContent = t(key);
  return true;
}
function applyChromeStrings() {
  if (typeof document === "undefined" || !document.querySelectorAll) return 0;
  var n = 0;
  var tabs = document.querySelectorAll("#tabs [data-view]");
  Array.prototype.forEach.call(tabs, function (b) {
    if (applyKnownKey(b, "view." + (elAttr(b, "data-view") || ""))) n++;
  });
  var tagged = document.querySelectorAll("[data-i18n]");
  Array.prototype.forEach.call(tagged, function (el) {
    if (applyKnownKey(el, elAttr(el, "data-i18n"))) n++;
  });
  return n;
}
function setLang(code) {
  if (!validLang(code)) return false;
  i18nUi().lang = code;
  if (NTApp.persist) NTApp.persist();
  applyDir();
  applyChromeStrings();
  return true;
}
function initI18n() {
  applyDir();
  applyChromeStrings();
}
function i18nToggleTarget(target) {
  return target && target.closest ? target.closest("[data-lang-toggle], [data-rtl-toggle]") : null;
}
function i18nToggleLang() {
  var next = NTApp.S.ui.lang === "es" ? "en" : "es";
  if (NTApp.setLang) NTApp.setLang(next);
  if (NTApp.toast) NTApp.toast(next === "es" ? "Language: Español (chrome labels)" : "Language: English");
}
function i18nToggleRtl() {
  NTApp.S.ui.rtl = !NTApp.S.ui.rtl;
  if (NTApp.persist) NTApp.persist();
  if (NTApp.applyDir) NTApp.applyDir();
  if (NTApp.toast) NTApp.toast(NTApp.S.ui.rtl ? "Right-to-left layout on" : "Left-to-right layout on");
}
function onI18nToggle(e) {
  var t = i18nToggleTarget(e.target);
  if (!t || !NTApp.S) return;
  NTApp.S.ui = NTApp.S.ui || {};
  if (t.hasAttribute("data-lang-toggle")) i18nToggleLang();
  else i18nToggleRtl();
}
function wireI18nBoot() {
  if (typeof document !== "undefined") {
    if (document.body) initI18n();
    else if (document.addEventListener) document.addEventListener("DOMContentLoaded", initI18n);
  }
}
function wireI18nToggles() {
  if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("click", onI18nToggle);
}

NTApp.t = t;
NTApp.getLang = currentLang;
NTApp.setLang = setLang;
NTApp.isRtlLang = isRtlLang;
NTApp.applyDir = applyDir;
NTApp.applyChromeStrings = applyChromeStrings;

wireI18nBoot();
/* Missing-view toggles (parent wiring): language cycles en/es; RTL flips dir. */
wireI18nToggles();
