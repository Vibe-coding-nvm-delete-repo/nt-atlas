"use strict";
/* US-022 i18n slice: chrome-string registry (en+es), NTApp.t/setLang, RTL dir/lang on <html>.
   NOT full US-022: Bible text stays BSB English (only bundled translation; others link-out),
   no hreflang (no translated URLs), view bodies beyond wired chrome remain English.
   notices.* keys cover the Notices sheet; notices.key.<slug> matches notices.js entries.
   read.* keys cover views-read.js chrome controls (pickers, nav/transport buttons, find/mini
   bars) via rT(key, enFallback) there; card body copy, help paragraph and toasts stay English.
   missing.* keys cover Missing-view titles/buttons (data-i18n) and, in views-missing.js, body copy, dynamic messages, import preview, compare and WebDAV strings via mT(key,enFallback); excluded there: example-format placeholder (WebDAV example URL), file-format strings (filenames, crypto/format ids), data-supplied names.
   Parent wires toggle: set ui.lang/ui.rtl, then NTApp.setLang(code) / NTApp.applyDir().
   CSS logical-property flipping is parent scope (this file sets dir/lang only).
   Load after state.js (reads NTApp.S.ui.lang/ui.rtl). Self-wires on DOMContentLoaded.
   applyChromeI18n stamps [data-i18n]/[data-i18n-aria] and #tabs [data-view]; never tag
   #speakBtn/#listenBarBtn, whose labels views-read.js owns (Listen/Pause/Resume). */
var NTApp = (typeof window !== "undefined" ? window : globalThis).NTApp || {};
if (typeof window !== "undefined") window.NTApp = NTApp; else globalThis.NTApp = NTApp;

var LANG_RE = /^[a-z]{2}(-[A-Za-z]{2})?$/;

NTApp.RTL_LANGS = ["ar", "he", "fa", "ur"];

