"use strict";
/* Curated theme trails (US-027). Fields: id, t title, d one-line description,
   stops: [{r reference text, n one-sentence bridge}]. OT stops carry ot:true
   and render as plain text (this app holds only the 27 NT books); NT stops
   must resolve to real verses in nt-data.js. */
window.NTApp = window.NTApp || {};
NTApp.THEME_TRAILS = [
  {
    id: "new-exodus",
    t: "New Exodus",
    d: "Follow rescue out of slavery into covenant life, from Egypt and the sea to the song of Moses at the end.",
    stops: [
      { r: "Exodus 12:31", ot: true, n: "Pharaoh finally lets Israel go after the Passover night, so freedom begins in haste." },
      { r: "Exodus 20:2", ot: true, n: "God names himself as the one who brought Israel out of Egypt before giving his law." },
      { r: "Matthew 2:15", n: "Joseph takes Mary and Jesus back from Egypt, and Matthew sees Hosea's words about his son fulfilled." },
      { r: "Matthew 4:2", n: "Led by the Spirit in the wilderness for forty days, Jesus faces hunger where Israel failed." },
      { r: "Luke 9:31", n: "At the transfiguration Moses and Elijah speak with Jesus about his exodus, his departure in Jerusalem." },
      { r: "John 6:31", n: "The crowd asks for a sign like manna from heaven, reopening the desert hunger story." },
      { r: "Acts 7:36", n: "Stephen retells how God led Israel out of Egypt with wonders through the desert." },
      { r: "1 Corinthians 10:1", n: "Paul says Israel's ancestors passed through the sea and under the cloud." },
      { r: "1 Corinthians 10:11", n: "Paul warns that those desert events were written down as examples for later believers." },
      { r: "Hebrews 8:9", n: "Hebrews contrasts the new covenant with the exodus covenant that Israel broke." },
      { r: "Hebrews 11:29", n: "By faith Israel crossed the Red Sea as if on dry land." },
      { r: "Jude 1:5", n: "Jude reminds readers that the Lord saved his people out of Egypt and later judged unbelievers." },
      { r: "1 Peter 2:9", n: "Peter calls the church a chosen people and a holy nation, words first spoken to Israel." },
      { r: "Revelation 15:3", n: "Those standing by the sea of glass sing the song of Moses and the song of the Lamb together." }
    ]
  },
  {
    id: "temple-presence",
    t: "God's Temple Presence",
    d: "Trace God's dwelling from tabernacle and temple to Jesus, the church, and the city with no temple.",
    stops: [
      { r: "Exodus 25:8", ot: true, n: "God asks Israel to make a sanctuary so that he may dwell among them." },
      { r: "1 Kings 8:11", ot: true, n: "When Solomon's temple is dedicated, God's glory fills the house and priests cannot stand to minister." },
      { r: "Ezekiel 37:27", ot: true, n: "God promises his dwelling place will be with his people forever." },
      { r: "John 1:14", n: "The Word becomes flesh and dwells among us, as if God pitches his tent in our midst." },
      { r: "John 2:21", n: "Jesus explains that the temple he meant was his own body." },
      { r: "1 Corinthians 3:16", n: "Paul tells the Corinthian church that they together are God's temple." },
      { r: "2 Corinthians 6:16", n: "Believers are the temple of the living God, with his promise to dwell in them." },
      { r: "Ephesians 2:21", n: "Paul pictures the whole church growing into a holy temple in the Lord." },
      { r: "Revelation 21:22", n: "In the new city John sees no temple, because God and the Lamb are its temple." }
    ]
  },
  {
    id: "suffering-servant",
    t: "The Suffering Servant",
    d: "Follow the Servant who is rejected, pierced, and numbered with transgressors, yet bears his people's sins.",
    stops: [
      { r: "Isaiah 53:5", ot: true, n: "The Servant is pierced for transgressions and crushed for iniquities, bringing healing." },
      { r: "Isaiah 53:7", ot: true, n: "Oppressed and afflicted, the Servant does not open his mouth, like a lamb led to slaughter." },
      { r: "Psalm 22:18", ot: true, n: "David's speaker says his garments are divided and lots are cast for his clothing." },
      { r: "Zechariah 12:10", ot: true, n: "God says they shall look on me whom they pierced and mourn for him." },
      { r: "Matthew 20:28", n: "Jesus says the Son of Man came to serve and to give his life as a ransom for many." },
      { r: "Luke 22:37", n: "Jesus tells his disciples that the Scripture about being numbered with transgressors must be fulfilled in him." },
      { r: "Acts 8:32", n: "Philip explains to the Ethiopian official that Isaiah's slaughtered sheep passage is about Jesus." },
      { r: "Philippians 2:7", n: "Paul says Christ emptied himself by taking the form of a servant." },
      { r: "1 Peter 2:24", n: "Peter says Christ bore our sins in his body on the tree so that we might live to righteousness." }
    ]
  },
  {
    id: "kingdom",
    t: "The Kingdom",
    d: "Trace the promised kingdom from David's throne and Daniel's stone to Christ's reign at the end.",
    stops: [
      { r: "Psalm 2:6", ot: true, n: "God announces that he has set his king on Zion, his holy hill." },
      { r: "Isaiah 9:7", ot: true, n: "Isaiah promises endless increase to David's throne, upheld with justice and righteousness." },
      { r: "Daniel 2:44", ot: true, n: "Daniel says God will set up a kingdom that shall never be destroyed and will stand forever." },
      { r: "Matthew 4:17", n: "Jesus begins preaching that the kingdom of heaven is at hand." },
      { r: "Luke 17:21", n: "Jesus tells the Pharisees the kingdom of God is in your midst, not a spectacle to watch for." },
      { r: "John 18:36", n: "Jesus tells Pilate that his kingdom is not from this world." },
      { r: "Romans 14:17", n: "Paul describes God's kingdom as righteousness, peace, and joy in the Holy Spirit." },
      { r: "Colossians 1:13", n: "Paul says God has transferred us into the kingdom of his beloved Son." },
      { r: "Hebrews 12:28", n: "Hebrews urges believers to be grateful as they receive a kingdom that cannot be shaken." },
      { r: "Revelation 11:15", n: "The seventh trumpet announces that the kingdom of the world has become the kingdom of our Lord and of his Christ." }
    ]
  },
  {
    id: "covenant-promise",
    t: "Covenant Promise",
    d: "Follow God's promise from Abraham through Sinai and Jeremiah to its yes in Christ and the new covenant.",
    stops: [
      { r: "Genesis 12:2", ot: true, n: "God promises Abram a great nation, blessing, and a great name." },
      { r: "Genesis 15:6", ot: true, n: "Abram believes the Lord, and God counts it to him as righteousness." },
      { r: "Exodus 19:6", ot: true, n: "God tells Israel they shall be a kingdom of priests and a holy nation." },
      { r: "Jeremiah 31:33", ot: true, n: "God promises a new covenant and says he will put his law within his people." },
      { r: "Luke 1:72", n: "Zechariah praises God for remembering his holy covenant with Abraham." },
      { r: "Romans 4:13", n: "Paul says the promise to Abraham was that he would be heir of the world through the righteousness of faith." },
      { r: "2 Corinthians 1:20", n: "Paul declares that all God's promises find their yes in Christ." },
      { r: "Galatians 3:29", n: "Paul calls those who belong to Christ Abraham's offspring, heirs according to promise." },
      { r: "Hebrews 8:10", n: "Hebrews quotes Jeremiah's new covenant, with God's laws put on minds and written on hearts." }
    ]
  },
  {
    id: "resurrection-hope",
    t: "Resurrection Hope",
    d: "Follow hope that death does not end God's story, from psalms and prophets to Easter morning and death no more.",
    stops: [
      { r: "Psalm 16:10", ot: true, n: "David trusts God will not abandon his soul to Sheol or let his holy one see corruption." },
      { r: "Isaiah 25:8", ot: true, n: "Isaiah says God will swallow up death forever and wipe away tears from every face." },
      { r: "Daniel 12:2", ot: true, n: "Daniel sees many who sleep in the dust of the earth awake, some to everlasting life." },
      { r: "Matthew 28:6", n: "The angel announces that Jesus is not here, for he has risen as he said." },
      { r: "John 11:25", n: "Jesus tells Martha that he is the resurrection and the life." },
      { r: "1 Corinthians 15:20", n: "Paul calls the risen Christ the firstfruits of those who have fallen asleep." },
      { r: "1 Corinthians 15:54", n: "Paul declares that death is swallowed up in victory, echoing Isaiah." },
      { r: "1 Thessalonians 4:16", n: "Paul says the dead in Christ will rise first when the Lord descends." },
      { r: "Revelation 20:6", n: "John blesses those who share in the first resurrection, over whom the second death has no power." },
      { r: "Revelation 21:4", n: "In the new creation God wipes every tear away, and death and mourning and pain are no more." }
    ]
  },
  {
    id: "holy-spirit",
    t: "The Holy Spirit Given",
    d: "Trace the Spirit from hovering over the waters to pouring on all flesh, descending on Jesus, and sealing God's people.",
    stops: [
      { r: "Genesis 1:2", ot: true, n: "Before light is spoken, God's Spirit hovers over the waters." },
      { r: "Ezekiel 36:27", ot: true, n: "God promises a new heart and says he will put his Spirit within his people." },
      { r: "Joel 2:28", ot: true, n: "Joel promises God will pour out his Spirit on all flesh." },
      { r: "Luke 3:22", n: "At his baptism the Holy Spirit descends on Jesus in bodily form like a dove." },
      { r: "John 14:16", n: "Jesus promises the Father will give another Helper to be with his followers forever." },
      { r: "Acts 2:17", n: "Peter quotes Joel at Pentecost to explain the Spirit poured out on sons and daughters." },
      { r: "Acts 10:44", n: "The Holy Spirit falls on Gentile hearers while Peter is still speaking." },
      { r: "Romans 8:9", n: "Paul says anyone without the Spirit of Christ does not belong to Christ." },
      { r: "Galatians 5:16", n: "Paul urges believers to walk by the Spirit and not gratify the desires of the flesh." },
      { r: "Ephesians 1:13", n: "Paul says believers are sealed with the promised Holy Spirit." }
    ]
  },
  {
    id: "faith-righteousness",
    t: "Righteous by Faith",
    d: "Follow the thread that the righteous live by faith, from Abraham's belief to Paul and Hebrews, beside James's call for living faith.",
    stops: [
      { r: "Genesis 15:6", ot: true, n: "Abram believes the Lord, and it is counted to him as righteousness." },
      { r: "Habakkuk 2:4", ot: true, n: "God says the righteous shall live by his faithfulness." },
      { r: "Romans 1:17", n: "Paul says the gospel reveals God's righteousness, and the righteous shall live by faith." },
      { r: "Romans 4:3", n: "Paul quotes Genesis to show Abraham's faith, not works, was counted as righteousness." },
      { r: "Galatians 2:16", n: "Paul insists a person is justified by faith in Jesus Christ and not by works of the law." },
      { r: "Philippians 3:9", n: "Paul wants the righteousness from God that comes through faith in Christ." },
      { r: "Hebrews 11:1", n: "Hebrews defines faith as confidence in what is hoped for and assurance about what is not seen." },
      { r: "Hebrews 11:6", n: "Without faith it is impossible to please God, for believers must come to him believing he exists." },
      { r: "James 2:24", n: "James presses the other side, saying a person is justified by works and not by faith alone." }
    ]
  },
  {
    id: "light-and-darkness",
    t: "Light in Darkness",
    d: "Follow light entering darkness, from creation's first word to the light of the world and a city that needs no sun.",
    stops: [
      { r: "Genesis 1:3", ot: true, n: "God says let there be light, and there is light." },
      { r: "Isaiah 9:2", ot: true, n: "Isaiah says the people walking in darkness have seen a great light." },
      { r: "Isaiah 60:1", ot: true, n: "Isaiah tells Jerusalem to arise and shine, for her light has come." },
      { r: "Matthew 4:16", n: "Matthew quotes Isaiah to say that in Galilee a great light has dawned." },
      { r: "Luke 2:32", n: "Simeon calls the infant Jesus a light for revelation to the Gentiles." },
      { r: "John 1:4", n: "John says the life was the light of men, shining in the darkness." },
      { r: "John 8:12", n: "Jesus declares himself the light of the world, so his followers will not walk in darkness." },
      { r: "Ephesians 5:8", n: "Paul says believers were once darkness but now are light in the Lord." },
      { r: "1 John 1:5", n: "John announces that God is light and in him there is no darkness at all." },
      { r: "Revelation 21:23", n: "John sees a city that needs no sun or moon, because God's glory gives it light and the Lamb is its lamp." }
    ]
  },
  {
    id: "good-shepherd",
    t: "The Good Shepherd",
    d: "Follow the shepherd from David's psalm and Ezekiel's promise to the lost sheep, the good shepherd, and living water.",
    stops: [
      { r: "Psalm 23:1", ot: true, n: "David opens his psalm by declaring that the Lord is his shepherd." },
      { r: "Ezekiel 34:11", ot: true, n: "God himself promises to search for his sheep and seek them out." },
      { r: "Jeremiah 23:4", ot: true, n: "God promises to set shepherds over his flock who will care for them." },
      { r: "Luke 15:4", n: "Jesus asks who would not leave ninety-nine sheep to go after the one that is lost." },
      { r: "John 10:11", n: "Jesus calls himself the good shepherd who lays down his life for the sheep." },
      { r: "John 10:27", n: "Jesus says his sheep hear his voice, and he knows them, and they follow him." },
      { r: "Hebrews 13:20", n: "Hebrews calls Jesus the great Shepherd of the sheep, brought back from the dead." },
      { r: "1 Peter 5:4", n: "Peter urges elders to shepherd God's flock until the Chief Shepherd is revealed." },
      { r: "Revelation 7:17", n: "John sees the Lamb shepherding his people to springs of living water." }
    ]
  }
];
NTApp.THEME_TRAIL_IDS = NTApp.THEME_TRAILS.map(function (tr) { return tr.id; });
function trailEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function trailById(id) {
  for (var i = 0; i < NTApp.THEME_TRAILS.length; i++) {
    if (NTApp.THEME_TRAILS[i].id === id) return NTApp.THEME_TRAILS[i];
  }
  return null;
}
NTApp.trailHtml = function (id) {
  var tr = trailById(id);
  if (!tr) return "";
  var items = "";
  tr.stops.forEach(function (st) {
    var refHtml = trailEsc(st.r);
    var refClass = "trail-ref";
    if (st.ot) refClass += " trail-ot";
    else if (NTApp.refChip) refHtml = NTApp.refChip(st.r);
    items += "<li class='trail-stop'><span class='" + refClass + "'>" + refHtml + "</span> " +
      "<span class='trail-note'>" + trailEsc(st.n) + "</span></li>";
  });
  return "<div class='trail' data-trail='" + trailEsc(tr.id) + "'><h3>" + trailEsc(tr.t) + "</h3>" +
    "<p class='muted'>" + trailEsc(tr.d) + "</p>" +
    "<ol class='trail-stops'>" + items + "</ol></div>";
};
