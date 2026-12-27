"use strict";
/* US-120 comprehension checks: after reading a chapter, 1-3 friendly
   questions (who / why / so-what) with tap-to-answer buttons and instant
   feedback, plus an explain-it-back prompt in the reader's own words.
   Eight pilot chapters (NTApp.CHAPTER_QUIZ) keep their curated questions,
   unchanged; every other chapter with a summary in NTApp.CH_SUM gets up to
   three auto questions (duplicate correct spans dropped, min one) built
   deterministically from that summary (correct spans
   from its clauses, distractors from other chapters' summaries) and labelled
   "auto-check from chapter summary". Explain-back is scored locally against
   up to three key ideas drawn from the same summary (matched vs to-revisit),
   as a self-check word match only. Deliberately session-only: no score is
   kept, nothing is persisted, and there are no grades -- tapping an answer
   shows the correct one plus a one-line why, and "Try again" resets that
   question. NTApp.CHAPTER_QUIZ maps "BOOK|chapter" -> [{ q, choices[3],
   answer (index), why }]. NTApp.chapterQuizFor(book, ch) returns curated
   items when present, else the auto items ([] when neither is available);
   NTApp.chapterQuizHtml(book, ch) renders the card ("" when the chapter
   has no questions or the data fails a sanity check);
   NTApp.wireChapterQuiz(root) wires taps and the explain-back check;
   NTApp.scoreExplainBack(text, ideas) is pure. views-read.js calls both
   behind guards, like the translations-compare pilot. */
