"use strict";
window.NTApp = window.NTApp || {};
/* Ancient witnesses (US-010): short excerpts and close paraphrases from Josephus, Philo, the
   Dead Sea Scrolls, Roman writers, and later rabbinic tradition, linked to NT passages.
   HONESTY RULE: q:"excerpt" means the wording is condensed from a public-domain translation
   (Whiston for Josephus, Church and Brodribb for Tacitus, older public-domain renderings for
   Pliny), lightly modernized here; some sentences are shortened - it is not a fresh
   word-for-word critical translation, and no quotation marks are used.
   q:"paraphrase" means the summary in modern plain English is this app's own wording.
   A paraphrase is never presented as a verbatim quote from the ancient author.
   Dates in src are the author's life or the work's date where known; Mishnah items were
   compiled c. AD 200 and record earlier tradition, so they are not eyewitness reports. */
NTApp.ANCIENT_EXCERPTS = [
  { src: "Josephus, Antiquities 18.3.3 (c. AD 93)", q: "paraphrase",
    t: "Jesus, Pilate and Josephus - a text most scholars revise",
    x: "In paraphrase: Josephus speaks of Jesus as a wise teacher who did surprising works, was accused by leading men, was condemned by Pilate to the cross, and whose followers said he appeared alive again after three days. Most scholars think later Christian copyists enlarged an original core passage, so the exact wording cannot be trusted as Josephus wrote it.",
    r: ["John 19:19", "Acts 2:23"], n: "A non-Christian historian knew the Pilate and crucifixion traditions early - but this passage must be read with its copying problem in mind." },
  { src: "Josephus, Antiquities 20.9.1 (c. AD 93, event AD 62)", q: "excerpt",
    t: "James, brother of Jesus",
    x: "In a close rendering of Whiston's public-domain translation: Ananus brought before the council James, the brother of Jesus who was called Christ, and others accused of breaking the law, and had them stoned.",
    r: ["Acts 15:13", "Galatians 1:19", "James 1:1"], n: "Names James exactly as the NT does - brother of Jesus and leader in Jerusalem - which helps readers keep the different Jameses apart." },
  { src: "Josephus, Antiquities 18.5.2 (c. AD 93)", q: "excerpt",
    t: "John the Baptist and Herod Antipas",
    x: "In a close rendering of Whiston's translation: Herod slew John, a good man who urged Jews to practice virtue, be just to one another and pious toward God, and so join in baptism. Herod feared John's great influence over people might lead to trouble, so he had him put to death at Machaerus.",
    r: ["Mark 6:17", "Matthew 14:3", "Luke 3:19"], n: "Josephus gives the same political motive the Gospels imply - a ruler silencing a popular preacher - without copying the Gospels." },
  { src: "Josephus, Antiquities 18.3.1-2 (c. AD 93)", q: "paraphrase",
    t: "Pilate and the imperial standards",
    x: "In paraphrase: Pilate brought Caesar's images into Jerusalem by night on military standards. Crowds protested for days at Caesarea; Pilate finally withdrew them rather than shed blood. Josephus also tells of Pilate using Temple funds for an aqueduct, which sparked a riot he put down harshly.",
    r: ["Luke 13:1", "John 19:12"], n: "Shows Pilate was a real, heavy-handed prefect - the same ruler pressed by crowds and councils in the trial accounts." },
  { src: "Josephus, Antiquities 19.8.2 (c. AD 93, event AD 44)", q: "excerpt",
    t: "Herod Agrippa I dies at Caesarea",
    x: "In a close rendering of Whiston's translation: Agrippa put on a garment made wholly of silver, shining in the sun, and the crowd acclaimed him as a god. He did not refuse the flattery, looked up, saw an owl warning him, was seized with severe pain, and died five days later.",
    r: ["Acts 12:21", "Acts 12:23"], n: "A second, non-Christian telling of Agrippa's sudden death after accepting divine honours - compare Luke's wording on the same scene." },
  { src: "Josephus, Antiquities 17; Wars 1.33 (c. AD 75-93)", q: "paraphrase",
    t: "Herod the Great dies; Archelaus succeeds",
    x: "In paraphrase: Josephus describes Herod the Great's painful final illness and death at Jericho, his unequal wills, and the family settlement that gave Judea to his son Archelaus as ethnarch, though Rome kept final say and Varus's legions were soon needed to restore order.",
    r: ["Matthew 2:19", "Matthew 2:22", "Luke 1:5"], n: "Explains why Joseph is afraid of Archelaus in Matthew 2 and why Luke dates the Baptist's birth to Herod's reign." },
  { src: "Josephus, Antiquities 18.1.4 (c. AD 93)", q: "paraphrase",
    t: "Sadducees: no resurrection, no fate",
    x: "In paraphrase: Josephus says the Sadducees held that the soul perishes with the body, denied rewards and punishments after death, and rejected fate, leaving all to human choice - unlike the Pharisees, who affirmed an immortal soul and crossing over to a coming age.",
    r: ["Acts 23:8", "Matthew 22:23"], n: "A compact map of the Acts 23 split: Paul's resurrection claim divides Pharisees from Sadducees exactly as Luke says." },
  { src: "Josephus, Wars 2.8.2-13 (c. AD 75)", q: "paraphrase",
    t: "The Essenes share goods and discipline",
    x: "In paraphrase: Josephus describes Essenes who held property in common, worked in groups, ate together, kept strict purity rules, and bound new members by solemn oaths. Admission came in stages, and serious faults could mean expulsion from the fellowship's meals.",
    r: ["Acts 2:44", "Acts 4:32"], n: "Not the same group as the Jerusalem church, but the closest first-century parallel for shared goods and disciplined common life." },
  { src: "Josephus, Wars 6.4-5 (c. AD 79, event AD 70)", q: "paraphrase",
    t: "The Temple burns in AD 70",
    x: "In paraphrase: Josephus narrates Titus's siege of Jerusalem, fighting in the Temple courts, and the burning of the sanctuary in AD 70, which he presents as a judgment on the rebels who had seized God's house for their own war against Rome.",
    r: ["Luke 21:6", "Matthew 24:2", "Luke 19:44"], n: "Hear the AD 70 catastrophe behind Jesus' warning that not one stone would be left on another." },
  { src: "Philo, Allegorical Interpretation 1; On the Creation (early 1st c. AD)", q: "paraphrase",
    t: "Philo's Logos: God's instrument and image",
    x: "In paraphrase: Philo, a Jewish philosopher in Alexandria, calls the Logos God's instrument in creating the world, an image of God, and a mediator between the unseen God and created things. He uses the same Greek word John uses, though with a philosopher's meaning John then fills with Jesus himself.",
    r: ["John 1:1", "John 1:3", "Hebrews 1:3"], n: "Shows John's opening word was already in the air - while making clear John claims far more than Philo does for the Logos." },
  { src: "Philo, Embassy to Gaius 299-305 (c. AD 40)", q: "paraphrase",
    t: "Philo on Pilate's rule in Judea",
    x: "In paraphrase: Philo accuses Pilate of bribery, insults, robberies, outrages and constant executions carried out without proper trials, saying the Jews groaned under his cruelty and corruption. He is writing to plead a Jewish case, so the picture is hostile, but it is a contemporary non-Christian witness.",
    r: ["Luke 13:1", "John 19:16"], n: "A first-century voice complaining Pilate shed blood and ruled by fear - close in tone to Luke 13:1." },
  { src: "Philo, On the Special Laws 1 (early 1st c. AD)", q: "paraphrase",
    t: "Festival crowds flood Jerusalem",
    x: "In paraphrase: Philo describes the great feasts drawing innumerable visitors to Jerusalem from Judea, Egypt, Syria and provinces far beyond, filling the city and the Temple courts with worshippers who came to sacrifice and keep the appointed times.",
    r: ["Acts 2:5", "Luke 2:41", "John 12:12"], n: "The world behind Pentecost and Passover crowds: first-century festivals really did fill Jerusalem with visitors from many lands." },
  { src: "Philo, On the Creation 89; Special Laws 2 (early 1st c. AD)", q: "paraphrase",
    t: "The seventh-day rest",
    x: "In paraphrase: Philo praises the Sabbath as a rest not for slaves only but for free people, animals and the land itself, a weekly pause built into creation in his reading of Genesis. He warns against treating the day as ordinary work time.",
    r: ["Mark 2:27", "Colossians 2:16"], n: "A Jewish contemporary's theology of Sabbath rest, close to Jesus' claim that the Sabbath was made for humankind." },
  { src: "Philo, Life of Moses 2 (c. AD 30s-40s)", q: "paraphrase",
    t: "Temple furnishings as a picture of the cosmos",
    x: "In paraphrase: Philo explains the sanctuary, the high priest's garments, and their woven symbols as pictures of the wider created order - the robe and its colours, bells and ornaments standing for earth, heavens and the harmony God placed in the world.",
    r: ["Hebrews 9:3", "Hebrews 10:20"], n: "Hebrews reads the tabernacle as a pattern pointing beyond itself; Philo shows symbolic readings of the sanctuary were already familiar." },
  { src: "Dead Sea Scrolls, Community Rule 1QS cols 5-6 (copied 1st c. BC)", q: "paraphrase",
    t: "Covenant discipline and shared life",
    x: "In paraphrase: the Community Rule describes members entering a covenant, being examined and ranked, holding goods for the community, and submitting to reproof and penalties for lying, slander, unjust anger and other faults. Teaching and correction in the assembly were ordered by rank.",
    r: ["Acts 2:44", "Acts 4:35", "Acts 5:1"], n: "The closest sectarian parallel to Acts 5, where deceit about shared proceeds brings judgment - discipline over common money mattered intensely." },
  { src: "Dead Sea Scrolls, Community Rule 1QS cols 3-4 (copied 1st c. BC)", q: "paraphrase",
    t: "Washing, spirit and two ways",
    x: "In paraphrase: the Rule teaches that no one is cleaned by mere water or bodily washing while still walking in deceit; purification comes through God's spirit and turning from evil, set against the spirit of darkness that leads people astray.",
    r: ["Titus 3:5", "Hebrews 10:22", "1 Corinthians 6:11"], n: "Hear Titus 3:5 against a world where washing language was common but purity was always moral and spiritual, not only ritual." },
  { src: "Dead Sea Scrolls, War Scroll 1QM cols 1-3 (copied 1st c. BC-AD 1st c.)", q: "paraphrase",
    t: "Sons of Light against Sons of Darkness",
    x: "In paraphrase: the War Scroll imagines the final war of the Sons of Light, helped by Michael and the heavenly host, against the Sons of Darkness and the nations. Prayers, trumpet signals and strict purity rules prepare a holy army for God's appointed end-time battle.",
    r: ["Ephesians 6:12", "Revelation 12:7", "2 Corinthians 10:4"], n: "Paul and Revelation share this two-armies, spiritual-warfare picture of the present age, though they draw the battle lines differently." },
  { src: "Dead Sea Scrolls, Habakkuk Commentary 1QpHab cols 7-8 (copied 1st c. BC)", q: "paraphrase",
    t: "The righteous shall live by faithfulness",
    x: "In paraphrase: the commentary explains Habakkuk 2:4 - the righteous shall live by his faithfulness - as God's promise to the Teacher of Righteousness and his community, who would be saved for their faithful endurance in a corrupt age.",
    r: ["Romans 1:17", "Galatians 3:11", "Hebrews 10:38"], n: "The very verse Paul and Hebrews quote was being read this sectarian way in the same centuries - a shared text, a rival community." },
  { src: "Dead Sea Scrolls, Damascus Document CD 14 (copied 1st-2nd c. BC texts)", q: "paraphrase",
    t: "A common fund for the poor",
    x: "In paraphrase: the Damascus Document sets out judges, camps and a charitable levy: members contribute a set part of their earnings to support the needy, orphans, widows and the poor, administered by appointed overseers.",
    r: ["Acts 6:1", "Galatians 2:10", "James 2:15"], n: "Organized poor-relief was a mark of the sect, as it was of the Jerusalem church in Acts 6 and Paul's collection." },
  { src: "Tacitus, Annals 15.44 (c. AD 116, events AD 64)", q: "excerpt",
    t: "Nero, the fire, and the first Christians",
    x: "In a close rendering of the Church and Brodribb public-domain translation: to quiet rumour that he started the great fire, Nero blamed a class hated for their atrocities, called Christians, and punished them with extreme tortures - crucifixion, wild beasts, and burning as human torches in his gardens.",
    r: ["1 Peter 4:16", "1 Peter 5:9"], n: "A Roman historian, no friend to Christianity, confirms Nero persecuted Christians in Rome - the suffering world behind 1 Peter." },
  { src: "Suetonius, Nero 16 (c. AD 121)", q: "paraphrase",
    t: "A new and mischievous superstition",
    x: "In paraphrase: Suetonius lists among Nero's punishments the Christians, a class of people following a new and harmful superstition, alongside restraints on charioteers, actors and astrologers in Rome.",
    r: ["Acts 11:26", "1 Peter 4:16"], n: "Rome's official ear heard 'Christian' as the name of a suspect new movement - compare the name first given at Antioch." },
  { src: "Pliny the Younger, Letters 10.96 (c. AD 112)", q: "excerpt",
    t: "Christians sing hymns before dawn",
    x: "In a close rendering of the older public-domain translation: the accused Christians said they met on a stated day before light, sang responsively a hymn to Christ as to a god, and bound themselves by oath not to commit theft or adultery; Pliny adds many deserted the faith under pressure.",
    r: ["1 Peter 1:1", "Revelation 5:9"], n: "From Asia Minor itself: dawn hymn-singing to Christ and moral oaths, exactly the worshipping, suffering churches 1 Peter addresses." },
  { src: "Suetonius, Claudius 25.4 (c. AD 121, event c. AD 49)", q: "paraphrase",
    t: "Claudius expels the Jews - Chrestus",
    x: "In paraphrase: Suetonius says Claudius expelled from Rome the Jews who were constantly rioting at the instigation of Chrestus. Most readers take Chrestus as a garbled reference to Christ, whose name was stirring trouble in the Roman Jewish community.",
    r: ["Acts 18:2", "Romans 16:3"], n: "Independent Roman corroboration for Luke's note that Aquila, Priscilla and others left Italy under Claudius's expulsion." },
  { src: "Mishnah, Yoma 5 (compiled c. AD 200, describing Temple rite)", q: "paraphrase",
    t: "Once a year behind the veil",
    x: "In paraphrase: Mishnah Yoma describes the Day of Atonement: the high priest, after washings and confessions over the goat, entered the Holy of Holies once a year, sprinkled blood on the ark cover and before it, and came out to the people, who waited in fear outside.",
    r: ["Hebrews 9:7", "Hebrews 9:12"], n: "Rabbinic memory of the Temple rite Hebrews argues from - recorded later, but describing the pre-AD 70 ceremony in concrete detail." },
  { src: "Mishnah, Berakhot 1 (compiled c. AD 200)", q: "paraphrase",
    t: "The Shema morning and evening",
    x: "In paraphrase: Mishnah Berakhot preserves the daily recitation of the Shema - Hear, O Israel: the LORD our God, the LORD is one - with its blessings, taught for morning and evening, and discussions of its words, timing and intent.",
    r: ["Mark 12:29", "Matthew 22:37"], n: "The prayer Jesus quotes as the first commandment was recited daily by observant Jews; this later rabbinic text preserves its central place." },
  { src: "Mishnah, Sukkah 4-5 (compiled c. AD 200, describing festival custom)", q: "paraphrase",
    t: "Booths, branches and water at the feast",
    x: "In paraphrase: Mishnah Sukkah describes dwelling in booths, taking palm and other branches, rejoicing through the feast, and the water libation poured at the Temple altar amid trumpet blowing and a procession to the drink offering.",
    r: ["John 7:2", "John 7:37"], n: "Later tradition remembering Temple festival joy - helpful background for John's last-day cry about living water, with its dating kept in view." },
  { src: "Mishnah, Sanhedrin 10.1 (compiled c. AD 200)", q: "paraphrase",
    t: "A share in the world to come",
    x: "In paraphrase: Mishnah Sanhedrin opens its tenth chapter: all Israel have a share in the world to come, though some are excluded for denying resurrection, Torah, or living wickedly public lives, according to the tradition as later rabbis taught it.",
    r: ["Romans 11:26", "John 5:28"], n: "Rabbinic Judaism also wrestled with who belongs to restored Israel and the coming age - the question behind Romans 9-11 and John 5." },
];
function excerptEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
var EXCERPT_BOOK_FALLBACK = {
  matthew: "MAT", mark: "MRK", luke: "LUK", john: "JHN", acts: "ACT", romans: "ROM",
  corinthians: "1CO", galatians: "GAL", ephesians: "EPH", philippians: "PHP",
  colossians: "COL", timothy: "1TI", titus: "TIT", hebrews: "HEB", james: "JAS",
  peter: "1PE", revelation: "REV"
};
function excerptNumberedId(name) {
  var m = String(name || "").match(/^([123])\s+(.*)$/);
  if (!m) return null;
  var fam = EXCERPT_BOOK_FALLBACK[m[2]];
  if (!fam) return null;
  if (/^[123]/.test(fam)) return m[1] + fam.slice(1);
  return null;
}
function excerptBookId(raw) {
  var name = String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
  var plain = name.replace(/^([123])\s+/, "$1");
  var books = NTApp.BOOKS || [];
  for (var i = 0; i < books.length; i++) {
    if (books[i].id.toLowerCase() === plain.replace(/\s/g, "")) return books[i].id;
    if (String(books[i].name || "").toLowerCase() === name) return books[i].id;
  }
  var numbered = excerptNumberedId(name);
  if (numbered) return numbered;
  if (EXCERPT_BOOK_FALLBACK[plain]) return EXCERPT_BOOK_FALLBACK[plain];
  if (EXCERPT_BOOK_FALLBACK[name.replace(/^(1|2|3)\s*/, "")]) return EXCERPT_BOOK_FALLBACK[name.replace(/^(1|2|3)\s*/, "")];
  return null;
}
function excerptTargetId(bookId) {
  var direct = excerptBookId(bookId);
  if (direct) return direct;
  if (NTApp.resolveRef) {
    var r = NTApp.resolveRef(String(bookId) + " 1:1");
    if (r && r.book) return r.book;
  }
  return String(bookId || "").toUpperCase();
}
function excerptRefAt(ref) {
  if (NTApp.parseRef) {
    var p = NTApp.parseRef(ref);
    if (p) return p;
  }
  var m = String(ref).match(/^(.+?)\s+(\d+):(\d+)$/);
  if (!m) return null;
  var id = excerptBookId(m[1]);
  if (!id) return null;
  return { book: id, ch: +m[2], v: +m[3] };
}
function excerptMatches(item, targetId, ch) {
  var refs = item.r || [];
  for (var i = 0; i < refs.length; i++) {
    var p = excerptRefAt(refs[i]);
    if (p && p.book === targetId && p.ch === ch) return true;
  }
  return false;
}
function excerptKindLabel(item) {
  if (item.q === "excerpt") return "Excerpt (public-domain translation, lightly modernized)";
  return "Paraphrase (modern words - not a verbatim quote)";
}
function excerptCardHtml(item) {
  var refs = (item.r || []).map(function (r) { return excerptEsc(r); }).join(", ");
  return "<div class='card ancient-excerpt no-print'><h3>" + excerptEsc(item.t) + "</h3>" +
    "<p class='muted'>" + excerptEsc(item.src) + " - " + excerptEsc(excerptKindLabel(item)) +
    (refs ? " - for " + refs : "") + "</p>" +
    "<p>" + excerptEsc(item.x) + "</p>" +
    "<p><b>Why it helps:</b> " + excerptEsc(item.n) + "</p></div>";
}
NTApp.excerptsHtml = function (bookId, ch) {
  var targetId = excerptTargetId(bookId);
  var chapter = +ch;
  var items = (NTApp.ANCIENT_EXCERPTS || []).filter(function (item) {
    return excerptMatches(item, targetId, chapter);
  });
  if (!items.length) return "";
  return "<details class='card no-print'><summary><b>Ancient witnesses for this chapter</b></summary>" + items.map(excerptCardHtml).join("") + "</details>";
};

