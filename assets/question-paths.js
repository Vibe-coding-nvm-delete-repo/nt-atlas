"use strict";
/* Question-first topic pathways (US-119): plain-word questions ("how do I
   forgive someone", "what does the Bible say about anxiety") map to a short
   curated reading path. Matching is whole-word/phrase on the typed text, so
   "hope" never fires inside "shopkeeper". Purely additive: word search and
   reference search in views-search.js are unchanged. */
window.NTApp = window.NTApp || {};
NTApp.TOPIC_PATHS = [
  {
    id: "comfort", label: "Comfort",
    match: ["comfort", "comforting", "comforted", "console", "consolation", "need comfort", "comfort me"],
    passages: [
      { book: "MAT", ch: 11, v: 28, why: "Jesus invites the weary and burdened to come and find rest in him." },
      { book: "JHN", ch: 14, v: 27, why: "Jesus leaves his peace with his friends and tells them not to let their hearts be troubled." },
      { book: "2CO", ch: 1, v: 3, why: "Paul calls God the Father of mercies and the God of all comfort." },
      { book: "ROM", ch: 8, v: 28, why: "Paul says God works all things together for good for those who love him." }
    ]
  },
  {
    id: "grief", label: "Grief & loss",
    match: ["grief", "grieving", "grieve", "grieves", "mourning", "mourn", "mourns", "bereaved", "lost someone", "someone died", "death in the family"],
    passages: [
      { book: "MAT", ch: 5, v: 4, why: "Jesus blesses those who mourn, saying they will be comforted." },
      { book: "JHN", ch: 11, v: 25, why: "At his friend's tomb Jesus says, 'I am the resurrection and the life.'" },
      { book: "1TH", ch: 4, v: 13, why: "Paul writes about grieving loved ones who have died, with hope." },
      { book: "REV", ch: 21, v: 4, why: "In the new creation God wipes every tear away, and death and mourning are no more." }
    ]
  },
  {
    id: "courage", label: "Courage when afraid",
    match: ["courage", "afraid", "fear", "fears", "fearing", "terrified", "scared", "brave", "boldness", "frightened"],
    passages: [
      { book: "MAT", ch: 14, v: 27, why: "Jesus walks toward the scared disciples: 'Take heart; it is I. Do not be afraid.'" },
      { book: "ROM", ch: 8, v: 31, why: "Paul asks, 'If God is for us, who can be against us?'" },
      { book: "2TI", ch: 1, v: 7, why: "Paul reminds Timothy that God gave a spirit not of fear but of power, love and self-control." },
      { book: "HEB", ch: 13, v: 6, why: "Hebrews quotes the confidence that says, 'The Lord is my helper; I will not fear.'" }
    ]
  },
  {
    id: "anxiety", label: "Anxiety & worry",
    match: ["anxiety", "anxious", "worried", "worry", "worries", "worrying", "stress", "stressed", "overwhelmed", "panic"],
    passages: [
      { book: "PHP", ch: 4, v: 6, why: "Paul says prayer with thanksgiving can replace anxious fretting." },
      { book: "MAT", ch: 6, v: 25, why: "Jesus tells his followers not to be anxious about food, drink or clothing." },
      { book: "1PE", ch: 5, v: 7, why: "Peter urges readers to cast all their anxieties on God, because he cares for them." },
      { book: "JHN", ch: 14, v: 27, why: "Jesus gives his peace and says, 'Let not your hearts be troubled, neither let them be afraid.'" }
    ]
  },
  {
    id: "hope", label: "Hope",
    match: ["hope", "hoping", "hopes", "hopeless", "hopeful hearts", "lost hope", "need hope"],
    passages: [
      { book: "ROM", ch: 15, v: 13, why: "Paul calls God 'the God of hope' who fills believers with joy and peace in believing." },
      { book: "HEB", ch: 6, v: 19, why: "Hebrews pictures hope as a sure and steadfast anchor for the soul." },
      { book: "ROM", ch: 8, v: 24, why: "Paul says we were saved in hope, and hope that is seen is not hope." },
      { book: "1PE", ch: 1, v: 3, why: "Peter praises God for a living hope through the resurrection of Jesus." }
    ]
  },
  {
    id: "forgiveness", label: "Forgiveness",
    match: ["forgive", "forgiving", "forgave", "forgiven", "forgiveness", "forgive someone", "how do i forgive", "cant forgive", "cannot forgive"],
    passages: [
      { book: "MAT", ch: 6, v: 14, why: "Jesus teaches that forgiving others is bound up with being forgiven by the Father." },
      { book: "COL", ch: 3, v: 13, why: "Paul urges believers to forgive one another as the Lord forgave them." },
      { book: "EPH", ch: 4, v: 32, why: "Paul urges kindness and tenderheartedness, forgiving one another as God forgave in Christ." },
      { book: "MAT", ch: 18, v: 22, why: "Jesus answers Peter's 'how often?' with 'seventy-seven times', refusing to keep count." }
    ]
  },
  {
    id: "guidance", label: "Guidance & decisions",
    match: ["guidance", "guide me", "guided", "direction", "decision", "decide", "what should i do", "way forward", "wisdom", "which path"],
    passages: [
      { book: "JAS", ch: 1, v: 5, why: "James says anyone lacking wisdom should ask God, who gives generously to all." },
      { book: "JHN", ch: 14, v: 6, why: "Jesus says, 'I am the way, and the truth, and the life.'" },
      { book: "JHN", ch: 16, v: 13, why: "Jesus promises the Spirit of truth will guide his followers into all the truth." },
      { book: "ROM", ch: 12, v: 2, why: "Paul urges renewed minds that can discern what God's will is." }
    ]
  },
  {
    id: "gratitude", label: "Gratitude",
    match: ["gratitude", "grateful", "thankful", "thankfulness", "thanks", "give thanks", "thank you god"],
    passages: [
      { book: "1TH", ch: 5, v: 18, why: "Paul says to give thanks in all circumstances, for this is God's will in Christ." },
      { book: "COL", ch: 3, v: 17, why: "Paul urges doing everything in Jesus' name, giving thanks to God through him." },
      { book: "PHP", ch: 4, v: 6, why: "Paul pairs prayer with thanksgiving as the answer to anxiety." },
      { book: "HEB", ch: 12, v: 28, why: "Hebrews urges grateful worship as God's people receive a kingdom that cannot be shaken." }
    ]
  },
  {
    id: "prayer", label: "Prayer",
    match: ["pray", "prayer", "prayers", "praying", "how to pray", "teach me to pray"],
    passages: [
      { book: "MAT", ch: 6, v: 9, why: "Jesus begins the Lord's Prayer, 'Our Father who art in heaven...'." },
      { book: "LUK", ch: 11, v: 1, why: "A disciple asks Jesus, 'Lord, teach us to pray', and Jesus teaches them." },
      { book: "ROM", ch: 8, v: 26, why: "Paul says the Spirit himself intercedes for us with groanings too deep for words." },
      { book: "JAS", ch: 5, v: 16, why: "James says the prayer of a righteous person has great power as it is working." }
    ]
  },
  {
    id: "strength", label: "Strength when weary",
    match: ["strength", "be strong", "stay strong", "weary", "tired", "exhausted", "weakness", "give up", "burnout", "burned out", "no strength"],
    passages: [
      { book: "MAT", ch: 11, v: 28, why: "Jesus invites all who labour and are heavy laden to come and find rest." },
      { book: "GAL", ch: 6, v: 9, why: "Paul urges believers not to grow weary in doing good, promising a harvest in due season." },
      { book: "2CO", ch: 12, v: 9, why: "Christ tells Paul his grace is sufficient and his power is made perfect in weakness." },
      { book: "HEB", ch: 12, v: 3, why: "Hebrews urges readers to consider Jesus, who endured the cross, so they will not grow weary." }
    ]
  }
];
function tpEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function tpTokens(text) {
  return String(text || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
}
function tpMatchScore(entry, tokens, joined) {
  var word = entry.indexOf(" ") < 0;
  if (word) return tokens.indexOf(entry) >= 0 ? 1 : 0;
  return (" " + joined + " ").indexOf(" " + entry + " ") >= 0 ? 2 : 0;
}
function tpTopicScore(topic, tokens, joined) {
  var score = 0;
  (topic.match || []).forEach(function (m) { score += tpMatchScore(m, tokens, joined); });
  return score;
}
/* Best-scoring topic for typed text; ties go to the topic listed first. */
NTApp.topicForInput = function (text) {
  var tokens = tpTokens(text);
  if (!tokens.length) return null;
  var joined = tokens.join(" "), best = null, bestScore = 0;
  NTApp.TOPIC_PATHS.forEach(function (t) {
    var s = tpTopicScore(t, tokens, joined);
    if (s > bestScore) { best = t; bestScore = s; }
  });
  return best;
};
NTApp.topicById = function (id) {
  for (var i = 0; i < NTApp.TOPIC_PATHS.length; i++) {
    if (NTApp.TOPIC_PATHS[i].id === id) return NTApp.TOPIC_PATHS[i];
  }
  return null;
};
function tpRefLabel(p) {
  if (NTApp.refText) return NTApp.refText(p.book, p.ch, p.v);
  var b = NTApp.bookById ? NTApp.bookById(p.book) : null;
  return (b ? b.name : p.book) + " " + p.ch + ":" + p.v;
}
function tpPassageOk(p) {
  if (!p || !NTApp.bookById || !NTApp.bookById(p.book)) return false;
  if (NTApp.verseExists) return !!NTApp.verseExists(p.book, p.ch, p.v);
  return true;
}
NTApp.topicChipsHtml = function () {
  var btns = NTApp.TOPIC_PATHS.map(function (t) {
    return "<button type='button' class='chip' data-topic='" + tpEsc(t.id) + "'>" + tpEsc(t.label) + "</button>";
  }).join("");
  return "<p class='muted' style='margin-bottom:2px'>I&rsquo;m looking for&hellip;</p>" +
    "<div class='pills' id='topicChips' role='group' aria-label='Topic pathways'>" + btns + "</div>";
};
NTApp.topicPanelHtml = function (topic) {
  if (!topic) return "";
  var items = "";
  (topic.passages || []).forEach(function (p) {
    if (!tpPassageOk(p)) return;
    items += "<li><button type='button' class='chip' data-tp='" + tpEsc(p.book + "|" + p.ch + "|" + p.v) + "'>" +
      tpEsc(tpRefLabel(p)) + "</button> <span>" + tpEsc(p.why) + "</span></li>";
  });
  if (!items) return "";
  return "<div class='card' style='margin:12px 0'><h3 style='margin-top:0'>For " + tpEsc(topic.label) +
    ", start here:</h3><ol style='margin:0;padding-left:20px'>" + items + "</ol>" +
    "<p class='muted'>Read in order — a short guided path. The word search below still works as before.</p></div>";
};
NTApp.topicPanelFor = function (text) {
  return NTApp.topicPanelHtml(NTApp.topicForInput(text));
};
function tpWirePassages(panel) {
  panel.querySelectorAll("[data-tp]").forEach(function (b) {
    if (b.dataset.tpWired) return;
    b.dataset.tpWired = "1";
    b.addEventListener("click", function () {
      var p = b.dataset.tp.split("|");
      if (NTApp.openBook) NTApp.openBook(p[0], +p[1], p[2] ? +p[2] : undefined);
    });
  });
}
NTApp.wireTopicPaths = function (root) {
  if (!root || !root.querySelector) return;
  var panel = root.querySelector("#topicPanel");
  if (!panel) return;
  var input = root.querySelector("#sq"), timer = null;
  function show(topic) {
    panel.innerHTML = NTApp.topicPanelHtml(topic);
    tpWirePassages(panel);
  }
  function showForInput() { show(NTApp.topicForInput(input ? input.value : "")); }
  root.querySelectorAll("[data-topic]").forEach(function (c) {
    if (c.dataset.topicWired) return;
    c.dataset.topicWired = "1";
    c.addEventListener("click", function () {
      show(NTApp.topicById(c.dataset.topic));
      try { panel.scrollIntoView({ block: "nearest" }); } catch (e) { /* headless/no layout */ }
    });
  });
  if (input && !input.dataset.topicWired) {
    input.dataset.topicWired = "1";
    input.addEventListener("input", function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(showForInput, 250);
    });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") showForInput(); });
  }
  var btn = root.querySelector("#sbtn");
  if (btn && !btn.dataset.topicWired) {
    btn.dataset.topicWired = "1";
    btn.addEventListener("click", showForInput);
  }
  showForInput();
};
