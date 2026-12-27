"use strict";
/* Expanded OT allusions index beyond NTApp.OT_QUOTES (US-026): faint but real
   threads where only a phrase, image or pattern carries over, not presented
   as quotations. Fields: nt (NT reference, links/resolves in this app),
   ot (OT reference as TEXT ONLY - no OT text or link ships in this 27-book
   app, same rule as ot-quotes.js), k (echo | allusion | pattern),
   n (one-line plain note on what carries over).
   No NT reference here repeats a reference in NTApp.OT_QUOTES. The three
   Tier 3 rows in quote-tiers.js (Luke 1:17 / Malachi 4:5-6, John 19:28 /
   Psalm 69:21, Revelation 1:7 / Daniel 7:13 + Zechariah 12:10) are likewise
   not re-listed; a few OT sources recur below only from a different NT verse. */
window.NTApp = window.NTApp || {};
NTApp.ALLUSIONS = [
{ nt: "Matthew 4:2", ot: "Exodus 34:28", k: "pattern", n: "Forty days without food repeats Moses fasting forty days on Sinai." },
{ nt: "Matthew 5:5", ot: "Psalm 37:11", k: "echo", n: "The meek inherit the earth, from a psalm trusting God with injustice." },
{ nt: "Matthew 11:29", ot: "Jeremiah 6:16", k: "echo", n: "Find rest for your souls, Jeremiah's invitation at the old crossroads." },
{ nt: "Matthew 19:4", ot: "Genesis 1:27", k: "allusion", n: "Male and female from creation is brought into Jesus' teaching on marriage." },
{ nt: "Matthew 24:31", ot: "Isaiah 27:13", k: "echo", n: "A great trumpet gathers the elect, as exiles return to Jerusalem." },
{ nt: "Matthew 25:32", ot: "Ezekiel 34:17", k: "pattern", n: "Like a shepherd, the Son of Man separates people before judgment." },
{ nt: "Mark 1:6", ot: "2 Kings 1:8", k: "echo", n: "Camel hair and a leather belt match Elijah's rough appearance." },
{ nt: "Mark 4:12", ot: "Isaiah 6:9-10", k: "allusion", n: "Seeing without seeing and hearing without understanding repeats Isaiah's commission." },
{ nt: "Mark 10:45", ot: "Isaiah 53:12", k: "pattern", n: "The Servant pattern stands behind a life given as a ransom for many." },
{ nt: "Mark 14:27", ot: "Zechariah 13:7", k: "allusion", n: "Strike the shepherd and the sheep scatter, spoken on the night of arrest." },
{ nt: "Mark 15:34", ot: "Psalm 22:1", k: "echo", n: "My God, my God opens the cry of Psalm 22 from the cross." },
{ nt: "Luke 1:52", ot: "1 Samuel 2:8", k: "echo", n: "God lifts the needy from the dust, as Hannah sang." },
{ nt: "Luke 1:69", ot: "Psalm 18:2", k: "echo", n: "A horn of salvation raised up echoes David's stronghold language." },
{ nt: "Luke 2:32", ot: "Isaiah 49:6", k: "allusion", n: "A light for revelation to the nations extends Isaiah's Servant task." },
{ nt: "Luke 7:22", ot: "Isaiah 35:5-6", k: "allusion", n: "Blind see, lame walk and good news reach the poor in Isaiah's promised renewal." },
{ nt: "Luke 11:20", ot: "Exodus 8:19", k: "echo", n: "The finger of God recalls the magicians admitting God's hand in Egypt." },
{ nt: "John 1:1", ot: "Genesis 1:1", k: "echo", n: "In the beginning sets John's opening beside creation's first words." },
{ nt: "John 1:3", ot: "Psalm 33:6", k: "echo", n: "By the word of the LORD the heavens were made; all things come through the Word." },
{ nt: "John 1:14", ot: "Exodus 40:34", k: "pattern", n: "Glory dwells among us as the cloud fills the tabernacle." },
{ nt: "John 1:29", ot: "Isaiah 53:7", k: "allusion", n: "Lamb of God stands beside the silent sheep led to slaughter." },
{ nt: "John 2:21", ot: "Ezekiel 37:27", k: "pattern", n: "God dwelling with his people is now tied to Jesus' body as temple." },
{ nt: "John 3:5", ot: "Ezekiel 36:25-27", k: "allusion", n: "Water cleansing and a new Spirit recall Ezekiel's promised renewal." },
{ nt: "John 3:14", ot: "Numbers 21:9", k: "allusion", n: "The Son of Man lifted up parallels Moses lifting the bronze serpent." },
{ nt: "John 4:14", ot: "Jeremiah 2:13", k: "echo", n: "Living water contrasts with broken cisterns that hold no water." },
{ nt: "John 6:32", ot: "Exodus 16:4", k: "pattern", n: "Bread from heaven repeats the wilderness gift of manna." },
{ nt: "John 7:38", ot: "Ezekiel 47:1", k: "pattern", n: "Rivers of living water flow from God's house as in Ezekiel's temple vision." },
{ nt: "John 8:12", ot: "Psalm 27:1", k: "echo", n: "Light of the world echoes the LORD as light and salvation." },
{ nt: "John 10:11", ot: "Psalm 23:1", k: "echo", n: "The shepherd who lays down his life deepens Psalm 23's shepherd care." },
{ nt: "John 15:1", ot: "Psalm 80:8", k: "echo", n: "The true vine recalls God bringing a vine out of Egypt." },
{ nt: "John 20:22", ot: "Genesis 2:7", k: "echo", n: "Jesus breathes on the disciples as God breathes life into Adam." },
{ nt: "Acts 3:22", ot: "Deuteronomy 18:18", k: "allusion", n: "A prophet like Moses is raised up and must be heard." },
{ nt: "Acts 7:6", ot: "Genesis 15:13", k: "allusion", n: "Stephen retells Abram's promise of exile and return." },
{ nt: "Acts 10:34", ot: "Deuteronomy 10:17", k: "echo", n: "God shows no partiality repeats Moses on God's impartial justice." },
{ nt: "Acts 13:22", ot: "1 Samuel 13:14", k: "allusion", n: "David, a man after God's heart, is found and set over Israel." },
{ nt: "Acts 17:24", ot: "1 Kings 8:27", k: "echo", n: "Heaven cannot contain God, Solomon prayed at the temple dedication." },
{ nt: "Romans 1:3", ot: "2 Samuel 7:12", k: "pattern", n: "Born of David's line continues Nathan's promise of David's offspring." },
{ nt: "Romans 2:6", ot: "Psalm 62:12", k: "echo", n: "God repays each person according to what they have done." },
{ nt: "Romans 3:11", ot: "Psalm 14:2", k: "echo", n: "No one seeks God echoes Psalm 14's survey of human folly." },
{ nt: "Romans 4:17", ot: "Genesis 17:5", k: "echo", n: "Father of many nations is spoken over Abraham before Isaac." },
{ nt: "Romans 5:19", ot: "Isaiah 53:11", k: "echo", n: "Many made righteous stands beside the Servant justifying many." },
{ nt: "Romans 8:32", ot: "Genesis 22:12", k: "allusion", n: "God did not spare his own Son echoes Abraham not sparing Isaac." },
{ nt: "Romans 9:26", ot: "Hosea 1:10", k: "echo", n: "Children of the living God gathers Hosea's reversal for Lo-ammi." },
{ nt: "Romans 11:35", ot: "Job 41:11", k: "echo", n: "Who has given to God first? echoes God's challenge to Job." },
{ nt: "Romans 13:9", ot: "Exodus 20:13-14", k: "echo", n: "Do not murder, do not steal: the commandments are summed in love." },
{ nt: "1 Corinthians 2:9", ot: "Isaiah 64:4", k: "echo", n: "What no eye has seen recalls Isaiah on what God prepares." },
{ nt: "1 Corinthians 3:16", ot: "Leviticus 26:11", k: "pattern", n: "You are God's temple carries God's promise to dwell among his people." },
{ nt: "1 Corinthians 5:7", ot: "Exodus 12:5", k: "pattern", n: "Christ our Passover stands in the lamb's place at the exodus meal." },
{ nt: "1 Corinthians 10:4", ot: "Exodus 17:6", k: "pattern", n: "The rock in the wilderness is read as following Israel." },
{ nt: "1 Corinthians 15:45", ot: "Genesis 2:7", k: "pattern", n: "The last Adam brings life-giving Spirit where the first became a living soul." },
{ nt: "Galatians 3:8", ot: "Genesis 12:3", k: "allusion", n: "Scripture foresaw the gospel: all nations blessed in Abraham." },
{ nt: "Galatians 3:16", ot: "Genesis 22:18", k: "allusion", n: "The singular seed promise is traced to Abraham's offspring." },
{ nt: "Galatians 4:24", ot: "Genesis 21:10", k: "pattern", n: "Hagar and Sarah are read as two covenants in allegory." },
{ nt: "Galatians 5:14", ot: "Leviticus 19:18", k: "echo", n: "Love your neighbor as yourself sums the law from Leviticus." },
{ nt: "Ephesians 2:20", ot: "Isaiah 28:16", k: "pattern", n: "Growth on a foundation stone where God lays a tested stone in Zion." },
{ nt: "Ephesians 4:8", ot: "Psalm 68:18", k: "echo", n: "Ascending on high and leading captives echoes the psalm's procession." },
{ nt: "Ephesians 5:14", ot: "Isaiah 60:1", k: "echo", n: "Awake, sleeper, arise parallels arise and shine." },
{ nt: "Ephesians 5:31", ot: "Genesis 2:24", k: "allusion", n: "Leave father and mother and become one flesh is applied to marriage." },
{ nt: "Philippians 2:15", ot: "Deuteronomy 32:5", k: "echo", n: "Blameless children in a crooked generation echoes Moses' song." },
{ nt: "Colossians 1:15", ot: "Psalm 89:27", k: "echo", n: "Firstborn is the highest of kings, echoing the psalm's royal title." },
{ nt: "Colossians 2:3", ot: "Proverbs 2:4", k: "echo", n: "Hidden treasures of wisdom recall seeking for hidden treasure." },
{ nt: "Colossians 3:10", ot: "Genesis 1:26", k: "pattern", n: "The new self is renewed in the image of its Creator." },
{ nt: "1 Thessalonians 4:14", ot: "Daniel 12:2", k: "pattern", n: "Those asleep in Jesus echoes many who sleep in the dust shall awake." },
{ nt: "1 Thessalonians 4:16", ot: "Isaiah 27:13", k: "echo", n: "The trumpet of God gathers as Isaiah's great trumpet regathers exiles." },
{ nt: "1 Thessalonians 5:2", ot: "Amos 5:18", k: "echo", n: "The day of the Lord comes like a thief, Amos warning turned sudden." },
{ nt: "2 Thessalonians 2:8", ot: "Isaiah 11:4", k: "echo", n: "The breath of his lips destroys the lawless one from Isaiah's shoot of Jesse." },
{ nt: "1 Timothy 2:13", ot: "Genesis 2:7", k: "pattern", n: "Adam was formed first is cited from creation order." },
{ nt: "2 Timothy 2:19", ot: "Numbers 16:5", k: "echo", n: "The Lord knows those who are his echoes the Korah dispute." },
{ nt: "Titus 3:5", ot: "Ezekiel 36:26", k: "pattern", n: "Washing of rebirth with a new heart and Spirit recalls Ezekiel's renewal." },
{ nt: "Hebrews 3:7", ot: "Psalm 95:7-11", k: "allusion", n: "Today, if you hear his voice: Psalm 95's wilderness warning is applied." },
{ nt: "Hebrews 4:4", ot: "Genesis 2:2", k: "echo", n: "God rested on the seventh day anchors the promised rest." },
{ nt: "Hebrews 6:13", ot: "Genesis 22:16", k: "echo", n: "God swore by himself to Abraham after the offering of Isaac." },
{ nt: "Hebrews 9:5", ot: "Exodus 25:20", k: "pattern", n: "Cherubim overshadow the mercy seat in the holy of holies pattern." },
{ nt: "Hebrews 11:4", ot: "Genesis 4:4", k: "echo", n: "Abel's faith offering stands in the line of faith's first examples." },
{ nt: "Hebrews 12:26", ot: "Haggai 2:6", k: "echo", n: "Once more I will shake heaven and earth threatens shakable things." },
{ nt: "Hebrews 13:5", ot: "Deuteronomy 31:8", k: "echo", n: "God will never leave or forsake you closes Joshua's commission." },
{ nt: "James 5:11", ot: "Psalm 103:8", k: "echo", n: "The Lord is compassionate and merciful echoes the psalm's refrain." },
{ nt: "1 Peter 1:16", ot: "Leviticus 11:44", k: "echo", n: "Be holy, for I am holy states Israel's calling." },
{ nt: "1 Peter 2:9", ot: "Exodus 19:6", k: "echo", n: "A kingdom of priests repeats Israel's vocation at Sinai." },
{ nt: "1 Peter 2:25", ot: "Isaiah 53:6", k: "echo", n: "Like sheep gone astray, now returned to the Shepherd." },
{ nt: "1 Peter 4:18", ot: "Proverbs 11:31", k: "echo", n: "If the righteous is scarcely saved echoes the proverb's warning." },
{ nt: "2 Peter 2:6", ot: "Genesis 19:24", k: "pattern", n: "Sodom reduced to ashes becomes an example of judgment." },
{ nt: "2 Peter 3:8", ot: "Psalm 90:4", k: "echo", n: "A thousand years as a day in God's sight echoes Moses' prayer." },
{ nt: "2 Peter 3:13", ot: "Isaiah 65:17", k: "echo", n: "New heavens and a new earth according to Isaiah's promise." },
{ nt: "1 John 1:5", ot: "Isaiah 60:19", k: "echo", n: "God is light and no darkness echoes Zion's everlasting light." },
{ nt: "1 John 3:12", ot: "Genesis 4:8", k: "pattern", n: "Cain murdered his brother as the first pattern of hatred." },
{ nt: "Jude 1:5", ot: "Numbers 14:23", k: "pattern", n: "A people saved out of Egypt, then unbelievers destroyed in wilderness." },
{ nt: "Jude 1:14", ot: "Genesis 5:24", k: "echo", n: "Enoch, who walked with God, is named as a prophesying witness." },
{ nt: "Revelation 1:13", ot: "Daniel 10:5", k: "pattern", n: "One like a son of man in a robe with a golden sash matches Daniel's vision." },
{ nt: "Revelation 2:27", ot: "Psalm 2:9", k: "echo", n: "Ruling the nations with an iron rod echoes the psalm's anointed king." },
{ nt: "Revelation 4:8", ot: "Isaiah 6:3", k: "echo", n: "Holy, holy, holy lifts Isaiah's temple cry before the throne." },
{ nt: "Revelation 5:5", ot: "Genesis 49:9", k: "echo", n: "The Lion of the tribe of Judah echoes Jacob's blessing on Judah." },
{ nt: "Revelation 6:16", ot: "Hosea 10:8", k: "echo", n: "Fall on us, hide us echoes Israel's call to mountains and hills." },
{ nt: "Revelation 7:17", ot: "Isaiah 49:10", k: "pattern", n: "The Lamb will shepherd them to springs of water follows Isaiah's guide." },
{ nt: "Revelation 11:4", ot: "Zechariah 4:11", k: "pattern", n: "Two olive trees stand by the lampstands as in Zechariah's vision." },
{ nt: "Revelation 15:3", ot: "Exodus 15:1", k: "pattern", n: "The song of Moses the servant of God is sung again at the sea." },
{ nt: "Revelation 21:3", ot: "Ezekiel 37:27", k: "pattern", n: "Behold, the dwelling of God echoes God's dwelling with Israel forever." },
{ nt: "Revelation 21:4", ot: "Isaiah 25:8", k: "echo", n: "Death swallowed up and tears wiped away echo Isaiah's feast promise." },
{ nt: "Revelation 21:6", ot: "Isaiah 55:1", k: "echo", n: "To the thirsty I will give freely echoes come to the waters." },
{ nt: "Revelation 22:1", ot: "Genesis 2:10", k: "pattern", n: "A river of life flows as a river went out from Eden." },
{ nt: "Revelation 22:3", ot: "Genesis 3:17", k: "pattern", n: "No longer any curse reverses the curse spoken on the ground." },
{ nt: "Revelation 22:13", ot: "Isaiah 44:6", k: "echo", n: "The First and the Last stands beside Isaiah's title for God." }
];
function allusionEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function allusionBookOf(nt) {
  var m = String(nt || "").match(/^(.+?)\s+\d+:\d+/);
  if (!m) return "";
  var name = m[1].trim();
  var books = NTApp.BOOKS || [];
  for (var i = 0; i < books.length; i++) {
    if (books[i].id === name || books[i].name === name) return books[i].id;
  }
  return "";
}
NTApp.allusionsHtml = function (bookId) {
  var want = String(bookId || "");
  (NTApp.BOOKS || []).forEach(function (b) { if (b.name === want) want = b.id; });
  var rows = [];
  (NTApp.ALLUSIONS || []).forEach(function (a) {
    if (allusionBookOf(a.nt) === want) rows.push(a);
  });
  if (!rows.length) return "";
  var items = rows.map(function (a) {
    return "<li><b>" + allusionEsc(a.nt) + "</b> — " + allusionEsc(a.ot) +
      " (" + allusionEsc(a.k) + "): " + allusionEsc(a.n) + "</li>";
  }).join("");
  return "<ul class='allusions'>" + items + "</ul>";
};
