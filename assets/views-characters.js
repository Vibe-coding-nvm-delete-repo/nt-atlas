"use strict";
/* Characters tab: everyone significant in the NT story (plus foundational OT figures), ranked by importance 1-10.
   Tag filters (multi-select, must match every selected tag), sortable columns, live count. All updates touch only the table body. */
window.NTApp = window.NTApp || {};
var CHAR_TAG_ORDER = ["Godhead", "Apostle", "Author", "Prophet", "King & ruler", "Woman",
  "Follower of Jesus", "Missionary & coworker", "Early church", "Martyr", "Angel",
  "Antagonist", "Old Testament", "Gentile", "Family of Jesus"];
function charTier(r) {
  if (r >= 10) return "Foundational";
  if (r >= 8) return "Central";
  if (r >= 6) return "Major";
  if (r >= 4) return "Significant";
  return "Minor mention";
}
function charRankMap() {
  if (NTApp._charRank) return NTApp._charRank;
  var map = {};
  NTApp.CHARACTERS.map(function (c, i) { return { c: c, i: i }; })
    .sort(function (a, b) { return b.c.r - a.c.r || a.i - b.i; })
    .forEach(function (x, idx) { map[x.c.n] = idx + 1; });
  NTApp._charRank = map;
  return map;
}
function charSortState() {
  NTApp.state.charSort = NTApp.state.charSort || { key: "rank", dir: 1 };
  return NTApp.state.charSort;
}
function sortedCharacters() {
  var s = charSortState();
  var rank = charRankMap();
  var val = function (c) {
    if (s.key === "n") return c.n;
    if (s.key === "r") return c.r;
    return rank[c.n];
  };
  return NTApp.CHARACTERS.slice().sort(function (a, b) {
    var va = val(a);
    var vb = val(b);
    var cmp = typeof va === "string" ? va.localeCompare(vb) : va - vb;
    return cmp * s.dir;
  });
}
function charTagCounts() {
  if (NTApp._charTagCounts) return NTApp._charTagCounts;
  var counts = {};
  NTApp.CHARACTERS.forEach(function (c) { (c.t || []).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; }); });
  NTApp._charTagCounts = counts;
  return counts;
}
function charPasses(c, q, tags) {
  if (tags.length && !tags.every(function (t) { return (c.t || []).indexOf(t) >= 0; })) return false;
  if (q && (c.n + " " + c.w + " " + c.k + " " + (c.t || []).join(" ")).toLowerCase().indexOf(q) < 0) return false;
  return true;
}
function charFirstKey(n) {
  var k = String(n || "").split(/\s+/)[0].toLowerCase();
  if (k.slice(-3) === "(s)") k = k.slice(0, -3);
  return k.replace(/[^a-z]/g, "");
}
function charCap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function charNameGroups() {
  if (NTApp._charGroups) return NTApp._charGroups;
  var groups = {};
  NTApp.CHARACTERS.forEach(function (c) {
    if (String(c.n).indexOf("(s)") >= 0) return;
    var k = charFirstKey(c.n);
    groups[k] = groups[k] || [];
    groups[k].push(c);
  });
  Object.keys(groups).forEach(function (k) { if (groups[k].length < 2) delete groups[k]; });
  NTApp._charGroups = groups;
  return groups;
}
function charGroupOf(c) {
  return charNameGroups()[charFirstKey(c.n)] || null;
}
function charShortRole(w) {
  var s = String(w || "").split(";")[0].trim();
  if (s.length <= 72) return s;
  var cut = s.lastIndexOf(" ", 72);
  return (cut > 40 ? s.slice(0, cut) : s.slice(0, 72)) + "…";
}
function charOtherBtn(o) {
  return "<button type='button' class='chip' data-charopen='" + NTApp.esc(o.n) + "'" +
    " aria-label='Open " + NTApp.esc(o.n) + "'>" + NTApp.esc(o.n + " — " + charShortRole(o.w)) + "</button>";
}
function charConfuseHtml(c) {
  var g = charGroupOf(c);
  if (!g) return "";
  var btns = g.filter(function (o) { return o.n !== c.n; }).map(charOtherBtn).join(" ");
  return "<br><span class='muted'>Not to confuse with: </span>" + btns;
}
function charDetailHtml(c) {
  var tags = (c.t || []).map(function (t) { return "<span class='badge'>" + NTApp.esc(t) + "</span>"; }).join(" ");
  return "<tr><td colspan='6'><b>" + NTApp.esc(c.n) + "</b> <span class='badge'>" + c.r + "/10 · " +
    charTier(c.r) + "</span> " + tags + "<br>" + NTApp.esc(c.w) +
    "<br><span class='muted'>" + NTApp.esc(c.k) + "</span>" + charConfuseHtml(c) + (NTApp.arcHtml ? NTApp.arcHtml(c.n) : "") + "</td></tr>";
}
function charGroupBannerHtml(list) {
  var groups = charNameGroups();
  var parts = [];
  Object.keys(groups).forEach(function (k) {
    var present = groups[k].filter(function (c) { return list.indexOf(c) >= 0; });
    if (present.length > 1) {
      parts.push("<b>" + NTApp.esc(charCap(k)) + "</b> ×" + present.length + " — separate people: " + present.map(charOtherBtn).join(" "));
    }
  });
  if (!parts.length) return "";
  return "<b>Same-name people are listed separately.</b> " + parts.join(" ");
}
function characterRow(c) {
  var pct = Math.round(c.r * 10);
  var tags = (c.t || []).map(function (t) { return "<span class='badge'>" + NTApp.esc(t) + "</span>"; }).join(" ");
  var g = charGroupOf(c);
  var chip = g ? " <span class='badge'>" + g.length + " named " + NTApp.esc(charCap(charFirstKey(c.n))) + "</span>" : "";
  var nameBtn = "<button type='button' class='thbtn' data-charname='" + NTApp.esc(c.n) + "' aria-expanded='" +
    (NTApp.state.charOpen === c.n) + "' aria-label='Details for " + NTApp.esc(c.n) + "'>" + NTApp.esc(c.n) + "</button>";
  return "<tr><td>" + charRankMap()[c.n] + "</td><td>" + nameBtn + chip + charConfuseHtml(c) + "</td>" +
    "<td class='impnow'><span class='ratebar' aria-hidden='true'><span style='width:" + pct + "%'></span></span> <b>" + c.r + "/10</b> " +
    "<span class='badge'>" + charTier(c.r) + "</span></td>" +
    "<td>" + NTApp.esc(c.w) + "</td><td>" + NTApp.esc(c.k) + "</td><td>" + tags + "</td></tr>";
}
function charFilteredList() {
  var q = (NTApp.state.charQ || "").toLowerCase();
  var tags = NTApp.state.charTags || [];
  return sortedCharacters().filter(function (c) { return charPasses(c, q, tags); });
}
function charRowsHtml() {
  var list = charFilteredList();
  var html = list.map(function (c) {
    var row = characterRow(c);
    return NTApp.state.charOpen === c.n ? row + charDetailHtml(c) : row;
  }).join("");
  if (!list.length) html = "<tr><td colspan='6' class='muted'>No characters match those filters. Clear filters to see all 142.</td></tr>";
  return { html: html, shown: list.length, total: NTApp.CHARACTERS.length, list: list };
}
function charIsFiltered() {
  return !!(NTApp.state.charQ || (NTApp.state.charTags && NTApp.state.charTags.length));
}
function charCountText(shown, total) {
  return charIsFiltered() ? "Showing " + shown + " of " + total + " characters" : total + " characters";
}
function charHeadHtml() {
  var s = charSortState();
  function th(key, label, id) {
    var sorted = s.key === key;
    var arrow = sorted ? (s.dir === 1 ? " ↑" : " ↓") : "";
    var ariaSort = sorted ? (s.dir === 1 ? "ascending" : "descending") : "none";
    return "<th id='" + id + "' aria-sort='" + ariaSort + "'><button type='button' class='thbtn' data-charsort='" + key + "'>" +
      NTApp.esc(label) + "<span data-arrow='" + key + "'>" + arrow + "</span></button></th>";
  }
  return th("rank", "#", "thRank") + th("n", "Character", "thName") +
    th("r", "Importance (?)", "thImp") +
    "<th>Who they are</th><th>Unique / helpful info</th><th>Tags</th>";
}
function charTagChipsHtml() {
  var counts = charTagCounts();
  var selected = NTApp.state.charTags || [];
  return CHAR_TAG_ORDER.map(function (t) {
    var on = selected.indexOf(t) >= 0;
    return "<button type='button' class='chip' data-chartag='" + NTApp.esc(t) + "' aria-pressed='" + on + "'>" +
      NTApp.esc(t) + " <span class='muted'>" + counts[t] + "</span></button>";
  }).join(" ");
}
function refreshCharBody(el) {
  var built = charRowsHtml();
  var body = el.querySelector("#charBody");
  if (body) body.innerHTML = built.html;
  if (NTApp.wireOpenChips) NTApp.wireOpenChips(el);
  var count = el.querySelector("#charCount");
  if (count) count.textContent = charCountText(built.shown, built.total);
  var clear = el.querySelector("#charClear");
  if (clear) clear.hidden = !charIsFiltered();
  var banner = el.querySelector("#charGroups");
  if (banner) {
    var bannerHtml = charGroupBannerHtml(built.list);
    banner.innerHTML = bannerHtml;
    banner.hidden = !bannerHtml;
  }
}
function charClearFilters(el, input) {
  NTApp.state.charQ = "";
  NTApp.state.charTags = [];
  if (input) input.value = "";
  el.querySelectorAll("[data-chartag]").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
}
function charIsShown(name) {
  return charFilteredList().some(function (c) { return c.n === name; });
}
function charScrollTo(el, name) {
  el.querySelectorAll("[data-charname]").forEach(function (b) {
    if (b.dataset.charname === name && b.scrollIntoView) b.scrollIntoView({ block: "center" });
  });
}
function charFocusName(el, name) {
  el.querySelectorAll("[data-charname]").forEach(function (b) {
    if (b.dataset.charname === name && b.focus) b.focus();
  });
}
function charOpenChar(el, name, always) {
  if (!charIsShown(name)) charClearFilters(el, el.querySelector("#charQ"));
  NTApp.state.charOpen = always ? name : (NTApp.state.charOpen === name ? null : name);
  refreshCharBody(el);
  if (NTApp.state.charOpen) { charScrollTo(el, name); charFocusName(el, name); }
}
function charBodyClick(el, e) {
  var t = e.target.closest("[data-charopen],[data-charname]");
  if (!t) return;
  charOpenChar(el, t.dataset.charopen || t.dataset.charname, !!t.dataset.charopen);
}
function wireCharacters(el) {
  var input = el.querySelector("#charQ");
  input.addEventListener("input", function () {
    NTApp.state.charQ = input.value;
    refreshCharBody(el);
  });
  var tagWrap = el.querySelector("#charTags");
  tagWrap.addEventListener("click", function (e) {
    var chip = e.target.closest("[data-chartag]");
    if (!chip) return;
    var tag = chip.dataset.chartag;
    NTApp.state.charTags = NTApp.state.charTags || [];
    var i = NTApp.state.charTags.indexOf(tag);
    if (i >= 0) NTApp.state.charTags.splice(i, 1);
    else NTApp.state.charTags.push(tag);
    chip.setAttribute("aria-pressed", i >= 0 ? "false" : "true");
    refreshCharBody(el);
  });
  el.querySelector("#charClear").addEventListener("click", function () {
    charClearFilters(el, input);
    refreshCharBody(el);
  });
  var body = el.querySelector("#charBody");
  if (body) body.addEventListener("click", function (e) { charBodyClick(el, e); });
  var bannerEl = el.querySelector("#charGroups");
  if (bannerEl) bannerEl.addEventListener("click", function (e) { charBodyClick(el, e); });
  wireCharSortButtons(el);
}
function csHandleSort(el, b) {
  var s = charSortState();
  var key = b.dataset.charsort;
  if (s.key === key) s.dir = -s.dir;
  else { s.key = key; s.dir = key === "n" ? 1 : (key === "rank" ? 1 : -1); }
  var head = el.querySelector("#charHead");
  if (head) head.innerHTML = charHeadHtml();
  wireCharSortButtons(el);
  refreshCharBody(el);
}
function wireCharSortButtons(el) {
  el.querySelectorAll("[data-charsort]").forEach(function (b) {
    b.addEventListener("click", function () { csHandleSort(el, b); });
  });
}
NTApp.renderCharacters = function () {
  var el = document.getElementById("view-characters");
  NTApp.state.charTags = NTApp.state.charTags || [];
  var built = charRowsHtml();
  var bannerHtml = charGroupBannerHtml(built.list);
  el.innerHTML = "<h2 tabindex='-1'>Bible characters, ranked</h2>" +
    "<p><span id='charCount'>" + NTApp.esc(charCountText(built.shown, built.total)) + "</span></p>" +
    "<p id='charGroups'" + (bannerHtml ? "" : " hidden") + ">" + bannerHtml + "</p>" +
    "<p class='muted'>Rating = importance to the biblical story and theology (1-10), <b>not</b> goodness. Satan and Judas score by their role in the plot. " +
    "Scope: everyone significant named in the New Testament, plus foundational Old Testament figures the NT constantly references (Adam to Moses and the prophets).</p>" +
    "<p><input type='text' id='charQ' style='width:min(460px,100%)' placeholder='Filter by name or keyword (e.g. prophet, disciple, Herod)...' value='" +
    NTApp.esc(NTApp.state.charQ || "") + "' aria-label='Filter characters'></p>" +
    "<p class='row' id='charTags' role='group' aria-label='Filter by tag'>" + charTagChipsHtml() +
    " <button type='button' class='btn tonal' id='charClear' " + (charIsFiltered() ? "" : "hidden") + ">Clear filters</button></p>" +
    "<p class='muted'>Tap tags to filter (a character must match every selected tag). Tap a column title to sort. Shared names stay as separate rows — tap a name for details and use the Not to confuse with line to jump between people who share a name.</p>" +
    "<div class='card scrollx'><table class='wide'><thead><tr id='charHead'>" + charHeadHtml() + "</tr></thead>" +
    "<tbody id='charBody'>" + built.html + "</tbody></table></div>" +
    "<p class='muted'>Importance (?): 10 = the story collapses without them (Jesus, Father, Spirit). 8-9.5 = central authors/leaders. 6-7.5 = major actors. 4-5.5 = significant supporting figures. Below 4 = brief but memorable mentions.</p>";
  wireCharacters(el);
};
