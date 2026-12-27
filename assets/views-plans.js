"use strict";
/* Reading plans: 7-day sampler, 30-day (~9 chapters/day), 90-day (~3 chapters/day). Check-offs persist. */
window.NTApp = window.NTApp || {};
function allChapters() {
  var all = [];
  NTApp.BOOKS.forEach(function (b) {
    for (var c = 1; c <= NTApp.chapterCount(b.id); c++) all.push(b.id + "|" + c);
  });
  return all;
}
function planDays(n) {
  /* Distribute chapters evenly so every plan has exactly n non-empty days (7-day sampler spreads its 12 picks over 7 days). */
  var all = n === 7
    ? ["JHN|1", "MAT|5", "LUK|15", "MRK|16", "ACT|2", "ROM|8", "PHP|4", "HEB|11", "JAS|1", "1JN|4", "REV|21", "REV|22"]
    : allChapters();
  var days = [];
  for (var d = 0; d < n; d++) {
    var a = Math.floor(d * all.length / n);
    var b = Math.floor((d + 1) * all.length / n);
    days.push(all.slice(a, b));
  }
  return days;
}
function dayLabel(day) {
  return day.map(function (x) {
    var p = x.split("|");
    return NTApp.bookById(p[0]).name + " " + p[1];
  }).join(", ");
}
function dayReadNote(day) {
  var n = day.filter(function (x) {
    var p = x.split("|");
    return NTApp.isRead(p[0], +p[1]);
  }).length;
  return n ? " - " + n + "/" + day.length + " chapters read" : "";
}
function planCard(n) {
  var days = planDays(n);
  var key = "plan" + n;
  var done = days.filter(function (x, i) { return NTApp.S.done[key + "-" + i]; }).length;
  var pct = days.length ? Math.round(done / days.length * 100) : 0;
  var h = "<div class='card'><h3>" + n + "-day plan - " + done + "/" + days.length + " days done (" + pct + "%)</h3>" +
    "<div class='progress'><div style='width:" + pct + "%'></div></div>";
  days.forEach(function (day, i) {
    var label = dayLabel(day) + dayReadNote(day);
    if (label.length > 130) label = label.slice(0, 130) + "...";
    var isDone = !!NTApp.S.done[key + "-" + i];
    var first = day[0].split("|");
    h += "<div class='kv'><span><b>Day " + (i + 1) + "</b> <span class='muted'>" + NTApp.esc(label) + "</span></span>" +
      "<span class='row'><button type='button' class='btn' data-read='" + first[0] + "|" + first[1] + "'>Read</button>" +
      "<button type='button' class='btn" + (isDone ? " primary" : "") + "' data-plan='" + key + "-" + i + "' aria-pressed='" + isDone + "'>" +
      (isDone ? "Done" : "Mark done") + "</button></span></div>";
  });
  return h + "</div>";
}
NTApp.renderPlans = function () {
  var el = document.getElementById("view-plans");
  el.innerHTML = "<h2 tabindex='-1'>Reading plans</h2>" +
    "<p class='muted'>7 days = a sampler of 12 key chapters (1-2 a day). 30 days = about 9 chapters a day. 90 days = about 3 chapters a day, the pace most people finish. Marking a day done also marks its chapters read and starts that plan's date (the Overview Today card uses it). Unchecking a day never un-reads chapters you actually read.</p>" +
    planCard(7) + planCard(30) + planCard(90);
  el.querySelectorAll("[data-plan]").forEach(function (b) {
    b.addEventListener("click", function () {
      var nowDone = !NTApp.S.done[b.dataset.plan];
      NTApp.S.done[b.dataset.plan] = nowDone; if (nowDone) NTApp.recordActivity();
      var m = b.dataset.plan.match(/^plan(\d+)-(\d+)$/);
      if (m) {
        NTApp.S.planStart = NTApp.S.planStart || {};
        if (nowDone && !NTApp.S.planStart[m[1]]) NTApp.S.planStart[m[1]] = Date.now();
        /* Only marking done marks chapters read. Unchecking a day never un-reads chapters you actually read. */
        if (nowDone) {
          var day = planDays(+m[1])[+m[2]] || [];
          day.forEach(function (x) {
            var p = x.split("|");
            NTApp.setRead(p[0], +p[1], true);
          });
        }
      }
      NTApp.persist();
      NTApp.renderPlans();
    });
  });
  el.querySelectorAll("[data-read]").forEach(function (b) {
    b.addEventListener("click", function () {
      var p = b.dataset.read.split("|");
      NTApp.openBook(p[0], +p[1]);
    });
  });
};
