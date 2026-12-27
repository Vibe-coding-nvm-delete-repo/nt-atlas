"use strict";
/* US-037: per-evangelist itineraries (original wording, offline).
   NTApp.ITINERARIES keyed by Gospel id (MAT | MRK | LUK | JHN); each array is
   in canonical order and follows that writer's own geographic/thematic route
   rather than a merged timeline. t = leg title, r = representative ref range
   (both endpoints resolve to real text), n = one-line plain note.
   Luke's legs 4-10 (Luke 9:51-19:27) list the long travel narrative's
   waypoints in order; John's legs follow his festival journeys.
   Helper: NTApp.itineraryHtml(bookId) -> "" for any other book, else a card
   with an ordered list; refs use NTApp.refChip when available. */
window.NTApp = window.NTApp || {};
NTApp.ITINERARIES = {
  MAT: [
    {t: "Preparation: birth amid kings", r: "Matthew 1:1-2:23", n: "Genealogy, birth, the wise men visit, and flight to Egypt lead to a return and settling in Nazareth."},
    {t: "Jordan baptism and wilderness testing", r: "Matthew 3:13-4:11", n: "Jesus is baptized in the Jordan, then faces forty days of testing before his ministry opens."},
    {t: "Galilee ministry and the Sermon on the Mount", r: "Matthew 4:12-7:29", n: "Settling in Capernaum, Jesus gathers disciples, proclaims the kingdom, and teaches the Sermon on the Mount."},
    {t: "Galilee healings, parables and growing opposition", r: "Matthew 8:1-13:35", n: "Healings and authority signs multiply, kingdom parables are told by the sea, and opposition hardens."},
    {t: "Feedings and Peter's confession at Caesarea Philippi", r: "Matthew 14:13-16:20", n: "Crowds are fed, Peter confesses Jesus as Messiah, and the road south begins in teaching."},
    {t: "On the road to Jerusalem: the way of the cross", r: "Matthew 16:21-20:34", n: "Jesus predicts his suffering, teaches the cost of following him, and travels on toward Jerusalem."},
    {t: "Final week in Jerusalem", r: "Matthew 21:1-25:46", n: "The entry into the city, temple conflict, and long teaching on judgement mark the last week."},
    {t: "Death, resurrection and the Galilee commission", r: "Matthew 26:1-28:20", n: "Last supper, arrest and crucifixion give way to the empty tomb and a mountain commission in Galilee."}
  ],
  MRK: [
    {t: "Preparation in the wilderness and at the Jordan", r: "Mark 1:1-13", n: "John the Baptist announces him; Jesus is baptized, driven into the wilderness, and begins preaching."},
    {t: "Capernaum: first disciples and a busy day", r: "Mark 1:14-34", n: "Four fishermen are called, and in Capernaum teaching, an exorcism, and healings fill one urgent day."},
    {t: "Tours of Galilee: parables, storm and healings", r: "Mark 4:1-5:43", n: "Parables of seed and growth, a calmed storm, and healings across the sea show widening response."},
    {t: "Disciples sent out; a crowd fed", r: "Mark 6:7-44", n: "The Twelve are sent two by two, John the Baptist is executed, and five thousand are fed."},
    {t: "Wider circuit toward Caesarea Philippi", r: "Mark 7:24-8:30", n: "By Tyre, Sidon and the Decapolis Jesus heals and feeds again, then Peter confesses him at Caesarea Philippi."},
    {t: "Teaching on the road to Jerusalem", r: "Mark 8:31-10:52", n: "Suffering predictions alternate with teaching on following him, ending with Bartimaeus healed by the road."},
    {t: "Final week in Jerusalem", r: "Mark 11:1-13:37", n: "Entry into the city, temple action and teaching, and warnings about the temple's fate fill the week."},
    {t: "Last supper, cross and empty tomb", r: "Mark 14:12-16:8", n: "Passover preparations, Gethsemane anguish, crucifixion, and women fleeing the empty tomb in silence."}
  ],
  LUK: [
    {t: "Preparation: birth and childhood", r: "Luke 1:26-2:52", n: "Announcements to Mary and Zechariah, birth at Bethlehem, temple witnesses, and the boy among the teachers."},
    {t: "Jordan baptism and wilderness testing", r: "Luke 3:1-4:13", n: "John prepares the way, Jesus is baptized and tested, and his lineage traces back to Adam and God."},
    {t: "Galilee preaching, feedings and transfiguration", r: "Luke 5:1-9:50", n: "Teachings and healings fill Galilee; five thousand are fed, Peter confesses Jesus, and he is transfigured."},
    {t: "Travel narrative begins: a Samaritan village refuses him", r: "Luke 9:51-56", n: "Jesus sets his face toward Jerusalem; a Samaritan village will not receive him and the disciples are corrected."},
    {t: "On the road: Martha busy, Mary listening", r: "Luke 10:38-42", n: "In a home along the way, anxious service is welcomed but listening at Jesus' feet is called the better portion."},
    {t: "Through towns and villages toward Jerusalem", r: "Luke 13:22-35", n: "Teaching on the way urges striving to enter the narrow door and warns Jerusalem that kills the prophets."},
    {t: "At table on the way: honour, invitations and cost", r: "Luke 14:1-24", n: "A meal, a healed man, warnings about seats of honour, who to invite, and the great banquet parable."},
    {t: "Border of Samaria and Galilee: ten lepers healed", r: "Luke 17:11-19", n: "Travelling toward Jerusalem through the border country, ten lepers are healed and only one returns to thank him."},
    {t: "Approaching Jericho: blind beggar and Zacchaeus", r: "Luke 18:35-19:10", n: "A blind beggar cries out for mercy at Jericho, and Zacchaeus climbs a tree and makes restitution."},
    {t: "Near Jerusalem: the ten minas parable", r: "Luke 19:11-27", n: "Expecting the kingdom soon, Jesus tells of a nobleman and ten servants accountable for trading; then he nears Jerusalem."}
  ],
  JHN: [
    {t: "Opening signs: witness, calling and Cana", r: "John 1:19-2:11", n: "John the Baptist bears witness, Nathanael is called, and water becomes wine at a wedding in Cana."},
    {t: "First Jerusalem visit and temple cleansing", r: "John 2:13-25", n: "At Passover season Jesus clears the temple courts and speaks of raising the temple of his body."},
    {t: "By night and at a well: Nicodemus and Samaria", r: "John 3:1-4:42", n: "Nicodemus comes by night in Jerusalem; travelling through Samaria, Jesus speaks with a woman at a well."},
    {t: "Return to Galilee: an official's son healed", r: "John 4:43-54", n: "Welcomed in Galilee, Jesus heals a royal official's son at a distance in Cana, his second sign."},
    {t: "A festival in Jerusalem: healing at Bethesda", r: "John 5:1-47", n: "At a festival (unnamed here) Jesus heals a man by the pool of Bethesda and defends his Sabbath work."},
    {t: "Across the sea of Galilee: feeding and Bread of Life", r: "John 6:1-59", n: "Five thousand are fed, Jesus walks on the sea, and in Capernaum he teaches himself as the bread of life."},
    {t: "Festival teaching in Jerusalem: light and shepherd", r: "John 7:37-10:21", n: "On the last day of the feast Jesus offers living water, debates the leaders, and calls himself the good shepherd."},
    {t: "Bethany: Lazarus raised", r: "John 11:1-44", n: "Delayed two days, Jesus raises Lazarus at Bethany, declaring himself the resurrection and the life."},
    {t: "Final Passover: entry, farewell night and cross", r: "John 12:1-19:37", n: "A triumphal entry and anointing lead to footwashing, farewell teaching, arrest, crucifixion and burial."},
    {t: "Resurrection appearances and Galilee restoration", r: "John 20:1-21:25", n: "Mary Magdalene finds the tomb empty; appearances follow, Thomas confesses, and Peter is restored by the sea."}
  ]
};
function itinEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c];
  });
}
function itinChip(ref) {
  return NTApp.refChip ? NTApp.refChip(ref) : itinEsc(ref);
}
NTApp.itineraryHtml = function (bookId) {
  var items = NTApp.ITINERARIES[bookId];
  if (!items || !items.length) return "";
  var book = NTApp.bookById ? NTApp.bookById(bookId) : null;
  var name = book ? book.name : bookId;
  var h = "<details class='card no-print evangelist-itinerary'><summary><b>" + itinEsc(name) + " — the route of this Gospel</b></summary>" +
    "<p class='muted'>This evangelist's own route in story order — not a merged timeline. Open a leg to read that passage.</p><ol class='itin-list'>";
  items.forEach(function (leg) {
    h += "<li class='itin-leg'><b>" + itinEsc(leg.t) + "</b> " + itinChip(leg.r) +
      "<p class='itin-desc'>" + itinEsc(leg.n) + "</p></li>";
  });
  return h + "</ol></details>";
};
