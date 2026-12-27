"use strict";
/* Appearance arcs for major characters (US-039). Keyed by the exact character
   name used in the n field of NTApp.CHARACTERS (characters.js). Each value is
   an array of beats in canonical (book, chapter, verse) order tracing that
   person's story: r = reference (both endpoints are real NT verses), t = short
   title, n = one-line plain note in original wording. Every beat's range
   genuinely features the named character by name, alias, or role.
   Helpers: NTApp.arcHtml(name) -> escaped ordered-beats HTML with ref chips,
   or "" when no arc exists. NTApp.arcForBook(bookId, ch) -> [{name, beats,
   arc}] for arcs with a beat starting in that chapter (beats = the matching
   beats, arc = the full beat array) for later hooking into character cards. */
window.NTApp = window.NTApp || {};
NTApp.CHARACTER_ARCS = {
"Peter": [
{r:"Matthew 4:18-20", t:"Called from the nets", n:"Jesus calls Simon, later Peter, and his brother Andrew to follow him and become fishers of people."},
{r:"Matthew 16:13-19", t:"Confessing Jesus at Caesarea Philippi", n:"Peter answers that Jesus is the Christ, the Son of the living God, and hears that his confession rests on revelation from the Father."},
{r:"Luke 22:54-62", t:"Denial by a fire", n:"Peter, who followed at a distance, three times denies knowing Jesus, then weeps when the cock crows and he remembers Jesus' words."},
{r:"John 21:15-19", t:"Restored by the Sea of Galilee", n:"The risen Jesus asks Peter three times if he loves him and three times sends him to feed and shepherd his sheep."},
{r:"Acts 2:14-41", t:"Preaching at Pentecost", n:"Filled with the Spirit, Peter explains Pentecost from Joel and the Psalms and calls his hearers to repent and be baptized; about three thousand respond."},
{r:"Acts 10:34-43", t:"Into Cornelius's house", n:"Peter learns God shows no partiality, preaches to a Gentile household, and sees the Holy Spirit fall while he is still speaking."},
{r:"Acts 15:7-11", t:"Speaking for Gentile freedom", n:"At the Jerusalem council Peter recalls how God gave the Spirit to Gentiles and insists they are saved by grace, not by the law's yoke."},
{r:"Galatians 2:11-14", t:"Opposed at Antioch", n:"Paul publicly opposes Peter for withdrawing from Gentile believers out of fear, a late failure that tests his restored leadership."}
],
"Paul the Apostle": [
{r:"Acts 7:57-60", t:"Holding coats at Stephen's death", n:"The witnesses lay their cloaks at Saul's feet as Stephen is stoned and prays for his killers."},
{r:"Acts 8:1-3", t:"Ravaging the church", n:"Saul approves of Stephen's death and goes from house to house, dragging men and women to prison."},
{r:"Acts 9:3-9", t:"Blinded on the Damascus road", n:"The risen Jesus confronts Saul, who asks who he is and what to do, and is led blind into Damascus."},
{r:"Acts 9:17-19", t:"Sight and baptism through Ananias", n:"Ananias lays hands on Saul, his sight returns, and he is baptized and strengthened with food."},
{r:"Acts 13:9-12", t:"Saul, also called Paul, in Cyprus", n:"On the first journey Saul is called Paul, confronts the false prophet Elymas, and the proconsul Sergius Paulus believes."},
{r:"Acts 14:19-22", t:"Stoned at Lystra, then walking on", n:"Paul is stoned and dragged out as dead, rises, and the next day goes on to Derbe with Barnabas."},
{r:"Acts 20:17-24", t:"Farewelling the Ephesian elders", n:"At Miletus Paul recalls serving with humility and tears, warns of wolves to come, and says he counts his life worth nothing."},
{r:"Acts 28:30-31", t:"Preaching openly in Rome", n:"Paul spends two years under guard in Rome, proclaiming the kingdom of God and teaching about Jesus without hindrance."}
],
"Judas Iscariot": [
{r:"Matthew 10:2-4", t:"Named among the Twelve", n:"Judas Iscariot appears last in the apostles' list, already marked by the note that he betrayed Jesus."},
{r:"Matthew 26:14-16", t:"The bargain for thirty pieces of silver", n:"Judas goes to the chief priests and agrees to hand Jesus over to them for money."},
{r:"Matthew 26:47-50", t:"The betraying kiss", n:"Judas greets Jesus with a kiss in Gethsemane so the arresting crowd can seize the right man."},
{r:"Matthew 27:3-5", t:"Remorse and a rope", n:"Judas throws the silver in the temple, admits he betrayed innocent blood, and goes away and hangs himself."},
{r:"Acts 1:16-20", t:"His fate recalled", n:"Peter tells the gathered believers that Judas guided the arresting party and died, his field bought with blood money."}
],
"John the Apostle": [
{r:"Mark 1:19-20", t:"Called with his brother James", n:"John son of Zebedee leaves the boat and his father with James to follow Jesus."},
{r:"Mark 3:17", t:"A Son of Thunder", n:"Jesus names James and John Boanerges, Sons of Thunder, a nickname that hints at their fiery temper."},
{r:"John 13:23-25", t:"Leaning on Jesus at supper", n:"The disciple whom Jesus loved reclines closest to Jesus, and Peter asks him to learn who the betrayer is."},
{r:"John 19:26-27", t:"Entrusted with Jesus' mother", n:"Standing at the cross, John is charged by Jesus to take his mother into his home."},
{r:"John 20:2-8", t:"First to the empty tomb", n:"John outruns Peter to the tomb, bends down, then enters and believes when he sees the grave clothes."},
{r:"John 21:20-24", t:"The beloved disciple's witness", n:"Peter asks about this disciple's future, and the chapter closes identifying him as the one who testifies to these things."},
{r:"Acts 1:13-14", t:"Named in the upper room", n:"John is listed among the apostles who devote themselves to prayer, with Mary and Jesus' brothers."},
{r:"Revelation 1:9-10", t:"Exiled on Patmos", n:"John, your brother in sharing trouble, presents himself on Patmos for the word of God and testimony of Jesus."}
],
"James (brother of Jesus)": [
{r:"Mark 6:3-4", t:"Jesus' brother from Nazareth", n:"Hometown folk name Jesus' mother and his brothers, among them James, and take offence at him."},
{r:"Acts 12:17", t:"The James Peter sends word to", n:"Freed Peter tells the praying church to report his escape to James and the brothers."},
{r:"Acts 15:13-21", t:"Leading the Jerusalem council", n:"James sums up the case for welcoming Gentiles, cites Amos, and proposes the council's terms."},
{r:"Galatians 1:18-19", t:"Seen by Paul in Jerusalem", n:"Paul recounts visiting Cephas and seeing James, the Lord's brother, for fifteen days."},
{r:"Galatians 2:11-13", t:"Men from James at Antioch", n:"Certain men from James arrive, and Peter's withdrawal from Gentile meals follows, drawing Paul's rebuke."}
],
"Mary Magdalene": [
{r:"Matthew 27:55-56", t:"Watching from Galilee's following", n:"Mary Magdalene is among the women who had followed Jesus from Galilee and ministered to him, now watching the crucifixion."},
{r:"Matthew 28:1-7", t:"At the tomb on Easter morning", n:"Mary Magdalene comes with the other Mary to the tomb, hears he is risen, and is sent to tell the disciples."},
{r:"John 20:11-18", t:"Called by name in the garden", n:"Mary weeps at the tomb, mistakes the risen Jesus for the gardener, hears him say her name, and clings to him."},
{r:"John 20:18", t:"First herald of the resurrection", n:"Mary Magdalene goes to the disciples and announces, I have seen the Lord, with the words he had spoken to her."}
],
"Thomas": [
{r:"John 11:16", t:"Ready to die with Jesus", n:"When Jesus sets out again for Judea, Thomas says to the other disciples, Let us also go, that we may die with him."},
{r:"John 14:1-5", t:"We do not know the way", n:"Thomas admits the disciples do not know where Jesus is going or the way, prompting Jesus' answer about himself as the way."},
{r:"John 20:24-25", t:"Absent on Easter evening", n:"Thomas was not with the others when Jesus came, and says he will not believe unless he sees the nail marks and touches them."},
{r:"John 20:26-29", t:"My Lord and my God", n:"Eight days later Jesus invites Thomas to touch his wounds, and Thomas answers with the Gospel's great confession."}
],
"Mary (mother of Jesus)": [
{r:"Luke 1:26-38", t:"The angel's announcement", n:"Gabriel greets Mary as highly favoured, tells her she will bear the Son of the Most High, and she accepts the word."},
{r:"Luke 1:46-55", t:"The Magnificat", n:"Mary sings of God's mercy to the humble, his scattering of the proud, and his promise remembered to Abraham."},
{r:"Luke 2:41-48", t:"Searching for the lost boy", n:"After finding Jesus in the temple, Mary says his father and she searched anxiously, treasuring his answer."},
{r:"John 2:1-5", t:"At the Cana wedding", n:"Mary tells Jesus the wine has run out and tells the servants to do whatever he says."},
{r:"John 19:25-27", t:"Standing at the cross", n:"Jesus' mother stands by the cross as Jesus entrusts her to the beloved disciple's care."},
{r:"Acts 1:13-14", t:"Praying in the upper room", n:"Mary, named as mother of Jesus, joins the apostles and women devoted to prayer before Pentecost."}
],
"John the Baptist": [
{r:"Matthew 3:1-6", t:"Preaching in the wilderness", n:"John the Baptist appears preaching repentance near the kingdom, wearing camel hair and baptizing in the Jordan."},
{r:"Matthew 3:11-12", t:"One mightier is coming", n:"John says he baptizes with water, but the one after him will baptize with Holy Spirit and fire."},
{r:"Matthew 3:13-17", t:"Baptizing Jesus", n:"John protests that Jesus should baptize him, then baptizes him as the heavens open and the Spirit descends."},
{r:"Matthew 11:2-11", t:"Jesus praises the imprisoned prophet", n:"From prison John sends disciples to ask if Jesus is the coming one, and Jesus calls John more than a prophet."},
{r:"Matthew 14:3-12", t:"Beheaded by Herod", n:"Herod imprisons John, then has him beheaded at Herodias's daughter's dance; John's disciples bury his body."}
],
"Barnabas": [
{r:"Acts 4:36-37", t:"A field for the apostles", n:"Joseph, nicknamed Son of Encouragement, sells a field and lays the money at the apostles' feet."},
{r:"Acts 9:27", t:"Vouching for Saul", n:"Barnabas takes the feared Saul and brings him to the apostles, explaining his Damascus preaching."},
{r:"Acts 11:22-24", t:"Sent to Antioch", n:"Jerusalem sends Barnabas, who sees God's grace at Antioch and urges the believers to remain faithful."},
{r:"Acts 11:25-26", t:"Fetching Saul to teach", n:"Barnabas goes to Tarsus, brings Saul back, and they teach a whole year as disciples are first called Christians."},
{r:"Acts 13:1-3", t:"Set apart for the mission", n:"In Antioch's worship the Holy Spirit sets apart Barnabas and Saul for the work to which he has called them."},
{r:"Acts 15:36-41", t:"Parting over John Mark", n:"Barnabas insists on taking John Mark again, Paul refuses, and the two coworkers part to separate missions."}
],
"Stephen": [
{r:"Acts 6:3-5", t:"Chosen to serve tables", n:"Stephen, full of faith and the Holy Spirit, is among the seven chosen to handle the daily distribution."},
{r:"Acts 6:8-15", t:"Accused before the council", n:"Stephen does great wonders, disputes in the synagogue, and is seized by false witnesses who charge him over temple and law."},
{r:"Acts 7:1-53", t:"The long indictment", n:"Stephen retells Israel's story from Abraham through the tabernacle and temple and accuses his hearers of resisting the Spirit like their ancestors."},
{r:"Acts 7:55-60", t:"Martyrdom and forgiveness", n:"Stephen sees heaven open and the Son of Man standing, prays that his killers' sin not be held against them, and falls asleep."},
{r:"Acts 8:1-2", t:"Buried by devout men", n:"Devout men bury Stephen and mourn for him greatly as a great persecution begins."}
],
"Andrew": [
{r:"John 1:35-42", t:"First follows, then brings Peter", n:"Andrew, brother of Simon Peter, follows Jesus after the Baptist's word, stays with him, and brings Peter to him."},
{r:"John 6:8-9", t:"The boy with five loaves", n:"Andrew tells Jesus there is a boy here with five barley loaves and two fish, little as that seems."},
{r:"John 12:20-22", t:"Bringing the Greeks to Jesus", n:"Greeks ask Philip to see Jesus, and Philip and Andrew bring their request to him."},
{r:"Acts 1:13", t:"Named among the apostles", n:"Andrew is listed with the ten others in the upper room, devoted to prayer with Jesus' mother and brothers."}
],
"Nicodemus": [
{r:"John 3:1-2", t:"Coming by night", n:"Nicodemus, a Pharisee and ruler of the Jews, comes to Jesus at night acknowledging him as a teacher from God."},
{r:"John 3:9-15", t:"Born from above", n:"Nicodemus asks how these things can be, and Jesus teaches of birth by water and Spirit and the lifted-up Son of Man."},
{r:"John 7:50-52", t:"Defending due process", n:"Nicodemus reminds the council that their law does not condemn a man before hearing him."},
{r:"John 19:38-39", t:"Helping at the burial", n:"Nicodemus joins Joseph of Arimathea bringing a great mixture of myrrh and aloes for Jesus' burial."}
],
"Martha": [
{r:"Luke 10:38-42", t:"Distracted with much serving", n:"Martha welcomes Jesus and is distracted by serving while her sister Mary sits listening; Jesus commends the good portion."},
{r:"John 11:20-27", t:"Faith at the tomb's approach", n:"Martha runs out to meet Jesus, voices the if-you-had-been-here grief, and confesses him as the Christ, the Son of God."},
{r:"John 11:38-39", t:"Warning at the grave", n:"As Jesus approaches Lazarus' tomb, Martha warns that after four days there will be a stench."},
{r:"John 12:1-3", t:"Serving at Bethany supper", n:"At the supper in Bethany Martha serves while Lazarus reclines and Mary anoints Jesus' feet."}
],
"Zacchaeus": [
{r:"Luke 19:1-2", t:"The chief tax collector", n:"Zacchaeus, chief tax collector and a rich man, is passing through Jericho when Jesus arrives."},
{r:"Luke 19:2-4", t:"Up a sycamore tree", n:"Too short to see over the crowd, Zacchaeus runs ahead and climbs a sycamore tree."},
{r:"Luke 19:5-7", t:"Called down by name", n:"Jesus tells Zacchaeus to come down fast because he must stay at his house today, to the crowd's grumbling."},
{r:"Luke 19:8-10", t:"Restitution and salvation", n:"Zacchaeus pledges half his goods to the poor and fourfold repayment, and Jesus declares salvation has come to this house."}
],
"Timothy": [
{r:"Acts 16:1-3", t:"Taken on at Lystra", n:"Timothy, a disciple whose mother is Jewish and father Greek, is spoken well of and circumcised by Paul for the mission."},
{r:"Acts 17:14-15", t:"Left behind at Berea", n:"As Paul is carried away toward Athens, Timothy and Silas remain behind in Berea."},
{r:"1 Thessalonians 3:1-2", t:"Sent by Paul", n:"Unable to bear the separation, Paul sends Timothy to strengthen and encourage the Thessalonian believers."},
{r:"1 Thessalonians 3:6", t:"Back with good news", n:"Timothy returns to Paul with good news of the Thessalonians' faith and love and their longing to see him."},
{r:"1 Timothy 1:1-3", t:"Charged at Ephesus", n:"Paul addresses Timothy as his true child in the faith and recalls charging him to stay at Ephesus."},
{r:"2 Timothy 1:1-5", t:"Grandmother's and mother's faith", n:"Paul honours Timothy's faith, remembering the sincere faith that lived first in Lois and Eunice."}
]
};
function arcEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function arcChip(ref) {
  return NTApp.refChip ? NTApp.refChip(ref) : arcEsc(ref);
}
var ARC_BOOK_NAMES = {
  matthew: "MAT", mark: "MRK", luke: "LUK", john: "JHN", acts: "ACT", romans: "ROM",
  "1corinthians": "1CO", "2corinthians": "2CO", galatians: "GAL", ephesians: "EPH",
  philippians: "PHP", colossians: "COL", "1thessalonians": "1TH", "2thessalonians": "2TH",
  "1timothy": "1TI", "2timothy": "2TI", titus: "TIT", philemon: "PHM", hebrews: "HEB",
  james: "JAS", "1peter": "1PE", "2peter": "2PE", "1john": "1JN", "2john": "2JN",
  "3john": "3JN", jude: "JUD", revelation: "REV"
};
function arcLookupBook(raw) {
  if (!raw) return null;
  var key = String(raw).toLowerCase().replace(/[^a-z0-9]/g, "");
  if (ARC_BOOK_NAMES[key]) return ARC_BOOK_NAMES[key];
  var upper = String(raw).toUpperCase();
  if (NTApp.NT && NTApp.NT[upper]) return upper;
  if (NTApp.resolveBookId) {
    var byUtil = NTApp.resolveBookId(raw);
    if (byUtil) return byUtil;
  }
  return null;
}
function arcParseRange(ref) {
  var m = String(ref || "").match(/^(.+?)\s+(\d+)\s*:\s*(\d+)(?:\s*-\s*(\d+))?$/);
  if (!m) return null;
  var book = arcLookupBook(m[1]);
  if (!book && NTApp.parseRef) {
    var p = NTApp.parseRef(m[1] + " " + m[2] + ":" + m[3]);
    if (p) book = p.book;
  }
  if (!book) return null;
  return { book: book, ch: +m[2], v: +m[3], v2: m[4] ? +m[4] : +m[3] };
}
function arcBookIdOf(bookId) {
  return arcLookupBook(bookId);
}
NTApp.arcHtml = function (name) {
  var beats = NTApp.CHARACTER_ARCS[String(name || "")];
  if (!beats || !beats.length) return "";
  var items = "";
  beats.forEach(function (b) {
    items += "<li class='char-arc-beat'><span class='char-arc-ref'>" + arcChip(b.r) + "</span> " +
      "<b class='char-arc-title'>" + arcEsc(b.t) + "</b> " +
      "<span class='char-arc-note'>" + arcEsc(b.n) + "</span></li>";
  });
  return "<div class='character-arc' data-character='" + arcEsc(name) + "'><h3>" + arcEsc(name) + "</h3>" +
    "<ol class='char-arc'>" + items + "</ol></div>";
};
NTApp.arcForBook = function (bookId, ch) {
  var target = arcBookIdOf(bookId);
  if (!target) return [];
  var wantCh = ch === undefined || ch === null || ch === "" ? null : +ch;
  var out = [];
  Object.keys(NTApp.CHARACTER_ARCS).forEach(function (name) {
    var beats = NTApp.CHARACTER_ARCS[name];
    var hits = [];
    beats.forEach(function (b) {
      var p = arcParseRange(b.r);
      if (p && p.book === target && (wantCh === null || p.ch === wantCh)) hits.push(b);
    });
    if (hits.length) out.push({ name: name, beats: hits, arc: beats });
  });
  return out;
};

