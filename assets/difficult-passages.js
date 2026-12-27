"use strict";
window.NTApp = window.NTApp || {};
/* Difficult passages library (US-020): flagged hard texts for teachers, in this app's own words.
   Keys are "BOOK|chapter|startVerse" of the Reader SECTION that contains the passage (startVerse is
   that section's first verse; a passage may sit mid-section, and the verses in question are named
   in the text). Each entry has at least two readings stated fairly in h, plus a teaching caution.
   t = short title of the difficulty; w = why it is hard; h = how to handle it. */
NTApp.DIFFICULT = {
  "MAT|1|1": {
    t: "Two genealogies that do not match",
    w: "Matthew's list runs from Abraham to Joseph, Luke's runs back from Jesus to Adam, and the names differ for centuries. Readers who expect one tidy family tree feel the difference as an error before they meet either man's purpose.",
    h: "One reading: the lists serve different aims, Matthew tracing the legal royal line through Solomon, Luke tracing Jesus' human line through Nathan, so they need not be identical. Another reading: later harmonisations (a levirate marriage, or Mary named in Luke's parenthetical) try to make one list do both jobs. Teaching caution: show both lists side by side (Matthew 1:1-17; Luke 3:23-38) and name the divergences plainly; do not quietly blend them into a third list neither evangelist wrote.",
  },
  "MAT|2|16": {
    t: "Herod kills the Bethlehem boys",
    w: "Herod, warned of a newborn king, has every boy two and under in Bethlehem killed, and Matthew closes the scene with Rachel weeping and refusing comfort. The horror sits inside a birth story, and God's protection of Jesus is framed by children God does not protect.",
    h: "One reading: Matthew writes theology, not a census: like Pharaoh before Moses, a tyrant who fears the promised child, and the weeping mother is God's own grief voiced in Scripture (Matthew 2:16-18). Another reading: some note the silence of other histories and ask how much weight the episode can bear, while still hearing Matthew's point about evil opposing the king. Teaching caution: name the grief before explaining it, keep focus on Herod's violence rather than on the victims' worth, and never use the passage to soften grief in the room.",
  },
  "MAT|10|34": {
    t: "I came not to bring peace, but a sword",
    w: "Jesus warns that following him will set son against father and daughter against mother (Matthew 10:34-37). In a passage treasured for comfort, the saying sounds like a licence for coldness at home.",
    h: "One reading: the sword divides by allegiance, not by intent, in households torn over whether to follow Jesus, and the point is the cost of loyalty in a hostile town. Another reading: the language echoes Micah's picture of a fractured age, so Jesus describes a symptom of the times rather than commanding family rupture. Teaching caution: distinguish predicting division from causing it, and care pastorally for hearers whose dearest relationships are the ones under strain.",
  },
  "MAT|19|1": {
    t: "Divorce and the one exception",
    w: "Asked whether a man may divorce his wife for any cause, Jesus allows an exception for sexual immorality (Matthew 19:9) while speaking of marriage as what God has joined. Churches have built very different rules on those few words, and hearers often carry divorce in their own past.",
    h: "One reading: the exception is narrow: divorce is permitted for sexual immorality, and remarriage after divorce amounts to adultery. Another reading: the exception guards an innocent wife wrongly suspected, and the wider canon leaves pastoral room where a marriage has already broken (1 Corinthians 7:15). Teaching caution: teach the texts in Matthew 19:3-12 and 1 Corinthians 7:10-16 together, state your church's practice honestly, and refuse to let a lesson become a verdict on the divorced people present.",
  },
  "MAT|25|31": {
    t: "Eternal punishment and the sheep and the goats",
    w: "The Son of Man sends the goats into eternal punishment and the righteous into eternal life (Matthew 25:41-46), sorting people by whether they fed and visited the least. The word for the punishment's length is also the word for the life beside it, and that parallel carries real weight.",
    h: "One reading: the punishment is everlasting conscious suffering, matching the everlasting life of the righteous in the same breath. Another reading: the emphasis falls on final, irreversible exclusion from the king's presence, with the length argued from other texts rather than settled by this one word alone. Teaching caution: present both readings with Matthew 25:31-46 open, keep the criterion (care for the vulnerable) central, and avoid using the passage to frighten hearers into charity.",
  },
  "MAT|27|3": {
    t: "How Judas died: Matthew's account",
    w: "In Matthew, Judas hangs himself, the priests buy a burial field with the blood money, and the field is explained by a prophecy attributed to Jeremiah that closely matches Zechariah (Matthew 27:3-10). The manner of death, the buyers, and the attribution all raise questions at once.",
    h: "One reading: Matthew tells the story from the priests' side: remorse, returned silver, and a field bought by scapegoats, with Jeremiah standing for the prophetic tradition rather than for one exact book. Another reading: Matthew and Acts each preserve a true facet (hanging, then a fall in the same plot of land), and the prophecy blends Jeremiah's broken-pottery imagery with Zechariah's thirty pieces. Teaching caution: read Matthew 27:3-10 beside Acts 1:18-19 aloud, name both differences, and let learners see how evangelists assign meaning rather than merely report.",
  },
  "JHN|6|22": {
    t: "Eat my flesh, drink my blood",
    w: "Jesus speaks of eating his flesh and drinking his blood as the way to life, and many disciples walk away saying the saying is hard (John 6:53-66). Hearers can hear cannibalism, sacrament, or metaphor, and the text itself gives them all three to wrestle with.",
    h: "One reading: the language is sacramental: eating and drinking picture real participation in Christ, as the Lord's Supper later speaks of his body and blood. Another reading: Jesus glosses himself, saying the words are spirit and life and that coming and believing are the response (John 6:35-40, 63), so the picture is of faith receiving him. Teaching caution: keep John's own explanation in view before drawing eucharistic conclusions, acknowledge why hearers left in John 6:66, and avoid mocking either instinct.",
  },
  "JHN|12|37": {
    t: "He has blinded their eyes",
    w: "After signs that should have convinced, John quotes Isaiah: they could not believe, for he has blinded their eyes and hardened their heart (John 12:39-41). The difficulty is plain: unbelief is presented as both people's refusal and God's act.",
    h: "One reading: long refusal brings its own blindness: a heart repeatedly shut is finally given over, and God confirms the path people chose. Another reading: John reads Israel's history through Isaiah's commission, where hardening describes a generation's settled response to the message, not a decree isolating individuals from the first moment. Teaching caution: keep John's other notes (Jesus still invites; some rulers believed but were afraid, John 12:42-43) in the same lesson, and never preach hardening as a reason to stop inviting.",
  },
  "ACT|1|12": {
    t: "How Judas died: Acts' account",
    w: "Peter says Judas acquired a field and, falling headlong, burst open, and the place is called the Field of Blood because of it (Acts 1:18-19). Set beside Matthew's hanging, the scene differs in manner, in who buys the field, and in who is blamed.",
    h: "One reading: both accounts hold: Judas hanged himself, and his body later fell when the rope or branch gave way in that same field, bought with the priests' money. Another reading: each writer keeps the strand his story needs, Matthew blaming the priests who spent blood money, Luke naming Judas as the field's buyer who paid with his life. Teaching caution: read Acts 1:16-26 and Matthew 27:3-10 side by side without forcing a single composite, and note Peter's use of the psalms (Acts 1:20) as interpretation, not reportage.",
  },
  "ACT|5|1": {
    t: "Ananias and Sapphira die for a lie",
    w: "A couple sell property, keep back part of the price while claiming to give it all, and both fall dead after confronting Peter and the apostles (Acts 5:1-10). Nothing in the scene prepares a reader for death as the response to deceit about money, and the church's fear afterward is part of the point.",
    h: "One reading: the sin is lying to the Holy Spirit and testing God, a covenant undercutting at the church's birth, and the deaths warn the community that grace is not cheap theatre. Another reading: Luke narrates a founding crisis in which fraud against a Spirit-filled community meets the holiness of that community, and the emphasis falls on the lie confessed in the open. Teaching caution: name the gravity, the deceit, before the severity, of the deaths, and give room for hearers who fear a God of ambush; do not turn the passage into a threat about giving.",
  },
  "ACT|5|24": {
    t: "We must obey God rather than men",
    w: "Arrested for preaching, the apostles tell the council that God must be obeyed rather than men (Acts 5:29), and the council backs down. Set beside Romans 13, the sentence can be heard as a standing excuse for disobeying any authority one dislikes.",
    h: "One reading: the duty is real but bounded: when rulers command the church to stop obeying Christ's commission, obedience to God wins (Acts 5:27-32). Another reading: Acts shows the pattern each time, respectful speech, witness under threat, and acceptance of consequences, so the principle is narrow and costly rather than rebellious. Teaching caution: pair Acts 5:29 with Romans 13:1-7 in the same session, and insist that the exception proves itself by willingness to suffer, not by convenience.",
  },
  "ROM|1|18": {
    t: "Wrath, exchanged desires, and Romans 1",
    w: "Paul says God's wrath is revealed against ungodliness, and describes people exchanging truth for lies and given over to dishonourable passions (Romans 1:24-27). Readers argue over whether the passage condemns every same-sex relationship or names the exploitative practices of the ancient city, and over how wrath works through the desires it describes.",
    h: "One reading: the passage condemns same-sex acts as part of a wider indictment of idolatry, with Romans 1:26-27 read alongside 1 Corinthians 6:9-11. Another reading: the targets are temple prostitution, pederasty, and lust that trades faithful marriage for excess, so the scope differs while the idolatry frame stands. Teaching caution: teach Romans 1:18-32 whole, as an indictment that soon turns on the judging reader (Romans 2:1-3), and let no hearer leave thinking the passage was aimed only at someone else.",
  },
  "ROM|9|6": {
    t: "Jacob I loved, Esau I hated",
    w: "Paul insists God's word has not failed, arguing from Isaac and Ishmael, Jacob and Esau, and Pharaoh that mercy and hardening rest with God (Romans 9:6-18). The comfort for some hearers is the scandal for others: choice before birth or deeds, and vessels made for honour and dishonour.",
    h: "One reading: election stands on God's call prior to works: mercy is God's prerogative, and hardening Pharaoh displays God's power within his purposes. Another reading: Paul reads Israel's history and vocation, persons standing for peoples, and the chapter ends looking toward unbelief judged and mercy shown to all (Romans 11:32). Teaching caution: read Romans 9 with Romans 11 open, distinguish what Paul asserts from what hearers project onto individuals, and care pastorally for hearers who fear they are the vessel made for dishonour.",
  },
  "ROM|11|1": {
    t: "A table become a trap",
    w: "Paul, arguing that God has not rejected his people, quotes the psalm's wish that the table of the comfortable become a snare and their eyes be darkened (Romans 11:9-10). An imprecatory wish, blessing turned to curse, sits inside a letter about mercy, and hearers feel scripture wishing harm.",
    h: "One reading: Paul applies the psalm as a diagnosis of the present moment: Israel's leaders, like the psalm's banqueters, trusted the feast and stumbled over the stone God laid (Romans 9:32-33), so the words describe a visible hardening. Another reading: the citation warns every comfortable table, Gentile included, that gifts can blind the gifted, and its sting is aimed at ingratitude rather than at a nation alone. Teaching caution: read Romans 11:1-10 with the branch metaphor that follows (Romans 11:11-24), and forbid using the psalm to curse present-day Jews or any other group by name.",
  },
  "ROM|13|1": {
    t: "Submit to the governing authorities",
    w: "Paul commands submission to governing authorities as instituted by God and warns that resistance brings judgment on oneself (Romans 13:1-4), writing under Nero. The text has been used to bless good governments and bad alike, and hearers under unjust rulers hear a demand with no handle.",
    h: "One reading: submission is the norm: authorities hold a God-given place for order and punishment of evil, and Romans 13:1-7 states a standing duty. Another reading: the duty has visible limits, shown when rulers command evil: obey God first, accept the cost, and read Romans 13 under Acts 4:19 and 5:29. Teaching caution: teach the passage with both sets of texts open, honour hearers living under coercion, and never quote Romans 13 to silence a complaint God himself records (the martyrs' cry in Revelation 6:10).",
  },
  "1CO|5|1": {
    t: "Hand this man over to Satan",
    w: "A man is living with his father's wife, the church is proud instead of grieving, and Paul tells them to hand the man over to Satan so his spirit may be saved (1 Corinthians 5:1-5). Excommunication with a destructive aim sounds like cruelty, and the victim in the household goes unnamed.",
    h: "One reading: expulsion is medicinal: removing the man from the community confronts him with the world he chose, aiming at repentance and eventual restoration (2 Corinthians 2:5-11). Another reading: handing over to Satan means placing him outside the church's protection in a world Paul believed Satan prowls, a last-resort discipline after public refusal to grieve. Teaching caution: keep the stated goal (that his spirit be saved, 1 Corinthians 5:5) attached to every mention, name the silence around the woman, and model the restoration the sequel shows.",
  },
  "1CO|7|1": {
    t: "Divorce, desertion, and remarriage",
    w: "Paul gives the Lord's word against separation, then his own judgment allowing the believer to let an unbelieving partner go if the partner leaves (1 Corinthians 7:10-15). The passage distinguishes commands from counsel, and divorced hearers usually hear the distinction only after hearing the prohibition.",
    h: "One reading: marriage binds for life with narrow exit: no separation, and if separation occurs, remain unmarried or be reconciled, with death ending the bond (1 Corinthians 7:39). Another reading: Paul himself opens a door where desertion breaks the marriage in fact, adding that God has called the deserted believer to peace and leaving hard cases to pastoral judgment. Teaching caution: present both the Lord's word and Paul's distinction (1 Corinthians 7:10-16) before any application, state your church's practice openly, and make room for the deserted without branding them.",
  },
  "1CO|11|1": {
    t: "Head coverings and honour in worship",
    w: "Paul teaches that a woman praying or prophesying with uncovered head dishonours her head, argues from creation, angels, and nature, and asks whether hair itself is a covering (1 Corinthians 11:2-16). Modern hearers cannot tell which parts of the argument are timeless, and the passage is often the first wordy stumbling block in the letter.",
    h: "One reading: a covering in worship was an apostolic practice marking order and authority, to be kept because Paul grounds it in creation rather than in Corinthian custom. Another reading: hair, covering, and shamed appearance carried local meanings in Corinth, and Paul's concern is propriety and mutual recognition (1 Corinthians 11:13-15) within a church where women do pray and prophesy. Teaching caution: disentangle Paul's several arguments before applying any one of them, honour consciences on both sides, and notice that the passage assumes women's public prayer rather than banning it.",
  },
  "1CO|14|26": {
    t: "Women should be silent in the churches",
    w: "In the orderly-worship section Paul says women should keep silent in the churches and ask their husbands at home (1 Corinthians 14:34-35), yet earlier in the same letter women pray and prophesy (1 Corinthians 11:5). The two instructions sit three chapters apart and appear to collide.",
    h: "One reading: silence is a standing instruction: women keep silent in the assembly and learn at home, as 1 Timothy 2:11-12 is also read to teach. Another reading: the silence targets disruptive questioning of prophets while order is restored (1 Corinthians 14:26-33, 40), since Paul has already pictured women prophesying and commends judging what is said. Teaching caution: place 1 Corinthians 11:5 and 14:34-35 on the same page and make learners reconcile them, and refuse arguments that settle the question by silencing the women in the room.",
  },
  "2TH|2|1": {
    t: "God sends them a delusion",
    w: "Of the man of lawlessness Paul says God sends powerful delusion so that those who refused the truth believe the lie and are condemned (2 Thessalonians 2:9-12). A God who sends deception to the deceived is among the hardest sentences in Paul, and it stands in a passage about a coming ruler who quotes the temple of God.",
    h: "One reading: judgment hands refusers over to the lie they chose: God confirms the delusion as sentence, so the delusion is punishment for refusing truth. Another reading: the delusion belongs to the lawless one's own lying power (2 Thessalonians 2:9-10), which God permits and limits rather than authors, as a king permits a false prophet. Teaching caution: keep the stated ground in view, they refused to love the truth (2 Thessalonians 2:10), and let the passage warn against loving lies generally rather than branding opponents as the deluded.",
  },
  "1TI|2|9": {
    t: "A woman must not teach or assume authority",
    w: "Paul says a woman is to learn quietly and, in the usual rendering, must not teach or exercise authority over a man, grounding it in Adam formed first and Eve deceived (1 Timothy 2:11-15). Set beside women who prophesy and teach in the Gospels and Acts, the instruction raises the question of scope as sharply as any in the pastorals.",
    h: "One reading: the restriction is creation-grounded and therefore standing: quiet learning, no teaching or authority over men, with childbearing named as a sphere where salvation-language attaches (1 Timothy 2:15). Another reading: Ephesus had false teachers (1 Timothy 1:3-7), and restricting women who were spreading error fits that church without cancelling women's gifts elsewhere (Acts 18:26; Romans 16:1-3). Teaching caution: read 1 Timothy 2:8-15 beside the women named as teachers and deacons elsewhere, state which reading your church follows and why, and avoid making the passage a verdict on women's worth.",
  },
  "PHM|1|8": {
    t: "A slave, and a beloved brother",
    w: "Paul sends Onesimus back to Philemon and asks him to be received no longer as a slave but as a beloved brother (Philemon 1:16), appealing rather than ordering (Philemon 1:8-9). The letter that could have freed a man instead returns him, and hearers feel the restraint as complicity.",
    h: "One reading: Paul subverts the institution from inside: a brother in the Lord, a partner to be charged to Paul's account (Philemon 1:17-18), cannot be held as mere property, so return carries freedom in practice. Another reading: Paul works within first-century law and custom, persuading an owner rather than legislating manumission, and leaves the legal status untouched while transforming the relationship. Teaching caution: name slavery plainly as the evil both readings circle, read Philemon 1:10-18 whole, and never let the passage be used to counsel people to return quietly to exploitation.",
  },
  "COL|3|22": {
    t: "Slaves, obey your earthly masters",
    w: "The household code tells slaves to obey their earthly masters in everything, working for the Lord rather than for human approval (Colossians 3:22-25). Addressed first to the enslaved, the command can sound like the Bible blessing the institution it never directly abolishes.",
    h: "One reading: the code regulates a household order Paul assumes: within it, slaves serve Christ sincerely (Colossians 3:23-24) and masters are warned they too have a Master in heaven (Colossians 4:1). Another reading: the code given to the powerless dignifies their work as service to Christ while quietly removing the theological ground of ownership, since all serve the same Lord. Teaching caution: read Colossians 3:18-4:1 as one household text, name slavery as violence without euphemism, and never preach the slave's duties without the master's accountability in the same breath.",
  },
  "EPH|5|21": {
    t: "Wives submit, husbands love",
    w: "Paul frames marriage with mutual submission, then tells wives to submit to husbands and husbands to love as Christ loved the church (Ephesians 5:21-33). The passage is quoted at weddings and in disputes alike, often with only the first half heard, and hearers who have lived under coercion hear a sacred warrant for it.",
    h: "One reading: headship stands within a ranked household: the wife submits, the husband leads by sacrificial love and sanctifying care, picturing Christ and the church. Another reading: verse 21 frames all that follows: submission is mutual, and headship is read through Christ-like self-giving (Ephesians 5:25-27) rather than rank that can demand. Teaching caution: never teach the wife's verse without the husband's self-giving in the same paragraph, name abuse as incompatible with Ephesians 5:25, and give hearers harmed by misuse a path to care, not only to texts.",
  },
  "LUK|2|1": {
    t: "The census under Quirinius",
    w: "Luke sets Jesus' birth under a census by Quirinius, governor of Syria, requiring Joseph's household to travel to Bethlehem (Luke 2:1-5). Read against known chronology, the prefect's famous census belongs years after Herod's death, and the tension is the first historical knot many readers meet in Luke.",
    h: "One reading: Quirinius held office or a military command earlier than the well-known census, or Luke's Greek points to a census before his governorship, so the notices can be reconciled. Another reading: Luke compresses or misplaces the enrollment for theological geography, bringing the family to Bethlehem because Micah's town is where the Messiah must be born. Teaching caution: state the chronological difficulty plainly, show Luke 2:1-7 whole, and distinguish the evangelist's theological claim (Bethlehem, David's town) from the administrative detail around it.",
  },
  "HEB|6|1": {
    t: "Impossible to renew again",
    w: "Those enlightened, tasting the heavenly gift and the powers of the age, who fall away cannot be renewed again to repentance, since they crucify the Son afresh (Hebrews 6:4-6). Few sentences in the New Testament terrify tender hearers more, often people who have done exactly what the passage describes and then repented.",
    h: "One reading: the warning is final: deliberate apostasy after full enlightenment leaves no sacrifice, a real falling away with no renewal (Hebrews 6:4-8; Hebrews 10:26-31). Another reading: the passage presses hearers not to stall at the elementary stage (Hebrews 6:1-3) and speaks of better things belonging to salvation (Hebrews 6:9-12), treating the danger as real but the hearers as still addressed. Teaching caution: read Hebrews 6:4-12 whole, including the better-things verse, distinguish settled apostasy from lapsing and fear, and never pronounce a hearer's case closed from the pulpit.",
  },
  "JAS|2|14": {
    t: "Faith without works is dead",
    w: "James asks what good it is if someone claims faith but has no works, concluding that faith without works is dead (James 2:14-17, 26), while Paul insists a person is justified by faith apart from works of the law (Romans 3:28). Set side by side, the two apostles can sound like opponents, and classes inherit the quarrel.",
    h: "One reading: James and Paul differ in emphasis on one faith: James answers empty profession, Abraham and Rahab showing faith alive in action, where Paul stresses that legal works do not earn standing before God. Another reading: the apparent clash is real at the level of vocabulary (justify, works, faith) and the canon intends the tension to be held, lest faith become a slogan or works a wage. Teaching caution: read James 2:14-26 with Romans 3:21-28 open, separate earning from evidencing, and let James's test (a brother naked and hungry, James 2:15-16) stay concrete.",
  },
  "1PE|2|13": {
    t: "Slaves submit even to harsh masters",
    w: "Household slaves are told to accept the authority of masters, not only good and gentle ones but also the harsh, finding commendation when they endure unjust suffering (1 Peter 2:18-20). It is the hardest slave text pastorally, because it speaks of credit for suffering wrongly, and its first hearers were people with no exit.",
    h: "One reading: endurance under unjust masters pictures Christ's unjust suffering (1 Peter 2:21-25): the slave's dignity is to suffer without retaliation, trusting the just judge. Another reading: Peter writes to household slaves in a world with no legal remedy, commending patience as survival and witness, not endorsing harsh mastery, which the following Christ-pattern condemns by contrast. Teaching caution: never detach 1 Peter 2:18-20 from 1 Peter 2:21-25, name unjust suffering as unjust, and refuse to use the passage to counsel submission to abuse today.",
  },
  "REV|6|9": {
    t: "How long, O Lord, will you not avenge?",
    w: "Under the altar, souls of the slaughtered cry, How long before you judge and avenge our blood, and are told to rest a little longer (Revelation 6:9-11). Martyrs asking for vengeance sit uneasily beside Jesus' teaching on forgiving enemies, and the white robes given them do not soften the cry.",
    h: "One reading: the cry is a legitimate appeal to God's justice: vengeance belongs to God, the souls entrust it to him, and rest is given while the number completes. Another reading: Revelation repeatedly pictures God's judgment as answer to his people's blood (Revelation 16:6; 19:2), so the cry voices a settled biblical hope for vindication rather than private spite. Teaching caution: distinguish crying to God for justice from exacting vengeance ourselves, honour hearers who have suffered violence, and note that the answer commands waiting rather than retaliation.",
  },
  "REV|20|11": {
    t: "The second death at the great white throne",
    w: "Before the great white throne the dead are judged from the books, and anyone not found in the book of life is thrown into the lake of fire, the second death (Revelation 20:11-15). The words gather every fear about final punishment into one scene, and the books raise the question of what is written and by whom.",
    h: "One reading: final judgment is conscious and everlasting: the lake of fire receives the devil, then Death and Hades, then the unrecorded dead, as irrevocable loss of life with God. Another reading: the emphasis is exclusion and destruction of evil itself, Death and Hades destroyed (Revelation 20:14), so the second death pictures final ruin rather than endless torment measured by duration. Teaching caution: present both readings from Revelation 20:10-15, keep the book of life (Revelation 21:27) beside the lake, and let the passage end in God's dwelling with humanity rather than in speculation about the damned.",
  },
};
