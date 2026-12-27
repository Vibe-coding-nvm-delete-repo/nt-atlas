"use strict";
/* Liturgical-year lectionary (US-103): a single-year 52-Sunday cycle
   following the Revised Common Lectionary pattern (Advent, Christmas,
   Epiphany, Lent, Easter, Ordinary Time), plus a simple authored
   weekday daily-office cycle. This is ONE year cycle, not the full
   official three-year RCL, and ordinary-time length is fixed at
   33 Sundays so the cycle is deterministic (see below).
   Licence-safe choices, stated plainly:
   - New Testament gospel/epistle (and daily-office) readings are
     {book,ch,start,end} ranges inside a single chapter, each endpoint
     verseExists-valid in the bundled BSB text; valid refs render as
     buttons that open the chapter, invalid refs fall back to text.
   - Old Testament and psalm readings are REFERENCE STRINGS ONLY
     (e.g. "Isaiah 2:1-5"). No OT or psalm text is bundled or quoted,
     and there are no external links (offline rule). Where the
     bundled OT-quotes index (NTApp.OT_QUOTES) records an NT passage
     quoting a verse inside the reading's range, the reference is
     followed by chips opening those NT passages in this reader
     (same data-lectionary-open wiring as gospel/epistle); every
     other OT/psalm reference stays plain text labelled
     "(see your Bible)", because this reader contains only the
     New Testament. NTApp.lectionaryOtTargets(ref) returns every
     distinct valid {book,ch,start,end} NT target in index order;
     NTApp.lectionaryOtTarget(ref) returns the first, or null.
   - Cycle: shipped entries carry NO Year A/B/C cycle fields
     (NTApp.LECTIONARY_CYCLES is ["single"] only), so this file
     offers no three-year cycle selector rather than inventing
     RCL readings for years it does not ship.
   - Collects are SHORT ORIGINAL prayers written for this file in
     collect style and labelled "Collect (original)". No Revised
     Common Lectionary collect text is reproduced anywhere here.
   "This week" is deterministic, no server and no stored state: the
   week index is whole weeks since the epoch (2026-01-04, a Sunday)
   modulo the cycle length (52), computed in UTC calendar days so
   the same local date always gives the same Sunday. The panel is
   hooked into the Plans view by views-plans.js (minimal hook:
   lectionaryHtml + wireLectionary, each guarded so the view works
   if this file is absent).
   API: NTApp.LECTIONARY (52 entries {week,season,name,gospel,
        epistle,ot,psalm,collect,theme}), NTApp.LECTIONARY_EPOCH,
        NTApp.LECTIONARY_SEASONS,
        NTApp.lectionaryIndex(date?) -> 0..51,
        NTApp.lectionaryForDate(date?) -> the week's entry,
        NTApp.DAILY_OFFICE (7 entries {day,morning,evening}),
        NTApp.dailyOfficeForDate(date?) -> today's office entry,
        NTApp.lectionaryHtml(), NTApp.wireLectionary(el).
   date handling (single resolveDate helper): a valid "YYYY-MM-DD"
   string gives that calendar date and a valid Date gives itself;
   anything else (omitted, a non-"YYYY-MM-DD" or calendrically
   invalid string, an invalid Date, or any other type) falls back
   to today. */