window.NTApp = window.NTApp || {};
NTApp.CHAPTER_QUIZ = {
  "JHN|1": [
    { q: "In verse 14, who is \u201Cthe Word\u201D who became flesh?",
      choices: ["John the Baptist", "God\u2019s Son, Jesus", "An angel sent to Mary"],
      answer: 1, why: "\u201CThe Word became flesh and made His dwelling among us\u2026 glory of the one and only Son from the Father\u201D (v. 14)." },
    { q: "Who calls Jesus \u201Cthe Lamb of God, who takes away the sin of the world\u201D?",
      choices: ["John the Baptist", "Andrew", "Nicodemus"],
      answer: 0, why: "\u201CThe next day John saw Jesus coming toward him and said\u2026\u201D (v. 29)." },
    { q: "So what? Jesus tells the two curious disciples, \u201CCome and see.\u201D What does that invite look like today when you read?",
      choices: ["Skim for the ending", "Come and see for yourself where He is staying", "Wait for someone else to explain it"],
      answer: 1, why: "\u201C\u2018Come and see,\u2019 He replied. So they went and saw where He was staying, and spent that day with Him\u201D (v. 39) \u2014 checking the text yourself." }
  ],
  "JHN|2": [
    { q: "Who was at the wedding in Cana, and what ran out?",
      choices: ["Jesus and His disciples; the wine ran out", "Only the bride\u2019s family; the bread ran out", "John the Baptist; the water ran out"],
      answer: 0, why: "\u201CA wedding took place at Cana in Galilee. Jesus\u2019 mother was there\u201D (v. 1; the wine running out is told in v. 3), and the servants drew water that had become wine." },
    { q: "What sign did Jesus perform there?",
      choices: ["He healed a sick servant", "He turned water into wine", "He calmed a storm"],
      answer: 1, why: "\u201CJesus performed this, the first of His signs, at Cana in Galilee\u201D (v. 11) \u2014 the water jars were filled and became wine." },
    { q: "Why does John tell this story? What happened because of the sign?",
      choices: ["So the couple could celebrate longer", "So the servants would get promoted", "He revealed His glory, and His disciples believed in Him"],
      answer: 2, why: "\u201CHe thus revealed His glory, and His disciples believed in Him\u201D (v. 11)." }
  ],
  "JHN|3": [
    { q: "Who told Nicodemus that no one can see the kingdom of God without being born again?",
      choices: ["John the Baptist", "Jesus", "The Pharisees"],
      answer: 1, why: "\u201CJesus replied, \u2018Truly, truly, I tell you, no one can see the kingdom of God unless he is born again\u2019\u201D (v. 3)." },
    { q: "Why did God give His one and only Son (v. 16)?",
      choices: ["To condemn the world", "So everyone who believes would have eternal life instead of perishing", "To prove Nicodemus wrong"],
      answer: 1, why: "\u201CFor God so loved the world that He gave His one and only Son, that everyone who believes in Him shall not perish but have eternal life\u201D (v. 16)." },
    { q: "So what? Verse 17 says God\u2019s purpose in sending the Son was\u2026",
      choices: ["To save the world through Him, not condemn it", "To judge every nation at once", "To end religion in Jerusalem"],
      answer: 0, why: "\u201CFor God did not send His Son into the world to condemn the world, but to save the world through Him\u201D (v. 17)." }
  ],
  "ROM|8": [
    { q: "According to verse 1, who faces no condemnation?",
      choices: ["Those who are in Christ Jesus", "Those who keep the most rules", "Those who never suffer"],
      answer: 0, why: "\u201CTherefore, there is now no condemnation for those who are in Christ Jesus\u201D (v. 1)." },
    { q: "What does God work together for good, and for whom (v. 28)?",
      choices: ["Nothing \u2014 life is random", "Only easy circumstances", "All things, for those who love Him and are called by His purpose"],
      answer: 2, why: "\u201CGod works all things together for the good of those who love Him, who are called according to His purpose\u201D (v. 28)." },
    { q: "So what can separate us from God\u2019s love in Christ Jesus?",
      choices: ["Death alone can separate us from God's love", "Only our worst mistakes", "Nothing in all creation can"],
      answer: 2, why: "\u201CNeither death nor life, neither angels\u2026 will be able to separate us from the love of God\u201D (vv. 38\u201339) \u2014 so the answer is nothing can." }
  ],
  "PHP|4": [
    { q: "What should replace anxiety, according to verse 6?",
      choices: ["Prayer and petition, with thanksgiving", "Harder work and worry", "Avoiding the problem"],
      answer: 0, why: "\u201CBe anxious for nothing, but in everything, by prayer and petition, with thanksgiving, present your requests to God\u201D (v. 6)." },
    { q: "What had Paul learned in verse 11, whatever his circumstances?",
      choices: ["To complain until things improve", "To be content regardless of his circumstances", "To depend on wealthy friends"],
      answer: 1, why: "\u201CI have learned to be content regardless of my circumstances\u201D (v. 11)." },
    { q: "Who gives Paul strength for all things (v. 13)?",
      choices: ["His own willpower", "His friends in Philippi", "Christ"],
      answer: 2, why: "\u201CI can do all things through Christ who gives me strength\u201D (v. 13)." }
  ],
  "MAT|5": [
    { q: "In the first beatitude, who is blessed, and what is theirs?",
      choices: ["The proud, and the earth", "The poor in spirit, and theirs is the kingdom of heaven", "The rich, and comfort"],
      answer: 1, why: "\u201CBlessed are the poor in spirit, for theirs is the kingdom of heaven\u201D (v. 3)." },
    { q: "What will peacemakers be called?",
      choices: ["Sons of God", "Friends of Caesar", "Judges of others"],
      answer: 0, why: "\u201CBlessed are the peacemakers, for they will be called sons of God\u201D (v. 9)." },
    { q: "So what does Jesus call His followers in verse 14?",
      choices: ["The salt of the earth only", "The light of the world", "The judges of the city"],
      answer: 1, why: "\u201CYou are the light of the world. A city on a hill cannot be hidden\u201D (v. 14) \u2014 a light is meant to be seen." }
  ],
  "ACT|2": [
    { q: "Who filled the house with a sound like a mighty rushing wind?",
      choices: ["A storm outside", "Tongues of fire\u2019s smoke", "The Holy Spirit, on the day of Pentecost"],
      answer: 2, why: "\u201CSuddenly a sound like a mighty rushing wind came from heaven and filled the whole house where they were sitting\u201D (v. 2)." },
    { q: "What did Peter tell the crowd to do (v. 38)?",
      choices: ["Repent and be baptized in the name of Jesus Christ", "Leave Jerusalem quietly", "Wait for another sign"],
      answer: 0, why: "\u201CRepent and be baptized, every one of you, in the name of Jesus Christ for the forgiveness of your sins\u201D (v. 38)." },
    { q: "How many were added to the believers that day?",
      choices: ["About twelve", "About three thousand", "About three hundred"],
      answer: 1, why: "\u201CThose who embraced his message were baptized, and about three thousand were added to the believers that day\u201D (v. 41)." }
  ],
  "LUK|15": [
    { q: "In Jesus\u2019 parable, how many sons did the man have?",
      choices: ["One son", "Three sons", "Two sons"],
      answer: 2, why: "\u201CThere was a man who had two sons\u201D (v. 11) \u2014 the story follows both." },
    { q: "How did the father react when the younger son came home?",
      choices: ["He shut the door and rebuked him", "He saw him from far off, ran to him, and embraced and kissed him", "He pretended not to know him"],
      answer: 1, why: "\u201CHis father saw him and was filled with compassion. He ran to his son, embraced him, and kissed him\u201D (v. 20)." },
    { q: "So what does the father tell the older son who stayed home (v. 31)?",
      choices: ["\u201CYou are always with me, and all that is mine is yours\u201D", "\u201CYour brother is dead to us\u201D", "\u201CLove your brother only if he apologizes\u201D"],
      answer: 0, why: "\u201CSon, you are always with me, and all that is mine is yours\u201D (v. 31) \u2014 the feast is for the lost one found." }
  ]
};
function quizEsc(s) { return NTApp.esc ? NTApp.esc(s) : String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function quizValidItem(it) {
  function nonEmptyString(v) { return typeof v === "string" && !!v; }
  function choicesOk(choices) {
    if (!Array.isArray(choices)) return false;
    if (choices.length !== 3) return false;
    var seen = {};
    for (var i = 0; i < 3; i++) {
      if (!nonEmptyString(choices[i])) return false;
      if (seen[choices[i]]) return false;
      seen[choices[i]] = true;
    }
    return true;
  }
  function answerOk(a) { return a === 0 || a === 1 || a === 2; }
  if (!it) return false;
  if (!nonEmptyString(it.q)) return false;
  if (!nonEmptyString(it.why)) return false;
  if (!choicesOk(it.choices)) return false;
  return answerOk(it.answer);
}
function quizSummaryFor(book, ch) {
  var key = book + "|" + ch;
  if (NTApp.CH_SUM && NTApp.CH_SUM[key]) return String(NTApp.CH_SUM[key]);
  if (!NTApp.chapSummary) return "";
  try { return String(NTApp.chapSummary(book, ch) || ""); } catch (e) { return ""; }
}
function quizHash(s) {
  var n = 0, str = String(s || "");
  for (var i = 0; i < str.length; i++) n = (n * 31 + str.charCodeAt(i)) >>> 0;
  return n;
}
function quizCleanClause(s) {
  return String(s || "").replace(/\.\s*$/, "").replace(/^(and|then)\s+/i, "").trim();
}
function quizClauses(text) {
  var out = [], seen = {}, parts = String(text || "").split(/\s*;\s*|\s*:\s*|\s*,\s+/);
  for (var i = 0; i < parts.length; i++) {
    var c = quizCleanClause(parts[i]);
    if (c.length >= 4 && !seen[c]) { seen[c] = true; out.push(c); }
  }
  return out;
}
function quizDistractors(key, avoid, qi) {
  var keys = NTApp.CH_SUM ? Object.keys(NTApp.CH_SUM).sort() : [];
  if (!keys.length) return [];
  var start = keys.indexOf(key);
  if (start < 0) start = quizHash(key) % keys.length;
  var seen = {}, out = [], a;
  for (a = 0; a < avoid.length; a++) seen[avoid[a]] = true;
  for (var attempt = 0; attempt < 240 && out.length < 2; attempt++) {
    var k = keys[(start + 37 + qi * 19 + attempt * 53) % keys.length];
    if (k === key) continue;
    var cl = quizClauses(NTApp.CH_SUM[k]);
    if (!cl.length) continue;
    var cand = cl[(quizHash(k) + attempt + qi) % cl.length];
    if (cand.length < 8 || cand.length > 120 || seen[cand]) continue;
    seen[cand] = true; out.push(cand);
  }
  return out;
}
function autoQuizItems(book, ch) {
  if (!book || !ch) return [];
  if (NTApp.verseExists && !NTApp.verseExists(book, ch, 1)) return [];
  var key = book + "|" + ch, summary = quizSummaryFor(book, ch);
  if (!summary) return [];
  var clauses = quizClauses(summary);
  if (!clauses.length) return [];
  var full = quizCleanClause(summary);
  var candidates = [clauses[0], clauses[1] || full, clauses[2] || full];
  var corrects = candidates.filter(function (c, i) { return candidates.indexOf(c) === i; });
  var stems = [
    "Which of these is part of this chapter\u2019s summary?",
    "Which of these also belongs in this chapter\u2019s summary?",
    "Which line best fits this chapter\u2019s summary?"
  ];
  var out = [];
  for (var qi = 0; qi < corrects.length; qi++) {
    var distr = quizDistractors(key, corrects, qi);
    if (distr.length < 2) return [];
    var pos = (quizHash(key) + qi) % 3;
    var choices = distr.slice();
    choices.splice(pos, 0, corrects[qi]);
    out.push({ q: stems[qi], choices: choices, answer: pos,
      why: "From the chapter summary: \u201C" + corrects[qi] + "\u201D \u2014 check it in the chapter text above." });
  }
  var valid = out.filter(quizValidItem);
  return valid.length === corrects.length ? valid : [];
}
function quizFor(book, ch) {
  if (!book || !ch) return [];
  var list = NTApp.CHAPTER_QUIZ[book + "|" + ch];
  if (Array.isArray(list) && list.length >= 2 && list.length <= 3) {
    if (NTApp.verseExists && !NTApp.verseExists(book, ch, 1)) return [];
    return list.filter(quizValidItem);
  }
  return autoQuizItems(book, ch);
}
function quizIsAuto(book, ch) {
  var list = NTApp.CHAPTER_QUIZ[book + "|" + ch];
  return !(Array.isArray(list) && list.length >= 2 && list.length <= 3);
}
function explainIdeasFor(book, ch) {
  var clauses = quizClauses(quizSummaryFor(book, ch));
  var out = [], seen = {};
  function push(v) { var c = quizCleanClause(v); if (c.length >= 8 && !seen[c]) { seen[c] = true; out.push(c); } }
  clauses.forEach(function (c) { c.split(/\s+and\s+/).forEach(push); });
  if (out.length < 3) clauses.forEach(push);
  return out.slice(0, 3);
}
function quizNormWords(s) {
  return String(s == null ? "" : s).toLowerCase().replace(/[^a-z0-9]+/g, " ").split(/\s+/).filter(Boolean);
}
var QUIZ_STOP = {};
"the and for with that this his her they them then into from will are was were has have not but all one".split(" ").forEach(function (w) { QUIZ_STOP[w] = true; });
var QUIZ_NEG = {};
"no not never none without nor neither nobody nothing nowhere isnt dont doesnt didnt wont cant cannot couldnt shouldnt wouldnt havent hasnt hadnt wasnt werent arent mustnt neednt isn don doesn didn hasn haven hadn wasn weren aren won couldn shouldn wouldn mustn needn".split(" ").forEach(function (w) { QUIZ_STOP[w] = true; QUIZ_NEG[w] = true; });
var QUIZ_MODAL = { can: true, shall: true, will: true, should: true, would: true, could: true, must: true, need: true };
function quizNegatedBefore(toks, i) {
  for (var j = Math.max(0, i - 3); j < i; j++) {
    if (QUIZ_NEG[toks[j]]) return true;
    if (toks[j] === "t" && j > 0 && QUIZ_MODAL[toks[j - 1]]) return true;
  }
  return false;
}
function quizPhraseNegated(normText, at) {
  var before = quizNormWords(normText.slice(0, at));
  return quizNegatedBefore(before.concat(["x"]), before.length);
}
function quizKwHit(toks, w, ideaWords) {
  for (var i = 0; i < toks.length; i++) {
    if (toks[i] !== w) continue;
    var negated = false, exempt = true;
    for (var j = Math.max(0, i - 3); j < i; j++) {
      var isNegTok = QUIZ_NEG[toks[j]] || (toks[j] === "t" && j > 0 && QUIZ_MODAL[toks[j - 1]]);
      if (!isNegTok) continue;
      negated = true;
      if (!ideaWords[toks[j]]) exempt = false;
    }
    if (!negated || exempt) return true;
  }
  return false;
}
function quizContentWords(s) {
  var seen = {}, out = [];
  quizNormWords(s).forEach(function (w) {
    if (w.length >= 3 && !QUIZ_STOP[w] && !seen[w]) { seen[w] = true; out.push(w); }
  });
  return out;
}
function scoreExplainBack(text, ideas) {
  var matched = [], missing = [];
  var toks = quizNormWords(text);
  var normText = " " + toks.join(" ") + " ";
  (Array.isArray(ideas) ? ideas : []).forEach(function (idea) {
    var kws = quizContentWords(idea);
    if (!kws.length) return;
    var ideaWords = {};
    quizNormWords(idea).forEach(function (w) { ideaWords[w] = true; });
    var hits = 0;
    kws.forEach(function (w) { if (quizKwHit(toks, w, ideaWords)) hits++; });
    var phrase = " " + quizNormWords(idea).join(" ") + " ";
    var at = normText.indexOf(phrase);
    var phraseHit = at > -1 && !quizPhraseNegated(normText, at);
    if (phraseHit || hits >= Math.ceil(kws.length * 0.6)) matched.push(String(idea));
    else missing.push(String(idea));
  });
  return { matched: matched, missing: missing };
}
NTApp.scoreExplainBack = scoreExplainBack;
NTApp.explainBackFor = function (book, ch, text) { return scoreExplainBack(text, explainIdeasFor(book, ch)); };
NTApp._explainIdeasFor = explainIdeasFor;
NTApp._autoQuizFor = autoQuizItems;
function quizChapterLabel(book, ch) {
  var name = book;
  try {
    var info = NTApp.bookById ? NTApp.bookById(book) : null;
    if (info && info.name) name = info.name;
  } catch (e) { name = book; }
  return name + " " + ch;
}
NTApp.chapterQuizFor = quizFor;
var QUIZ_CSS = ".chapter-quiz .quiz-choice{display:block;width:100%;min-height:44px;margin:4px 0;padding:10px 12px;text-align:left;font:inherit;cursor:pointer}"
  + ".chapter-quiz .quiz-choice.quiz-correct{outline:3px solid var(--success,#2e7d32);outline-offset:-1px}"
  + ".chapter-quiz .quiz-choice.quiz-incorrect{outline:3px solid var(--destructive,#b3261e);outline-offset:-1px;text-decoration:line-through}"
  + ".chapter-quiz .quiz-choice:disabled{cursor:default;opacity:1}"
  + ".chapter-quiz fieldset{border:0;margin:0 0 14px;padding:0}"
  + ".chapter-quiz legend{font-weight:700;margin-bottom:6px;padding:0}"
  + ".chapter-quiz .quiz-explain-text{display:block;width:100%;font:inherit;margin:4px 0 8px;padding:10px 12px}"
  + ".chapter-quiz .quiz-explain-btn{min-height:44px}"
  + ".chapter-quiz .quiz-explain-result{margin-top:8px}"
  + ".chapter-quiz .quiz-retry{min-height:44px}";
function ensureQuizStyle() {
  if (typeof document === "undefined" || document.getElementById("chapterQuizStyle")) return;
  var s = document.createElement("style"); s.id = "chapterQuizStyle"; s.textContent = QUIZ_CSS;
  (document.head || document.documentElement).appendChild(s);
}
NTApp.chapterQuizHtml = function (book, ch) {
  if (book === undefined || book === null) {
    if (!NTApp.state || !NTApp.state.book || !NTApp.state.ch) return "";
    book = NTApp.state.book; ch = NTApp.state.ch;
  }
  var list = quizFor(book, ch);
  if (!list.length) return "";
  ensureQuizStyle();
  var countLabel = list.length === 1 ? "One friendly question" : list.length === 2 ? "Two friendly questions" : "Three friendly questions";
  var h = "<div class='card no-print chapter-quiz' id='chapterQuiz'><h3>Check yourself</h3>"
    + "<p class='muted'>" + countLabel + " on this chapter \u2014 tap an answer to see right away how it went. No scores, nothing saved.</p>";
  if (quizIsAuto(book, ch)) {
    h += "<p class='muted'><strong>Auto-check from chapter summary:</strong> these questions are built from this chapter\u2019s one-line summary \u2014 check each answer in the chapter text above.</p>";
  }
  list.forEach(function (it, qi) {
    h += "<fieldset data-quiz-group='" + qi + "'><legend>" + quizEsc(it.q) + "</legend>";
    it.choices.forEach(function (c, ci) {
      h += "<button type='button' class='btn quiz-choice' data-quiz-choice data-quiz-q='" + qi + "' data-quiz-c='" + ci + "' style='min-height:44px'>" + quizEsc(c) + "</button>";
    });
    h += "<p class='quiz-why muted' data-quiz-why='" + qi + "' aria-live='polite' tabindex='-1' hidden></p>"
      + "<button type='button' class='btn quiz-retry' data-quiz-retry='" + qi + "' hidden>Try again</button></fieldset>";
  });
  var ideas = explainIdeasFor(book, ch);
  if (ideas.length) {
    h += "<fieldset data-explain-back><legend>Explain it back</legend>"
      + "<p class='muted'>Explain " + quizEsc(quizChapterLabel(book, ch)) + " in your own words \u2014 a sentence or two is plenty. This is a self-check word match, not a grade, and nothing is saved.</p>"
      + "<label class='muted' for='quizExplainText'>Your explain-back</label>"
      + "<textarea id='quizExplainText' class='quiz-explain-text' data-explain-text rows='3'></textarea>"
      + "<button type='button' class='btn quiz-explain-btn' data-explain-check>Check my explain-back</button>"
      + "<div class='quiz-explain-result muted' data-explain-result aria-live='polite' tabindex='-1' hidden></div></fieldset>";
  }
  return h + "<div data-quiz-complete aria-live='polite' hidden></div></div>";
};
function quizButtons(root, qi) {
  var out = [];
  root.querySelectorAll("[data-quiz-choice]").forEach(function (b) { if (String(b.dataset.quizQ) === String(qi) || b.getAttribute("data-quiz-q") === String(qi)) out.push(b); });
  return out;
}
function quizAnswer(root, btn) {
  function attr(el, name, prop) { return el.getAttribute ? el.getAttribute(name) : String(el.dataset[prop]); }
  function mark(b, ci, item) {
    var chosen = attr(b, "data-quiz-c", "quizC") === String(ci);
    var right = attr(b, "data-quiz-c", "quizC") === String(item.answer);
    b.disabled = true; if (b.setAttribute) b.setAttribute("aria-label", b.textContent.trim() + (right ? " (correct)" : chosen ? " (incorrect)" : ""));
    if (b.classList) { if (right) b.classList.add("quiz-correct"); else if (chosen) b.classList.add("quiz-incorrect"); }
  }
  function focusQuizDest(ok2, whyEl, retryEl) { var d2 = ok2 ? whyEl : retryEl; if (d2 && d2.focus) d2.focus({ preventScroll: true }); }
  var qi = attr(btn, "data-quiz-q", "quizQ");
  var ci = attr(btn, "data-quiz-c", "quizC");
  var item = quizFor(NTApp.state && NTApp.state.book, NTApp.state && NTApp.state.ch)[+qi];
  if (!item) return;
  var ok = +ci === item.answer;
  quizButtons(root, qi).forEach(function (b) { mark(b, ci, item); });
  var why = root.querySelector("[data-quiz-why='" + qi + "']");
  if (why) { why.textContent = (ok ? "That\u2019s right. " : "Not quite \u2014 the right answer is marked (correct). ") + item.why; why.hidden = false; }
  var retry = root.querySelector("[data-quiz-retry='" + qi + "']");
  if (retry) retry.hidden = ok;
  quizMaybeComplete(root);
  focusQuizDest(ok, why, retry);
}
function quizReset(root, qi) {
  quizButtons(root, qi).forEach(function (b) { b.disabled = false; if (b.classList) { b.classList.remove("quiz-correct"); b.classList.remove("quiz-incorrect"); } });
  var why = root.querySelector("[data-quiz-why='" + qi + "']");
  if (why) { why.hidden = true; why.textContent = ""; }
  var retry = root.querySelector("[data-quiz-retry='" + qi + "']");
  if (retry) retry.hidden = true;
  var done = root.querySelector("[data-quiz-complete]");
  if (done) { done.hidden = true; done.innerHTML = ""; }
}
function quizCompleteHtml() {
  var w = "Quiz complete: every question on this chapter has been answered. Reread the passage to check yourself.";
  var act = "<p class='row'><button type='button' class='btn quiz-retry' data-quiz-complete-retry>Try again</button> <button type='button' class='btn' data-quiz-complete-close>Close</button></p>";
  if (typeof NTApp.emptyStateHtml === "function") return NTApp.emptyStateHtml("quizComplete", { why: w, actionHtml: act });
  return "<p class='muted'>" + w + "</p>" + act;
}
function quizAllAnswered(root) {
  var seen = {}, done = {};
  root.querySelectorAll("[data-quiz-choice]").forEach(function (b) {
    var q = b.getAttribute ? b.getAttribute("data-quiz-q") : String(b.dataset.quizQ);
    seen[q] = true; if (b.disabled) done[q] = true;
  });
  var keys = Object.keys(seen);
  return keys.length > 0 && keys.every(function (q) { return done[q]; });
}
function quizMaybeComplete(root) {
  var box = root.querySelector("[data-quiz-complete]");
  if (!box) return;
  if (!quizAllAnswered(root)) { box.hidden = true; box.innerHTML = ""; return; }
  box.innerHTML = quizCompleteHtml(); box.hidden = false;
  box.querySelectorAll("[data-quiz-complete-retry]").forEach(function (b) {
    b.addEventListener("click", function (e) { if (e && e.stopPropagation) e.stopPropagation(); quizResetAll(root); });
  });
  box.querySelectorAll("[data-quiz-complete-close]").forEach(function (b) {
    b.addEventListener("click", function (e) { if (e && e.stopPropagation) e.stopPropagation(); quizCloseComplete(root); });
  });
}
function quizResetAll(root) {
  var seen = {};
  root.querySelectorAll("[data-quiz-choice]").forEach(function (b) { seen[b.getAttribute ? b.getAttribute("data-quiz-q") : String(b.dataset.quizQ)] = true; });
  Object.keys(seen).forEach(function (q) { quizReset(root, q); });
}
function quizCloseComplete(root) {
  var card = (root.querySelector && root.querySelector(".chapter-quiz")) || (root.id === "chapterQuiz" ? root : null);
  if (card) card.hidden = true;
}
function quizExplainResultHtml(text, ideas, r) {
  if (!String(text).trim()) return "Write a sentence or two first \u2014 in your own words, no rush.";
  if (!ideas.length) return "No chapter summary to compare with yet \u2014 reread the chapter and try again in your own words.";
  var h = "";
  if (r.matched.length) h += "<strong>You mentioned:</strong> " + r.matched.map(quizEsc).join("; ") + ".";
  if (r.missing.length) h += (h ? " " : "") + "<strong>Worth revisiting in the chapter:</strong> " + r.missing.map(quizEsc).join("; ") + ".";
  return h + " Compare with the chapter text above \u2014 this word match is only a self-check hint.";
}
function quizExplainCheck(root) {
  var ta = root.querySelector("[data-explain-text]"), res = root.querySelector("[data-explain-result]");
  if (!ta || !res) return;
  var book = NTApp.state && NTApp.state.book, ch = NTApp.state && NTApp.state.ch;
  var ideas = explainIdeasFor(book, ch);
  var text = ta.value || ta.textContent || "";
  var r = scoreExplainBack(text, ideas);
  res.innerHTML = quizExplainResultHtml(text, ideas, r); res.hidden = false;
  if (res.focus) res.focus({ preventScroll: true });
}
NTApp.wireChapterQuiz = function (root) {
  if (!root || !root.querySelectorAll) return;
  if (!root.querySelectorAll("[data-quiz-choice]").length && !root.querySelector("[data-explain-text]")) return;
  root.querySelectorAll("[data-quiz-choice]").forEach(function (b) {
    b.addEventListener("click", function (e) { if (e && e.stopPropagation) e.stopPropagation(); quizAnswer(root, b); });
  });
  root.querySelectorAll("[data-quiz-retry]").forEach(function (b) {
    b.addEventListener("click", function (e) { if (e && e.stopPropagation) e.stopPropagation(); quizReset(root, b.getAttribute ? b.getAttribute("data-quiz-retry") : String(b.dataset.quizRetry)); });
  });
  root.querySelectorAll("[data-explain-check]").forEach(function (b) {
    b.addEventListener("click", function (e) { if (e && e.stopPropagation) e.stopPropagation(); quizExplainCheck(root); });
  });
};
NTApp._quizValidItem = quizValidItem;
NTApp._quizCompleteHtml = quizCompleteHtml;
