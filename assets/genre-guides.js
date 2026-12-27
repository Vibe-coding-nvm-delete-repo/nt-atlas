"use strict";
/* How-to-read guides per kind of writing (genre), shown at first encounter in the Reader.
   t = guide title; b = what this kind of text is, how to read it, common mistakes, NT examples.
   All wording is this app's own. GENRE_FOR_BOOK maps each book to its default guide;
   passage-level guides (parable, genealogy, household code, ...) are keyed in by the Reader. */
window.NTApp = window.NTApp || {};
NTApp.GENRE_GUIDES = {
parable: {t: "Parables",
 b: "A parable is a brief, vivid story Jesus tells to make one main point and invite a response, not a report of something that happened. Read it slowly: notice who the characters stand for, where the story turns, and what the teller expects the listener to do next. Let the story keep its single sharp edge instead of hunting for a meaning in every detail. Common mistakes include treating every character as a coded identity, pressing details the story never explains, and reading it as history or as general advice detached from Jesus' call to repent and trust him. Try Luke 15, where lost sheep, coin, and sons picture God's joy over sinners who return, and Matthew 13, where the sower parable warns that the same word meets different hearts."},
apocalyptic: {t: "Apocalyptic writing",
 b: "Apocalyptic writing unveils reality from heaven's side: God is on his throne, evil is real but limited, and the end is certain even when the present is painful. Read for the main claim and the comfort it gives persecuted readers, not for a coded timetable. Images drawn from older Scripture (beasts, horns, Babylon, great cities) carry earlier meanings with them, so follow those echoes before inventing new ones. Counting every number or matching every symbol to a modern headline is a common mistake, as is reading the book as bare futuristic prediction while skipping its letters to seven real churches. Try Revelation 4-5, where worship in heaven steadies earthly fear, and Revelation 13, where beast imagery warns God's people not to bow to power that demands worship."},
epistle: {t: "Letters (epistles)",
 b: "A New Testament letter is occasional writing: a named sender answers a real church's real problems, so read it as one side of a conversation. Find the opening greeting and thanksgiving, then follow the argument step by step - a command usually rests on a reason given just before it. Letters mix teaching, correction, news, and personal requests, so do not squeeze every sentence into a timeless system or lift single lines away from the situation that prompted them. Another common mistake is importing your own church's habits into theirs. Read a letter's closing requests and greetings too; they often show what the teaching was meant to change in that church's daily life together. Try Romans 12-15, where wide teaching about mercy lands in concrete welcome and disagreement, and Philemon, a whole letter built around one urgent appeal for a runaway brother."},
"acts-speech": {t: "Acts speeches",
 b: "Speeches in Acts are Luke's record of sermons shaped for particular hearers: Jerusalem crowds, a hostile council, educated Athenians, or a king on trial. Read each one by asking three questions: who is listening, what Scripture or shared assumption does the speaker start from, and what response is being urged? The same gospel is argued differently each time, so compare the openings and the closings rather than forcing every speech into one outline. Common mistakes include treating Luke's summaries as word-for-word transcripts and copying a speech's tactics (or its sharp accusations) without its audience. Try Acts 2, Peter arguing from Joel and the Psalms to a convicted Jerusalem crowd, and Acts 17, Paul starting from an altar to an unknown god with Athenian philosophers."},
"narrative-history": {t: "Acts and narrative history",
 b: "Acts tells connected history: the Spirit sends witnesses from Jerusalem to Rome, and Luke selects, orders, and sometimes summarises events to show that pattern unfolding. Read for sequence and cause - who travels, who resists, who believes, and what door opens next - while remembering that a true summary can still leave details out. Common mistakes include treating every episode as a pattern every believer must repeat, and reading narrative appearances of trouble as promises that obedience removes trouble. Also notice the repeated summaries of growth and opposition; Luke uses them as signposts showing the word spreading despite every attempt to stop it. Try Acts 8, where Philip's road to the Ethiopian official shows the gospel crossing boundaries, and Acts 13-14, where Paul and Barnabas preach, are opposed, and keep going despite rejection."},
gospel: {t: "Gospels",
 b: "A Gospel is a shaped account of Jesus' words and deeds, written so readers will trust him; Matthew, Mark, Luke, and John each select and arrange material for their own aims. Read a whole episode before drawing conclusions, notice what each writer places first, repeats, or leaves out, and let differences between accounts be emphasis rather than contradiction. Common mistakes include harmonising all four into one flat timeline too quickly, reading Jesus' teaching as advice detached from his person, and assuming an episode's order in one Gospel must match another's. Try John 20, where the evangelist states his purpose - that readers may believe - and Matthew 5-7, where Jesus' kingdom teaching shows what trust in him looks like lived out."},
"wisdom-poetry": {t: "Wisdom and poetry",
 b: "Wisdom and poetry speak in short, memorable lines that picture life as it truly is before God, often in pairs that restate, contrast, or build on each other. Read slowly, aloud if you can: ask whether a line is a proverb about how life usually works, a prayer, a praise song, or a lament, and do not turn picture language into flat statements or promises. Poetry also voices feelings honestly, so complaint and joy can both be faithful responses. Common mistakes include claiming every proverb as a guaranteed outcome and flattening Hebrew-style repetition into mere redundancy. Try Jude 1:24-25, a short doxology that works like a psalm of praise, and the heavenly song of Revelation 4-5."},
genealogy: {t: "Genealogies",
 b: "A genealogy is a family list that carries a theological claim: Jesus belongs to Abraham's and David's line, and through studied names, women, exiles, and gaps the writer shows how God's promises reach him. Read for structure before names: count the generations, mark the named turning points, and notice who is included or passed over. Luke 3 runs the line backward to Adam and traces it through Nathan rather than Solomon, so expecting the two lists to match name for name is a common mistake; so is skipping the lists as useless filler. When a name surprises you, pause and ask what old story it recalls, because the writer may be pointing back to grace inside a messy history. Try Matthew 1, with its three sets of fourteen and its surprising inclusions, and Luke 3, where the line widens to all humanity."},
"household-code": {t: "Household codes",
 b: "A household code is a short pattern of mutual duties for home and family life, written for households that included wives, husbands, children, parents, slaves, and masters. Read the whole pattern before lifting one line: commands to one group are balanced by responsibilities laid on another, and everything sits inside the larger teaching about Christ, the church, love, and respect. Common mistakes include quoting one side as a standalone rule, treating first-century household structures as if they were the point rather than the setting, and missing that masters and parents receive some of the sharpest warnings. Try Ephesians 5-6, where household duties flow from mutual submission and life in the Spirit, and Colossians 3, where the same pattern is repeated with forgiveness close by."},
"legal-cultural": {t: "Hard passages about law and custom",
 b: "Some passages give rulings for situations shaped by custom, worship practice, courts, meals, dress, or church order, so the first task is hearing the actual question being answered. Ask what practice is assumed, what abuse or confusion prompted the ruling, and which parts state a lasting principle and which parts apply it in local terms. Common mistakes include turning every local application into a universal law, and dismissing a ruling as mere culture without asking what good it was protecting. Where two rulings seem to pull in opposite directions, reread the surrounding argument in full; the tension usually teaches what the writer valued most there. Try 1 Corinthians 11, where head-covering practice is argued from creation, custom, and mutual honour, and 1 Corinthians 14, where speaking in church is ordered for love and intelligibility rather than preference."}
};
/* Default genre per book (all 27). Passage-level genres above are hooked by chapter in the Reader. */
NTApp.GENRE_FOR_BOOK = {
MAT: "gospel", MRK: "gospel", LUK: "gospel", JHN: "gospel",
ACT: "narrative-history",
ROM: "epistle", "1CO": "epistle", "2CO": "epistle", GAL: "epistle", EPH: "epistle",
PHP: "epistle", COL: "epistle", "1TH": "epistle", "2TH": "epistle", "1TI": "epistle",
"2TI": "epistle", TIT: "epistle", PHM: "epistle", HEB: "epistle", JAS: "epistle",
"1PE": "epistle", "2PE": "epistle", "1JN": "epistle", "2JN": "epistle", "3JN": "epistle",
JUD: "epistle",
REV: "apocalyptic"
};
/* Passage-level genres hooked by chapter in the Reader (representative teaching chapters per genre). */
NTApp.GENRE_FOR_CHAPTER = {
"MAT|1": "genealogy", "LUK|3": "genealogy",
"MAT|13": "parable", "MRK|4": "parable", "LUK|15": "parable",
"ACT|2": "acts-speech", "ACT|7": "acts-speech", "ACT|13": "acts-speech", "ACT|17": "acts-speech",
"EPH|5": "household-code", "COL|3": "household-code", "1PE|2": "household-code",
"1CO|11": "legal-cultural", "ACT|15": "legal-cultural",
"REV|4": "wisdom-poetry"
};
function genreGuideEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c];
  });
}
NTApp.genreGuideHtml = function (key) {
  var g = NTApp.GENRE_GUIDES[key];
  if (!g) return "";
  return "<details class='card genre-guide'><summary><b>How to read " + genreGuideEsc(g.t.charAt(0).toLowerCase() + g.t.slice(1)) + " — guide</b></summary>" +
    "<p><b>" + genreGuideEsc(g.t) + ".</b> " + genreGuideEsc(g.b) + "</p></details>";
};
