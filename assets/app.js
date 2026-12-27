"use strict";
/* App bootstrap: view dispatch, tab icons + due badge, theme/font/size prefs, deep-link hash, keyboard shortcuts. */
window.NTApp = window.NTApp || {}; NTApp.BUILD_ID = "v56"; /* US-221: mirror sw.js BUILD_ID, bump both together each wave so evidence packs stamp the live build. */
var VIEW_RENDERERS = { overview: function () { NTApp.renderOverview(); }, read: function () { NTApp.renderRead(); }, parallels: function () { NTApp.renderParallels(); },
  characters: function () { NTApp.renderCharacters(); }, teachings: function () { NTApp.renderTeachings(); }, places: function () { NTApp.renderPlaces(); },
  doctrines: function () { NTApp.renderDoctrines(); }, quotes: function () { NTApp.renderQuotes(); }, memorize: function () { NTApp.renderMemorize(); },
  plans: function () { NTApp.renderPlans(); }, search: function () { NTApp.renderSearch(); }, missing: function () { NTApp.renderMissing(); },
  symbols: function () { NTApp.renderSymbols(); }, difficult: function () { NTApp.renderDifficult(); }, speeches: function () { NTApp.renderSpeeches(); },
  map: function () { NTApp.renderMap(); }, trails: function () { NTApp.renderTrails(); }, bookmarks: function () { NTApp.renderBookmarks(); } }; var TAB_ICONS = {
  overview: "overview", read: "read", parallels: "compare", characters: "users",
  teachings: "bulb", places: "pin", doctrines: "sparkle", quotes: "scroll", memorize: "refresh",
  plans: "calendar", search: "search", missing: "help", symbols: "crown", difficult: "flame", speeches: "text", map: "pin", trails: "crown", bookmarks: "star"
};
NTApp.updateOverallProgress = function () { var el = document.getElementById("overallProgress"); if (!el) return; var n = NTApp.completedCount();
  var pct = Math.round((1000 * n) / 260) / 10; var txt = pct + "%"; var pctEl = el.querySelector(".op-pct"), fillEl = el.querySelector(".op-fill");
  if (pctEl) pctEl.textContent = txt; if (fillEl) fillEl.style.width = pct + "%"; el.setAttribute("aria-label", n + " of 260 chapters completed (" + txt + ")"); };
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
  var w = list.clientWidth, bw = btn.clientWidth, x = Math.max(0, btn.offsetLeft - (w - bw) / 2), sw = list.scrollWidth;
  list.scrollLeft = x;
  var mask = x + w >= sw - 4 ? "none" : "";
  list.style.webkitMaskImage = mask; list.style.maskImage = mask;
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
var VIEW_DESCRIPTIONS = {
  overview: "Offline New Testament atlas: full BSB text for all 27 books, visualizations, scholar notes, memorization tools, search and reading plans.",
  parallels: "Compare the four Gospel accounts side by side in NT Atlas, with the full Berean Standard Bible text offline.",
  characters: "People of the New Testament in NT Atlas - who they were and where they appear in the text.",
  teachings: "Teachings of Jesus collected in NT Atlas, with the full Berean Standard Bible text offline.",
  places: "Places of the New Testament mapped and described in NT Atlas.",
  doctrines: "Core doctrines traced through New Testament passages in NT Atlas.",
  quotes: "Old Testament quotes in the New Testament, with their passages, in NT Atlas.",
  memorize: "Memorize New Testament verses with flashcards and spaced repetition in NT Atlas.",
  plans: "Reading plans for the whole New Testament in NT Atlas - track chapters as you read.",
  search: "Search the full Berean Standard Bible text of all 27 New Testament books in NT Atlas.",
  missing: "Progress, backups and help in NT Atlas - see what you have read and export your data."
};
function viewTitle(v) { var btn = document.querySelector("#tabs button[data-view='" + v + "']"); var span = btn ? btn.querySelector("span") : null;
  var label = span ? span.textContent.trim().replace(/\s+/g, " ") : (btn ? btn.textContent.trim().replace(/\s+/g, " ") : ""); if (label) return label;
  return v.charAt(0).toUpperCase() + v.slice(1); }
function readDocDescription(bookId, ch) { var sum = NTApp.chapSummary ? NTApp.chapSummary(bookId, ch) : ""; if (sum) return sum; var b = NTApp.bookById(bookId);
  if (b && b.theme) return b.name + " " + ch + " - " + b.theme;
  return (b ? b.name : bookId) + " " + ch + " in the New Testament (Berean Standard Bible), read offline in NT Atlas."; }
function docTitleFor(v) { if (v !== "read") return viewTitle(v) + " · NT Atlas"; var b = NTApp.bookById(NTApp.state.book); if (!b) return viewTitle(v) + " · NT Atlas";
  return b.name + " " + NTApp.state.ch + " · NT Atlas"; }
function docDescFor(v) { if (v === "read") return readDocDescription(NTApp.state.book, NTApp.state.ch); return VIEW_DESCRIPTIONS[v] || VIEW_DESCRIPTIONS.overview; }
function updateDocMeta(v) { var view = v || NTApp.state.view; document.title = docTitleFor(view); var meta = document.querySelector("meta[name='description']");
  if (!meta) return; meta.setAttribute("content", docDescFor(view)); }
function renderFnFor(v) { return NTApp["render" + v.charAt(0).toUpperCase() + v.slice(1)]; }
function viewReady(v) { if (!VIEW_RENDERERS[v]) return true; if (typeof renderFnFor(v) === "function") return true; return viewScriptSrcs(v).length === 0; }
function loadingText() { if (typeof NTApp.t !== "function") return "Loading\u2026"; var v = NTApp.t("action.loading"); return v && v !== "action.loading" ? v : "Loading\u2026"; }
function clearViewLoading(v) { var el = document.getElementById("view-" + v); if (el) el.removeAttribute("aria-busy"); }
function showViewLoading(v) { var el = document.getElementById("view-" + v); if (!el) return; var txt = loadingText();
  el.setAttribute("aria-busy", "true"); el.innerHTML = "<p class='card' role='status'>" + (typeof NTApp.esc === "function" ? NTApp.esc(txt) : txt) + "</p>";
  if (typeof NTApp.announce === "function") NTApp.announce(txt); }
function showViewLoadError(v) { var el = document.getElementById("view-" + v); clearViewLoading(v);
  if (el) el.innerHTML = "<p class='card'>This section failed to load. Reload the page to retry.</p>"; }
function renderLoadedView(v, focusPanel) { clearViewLoading(v); if (VIEW_RENDERERS[v] && typeof renderFnFor(v) === "function") VIEW_RENDERERS[v]();
  else if (VIEW_RENDERERS[v]) showViewLoadError(v); updateDocMeta(v); NTApp.updateBadges(); NTApp.updateOverallProgress(); if (focusPanel) {
    var h = document.querySelector("#view-" + v + " h2[tabindex='-1']"); if (h) h.focus({ preventScroll: true }); } }