NTApp.STRINGS = {
  en: {
    "brand.title": "New Testament Atlas",
    "brand.tagline": "All 27 books, visualized",
    "nav.sections": "Sections",
    "skip.content": "Skip to content",
    "view.overview": "See it all", "view.read": "Read", "view.parallels": "Gospel parallels", "view.characters": "Characters", "view.teachings": "Teachings of Jesus", "view.places": "Places",
    "view.doctrines": "Core doctrines", "view.quotes": "OT quotes in NT", "view.memorize": "Memorize", "view.plans": "Reading plans", "view.search": "Search", "view.missing": "What am I missing?",
    "view.symbols": "Symbols", "view.difficult": "Hard passages", "view.speeches": "Acts speeches", "view.map": "Map", "view.trails": "Theme trails", "view.bookmarks": "Bookmarks",
    "action.listen": "Listen", "action.pause": "Pause", "action.resume": "Resume", "action.stop": "Stop", "action.next": "Next", "action.previous": "Previous",
    "action.nextChapter": "Next chapter", "action.previousChapter": "Previous chapter", "action.nextVerse": "Next verse", "action.prevVerse": "Prev verse", "action.close": "Close", "action.cancel": "Cancel",
    "action.save": "Save", "action.print": "Print", "action.markRead": "Mark read", "action.highlightVerse": "Highlight verse", "action.bookmarkVerse": "Bookmark verse", "action.search": "Search",
    "settings.language": "Language", "skip.chapterText": "Skip to chapter text", "skip.notes": "Skip to notes", "skip.controls": "Skip to controls", "aria.theme": "Switch theme", "aria.focus": "Toggle focus mode (text only)",
    "missing.title": "What else am I missing?",
    "missing.translationTitle": "1. The translation choice (and its honest trade-off)",
    "missing.verseCountTitle": "2. Why verse counts differ (16 verses)",
    "missing.lettersTitle": "3. Reading the letters back-to-front is normal",
    "missing.placesTitle": "4. Places and journeys worth picturing",
    "missing.resourcesTitle": "5. Free next-step resources (real, no paywall for basics)",
    "missing.habitsTitle": "6. Habits that make it stick (the part most people skip)",
    "missing.dataTitle": "7. Your data (backup and restore)",
    "missing.display": "Display",
    "missing.hideArt": "Hide decorative art",
    "missing.exportBackup": "Export backup (JSON)",
    "missing.exportJournal": "Export study journal",
    "missing.tomorrowIcs": "Tomorrow verse (.ics)",
    "missing.progressCsv": "Progress CSV",
    "missing.ankiDeck": "Anki deck",
    "missing.exportDeck": "Export deck file",
    "missing.verseCard": "Verse card image (uses citation below)",
    "missing.progressCard": "Progress card image",
    "missing.tourAgain": "Take the tour again",
    "missing.kidsChecklist": "Kids checklist (printable)",
    "missing.languageToggle": "Language: English / Español",
    "missing.rtlLayout": "Right-to-left layout",
    "missing.visiting": "Visiting someone",
    "missing.sources": "Sources & citations",
    "missing.whatsNew": "What's new",
    "missing.liteMode": "Lite mode (less data)",
    "missing.switchScanning": "Switch scanning",
    "missing.studyPacket": "Study packet (printable)",
    "missing.readerAgeGroup": "Reader age profile",
    "missing.readerAge": "Reader age (comfort preset, not parental controls):",
    "missing.age69": "Ages 6-9",
    "missing.age1012": "Ages 10-12",
    "missing.age1317": "Ages 13-17",
    "missing.ageOff": "Age: off",
    "missing.importReferences": "Import references",
    "missing.privacyNotices": "Privacy & notices",
    "missing.certificates": "Certificates",
    "missing.resetBook": "Reset one book",
    "missing.pipReader": "Floating reader (picture-in-picture)",
    "missing.importDeck": "Import deck file",
    "missing.importBackup": "Import backup",
    "missing.mergeProgress": "Merge with current progress (keep both)",
    "missing.confirmImport": "Confirm import",
    "missing.undoImport": "Undo last import",
    "missing.copyCitationTitle": "Copy citation for a passage",
    "missing.book": "Book",
    "missing.chapter": "Chapter",
    "missing.verses": "Verses",
    "missing.citationBook": "Citation book",
    "missing.citationChapter": "Citation chapter",
    "missing.citationFirstVerse": "Citation first verse",
    "missing.citationLastVerse": "Citation last verse",
    "missing.includeNotes": "Include notes",
    "missing.includeContext": "Include context",
    "missing.includeSources": "Include sources",
    "missing.copyCitation": "Copy citation",
    "missing.downloadCitation": "Download citation (.txt)",
    "missing.citationPreview": "Citation preview",
    "notices.title": "Notices",
    "notices.close": "Close",
    "notices.intro": "Plain facts about how this reader handles your reading and your device. Nothing here is a legal promise; where a point is decided elsewhere, it says so.",
    "notices.privacyTitle": "Privacy",
    "notices.privacyLead": "<b>No accounts, no analytics, everything local.</b> This reader sends no data anywhere: nothing you read, highlight, bookmark or write leaves this device. Once loaded it works fully offline and makes no requests to outside services.",
    "notices.privacyBackup": "The only copy of your notes and prayers is on this device unless you export a backup yourself. Treat a downloaded backup like a diary: it can contain your prayers, notes and study data.",
    "notices.privacyLinks": "Optional publisher links (only if you turn them on) are plain navigation to the publisher's own site, under its own terms. No publisher text is fetched into this app.",
    "notices.dataTitle": "Your data",
    "notices.dataIntro": "Everything stored lives in this browser's local storage, under keys beginning <code>nt-atlas</code>. The known keys are:",
    "notices.dataPanel": "To see what is stored right now, with sizes and counts (never the stored words), open the <b>What am I missing?</b> tab: its privacy panel lists every key live. Its diagnostic bundle is counts, sizes, version and browser facts only.",
    "notices.dataErase": "<b>Erase:</b> that panel's <b>Erase everything stored by NT Atlas</b> button asks for a second tap to confirm, removes the <code>nt-atlas</code> keys here, then reloads so nothing in memory can restore them. It cannot delete backups you already downloaded, or data of other sites.",
    "notices.textTitle": "Text &amp; licences",
    "notices.textBsb": "<b>Reader text — Berean Standard Bible (BSB).</b> The bundled New Testament text is the BSB [BSB-2020 in Sources]. Its own source record describes it as free to copy and share as bundled; for wider reuse, check the publisher's terms.",
    "notices.textKjv": "<b>Compare pilot verses — King James Version (KJV).</b> A few key verses in the Compare pilot use public-domain KJV wording [KJV-1611]. The full KJV is not bundled and is not the reader text.",
    "notices.textNotes": "<b>Notes and study data.</b> Verse notes, summaries and study data are original short wording [NTA-2026], informed by the commentaries named per book — credited, not copied. Greek terms use Strong's G-numbers as reference keys only [STR-1890].",
    "notices.textLinks": "<b>Publisher links.</b> Links to publisher sites (only when you turn them on) are outbound navigation only; no ESV, NRSVue or other publisher text ships in this app.",
    "notices.textSources": "Full source records with stable citation ids are in <b>Sources &amp; bibliography</b>, opened from the reader's data card.",
    "notices.accessTitle": "Accessibility",
    "notices.accessIntro": "Ways to make reading easier that this reader provides:",
    "notices.accessTextSize": "Adjustable text size, three reading fonts, and themes including sepia, high contrast, and auto (follow system).",
    "notices.accessFocus": "Focus mode (text-only reading) and a reading ruler that dims every verse except the current one.",
    "notices.accessListen": "Listen: read-aloud with your device voice, so a chapter can be heard hands-free.",
    "notices.accessKeys": "Keyboard shortcuts for tab and verse navigation.",
    "notices.accessArt": "Hide decorative art; it also starts hidden when your device asks for reduced motion, until you choose otherwise.",
    "notices.accessLite": "Lite mode for slow or metered connections, switch scanning, right-to-left layout, and an English / Español language toggle.",
    "notices.contactTitle": "Contact &amp; feedback",
    "notices.contactRoute": "This reader publishes no separate contact address, so none is printed here. To send feedback, raise a licensing objection, or report a suspected security flaw, use the feedback route on <b>the project page where you found this reader</b>.",
    "notices.contactSafe": "Please do not include your notes or prayers in a report. The diagnostic bundle from the <b>What am I missing?</b> tab (counts and sizes only) is safe to attach. No acknowledgement or resolution time is promised here, because none is stated here.",
    "notices.key.v2": "main store: cards, favourites, reading progress, plans, prayers, notes, display preferences", "notices.key.v1": "earlier main store, kept only for migration",
    "notices.key.bookmarks-v1": "bookmarked verses", "notices.key.highlights-v1": "highlight colour per verse",
    "notices.key.prayers-v1": "the prayer tracker's copy of your prayers", "notices.key.mnemonics": "your memory hooks for verses",
    "notices.key.leech": "hard-card flags per verse", "notices.key.cloze": "your chosen cloze phrases per verse",
    "notices.key.mem-prefs": "memorize mode preference",
    "notices.key.preimport": "temporary snapshot held while an import is applied",
    "notices.key.care-checks": "care & visiting checklist ticks",
    "notices.key.changelog-seen": "which What's new entry you last saw",
    "notices.key.kids-checks": "kids printable checklist ticks",
    "notices.key.lastbackup": "day you last exported a backup",
    "notices.key.lastvisit": "day you last opened the reader",
    "notices.key.lite-hinted": "whether the lite-mode suggestion was shown",
    "notices.key.welcomed": "whether the welcome-back note was shown",
    "notices.key.lite-battery-hinted": "whether the low-battery lite suggestion was shown",
    "notices.key.backup-snooze": "day until the next backup reminder",
    "notices.key.examen-seen": "whether the examen introduction was shown",
    "read.chaptersSuffix": " ch)", "read.chapterPrefix": "Chapter ", "read.chapterReadSuffix": ", read", "read.chapterNotReadSuffix": ", not marked read", "read.currentChapterSuffix": ", current chapter", "read.chapterRead": "Read", "read.chapterNotRead": "Not marked read",
    "read.floatingReader": "Floating reader", "read.packet": "Packet", "read.copyChapter": "Copy chapter", "read.markedRead": "Marked read", "read.removeReadMark": "Remove read mark", "read.markChapterAsRead": "Mark chapter as read", "read.copyLink": "Copy link",
    "read.voice": "Voice", "read.voiceAria": "Read-aloud voice", "read.defaultVoice": "Default voice", "read.speed": "Speed", "read.speedAria": "Read-aloud speed", "read.font": "Font", "read.fontAria": "Reading font",
    "read.fontSerif": "Serif", "read.fontSans": "Sans", "read.fontEasy": "Easy read", "read.sizeLabel": "Size", "read.sizeAria": "Text size", "read.sizeSmall": "Small", "read.sizeMedium": "Medium",
    "read.sizeLarge": "Large", "read.sizeXl": "Extra large (28px)", "read.sizeXxl": "Largest (32px)", "read.spacingPreset": "Spacing preset", "read.presetCustom": "Custom", "read.presetDefault": "Default", "read.presetRelaxed": "Relaxed",
    "read.presetMaximum": "Maximum spacing", "read.lineSpacing": "Line spacing", "read.optCompact": "Compact", "read.optStandard": "Standard", "read.optLoose": "Loose", "read.letterSpacing": "Letter spacing", "read.optNormal": "Normal",
    "read.optWide": "Wide", "read.optWidest": "Widest", "read.wordSpacing": "Word spacing", "read.paragraphSpacing": "Paragraph spacing", "read.columnWidth": "Column width", "read.optNarrow": "Narrow", "read.backgroundTint": "Background tint",
    "read.tintNone": "None", "read.tintWarm": "Warm", "read.tintCool": "Cool", "read.backgroundTintAria": "Reading background tint", "read.boldText": "Bold text", "read.resetDefaults": "Reset to defaults", "read.sleepTimer": "Sleep timer", "read.sleepOff": "Off",
    "read.sleep10": "10 min", "read.sleep20": "20 min", "read.sleep30": "30 min", "read.sleepEnd": "End of chapter", "read.autoNext": "Next chapter automatically", "read.readingRuler": "Reading ruler", "read.readingRulerAria": "Reading ruler: dim other verses",
    "read.printTextOnly": "Print text only", "read.easyRead": "Easy-read (pilot: John)", "read.easyReadAria": "Easy-read pilot, John only", "read.brailleMode": "Braille mode",
    "read.brailleModeAria": "Braille mode: plain verse-per-line layout for screen readers and refreshable Braille displays", "read.compareKjv": "Compare KJV",
    "read.compareKjvAria": "Compare pilot: show KJV (public domain) beside BSB for pilot verses", "read.bookCovers": "Book covers", "read.prevShort": "Prev", "read.markShort": "Mark", "read.readShort": "Read", "read.listenFromHere": "Listen from here", "read.nextShort": "Next", "read.floatingReaderAria": "Floating reader: open picture-in-picture reader (Chromium-based browsers only)", "read.floatingReaderTitle": "Floating reader (picture-in-picture) - Chromium-based browsers only; unsupported browsers show a message", "read.bookCoversTitle": "Cover page for normal chapter printing (not for Print text only)", "read.highlightFocusedVersePre": "Highlight focused verse ", "read.bookmarkFocusedVersePre": "Bookmark focused verse ",
    "read.listenFromVerse": "Listen from verse ", "read.sectionAboutPre": " - about ", "read.sectionMinSuffix": " min", "read.findInChapter": "Find in chapter", "read.findPlaceholder": "Word or phrase", "read.prevMatch": "Previous match", "read.nextMatch": "Next match",
    "read.find": "Find", "read.contents": "Contents", "read.sectionsAria": "Sections in this chapter", "read.verseLabel": "Verse", "read.goToVerseAriaPre": "Go to verse number, 1 to ", "read.goToVerse": "Go to verse", "read.escClearsFind": "Esc clears Find.",
    "read.currentSectionPre": "Current section: ", "read.currentSectionMid": ", verses ", "read.currentSectionTo": " to ",
    "missing.scopeAllBackup": " — All profiles (every partition, shared journal, highlights &amp; bookmarks)", "missing.scopeAllEncrypted": " — All profiles (encrypted, same contents)", "missing.scopeAllTomorrow": " — All profiles (same tomorrow verse; no profile data)", "missing.scopeAllVerseCard": " — All profiles (passage only; no profile data)", "missing.scopeAllImportFile": " — All profiles (every partition in the file)", "missing.scopeAllSuffix": " — All profiles", "missing.scopeAllMerge": " — All profiles (merges every partition in the file)", "missing.scopeAllDownloadCitation": " — All profiles (bundled passage only; no profile data)", "missing.impScope": "Scope: All profiles — choices apply to every partition in the backup", "missing.undoScope": " — All profiles (restores the whole pre-import snapshot)", "missing.includeSensitiveNotes": " Include sensitive notes (Private entries)", "missing.encPassphraseLabel": "Encrypted passphrase ", "missing.encPassphraseAria": "Encrypted backup passphrase", "missing.importPassphraseLabel": "Import passphrase (encrypted backups) ", "missing.importPassphraseAria": "Encrypted backup import passphrase",
    "missing.qrCode": "QR code for this passage", "missing.impChapters": " Chapters (read marks)", "missing.impFavs": " Starred verses", "missing.impCards": " Cards progress", "missing.impNotes": " Notes &amp; journal", "missing.impNotesWhenDiffer": "Notes when both differ: ", "missing.keepBoth": "Keep both", "missing.keepMine": "Keep mine", "missing.keepTheirs": "Keep theirs", "missing.citationPlaceholder": "Choose a passage above to preview the citation.", "missing.compareTitle": "Compare progress files", "missing.compareIntro": "Pick two progress-share or backup files and compare them side by side. Files never leave your device, and comparing does not import or change anything.", "missing.fileALabel": "File A ", "missing.fileBLabel": "File B ", "missing.cmpScope": "Scope: a backup file is All profiles; a progress-share file is This profile only. Comparing imports nothing.", "missing.scopeThisOnly": "This profile only (", "missing.scopeJournalSuffix": ") for stars &amp; chapter notes — plus shared journal, highlights &amp; bookmarks", "missing.scopePrefProfile": "(this profile)", "missing.scopePrefDevice": "(all profiles, this device)",
    "missing.webdavIntro": "<p class='muted'>Keep a copy of your progress on your own WebDAV server, and merge it back here on another device. Your password is prompted when you sync and is never saved in this page.</p>", "missing.webdavLoadingMsg": "WebDAV is still loading — try again in a moment.", "missing.webdavSyncFailPre": "WebDAV sync failed: ", "missing.webdavSettingsNotSavedPre": "WebDAV settings were not saved: ", "missing.webdavSettingsNotSaved": "WebDAV settings were not saved.", "missing.webdavSettingsSavedMsg": "WebDAV settings saved. Your password is never saved — sync will prompt for it.", "missing.webdavSettingsSavedToast": "WebDAV settings saved", "missing.webdavDiscardFailPre": "Pending sync was not discarded: ", "missing.webdavDiscardedMsg": "Pending WebDAV sync discarded.", "missing.webdavTitle": "WebDAV sync", "missing.webdavServerUrl": "Server URL", "missing.webdavUsername": "Username", "missing.webdavRemotePath": "Remote path", "missing.webdavSaveSettings": "Save settings", "missing.webdavSyncNow": "Sync now", "missing.webdavPendingPre": "A WebDAV sync is pending: ", "missing.webdavRetry": "Retry", "missing.webdavDiscard": "Discard",
    "missing.translationBody1": "<p>This app uses the <b>Berean Standard Bible (BSB)</b>: modern English, easy to read, translated from the best Greek manuscripts (the NA28 critical text family, the same base used by modern scholarly translations). It is also <b>free to copy and share</b>, which is why every verse can live in this one offline folder.</p>", "missing.translationBody2": "<p>If you want the most trusted print translation, scholars and churches most often name the <b>ESV</b> (essentially literal, very readable) and the <b>NRSVue</b> (the scholarly standard, slightly more formal). The <b>CSB</b> sits between them. Those are copyrighted, so their full text cannot be bundled here; read them free in portions at BibleGateway or in the YouVersion app, and use this file for the offline atlas, search and memory work. For most verses BSB and ESV say nearly the same thing.</p>",
    "missing.verseCountBody": "<p>You may own a Bible with 7,957 New Testament verses; this translation has <b>7,941</b>. The difference is not missing pages. Older printed Greek texts (Textus Receptus, behind the King James) include about 16 longer readings that the oldest manuscripts do not have: for example an angel stirring the water in John 5:4, a short prayer added in Matthew 18:11, and the famous 'three that bear record in heaven' at 1 John 5:7 (inside verse 7, so it changes wording, not the count). Modern translations follow the older manuscripts and drop or bracket those spots. Mark's longer ending (16:9-20) and John 7:53-8:11 are included here, as in most modern Bibles. Nothing doctrinal hinges on any of these 16.</p>",
    "missing.lettersBody1": "<p>The epistles were letters first: greetings, thanks, main teaching, personal requests at the end. When a letter confuses you, ask: <b>Who wrote it, to whom, in what trouble, and what is the one main point?</b> Dates and authorship for a few books (Hebrews' author is unnamed; 2 Peter is debated even among faithful scholars) are honestly ranges here, not fake certainty. Disagreement among good scholars is a feature of the data, not a bug.</p>", "missing.lettersBody2": "<p>Per-chapter commentary does not exist in this app beyond each book's outline headings and scholar summary. For verse-by-verse depth, follow the named commentaries (Keener on background customs, Carson/Fee/Moo/France on the text) in a library or app.</p>", "missing.placesBody1": "<p><b>Jesus:</b> Bethlehem (birth), Nazareth (hometown that rejected him, Luke 4), Capernaum (his Galilee base), Jerusalem (temple, cross). Galilee in the north, Judea in the south, Samaria in between: the shortcut Jews avoided, which is why the Samaritan stories land.</p>",
    "missing.placesBody2": "<p><b>Paul:</b> Damascus (conversion), Antioch (first church that sent missionaries), then three loops around the Aegean (Galatia, Macedonia, Achaia), shipwreck (Acts 27), Rome. Read Acts 13-28 as a travel diary and the letters slot into its stops.</p>", "missing.resourceBsb": "<li><b>Berean.Bible / BibleHub</b>: this same BSB text with interlinear Greek word-by-word and Strong's numbers.</li>", "missing.resourceStep": "<li><b>STEP Bible (stepbible.org)</b>: free scholarly tool with Greek/Hebrew and commentaries.</li>", "missing.resourceBlb": "<li><b>Blue Letter Bible</b>: Strong's lexicon entries for the Greek words in the Memorize tab.</li>", "missing.resourceWright": "<li><b>N.T. Wright's free videos/lectures and Craig Keener's IVP Background Commentary</b> (library or purchase) for first-century customs behind each passage.</li>", "missing.resourceYouVersion": "<li><b>YouVersion Bible App</b>: ESV/NRSVue/CSB free reading and audio plans.</li></ul>",
    "missing.resourcesNote": "<p class='muted'>Commentary summaries in the Read tab point to real scholars (Carson, Keener, Fee, France, Moo, Bock, Beale and others) but are this app's own short summaries. Always check the originals for study you will teach or publish.</p>", "missing.habitEnding": "<li><b>Read the letter's ending first</b> (greetings and requests reveal the situation), then chapter 1.</li>", "missing.habitSentence": "<li><b>One chapter, one sentence:</b> after reading, say its main point in 10 words. The outline headings in Read help.</li>", "missing.habitListen": "<li><b>Listen while you walk:</b> the Listen button reads the chapter aloud with your device voice.</li>", "missing.habitMemorize": "<li><b>Memorize by book:</b> finish one book's key verse (Memorize tab), then move on. Star verses while reading to grow your own deck.</li>", "missing.habitBackup": "<li><b>Back up your progress:</b> export below before changing browsers or phones.</li>", "missing.habitPrint": "<li><b>Print:</b> this page prints cleanly (Ctrl+P): navigation and buttons are hidden, chapter text is not.</li></ul>",
    "missing.dataIntro": "<p class='muted'>Cards, stars, read marks, plans, chapter notes and journal live only in this browser. Export a backup file, keep it somewhere safe, and import it on a new device or browser to restore. New exports are checksummed (format 2); older raw backups still import. Tick Merge to combine two backups instead of replacing: progress from both devices is kept, and the stronger flashcard schedule wins per verse. Every import shows a preview first, and undo snapshot keeps the exact pre-import progress until the next import. <b>Scope:</b> Export backup and Export encrypted backup are <b>All profiles</b> — every profile's partition (cards, read marks, stars, chapter notes, prayers, activity, recent, visited) plus the shared free journal and settings, and the device-wide highlights and bookmarks lists. Backups also carry per-partition done, todayReviews, todayNew and freezesUsed, plus shared profiles, decks and customPlans and the reading-resume pointer (ui.resume). Study journal, Progress CSV, Anki deck, deck file and progress card are <b>This profile only</b> (the active profile named beside each button), except that the study journal also includes the shared free journal, highlights and bookmarks. Importing a backup applies to <b>All profiles</b> in the file — the import preview header names the target profile and the partitions affected.</p>",
    "missing.displayHelp": "<p class='muted'>Hide the decorative illustrations, spots and covers to save attention (and, with Save-Data on, data): the space they occupy is kept, so nothing jumps, and print is unchanged. Decorative art also starts hidden when your device asks for reduced motion or Save-Data, until you choose here.</p>", "missing.citationHelp": "<p class='muted'>Clean plain text for handouts: the passage with verse numbers, its section notes, chapter context and named sources — no app navigation markup.</p>", "missing.profilesIntro": "<div class='card' id='profilesCard'><h3>Profiles</h3><p class='muted'>Separate progress for each person using this device. Switching swaps cards, reading progress, notes and prayers; settings stay shared. Visited chapters and daily counts are per profile too; the free journal text is shared.</p>", "missing.profilesSwitchRow": "<p><label for='profileSwitch'>Active profile</label> <select id='profileSwitch' style='min-height:44px'>",
    "missing.profilesCreateGuest": "<p><label for='profileName'>New profile name</label> <input type='text' id='profileName' style='min-height:44px' maxlength='40'> <button type='button' class='btn' id='profileCreate' style='min-height:44px'>Create profile</button></p><p id='guestRow'><button type='button' class='btn' id='guestStart' style='min-height:44px'>Start guest session</button> <button type='button' class='btn' id='guestEnd' style='min-height:44px'>End guest session (discard)</button> <span class='muted' id='guestState'></span> Guest changes are discarded on exit and never saved.</p></div>", "missing.prayerLoadCard": "<div class='card'><h3>Prayer tracker</h3><p class='muted'>Could not load the prayer tracker. Reload the page and try again.</p></div>", "missing.mainProfile": "Main", "missing.profileSwitched": "Profile switched", "missing.profileNameFirst": "Name the profile first", "missing.profileCreatedPre": "Profile created: ", "missing.guestActiveMsg": "Guest session active — changes will be discarded.", "missing.guestAlreadyActive": "Guest session already active", "missing.guestStarted": "Guest session started — nothing will be saved",
    "missing.guestNoneToEnd": "No guest session to end", "missing.guestDiscardConfirm": "Discard all guest-session changes and restore your saved progress?", "missing.guestEnded": "Guest session ended — guest changes discarded", "missing.checksumError": "checksum mismatch - this backup may be corrupt or tampered with", "missing.encBackupNeedPass": "encrypted backup - enter its passphrase in the import passphrase field, then re-pick the file", "missing.unsupportedFormatPre": "unsupported backup format version ", "missing.encEnterPassphraseShort": "enter a passphrase for the encrypted backup", "missing.secureContextError": "encrypted backup needs a secure context (https or localhost) - crypto.subtle is unavailable here", "missing.notEncBackup": "not an encrypted NT Atlas backup", "missing.encDecPassphraseNeed": "enter the passphrase for this encrypted backup in the import passphrase field, then re-pick the file", "missing.decryptBadParams": "decryption failed - unsupported encrypted backup parameters", "missing.decryptFailed": "decryption failed - wrong passphrase or corrupt encrypted backup", "missing.corruptJsonPre": "corrupt or truncated JSON (",
    "missing.notNtAtlasBackup": "not an NT Atlas backup - no cards object found", "missing.unknownError": "unknown error", "missing.encDoneSensitive": "Encrypted backup downloaded. WARNING: sensitive notes included; device-only notes are never included in backups - the passphrase is the only protection. Handle with care.", "missing.encDone": "Encrypted backup downloaded. Keep the passphrase safe - it cannot be recovered.", "missing.encFailPre": "Encrypted backup failed: ", "missing.nothingDownloadedSuffix": ". Nothing was downloaded.", "missing.encEnterPassphraseMsg": "Enter a passphrase to export an encrypted backup. Nothing was downloaded.", "missing.encUnavailableMsg": "Encrypted backup is unavailable here: this page needs a secure context (https or localhost) for WebCrypto. Nothing was downloaded.", "missing.encUnavailableToast": "Encrypted backup unavailable", "missing.encFailToast": "Encrypted backup failed", "missing.backupDoneSensitive": "Backup downloaded. WARNING: sensitive notes included; device-only notes are never included in backups, even at your explicit request. Handle with care - do not share this file.", "missing.backupDone": "Backup downloaded.",
    "missing.journalUnavailable": "Study journal export is unavailable. Reload the page and try again.", "missing.journalDoneSensitive": "Study journal downloaded. WARNING: sensitive notes included; device-only notes are never included in backups or journal exports, even at your explicit request. Handle with care - do not share this file.", "missing.journalDone": "Study journal downloaded.", "missing.journalFail": "Could not download the study journal.", "missing.icsDone": "Tomorrow verse calendar downloaded.", "missing.icsFail": "Could not create the calendar file.", "missing.csvDone": "Progress CSV downloaded.", "missing.csvFail": "Could not create the CSV.", "missing.ankiDone": "Anki deck downloaded.", "missing.deckFail": "Could not create the deck file.", "missing.deckDone": "Deck file downloaded.", "missing.deckIncludeHook": "Include personal hooks", "missing.deckIncludeImageCue": "Include image cues", "missing.deckImportedPre": "Deck imported: ", "missing.deckImportedMid": " added, ", "missing.deckImportedSuffix": " skipped.", "missing.deckUnreadable": "That deck file could not be read.", "missing.importFailedPre": "Import failed: ", "missing.nothingChangedSuffix": ". Nothing was changed.", "missing.checksumToast": "Backup rejected: checksum mismatch",
    "missing.importedSuffix": " (imported)", "missing.importedJournalSep": "\n\n--- imported backup ---\n", "missing.impModeReplace": "Mode: replace current progress with this backup.", "missing.impModeMerge": "Mode: merge with current progress (keep both).", "missing.cardsPre": "Cards: ", "missing.countsReplaceSuffix": " in backup (replace).", "missing.cardsNewMid": " new, ", "missing.countsMergeSuffix": " merged.", "missing.moreSuffix": " more)", "missing.cardConflictMinePre": " (mine due ", "missing.cardConflictRepMid": "/rep ", "missing.cardConflictVsPre": " vs backup due ", "missing.chaptersPre": "Chapters: ", "missing.newReadMarks": " new read mark(s)", "missing.readMarksDifferMid": " read mark(s) differ (", "missing.starredPre": "Starred verses: ", "missing.newSuffix": " new", "missing.alreadyPresent": " already present", "missing.schedConflictsSuffix": " scheduling conflict(s)", "missing.cardConflictPre": "  Card conflict: ", "missing.moreCardConflictsSuffix": " more card conflicts)", "missing.notesPre": "Notes: ", "missing.newChapterNotes": " new chapter note(s)", "missing.differingNotesMid": " chapter(s) with differing notes (",
    "missing.journalDiffers": "; journal text differs on both sides", "missing.journalIncluded": "; journal included", "missing.conflictsPre": "Conflicts needing a choice: ", "missing.conflictsSuffix": ". Untick a section above to skip it (keeps yours); notes choices apply where both sides differ.", "missing.cardSchedConflicts": "Card scheduling conflicts", "missing.chapterNoteConflictsLabel": "Chapter-note conflicts", "missing.mergeKeepsLine": "Merge keeps the stronger flashcard schedule per verse; notes from both sides are kept (duplicate note text is appended with an (imported) suffix).", "missing.importPreviewTitle": "Import preview", "missing.chaptersMarkedPre": "Chapters marked: ", "missing.chapterNotesMid": " | Chapter notes: ", "missing.favouritesMid": " | Favourites: ", "missing.journalNotesPre": " | Journal notes: ", "missing.yesWord": "yes", "missing.noneWord": "none", "missing.currentProgressPre": "Current progress that will be replaced: ", "missing.curCardsSep": " cards | ", "missing.curChaptersSep": " chapters marked | ", "missing.curNotesSuffix": " chapter notes. Skipped sections keep yours.",
    "missing.snapshotWarning": "Warning: an undo snapshot could not be saved (storage full or blocked), so this import cannot be undone.", "missing.activeBecomesPre": "After replace, active profile becomes: ", "missing.targetProfilePre": "Target profile: ", "missing.targetProfileSuffix": " (active on this device) — Scope: All profiles", "missing.partitionsPre": "Partitions affected: ", "missing.everyPartition": "every profile partition in the backup", "missing.mergedPerProfile": " (merged per profile; active profile stays)", "missing.replacedPerProfile": " (replaced per profile)", "missing.partitionsSuffix": "; shared journal/settings and any highlights/bookmarks sidecars are device-wide, not per-profile.", "missing.droppedWarningPre": "Warning: replace will drop current profile(s) absent from this backup: ", "missing.backupMergedMsg": "Backup merged into your current progress and saved.", "missing.backupImportedMsg": "Backup imported and saved. Theme and font re-applied.", "missing.importSaveFailMsg": "Imported in memory, but saving failed - see the warning at the top.", "missing.backupMergedToast": "Backup merged", "missing.backupImportedToast": "Backup imported",
    "missing.nothingToUndo": "Nothing to undo: no pre-import snapshot is stored.", "missing.undoConfirm": "Undo the last import? Current progress will be replaced with the pre-import snapshot. Progress made since the import will be kept as the new undo snapshot.", "missing.undoneMsg": "Import undone: pre-import progress restored. Your later progress is now the undo snapshot.", "missing.undoneSaveFailMsg": "Import undone in memory, but saving failed - the undo snapshot was kept. See the warning at the top.", "missing.undoneToast": "Import undone", "missing.mergeNotesHint": "Merge mode keeps both sides' notes, so keep-theirs is unavailable.", "missing.importCancelled": "Import cancelled. Nothing was changed.", "missing.fileTooBig": "Import failed: file is over 2 MB. Nothing was changed.", "missing.reviewPreviewMsg": "Review the import preview, then Confirm or Cancel. Nothing has changed yet.", "missing.citationLoadFail": "Citation export failed to load. Check your connection and reload.", "missing.enterValidPassage": "Enter a valid passage (that chapter and verses exist) to build a citation.", "missing.citationCopiedMsg": "Citation copied to the clipboard.",
    "missing.citationCopyFail": "Could not copy — check the passage and try again.", "missing.citationCopiedToast": "Citation copied", "missing.citationDownloadedMsg": "Citation downloaded.", "missing.citationDownloadFail": "Could not download — check the passage and try again.", "missing.citationDownloadedToast": "Citation downloaded", "missing.artToggleUnavailable": "The art toggle is unavailable. Reload the page and try again.", "missing.artHiddenMsg": "Decorative art hidden. Your choice is saved.", "missing.artShownMsg": "Decorative art shown. Your choice is saved.", "missing.prayerLoadFailMsg": "Prayer tracker failed to load.", "missing.progressFileFallback": "Progress file", "missing.notProgressFileDetail": "not a progress file - no chapters, starred or cards fields found", "missing.notProgressFile": "not a progress file", "missing.cmpChaptersRead": "Chapters read", "missing.cmpStarred": "Starred verses", "missing.cmpCards": "Cards", "missing.cmpCardsDue": "Cards due", "missing.cmpCardsReviewed": "Cards reviewed", "missing.cmpMastered": "Mastered", "missing.cmpDifference": "</th><th scope='col'>Difference (B - A)</th></tr></thead><tbody>",
    "missing.cmpTableHead": "<table><thead><tr><th scope='col'>Progress</th><th scope='col'>", "missing.fileA": "File A", "missing.fileB": "File B", "missing.filePre": "File ", "missing.fileCouldNotReadMid": " could not be read: ", "missing.nothingImportedSuffix": ". Nothing was imported or changed.", "missing.cmpChoose": "Choose two progress files to compare.", "missing.cmpTooBig": "That file is over 2 MB - choose a smaller progress file. Nothing was imported or changed.", "missing.cmpUnreadable": "Those files could not be read. Nothing was imported or changed.", "missing.loadingToast": "Loading… try again in a moment",
    "memorize.allCaughtUp": "All caught up", "memorize.allCaughtUpMeta": "Come back when the next card is due, or review the weakest cards anyway.", "memorize.allDecks": "All decks", "memorize.allTags": "All tags", "memorize.autoAdvancePause": "Auto-advance pause", "memorize.builtInMid": " built in + starred verses). ", "memorize.card": "Card", "memorize.cardTagsAria": "Card tags, comma separated", "memorize.cardType": "Card type", "memorize.checkMyWords": "Check my words", "memorize.chooseDeckDelete": "Choose a custom deck in the deck filter above, then delete it. Its cards move to the main deck.", "memorize.chooseVerseAria": "Choose a verse", "memorize.clozeHint": "Cloze hint", "memorize.clozeTitle": "Cloze &amp; reverse cards", "memorize.comebackCapLabel": "Cap today's session at", "memorize.comebackCapNote": " cards (after a 7+ day gap: easiest/new first, the rest spread over the following days, nothing is deleted). ", "memorize.comebackMode": "Comeback mode", "memorize.dailyLimitsTitle": "Daily limits &amp; comeback",
    "memorize.daysSuffix": " day(s)", "memorize.deck": "Deck ", "memorize.deckAria": "Filter session by deck", "memorize.deckPre": "Deck: <b>", "memorize.deleteSelectedDeck": "Delete selected deck", "memorize.doneForToday": "Done for today", "memorize.downloadJournal": "Download dated journal (.md)", "memorize.dueNowPre": "Due now: <b>", "memorize.dueSuffix": " due", "memorize.editHook": "Edit hook", "memorize.gradeAgain": "Again", "memorize.gradeEasy": "Easy", "memorize.gradeGood": "Good", "memorize.gradeHard": "Hard", "memorize.greekNum": "G#", "memorize.greekTitle": "Greek words worth knowing", "memorize.hearFirstWords": "Hear first words", "memorize.hintFirst": "Hint first", "memorize.hooksTitle": "Memory hooks that actually stick", "memorize.imageCue": "Image cue", "memorize.journalAria": "Journal", "memorize.journalPlaceholder": "What struck you today? A question to bring back...", "memorize.journalTitle": "Your journal (private, this browser only)", "memorize.leechTitle": "Leech list - stubborn verses",
    "memorize.makeClozeCard": "Make cloze card", "memorize.masteredPre": "</b>. Mastered (3+ correct in a row): <b>", "memorize.means": "Means", "memorize.minSuffix": " min", "memorize.modeCloze": "Cloze (blanked verse)", "memorize.modeForward": "Forward (reference to verse)", "memorize.modeReverse": "Reverse (verse to reference)", "memorize.moveCardToDeckAria": "Move this card to deck", "memorize.moveToDeck": "Move to deck ", "memorize.nameDeckFirst": "Name the deck first", "memorize.newCardsPerDay": "New cards per day:", "memorize.newDeck": "New deck", "memorize.newDeckName": "New deck name", "memorize.next7Title": "Next 7 days", "memorize.noCardsYet": "No cards yet. Star a verse while reading.", "memorize.noLimitNote": " (0 = no limit). ", "memorize.nothingDue": "Nothing is due right now. ", "memorize.openPassageInRead": "Open a passage in Read", "memorize.pressStart": "Press start.", "memorize.quizTitle": "Quiz: books, groups, teachings, and people", "memorize.resume": "Resume",
    "memorize.revealVerse": "Reveal verse", "memorize.reversePractice": "Reverse practice", "memorize.reviewsPerDay": "Reviews per day:", "memorize.reviewWeakestAnyway": "Review weakest anyway", "memorize.saved": "Saved.", "memorize.saveJournal": "Save journal", "memorize.saveLimits": "Save limits", "memorize.saveTag": "Save tag", "memorize.sessionNote": "Spaced repetition: Again/Hard/Good/Easy grades, learning steps for new cards, fuzzed intervals anchored near midday. Saved in this browser only. ", "memorize.sessionTag": "Session tag ", "memorize.sessionTagAria": "Filter session by tag", "memorize.showAnswer": "Show answer", "memorize.split": "Split", "memorize.suspend": "Suspend", "memorize.tag": "Tag", "memorize.tagPlaceholder": "e.g. Sermon, Kids", "memorize.tenMin": "10 min", "memorize.title": "Memorize what matters most", "memorize.today": "Today", "memorize.typeTestTitle": "Test yourself: type the verse", "memorize.typeVerseAria": "Type the verse from memory",
    "memorize.typeVersePlaceholder": "Type the verse here...", "memorize.unsplit": "Unsplit", "memorize.versesMid": " verses</b> (", "memorize.weeklyGoalLabel": "Weekly goal (active days):", "memorize.word": "Word", "memorize.alreadyListening": "Already listening", "memorize.phraseToBlankPre": "Phrase to blank in ", "memorize.phraseToBlankPost": " (leave empty for auto-pick):", "memorize.movedToPre": "Moved to ", "memorize.deckFallback": "deck", "memorize.dailyLimitToast": "Daily limit reached — today's session is done. Raise it in Daily limits below.", "memorize.recallThenReveal": "(Recall, then reveal)", "memorize.newCardRecallFirst": "New card. Recall it first, then grade yourself honestly.", "memorize.weeklyGoalPre": "Weekly goal: <b>", "memorize.weeklyGoalOf": " of ", "memorize.weeklyGoalDaysMid": " days</b> in the last 7 days", "memorize.weeklyGoalMet": " (met)", "memorize.streakFreezesPre": ". Streak freezes: <b>", "memorize.streakLeft": " left</b> (", "memorize.streakUsedSuffix": " used; earn 1 per 7 active days, auto-applied across one missed day; max 2 held).", "memorize.clozeBody": "Cloze blanks one key phrase (you choose it, or we auto-pick the same 1-2 content words every time for a verse - never its first word); tap Cloze hint on the flashcard to reveal the missing phrase. Reverse shows the verse text and asks the reference; both grade into the same schedule.", "memorize.leechEmpty": "No verse has failed three times in a row. Cards that fail 3x in a row appear here as leeches.", "memorize.forecastTotalPre": "<p><b>Total load next 7 days: ", "memorize.forecastNote": "</b> <span class='muted'>(new, unintroduced cards are not counted; overdue counts under Today)</span></p>", "memorize.kidsSkippedSuffix": " verses are too long for Kids mode (12 words or fewer) and were skipped.", "memorize.kidsLimitPre": "Kids mode: new cards are limited to short verses (", "memorize.kidsLimitSuffix": " words or fewer).", "memorize.streakPre": "Streak: ", "memorize.streakMid": " - after a Good grade, next wait about ", "memorize.streakSuffix": " day(s).", "memorize.nextWaitPre": "Next wait about ", "memorize.nextWaitSuffix": " day(s) after a Good grade.", "minors.kidsNewCardBlockPre": "Kids mode: new cards are limited to short verses (", "minors.kidsNewCardBlockMid": " words or fewer); this verse has ", "minors.kidsNewCardBlockSuffix": " words.", "prayer.addRequest": "Add prayer request", "prayer.prayedToday": "Prayed today", "prayer.markAnswered": "Mark answered", "prayer.reopen": "Reopen", "prayer.private": "Private", "prayer.delete": "Delete", "prayer.person": "Person", "prayer.personAria": "Person you are praying for", "prayer.personPlaceholder": "Name", "prayer.request": "Request", "prayer.requestAria": "Prayer request"
    , "diag.eraseAll": "Erase everything stored by NT Atlas", "diag.eraseArm": "Tap again to erase everything", "diag.copyDiagnostics": "Copy diagnostics", "diag.downloadDiagnostics": "Download diagnostics", "diag.downloadEvidence": "Download evidence pack", "diag.verifyBundledText": "Verify bundled text", "diag.storageKeyHeader": "Storage key", "diag.whatItHoldsHeader": "What it holds", "diag.hereNowHeader": "Here, now"
  },
  es: {
    "brand.title": "Atlas del Nuevo Testamento",
    "brand.tagline": "Los 27 libros, visualizados",
    "nav.sections": "Secciones",
    "skip.content": "Saltar al contenido",
    "view.overview": "Verlo todo", "view.read": "Leer", "view.parallels": "Paralelos evangélicos", "view.characters": "Personajes", "view.teachings": "Enseñanzas de Jesús", "view.places": "Lugares",
    "view.doctrines": "Doctrinas esenciales", "view.quotes": "Citas del AT en el NT", "view.memorize": "Memorizar", "view.plans": "Planes de lectura", "view.search": "Buscar", "view.missing": "¿Qué me falta?",
    "view.symbols": "Símbolos", "view.difficult": "Pasajes difíciles", "view.speeches": "Discursos de Hechos", "view.map": "Mapa", "view.trails": "Senderos temáticos", "view.bookmarks": "Marcadores",
    "action.listen": "Oír", "action.pause": "Pausar", "action.resume": "Reanudar", "action.stop": "Detener", "action.next": "Siguiente", "action.previous": "Anterior",
    "action.nextChapter": "Capítulo siguiente", "action.previousChapter": "Capítulo anterior", "action.nextVerse": "Versículo siguiente", "action.prevVerse": "Versículo anterior", "action.close": "Cerrar", "action.cancel": "Cancelar",
    "action.save": "Guardar", "action.print": "Imprimir", "action.markRead": "Marcar como leído", "action.highlightVerse": "Destacar versículo", "action.bookmarkVerse": "Marcar versículo", "action.search": "Buscar",
    "settings.language": "Idioma", "skip.chapterText": "Saltar al texto del capítulo", "skip.notes": "Saltar a las notas", "skip.controls": "Saltar a los controles", "aria.theme": "Cambiar tema", "aria.focus": "Activar o desactivar el modo de enfoque (solo texto)",
    "missing.title": "¿Qué más me falta?",
    "missing.translationTitle": "1. La elección de traducción (y su compromiso honesto)",
    "missing.verseCountTitle": "2. Por qué difieren los conteos de versículos (16 versículos)",
    "missing.lettersTitle": "3. Leer las cartas de atrás hacia adelante es normal",
    "missing.placesTitle": "4. Lugares y viajes que vale la pena imaginar",
    "missing.resourcesTitle": "5. Recursos gratuitos para seguir (reales, sin muro de pago para lo básico)",
    "missing.habitsTitle": "6. Hábitos que ayudan a recordar (la parte que la mayoría salta)",
    "missing.dataTitle": "7. Tus datos (copia de seguridad y restauración)",
    "missing.display": "Pantalla",
    "missing.hideArt": "Ocultar ilustraciones decorativas",
    "missing.exportBackup": "Exportar copia de seguridad (JSON)",
    "missing.exportJournal": "Exportar diario de estudio",
    "missing.tomorrowIcs": "Versículo de mañana (.ics)",
    "missing.progressCsv": "Progreso en CSV",
    "missing.ankiDeck": "Mazo Anki",
    "missing.exportDeck": "Exportar archivo de mazo",
    "missing.verseCard": "Imagen de tarjeta de versículo (usa la cita siguiente)",
    "missing.progressCard": "Imagen de tarjeta de progreso",
    "missing.tourAgain": "Repetir el recorrido",
    "missing.kidsChecklist": "Lista para niños (imprimible)",
    "missing.languageToggle": "Idioma: English / Español",
    "missing.rtlLayout": "Diseño de derecha a izquierda",
    "missing.visiting": "Visitar a alguien",
    "missing.sources": "Fuentes y citas",
    "missing.whatsNew": "Novedades",
    "missing.liteMode": "Modo lite (menos datos)",
    "missing.switchScanning": "Escaneo por interruptor",
    "missing.studyPacket": "Paquete de estudio (imprimible)",
    "missing.readerAgeGroup": "Perfil de edad del lector",
    "missing.readerAge": "Edad del lector (ajuste de comodidad, no control parental):",
    "missing.age69": "Edades 6-9",
    "missing.age1012": "Edades 10-12",
    "missing.age1317": "Edades 13-17",
    "missing.ageOff": "Edad: desactivada",
    "missing.importReferences": "Importar referencias",
    "missing.privacyNotices": "Privacidad y avisos",
    "missing.certificates": "Certificados",
    "missing.resetBook": "Restablecer un libro",
    "missing.pipReader": "Lector flotante (imagen en imagen)",
    "missing.importDeck": "Importar archivo de mazo",
    "missing.importBackup": "Importar copia de seguridad",
    "missing.mergeProgress": "Combinar con el progreso actual (conservar ambos)",
    "missing.confirmImport": "Confirmar importación",
    "missing.undoImport": "Deshacer última importación",
    "missing.copyCitationTitle": "Copiar cita de un pasaje",
    "missing.book": "Libro",
    "missing.chapter": "Capítulo",
    "missing.verses": "Versículos",
    "missing.citationBook": "Libro de la cita",
    "missing.citationChapter": "Capítulo de la cita",
    "missing.citationFirstVerse": "Primer versículo de la cita",
    "missing.citationLastVerse": "Último versículo de la cita",
    "missing.includeNotes": "Incluir notas",
    "missing.includeContext": "Incluir contexto",
    "missing.includeSources": "Incluir fuentes",
    "missing.copyCitation": "Copiar cita",
    "missing.downloadCitation": "Descargar cita (.txt)",
    "missing.citationPreview": "Vista previa de la cita",
    "notices.title": "Avisos",
    "notices.close": "Cerrar",
    "notices.intro": "Datos sencillos sobre cómo este lector trata tu lectura y tu dispositivo. Nada aquí es una promesa legal; cuando algo se decide en otro lugar, se indica.",
    "notices.privacyTitle": "Privacidad",
    "notices.privacyLead": "<b>Sin cuentas, sin analíticas, todo local.</b> Este lector no envía datos a ningún sitio: nada de lo que lees, destacas, marcas o escribes sale de este dispositivo. Una vez cargado, funciona por completo sin conexión y no hace solicitudes a servicios externos.",
    "notices.privacyBackup": "La única copia de tus notas y oraciones está en este dispositivo, salvo que exportes una copia tú mismo. Trata una copia descargada como un diario: puede contener tus oraciones, notas y datos de estudio.",
    "notices.privacyLinks": "Los enlaces opcionales a editoriales (solo si los activas) son navegación simple al sitio de la editorial, bajo sus propias condiciones. Ningún texto de editorial se descarga dentro de esta app.",
    "notices.dataTitle": "Tus datos",
    "notices.dataIntro": "Todo lo guardado vive en el almacenamiento local de este navegador, bajo claves que empiezan con <code>nt-atlas</code>. Las claves conocidas son:",
    "notices.dataPanel": "Para ver lo guardado ahora, con tamaños y conteos (nunca las palabras guardadas), abre la pestaña <b>¿Qué me falta?</b>: su panel de privacidad enumera cada clave en vivo. Su paquete de diagnóstico contiene solo conteos, tamaños, versión y datos del navegador.",
    "notices.dataErase": "<b>Borrar:</b> el botón <b>Borrar todo lo guardado por NT Atlas</b> de ese panel pide un segundo toque para confirmar, elimina las claves <code>nt-atlas</code> aquí y recarga la página para que nada en memoria las restaure. No puede borrar copias ya descargadas ni datos de otros sitios.",
    "notices.textTitle": "Texto y licencias",
    "notices.textBsb": "<b>Texto del lector — Berean Standard Bible (BSB).</b> El texto del Nuevo Testamento incluido es la BSB [BSB-2020 en Fuentes]. Su registro de fuente lo describe como libre para copiar y compartir tal como viene incluido; para un uso más amplio, consulta las condiciones de la editorial BSB.",
    "notices.textKjv": "<b>Versículos piloto de Comparar — King James Version (KJV).</b> Algunos versículos clave del piloto de Comparar usan texto KJV de dominio público [KJV-1611]. El texto completo KJV no viene incluido y no es el texto del lector.",
    "notices.textNotes": "<b>Notas y datos de estudio.</b> Las notas, resúmenes y datos de estudio son redacción breve y original [NTA-2026], informada por los comentarios citados por libro: se les acredita, no se les copia. Los términos griegos usan los números G de Strong solo como claves de referencia [STR-1890].",
    "notices.textLinks": "<b>Enlaces a editoriales.</b> Los enlaces a sitios de editoriales (solo cuando los activas) son solo navegación externa; ningún texto ESV, NRSVue ni de otra editorial viene incluido en esta app.",
    "notices.textSources": "Los registros completos de fuentes, con identificadores de cita estables, están en <b>Fuentes y bibliografía</b>, abierto desde la tarjeta de datos del lector.",
    "notices.accessTitle": "Accesibilidad",
    "notices.accessIntro": "Formas de facilitar la lectura que ofrece este lector:",
    "notices.accessTextSize": "Tamaño de texto ajustable, tres fuentes de lectura y temas como sepia, alto contraste y automático (seguir el sistema).",
    "notices.accessFocus": "Modo de enfoque (solo texto) y una regla de lectura que atenúa todos los versículos excepto el actual.",
    "notices.accessListen": "Escuchar: lectura en voz alta con la voz de tu dispositivo, para oír un capítulo sin usar las manos.",
    "notices.accessKeys": "Atajos de teclado para navegar por pestañas y versículos.",
    "notices.accessArt": "Ocultar el arte decorativo; también empieza oculto cuando tu dispositivo pide movimiento reducido, hasta que elijas lo contrario.",
    "notices.accessLite": "Modo lite para conexiones lentas o limitadas, escaneo por interruptor, diseño de derecha a izquierda y un selector de idioma English / Español.",
    "notices.contactTitle": "Contacto y comentarios",
    "notices.contactRoute": "Este lector no publica una dirección de contacto propia, por lo que no se imprime ninguna aquí. Para enviar comentarios, plantear una objeción de licencia o informar de un posible fallo de seguridad, usa la vía de contacto de <b>la página del proyecto donde encontraste este lector</b>.",
    "notices.contactSafe": "Por favor, no incluyas el texto de tus notas u oraciones en un informe. El paquete de diagnóstico de la pestaña <b>¿Qué me falta?</b> (solo conteos y tamaños) es seguro adjuntar. Aquí no se promete tiempo de acuse ni de resolución, porque ninguno se declara aquí.",
    "notices.key.v2": "almacén principal: tarjetas, favoritos, progreso de lectura, planes, oraciones, notas, preferencias de pantalla", "notices.key.v1": "almacén principal anterior, conservado solo para la migración",
    "notices.key.bookmarks-v1": "versículos marcados", "notices.key.highlights-v1": "color de destacado por versículo",
    "notices.key.prayers-v1": "copia de tus oraciones en el rastreador de oraciones", "notices.key.mnemonics": "tus trucos de memoria para los versículos",
    "notices.key.leech": "marcas de tarjetas difíciles por versículo", "notices.key.cloze": "tus frases de tipo cloze elegidas por versículo",
    "notices.key.mem-prefs": "preferencia del modo de memorización",
    "notices.key.preimport": "instantánea temporal retenida mientras se aplica una importación",
    "notices.key.care-checks": "marcas de la lista de cuidado y visitas",
    "notices.key.changelog-seen": "qué entrada de Novedades viste por última vez",
    "notices.key.kids-checks": "marcas de la lista imprimible para niños",
    "notices.key.lastbackup": "día en que exportaste tu última copia de seguridad",
    "notices.key.lastvisit": "día en que abriste el lector por última vez",
    "notices.key.lite-hinted": "si se mostró la sugerencia del modo lite",
    "notices.key.welcomed": "si se mostró la nota de bienvenida",
    "notices.key.lite-battery-hinted": "si se mostró la sugerencia de modo lite por batería baja",
    "notices.key.backup-snooze": "día hasta el próximo recordatorio de copia de seguridad",
    "notices.key.examen-seen": "si se mostró la introducción del examen",
    "read.chaptersSuffix": " cap.)", "read.chapterPrefix": "Capítulo ", "read.chapterReadSuffix": ", leído", "read.chapterNotReadSuffix": ", sin marcar como leído", "read.currentChapterSuffix": ", capítulo actual", "read.chapterRead": "Leído", "read.chapterNotRead": "Sin marcar como leído",
    "read.floatingReader": "Lector flotante", "read.packet": "Paquete", "read.copyChapter": "Copiar capítulo", "read.markedRead": "Marcado como leído", "read.removeReadMark": "Quitar marca de lectura", "read.markChapterAsRead": "Marcar capítulo como leído", "read.copyLink": "Copiar enlace",
    "read.voice": "Voz", "read.voiceAria": "Voz de lectura en voz alta", "read.defaultVoice": "Voz predeterminada", "read.speed": "Velocidad", "read.speedAria": "Velocidad de lectura en voz alta", "read.font": "Fuente", "read.fontAria": "Fuente de lectura",
    "read.fontSerif": "Serif", "read.fontSans": "Sans", "read.fontEasy": "Lectura fácil", "read.sizeLabel": "Tamaño", "read.sizeAria": "Tamaño del texto", "read.sizeSmall": "Pequeño", "read.sizeMedium": "Mediano",
    "read.sizeLarge": "Grande", "read.sizeXl": "Muy grande (28px)", "read.sizeXxl": "El más grande (32px)", "read.spacingPreset": "Ajuste de espaciado", "read.presetCustom": "Personalizado", "read.presetDefault": "Predeterminado", "read.presetRelaxed": "Relajado",
    "read.presetMaximum": "Espaciado máximo", "read.lineSpacing": "Espaciado entre líneas", "read.optCompact": "Compacto", "read.optStandard": "Estándar", "read.optLoose": "Amplio", "read.letterSpacing": "Espaciado entre letras", "read.optNormal": "Normal",
    "read.optWide": "Ancho", "read.optWidest": "El más ancho", "read.wordSpacing": "Espaciado entre palabras", "read.paragraphSpacing": "Espaciado entre párrafos", "read.columnWidth": "Ancho de columna", "read.optNarrow": "Estrecho", "read.backgroundTint": "Tono de fondo",
    "read.tintNone": "Ninguno", "read.tintWarm": "Cálido", "read.tintCool": "Frío", "read.backgroundTintAria": "Tono de fondo de lectura", "read.boldText": "Texto en negrita", "read.resetDefaults": "Restablecer valores predeterminados", "read.sleepTimer": "Temporizador de apagado", "read.sleepOff": "Desactivado",
    "read.sleep10": "10 min", "read.sleep20": "20 min", "read.sleep30": "30 min", "read.sleepEnd": "Fin del capítulo", "read.autoNext": "Siguiente capítulo automáticamente", "read.readingRuler": "Regla de lectura", "read.readingRulerAria": "Regla de lectura: atenuar los demás versículos",
    "read.printTextOnly": "Imprimir solo el texto", "read.easyRead": "Lectura fácil (piloto: Juan)", "read.easyReadAria": "Piloto de lectura fácil, solo Juan", "read.brailleMode": "Modo Braille",
    "read.brailleModeAria": "Modo Braille: diseño simple de un versículo por línea para lectores de pantalla y pantallas Braille refrescables", "read.compareKjv": "Comparar KJV",
    "read.compareKjvAria": "Piloto de comparación: mostrar la KJV (dominio público) junto a la BSB en los versículos piloto", "read.bookCovers": "Portadas de libros", "read.prevShort": "Ant.", "read.markShort": "Marcar", "read.readShort": "Leído", "read.listenFromHere": "Escuchar desde aquí", "read.nextShort": "Sig.", "read.floatingReaderAria": "Lector flotante: abrir el lector de imagen en imagen (solo navegadores basados en Chromium)", "read.floatingReaderTitle": "Lector flotante (imagen en imagen) - solo navegadores basados en Chromium; los navegadores no compatibles muestran un mensaje", "read.bookCoversTitle": "Portada para la impresión normal del capítulo (no para Imprimir solo el texto)", "read.highlightFocusedVersePre": "Destacar el versículo enfocado ", "read.bookmarkFocusedVersePre": "Marcar el versículo enfocado ",
    "read.listenFromVerse": "Escuchar desde el versículo ", "read.sectionAboutPre": " - unos ", "read.sectionMinSuffix": " min", "read.findInChapter": "Buscar en el capítulo", "read.findPlaceholder": "Palabra o frase", "read.prevMatch": "Coincidencia anterior", "read.nextMatch": "Coincidencia siguiente",
    "read.find": "Buscar", "read.contents": "Contenido", "read.sectionsAria": "Secciones de este capítulo", "read.verseLabel": "Versículo", "read.goToVerseAriaPre": "Ir al número de versículo, del 1 al ", "read.goToVerse": "Ir al versículo", "read.escClearsFind": "Esc cierra la búsqueda.",
    "read.currentSectionPre": "Sección actual: ", "read.currentSectionMid": ", versículos ", "read.currentSectionTo": " al ",
    "missing.scopeAllBackup": " — Todos los perfiles (todas las particiones, diario compartido, destacados y marcadores)", "missing.scopeAllEncrypted": " — Todos los perfiles (encriptado, mismo contenido)", "missing.scopeAllTomorrow": " — Todos los perfiles (mismo versículo de mañana; sin datos de perfil)", "missing.scopeAllVerseCard": " — Todos los perfiles (solo el pasaje; sin datos de perfil)", "missing.scopeAllImportFile": " — Todos los perfiles (todas las particiones del archivo)", "missing.scopeAllSuffix": " — Todos los perfiles", "missing.scopeAllMerge": " — Todos los perfiles (combina todas las particiones del archivo)", "missing.scopeAllDownloadCitation": " — Todos los perfiles (solo el pasaje incluido; sin datos de perfil)", "missing.impScope": "Alcance: Todos los perfiles: las opciones se aplican a todas las particiones de la copia", "missing.undoScope": " — Todos los perfiles (restaura toda la instantánea anterior)", "missing.includeSensitiveNotes": " Incluir notas sensibles (entradas privadas)", "missing.encPassphraseLabel": "Frase de paso de encriptado ", "missing.encPassphraseAria": "Frase de paso de la copia encriptada",
    "missing.importPassphraseLabel": "Frase de paso de importación (copias encriptadas) ", "missing.importPassphraseAria": "Frase de paso de importación de la copia", "missing.qrCode": "Código QR de este pasaje", "missing.impChapters": " Capítulos (marcas de lectura)", "missing.impFavs": " Versículos con estrella", "missing.impCards": " Progreso de tarjetas", "missing.impNotes": " Notas y diario", "missing.impNotesWhenDiffer": "Notas cuando ambos difieren: ", "missing.keepBoth": "Conservar ambos", "missing.keepMine": "Conservar lo mío", "missing.keepTheirs": "Conservar lo suyo", "missing.citationPlaceholder": "Elige un pasaje arriba para ver la cita.", "missing.compareTitle": "Comparar archivos de progreso", "missing.compareIntro": "Elige dos archivos de progreso compartido o de copia y compáralos lado a lado. Los archivos nunca salen de tu dispositivo, y comparar no importa ni cambia nada.", "missing.fileALabel": "Archivo A ", "missing.fileBLabel": "Archivo B ", "missing.cmpScope": "Alcance: un archivo de copia es de Todos los perfiles; un archivo de progreso compartido es de Solo este perfil. Comparar no importa nada.", "missing.scopeThisOnly": "Solo este perfil (",
    "missing.scopeJournalSuffix": ") para estrellas y notas por capítulo, más diario compartido, destacados y marcadores", "missing.scopePrefProfile": "(este perfil)", "missing.scopePrefDevice": "(todos los perfiles, este dispositivo)", "missing.webdavIntro": "<p class='muted'>Guarda una copia de tu progreso en tu propio servidor WebDAV y combínala aquí de nuevo en otro dispositivo. Tu contraseña se pide al sincronizar y nunca se guarda en esta página.</p>", "missing.webdavLoadingMsg": "WebDAV aún se está cargando: inténtalo en un momento.", "missing.webdavSyncFailPre": "Falló la sincronización WebDAV: ", "missing.webdavSettingsNotSavedPre": "Los ajustes de WebDAV no se guardaron: ", "missing.webdavSettingsNotSaved": "Los ajustes de WebDAV no se guardaron.", "missing.webdavSettingsSavedMsg": "Ajustes de WebDAV guardados. Tu contraseña nunca se guarda: la sincronización la pedirá.", "missing.webdavSettingsSavedToast": "Ajustes de WebDAV guardados", "missing.webdavDiscardFailPre": "La sincronización pendiente no se descartó: ", "missing.webdavDiscardedMsg": "Sincronización WebDAV pendiente descartada.", "missing.webdavTitle": "Sincronización WebDAV", "missing.webdavServerUrl": "URL del servidor", "missing.webdavUsername": "Usuario", "missing.webdavRemotePath": "Ruta remota",
    "missing.webdavSaveSettings": "Guardar ajustes", "missing.webdavSyncNow": "Sincronizar ahora", "missing.webdavPendingPre": "Hay una sincronización WebDAV pendiente: ", "missing.webdavRetry": "Reintentar", "missing.webdavDiscard": "Descartar", "missing.translationBody1": "<p>Esta aplicación usa la <b>Berean Standard Bible (BSB)</b>: inglés moderno, fácil de leer, traducida de los mejores manuscritos griegos (la familia del texto crítico NA28, la misma base que usan las traducciones académicas modernas). También es <b>libre de copiar y compartir</b>, y por eso cada versículo puede vivir en esta única carpeta sin conexión.</p>",
    "missing.translationBody2": "<p>Si quieres la traducción impresa más fiable, los académicos y las iglesias suelen citar la <b>ESV</b> (esencialmente literal, muy legible) y la <b>NRSVue</b> (el estándar académico, algo más formal). La <b>CSB</b> queda entre ambas. Tienen derechos de autor, así que su texto completo no puede incluirse aquí; léelas gratis por partes en BibleGateway o en la app YouVersion, y usa este archivo para el atlas sin conexión, la búsqueda y el trabajo de memoria. En la mayoría de los versículos, la BSB y la ESV dicen casi lo mismo.</p>",
    "missing.verseCountBody": "<p>Puede que tengas una Biblia con 7.957 versículos del Nuevo Testamento; esta traducción tiene <b>7.941</b>. La diferencia no son páginas perdidas. Los textos griegos impresos antiguos (Textus Receptus, detrás de la versión King James) incluyen unas 16 lecturas más largas que no tienen los manuscritos más antiguos: por ejemplo, un ángel que removía el agua en Juan 5:4, una breve oración añadida en Mateo 18:11 y el famoso «tres que dan testimonio en el cielo» en 1 Juan 5:7 (dentro del versículo 7, así que cambia la redacción, no el conteo). Las traducciones modernas siguen los manuscritos más antiguos y omiten o ponen entre corchetes esos pasajes. El final más largo de Marcos (16:9-20) y Juan 7:53-8:11 están incluidos aquí, como en la mayoría de las Biblias modernas. Nada doctrinal depende de ninguno de estos 16.</p>",
    "missing.lettersBody1": "<p>Las epístolas fueron cartas primero: saludos, agradecimientos, enseñanza principal y peticiones personales al final. Cuando una carta te confunda, pregunta: <b>¿quién la escribió, a quién, en qué dificultad y cuál es el punto principal?</b> Las fechas y la autoría de algunos libros (el autor de Hebreos no se nombra; la autoría de 2 Pedro se debate incluso entre académicos fieles) se dan aquí como intervalos honestos, no como certeza falsa. El desacuerdo entre buenos académicos es una característica de los datos, no un defecto.</p>", "missing.lettersBody2": "<p>En esta aplicación no hay comentarios por capítulo más allá de los encabezados de esquema de cada libro y su resumen académico. Para profundizar versículo a versículo, sigue los comentarios citados (Keener sobre las costumbres de fondo, Carson/Fee/Moo/France sobre el texto) en una biblioteca o aplicación.</p>",
    "missing.placesBody1": "<p><b>Jesús:</b> Belén (nacimiento), Nazaret (su ciudad, que lo rechazó, Lucas 4), Capernaúm (su base en Galilea), Jerusalén (el templo, la cruz). Galilea al norte, Judea al sur, Samaria en medio: el atajo que los judíos evitaban, y por eso las historias del samaritano tienen tanto peso.</p>", "missing.placesBody2": "<p><b>Pablo:</b> Damasco (su conversión), Antioquía (la primera iglesia que envió misioneros) y luego tres recorridos alrededor del mar Egeo (Galacia, Macedonia, Acaya), el naufragio (Hechos 27) y Roma. Lee Hechos 13-28 como un diario de viaje y las cartas encajan en sus paradas.</p>", "missing.resourceBsb": "<li><b>Berean.Bible / BibleHub</b>: este mismo texto BSB con el griego interlineal palabra por palabra y los números de Strong.</li>", "missing.resourceStep": "<li><b>STEP Bible (stepbible.org)</b>: herramienta académica gratuita con griego/hebreo y comentarios.</li>", "missing.resourceBlb": "<li><b>Blue Letter Bible</b>: entradas del léxico de Strong para las palabras griegas de la pestaña Memorizar.</li>",
    "missing.resourceWright": "<li><b>Vídeos y conferencias gratuitos de N. T. Wright y el IVP Background Commentary de Craig Keener</b> (en biblioteca o de compra) para las costumbres del siglo I detrás de cada pasaje.</li>", "missing.resourceYouVersion": "<li><b>App YouVersion Bible</b>: lectura y planes de audio gratuitos de la ESV/NRSVue/CSB.</li></ul>", "missing.resourcesNote": "<p class='muted'>Los resúmenes de comentarios de la pestaña Leer citan a académicos reales (Carson, Keener, Fee, France, Moo, Bock, Beale y otros), pero son resúmenes breves propios de esta aplicación. Consulta siempre los originales para un estudio que vayas a enseñar o publicar.</p>", "missing.habitEnding": "<li><b>Lee primero el final de la carta</b> (los saludos y las peticiones revelan la situación) y luego el capítulo 1.</li>", "missing.habitSentence": "<li><b>Un capítulo, una frase:</b> después de leer, di su punto principal en 10 palabras. Ayudan los encabezados de esquema de Leer.</li>", "missing.habitListen": "<li><b>Escucha mientras caminas:</b> el botón Escuchar lee el capítulo en voz alta con la voz de tu dispositivo.</li>",
    "missing.habitMemorize": "<li><b>Memoriza por libro:</b> termina el versículo clave de un libro (pestaña Memorizar) y sigue adelante. Marca versículos con la estrella mientras lees para crear tu propio mazo.</li>", "missing.habitBackup": "<li><b>Haz copia de tu progreso:</b> exporta abajo antes de cambiar de navegador o de teléfono.</li>", "missing.habitPrint": "<li><b>Imprimir:</b> esta página se imprime limpia (Ctrl+P): la navegación y los botones se ocultan, el texto del capítulo no.</li></ul>",
    "missing.dataIntro": "<p class='muted'>Las tarjetas, las estrellas, las marcas de lectura, los planes, las notas por capítulo y el diario viven solo en este navegador. Exporta una copia de seguridad, guárdala en un lugar seguro e impórtala en un dispositivo o navegador nuevo para restaurarla. Las exportaciones nuevas llevan suma de comprobación (formato 2); las copias antiguas sin formato también se importan. Marca Combinar para unir dos copias en lugar de sustituir: se conserva el progreso de ambos dispositivos y, por versículo, gana el horario de tarjetas más fuerte. Toda importación muestra primero una vista previa, y la instantánea de deshacer conserva el progreso exacto anterior a la importación hasta la siguiente. <b>Alcance:</b> Exportar copia de seguridad y Exportar copia encriptada son de <b>Todos los perfiles</b>: la partición de cada perfil (tarjetas, marcas de lectura, estrellas, notas por capítulo, oraciones, actividad, recientes, visitados), más el diario libre compartido y los ajustes, y las listas de destacados y marcadores de todo el dispositivo. Las copias también llevan, por partición, done, todayReviews, todayNew y freezesUsed, más los perfiles, mazos y customPlans compartidos y el puntero de reanudación de lectura (ui.resume). El diario de estudio, el CSV de progreso, el mazo de Anki, el archivo de mazo y la tarjeta de progreso son de <b>Solo este perfil</b> (el perfil activo indicado junto a cada botón), excepto que el diario de estudio también incluye el diario libre compartido, los destacados y los marcadores. Importar una copia se aplica a <b>Todos los perfiles</b> del archivo: el encabezado de la vista previa nombra el perfil destino y las particiones afectadas.</p>",
    "missing.displayHelp": "<p class='muted'>Oculta las ilustraciones decorativas, los puntos y las portadas para ahorrar atención (y, con Ahorro de datos activado, datos): el espacio que ocupan se conserva, así nada salta, y la impresión no cambia. El arte decorativo también empieza oculto cuando tu dispositivo pide movimiento reducido o Ahorro de datos, hasta que lo elijas aquí.</p>", "missing.citationHelp": "<p class='muted'>Texto plano y limpio para repartir: el pasaje con números de versículo, sus notas de sección, el contexto del capítulo y las fuentes citadas, sin la estructura de navegación de la aplicación.</p>", "missing.profilesIntro": "<div class='card' id='profilesCard'><h3>Perfiles</h3><p class='muted'>Progreso separado para cada persona que usa este dispositivo. Cambiar intercambia tarjetas, progreso de lectura, notas y oraciones; los ajustes permanecen compartidos. Los capítulos visitados y los conteos diarios también son por perfil; el texto del diario libre es compartido.</p>", "missing.profilesSwitchRow": "<p><label for='profileSwitch'>Perfil activo</label> <select id='profileSwitch' style='min-height:44px'>",
    "missing.profilesCreateGuest": "<p><label for='profileName'>Nombre del perfil nuevo</label> <input type='text' id='profileName' style='min-height:44px' maxlength='40'> <button type='button' class='btn' id='profileCreate' style='min-height:44px'>Crear perfil</button></p><p id='guestRow'><button type='button' class='btn' id='guestStart' style='min-height:44px'>Iniciar sesión de invitado</button> <button type='button' class='btn' id='guestEnd' style='min-height:44px'>Terminar sesión de invitado (descartar)</button> <span class='muted' id='guestState'></span> Los cambios de invitado se descartan al salir y nunca se guardan.</p></div>", "missing.prayerLoadCard": "<div class='card'><h3>Rastreador de oraciones</h3><p class='muted'>No se pudo cargar el rastreador de oraciones. Recarga la página e inténtalo de nuevo.</p></div>", "missing.mainProfile": "Principal", "missing.profileSwitched": "Perfil cambiado", "missing.profileNameFirst": "Nombra primero el perfil", "missing.profileCreatedPre": "Perfil creado: ", "missing.guestActiveMsg": "Sesión de invitado activa: los cambios se descartarán.", "missing.guestAlreadyActive": "La sesión de invitado ya está activa",
    "missing.guestStarted": "Sesión de invitado iniciada: no se guardará nada", "missing.guestNoneToEnd": "No hay sesión de invitado que terminar", "missing.guestDiscardConfirm": "¿Descartar todos los cambios de la sesión de invitado y restaurar tu progreso guardado?", "missing.guestEnded": "Sesión de invitado terminada: cambios de invitado descartados", "missing.checksumError": "el checksum no coincide: esta copia puede estar dañada o manipulada", "missing.encBackupNeedPass": "copia encriptada: introduce su frase de paso en el campo de frase de importación y vuelve a elegir el archivo", "missing.unsupportedFormatPre": "versión de formato de copia no compatible ", "missing.encEnterPassphraseShort": "introduce una frase de paso para la copia encriptada", "missing.secureContextError": "la copia encriptada necesita un contexto seguro (https o localhost): crypto.subtle no está disponible aquí", "missing.notEncBackup": "no es una copia encriptada de NT Atlas", "missing.encDecPassphraseNeed": "introduce la frase de paso de esta copia encriptada en el campo de frase de importación y vuelve a elegir el archivo",
    "missing.decryptBadParams": "falló el desencriptado: parámetros de copia encriptada no compatibles", "missing.decryptFailed": "falló el desencriptado: frase de paso incorrecta o copia dañada", "missing.corruptJsonPre": "JSON dañado o truncado (", "missing.notNtAtlasBackup": "no es una copia de NT Atlas: no se encontró el objeto de tarjetas", "missing.unknownError": "error desconocido", "missing.encDoneSensitive": "Copia encriptada descargada. AVISO: se incluyeron notas sensibles; las notas solo de este dispositivo nunca se incluyen en las copias: la frase de paso es la única protección. Úsala con cuidado.", "missing.encDone": "Copia encriptada descargada. Guarda la frase de paso: no se puede recuperar.", "missing.encFailPre": "Falló la copia encriptada: ", "missing.nothingDownloadedSuffix": ". No se descargó nada.", "missing.encEnterPassphraseMsg": "Introduce una frase de paso para exportar una copia encriptada. No se descargó nada.", "missing.encUnavailableMsg": "La copia encriptada no está disponible aquí: esta página necesita un contexto seguro (https o localhost) para WebCrypto. No se descargó nada.", "missing.encUnavailableToast": "Copia encriptada no disponible",
    "missing.encFailToast": "Falló la copia encriptada", "missing.backupDoneSensitive": "Copia descargada. AVISO: se incluyeron notas sensibles; las notas solo de este dispositivo nunca se incluyen en las copias, ni siquiera a tu petición explícita. Úsala con cuidado: no compartas este archivo.", "missing.backupDone": "Copia descargada.", "missing.journalUnavailable": "La exportación del diario de estudio no está disponible. Recarga la página e inténtalo de nuevo.", "missing.journalDoneSensitive": "Diario de estudio descargado. AVISO: se incluyeron notas sensibles; las notas solo de este dispositivo nunca se incluyen en copias ni exportaciones de diario, ni siquiera a tu petición explícita. Úsala con cuidado: no compartas este archivo.", "missing.journalDone": "Diario de estudio descargado.", "missing.journalFail": "No se pudo descargar el diario de estudio.", "missing.icsDone": "Calendario del versículo de mañana descargado.", "missing.icsFail": "No se pudo crear el archivo de calendario.", "missing.csvDone": "CSV de progreso descargado.", "missing.csvFail": "No se pudo crear el CSV.", "missing.ankiDone": "Mazo de Anki descargado.",
    "missing.deckFail": "No se pudo crear el archivo de mazo.", "missing.deckDone": "Archivo de mazo descargado.", "missing.deckIncludeHook": "Incluir ganchos personales", "missing.deckIncludeImageCue": "Incluir pistas de imagen", "missing.deckImportedPre": "Mazo importado: ", "missing.deckImportedMid": " añadidas, ", "missing.deckImportedSuffix": " omitidas.", "missing.deckUnreadable": "No se pudo leer ese archivo de mazo.", "missing.importFailedPre": "Falló la importación: ", "missing.nothingChangedSuffix": ". No se cambió nada.", "missing.checksumToast": "Copia rechazada: el checksum no coincide", "missing.importedSuffix": " (importado)", "missing.importedJournalSep": "\n\n--- copia de seguridad importada ---\n", "missing.impModeReplace": "Modo: sustituir el progreso actual por esta copia.", "missing.impModeMerge": "Modo: combinar con el progreso actual (conservar ambos).", "missing.cardsPre": "Tarjetas: ", "missing.countsReplaceSuffix": " en la copia (sustituir).", "missing.cardsNewMid": " nuevas, ", "missing.countsMergeSuffix": " combinadas.", "missing.moreSuffix": " más)", "missing.cardConflictMinePre": " (mío vence ", "missing.cardConflictRepMid": "/rep ", "missing.cardConflictVsPre": " frente a copia vence ", "missing.chaptersPre": "Capítulos: ",
    "missing.newReadMarks": " marca(s) de lectura nueva(s)", "missing.readMarksDifferMid": " marca(s) de lectura difieren (", "missing.starredPre": "Versículos con estrella: ", "missing.newSuffix": " nuevos", "missing.alreadyPresent": " ya presentes", "missing.schedConflictsSuffix": " conflicto(s) de programación", "missing.cardConflictPre": "  Conflicto de tarjeta: ", "missing.moreCardConflictsSuffix": " más conflictos de tarjeta)", "missing.notesPre": "Notas: ", "missing.newChapterNotes": " nota(s) de capítulo nueva(s)", "missing.differingNotesMid": " capítulo(s) con notas distintas (", "missing.journalDiffers": "; el texto del diario difiere en ambos lados", "missing.journalIncluded": "; diario incluido", "missing.conflictsPre": "Conflictos que requieren elección: ", "missing.conflictsSuffix": ". Desmarca una sección arriba para omitirla (conserva lo tuyo); las opciones de notas se aplican donde difieren ambos lados.", "missing.cardSchedConflicts": "Conflictos de programación de tarjetas", "missing.chapterNoteConflictsLabel": "Conflictos de notas por capítulo",
    "missing.mergeKeepsLine": "Combinar conserva la programación de tarjetas más fuerte por versículo; las notas de ambos lados se conservan (el texto duplicado se añade con un sufijo (importado)).", "missing.importPreviewTitle": "Vista previa de importación", "missing.chaptersMarkedPre": "Capítulos marcados: ", "missing.chapterNotesMid": " | Notas por capítulo: ", "missing.favouritesMid": " | Favoritos: ", "missing.journalNotesPre": " | Notas del diario: ", "missing.yesWord": "sí", "missing.noneWord": "ninguna", "missing.currentProgressPre": "Progreso actual que se sustituirá: ", "missing.curCardsSep": " tarjetas | ", "missing.curChaptersSep": " capítulos marcados | ", "missing.curNotesSuffix": " notas por capítulo. Las secciones omitidas conservan lo tuyo.", "missing.snapshotWarning": "Aviso: no se pudo guardar una instantánea de deshacer (almacenamiento lleno o bloqueado), así que esta importación no se puede deshacer.", "missing.activeBecomesPre": "Tras sustituir, el perfil activo será: ", "missing.targetProfilePre": "Perfil destino: ", "missing.targetProfileSuffix": " (activo en este dispositivo) — Alcance: Todos los perfiles",
    "missing.partitionsPre": "Particiones afectadas: ", "missing.everyPartition": "todas las particiones de perfiles de la copia", "missing.mergedPerProfile": " (combinado por perfil; el perfil activo permanece)", "missing.replacedPerProfile": " (sustituido por perfil)", "missing.partitionsSuffix": "; el diario compartido, los ajustes y los destacados/marcadores laterales son de todo el dispositivo, no por perfil.", "missing.droppedWarningPre": "Aviso: sustituir eliminará los perfiles actuales ausentes de esta copia: ", "missing.backupMergedMsg": "Copia combinada con tu progreso actual y guardada.", "missing.backupImportedMsg": "Copia importada y guardada. Tema y fuente reaplicados.", "missing.importSaveFailMsg": "Importado en memoria, pero falló el guardado: mira el aviso de arriba.", "missing.backupMergedToast": "Copia combinada", "missing.backupImportedToast": "Copia importada", "missing.nothingToUndo": "Nada que deshacer: no se guarda instantánea anterior a una importación.",
    "missing.undoConfirm": "¿Deshacer la última importación? El progreso actual se sustituirá por la instantánea anterior. El progreso hecho desde la importación se guardará como nueva instantánea de deshacer.", "missing.undoneMsg": "Importación deshecha: progreso anterior restaurado. Tu progreso posterior es ahora la instantánea de deshacer.", "missing.undoneSaveFailMsg": "Importación deshecha en memoria, pero falló el guardado: se conservó la instantánea de deshacer. Mira el aviso de arriba.", "missing.undoneToast": "Importación deshecha", "missing.mergeNotesHint": "El modo Combinar conserva las notas de ambos lados, así que «conservar el suyo» no está disponible.", "missing.importCancelled": "Importación cancelada. No se cambió nada.", "missing.fileTooBig": "Falló la importación: el archivo supera los 2 MB. No se cambió nada.", "missing.reviewPreviewMsg": "Revisa la vista previa de importación y luego confirma o cancela. Aún no se ha cambiado nada.", "missing.citationLoadFail": "La exportación de la cita no se cargó. Comprueba tu conexión y recarga.", "missing.enterValidPassage": "Introduce un pasaje válido (que existan ese capítulo y esos versículos) para crear una cita.",
    "missing.citationCopiedMsg": "Cita copiada al portapapeles.", "missing.citationCopyFail": "No se pudo copiar: comprueba el pasaje e inténtalo de nuevo.", "missing.citationCopiedToast": "Cita copiada", "missing.citationDownloadedMsg": "Cita descargada.", "missing.citationDownloadFail": "No se pudo descargar: comprueba el pasaje e inténtalo de nuevo.", "missing.citationDownloadedToast": "Cita descargada", "missing.artToggleUnavailable": "El interruptor de arte no está disponible. Recarga la página e inténtalo de nuevo.", "missing.artHiddenMsg": "Arte decorativo oculto. Tu elección se guarda.", "missing.artShownMsg": "Arte decorativo visible. Tu elección se guarda.", "missing.prayerLoadFailMsg": "No se pudo cargar el rastreador de oraciones.", "missing.progressFileFallback": "Archivo de progreso", "missing.notProgressFileDetail": "no es un archivo de progreso: no se encontraron campos de capítulos, destacados ni tarjetas", "missing.notProgressFile": "no es un archivo de progreso", "missing.cmpChaptersRead": "Capítulos leídos", "missing.cmpStarred": "Versículos con estrella", "missing.cmpCards": "Tarjetas", "missing.cmpCardsDue": "Tarjetas vencidas",
    "missing.cmpCardsReviewed": "Tarjetas repasadas", "missing.cmpMastered": "Dominadas", "missing.cmpDifference": "</th><th scope='col'>Diferencia (B - A)</th></tr></thead><tbody>", "missing.cmpTableHead": "<table><thead><tr><th scope='col'>Progreso</th><th scope='col'>", "missing.fileA": "Archivo A", "missing.fileB": "Archivo B", "missing.filePre": "Archivo ", "missing.fileCouldNotReadMid": " no se pudo leer: ", "missing.nothingImportedSuffix": ". No se importó ni cambió nada.", "missing.cmpChoose": "Elige dos archivos de progreso para comparar.", "missing.cmpTooBig": "Ese archivo supera los 2 MB: elige un archivo de progreso más pequeño. No se importó ni cambió nada.", "missing.cmpUnreadable": "No se pudieron leer esos archivos. No se importó ni cambió nada.", "missing.loadingToast": "Cargando… inténtalo en un momento",
    "memorize.allCaughtUp": "Todo al día", "memorize.allCaughtUpMeta": "Vuelve cuando venza la próxima tarjeta, o repasa igualmente las más débiles.", "memorize.allDecks": "Todos los mazos", "memorize.allTags": "Todas las etiquetas", "memorize.autoAdvancePause": "Pausa para avanzar automáticamente", "memorize.builtInMid": " incorporados + versículos destacados). ", "memorize.card": "Tarjeta", "memorize.cardTagsAria": "Etiquetas de la tarjeta, separadas por comas", "memorize.cardType": "Tipo de tarjeta", "memorize.checkMyWords": "Comprobar mis palabras", "memorize.chooseDeckDelete": "Elige un mazo personalizado en el filtro de mazos de arriba y luego bórralo. Sus tarjetas pasan al mazo principal.", "memorize.chooseVerseAria": "Elige un versículo", "memorize.clozeHint": "Pista del hueco", "memorize.clozeTitle": "Tarjetas de hueco e inversas", "memorize.comebackCapLabel": "Limitar la sesión de hoy a",
    "memorize.comebackCapNote": " tarjetas (tras 7+ días sin actividad: primero las más fáciles/nuevas, el resto repartido en los días siguientes, nada se borra). ", "memorize.comebackMode": "Modo vuelta", "memorize.dailyLimitsTitle": "Límites diarios y vuelta", "memorize.daysSuffix": " día(s)", "memorize.deck": "Mazo ", "memorize.deckAria": "Filtrar la sesión por mazo", "memorize.deckPre": "Mazo: <b>", "memorize.deleteSelectedDeck": "Borrar el mazo seleccionado", "memorize.doneForToday": "Hecho por hoy", "memorize.downloadJournal": "Descargar diario por fecha (.md)", "memorize.dueNowPre": "Vence ahora: <b>", "memorize.dueSuffix": " por vencer", "memorize.editHook": "Editar gancho", "memorize.gradeAgain": "Otra vez", "memorize.gradeEasy": "Fácil", "memorize.gradeGood": "Bien", "memorize.gradeHard": "Difícil", "memorize.greekNum": "G#", "memorize.greekTitle": "Palabras griegas que vale la pena conocer", "memorize.hearFirstWords": "Oír las primeras palabras",
    "memorize.hintFirst": "Pista primero", "memorize.hooksTitle": "Ganchos de memoria que realmente quedan", "memorize.imageCue": "Pista de imagen", "memorize.journalAria": "Diario", "memorize.journalPlaceholder": "¿Qué te impactó hoy? Una pregunta para retomar...", "memorize.journalTitle": "Tu diario (privado, solo en este navegador)", "memorize.leechTitle": "Lista de sanguijuelas - versículos tercos", "memorize.makeClozeCard": "Crear tarjeta de hueco", "memorize.masteredPre": "</b>. Dominadas (3+ aciertos seguidos): <b>", "memorize.means": "Significa", "memorize.minSuffix": " min", "memorize.modeCloze": "Rellenar huecos (versículo con hueco)", "memorize.modeForward": "Directa (referencia al versículo)", "memorize.modeReverse": "Inversa (versículo a referencia)", "memorize.moveCardToDeckAria": "Mover esta tarjeta al mazo", "memorize.moveToDeck": "Mover al mazo ", "memorize.nameDeckFirst": "Primero nombra el mazo", "memorize.newCardsPerDay": "Tarjetas nuevas por día:", "memorize.newDeck": "Mazo nuevo",
    "memorize.newDeckName": "Nombre del mazo nuevo", "memorize.next7Title": "Próximos 7 días", "memorize.noCardsYet": "Aún no hay tarjetas. Destaca un versículo mientras lees.", "memorize.noLimitNote": " (0 = sin límite). ", "memorize.nothingDue": "Nada vence ahora. ", "memorize.openPassageInRead": "Abrir un pasaje en Leer", "memorize.pressStart": "Pulsa empezar.", "memorize.quizTitle": "Cuestionario: libros, grupos, enseñanzas y personas", "memorize.resume": "Reanudar", "memorize.revealVerse": "Mostrar versículo", "memorize.reversePractice": "Practicar inversa", "memorize.reviewsPerDay": "Repasos por día:", "memorize.reviewWeakestAnyway": "Repasar el más débil igualmente", "memorize.saved": "Guardado.", "memorize.saveJournal": "Guardar diario", "memorize.saveLimits": "Guardar límites", "memorize.saveTag": "Guardar etiqueta",
    "memorize.sessionNote": "Repetición espaciada: notas Otra vez/Difícil/Bien/Fácil, pasos de aprendizaje para tarjetas nuevas e intervalos aproximados cerca del mediodía. Guardado solo en este navegador. ", "memorize.sessionTag": "Etiqueta de la sesión ", "memorize.sessionTagAria": "Filtrar la sesión por etiqueta", "memorize.showAnswer": "Mostrar respuesta", "memorize.split": "Dividir", "memorize.suspend": "Suspender", "memorize.tag": "Etiqueta", "memorize.tagPlaceholder": "p. ej., Sermón, Niños", "memorize.tenMin": "10 min", "memorize.title": "Memoriza lo que más importa", "memorize.today": "Hoy", "memorize.typeTestTitle": "Pruébate: escribe el versículo", "memorize.typeVerseAria": "Escribe el versículo de memoria", "memorize.typeVersePlaceholder": "Escribe el versículo aquí...", "memorize.unsplit": "No dividir", "memorize.versesMid": " versículos</b> (", "memorize.weeklyGoalLabel": "Meta semanal (días activos):", "memorize.word": "Palabra", "memorize.alreadyListening": "Ya se está escuchando", "memorize.phraseToBlankPre": "Frase para dejar en blanco en ", "memorize.phraseToBlankPost": " (déjala vacía para elegir automáticamente):", "memorize.movedToPre": "Movido a ", "memorize.deckFallback": "mazo", "memorize.dailyLimitToast": "Límite diario alcanzado — la sesión de hoy terminó. Sube el límite en Límites diarios abajo.", "memorize.recallThenReveal": "(Recuerda, luego revela)", "memorize.newCardRecallFirst": "Tarjeta nueva. Recuérdala primero y luego califícate con honestidad.", "memorize.weeklyGoalPre": "Meta semanal: <b>", "memorize.weeklyGoalOf": " de ", "memorize.weeklyGoalDaysMid": " días</b> en los últimos 7 días", "memorize.weeklyGoalMet": " (cumplida)", "memorize.streakFreezesPre": ". Congelaciones de racha: <b>", "memorize.streakLeft": " restantes</b> (", "memorize.streakUsedSuffix": " usadas; gana 1 por cada 7 días activos, se aplica automáticamente tras un día perdido; máximo 2 guardadas).", "memorize.clozeBody": "El hueco oculta una frase clave (la eliges tú, o elegimos automáticamente las mismas 1-2 palabras de contenido cada vez para un versículo, nunca su primera palabra); toca Pista del hueco en la tarjeta para revelar la frase que falta. La inversa muestra el texto del versículo y pregunta la referencia; ambas se califican en el mismo programa.", "memorize.leechEmpty": "Ningún versículo ha fallado tres veces seguidas. Las tarjetas que fallan 3 veces seguidas aparecen aquí como sanguijuelas.", "memorize.forecastTotalPre": "<p><b>Carga total en los próximos 7 días: ", "memorize.forecastNote": "</b> <span class='muted'>(las tarjetas nuevas sin introducir no se cuentan; lo vencido cuenta como Hoy)</span></p>", "memorize.kidsSkippedSuffix": " versículos son demasiado largos para el modo Niños (12 palabras o menos) y fueron omitidos.", "memorize.kidsLimitPre": "Modo Niños: las tarjetas nuevas se limitan a versículos cortos (", "memorize.kidsLimitSuffix": " palabras o menos).", "memorize.streakPre": "Racha: ", "memorize.streakMid": " - después de una nota Bien, la próxima espera es de aproximadamente ", "memorize.streakSuffix": " día(s).", "memorize.nextWaitPre": "La próxima espera es de aproximadamente ", "memorize.nextWaitSuffix": " día(s) después de una nota Bien.", "minors.kidsNewCardBlockPre": "Modo Niños: las tarjetas nuevas se limitan a versículos cortos (", "minors.kidsNewCardBlockMid": " palabras o menos); este versículo tiene ", "minors.kidsNewCardBlockSuffix": " palabras.", "prayer.addRequest": "Añadir petición de oración", "prayer.prayedToday": "Orado hoy", "prayer.markAnswered": "Marcar como respondida", "prayer.reopen": "Reabrir", "prayer.private": "Privada", "prayer.delete": "Eliminar", "prayer.person": "Persona", "prayer.personAria": "Persona por quien oras", "prayer.personPlaceholder": "Nombre", "prayer.request": "Petición", "prayer.requestAria": "Petición de oración"
    , "diag.eraseAll": "Borrar todo lo guardado por NT Atlas", "diag.eraseArm": "Toca de nuevo para borrar todo", "diag.copyDiagnostics": "Copiar diagnóstico", "diag.downloadDiagnostics": "Descargar diagnóstico", "diag.downloadEvidence": "Descargar paquete de evidencia", "diag.verifyBundledText": "Verificar texto incluido", "diag.storageKeyHeader": "Clave de almacenamiento", "diag.whatItHoldsHeader": "Qué contiene", "diag.hereNowHeader": "Aquí, ahora"
  }
};

