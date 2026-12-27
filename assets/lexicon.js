"use strict";
/* US-016 Greek lexicon pilot: fuller senses behind key terms, complementing the
   plain-English definitions in NTApp.GLOSSARY_TERMS (glossary-terms.js) and the
   occurrence starter set in NTApp.GREEK_TERMS_25 (greek-occurrences.js).
   NTApp.LEXICON keyed by lowercase transliteration:
   {g: Greek script, gloss: short sense label, n: one-line range/nuance note,
    r: 2-3 reference strings, each resolving to a verse in NTApp.NT}.
   Helpers: NTApp.lexiconHtml(translit) -> escaped entry-card HTML ("" if unknown;
   reference chips via NTApp.refChip when available). NTApp.lexiconForTerm(word)
   -> transliteration key for an English word ("" if none), e.g. "love" -> "agape";
   a word already in LEXICON returns itself. Definitions and notes are this app's own. */
window.NTApp = window.NTApp || {};
NTApp.LEXICON = {
agape:{g:"ἀγάπη",gloss:"love (self-giving)",n:"Will acting for the other's good; wider than philia (friendship affection). John's big word for God's love in Christ.",r:["John 3:16","1 Corinthians 13:4","Romans 5:8"]},
agapao:{g:"ἀγαπάω",gloss:"to love",n:"Verb behind agape; John 21 plays agapao against phileo (self-giving love vs friendship-loyalty).",r:["Matthew 22:37","John 21:16","1 John 4:19"]},
pistis:{g:"πίστις",gloss:"faith, trust, faithfulness",n:"Trust that relies on another, and God's own faithfulness; sometimes what is believed (Jude 3).",r:["Hebrews 11:1","Romans 3:28","Galatians 5:6"]},
pisteuo:{g:"πιστεύω",gloss:"to believe, trust",n:"To rely on and entrust oneself to a person; John's favourite verb for responding to Jesus.",r:["John 3:16","Acts 16:31","Romans 10:9"]},
charis:{g:"χάρις",gloss:"grace, gift, favour",n:"Free, unearned kindness that gives; also the thanks or appeal it creates (2 Cor 8-9).",r:["Ephesians 2:8","Romans 3:24","Titus 2:11"]},
charizomai:{g:"χαρίζομαι",gloss:"to give freely, forgive",n:"To grant a favour that costs the giver; Paul uses it of God's pardon in Colossians.",r:["Ephesians 4:32","Colossians 2:13","Colossians 3:13"]},
logos:{g:"λόγος",gloss:"word, message, reason; the Word",n:"Spoken word, gospel message, and (John 1) God's own self-expression in Christ.",r:["John 1:1","John 1:14","Hebrews 4:12"]},
rhema:{g:"ῥῆμα",gloss:"word, utterance",n:"A spoken word or promise (Matt 4:4); the two words overlap freely in the New Testament.",r:["Matthew 4:4","Luke 1:38","Ephesians 6:17"]},
pneuma:{g:"πνεῦμα",gloss:"spirit, breath, wind; the Spirit",n:"Invisible moving power: wind (John 3:8), the human spirit, and God's Holy Spirit.",r:["John 3:8","Romans 8:9","Galatians 5:16"]},
sarx:{g:"σάρξ",gloss:"flesh",n:"Human embodied life in weakness; in Paul also life bent against God (contrast pneuma).",r:["John 1:14","Romans 8:5","Galatians 5:17"]},
soma:{g:"σῶμα",gloss:"body",n:"The whole person embodied; Paul calls both church and believer's body a soma.",r:["Romans 12:1","1 Corinthians 6:19","Philippians 3:21"]},
psyche:{g:"ψυχή",gloss:"soul, life, self",n:"The living self and its inner life; what is risked or saved (Mark 8:35).",r:["Matthew 10:28","Mark 8:35","1 Thessalonians 5:23"]},
ekklesia:{g:"ἐκκλησία",gloss:"church, assembly",n:"People called together; civic assembly in Acts 19, God's people local and worldwide in the letters.",r:["Matthew 16:18","Acts 2:47","Ephesians 5:25"]},
euangelion:{g:"εὐαγγέλιον",gloss:"gospel, good news",n:"Glad news of a heralded victory; Paul's word for the message about Christ (1 Cor 15:1-4).",r:["Romans 1:16","1 Corinthians 15:1","Galatians 1:6"]},
euangelizo:{g:"εὐαγγελίζω",gloss:"to bring good news",n:"The herald's verb; Jesus' Isaianic mission in Luke 4 and Paul's preaching word.",r:["Luke 4:18","Acts 5:42","Romans 10:15"]},
basileia:{g:"βασιλεία",gloss:"kingdom, royal rule",n:"Reign rather than territory: God's rule arriving in Jesus (Rom 14:17).",r:["Matthew 6:33","Romans 14:17","Revelation 11:15"]},
basileus:{g:"βασιλεύς",gloss:"king",n:"Ruler; Jesus confessed and mocked as king (John 18:37; Rev 19:16).",r:["Matthew 2:2","John 18:37","Revelation 19:16"]},
dikaiosyne:{g:"δικαιοσύνη",gloss:"righteousness",n:"Right standing and right doing; in Paul often God's gift reckoned to believers (Phil 3:9).",r:["Matthew 6:33","Romans 3:21","Philippians 3:9"]},
dikaioma:{g:"δικαίωμα",gloss:"righteous requirement, ordinance",n:"A concrete right order or requirement, God's or a court's (Rom 8:4; Rev 15:4).",r:["Romans 2:26","Romans 8:4","Revelation 15:4"]},
dikaioo:{g:"δικαιόω",gloss:"to justify, declare righteous",n:"A judge's verdict: to acquit and reckon right, not to make someone behave (Rom 3:28).",r:["Romans 3:28","Romans 5:1","Galatians 2:16"]},
hamartia:{g:"ἁμαρτία",gloss:"sin",n:"Missing the mark and rebellion in one word; Paul pictures it as a ruling power (Rom 6:12).",r:["Romans 6:12","Hebrews 9:28","1 John 1:8"]},
hamartano:{g:"ἁμαρτάνω",gloss:"to sin",n:"The verb: to miss, stray and offend; Luke 15's son says 'I have sinned'.",r:["Matthew 18:21","Luke 15:18","1 John 1:10"]},
soteria:{g:"σωτηρία",gloss:"salvation",n:"Rescue and wholeness from God; present possession and future hope both (Rom 13:11).",r:["Romans 1:16","Philippians 1:28","Hebrews 2:3"]},
sozo:{g:"σώζω",gloss:"to save, heal, rescue",n:"One verb for rescue and bodily healing; faith that trusts Jesus is 'made well' (Mark 5:34).",r:["Matthew 1:21","Acts 4:12","Mark 5:34"]},
soter:{g:"σωτήρ",gloss:"Saviour",n:"Rescuer; used of God the Father and of Jesus, echoing rulers acclaimed saviour.",r:["Luke 2:11","John 4:42","Titus 2:13"]},
theos:{g:"θεός",gloss:"God",n:"The one God; John 1:1 sets the Word both with God and as God.",r:["John 1:1","1 Timothy 2:5","Hebrews 11:6"]},
kyrios:{g:"κύριος",gloss:"Lord, master",n:"Master and owner; the Septuagint's title for Israel's God, confessed of Jesus in Rom 10:9.",r:["Luke 2:11","Romans 10:9","Philippians 2:11"]},
christos:{g:"χριστός",gloss:"Christ, Anointed One",n:"Septuagint title for God's anointed king and priest; becomes Jesus' name in use.",r:["Matthew 16:16","Acts 2:36","1 Corinthians 15:3"]},
iesous:{g:"Ἰησοῦς",gloss:"Jesus",n:"Greek form of Joshua, 'the LORD saves' (Matt 1:21); the human name at the centre.",r:["Matthew 1:21","Acts 2:36","Philippians 2:10"]},
kaleo:{g:"καλέω",gloss:"to call, invite, name",n:"To summon by name; God's call that names people his own (Rom 8:30).",r:["Romans 8:30","Galatians 5:13","2 Timothy 1:9"]},
ginomai:{g:"γίνομαι",gloss:"to become, come to be, happen",n:"Becoming and happening; John 1:14's hinge: the Word 'became' flesh.",r:["John 1:3","John 1:14","1 Corinthians 9:22"]},
anthropos:{g:"ἄνθρωπος",gloss:"human being, person, people",n:"Humanity as such, male and female; contrasted with theos (Rom 3:4).",r:["Mark 2:27","Luke 2:14","Romans 3:4"]},
gyne:{g:"γυνή",gloss:"woman, wife",n:"Woman, or wife where marriage is in view (Gal 3:28).",r:["John 4:7","Matthew 1:24","Galatians 3:28"]},
zoe:{g:"ζωή",gloss:"life (full, eternal)",n:"Life in its fullness, God's own life given in Christ; contrast bios (livelihood).",r:["John 3:16","John 10:10","Romans 6:23"]},
thanatos:{g:"θάνατος",gloss:"death",n:"Death as enemy and wage; in Paul a power that entered through sin (Rom 5:12).",r:["Romans 5:12","Romans 6:23","James 1:15"]},
apothnesko:{g:"ἀποθνῄσκω",gloss:"to die",n:"To die, a death undergone; Christ died in our place (Rom 6:8).",r:["John 11:50","Romans 6:8","Philippians 1:21"]},
anastasis:{g:"ἀνάστασις",gloss:"resurrection, rising",n:"Standing up again from the dead; Jesus names himself the resurrection (John 11:25).",r:["John 11:25","Acts 24:15","Philippians 3:10"]},
anistemi:{g:"ἀνίστημι",gloss:"to rise up, raise",n:"To stand or raise up; used of Jesus rising and of prophets raised up.",r:["John 20:9","Acts 2:24","Acts 13:34"]},
egeiro:{g:"ἐγείρω",gloss:"to raise, wake, rise",n:"To rouse from sleep or grave; Easter's verb: 'he is risen' (Matt 28:6).",r:["Matthew 28:6","Mark 2:11","Acts 13:23"]},
doxa:{g:"δόξα",gloss:"glory",n:"God's visible splendour and honour, seen in Christ's face (2 Cor 4:6).",r:["Luke 2:14","John 17:5","Revelation 21:23"]},
time:{g:"τιμή",gloss:"honour, value, price",n:"Weight given to a person; what is honoured or, in commerce, paid (1 Pet 2:7).",r:["John 4:44","Romans 13:7","1 Peter 2:7"]},
kosmos:{g:"κόσμος",gloss:"world",n:"The ordered world, humanity in rebellion, and the realm Jesus came to save (John 3:16-17).",r:["John 1:10","John 3:16","1 John 2:15"]},
aion:{g:"αἰών",gloss:"age, eternity",n:"A long span or age; 'this age' against 'the age to come' (Rom 12:2).",r:["Romans 12:2","2 Corinthians 4:4","Hebrews 1:2"]},
kairos:{g:"καιρός",gloss:"appointed time",n:"The fitting, decisive moment; time full of meaning (Mark 1:15).",r:["Mark 1:15","Acts 3:19","Matthew 24:45"]},
hagios:{g:"ἅγιος",gloss:"holy",n:"Set apart to God; God's own holiness shared with his people (1 Pet 1:16).",r:["Matthew 3:11","1 Peter 1:16","Revelation 4:8"]},
hagiasmos:{g:"ἁγιασμός",gloss:"holiness, sanctification",n:"The process and state of being made holy; God's will for his people (1 Thess 4:3).",r:["Romans 6:19","1 Thessalonians 4:3","Hebrews 12:14"]},
hagiazo:{g:"ἁγιάζω",gloss:"to set apart, sanctify",n:"To consecrate for God; Jesus sanctifies himself for his own (John 17:19).",r:["John 17:17","John 17:19","Hebrews 10:10"]},
diakonos:{g:"διάκονος",gloss:"servant, deacon",n:"One who serves; office and attitude together (Phil 1:1).",r:["Matthew 20:26","Romans 16:1","Philippians 1:1"]},
diakonia:{g:"διακονία",gloss:"service, ministry",n:"Practical serving work; Paul's reconciliation-ministry (2 Cor 5:18).",r:["Acts 6:1","Acts 20:24","2 Corinthians 5:18"]},
doulos:{g:"δοῦλος",gloss:"slave, servant",n:"A slave, wholly another's; Paul calls himself Christ's slave (Rom 1:1).",r:["Matthew 6:24","Romans 1:1","Revelation 22:3"]},
douleuo:{g:"δουλεύω",gloss:"to serve as a slave",n:"To be enslaved to a master; free people choose whom they serve (Rom 6:16).",r:["Luke 16:13","Romans 6:16","Galatians 5:13"]},
exousia:{g:"ἐξουσία",gloss:"authority, power",n:"Rightful authority to act; given so believers become God's children (John 1:12).",r:["Matthew 28:18","John 1:12","Romans 13:1"]},
dynamis:{g:"δύναμις",gloss:"power, might",n:"Effective strength and ability; the Spirit's power on witnesses (Acts 1:8).",r:["Matthew 26:64","Acts 1:8","Ephesians 3:20"]},
kratos:{g:"κράτος",gloss:"power, mastery",n:"Ruled might; God's power that raised Christ (Eph 1:19) and ends death (Heb 2:14).",r:["Ephesians 1:19","Hebrews 2:14","1 Peter 5:11"]},
ischys:{g:"ἰσχύς",gloss:"strength",n:"Strained strength; to love God with all one's might (Mark 12:30).",r:["Mark 12:30","Luke 10:27","Ephesians 6:10"]},
arche:{g:"ἀρχή",gloss:"beginning, ruler",n:"First beginning and ruling origin; the Word with God 'in the beginning' (John 1:1).",r:["John 1:1","Revelation 3:14","Hebrews 1:10"]},
telos:{g:"τέλος",gloss:"end, goal",n:"End as goal reached, not only stop; Christ the goal of the law (Rom 10:4).",r:["Matthew 24:14","Romans 10:4","1 Timothy 1:5"]},
teleioo:{g:"τελειόω",gloss:"to perfect, complete",n:"To bring to its goal; Jesus made perfect through suffering (Heb 2:10).",r:["Luke 13:32","John 17:23","Hebrews 2:10"]},
teleios:{g:"τέλειος",gloss:"mature, complete",n:"Grown to full stature; be perfect as the Father is (Matt 5:48).",r:["Matthew 5:48","1 Corinthians 14:20","James 1:4"]},
metanoia:{g:"μετάνοια",gloss:"repentance",n:"Change of mind that turns life around; God's gift producing fruit (Acts 11:18).",r:["Matthew 3:8","Acts 11:18","Romans 2:4"]},
metanoeo:{g:"μετανοέω",gloss:"to repent",n:"Turn around in mind and direction; the first gospel word (Mark 1:15).",r:["Mark 1:15","Acts 2:38","Revelation 2:5"]},
epistrepho:{g:"ἐπιστρέφω",gloss:"to turn, return",n:"To turn back toward God; Isaiah's word for conversion (Luke 1:17).",r:["Luke 1:17","Acts 3:19","Matthew 13:15"]},
apistia:{g:"ἀπιστία",gloss:"unbelief",n:"Refusal to trust; even Jesus marvelled at it (Mark 6:6).",r:["Mark 6:6","Romans 11:20","Hebrews 3:19"]},
elpis:{g:"ἐλπίς",gloss:"hope",n:"Confident expectation, not wishful thinking; an anchor (Heb 6:19).",r:["Romans 5:2","1 Corinthians 15:19","Hebrews 6:19"]},
elpizo:{g:"ἐλπίζω",gloss:"to hope",n:"To trust forward into God's future; Paul hopes in God (Phil 1:20).",r:["Romans 8:24","Philippians 1:20","1 Peter 1:13"]},
hypomone:{g:"ὑπομονή",gloss:"endurance",n:"Staying under a load without quitting; hope's companion (Rom 5:3).",r:["Romans 5:3","James 1:3","Romans 15:4"]},
makrothymia:{g:"μακροθυμία",gloss:"patience, long-suffering",n:"Long temper toward people; God's patience while all can repent (2 Pet 3:9).",r:["Galatians 5:22","Ephesians 4:2","2 Peter 3:9"]},
prautes:{g:"πραΰτης",gloss:"gentleness, meekness",n:"Strength under control; the Spirit's fruit (Gal 5:23).",r:["Galatians 5:23","2 Timothy 2:25","1 Peter 3:4"]},
tapeinos:{g:"ταπεινός",gloss:"humble, lowly",n:"Low in place; God gives grace to the lowly (James 4:6), Jesus lowly in heart (Matt 11:29).",r:["Matthew 11:29","James 4:6","1 Peter 5:5"]},
parabasis:{g:"παράβασις",gloss:"transgression",n:"Stepping across a line; law-breaking that brings liability (Rom 5:14).",r:["Romans 5:14","Galatians 3:19","Hebrews 2:2"]},
paraptoma:{g:"παράπτωμα",gloss:"trespass, lapse",n:"A fall beside the path; one trespass, yet grace superabounds (Rom 5:15).",r:["Romans 5:15","Romans 11:12","James 5:16"]},
anomia:{g:"ἀνομία",gloss:"lawlessness",n:"Life without God's law; the workers of lawlessness (Matt 7:23).",r:["Matthew 7:23","Romans 6:19","Titus 2:14"]},
nomos:{g:"νόμος",gloss:"law",n:"God's instruction and order; by law's works no flesh is justified (Rom 3:20).",r:["Romans 3:20","Romans 7:12","James 1:25"]},
entole:{g:"ἐντολή",gloss:"commandment",n:"An authoritative instruction; love keeps Christ's commandments (John 14:15).",r:["Matthew 19:17","John 14:15","Romans 13:9"]},
kerygma:{g:"κήρυγμα",gloss:"proclamation",n:"The heralded message itself; God's foolish-seeming proclamation saves (1 Cor 1:21).",r:["1 Corinthians 1:21","1 Corinthians 15:14"]},
kerysso:{g:"κηρύσσω",gloss:"to proclaim, preach",n:"To herald publicly, as a crier; John's and Paul's preaching verb.",r:["Matthew 3:1","Mark 1:4","Acts 8:5"]},
didasko:{g:"διδάσκω",gloss:"to teach",n:"To instruct; Jesus teaching in synagogues and temple courts.",r:["Matthew 4:23","Mark 6:2","John 7:14"]},
didache:{g:"διδαχή",gloss:"teaching, instruction",n:"What is taught and its authority; crowds amazed at Jesus' teaching (Matt 7:28).",r:["Matthew 7:28","Mark 1:22","John 7:16"]},
mathetes:{g:"μαθητής",gloss:"disciple, learner",n:"A learner attached to a teacher; making disciples of all nations (Matt 28:19).",r:["Matthew 28:19","John 8:31","Acts 6:1"]},
epignosis:{g:"ἐπίγνωσις",gloss:"full knowledge, recognition",n:"Knowledge that fully recognises; maturity in knowing Christ (Col 1:10).",r:["Romans 1:28","Ephesians 1:17","Colossians 1:10"]},
gnosis:{g:"γνῶσις",gloss:"knowledge",n:"Knowing, true or merely claimed; knowledge puffs up without love (1 Cor 8:1).",r:["Romans 10:2","1 Corinthians 8:1","2 Peter 1:5"]},
sophia:{g:"σοφία",gloss:"wisdom",n:"Skilled wisdom from God; Christ the wisdom of God (1 Cor 1:24).",r:["Matthew 13:54","1 Corinthians 1:21","James 3:17"]},
synesis:{g:"σύνεσις",gloss:"understanding",n:"Joined-up understanding; wisdom and understanding from God (Col 1:9).",r:["Mark 12:33","Colossians 1:9","2 Timothy 2:7"]},
koinonia:{g:"κοινωνία",gloss:"fellowship, sharing",n:"Partnership and shared participation; devoted to it from Pentecost (Acts 2:42).",r:["Acts 2:42","1 Corinthians 10:16","Philippians 2:1"]},
martyria:{g:"μαρτυρία",gloss:"testimony, witness",n:"Evidence given in testimony; John's Gospel runs on witness (John 1:7).",r:["John 1:7","Acts 22:18","Revelation 1:2"]},
diatheke:{g:"διαθήκη",gloss:"covenant, testament",n:"A binding arrangement God makes; new covenant in Christ's blood (Luke 22:20).",r:["Luke 1:72","Romans 11:27","Hebrews 8:6"]},
epangelia:{g:"ἐπαγγελία",gloss:"promise",n:"A solemn promise; the Father's promised Spirit (Acts 1:4).",r:["Acts 1:4","Romans 4:13","2 Corinthians 1:20"]},
erchomai:{g:"ἔρχομαι",gloss:"to come",n:"To come, arrive; 'Come to me' (Matt 11:28) and the Spirit blowing where it wills.",r:["Matthew 11:28","John 6:35","Revelation 22:17"]},
horao:{g:"ὁράω",gloss:"to see",n:"To see with perceiving eyes; 'Come and see' (John 1:39).",r:["John 1:39","John 20:29","Hebrews 11:27"]},
akouo:{g:"ἀκούω",gloss:"to hear",n:"To hear and heed; faith comes by hearing (Rom 10:17).",r:["Matthew 11:15","John 10:27","Romans 10:17"]},
lego:{g:"λέγω",gloss:"to say, tell",n:"To say, speak, mean; Jesus saying things only he could say (John 8:58).",r:["Matthew 5:3","John 8:58","Luke 1:38"]},
dokimazo:{g:"δοκιμάζω",gloss:"to test, approve",n:"To assay and approve after testing, as metal; test everything (1 Thess 5:21).",r:["Luke 12:56","Romans 2:18","1 Thessalonians 5:21"]},
peirasmos:{g:"πειρασμός",gloss:"trial, temptation",n:"A test that reveals or tempts; fall not into temptation (Matt 6:13).",r:["Matthew 6:13","James 1:2","1 Peter 4:12"]},
katara:{g:"κατάρα",gloss:"curse",n:"A binding curse; Christ became a curse for us (Gal 3:13).",r:["Galatians 3:10","Galatians 3:13"]},
eulogia:{g:"εὐλογία",gloss:"blessing",n:"Good word spoken over a person; every spiritual blessing in Christ (Eph 1:3).",r:["Ephesians 1:3","Romans 15:29","James 3:10"]},
katallasso:{g:"καταλλάσσω",gloss:"to reconcile",n:"To exchange hostility for peace; God reconciling the world (2 Cor 5:19).",r:["Romans 5:10","2 Corinthians 5:18","2 Corinthians 5:20"]},
katallage:{g:"καταλλαγή",gloss:"reconciliation",n:"The exchanged relationship itself: enemy to friend through Christ (Rom 5:11).",r:["Romans 5:11","Romans 11:15","2 Corinthians 5:18"]},
apolytrosis:{g:"ἀπολύτρωσις",gloss:"redemption, release",n:"Loosing by payment; release through his blood (Eph 1:7).",r:["Luke 21:28","Romans 3:24","Ephesians 1:7"]},
anathema:{g:"ἀνάθεμα",gloss:"cursed, devoted to destruction",n:"Handed over to God for destruction; Paul would rather be it for Israel (Rom 9:3).",r:["Romans 9:3","Galatians 1:8","1 Corinthians 16:22"]},
krisis:{g:"κρίσις",gloss:"judgment",n:"The act and day of judging; this is the judgment, light rejected (John 3:19).",r:["John 3:19","John 5:22","James 2:13"]},
krino:{g:"κρίνω",gloss:"to judge, decide",n:"To separate and decide; do not judge, or be judged (Matt 7:1).",r:["Matthew 7:1","Romans 2:1","Romans 14:10"]},
krima:{g:"κρίμα",gloss:"judgment, verdict",n:"A court's verdict handed down; judgment begins with God's household (1 Pet 4:17).",r:["Romans 2:2","James 3:1","1 Peter 4:17"]},
katakrino:{g:"κατακρίνω",gloss:"to condemn",n:"To judge against; who is the one who condemns? (Rom 8:34).",r:["Matthew 12:41","Romans 8:34","James 2:9"]},
eusebeia:{g:"εὐσέβεια",gloss:"godliness",n:"Reverent godliness in life; training in godliness (1 Tim 4:7).",r:["Titus 1:1","1 Timothy 4:7","2 Peter 1:6"]},
pneumatikos:{g:"πνευματικός",gloss:"spiritual",n:"Of the Spirit; spiritual gifts and Spirit-led people (1 Cor 12:1).",r:["1 Corinthians 2:13","1 Corinthians 12:1","Galatians 6:1"]},
psychikos:{g:"ψυχικός",gloss:"natural, unspiritual",n:"Ruled by mere natural life; contrasted with pneumatikos (1 Cor 2:14).",r:["1 Corinthians 2:14","James 3:15","Jude 1:19"]},
sarkikos:{g:"σαρκικός",gloss:"fleshly",n:"Flesh-ruled; babies in Christ, still fleshly (1 Cor 3:1-3).",r:["Romans 7:14","1 Corinthians 3:1","1 Corinthians 3:3"]},
kardia:{g:"καρδία",gloss:"heart",n:"The inner person: thoughts, will and affections together; pure in heart (Matt 5:8).",r:["Matthew 5:8","Romans 10:10","Hebrews 4:12"]},
nous:{g:"νοῦς",gloss:"mind",n:"The reasoning mind renewed by God (Rom 12:2); Paul's inner man (Rom 7:23).",r:["Romans 7:23","Romans 12:2","Ephesians 4:23"]},
katapetasma:{g:"καταπέτασμα",gloss:"veil, curtain",n:"Temple curtain tearing at the crucifixion (Matt 27:51); opened way in Hebrews.",r:["Matthew 27:51","Hebrews 9:3","Hebrews 10:20"]},
paradeisos:{g:"παράδεισος",gloss:"paradise",n:"Garden of delight; promised to the crucified thief (Luke 23:43).",r:["Luke 23:43","2 Corinthians 12:4","Revelation 2:7"]},
paradidomi:{g:"παραδίδωμι",gloss:"to hand over, betray",n:"To hand over a person; Judas handed Jesus over, God handed him up (Rom 8:32).",r:["Matthew 10:4","Romans 8:32","1 Corinthians 5:5"]},
paradosis:{g:"παράδοσις",gloss:"tradition handed down",n:"Teaching passed hand to hand; human tradition against God's word (Mark 7:3).",r:["Matthew 15:2","Mark 7:3","Galatians 1:14"]},
proskyneo:{g:"προσκυνέω",gloss:"to worship, bow down",n:"To bow in homage; worship in spirit and truth (John 4:23).",r:["Matthew 2:2","Matthew 4:10","John 4:23"]},
latreuo:{g:"λατρεύω",gloss:"to serve, worship",n:"Priestly service rendered to God alone (Matt 4:10).",r:["Matthew 4:10","Luke 1:74","Romans 1:9"]},
eikon:{g:"εἰκών",gloss:"image",n:"Image that represents; Christ the image of the invisible God (Col 1:15).",r:["Romans 8:29","Colossians 1:15","Hebrews 1:3"]},
stauros:{g:"σταυρός",gloss:"cross",n:"The execution stake become God's saving sign; word of the cross (1 Cor 1:18).",r:["1 Corinthians 1:18","Galatians 6:14","Philippians 3:18"]},
stauroo:{g:"σταυρόω",gloss:"to crucify",n:"To execute by crucifixion; 'crucify him' (Mark 15:13).",r:["Matthew 23:34","Mark 15:13","John 19:6"]},
hypostasis:{g:"ὑπόστασις",gloss:"substance, assurance",n:"What stands under; the Son is the imprint of God's being (Heb 1:3), and elsewhere steady assurance (Heb 11:1).",r:["Hebrews 1:3","Hebrews 3:14","Hebrews 11:1"]},
epithymia:{g:"ἐπιθυμία",gloss:"desire, craving",n:"Strong craving, good or disordered; looking lustfully (Matt 5:28).",r:["Matthew 5:28","Romans 7:7","James 1:14"]},
zelos:{g:"ζῆλος",gloss:"zeal, jealousy",n:"Boiling zeal or jealousy; zeal for God without knowledge (Rom 10:2).",r:["John 2:17","Romans 10:2","Galatians 4:17"]},
phthonos:{g:"φθόνος",gloss:"envy, ill-will",n:"Grudging ill-will at another's good; among the flesh's works (Gal 5:21).",r:["Mark 7:22","Romans 1:29","Galatians 5:21"]},
anothen:{g:"ἀνώθεν",gloss:"again; from above",n:"Double sense Jesus exploits: Nicodemus hears 'again', Jesus means 'from above' (John 3:3).",r:["John 3:3","John 3:7","James 1:17"]},
parakletos:{g:"παράκλητος",gloss:"advocate, helper, comforter",n:"One called alongside to plead and help; the Spirit in John 14-16, Jesus in 1 John 2:1.",r:["John 14:16","John 14:26","1 John 2:1"]},
apokalypsis:{g:"ἀποκάλυψη",gloss:"revelation, unveiling",n:"Unveiling of what was hidden; Christ's unveiling opens Revelation (Rev 1:1).",r:["Luke 2:32","Romans 8:19","Revelation 1:1"]},
prophetes:{g:"προφήτης",gloss:"prophet",n:"One who speaks for God; Jesus reckoned a prophet (Luke 24:19).",r:["Luke 24:19","Acts 3:22","Revelation 22:6"]},
presbyteros:{g:"πρεσβύτερος",gloss:"elder",n:"Senior leader; elders in Acts and Revelation's twenty-four (Rev 4:4).",r:["Acts 20:17","1 Peter 5:1","Revelation 4:4"]},
poimen:{g:"ποιμήν",gloss:"shepherd",n:"Shepherd of the flock; the good shepherd lays down his life (John 10:11).",r:["John 10:11","Hebrews 13:20","1 Peter 5:4"]}
};
var LEX_ALIASES = {
  love:"agape", faith:"pistis", faithfulness:"pistis", believe:"pisteuo",
  grace:"charis", word:"logos", spirit:"pneuma", flesh:"sarx", body:"soma",
  soul:"psyche", church:"ekklesia", gospel:"euangelion", kingdom:"basileia",
  king:"basileus", righteousness:"dikaiosyne", sin:"hamartia",
  salvation:"soteria", saviour:"soter", savior:"soter", god:"theos",
  lord:"kyrios", christ:"christos", jesus:"iesous", call:"kaleo",
  become:"ginomai", life:"zoe", death:"thanatos", resurrection:"anastasis",
  glory:"doxa", honour:"time", honor:"time", world:"kosmos", age:"aion",
  holy:"hagios", holiness:"hagiasmos", servant:"diakonos", slave:"doulos",
  authority:"exousia", power:"dynamis", beginning:"arche", end:"telos",
  repentance:"metanoia", hope:"elpis", endurance:"hypomone",
  patience:"makrothymia", gentleness:"prautes", law:"nomos",
  commandment:"entole", preach:"kerysso", preaching:"kerygma",
  teach:"didasko", teaching:"didache", disciple:"mathetes",
  knowledge:"gnosis", wisdom:"sophia", understanding:"synesis",
  fellowship:"koinonia", witness:"martyria", covenant:"diatheke",
  promise:"epangelia", come:"erchomai", see:"horao", hear:"akouo",
  test:"dokimazo", trial:"peirasmos", curse:"katara", blessing:"eulogia",
  reconciliation:"katallage", redemption:"apolytrosis", judgment:"krisis",
  godliness:"eusebeia", spiritual:"pneumatikos", heart:"kardia",
  mind:"nous", veil:"katapetasma", paradise:"paradeisos",
  tradition:"paradosis", worship:"proskyneo", image:"eikon",
  cross:"stauros", desire:"epithymia", zeal:"zelos", envy:"phthonos",
  prophet:"prophetes", elder:"presbyteros", shepherd:"poimen",
  revelation:"apokalypsis"
};
function lexEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function lexKey(s) {
  var t = String(s || "").toLowerCase().trim();
  if (t.normalize) t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return t.replace(/[^a-z]/g, "");
}
function lexChip(ref) {
  return NTApp.refChip ? NTApp.refChip(ref) : lexEsc(ref);
}
NTApp.lexiconHtml = function (translit) {
  var key = lexKey(translit), e = NTApp.LEXICON[key];
  if (!e) return "";
  var refs = (e.r || []).map(lexChip).join(" ");
  return "<div class='lexicon-card'><p class='lexicon-head'><span class='lexicon-translit'>" +
    lexEsc(key) + "</span> <span class='lexicon-greek' lang='el'>" + lexEsc(e.g) +
    "</span></p><p class='lexicon-gloss'>" + lexEsc(e.gloss) +
    "</p><p class='lexicon-note'>" + lexEsc(e.n) +
    "</p><p class='lexicon-refs'>" + refs + "</p></div>";
};
NTApp.lexiconForTerm = function (word) {
  var key = lexKey(word);
  if (NTApp.LEXICON[key]) return key;
  if (LEX_ALIASES[key]) return LEX_ALIASES[key];
  if (key.length > 3 && key.slice(-1) === "s") key = key.slice(0, -1);
  return NTApp.LEXICON[key] ? key : LEX_ALIASES[key] || "";
};

