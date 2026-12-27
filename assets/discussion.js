"use strict";
/* US-116 discussion mode: group-friendly chapter questions in a bottom sheet
   for passing one phone around the circle. EPIC.md US-116 -- one large-text
   question at a time is the ideal; this slice delivers the group-facing
   panel half: NTApp.openDiscussion() lists the current chapter's questions
   (NTApp.state) in large text, each with a "Jump to verse" button that
   closes the sheet, focuses the anchored verse in #chapterText and scrolls
   it into view, so the group can look at the passage together. Chapters
   without a curated set fall back to generic observation questions anchored
   at verse 1. Dialog housekeeping mirrors comfort.js: role=dialog +
   aria-modal, Tab trapped among sheet buttons, Escape and backdrop /
   outside clicks close, focus returns to the element that opened the sheet.
   Z-order 9100/9101 sits below the shortcuts dialog (10000), matching
   comfort.js. The Discuss button is self-wired into the read view nav row
   (the row holding #prevCh / #speakBtn): a guarded, idempotent
   MutationObserver rooted at #chapterText's #view-read ancestor re-appends
   it after views-read re-renders, which replaces #chapterText itself, so
   observing #chapterText alone would miss the replacement. All buttons are
   at least 44px tall (48px in the sheet and nav row).
   API: NTApp.DISCUSSION_QS, NTApp.openDiscussion(), NTApp.closeDiscussion(),
   NTApp.isDiscussionOpen(), NTApp.wireDiscussion(),
   NTApp.discussionPanelHtml([book, ch]). */
window.NTApp = window.NTApp || {};

var DISCUSSION_CSS = "#discussionBackdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9100}"
  + "#discussionSheet{position:fixed;left:0;right:0;bottom:0;z-index:9101;max-height:82vh;overflow:auto;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25)}"
  + "#discussionSheet .discussion-item{border-top:1px solid var(--line,#e6e6ea);padding:14px 0}"
  + "#discussionSheet .discussion-q{font-size:1.35rem;line-height:1.5;margin:0 0 8px}"
  + "#discussionSheet .discussion-ref{font-weight:700;margin:0 0 8px}"
  + "#discussionSheet .discussion-act{min-height:48px;min-width:48px;padding:10px 16px;margin:2px 6px 2px 0;font:inherit;font-size:1.05rem;cursor:pointer}"
  + "#discussionSheet[hidden],#discussionBackdrop[hidden]{display:none!important}"
  + ".discussion-readbtn{min-height:48px;min-width:48px}"
  + "@media print{#discussionBtn,#discussionSheet,#discussionBackdrop{display:none!important}}";

