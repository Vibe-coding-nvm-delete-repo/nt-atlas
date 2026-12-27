"use strict";
window.NTApp = window.NTApp || {};
/* Contested passages (US-019): for each passage, two main readings stated fairly in this app's own
   neutral words, each naming the texts its readers point to. No verdict is given here; the Reader
   shows both side by side under the verse note for that section.
   Keys are "BOOK|chapter|startVerse" of the Reader SECTION that contains the contested passage
   (the same keying as NTApp.VERSE_NOTES), validated against NTApp.sections(). Some passages sit
   mid-section (for example 1 Corinthians 15:29 inside the section starting at verse 20, and
   1 Corinthians 14:34-35 inside the section starting at verse 26); they are keyed by that
   containing section start, and the contested verses are named in the reading summaries. */
NTApp.CONTESTED = {
  "ROM|9|6": {
    a: "God's choice stands: Paul argues that God's promise was never tied to mere descent, that election rests on God's call before birth or deeds, and that mercy and hardening remain God's prerogative. Texts: Romans 9:6-18; Genesis 25:23; Exodus 33:19.",
    b: "The passage addresses Israel's history and vocation: Paul reads Isaac/Ishmael and Jacob/Esau, and Pharaoh, as God's use of a people's story within the covenant, ending in judgment on unbelief rather than a timeless decree about individuals. Texts: Romans 9:6-29; Romans 11:25-32; Hosea 2:23.",
  },
  "ROM|11|25": {
    a: "A future for ethnic Israel: a partial hardening lasts until the full number of Gentiles comes in, after which 'all Israel will be saved' and God keeps covenant gifts to Israel in view. Texts: Romans 11:25-29; Isaiah 59:20-21.",
    b: "Israel means the whole people of God: 'all Israel' gathers Jews and Gentiles together in the Messiah, so the verse describes a mixed people rather than a later national turning separate from the church. Texts: Romans 11:17-26; Romans 9:6; Galatians 6:16.",
  },
  "ROM|13|1": {
    a: "Authority is God-given and to be obeyed: governing authorities hold their place under God, so submission is the normal Christian stance and resistance brings judgment. Texts: Romans 13:1-7; 1 Peter 2:13-17.",
    b: "Submission has limits shown when rulers command evil: the church obeys God first, accepts the cost, and treats Romans 13 as general counsel under the example of Acts. Texts: Acts 4:19; Acts 5:29; Revelation 13:1-10.",
  },
  "ROM|14|1": {
    a: "Emphasis one — welcome without judging: food and special days belong to conscience before God, strong and weak alike are received, and no one should despise or condemn a fellow servant. Texts: Romans 14:1-12; 1 Corinthians 8:9-13.",
    b: "Emphasis two — love protects the weak: some matters are not left to preference; Paul sets a boundary where eating or days would lead a brother to stumble, and puts love that protects the weak above personal freedom. Texts: Romans 14:13-23; 1 Corinthians 10:23-33.",
  },
  "ROM|3|21": {
    a: "Justification by faith apart from law-works: a person is put right with God through faith in Christ, and that the law's demand is met in Christ's sacrifice. Texts: Romans 3:21-31; Galatians 2:15-16; Philippians 3:9.",
    b: "'Faithfulness of Christ' emphasis: some readers take the key phrase to mean God's own faithfulness in Christ rather than only human believing, while still joining justification to response. Texts: Romans 3:3; Romans 3:21-26; Galatians 2:20.",
  },
  "1CO|7|1": {
    a: "Marriage as the given remedy and bond: sexual union belongs in marriage, spouses should not deprive one another, and Paul allows divorce only on narrow grounds with remarriage after a spouse's death. Texts: 1 Corinthians 7:1-9; 1 Corinthians 7:10-11, 39; Matthew 19:9.",
    b: "Pastoral flexibility in hard cases: Paul himself distinguishes the Lord's word from his own judgment, allows separation when an unbelieving partner leaves, and leaves room for mercy beyond a single rule. Texts: 1 Corinthians 7:12-16, 25; Matthew 19:3-12.",
  },
  "1CO|11|1": {
    a: "Covering and order in worship: women praying or prophesying were to cover their heads as a sign of order and authority, an apostolic practice for the churches. Texts: 1 Corinthians 11:2-16; 1 Corinthians 11:10.",
    b: "It was about honour and disorder in Corinth: hair, covering, and shamed appearance carried local meanings, and Paul's concern was propriety and mutual recognition rather than a rule copied unchanged everywhere. Texts: 1 Corinthians 11:13-15; 1 Corinthians 14:40.",
  },
  "1CO|14|26": {
    a: "Silence as a standing instruction: women were to keep silent in the churches and ask at home, because the Lord's command through Paul orders worship that way. Texts: 1 Corinthians 14:33-35; 1 Timothy 2:11-12.",
    b: "Silence fits a Corinthian situation, not all speech: since Paul allows women to pray and prophesy earlier in the letter, the silence here targets disruptive questioning of prophets while order is restored. Texts: 1 Corinthians 11:5; 1 Corinthians 14:26-33, 40.",
  },
  "1CO|15|20": {
    a: "Resurrection in order, with baptism for the dead as a real practice: Christ the firstfruits, then his own at his coming; verse 29 is read as people baptized on behalf of the dead in hope of resurrection. Texts: 1 Corinthians 15:20-29; 1 Corinthians 15:50-58.",
    b: "Resurrection in order, verse 29 read otherwise: Christ then his own is the firm centre, while 'baptized for the dead' is taken as a practice Paul describes without endorsing, or a figure for baptism that looks toward death. Texts: 1 Corinthians 15:20-23, 29-32; Romans 6:3-4.",
  },
  "1CO|6|9": {
    a: "The vice list excludes from the kingdom: two Greek terms in verses 9-11 are read as naming same-sex sexual acts, so those who practise them, like other listed sinners, need washing and new life. Texts: 1 Corinthians 6:9-11; Romans 1:26-27; 1 Timothy 1:10.",
    b: "Two terms, debated in scope: readers differ over whether the Greek words condemn every same-sex relationship or mainly exploitative, prostitution-linked, or power-imbalanced acts in the ancient city. Texts: 1 Corinthians 6:9-11; 1 Corinthians 7:2-5; Jude 7.",
  },
  "HEB|6|1": {
    a: "A real falling away with no renewal: those who have tasted the good word and then fall away cannot be restored again to repentance while they crucify the Son afresh. Texts: Hebrews 6:4-8; Hebrews 10:26-31.",
    b: "A warning about drifting, not a closed door: the passage presses hearers not to stall, pointing to examples of faith and better things belonging to salvation, so apostasy is treated as a grave danger to flee. Texts: Hebrews 6:9-12; Hebrews 2:1-3; Hebrews 3:12-14.",
  },
  "HEB|10|19": {
    a: "Deliberate sin after receiving truth leaves no sacrifice: persistent, knowing rejection of Christ and contempt for the Spirit draws a fearful judgement like Israel's wilderness generation. Texts: Hebrews 10:26-31; Numbers 15:30-31.",
    b: "The warning aims at desertion under pressure: the hearers are urged to keep meeting, encourage one another, and hold fast, and the sin in view is turning back from the confession. Texts: Hebrews 10:19-25, 32-39; Hebrews 12:3-4.",
  },
  "JAS|2|14": {
    a: "Living faith shows itself in action: faith without companion works is dead, as Abraham and Rahab show, and favouritism in the assembly contradicts the royal law of love. Texts: James 2:14-26; James 2:8; Matthew 25:31-46.",
    b: "One scholarly reading harmonizes them: James answers empty profession, not Paul — works prove faith is alive, while Paul stresses that legal works do not earn standing before God, so both oppose hypocrisy and self-reliance. Texts: James 2:14-17; Romans 3:28; Galatians 5:6.",
  },
  "REV|20|1": {
    a: "A literal thousand-year reign: Satan is bound, the martyrs live and reign with Christ for a thousand years, then Satan is released for a final rebellion. Texts: Revelation 20:1-10; Ezekiel 37:24-28.",
    b: "The thousand years picture the church age symbolically: Satan is bound so the gospel goes out, the reign describes Christ's present rule with his people, and the binding ends at his return. Texts: Revelation 12:7-12; Matthew 12:29; John 12:31.",
  },
  "REV|13|16": {
    a: "A future mark and name: people will literally receive the beast's mark or number to buy and sell, and 666 identifies a coming oppositer of God. Texts: Revelation 13:16-18; Revelation 14:9-11; Daniel 7:25.",
    b: "A first-century pressure code: the mark pictures economic loyalty under Rome, and 666 read in Hebrew letters has long been linked by many readers to 'Nero Caesar,' with 616 found in some copies. Texts: Revelation 13:18; Revelation 17:9-11; 1 John 2:18.",
  },
  "ACT|2|37": {
    a: "Baptism follows repentance for forgiveness: Peter joins repentance, baptism in Jesus' name, forgiveness of sins, and the gift of the Spirit in one response to the gospel. Texts: Acts 2:38; Acts 22:16; 1 Peter 3:21.",
    b: "Acts 2 summons a response centred on faith: baptism publicly marks the turning from sin to Jesus, and forgiveness is tied to repentance and faith rather than to the water alone. Texts: Acts 2:37-41; Acts 10:43-48; Luke 24:47.",
  },
  "1PE|3|14": {
    a: "Baptism saves, and Christ preached to spirits: baptism is presented as an appeal to God that now saves through Jesus' resurrection, and Christ in the Spirit went and preached to imprisoned spirits after his death. Texts: 1 Peter 3:18-22; Genesis 6:1-4.",
    b: "Water pictured, salvation through Christ: baptism is compared to the flood but saves as a pledge of a clear conscience before God, and the preaching is read as Christ speaking through Noah to that generation. Texts: 1 Peter 3:20-21; 1 Peter 4:6; 2 Peter 2:5.",
  },
  "1TI|2|9": {
    a: "Women should not teach or exercise authority over men in church: Paul grounds quiet learning in creation order and the fall, while urging holiness and good works. Texts: 1 Timothy 2:11-15; 1 Corinthians 14:34-35.",
    b: "A local correction at Ephesus: false teaching and disorder are in view, so restricting some women who were spreading error suits that church without cancelling women's gifts elsewhere. Texts: 1 Timothy 1:3-7; Acts 18:26; Romans 16:1-3.",
  },
  "GAL|2|11": {
    a: "Justified by faith, not law-works: at Antioch Peter had to withdraw in fear, and Paul states that no one is justified by works of the law but through faith in Jesus Christ. Texts: Galatians 2:11-21; Romans 3:20-28.",
    b: "'Faithfulness of Christ' and Jewish works of law: some readers hear 'works of the law' chiefly as boundary markers like food laws and circumcision that separated Jew from Gentile at table. Texts: Galatians 2:12-16; Galatians 5:2-6; Acts 15:10-11.",
  },
  "GAL|3|10": {
    a: "Freed from the law's curse: those relying on the law stand under its curse, Christ redeemed his people by bearing it, and Abraham's blessing reaches the nations through faith. Texts: Galatians 3:10-14; Deuteronomy 27:26; Genesis 12:3.",
    b: "The law still served a purpose: it guarded God's people until Christ, exposed sin, and led to faith, so Paul's argument frees believers from condemnation without making God's instruction pointless. Texts: Galatians 3:19-25; Romans 7:12; 1 Timothy 1:8.",
  },
  "JHN|3|1": {
    a: "Born from above by water and Spirit: Nicodemus must be born again, and Jesus joins water and Spirit to entry into the kingdom, like Ezekiel's promised washing and new spirit. Texts: John 3:3-8; Ezekiel 36:25-27; Titus 3:5.",
    b: "'From above' and new birth by the Spirit alone: the emphasis falls on birth by the Spirit whom no one controls, while 'water' can be read as natural birth set beside spiritual birth. Texts: John 3:6-8; John 1:12-13; James 1:18.",
  },
  "JHN|6|22": {
    a: "Real eating and drinking of Christ: Jesus speaks of eating his flesh and drinking his blood as the way to life, and many disciples left over how hard the saying sounded. Texts: John 6:53-58; John 6:66; Luke 22:19-20.",
    b: "Believing pictured as eating: Jesus himself explains that the words are spirit and life and that coming and believing are the response, so the language pictures reception by faith. Texts: John 6:35, 40, 63; John 4:14.",
  },
  "MAT|16|13": {
    a: "Peter confesses and receives the keys: Jesus blesses Peter's confession, calls him the rock on which the church will be built, and gives him keys of the kingdom. Texts: Matthew 16:17-19; Luke 22:32; John 21:15-17.",
    b: "The rock is the confession: the building rests on Peter's 'You are the Christ' and on Christ himself as cornerstone, with the keys shared as the church binds and looses in his name. Texts: Matthew 16:18-19; 1 Corinthians 3:11; Ephesians 2:20.",
  },
  "MAT|19|1": {
    a: "One narrow exception: Jesus permits divorce for sexual immorality, while otherwise a man who divorces and remarries commits adultery and binds the new partner likewise. Texts: Matthew 19:9; Matthew 5:32; Mark 10:11-12.",
    b: "The exception clause read in context: 'for sexual immorality' protected a wife wrongly suspected, and some readers treat the clause as guarding the innocent party rather than opening a general ground for remarriage. Texts: Matthew 19:3-12; Malachi 2:16; 1 Corinthians 7:15.",
  },
  "EPH|5|21": {
    a: "Headship in the household: submission of wives and love of husbands mirror Christ and the church, with the husband as head who gives himself sacrificially, within a ranked household order. Texts: Ephesians 5:22-33; Colossians 3:18-19; 1 Peter 3:1-7.",
    b: "Mutual submission frames it all: the chapter opens by urging submission to one another, so headship is read through mutual service and Christ-like self-giving rather than mere rank. Texts: Ephesians 5:21; Ephesians 5:25-27; Galatians 3:28.",
  },
  "MAT|28|16": {
    a: "Baptize disciples in the triune name: the risen Jesus commands baptism of all nations into the name of Father, Son, and Holy Spirit, followed by teaching obedience. Texts: Matthew 28:19-20; Acts 2:38; Acts 19:5.",
    b: "Mode and subjects still debated: churches differ over immersion, pouring, or sprinkling, and over infant or believer's baptism, while agreeing on baptism as following Jesus' command. Texts: Matthew 28:19; Mark 16:16; Acts 8:36-39.",
  },
};
