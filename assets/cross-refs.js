"use strict";
/* US-030 per-verse cross-references. Shape (the one shape used here):
   NTApp.XREFS_V2 = { "BOOK|ch|verse": [{ r: "Romans 3:23", n: "short why-linked note" }, ...] }
   Keys are NTApp book ids ("MAT", "MRK", ...); each array holds at most 3 entries.
   Every r is a single NT verse that resolves in nt-data.js (no OT endpoints: this
   file is keyed on NT verses, so OT-quoting verses link to their NT parallels).
   Coverage: curated high-value verses only (~250-400 keys) seeded from famous and
   doctrine verses, synoptic parallels (same episode linked both ways across
   Matthew/Mark/Luke/John), and the NT verses behind ot-quotes entries.
   NTApp.xrefsHtml(book, ch, v) returns "" when the verse has no cross-refs,
   else escaped chips (via NTApp.refChip when available) plus tiny notes. */
window.NTApp = window.NTApp || {};
NTApp.XREFS_V2 = {
/* Baptism of Jesus */
"MAT|3|13":[{r:"Mark 1:9",n:"same baptism, Mark brief"},{r:"Luke 3:21",n:"same baptism, Luke adds genealogy after"},{r:"John 1:29",n:"John calls him Lamb of God"}],
"MRK|1|9":[{r:"Matthew 3:13",n:"same baptism, fuller dialogue"},{r:"Luke 3:21",n:"same baptism"},{r:"John 1:29",n:"John witness follows"}],
"LUK|3|21":[{r:"Matthew 3:13",n:"same baptism"},{r:"Mark 1:9",n:"same baptism"},{r:"John 1:29",n:"John witness follows"}],
"JHN|1|29":[{r:"Matthew 3:13",n:"baptism scene behind witness"},{r:"Mark 1:9",n:"same baptism"},{r:"Luke 3:21",n:"same baptism"}],
/* Temptation in the wilderness */
"MAT|4|1":[{r:"Mark 1:12",n:"same temptation, compressed"},{r:"Luke 4:1",n:"same temptation, order differs"}],
"MRK|1|12":[{r:"Matthew 4:1",n:"same temptation, three tests told"},{r:"Luke 4:1",n:"same temptation"}],
"LUK|4|1":[{r:"Matthew 4:1",n:"same temptation, order differs"},{r:"Mark 1:12",n:"same temptation, compressed"}],
/* Calling of the first disciples */
"MAT|4|18":[{r:"Mark 1:16",n:"same call by the sea"},{r:"Luke 5:11",n:"Luke call after miraculous catch"}],
"MRK|1|16":[{r:"Matthew 4:18",n:"same call by the sea"},{r:"Luke 5:11",n:"Luke call after catch"}],
"LUK|5|11":[{r:"Matthew 4:18",n:"same call, Matthew terser"},{r:"Mark 1:16",n:"same call by the sea"}],
"JHN|1|35":[{r:"John 1:40",n:"Andrew follows the next day"},{r:"Matthew 4:18",n:"same first disciples called"}],
/* A leper cleansed */
"MAT|8|2":[{r:"Mark 1:40",n:"same healing"},{r:"Luke 5:12",n:"same healing, Luke sets stops"}],
"MRK|1|40":[{r:"Matthew 8:2",n:"same healing"},{r:"Luke 5:12",n:"same healing"}],
"LUK|5|12":[{r:"Matthew 8:2",n:"same healing"},{r:"Mark 1:40",n:"same healing"}],
/* Peter's mother-in-law healed */
"MAT|8|14":[{r:"Mark 1:29",n:"same healing at Peter house"},{r:"Luke 4:38",n:"same healing"}],
"MRK|1|29":[{r:"Matthew 8:14",n:"same healing"},{r:"Luke 4:38",n:"same healing"}],
"LUK|4|38":[{r:"Matthew 8:14",n:"same healing"},{r:"Mark 1:29",n:"same healing"}],
/* Paralytic: lowered by friends, forgiven, walks */
"MAT|9|2":[{r:"Mark 2:3",n:"same paralytic lowered through roof"},{r:"Luke 5:18",n:"same paralytic lowered"}],
"MRK|2|3":[{r:"Matthew 9:2",n:"same paralytic"},{r:"Luke 5:18",n:"same paralytic lowered"}],
"LUK|5|18":[{r:"Matthew 9:2",n:"same paralytic"},{r:"Mark 2:3",n:"same paralytic lowered"}],
"MRK|2|5":[{r:"Matthew 9:2",n:"your sins forgiven, same words"},{r:"Luke 5:20",n:"same forgiveness saying"}],
"LUK|5|20":[{r:"Matthew 9:2",n:"same forgiveness saying"},{r:"Mark 2:5",n:"same forgiveness saying"}],
/* Levi the tax collector called */
"MAT|9|9":[{r:"Mark 2:14",n:"same call at tax booth"},{r:"Luke 5:27",n:"same call"}],
"MRK|2|14":[{r:"Matthew 9:9",n:"same call"},{r:"Luke 5:27",n:"same call"}],
"LUK|5|27":[{r:"Matthew 9:9",n:"same call, Matthew was Levi"},{r:"Mark 2:14",n:"same call"}],
/* Fasting and the bridegroom */
"MAT|9|14":[{r:"Mark 2:18",n:"same fasting question"},{r:"Luke 5:33",n:"same fasting question"}],
"MRK|2|18":[{r:"Matthew 9:14",n:"same fasting question"},{r:"Luke 5:33",n:"same fasting question"}],
"LUK|5|33":[{r:"Matthew 9:14",n:"same fasting question"},{r:"Mark 2:18",n:"same fasting question"}],
/* Centurion's servant healed from a distance */
"MAT|8|5":[{r:"Luke 7:2",n:"same servant healed from distance"}],
"MAT|8|10":[{r:"Luke 7:9",n:"no greater faith in Israel"}],
"LUK|7|2":[{r:"Matthew 8:5",n:"same servant healed from distance"}],
"LUK|7|9":[{r:"Matthew 8:10",n:"no greater faith in Israel"}],
/* Demoniac among the tombs */
"MAT|8|28":[{r:"Mark 5:2",n:"same demoniac, fuller story"},{r:"Luke 8:27",n:"same demoniac"}],
"MRK|5|2":[{r:"Matthew 8:28",n:"same demoniac, two men"},{r:"Luke 8:27",n:"same demoniac"}],
"LUK|8|27":[{r:"Matthew 8:28",n:"same demoniac"},{r:"Mark 5:2",n:"same demoniac, fuller story"}],
/* Storm stilled */
"MAT|8|23":[{r:"Mark 4:35",n:"same storm"},{r:"Luke 8:22",n:"same storm"}],
"MRK|4|35":[{r:"Matthew 8:23",n:"same storm"},{r:"Luke 8:22",n:"same storm"}],
"LUK|8|22":[{r:"Matthew 8:23",n:"same storm"},{r:"Mark 4:35",n:"same storm"}],
/* Jairus daughter raised; bleeding woman healed */
"MAT|9|18":[{r:"Mark 5:22",n:"same Jairus story, longer"},{r:"Luke 8:41",n:"same Jairus story"}],
"MRK|5|22":[{r:"Matthew 9:18",n:"same Jairus story"},{r:"Luke 8:41",n:"same Jairus story"}],
"LUK|8|41":[{r:"Matthew 9:18",n:"same Jairus story"},{r:"Mark 5:22",n:"same Jairus story, longer"}],
"MAT|9|22":[{r:"Mark 5:34",n:"daughter, your faith healed you"},{r:"Luke 8:48",n:"same healing words"}],
"MRK|5|34":[{r:"Matthew 9:22",n:"same healing words"},{r:"Luke 8:48",n:"same healing words"}],
"LUK|8|48":[{r:"Matthew 9:22",n:"same healing words"},{r:"Mark 5:34",n:"same healing words"}],
/* Feeding five thousand */
"MAT|14|13":[{r:"Mark 6:30",n:"same feeding, apostles report"},{r:"Luke 9:10",n:"same feeding near Bethsaida"},{r:"John 6:1",n:"same feeding, John adds boy"}],
"MRK|6|30":[{r:"Matthew 14:13",n:"same feeding"},{r:"Luke 9:10",n:"same feeding"},{r:"John 6:1",n:"same feeding"}],
"LUK|9|10":[{r:"Matthew 14:13",n:"same feeding"},{r:"Mark 6:30",n:"same feeding"},{r:"John 6:1",n:"same feeding"}],
"JHN|6|1":[{r:"Matthew 14:13",n:"same feeding"},{r:"Mark 6:30",n:"same feeding"},{r:"Luke 9:10",n:"same feeding"}],
/* Walking on the water */
"MAT|14|22":[{r:"Mark 6:45",n:"same night crossing"},{r:"John 6:15",n:"same crossing, no Peter scene"}],
"MRK|6|45":[{r:"Matthew 14:22",n:"same crossing, Peter walks"},{r:"John 6:15",n:"same crossing"}],
"JHN|6|15":[{r:"Matthew 14:22",n:"same crossing, Peter walks"},{r:"Mark 6:45",n:"same night crossing"}],
/* Blind Bartimaeus */
"MAT|20|30":[{r:"Mark 10:46",n:"same blind man, named Bartimaeus"},{r:"Luke 18:35",n:"same blind man"}],
"MRK|10|46":[{r:"Matthew 20:30",n:"same blind man, two men"},{r:"Luke 18:35",n:"same blind man"}],
"LUK|18|35":[{r:"Matthew 20:30",n:"same blind man"},{r:"Mark 10:46",n:"same blind man, named"}],
/* Boy with unclean spirit */
"MAT|17|14":[{r:"Mark 9:14",n:"same boy healed"},{r:"Luke 9:37",n:"same boy healed"}],
"MRK|9|14":[{r:"Matthew 17:14",n:"same boy healed"},{r:"Luke 9:37",n:"same boy healed"}],
"LUK|9|37":[{r:"Matthew 17:14",n:"same boy healed"},{r:"Mark 9:14",n:"same boy healed"}],
/* Transfiguration */
"MAT|17|1":[{r:"Mark 9:2",n:"same mountain scene"},{r:"Luke 9:28",n:"same scene, Luke adds prayer"}],
"MRK|9|2":[{r:"Matthew 17:1",n:"same mountain scene"},{r:"Luke 9:28",n:"same scene"}],
"LUK|9|28":[{r:"Matthew 17:1",n:"same mountain scene"},{r:"Mark 9:2",n:"same mountain scene"}],
/* Beatitudes / woes of Luke's sermon */
"MAT|5|3":[{r:"Luke 6:20",n:"blessed poor, Luke plain sermon"}],
"LUK|6|20":[{r:"Matthew 5:3",n:"blessed poor in spirit, Matthew"}],
/* Lord's Prayer */
"MAT|6|9":[{r:"Luke 11:1",n:"teach us to pray, shorter form"}],
"LUK|11|1":[{r:"Matthew 6:9",n:"fuller prayer in Sermon"}],
/* Salt of the earth */
"MAT|5|13":[{r:"Mark 9:49",n:"salt saying in Mark warning"},{r:"Luke 14:34",n:"salt saying after cost"}],
"MRK|9|49":[{r:"Matthew 5:13",n:"salt of the earth"},{r:"Luke 14:34",n:"salt loses savour"}],
"LUK|14|34":[{r:"Matthew 5:13",n:"salt of the earth"},{r:"Mark 9:49",n:"have salt in yourselves"}],
/* Lamp on a stand */
"MAT|5|15":[{r:"Mark 4:21",n:"same lamp saying"},{r:"Luke 8:16",n:"same lamp saying"}],
"MRK|4|21":[{r:"Matthew 5:15",n:"same lamp saying"},{r:"Luke 8:16",n:"same lamp saying"}],
"LUK|8|16":[{r:"Matthew 5:15",n:"same lamp saying"},{r:"Mark 4:21",n:"same lamp saying"}],
/* Anxiety: birds and lilies; seek first the kingdom */
"MAT|6|25":[{r:"Luke 12:22",n:"same do not worry teaching"}],
"LUK|12|22":[{r:"Matthew 6:25",n:"same do not worry teaching"}],
"MAT|6|33":[{r:"Luke 12:31",n:"seek his kingdom, Luke form"}],
"LUK|12|31":[{r:"Matthew 6:33",n:"seek first his kingdom"}],
/* Treasure in heaven; eye as lamp */
"MAT|6|21":[{r:"Luke 12:34",n:"where treasure is, heart follows"}],
"LUK|12|34":[{r:"Matthew 6:21",n:"same treasure saying"}],
"MAT|6|22":[{r:"Luke 11:34",n:"eye lamp saying, Luke form"}],
"LUK|11|34":[{r:"Matthew 6:22",n:"eye lamp saying"}],
/* Ask, seek, knock */
"MAT|7|7":[{r:"Luke 11:9",n:"same ask seek knock"}],
"LUK|11|9":[{r:"Matthew 7:7",n:"same ask seek knock"}],
/* Narrow gate */
"MAT|7|13":[{r:"Luke 13:24",n:"strive to enter narrow door"}],
"LUK|13|24":[{r:"Matthew 7:13",n:"narrow gate saying"}],
/* Builders on rock and sand */
"MAT|7|24":[{r:"Luke 6:47",n:"wise builder in Luke sermon"}],
"LUK|6|47":[{r:"Matthew 7:24",n:"wise man built on rock"}],
/* Speck and beam; blind leading blind */
"MAT|7|3":[{r:"Luke 6:41",n:"same speck and beam"}],
"LUK|6|41":[{r:"Matthew 7:3",n:"same speck and beam"}],
"MAT|15|14":[{r:"Luke 6:39",n:"blind lead blind saying"}],
"LUK|6|39":[{r:"Matthew 15:14",n:"blind lead blind saying"}],
/* Love enemies; golden rule; good tree */
"MAT|5|44":[{r:"Luke 6:27",n:"love enemies, Luke sermon"}],
"LUK|6|27":[{r:"Matthew 5:44",n:"love enemies and pray"}],
"MAT|7|12":[{r:"Luke 6:31",n:"do to others, Luke form"}],
"LUK|6|31":[{r:"Matthew 7:12",n:"golden rule saying"}],
"MAT|7|17":[{r:"Luke 6:43",n:"good tree bears good fruit"}],
"LUK|6|43":[{r:"Matthew 7:17",n:"same good tree saying"}],
/* Parable of the soils / sower */
"MAT|13|3":[{r:"Mark 4:3",n:"same sower parable"},{r:"Luke 8:5",n:"same sower parable"}],
"MRK|4|3":[{r:"Matthew 13:3",n:"same sower parable"},{r:"Luke 8:5",n:"same sower parable"}],
"LUK|8|5":[{r:"Matthew 13:3",n:"same sower parable"},{r:"Mark 4:3",n:"same sower parable"}],
/* Mustard seed; leaven */
"MAT|13|31":[{r:"Mark 4:30",n:"same mustard seed"},{r:"Luke 13:18",n:"same mustard seed"}],
"MRK|4|30":[{r:"Matthew 13:31",n:"same mustard seed"},{r:"Luke 13:18",n:"same mustard seed"}],
"LUK|13|18":[{r:"Matthew 13:31",n:"same mustard seed"},{r:"Mark 4:30",n:"same mustard seed"}],
/* Talents and pounds */
"MAT|25|14":[{r:"Luke 19:13",n:"same steward parable, minas"}],
"LUK|19|13":[{r:"Matthew 25:14",n:"same steward parable, talents"}],
/* Wicked tenants */
"MAT|21|33":[{r:"Mark 12:1",n:"same tenants parable"},{r:"Luke 20:9",n:"same tenants parable"}],
"MRK|12|1":[{r:"Matthew 21:33",n:"same tenants parable"},{r:"Luke 20:9",n:"same tenants parable"}],
"LUK|20|9":[{r:"Matthew 21:33",n:"same tenants parable"},{r:"Mark 12:1",n:"same tenants parable"}],
/* Wedding banquet / great banquet */
/* Lost sheep */
"MAT|18|12":[{r:"Luke 15:4",n:"same lost sheep parable"}],
"LUK|15|4":[{r:"Matthew 18:12",n:"same lost sheep parable"}],
/* Rich ruler; divorce; children blessed */
"MAT|19|16":[{r:"Mark 10:17",n:"same rich ruler question"},{r:"Luke 18:18",n:"same rich ruler question"}],
"MRK|10|17":[{r:"Matthew 19:16",n:"same rich ruler question"},{r:"Luke 18:18",n:"same rich ruler question"}],
"LUK|18|18":[{r:"Matthew 19:16",n:"same rich ruler question"},{r:"Mark 10:17",n:"same rich ruler question"}],
"MAT|19|3":[{r:"Mark 10:2",n:"same divorce question"}],
"MRK|10|2":[{r:"Matthew 19:3",n:"same divorce question"}],
"MAT|19|13":[{r:"Mark 10:13",n:"same children blessed"},{r:"Luke 18:15",n:"same children blessed"}],
"MRK|10|13":[{r:"Matthew 19:13",n:"same children blessed"},{r:"Luke 18:15",n:"same children blessed"}],
"LUK|18|15":[{r:"Matthew 19:13",n:"same children blessed"},{r:"Mark 10:13",n:"same children blessed"}],
/* Last will be first; sons of Zebedee ask greatness */
"MAT|20|16":[{r:"Mark 10:31",n:"many first will be last"},{r:"Luke 13:30",n:"some last will be first"}],
"MRK|10|31":[{r:"Matthew 20:16",n:"many first will be last"},{r:"Luke 13:30",n:"some last will be first"}],
"LUK|13|30":[{r:"Matthew 20:16",n:"many first will be last"},{r:"Mark 10:31",n:"many first will be last"}],
"MAT|20|20":[{r:"Mark 10:35",n:"same greatness request"}],
"MRK|10|35":[{r:"Matthew 20:20",n:"mother asks for sons"}],
/* Triumphal entry on a donkey */
"MAT|21|1":[{r:"Mark 11:1",n:"same entry into Jerusalem"},{r:"Luke 19:28",n:"same entry"},{r:"John 12:12",n:"same entry, John crowd"}],
"MRK|11|1":[{r:"Matthew 21:1",n:"same entry"},{r:"Luke 19:28",n:"same entry"},{r:"John 12:12",n:"same entry"}],
"LUK|19|28":[{r:"Matthew 21:1",n:"same entry"},{r:"Mark 11:1",n:"same entry"},{r:"John 12:12",n:"same entry"}],
"JHN|12|12":[{r:"Matthew 21:1",n:"same entry"},{r:"Mark 11:1",n:"same entry"},{r:"Luke 19:28",n:"same entry"}],
/* Temple cleansing (John places it early) */
"MAT|21|12":[{r:"Mark 11:15",n:"same cleansing"},{r:"Luke 19:45",n:"same cleansing"},{r:"John 2:13",n:"John places cleansing early"}],
"MRK|11|15":[{r:"Matthew 21:12",n:"same cleansing"},{r:"Luke 19:45",n:"same cleansing"},{r:"John 2:13",n:"John places cleansing early"}],
"LUK|19|45":[{r:"Matthew 21:12",n:"same cleansing"},{r:"Mark 11:15",n:"same cleansing"},{r:"John 2:13",n:"John places cleansing early"}],
"JHN|2|13":[{r:"Matthew 21:12",n:"same cleansing, placed late"},{r:"Mark 11:15",n:"same cleansing"},{r:"Luke 19:45",n:"same cleansing"}],
/* Cursed fig tree */
"MAT|21|18":[{r:"Mark 11:12",n:"same fig tree episode"}],
"MRK|11|12":[{r:"Matthew 21:18",n:"same fig tree episode"}],
/* By what authority? */
"MAT|21|23":[{r:"Mark 11:27",n:"same authority question"},{r:"Luke 20:1",n:"same authority question"}],
"MRK|11|27":[{r:"Matthew 21:23",n:"same authority question"},{r:"Luke 20:1",n:"same authority question"}],
"LUK|20|1":[{r:"Matthew 21:23",n:"same authority question"},{r:"Mark 11:27",n:"same authority question"}],
/* Render to Caesar; resurrection question; greatest commandment; David son */
"MAT|22|21":[{r:"Mark 12:17",n:"same render to Caesar saying"},{r:"Luke 20:25",n:"same render to Caesar saying"}],
"MRK|12|17":[{r:"Matthew 22:21",n:"same render to Caesar saying"},{r:"Luke 20:25",n:"same render to Caesar saying"}],
"LUK|20|25":[{r:"Matthew 22:21",n:"same render to Caesar saying"},{r:"Mark 12:17",n:"same render to Caesar saying"}],
"MAT|22|23":[{r:"Mark 12:18",n:"same Sadducees question"},{r:"Luke 20:27",n:"same Sadducees question"}],
"MRK|12|18":[{r:"Matthew 22:23",n:"same Sadducees question"},{r:"Luke 20:27",n:"same Sadducees question"}],
"LUK|20|27":[{r:"Matthew 22:23",n:"same Sadducees question"},{r:"Mark 12:18",n:"same Sadducees question"}],
"MAT|22|37":[{r:"Mark 12:30",n:"same greatest commandment"},{r:"Luke 10:27",n:"lawyer sums law himself"}],
"MRK|12|30":[{r:"Matthew 22:37",n:"same greatest commandment"},{r:"Luke 10:27",n:"same love God neighbour"}],
"LUK|10|27":[{r:"Matthew 22:37",n:"same greatest commandment"},{r:"Mark 12:30",n:"same greatest commandment"}],
"MAT|22|41":[{r:"Mark 12:35",n:"same David son question"},{r:"Luke 20:41",n:"same David son question"}],
"MRK|12|35":[{r:"Matthew 22:41",n:"same David son question"},{r:"Luke 20:41",n:"same David son question"}],
"LUK|20|41":[{r:"Matthew 22:41",n:"same David son question"},{r:"Mark 12:35",n:"same David son question"}],
/* Widow mite */
"MRK|12|41":[{r:"Luke 21:1",n:"same widow mite"}],
"LUK|21|1":[{r:"Mark 12:41",n:"same widow mite"}],
/* Olivet discourse: warnings, cosmic signs, watchful */
"MAT|24|4":[{r:"Mark 13:5",n:"same discourse warnings"},{r:"Luke 21:8",n:"same discourse warnings"}],
"MRK|13|5":[{r:"Matthew 24:4",n:"same discourse warnings"},{r:"Luke 21:8",n:"same discourse warnings"}],
"LUK|21|8":[{r:"Matthew 24:4",n:"same discourse warnings"},{r:"Mark 13:5",n:"same discourse warnings"}],
"MAT|24|29":[{r:"Mark 13:24",n:"same cosmic signs saying"},{r:"Luke 21:25",n:"same cosmic signs saying"}],
"MRK|13|24":[{r:"Matthew 24:29",n:"same cosmic signs saying"},{r:"Luke 21:25",n:"same cosmic signs saying"}],
"LUK|21|25":[{r:"Matthew 24:29",n:"same cosmic signs saying"},{r:"Mark 13:24",n:"same cosmic signs saying"}],
"MAT|24|45":[{r:"Luke 12:42",n:"faithful manager saying"}],
"LUK|12|42":[{r:"Matthew 24:45",n:"faithful servant saying"}],
/* Anointing at Bethany */
"MAT|26|6":[{r:"Mark 14:3",n:"same anointing at Bethany"},{r:"John 12:1",n:"same anointing, Mary named"}],
"MRK|14|3":[{r:"Matthew 26:6",n:"same anointing at Bethany"},{r:"John 12:1",n:"same anointing"}],
"JHN|12|1":[{r:"Matthew 26:6",n:"same anointing at Bethany"},{r:"Mark 14:3",n:"same anointing"}],
/* Last Supper: bread and cup */
"MAT|26|26":[{r:"Mark 14:22",n:"same supper words"},{r:"Luke 22:19",n:"same supper words"},{r:"1 Corinthians 11:24",n:"Paul repeats supper words"}],
"MRK|14|22":[{r:"Matthew 26:26",n:"same supper words"},{r:"Luke 22:19",n:"same supper words"},{r:"1 Corinthians 11:24",n:"Paul repeats supper words"}],
"LUK|22|19":[{r:"Matthew 26:26",n:"same supper words"},{r:"Mark 14:22",n:"same supper words"},{r:"1 Corinthians 11:24",n:"Paul repeats supper words"}],
"1CO|11|24":[{r:"Matthew 26:26",n:"same supper words"},{r:"Mark 14:22",n:"same supper words"},{r:"Luke 22:19",n:"same supper words"}],
/* Betrayal foretold; denial foretold */
"MAT|26|21":[{r:"Mark 14:18",n:"same betrayal foretold"},{r:"Luke 22:21",n:"same betrayal foretold"},{r:"John 13:21",n:"same betrayal foretold"}],
"MRK|14|18":[{r:"Matthew 26:21",n:"same betrayal foretold"},{r:"Luke 22:21",n:"same betrayal foretold"},{r:"John 13:21",n:"same betrayal foretold"}],
"LUK|22|21":[{r:"Matthew 26:21",n:"same betrayal foretold"},{r:"Mark 14:18",n:"same betrayal foretold"},{r:"John 13:21",n:"same betrayal foretold"}],
"JHN|13|21":[{r:"Matthew 26:21",n:"same betrayal foretold"},{r:"Mark 14:18",n:"same betrayal foretold"},{r:"Luke 22:21",n:"same betrayal foretold"}],
"MAT|26|34":[{r:"Mark 14:30",n:"same denial foretold"},{r:"Luke 22:34",n:"same denial foretold"},{r:"John 13:38",n:"same denial foretold"}],
"MRK|14|30":[{r:"Matthew 26:34",n:"same denial foretold"},{r:"Luke 22:34",n:"same denial foretold"},{r:"John 13:38",n:"same denial foretold"}],
"LUK|22|34":[{r:"Matthew 26:34",n:"same denial foretold"},{r:"Mark 14:30",n:"same denial foretold"},{r:"John 13:38",n:"same denial foretold"}],
"JHN|13|38":[{r:"Matthew 26:34",n:"same denial foretold"},{r:"Mark 14:30",n:"same denial foretold"},{r:"Luke 22:34",n:"same denial foretold"}],
/* Gethsemane */
"MAT|26|36":[{r:"Mark 14:32",n:"same garden prayer"},{r:"Luke 22:39",n:"same garden prayer"}],
"MRK|14|32":[{r:"Matthew 26:36",n:"same garden prayer"},{r:"Luke 22:39",n:"same garden prayer"}],
"LUK|22|39":[{r:"Matthew 26:36",n:"same garden prayer"},{r:"Mark 14:32",n:"same garden prayer"}],
/* Arrest with a kiss */
"MAT|26|47":[{r:"Mark 14:43",n:"same arrest"},{r:"Luke 22:47",n:"same arrest"},{r:"John 18:12",n:"same arrest, John cohort"}],
"MRK|14|43":[{r:"Matthew 26:47",n:"same arrest"},{r:"Luke 22:47",n:"same arrest"},{r:"John 18:12",n:"same arrest"}],
"LUK|22|47":[{r:"Matthew 26:47",n:"same arrest"},{r:"Mark 14:43",n:"same arrest"},{r:"John 18:12",n:"same arrest"}],
"JHN|18|12":[{r:"Matthew 26:47",n:"same arrest"},{r:"Mark 14:43",n:"same arrest"},{r:"Luke 22:47",n:"same arrest"}],
/* Peter denies Jesus */
"MAT|26|69":[{r:"Mark 14:66",n:"same denial by fire"},{r:"Luke 22:56",n:"same denial"},{r:"John 18:15",n:"same denial"}],
"MRK|14|66":[{r:"Matthew 26:69",n:"same denial by fire"},{r:"Luke 22:56",n:"same denial"},{r:"John 18:15",n:"same denial"}],
"LUK|22|56":[{r:"Matthew 26:69",n:"same denial"},{r:"Mark 14:66",n:"same denial by fire"},{r:"John 18:15",n:"same denial"}],
"JHN|18|15":[{r:"Matthew 26:69",n:"same denial"},{r:"Mark 14:66",n:"same denial"},{r:"Luke 22:56",n:"same denial"}],
/* Before the council */
"MAT|26|57":[{r:"Mark 14:53",n:"same council trial"},{r:"Luke 22:54",n:"same trial in Luke order"},{r:"John 18:13",n:"John trial before Annas first"}],
"MRK|14|53":[{r:"Matthew 26:57",n:"same council trial"},{r:"Luke 22:54",n:"same trial"},{r:"John 18:13",n:"John trial before Annas"}],
"LUK|22|54":[{r:"Matthew 26:57",n:"same trial"},{r:"Mark 14:53",n:"same council trial"},{r:"John 18:13",n:"John trial before Annas"}],
"JHN|18|13":[{r:"Matthew 26:57",n:"council trial follows Annas"},{r:"Mark 14:53",n:"same council trial"},{r:"Luke 22:54",n:"same trial"}],
/* Barabbas released, Jesus condemned */
"MAT|27|15":[{r:"Mark 15:6",n:"same release custom"},{r:"Luke 23:18",n:"same release custom"},{r:"John 18:39",n:"same release custom"}],
"MRK|15|6":[{r:"Matthew 27:15",n:"same release custom"},{r:"Luke 23:18",n:"same release custom"},{r:"John 18:39",n:"same release custom"}],
"LUK|23|18":[{r:"Matthew 27:15",n:"same release custom"},{r:"Mark 15:6",n:"same release custom"},{r:"John 18:39",n:"same release custom"}],
"JHN|18|39":[{r:"Matthew 27:15",n:"same release custom"},{r:"Mark 15:6",n:"same release custom"},{r:"Luke 23:18",n:"same release custom"}],
/* Mocking at the praetorium */
"MAT|27|27":[{r:"Mark 15:16",n:"same mocking soldiers"},{r:"John 19:1",n:"John scourging and mocking"}],
"MRK|15|16":[{r:"Matthew 27:27",n:"same mocking soldiers"},{r:"John 19:1",n:"same mocking"}],
"JHN|19|1":[{r:"Matthew 27:27",n:"same mocking soldiers"},{r:"Mark 15:16",n:"same mocking soldiers"}],
/* Taunts at the cross; darkness; last words */
"MAT|27|39":[{r:"Mark 15:29",n:"same taunts at cross"},{r:"Luke 23:35",n:"same taunts at cross"}],
"MRK|15|29":[{r:"Matthew 27:39",n:"same taunts at cross"},{r:"Luke 23:35",n:"same taunts at cross"}],
"LUK|23|35":[{r:"Matthew 27:39",n:"same taunts at cross"},{r:"Mark 15:29",n:"same taunts at cross"}],
"MAT|27|45":[{r:"Mark 15:33",n:"same darkness over land"},{r:"Luke 23:44",n:"same darkness over land"}],
"MRK|15|33":[{r:"Matthew 27:45",n:"same darkness over land"},{r:"Luke 23:44",n:"same darkness over land"}],
"LUK|23|44":[{r:"Matthew 27:45",n:"same darkness over land"},{r:"Mark 15:33",n:"same darkness over land"}],
"MAT|27|46":[{r:"Mark 15:34",n:"same cry of abandonment"},{r:"Luke 23:46",n:"different last words in Luke"},{r:"John 19:30",n:"different last words in John"}],
"MRK|15|34":[{r:"Matthew 27:46",n:"same cry of abandonment"},{r:"Luke 23:46",n:"different last words in Luke"},{r:"John 19:30",n:"different last words in John"}],
"LUK|23|46":[{r:"Matthew 27:46",n:"different last words in Matthew"},{r:"Mark 15:34",n:"different last words in Mark"},{r:"John 19:30",n:"different last words in John"}],
"JHN|19|30":[{r:"Matthew 27:46",n:"different last words in Matthew"},{r:"Mark 15:34",n:"different last words in Mark"},{r:"Luke 23:46",n:"different last words in Luke"}],
/* Burial in Joseph tomb */
"MAT|27|57":[{r:"Mark 15:42",n:"same burial evening"},{r:"Luke 23:50",n:"same burial"},{r:"John 19:38",n:"same burial, Nicodemus helps"}],
"MRK|15|42":[{r:"Matthew 27:57",n:"same burial evening"},{r:"Luke 23:50",n:"same burial"},{r:"John 19:38",n:"same burial"}],
"LUK|23|50":[{r:"Matthew 27:57",n:"same burial"},{r:"Mark 15:42",n:"same burial evening"},{r:"John 19:38",n:"same burial"}],
"JHN|19|38":[{r:"Matthew 27:57",n:"same burial"},{r:"Mark 15:42",n:"same burial evening"},{r:"Luke 23:50",n:"same burial"}],
/* Women at the empty tomb; Mary meets Jesus */
"MAT|28|1":[{r:"Mark 16:1",n:"same dawn tomb visit"},{r:"Luke 24:1",n:"same dawn tomb visit"},{r:"John 20:1",n:"same dawn tomb visit"}],
"MRK|16|1":[{r:"Matthew 28:1",n:"same dawn tomb visit"},{r:"Luke 24:1",n:"same dawn tomb visit"},{r:"John 20:1",n:"same dawn tomb visit"}],
"LUK|24|1":[{r:"Matthew 28:1",n:"same dawn tomb visit"},{r:"Mark 16:1",n:"same dawn tomb visit"},{r:"John 20:1",n:"same dawn tomb visit"}],
"JHN|20|1":[{r:"Matthew 28:1",n:"same dawn tomb visit"},{r:"Mark 16:1",n:"same dawn tomb visit"},{r:"Luke 24:1",n:"same dawn tomb visit"}],
"MAT|28|9":[{r:"Mark 16:9",n:"Mary first sees Jesus risen"},{r:"John 20:14",n:"Mary mistakes gardener"}],
"MRK|16|9":[{r:"Matthew 28:9",n:"Mary first sees Jesus risen"},{r:"John 20:14",n:"same Mary meeting"}],
"JHN|20|14":[{r:"Matthew 28:9",n:"same Mary meeting"},{r:"Mark 16:9",n:"same Mary meeting"}],
/* Great Commission accounts */
"MAT|28|19":[{r:"Mark 16:15",n:"preach to all creation"},{r:"Luke 24:47",n:"repentance preached to nations"},{r:"Acts 1:8",n:"witness to end of earth"}],
"MRK|16|15":[{r:"Matthew 28:19",n:"make disciples of nations"},{r:"Luke 24:47",n:"repentance preached to nations"},{r:"Acts 1:8",n:"witness to end of earth"}],
"LUK|24|47":[{r:"Matthew 28:19",n:"make disciples of nations"},{r:"Acts 1:8",n:"witness to end of earth"},{r:"Mark 16:15",n:"preach to all creation"}],
"ACT|1|8":[{r:"Matthew 28:19",n:"make disciples of nations"},{r:"Luke 24:47",n:"repentance preached to nations"},{r:"Mark 16:15",n:"preach to all creation"}],
"JHN|20|21":[{r:"Matthew 28:19",n:"make disciples of nations"},{r:"Acts 1:8",n:"witness to end of earth"}],
/* Beelzebul accusation; sign of Jonah; true family */
"MAT|12|24":[{r:"Mark 3:22",n:"same Beelzebul charge"},{r:"Luke 11:15",n:"same Beelzebul charge"}],
"MRK|3|22":[{r:"Matthew 12:24",n:"same Beelzebul charge"},{r:"Luke 11:15",n:"same Beelzebul charge"}],
"LUK|11|15":[{r:"Matthew 12:24",n:"same Beelzebul charge"},{r:"Mark 3:22",n:"same Beelzebul charge"}],
"MAT|12|39":[{r:"Mark 8:11",n:"sign sought in Mark reply"},{r:"Luke 11:29",n:"sign of Jonah saying"}],
"MRK|8|11":[{r:"Matthew 12:39",n:"sign of Jonah reply"},{r:"Luke 11:29",n:"same sign saying"}],
"LUK|11|29":[{r:"Matthew 12:39",n:"sign of Jonah saying"},{r:"Mark 8:11",n:"sign sought in Mark"}],
"MAT|12|46":[{r:"Mark 3:31",n:"same true family scene"},{r:"Luke 8:19",n:"same true family scene"}],
"MRK|3|31":[{r:"Matthew 12:46",n:"same true family scene"},{r:"Luke 8:19",n:"same true family scene"}],
"LUK|8|19":[{r:"Matthew 12:46",n:"same true family scene"},{r:"Mark 3:31",n:"same true family scene"}],
/* Sabbath grain; withered hand; appointment of twelve */
"MAT|12|1":[{r:"Mark 2:23",n:"same Sabbath grain episode"},{r:"Luke 6:1",n:"same Sabbath grain episode"}],
"MRK|2|23":[{r:"Matthew 12:1",n:"same Sabbath grain episode"},{r:"Luke 6:1",n:"same Sabbath grain episode"}],
"LUK|6|1":[{r:"Matthew 12:1",n:"same Sabbath grain episode"},{r:"Mark 2:23",n:"same Sabbath grain episode"}],
"MAT|12|9":[{r:"Mark 3:1",n:"same withered hand healing"},{r:"Luke 6:6",n:"same withered hand healing"}],
"MRK|3|1":[{r:"Matthew 12:9",n:"same withered hand healing"},{r:"Luke 6:6",n:"same withered hand healing"}],
"LUK|6|6":[{r:"Matthew 12:9",n:"same withered hand healing"},{r:"Mark 3:1",n:"same withered hand healing"}],
"MAT|10|5":[{r:"Mark 3:14",n:"twelve appointed in Mark"},{r:"Luke 6:13",n:"twelve chosen after night prayer"}],
"MRK|3|14":[{r:"Matthew 10:5",n:"twelve sent in Matthew"},{r:"Luke 6:13",n:"twelve chosen in Luke"}],
"LUK|6|13":[{r:"Matthew 10:5",n:"twelve sent in Matthew"},{r:"Mark 3:14",n:"twelve appointed in Mark"}],
/* Blasphemy against Holy Spirit; queen of south; returning demon */
"MAT|12|31":[{r:"Mark 3:28",n:"same unforgivable sin saying"},{r:"Luke 12:10",n:"same saying in Luke"}],
"MRK|3|28":[{r:"Matthew 12:31",n:"same unforgivable sin saying"},{r:"Luke 12:10",n:"same saying in Luke"}],
"LUK|12|10":[{r:"Matthew 12:31",n:"same unforgivable sin saying"},{r:"Mark 3:28",n:"same unforgivable sin saying"}],
/* With God all things possible; take up cross; gain world */
"MAT|19|26":[{r:"Mark 10:27",n:"with men impossible saying"},{r:"Luke 18:27",n:"same impossibility reply"}],
"MRK|10|27":[{r:"Matthew 19:26",n:"with God all things possible"},{r:"Luke 18:27",n:"same impossibility reply"}],
"LUK|18|27":[{r:"Matthew 19:26",n:"with God all things possible"},{r:"Mark 10:27",n:"with men impossible saying"}],
"MAT|16|24":[{r:"Mark 8:34",n:"take up cross in Mark"},{r:"Luke 9:23",n:"take cross daily in Luke"}],
"MRK|8|34":[{r:"Matthew 16:24",n:"take up cross in Matthew"},{r:"Luke 9:23",n:"take cross daily in Luke"}],
"LUK|9|23":[{r:"Matthew 16:24",n:"take up cross in Matthew"},{r:"Mark 8:34",n:"take up cross in Mark"}],
"MAT|16|26":[{r:"Mark 8:36",n:"gain world saying in Mark"},{r:"Luke 9:25",n:"lose life saying in Luke"}],
"MRK|8|36":[{r:"Matthew 16:26",n:"gain world saying in Matthew"},{r:"Luke 9:25",n:"lose life saying in Luke"}],
"LUK|9|25":[{r:"Matthew 16:26",n:"gain world saying in Matthew"},{r:"Mark 8:36",n:"gain world saying in Mark"}],
/* New wine in new wineskins */
"MAT|9|17":[{r:"Mark 2:22",n:"same wineskins saying"},{r:"Luke 5:38",n:"same wineskins saying"}],
"MRK|2|22":[{r:"Matthew 9:17",n:"same wineskins saying"},{r:"Luke 5:38",n:"same wineskins saying"}],
"LUK|5|38":[{r:"Matthew 9:17",n:"same wineskins saying"},{r:"Mark 2:22",n:"same wineskins saying"}],
/* Woes on scribes and Pharisees */
"MAT|23|13":[{r:"Luke 11:42",n:"woe on scribes in Luke"}],
"LUK|11|42":[{r:"Matthew 23:13",n:"woe series in Matthew"}],
/* Voice crying in wilderness (Isaiah quote in four Gospels) */
"MAT|3|3":[{r:"Mark 1:3",n:"same Isaiah voice quote"},{r:"Luke 3:4",n:"same Isaiah voice quote"},{r:"John 1:23",n:"Baptist quotes it of himself"}],
"MRK|1|3":[{r:"Matthew 3:3",n:"same Isaiah voice quote"},{r:"Luke 3:4",n:"same Isaiah voice quote"},{r:"John 1:23",n:"Baptist quotes it of himself"}],
"LUK|3|4":[{r:"Matthew 3:3",n:"same Isaiah voice quote"},{r:"Mark 1:3",n:"same Isaiah voice quote"},{r:"John 1:23",n:"Baptist quotes it of himself"}],
"JHN|1|23":[{r:"Matthew 3:3",n:"same Isaiah voice quote"},{r:"Mark 1:3",n:"same Isaiah voice quote"},{r:"Luke 3:4",n:"same Isaiah voice quote"}],
/* Famous and doctrine verses, linked by theme */
"JHN|3|16":[{r:"Romans 5:8",n:"God shows love for sinners"},{r:"1 John 4:10",n:"love defined at the cross"},{r:"Titus 3:4",n:"kindness of God appeared"}],
"ROM|5|8":[{r:"John 3:16",n:"God loved the world"},{r:"Ephesians 2:4",n:"rich in mercy"}],
"ROM|3|23":[{r:"Romans 6:23",n:"wages of sin is death"},{r:"Romans 5:12",n:"death spread to all"}],
"ROM|6|23":[{r:"Romans 3:23",n:"all have sinned"}],
"ROM|5|1":[{r:"Galatians 2:16",n:"justified by faith not works"},{r:"Philippians 3:9",n:"righteousness by faith"},{r:"Titus 3:7",n:"justified by his grace"}],
"GAL|2|16":[{r:"Romans 3:28",n:"justified by faith apart works"},{r:"James 2:24",n:"faith and works tension"},{r:"Romans 5:1",n:"peace with God through faith"}],
"PHP|3|9":[{r:"Romans 5:1",n:"justified by faith"},{r:"Galatians 2:16",n:"not by works of law"}],
"ROM|3|28":[{r:"Galatians 2:16",n:"justified by faith"}],
"EPH|2|8":[{r:"Titus 3:5",n:"saved by mercy, not works"},{r:"Romans 3:28",n:"justified by faith apart works"}],
"TIT|3|5":[{r:"Ephesians 2:8",n:"by grace through faith"},{r:"John 3:5",n:"born of water and Spirit"}],
"JHN|3|5":[{r:"John 3:3",n:"born again explained"},{r:"Titus 3:5",n:"washing of rebirth"}],
"JHN|3|3":[{r:"John 3:5",n:"born again requires rebirth"},{r:"1 Peter 1:23",n:"born again of imperishable seed"}],
"ROM|8|28":[{r:"Romans 8:29",n:"called according to purpose"}],
"ROM|8|29":[{r:"Romans 8:28",n:"all things work together"},{r:"Ephesians 1:11",n:"chosen according to purpose"}],
"ROM|8|1":[{r:"Romans 8:38",n:"no condemnation, nothing separates"}],
"ROM|8|38":[{r:"Romans 8:1",n:"no condemnation in Christ"},{r:"Romans 8:39",n:"nothing separates from love"}],
"ROM|12|2":[{r:"Ephesians 4:23",n:"renewed in mind"},{r:"Colossians 3:10",n:"new self renewed"}],
"EPH|4|23":[{r:"Romans 12:2",n:"transformed by renewing mind"},{r:"Colossians 3:10",n:"new self put on"}],
"COL|3|10":[{r:"Romans 12:2",n:"transformed by renewing mind"},{r:"Ephesians 4:23",n:"new self created"}],
"PHP|4|11":[{r:"Philippians 4:13",n:"content in every circumstance"}],
"PHP|4|13":[{r:"Philippians 4:11",n:"learned contentment"},{r:"2 Corinthians 12:9",n:"my grace sufficient for weakness"}],
"2CO|12|9":[{r:"Philippians 4:13",n:"strength in weakness"},{r:"Hebrews 4:16",n:"grace to help in time need"}],
"HEB|4|16":[{r:"2 Corinthians 12:9",n:"grace sufficient in weakness"}],
"PHP|4|6":[{r:"1 Peter 5:7",n:"cast anxiety on him"}],
"1PE|5|7":[{r:"Philippians 4:6",n:"anxiety replaced by prayer"},{r:"Matthew 11:28",n:"come to me all burdened"}],
"MAT|11|28":[{r:"1 Peter 5:7",n:"cast anxiety on him"},{r:"John 6:37",n:"all come to me received"}],
"JHN|6|37":[{r:"Matthew 11:28",n:"come to me all weary"},{r:"John 6:35",n:"whoever comes never hunger"}],
"JHN|6|35":[{r:"John 6:37",n:"all Father gives come"},{r:"John 6:48",n:"I am bread of life repeated"},{r:"John 6:31",n:"crowd asks for manna sign"}],
"JHN|6|48":[{r:"John 6:35",n:"I am bread of life saying"}],
"JHN|10|10":[{r:"John 10:28",n:"never perish, kept safe"}],
"JHN|10|28":[{r:"John 10:10",n:"life more abundantly"}],
"JHN|14|6":[{r:"Acts 4:12",n:"no other name salvation"},{r:"1 Timothy 2:5",n:"one mediator God and men"}],
"ACT|4|12":[{r:"John 14:6",n:"way truth and life"}],
"1TI|2|5":[{r:"John 14:6",n:"one mediator, one way"}],
"JHN|1|1":[{r:"John 1:14",n:"Word became flesh"},{r:"Colossians 1:15",n:"image of invisible God"}],
"JHN|1|14":[{r:"John 1:1",n:"Word was God"},{r:"1 John 1:1",n:"Word of life handled"},{r:"Hebrews 1:3",n:"radiance of his glory"}],
"JHN|8|12":[{r:"John 1:9",n:"true light coming world"},{r:"John 9:5",n:"light of world while here"},{r:"Matthew 4:16",n:"great light dawned Galilee"}],
"MAT|4|16":[{r:"John 8:12",n:"light of world saying"},{r:"John 1:9",n:"true light"}],
"JHN|15|13":[{r:"Mark 10:45",n:"ransom for many service"}],
"MRK|10|45":[{r:"John 15:13",n:"greater love lay down life"},{r:"Matthew 20:28",n:"same Son of Man saying"}],
"MAT|20|28":[{r:"Mark 10:45",n:"same Son of Man saying"}],
"HEB|11|1":[{r:"Hebrews 11:6",n:"pleasing God requires faith"},{r:"Romans 8:24",n:"hope that is seen"}],
"HEB|11|6":[{r:"Hebrews 11:1",n:"assurance of things hoped"}],
"ROM|8|24":[{r:"Hebrews 11:1",n:"faith is substance hoped"}],
"JAS|2|17":[{r:"James 2:26",n:"faith without works dead"}],
"JAS|2|26":[{r:"James 2:17",n:"faith alone dead"},{r:"Galatians 2:16",n:"Paul on faith apart works"}],
"GAL|5|22":[{r:"1 Corinthians 13:4",n:"love chapter beside fruit"}],
"1CO|13|4":[{r:"Galatians 5:22",n:"fruit of Spirit list"},{r:"1 Corinthians 13:13",n:"faith hope love remain"}],
"1CO|13|13":[{r:"1 Corinthians 13:4",n:"love is patient"},{r:"Galatians 5:22",n:"fruit of Spirit"}],
"ROM|13|8":[{r:"Galatians 5:14",n:"law fulfilled in love"}],
"GAL|5|14":[{r:"Romans 13:8",n:"love fulfils the law"}],
"LUK|15|20":[{r:"Romans 5:10",n:"reconciled while enemies"},{r:"Matthew 18:14",n:"Father wills none perish"}],
"ROM|10|9":[{r:"Acts 2:38",n:"confess and be baptized"},{r:"Romans 10:8",n:"word is near you in mouth"}],
"ACT|2|38":[{r:"Romans 10:9",n:"confess Jesus is Lord"}],
"ACT|2|39":[{r:"Acts 2:17",n:"promise Joel foresaw"}],
"ROM|15|13":[{r:"1 Peter 1:3",n:"living hope given anew"}],
"1PE|1|3":[{r:"Romans 15:13",n:"God of hope fills joy"}],
"1JN|1|9":[{r:"James 5:16",n:"confess faults pray"}],
"JAS|5|16":[{r:"1 John 1:9",n:"confess sins faithful forgives"}],
"HEB|4|12":[{r:"Ephesians 6:17",n:"sword of the Spirit word"}],
"EPH|6|17":[{r:"Hebrews 4:12",n:"word sharper than sword"}],
"2TI|3|16":[{r:"2 Peter 1:21",n:"Scripture from God breathed"}],
"2PE|1|21":[{r:"2 Timothy 3:16",n:"all Scripture God-breathed"}],
"EPH|6|11":[{r:"Romans 13:12",n:"armor of light"},{r:"James 4:7",n:"resist devil stand firm"}],
"ROM|13|12":[{r:"Ephesians 6:11",n:"armor of God"}],
"JAS|4|7":[{r:"Ephesians 6:11",n:"stand against devil schemes"}],
"ROM|8|18":[{r:"2 Corinthians 4:17",n:"eternal weight of glory"}],
"2CO|4|17":[{r:"Romans 8:18",n:"glory to be revealed"}],
"2CO|5|17":[{r:"Galatians 6:15",n:"new creation counts"}],
"GAL|6|15":[{r:"2 Corinthians 5:17",n:"new creation in Christ"}],
"HEB|12|14":[{r:"Romans 12:18",n:"live peaceably with all"}],
"ROM|12|18":[{r:"Hebrews 12:14",n:"pursue peace holiness"},{r:"Matthew 5:9",n:"peacemakers blessed"}],
"MAT|5|9":[{r:"Romans 12:18",n:"live peaceably with all"},{r:"Hebrews 12:14",n:"pursue peace with everyone"}],
"MAT|5|14":[{r:"Philippians 2:15",n:"shine as lights world"}],
"PHP|2|15":[{r:"Matthew 5:14",n:"light of world city hill"}],
"JHN|13|34":[{r:"John 15:12",n:"love as I loved you"}],
"JHN|14|27":[{r:"John 16:33",n:"trouble yet peace taken"}],
"REV|21|4":[{r:"1 Corinthians 15:54",n:"death swallowed victory"}],
"1CO|15|54":[{r:"Revelation 21:4",n:"death no more tears wiped"}],
"REV|1|8":[{r:"Revelation 22:13",n:"Alpha Omega repeated"}],
"REV|22|13":[{r:"Revelation 1:8",n:"Alpha Omega beginning end"}],
"HEB|1|3":[{r:"John 1:14",n:"glory of only Son"}],
"PHP|2|6":[{r:"Colossians 2:9",n:"fulness deity bodily"}],
"COL|2|9":[{r:"Philippians 2:6",n:"form of God not grasped"}],
"ROM|1|16":[{r:"1 Corinthians 1:18",n:"power of God to saved"}],
"1CO|1|18":[{r:"Romans 1:16",n:"gospel power of God"}],
"1PE|4|8":[{r:"James 5:20",n:"love covers multitude sins"}],
"JAS|5|20":[{r:"1 Peter 4:8",n:"love covers sins"}],
"1JN|5|19":[{r:"Ephesians 6:12",n:"struggle rulers of darkness"}],
"EPH|6|12":[{r:"1 John 5:19",n:"world lies in evil one"}],
"MAT|16|18":[{r:"Ephesians 2:20",n:"built on apostles foundation"}],
"EPH|2|20":[{r:"Matthew 16:18",n:"I will build my church"}],
"MAT|28|20":[{r:"Hebrews 13:5",n:"never leave nor forsake"}],
"HEB|13|5":[{r:"Matthew 28:20",n:"I am with you always"}],
"LUK|4|18":[{r:"Acts 10:38",n:"God anointed Jesus Spirit"}],
"ACT|10|38":[{r:"Luke 4:18",n:"Spirit anointed Nazareth reading"}],
"1TH|4|16":[{r:"1 Corinthians 15:52",n:"trumpet dead raised"}],
"1CO|15|52":[{r:"1 Thessalonians 4:16",n:"trumpet of God"}],
/* NT verses behind ot-quotes entries, linked to NT parallels */
"MAT|2|6":[{r:"John 7:42",n:"Christ from Bethlehem David town"}],
"JHN|7|42":[{r:"Matthew 2:6",n:"Bethlehem ruler prophecy"}],
"MAT|21|5":[{r:"John 12:15",n:"same Zechariah donkey quote"}],
"JHN|12|15":[{r:"Matthew 21:5",n:"same Zechariah donkey quote"}],
"MAT|27|35":[{r:"John 19:24",n:"same Psalm lots quote"}],
"JHN|19|24":[{r:"Matthew 27:35",n:"same Psalm lots quote"}],
"ACT|4|11":[{r:"1 Peter 2:6",n:"cornerstone stone chain"},{r:"Matthew 21:42",n:"stone builders rejected"}],
"1PE|2|6":[{r:"Acts 4:11",n:"cornerstone stone chain"},{r:"Matthew 21:42",n:"stone builders rejected"}],
"MAT|21|42":[{r:"Acts 4:11",n:"cornerstone stone chain"},{r:"1 Peter 2:6",n:"cornerstone stone chain"}],
"ACT|2|25":[{r:"Acts 13:35",n:"same Psalm resurrection quote"}],
"ACT|13|35":[{r:"Acts 2:25",n:"same Psalm resurrection quote"}],
"ROM|1|17":[{r:"Galatians 3:11",n:"righteous live by faith"},{r:"Hebrews 10:38",n:"righteous live by faith"}],
"GAL|3|11":[{r:"Romans 1:17",n:"righteous live by faith"},{r:"Hebrews 10:38",n:"righteous live by faith"}],
"HEB|10|38":[{r:"Romans 1:17",n:"righteous live by faith"},{r:"Galatians 3:11",n:"righteous live by faith"}],
"ROM|4|3":[{r:"Galatians 3:6",n:"Abraham believed counted righteous"},{r:"James 2:23",n:"Abraham believed counted righteous"}],
"GAL|3|6":[{r:"Romans 4:3",n:"Abraham believed counted righteous"},{r:"James 2:23",n:"Abraham believed counted righteous"}],
"JAS|2|23":[{r:"Romans 4:3",n:"Abraham believed counted righteous"},{r:"Galatians 3:6",n:"Abraham believed counted righteous"}],
"ROM|15|12":[{r:"Revelation 22:16",n:"root of Jesse David offspring"}],
"REV|22|16":[{r:"Romans 15:12",n:"root of Jesse shall rise"}],
"GAL|3|13":[{r:"1 Peter 2:24",n:"bore sins on tree"},{r:"Colossians 2:14",n:"nailed record to cross"}],
"1PE|2|24":[{r:"Galatians 3:13",n:"redeemed from curse tree"},{r:"Matthew 8:17",n:"bore infirmities diseases"}],
"COL|2|14":[{r:"Galatians 3:13",n:"curse borne on tree"}],
"MAT|8|17":[{r:"1 Peter 2:24",n:"bore our sins wounds"},{r:"Mark 1:34",n:"healing summary follows quote"}],
"HEB|1|5":[{r:"Acts 13:33",n:"same Psalm Son today"}],
"ACT|13|33":[{r:"Hebrews 1:5",n:"same Psalm Son today"}],
"HEB|8|8":[{r:"Hebrews 10:16",n:"new covenant repeated Jeremiah"}],
"HEB|10|16":[{r:"Hebrews 8:8",n:"new covenant Jeremiah quote"}],
"JAS|4|6":[{r:"Luke 14:11",n:"humble exalted proud humbled"},{r:"1 Peter 5:5",n:"God opposes proud gives grace"}],
"LUK|14|11":[{r:"James 4:6",n:"God opposes proud gives grace"},{r:"1 Peter 5:5",n:"humble exalted saying"}],
"1PE|5|5":[{r:"James 4:6",n:"God opposes proud gives grace"},{r:"Luke 14:11",n:"humble exalted proud humbled"}],
"REV|1|7":[{r:"John 19:37",n:"look on pierced one Zechariah"},{r:"Matthew 24:30",n:"Son coming clouds sign"}],
"JHN|19|37":[{r:"Revelation 1:7",n:"pierced one coming clouds"},{r:"Matthew 24:30",n:"Son coming clouds sign"},{r:"John 19:36",n:"no bone broken Passover"}],
"MAT|1|23":[{r:"John 1:14",n:"God with us Word flesh"}],
"LUK|7|27":[{r:"Matthew 11:10",n:"my messenger prepare way"}],
"MAT|11|10":[{r:"Luke 7:27",n:"my messenger prepare way"}],
"JHN|12|38":[{r:"Romans 10:16",n:"who believed our report Isaiah"}],
"ROM|10|16":[{r:"John 12:38",n:"who believed our report Isaiah"}],
"ACT|2|17":[{r:"Acts 2:39",n:"promise for you children Joel"}],
"HEB|7|17":[{r:"Hebrews 5:6",n:"priest forever Melchizedek"}],
"HEB|5|6":[{r:"Hebrews 7:17",n:"priest forever Melchizedek"}]
};
function xrefsMergeExtra(list, ex) {
  var seenR = {};
  list.forEach(function (x) { seenR[typeof x === "string" ? x : x.r] = 1; });
  ex.forEach(function (x) { if (!seenR[x.r]) { seenR[x.r] = 1; list = list.concat([{ r: x.r, n: x.n }]); } });
  return list;
}
/* Renders the cross-refs for one verse as escaped chips plus tiny notes,
   or "" when the verse has none. Falls back to plain escaped text when
   NTApp.refChip is unavailable. */
NTApp.xrefsHtml = function (book, ch, v) {
  var list = (NTApp.XREFS_V2 || {})[book + "|" + ch + "|" + v] || [];
  if (typeof NTApp.parallelsExtraFor === "function") list = xrefsMergeExtra(list, NTApp.parallelsExtraFor(book, ch, v));
  if (!list || !list.length) return "";
  var parts = [];
  for (var i = 0; i < list.length; i++) {
    var x = list[i];
    var ref = typeof x === "string" ? x : x.r;
    var note = typeof x === "string" ? "" : x.n;
    var chip = NTApp.refChip ? NTApp.refChip(ref) : NTApp.esc(ref);
    parts.push(chip + (note ? " <span class='xref-n'>" + NTApp.esc(note) + "</span>" : ""));
  }
  return "<span class='xrefs'><span class='xref-k'>Cross-refs:</span> " + parts.join("; ") + "</span>";
};
