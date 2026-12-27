"use strict";
/* Teachings of Jesus tab: sortable table. Columns each have a (?) button explaining them. Sorting/filtering re-renders only tbody.
   When NTApp.parableArt(title) is present and returns an <img> (currently "Good Samaritan"), the title cell shows it in a <figure> with a visible concept-illustration caption; otherwise rows are unchanged. */
window.NTApp = window.NTApp || {};
var TEACH_COLS = [
  { key: "title", label: "Teaching", help: "Teaching (?): the name Jesus' saying or parable is commonly known by. One row per teaching unit, so the Sermon on the Mount is broken into its distinct sayings instead of one giant row." },
  { key: "passage", label: "Where", help: "Where (?): Bible reference(s) in this translation (BSB). Tap a passage chip to open that chapter in the reader. Ranges show the full teaching unit." },
  { key: "gist", label: "In a sentence", help: "In a sentence (?): a one-line summary in plain words of what Jesus is teaching here. Read the passage itself for the full wording." },
  { key: "type", label: "Type", help: "Type (?): Command = something to do; Parable = story with a point; Sermon = extended teaching block; Promise = assurance for believers; Prayer = Jesus praying or teaching prayer; Claim = statement about who Jesus is; Warning = danger to avoid; Blessing = pronouncement of flourishing." },
  { key: "r", label: "Importance /10", help: "Importance (?): this app's 1-10 rating of how central the teaching is to Christian faith and life. 10 = foundational (e.g. greatest commandment, John 3:16 territory, resurrection commission). Lower can still be true and useful, just more specific. Sort by this column to study the highest-weight teachings first." },
  { key: "ctx", label: "Context", help: "Context (?): who was listening and where Jesus was (crowd, disciples, temple debate, upper room). Context changes how a saying applies, so it is kept visible rather than stripped." }
];
function teachSortState() {
  if (!NTApp.state.teachSort) NTApp.state.teachSort = { key: "r", dir: -1 };
  return NTApp.state.teachSort;
}
function teachValue(t, key) {
  if (key === "title") return t[0];
  if (key === "passage") return t[1];
  if (key === "type") return t[4];
  if (key === "r") return t[3];
  if (key === "ctx") return t[5];
  return t[2];
}
function sortedTeachings() {
  var s = teachSortState();
  var q = (NTApp.state.teachQ || "").toLowerCase();
  var list = NTApp.TEACHINGS.filter(function (t) {
    if (!q) return true;
    return (t[0] + " " + t[1] + " " + t[2] + " " + t[4] + " " + t[5]).toLowerCase().indexOf(q) >= 0;
  });
  return list.slice().sort(function (a, b) {
    var va = teachValue(a, s.key); var vb = teachValue(b, s.key);
    var cmp = typeof va === "number" ? va - vb : String(va).localeCompare(String(vb));
    return cmp * s.dir;
  });
}
function teachParableArt(t) {
  if (typeof NTApp.parableArt !== "function") return "";
  var art = NTApp.parableArt(t[0]) || "";
  if (art.indexOf("<"+"img") < 0) return "";
  return "<figure class='parable-art'>" + art +
    "<figcaption>Concept illustration — not a photograph.</figcaption></figure>";
}
function teachRowHtml(t) {
  var pct = Math.round(t[3] * 10);
  return "<tr><td><b>" + NTApp.esc(t[0]) + "</b>" + teachParableArt(t) + "</td><td>" + NTApp.refChip(t[1]) + "</td><td>" + NTApp.esc(t[2]) +
    "</td><td>" + NTApp.esc(t[4]) + "</td>" +
    "<td><span class='ratebar' aria-hidden='true'><span style='width:" + pct + "%'></span></span> <b>" + t[3] + "/10</b></td>" +
    "<td>" + NTApp.esc(t[5]) + "</td></tr>";
}
function teachHeadHtml() {
  var s = teachSortState();
  return TEACH_COLS.map(function (c) {
    var arrow = s.key === c.key ? (s.dir === 1 ? " ↑" : " ↓") : "";
    var sortAttr = s.key === c.key ? (s.dir === 1 ? "ascending" : "descending") : "none";
    return "<th aria-sort='" + sortAttr + "'><button type='button' class='thbtn' data-sort='" + c.key + "'>" + NTApp.esc(c.label) + arrow + "</button> " +
      "<button type='button' class='helpbtn' data-help='" + c.key + "' aria-label='What does " + NTApp.esc(c.label) + " mean?'>?</button></th>";
  }).join("");
}
function teachCountText() {
  var n = sortedTeachings().length;
  return NTApp.state.teachQ ? "Showing " + n + " of " + NTApp.TEACHINGS.length + " teachings" : NTApp.TEACHINGS.length + " teachings";
}
function refreshTeachCount(el) {
  var count = el.querySelector("#teachCount");
  if (count) count.textContent = teachCountText();
}
NTApp.renderTeachings = function () {
  var el = document.getElementById("view-teachings");
  var rows = sortedTeachings();
  el.innerHTML = "<h2 tabindex='-1'>Teachings of Jesus, rated</h2>" +
    "<p><span id='teachCount'>" + NTApp.esc(teachCountText()) + "</span></p>" +
    "<p class='muted'>Teaching units: Sermon on the Mount sayings, parables, 'I am' claims, commands, promises, and warnings. " +
    "Tap any column title to sort, tap (?) to explain that column, tap a passage to open it. Default sort: importance, highest first.</p>" +
    "<p><input type='text' id='teachQ' style='width:min(460px,100%)' placeholder='Filter (e.g. parable, forgive, kingdom, John)...' value='" +
    NTApp.esc(NTApp.state.teachQ || "") + "' aria-label='Filter teachings'></p>" +
    "<div class='card scrollx'><table class='sortable wide'><thead><tr id='teachHead'>" + teachHeadHtml() + "</tr></thead>" +
    "<tbody id='teachBody'>" + rows.map(teachRowHtml).join("") + "</tbody></table></div>" +
    "<div class='card' id='teachHelpBox'><h3>Column help</h3><p id='teachHelp' class='muted'>Tap a (?) button next to any column title and its explanation appears here.</p></div>";
  wireTeachings(el);
};
function refreshTeachings(el) {
  var head = el.querySelector("#teachHead");
  var body = el.querySelector("#teachBody");
  if (head) head.innerHTML = teachHeadHtml();
  if (body) body.innerHTML = sortedTeachings().map(teachRowHtml).join("");
  refreshTeachCount(el);
  wireTeachHeaders(el);
  NTApp.wireOpenChips(el);
}
function wireTeachHeaders(el) {
  el.querySelectorAll("[data-sort]").forEach(function (b) {
    b.addEventListener("click", function () {
      var s = teachSortState();
      if (s.key === b.dataset.sort) s.dir = -s.dir;
      else { s.key = b.dataset.sort; s.dir = b.dataset.sort === "r" ? -1 : 1; }
      refreshTeachings(el);
    });
  });
  el.querySelectorAll("[data-help]").forEach(function (b) {
    b.addEventListener("click", function () {
      var col = TEACH_COLS.find(function (c) { return c.key === b.dataset.help; });
      var box = el.querySelector("#teachHelp");
      if (box && col) box.textContent = col.help;
      var wrap = el.querySelector("#teachHelpBox");
      if (wrap) wrap.scrollIntoView({ block: "nearest" });
    });
  });
}
function wireTeachings(el) {
  wireTeachHeaders(el);
  NTApp.wireOpenChips(el);
  var input = el.querySelector("#teachQ");
  if (input) input.addEventListener("input", function () {
    NTApp.state.teachQ = input.value;
    var body = el.querySelector("#teachBody");
    if (body) body.innerHTML = sortedTeachings().map(teachRowHtml).join("");
    refreshTeachCount(el);
    NTApp.wireOpenChips(el);
  });
}