window.NTApp = window.NTApp || {};
NTApp.LECTIONARY_EPOCH = "2026-01-04";
NTApp.LECTIONARY_SEASONS = ["Advent", "Christmas", "Epiphany", "Lent", "Easter", "Ordinary Time"];
NTApp.LECTIONARY_CYCLES = ["single"];
NTApp.LECTIONARY = [
  { week: 1, season: "Advent", name: "Advent 1", gospel: { book: "MAT", ch: 1, start: 18, end: 25 }, epistle: { book: "ROM", ch: 13, start: 11, end: 14 }, ot: "Isaiah 2:1-5", psalm: "Psalm 122", collect: "God of the bright dawn, wake us from sleepy habits to watch, pray, and make ready a clean road for your coming. Amen.", theme: "Hope: awake, salvation is near" },
  { week: 2, season: "Advent", name: "Advent 2", gospel: { book: "LUK", ch: 1, start: 68, end: 79 }, epistle: { book: "PHP", ch: 4, start: 4, end: 9 }, ot: "Isaiah 11:1-10", psalm: "Psalm 72:7-19", collect: "Lord of peace, teach our anxious hearts your calm, and turn our worries into grateful prayer. Amen.", theme: "Peace: rejoice, do not be anxious" },
  { week: 3, season: "Advent", name: "Advent 3", gospel: { book: "JHN", ch: 1, start: 19, end: 28 }, epistle: { book: "1TH", ch: 5, start: 16, end: 24 }, ot: "Isaiah 40:1-11", psalm: "Psalm 146:4-9", collect: "Merciful God, give us joy that does not depend on circumstances, and keep our whole lives steady in your care. Amen.", theme: "Joy: a voice in the wilderness" },
  { week: 4, season: "Christmas", name: "Christmas Day", gospel: { book: "LUK", ch: 2, start: 8, end: 20 }, epistle: { book: "GAL", ch: 4, start: 4, end: 7 }, ot: "Isaiah 9:2-7", psalm: "Psalm 96", collect: "Father of lights, you sent your Son in the quiet of night; let his birth kindle wonder and kindness in us today. Amen.", theme: "Love: God sent his Son" },
  { week: 5, season: "Epiphany", name: "Epiphany", gospel: { book: "MAT", ch: 2, start: 1, end: 12 }, epistle: { book: "EPH", ch: 3, start: 1, end: 12 }, ot: "Isaiah 60:1-6", psalm: "Psalm 72:10-15", collect: "God who guides by light, lead seekers far from you as surely as you led travellers by a star. Amen.", theme: "Epiphany: light for the nations" },
  { week: 6, season: "Epiphany", name: "Baptism of the Lord", gospel: { book: "MRK", ch: 1, start: 4, end: 11 }, epistle: { book: "ROM", ch: 12, start: 1, end: 8 }, ot: "Isaiah 42:1-9", psalm: "Psalm 29", collect: "Lord Jesus, baptised in the Jordan waters, renew our minds and join our gifts into one serving body. Amen.", theme: "Baptism: renewed minds, one body" },
  { week: 7, season: "Epiphany", name: "Epiphany 3", gospel: { book: "MAT", ch: 5, start: 13, end: 20 }, epistle: { book: "1CO", ch: 2, start: 1, end: 12 }, ot: "Micah 6:6-8", psalm: "Psalm 15", collect: "Teaching Lord, make our lives salty with honesty and bright with good works that point beyond us. Amen.", theme: "Salt and light" },
  { week: 8, season: "Epiphany", name: "Epiphany 4", gospel: { book: "LUK", ch: 6, start: 17, end: 26 }, epistle: { book: "1CO", ch: 1, start: 18, end: 31 }, ot: "Jeremiah 17:5-10", psalm: "Psalm 1", collect: "God of the poor in spirit, bless those the world overlooks, and plant us like trees by running water. Amen.", theme: "Blessing in hardship" },
  { week: 9, season: "Epiphany", name: "Transfiguration Sunday", gospel: { book: "MRK", ch: 9, start: 2, end: 9 }, epistle: { book: "2CO", ch: 4, start: 3, end: 6 }, ot: "Exodus 34:29-35", psalm: "Psalm 99", collect: "Radiant Christ, your glory on the mountain strengthens us for the valley road ahead. Amen.", theme: "Transfiguration: glory revealed" },
  { week: 10, season: "Lent", name: "Lent 1", gospel: { book: "MAT", ch: 4, start: 1, end: 11 }, epistle: { book: "ROM", ch: 5, start: 12, end: 19 }, ot: "Genesis 3:1-7", psalm: "Psalm 32", collect: "Faithful God, as Jesus faced temptation in the desert, teach us to answer lies with truth. Amen.", theme: "Temptation in the wilderness, grace abounding" },
  { week: 11, season: "Lent", name: "Lent 2", gospel: { book: "JHN", ch: 4, start: 43, end: 50 }, epistle: { book: "ROM", ch: 4, start: 13, end: 25 }, ot: "Genesis 12:1-4", psalm: "Psalm 121", collect: "God who called Abram to go out, give us courage to trust your word before we see the outcome. Amen.", theme: "Faith: the official believed the word" },
  { week: 12, season: "Lent", name: "Palm Sunday", gospel: { book: "MAT", ch: 21, start: 1, end: 11 }, epistle: { book: "PHP", ch: 2, start: 5, end: 11 }, ot: "Isaiah 50:4-9", psalm: "Psalm 118:19-29", collect: "Humble King, ride into our pride and our plans, and turn our cheers into true obedience. Amen.", theme: "Hosanna: humility and praise" },
  { week: 13, season: "Easter", name: "Easter Sunday", gospel: { book: "JHN", ch: 20, start: 1, end: 18 }, epistle: { book: "COL", ch: 3, start: 1, end: 4 }, ot: "Jeremiah 31:1-6", psalm: "Psalm 118:14-24", collect: "Risen Lord, the stone is rolled away; raise our hopes, mend our grief, and send us out rejoicing. Amen.", theme: "Resurrection morning: Christ is risen" },
  { week: 14, season: "Easter", name: "Easter 2", gospel: { book: "JHN", ch: 20, start: 19, end: 31 }, epistle: { book: "1PE", ch: 1, start: 3, end: 9 }, ot: "Ezekiel 37:1-14", psalm: "Psalm 16", collect: "Breath-giving God, breathe life into dry places and fearful rooms, as you came to your locked-in friends. Amen.", theme: "Peace to a frightened room" },
  { week: 15, season: "Easter", name: "Easter 3", gospel: { book: "JHN", ch: 10, start: 1, end: 10 }, epistle: { book: "1PE", ch: 2, start: 19, end: 25 }, ot: "Ezekiel 34:11-24", psalm: "Psalm 23", collect: "Good Shepherd, we know your voice; keep us from every stranger voice that leads us astray. Amen.", theme: "The Shepherd knows his sheep" },
  { week: 16, season: "Easter", name: "Easter 4", gospel: { book: "JHN", ch: 14, start: 1, end: 14 }, epistle: { book: "1PE", ch: 2, start: 2, end: 10 }, ot: "Isaiah 43:16-21", psalm: "Psalm 31:1-5", collect: "Lord of the house with many rooms, calm our troubled hearts and show us the way to the Father. Amen.", theme: "Do not let your hearts be troubled" },
  { week: 17, season: "Easter", name: "Easter 5", gospel: { book: "JHN", ch: 14, start: 15, end: 21 }, epistle: { book: "1PE", ch: 3, start: 15, end: 22 }, ot: "Isaiah 44:1-8", psalm: "Psalm 66:7-18", collect: "Pour out your Spirit on dry ground, Lord, and answer us when we call in trouble. Amen.", theme: "The Advocate will come" },
  { week: 18, season: "Easter", name: "Easter 6", gospel: { book: "JHN", ch: 15, start: 18, end: 27 }, epistle: { book: "1PE", ch: 4, start: 12, end: 19 }, ot: "Isaiah 41:8-13", psalm: "Psalm 148", collect: "Strong God, hold us up when the world pushes back, and let your Spirit testify bravely through us. Amen.", theme: "Witness under pressure" },
  { week: 19, season: "Easter", name: "Pentecost", gospel: { book: "JHN", ch: 7, start: 37, end: 39 }, epistle: { book: "1CO", ch: 12, start: 3, end: 13 }, ot: "Joel 2:28-32", psalm: "Psalm 104:26-36", collect: "Spirit of God, fall afresh on your people: give speech, courage, and gifts for the common good. Amen.", theme: "Rivers of living water" },
  { week: 20, season: "Ordinary Time", name: "Ordinary 1", gospel: { book: "MAT", ch: 4, start: 12, end: 23 }, epistle: { book: "ROM", ch: 10, start: 8, end: 15 }, ot: "Isaiah 49:1-7", psalm: "Psalm 40:1-11", collect: "Calling Lord, as fishermen left their nets, help us leave whatever keeps us from following you. Amen.", theme: "Called from the nets" },
  { week: 21, season: "Ordinary Time", name: "Ordinary 2", gospel: { book: "MAT", ch: 10, start: 24, end: 39 }, epistle: { book: "ROM", ch: 6, start: 1, end: 11 }, ot: "Jeremiah 20:7-13", psalm: "Psalm 69:7-10", collect: "Steadfast God, keep us truthful when faithfulness costs us comfort or approval. Amen.", theme: "Truthful witnesses" },
  { week: 22, season: "Ordinary Time", name: "Ordinary 3", gospel: { book: "MAT", ch: 13, start: 1, end: 9 }, epistle: { book: "ROM", ch: 8, start: 12, end: 17 }, ot: "Isaiah 55:10-13", psalm: "Psalm 65:9-13", collect: "Sower of the word, open good soil in us so seed sown in weakness grows into fruit. Amen.", theme: "Seed on varied soil" },
  { week: 23, season: "Ordinary Time", name: "Ordinary 4", gospel: { book: "MAT", ch: 13, start: 24, end: 30 }, epistle: { book: "ROM", ch: 8, start: 26, end: 39 }, ot: "Isaiah 44:6-8", psalm: "Psalm 86:11-17", collect: "Patient Judge, teach us to live well now in a mixed field, trusting your final harvest. Amen.", theme: "Wheat and weeds" },
  { week: 24, season: "Ordinary Time", name: "Ordinary 5", gospel: { book: "MAT", ch: 13, start: 31, end: 35 }, epistle: { book: "ROM", ch: 8, start: 18, end: 25 }, ot: "Genesis 28:10-19", psalm: "Psalm 121:1-8", collect: "God of the ladder dream, meet us on ordinary ground and turn restless sleep into trust. Amen.", theme: "Small beginnings, sure hope" },
  { week: 25, season: "Ordinary Time", name: "Ordinary 6", gospel: { book: "MAT", ch: 14, start: 22, end: 33 }, epistle: { book: "ROM", ch: 9, start: 1, end: 5 }, ot: "Genesis 29:15-20", psalm: "Psalm 105:1-6", collect: "Lord who walks on rough water, steady our steps when we sink, and pull us back to faith. Amen.", theme: "Walking on the sea" },
  { week: 26, season: "Ordinary Time", name: "Ordinary 7", gospel: { book: "MAT", ch: 16, start: 13, end: 20 }, epistle: { book: "ROM", ch: 12, start: 9, end: 21 }, ot: "Leviticus 19:15-18", psalm: "Psalm 103:1-8", collect: "Christ our rock, build your church on honest confession and love that refuses to fake kindness. Amen.", theme: "Who do you say that I am?" },
  { week: 27, season: "Ordinary Time", name: "Ordinary 8", gospel: { book: "MAT", ch: 16, start: 21, end: 28 }, epistle: { book: "ROM", ch: 11, start: 33, end: 36 }, ot: "Deuteronomy 4:32-35", psalm: "Psalm 84", collect: "Unsearchable God, where our reasoning stops, teach us to take up the cross and follow. Amen.", theme: "Take up the cross" },
  { week: 28, season: "Ordinary Time", name: "Ordinary 9", gospel: { book: "MAT", ch: 18, start: 15, end: 20 }, epistle: { book: "ROM", ch: 13, start: 8, end: 14 }, ot: "Ezekiel 33:7-11", psalm: "Psalm 119:33-40", collect: "Watchful Shepherd, help us go gently to a brother or sister, and meet us where we gather. Amen.", theme: "Going to a brother or sister" },
  { week: 29, season: "Ordinary Time", name: "Ordinary 10", gospel: { book: "MAT", ch: 18, start: 21, end: 35 }, epistle: { book: "ROM", ch: 14, start: 7, end: 12 }, ot: "Ezekiel 18:21-23", psalm: "Psalm 130", collect: "Merciful Father, forgive us as we must forgive, and free us from keeping score. Amen.", theme: "Forgiving without measure" },
  { week: 30, season: "Ordinary Time", name: "Ordinary 11", gospel: { book: "MAT", ch: 22, start: 15, end: 22 }, epistle: { book: "ROM", ch: 9, start: 6, end: 13 }, ot: "Genesis 45:1-15", psalm: "Psalm 133", collect: "Lord over coins and conscience, show us what is yours, what is owed, and what is freely given. Amen.", theme: "Render to Caesar, and to God" },
  { week: 31, season: "Ordinary Time", name: "Ordinary 12", gospel: { book: "MAT", ch: 22, start: 34, end: 46 }, epistle: { book: "ROM", ch: 9, start: 14, end: 23 }, ot: "Isaiah 45:1-7", psalm: "Psalm 96:1-9", collect: "God of mercy and justice, teach us the great commandments with our whole heart and strength. Amen.", theme: "The greatest commandment" },
  { week: 32, season: "Ordinary Time", name: "Ordinary 13", gospel: { book: "MAT", ch: 23, start: 1, end: 12 }, epistle: { book: "1TH", ch: 2, start: 13, end: 20 }, ot: "Exodus 3:7-12", psalm: "Psalm 26:1-6", collect: "Servant Teacher, keep us lowly and useful, practising what we commend to others. Amen.", theme: "The greatest is a servant" },
  { week: 33, season: "Ordinary Time", name: "Ordinary 14", gospel: { book: "MAT", ch: 25, start: 1, end: 13 }, epistle: { book: "1TH", ch: 4, start: 13, end: 18 }, ot: "Amos 8:4-7", psalm: "Psalm 146", collect: "Wise God, fill our lamps with oil today so waiting becomes readiness, not regret. Amen.", theme: "Wise and foolish bridesmaids" },
  { week: 34, season: "Ordinary Time", name: "Ordinary 15", gospel: { book: "MAT", ch: 25, start: 14, end: 30 }, epistle: { book: "1TH", ch: 5, start: 1, end: 11 }, ot: "Zephaniah 1:7-16", psalm: "Psalm 138", collect: "Trustworthy Master, help us trade our few talents bravely instead of burying them in fear. Amen.", theme: "Talents put to work" },
  { week: 35, season: "Ordinary Time", name: "Ordinary 16", gospel: { book: "LUK", ch: 12, start: 35, end: 48 }, epistle: { book: "2PE", ch: 3, start: 8, end: 15 }, ot: "Isaiah 40:28-31", psalm: "Psalm 148:7-14", collect: "Lord who may come at an unlooked hour, gird us for service and keep us awake and kind. Amen.", theme: "Watchful servants" },
  { week: 36, season: "Ordinary Time", name: "Ordinary 17", gospel: { book: "MAT", ch: 7, start: 21, end: 29 }, epistle: { book: "GAL", ch: 5, start: 16, end: 25 }, ot: "Genesis 41:25-32", psalm: "Psalm 33:12-22", collect: "Builder on rock, ground our hearing in doing, and grow in us the fruit of your Spirit. Amen.", theme: "Hearing and doing" },
  { week: 37, season: "Ordinary Time", name: "Ordinary 18", gospel: { book: "MAT", ch: 9, start: 9, end: 13 }, epistle: { book: "COL", ch: 1, start: 15, end: 20 }, ot: "Hosea 5:15-6:6", psalm: "Psalm 50:7-15", collect: "Mercy-loving Lord, call us from tax booths and sickbeds alike; we would follow and feast with you. Amen.", theme: "I desire mercy, not sacrifice" },
  { week: 38, season: "Ordinary Time", name: "Ordinary 19", gospel: { book: "MAT", ch: 11, start: 28, end: 30 }, epistle: { book: "2CO", ch: 6, start: 1, end: 10 }, ot: "Isaiah 55:6-9", psalm: "Psalm 85:8-13", collect: "Gentle Teacher, lift our heavy loads with your easy yoke, and let rest make us ready. Amen.", theme: "Rest for the weary" },
  { week: 39, season: "Ordinary Time", name: "Ordinary 20", gospel: { book: "MAT", ch: 20, start: 1, end: 16 }, epistle: { book: "PHP", ch: 1, start: 19, end: 26 }, ot: "Jonah 3:1-10", psalm: "Psalm 145:1-8", collect: "Generous Landowner, cure our grumbling comparisons and teach us to rejoice in your fairness. Amen.", theme: "Workers hired at every hour" },
  { week: 40, season: "Ordinary Time", name: "Ordinary 21", gospel: { book: "MAT", ch: 20, start: 17, end: 28 }, epistle: { book: "PHP", ch: 1, start: 27, end: 30 }, ot: "Exodus 16:2-15", psalm: "Psalm 78:1-7", collect: "Servant Son of Man, reshape our dreams of greatness into a towel, a basin, and a ransom heart. Amen.", theme: "Greatness as service" },
  { week: 41, season: "Ordinary Time", name: "Ordinary 22", gospel: { book: "MAT", ch: 21, start: 23, end: 32 }, epistle: { book: "PHP", ch: 2, start: 1, end: 13 }, ot: "Ezekiel 18:25-28", psalm: "Psalm 25:1-9", collect: "God who would rather convert than punish, give second chances a hearing in our own hearts. Amen.", theme: "The tax collectors go in first" },
  { week: 42, season: "Ordinary Time", name: "Ordinary 23", gospel: { book: "MAT", ch: 21, start: 33, end: 46 }, epistle: { book: "PHP", ch: 3, start: 4, end: 14 }, ot: "Isaiah 5:1-7", psalm: "Psalm 80:7-15", collect: "Keeper of the vineyard, prune our fruitfulness and entrust your work to faithful hands. Amen.", theme: "The vineyard and the tenants" },
  { week: 43, season: "Ordinary Time", name: "Ordinary 24", gospel: { book: "MAT", ch: 22, start: 1, end: 14 }, epistle: { book: "PHP", ch: 3, start: 17, end: 21 }, ot: "Exodus 20:1-17", psalm: "Psalm 19:7-14", collect: "King who spreads a wedding table, dress us in humility for the feast you freely give. Amen.", theme: "The wedding banquet" },
  { week: 44, season: "Ordinary Time", name: "Ordinary 25", gospel: { book: "MRK", ch: 12, start: 28, end: 34 }, epistle: { book: "1TH", ch: 1, start: 1, end: 10 }, ot: "Micah 7:18-20", psalm: "Psalm 104:1-9", collect: "God who delights to pardon, bind love of you and neighbour into one undivided life in us. Amen.", theme: "Love God, love neighbour" },
  { week: 45, season: "Ordinary Time", name: "Ordinary 26", gospel: { book: "MRK", ch: 12, start: 38, end: 44 }, epistle: { book: "1TH", ch: 2, start: 1, end: 8 }, ot: "Ruth 1:15-18", psalm: "Psalm 127", collect: "Lord who notices widows, teach us to give from need, love from loyalty, and live from trust. Amen.", theme: "The widow gives all" },
  { week: 46, season: "Ordinary Time", name: "Ordinary 27", gospel: { book: "MAT", ch: 25, start: 31, end: 46 }, epistle: { book: "2TH", ch: 1, start: 5, end: 10 }, ot: "Amos 5:18-24", psalm: "Psalm 70", collect: "Judge among the nations, let justice roll like waters through our budgets, tables, and doors. Amen.", theme: "The sheep and the goats" },
  { week: 47, season: "Ordinary Time", name: "Ordinary 28", gospel: { book: "MAT", ch: 24, start: 36, end: 44 }, epistle: { book: "1PE", ch: 5, start: 1, end: 11 }, ot: "Daniel 12:1-3", psalm: "Psalm 16:5-11", collect: "Everlasting God, since we do not know the day, keep us sober, prayerful, and useful now. Amen.", theme: "Keep awake" },
  { week: 48, season: "Ordinary Time", name: "Ordinary 29", gospel: { book: "MRK", ch: 13, start: 24, end: 37 }, epistle: { book: "1CO", ch: 1, start: 3, end: 9 }, ot: "Isaiah 64:1-9", psalm: "Psalm 80:1-7", collect: "Lord of sudden comings, fortify us in grace so watching does not curdle into worry. Amen.", theme: "Watch, for you do not know" },
  { week: 49, season: "Ordinary Time", name: "Ordinary 30", gospel: { book: "JHN", ch: 1, start: 6, end: 14 }, epistle: { book: "1PE", ch: 1, start: 10, end: 16 }, ot: "Malachi 3:1-4", psalm: "Psalm 84:1-6", collect: "God who sends messengers ahead, prepare straight paths in us for the Light already coming. Amen.", theme: "The true light comes" },
  { week: 50, season: "Ordinary Time", name: "Ordinary 31", gospel: { book: "MAT", ch: 11, start: 2, end: 11 }, epistle: { book: "JAS", ch: 5, start: 7, end: 10 }, ot: "Isaiah 35:1-10", psalm: "Psalm 146:4-9", collect: "Patient Farmer, teach long patience with people and seasons we cannot hurry. Amen.", theme: "Patience like the farmer" },
  { week: 51, season: "Ordinary Time", name: "Ordinary 32", gospel: { book: "LUK", ch: 3, start: 1, end: 6 }, epistle: { book: "JAS", ch: 5, start: 13, end: 20 }, ot: "Zephaniah 3:17-20", psalm: "Psalm 85:8-13", collect: "Singing God, quiet our fears with your love and make straight every crooked road in us. Amen.", theme: "Prepare the way" },
  { week: 52, season: "Ordinary Time", name: "Ordinary 33", gospel: { book: "LUK", ch: 2, start: 25, end: 38 }, epistle: { book: "TIT", ch: 3, start: 4, end: 7 }, ot: "Jeremiah 23:5-6", psalm: "Psalm 72:1-7", collect: "Hope of Simeon and Anna, open our eyes to your salvation arriving in small, faithful arms. Amen.", theme: "Salvation in small arms" },
];
NTApp.DAILY_OFFICE = [
  { day: "Monday", morning: { book: "MRK", ch: 1, start: 14, end: 20 }, evening: { book: "ACT", ch: 2, start: 42, end: 47 } },
  { day: "Tuesday", morning: { book: "LUK", ch: 4, start: 16, end: 21 }, evening: { book: "ROM", ch: 8, start: 28, end: 30 } },
  { day: "Wednesday", morning: { book: "MAT", ch: 4, start: 18, end: 25 }, evening: { book: "JHN", ch: 15, start: 1, end: 8 } },
  { day: "Thursday", morning: { book: "LUK", ch: 5, start: 1, end: 11 }, evening: { book: "PHP", ch: 2, start: 12, end: 18 } },
  { day: "Friday", morning: { book: "MRK", ch: 2, start: 13, end: 17 }, evening: { book: "GAL", ch: 5, start: 22, end: 25 } },
  { day: "Saturday", morning: { book: "JHN", ch: 17, start: 1, end: 11 }, evening: { book: "1JN", ch: 4, start: 7, end: 12 } },
  { day: "Sunday", morning: { book: "JHN", ch: 20, start: 24, end: 29 }, evening: { book: "REV", ch: 21, start: 1, end: 7 } }
];
function resolveDate(input) {
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    var sp = input.split("-"), y = +sp[0], m = +sp[1], d = +sp[2];
    var probe = new Date(Date.UTC(y, m - 1, d));
    if (probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d) {
      var local = new Date(0);
      local.setFullYear(y, m - 1, d);
      local.setHours(0, 0, 0, 0);
      return local;
    }
  } else if (Object.prototype.toString.call(input) === "[object Date]" && !isNaN(input.getTime())) {
    return input;
  }
  return new Date();
}
function lecParts(input) {
  var dt = resolveDate(input);
  return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate() };
}
NTApp.lectionaryIndex = function (date) {
  var p = lecParts(date), e = lecParts(NTApp.LECTIONARY_EPOCH), n = NTApp.LECTIONARY.length || 1;
  var days = Math.round((Date.UTC(p.y, p.m - 1, p.d) - Date.UTC(e.y, e.m - 1, e.d)) / 86400000);
  var weeks = Math.floor(days / 7);
  return ((weeks % n) + n) % n;
};
NTApp.lectionaryForDate = function (date) {
  return NTApp.LECTIONARY[NTApp.lectionaryIndex(date)] || NTApp.LECTIONARY[0];
};
NTApp.dailyOfficeForDate = function (date) {
  var p = lecParts(date);
  var dow = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay();
  return NTApp.DAILY_OFFICE[((dow + 6) % 7)] || NTApp.DAILY_OFFICE[0];
};
function lecValid(r) {
  if (!r || !NTApp.bookById || !NTApp.bookById(r.book)) return false;
  if (r.ch < 1 || r.start < 1 || r.end < r.start) return false;
  if (NTApp.chapterCount && r.ch > NTApp.chapterCount(r.book)) return false;
  if (NTApp.verseExists) return !!NTApp.verseExists(r.book, r.ch, r.start) && !!NTApp.verseExists(r.book, r.ch, r.end);
  return true;
}
function lecLabel(r) {
  var name = NTApp.bookById && NTApp.bookById(r.book) ? NTApp.bookById(r.book).name : r.book;
  return name + " " + r.ch + ":" + r.start + (r.end > r.start ? "-" + r.end : "");
}
function lecChip(r) {
  var label = NTApp.esc(lecLabel(r));
  return lecValid(r) ? "<button type='button' class='chip' data-lectionary-open='" + r.book + "|" + r.ch + "|" + r.start + "'>" + label + "</button>" : label;
}
function lecRefRange(m, ch) {
  var hasV = m[2] !== undefined;
  var vs = hasV ? +m[2] : 1;
  if (m[4] !== undefined) return { hasV: hasV, vs: vs, chEnd: +m[3], ve: +m[4] };
  if (m[3] !== undefined) return { hasV: hasV, vs: vs, chEnd: ch, ve: +m[3] };
  return { hasV: hasV, vs: vs, chEnd: ch, ve: hasV ? vs : 999 };
}
function lecParseRef(s) {
  var t = String(s || "").trim().split(/\s+/);
  var tail = t.pop() || "";
  var m = /^(\d+)(?::(\d+)(?:-(\d+)(?::(\d+))?)?)?$/.exec(tail);
  if (!m) return null;
  var ch = +m[1];
  if (!ch) return null;
  var r = lecRefRange(m, ch);
  var lo = ch * 1000 + r.vs;
  var hi = r.chEnd * 1000 + r.ve;
  if (hi < lo) return null;
  return { name: t.join(" "), book: t.join(" ").toLowerCase().replace(/s$/, ""), ch: ch, chEnd: r.chEnd, vs: r.vs, ve: r.ve, hasV: r.hasV, lo: lo, hi: hi };
}
function lecOverlaps(a, b) {
  return !!(a && b && a.book === b.book && a.lo <= b.hi && b.lo <= a.hi);
}
function lecNtId(ntRef, q) {
  var p = NTApp.parseRef ? NTApp.parseRef(ntRef) : null;
  if (p) return p.book;
  var books = NTApp.BOOKS || [];
  for (var i = 0; i < books.length; i++) if (books[i].name.toLowerCase() === q.name.toLowerCase()) return books[i].id;
  return null;
}
function lecNtTarget(ntRef) {
  var q = lecParseRef(ntRef);
  if (!q || !q.hasV) return null;
  var id = lecNtId(ntRef, q);
  if (!id) return null;
  var r = { book: id, ch: q.ch, start: q.vs, end: q.chEnd === q.ch ? q.ve : q.vs };
  return lecValid(r) ? r : null;
}
NTApp.lectionaryOtTargets = function (refStr) {
  var want = lecParseRef(refStr), rows = NTApp.OT_QUOTES || [], out = [], seen = {};
  if (!want) return out;
  for (var i = 0; i < rows.length; i++) {
    var parts = String(rows[i][1] || "").split(";");
    for (var j = 0; j < parts.length; j++) {
      if (lecOverlaps(want, lecParseRef(parts[j]))) {
        var t = lecNtTarget(rows[i][0]);
        if (!t) continue;
        var key = t.book + "|" + t.ch + "|" + t.start + "|" + t.end;
        if (!seen[key]) { seen[key] = 1; out.push(t); }
      }
    }
  }
  return out;
};
NTApp.lectionaryOtTarget = function (refStr) {
  return NTApp.lectionaryOtTargets(refStr)[0] || null;
};
function lecOtHtml(refStr) {
  var ts = NTApp.lectionaryOtTargets(refStr);
  var safe = NTApp.esc(refStr || "");
  if (!ts.length) return safe + " <span class='muted'>(see your Bible)</span>";
  return safe + " " + ts.map(lecChip).join(", ") + " <span class='muted'>(" + (ts.length > 1 ? "NT passages quoting it" : "NT passage quoting it") + "; OT text in your Bible)</span>";
}
function lecRow(entry, current) {
  var title = NTApp.esc(entry.season) + " - " + NTApp.esc(entry.name || entry.theme) + " (Week " + entry.week + ")";
  return "<div class='kv'><span><b>" + title + "</b>" + (current ? " <span class='muted'>(this week)</span>" : "") +
    "<br><span class='muted'>OT</span> " + lecOtHtml(entry.ot) +
    " <span class='muted'>Psalm</span> " + lecOtHtml(entry.psalm) +
    "<br><span class='muted'>Gospel</span> " + lecChip(entry.gospel) + " <span class='muted'>Epistle</span> " + lecChip(entry.epistle) +
    "<br><span class='muted'>Theme:</span> " + NTApp.esc(entry.theme || "") +
    "<br><span class='muted'>Collect (original):</span> " + NTApp.esc(entry.collect || "") + "</span></div>";
}
function lecOfficeRow(entry, current) {
  return "<div class='kv'><span><b>" + NTApp.esc(entry.day) + "</b>" + (current ? " <span class='muted'>(today)</span>" : "") +
    "<br><span class='muted'>Morning</span> " + lecChip(entry.morning) + " <span class='muted'>Evening</span> " + lecChip(entry.evening) + "</span></div>";
}
NTApp.lectionaryHtml = function () {
  var cur = NTApp.lectionaryForDate(), office = NTApp.dailyOfficeForDate();
  return "<div class='card' id='lectionaryCard'><h3>Sunday lectionary - this week</h3>" +
    "<p class='muted'>A single-year 52-Sunday cycle (Advent, Christmas, Epiphany, Lent, Easter, Ordinary Time) following the Revised Common Lectionary pattern, not the full three-year Lectionary. Cycle: single-year only — the shipped data has no Year A/B/C cycle fields, so no three-year cycle selector is offered instead of inventing readings. Gospel and epistle readings open in this reader. Old Testament and psalm readings are references only (no OT text is bundled and there are no external links): where New Testament passages quote a verse inside the reading, chips open those NT passages; every other OT or psalm reading is marked (see your Bible). Collects are original prayers written for this app, not RCL collect text.</p>" +
    lecRow(cur, true) +
    "<p class='muted'>The week shown follows the calendar and cycles every 52 weeks. Tap a New Testament reading, or an Old Testament/psalm NT-quote chip, to open its chapter at the passage.</p>" +
    "<details><summary>All 52 Sundays</summary>" + NTApp.LECTIONARY.map(function (e) { return lecRow(e, e === cur); }).join("") + "</details>" +
    "<h4>Daily office - today</h4>" + lecOfficeRow(office, true) +
    "<details><summary>Daily office - weekly cycle</summary>" + NTApp.DAILY_OFFICE.map(function (e) { return lecOfficeRow(e, e === office); }).join("") + "</details></div>";
};
NTApp.wireLectionary = function (el) {
  if (!el || !el.querySelectorAll) return;
  el.querySelectorAll("[data-lectionary-open]").forEach(function (b) {
    b.addEventListener("click", function () { var p = b.dataset.lectionaryOpen.split("|"); NTApp.openBook(p[0], +p[1], +p[2]); });
  });
};
