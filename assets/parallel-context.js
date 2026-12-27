"use strict";
/* US-024 remainder: more verse-level parallel passages (parallel-context.js).
   Derivation (no new translation text, no new episode claims): groups below
   re-express same-episode links already in assets/cross-refs.js (XREFS_V2,
   read-only) plus same-Old-Testament-quote groupings already in
   assets/ot-quotes.js (read-only), frozen here as static data. BSB text
   itself is never copied; views read it live via NTApp.verseText.
   Excluded: any pair whose verses both fall inside one pilot episode in
   assets/views-parallels.js (NTApp.PARALLEL_EPISODES) or one row of the
   legacy table in assets/meta.js (NTApp.PARALLELS); those ranges are the
   existing coverage, everything here is verse-level and outside them.

   Shape: NTApp.PARALLELS_EXTRA = { "MAT|8|2": [{ r: "Mark 1:40", n: "..." }] }
   (book ids as in cross-refs.js; every r is a single verse).
   Wiring (which merge applies): the current parallels renderer
   (NTApp.renderParallels) reads NTApp.PARALLEL_EPISODES, not the legacy
   NTApp.PARALLELS table, so appended rows alone would not render.
   This file therefore does both, guarded: (1) all-Gospel groups are
   appended to NTApp.PARALLELS when that array already exists (meta.js
   loaded first; deduped by whole row, verse-checked when
   NTApp.verseExists is available at load), and (2) NTApp.parallelsExtraFor
   (book, ch, v) is registered for the parent to call from the Read or
   parallels view; it returns verseExists-guarded, deduped entries
   [{ r, n, book, ch, v }] and [] when the verse has none. Parent owns
   script-tag order in index.html, the service-worker list, and call sites. */
