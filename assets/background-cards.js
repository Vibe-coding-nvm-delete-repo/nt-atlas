"use strict";
/* First-century background cards (US-009). Original wording, mainstream history hedged where debated.
   t = title; tag = BG_TAGS category; b = two sentences at most; r = refs as "Book Ch:V" or "Book Ch:V-V".
   NTApp.bgCardsHtml(bookId, ch) returns escaped .card HTML for cards citing that chapter, or "". */
window.NTApp = window.NTApp || {};
NTApp.BG_TAGS = ["Daily life", "Worship", "Law", "Empire", "Geography", "Money", "Death/burial", "Household"];
NTApp.BG_CARDS = [
{t:"A table in a Pharisee's house", tag:"Daily life",
 b:"Meals showed who was welcomed, so Jesus eating with sinners and being anointed at a Pharisee's table carried a social message. Tears, hair, kisses and oil were lavish acts of honour and devotion that the host was expected to match with basic courtesies.",
 r:["Luke 7:36-50", "Matthew 9:10-13"]},
{t:"Water drawn at noon", tag:"Daily life",
 b:"Wells were daily workplaces where water was drawn in jars for drinking, cooking and washing. Coming at noon, when heat emptied the workplace, could signal a woman avoiding company, although the text does not state her reason.",
 r:["John 4:6-15", "John 2:6-8"]},
{t:"Crowds fed from a boy's lunch", tag:"Daily life",
 b:"Barley loaves and small fish were ordinary poor foods, and a boy's share shows how little a crowd had. Asking God for daily bread meant food for today, not stored security for years ahead.",
 r:["John 6:5-13", "Matthew 6:11"]},
{t:"Homes with roofs, courts and upper rooms", tag:"Daily life",
 b:"Many houses gathered around a courtyard, with stairs to a flat roof and an upper room for teaching or prayer. A paralysed man lowered through a roof shows how crowded and physically open a home could be.",
 r:["Mark 2:1-4", "Acts 1:12-13", "Acts 2:46"]},
{t:"Sandals, staffs and road dust", tag:"Daily life",
 b:"Travellers walked dusty roads in sandals and depended on hosts for food and lodging. Leaving purse and spare clothing behind signalled trust in welcome, not a permanent rule of poverty for every reader.",
 r:["Mark 6:8-9", "Luke 10:4", "Matthew 10:9-10"]},
{t:"Fishing, farming and tentmaking", tag:"Daily life",
 b:"Most people fished, farmed or practised a trade such as carpentry or leather and tent work. Jesus, Peter and Paul all knew manual labour, which is why their stories use nets, fields, vines and workshops so naturally.",
 r:["Matthew 4:18-22", "Mark 6:3", "Acts 18:1-3"]},
{t:"Children playing in the marketplace", tag:"Daily life",
 b:"The market square was a public stage for buying, selling, arguing and watching children imitate weddings and funerals. Paul walked there daily in Athens, so philosophy met him among stalls and shoppers, not only in lecture rooms.",
 r:["Matthew 11:16-19", "Acts 17:16-17"]},
{t:"A lamp, yeast and a lost coin", tag:"Daily life",
 b:"A small house used a lamp by day, bread rose from a pinch of starter, and a drachma mattered enough to sweep for. These household pictures made neighbours picture a city on a hill and joy over one found sinner.",
 r:["Luke 15:8-10", "Matthew 5:14-16"]},
{t:"Honour, shame and the best seat", tag:"Daily life",
 b:"Greetings, titles and seating announced rank, and being moved down in public stung. Jesus warns guests to take the low seat and teachers to refuse flattering titles, because shame and honour shaped every meal and street encounter.",
 r:["Luke 14:7-11", "Matthew 23:6-7", "John 4:9"]},
{t:"Dusty feet and a servant's towel", tag:"Daily life",
 b:"Hosts or servants normally offered water to wash road-dusty feet on arrival. Jesus taking the servant's towel turned a low household task into a lesson for leaders.",
 r:["John 13:1-5", "Luke 7:44"]},
{t:"Sabbath: rest, worship and disputes", tag:"Worship",
 b:"Sabbath began at sunset on Friday, involved rest from ordinary work and gathering for prayer and Scripture. Healing and grain-plucking disputes turned on how mercy, hunger and rest should be honoured on that day.",
 r:["Matthew 12:1-8", "Mark 3:1-6", "Luke 13:10-17", "John 5:9-18"]},
{t:"In the synagogue", tag:"Worship",
 b:"A synagogue was a local prayer and teaching assembly, not a repetition of the Jerusalem temple. Jesus reads Isaiah there as one allowed to teach, which explains the crowd's amazement and anger.",
 r:["Luke 4:16-21", "Mark 1:21-29", "Matthew 4:23"]},
{t:"Festivals and temple courts", tag:"Worship",
 b:"Pilgrims crowded Jerusalem at Passover, Pentecost and Tabernacles and entered large outer courts open to many peoples. Money-changers and sellers served festival needs, yet Jesus protests when worship space becomes a barrier.",
 r:["John 2:13-17", "Luke 19:45-48", "Acts 3:1-2"]},
{t:"A Passover meal remembered", tag:"Worship",
 b:"The meal recalled Israel's exodus with unleavened bread, wine, questions and hymns in a home or hired room. Jesus re-reads bread and cup around his own death, which is why thanksgiving language matters.",
 r:["Matthew 26:17-20", "Mark 14:12-16", "Luke 22:14-20"]},
{t:"Praying morning and evening, not for show", tag:"Worship",
 b:"Jews prayed at set hours and used psalms, while public displays could earn praise. Jesus contrasts secret prayer with showy corners and a tax collector who can only ask for mercy.",
 r:["Matthew 6:5-8", "Luke 18:9-14", "Acts 3:1"]},
{t:"Fasting with hidden faces washed", tag:"Worship",
 b:"Fasting marked grief, repentance or devotion, often on appointed days or before major decisions. Jesus tells disciples to wash and look normal so fasting stays between them and God rather than earning applause.",
 r:["Matthew 6:16-18", "Matthew 9:14-15", "Acts 13:2-3"]},
{t:"Baptism and washings in the Jordan", tag:"Worship",
 b:"Ritual washing was familiar in Judaism for cleansing and, for some, repentance, but John calls people to a decisive baptism of repentance. Crowds coming into the Jordan wilderness made the call visible and urgent.",
 r:["Matthew 3:1-6", "Mark 1:4-5", "John 3:23-26"]},
{t:"Singing psalms and hymns together", tag:"Worship",
 b:"After the Passover meal Jesus and the disciples sang a hymn before going out, likely psalms used at that feast. Paul likewise urges psalms, hymns and songs as Spirit-filled mutual teaching, not private mood music only.",
 r:["Matthew 26:30", "Ephesians 5:18-20", "Colossians 3:16"]},
{t:"Offerings, the widow and cost", tag:"Worship",
 b:"Small coins dropped into temple chests could be a whole livelihood, and onlookers judged by amount rather than cost. Hebrews contrasts repeated animal sacrifices with Christ's once-for-all offering.",
 r:["Luke 21:1-4", "Mark 12:41-44", "Hebrews 10:1-4"]},
{t:"The Lord's Supper divided at Corinth", tag:"Worship",
 b:"Corinth's meal had split into rich diners eating early and poor members going hungry. Paul recalls Jesus' words and says the gathering must examine itself and wait for one another.",
 r:["1 Corinthians 11:17-34"]},
{t:"Clean hands, clean food, clean hearts", tag:"Law",
 b:"Handwashing before meals and food distinctions about purity marked Jewish identity in a mixed world. Jesus argues that customs serve God's command, and Peter later learns not to call people God has cleansed unclean.",
 r:["Mark 7:1-8", "Matthew 15:1-9", "Acts 10:9-16"]},
{t:"Oaths, courts and truthful speech", tag:"Law",
 b:"Swearing by heaven, earth or Jerusalem invoked God as witness, which Jesus refuses as a way to strengthen speech. A simple yes and no, he teaches, protects truth-telling where courts and lawyers often evade it.",
 r:["Matthew 5:33-37", "James 5:12", "Acts 24:10-21"]},
{t:"Divorce and remarriage", tag:"Law",
 b:"Jewish teachers debated when a husband could divorce, and Jesus appeals to creation's one-flesh pattern. Paul applies that teaching to mixed marriages in Corinth, urging the believer not to leave an unwilling spouse lightly.",
 r:["Matthew 19:3-9", "Mark 10:2-12", "1 Corinthians 7:10-16"]},
{t:"An accusation designed to trap", tag:"Law",
 b:"A woman brought before Jesus tests how the law on adultery will be applied without mercy. The episode is absent from the earliest manuscripts and placed differently in some, so its manuscript history should be known even as its mercy theme is weighed.",
 r:["John 8:1-11"]},
{t:"Inheritance quarrels", tag:"Law",
 b:"Family wealth, land and status passed through fathers, guardians and wills, so an inheritance dispute could split brothers. Jesus refuses the role of family divider and turns the moment toward greed that endangers life.",
 r:["Luke 12:13-15", "Matthew 19:16-22", "Galatians 4:1-7"]},
{t:"Debt, witnesses and settling early", tag:"Law",
 b:"Debts could be recorded, called in and enforced by seizure or handing over to authorities. Settling quickly and forgiving large debts were therefore concrete economics, not only private attitudes.",
 r:["Matthew 5:25-26", "Matthew 18:23-34", "Luke 16:1-9"]},
{t:"Blasphemy charges at trials", tag:"Law",
 b:"Speaking against God or the temple could be treated as a serious religious offence. Jesus' trial saying and Stephen's accusers show how theological claims could become legal charges before councils.",
 r:["Mark 14:61-64", "Acts 6:11-14", "John 19:7"]},
{t:"Circumcision and who belongs", tag:"Law",
 b:"Circumcision marked the covenant for Jewish males, so requiring it of Gentile converts debated full belonging. The Jerusalem decision and Paul argue that God purifies hearts by faith, making the sign's meaning central.",
 r:["Acts 15:1-11", "Galatians 5:2-6", "Romans 2:25-29"]},
{t:"An eye for an eye in Jesus' teaching", tag:"Law",
 b:"The old law limited revenge by requiring proportionate penalty, a court principle rather than a licence for private payback. Jesus pushes disciples beyond retaliation toward generosity, teaching hearers to hear law as a curb on vengeance.",
 r:["Matthew 5:38-42", "Luke 6:29-31"]},
{t:"Render to Caesar", tag:"Empire",
 b:"A denarius bearing Caesar's image and titles raised the question whether paying tax acknowledged his rule. Jesus' reply separates coin owed to Caesar from the whole person owed to God, while Romans 13 urges taxes to governing authorities.",
 r:["Matthew 22:15-22", "Mark 12:13-17", "Romans 13:1-7"]},
{t:"A census and the town of David", tag:"Empire",
 b:"Luke places Jesus' birth under a registration ordered by Augustus, linked in his account to Quirinius in Judea. Scholars debate the dating and mechanics of such enrolments, so Luke's theological point about Bethlehem should not be settled by one precise reconstruction.",
 r:["Luke 2:1-5"]},
{t:"Herod: client king and tetrarch", tag:"Empire",
 b:"Rome ruled Judea through appointed kings, tetrarchs and governors at different times and places. Herodian power explains both the fear around Jesus' birth and later arrests of apostles.",
 r:["Matthew 2:1-8", "Luke 3:1", "Acts 12:1-3"]},
{t:"Governors, councils and appeals", tag:"Empire",
 b:"Roman governors judged serious cases, and citizens could appeal toward Caesar when local pressure mounted. Paul's hearings before Felix and Festus, like Jesus before Pilate, show law operating under imperial authority.",
 r:["Acts 24:10-21", "Acts 25:6-12", "John 19:1-16"]},
{t:"When a crowd calls a man a god", tag:"Empire",
 b:"People in Lystra name Barnabas Zeus and Paul Hermes, reflecting local gods and honours for benefactors. Revelation's beast imagery warns of power demanding worship, a contrast first hearers would feel in cities with imperial cults.",
 r:["Acts 14:11-15", "Revelation 13:11-18"]},
{t:"Centurions between Rome and locals", tag:"Empire",
 b:"A centurion commanded about a hundred soldiers, held rank and could afford a house, slave and benefactions. Matthew and Luke honour a centurion's faith and generosity, complicating simple Jew-versus-Roman lines.",
 r:["Matthew 8:5-13", "Luke 7:1-10", "Acts 10:1-2"]},
{t:"Colonies, citizenship and Rome", tag:"Empire",
 b:"Philippi was a Roman colony proud of its status and law court, while Paul's citizenship gave legal protection in Acts. The story ends with Paul teaching openly in Rome, however guarded his lodging.",
 r:["Acts 16:12-13", "Acts 22:25-29", "Acts 28:30"]},
{t:"Three languages on one charge", tag:"Empire",
 b:"Pilate's notice in the local Semitic language, Latin and Greek addressed Judeans, rulers and the wider empire at once. Mark also preserves Aramaic words with translation, showing a world where Jesus' speech was not only Greek.",
 r:["John 19:19-20", "Mark 5:41", "Mark 7:34"]},
{t:"Samaria between Judea and Galilee", tag:"Geography",
 b:"Travellers from Judea to Galilee could pass through Samaria, though routes and avoidance varied by period and party. Jesus' stop at Sychar and talk of worship on Gerizim or in Jerusalem therefore crossed a real religious geography.",
 r:["John 4:3-6", "John 4:20-26"]},
{t:"Galilee's fishing villages", tag:"Geography",
 b:"Capernaum, Bethsaida and nearby shores lived by fishing, boats, nets and fish trading. Calling fishers there fits men who knew the lake's winds, night work and empty nets.",
 r:["Matthew 4:18-22", "Luke 5:1-11", "John 21:1-6"]},
{t:"Jordan and the wilderness", tag:"Geography",
 b:"The Jordan valley and Judean wilderness offered open space for crowds outside Jerusalem's daily control. Prophets had spoken of a voice there, so John's location itself carried Scripture's echo.",
 r:["Matthew 3:1-6", "Mark 1:1-5", "Luke 3:2-6"]},
{t:"Kidron valley and the Mount of Olives", tag:"Geography",
 b:"East of the temple, the Kidron valley separated Jerusalem from the Mount of Olives. From there Jesus could look toward the temple, weep over the city and cross at night to pray in a garden.",
 r:["John 18:1", "Matthew 24:1-3", "Luke 19:28-41"]},
{t:"East of the Jordan and the Decapolis", tag:"Geography",
 b:"The Decapolis was a league of mostly Greek cities east and southeast of Galilee. Jesus' ministry crossing there explains crowds, demons in tombs and a man sent home as a witness.",
 r:["Mark 7:31", "Matthew 4:25", "Luke 8:26-39"]},
{t:"Caesarea, Herod's Roman port", tag:"Geography",
 b:"Caesarea Maritima was a major harbour and seat of Roman governors, built up by Herod the Great. Peter's visit to Cornelius and Paul's guarded transfer there place key scenes in a Gentile imperial city.",
 r:["Acts 10:1-2", "Acts 23:23-35", "Acts 8:39"]},
{t:"Ephesus and Artemis", tag:"Geography",
 b:"Ephesus worshipped Artemis of the Ephesians with a famous temple and silver shrine trade. Riots over Paul and Revelation's letter to the same city show commerce, worship and endurance intertwined.",
 r:["Acts 19:23-29", "Revelation 2:1-7"]},
{t:"Corinth, a port between two seas", tag:"Geography",
 b:"Corinth linked Aegean and Adriatic trade across the isthmus and gained a reputation for wealth and immorality. Paul's tentmaking, court hearing and sober teaching to that church belong to that busy crossroads.",
 r:["Acts 18:1-11", "1 Corinthians 6:12-20"]},
{t:"Patrons: benefactors who made room", tag:"Money",
 b:"Wealthy patrons funded buildings, meals, travel and ministry, expecting gratitude and honour in return. A centurion builds a synagogue, women sustain Jesus' work and Lydia hosts Paul's team, while Phoebe is named patron of many including Paul.",
 r:["Luke 7:1-10", "Luke 8:1-3", "Acts 16:14-15", "Romans 16:1-2"]},
{t:"A day's wage and stewards", tag:"Money",
 b:"A denarius was a typical day's pay for labour, so vineyard hiring at dawn and stewards cutting debts speak to wages and accounts. Generosity and shrewdness are judged inside that world of employers, managers and owed sums.",
 r:["Matthew 20:1-16", "Luke 16:1-9"]},
{t:"Two small coins", tag:"Money",
 b:"The widow gives two lepta, very small copper coins, while rich people give from surplus. Jesus measures giving by cost to the giver rather than public amount.",
 r:["Mark 12:41-44", "Luke 21:1-4"]},
{t:"The temple tax question", tag:"Money",
 b:"Collectors asked whether Jesus paid the temple tax, a levy Jewish adult males commonly paid for the temple. Details of who owed it are debated, and the fish and coin story frames a disputed obligation and a wish to avoid offence.",
 r:["Matthew 17:24-26"]},
{t:"Forgiving debts like release", tag:"Money",
 b:"Release language evokes debt release and Sabbath or jubilee ideas familiar from Israel's law. Two debtors owing fifty and five hundred denarii make forgiveness concrete in money people could count.",
 r:["Matthew 6:12", "Luke 4:18-19", "Luke 7:41-43"]},
{t:"Barns, treasures and stored wealth", tag:"Money",
 b:"A rich farmer storing grain could watch a bumper harvest become security for years. Jesus calls the plan folly because wealth stored against hunger cannot store up life before God.",
 r:["Luke 12:13-21", "Matthew 6:19-21"]},
{t:"Tax collectors and restitution", tag:"Money",
 b:"Tax farmers and collectors bought or collected revenues and could profit by taking more than due. Zacchaeus repays fourfold and gives half his goods, showing repentance measured in restored money.",
 r:["Luke 19:1-10", "Luke 3:12-14"]},
{t:"Talents and pounds entrusted", tag:"Money",
 b:"A talent was a very large weight of silver, and Luke's pounds also represent entrusted capital to trade with. Scholars estimate modern equivalents differently, so the point is accountability for what a master leaves in servants' hands.",
 r:["Matthew 25:14-30", "Luke 19:11-27"]},
{t:"Washing, spices and hurried burial", tag:"Death/burial",
 b:"The dead were washed, anointed or wrapped and accompanied by mourning women who prepared spices. Near Sabbath and Passover, Joseph of Arimathea buries Jesus quickly in a nearby tomb.",
 r:["Mark 16:1-3", "Luke 23:53-55", "John 19:38-42"]},
{t:"Rock tombs and garden burials", tag:"Death/burial",
 b:"Wealthier families used rock-cut chamber tombs, and burial gardens lay outside city walls. A new tomb in a garden fits Joseph's provision and the women's dawn visit, though exact identification of sites is debated.",
 r:["Matthew 27:57-60", "John 19:41-42"]},
{t:"Mourning loudly, then comforted", tag:"Death/burial",
 b:"Professional mourners, flute players and lamenting women made grief public and communal. Jesus enters that mourning at Nain and Bethany, touching a bier and weeping with friends rather than staying distant.",
 r:["Matthew 9:23-25", "Luke 7:11-17", "John 11:31-36"]},
{t:"Widows, garments and daily help", tag:"Death/burial",
 b:"Widows without family support depended on community distribution and other women's work such as sewing garments. Tabitha's widows display her tunics in grief, while earlier widows are neglected in the daily food distribution.",
 r:["Acts 6:1-6", "Acts 9:36-43"]},
{t:"Sadducees, Pharisees and resurrection hope", tag:"Death/burial",
 b:"Sadducees, drawn largely from priestly elites, denied resurrection and angels in Acts' summary, while Pharisees affirmed them. Jesus answers Sadducees from God's covenant faithfulness, because the God of Abraham is a God of the living.",
 r:["Matthew 22:23-33", "Acts 23:6-9"]},
{t:"Crucifixion at Golgotha", tag:"Death/burial",
 b:"Crucifixion was a Roman public execution designed to shame and terrorize, carried out outside Jerusalem near roads. Simon carries the crossbeam after Jesus, and passersby mock the claim written over him.",
 r:["Mark 15:21-32", "John 19:17-18"]},
{t:"Buried before Sabbath night", tag:"Death/burial",
 b:"Bodies of executed criminals could be exposed, making prompt burial an act of mercy and obedience. With Sabbath approaching, burial before sunset matters in all three accounts.",
 r:["John 19:31", "Mark 15:42-46", "Luke 23:54"]},
{t:"Slaves and masters in one household", tag:"Household",
 b:"Christian households included enslaved people whose labour, loyalty and vulnerability shaped daily life. Paul instructs believing slaves and masters under God's judgment and appeals for Onesimus as a brother, leaving the institution's wider questions pressing on hearers.",
 r:["Ephesians 6:5-9", "Colossians 3:22-25", "Colossians 4:1", "1 Timothy 6:1-2", "Philemon 1:8-18"]},
{t:"Weddings at Cana and in parables", tag:"Household",
 b:"Weddings were village celebrations with food, wine, attendants and honour for the hosts. Running out of wine at Cana threatened shame, while banquet parables use wedding invitation and dress to picture response to a king.",
 r:["John 2:1-11", "Matthew 22:1-14"]},
{t:"Children brought to Jesus", tag:"Household",
 b:"Children depended on parents and had low social standing, so placing one in the midst was startling. Jesus receives children whom disciples try to turn away and warns against causing little ones to stumble.",
 r:["Matthew 18:1-6", "Matthew 19:13-15", "Mark 10:13-16"]},
{t:"Honouring parents and widows at home", tag:"Household",
 b:"Honouring parents included obedience and practical care, while aged widows without family could be enrolled for support. Timothy's widows list assumes families carry responsibility first, with the church caring for truly alone women.",
 r:["Ephesians 6:1-4", "1 Timothy 5:3-8", "Luke 2:51"]},
{t:"Households that hosted churches", tag:"Household",
 b:"A household could mean relatives, slaves, workers and guests under one head, not only a modern nuclear family. Lydia, Stephanas and Prisca with Aquila host gatherings, so baptism of a household brought a ready-made community into belief.",
 r:["Acts 16:14-15", "1 Corinthians 1:16", "Romans 16:3-5"]}
];
var BG_BOOK_NAMES = ["Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation"];
var BG_BOOK_IDS = ["MAT", "MRK", "LUK", "JHN", "ACT", "ROM", "1CO", "2CO", "GAL", "EPH", "PHP", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAS", "1PE", "2PE", "1JN", "2JN", "3JN", "JUD", "REV"];
function bgEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c];
  });
}
function bgBookId(name) {
  var key = String(name || "").replace(/\s+/g, "").toLowerCase();
  var i;
  if (NTApp.BOOKS) {
    for (i = 0; i < NTApp.BOOKS.length; i++) {
      if (NTApp.BOOKS[i].name.replace(/\s+/g, "").toLowerCase() === key) return NTApp.BOOKS[i].id;
    }
  }
  for (i = 0; i < BG_BOOK_NAMES.length; i++) {
    if (BG_BOOK_NAMES[i].replace(/\s+/g, "").toLowerCase() === key) return BG_BOOK_IDS[i];
  }
  return null;
}
function bgRefChapters(ref) {
  var m = /^(.+?)\s+(\d+)(?:\s*[-—–]\s*(\d+))?(?::(\d+))?(?:\s*[-—–]\s*(\d+))?$/.exec(String(ref || "").trim());
  if (!m) return [];
  var id = bgBookId(m[1]);
  if (!id) return [];
  var start = +m[2];
  var end = m[3] && !m[4] ? +m[3] : start;
  var keys = [];
  var ch;
  for (ch = start; ch <= end; ch++) keys.push(id + "|" + ch);
  return keys;
}
NTApp.bgCardsHtml = function (bookId, ch) {
  var want = bookId + "|" + ch;
  var out = "";
  (NTApp.BG_CARDS || []).forEach(function (card) {
    var hit = false;
    (card.r || []).forEach(function (ref) {
      if (bgRefChapters(ref).indexOf(want) !== -1) hit = true;
    });
    if (!hit) return;
    out += "<div class='card no-print'><h3>" + bgEsc(card.t) + "</h3>" +
      "<p class='muted'>" + bgEsc(card.tag) + " · First-century background · " + bgEsc((card.r || []).join("; ")) + "</p>" +
      "<p>" + bgEsc(card.b) + "</p></div>";
  });
  return out ? "<details class='card no-print'><summary><b>First-century background for this chapter</b></summary>" + out + "</details>" : "";
};


