"use strict";
/* Parallel passages pilot (US-029): the same episode side by side, in live verse text.
   Scope (pilot): 7 classic episodes — Beatitudes, Lord's Prayer, Feeding of the 5,000,
   Transfiguration, Gethsemane, Resurrection morning, Great Commission variants.
   Each episode lists columns (book + "chapter:verse-verse" range); text is read live via
   NTApp.verseText, missing verses (BSB gaps) are skipped. Notes are original wording.
   Parent owns index/SW/tab/CSS wiring; this file only renders via NTApp.renderParallels(el). */
window.NTApp = window.NTApp || {};
NTApp.PARALLEL_EPISODES = [
  {
    t: "Beatitudes — Sermon on the Mount / Sermon on the Plain",
    cols: [
      { book: "MAT", range: "5:3-12", label: "Matthew" },
      { book: "LUK", range: "6:20-23", label: "Luke" }
    ],
    n: "Shared: Jesus opens teaching by blessing the lowly and promising reversal. Distinct: Matthew blesses attitudes (poor in spirit, meek, pure in heart) across nine sayings; Luke addresses disciples directly, keeps four blessings, then adds four woes warning the rich, full, laughing and praised."
  },
  {
    t: "Lord's Prayer",
    cols: [
      { book: "MAT", range: "6:9-13", label: "Matthew" },
      { book: "LUK", range: "11:2-4", label: "Luke" }
    ],
    n: "Shared: both begin with God addressed as Father, hallowed name and coming kingdom, daily bread, forgiveness, and rescue from trial. Distinct: Matthew gives the fuller form inside teaching on prayer; Luke gives a shorter answer to 'teach us to pray', then illustrates persistent prayer with the friend at midnight."
  },
  {
    t: "Feeding of the Five Thousand",
    cols: [
      { book: "MAT", range: "14:13-21", label: "Matthew" },
      { book: "MRK", range: "6:30-44", label: "Mark" },
      { book: "LUK", range: "9:10-17", label: "Luke" },
      { book: "JHN", range: "6:1-14", label: "John" }
    ],
    n: "Shared: withdrawal to a deserted place, crowds fed from five loaves and two fish, twelve baskets left over. Distinct: Matthew links the scene to John's death and calls Jesus the healer-teacher who has compassion; Mark stresses tired disciples and 'you give them something to eat'; Luke frames it through the apostles' report; John adds Philip's doubt, Andrew's boy, and Passover approaching, with no teaching or healing before the meal."
  },
  {
    t: "The Transfiguration",
    cols: [
      { book: "MAT", range: "17:1-8", label: "Matthew" },
      { book: "MRK", range: "9:2-8", label: "Mark" },
      { book: "LUK", range: "9:28-36", label: "Luke" }
    ],
    n: "Shared: six (Luke: about eight) days later, Jesus takes Peter, James and John up a high mountain; clothes blaze, Moses and Elijah appear, a voice names Jesus as beloved Son, disciples fall down. Distinct: Matthew ends with Jesus touching them ('do not be afraid'); Luke alone says Moses and Elijah spoke of Jesus' departure (exodus) at Jerusalem, and that the disciples were heavy with sleep; Mark alone explains 'whitened' with a laundry comparison for Roman readers."
  },
  {
    t: "Gethsemane",
    cols: [
      { book: "MAT", range: "26:36-46", label: "Matthew" },
      { book: "MRK", range: "14:32-42", label: "Mark" },
      { book: "LUK", range: "22:39-46", label: "Luke" }
    ],
    n: "Shared: Jesus withdraws to pray that the cup pass, returns three times to sleeping disciples, and resolves to meet the betrayer. Distinct: Matthew records the prayer language closest to the Lord's Prayer ('your will'); Mark is the rawest — 'sorrowful to the point of death', amazement, an hour of watching; Luke compresses to one visit, adds an angel strengthening Jesus and sweat like drops of blood, then rebukes prayerlessness mildly."
  },
  {
    t: "Resurrection morning — the women at the tomb",
    cols: [
      { book: "MAT", range: "28:1-10", label: "Matthew" },
      { book: "MRK", range: "16:1-8", label: "Mark" },
      { book: "LUK", range: "24:1-12", label: "Luke" },
      { book: "JHN", range: "20:1-18", label: "John" }
    ],
    n: "Shared: women come to the tomb at dawn on the first day, find it empty, hear it is not a place of death, and run to tell the disciples. Distinct: Matthew adds an earthquake, an angel rolling the stone, and the women gripping Jesus' feet; Mark ends his earliest text with trembling silence and no appearance recorded; Luke names three women and Peter's investigating run; John keeps only Mary Magdalene, who meets the risen Jesus and is sent to 'my brothers'."
  },
  {
    t: "Great Commission variants",
    cols: [
      { book: "MAT", range: "28:16-20", label: "Matthew" },
      { book: "MRK", range: "16:14-20", label: "Mark" },
      { book: "LUK", range: "24:44-49", label: "Luke" },
      { book: "JHN", range: "20:21-23", label: "John" }
    ],
    n: "Shared: the risen Jesus commissions his people to carry the message outward, with his presence or Spirit behind it. Distinct: Matthew sends them to all nations, baptizing and teaching, ending 'I am with you always'; Mark (in its longer ending) sends them into all the world with signs following and a rebuke for unbelief; Luke anchors the mission in Scripture fulfilled — repentance and forgiveness preached to all nations — and tells them to wait for power from on high; John sends them as the Father sent Jesus, breathing the Holy Spirit and entrusting forgiveness of sins."
  }
];
function parallelParseRange(range) {
  var m = String(range || "").match(/^(\d+):(\d+)(?:-(\d+)?(?::(\d+))?)?$/);
  if (!m) return null;
  var out = { sc: +m[1], sv: +m[2], ec: +m[1], ev: +m[2] };
  if (m[3]) {
    if (m[4]) { out.ec = +m[3]; out.ev = +m[4]; }
    else out.ev = +m[3];
  }
  return out;
}
function parallelLastVerse(bookId, ch) {
  var vs = NTApp.verses(bookId, ch);
  var nums = Object.keys(vs).map(Number);
  return nums.length ? Math.max.apply(null, nums) : 0;
}
function parallelColVerses(col) {
  var r = parallelParseRange(col.range);
  if (!r) return [];
  var out = [];
  for (var ch = r.sc; ch <= r.ec; ch++) {
    var v0 = ch === r.sc ? r.sv : 1;
    var v1 = ch === r.ec ? r.ev : parallelLastVerse(col.book, ch);
    for (var v = v0; v <= v1; v++) {
      var txt = NTApp.verseText(col.book, ch, v);
      if (txt) out.push({ ch: ch, v: v, txt: txt });
    }
  }
  return out;
}
function parallelBookName(col) {
  var b = NTApp.bookById ? NTApp.bookById(col.book) : null;
  return (b && b.name) || col.label || col.book;
}
function parallelColHtml(col) {
  var r = parallelParseRange(col.range);
  var start = r ? r.sc + "|" + r.sv : "";
  var ref = parallelBookName(col) + " " + col.range;
  var chip = "<button type='button' class='chip' data-open='" + col.book + "|" + start + "'>" +
    NTApp.esc(ref) + "</button>";
  var verses = parallelColVerses(col).map(function (x) {
    var rv = x.ch === r.sc ? "" : x.ch + ":" + x.v;
    return "<span class='v' data-v='" + x.v + "'><sup class='vnum'>" + (rv || x.v) + "</sup> " + NTApp.esc(x.txt) + "</span>";
  }).join(" ");
  if (!verses) verses = "<span class='muted'>No text for this range in the bundled edition.</span>";
  var extras = [];
  if (typeof NTApp.parallelsExtraFor === "function" && r) { var seenX = {}; parallelColVerses(col).forEach(function (x) { NTApp.parallelsExtraFor(col.book, x.ch, x.v).forEach(function (e2) { var k2 = e2.book + "|" + e2.ch + "|" + e2.v; if (!seenX[k2]) { seenX[k2] = 1; extras.push(e2); } }); }); }
  var exHtml = extras.length ? "<p class='muted'>Also parallel: " + extras.map(function (x) { return "<button type='button' class='chip' data-open='" + x.book + "|" + x.ch + "|" + x.v + "'>" + NTApp.esc(x.r) + "</button>"; }).join(" ") + "</p>" : "";
  return "<section class='parallels-col card'><h3>" + NTApp.esc(col.label || parallelBookName(col)) + "</h3>" +
    "<p>" + chip + "</p><p class='parallels-text'>" + verses + "</p>" + exHtml + "</section>";
}
function parallelEpisodeHtml(ep) {
  var cols = ep.cols.map(parallelColHtml).join("");
  return "<h3 tabindex='-1'>" + NTApp.esc(ep.t) + "</h3>" +
    "<div class='parallels-grid'>" + cols + "</div>" +
    "<div class='card parallels-note'><h4>Shared &amp; distinct</h4><p>" + NTApp.esc(ep.n) + "</p></div>";
}
function parallelSelectorHtml(sel) {
  return NTApp.PARALLEL_EPISODES.map(function (ep, i) {
    return "<button type='button' class='chip parallels-ep-btn' data-parallel-ep='" + i + "'" +
      " aria-pressed='" + (i === sel ? "true" : "false") + "'>" + NTApp.esc(ep.t) + "</button>";
  }).join(" ");
}
function parallelIndex() {
  var i = NTApp.state ? +NTApp.state.parallelEp : 0;
  if (!Number.isInteger(i) || i < 0 || i >= NTApp.PARALLEL_EPISODES.length) return 0;
  return i;
}
function parallelDraw(el) {
  var sel = parallelIndex();
  var ep = NTApp.PARALLEL_EPISODES[sel];
  var spot = (typeof NTApp.parallelsSpotArt === "function") ? NTApp.parallelsSpotArt("parallels") : "";
  el.innerHTML = "<h2 tabindex='-1'>Parallel passages — same episode, side by side</h2>" +
    "<p class='muted'>Pilot (US-029): seven classic episodes in live text. Pick an episode, read the accounts side by side, " +
    "then use the card below each set — what is shared, and what each writer alone emphasizes. Tap a reference to open it in the Reader.</p>" +
    spot +
    "<p id='parallelSelector'>" + parallelSelectorHtml(sel) + "</p>" +
    "<div id='parallelBody'>" + parallelEpisodeHtml(ep) + "</div>" +
    "<p class='muted'>Text: Berean Standard Bible, as bundled. Where a verse is absent from this edition it is skipped, not invented.</p>";
  NTApp.wireOpenChips(el);
  var btn = el.querySelector("[data-parallel-ep='" + sel + "']");
  if (btn && el._parallelFocus) btn.focus();
  el._parallelFocus = false;
}
NTApp.renderParallels = function (el) {
  el = el || document.getElementById("view-parallels");
  if (!el) return;
  parallelDraw(el);
  if (el._parallelListener) return;
  el._parallelListener = true;
  el.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-parallel-ep]") : null;
    if (!btn || btn.dataset.parallelWired) return;
    if (!NTApp.state) NTApp.state = {};
    NTApp.state.parallelEp = +btn.dataset.parallelEp;
    el._parallelFocus = true;
    parallelDraw(el);
  });
};