window.NTApp = window.NTApp || {};
NTApp.PARALLELS_EXTRA = {
"1PE|2|24":[{r:"Matthew 8:17",n:"bore infirmities diseases"}],
"1PE|2|6":[{r:"Acts 4:11",n:"cornerstone stone chain"},{r:"Matthew 21:42",n:"stone builders rejected"}],
"ACT|13|33":[{r:"Hebrews 1:5",n:"same Psalm Son today"}],
"ACT|4|11":[{r:"Matthew 21:42",n:"stone builders rejected"},{r:"1 Peter 2:6",n:"cornerstone stone chain"}],
"GAL|3|11":[{r:"Romans 1:17",n:"righteous live by faith"},{r:"Hebrews 10:38",n:"righteous live by faith"}],
"GAL|3|6":[{r:"Romans 4:3",n:"Abraham believed counted righteous"},{r:"James 2:23",n:"Abraham believed counted righteous"}],
"HEB|10|38":[{r:"Romans 1:17",n:"righteous live by faith"},{r:"Galatians 3:11",n:"righteous live by faith"}],
"HEB|1|5":[{r:"Acts 13:33",n:"same Psalm Son today"}],
"JAS|2|23":[{r:"Romans 4:3",n:"Abraham believed counted righteous"},{r:"Galatians 3:6",n:"Abraham believed counted righteous"}],
"JHN|12|1":[{r:"Matthew 26:6",n:"same anointing at Bethany"},{r:"Mark 14:3",n:"same anointing"}],
"JHN|19|37":[{r:"Revelation 1:7",n:"pierced one coming clouds"}],
"JHN|1|23":[{r:"Matthew 3:3",n:"same Isaiah voice quote"},{r:"Mark 1:2",n:"same Isaiah 40:3 quote: prepare the way"},{r:"Luke 3:4",n:"same Isaiah voice quote"}],
"JHN|6|15":[{r:"Matthew 14:22",n:"same crossing, Peter walks"},{r:"Mark 6:45",n:"same night crossing"}],
"JHN|7|42":[{r:"Matthew 2:6",n:"Bethlehem ruler prophecy"}],
"LUK|18|18":[{r:"Matthew 19:16",n:"same rich ruler question"},{r:"Mark 10:17",n:"same rich ruler question"}],
"LUK|18|35":[{r:"Matthew 20:30",n:"same blind man"},{r:"Mark 10:46",n:"same blind man, named"}],
"LUK|21|1":[{r:"Mark 12:41",n:"same widow mite"}],
"LUK|3|4":[{r:"Matthew 3:3",n:"same Isaiah voice quote"},{r:"Mark 1:2",n:"same Isaiah 40:3 quote: prepare the way"},{r:"John 1:23",n:"Baptist quotes it of himself"}],
"LUK|4|38":[{r:"Matthew 8:14",n:"same healing"},{r:"Mark 1:29",n:"same healing"}],
"LUK|5|11":[{r:"Matthew 4:18",n:"same call, Matthew terser"},{r:"Mark 1:16",n:"same call by the sea"}],
"LUK|5|12":[{r:"Matthew 8:2",n:"same healing"},{r:"Mark 1:40",n:"same healing"}],
"LUK|5|18":[{r:"Matthew 9:2",n:"same paralytic"},{r:"Mark 2:3",n:"same paralytic lowered"},{r:"Mark 2:5",n:"same paralytic, lowered and forgiven"}],
"LUK|5|20":[{r:"Matthew 9:2",n:"same forgiveness saying"},{r:"Mark 2:3",n:"same paralytic, lowered and forgiven"},{r:"Mark 2:5",n:"same forgiveness saying"}],
"LUK|5|27":[{r:"Matthew 9:9",n:"same call, Matthew was Levi"},{r:"Mark 2:14",n:"same call"}],
"LUK|5|33":[{r:"Matthew 9:14",n:"same fasting question"},{r:"Mark 2:18",n:"same fasting question"}],
"LUK|7|2":[{r:"Matthew 8:5",n:"same servant healed from distance"}],
"LUK|8|22":[{r:"Matthew 8:23",n:"same storm"},{r:"Mark 4:35",n:"same storm"}],
"LUK|8|27":[{r:"Matthew 8:28",n:"same demoniac"},{r:"Mark 5:2",n:"same demoniac, fuller story"}],
"LUK|8|41":[{r:"Matthew 9:18",n:"same Jairus story"},{r:"Mark 5:22",n:"same Jairus story, longer"}],
"LUK|8|48":[{r:"Matthew 9:22",n:"same healing words"},{r:"Mark 5:34",n:"same healing words"}],
"MAT|14|22":[{r:"Mark 6:45",n:"same night crossing"},{r:"John 6:15",n:"same crossing, no Peter scene"}],
"MAT|19|16":[{r:"Mark 10:17",n:"same rich ruler question"},{r:"Luke 18:18",n:"same rich ruler question"}],
"MAT|20|30":[{r:"Mark 10:46",n:"same blind man, named Bartimaeus"},{r:"Luke 18:35",n:"same blind man"}],
"MAT|21|18":[{r:"Mark 11:12",n:"same fig tree episode"}],
"MAT|21|42":[{r:"Acts 4:11",n:"cornerstone stone chain"},{r:"1 Peter 2:6",n:"cornerstone stone chain"}],
"MAT|26|6":[{r:"Mark 14:3",n:"same anointing at Bethany"},{r:"John 12:1",n:"same anointing, Mary named"}],
"MAT|2|6":[{r:"John 7:42",n:"Christ from Bethlehem David town"}],
"MAT|3|3":[{r:"Mark 1:2",n:"same Isaiah 40:3 quote: prepare the way"},{r:"Luke 3:4",n:"same Isaiah voice quote"},{r:"John 1:23",n:"Baptist quotes it of himself"}],
"MAT|4|18":[{r:"Mark 1:16",n:"same call by the sea"},{r:"Luke 5:11",n:"Luke call after miraculous catch"}],
"MAT|8|14":[{r:"Mark 1:29",n:"same healing at Peter house"},{r:"Luke 4:38",n:"same healing"}],
"MAT|8|17":[{r:"1 Peter 2:24",n:"bore our sins wounds"}],
"MAT|8|2":[{r:"Mark 1:40",n:"same healing"},{r:"Luke 5:12",n:"same healing, Luke sets stops"}],
"MAT|8|23":[{r:"Mark 4:35",n:"same storm"},{r:"Luke 8:22",n:"same storm"}],
"MAT|8|28":[{r:"Mark 5:2",n:"same demoniac, fuller story"},{r:"Luke 8:27",n:"same demoniac"}],
"MAT|8|5":[{r:"Luke 7:2",n:"same servant healed from distance"}],
"MAT|9|14":[{r:"Mark 2:18",n:"same fasting question"},{r:"Luke 5:33",n:"same fasting question"}],
"MAT|9|18":[{r:"Mark 5:22",n:"same Jairus story, longer"},{r:"Luke 8:41",n:"same Jairus story"}],
"MAT|9|2":[{r:"Mark 2:3",n:"same paralytic lowered through roof"},{r:"Luke 5:18",n:"same paralytic lowered"},{r:"Mark 2:5",n:"your sins forgiven, same words"},{r:"Luke 5:20",n:"same forgiveness saying"}],
"MAT|9|22":[{r:"Mark 5:34",n:"daughter, your faith healed you"},{r:"Luke 8:48",n:"same healing words"}],
"MAT|9|9":[{r:"Mark 2:14",n:"same call at tax booth"},{r:"Luke 5:27",n:"same call"}],
"MRK|10|17":[{r:"Matthew 19:16",n:"same rich ruler question"},{r:"Luke 18:18",n:"same rich ruler question"}],
"MRK|10|46":[{r:"Matthew 20:30",n:"same blind man, two men"},{r:"Luke 18:35",n:"same blind man"}],
"MRK|11|12":[{r:"Matthew 21:18",n:"same fig tree episode"}],
"MRK|12|41":[{r:"Luke 21:1",n:"same widow mite"}],
"MRK|14|3":[{r:"Matthew 26:6",n:"same anointing at Bethany"},{r:"John 12:1",n:"same anointing"}],
"MRK|1|16":[{r:"Matthew 4:18",n:"same call by the sea"},{r:"Luke 5:11",n:"Luke call after catch"}],
"MRK|1|2":[{r:"Matthew 3:3",n:"same Isaiah 40:3 quote: prepare the way"},{r:"Luke 3:4",n:"same Isaiah 40:3 quote: prepare the way"},{r:"John 1:23",n:"same Isaiah 40:3 quote: prepare the way"}],
"MRK|1|29":[{r:"Matthew 8:14",n:"same healing"},{r:"Luke 4:38",n:"same healing"}],
"MRK|1|40":[{r:"Matthew 8:2",n:"same healing"},{r:"Luke 5:12",n:"same healing"}],
"MRK|2|14":[{r:"Matthew 9:9",n:"same call"},{r:"Luke 5:27",n:"same call"}],
"MRK|2|18":[{r:"Matthew 9:14",n:"same fasting question"},{r:"Luke 5:33",n:"same fasting question"}],
"MRK|2|3":[{r:"Matthew 9:2",n:"same paralytic"},{r:"Luke 5:18",n:"same paralytic lowered"},{r:"Luke 5:20",n:"same paralytic, lowered and forgiven"}],
"MRK|2|5":[{r:"Matthew 9:2",n:"your sins forgiven, same words"},{r:"Luke 5:18",n:"same paralytic, lowered and forgiven"},{r:"Luke 5:20",n:"same forgiveness saying"}],
"MRK|4|35":[{r:"Matthew 8:23",n:"same storm"},{r:"Luke 8:22",n:"same storm"}],
"MRK|5|2":[{r:"Matthew 8:28",n:"same demoniac, two men"},{r:"Luke 8:27",n:"same demoniac"}],
"MRK|5|22":[{r:"Matthew 9:18",n:"same Jairus story"},{r:"Luke 8:41",n:"same Jairus story"}],
"MRK|5|34":[{r:"Matthew 9:22",n:"same healing words"},{r:"Luke 8:48",n:"same healing words"}],
"MRK|6|45":[{r:"Matthew 14:22",n:"same crossing, Peter walks"},{r:"John 6:15",n:"same crossing"}],
"REV|1|7":[{r:"John 19:37",n:"look on pierced one Zechariah"}],
"ROM|1|17":[{r:"Galatians 3:11",n:"righteous live by faith"},{r:"Hebrews 10:38",n:"righteous live by faith"}],
"ROM|4|3":[{r:"Galatians 3:6",n:"Abraham believed counted righteous"},{r:"James 2:23",n:"Abraham believed counted righteous"}]
};
var EXTRA_ROWS = [
["Leper cleansed","Matthew 8:2","Mark 1:40","Luke 5:12","-"],
["Peter's mother-in-law healed","Matthew 8:14","Mark 1:29","Luke 4:38","-"],
["Levi called at the tax booth","Matthew 9:9","Mark 2:14","Luke 5:27","-"],
["Fasting and the bridegroom","Matthew 9:14","Mark 2:18","Luke 5:33","-"],
["Demoniac among the tombs","Matthew 8:28","Mark 5:2","Luke 8:27","-"],
["Storm stilled","Matthew 8:23","Mark 4:35","Luke 8:22","-"],
["Jairus's daughter raised","Matthew 9:18","Mark 5:22","Luke 8:41","-"],
["Bleeding woman healed","Matthew 9:22","Mark 5:34","Luke 8:48","-"],
["Walking on the water","Matthew 14:22","Mark 6:45","-","John 6:15"],
["Blind man near Jericho","Matthew 20:30","Mark 10:46","Luke 18:35","-"],
["First disciples called","Matthew 4:18","Mark 1:16","Luke 5:11","-"],
["Rich ruler","Matthew 19:16","Mark 10:17","Luke 18:18","-"],
["Anointing at Bethany","Matthew 26:6","Mark 14:3","-","John 12:1"],
["Paralytic lowered and forgiven","Matthew 9:2","Mark 2:3; Mark 2:5","Luke 5:18; Luke 5:20","-"],
["Centurion's servant healed","Matthew 8:5","-","Luke 7:2","-"],
["Widow's coins","-","Mark 12:41","Luke 21:1","-"],
["Fig tree withered","Matthew 21:18","Mark 11:12","-","-"],
["Bethlehem ruler promised","Matthew 2:6","-","-","John 7:42"],
["Voice in the wilderness","Matthew 3:3","Mark 1:2","Luke 3:4","John 1:23"]
];
function extraRowSeen(row) {
  var seen = {};
  (NTApp.PARALLELS || []).forEach(function (r) { seen[JSON.stringify(r)] = 1; });
  return !!seen[JSON.stringify(row)];
}
function extraRowOk(row) {
  if (typeof NTApp.verseExists !== "function" || typeof NTApp.parseRef !== "function") return true;
  for (var i = 1; i < row.length; i++) {
    var cells = String(row[i]).split(";");
    for (var j = 0; j < cells.length; j++) {
      var cell = cells[j].replace(/^\s+|\s+$/g, "");
      if (!cell || cell === "-") continue;
      var p = NTApp.parseRef(cell);
      if (!p || !NTApp.verseExists(p.book, p.ch, p.v)) return false;
    }
  }
  return true;
}
function extraAppendRows() {
  if (!Array.isArray(NTApp.PARALLELS)) return 0;
  var n = 0;
  EXTRA_ROWS.forEach(function (row) {
    if (extraRowSeen(row) || !extraRowOk(row)) return;
    NTApp.PARALLELS.push(row);
    n++;
  });
  return n;
}
extraAppendRows();
function extraForList(book, ch, v) {
  var list = (NTApp.PARALLELS_EXTRA || {})[book + "|" + ch + "|" + v];
  if (!list || !list.length) return [];
  return list;
}
function extraEntryTarget(entry, canParse) {
  return canParse ? NTApp.parseRef(entry.r) : null;
}
function extraEntrySkip(book, ch, v, t, canParse, canCheck) {
  if (canParse && !t) return true;
  if (canCheck && t && (!NTApp.verseExists(book, ch, v) || !NTApp.verseExists(t.book, t.ch, t.v))) return true;
  return false;
}
function extraDedupeKey(t, entry) {
  return t ? t.book + "|" + t.ch + "|" + t.v : entry.r;
}
function extraEntryOut(entry, t) {
  return { r: entry.r, n: entry.n || "", book: t ? t.book : null, ch: t ? t.ch : null, v: t ? t.v : null };
}
function extraAppendEntry(out, seen, book, ch, v, entry, canParse, canCheck) {
  var t = extraEntryTarget(entry, canParse);
  if (extraEntrySkip(book, ch, v, t, canParse, canCheck)) return;
  var dk = extraDedupeKey(t, entry);
  if (seen[dk]) return;
  seen[dk] = 1;
  out.push(extraEntryOut(entry, t));
}
NTApp.parallelsExtraFor = function (book, ch, v) {
  var list = extraForList(book, ch, v);
  if (!list.length) return [];
  var canParse = typeof NTApp.parseRef === "function";
  var canCheck = typeof NTApp.verseExists === "function";
  var out = [], seen = {};
  for (var i = 0; i < list.length; i++) {
    extraAppendEntry(out, seen, book, ch, v, list[i], canParse, canCheck);
  }
  return out;
};