function i18nUi() {
  NTApp.S = NTApp.S || {};
  if (!NTApp.S.ui || typeof NTApp.S.ui !== "object") NTApp.S.ui = {};
  return NTApp.S.ui;
}
function validLang(code) {
  return typeof code === "string" && LANG_RE.test(code);
}
function currentLang() {
  var ui = NTApp.S && NTApp.S.ui;
  var code = ui && validLang(ui.lang) ? ui.lang : "en";
  return code;
}
function hasEn(key) {
  return Object.prototype.hasOwnProperty.call(NTApp.STRINGS.en, key);
}
function lookupLang(lang, key) {
  var dict = NTApp.STRINGS[lang];
  if (dict && Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
  var base = String(lang).split("-")[0];
  if (base !== lang) {
    dict = NTApp.STRINGS[base];
    if (dict && Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
  }
  return undefined;
}
function t(key) {
  if (typeof key !== "string" || !key) return key;
  var v = lookupLang(currentLang(), key);
  if (v !== undefined) return v;
  v = lookupLang("en", key);
  return v !== undefined ? v : key;
}
function isRtlLang(code) {
  var c = typeof code === "string" && code ? code : currentLang();
  var base = c.toLowerCase().split("-")[0];
  return NTApp.RTL_LANGS.indexOf(base) >= 0;
}
function docEl() {
  return (typeof document !== "undefined" && document.documentElement) || null;
}
function setRootAttr(root, name, val) {
  try { if (root.setAttribute) root.setAttribute(name, val); } catch (e) { /* mock/odd DOM */ }
  try { root[name] = val; } catch (e) { /* read-only mock */ }
}
function applyDir() {
  var root = docEl();
  if (!root) return "ltr";
  var ui = NTApp.S && NTApp.S.ui && typeof NTApp.S.ui === "object" ? NTApp.S.ui : {};
  var lang = validLang(ui.lang) ? ui.lang : "en";
  var dir = ui.rtl || (ui.rtl === undefined && isRtlLang(lang)) ? "rtl" : "ltr";
  setRootAttr(root, "dir", dir);
  setRootAttr(root, "lang", lang);
  return dir;
}
function elId(el) {
  if (!el) return "";
  if (el.id) return el.id;
  return el.getAttribute ? el.getAttribute("id") || "" : "";
}
function elAttr(el, name) {
  if (el.getAttribute) return el.getAttribute(name);
  var ds = name === "data-view" ? "view" : name === "data-i18n-aria" ? "i18nAria" : "i18n";
  return el.dataset ? el.dataset[ds] : null;
}
function labelTarget(el) {
  /* Post-decorateTabs tabs are icon + <span>label</span> + badge: write
     only the first span so the icon and memorize badge survive. */
  if (el.getAttribute && el.getAttribute("data-view") && el.querySelector) {
    var span = el.querySelector("span");
    if (span) return span;
  }
  return el;
}
function applyKnownKey(el, key) {
  if (!el || typeof key !== "string" || !hasEn(key)) return false;
  if (elId(el) === "speakBtn" || elId(el) === "listenBarBtn" || elId(el) === "themeBtn") return false;
  labelTarget(el).textContent = t(key);
  return true;
}
function applyAriaKey(el, key) {
  if (!el || typeof key !== "string" || !hasEn(key)) return false;
  if (elId(el) === "speakBtn" || elId(el) === "listenBarBtn" || elId(el) === "themeBtn") return false;
  try {
    if (el.setAttribute) el.setAttribute("aria-label", t(key));
    else el["aria-label"] = t(key);
  } catch (e) { return false; }
  return true;
}
function applyChromeI18n() {
  if (typeof document === "undefined" || !document.querySelectorAll) return 0;
  var n = 0;
  Array.prototype.forEach.call(document.querySelectorAll("#tabs [data-view]"), function (b) {
    if (applyKnownKey(b, "view." + (elAttr(b, "data-view") || ""))) n++;
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-i18n]"), function (el) {
    if (elAttr(el, "data-view")) return;
    if (applyKnownKey(el, elAttr(el, "data-i18n"))) n++;
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-aria]"), function (el) {
    if (applyAriaKey(el, elAttr(el, "data-i18n-aria"))) n++;
  });
  return n;
}
function applyChromeStrings() { return applyChromeI18n(); }
function setLang(code) {
  if (!validLang(code)) return false;
  i18nUi().lang = code;
  if (NTApp.persist) NTApp.persist();
  applyDir();
  applyChromeI18n();
  try { if (typeof NTApp.onLangChange === "function") NTApp.onLangChange(code); } catch (e) { /* sheet re-render must not break setLang */ }
  return true;
}
function initI18n() {
  applyDir();
  applyChromeI18n();
}
function i18nToggleTarget(target) {
  return target && target.closest ? target.closest("[data-lang-toggle], [data-rtl-toggle]") : null;
}
function i18nToggleLang() {
  var next = NTApp.S.ui.lang === "es" ? "en" : "es";
  if (NTApp.setLang) NTApp.setLang(next);
  if (NTApp.toast) NTApp.toast(next === "es" ? "Language: Español (chrome labels)" : "Language: English");
}
function i18nToggleRtl() {
  NTApp.S.ui.rtl = !NTApp.S.ui.rtl;
  if (NTApp.persist) NTApp.persist();
  if (NTApp.applyDir) NTApp.applyDir();
  if (NTApp.toast) NTApp.toast(NTApp.S.ui.rtl ? "Right-to-left layout on" : "Left-to-right layout on");
}
function onI18nToggle(e) {
  var t = i18nToggleTarget(e.target);
  if (!t || !NTApp.S) return;
  NTApp.S.ui = NTApp.S.ui || {};
  if (t.hasAttribute("data-lang-toggle")) i18nToggleLang();
  else i18nToggleRtl();
}
function wireI18nBoot() {
  if (typeof document !== "undefined") {
    if (document.body) initI18n();
    else if (document.addEventListener) document.addEventListener("DOMContentLoaded", initI18n);
  }
}
function wireI18nToggles() {
  if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("click", onI18nToggle);
}

NTApp.t = t;
NTApp.getLang = currentLang;
NTApp.setLang = setLang;
NTApp.isRtlLang = isRtlLang;
NTApp.applyDir = applyDir;
NTApp.applyChromeStrings = applyChromeStrings;
NTApp.applyChromeI18n = applyChromeI18n;

wireI18nBoot();
/* Missing-view toggles (parent wiring): language cycles en/es; RTL flips dir. */
wireI18nToggles();