var DISCUSSION_QS = {
  "JHN|1": [
    { q: "John opens by calling Jesus the Word, with God and as God. What difference does that make to how you read everything that follows?", verse: 1 },
    { q: "Verse 14 says the Word became flesh and dwelt among us, full of grace and truth. Where do you most need grace and truth together?", verse: 14 },
    { q: "John the Baptist calls Jesus the Lamb of God who takes away the sin of the world. What would that have meant to his first hearers?", verse: 29 },
    { q: "Nathanael goes from suspicion to confession in this chapter. What opened the way for his trust?", verse: 51 }
  ],
  "JHN|3": [
    { q: "Jesus tells Nicodemus that no one can see the kingdom without being born again. What questions does Nicodemus ask, and what is Jesus really teaching him?", verse: 3 },
    { q: "The wind blows where it chooses, Jesus says of the Spirit. Where have you seen God at work in ways you could not control or predict?", verse: 8 },
    { q: "John 3:16 is probably the most quoted verse in the Bible. Read it slowly here: who does God say he loves, and what is he giving?", verse: 16 },
    { q: "Jesus says he came not to condemn the world but that the world might be saved through him. How does that shape how we speak of judgment?", verse: 17 }
  ],
  "ROM|8": [
    { q: "Paul opens with no condemnation for those in Christ Jesus. What does that promise answer in a believer's daily guilt or fear?", verse: 1 },
    { q: "Paul calls present suffering not worth comparing with the glory to be revealed. How is that honest rather than dismissive of pain?", verse: 18 },
    { q: "All things work together for good for those who love God. What does Paul mean by good here, as verse 29 explains it?", verse: 28 },
    { q: "Paul ends by asking what can separate us from God's love, and answers: nothing. Which threat in the list feels closest to undoing you?", verse: 38 }
  ],
  "MAT|5": [
    { q: "The first blessing is for the poor in spirit, for theirs is the kingdom. What kind of poverty of spirit does Jesus bless?", verse: 3 },
    { q: "Jesus blesses peacemakers, not peacekeepers. What is the difference, and where is peacemaking needed near you?", verse: 9 },
    { q: "You are the light of the world, Jesus says, and a city on a hill cannot be hidden. What would it mean for this group to be visible in that way?", verse: 14 },
    { q: "Love your enemies and pray for those who persecute you. How is that possible, and what does it grow in us?", verse: 44 }
  ],
  "MAT|11": [
    { q: "John the Baptist, in prison, sends to ask if Jesus is the one. How does Jesus answer him, and how does he answer doubt today?", verse: 3 },
    { q: "Jesus compares his generation to children who will not dance or mourn. What keeps people unmoved by both joy and warning?", verse: 17 },
    { q: "Come to me, all who labour and are heavy laden, and I will give you rest. What picture of Jesus does this invitation give?", verse: 28 },
    { q: "Take my yoke upon you and learn from me, for I am gentle and lowly in heart. How does Jesus' yoke differ from the burdens he lifts?", verse: 29 }
  ],
  "PHP|4": [
    { q: "Paul writes rejoice in the Lord from prison. What makes joy possible when circumstances do not change?", verse: 4 },
    { q: "Do not be anxious, Paul says, but in everything by prayer and supplication with thanksgiving. What changes when thanks joins the prayer?", verse: 6 },
    { q: "I have learned to be content in hunger and in plenty, Paul says. What have you had to learn rather than receive?", verse: 11 },
    { q: "I can do all things through him who strengthens me. What is Paul actually talking about in context?", verse: 13 }
  ],
  "ACT|2": [
    { q: "At Pentecost the Spirit comes with wind and tongues of fire, and each hears in his own language. What does that say about who the gospel is for?", verse: 2 },
    { q: "Peter stands with the eleven and preaches to the crowd. What emboldened him, and what did he stand on?", verse: 14 },
    { q: "Cut to the heart, the crowd asks what they shall do. What is Peter's answer, and what changed that day?", verse: 37 },
    { q: "The believers devoted themselves to teaching, fellowship, breaking of bread and prayers. Which of these does our group practise least?", verse: 42 }
  ],
  "LUK|15": [
    { q: "Jesus tells of a shepherd who leaves ninety-nine sheep to seek one lost. How does that challenge our counting of who matters?", verse: 4 },
    { q: "The father runs to the returning son and embraces him before any speech. What does the running show about God?", verse: 20 },
    { q: "The elder brother stands outside angry. Where do you recognise yourself in him?", verse: 25 },
    { q: "Son, you are always with me, and all that is mine is yours. What is the father offering the elder son, and us?", verse: 31 }
  ],
  "JHN|15": [
    { q: "I am the true vine, says Jesus, and the Father is the vinedresser. What does abiding look like in an ordinary week?", verse: 1 },
    { q: "Apart from me you can do nothing, yet the branch that abides bears much fruit. Where have you seen fruit grow without striving?", verse: 5 },
    { q: "This is my commandment, that you love one another as I have loved you. How is Jesus' love the measure and the model?", verse: 12 },
    { q: "You did not choose me, but I chose you and appointed you to bear fruit. How do choosing and abiding fit together?", verse: 16 }
  ],
  "1CO|13": [
    { q: "Love is patient and kind, Paul says, and is not arrogant or rude. Which line in this portrait describes love you find hardest?", verse: 4 },
    { q: "Love bears all things, believes all things, hopes all things, endures all things. What do these verbs ask of a group under pressure?", verse: 7 },
    { q: "Now we see in a mirror dimly, but then face to face. How should knowing partly shape how we listen to each other?", verse: 12 },
    { q: "Faith, hope and love abide, and the greatest of these is love. Why does Paul rank love first?", verse: 13 }
  ]
};
var DISCUSSION_GENERIC = [
  { q: "What stood out to you most in this chapter, and why that verse or moment?", verse: 1 },
  { q: "What does this chapter show about God, and how does it challenge a smaller picture of him?", verse: 1 },
  { q: "Who in this chapter responds to God, and how? Who resists, and why?", verse: 1 },
  { q: "What is one thing from this chapter you could pray about or act on this week?", verse: 1 }
];
var discussionSheetEl = null;
var discussionBackdropEl = null;
var discussionReturnEl = null;
var discussionWired = false;
var discussionObserver = null;
var discussionObsTimer = null;

