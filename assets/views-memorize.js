"use strict";
/* Memorize view: spaced-repetition flashcards (due cards first), type-the-verse test, book quizzes, Greek glossary, hooks, journal. */
window.NTApp = window.NTApp || {};
function dueCards(refs) {
  return refs
    .map(function (r) { return { ref: r, due: NTApp.cardFor(r).due || 0 }; })
    .filter(function (x) { return x.due <= Date.now(); })
    .sort(function (a, b) { return a.due - b.due; })
    .map(function (x) { return x.ref; });
}
function deckStats(refs) {
  var due = dueCards(refs).length;
  var mastered = refs.filter(function (r) { return (NTApp.cardFor(r).rep || 0) >= 3; }).length;
  return { due: due, mastered: mastered, total: refs.length };
}
function forecastHtml(refs) {
  var rows = [], now = new Date();
  now.setHours(0, 0, 0, 0);
  for (var i = 0; i < 7; i++) {
    var start = now.getTime() + i * 86400000, end = start + 86400000;
    var n = refs.filter(function (r) {
      var d = NTApp.cardFor(r).due || 0;
      return i === 0 ? d < end : (d >= start && d < end);
    }).length;
    var label = i === 0 ? "Today" : new Date(start).toLocaleDateString(undefined, { weekday: "short" });
    rows.push(label + ": " + n + " due");
  }
  return "<div class='card'><h3>Next 7 days</h3><p class='muted'>" + rows.join("<br>") + "</p></div>";
}
function limitsHtml() {
  var ui = NTApp.S.ui || {};
  return "<div class='card'><h3>Daily limits &amp; comeback</h3>" +
    "<p class='muted'>New cards per day: <input id='newLimitIn' type='number' min='0' value='" + (ui.newLimit === undefined ? 10 : ui.newLimit) + "' style='width:70px' aria-label='New cards per day (0 means no limit)'> (0 = no limit). " +
    "Reviews per day: <input id='reviewLimitIn' type='number' min='0' value='" + (ui.reviewLimit === undefined ? 50 : ui.reviewLimit) + "' style='width:70px' aria-label='Reviews per day (0 means no limit)'> (0 = no limit). " +
    "Weekly goal (active days): <input id='weeklyGoalIn' type='number' min='1' max='7' value='" + (ui.weeklyGoal || 5) + "' style='width:50px' aria-label='Weekly active-day goal'>.</p>" +
    "<p><label><input type='checkbox' id='comebackIn'" + (ui.comeback ? " checked" : "") + "> Comeback mode</label> " +
    "Cap today's session at <input id='comebackCapIn' type='number' min='1' value='" + (ui.comebackCap || 15) + "' style='width:70px' aria-label='Comeback session cap'> cards (easiest/new first; the rest move a day later, nothing is deleted). " +
    "<button type='button' class='btn' id='limitsSave'>Save limits</button> <span class='muted' id='limitsSaved'></span></p></div>";
}
function clampGoal(v, lo, hi, def) {
  var n = parseInt(v, 10);
  if (isNaN(n)) return def;
  return Math.max(lo, Math.min(hi, n));
}
function wireLimits(el) {
  el.querySelector("#limitsSave").addEventListener("click", function () {
    NTApp.S.ui = NTApp.S.ui || {};
    NTApp.S.ui.newLimit = clampGoal(el.querySelector("#newLimitIn").value, 0, 500, 10);
    NTApp.S.ui.reviewLimit = clampGoal(el.querySelector("#reviewLimitIn").value, 0, 5000, 50);
    NTApp.S.ui.weeklyGoal = clampGoal(el.querySelector("#weeklyGoalIn").value, 1, 7, 5);
    NTApp.S.ui.comeback = el.querySelector("#comebackIn").checked;
    NTApp.S.ui.comebackCap = clampGoal(el.querySelector("#comebackCapIn").value, 1, 500, 15);
    NTApp.persist();
    NTApp.state._restoreScroll = true;
    NTApp.renderMemorize();
  });
}
function isNewCard(r) { return (NTApp.cardFor(r).rep || 0) === 0; }
function capNewCards(list) {
  var lim = (NTApp.S.ui || {}).newLimit;
  if (lim === undefined) lim = 10;
  if (lim === 0) return list;
  var out = [], changed = false, known = NTApp.todayNewRefs().slice();
  list.forEach(function (r) {
    if (!isNewCard(r)) { out.push(r); return; }
    if (known.indexOf(r) >= 0) { out.push(r); return; }
    if (known.length < lim) { known.push(r); changed = true; out.push(r); }
  });
  if (changed) { NTApp.S.todayNew = { date: NTApp.todayKey(), refs: known }; NTApp.persist(); }
  return out;
}
function sessionDue(refs) {
  if (NTApp.atReviewLimit()) return [];
  NTApp.applyComeback(refs);
  var list = dueCards(refs), ui = NTApp.S.ui || {};
  if (ui.comeback) list = list.slice().sort(easiestFirst).slice(0, ui.comebackCap || 15);
  return capNewCards(list);
}
function doneTodayText(refs) {
  if (!dueCards(refs).length) return "";
  if (NTApp.atReviewLimit()) return "Done for today - you have reached today's review limit (" + ((NTApp.S.ui || {}).reviewLimit || 50) + "). More cards remain due; they will wait until tomorrow.";
  if (NTApp.atNewLimit() && dueCards(refs).every(isNewCard)) return "Done for today - you have reached today's new-card limit (" + ((NTApp.S.ui || {}).newLimit || 10) + "). No review cards are due; new cards wait until tomorrow.";
  if ((NTApp.S.ui || {}).comeback) return "Done for today - comeback cap reached. The remaining cards were moved a day later, not deleted.";
  return "";
}
function flashCardHtml() {
  return "<div class='card flash'><div class='ref' id='fcRef'>Card</div>" +
    "<div class='txt' id='fcTxt'>Press start.</div><div id='fcBtns'></div>" +
    "<p class='muted' id='fcMeta' aria-live='polite'></p></div>";
}
function typeTestHtml() {
  var opts = NTApp.KEY_VERSES.map(function (r) { return "<option>" + NTApp.esc(r) + "</option>"; }).join("");
  return "<div class='card'><h3>Test yourself: type the verse</h3>" +
    "<p class='muted'>Type it from memory. We score distinct-word overlap (order-free, on purpose for honesty about what it measures). Scoring 80%+ counts as a Good flashcard grade, once per day per verse.</p>" +
    "<p><select id='typeSel' aria-label='Choose a verse'>" + opts + "</select></p>" +
    "<textarea id='typeBox' rows='4' style='width:100%' placeholder='Type the verse here...'></textarea>" +
    "<p class='row'><button type='button' class='btn' id='typeCheck'>Check my words</button>" +
    "<button type='button' class='btn' id='typeShow'>Show answer</button></p>" +
    "<div id='typeOut' class='muted' aria-live='polite'></div></div>";
}
function hooksHtml() {
  return "<div class='card'><h3>Memory hooks that actually stick</h3><ul>" +
    "<li><b>5 groups:</b> 4 Gospels (Jesus) - 1 History (Acts) - 13 Paul - 8 General - 1 Prophecy. 4+1+13+8+1 = 27.</li>" +
    "<li><b>Each Person Comes Prepared:</b> Ephesians, Philippians, Colossians, Philemon (Paul in prison, in that order).</li>" +
    "<li><b>John's 7 signs:</b> water to wine (2), healing official's son (4), lame man (5), feeding 5,000 (6), walking on water (6), man born blind (9), Lazarus raised (11). Point: believe (20:31).</li>" +
    "<li><b>John's 7 'I am':</b> bread (6:35), light (8:12), door (10:9), good shepherd (10:11), resurrection and life (11:25), way/truth/life (14:6), true vine (15:1).</li>" +
    "<li><b>Matthew's 5 sermons:</b> ch 5-7 kingdom ethics, ch 10 mission, ch 13 parables, ch 18 church life, ch 23-25 judgment. Count to 5.</li>" +
    "<li><b>Paul's journey in Acts:</b> called (9) - first trip (13-14) - Jerusalem Council (15) - second trip (16-18) - third trip (19-21) - arrested to Rome (22-28).</li></ul></div>";
}
function greekHtml() {
  var rows = NTApp.GREEK.map(function (g) {
    return "<tr><td>G" + NTApp.esc(g[0]) + "</td><td><b>" + NTApp.esc(g[1]) + "</b></td><td>" + NTApp.esc(g[2]) + "</td></tr>";
  }).join("");
  return "<div class='card'><h3>Greek words worth knowing</h3>" +
    "<p class='muted'>Strong's number - Greek word - plain meaning. You do not need Greek to trust a translation; these unlock repeated keywords.</p>" +
    "<div class='scrollx'><table><tr><th>G#</th><th>Word</th><th>Means</th></tr>" + rows + "</table></div></div>";
}
function journalHtml() {
  return "<div class='card'><h3>Your journal (private, this browser only)</h3>" +
    "<textarea id='journal' rows='6' style='width:100%' placeholder='What struck you today? A question to bring back...'>" +
    NTApp.esc(NTApp.S.notes) + "</textarea>" +
    "<p><button type='button' class='btn' id='journalSave'>Save journal</button> " +
    "<button type='button' class='btn tonal' id='journalExport'>Download dated journal (.md)</button> <span class='muted' id='jsaved'></span></p>" +
    "<p class='muted'>The download groups your chapter notes by date under their chapters, newest first, ready to paste into any notes app.</p></div>";
}
NTApp.renderMemorize = function () {
  var el = document.getElementById("view-memorize");
  var refs = NTApp.deckRefs();
  var st = deckStats(refs);
  var sy = window.scrollY;
  el.innerHTML = "<h2 tabindex='-1'>Memorize what matters most</h2>" +
    "<p class='muted'>Deck: <b>" + st.total + " verses</b> (" + NTApp.KEY_VERSES.length + " built in + starred verses). " +
    "Due now: <b>" + st.due + "</b>. Mastered (3+ correct in a row): <b>" + st.mastered + "</b>. " +
    "Spaced repetition: hard cards return in 10 minutes, good ones in 1-3+ days, easy ones later. Saved in this browser only.</p>" +
    flashCardHtml() + forecastHtml(refs) + limitsHtml() + typeTestHtml() +
    "<div class='card'><h3>Quiz: books, groups, teachings, and people</h3><p id='quizQ'></p><div class='pills' id='quizOpts'></div>" +
    "<p class='muted' id='quizMsg' aria-live='polite'>" + NTApp.esc(NTApp.state.quizMsg) + "</p></div>" +
    hooksHtml() + greekHtml() + journalHtml();
  wireFlashcards(el, refs);
  wireTypeTest(el);
  wireQuiz(el);
  wireJournal(el);
  wireLimits(el);
  if (NTApp.state._restoreScroll) { window.scrollTo(0, sy); NTApp.state._restoreScroll = false; }
};
function weakestCard(refs) {
  return refs.slice().sort(function (a, b) {
    var ca = NTApp.cardFor(a); var cb = NTApp.cardFor(b);
    if ((ca.rep || 0) !== (cb.rep || 0)) return (ca.rep || 0) - (cb.rep || 0);
    return (ca.due || 0) - (cb.due || 0);
  })[0] || null;
}
function nextDueText(refs) {
  var dues = refs.map(function (r) { return NTApp.cardFor(r).due || 0; }).filter(function (d) { return d > Date.now(); });
  if (!dues.length) return "";
  var mins = Math.round((Math.min.apply(null, dues) - Date.now()) / 60000);
  return mins < 60 ? "Next card due in about " + mins + " min." : "Next card due in about " + Math.round(mins / 60) + " h.";
}
function wireFlashcards(el, refs) {
  var refEl = el.querySelector("#fcRef");
  var txtEl = el.querySelector("#fcTxt");
  var btnsEl = el.querySelector("#fcBtns");
  var metaEl = el.querySelector("#fcMeta");
  function currentRef() {
    var due = sessionDue(refs);
    if (due.length) return due[0];
    if (NTApp.state.reviewAnyway && !NTApp.atReviewLimit()) return weakestCard(refs);
    return null;
  }
  function show() {
    var ref = currentRef();
    if (!refs.length) { txtEl.textContent = "No cards yet. Star a verse while reading."; btnsEl.innerHTML = ""; return; }
    if (!ref) {
      var doneTxt = doneTodayText(refs);
      if (doneTxt) { refEl.textContent = "Done for today"; txtEl.textContent = doneTxt; metaEl.textContent = ""; btnsEl.innerHTML = ""; return; }
      refEl.textContent = "All caught up";
      txtEl.innerHTML = '<div style="max-width:130px;margin:0 auto">' + NTApp.illo("dove") + "</div>" +
        "<div style='margin-top:8px'>Nothing is due right now. " + NTApp.esc(nextDueText(refs)) + "</div>";
      metaEl.textContent = "Come back when the next card is due, or review the weakest cards anyway.";
      btnsEl.innerHTML = "<button type='button' class='btn' id='fcAnyway'>Review weakest anyway</button>";
      btnsEl.querySelector("#fcAnyway").addEventListener("click", function () {
        NTApp.state.reviewAnyway = true;
        NTApp.state.cardShown = false;
        show();
      });
      return;
    }
    var p = NTApp.parseRef(ref);
    refEl.textContent = ref;
    txtEl.textContent = NTApp.state.cardShown ? NTApp.verseText(p.book, p.ch, p.v) : "(Recall, then reveal)";
    var c = NTApp.cardFor(ref);
    metaEl.textContent = c.rep ? "Streak: " + c.rep + " - after a Good grade, next wait about " + (c.gap || 0) + " day(s)." : "New card. Recall it first, then grade yourself honestly.";
    if (NTApp.state.cardShown) {
      btnsEl.innerHTML = "<div class='grade'>" +
        "<button type='button' class='btn' data-g='0'>Again (10 min)</button>" +
        "<button type='button' class='btn' data-g='1'>Good</button>" +
        "<button type='button' class='btn' data-g='2'>Easy (longer gap)</button></div>";
      btnsEl.querySelectorAll("[data-g]").forEach(function (b) {
        b.addEventListener("click", function () {
          NTApp.gradeCard(ref, +b.dataset.g);
          NTApp.state.cardShown = false;
          NTApp.state._restoreScroll = true;
          NTApp.renderMemorize();
        });
      });
    } else {
      btnsEl.innerHTML = "<button type='button' class='btn primary' id='fcReveal'>Reveal verse</button>";
      btnsEl.querySelector("#fcReveal").addEventListener("click", function () {
        NTApp.state.cardShown = true;
        show();
      });
    }
  }
  show();
  if (NTApp.updateBadges) NTApp.updateBadges();
}
function wireTypeTest(el) {
  var out = el.querySelector("#typeOut");
  el.querySelector("#typeCheck").addEventListener("click", function () {
    var ref = el.querySelector("#typeSel").value;
    var p = NTApp.parseRef(ref);
    var ans = p ? NTApp.verseText(p.book, p.ch, p.v) : "";
    var got = NTApp.normWords(el.querySelector("#typeBox").value);
    var wantUnique = Array.from(new Set(NTApp.normWords(ans)));
    if (!got.length) { out.textContent = "Type something first."; return; }
    var hit = wantUnique.filter(function (w) { return got.indexOf(w) >= 0; }).length;
    var pct = Math.round(hit / Math.max(1, wantUnique.length) * 100); NTApp.recordActivity();
    var msg = "You recalled about " + pct + "% of the distinct words (" + hit + " of " + wantUnique.length + "). ";
    var today = new Date().toISOString().slice(0, 10);
    var card = NTApp.cardFor(ref);
    if (pct >= 80 && card._typedDay !== today) {
      card._typedDay = today;
      NTApp.gradeCard(ref, 1);
      msg += "Strong - counted as a Good flashcard grade (once per day per verse).";
    } else if (pct >= 80) { msg += "Strong again - already counted today, so no extra grade (anti-farming)."; }
    else if (pct >= 50) { msg += "Good start. Reveal it below, read once aloud, retry tomorrow."; }
    else { msg += "Reveal it, say it out loud three times, then retry."; }
    out.textContent = msg;
  });
  el.querySelector("#typeShow").addEventListener("click", function () {
    var ref = el.querySelector("#typeSel").value;
    var p = NTApp.parseRef(ref);
    out.innerHTML = "<b>" + NTApp.esc(ref) + ":</b> " + NTApp.esc(p ? NTApp.verseText(p.book, p.ch, p.v) : "");
  });
}
function makeQuiz() {
  var kinds = ["order", "group", "count", "teach", "char"];
  var kind = kinds[NTApp.state.quiz % kinds.length];
  if (kind === "order") return orderQuiz();
  if (kind === "group") return groupQuiz();
  if (kind === "teach") return teachQuiz();
  if (kind === "char") return charQuiz();
  return countQuiz();
}
function teachQuiz() {
  var pool = NTApp.TEACHINGS.filter(function (t) { return t[3] >= 7; });
  var pick = pool[Math.floor(Math.random() * pool.length)];
  var wrong = NTApp.sample(NTApp.TEACHINGS.filter(function (t) { return t[0] !== pick[0]; }), 2).map(function (t) { return t[0]; });
  return { prompt: "Which teaching of Jesus is this? - " + pick[2], answer: pick[0], opts: shuffle3([pick[0]].concat(wrong)) };
}
function charQuiz() {
  var pool = NTApp.CHARACTERS.filter(function (c) { return c.r >= 5; });
  var pick = pool[Math.floor(Math.random() * pool.length)];
  var wrong = NTApp.sample(NTApp.CHARACTERS.filter(function (c) { return c.n !== pick.n; }), 2).map(function (c) { return c.n; });
  return { prompt: "Who am I? " + pick.w, answer: pick.n, opts: shuffle3([pick.n].concat(wrong)) };
}
function orderQuiz() {
  var i = 1 + Math.floor(Math.random() * (NTApp.BOOKS.length - 1));
  var answer = NTApp.BOOKS[i].name;
  var wrong = NTApp.sample(NTApp.BOOKS.filter(function (b) { return b.name !== answer; }), 2)
    .map(function (b) { return b.name; });
  return { prompt: "What book comes right after " + NTApp.BOOKS[i - 1].name + "?", answer: answer, opts: shuffle3([answer].concat(wrong)) };
}
function groupQuiz() {
  var b = NTApp.BOOKS[Math.floor(Math.random() * NTApp.BOOKS.length)];
  var wrong = NTApp.sample(NTApp.GROUPS.filter(function (g) { return g !== b.group; }), 2);
  return { prompt: "Which group is " + b.name + " in?", answer: b.group, opts: shuffle3([b.group].concat(wrong)) };
}
function countQuiz() {
  var b = NTApp.BOOKS[Math.floor(Math.random() * NTApp.BOOKS.length)];
  var n = NTApp.chapterCount(b.id);
  var pool = Array.from(new Set([n + 1, n + 2, Math.max(1, n - 1), n + 3])).filter(function (x) { return x !== n; });
  var wrong = NTApp.sample(pool, 2).map(String);
  return { prompt: "How many chapters does " + b.name + " have?", answer: String(n), opts: shuffle3([String(n)].concat(wrong)) };
}
function shuffle3(a) { return NTApp.sample(a, a.length); }
function wireQuiz(el) {
  if (!NTApp.state.pendingQuiz) NTApp.state.pendingQuiz = makeQuiz();
  var q = NTApp.state.pendingQuiz;
  el.querySelector("#quizQ").textContent = q.prompt;
  var optsEl = el.querySelector("#quizOpts");
  optsEl.innerHTML = q.opts.map(function (o) { return "<button type='button' class='pill'>" + NTApp.esc(o) + "</button>"; }).join("");
  optsEl.querySelectorAll("button").forEach(function (b) {
    b.addEventListener("click", function () {
      NTApp.recordActivity();
      if (b.textContent === q.answer) {
        NTApp.state.quiz += 1;
        NTApp.state.pendingQuiz = null;
        NTApp.state.quizMsg = "Correct: " + q.answer + ". Next one.";
      } else {
        NTApp.state.quizMsg = "Not quite - answer was " + q.answer + ". Same question again until correct.";
      }
      NTApp.state._restoreScroll = true;
      NTApp.renderMemorize();
    });
  });
}
function journalMarkdown() {
  var lines = ["# NT Atlas journal", ""];
  if (NTApp.S.notes) lines.push("## General journal", "", NTApp.S.notes, "");
  var all = NTApp.S.chNotes || {};
  var entries = [];
  Object.keys(all).forEach(function (key) {
    (all[key] || []).forEach(function (n) { entries.push({ key: key, t: n.t, x: n.x }); });
  });
  entries.sort(function (a, b) { return b.t - a.t; });
  if (entries.length) {
    lines.push("## Chapter notes (newest first)", "");
    entries.forEach(function (e) {
      var p = e.key.split("|");
      var book = NTApp.bookById(p[0]);
      var ref = book ? book.name + " " + p[1] : e.key;
      var when = new Date(e.t).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
      lines.push("### " + ref + " - " + when, "", e.x, "");
    });
  }
  if (lines.length <= 2) lines.push("_Nothing recorded yet. Star verses, write chapter notes in the reader, or scribble in the journal above._");
  return lines.join("\n");
}
function wireJournal(el) {
  el.querySelector("#journalExport").addEventListener("click", function () {
    NTApp.S.notes = el.querySelector("#journal").value;
    NTApp.persist();
    var blob = new Blob([journalMarkdown()], { type: "text/markdown" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "nt-atlas-journal.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    NTApp.toast("Dated journal downloaded");
  });
  el.querySelector("#journalSave").addEventListener("click", function () {
    NTApp.S.notes = el.querySelector("#journal").value;
    NTApp.persist(); NTApp.recordActivity();
    el.querySelector("#jsaved").textContent = NTApp.storeOK ? "Saved in this browser." : "Saving failed - see the warning at the top.";
    NTApp.toast(NTApp.storeOK ? "Journal saved" : "Save failed");
  });
}
