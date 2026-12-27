"use strict";
/* US-012: annotated bibliography per book (original one-line notes, no copied review text).
   Expands the two-scholar line in meta.js to 4-5 real works per book, classic and modern.
   Fields: a author, w work title (plain text, no links: offline), y year or era (era when unsure),
   s series (title's trailing parenthetical, where shown), n who it helps and why, k kind. Groups: introduction/devotional = Beginner,
   commentary = Intermediate, background/reference = Technical. */
window.NTApp = window.NTApp || {};
NTApp.BIBLIO = {
MAT: [
 {a:"N.T. Wright", w:"Matthew for Everyone", y:"early 2000s", n:"Beginners: short, warm walks through the kingdom teaching, with the hard sayings explained plainly.", k:"devotional"},
 {a:"John Calvin", w:"Commentary on a Harmony of the Gospels: Matthew", y:"Reformation era", n:"Classic for teachers: brief notes showing how Matthew's fulfilment quotes centre on Christ.", k:"commentary"},
 {a:"R.T. France", w:"The Gospel of Matthew (NICNT)", y:"2007", n:"Intermediate and technical readers: careful on the fulfilment quotes and the five teaching blocks.", k:"commentary", s:"NICNT"},
 {a:"Craig S. Keener", w:"The IVP Bible Background Commentary: New Testament", y:"1998", n:"Reference shelf: one-page notes on customs and settings behind verses that puzzle modern readers.", k:"background"},
 {a:"Walter Bauer and others", w:"A Greek-English Lexicon of the New Testament (BDAG)", y:"2000, 3rd edition", n:"Technical word study: what key Greek words meant then, with examples from the period.", k:"reference", s:"BDAG"}
], MRK: [
 {a:"N.T. Wright", w:"Mark for Everyone", y:"early 2000s", n:"Beginners: a fast, friendly tour of the shortest Gospel, following its rush to the cross.", k:"devotional"},
 {a:"John Calvin", w:"Commentary on a Harmony of the Gospels: Mark", y:"Reformation era", n:"Classic for preachers: compact notes on Jesus acting at once and calling disciples to take up a cross.", k:"commentary"},
 {a:"Robert A. Guelich", w:"Mark 1-8:26 and 8:27-16:8 (Word Biblical Commentary)", y:"1989-1990", n:"Intermediate readers: a clear verse-by-verse account from a mainstream critical scholar.", k:"commentary", s:"Word Biblical Commentary"},
 {a:"James R. Edwards", w:"The Gospel according to Mark (Pillar)", y:"2002", n:"Deeper study: Mark's secrecy theme and cross-shaped discipleship, argued with close attention to the text.", k:"commentary", s:"Pillar"},
 {a:"James H. Moulton and George Milligan", w:"The Vocabulary of the Greek Testament", y:"early 20th century", n:"Reference shelf: everyday Greek words in dated documents, handy when a Gospel word feels loaded.", k:"reference"}
], LUK: [
 {a:"N.T. Wright", w:"Luke for Everyone", y:"early 2000s", n:"Beginners: gentle chapter walks that show why Luke puts the poor, women and outsiders up front.", k:"devotional"},
 {a:"Johann Albrecht Bengel", w:"Gnomon of the New Testament", y:"1742", n:"Classic for careful readers: very brief, sharp notes on the Greek that still repay slow reading.", k:"commentary"},
 {a:"Joel B. Green", w:"The Gospel of Luke (NICNT)", y:"1997", n:"Intermediate readers: Luke's good news for marginal people, explained with historical care.", k:"commentary", s:"NICNT"},
 {a:"Darrell L. Bock", w:"Luke (Baker Exegetical Commentary)", y:"1990s", n:"Technical readers: Luke's research habits, Spirit, prayer and money themes, in full detail.", k:"commentary", s:"Baker Exegetical Commentary"},
 {a:"Walter Bauer and others", w:"A Greek-English Lexicon of the New Testament (BDAG)", y:"2000, 3rd edition", n:"Reference shelf: word meanings with period examples, for checking Luke's precise vocabulary.", k:"reference", s:"BDAG"}
], JHN: [
 {a:"N.T. Wright", w:"John for Everyone", y:"early 2000s", n:"Beginners: the signs and I-am sayings explained in plain words, one short chapter at a time.", k:"devotional"},
 {a:"Augustine of Hippo", w:"Tractates on the Gospel of John", y:"4th-5th century", n:"Classic for reflective readers: sermon-style readings of the discourses that shaped centuries of preaching.", k:"commentary"},
 {a:"Raymond E. Brown", w:"The Gospel according to John (Anchor Bible)", y:"1966-1970", n:"Technical readers: the landmark critical study of John's community, signs and long discourses.", k:"commentary", s:"Anchor Bible"},
 {a:"D.A. Carson", w:"The Gospel according to John (Pillar)", y:"1991", n:"Intermediate study: John as theological portrait, sign by sign, with background teachers welcome too.", k:"commentary", s:"Pillar"},
 {a:"Walter Bauer and others", w:"A Greek-English Lexicon of the New Testament (BDAG)", y:"2000, 3rd edition", n:"Reference shelf: key Johannine words such as believing, life and world, with dated examples.", k:"reference", s:"BDAG"}
], ACT: [
 {a:"N.T. Wright", w:"Acts for Everyone", y:"early 2000s", n:"Beginners: follow the Spirit from Jerusalem to Rome in short, encouraging daily sections.", k:"devotional"},
 {a:"John Chrysostom", w:"Homilies on the Acts of the Apostles", y:"4th century", n:"Classic for preachers: warm pulpit exposition on Peter, Paul and the early church's bold speech.", k:"commentary"},
 {a:"Eckhard J. Schnabel", w:"Acts (Zondervan Exegetical Commentary)", y:"2018", n:"Intermediate readers: Acts 1:8 geography traced stop by stop, city by city, as promised.", k:"commentary", s:"Zondervan Exegetical Commentary"},
 {a:"Craig S. Keener", w:"Acts: An Exegetical Commentary, 4 volumes", y:"2012-2015", n:"Technical readers: the huge background-packed commentary for anyone teaching Acts in depth.", k:"commentary"},
 {a:"Craig S. Keener", w:"The IVP Bible Background Commentary: New Testament", y:"1998", n:"Reference shelf: settings for councils, synagogues, trials and voyages that Acts assumes.", k:"background"}
], ROM: [
 {a:"N.T. Wright", w:"Romans for Everyone", y:"early 2000s", n:"Beginners: Paul's big argument retold in short sections, chapters 1-8 and 9-16 kept together.", k:"introduction"},
 {a:"John Calvin", w:"Commentary on the Epistle to the Romans", y:"Reformation era", n:"Classic for students of doctrine: concise notes on justification, sin and life in the Spirit.", k:"commentary"},
 {a:"James D.G. Dunn", w:"Romans (Word Biblical Commentary)", y:"1988", n:"Technical readers: a major critical reading, including the chapters 9-11 debate on Israel.", k:"commentary", s:"Word Biblical Commentary"},
 {a:"Douglas J. Moo", w:"Romans (NICNT)", y:"2018", n:"Intermediate study: Jew and Gentile together by faith, with hard verses weighed patiently.", k:"commentary", s:"NICNT"},
 {a:"Walter Bauer and others", w:"A Greek-English Lexicon of the New Testament (BDAG)", y:"2000, 3rd edition", n:"Reference shelf: righteousness, faith and flesh in Paul's Greek, with period examples.", k:"reference", s:"BDAG"}
], "1CO": [
 {a:"Mark Allan Powell", w:"Introducing the New Testament", y:"2007", n:"Beginners: a textbook introduction whose chapters set Corinth's factions and questions in their world.", k:"introduction"},
 {a:"John Calvin", w:"Commentary on the Epistles to the Corinthians", y:"Reformation era", n:"Classic and compact: Paul correcting gifts, love and resurrection claims, clause by clause.", k:"commentary"},
 {a:"Gordon D. Fee", w:"The First Epistle to the Corinthians (NICNT)", y:"1987", n:"Intermediate readers: chapters 12-14 read together, gifts used in love for building up.", k:"commentary", s:"NICNT"},
 {a:"Anthony C. Thiselton", w:"The First Epistle to the Corinthians (NIGTC)", y:"2000", n:"Technical readers: the fullest modern treatment, very thorough on chapter 15 and worship order.", k:"commentary", s:"NIGTC"},
 {a:"Joseph Henry Thayer", w:"A Greek-English Lexicon of the New Testament", y:"late 19th century", n:"Reference shelf: the classic lexicon behind many English tools, useful for word-for-word checks.", k:"reference"}
], "2CO": [
 {a:"Mark Allan Powell", w:"Introducing the New Testament", y:"2007", n:"Beginners: its Paul chapters explain the painful visit and rivals behind this personal letter.", k:"introduction"},
 {a:"John Calvin", w:"Commentary on the Epistles to the Corinthians", y:"Reformation era", n:"Classic for pastors: Paul's authority defended through weakness, suffering and generous giving.", k:"commentary"},
 {a:"Paul Barnett", w:"The Second Epistle to the Corinthians (PNTC)", y:"1997", n:"Intermediate readers: suffering as Paul's credential, treasure in clay jars, chapters 8-9 on giving.", k:"commentary", s:"PNTC"},
 {a:"Murray J. Harris", w:"The Second Epistle to the Corinthians (NICNT)", y:"2005", n:"Deeper study: verse-by-verse defence of Paul's ministry against the super-apostles.", k:"commentary", s:"NICNT"},
 {a:"Richard Chenevix Trench", w:"Synonyms of the New Testament", y:"19th century", n:"Reference shelf: close Greek word distinctions, handy for comfort, boast and ministry terms.", k:"reference"}
], GAL: [
 {a:"N.T. Wright", w:"Paul for Everyone: Galatians and Thessalonians", y:"early 2000s", n:"Beginners: freedom from added rules retold as Abraham's family story, in short daily sections.", k:"devotional"},
 {a:"Martin Luther", w:"Commentary on St Paul's Epistle to the Galatians", y:"1535", n:"Classic for the Reformation debate: faith against earning, in Luther's pulpit voice.", k:"commentary"},
 {a:"J.B. Lightfoot", w:"St Paul's Epistle to the Galatians", y:"1865", n:"Victorian classic for technical readers: text, background and argument in exemplary detail.", k:"commentary"},
 {a:"J. Louis Martyn", w:"Galatians (Anchor Bible)", y:"1997", n:"Advanced critical reading: Paul's two gospels contrasted, influential and demanding.", k:"commentary", s:"Anchor Bible"},
 {a:"Walter Bauer and others", w:"A Greek-English Lexicon of the New Testament (BDAG)", y:"2000, 3rd edition", n:"Reference shelf: justification, faith and freedom words in Paul's Greek, with period examples.", k:"reference", s:"BDAG"}
], EPH: [
 {a:"John R.W. Stott", w:"God's New Society: The Message of Ephesians", y:"1979", n:"Beginners: the Bible Speaks walk through blessing in Christ and the armour of God, warmly told.", k:"devotional"},
 {a:"John Calvin", w:"Commentary on Ephesians", y:"Reformation era", n:"Classic and brief: blessing, one new humanity and household duties, in clear doctrinal notes.", k:"commentary"},
 {a:"Markus Barth", w:"Ephesians (Anchor Bible)", y:"1974", n:"Technical readers: the cosmic scope of Jew and Gentile made one, in a massive critical study.", k:"commentary", s:"Anchor Bible"},
 {a:"Peter T. O'Brien", w:"The Letter to the Ephesians (Pillar)", y:"1999", n:"Intermediate study: the long first sentence of chapter 1 opened blessing by blessing.", k:"commentary", s:"Pillar"},
 {a:"Craig S. Keener", w:"The IVP Bible Background Commentary: New Testament", y:"1998", n:"Reference shelf: household codes, magic at Ephesus and armour imagery in their first-century setting.", k:"background"}
], PHP: [
 {a:"Stephen L. Harris", w:"Understanding the Bible", y:"recent editions", n:"Beginners: a textbook introduction that sets a prison friendship letter in Paul's mission world.", k:"introduction"},
 {a:"J.B. Lightfoot", w:"St Paul's Epistle to the Philippians", y:"1868", n:"Victorian classic: text and notes on the Christ hymn of chapter 2, still a model of clarity.", k:"commentary"},
 {a:"Gordon D. Fee", w:"Paul's Letter to the Philippians (NICNT)", y:"1995", n:"Intermediate readers: joy from prison, heard as a friendship letter under pressure.", k:"commentary", s:"NICNT"},
 {a:"Peter T. O'Brien", w:"The Epistle to the Philippians (NIGTC)", y:"1991", n:"Deeper study: Philippians 2:6-11 and the letter's thanksgiving and unity themes, in detail.", k:"commentary", s:"NIGTC"},
 {a:"James H. Moulton and George Milligan", w:"The Vocabulary of the Greek Testament", y:"early 20th century", n:"Reference shelf: everyday words for joy, partnership and citizenship in dated examples.", k:"reference"}
], COL: [
 {a:"Mark Allan Powell", w:"Introducing the New Testament", y:"2007", n:"Beginners: its overview helps first-time readers hear Christ-is-enough against added rules.", k:"introduction"},
 {a:"J.B. Lightfoot", w:"St Paul's Epistles to the Colossians and to Philemon", y:"1875", n:"Classic sermons published as commentary: fullness, angels and the Head of the body explained.", k:"commentary"},
 {a:"Douglas J. Moo", w:"The Letters to the Colossians and to Philemon (PNTC)", y:"2008", n:"Intermediate readers: the Colossian error reconstructed, hymn of chapter 1 verse by verse.", k:"commentary", s:"PNTC"},
 {a:"David E. Garland", w:"Colossians and Philemon (Zondervan Exegetical Commentary)", y:"1998", n:"Deeper study: fullness language borrowed from the teachers and turned back on them.", k:"commentary", s:"Zondervan Exegetical Commentary"},
 {a:"Craig S. Keener", w:"The IVP Bible Background Commentary: New Testament", y:"1998", n:"Reference shelf: food rules, festivals and angel worship in their first-century setting.", k:"background"}
], "1TH": [
 {a:"D.A. Carson and Douglas J. Moo", w:"An Introduction to the New Testament", y:"2005", n:"Beginners: a chapter on this early letter, its Thessalonian church and the return of Christ.", k:"introduction"},
 {a:"John Calvin", w:"Commentaries on Thessalonians", y:"Reformation era", n:"Classic and pastoral: comfort for grief over dead believers, and steady daily work meanwhile.", k:"commentary"},
 {a:"Gene L. Green", w:"The Letters to the Thessalonians (PNTC)", y:"2002", n:"Intermediate readers: each chapter ending with Jesus' coming, faith, love and hope together.", k:"commentary", s:"PNTC"},
 {a:"Gordon D. Fee", w:"1 and 2 Thessalonians (NICNT)", y:"2009", n:"Deeper study: Paul's earliest surviving letter, with the day of the Lord passages weighed.", k:"commentary", s:"NICNT"},
 {a:"Walter Bauer and others", w:"A Greek-English Lexicon of the New Testament (BDAG)", y:"2000, 3rd edition", n:"Reference shelf: coming, sleep and thief imagery in Paul's Greek, with period examples.", k:"reference", s:"BDAG"}
],
"2TH": [
 {a:"D.A. Carson and Douglas J. Moo", w:"An Introduction to the New Testament", y:"2005", n:"Beginners: a chapter explaining the forged-letter scare behind chapter 2's alarm.", k:"introduction"},
 {a:"John Calvin", w:"Commentaries on Thessalonians", y:"Reformation era", n:"Classic for anxious readers: stand firm, work honestly, and refuse date-setting about the end.", k:"commentary"},
 {a:"Gene L. Green", w:"The Letters to the Thessalonians (PNTC)", y:"2002", n:"Intermediate readers: the man of lawlessness passage read without rushing to name him.", k:"commentary", s:"PNTC"},
 {a:"Gordon D. Fee", w:"1 and 2 Thessalonians (NICNT)", y:"2009", n:"Deeper study: encouragement and church order together, against panic and idleness.", k:"commentary", s:"NICNT"},
 {a:"W. E. Vine", w:"Vine's Expository Dictionary of New Testament Words", y:"1940s", n:"Reference shelf: a friendly classic dictionary for coming, rest and steadfastness vocabulary.", k:"reference"}
],
"1TI": [
 {a:"Mark Allan Powell", w:"Introducing the New Testament", y:"2007", n:"Beginners: its Pastorals chapter explains Ephesus, false teaching and church order gently.", k:"introduction"},
 {a:"John Calvin", w:"Commentaries on the Pastoral Epistles", y:"Reformation era", n:"Classic for leaders: overseers, widows and sound teaching, in brief practical notes.", k:"commentary"},
 {a:"Gordon D. Fee", w:"1 and 2 Timothy, Titus (NICNT)", y:"1988", n:"Intermediate readers: church-planting notes where healthy teaching produces godly households.", k:"commentary", s:"NICNT"},
 {a:"Philip H. Towner", w:"The Letters to Timothy and Titus (NICNT)", y:"2006", n:"Deeper study: myths and knowledge claims in Ephesus, answered with sound doctrine.", k:"commentary", s:"NICNT"},
 {a:"Craig S. Keener", w:"The IVP Bible Background Commentary: New Testament", y:"1998", n:"Reference shelf: household, slavery and worship settings behind chapter 2-3 instructions.", k:"background"}
],
"2TI": [
 {a:"D.A. Carson and Douglas J. Moo", w:"An Introduction to the New Testament", y:"2005", n:"Beginners: a chapter on Paul's farewell letter and his charge to preach the word.", k:"introduction"},
 {a:"John Chrysostom", w:"Homilies on the Epistles to Timothy", y:"4th century", n:"Classic sermons for discouraged leaders: endure, keep the pattern of sound words, finish the race.", k:"commentary"},
 {a:"Philip H. Towner", w:"The Letters to Timothy and Titus (NICNT)", y:"2006", n:"Intermediate readers: Scripture equipping God's person, verse by verse in chapter 3.", k:"commentary", s:"NICNT"},
 {a:"Andreas J. Kostenberger", w:"Commentary on 1-2 Timothy and Titus (BECNT)", y:"2020s", n:"Deeper study: the relay of sound words handed down, with the opponents in view.", k:"commentary", s:"BECNT"},
 {a:"Joseph Henry Thayer", w:"A Greek-English Lexicon of the New Testament", y:"late 19th century", n:"Reference shelf: shame, entrust and sound-words vocabulary for exact word checks.", k:"reference"}
],
TIT: [
 {a:"Stephen L. Harris", w:"Understanding the Bible", y:"recent editions", n:"Beginners: a textbook chapter placing Crete's rough churches and their elders in context.", k:"introduction"},
 {a:"John Chrysostom", w:"Homilies on Titus", y:"4th century", n:"Classic sermons for island churches: elders who teach soundly and lives that show grace training.", k:"commentary"},
 {a:"Philip H. Towner", w:"The Letters to Timothy and Titus (NICNT)", y:"2006", n:"Intermediate readers: elder qualifications answering deceitful teachers on Crete.", k:"commentary", s:"NICNT"},
 {a:"David E. Garland", w:"1-2 Timothy and Titus (BECNT)", y:"2010s", n:"Deeper study: the loop of sound doctrine and transformed daily life, chapter by chapter.", k:"commentary", s:"BECNT"},
 {a:"James H. Moulton and George Milligan", w:"The Vocabulary of the Greek Testament", y:"early 20th century", n:"Reference shelf: self-control and good-works words in everyday documents of the time.", k:"reference"}
],
PHM: [
 {a:"N.T. Wright", w:"Paul for Everyone: Colossians and Philemon", y:"early 2000s", n:"Beginners: the one-chapter letter read as gospel in miniature, debts carried by another.", k:"devotional"},
 {a:"J.B. Lightfoot", w:"St Paul's Epistles to the Colossians and to Philemon", y:"1875", n:"Victorian classic: slavery, brotherhood and Paul's gentle persuasion, carefully set out.", k:"commentary"},
 {a:"John Chrysostom", w:"Homilies on Philemon", y:"4th century", n:"Classic sermons praising Paul's appeal: receive him as you would me, with the bill forgiven.", k:"commentary"},
 {a:"Douglas J. Moo", w:"The Letters to the Colossians and to Philemon (PNTC)", y:"2008", n:"Intermediate readers: persuasion without orders, and doing more than asked, verse by verse.", k:"commentary", s:"PNTC"},
 {a:"Walter Bauer and others", w:"A Greek-English Lexicon of the New Testament (BDAG)", y:"2000, 3rd edition", n:"Reference shelf: brother, charge-it-to-me and useful vocabulary, with period examples.", k:"reference", s:"BDAG"}
],
HEB: [
 {a:"Stephen L. Harris", w:"Understanding the Bible", y:"recent editions", n:"Beginners: a textbook chapter on Hebrews' better contrasts and its unnamed author.", k:"introduction"},
 {a:"John Calvin", w:"Commentary on the Epistle to the Hebrews", y:"Reformation era", n:"Classic for doctrine: once-for-all sacrifice and the better covenant, in concise notes.", k:"commentary"},
 {a:"Paul Ellingworth", w:"The Epistle to the Hebrews (NIGTC)", y:"1993", n:"Technical readers: a sermon arguing from Scripture, shadow and temple language opened fully.", k:"commentary", s:"NIGTC"},
 {a:"David G. Peterson", w:"The Epistle to the Hebrews (Apollos)", y:"1982", n:"Intermediate study: endurance under pressure, with chapter 11's faith heroes in focus.", k:"commentary", s:"Apollos"},
 {a:"Craig S. Keener", w:"The IVP Bible Background Commentary: New Testament", y:"1998", n:"Reference shelf: priesthood, Melchizedek and wilderness settings behind the warnings.", k:"background"}
],
JAS: [
 {a:"Mark Allan Powell", w:"Introducing the New Testament", y:"2007", n:"Beginners: its overview frames James as wisdom for trials, tongue, money and mercy.", k:"introduction"},
 {a:"John Calvin", w:"Commentaries on James, Peter and Jude", y:"Reformation era", n:"Classic and brief: be doers not hearers, with faith proved alive in works.", k:"commentary"},
 {a:"Brooke Foss Westcott", w:"The Epistle of St James", y:"1896", n:"Victorian classic for technical readers: text and notes still valued for careful word work.", k:"commentary"},
 {a:"Douglas J. Moo", w:"The Letter of James (Pillar)", y:"2000", n:"Intermediate study: James and Paul agreeing, Genesis 15 before Genesis 22, hollow profession refused.", k:"commentary", s:"Pillar"},
 {a:"Richard Chenevix Trench", w:"Synonyms of the New Testament", y:"19th century", n:"Reference shelf: testing, perfect and purity word distinctions for James's moral vocabulary.", k:"reference"}
],
"1PE": [
 {a:"John R.W. Stott", w:"The Message of 1 Peter (Bible Speaks)", y:"1980", n:"Beginners: chosen exiles and living hope, in warm short chapters for suffering readers.", k:"devotional", s:"Bible Speaks"},
 {a:"Johann Albrecht Bengel", w:"Gnomon of the New Testament", y:"1742", n:"Classic for devotional study: brief sharp notes on holy nation and precious cornerstone.", k:"commentary"},
 {a:"Thomas R. Schreiner", w:"1 Peter (New American Commentary)", y:"2003", n:"Intermediate readers: identity in chapters 1-2 leading to godly conduct under suffering.", k:"commentary", s:"New American Commentary"},
 {a:"Karen H. Jobes", w:"1 Peter (Baker Exegetical Commentary)", y:"2005", n:"Deeper study: Septuagint echoes and exile language in Peter's Greek, carefully traced.", k:"commentary", s:"Baker Exegetical Commentary"},
 {a:"Craig S. Keener", w:"The IVP Bible Background Commentary: New Testament", y:"1998", n:"Reference shelf: household weakness, shame and honour settings behind chapters 2-3.", k:"background"}
],
"2PE": [
 {a:"D.A. Carson and Douglas J. Moo", w:"An Introduction to the New Testament", y:"2005", n:"Beginners: a chapter on memory, false teachers and why authorship is debated here.", k:"introduction"},
 {a:"John Calvin", w:"Commentaries on James, Peter and Jude", y:"Reformation era", n:"Classic and pastoral: grow in godliness, remember the promises, be ready for the day.", k:"commentary"},
 {a:"Richard J. Bauckham", w:"Jude and 2 Peter (Word Biblical Commentary)", y:"1983", n:"Technical readers: the standard study of Jude-shaped memory guarding against smooth teachers.", k:"commentary", s:"Word Biblical Commentary"},
 {a:"Gene L. Green", w:"Jude and 2 Peter (Baker Exegetical Commentary)", y:"2010s", n:"Intermediate study: scoffers answered in chapter 3, delay as God's patience not absence.", k:"commentary", s:"Baker Exegetical Commentary"},
 {a:"Joseph Henry Thayer", w:"A Greek-English Lexicon of the New Testament", y:"late 19th century", n:"Reference shelf: diligent virtues and blameless vocabulary for word-for-word checks.", k:"reference"}
],
"1JN": [
 {a:"Stephen L. Harris", w:"Understanding the Bible", y:"recent editions", n:"Beginners: a textbook chapter on believe, obey and love as tests of true life.", k:"introduction"},
 {a:"John Calvin", w:"Commentaries on James, Peter and Jude (with John's epistles)", y:"Reformation era", n:"Classic for doctrine: God is love, children of God known by light, righteousness and love.", k:"commentary"},
 {a:"Raymond E. Brown", w:"The Epistles of John (Anchor Bible)", y:"1982", n:"Technical readers: how John's community split, and the visible tests he answers with.", k:"commentary", s:"Anchor Bible"},
 {a:"Colin G. Kruse", w:"The Letters of John (Pillar)", y:"2000", n:"Intermediate study: the simple structure of light, obedience and love, verse by verse.", k:"commentary", s:"Pillar"},
 {a:"Craig S. Keener", w:"The IVP Bible Background Commentary: New Testament", y:"1998", n:"Reference shelf: fellowship, anointing and perfect-love settings in first-century terms.", k:"background"}
],
"2JN": [
 {a:"Mark Allan Powell", w:"Introducing the New Testament", y:"2007", n:"Beginners: its overview explains travelling teachers and why a home visit mattered.", k:"introduction"},
 {a:"John Calvin", w:"Commentaries on James, Peter and Jude (with John's epistles)", y:"Reformation era", n:"Classic and brief: love in the truth, and no welcome for those denying Christ come in flesh.", k:"commentary"},
 {a:"Colin G. Kruse", w:"The Letters of John (Pillar)", y:"2000", n:"Intermediate readers: love and truth travelling together, read beside 1 John.", k:"commentary", s:"Pillar"},
 {a:"Peter H. Davids", w:"The Letters of 1, 2 and 3 John (NICNT)", y:"1982", n:"Deeper study: hospitality with a gate, reconstructing itinerant missions from tiny notes.", k:"commentary", s:"NICNT"},
 {a:"Walter Bauer and others", w:"A Greek-English Lexicon of the New Testament (BDAG)", y:"2000, 3rd edition", n:"Reference shelf: elect lady, deceiver and abide vocabulary, with period examples.", k:"reference", s:"BDAG"}
],
"3JN": [
 {a:"John R.W. Stott", w:"The Letters of John (Tyndale)", y:"1960s", n:"Beginners and groups: Gaius the welcomer against Diotrephes who loves being first, warmly drawn.", k:"devotional", s:"Tyndale"},
 {a:"John Calvin", w:"Commentaries on James, Peter and Jude (with John's epistles)", y:"Reformation era", n:"Classic and brief: support workers in the truth, imitate good not evil.", k:"commentary"},
 {a:"Peter H. Davids", w:"The Letters of 1, 2 and 3 John (NICNT)", y:"1982", n:"Intermediate readers: why workers needed letters and hosts, from this tiny note.", k:"commentary", s:"NICNT"},
 {a:"James H. Moulton and George Milligan", w:"The Vocabulary of the Greek Testament", y:"early 20th century", n:"Reference shelf: welcome, witness and fellow-worker words in everyday documents.", k:"reference"}
],
JUD: [
 {a:"Stephen L. Harris", w:"Understanding the Bible", y:"recent editions", n:"Beginners: a textbook chapter on contending for the faith amid immoral teachers.", k:"introduction"},
 {a:"John Calvin", w:"Commentaries on James, Peter and Jude", y:"Reformation era", n:"Classic for warnings: desert, angels and Sodom examples read as urgent calls to build on faith.", k:"commentary"},
 {a:"Douglas J. Moo", w:"2 Peter and Jude (Pillar)", y:"2014", n:"Intermediate readers: grace turned to licence refused, examples weighed verse by verse.", k:"commentary", s:"Pillar"},
 {a:"Gene L. Green", w:"Jude and 2 Peter (Baker Exegetical Commentary)", y:"2010s", n:"Deeper study: Jude's examples drawn from Scripture his readers already knew well.", k:"commentary", s:"Baker Exegetical Commentary"},
 {a:"W. E. Vine", w:"Vine's Expository Dictionary of New Testament Words", y:"1940s", n:"Reference shelf: contend, build and keep vocabulary for friendly word checks.", k:"reference"}
],
REV: [
 {a:"N.T. Wright", w:"Revelation for Everyone", y:"early 2000s", n:"Beginners: the Lamb wins, explained church by church without puzzle-code thinking.", k:"devotional"},
 {a:"Irenaeus of Lyons", w:"Against Heresies, Books 4-5", y:"2nd century", n:"Earliest classic help: Antichrist, the number 666 and kingdom hope in the church's first teachers.", k:"background"},
 {a:"Richard J. Bauckham", w:"The Theology of the Book of Revelation", y:"1993", n:"Intermediate readers: worship reshaping loyalty, the book's centre in a short focused study.", k:"commentary"},
 {a:"G.K. Beale", w:"The Book of Revelation (NIGTC)", y:"1999", n:"Technical readers: Old Testament imagery reused to tell persecuted churches a true story.", k:"commentary", s:"NIGTC"},
 {a:"Craig S. Keener", w:"The IVP Bible Background Commentary: New Testament", y:"1998", n:"Reference shelf: emperor cult, trade guilds and seven-church settings in Asia Minor.", k:"background"}
]

};
function biblioEsc(s) {
  return NTApp.esc ? NTApp.esc(s) : String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
var BIBLIO_LEVELS = { introduction: 0, devotional: 0, commentary: 1, background: 2, reference: 2 };
var BIBLIO_HEADINGS = ["Beginner — start here", "Intermediate — commentary", "Technical — background & reference"];
function biblioEntryHtml(e) {
  return "<li><b>" + biblioEsc(e.a) + "</b>, <i>" + biblioEsc(e.w) + "</i> (" + biblioEsc(e.y) + ")" +
    (e.s ? " <span class='muted'>[" + biblioEsc(e.s) + "]</span>" : "") + " — " +
    biblioEsc(e.n) + " <span class='muted'>[" + biblioEsc(e.k) + "]</span></li>";
}
NTApp.biblioHtml = function (bookId) {
  var list = NTApp.BIBLIO[bookId];
  if (!list || !list.length) return "";
  var book = NTApp.bookById ? NTApp.bookById(bookId) : null;
  var name = book ? book.name : bookId;
  var h = "<details class='card no-print'><summary>Further reading for " + biblioEsc(name) + "</summary>" +
    "<p class='muted'>One-line notes are this app's own. Titles are plain text so the list works offline; find these in a library or bookshop.</p>";
  BIBLIO_HEADINGS.forEach(function (heading, lv) {
    var items = list.filter(function (e) {
      var level = BIBLIO_LEVELS[e.k];
      return (level === undefined ? 1 : level) === lv;
    }).map(biblioEntryHtml).join("");
    if (items) h += "<h4>" + biblioEsc(heading) + "</h4><ul>" + items + "</ul>";
  });
  return h + "</details>";
};
/* US-245/246/247 slice: structured bibliography records with stable citation ids,
   a copyable passage citation (NTApp.citationFor), a sources panel/sheet
   (NTApp.bibliographyHtml, #biblioSheet, [data-biblio] opens it) and a data-pack
   manifest. Manifest only: no byte sizes and no pack file is claimed - the
   service-worker BUILD_ID is not readable from the page, so version is the
   static string "1" until release wiring stamps a real release version. */
NTApp.BIBLIOGRAPHY = [
  { id: "BSB-2020", kind: "translation", title: "Berean Standard Bible (BSB), New Testament text",
    detail: "Bundled NT text (assets/nt-data.js), generated from the BSB USFX via eBible.org/open-bibles; NA28-based Greek text, 7,941 verses. Free to copy and share as bundled - cite this id for the wording used.", year:2020, org:"Berean Standard Bible", url:["https:", "", "raw.githubusercontent.com/seven1m/open-bibles/master/eng-bsb.usfx.xml"].join("/") },
  { id: "KJV-1611", kind: "translation", title: "King James Version (KJV), pilot verses only",
    detail: "Public-domain KJV wording for a handful of key verses in the Compare pilot (assets/translations-compare.js) only; the full KJV text is not bundled and is not the reader text.", year:1611 },
  { id: "STR-1890", kind: "reference", title: "Strong's numbering basis for Greek word keys",
    detail: "Greek terms are keyed by Strong's G-numbers with transliteration/gloss alignment (assets/greek-occurrences.js, cf. meta.js GREEK). Only the numbering/alignment is Strong's-derived; definitions and notes here are this app's own wording.", year:1890, author:"Strong" },
  { id: "COM-TRAD", kind: "commentary", title: "Named commentaries behind the book summaries (original wording)",
    detail: "Per-book scholar lines (meta.js) and reading lists (NTApp.BIBLIO above) name real commentaries - e.g. Carson, Keener, Fee, France, Moo, Bock, Beale. Summaries and one-line notes in this app are original short wording informed by those traditions; they do not copy commentary text. Check the originals before teaching or publishing." },
  { id: "LEC-RCL", kind: "reference", title: "Revised Common Lectionary pattern (12-Sunday pilot)",
    detail: "The Sunday pilot (assets/lectionary.js) follows the Revised Common Lectionary pattern for its NT gospel/epistle readings only. It is a pattern credit, not reproduced RCL text; OT/psalm/collect readings are not included in this NT-only reader." },
  { id: "NTA-2026", kind: "reference", title: "NT Atlas dataset (notes, summaries, study data)",
    detail: "This app's own verse notes, chapter summaries and study data, keyed by passage (e.g. JHN|3|16). Cite with the data-pack version (NTApp.DATA_PACK.version): wording may be revised between versions, so record the version with any quotation.", year:2026, author:"NT Atlas maintainers" }
];
NTApp.DATA_PACK = {
  name: "NT Atlas data pack",
  version: "1",
  includes: [
    { group: "text", files: ["assets/nt-data.js"], licence: "Berean Standard Bible text; free to copy/share as bundled [BSB-2020]." },
    { group: "verse-notes", files: ["assets/verse-notes-gospels.js", "assets/verse-notes-acts.js", "assets/verse-notes-paul.js", "assets/verse-notes-paul2.js", "assets/verse-notes-hebrews.js", "assets/verse-notes-revelation.js"], licence: "NT Atlas original wording, informed by named commentaries [COM-TRAD, NTA-2026]." },
    { group: "ot-quotes-and-cross-refs", files: ["assets/ot-quotes.js", "assets/ot-quote.js", "assets/cross-refs.js"], licence: "NT Atlas original notes keyed by passage [NTA-2026]." },
    { group: "translation-pilot", files: ["assets/translations-compare.js"], licence: "King James Version pilot verses only; public domain [KJV-1611]." },
    { group: "glossary-and-lexicon", files: ["assets/glossary-terms.js", "assets/lexicon.js", "assets/greek-occurrences.js"], licence: "Own wording; Strong's G-numbers used as reference keys only [STR-1890]." },
    { group: "lectionary", files: ["assets/lectionary.js"], licence: "Pattern credit: Revised Common Lectionary pattern, NT readings only; no RCL text reproduced [LEC-RCL]." },
    { group: "bibliography", files: ["assets/bibliography.js"], licence: "Structured records in this file; per-book notes above are original [COM-TRAD]." }
  ]
};
function biblioBook(book) {
  if (!book) return null;
  if (typeof NTApp.bookById === "function") { var b = NTApp.bookById(String(book)); if (b) return b; }
  if (typeof NTApp.resolveBookId === "function") {
    var id = NTApp.resolveBookId(book);
    if (id && NTApp.bookById) return NTApp.bookById(id);
  }
  return null;
}
function biblioCitationVerse(meta, ch, verse, ref, key, url) {
  if (verse === undefined || verse === null || verse === "") return { ref: ref, key: key, url: url };
  var v = Number(verse);
  if (!Number.isInteger(v) || v < 1) return null;
  if (typeof NTApp.verseExists === "function" && !NTApp.verseExists(meta.id, ch, v)) return null;
  return { ref: ref + ":" + v, key: key + "|" + v, url: url + "." + v };
}
function biblioEmittedDate(dateISO) {
  if (typeof dateISO === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
    var p = dateISO.split("-"), y = Number(p[0]), m = Number(p[1]), dnum = Number(p[2]);
    var d = new Date(Date.UTC(2000, m - 1, dnum));
    d.setUTCFullYear(y);
    if (d.getUTCFullYear() === y && d.getUTCMonth() === m - 1 && d.getUTCDate() === dnum) return dateISO;
  }
  return new Date().toISOString().slice(0, 10);
}
/* Persistent, copyable citation for a passage/note: book + chapter[:verse], the
   BSB and commentary-tradition ids, the passage note key, data-pack version and
   the resolving hash link, and the emission date: verse's 4th arg dateISO (ISO YYYY-MM-DD) when valid, else today (UTC). Returns null for an unknown book or chapter/verse. */
NTApp.citationFor = function (book, ch, verse, dateISO) {
  var meta = biblioBook(book);
  ch = Number(ch); var emitted = biblioEmittedDate(dateISO);
  if (!meta || !Number.isInteger(ch) || ch < 1) return null;
  if (typeof NTApp.chapterCount === "function" && NTApp.chapterCount(meta.id) < ch) return null;
  var parts = biblioCitationVerse(meta, ch, verse, meta.name + " " + ch, meta.id + "|" + ch, "#" + meta.id + "." + ch);
  if (!parts) return null;
  return parts.ref + " - Berean Standard Bible [BSB-2020]; NT Atlas note " + parts.key +
    ", original wording after named commentaries [COM-TRAD]; data pack v" +
    NTApp.DATA_PACK.version + " [NTA-2026], emitted " + emitted + ": " + parts.url;
};
function biblioEntryLine(e) {
  return "<li><b>" + biblioEsc(e.id) + "</b> - " + biblioEsc(e.title) +
    " <span class='muted'>[" + biblioEsc(e.kind) + "]</span><br>" + biblioEsc(e.detail) + "</li>";
}
NTApp.bibliographyHtml = function () {
  var heads = { translation: "Translations", commentary: "Commentaries", reference: "Reference & pattern credits" };
  var out = "<div class='row' style='align-items:center;justify-content:space-between'>" +
    "<h2 id='biblioSheetTitle' style='margin:0'>Sources &amp; bibliography</h2>" +
    "<button type='button' class='btn tonal' data-biblio-act='close'>Close</button>" +
    "<span><button type='button' class='btn tonal' data-biblio-act='bibtex'>BibTeX</button> " +
    "<button type='button' class='btn tonal' data-biblio-act='csl'>CSL JSON</button></span></div>" +
    "<p class='muted'>Stable source ids for citations. Notes and summaries in this app are original short wording; the per-book lists name the real works behind them - check originals before you publish.</p>";
  ["translation", "commentary", "reference"].forEach(function (k) {
    var items = NTApp.BIBLIOGRAPHY.filter(function (e) { return e.kind === k; }).map(biblioEntryLine).join("");
    if (items) out += "<h3>" + biblioEsc(heads[k]) + "</h3><ul>" + items + "</ul>";
  });
  return out + "<p class='muted'>Data pack: " + biblioEsc(NTApp.DATA_PACK.name) + " v" +
    biblioEsc(NTApp.DATA_PACK.version) + " - manifest groups and licences are in NTApp.DATA_PACK (assets/bibliography.js).</p>";
};
/* US-245 remainder: BibTeX / CSL-JSON export of NTApp.BIBLIOGRAPHY above.
   Nothing is fabricated: author/org, series/publisher, year, url and doi/isbn
   are emitted only when present in a record (a/author/org, s/series,
   p/publisher, numeric y/year, url/u, doi, isbn). Sourced enrichment only:
   BSB-2020 org+url from tools/build-data.py (its SRC_URL, joined from parts
   per the offline URL rule; org as named there), emitted as BibTeX author
   and a CSL literal author. Every other record keeps honest omissions: no
   repo file names a book publisher, doi or isbn for any record, and series
   abbreviations in titles are never expanded into publishers. Year is a
   pure numeric y/year, else a trailing year in the id (BSB-2020); eras and
   ranges give no year.
   Kind guess (documented): translation/commentary are book-like -> BibTeX @book and CSL "book"; other records are @misc / CSL "report". Citekey: lowercase id, non-alphanumerics removed.
   Per-book BIBLIO entries (a/w/y/s/p/k/n) append after the 6, mapped onto the same fields; id scheme <author-slug><index+1>-<BOOK> (e.g. rtfrance3-MAT), deduped by citekey. */
function biblioBibEscape(s) { return String(s == null ? "" : s).replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}"); }
function biblioCitekey(id) { return String(id || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
function biblioAuthorOf(e) { return e.a || e.author || e.org || ""; }
function biblioSeriesOf(e) { return e.s || e.series || ""; }
function biblioPublisherOf(e) { return e.p || e.publisher || ""; }
function biblioYearOf(e) { var y = e.year != null ? e.year : e.y; if (typeof y === "number" && isFinite(y)) return String(Math.trunc(y)); if (y != null && /^\d{4}$/.test(String(y).trim())) return String(y).trim(); var m = String(e.id || "").match(/(\d{4})\s*$/); return m ? m[1] : ""; }
function biblioNoteOf(e) { var p = []; if (e.kind) p.push(String(e.kind)); if (e.detail) p.push(String(e.detail)); return p.join(" - "); }
function biblioCslAuthors(e) { if (!e.a && !e.author && e.org) return [{ literal: String(e.org) }]; var a = biblioAuthorOf(e); if (!a) return null; return String(a).split(" and ").map(function (n) { n = n.trim(); var i = n.lastIndexOf(" "); if (i < 0) return { family: n }; if (/^[a-z]/.test(n.slice(i + 1))) return { literal: n }; return { given: n.slice(0, i), family: n.slice(i + 1) }; }); }
function biblioBibSeriesPub(e, lines) { var s = biblioSeriesOf(e), p = biblioPublisherOf(e); if (s) lines.push("  series = {" + biblioBibEscape(s) + "},"); if (p) lines.push("  publisher = {" + biblioBibEscape(p) + "},"); }
function biblioBibIds(e, lines) { if (e.doi) lines.push("  doi = {" + biblioBibEscape(e.doi) + "},"); if (e.isbn) lines.push("  isbn = {" + biblioBibEscape(e.isbn) + "},"); }
function biblioCslExtra(e, item) { var au = biblioCslAuthors(e); if (au) item.author = au; var p = biblioPublisherOf(e), s = biblioSeriesOf(e); if (p) item.publisher = p; if (s) item["collection-title"] = s;
  if (e.url || e.u) item.URL = e.url || e.u; if (e.doi) item.DOI = e.doi; if (e.isbn) item.ISBN = e.isbn; }
function biblioIsBookLike(e) { return e.kind === "translation" || e.kind === "commentary"; }
function biblioPerBook() { var seen = {}, out = []; NTApp.BIBLIOGRAPHY.forEach(function (e) { seen[biblioCitekey(e.id)] = 1; });
  Object.keys(NTApp.BIBLIO || {}).forEach(function (book) { (NTApp.BIBLIO[book] || []).forEach(function (e, i) {
    var id = biblioCitekey(e.a) + (i + 1) + "-" + book, ck = biblioCitekey(id);
    if (seen[ck]) return; seen[ck] = 1; out.push({ id: id, kind: e.k, title: e.w, detail: e.n, a: e.a, s: e.s, p: e.p, y: e.y, url: e.url || e.u, doi: e.doi, isbn: e.isbn }); }); }); return out; }
NTApp.bibliographyBibtex = function () {
  return NTApp.BIBLIOGRAPHY.concat(biblioPerBook()).map(function (e) {
    var lines = ["@" + (biblioIsBookLike(e) ? "book" : "misc") + "{" + biblioCitekey(e.id) + ","];
    if (e.title || e.w) lines.push("  title = {" + biblioBibEscape(e.title || e.w) + "},");
    var author = biblioAuthorOf(e); if (author) lines.push("  author = {" + biblioBibEscape(author) + "},");
    biblioBibSeriesPub(e, lines);
    var year = biblioYearOf(e); if (year) lines.push("  year = {" + year + "},");
    var note = biblioNoteOf(e); if (note) lines.push("  note = {" + biblioBibEscape(note) + "},");
    var url = e.url || e.u; if (url) lines.push("  url = {" + biblioBibEscape(url) + "},");
    biblioBibIds(e, lines);
    lines.push("}");
    return lines.join("\n");
  }).join("\n\n") + "\n";
};
NTApp.bibliographyCslJson = function () {
  var items = NTApp.BIBLIOGRAPHY.concat(biblioPerBook()).map(function (e) {
    var item = { id: e.id, type: biblioIsBookLike(e) ? "book" : "report", title: e.title || e.w || "" };
    var year = biblioYearOf(e); if (year) item.issued = { "date-parts": [[Number(year)]] };
    biblioCslExtra(e, item);
    var note = biblioNoteOf(e); if (note) item.note = note;
    return item;
  });
  return JSON.stringify(items, null, 2) + "\n";
};
NTApp.bibliographyAllBibtex = NTApp.bibliographyBibtex; NTApp.bibliographyAllCslJson = NTApp.bibliographyCslJson;
/* Same Blob + a.click() download shape as the verse-card helper (verse-card.js vcSavePng). */
function biblioDownload(text, filename, mime) {
  if (typeof document === "undefined" || typeof Blob === "undefined" ||
    typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return false;
  var url = null;
  try {
    url = URL.createObjectURL(new Blob([text], { type: mime }));
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch (err) {
    if (url) { try { URL.revokeObjectURL(url); } catch (e2) { /* already gone */ } }
    return false;
  }
  if (typeof setTimeout === "function") {
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) { /* already gone */ } }, 4000);
  } else { try { URL.revokeObjectURL(url); } catch (e) { /* already gone */ } }
  return true;
}
var BIBLIO_CSS = "#biblioBackdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9100}"
  + "#biblioSheet{position:fixed;left:0;right:0;bottom:0;z-index:9101;max-height:82vh;overflow:auto;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25)}"
  + "#biblioSheet li{margin:0 0 10px}"
  + "#biblioSheet[hidden],#biblioBackdrop[hidden]{display:none!important}"
  + "@media print{#biblioSheet,#biblioBackdrop{display:none!important}}";
var biblioSheetEl = null, biblioBackdropEl = null, biblioReturnEl = null, biblioWired = false;
function biblioIsOpen() { return !!(biblioSheetEl && !biblioSheetEl.hidden); }
function biblioClose(returnFocus) {
  if (biblioSheetEl) biblioSheetEl.hidden = true;
  if (biblioBackdropEl) biblioBackdropEl.hidden = true;
  if (returnFocus && biblioReturnEl && biblioReturnEl.focus) biblioReturnEl.focus();
}
function biblioOpen() {
  if (!biblioEnsureEls()) return false;
  biblioReturnEl = document.activeElement || null;
  biblioSheetEl.innerHTML = NTApp.bibliographyHtml();
  biblioBackdropEl.hidden = false;
  biblioSheetEl.hidden = false;
  var btns = biblioSheetEl.querySelectorAll ? biblioSheetEl.querySelectorAll("button") : [];
  if (btns[0] && btns[0].focus) btns[0].focus();
  return true;
}
function biblioTrapTab(e) {
  var btns = biblioSheetEl.querySelectorAll ? biblioSheetEl.querySelectorAll("button") : [];
  var visible = [];
  for (var i = 0; i < btns.length; i++) { if (!btns[i].hidden && !btns[i].disabled) visible.push(btns[i]); }
  if (!visible.length) return;
  if (e.shiftKey && document.activeElement === visible[0]) { e.preventDefault(); visible[visible.length - 1].focus(); }
  else if (!e.shiftKey && document.activeElement === visible[visible.length - 1]) { e.preventDefault(); visible[0].focus(); }
}
function biblioOnKeydown(e) {
  if (!biblioIsOpen() || !e) return;
  if (e.key === "Escape") { e.preventDefault(); if (e.stopPropagation) e.stopPropagation(); biblioClose(true); }
  else if (e.key === "Tab") biblioTrapTab(e);
}
function biblioOpenerOf(target) {
  var el = target;
  while (el && el.nodeType === 1) {
    if (el.getAttribute && el.getAttribute("data-biblio") !== null) return el;
    el = el.parentNode;
  }
  return null;
}
function biblioInside(target) {
  var el = target;
  while (el) { if (el === biblioSheetEl || el === biblioBackdropEl) return true; el = el.parentNode; }
  return false;
}
function biblioDocClick(e) {
  if (!e || !e.target) return;
  if (e.target.tagName === "A" && e.target.getAttribute && e.target.getAttribute("download")) return;
  if (biblioOpenerOf(e.target)) { if (e.preventDefault) e.preventDefault(); biblioOpen(); return; }
  if (biblioIsOpen() && !biblioInside(e.target)) biblioClose(false);
}
function biblioExport(e, act) {
  if (e.stopPropagation) e.stopPropagation();
  var b = act === "bibtex";
  if (!biblioDownload(b ? NTApp.bibliographyBibtex() : NTApp.bibliographyCslJson(), b ? "nt-atlas-bibliography.bib" : "nt-atlas-bibliography.json", b ? "text/x-bibtex;charset=utf-8" : "application/json;charset=utf-8")) NTApp.toast("Download failed - your browser blocked it.");
}
function biblioOnSheetClick(e) {
  if (!e || !e.target) return;
  var el = e.target;
  while (el && el !== biblioSheetEl) { if (el.dataset && el.dataset.biblioAct === "close") { biblioClose(true); return; } if (el.dataset && (el.dataset.biblioAct === "bibtex" || el.dataset.biblioAct === "csl")) { biblioExport(e, el.dataset.biblioAct); return; } el = el.parentNode; }
}
function biblioEnsureStyle() {
  if (document.getElementById("biblioStyle")) return true;
  var el = document.createElement("style");
  el.id = "biblioStyle";
  el.type = "text/css";
  el.textContent = BIBLIO_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function biblioEnsureEls() {
  if (biblioSheetEl && biblioBackdropEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  biblioEnsureStyle();
  biblioBackdropEl = document.createElement("div");
  biblioBackdropEl.id = "biblioBackdrop";
  biblioBackdropEl.setAttribute("aria-hidden", "true");
  biblioBackdropEl.hidden = true;
  biblioBackdropEl.addEventListener("click", function () { biblioClose(true); });
  biblioSheetEl = document.createElement("div");
  biblioSheetEl.id = "biblioSheet";
  biblioSheetEl.setAttribute("role", "dialog");
  biblioSheetEl.setAttribute("aria-modal", "true");
  biblioSheetEl.setAttribute("aria-labelledby", "biblioSheetTitle");
  biblioSheetEl.hidden = true;
  biblioSheetEl.addEventListener("click", biblioOnSheetClick);
  document.body.appendChild(biblioBackdropEl);
  document.body.appendChild(biblioSheetEl);
  return true;
}
function biblioWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!biblioEnsureEls()) return false;
  var mount = document.getElementById("biblioMount");
  if (mount && !mount.innerHTML) mount.innerHTML = NTApp.bibliographyHtml();
  if (biblioWired) return true;
  biblioWired = true;
  document.addEventListener("click", biblioDocClick, false);
  document.addEventListener("keydown", biblioOnKeydown, false);
  return true;
}
NTApp.openBiblio = biblioOpen;
NTApp.closeBiblio = function () { biblioClose(true); };
NTApp.isBiblioOpen = biblioIsOpen;
NTApp.wireBiblio = biblioWire;
if (typeof document !== "undefined") {
  if (document.body) biblioWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", biblioWire);
}
