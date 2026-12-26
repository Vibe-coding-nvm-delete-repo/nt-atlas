"use strict";
/* App bootstrap: view dispatch, tab icons + due badge, theme/font/size prefs, deep-link hash, keyboard shortcuts. */
window.NTApp = window.NTApp || {};
var VIEW_RENDERERS = {
  overview: function () { NTApp.renderOverview(); },
  read: function () { NTApp.renderRead(); },
  parallels: function () { NTApp.renderParallels(); },
  characters: function () { NTApp.renderCharacters(); },
  teachings: function () { NTApp.renderTeachings(); },
  places: function () { NTApp.renderPlaces(); },
  doctrines: function () { NTApp.renderDoctrines(); },
  quotes: function () { NTApp.renderQuotes(); },
  memorize: function () { NTApp.renderMemorize(); },
  plans: function () { NTApp.renderPlans(); },
  search: function () { NTApp.renderSearch(); },
  missing: function () { NTApp.renderMissing(); }
};
var TAB_ICONS = {
  overview: "overview", read: "read", parallels: "compare", characters: "users",
  teachings: "bulb", places: "pin", doctrines: "sparkle", quotes: "scroll", memorize: "refresh",
  plans: "calendar", search: "search", missing: "help"
};
NTApp.updateOverallProgress = function () {
  var el = document.getElementById("overallProgress");
  if (!el) return;
  var n = NTApp.completedCount();
  var pct = Math.round((1000 * n) / 260) / 10;
  var txt = pct + "%";
  var pctEl = el.querySelector(".op-pct"), fillEl = el.querySelector(".op-fill");
  if (pctEl) pctEl.textContent = txt;
  if (fillEl) fillEl.style.width = pct + "%";
  el.setAttribute("aria-label", n + " of 260 chapters completed (" + txt + ")");
};
NTApp.updateBadges = function () {
  var badge = document.getElementById("memBadge");
  if (!badge || !NTApp.dueInfo) return;
  var due = NTApp.dueInfo().due;
  badge.textContent = String(due);
  badge.hidden = due === 0;
};
function scrollTabIntoView(v) {
  var list = document.getElementById("tabs");
  var btn = list && list.querySelector("[data-view='" + v + "']");
  if (!list || !btn) return;
  list.scrollLeft = Math.max(0, btn.offsetLeft - (list.clientWidth - btn.clientWidth) / 2);
  updateTabMask(list);
}
function updateTabMask(list) {
  var atEnd = list.scrollLeft + list.clientWidth >= list.scrollWidth - 4;
  var mask = atEnd ? "none" : "";
  list.style.webkitMaskImage = mask;
  list.style.maskImage = mask;
}
function decorateTabs() {
  document.querySelectorAll("#tabs button").forEach(function (b) {
    var label = b.textContent.trim();
    var icon = TAB_ICONS[b.dataset.view] || "text";
    var badge = b.dataset.view === "memorize" ? ' <span class="tab-badge" id="memBadge" hidden></span>' : "";
    b.innerHTML = NTApp.icon(icon) + "<span>" + NTApp.esc(label) + "</span>" + badge;
  });
}
function setTabIndex(v) {
  document.querySelectorAll("#tabs button").forEach(function (b) {
    b.tabIndex = b.dataset.view === v ? 0 : -1;
  });
}
NTApp.switchView = function (v, opts) {
  var focusPanel = !opts || opts.focusPanel !== false;
  NTApp.state.view = v;
  if (v !== "read" && NTApp.stopSpeech) NTApp.stopSpeech();
  document.querySelectorAll("#tabs button").forEach(function (b) {
    b.setAttribute("aria-selected", b.dataset.view === v ? "true" : "false");
  });
  setTabIndex(v);
  scrollTabIntoView(v);
  Object.keys(VIEW_RENDERERS).forEach(function (name) {
    document.getElementById("view-" + name).hidden = name !== v;
  });
  VIEW_RENDERERS[v]();
  NTApp.updateBadges();
  NTApp.updateOverallProgress();
  if (focusPanel) {
    var h = document.querySelector("#view-" + v + " h2[tabindex='-1']");
    if (h) h.focus({ preventScroll: true });
  }
};
function applyUiPrefs() {
  var ui = NTApp.S.ui || {};
  var theme = ui.theme || "light";
  var font = ui.font || "serif";
  var size = ui.size || "m";
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-font", font);
  document.documentElement.setAttribute("data-size", size);
  var themeBtn = document.getElementById("themeBtn");
  if (themeBtn) {
    themeBtn.innerHTML = NTApp.icon(theme === "dark" ? "sun" : "moon");
    themeBtn.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    themeBtn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
  }
  document.querySelectorAll(".fontSelR").forEach(function (s) { s.value = font; });
  document.querySelectorAll(".sizeSelR").forEach(function (s) { s.value = size; });
  document.querySelectorAll(".rateSelR").forEach(function (s) { s.value = String((ui.rate >= 0.5 && ui.rate <= 2) ? ui.rate : 0.95); });
}
NTApp.applyUiPrefs = applyUiPrefs;
function wireHeader() {
  var tabs = Array.from(document.querySelectorAll("#tabs button"));
  tabs.forEach(function (b) {
    b.addEventListener("click", function () { NTApp.switchView(b.dataset.view); });
  });
  var tablist = document.getElementById("tabs");
  if (tablist) {
    tablist.addEventListener("keydown", tabKeys);
    tablist.addEventListener("scroll", function () { updateTabMask(tablist); }, { passive: true });
  }
  var themeBtn = document.getElementById("themeBtn");
  if (themeBtn) themeBtn.addEventListener("click", function () {
    NTApp.S.ui = NTApp.S.ui || {};
    NTApp.S.ui.theme = NTApp.S.ui.theme === "dark" ? "light" : "dark";
    applyUiPrefs();
    NTApp.persist();
  });
}
NTApp.wireTabKeys = function (tabs) {
  return function (e) {
    var i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    var next = tabKeyTarget(e, i, tabs);
    if (next) { e.preventDefault(); next.focus(); NTApp.switchView(next.dataset.view, { focusPanel: false }); }
  };
};
function tabKeys(e) { NTApp.wireTabKeys(Array.from(document.querySelectorAll("#tabs button")))(e); }
function tabKeyTarget(e, i, tabs) {
  if (e.key === "ArrowRight") return tabs[(i + 1) % tabs.length];
  if (e.key === "ArrowLeft") return tabs[(i - 1 + tabs.length) % tabs.length];
  if (e.key === "Home") return tabs[0];
  if (e.key === "End") return tabs[tabs.length - 1];
  return null;
}
function wireKeys() {
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    if (e.key === "Escape" && NTApp.stopSpeech) NTApp.stopSpeech();
    if (e.key === "/" && !typing) {
      e.preventDefault();
      NTApp.switchView("search");
      var sq = document.getElementById("sq");
      if (sq) sq.focus();
    }
  });
}
function parseHash() {
  var m = (window.location.hash || "").match(/^#([A-Z0-9]+)\.(\d+)(?:\.(\d+))?$/);
  if (!m) return null;
  if (!NTApp.bookById(m[1])) return null;
  var ch = +m[2];
  if (ch < 1 || ch > NTApp.chapterCount(m[1])) return null;
  NTApp.state.book = m[1];
  NTApp.state.ch = ch;
  return { book: m[1], ch: ch, v: m[3] ? +m[3] : undefined };
}
function wireHash() {
  window.addEventListener("hashchange", function () {
    var p = parseHash();
    if (p) NTApp.openBook(p.book, p.ch, p.v);
  });
}
function init() {
  if (!NTApp.NT || !NTApp.NT.MAT) {
    document.getElementById("view-overview").innerHTML =
      "<p style='color:var(--accent)'>The embedded Bible text did not load. Check that the assets folder sits next to index.html.</p>";
    return;
  }
  decorateTabs();
  var fromHash = parseHash();
  if (!fromHash && NTApp.S.last && NTApp.bookById(NTApp.S.last.book)) {
    NTApp.state.book = NTApp.S.last.book;
    NTApp.state.ch = NTApp.S.last.ch || 1;
  }
  applyUiPrefs();
  wireHeader();
  wireKeys();
  wireHash();
  NTApp.switchView(fromHash ? "read" : "overview");
  NTApp.updateBadges();
  if ("serviceWorker" in navigator && window.location.protocol.indexOf("http") === 0) {
    navigator.serviceWorker.register("sw.js").catch(function () { /* offline cache is progressive; the site works without it */ });
  }
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