var viewSwitchSeq = 0;
function activateView(v) {
  if (v !== "read" && NTApp.stopSpeech) NTApp.stopSpeech();
  if (v !== "memorize" && NTApp.mzClearListen) NTApp.mzClearListen();
  if (NTApp.closeTermPopover) NTApp.closeTermPopover(false);
  scrollTabIntoView(v);
  document.querySelectorAll("#tabs button").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.view === v ? "true" : "false"); });
  setTabIndex(v);
  Object.keys(VIEW_RENDERERS).forEach(function (name) { var el = document.getElementById("view-" + name); if (el) el.hidden = name !== v; });
}
function renderViewWhenLoaded(v, seq, focusPanel) {
  return ensureViewLoaded(v).then(function (ok) {
    if (seq !== viewSwitchSeq || NTApp.state.view !== v) return false;
    if (typeof renderFnFor(v) !== "function") { showViewLoadError(v); return false; }
    renderLoadedView(v, focusPanel); return true;
  });
}
NTApp.switchView = function (v, opts) {
  var focusPanel = !opts || opts.focusPanel !== false;
  var seq = ++viewSwitchSeq;
  NTApp.state.view = v;
  activateView(v);
  if (viewReady(v)) { renderLoadedView(v, focusPanel); return Promise.resolve(true); }
  showViewLoading(v);
  return renderViewWhenLoaded(v, seq, focusPanel);
};
var THEMES = ["light", "dark", "sepia", "contrast", "auto"];
function themeNext(t) { return THEMES[(THEMES.indexOf(t) + 1) % THEMES.length]; } NTApp.themeNext = themeNext;
function resolveTheme(stored, prefersDark) {
  if (stored === "auto") return prefersDark ? "dark" : "light";
  return THEMES.indexOf(stored) >= 0 ? stored : "light";
}
NTApp.resolveTheme = resolveTheme;
function themeLabel(t) { return t === "sepia" ? "sepia" : t === "contrast" ? "high contrast" : t === "auto" ? "auto (follow system)" : t; }
function prefersDarkNow() { return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches); }
function applyUiPrefs() {
  var ui = (NTApp.S && NTApp.S.ui) || {};
  var stored = THEMES.indexOf(ui.theme) >= 0 ? ui.theme : "light";
  var theme = resolveTheme(stored, prefersDarkNow());
  var font = ui.font || "serif";
  var size = ui.size || "m";
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-font", font);
  document.documentElement.setAttribute("data-size", size);
  var themeBtn = document.getElementById("themeBtn");
  if (themeBtn) {
    themeBtn.innerHTML = NTApp.icon(theme === "dark" ? "sun" : "moon");
    themeBtn.setAttribute("aria-label", "Switch to " + themeLabel(themeNext(stored)) + " theme");
    themeBtn.title = "Theme: " + themeLabel(stored) + (stored === "auto" ? " — follows your system light/dark" : "");
  }
  document.querySelectorAll(".fontSelR").forEach(function (s) { s.value = font; });
  document.querySelectorAll(".sizeSelR").forEach(function (s) { s.value = size; });
  document.querySelectorAll(".rateSelR").forEach(function (s) { s.value = String((ui.rate >= 0.5 && ui.rate <= 2) ? ui.rate : 0.95); });
} NTApp.applyUiPrefs = applyUiPrefs; NTApp.themeNext = themeNext;
function wireSystemTheme() { if (!window.matchMedia) return;
  var mq = window.matchMedia("(prefers-color-scheme: dark)"); var onChange = function () { if (NTApp.S && NTApp.S.ui && NTApp.S.ui.theme === "auto") applyUiPrefs(); };
  if (mq.addEventListener) mq.addEventListener("change", onChange);
  else if (mq.addListener) mq.addListener(onChange);
} NTApp.wireSystemTheme = wireSystemTheme;
function wireHeader() { var tabs = Array.from(document.querySelectorAll("#tabs button")); tabs.forEach(function (b) {
    b.addEventListener("click", function () { NTApp.switchView(b.dataset.view); }); }); var tablist = document.getElementById("tabs"); if (tablist) {
    tablist.addEventListener("keydown", tabKeys); tablist.addEventListener("scroll", function () { updateTabMask(tablist); }, { passive: true }); }
  var themeBtn = document.getElementById("themeBtn"); if (themeBtn) themeBtn.addEventListener("click", function () {
    NTApp.S.ui = NTApp.S.ui || {}; NTApp.S.ui.theme = themeNext(NTApp.S.ui.theme); applyUiPrefs(); NTApp.persist(); });
  var focusBtn = document.getElementById("focusBtn"); if (focusBtn) focusBtn.addEventListener("click", function () { if (NTApp.toggleFocusMode) NTApp.toggleFocusMode();
    focusBtn.setAttribute("aria-pressed", NTApp.isFocusMode && NTApp.isFocusMode() ? "true" : "false"); }); }
NTApp.wireTabKeys = function (tabs) { return function (e) { var i = tabs.indexOf(document.activeElement); if (i < 0) return; var next = tabKeyTarget(e, i, tabs);
    if (next) { e.preventDefault(); next.focus(); NTApp.switchView(next.dataset.view, { focusPanel: false }); } }; };
function tabKeys(e) { NTApp.wireTabKeys(Array.from(document.querySelectorAll("#tabs button")))(e); }
function tabKeyTarget(e, i, tabs) { if (e.key === "ArrowRight") return tabs[(i + 1) % tabs.length];
  if (e.key === "ArrowLeft") return tabs[(i - 1 + tabs.length) % tabs.length]; if (e.key === "Home") return tabs[0]; if (e.key === "End") return tabs[tabs.length - 1];
  return null; }
