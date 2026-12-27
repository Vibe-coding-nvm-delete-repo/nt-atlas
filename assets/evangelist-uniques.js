"use strict";
/* US-028: episodes or distinctive details found in only one Gospel, keyed by evangelist.
   t = episode/detail title; r = reference in that Gospel; n = why the uniqueness fits this evangelist's emphasis.
   Later chapters' parallels are welcome in the other Gospels as separate tellings; here each entry names
   the material or detail this evangelist alone carries. References link to the Reader via refChip when shown. */
window.NTApp = window.NTApp || {};
NTApp.EVANGELIST_UNIQUES = {
  MAT: [
    {t: "Genealogy in fourteens, five women named", r: "Matthew 1:1-17", n: "Jesus is placed in Abraham's and David's line, with surprising women included, setting up the fulfilment theme."},
    {t: "Joseph's dream and the naming of Jesus", r: "Matthew 1:18-25", n: "Matthew tells the birth through Joseph, who obeys in dreams and names the child Immanuel, God with us."},
    {t: "The Magi and their star", r: "Matthew 2:1-12", n: "Gentile wise men worship the newborn king while Jerusalem's king plots, showing the kingdom's reach beyond Israel."},
    {t: "Flight to Egypt and return to Nazareth", r: "Matthew 2:13-23", n: "Dreams guide Joseph as the child retraces Israel's exodus out of Egypt, a Moses-like pattern Matthew stresses."},
    {t: "Slaughter of the boys of Bethlehem", r: "Matthew 2:16-18", n: "Herod's violence echoes Pharaoh and Jeremiah's Rachel weeping, grounding Matthew's fulfilment quotations in sorrow."},
    {t: "Sermon on the Mount in full", r: "Matthew 5:1-7:29", n: "Matthew's longest teaching block shows Jesus as the greater Moses giving the kingdom's fuller righteousness."},
    {t: "Parable of the weeds among the wheat", r: "Matthew 13:24-30", n: "Matthew alone keeps this kingdom parable about mixed growth until the harvest judgement."},
    {t: "Hidden treasure and the pearl of great price", r: "Matthew 13:44-46", n: "Two short parables found only here picture the kingdom as worth selling everything to obtain."},
    {t: "The unforgiving servant", r: "Matthew 18:21-35", n: "Forgiveness of a huge debt must be passed on, matching Matthew's teaching on forgiving seventy-seven times."},
    {t: "Workers hired at different hours", r: "Matthew 20:1-16", n: "Late hires receive a full wage, a generosity parable only Matthew tells about the kingdom's fairness overturned."},
    {t: "Judas returns the silver; the potter's field", r: "Matthew 27:3-10", n: "Only Matthew traces Judas's remorse, the returned silver, and its use for a burial field, as fulfilment."},
    {t: "The guarded tomb and the bribed guards", r: "Matthew 27:62-66", n: "A sealed, guarded tomb and a paid cover story underline Matthew's concern that the resurrection be witnessed and contested."},
    {t: "The Great Commission on the Galilee mountain", r: "Matthew 28:16-20", n: "All nations are to be discipled and taught to obey, closing Matthew's five-discourse teaching arc."}
  ],
  MRK: [
    {t: "The Spirit drives Jesus into the wilderness", r: "Mark 1:12-13", n: "Mark's compressing word is that the Spirit drives Jesus out, where he stays with wild beasts and angels."},
    {t: "Jesus looks around in anger and grief", r: "Mark 3:1-6", n: "In a shared healing scene Mark alone adds Jesus' anger and sorrow at hardened hearts before he heals."},
    {t: "The seed growing secretly by itself", r: "Mark 4:26-29", n: "Mark's only parable of its kind stresses growth God gives while the farmer sleeps and rises."},
    {t: "'Talitha koum': Jairus's daughter raised", r: "Mark 5:35-43", n: "Mark keeps Jesus' Aramaic words, the girl's age, and the family's laughter, a distinctive close detail."},
    {t: "The deaf man healed: 'Ephphatha'", r: "Mark 7:31-37", n: "Only Mark tells this healing, with fingers in ears, spit, and the Aramaic word be opened."},
    {t: "The blind man of Bethsaida healed in stages", r: "Mark 8:22-26", n: "A two-stage healing found only here pictures gradual sight, just before Peter's own partial confession."},
    {t: "'This kind comes out only by prayer'", r: "Mark 9:14-29", n: "Mark's longer telling of the boy's healing ends with Jesus' saying about prayer that the others omit."},
    {t: "Bartimaeus throws off his cloak", r: "Mark 10:46-52", n: "Mark names the blind beggar and keeps his thrown-off cloak and cry, Son of David, on the road to Jerusalem."},
    {t: "The fig tree found withered next morning", r: "Mark 11:20-25", n: "Mark spreads the fig-tree episode over two days, framing the temple action and teaching on prayer."},
    {t: "Gethsemane: sorrowful distress and 'Abba'", r: "Mark 14:32-36", n: "Mark's fuller anguish and Jesus' Aramaic Abba, Father show obedience under dread in the shortest telling."},
    {t: "The young man who fled naked", r: "Mark 14:51-52", n: "Only Mark keeps this vivid arrest detail, a linen cloth left behind as everyone else flees."},
    {t: "The women flee the empty tomb in silence", r: "Mark 16:1-8", n: "Mark ends with trembling women saying nothing to anyone, leaving hearers to carry the announcement."}
  ],
  LUK: [
    {t: "The angel's announcement to Mary", r: "Luke 1:26-38", n: "Luke alone tells Mary's call and consent, favour shown to a humble girl in Nazareth."},
    {t: "Shepherds told the good news", r: "Luke 2:8-20", n: "Angels announce a Saviour to working shepherds, Luke's theme of good news to the lowly."},
    {t: "Simeon and Anna in the temple", r: "Luke 2:25-38", n: "Two elderly witnesses recognise the child as salvation for all peoples, preparing Luke's long journey."},
    {t: "The boy Jesus among the teachers", r: "Luke 2:41-52", n: "Only Luke shows the twelve-year-old asking questions in the temple and Mary treasuring it."},
    {t: "The widow's son raised at Nain", r: "Luke 7:11-17", n: "A funeral meeting its Lord is Luke's alone, compassion for a widowed mother restored to her son."},
    {t: "The Good Samaritan", r: "Luke 10:25-37", n: "Neighbour-love crosses an ethnic barrier, answering who is my neighbour with costly mercy."},
    {t: "Mary at Jesus' feet, Martha distracted", r: "Luke 10:38-42", n: "Only Luke sets the two sisters' contrast: anxious service welcomed, listening called the better portion."},
    {t: "The Prodigal Son", r: "Luke 15:11-32", n: "A lost son returns and a dutiful brother resents grace, Luke's great parable of repentance and the Father's joy."},
    {t: "The rich man and Lazarus", r: "Luke 16:19-31", n: "Reversal after death warns the comfortable reader about the poor man at the gate, a Lucan concern."},
    {t: "Zacchaeus climbs the tree", r: "Luke 19:1-10", n: "A rich tax collector seeks Jesus and makes restitution, salvation coming to his house."},
    {t: "The road to Emmaus", r: "Luke 24:13-35", n: "Strangers' hearts burn as the risen Jesus opens Scripture and is known in breaking bread."},
    {t: "The ascension blessing from Bethany", r: "Luke 24:50-53", n: "Luke closes with hands lifted in blessing and disciples returning to the temple with great joy."}
  ],
  JHN: [
    {t: "Nathanael called under the fig tree", r: "John 1:43-51", n: "Only John tells this call, Jesus seeing Nathanael before Philip brings him, promising greater things."},
    {t: "The wedding at Cana", r: "John 2:1-11", n: "Water turned to wine is John's first sign, revealing glory at a wedding feast."},
    {t: "Nicodemus comes by night", r: "John 3:1-21", n: "A ruler's night questions draw out teaching on being born again and God so loving the world."},
    {t: "The Samaritan woman at the well", r: "John 4:1-26", n: "John's longest dialogue gives living water and worship in spirit and truth beyond ethnic boundaries."},
    {t: "The Bread of Life discourse", r: "John 6:22-59", n: "After the feeding sign, only John adds a long discourse on eating Jesus' flesh and drinking his blood."},
    {t: "The man born blind interrogated", r: "John 9:1-41", n: "A healing sign becomes a trial of successive witnesses, light against the authorities' darkness."},
    {t: "The Good Shepherd discourse", r: "John 10:1-18", n: "Only John gives the shepherd who lays down his life for the sheep and knows his own."},
    {t: "The raising of Lazarus", r: "John 11:1-44", n: "The greatest sign, I am the resurrection and the life, sets up the plot to kill Jesus."},
    {t: "Jesus washes the disciples' feet", r: "John 13:1-20", n: "Only John tells the towel-and-basin act, servant love enacted before the final discourses."},
    {t: "The Farewell Discourse begins", r: "John 14:1-31", n: "Do not let your hearts be troubled opens John's farewell teaching on the way, truth, and the Father's house."},
    {t: "I am the vine, you are the branches", r: "John 15:1-11", n: "Abiding in Jesus bears fruit, imagery only John carries into the farewell night."},
    {t: "Thomas confesses, 'My Lord and my God'", r: "John 20:24-29", n: "The absent disciple's doubt becomes the Gospel's climactic confession, blessing those who believe unseen."},
    {t: "Breakfast of bread and fish by the sea", r: "John 21:1-14", n: "The epilogue's charcoal fire, catch, and meal restore Peter after his denials."}
  ]
};
function uniqEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c];
  });
}
NTApp.uniquesHtml = function (bookId) {
  var items = NTApp.EVANGELIST_UNIQUES[bookId];
  if (!items || !items.length) return "";
  var book = NTApp.bookById ? NTApp.bookById(bookId) : null;
  var name = book ? book.name : bookId;
  var h = "<details class='card no-print evangelist-uniques'><summary><b>Distinctive to " + uniqEsc(name) + "</b></summary>" +
    "<p class='muted'>Details only this evangelist carries (some episodes are shared, in a form or detail unique here). Read one below, then notice what the others' silence lets this writer emphasise.</p><ul>";
  items.forEach(function (u) {
    var ref = NTApp.refChip ? NTApp.refChip(u.r) : uniqEsc(u.r);
    h += "<li><b>" + uniqEsc(u.t) + "</b> &mdash; " + ref + "<br>" + uniqEsc(u.n) + "</li>";
  });
  return h + "</ul></details>";
};