function discussionEsc(s) {
  return typeof NTApp.esc === "function" ? NTApp.esc(s) : String(s == null ? "" : s);
}
function discussionIcon(name, label) {
  if (!name || typeof NTApp.icon !== "function") return label;
  return NTApp.icon(name) + " " + label;
}
function discussionBookName(id) {
  var book = typeof NTApp.bookById === "function" ? NTApp.bookById(id) : null;
  return book && book.name ? book.name : id;
}
function discussionRefText(book, ch, v) {
  if (typeof NTApp.refText === "function") return NTApp.refText(book, ch, v);
  return discussionBookName(book) + " " + ch + ":" + v;
}
function discussionCurChapter(book, ch) {
  var st = NTApp.state || {};
  return {
    book: book || st.book || "JHN",
    ch: Math.max(1, +ch || +st.ch || 1)
  };
}
function discussionVerseOf(entry) {
  if (!entry) return 0;
  var v = Number.isInteger(+entry.verse) ? +entry.verse : NaN;
  if (!Number.isInteger(v)) v = Number.isInteger(+entry.v) ? +entry.v : 0;
  return v >= 1 ? v : 0;
}
function discussionEntryOk(entry, book, ch) {
  if (!entry || typeof entry.q !== "string" || !entry.q.trim()) return false;
  var v = discussionVerseOf(entry);
  if (!v) return false;
  if (typeof NTApp.verseExists === "function") return !!NTApp.verseExists(book, ch, v);
  return true;
}
function discussionQuestionsFor(book, ch) {
  var cur = discussionCurChapter(book, ch);
  var set = DISCUSSION_QS[cur.book + "|" + cur.ch] || DISCUSSION_GENERIC;
  return set.filter(function (e) { return discussionEntryOk(e, cur.book, cur.ch); });
}
function discussionItemHtml(book, ch, entry, idx) {
  var v = discussionVerseOf(entry);
  var ref = discussionRefText(book, ch, v);
  var data = "data-discussion-act='jump' data-discussion-book='" + book +
    "' data-discussion-ch='" + ch + "' data-discussion-verse='" + v + "'";
  return "<section class='discussion-item'><p class='discussion-q'>" + (idx + 1) + ". " +
    discussionEsc(entry.q) + "</p><p class='discussion-ref'>" + discussionEsc(ref) + "</p>" +
    "<button type='button' class='btn tonal discussion-act' " + data + " aria-label='" +
    discussionEsc("Jump to " + ref) + "'>Jump to verse</button></section>";
}
function discussionPanelHtml(book, ch) {
  var cur = discussionCurChapter(book, ch);
  var qs = discussionQuestionsFor(cur.book, cur.ch);
  var items = qs.map(function (e, i) { return discussionItemHtml(cur.book, cur.ch, e, i); }).join("");
  if (!items) items = "<p class='discussion-q'>No questions could be prepared for this chapter.</p>";
  var note = DISCUSSION_QS[cur.book + "|" + cur.ch]
    ? "Pass the phone around, read a question in large text, then jump to its verse and read it together."
    : "No prepared set for this chapter yet, so here are generic observation questions. Pass the phone around and jump to verse 1 to begin.";
  return "<div class='row' style='align-items:center;justify-content:space-between'>" +
    "<h2 id='discussionSheetTitle' style='margin:0'>Discuss " + discussionEsc(discussionBookName(cur.book) + " " + cur.ch) + "</h2>" +
    "<button type='button' class='btn tonal discussion-act' data-discussion-act='close'>" +
    discussionIcon("check", "Close") + "</button></div>" +
    "<p class='muted' style='font-size:1.05rem'>" + note + "</p>" + items;
}
function discussionChapterEl() {
  return (typeof document !== "undefined" && document.getElementById) ? document.getElementById("chapterText") : null;
}
function discussionReadBtn() {
  return (typeof document !== "undefined" && document.getElementById) ? document.getElementById("discussionBtn") : null;
}
function discussionSetExpanded(open) {
  var btn = discussionReadBtn();
  if (btn && btn.setAttribute) btn.setAttribute("aria-expanded", open ? "true" : "false");
}
function discussionNavHost() {
  if (typeof document === "undefined" || !document.getElementById) return null;
  var ids = ["prevCh", "speakBtn", "markReadBtn"];
  for (var i = 0; i < ids.length; i++) {
    var anchor = document.getElementById(ids[i]);
    if (anchor && anchor.parentNode && anchor.parentNode.appendChild) return anchor.parentNode;
  }
  var view = document.getElementById("view-read");
  if (view && view.appendChild) return view;
  var chapter = discussionChapterEl();
  if (chapter && chapter.parentNode && chapter.parentNode.appendChild) return chapter.parentNode;
  return null;
}
function discussionEnsureReadButton() {
  if (typeof document === "undefined" || !document.createElement) return false;
  if (discussionReadBtn()) return true;
  if (!discussionChapterEl()) return false;
  var host = discussionNavHost();
  if (!host) return false;
  var btn = document.createElement("button");
  btn.type = "button";
  btn.id = "discussionBtn";
  btn.className = "btn tonal discussion-readbtn no-print";
  btn.setAttribute("aria-label", "Discuss this chapter in a group");
  btn.setAttribute("aria-haspopup", "dialog");
  btn.setAttribute("aria-expanded", discussionIsOpen() ? "true" : "false");
  btn.setAttribute("aria-controls", "discussionSheet");
  btn.innerHTML = discussionIcon("users", "Discuss");
  btn.addEventListener("click", function (e) { if (e && e.stopPropagation) e.stopPropagation(); discussionOpen(); });
  var sp = document.getElementById("speakBtn"); if (sp && sp.parentNode === host) host.insertBefore(btn, sp.nextSibling); else host.appendChild(btn);
  return true;
}
function discussionObserverRoot() {
  var el = discussionChapterEl();
  while (el) {
    if (el.id === "view-read") return el;
    el = el.parentNode;
  }
  if (typeof document !== "undefined" && document.getElementById) {
    var view = document.getElementById("view-read");
    if (view) return view;
  }
  return (typeof document !== "undefined" && document.body) ? document.body : null;
}
function discussionOnMutations() {
  if (discussionObsTimer) return;
  var run = function () {
    discussionObsTimer = null;
    discussionEnsureReadButton();
  };
  if (typeof setTimeout === "function") discussionObsTimer = setTimeout(run, 0);
  else run();
}
function discussionEnsureObserver() {
  if (discussionObserver || typeof MutationObserver === "undefined") return false;
  var root = discussionObserverRoot();
  if (!root) return false;
  try {
    discussionObserver = new MutationObserver(discussionOnMutations);
    discussionObserver.observe(root, { childList: true, subtree: true });
  } catch (e) {
    discussionObserver = null;
    return false;
  }
  return true;
}
function discussionFocusVerseEl(el) {
  if (!el) return false;
  var focused = false;
  if (typeof el.focus === "function") {
    try { el.focus({ preventScroll: true }); focused = true; }
    catch (e1) { try { el.focus(); focused = true; } catch (e2) { focused = false; } }
  }
  if (typeof el.scrollIntoView === "function") {
    try { el.scrollIntoView({ block: "center" }); }
    catch (e3) { try { el.scrollIntoView(); } catch (e4) { /* older browser or mock */ } }
  }
  return focused;
}
function discussionJump(book, ch, verse) {
  var v = +verse;
  if (!book || !v) return false;
  discussionClose(false);
  var cur = discussionCurChapter();
  if (cur.book === book && cur.ch === +ch && typeof document !== "undefined" && document.querySelector) {
    var el = document.querySelector("#chapterText .v[data-v='" + v + "']");
    if (el) return discussionFocusVerseEl(el);
  }
  if (typeof NTApp.openBook === "function") {
    NTApp.openBook(book, +ch, v);
    return true;
  }
  return false;
}
function discussionActOf(target) {
  var el = target;
  while (el && el !== discussionSheetEl) {
    if (el.dataset && el.dataset.discussionAct) return el;
    el = el.parentNode;
  }
  return null;
}
function discussionOnSheetClick(e) {
  if (!e || !e.target) return;
  var btn = discussionActOf(e.target);
  if (!btn) return;
  if (e.preventDefault) e.preventDefault();
  if (btn.dataset.discussionAct === "close") { discussionClose(true); return; }
  if (btn.dataset.discussionAct === "jump") {
    discussionJump(btn.dataset.discussionBook, +btn.dataset.discussionCh, +btn.dataset.discussionVerse);
  }
}
function discussionIsOpen() { return !!(discussionSheetEl && !discussionSheetEl.hidden); }
function discussionClose(returnFocus) {
  if (discussionSheetEl) discussionSheetEl.hidden = true;
  if (discussionBackdropEl) discussionBackdropEl.hidden = true;
  discussionSetExpanded(false);
  if (!returnFocus) return;
  var target = (discussionReturnEl && discussionReturnEl.focus) ? discussionReturnEl : discussionReadBtn();
  if (target && target.focus) target.focus();
}
function discussionOpen() {
  if (!discussionEnsureEls()) return false;
  discussionReturnEl = document.activeElement || null;
  discussionSheetEl.innerHTML = discussionPanelHtml();
  discussionBackdropEl.hidden = false;
  discussionSheetEl.hidden = false;
  discussionSetExpanded(true);
  var btns = discussionSheetEl.querySelectorAll ? discussionSheetEl.querySelectorAll("button") : [];
  if (btns[0] && btns[0].focus) btns[0].focus();
  return true;
}
function discussionTrapTab(e) {
  var btns = discussionSheetEl && discussionSheetEl.querySelectorAll
    ? discussionSheetEl.querySelectorAll("button") : [];
  var visible = [];
  for (var i = 0; i < btns.length; i++) {
    if (!btns[i].hidden && !btns[i].disabled) visible.push(btns[i]);
  }
  if (!visible.length) return;
  var first = visible[0], last = visible[visible.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function discussionOnKeydown(e) {
  if (!discussionIsOpen() || !e) return;
  if (e.key === "Escape") {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    discussionClose(true);
    return;
  }
  if (e.key === "Tab") discussionTrapTab(e);
}
function discussionInsideSheet(target) {
  var el = target;
  while (el) {
    if (el === discussionSheetEl || el === discussionBackdropEl) return true;
    el = el.parentNode;
  }
  return false;
}
function discussionOnDocClick(e) {
  if (!discussionIsOpen() || !e || !e.target) return;
  if (discussionInsideSheet(e.target)) return;
  discussionClose(false);
}
function discussionEnsureStyle() {
  if (document.getElementById("discussionStyle")) return true;
  var el = document.createElement("style");
  el.id = "discussionStyle";
  el.type = "text/css";
  el.textContent = DISCUSSION_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function discussionEnsureEls() {
  if (discussionSheetEl && discussionBackdropEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  discussionEnsureStyle();
  discussionBackdropEl = document.createElement("div");
  discussionBackdropEl.id = "discussionBackdrop";
  discussionBackdropEl.className = "discussion-backdrop";
  discussionBackdropEl.setAttribute("aria-hidden", "true");
  discussionBackdropEl.hidden = true;
  discussionBackdropEl.addEventListener("click", function () { discussionClose(true); });
  discussionSheetEl = document.createElement("div");
  discussionSheetEl.id = "discussionSheet";
  discussionSheetEl.className = "discussion-sheet";
  discussionSheetEl.setAttribute("role", "dialog");
  discussionSheetEl.setAttribute("aria-modal", "true");
  discussionSheetEl.setAttribute("aria-labelledby", "discussionSheetTitle");
  discussionSheetEl.hidden = true;
  discussionSheetEl.addEventListener("click", discussionOnSheetClick);
  document.body.appendChild(discussionBackdropEl);
  document.body.appendChild(discussionSheetEl);
  return true;
}
function discussionWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!discussionEnsureEls()) return false;
  discussionEnsureReadButton();
  discussionEnsureObserver();
  if (discussionWired) return true;
  discussionWired = true;
  document.addEventListener("click", discussionOnDocClick, false);
  document.addEventListener("keydown", discussionOnKeydown, false);
  return true;
}
NTApp.DISCUSSION_QS = DISCUSSION_QS;
NTApp.openDiscussion = discussionOpen;
NTApp.closeDiscussion = function () { discussionClose(true); };
NTApp.isDiscussionOpen = discussionIsOpen;
NTApp.wireDiscussion = discussionWire;
NTApp.discussionPanelHtml = discussionPanelHtml;
NTApp.discussionQuestionsFor = discussionQuestionsFor;
if (typeof document !== "undefined") {
  if (document.body) discussionWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", discussionWire);
}