function wireKeys() {
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || ""; var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    if (e.key === "Escape" && NTApp.stopSpeech) NTApp.stopSpeech();
    if (e.key === "/" && !typing) {
      e.preventDefault();
      var focusSq = function () { var sq = document.getElementById("sq"); if (sq) sq.focus(); };
      var searchPr = NTApp.switchView("search");
      if (searchPr && typeof searchPr.then === "function") searchPr.then(focusSq); else focusSq();
    }
  });
}
/* Slug for #read/<slug>/<chapter>[/<verse>]: lowercase book code (jhn) or lowercase book name (john). */
function bookIdFromSlug(slug) {
  var up = slug.toUpperCase(); if (NTApp.bookById(up)) return up;
  if (!NTApp.NAME_INDEX) return null;
  return NTApp.NAME_INDEX[slug.replace(/[-_\s]+/g, "").toLowerCase()] || null;
}
function parseLegacyHash(hash) { var m = hash.match(/^#([A-Z0-9]+)\.(\d+)(?:\.(\d+))?$/); return m && NTApp.bookById(m[1]) ? { book: m[1], ch: +m[2], v: m[3] ? +m[3] : undefined } : null; }
function parseReadHash(hash) { var m = hash.match(/^#read\/([a-z0-9-_]+)\/(\d+)(?:\/(\d+))?$/i), id = m ? bookIdFromSlug(m[1]) : null; return m && id ? { book: id, ch: +m[2], v: m[3] ? +m[3] : undefined } : null; }
function parseSlugHash(hash) { var m = hash.match(/^#([a-z0-9-]+)-(\d+)-(\d+)$/i), id = m ? bookIdFromSlug(m[1]) : null; return m && id ? { book: id, ch: +m[2], v: +m[3] } : null; }
function hashTargetOk(p) { if (!p || p.ch < 1 || p.ch > NTApp.chapterCount(p.book)) return false; if (p.v === undefined) return true; return p.v >= 1 && NTApp.verseExists(p.book, p.ch, p.v); }
function parseHash() {
  var hash = window.location.hash || ""; var p = parseLegacyHash(hash) || parseReadHash(hash) || parseSlugHash(hash);
  if (!hashTargetOk(p)) return null;
  NTApp.state.book = p.book; NTApp.state.ch = p.ch; return p;
}
function viewFromHash() {
  var m = (window.location.hash || "").match(/^#([a-z]+)$/i), v = m ? m[1].toLowerCase() : "";
  return v && VIEW_RENDERERS[v] ? v : null;
}
/* US-113 assignment codes (#assign/<base64url BOOK.ch[.v]>): landing opens the passage + toasts it.
   Completion recorded ONLY when user marks that chapter read (NTApp.setRead wrapped once), as assignment-done-<payload> in memory + localStorage. Malformed: Overview + toast. */
var pendingAssignment = null, assignmentDoneMem = {};
function b64urlEncode(s) { var raw = typeof btoa === "function" ? btoa(s) : Buffer.from(s, "binary").toString("base64"); return raw.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function b64urlDecode(s) { var b64 = s.replace(/-/g, "+").replace(/_/g, "/"); while (b64.length % 4) b64 += "="; return typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("binary"); }
function assignmentPayload(book, ch, v) { return b64urlEncode(book + "." + ch + (v ? "." + v : "")); }
NTApp.assignmentLink = function (book, ch, v) {
  var id = NTApp.bookById && NTApp.bookById(String(book).toUpperCase()) ? String(book).toUpperCase() : bookIdFromSlug(String(book || "").toLowerCase());
  var p = { book: id, ch: +ch, v: (v === undefined || v === null || v === "") ? undefined : +v };
  if (!id) return null;
  try { if (!hashTargetOk(p)) return null; return window.location.href.split("#")[0] + "#assign/" + assignmentPayload(id, p.ch, p.v); } catch (e) { return null; }
};
function parseAssignmentPayload(payload) {
  try {
    var m = b64urlDecode(String(payload || "")).match(/^([A-Z0-9]+)\.(\d+)(?:\.(\d+))?$/);
    if (!m || !NTApp.bookById || !NTApp.bookById(m[1]) || !hashTargetOk({ book: m[1], ch: +m[2], v: m[3] ? +m[3] : undefined })) return null;
    var p = { book: m[1], ch: +m[2], v: m[3] ? +m[3] : undefined };
    p.payload = assignmentPayload(p.book, p.ch, p.v); p.key = "assignment-done-" + p.payload; return p;
  } catch (e) { return null; }
}
function parseAssignmentHash(hash) { var m = String(hash || "").match(/^#assign(?:\/(.*))?$/i); if (!m) return null; var p = m[1] ? parseAssignmentPayload(m[1]) : null; return p || { invalid: true, payload: m[1] || "" }; }
NTApp.parseAssignmentHash = parseAssignmentHash;
function assignmentRef(p) { var b = NTApp.bookById ? NTApp.bookById(p.book) : null, name = b ? b.name : p.book; return p.v ? name + " " + p.ch + ":" + p.v : name + " " + p.ch; }
function recordAssignmentDone(p) { assignmentDoneMem[p.key] = true; try { localStorage.setItem(p.key, "1"); } catch (e) { /* in-memory flag still records it */ } }
NTApp.assignmentDone = function (payload) { var raw = String(payload || ""), bare = raw.indexOf("assignment-done-") === 0 ? raw.slice(16) : raw, parsed = parseAssignmentPayload(bare), key = parsed ? parsed.key : "assignment-done-" + bare; if (assignmentDoneMem[key]) return true; try { return localStorage.getItem(key) === "1"; } catch (e) { return false; } };
function wireAssignmentCompletion() { if (NTApp._assignmentWired || typeof NTApp.setRead !== "function") return; NTApp._assignmentWired = true; var origSetRead = NTApp.setRead; NTApp.setRead = function (bookId, ch, value) { var r = origSetRead.apply(this, arguments); if (value && pendingAssignment && bookId === pendingAssignment.book && +ch === pendingAssignment.ch) recordAssignmentDone(pendingAssignment); return r; }; }
function handleAssignmentHash() {
  var a = parseAssignmentHash(window.location.hash || ""); if (!a) { pendingAssignment = null; NTApp._pendingAssignment = null; return false; }
  if (a.invalid) { pendingAssignment = null; NTApp._pendingAssignment = null; NTApp.switchView("overview", { focusPanel: false }); if (NTApp.toast) NTApp.toast("Invalid assignment code"); return true; }
  pendingAssignment = a; NTApp._pendingAssignment = a; NTApp.openBook(a.book, a.ch, a.v); redirectCleanChapter(a); if (NTApp.toast) NTApp.toast("Assignment: " + assignmentRef(a)); return true;
}
function wireHash() {
  window.addEventListener("hashchange", function () {
    if (handleAssignmentHash()) return;
    var p = parseHash();
    if (p) { NTApp.openBook(p.book, p.ch, p.v); redirectCleanChapter(p); }
    else { var vw = viewFromHash(); if (vw) NTApp.switchView(vw); else updateDocMeta(NTApp.state.view); }
  });
}
function updateBarButton(label, onClick) {
  var b = document.createElement("button"); b.type = "button";
  b.className = "btn";
  b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}
function fmtStorageBytes(n) { if (typeof n !== "number" || !isFinite(n)) return "unknown size"; if (n < 1024) return n + " B"; if (n < 1048576) return Math.round(n / 1024) + " KB"; return n < 1073741824 ? (n / 1048576).toFixed(1) + " MB" : (n / 1073741824).toFixed(1) + " GB"; }
function storageStatusLine(st) { if (!st || !st.supported) return "Persistent storage: not supported here (for example, when opening from a local file). Export a backup from \"What am I missing?\" to keep your progress safe.";
  var est = st.estimate ? " Storage used: " + fmtStorageBytes(st.estimate.usage) + " of " + fmtStorageBytes(st.estimate.quota) + "." : " Storage usage unavailable."; return "Persistent storage: " + (st.persisted === true ? "granted" : st.persisted === false ? "not granted" : "unknown") + "." + est; }
function refreshSaveWarnStorage() { var line = document.getElementById("saveWarnPersistStatus"); if (!line || !NTApp.storageStatus) return; line.textContent = "Persistent storage: checking…";
  NTApp.storageStatus().then(function (st) { line.textContent = storageStatusLine(st); }, function () { line.textContent = storageStatusLine(null); }); } NTApp.refreshSaveWarnStorage = refreshSaveWarnStorage;
function wireSaveWarnPersistence() {
  var el = document.getElementById("saveWarn"); if (!el || document.getElementById("saveWarnPersistBtn")) return;
  var line = document.createElement("span"); line.id = "saveWarnPersistStatus"; line.style.cssText = "display:block;margin-top:6px"; var denied = "Persistent storage was not granted. Export a backup from \"What am I missing?\" to keep your progress safe.";
  var btn; btn = updateBarButton("Request persistent storage", function () {
    btn.disabled = true;
    (NTApp.requestPersistence ? NTApp.requestPersistence() : Promise.resolve(false)).then(function (ok) { btn.disabled = false; if (ok) { refreshSaveWarnStorage(); if (NTApp.toast) NTApp.toast("Persistent storage granted"); } else line.textContent = denied; }, function () { btn.disabled = false; line.textContent = denied; });
  });
  btn.id = "saveWarnPersistBtn"; btn.style.marginTop = "6px"; el.appendChild(line); el.appendChild(btn); if (el.style.display === "block") refreshSaveWarnStorage();
  if (typeof MutationObserver === "function") new MutationObserver(function () { if (el.style.display === "block") refreshSaveWarnStorage(); }).observe(el, { attributes: true, attributeFilter: ["style"] });
}
NTApp.wireSaveWarnPersistence = wireSaveWarnPersistence;
var updateReloading = false;
function applyUpdate() {
  if (updateReloading) return;
  updateReloading = true;
  var w = NTApp._waitingWorker;
  if (!w) { window.location.reload(); return; }
  function onControllerChange() {
    navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    window.location.reload();
  }
  navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
  w.addEventListener("statechange", function () {
    if (w.state === "activated") window.location.reload();
  });
  w.postMessage({ type: "SKIP_WAITING" });
  window.setTimeout(function () { window.location.reload(); }, 3000);
}
function showUpdateBanner(worker) {
  if (!worker || document.getElementById("updateBar")) return;
  NTApp._waitingWorker = worker;
  var bar = document.createElement("div");
  bar.id = "updateBar";
  bar.setAttribute("role", "status");
  bar.setAttribute("aria-live", "polite");
  bar.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;background:var(--card);color:var(--ink);border:1px solid var(--accent);border-radius:var(--r-md);padding:10px 14px;margin:10px auto;max-width:1180px;font-size:15px";
  var txt = document.createElement("span");
  txt.textContent = "Update available — Reload";
  bar.appendChild(txt);
  bar.appendChild(updateBarButton("Reload", applyUpdate));
  bar.appendChild(updateBarButton("Dismiss", function () {
    var el = document.getElementById("updateBar");
    if (el && el.parentNode) el.parentNode.removeChild(el);
    NTApp._waitingWorker = null;
    var main = document.getElementById("main") || document.querySelector("main");
    if (main) { main.setAttribute("tabindex", "-1"); main.focus(); }
  }));
  var header = document.querySelector("header");
  if (header && header.parentNode) header.parentNode.insertBefore(bar, header.nextSibling);
  else document.body.insertBefore(bar, document.body.firstChild);
}
function watchInstalling(reg) {
  var w = reg.installing;
  if (!w) return;
  w.addEventListener("statechange", function () {
    if (w.state === "installed" && navigator.serviceWorker.controller) showUpdateBanner(w);
  });
}
function wireServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (window.location.protocol.indexOf("http") !== 0) return;
  navigator.serviceWorker.register(document.querySelector("article.prerender") ? "../../sw.js" : "sw.js").then(function (reg) {
    if (reg.waiting && navigator.serviceWorker.controller) showUpdateBanner(reg.waiting);
    reg.addEventListener("updatefound", function () { watchInstalling(reg); });
  }).catch(function () { /* offline cache is progressive; the site works without it */ });
}
/* US-165: capture beforeinstallprompt, never auto-show on first paint. Offered once after the first ever mark-read (NTApp.setRead); dismissal suppresses 30 days via own storage key nt-atlas-install-dismissed-at (+ ui.installDismissedAt mirror, memory fallback). Never when standalone/installed. Manual NTApp.promptInstall() unchanged. */
NTApp.deferredInstallPrompt = null; var INSTALL_DISMISSED_KEY = "nt-atlas-install-dismissed-at", INSTALL_SUPPRESS_MS = 2592000000, installDismissedMem = 0;
function installStandaloneNow() { try { return !!((window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true); } catch (e) { return false; } }
NTApp.installStandalone = installStandaloneNow;
function installDismissedAt() { var v = installDismissedMem; try { var raw = localStorage.getItem(INSTALL_DISMISSED_KEY), n = raw === null ? NaN : +raw; if (isFinite(n) && n > 0) v = Math.max(v, n); } catch (e) { /* memory fallback */ } var u = NTApp.S && NTApp.S.ui ? NTApp.S.ui.installDismissedAt : undefined; if (typeof u === "number" && isFinite(u) && u > 0) v = Math.max(v, u); return v; }
function installSuppressed(now) { var t = installDismissedAt(), n = typeof now === "number" && isFinite(now) ? now : Date.now(); return !!t && n - t >= 0 && n - t < INSTALL_SUPPRESS_MS; }
NTApp.installSuppressed = installSuppressed; function removeInstallBanner() { NTApp._installOffered = false; var b = document.getElementById("installBar"); if (b && b.parentNode) b.parentNode.removeChild(b); }
function recordInstallDismissed() { var t = Date.now(); installDismissedMem = t; try { localStorage.setItem(INSTALL_DISMISSED_KEY, String(t)); } catch (e) { /* memory still suppresses this session */ } NTApp.S = NTApp.S || {}; NTApp.S.ui = NTApp.S.ui || {}; NTApp.S.ui.installDismissedAt = t; if (NTApp.persist) NTApp.persist(); removeInstallBanner(); }
NTApp.dismissInstall = recordInstallDismissed;
function showInstallBanner() { if (NTApp._installOffered || installStandaloneNow() || installSuppressed() || !NTApp.deferredInstallPrompt || document.getElementById("installBar")) return false; NTApp._installOffered = true; var bar = document.createElement("div"); bar.id = "installBar"; bar.setAttribute("role", "status"); bar.setAttribute("aria-live", "polite"); bar.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;background:var(--card);color:var(--ink);border:1px solid var(--accent);border-radius:var(--r-md);padding:10px 14px;margin:10px auto;max-width:1180px;font-size:15px"; var txt = document.createElement("span"); txt.textContent = "Install NT Atlas on this device?"; bar.appendChild(txt); bar.appendChild(updateBarButton("Install", function () { var r = NTApp.promptInstall(); if (r && typeof r.then === "function") r.then(function (ok) { if (ok) removeInstallBanner(); else recordInstallDismissed(); }, function () { recordInstallDismissed(); }); else removeInstallBanner(); })); bar.appendChild(updateBarButton("Dismiss", recordInstallDismissed)); var header = document.querySelector("header"); if (header && header.parentNode) header.parentNode.insertBefore(bar, header.nextSibling); else document.body.insertBefore(bar, document.body.firstChild); return true; }
function maybeOfferInstallAfterFirstChapter() { if (installStandaloneNow() || installSuppressed()) return false; if (!NTApp.deferredInstallPrompt || typeof NTApp.deferredInstallPrompt.prompt !== "function") { NTApp._installPendingFirst = true; return false; } NTApp._installPendingFirst = false; return showInstallBanner(); }
NTApp.maybeOfferInstallAfterFirstChapter = maybeOfferInstallAfterFirstChapter; function captureInstallPrompt(e) { if (e && e.preventDefault) e.preventDefault(); NTApp.deferredInstallPrompt = e || null; if (NTApp._installPendingFirst) (window.setTimeout || setTimeout)(function () { maybeOfferInstallAfterFirstChapter(); }, 0); }
NTApp.captureInstallPrompt = captureInstallPrompt; function wireInstallPrompt() { if (!window.addEventListener) return; window.addEventListener("beforeinstallprompt", captureInstallPrompt); window.addEventListener("appinstalled", function () { NTApp.deferredInstallPrompt = null; NTApp._installPendingFirst = false; removeInstallBanner(); }); }
NTApp.wireInstallPrompt = wireInstallPrompt; wireInstallPrompt();
function readChapterCount() { return NTApp.S && NTApp.S.read ? Object.keys(NTApp.S.read).length : 0; }
function wireInstallAfterFirstChapter() { if (NTApp._installWired || typeof NTApp.setRead !== "function") return false; NTApp._installWired = true; var orig = NTApp.setRead; NTApp.setRead = function (bookId, ch, value) { var before = readChapterCount(), r = orig.apply(this, arguments); if (value && before === 0 && readChapterCount() > 0) (window.setTimeout || setTimeout)(function () { maybeOfferInstallAfterFirstChapter(); }, 0); return r; }; return true; }
NTApp.wireInstallAfterFirstChapter = wireInstallAfterFirstChapter;
NTApp.promptInstall = function () {
  var deferred = NTApp.deferredInstallPrompt;
  if (!deferred || typeof deferred.prompt !== "function" || NTApp._installPrompting) return false;
  NTApp._installPrompting = true;
  function clear() { NTApp._installPrompting = false; if (NTApp.deferredInstallPrompt === deferred) NTApp.deferredInstallPrompt = null; }
  var pr = null;
  try { pr = deferred.prompt(); } catch (err) { clear(); return false; }
  if (pr && typeof pr.catch === "function") pr.catch(function () { /* outcome arrives via userChoice */ });
  var choice = deferred.userChoice;
  if (choice && typeof choice.then === "function") {
    return choice.then(function (c) { clear(); return !!(c && c.outcome === "accepted"); }, function () { clear(); return false; });
  }
  clear();
  return false;
};
function focusHashVerse(p) { if (p && p.v && NTApp.highlightVerse) NTApp.highlightVerse(p.v); }
/* US-067: screen-reader skip links + chapter-change live announcement. */
var lastAnnouncedChapter = "";
function announceChapter(book, ch) {
  var el = document.getElementById("srAnnouncer");
  if (!el || !NTApp.bookById || !NTApp.chapterCount) return;
  var b = NTApp.bookById(book); if (!b || !(ch >= 1) || ch > NTApp.chapterCount(book)) return;
  var key = book + "|" + ch; if (key === lastAnnouncedChapter) return;
  lastAnnouncedChapter = key; el.textContent = b.name + " chapter " + ch;
}
NTApp.announceChapter = announceChapter;
function wireSrAnnouncer() {
  if (!NTApp.renderRead || NTApp._srAnnouncerWrapped) return;
  NTApp._srAnnouncerWrapped = true;
  var origRenderRead = NTApp.renderRead;
  NTApp.renderRead = function () {
    if (NTApp.ensureVerseNotesFor) NTApp.ensureVerseNotesFor(NTApp.state.book);
    var r = origRenderRead.apply(this, arguments);
    var announce = function (v) { announceChapter(NTApp.state.book, NTApp.state.ch); return v; };
    if (r && typeof r.then === "function") return r.then(announce);
    return announce(r);
  };
}
var SKIP_FALLBACKS = { verseNotesCard: "chNoteText" };
function focusSkipTarget(el) {
  if (!el) return false;
  if (!/^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(el.tagName)) el.setAttribute("tabindex", "-1");
  el.focus();
  return true;
}
function skipTargetFor(id) {
  var el = document.getElementById(id); if (el) return el; var fb = SKIP_FALLBACKS[id];
  return fb ? document.getElementById(fb) : null;
}
function wireSkipLinks() {
  document.querySelectorAll("a.skip-nav").forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = (a.getAttribute("href") || "").slice(1);
      if (!id) return;
      e.preventDefault();
      var panel = document.getElementById("view-read");
      var el = skipTargetFor(id);
      if (panel && panel.hidden) {
        var readPr = NTApp.switchView("read", { focusPanel: false });
        if (readPr && typeof readPr.then === "function") { readPr.then(function () { focusSkipTarget(skipTargetFor(id)); }); return; }
        el = skipTargetFor(id);
      }
      focusSkipTarget(el);
    }); }); } function wireSrNavigation() { wireSrAnnouncer(); wireSkipLinks(); } /* US-155 idle prefetch: on idle (requestIdleCallback, else a 3s timer) and only when online, not Save-Data, not slow-2g/2g, NTApp.S.ui.prefetchNextBook!==false, and charging when the Battery API can tell us (unknown: absent/rejected -> proceed; known not charging -> skip). GETs the next book's ch.1 prerender page once so the SW fetch handler runtime-caches it (sw.js caches ok GETs) for offline reading. Scope: all book text already ships upfront, so there is no per-book data file to prefetch; this caches that one page only, failures/404s are silent, REV has no next book. */
function prefetchSlug(name) { return String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); } function nextBookPrefetchUrl() { var books = NTApp.BOOKS, i = -1; if (!Array.isArray(books)) return null; books.forEach(function (b, j) { if (b && b.id === NTApp.state.book) i = j; }); var nb = i >= 0 && i < books.length - 1 ? books[i + 1] : null; if (!nb) return null; var slug = prefetchSlug(nb.name || nb.id); if (!slug) return null; var onPre = false; try { onPre = !!document.querySelector("article.prerender"); } catch (e) { onPre = false; } return (onPre ? "../../" : "") + slug + "/1/"; } NTApp.nextBookPrefetchUrl = nextBookPrefetchUrl;
function prefetchBlocked(c, ui) { return ui.prefetchNextBook === false || c.saveData === true || c.effectiveType === "slow-2g" || c.effectiveType === "2g"; }
function prefetchAllowed() { if (navigator.onLine === false) return false; var c = navigator.connection || {}, ui = (NTApp.S && NTApp.S.ui) || {}; return !prefetchBlocked(c, ui); } NTApp.prefetchAllowed = prefetchAllowed;
function prefetchFetch(url) { if (!document.querySelector("article.prerender")) return Promise.resolve(false); try { var p = fetch(url); return p && typeof p.then === "function" ? p.then(function (r) { return !!(r && r.ok); }, function () { return false; }) : Promise.resolve(false); } catch (e) { return Promise.resolve(false); } }
function idlePrefetchNextBook() { var url = nextBookPrefetchUrl(); if (!url || !prefetchAllowed()) return Promise.resolve(false); function go() { return prefetchAllowed() ? prefetchFetch(url) : Promise.resolve(false); } return afterBattery();
function afterBattery() { if (typeof navigator.getBattery !== "function") return go(); try { var bp = navigator.getBattery(); if (!bp || typeof bp.then !== "function") return go(); return bp.then(function (b) { return b && b.charging === false ? false : go(); }, go); } catch (e) { return go(); } } } NTApp.idlePrefetchNextBook = idlePrefetchNextBook; function wireIdlePrefetch() { if (NTApp._idlePrefetchWired) return; NTApp._idlePrefetchWired = true; var run = function () { idlePrefetchNextBook(); }; if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(run, { timeout: 3000 }); else (window.setTimeout || setTimeout)(run, 3000); } NTApp.wireIdlePrefetch = wireIdlePrefetch;
function wireBootExtras() { if (NTApp.wireIdlePrefetch) NTApp.wireIdlePrefetch(); loadLazyScript("assets/shortcuts.js", 0, function () { if (NTApp.wireShortcuts) NTApp.wireShortcuts(); }); /* LCP slice 3: shortcuts.js lazy (no self-wire); callback ignores ok (idle pump may have executed it first, lazySeen path reports false) and wireShortcuts is idempotent */ if (NTApp.wireVerseActionsSheet) NTApp.wireVerseActionsSheet(); if (NTApp.wireVerseRange) NTApp.wireVerseRange(); if (NTApp.wireRuler) NTApp.wireRuler(); if (NTApp.wireThumbSheet) NTApp.wireThumbSheet(); wireLazyBoot(); }
function wireLazyBoot() { if (NTApp.wireLazyScripts) NTApp.wireLazyScripts(); } var LAZY_SCRIPTS = ["assets/presenter.js", "assets/shortcuts.js", "assets/packet.js", "assets/thumb-sheet.js", "assets/prayer-tracker.js", "assets/diagnostics.js", "assets/kids-print.js", "assets/changelog.js", "assets/backup-reminder.js", "assets/migration-import.js", "assets/notices.js", "assets/pip-reader.js", "assets/qr-presenter.js", "assets/welcome.js", "assets/translation-links.js", "assets/print-covers.js", "assets/journal-export.js", "assets/calendar-export.js", "assets/progress-export.js", "assets/deck-share.js", "assets/audio-extras.js", "assets/verse-notes-acts.js", "assets/verse-notes-paul2.js", "assets/verse-notes-hebrews.js", "assets/verse-notes-revelation.js", "assets/hymns.js", "assets/views-timeline.js", "assets/views-overview.js", "assets/translations-compare.js", "assets/chapter-quiz.js", "assets/ot-quote.js", "assets/single-verse-notes.js", "assets/cross-refs.js", "assets/genre-guides.js", "assets/epistle-occasions.js", "assets/argument-outlines.js", "assets/background-cards.js", "assets/bibliography.js", "assets/ancient-excerpts.js", "assets/genealogies.js", "assets/evangelist-itineraries.js", "assets/evangelist-uniques.js", "assets/paul-chronology.js", "assets/allusions.js", "assets/textual-variants.js", "assets/contested-passages.js", "assets/difficult-passages.js", "assets/reading-scaffold.js", "assets/verse-notes-gospels.js", "assets/verse-notes-paul.js", "assets/characters.js", "assets/teachings.js", "assets/places.js", "assets/lexicon.js", "assets/greek-occurrences.js", "assets/views-terms.js", "assets/views-context.js", "assets/views-read.js", "assets/views-notes.js", "assets/parallel-context.js", "assets/views-parallels.js", "assets/character-arcs.js", "assets/views-characters.js", "assets/views-teachings.js", "assets/views-places.js", "assets/doctrines.js", "assets/glossary-terms.js", "assets/views-doctrines.js", "assets/ot-quotes.js", "assets/quote-tiers.js", "assets/views-quotes.js", "assets/journal-templates.js", "assets/views-memorize.js", "assets/foundations.js", "assets/lectionary.js", "assets/views-plans.js", "assets/chapter-summaries.js", "assets/goto-resolve.js", "assets/question-paths.js", "assets/views-search.js", "assets/citation.js", "assets/views-missing.js", "assets/rev-symbols.js", "assets/views-symbols.js", "assets/views-difficult.js", "assets/acts-speeches.js", "assets/views-speeches.js", "assets/places-map.js", "assets/views-map.js", "assets/theme-trails.js", "assets/views-trails.js", "assets/views-bookmarks.js", "assets/search-index.js"]; var lazyFailedToasted = false; var lazySeen = {}; var lazyPending = {}; var lazyIdleIdx = 0, lazyPumpOn = false;
function lazyLoadFailed() { if (lazyFailedToasted) return; lazyFailedToasted = true; if (NTApp.toast) NTApp.toast("Some optional features failed to load — reload to retry"); }
function lazyDrain(src, ok) { var q = lazyPending[src]; delete lazyPending[src]; q.forEach(function (cb) { cb(ok); }); }
function lazyStart(src, attempt) { lazySeen[src] = true; var e = document.createElement("script"); e.async = false; e.src = src; e.onload = function () { lazyDrain(src, true); }; e.onerror = function () { if (attempt < 1) { lazySeen[src] = false; setTimeout(function () { lazyStart(src, attempt + 1); }, 1000); } else { delete lazySeen[src]; lazyDrain(src, false); lazyLoadFailed(); } }; if (document.body) document.body.appendChild(e); }
function loadLazyScript(src, attempt, onReady) { onReady = onReady || function () { /* idle loader needs no callback */ }; if (lazyPending[src]) { lazyPending[src].push(onReady); return; } if (lazySeen[src]) { onReady(false); return; } lazyPending[src] = [onReady]; lazyStart(src, attempt); }
function loadLazyScripts() { var vs = NTApp.VIEW_SCRIPTS || {}, seen = {}, todo = []; Object.keys(vs).forEach(function (k) { (vs[k] || []).forEach(function (s) { seen[s] = true; }); }); LAZY_SCRIPTS.forEach(function (s) { if (!seen[s] && todo.indexOf(s) < 0) todo.push(s); }); if (lazyPumpOn) return; lazyPumpOn = true; (function pump() { var end = Math.min(lazyIdleIdx + 4, todo.length); while (lazyIdleIdx < end) { loadLazyScript(todo[lazyIdleIdx], 0); lazyIdleIdx++; } if (lazyIdleIdx < todo.length) { if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(pump, { timeout: 1000 }); else setTimeout(pump, 50); } else lazyPumpOn = false; })(); } /* US-154: idle preloads only genuinely-lazy non-view scripts; every VIEW_SCRIPTS union script waits for its view to open via ensureViewLoaded/loadLazyScript (on-demand path and its executed-and-drained race shortcut unchanged). */ NTApp.loadLazyScripts = loadLazyScripts;
function wireLazyScripts() { if (NTApp._lazyWired) return; NTApp._lazyWired = true; var run = loadLazyScripts; if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(run, { timeout: 3000 }); else (window.setTimeout || setTimeout)(run, 3000); } NTApp.wireLazyScripts = wireLazyScripts;
function ensureVerseNotesFor(book) { var src = VERSE_NOTE_FILE[book]; if (!src) return; loadLazyScript(src, 0, function (loaded) { if (!loaded || NTApp.state.view !== "read" || NTApp.state.book !== book || !NTApp.renderRead) return; var ae = document.activeElement; var cap = ae.id || ae.getAttribute("data-v") + "|" + ae.getAttribute("data-ch"); var y = window.scrollY || 0; NTApp.renderRead(); try { window.scrollTo(0, y); } catch (e) { /* scroll restore is best-effort */ } var p = cap.split("|"); var t = document.getElementById(cap) || (document.querySelector && document.querySelector("[data-v=\"" + p[0] + "\"]" + "[data-ch=\"" + p[1] + "\"]")); if (t) t.focus(); }); } var VERSE_NOTE_FILE = { ACT: "assets/verse-notes-acts.js", REV: "assets/verse-notes-revelation.js", HEB: "assets/verse-notes-hebrews.js", JAS: "assets/verse-notes-hebrews.js", "1PE": "assets/verse-notes-hebrews.js", "2PE": "assets/verse-notes-hebrews.js", "1JN": "assets/verse-notes-hebrews.js", "2JN": "assets/verse-notes-hebrews.js", "3JN": "assets/verse-notes-hebrews.js", JUD: "assets/verse-notes-hebrews.js", "2CO": "assets/verse-notes-paul2.js", EPH: "assets/verse-notes-paul2.js", PHP: "assets/verse-notes-paul2.js", COL: "assets/verse-notes-paul2.js", "1TH": "assets/verse-notes-paul2.js", "2TH": "assets/verse-notes-paul2.js", "1TI": "assets/verse-notes-paul2.js", "2TI": "assets/verse-notes-paul2.js", TIT: "assets/verse-notes-paul2.js", PHM: "assets/verse-notes-paul2.js" }; NTApp.ensureVerseNotesFor = ensureVerseNotesFor;
/* US-154: per-tab view scripts, loaded on first visit via loadLazyScript. Files not listed here stay upfront in index.html (core: util/meta/nt-data-index/state/icons/illustrations/i18n/art-toggle/comfort/verse-card/switch-nav/lite-mode/care/minors/remainder-101-102/highlights/bookmarks/focus-mode/reading-ruler/verse-range/verse-actions/discussion/app). LCP slice 3: packet/thumb-sheet/prayer-tracker moved lazy view-bound into read (+packet/prayer in missing; data-packet-open buttons live in Read navRow + Missing, thumb button is read-only, prayer prompts read+missing, all callers guarded) so ensureViewLoaded awaits them before first render (diagnostics pattern); presenter.js (global header button, self-wires on execute, zero external callers) and shortcuts.js (wired in wireBootExtras via loadLazyScript callback) are LAZY_SCRIPTS-only: the idle pump loads them (front of LAZY_SCRIPTS); the three view-bound files are idle-excluded via the VIEW_SCRIPTS union. Wave 48 QA: diagnostics.js is in VIEW_SCRIPTS.missing (and kept in LAZY_SCRIPTS for budget accounting) so ensureViewLoaded awaits it before the first Missing render; the idle pump already excludes the VIEW_SCRIPTS union, so on cold boot it would otherwise race unloaded while renderMissing guards/skips its panel. Order within a view matters: data files first, the views-*.js renderer last (views-read before views-notes so its renderRead wrap applies). */
NTApp.VIEW_SCRIPTS = {
  overview: ["assets/hymns.js", "assets/views-timeline.js", "assets/views-overview.js"],
  read: ["assets/packet.js", "assets/thumb-sheet.js", "assets/prayer-tracker.js", "assets/translations-compare.js", "assets/chapter-quiz.js", "assets/ot-quote.js", "assets/single-verse-notes.js", "assets/cross-refs.js", "assets/genre-guides.js", "assets/epistle-occasions.js", "assets/argument-outlines.js", "assets/background-cards.js", "assets/bibliography.js", "assets/ancient-excerpts.js", "assets/genealogies.js", "assets/evangelist-itineraries.js", "assets/evangelist-uniques.js", "assets/paul-chronology.js", "assets/allusions.js", "assets/textual-variants.js", "assets/contested-passages.js", "assets/difficult-passages.js", "assets/reading-scaffold.js", "assets/verse-notes-gospels.js", "assets/verse-notes-paul.js", "assets/characters.js", "assets/teachings.js", "assets/places.js", "assets/lexicon.js", "assets/greek-occurrences.js", "assets/views-terms.js", "assets/views-context.js", "assets/views-read.js", "assets/views-notes.js"],
  parallels: ["assets/parallel-context.js", "assets/cross-refs.js", "assets/views-parallels.js"],
  characters: ["assets/characters.js", "assets/character-arcs.js", "assets/views-characters.js"],
  teachings: ["assets/teachings.js", "assets/views-teachings.js"],
  places: ["assets/places.js", "assets/views-places.js"],
  doctrines: ["assets/doctrines.js", "assets/glossary-terms.js", "assets/views-doctrines.js"],
  quotes: ["assets/ot-quotes.js", "assets/quote-tiers.js", "assets/views-quotes.js"],
  memorize: ["assets/characters.js", "assets/teachings.js", "assets/journal-templates.js", "assets/views-memorize.js"],
  plans: ["assets/ot-quotes.js", "assets/foundations.js", "assets/lectionary.js", "assets/views-plans.js"],
  search: ["assets/chapter-summaries.js", "assets/ot-quotes.js", "assets/ot-quote.js", "assets/goto-resolve.js", "assets/question-paths.js", "assets/views-search.js", "assets/search-index.js"],
  missing: ["assets/citation.js", "assets/diagnostics.js", "assets/packet.js", "assets/prayer-tracker.js", "assets/views-missing.js"], /* packet+prayer awaited here too: packet-open button + wirePrayersLazy mount live in this view (LCP slice 3) */ /* diagnostics.js awaited so privacy/diagnostics panel exists on first Missing render (see US-154 note above); stays in LAZY_SCRIPTS for budget accounting. */
  symbols: ["assets/rev-symbols.js", "assets/views-symbols.js"],
  difficult: ["assets/difficult-passages.js", "assets/views-difficult.js"],
  speeches: ["assets/acts-speeches.js", "assets/views-speeches.js"],
  map: ["assets/places.js", "assets/places-map.js", "assets/evangelist-itineraries.js", "assets/paul-chronology.js", "assets/views-map.js"],
  trails: ["assets/theme-trails.js", "assets/views-trails.js"],
  bookmarks: ["assets/views-bookmarks.js"]
};
var viewLoadCache = {};
function viewScriptSrcs(v) { var s = NTApp.VIEW_SCRIPTS[v]; return Array.isArray(s) ? s : []; }
function scriptTagPresent(src) { if (typeof document === "undefined" || !document.querySelectorAll) return false;
  var nodes = document.querySelectorAll("script[src]"), suffix = "/" + src;
  for (var i = 0; i < nodes.length; i++) { var a = nodes[i].getAttribute("src") || ""; if (a === src || a.slice(-suffix.length) === suffix) return true; }; return false;
}; var viewFailedScripts = {};
function loadOneViewScript(src) { if (!viewFailedScripts[src] && scriptTagPresent(src) && !lazyPending[src] && (lazySeen[src] || LAZY_SCRIPTS.indexOf(src) < 0)) return Promise.resolve(true); /* idle loader may append the tag before it executes: shortcut only when executed (seen+drained) or never lazy (upfront); in-flight tags fall through and queue on lazyPending until they run */ return new Promise(function (res) {
    loadLazyScript(src, 0, function (ok) { var loaded = !!(ok || lazySeen[src]); if (loaded) delete viewFailedScripts[src]; else viewFailedScripts[src] = true;
      res(loaded); }); }); }
function loadViewScriptList(srcs, i) { /* US-158: append all view scripts at once so fetches run in parallel; lazyStart sets async=false, so execution order still follows append order. */
  return Promise.all(srcs.map(loadOneViewScript)).then(function (oks) { return oks.every(function (o) { return o; }); }); }
/* US-154: loads (once, in order) the scripts for a view; resolves true when ready, false only on load failure (cache cleared so a retry can run). Unknown views and views whose scripts are already upfront resolve true immediately. Idempotent: concurrent and repeat calls return the same promise. Optional onReady callback receives the same boolean. */
function ensureViewLoaded(view, onReady) { if (!viewScriptSrcs(view).length) { if (typeof onReady === "function") onReady(true); return Promise.resolve(true); }
  var eagerSrcs = viewScriptSrcs(view).filter(function (s) { return s !== "assets/search-index.js"; }); /* search-index.js stays in VIEW_SCRIPTS.search (idle-exclusion) but loads only on first search via views-search, never on Search-tab open. */
  if (!viewLoadCache[view]) { var p = loadViewScriptList(eagerSrcs, 0).then(function (ok) { if (!ok) delete viewLoadCache[view]; return ok; });
    viewLoadCache[view] = p; }; if (typeof onReady === "function") viewLoadCache[view].then(function (ok) { onReady(ok); }); return viewLoadCache[view]; }
NTApp.ensureViewLoaded = ensureViewLoaded;
function assignmentStartState(fromHash) { var assign = parseAssignmentHash(window.location.hash || ""), ok = !!(assign && !assign.invalid); if (ok) { pendingAssignment = assign; NTApp._pendingAssignment = assign; NTApp.state.book = assign.book; NTApp.state.ch = assign.ch; } if (!fromHash && !ok && NTApp.S.last && NTApp.bookById(NTApp.S.last.book)) { NTApp.state.book = NTApp.S.last.book; NTApp.state.ch = NTApp.S.last.ch || 1; } return assign; }
function startViewFor(fromHash, assign) { var ok = !!(assign && !assign.invalid), v = (fromHash || ok) ? "read" : (viewFromHash() || bundleBootView() || "overview"), q = null; try { q = new URLSearchParams(window.location.search).get("q"); } catch (e) { q = null; } if (q) { NTApp.state.searchQ = q; v = "search"; } return v; }
function assignmentAfterStart(fromHash, assign, startView) { focusHashVerse(fromHash || (assign && !assign.invalid ? assign : null)); if (assign && assign.invalid && startView === "overview" && NTApp.toast) NTApp.toast("Invalid assignment code"); else if (assign && startView === "read" && NTApp.toast) NTApp.toast("Assignment: " + assignmentRef(assign)); } /* US-219 bundle boot: ui.startPlan (legacy/preset/custom id) lands on Plans, else a valid ui.startView; unknown values ignored. Explicit hash/search/assignment still win. */
function bundlePresetKey(id) { if (id.indexOf("preset-") !== 0) return null; var pid = id.slice(7), presets = typeof NTApp.planPresets === "function" ? NTApp.planPresets() : null; if (presets) return presets.some(function (p) { return p && p.id === pid; }) ? id : null; return /^[a-z0-9]+$/.test(pid) ? id : null; }
function bundlePlanKey(id) { if (typeof id !== "string" || !id) return null; if (/^plan(7|30|90)$/.test(id) || id.indexOf("preset-") === 0) return /^plan(7|30|90)$/.test(id) ? id : bundlePresetKey(id); var cid = id.indexOf("custom-") === 0 ? id.slice(7) : id, plans = (NTApp.S && NTApp.S.customPlans) || []; return plans.some(function (p) { return p && p.id === cid; }) ? "custom-" + cid : null; }
function bundleBootView() { var ui = (NTApp.S && NTApp.S.ui) || {}; if (bundlePlanKey(ui.startPlan)) return "plans"; return Object.prototype.hasOwnProperty.call(VIEW_RENDERERS, ui.startView) ? ui.startView : null; } NTApp.bundleBootView = bundleBootView;
function focusBundlePlan() { var ui = (NTApp.S && NTApp.S.ui) || {}, key = bundlePlanKey(ui.startPlan); if (!key || (NTApp.state || {}).view !== "plans" || typeof document === "undefined" || !document.querySelector) return false; var el = document.querySelector("[data-pkey='" + key + "'], [data-plan^='" + key + "-']"); if (!el) return false; if (el.scrollIntoView) el.scrollIntoView(); if (el.focus) el.focus({ preventScroll: true }); return true; } NTApp.focusBundlePlan = focusBundlePlan;
NTApp.consumeBundleStart = function () { var v = bundleBootView(); if (!v || typeof NTApp.switchView !== "function") return null; var bundlePr = NTApp.switchView(v, { focusPanel: false }); if (v === "plans") { if (bundlePr && typeof bundlePr.then === "function") bundlePr.then(function () { focusBundlePlan(); }); else focusBundlePlan(); } var ui = (NTApp.S && NTApp.S.ui) || null; if (ui) { delete ui.startView; delete ui.startPlan; if (typeof NTApp.persist === "function") NTApp.persist(); } return v; };
function prerenderRoute() {
  var art = document.querySelector ? document.querySelector("article.prerender") : null;
  if (!art) return null;
  art.hidden = true;
  var parts = window.location.pathname.split("/").filter(Boolean); if (parts.length < 2) return null;
  var ch = +parts[parts.length - 1], id = bookIdFromSlug(parts[parts.length - 2]);
  if (!id || !ch || ch < 1 || ch > NTApp.chapterCount(id)) return null;
  return { book: id, ch: ch };
}
/* US-137 clean-URL redirect: in prerender-clean context only (pathname already /<book>/<ch>/ or /<book>/, or an article.prerender page), replaceState to /<book>/<ch>/ plus #<slug>-<ch>-<v> matching prerender verse ids. App-root hash context returns null here, so legacy hash URLs stay as-is and cannot loop (replaceState also fires no hashchange). */
function cleanChapterBase() {
  var path = window.location.pathname || "", segs = path.split("/").filter(Boolean);
  var last = segs[segs.length - 1], prev = segs[segs.length - 2];
  if (last === "index.html") { segs.pop(); last = segs[segs.length - 1]; prev = segs[segs.length - 2]; }
  if (segs.length >= 2 && /^\d+$/.test(last) && bookIdFromSlug(prev)) return ("/" + segs.slice(0, -2).join("/") + "/").replace(/\/+/g, "/");
  if (segs.length >= 1 && bookIdFromSlug(last)) return ("/" + segs.slice(0, -1).join("/") + "/").replace(/\/+/g, "/");
  var art = false; try { art = !!document.querySelector("article.prerender"); } catch (e) { art = false; }
  if (!art) return null;
  return path.slice(0, path.lastIndexOf("/") + 1);
}
function redirectCleanChapter(p) {
  if (!hashTargetOk(p) || !NTApp.bookById(p.book)) return false;
  var base = cleanChapterBase(), book = NTApp.bookById(p.book);
  var slug = String(book.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (!base || !slug) return false;
  var target = base + slug + "/" + p.ch + "/";
  if (p.v) target += "#" + slug + "-" + p.ch + "-" + p.v;
  if (target === (window.location.pathname || "") + (window.location.hash || "")) return false;
  try { window.history.replaceState(null, "", target); } catch (e) { return false; }
  return true;
}
NTApp.redirectCleanChapter = redirectCleanChapter; NTApp.cleanChapterBase = cleanChapterBase;
function init() { if (!NTApp.NT || !NTApp.NT.MAT) { document.getElementById("view-overview").innerHTML =
      "<p style='color:var(--accent)'>The embedded Bible text did not load. Check that the assets folder sits next to index.html.</p>"; return; }; decorateTabs();
  var fromHash = parseHash(), assign = assignmentStartState(fromHash);
  var preRoute = prerenderRoute(); if (preRoute && !fromHash && !assign) { NTApp.state.book = preRoute.book; NTApp.state.ch = preRoute.ch; fromHash = preRoute; }
  applyUiPrefs(); wireHeader(); wireSystemTheme(); wireKeys(); wireBootExtras(); wireHash(); wireAssignmentCompletion(); wireInstallAfterFirstChapter(); wireSrNavigation(); wireSaveWarnPersistence();
  var startView = startViewFor(fromHash, assign); var startPr = NTApp.switchView(startView, { focusPanel: false });
  if (startPr && typeof startPr.then === "function") startPr.then(function () { NTApp.focusBundlePlan(); assignmentAfterStart(fromHash, assign, startView); });
  else { NTApp.focusBundlePlan(); assignmentAfterStart(fromHash, assign, startView); }
  NTApp.updateBadges(); wireServiceWorker(); if (startView === "read") redirectCleanChapter(fromHash || assign); }
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
