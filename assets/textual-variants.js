"use strict";
/* Textual-variant cards (US-021). Original wording, mainstream textual criticism in plain words:
   what the earliest manuscripts show, why longer or shorter readings arose, whether this
   translation (BSB) follows the earliest copies here, and whether any doctrine hinges on
   the variant. Each w states that last point in its final sentence.
   NTApp.TEXT_VARIANTS is keyed "BOOK|chapter|startVerse" of the Reader SECTION that contains
   the variant passage (the containing section start, same keying as NTApp.VERSE_NOTES),
   validated against NTApp.sections(), so a passage mid-section is keyed by its section start.
   t = short title; w = what differs between manuscripts, in plain words; r = refs ("Book Ch:V"
   or "Book Ch:V-V") whose endpoints resolve in nt-data.js (for a verse BSB leaves out, r cites
   the verses bracketing it).
   NTApp.variantHtml(book, ch, v) returns "" or an escaped card for the containing section.
   When NTApp.variantArt(key) is present and returns an <img> (currently MRK|16|9), the
   card includes that art in a <figure> with a visible concept-illustration caption;
   otherwise the card text is unchanged. */
window.NTApp = window.NTApp || {};
NTApp.TEXT_VARIANTS = {
  "MRK|16|9": {
    t: "The longer ending of Mark (16:9-20)",
    w: "The earliest complete copies of Mark, Sinaiticus and Vaticanus, end the Gospel at verse 8, 'for they were afraid'. Verses 9-20 appear in most later copies, and two different shorter endings also occur in some of them. The longer ending reads like a summary drawn from the appearances told in the other Gospels, added so copies would not seem to stop abruptly. This translation prints verses 9-20. The resurrection does not hinge on this ending: the empty tomb and appearances are told in all four Gospels without it.",
    r: ["Mark 16:9-20"]
  },
  "JHN|8|1": {
    t: "The woman caught in adultery (John 7:53-8:11)",
    w: "This story is missing from the earliest copies of John, and in some later copies it moves to a different place, even into Luke. Its vocabulary fits Luke more than John, and early writers on John pass over it for centuries. This translation prints it in John, where many readers value its picture of mercy. No teaching of Jesus about forgiveness or judgment stands or falls with this one story, whose theme is also carried elsewhere.",
    r: ["John 7:45-52", "John 8:1-11"]
  },
  "JHN|5|1": {
    t: "The angel at the pool (John 5:3b-4)",
    w: "Later copies add words explaining that an angel stirred the water and the first person in was healed. Those words are absent from the earliest copies, and this translation follows them, leaving verse 4 out here; the explanation seems to have grown out of the waiting crowd in verse 3. The man's healing in verses 5-9 is told either way, and no teaching depends on the angel explanation.",
    r: ["John 5:3", "John 5:5-9"]
  },
  "JHN|1|14": {
    t: "'Only Son' or 'only God' (John 1:18)",
    w: "Copies differ over one phrase: the earliest papyri read 'the only God', most later copies read 'the only Son'. This translation reads 'the one and only Son, who is Himself God', keeping both thoughts in one sentence. The change likely came from scribes fitting the phrase to familiar language about the Son. John's opening already calls the Word God (verse 1), and Thomas calls Jesus God later (20:28), so the doctrine does not hinge on this phrase alone.",
    r: ["John 1:14-18", "John 20:28"]
  },
  "ACT|8|26": {
    t: "The eunuch's confession (Acts 8:37)",
    w: "After the eunuch asks what prevents baptism, later copies add verse 37, in which he confesses faith in Jesus before Philip baptizes him. That verse is absent from the earliest copies, and this translation follows them. It was probably added because early churches wanted a baptismal confession, like the one in Romans 10:9, stated at the font. The eunuch's belief and baptism in verses 36-39 are clear without it.",
    r: ["Acts 8:36", "Acts 8:38-39", "Romans 10:9"]
  },
  "LUK|22|39": {
    t: "An angel and sweat like drops of blood (Luke 22:43-44)",
    w: "Some of the earliest copies, notably P75 and Vaticanus, omit these two verses, while other early copies and writers, including Irenaeus, have them. This translation prints them. The verses may have been dropped by scribes uneasy about Jesus needing strengthening, or added by scribes wanting that comfort stated. Jesus praying in anguish and trusting the Father is told in verses 39-42 either way.",
    r: ["Luke 22:39-44"]
  },
  "ROM|16|21": {
    t: "A repeated grace at Romans 16:24",
    w: "Verse 24, 'The grace of our Lord Jesus Christ be with you', is absent from the earliest copies. It repeats the grace of verse 20 and looks like a copyist's closing touch, added after Romans 15:33 ends with a similar grace. This translation follows the earliest copies, moving from verse 23 to the doxology in verse 25. Paul's greetings and his closing praise stand unchanged.",
    r: ["Romans 16:20-27"]
  },
  "1JN|5|1": {
    t: "The heavenly witnesses (1 John 5:7-8)",
    w: "Later copies add a clause about three witnesses in heaven, the Father, the Word and the Holy Spirit. That clause is absent from every early Greek copy; it began in Latin copies and entered a few late Greek copies only near the invention of printing. This translation follows the earliest Greek text, so verse 7 says three testify and verse 8 names the Spirit, the water and the blood. The letter's claim that Jesus is God's Son comes from the whole letter, not from the added clause.",
    r: ["1 John 5:7-8"]
  },
  "MAT|18|10": {
    t: "'Son of Man came to save the lost' (Matthew 18:11)",
    w: "Later copies add a sentence here, 'For the Son of Man came to save the lost', echoing Luke 19:10. The earliest copies do not have it, and this translation follows them. It looks like a scribe's bridge into the parable of the lost sheep in verse 12. Jesus seeking the lost is the parable's own point, stated again in verse 14.",
    r: ["Matthew 18:10", "Matthew 18:12-14"]
  },
  "MRK|15|21": {
    t: "A fulfilled Scripture at Mark 15:28",
    w: "Some copies add a line after verse 27 saying a Scripture was fulfilled, 'he was numbered with the transgressors'. The earliest copies, including Sinaiticus and Vaticanus, do not have the line, and this translation follows them. It appears copied across from Luke 22:37. Mark still presents Jesus dying between two outlaws in verses 27 and 32 without it.",
    r: ["Mark 15:27", "Mark 15:29-32"]
  },
  "LUK|23|26": {
    t: "'Father, forgive them' (Luke 23:34)",
    w: "Some of the earliest copies omit Jesus' words 'Father, forgive them, for they do not know what they are doing', though the words appear in other very early copies too. This translation prints them. Scribes may have dropped a saying that seemed to excuse the executioners, or added it from Stephen's similar prayer in Acts 7:60. Forgiveness as Jesus' way is taught across Luke and Acts either way.",
    r: ["Luke 23:33-35", "Acts 7:60"]
  },
  "ACT|15|30": {
    t: "Silas stays in Antioch (Acts 15:34)",
    w: "Verse 34 says Silas thought it best to remain in Antioch. The earliest copies, including P45, Sinaiticus and Vaticanus, do not have the verse, and this translation follows them. It seems a later note explaining why Silas is next found travelling with Paul in verse 40. The council's letter and the believers' rejoicing in verses 30-35 are complete without it.",
    r: ["Acts 15:30-35", "Acts 15:40"]
  },
  "ACT|24|1": {
    t: "An added charge in Acts 24:7",
    w: "A few later copies insert a line here about the accusers wanting to judge Paul and the commander Lysias rescuing him. The earliest copies do not have the line, and this translation follows them; it reads like a note imported from Acts 23. Tertullus' speech against Paul in verses 1-9 loses nothing by its absence.",
    r: ["Acts 24:6", "Acts 24:8-9"]
  },
  "ACT|28|16": {
    t: "The Jews depart in disagreement (Acts 28:29)",
    w: "One sentence at the end of Paul's speech, saying the Jews left arguing among themselves, is absent from the earliest copies. This translation follows them, so verse 28 is followed directly by verse 30. The sentence may have been added to soften the sharp quotation Paul ends with in verse 27. The chapter's close, Paul teaching in Rome for two years, is in verse 31 either way.",
    r: ["Acts 28:25-28", "Acts 28:30-31"]
  },
  "MAT|6|5": {
    t: "The doxology of the Lord's Prayer (Matthew 6:13)",
    w: "Many later copies end the Lord's Prayer with 'For yours is the kingdom and the power and the glory forever'. The earliest copies end the prayer at 'deliver us from the evil one', and this translation follows them. The longer ending echoes 1 Chronicles 29:11 and appears in old prayer manuals such as the Didache. The prayer itself is complete in verses 9-13 without it.",
    r: ["Matthew 6:9-13"]
  },
  "MAT|5|21": {
    t: "'Without cause' in Matthew 5:22",
    w: "Some copies insert the words 'without cause' after 'angry with his brother', limiting Jesus' warning to anger that has no reason. The earliest copies lack the words, and this translation follows them. Scribes may have added a softening qualification. Jesus' warning here aims at contempt itself, as verses 23-24 show, while justified anger is allowed elsewhere in his teaching.",
    r: ["Matthew 5:21-24"]
  },
  "MRK|9|14": {
    t: "'And fasting' in Mark 9:29",
    w: "Later copies add 'and fasting' to Jesus' saying that this kind comes out only by prayer. The earliest copies read simply 'by prayer', and this translation follows them. Fasting was a common companion of prayer, so scribes naturally added the pair. The disciples' failed attempt and Jesus' teaching on prayer in verses 14-29 stand either way.",
    r: ["Mark 9:28-29"]
  },
  "1TI|3|14": {
    t: "'God was manifested' or 'who was manifested' (1 Timothy 3:16)",
    w: "Copies differ by one or two letters: later copies read 'God was manifested in the flesh', the earliest read 'who was manifested in the flesh'. This translation reads 'He appeared in the flesh'. In Greek the two openings look alike, so a copyist could easily turn one into the other. On either reading the hymn's subject is honoured from his appearing to his being taken up in glory.",
    r: ["1 Timothy 3:16"]
  },
  "REV|13|16": {
    t: "666 or 616 (Revelation 13:18)",
    w: "Most copies read 666, but an early papyrus (P115) and a few others read 616, and Irenaeus already knew both numbers in the second century. This translation prints 666. A numeral could be miscopied, and some readers also linked 616 to Nero's name. The chapter's warning against worshipping the beast does not depend on which total a copyist wrote.",
    r: ["Revelation 13:18"]
  },
  "EPH|1|1": {
    t: "'In Ephesus' in Ephesians 1:1",
    w: "The earliest copy of Ephesians, P46, leaves the address blank after 'To the saints', and Sinaiticus and Vaticanus agree at first. This translation prints 'in Ephesus', the reading of most later copies. Scribes likely filled the blank from their knowledge of the church, just as Marcion's copy reportedly named the Laodiceans instead. The letter's teaching from verse 3 onward is unaffected.",
    r: ["Ephesians 1:1-2"]
  },
  "MAT|12|46": {
    t: "An extra verse in Matthew 12:47",
    w: "Verse 47, announcing that Jesus' mother and brothers stood outside, is absent from the earliest copies and looks borrowed from Mark 3:31-32. This translation prints it, as most do. Without it, Jesus' reply in verse 48 still follows his speaking to the crowds in verse 46. The point about doing the Father's will is unchanged.",
    r: ["Matthew 12:46-50", "Mark 3:31-32"]
  },
  "LUK|11|1": {
    t: "The shorter Lord's Prayer in Luke (11:2-4)",
    w: "Matthew's form of the prayer ends 'deliver us from the evil one'; the earliest copies of Luke end with 'lead us not into temptation' and stop there. This translation follows that shorter Lukan form. Later copies of Luke often add Matthew's closing line to match the familiar wording. Luke's shorter prayer still carries the same petitions in verses 2-4.",
    r: ["Luke 11:2-4", "Matthew 6:9-13"]
  },
  "MRK|1|1": {
    t: "'In Isaiah' or 'in the prophets' (Mark 1:2)",
    w: "Mark introduces a quotation that mixes Malachi 3:1 with Isaiah 40:3. The earliest copies name Isaiah the prophet, and this translation does too; many later copies broaden the words to 'in the prophets', since the first sentence comes from Malachi. Either way readers are sent to words about a messenger preparing the way.",
    r: ["Mark 1:2-3"]
  }
};
function variantEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function variantEntry(book, ch, v) {
  var all = NTApp.TEXT_VARIANTS || {};
  var direct = all[String(book) + "|" + String(ch) + "|" + String(v)];
  if (direct) return { entry: direct, start: v };
  if (!NTApp.sections) return null;
  var found = null;
  NTApp.sections(book, ch).forEach(function (s) {
    var e = all[String(book) + "|" + String(ch) + "|" + String(s.start)];
    if (e && v >= s.start && v <= s.end) found = { entry: e, start: s.start };
  });
  return found;
}
function variantArtFigure(key) {
  if (typeof NTApp.variantArt !== "function") return "";
  var art = NTApp.variantArt(key) || "";
  if (art.indexOf("<"+"img") < 0) return "";
  return "<figure class='variant-art'>" + art +
    "<figcaption>Concept illustration — not a photograph/facsimile.</figcaption></figure>";
}
NTApp.variantHtml = function (book, ch, v) {
  var found = variantEntry(book, ch, +v);
  if (!found) return "";
  var e = found.entry;
  var key = String(book) + "|" + String(ch) + "|" + String(found.start);
  return "<div class='card no-print vnote-variant' data-variant-key='" + variantEsc(key) + "'>" +
    "<p><b>Textual variant: " + variantEsc(e.t) + "</b></p>" + variantArtFigure(key) +
    "<p class='muted'>Manuscripts differ here · " + variantEsc((e.r || []).join("; ")) + "</p>" +
    "<p>" + variantEsc(e.w) + "</p></div>";
};
