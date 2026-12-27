"use strict";
/* "What am I missing?" view: translation honesty, text notes, reading letters, places, free resources, habits, and data export/import. UI copy is routed via mT(key,enFallback)/data-i18n (missing.* in i18n.js); excluded as needing none: example-format placeholders (WebDAV example URL), file-format strings (download filenames, nt-atlas/format/crypto ids, option values), data-supplied names. */
window.NTApp = window.NTApp || {};
function section(title, bodyHtml) {
  return "<div class='card'><h3>" + title + "</h3>" + bodyHtml + "</div>"; } function mT(key, fb) { if (typeof NTApp.t !== "function") return fb; var v = NTApp.t(key); return v && v !== key ? v : fb; }
function translationCard() {
  return section("<span data-i18n='missing.translationTitle'>1. The translation choice (and its honest trade-off)</span>",
    mT("missing.translationBody1","<p>This app uses the <b>Berean Standard Bible (BSB)</b>: modern English, easy to read, translated from the best Greek manuscripts (the NA28 critical text family, the same base used by modern scholarly translations). It is also <b>free to copy and share</b>, which is why every verse can live in this one offline folder.</p>") +
    mT("missing.translationBody2","<p>If you want the most trusted print translation, scholars and churches most often name the <b>ESV</b> (essentially literal, very readable) and the <b>NRSVue</b> (the scholarly standard, slightly more formal). The <b>CSB</b> sits between them. Those are copyrighted, so their full text cannot be bundled here; read them free in portions at BibleGateway or in the YouVersion app, and use this file for the offline atlas, search and memory work. For most verses BSB and ESV say nearly the same thing.</p>")); }
function verseCountCard() {
  return section("<span data-i18n='missing.verseCountTitle'>2. Why verse counts differ (16 verses)</span>",
    mT("missing.verseCountBody","<p>You may own a Bible with 7,957 New Testament verses; this translation has <b>7,941</b>. The difference is not missing pages. Older printed Greek texts (Textus Receptus, behind the King James) include about 16 longer readings that the oldest manuscripts do not have: for example an angel stirring the water in John 5:4, a short prayer added in Matthew 18:11, and the famous 'three that bear record in heaven' at 1 John 5:7 (inside verse 7, so it changes wording, not the count). Modern translations follow the older manuscripts and drop or bracket those spots. Mark's longer ending (16:9-20) and John 7:53-8:11 are included here, as in most modern Bibles. Nothing doctrinal hinges on any of these 16.</p>")); }
function lettersCard() {
  return section("<span data-i18n='missing.lettersTitle'>3. Reading the letters back-to-front is normal</span>",
    mT("missing.lettersBody1","<p>The epistles were letters first: greetings, thanks, main teaching, personal requests at the end. When a letter confuses you, ask: <b>Who wrote it, to whom, in what trouble, and what is the one main point?</b> Dates and authorship for a few books (Hebrews' author is unnamed; 2 Peter is debated even among faithful scholars) are honestly ranges here, not fake certainty. Disagreement among good scholars is a feature of the data, not a bug.</p>") +
    mT("missing.lettersBody2","<p>Per-chapter commentary does not exist in this app beyond each book's outline headings and scholar summary. For verse-by-verse depth, follow the named commentaries (Keener on background customs, Carson/Fee/Moo/France on the text) in a library or app.</p>")); }
function placesCard() {
  return section("<span data-i18n='missing.placesTitle'>4. Places and journeys worth picturing</span>",
    mT("missing.placesBody1","<p><b>Jesus:</b> Bethlehem (birth), Nazareth (hometown that rejected him, Luke 4), Capernaum (his Galilee base), Jerusalem (temple, cross). Galilee in the north, Judea in the south, Samaria in between: the shortcut Jews avoided, which is why the Samaritan stories land.</p>") +
    mT("missing.placesBody2","<p><b>Paul:</b> Damascus (conversion), Antioch (first church that sent missionaries), then three loops around the Aegean (Galatia, Macedonia, Achaia), shipwreck (Acts 27), Rome. Read Acts 13-28 as a travel diary and the letters slot into its stops.</p>")); }
function resourcesCard() {
  return section("<span data-i18n='missing.resourcesTitle'>5. Free next-step resources (real, no paywall for basics)</span>",
    "<ul>" +
    mT("missing.resourceBsb","<li><b>Berean.Bible / BibleHub</b>: this same BSB text with interlinear Greek word-by-word and Strong's numbers.</li>") +
    mT("missing.resourceStep","<li><b>STEP Bible (stepbible.org)</b>: free scholarly tool with Greek/Hebrew and commentaries.</li>") +
    mT("missing.resourceBlb","<li><b>Blue Letter Bible</b>: Strong's lexicon entries for the Greek words in the Memorize tab.</li>") +
    mT("missing.resourceWright","<li><b>N.T. Wright's free videos/lectures and Craig Keener's IVP Background Commentary</b> (library or purchase) for first-century customs behind each passage.</li>") +
    mT("missing.resourceYouVersion","<li><b>YouVersion Bible App</b>: ESV/NRSVue/CSB free reading and audio plans.</li></ul>") +
    mT("missing.resourcesNote","<p class='muted'>Commentary summaries in the Read tab point to real scholars (Carson, Keener, Fee, France, Moo, Bock, Beale and others) but are this app's own short summaries. Always check the originals for study you will teach or publish.</p>")); }
function habitsCard() {
  return section("<span data-i18n='missing.habitsTitle'>6. Habits that make it stick (the part most people skip)</span>",
    "<ul>" +
    mT("missing.habitEnding","<li><b>Read the letter's ending first</b> (greetings and requests reveal the situation), then chapter 1.</li>") +
    mT("missing.habitSentence","<li><b>One chapter, one sentence:</b> after reading, say its main point in 10 words. The outline headings in Read help.</li>") +
    mT("missing.habitListen","<li><b>Listen while you walk:</b> the Listen button reads the chapter aloud with your device voice.</li>") +
    mT("missing.habitMemorize","<li><b>Memorize by book:</b> finish one book's key verse (Memorize tab), then move on. Star verses while reading to grow your own deck.</li>") +
    mT("missing.habitBackup","<li><b>Back up your progress:</b> export below before changing browsers or phones.</li>") +
    mT("missing.habitPrint","<li><b>Print:</b> this page prints cleanly (Ctrl+P): navigation and buttons are hidden, chapter text is not.</li></ul>")); }
function dataCard() {
  return section("<span data-i18n='missing.dataTitle'>7. Your data (backup and restore)</span>",
    mT("missing.dataIntro","<p class='muted'>Cards, stars, read marks, plans, chapter notes and journal live only in this browser. Export a backup file, keep it somewhere safe, and import it on a new device or browser to restore. New exports are checksummed (format 2); older raw backups still import. Tick Merge to combine two backups instead of replacing: progress from both devices is kept, and the stronger flashcard schedule wins per verse. Every import shows a preview first, and undo snapshot keeps the exact pre-import progress until the next import. <b>Scope:</b> Export backup and Export encrypted backup are <b>All profiles</b> — every profile's partition (cards, read marks, stars, chapter notes, prayers, activity, recent, visited) plus the shared free journal and settings, and the device-wide highlights and bookmarks lists. Backups also carry per-partition done, todayReviews, todayNew and freezesUsed, plus shared profiles, decks and customPlans and the reading-resume pointer (ui.resume). Study journal, Progress CSV, Anki deck, deck file and progress card are <b>This profile only</b> (the active profile named beside each button), except that the study journal also includes the shared free journal, highlights and bookmarks. Importing a backup applies to <b>All profiles</b> in the file — the import preview header names the target profile and the partitions affected.</p>") +
    "<h4><span data-i18n='missing.display'>Display</span></h4>" +
    mT("missing.displayHelp","<p class='muted'>Hide the decorative illustrations, spots and covers to save attention (and, with Save-Data on, data): the space they occupy is kept, so nothing jumps, and print is unchanged. Decorative art also starts hidden when your device asks for reduced motion or Save-Data, until you choose here.</p>") +
    "<div class='row'><label><input type='checkbox' id='artOffCheckbox' data-art-toggle> <span data-i18n='missing.hideArt'>Hide decorative art</span></label>" + scopePref("device") + "</div>" +
    "<div class='row'><button type='button' class='btn' id='exportBtn' data-i18n='missing.exportBackup'>Export backup (JSON)</button><span class='muted'>" + mT("missing.scopeAllBackup"," — All profiles (every partition, shared journal, highlights &amp; bookmarks)") + "</span><label class='muted'><input type='checkbox' id='backupSensitive'>" + mT("missing.includeSensitiveNotes"," Include sensitive notes (Private entries)") + "</label><label class='muted'>" + mT("missing.encPassphraseLabel","Encrypted passphrase ") + "<input type='password' id='encPass' autocomplete='new-password' aria-label='Encrypted backup passphrase' data-i18n-aria='missing.encPassphraseAria'></label><button type='button' class='btn' id='exportEncBtn'>Export encrypted backup</button><span class='muted'>" + mT("missing.scopeAllEncrypted"," — All profiles (encrypted, same contents)") + "</span>" +
    "<button type='button' class='btn' id='journalBtn' data-i18n='missing.exportJournal'>Export study journal</button>" + scopeJournal() + "<label class='muted'><input type='checkbox' id='journalSensitive'>" + mT("missing.includeSensitiveNotes"," Include sensitive notes (Private entries)") + "</label>" +
    "<button type='button' class='btn' id='icsBtn' data-i18n='missing.tomorrowIcs'>Tomorrow verse (.ics)</button><span class='muted'>" + mT("missing.scopeAllTomorrow"," — All profiles (same tomorrow verse; no profile data)") + "</span>" +
    "<button type='button' class='btn' id='csvBtn' data-i18n='missing.progressCsv'>Progress CSV</button>" + scopeThis() + "" +
    "<button type='button' class='btn' id='ankiBtn' data-i18n='missing.ankiDeck'>Anki deck</button>" + scopeThis() + "<button type='button' class='btn' id='deckBtn' data-i18n='missing.exportDeck'>Export deck file</button>" + scopeThis() + "<label class='muted'><input type='checkbox' id='deckIncludeHook' checked> " + mT("missing.deckIncludeHook","Include personal hooks") + "</label><label class='muted'><input type='checkbox' id='deckIncludeImageCue' checked> " + mT("missing.deckIncludeImageCue","Include image cues") + "</label>" + "<button type='button' class='btn' id='verseCardBtn' data-i18n='missing.verseCard'>Verse card image (uses citation below)</button><span class='muted'>" + mT("missing.scopeAllVerseCard"," — All profiles (passage only; no profile data)") + "</span><button type='button' class='btn' id='progressCardBtn' data-i18n='missing.progressCard'>Progress card image</button>" + scopeThis() + "<button type='button' class='btn' data-welcome-replay data-i18n='missing.tourAgain'>Take the tour again</button><button type='button' class='btn' data-kids-print data-i18n='missing.kidsChecklist'>Kids checklist (printable)</button><button type='button' class='btn' data-lang-toggle data-i18n='missing.languageToggle'>Language: English / Español</button>" + scopePref("device") + "<button type='button' class='btn' data-rtl-toggle data-i18n='missing.rtlLayout'>Right-to-left layout</button>" + scopePref("device") + "<button type='button' class='btn' data-care-open data-i18n='missing.visiting'>Visiting someone</button><button type='button' class='btn' data-biblio data-i18n='missing.sources'>Sources &amp; citations</button><button type='button' class='btn' data-changelog data-i18n='missing.whatsNew'>What's new</button><button type='button' class='btn' data-lite-toggle aria-pressed='false' data-i18n='missing.liteMode'>Lite mode (less data)</button>" + scopePref("device") + "<button type='button' class='btn' data-switch-toggle aria-pressed='false' data-i18n='missing.switchScanning'>Switch scanning</button>" + "<button type='button' class='btn' data-packet-open data-i18n='missing.studyPacket'>Study packet (printable)</button><span role='group' aria-label='Reader age profile' data-i18n-aria='missing.readerAgeGroup'><span class='muted' data-i18n='missing.readerAge'>Reader age (comfort preset, not parental controls):</span><button type='button' class='btn' data-minor-band='6-9' data-i18n='missing.age69'>Ages 6-9</button><button type='button' class='btn' data-minor-band='10-12' data-i18n='missing.age1012'>Ages 10-12</button><button type='button' class='btn' data-minor-band='13-17' data-i18n='missing.age1317'>Ages 13-17</button><button type='button' class='btn' data-minor-band='none' data-i18n='missing.ageOff'>Age: off</button></span>" + scopePref("device") + "<button type='button' class='btn' data-migration-import aria-haspopup='dialog' aria-expanded='false' data-i18n='missing.importReferences'>Import references</button><button type='button' class='btn' data-notices-open aria-haspopup='dialog' aria-expanded='false' data-i18n='missing.privacyNotices'>Privacy &amp; notices</button><button type='button' class='btn' data-us101-open aria-haspopup='dialog' aria-expanded='false' data-i18n='missing.certificates'>Certificates</button><button type='button' class='btn' data-us102-open aria-haspopup='dialog' aria-expanded='false' data-i18n='missing.resetBook'>Reset one book</button><button type='button' class='btn' data-pip-open data-i18n='missing.pipReader'>Floating reader (picture-in-picture)</button><button type='button' class='btn' data-qr-open aria-haspopup='dialog' aria-expanded='false' data-i18n='missing.qrCode'>QR code for this passage</button><label class='btn' for='deckImport' style='display:inline-flex;align-items:center' data-i18n='missing.importDeck'>Import deck file</label>" + scopeThis() + "<input type='file' id='deckImport' accept='application/json,.json' hidden>" +
    "<label class='btn' for='importFile' style='display:inline-flex;align-items:center' data-i18n='missing.importBackup'>Import backup</label><span class='muted'>" + mT("missing.scopeAllImportFile"," — All profiles (every partition in the file)") + "</span><input type='file' id='importFile' accept='application/json,.json' hidden><label class='muted'>" + mT("missing.importPassphraseLabel","Import passphrase (encrypted backups) ") + "<input type='password' id='encPassImport' autocomplete='off' aria-label='Encrypted backup import passphrase' data-i18n-aria='missing.importPassphraseAria'></label><span class='muted'>" + mT("missing.scopeAllSuffix"," — All profiles") + "</span>" +
    "<label class='muted'><input type='checkbox' id='mergeImport'> <span data-i18n='missing.mergeProgress'>Merge with current progress (keep both)</span></label><span class='muted'>" + mT("missing.scopeAllMerge"," — All profiles (merges every partition in the file)") + "</span></div>" +
    "<div id='importPreview' hidden><p id='importPreviewText' style='white-space:pre-line'></p><div id='importChoices' class='row'><label><input type='checkbox' id='impChapters' checked>" + mT("missing.impChapters"," Chapters (read marks)") + "</label><label><input type='checkbox' id='impFavs' checked>" + mT("missing.impFavs"," Starred verses") + "</label><label><input type='checkbox' id='impCards' checked>" + mT("missing.impCards"," Cards progress") + "</label><label><input type='checkbox' id='impNotes' checked>" + mT("missing.impNotes"," Notes &amp; journal") + "</label><label>" + mT("missing.impNotesWhenDiffer","Notes when both differ: ") + "<select id='impNotesMode'><option value='both'>" + mT("missing.keepBoth","Keep both") + "</option><option value='mine'>" + mT("missing.keepMine","Keep mine") + "</option><option value='theirs'>" + mT("missing.keepTheirs","Keep theirs") + "</option></select> <span class='muted' id='impNotesModeHint'></span></label><span class='muted'>" + mT("missing.impScope","Scope: All profiles — choices apply to every partition in the backup") + "</span></div><div class='row'><button type='button' class='btn' id='importConfirm' data-i18n='missing.confirmImport'>Confirm import</button><button type='button' class='btn' id='importCancel' data-i18n='action.cancel'>Cancel</button></div></div>" +
    "<p class='muted' id='dataMsg' aria-live='polite'></p>" +
    "<div id='privacyMount'>" + (NTApp.privacyPanelHtml ? NTApp.privacyPanelHtml() : "") + "</div>" + "<h4>" + mT("missing.compareTitle","Compare progress files") + "</h4><p class='muted'>" + mT("missing.compareIntro","Pick two progress-share or backup files and compare them side by side. Files never leave your device, and comparing does not import or change anything.") + "</p><div class='row'><label>" + mT("missing.fileALabel","File A ") + "<input type='file' id='cmpA' accept='application/json,.json' style='max-width:100%;min-width:0;box-sizing:border-box'></label> <label>" + mT("missing.fileBLabel","File B ") + "<input type='file' id='cmpB' accept='application/json,.json' style='max-width:100%;min-width:0;box-sizing:border-box'></label></div><p class='muted' id='cmpError' role='alert'></p><div id='cmpResult' aria-live='polite'><p class='muted'>" + mT("missing.cmpChoose","Choose two progress files to compare.") + "</p><p class='muted'>" + mT("missing.cmpScope","Scope: a backup file is All profiles; a progress-share file is This profile only. Comparing imports nothing.") + "</p></div>" +
    "<p><button type='button' class='btn' id='importUndo' hidden data-i18n='missing.undoImport'>Undo last import</button><span class='muted' id='importUndoScope' hidden>" + mT("missing.undoScope"," — All profiles (restores the whole pre-import snapshot)") + "</span></p>" +
    "<h4><span data-i18n='missing.copyCitationTitle'>Copy citation for a passage</span></h4>" +
    mT("missing.citationHelp","<p class='muted'>Clean plain text for handouts: the passage with verse numbers, its section notes, chapter context and named sources — no app navigation markup.</p>") +
    "<div class='row'><label><span data-i18n='missing.book'>Book</span> <select id='citBook' aria-label='Citation book' data-i18n-aria='missing.citationBook'>" + citBookOptions() + "</select></label> " +
    "<label><span data-i18n='missing.chapter'>Chapter</span> <input type='number' id='citCh' min='1' value='3' style='width:4.5em' aria-label='Citation chapter' data-i18n-aria='missing.citationChapter'></label> " +
    "<label><span data-i18n='missing.verses'>Verses</span> <input type='number' id='citStart' min='1' value='16' style='width:4.5em' aria-label='Citation first verse' data-i18n-aria='missing.citationFirstVerse'>–" +
    "<input type='number' id='citEnd' min='1' value='18' style='width:4.5em' aria-label='Citation last verse' data-i18n-aria='missing.citationLastVerse'></label> " +
    "<label class='muted'><input type='checkbox' id='citNotes' checked> <span data-i18n='missing.includeNotes'>Include notes</span></label> " +
    "<label class='muted'><input type='checkbox' id='citContext' checked> <span data-i18n='missing.includeContext'>Include context</span></label> " +
    "<label class='muted'><input type='checkbox' id='citSources' checked> <span data-i18n='missing.includeSources'>Include sources</span></label></div>" +
    "<div class='row'><button type='button' class='btn' id='citCopy' data-i18n='missing.copyCitation'>Copy citation</button>" +
    "<button type='button' class='btn' id='citDownload' data-i18n='missing.downloadCitation'>Download citation (.txt)</button><span class='muted'>" + mT("missing.scopeAllDownloadCitation"," — All profiles (bundled passage only; no profile data)") + "</span></div>" +
    "<p><textarea id='citPreview' readonly rows='10' style='width:100%' aria-label='Citation preview' data-i18n-aria='missing.citationPreview' placeholder='" + mT("missing.citationPlaceholder","Choose a passage above to preview the citation.") + "'></textarea></p>"); }
function profilesCard() { if (!NTApp.profilesList || !NTApp.S) return ""; var list = NTApp.profilesList(), active = NTApp.S.activeProfileId || "main";
  var opts = list.map(function (p) { return "<option value='" + NTApp.esc(p.id) + "'" + (p.id === active ? " selected" : "") + ">" + NTApp.esc(p.name) + "</option>"; }).join("");
  return mT("missing.profilesIntro","<div class='card' id='profilesCard'><h3>Profiles</h3><p class='muted'>Separate progress for each person using this device. Switching swaps cards, reading progress, notes and prayers; settings stay shared. Visited chapters and daily counts are per profile too; the free journal text is shared.</p>") + mT("missing.profilesSwitchRow","<p><label for='profileSwitch'>Active profile</label> <select id='profileSwitch' style='min-height:44px'>") + opts + "</select></p>" + mT("missing.profilesCreateGuest","<p><label for='profileName'>New profile name</label> <input type='text' id='profileName' style='min-height:44px' maxlength='40'> <button type='button' class='btn' id='profileCreate' style='min-height:44px'>Create profile</button></p><p id='guestRow'><button type='button' class='btn' id='guestStart' style='min-height:44px'>Start guest session</button> <button type='button' class='btn' id='guestEnd' style='min-height:44px'>End guest session (discard)</button> <span class='muted' id='guestState'></span> Guest changes are discarded on exit and never saved.</p></div>"); }
function profileActiveId() { return (NTApp.S && NTApp.S.activeProfileId) || "main"; }
function escHtml(s) { return NTApp.esc ? NTApp.esc(String(s)) : String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
function profileNameOf(store, id) { var list = (store && store.profiles) || [], i; for (i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i].name || id; return id || mT("missing.mainProfile","Main"); }
function activeProfileName() { return profileNameOf(NTApp.S, profileActiveId()); }
function scopeThis() { return " <span class='muted'>" + mT("missing.scopeThisOnly","This profile only (") + escHtml(activeProfileName()) + ")</span>"; }
function scopeJournal() { return " <span class='muted'>" + mT("missing.scopeThisOnly","This profile only (") + escHtml(activeProfileName()) + mT("missing.scopeJournalSuffix",") for stars &amp; chapter notes — plus shared journal, highlights &amp; bookmarks") + "</span>"; } /* US-107 pref scope: partitions hold only PROG_KEYS; ui.* + WebDAV own key are shared (device-wide). Keys missing.scopePrefProfile/scopePrefDevice await en+es in i18n.js; fallbacks serve until parent merge. */ function scopePref(kind) { var prof = kind === "profile"; return " <span class='muted'>" + mT(prof ? "missing.scopePrefProfile" : "missing.scopePrefDevice", prof ? "(this profile)" : "(all profiles, this device)") + "</span>"; }
function partitionNames(store) { var parts = (store && store.partitions) || {}; return ((store && store.profiles) || []).filter(function (p) { return p && parts[p.id]; }).map(function (p) { return p.name || p.id; }); }
function droppedProfileNames(cur, inc) { var ids = {}; ((inc && inc.profiles) || []).forEach(function (p) { if (p && p.id) ids[p.id] = 1; }); Object.keys((inc && inc.partitions) || {}).forEach(function (id) { ids[id] = 1; }); return ((cur && cur.profiles) || []).filter(function (p) { return p && p.id && !ids[p.id]; }).map(function (p) { return p.name || p.id; }); }
function previewDroppedProfiles(stats, merge) { if (merge || !stats) return []; if (Array.isArray(stats.droppedProfiles)) return stats.droppedProfiles; var parts = stats.partitions || []; if (!parts.length) return []; return ((NTApp.S && NTApp.S.profiles) || []).filter(function (p) { return p && parts.indexOf(p.name || p.id) < 0; }).map(function (p) { return p.name || p.id; }); }
function wireProfileSwitch(el) { var sw = el.querySelector("#profileSwitch"); if (!sw) return; sw.addEventListener("change", function () { if (NTApp.switchProfile(sw.value)) { NTApp.toast(mT("missing.profileSwitched","Profile switched")); NTApp.renderMissing(); } else sw.value = profileActiveId(); }); }
function wireProfileCreate(el) { var btn = el.querySelector("#profileCreate"), inp = el.querySelector("#profileName"); if (!btn) return; btn.addEventListener("click", function () { var name = inp ? inp.value.trim() : ""; if (!name) { NTApp.toast(mT("missing.profileNameFirst","Name the profile first")); if (inp) inp.focus(); return; } var p = NTApp.createProfile(name); if (p) { NTApp.switchProfile(p.id); NTApp.toast(mT("missing.profileCreatedPre","Profile created: ") + p.name); NTApp.renderMissing(); } }); }
function updateGuestLabel(gst) { if (gst) gst.textContent = NTApp.isGuestSession && NTApp.isGuestSession() ? mT("missing.guestActiveMsg","Guest session active — changes will be discarded.") : ""; }
function wireGuestRow(el) { var gs = el.querySelector("#guestStart"), ge = el.querySelector("#guestEnd"), gst = el.querySelector("#guestState"); if (gs) gs.addEventListener("click", function () { if (NTApp.isGuestSession && NTApp.isGuestSession()) { NTApp.toast(mT("missing.guestAlreadyActive","Guest session already active")); return; } if (NTApp.startGuestSession && NTApp.startGuestSession()) { NTApp.toast(mT("missing.guestStarted","Guest session started — nothing will be saved")); updateGuestLabel(gst); } }); if (ge) ge.addEventListener("click", function () { if (!NTApp.isGuestSession || !NTApp.isGuestSession()) { NTApp.toast(mT("missing.guestNoneToEnd","No guest session to end")); return; } if (!window.confirm(mT("missing.guestDiscardConfirm","Discard all guest-session changes and restore your saved progress?"))) return; if (NTApp.endGuestSession && NTApp.endGuestSession()) { NTApp.toast(mT("missing.guestEnded","Guest session ended — guest changes discarded")); updateGuestLabel(gst); NTApp.renderMissing(); } }); updateGuestLabel(gst); }
function wireProfilesCard(el) { wireProfileSwitch(el); wireProfileCreate(el); wireGuestRow(el); }
NTApp.renderMissing = function () {
  var el = document.getElementById("view-missing");
  el.innerHTML = "<h2 tabindex='-1'><span data-i18n='missing.title'>What else am I missing?</span></h2>" +
    translationCard() + verseCountCard() + lettersCard() + placesCard() + resourcesCard() + habitsCard() + "<div id='prMount'></div>" + dataCard() + webdavCard() + profilesCard() + minorsGuardianCard();
  wireData(el); wireProfilesCard(el); if (NTApp.applyChromeI18n) NTApp.applyChromeI18n(); };
var PREIMPORT_KEY = "nt-atlas-preimport";
/* FNV-1a 32-bit over the string, 8 hex chars. Integrity check only, not security. */
function checksumOf(text) {
  var h = 2166136261;
  for (var i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0; }
  return ("0000000" + (h >>> 0).toString(16)).slice(-8); }
function stableStringify(x) {
  if (x === null || typeof x !== "object") return JSON.stringify(x);
  if (Array.isArray(x)) return "[" + x.map(stableStringify).join(",") + "]";
  return "{" + Object.keys(x).sort().map(function (k) { return JSON.stringify(k) + ":" + stableStringify(x[k]); }).join(",") + "}"; }
function backupPayload(opts) {
  var data = NTApp.buildBackupData(opts);
  if (NTApp.exportHighlights) data.highlights = NTApp.exportHighlights();
  if (NTApp.listBookmarks) data.bookmarks = NTApp.listBookmarks();
  return { app: "nt-atlas", format: 2, exportedAt: new Date().toISOString(), checksum: checksumOf(stableStringify(data)), data: data }; }
function isWrapped(p) { return !!p && typeof p === "object" && !Array.isArray(p) && p.app === "nt-atlas" && p.format === 2 && !!p.data; } function isNtAtlasWrapper(p) { return !!p && p.app === "nt-atlas"; } function isEncBackup(p) { return !!p && p.app === "nt-atlas" && p.format === 3; }
function checksumMatches(w) { if (!w.checksum) return false; return checksumOf(stableStringify(w.data)) === w.checksum || checksumOf(JSON.stringify(w.data)) === w.checksum; }
function verifyWrapped(w) { if (!checksumMatches(w)) throw new Error(mT("missing.checksumError","checksum mismatch - this backup may be corrupt or tampered with")); return { data: w.data, wrapped: true }; }
function unwrapBackup(parsed) { if (isWrapped(parsed)) return verifyWrapped(parsed); if (isEncBackup(parsed)) throw new Error(mT("missing.encBackupNeedPass","encrypted backup - enter its passphrase in the import passphrase field, then re-pick the file")); if (isNtAtlasWrapper(parsed)) throw new Error(mT("missing.unsupportedFormatPre","unsupported backup format version ") + parsed.format); return { data: parsed, wrapped: false }; }
function b64enc(buf) { var b = new Uint8Array(buf), s = ""; for (var i = 0; i < b.length; i += 16384) s += String.fromCharCode.apply(null, b.subarray(i, i + 16384)); return btoa(s); } function b64dec(s) { var bin = atob(s), b = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; }
function subtleCryptoPresent() { return !!(typeof crypto !== "undefined" && crypto && crypto.subtle && crypto.getRandomValues); }
function subtleOk() { return subtleCryptoPresent(); }
async function deriveBackupKey(pass, salt, iter) { var km = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]); return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: iter, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); }
async function encryptBackup(payload, pass) { if (!pass) throw new Error(mT("missing.encEnterPassphraseShort","enter a passphrase for the encrypted backup")); if (!subtleOk()) throw new Error(mT("missing.secureContextError","encrypted backup needs a secure context (https or localhost) - crypto.subtle is unavailable here")); var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), key = await deriveBackupKey(pass, salt, 150000), ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, new TextEncoder().encode(JSON.stringify(payload))); return { app: "nt-atlas", format: 3, crypto: { alg: "AES-GCM", kdf: "PBKDF2", iter: 150000, salt: b64enc(salt.buffer), iv: b64enc(iv.buffer) }, data: b64enc(ct) }; }
function encKindOk(c) { return c.alg === "AES-GCM" && c.kdf === "PBKDF2"; }
function encIterOk(c) { return Number.isInteger(c.iter) && c.iter >= 1000 && c.iter <= 2000000; }
function encParamsOk(c) { return !!c && encKindOk(c) && encIterOk(c); }
async function decryptBackup(env, pass) { if (!isEncBackup(env) || !env.crypto || typeof env.data !== "string") throw new Error(mT("missing.notEncBackup","not an encrypted NT Atlas backup")); if (!pass) throw new Error(mT("missing.encDecPassphraseNeed","enter the passphrase for this encrypted backup in the import passphrase field, then re-pick the file")); if (!subtleOk()) throw new Error(mT("missing.secureContextError","encrypted backup needs a secure context (https or localhost) - crypto.subtle is unavailable here")); if (!encParamsOk(env.crypto)) throw new Error(mT("missing.decryptBadParams","decryption failed - unsupported encrypted backup parameters")); try { var key = await deriveBackupKey(pass, b64dec(env.crypto.salt), env.crypto.iter), pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64dec(env.crypto.iv) }, key, b64dec(env.data).buffer); return JSON.parse(new TextDecoder().decode(pt)); } catch (e) { throw new Error(mT("missing.decryptFailed","decryption failed - wrong passphrase or corrupt encrypted backup")); } }
async function unwrapBackupAsync(parsed, pass) { if (isEncBackup(parsed)) return unwrapBackup(await decryptBackup(parsed, pass)); return unwrapBackup(parsed); } NTApp.encryptBackupPayload = encryptBackup; NTApp.decryptBackupEnvelope = decryptBackup; NTApp.unwrapBackupAsync = unwrapBackupAsync;
function sensitiveOpts(el, sel) { var b = el.querySelector(sel); return b && b.checked ? { includeSensitive: true } : {}; } function downloadJson(name, obj) { var blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }), a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }
function encPassValue(inp) { return inp ? inp.value : ""; }
function focusEncPass(inp) { if (inp) inp.focus(); }
function clearEncPass(inp) { if (inp) inp.value = ""; }
function toastEnc(text) { if (NTApp.toast) NTApp.toast(text); }
function encExportDoneMsg(o) { return o.includeSensitive ? mT("missing.encDoneSensitive","Encrypted backup downloaded. WARNING: sensitive notes included; device-only notes are never included in backups - the passphrase is the only protection. Handle with care.") : mT("missing.encDone","Encrypted backup downloaded. Keep the passphrase safe - it cannot be recovered."); }
function encExportFailMsg(e) { return mT("missing.encFailPre","Encrypted backup failed: ") + (e && e.message ? e.message : e) + mT("missing.nothingDownloadedSuffix",". Nothing was downloaded."); }
function wireExportEncrypted(el, msg) { var btn = el.querySelector("#exportEncBtn"); if (!btn) return; btn.addEventListener("click", function () { var inp = el.querySelector("#encPass"), pass = encPassValue(inp); if (!pass) { msg.textContent = mT("missing.encEnterPassphraseMsg","Enter a passphrase to export an encrypted backup. Nothing was downloaded."); focusEncPass(inp); return; } if (!subtleOk()) { msg.textContent = mT("missing.encUnavailableMsg","Encrypted backup is unavailable here: this page needs a secure context (https or localhost) for WebCrypto. Nothing was downloaded."); toastEnc(mT("missing.encUnavailableToast","Encrypted backup unavailable")); return; } var o = sensitiveOpts(el, "#backupSensitive"); encryptBackup(backupPayload(o), pass).then(function (env) { downloadJson("nt-atlas-backup-encrypted.json", env); msg.textContent = encExportDoneMsg(o); clearEncPass(inp); }).catch(function (e) { msg.textContent = encExportFailMsg(e); toastEnc(mT("missing.encFailToast","Encrypted backup failed")); }); }); }
function wireExport(el, msg) { wireExportEncrypted(el, msg);
  el.querySelector("#exportBtn").addEventListener("click", function () { var expOpts = sensitiveOpts(el, "#backupSensitive"); downloadJson("nt-atlas-backup.json", backupPayload(expOpts)); msg.textContent = expOpts.includeSensitive ? mT("missing.backupDoneSensitive","Backup downloaded. WARNING: sensitive notes included; device-only notes are never included in backups, even at your explicit request. Handle with care - do not share this file.") : mT("missing.backupDone","Backup downloaded."); });
  var journalBtn = el.querySelector("#journalBtn");
  if (journalBtn) journalBtn.addEventListener("click", function () { var o = sensitiveOpts(el, "#journalSensitive"); if (typeof NTApp.downloadJournalExport !== "function") { msg.textContent = mT("missing.journalUnavailable","Study journal export is unavailable. Reload the page and try again."); return; } msg.textContent = NTApp.downloadJournalExport(o) ? (o.includeSensitive ? mT("missing.journalDoneSensitive","Study journal downloaded. WARNING: sensitive notes included; device-only notes are never included in backups or journal exports, even at your explicit request. Handle with care - do not share this file.") : mT("missing.journalDone","Study journal downloaded.")) : mT("missing.journalFail","Could not download the study journal."); });
  [["#icsBtn", "downloadTomorrowIcs", mT("missing.icsDone","Tomorrow verse calendar downloaded."), mT("missing.icsFail","Could not create the calendar file.")], ["#csvBtn", "downloadProgressCsv", mT("missing.csvDone","Progress CSV downloaded."), mT("missing.csvFail","Could not create the CSV.")], ["#ankiBtn", "downloadAnkiDeck", mT("missing.ankiDone","Anki deck downloaded."), mT("missing.deckFail","Could not create the deck file.")]].forEach(function (t) { var b = el.querySelector(t[0]); if (b) b.addEventListener("click", function () { msg.textContent = typeof NTApp[t[1]] === "function" && NTApp[t[1]]() ? t[2] : t[3]; }); });
  wireDeckDiagButtons(el, msg); }
function wireDeckDiagButtons(el, msg) {
  var deckBtn = el.querySelector("#deckBtn"); if (deckBtn) deckBtn.addEventListener("click", function () { var opts = deckFileOpts(); msg.textContent = typeof NTApp.downloadDeckFile === "function" && NTApp.downloadDeckFile(opts) ? mT("missing.deckDone","Deck file downloaded.") : mT("missing.deckFail","Could not create the deck file."); });
  var deckImp = el.querySelector("#deckImport"); if (deckImp) deckImp.addEventListener("change", function () { var f = deckImp.files && deckImp.files[0]; if (!f || typeof NTApp.importDeckFile !== "function") return; NTApp.importDeckFile(f).then(function (r) { msg.textContent = mT("missing.deckImportedPre","Deck imported: ") + r.added + mT("missing.deckImportedMid"," added, ") + r.skipped + mT("missing.deckImportedSuffix"," skipped.") + (r.sidecarsSkipped ? mT("missing.deckSidecarsSkippedGuest"," Sidecar notes were skipped in this guest session.") : ""); }).catch(function () { msg.textContent = mT("missing.deckUnreadable","That deck file could not be read."); }); deckImp.value = ""; });
  wireDiagButtons();
  function deckFileOpts() { var hb = el.querySelector("#deckIncludeHook"), ib = el.querySelector("#deckIncludeImageCue"); return { includeHook: !hb || hb.checked !== false, includeImageCue: !ib || ib.checked !== false }; }
  function wireDiagButtons() { [["#ntCopyDiagBtn", "copyDiagnostics"], ["#ntDownloadDiagBtn", "downloadDiagnostics"], ["#ntEraseAllBtn", "eraseAllData"]].forEach(function (t) { var b = el.querySelector(t[0]); if (b) b.addEventListener("click", function () { if (typeof NTApp[t[1]] === "function") NTApp[t[1]](); }); }); }
}
function validBackupShape(parsed) { return !!parsed && typeof parsed === "object" && !Array.isArray(parsed) && !!parsed.cards && typeof parsed.cards === "object" && !Array.isArray(parsed.cards); }
function parseBackupText(text) { try { return JSON.parse(text); } catch (e) { throw new Error(mT("missing.corruptJsonPre","corrupt or truncated JSON (") + e.message + ")"); } }
function finishPrepare(data, merge) { if (!validBackupShape(data)) throw new Error(mT("missing.notNtAtlasBackup","not an NT Atlas backup - no cards object found")); var incoming = NTApp.normalizeStore(data), stats = importStats(incoming, merge); stats.diff = impDiff(NTApp.S, incoming); stats.snapshotOk = saveUndoSnapshot(); return { data: data, merge: merge, stats: stats }; }
function prepareImport(text, merge) { return finishPrepare(unwrapBackup(parseBackupText(text)).data, merge); }
async function prepareImportAsync(text, merge, pass) { return finishPrepare((await unwrapBackupAsync(parseBackupText(text), pass)).data, merge); }
function isChecksumError(err) {
  return !!(err && err.message && err.message.indexOf("checksum") >= 0); }
function reportImportError(msg, err) {
  var m = err && err.message ? err.message : mT("missing.unknownError","unknown error");
  msg.textContent = mT("missing.importFailedPre","Import failed: ") + m + mT("missing.nothingChangedSuffix",". Nothing was changed.");
  if (isChecksumError(err)) NTApp.toast(mT("missing.checksumToast","Backup rejected: checksum mismatch"));
}
function countOf(obj) {
  return Object.keys(obj || {}).length;
}
function listCount(map) { var n = 0; Object.keys(map || {}).forEach(function (k) { n += (map[k] || []).length; }); return n; }
function favKey(f) {
  return f.book + "|" + f.ch + "|" + f.v;
}
function favKeys(list) {
  var s = {};
  (list || []).forEach(function (f) { s[favKey(f)] = true; });
  return s;
}
function cardsAdded(cur, inc, merge) {
  if (!merge) return countOf(inc);
  return Object.keys(inc || {}).filter(function (k) { return !(cur || {})[k]; }).length;
}
function cardsMerged(cur, inc, merge) {
  if (!merge) return 0;
  return Object.keys(inc || {}).filter(function (k) { return !!(cur || {})[k]; }).length;
}
function markedChapters(cur, inc, merge) {
  if (!merge) return countOf(inc.read);
  return Object.keys(inc.read || {}).filter(function (k) { return !(cur.read || {})[k]; }).length;
}
function favsIn(cur, inc, merge) {
  if (!merge) return (inc.favs || []).length;
  var seen = favKeys(cur.favs);
  return (inc.favs || []).filter(function (f) { return !seen[favKey(f)]; }).length;
}
function cardDiffers(a, b) {
  return a.due !== b.due || a.ef !== b.ef || a.rep !== b.rep || a.gap !== b.gap;
}
function cardConflicts(cur, inc) {
  var out = [];
  Object.keys(inc || {}).forEach(function (k) {
    if (cur[k] && cardDiffers(cur[k], inc[k])) out.push(k);
  });
  return out;
}
function noteTexts(list) {
  return (list || []).map(function (e) { return e.x; }).sort().join("\n");
}
function chNoteConflicts(cur, inc) {
  var out = [];
  Object.keys(inc || {}).forEach(function (k) {
    if (cur[k] && noteTexts(cur[k]) !== noteTexts(inc[k])) out.push(k);
  });
  return out;
}
function newNotesCount(cur, inc, merge) {
  if (!merge) return listCount(inc.chNotes);
  var n = 0;
  Object.keys(inc.chNotes || {}).forEach(function (k) { if (!cur.chNotes || !cur.chNotes[k]) n += (inc.chNotes[k] || []).length; });
  return n;
}
function importStats(inc, merge) {
  var cur = NTApp.S;
  return {
    cardsAdded: cardsAdded(cur.cards, inc.cards, merge), targetProfileId: cur.activeProfileId || "main", targetProfile: profileNameOf(cur, cur.activeProfileId || "main"), incomingActiveId: inc.activeProfileId || "main", incomingActive: profileNameOf(inc, inc.activeProfileId || "main"), partitions: partitionNames(inc), droppedProfiles: droppedProfileNames(cur, inc),
    cardsMerged: cardsMerged(cur.cards, inc.cards, merge),
    chapters: markedChapters(cur, inc, merge),
    notes: newNotesCount(cur, inc, merge),
    favs: favsIn(cur, inc, merge),
    journal: !!(inc.notes && inc.notes.length),
    curCards: countOf(cur.cards),
    curChapters: countOf(cur.read),
    curNotes: listCount(cur.chNotes),
    cardConflicts: merge ? cardConflicts(cur.cards || {}, inc.cards || {}) : [],
    chConflicts: merge ? chNoteConflicts(cur.chNotes || {}, inc.chNotes || {}) : []
  };
}
function impClone(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }
function cardShort(c) { c = c || {}; return { due: c.due, rep: c.rep, ef: c.ef, gap: c.gap }; }
function impReadDiff(cur, inc) { var readConflicts = [], chaptersAdded = 0;
  Object.keys(inc.read || {}).forEach(function (k) { if (cur.read && cur.read[k]) { if (String(cur.read[k]) !== String(inc.read[k])) readConflicts.push(k); } else chaptersAdded++; });
  return { chaptersAdded: chaptersAdded, readConflicts: readConflicts }; }
function impFavsAdded(cur, inc) { var favSeen = favKeys(cur.favs); return (inc.favs || []).filter(function (f) { return !favSeen[favKey(f)]; }).length; }
function impCardDiffList(cur, inc) { return cardConflicts(cur.cards || {}, inc.cards || {}).map(function (k) { return { ref: k, cur: cardShort((cur.cards || {})[k]), inc: cardShort((inc.cards || {})[k]) }; }); }
function impJournalConflict(cur, inc) { return !!(cur.notes && inc.notes && cur.notes !== inc.notes); }
function impDiff(cur, inc) { cur = cur || {}; inc = inc || {}; var rd = impReadDiff(cur, inc);
  return { chaptersAdded: rd.chaptersAdded, readConflicts: rd.readConflicts, favsAdded: impFavsAdded(cur, inc), cardsAdded: cardsAdded(cur.cards, inc.cards, true), cardsMerged: cardsMerged(cur.cards, inc.cards, true), cardConflicts: impCardDiffList(cur, inc), chNoteConflicts: chNoteConflicts(cur.chNotes || {}, inc.chNotes || {}), chNotesAdded: newNotesCount(cur, inc, true), journalConflict: impJournalConflict(cur, inc), journalAdded: !!inc.notes }; }
var IMP_SECTIONS = { chapters: ["read", "visited"], favs: ["favs"], cards: ["cards"], notes: ["chNotes", "notes", "prayers"] };
function impSuffix(x) { return (String(x).length > 1988 ? String(x).slice(0, 1988) : String(x)) + mT("missing.importedSuffix"," (imported)"); }
function impNotesMine(out, cur, merge) { chNoteConflicts(cur.chNotes || {}, out.chNotes || {}).forEach(function (k) { if (merge) delete out.chNotes[k]; else out.chNotes[k] = impClone((cur.chNotes || {})[k]); }); if (cur.notes && out.notes && cur.notes !== out.notes) { if (merge) delete out.notes; else out.notes = cur.notes; } }
function impSuffixDupNotes(out, cur) { var curTexts = {}; Object.keys(cur.chNotes || {}).forEach(function (k) { curTexts[k] = {}; (cur.chNotes[k] || []).forEach(function (e) { curTexts[k][e.x] = true; }); });
  Object.keys(out.chNotes || {}).forEach(function (k) { (out.chNotes[k] || []).forEach(function (e) { if (curTexts[k] && curTexts[k][e.x]) e.x = impSuffix(e.x); }); }); }
function impBothJournal(out, cur, merge) { if (!merge && cur.notes && out.notes) out.notes = cur.notes + mT("missing.importedJournalSep","\n\n--- imported backup ---\n") + out.notes; else if (merge && cur.notes && out.notes && cur.notes === out.notes) delete out.notes; }
function impAppendCurNotes(out, cur, merge) { if (!merge && out.chNotes) Object.keys(cur.chNotes || {}).forEach(function (k) { out.chNotes[k] = (cur.chNotes[k] || []).concat(out.chNotes[k] || []).filter(function (e, i, a) { return a.findIndex(function (o) { return o.t === e.t && o.x === e.x; }) === i; }); }); }
function impNotesBoth(out, cur, merge) { impSuffixDupNotes(out, cur); impBothJournal(out, cur, merge); impAppendCurNotes(out, cur, merge); }
function impApplySectionChoices(out, choices, cur0, merge) { Object.keys(IMP_SECTIONS).forEach(function (sec) { if (choices[sec] === false) { IMP_SECTIONS[sec].forEach(function (k) { delete out[k]; }); if (!merge) IMP_SECTIONS[sec].forEach(function (k) { if (cur0[k] !== undefined) out[k] = impClone(cur0[k]); }); } }); }
function impApplyNotesMode(out, choices, cur0, merge) { if (choices.notes !== false) { if ((choices.notesMode || "both") === "mine") impNotesMine(out, cur0, merge); else if ((choices.notesMode || "both") === "both") impNotesBoth(out, cur0, merge); } }
function impFilterPartitions(out, choices, cur0, merge) { if (!out.partitions || typeof out.partitions !== "object") return; var active = cur0.activeProfileId || "main"; Object.keys(out.partitions).forEach(function (pid) { var part = out.partitions[pid]; if (!part || typeof part !== "object" || Array.isArray(part)) return; var hadNotes = Object.prototype.hasOwnProperty.call(part, "notes"), curPart = (cur0.partitions && cur0.partitions[pid]) || (pid === active || pid === "main" ? cur0 : {}); impApplySectionChoices(part, choices, curPart, merge); impApplyNotesMode(part, choices, curPart, merge); if (!hadNotes) delete part.notes; }); }
function impFilter(data, choices, cur, merge) { var out = impClone(data || {}), cur0 = cur || NTApp.S || {}; choices = choices || {}; impApplySectionChoices(out, choices, cur0, merge); impApplyNotesMode(out, choices, cur0, merge); impFilterPartitions(out, choices, cur0, merge); return out; }
NTApp.diffImport = impDiff; NTApp.filterImportData = impFilter;
function modeLine(merge) { if (!merge) return mT("missing.impModeReplace","Mode: replace current progress with this backup."); return mT("missing.impModeMerge","Mode: merge with current progress (keep both)."); } function countsLine(stats, merge) { if (!merge) return mT("missing.cardsPre","Cards: ") + stats.cardsAdded + mT("missing.countsReplaceSuffix"," in backup (replace)."); return mT("missing.cardsPre","Cards: ") + stats.cardsAdded + mT("missing.cardsNewMid"," new, ") + stats.cardsMerged + mT("missing.countsMergeSuffix"," merged."); }
function pushConflict(lines, label, list) {
  if (!list.length) return;
  var extra = list.length > 20 ? " (+" + (list.length - 20) + mT("missing.moreSuffix"," more)") : "";
  lines.push(label + " (" + list.length + "): " + list.slice(0, 20).join(", ") + extra);
}
function cardConflictLine(c) { return c.ref + mT("missing.cardConflictMinePre"," (mine due ") + c.cur.due + mT("missing.cardConflictRepMid","/rep ") + c.cur.rep + mT("missing.cardConflictVsPre"," vs backup due ") + c.inc.due + mT("missing.cardConflictRepMid","/rep ") + c.inc.rep + ")"; }
function previewDiffLines(lines, d) { lines.push(mT("missing.chaptersPre","Chapters: ") + d.chaptersAdded + mT("missing.newReadMarks"," new read mark(s)") + (d.readConflicts.length ? "; " + d.readConflicts.length + mT("missing.readMarksDifferMid"," read mark(s) differ (") + d.readConflicts.slice(0, 20).join(", ") + ")" : "")); lines.push(mT("missing.starredPre","Starred verses: ") + d.favsAdded + mT("missing.newSuffix"," new"));
  lines.push(mT("missing.cardsPre","Cards: ") + d.cardsAdded + mT("missing.cardsNewMid"," new, ") + d.cardsMerged + mT("missing.alreadyPresent"," already present") + (d.cardConflicts.length ? "; " + d.cardConflicts.length + mT("missing.schedConflictsSuffix"," scheduling conflict(s)") : "")); d.cardConflicts.slice(0, 20).forEach(function (c) { lines.push(mT("missing.cardConflictPre","  Card conflict: ") + cardConflictLine(c)); });
  if (d.cardConflicts.length > 20) lines.push("  (+" + (d.cardConflicts.length - 20) + mT("missing.moreCardConflictsSuffix"," more card conflicts)"));
  lines.push(mT("missing.notesPre","Notes: ") + d.chNotesAdded + mT("missing.newChapterNotes"," new chapter note(s)") + (d.chNoteConflicts.length ? "; " + d.chNoteConflicts.length + mT("missing.differingNotesMid"," chapter(s) with differing notes (") + d.chNoteConflicts.slice(0, 20).join(", ") + ")" : "") + (d.journalConflict ? mT("missing.journalDiffers","; journal text differs on both sides") : (d.journalAdded ? mT("missing.journalIncluded","; journal included") : "")));
  lines.push(mT("missing.conflictsPre","Conflicts needing a choice: ") + (d.cardConflicts.length + d.chNoteConflicts.length + d.readConflicts.length + (d.journalConflict ? 1 : 0)) + mT("missing.conflictsSuffix",". Untick a section above to skip it (keeps yours); notes choices apply where both sides differ.")); }
function previewMergeLines(lines, stats, merge) { if (merge) { pushConflict(lines, mT("missing.cardSchedConflicts","Card scheduling conflicts"), stats.cardConflicts); pushConflict(lines, mT("missing.chapterNoteConflictsLabel","Chapter-note conflicts"), stats.chConflicts); lines.push(mT("missing.mergeKeepsLine","Merge keeps the stronger flashcard schedule per verse; notes from both sides are kept (duplicate note text is appended with an (imported) suffix).")); } }
function previewTextFor(stats, merge) { var lines = [], d = stats.diff; lines.push(mT("missing.importPreviewTitle","Import preview")); lines.push(previewScopeLines(stats, merge).join("\n")); lines.push(modeLine(merge)); lines.push(countsLine(stats, merge));
  lines.push(mT("missing.chaptersMarkedPre","Chapters marked: ") + stats.chapters + mT("missing.chapterNotesMid"," | Chapter notes: ") + stats.notes + mT("missing.favouritesMid"," | Favourites: ") + stats.favs + mT("missing.journalNotesPre"," | Journal notes: ") + (stats.journal ? mT("missing.yesWord","yes") : mT("missing.noneWord","none")));
  if (d) previewDiffLines(lines, d);
  if (!merge) lines.push(mT("missing.currentProgressPre","Current progress that will be replaced: ") + stats.curCards + mT("missing.curCardsSep"," cards | ") + stats.curChapters + mT("missing.curChaptersSep"," chapters marked | ") + stats.curNotes + mT("missing.curNotesSuffix"," chapter notes. Skipped sections keep yours."));
  previewMergeLines(lines, stats, merge);
  if (stats.snapshotOk === false) lines.push(mT("missing.snapshotWarning","Warning: an undo snapshot could not be saved (storage full or blocked), so this import cannot be undone.")); return lines.join("\n"); }
function previewActiveLine(stats, merge) { if (!merge && stats && stats.incomingActiveId && stats.incomingActive && stats.incomingActiveId !== stats.targetProfileId) return mT("missing.activeBecomesPre","After replace, active profile becomes: ") + stats.incomingActive + "."; return null; }
function previewScopeLines(stats, merge) { var out = [], parts = (stats && stats.partitions) || [], active = previewActiveLine(stats, merge), dropped = previewDroppedProfiles(stats, merge); out.push(mT("missing.targetProfilePre","Target profile: ") + ((stats && stats.targetProfile) || activeProfileName()) + mT("missing.targetProfileSuffix"," (active on this device) — Scope: All profiles")); out.push(mT("missing.partitionsPre","Partitions affected: ") + (parts.length ? parts.join(", ") : mT("missing.everyPartition","every profile partition in the backup")) + (merge ? mT("missing.mergedPerProfile"," (merged per profile; active profile stays)") : mT("missing.replacedPerProfile"," (replaced per profile)")) + mT("missing.partitionsSuffix","; shared journal/settings and any highlights/bookmarks sidecars are device-wide, not per-profile.")); if (active) out.push(active); if (dropped.length) out.push(mT("missing.droppedWarningPre","Warning: replace will drop current profile(s) absent from this backup: ") + dropped.join(", ") + "."); return out; }
NTApp.importPreviewText = previewTextFor;
function saveUndoSnapshot() {
  try { if (typeof NTApp.syncActivePartition === "function") NTApp.syncActivePartition(); localStorage.setItem(PREIMPORT_KEY, JSON.stringify(NTApp.S)); return true; } catch (e) { return false; }
}
function readUndoSnapshot() {
  try {
    var raw = localStorage.getItem(PREIMPORT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}
function clearUndoSnapshot() {
  try { localStorage.removeItem(PREIMPORT_KEY); } catch (e) { /* ignore */ }
}
function setHidden(node, hidden) {
  if (node) node.hidden = hidden;
}
function refreshUndoBtn(el) {
  setHidden(el.querySelector("#importUndo"), !readUndoSnapshot()); setHidden(el.querySelector("#importUndoScope"), !readUndoSnapshot());
}
function resetAfterApply() {
  if (NTApp.updateOverallProgress) NTApp.updateOverallProgress();
  NTApp.state.pendingQuiz = null;
  NTApp.state.reviewAnyway = false;
  if (NTApp.applyUiPrefs) NTApp.applyUiPrefs();
}
function replaceStore(parsed, merge, saveUndo) {
  if (saveUndo) saveUndoSnapshot();
  var incoming = NTApp.normalizeStore(parsed);
  NTApp.S = merge ? NTApp.mergeStore(NTApp.S, incoming) : incoming;
  NTApp.persist();
  resetAfterApply();
}
function applySidecars(parsed, merge) {
  if (NTApp.importHighlights && parsed && parsed.highlights) { if (!merge) NTApp.clearHighlights(); NTApp.importHighlights(parsed.highlights); }
  if (NTApp.listBookmarks && parsed && Array.isArray(parsed.bookmarks)) { if (!merge) NTApp.clearBookmarks(); parsed.bookmarks.forEach(function (b) { if (!NTApp.isBookmarked(b.book, b.ch, b.v)) NTApp.toggleBookmark(b.book, b.ch, b.v); }); }
}
function applyImport(parsed, msg, merge) {
  replaceStore(parsed, merge, true);
  applySidecars(parsed, merge);
  msg.textContent = NTApp.storeOK
    ? (merge ? mT("missing.backupMergedMsg","Backup merged into your current progress and saved.") : mT("missing.backupImportedMsg","Backup imported and saved. Theme and font re-applied."))
    : mT("missing.importSaveFailMsg","Imported in memory, but saving failed - see the warning at the top.");
  NTApp.toast(merge ? mT("missing.backupMergedToast","Backup merged") : mT("missing.backupImportedToast","Backup imported"));
}
function doUndo(el, msg) {
  var snap = readUndoSnapshot();
  if (!snap) {
    msg.textContent = mT("missing.nothingToUndo","Nothing to undo: no pre-import snapshot is stored.");
    refreshUndoBtn(el);
    return;
  }
  if (!window.confirm(mT("missing.undoConfirm","Undo the last import? Current progress will be replaced with the pre-import snapshot. Progress made since the import will be kept as the new undo snapshot."))) return;
  var curJson = JSON.stringify(NTApp.S);
  replaceStore(snap, false, false);
  if (NTApp.storeOK) {
    try { localStorage.setItem(PREIMPORT_KEY, curJson); } catch (e) { clearUndoSnapshot(); }
    msg.textContent = mT("missing.undoneMsg","Import undone: pre-import progress restored. Your later progress is now the undo snapshot.");
  } else {
    msg.textContent = mT("missing.undoneSaveFailMsg","Import undone in memory, but saving failed - the undo snapshot was kept. See the warning at the top.");
  }
  refreshUndoBtn(el);
  NTApp.toast(mT("missing.undoneToast","Import undone"));
}
function syncImpNotesMode(el, merge) { var modeEl = el.querySelector("#impNotesMode"); if (!modeEl) return; var theirs = modeEl.querySelector("option[value='theirs']"); if (theirs) theirs.disabled = !!merge; if (merge && modeEl.value === "theirs") modeEl.value = "both"; var hint = el.querySelector("#impNotesModeHint"); if (hint) hint.textContent = merge ? mT("missing.mergeNotesHint","Merge mode keeps both sides' notes, so keep-theirs is unavailable.") : ""; }
function wireImport(el, msg) {
  var pending = null;
  var preview = el.querySelector("#importPreview");
  var previewTextEl = el.querySelector("#importPreviewText");
  var mergeBox = el.querySelector("#mergeImport");
  var fileInput = el.querySelector("#importFile");
  function closePreview() {
    pending = null;
    setHidden(preview, true);
    if (mergeBox) mergeBox.disabled = false;
    if (fileInput) { fileInput.value = ""; fileInput.focus(); }
  }
  function readChoices() { function on(sel) { var n = el.querySelector(sel); return !n || n.checked; } var modeEl = el.querySelector("#impNotesMode"); return { chapters: on("#impChapters"), favs: on("#impFavs"), cards: on("#impCards"), notes: on("#impNotes"), notesMode: modeEl ? modeEl.value : "both" }; }
  function resetChoices() { ["#impChapters", "#impFavs", "#impCards", "#impNotes"].forEach(function (sel) { var n = el.querySelector(sel); if (n) n.checked = true; }); var modeEl = el.querySelector("#impNotesMode"); if (modeEl) modeEl.value = "both"; syncImpNotesMode(el, !!(mergeBox && mergeBox.checked)); }
  function refreshPreview() { if (!pending) return; var filtered = impFilter(pending.data, readChoices(), NTApp.S, pending.merge), stats = refreshedPreviewStats(filtered, pending); previewTextEl.textContent = previewTextFor(stats, pending.merge); }
  function refreshedPreviewStats(filtered, pend) { var stats = importStats(NTApp.normalizeStore(filtered), pend.merge); stats.diff = impDiff(NTApp.S, NTApp.normalizeStore(filtered)); stats.snapshotOk = pend.stats.snapshotOk; return stats; }
  ["#impChapters", "#impFavs", "#impCards", "#impNotes", "#impNotesMode"].forEach(function (sel) { var n = el.querySelector(sel); if (n) n.addEventListener("change", refreshPreview); });
  refreshUndoBtn(el); if (mergeBox) mergeBox.addEventListener("change", function () { syncImpNotesMode(el, mergeBox.checked); refreshPreview(); }); syncImpNotesMode(el, !!(mergeBox && mergeBox.checked));
  el.querySelector("#importConfirm").addEventListener("click", function () {
    if (!pending) return;
    /* normalizeStore drops malformed fields and invalid favorites, so a corrupt or crafted backup cannot crash the app or inject markup. Section choices feed a deep-cloned filtered payload; the parsed original is never mutated. */
    var filteredAtConfirm = impFilter(pending.data, readChoices(), NTApp.S, pending.merge); pending.stats = refreshedPreviewStats(filteredAtConfirm, pending); /* refresh target profile/diff at confirm time */ applyImport(filteredAtConfirm, msg, pending.merge);
    closePreview();
    refreshUndoBtn(el);
  });
  el.querySelector("#importCancel").addEventListener("click", function () {
    closePreview();
    msg.textContent = mT("missing.importCancelled","Import cancelled. Nothing was changed.");
  });
  el.querySelector("#importUndo").addEventListener("click", function () {
    doUndo(el, msg);
  });
  el.querySelector("#importFile").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 2000000) {
      msg.textContent = mT("missing.fileTooBig","Import failed: file is over 2 MB. Nothing was changed.");
      return;
    }
    var impEl = el.querySelector("#encPassImport"), impPass = impEl ? impEl.value : "", mergeFlag = !!(mergeBox && mergeBox.checked);
    file.text().then(function (text) { return prepareImportAsync(text, mergeFlag, impPass); }).then(function (p) { pending = p; resetChoices(); previewTextEl.textContent = previewTextFor(pending.stats, pending.merge); setHidden(preview, false); if (mergeBox) mergeBox.disabled = true; previewTextEl.setAttribute("tabindex", "-1"); previewTextEl.focus(); msg.textContent = mT("missing.reviewPreviewMsg","Review the import preview, then Confirm or Cancel. Nothing has changed yet."); }).catch(function (err) { closePreview(); reportImportError(msg, err); });
  });
}
function citBookOptions() {
  var books = NTApp.BOOKS || [{ id: "JHN", name: "John" }];
  return books.map(function (b) {
    return "<option value='" + b.id + "'" + (b.id === "JHN" ? " selected" : "") + ">" + NTApp.esc(b.name) + "</option>";
  }).join("");
}
function citValues(el) {
  function num(sel) { var n = el.querySelector(sel); return n ? Number(n.value) : NaN; }
  function checked(sel) { var n = el.querySelector(sel); return !!(n && n.checked); }
  var bookEl = el.querySelector("#citBook");
  return {
    book: bookEl ? bookEl.value : "",
    ch: num("#citCh"), start: num("#citStart"), end: num("#citEnd"),
    opts: { notes: checked("#citNotes"), context: checked("#citContext"), sources: checked("#citSources") }
  };
}
function ensureCitation(el, msg, cb) {
  if (NTApp.buildCitation) { cb(); return; }
  el._citQueue = el._citQueue || [];
  el._citQueue.push(cb);
  if (el.dataset.citLoading) return;
  el.dataset.citLoading = "1";
  var s = document.createElement("script");
  s.src = "assets/citation.js";
  s.onload = function () {
    var q = el._citQueue || [];
    el._citQueue = [];
    q.forEach(function (fn) { fn(); });
  };
  s.onerror = function () { msg.textContent = mT("missing.citationLoadFail","Citation export failed to load. Check your connection and reload."); };
  document.body.appendChild(s);
}
function rebuildCitPreview(el, msg) {
  var v = citValues(el);
  var text = NTApp.buildCitation(v.book, v.ch, v.start, v.end, v.opts);
  el.querySelector("#citPreview").value = text || "";
  ["#citCh", "#citStart", "#citEnd"].forEach(function (sel) { var f = el.querySelector(sel); if (f) { if (text) f.removeAttribute("aria-invalid"); else f.setAttribute("aria-invalid", "true"); } });
  if (!text) msg.textContent = mT("missing.enterValidPassage","Enter a valid passage (that chapter and verses exist) to build a citation.");
  return text;
}
function wireCitation(el, msg) {
  function refresh() {
    ensureCitation(el, msg, function () {
      if (rebuildCitPreview(el, msg) && msg.textContent === mT("missing.enterValidPassage","Enter a valid passage (that chapter and verses exist) to build a citation.")) msg.textContent = "";
    });
  }
  ["#citBook", "#citCh", "#citStart", "#citEnd", "#citNotes", "#citContext", "#citSources"].forEach(function (sel) {
    var f = el.querySelector(sel);
    if (f) { f.addEventListener("input", refresh); f.addEventListener("change", refresh); }
  });
  el.querySelector("#citCopy").addEventListener("click", function () {
    ensureCitation(el, msg, function () {
      var v = citValues(el);
      NTApp.copyCitation(v.book, v.ch, v.start, v.end, v.opts).then(function (ok) {
        msg.textContent = ok ? mT("missing.citationCopiedMsg","Citation copied to the clipboard.") : mT("missing.citationCopyFail","Could not copy — check the passage and try again.");
        if (ok && NTApp.toast) NTApp.toast(mT("missing.citationCopiedToast","Citation copied"));
      });
    });
  });
  el.querySelector("#citDownload").addEventListener("click", function () {
    ensureCitation(el, msg, function () {
      var v = citValues(el);
      var ok = NTApp.downloadCitation(v.book, v.ch, v.start, v.end, v.opts);
      msg.textContent = ok ? mT("missing.citationDownloadedMsg","Citation downloaded.") : mT("missing.citationDownloadFail","Could not download — check the passage and try again.");
      if (ok && NTApp.toast) NTApp.toast(mT("missing.citationDownloadedToast","Citation downloaded"));
    });
  });
  refresh();
}
function artOffNow() { if (typeof NTApp.artOffOn === "function") return NTApp.artOffOn(); var ui = NTApp.S && NTApp.S.ui; return !!(ui && ui.artOff === true); }
function wireArtToggle(el, msg) {
  var box = el.querySelector("#artOffCheckbox");
  if (!box) return;
  box.checked = artOffNow();
  box.addEventListener("change", function () {
    if (typeof NTApp.setArtOff !== "function") {
      box.checked = artOffNow();
      msg.textContent = mT("missing.artToggleUnavailable","The art toggle is unavailable. Reload the page and try again.");
      return;
    }
    NTApp.setArtOff(box.checked);
    msg.textContent = box.checked
      ? mT("missing.artHiddenMsg","Decorative art hidden. Your choice is saved.")
      : mT("missing.artShownMsg","Decorative art shown. Your choice is saved.");
  });
}
function wirePrayersLazy(el, msg) {
  function mount() { var m = el.querySelector("#prMount"); if (m && NTApp.prayerCardHtml) m.innerHTML = NTApp.prayerCardHtml(); if (NTApp.wirePrayers) NTApp.wirePrayers(el); }
  if (typeof NTApp.wirePrayers === "function") { mount(); return; }
  var s = document.createElement("script"); s.src = "assets/prayer-tracker.js"; s.onload = mount;
  s.onerror = function () { var m = el.querySelector("#prMount"); if (m) m.innerHTML = mT("missing.prayerLoadCard","<div class='card'><h3>Prayer tracker</h3><p class='muted'>Could not load the prayer tracker. Reload the page and try again.</p></div>"); if (msg) msg.textContent = mT("missing.prayerLoadFailMsg","Prayer tracker failed to load."); };
  document.body.appendChild(s); }
function cmpObj(v) { return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } function cmpNum(v) { return typeof v === "number" && isFinite(v) && v >= 0 ? Math.floor(v) : 0; } function cmpEsc(s) { if (typeof NTApp.esc === "function") return NTApp.esc(String(s)); return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function cmpName(d, fb) { var n = typeof d.name === "string" && d.name.trim() ? d.name : (typeof d.displayName === "string" && d.displayName.trim() ? d.displayName : fb); return String(n || mT("missing.progressFileFallback","Progress file")).trim().slice(0, 60); } function cmpHas(d) { return ("read" in d) || ("favs" in d) || ("cards" in d) || ("chapters" in d) || ("starred" in d) || ("due" in d); }
function cmpCounts(d, fb) { d = cmpObj(d); var cards = cmpObj(d.cards), ks = Object.keys(cards), now = Date.now(), due = 0, rev = 0, mast = 0, read = cmpObj(d.read); ks.forEach(function (k) { var c = cmpObj(cards[k]), rep = c.rep || 0; if (typeof c.due === "number" && c.due <= now) due++; if (rep > 0) rev++; if (rep >= 3) mast++; }); return { name: cmpName(d, fb), chapters: Object.keys(read).length ? Object.keys(read).filter(function (k) { return !!read[k]; }).length : cmpNum(d.chapters), starred: Array.isArray(d.favs) ? d.favs.length : cmpNum(d.starred), cards: ks.length, due: ks.length ? due : cmpNum(d.due), reviewed: ks.length ? rev : cmpNum(d.reviewed), mastered: ks.length ? mast : cmpNum(d.mastered) }; }
function cmpParse(text, fb) { var p = parseBackupText(text), data = null; if (typeof p !== "object" || p === null || Array.isArray(p)) throw new Error(mT("missing.notProgressFile","not a progress file")); try { data = unwrapBackup(p).data; } catch (e) { if (p.app === "nt-atlas") throw e; data = Object.keys(cmpObj(p.data)).length ? cmpObj(p.data) : p; } if (cmpObj(data).data && typeof cmpObj(data).data === "object") data = data.data; if (!cmpHas(cmpObj(data))) throw new Error(mT("missing.notProgressFileDetail","not a progress file - no chapters, starred or cards fields found")); return cmpCounts(data, cmpName(p, fb)); }
function cmpTableHtml(a, b) { var rows = [[mT("missing.cmpChaptersRead","Chapters read"), "chapters"], [mT("missing.cmpStarred","Starred verses"), "starred"], [mT("missing.cmpCards","Cards"), "cards"], [mT("missing.cmpCardsDue","Cards due"), "due"], [mT("missing.cmpCardsReviewed","Cards reviewed"), "reviewed"], [mT("missing.cmpMastered","Mastered"), "mastered"]], h = mT("missing.cmpTableHead","<table><thead><tr><th scope='col'>Progress</th><th scope='col'>") + cmpEsc(a.name) + "</th><th scope='col'>" + cmpEsc(b.name) + mT("missing.cmpDifference","</th><th scope='col'>Difference (B - A)</th></tr></thead><tbody>"); rows.forEach(function (r) { var d = b[r[1]] - a[r[1]]; h += "<tr><td>" + r[0] + "</td><td>" + a[r[1]] + "</td><td>" + b[r[1]] + "</td><td>" + (d > 0 ? "+" + d : d) + "</td></tr>"; }); return h + "</tbody></table>"; }
function cmpErr(ts, e) { var bad = "A"; try { cmpParse(ts[0], mT("missing.fileA","File A")); bad = "B"; cmpParse(ts[1], mT("missing.fileB","File B")); } catch (e2) { /* label only */ } return mT("missing.filePre","File ") + bad + mT("missing.fileCouldNotReadMid"," could not be read: ") + (e && e.message ? e.message : mT("missing.unknownError","unknown error")) + mT("missing.nothingImportedSuffix",". Nothing was imported or changed."); }
NTApp.compareProgressTexts = function (ta, tb) { var a = cmpParse(ta, mT("missing.fileA","File A")), b = cmpParse(tb, mT("missing.fileB","File B")), delta = {}; ["chapters", "starred", "cards", "due", "reviewed", "mastered"].forEach(function (k) { delta[k] = b[k] - a[k]; }); return { a: a, b: b, delta: delta }; };
function wireCompare(el) { var out = el.querySelector("#cmpResult"), err = el.querySelector("#cmpError"), ia = el.querySelector("#cmpA"), ib = el.querySelector("#cmpB"); if (!ia || !ib || !out) return; function show() { cmpShow(out, err, ia, ib); } ia.addEventListener("change", show); ib.addEventListener("change", show); }
function cmpShow(out, err, ia, ib) { var fa = ia.files && ia.files[0], fb = ib.files && ib.files[0]; err.textContent = ""; out.innerHTML = ""; if (!fa || !fb) { out.textContent = mT("missing.cmpChoose","Choose two progress files to compare."); return; } if (fa.size > 2000000 || fb.size > 2000000) { err.textContent = mT("missing.cmpTooBig","That file is over 2 MB - choose a smaller progress file. Nothing was imported or changed."); return; } Promise.all([fa.text(), fb.text()]).then(function (ts) { try { var r = NTApp.compareProgressTexts(ts[0], ts[1]); out.innerHTML = cmpTableHtml(r.a, r.b); } catch (e) { err.textContent = cmpErr(ts, e); } }).catch(function () { err.textContent = mT("missing.cmpUnreadable","Those files could not be read. Nothing was imported or changed."); }); }
function wireLazyGuards(el) { [["[data-qr-open]", "openPresenterQr"], ["[data-notices-open]", "openNotices"], ["[data-welcome-replay]", "openWelcome"], ["[data-changelog]", "openChangelog"], ["[data-migration-import]", "openMigration"], ["[data-kids-print]", "openKidsChecklist"]].forEach(function (t) { var b = el.querySelector(t[0]); if (b) b.addEventListener("click", function () { if (typeof NTApp[t[1]] !== "function" && NTApp.toast) NTApp.toast(mT("missing.loadingToast","Loading… try again in a moment")); }); }); }
function wireData(el) {
  var msg = el.querySelector("#dataMsg"); wireArtToggle(el, msg); wireExport(el, msg); wireImport(el, msg); wireCompare(el);
  wireCitation(el, msg); wirePrayersLazy(el, msg); wireLazyGuards(el); wireWebdav(el, msg); wireMinorsGuardian(el, msg); } function wdEsc(s) { return escHtml(String(s == null ? "" : s)).replace(/'/g, "&#39;").replace(/"/g, "&quot;"); } function wdSettingsNow() { try { return typeof NTApp.webdavSettings === "function" ? (NTApp.webdavSettings() || {}) : {}; } catch (e) { return {}; } } function wdPendingNow() { try { return typeof NTApp.webdavPending === "function" ? NTApp.webdavPending() : null; } catch (e) { return null; } } function wdHasPending(p) { return !!p && (!Array.isArray(p) || p.length > 0); } function webdavCard() { var s = wdSettingsNow(), h = mT("missing.webdavIntro","<p class='muted'>Keep a copy of your progress on your own WebDAV server, and merge it back here on another device. Your password is prompted when you sync and is never saved in this page.</p>") + "<p><label for='wdUrl'>" + mT("missing.webdavServerUrl","Server URL") + "</label> <input type='url' id='wdUrl' style='min-height:44px' value='" + wdEsc(s.url) + "' placeholder='" + "https" + "://dav.example.com/remote.php/dav/files/you/'>" + scopePref("device") + "</p>" + "<p><label for='wdUsername'>" + mT("missing.webdavUsername","Username") + "</label> <input type='text' id='wdUsername' autocomplete='username' style='min-height:44px' value='" + wdEsc(s.username) + "'>" + scopePref("device") + "</p>" + "<p><label for='wdRemotePath'>" + mT("missing.webdavRemotePath","Remote path") + "</label> <input type='text' id='wdRemotePath' style='min-height:44px' value='" + wdEsc(s.remotePath || "nt-atlas-backup.json") + "'>" + scopePref("device") + "</p>" + "<p class='muted' id='wdMsg' aria-live='polite'></p><div class='row'><button type='button' class='btn' id='wdSave' style='min-height:44px'>" + mT("missing.webdavSaveSettings","Save settings") + "</button>" + scopePref("device") + "<button type='button' class='btn' id='wdSync' style='min-height:44px'>" + mT("missing.webdavSyncNow","Sync now") + "</button></div>"; if (wdHasPending(wdPendingNow())) h += "<p id='wdPending' role='alert'>" + mT("missing.webdavPendingPre","A WebDAV sync is pending: ") + "<button type='button' class='btn' id='wdRetry' style='min-height:44px'>" + mT("missing.webdavRetry","Retry") + "</button> <button type='button' class='btn' id='wdDiscard' style='min-height:44px'>" + mT("missing.webdavDiscard","Discard") + "</button></p>"; return section(mT("missing.webdavTitle","WebDAV sync"), h); } function wdVal(el, sel) { var n = el.querySelector(sel); return n ? String(n.value || "").trim() : ""; } function wdLoading(m) { if (NTApp.toast) NTApp.toast(mT("missing.loadingToast","Loading… try again in a moment")); if (m) m.textContent = mT("missing.webdavLoadingMsg","WebDAV is still loading — try again in a moment."); } function wdAfterSync() { if (typeof NTApp.renderMissing === "function") { try { NTApp.renderMissing(); } catch (e) { /* keep current card */ } } } function wdRunSync(m, fn) { if (typeof fn !== "function") { wdLoading(m); return; } var r; try { r = fn(); } catch (e) { if (m) m.textContent = mT("missing.webdavSyncFailPre","WebDAV sync failed: ") + (e && e.message ? e.message : e) + "."; return; } Promise.resolve(r).then(wdAfterSync).catch(function () { wdAfterSync(); }); } function wireWebdav(el, msg) { var wdMsg = el.querySelector("#wdMsg") || msg, saveBtn = el.querySelector("#wdSave"), syncBtn = el.querySelector("#wdSync"), retryBtn = el.querySelector("#wdRetry"), discardBtn = el.querySelector("#wdDiscard"); if (saveBtn) saveBtn.addEventListener("click", function () { var vals = { url: wdVal(el, "#wdUrl"), username: wdVal(el, "#wdUsername"), remotePath: wdVal(el, "#wdRemotePath") }, fn = typeof NTApp.saveWebdavSettings === "function" ? NTApp.saveWebdavSettings : (typeof NTApp.webdavSettings === "function" ? NTApp.webdavSettings : null), r = null; if (!fn) { wdLoading(wdMsg); return; } try { r = fn(vals); } catch (e) { if (wdMsg) wdMsg.textContent = mT("missing.webdavSettingsNotSavedPre","WebDAV settings were not saved: ") + (e && e.message ? e.message : e) + "."; return; } if (r === false) { if (wdMsg) wdMsg.textContent = mT("missing.webdavSettingsNotSaved","WebDAV settings were not saved."); return; } if (wdMsg) wdMsg.textContent = mT("missing.webdavSettingsSavedMsg","WebDAV settings saved. Your password is never saved — sync will prompt for it."); if (NTApp.toast) NTApp.toast(mT("missing.webdavSettingsSavedToast","WebDAV settings saved")); }); if (syncBtn) syncBtn.addEventListener("click", function () { wdRunSync(wdMsg, typeof NTApp.webdavSyncNow === "function" ? NTApp.webdavSyncNow : null); }); if (retryBtn) retryBtn.addEventListener("click", function () { wdRunSync(wdMsg, typeof NTApp.webdavRetry === "function" ? NTApp.webdavRetry : (typeof NTApp.webdavSyncNow === "function" ? NTApp.webdavSyncNow : null)); }); if (discardBtn) discardBtn.addEventListener("click", function () { if (typeof NTApp.discardWebdavPending !== "function") { wdLoading(wdMsg); return; } try { NTApp.discardWebdavPending(); } catch (e) { if (wdMsg) wdMsg.textContent = mT("missing.webdavDiscardFailPre","Pending sync was not discarded: ") + (e && e.message ? e.message : e) + "."; return; } var p = el.querySelector("#wdPending"); if (p) p.hidden = true; if (wdMsg) wdMsg.textContent = mT("missing.webdavDiscardedMsg","Pending WebDAV sync discarded."); }); }
/* US-228 remainder: guardian consent tick + PIN UI. PIN values are passed straight to the minors.js APIs (which own storage) and are never echoed, logged, or stored by this file; PIN inputs are cleared after each attempt. */
function cgBand() { if (typeof NTApp.minorBand === "function") { try { return NTApp.minorBand() || "none"; } catch (e) { return "none"; } } var ui = NTApp.S && NTApp.S.ui, b = ui && ui.minorBand; if (b === "off") return "none"; return (b === "6-9" || b === "10-12" || b === "13-17") ? b : "none"; } function cgIsMinorBand(b) { return b === "6-9" || b === "10-12" || b === "13-17"; }
function cgConsent() { if (typeof NTApp.minorConsent !== "function") return { given: false, by: null, at: null }; try { var c = NTApp.minorConsent(); return (c && c.given === true) ? c : { given: false, by: null, at: null }; } catch (e) { return { given: false, by: null, at: null }; } } function cgNeedsConsent() { return cgIsMinorBand(cgBand()) && !cgConsent().given; } function cgHasPin() { if (typeof NTApp.hasGuardianPin !== "function") return false; try { return !!NTApp.hasGuardianPin(); } catch (e) { return false; } }
function cgQueueCount() { if (typeof NTApp.guardianSignalCount !== "function") return null; try { var n = NTApp.guardianSignalCount(); return (typeof n === "number" && isFinite(n) && n >= 0) ? Math.floor(n) : null; } catch (e) { return null; } } function cgHasAnyApi() { return typeof NTApp.minorConsent === "function" || typeof NTApp.setMinorConsent === "function" || typeof NTApp.withdrawMinorConsent === "function" || typeof NTApp.setGuardianPin === "function" || typeof NTApp.guardianSignalCount === "function"; }
function cgRecordConsent(by) { if (typeof NTApp.setMinorConsent !== "function") return null; try { return NTApp.setMinorConsent(true, (typeof by === "string" && by.trim()) ? by.trim().slice(0, 80) : null); } catch (e) { return false; } } function cgConsentOk(r) { return r === true || !!(r && r.given === true); } function cgCheckPin(pin) { if (typeof NTApp.checkGuardianPin !== "function") return Promise.resolve(null); try { return Promise.resolve(NTApp.checkGuardianPin(pin)).then(function (ok) { return ok === true; }, function () { return false; }); } catch (e) { return Promise.resolve(false); } } function cgDoSetPin(pin) { try { return Promise.resolve(NTApp.setGuardianPin(pin)).then(function (v) { return v ? "ok" : "refused"; }, function () { return "refused"; }); } catch (e) { return Promise.resolve("refused"); } }
function cgSetPin(pin, conf, cur) { if (typeof NTApp.setGuardianPin !== "function") return Promise.resolve("unavailable"); if (typeof pin !== "string" || pin.length < 4 || pin.length > 64) return Promise.resolve("short"); if (pin !== conf) return Promise.resolve("mismatch"); if (!cgHasPin()) return cgDoSetPin(pin); if (typeof NTApp.checkGuardianPin !== "function") return Promise.resolve("wrongcurrent"); return cgCheckPin(cur || "").then(function (ok) { return ok ? cgDoSetPin(pin) : "wrongcurrent"; }); }
function cgDoWithdraw(pin) { try { return Promise.resolve(NTApp.withdrawMinorConsent(pin || "")).then(function (ok) { return ok === true ? "withdrawn" : "refused"; }, function () { return "refused"; }); } catch (e) { return Promise.resolve("refused"); } } function cgWithdraw(pin) { if (typeof NTApp.withdrawMinorConsent !== "function") return Promise.resolve("unavailable"); if (!cgHasPin()) return cgDoWithdraw(pin); if (!pin) return Promise.resolve("wrongpin"); if (typeof NTApp.checkGuardianPin !== "function") return cgDoWithdraw(pin); return cgCheckPin(pin).then(function (ok) { return ok ? cgDoWithdraw(pin) : "wrongpin"; }); } function cgStatusText() { var c = cgConsent(); if (cgNeedsConsent()) return mT("missing.guardianConsentPrompt", "A younger-reader age band is set and no guardian consent is recorded yet. Tick the consent box below and record it."); if (c.given) return mT("missing.guardianConsentRecorded", "Guardian consent is recorded for the younger-reader profile on this device."); if (cgIsMinorBand(cgBand())) return mT("missing.guardianConsentMissing", "No guardian consent is recorded yet."); return mT("missing.guardianBandOff", "No younger-reader age band is set. Pick an age band above; when one is set, guardian consent will be asked for here."); }
function cgPinMsg(code) { if (code === "ok") return mT("missing.guardianPinSaved", "Guardian PIN saved."); if (code === "mismatch") return mT("missing.guardianPinMismatch", "The new PIN and the repeat do not match. Nothing was changed."); if (code === "short") return mT("missing.guardianPinShort", "Choose a PIN of at least 4 characters. Nothing was changed."); if (code === "wrongcurrent") return mT("missing.guardianPinWrongCurrent", "Current PIN refused. Nothing was changed."); if (code === "unavailable") return mT("missing.guardianPinUnavailable", "The guardian PIN is unavailable. Reload the page and try again."); return mT("missing.guardianPinRefused", "The guardian PIN was not saved."); } function cgWithdrawMsg(code) { if (code === "withdrawn") return mT("missing.guardianWithdrawn", "Guardian consent withdrawn. The consent record, tell-a-grown-up queue, and tracked child profiles were cleared by the app."); if (code === "wrongpin") return mT("missing.guardianWrongPin", "PIN refused. Nothing was withdrawn and consent is kept."); if (code === "unavailable") return mT("missing.guardianWithdrawUnavailable", "Withdrawal is unavailable. Reload the page and try again."); return mT("missing.guardianWithdrawRefused", "Withdrawal was refused. Nothing was changed."); }
function cgWithdrawRow(hasPin) { var lbl = hasPin ? mT("missing.guardianWithdrawLabel", "Guardian PIN to withdraw consent ") : mT("missing.guardianWithdrawLabelNoPin", "Withdraw consent (no guardian PIN set \u2014 no PIN needed) "); var btn = hasPin ? mT("missing.guardianWithdrawBtn", "Withdraw consent with PIN") : mT("missing.guardianWithdrawBtnNoPin", "Withdraw consent (no PIN set)"); var aria = hasPin ? "Guardian PIN to withdraw consent" : "No guardian PIN set - withdrawal needs no PIN"; return "<div class='row'><label><span id='guardWithdrawLabelText'>" + lbl + "</span><input type='password' id='guardWithdrawPin' autocomplete='off' aria-label='" + aria + "'" + (hasPin ? "" : " hidden disabled") + "></label> <button type='button' class='btn' id='guardWithdrawBtn'>" + btn + "</button>" + scopePref("device") + "</div>"; }
function minorsGuardianCard() { if (!cgHasAnyApi()) return ""; var need = cgNeedsConsent(), given = cgConsent().given, hasPin = cgHasPin(), q = cgQueueCount(), h = ""; h += mT("missing.guardianIntro", "<p class='muted'>For younger readers, a guardian records consent on this device (no birthdate is stored) and can set a guardian PIN. The PIN is a local deterrent only: it is hashed by the app and never shown here. Withdrawing consent clears the consent record, the tell-a-grown-up queue, and tracked child profiles.</p>"); h += "<p class='muted' id='guardMsg' aria-live='polite' style='scroll-margin-top:calc(var(--anchor-offset) + 104px)'>" + escHtml(cgStatusText()) + "</p>"; if (q !== null) h += "<p class='muted'>" + mT("missing.guardianQueuePre", "Guardian queue: ") + "<span id='guardQueueCount'>" + q + "</span>" + mT("missing.guardianQueueSuffix", " tell-a-grown-up signal(s) waiting.") + " <button type='button' class='btn' id='guardQueueBtn'>" + mT("missing.guardianQueueRefresh", "Refresh count") + "</button></p>"; h += "<div id='guardConsentRow'" + (need ? "" : " hidden") + "><label><input type='checkbox' id='guardConsentTick'" + (given ? " checked disabled" : "") + "> <span>" + mT("missing.guardianConsentTick", "I am a parent/guardian and I consent to the younger-reader profile on this device") + "</span></label> <label>" + mT("missing.guardianByLabel", "Guardian name (optional) ") + "<input type='text' id='guardBy' maxlength='80' autocomplete='off'" + (given ? " disabled" : "") + "></label> <button type='button' class='btn' id='guardConsentBtn'" + (given ? " disabled hidden" : " disabled") + ">" + mT("missing.guardianRecordBtn", "Record consent") + "</button></div>"; h += "<h4>" + mT("missing.guardianPinTitle", "Guardian PIN") + "</h4><p class='muted' id='guardPinNote'>" + (hasPin ? mT("missing.guardianPinSet", "A guardian PIN is set on this device. Enter the current PIN to change it.") : mT("missing.guardianPinUnset", "No guardian PIN is set yet. Set one (at least 4 characters) to guard consent changes.")) + "</p><div id='guardPinRow'>"; if (hasPin) h += "<label>" + mT("missing.guardianPinCurrentLabel", "Current PIN ") + "<input type='password' id='guardPinCurrent' autocomplete='off' aria-label='Current guardian PIN'></label> "; h += "<label>" + mT("missing.guardianPinNewLabel", "New PIN ") + "<input type='password' id='guardPinNew' autocomplete='new-password' aria-label='New guardian PIN'></label> <label>" + mT("missing.guardianPinConfirmLabel", "Repeat new PIN ") + "<input type='password' id='guardPinConfirm' autocomplete='new-password' aria-label='Repeat new guardian PIN'></label> <button type='button' class='btn' id='guardPinBtn'>" + mT("missing.guardianPinSetBtn", "Set guardian PIN") + "</button></div>"; h += cgWithdrawRow(hasPin); return section(mT("missing.guardianTitle", "For younger readers (guardian consent &amp; PIN)"), h); } function cgEl(el, sel) { return el && el.querySelector ? el.querySelector(sel) : null; }
function cgVal(el, sel) { var n = cgEl(el, sel); return n ? String(n.value || "") : ""; } function cgClear(el, sel) { var n = cgEl(el, sel); if (n) n.value = ""; } function cgMsg(el, fb, text) { var m = cgEl(el, "#guardMsg") || fb; if (m) m.textContent = text; }
function cgRefreshGuard(el, fb) { var row = cgEl(el, "#guardConsentRow"), tick = cgEl(el, "#guardConsentTick"), btn = cgEl(el, "#guardConsentBtn"), by = cgEl(el, "#guardBy"), q = cgEl(el, "#guardQueueCount"), n = cgQueueCount(), given = cgConsent().given; if (row) row.hidden = !cgNeedsConsent(); if (tick) { tick.disabled = given; tick.checked = given; } if (btn) { btn.hidden = given; btn.disabled = given || !(tick && tick.checked); } if (by) by.disabled = given; if (q && n !== null) q.textContent = String(n); cgSyncWithdraw(el); cgMsg(el, fb, cgStatusText()); }
function cgSyncWithdraw(el) { var pin = cgEl(el, "#guardWithdrawPin"), btn = cgEl(el, "#guardWithdrawBtn"), lbl = cgEl(el, "#guardWithdrawLabelText"), hasPin = cgHasPin(); if (lbl) lbl.textContent = hasPin ? mT("missing.guardianWithdrawLabel", "Guardian PIN to withdraw consent ") : mT("missing.guardianWithdrawLabelNoPin", "Withdraw consent (no guardian PIN set \u2014 no PIN needed) "); if (btn) btn.textContent = hasPin ? mT("missing.guardianWithdrawBtn", "Withdraw consent with PIN") : mT("missing.guardianWithdrawBtnNoPin", "Withdraw consent (no PIN set)"); if (pin) { pin.hidden = !hasPin; pin.disabled = !hasPin; pin.setAttribute("aria-label", hasPin ? "Guardian PIN to withdraw consent" : "No guardian PIN set - withdrawal needs no PIN"); } }
function wireGuardConsent(el, fb) { var tick = cgEl(el, "#guardConsentTick"), btn = cgEl(el, "#guardConsentBtn"); if (tick) tick.addEventListener("change", function () { if (btn) btn.disabled = !tick.checked; }); if (btn) btn.addEventListener("click", function () { if (!tick || !tick.checked) { cgMsg(el, fb, mT("missing.guardianTickFirst", "Tick the guardian consent box first.")); return; } if (cgConsentOk(cgRecordConsent(cgVal(el, "#guardBy")))) { cgRefreshGuard(el, fb); cgMsg(el, fb, mT("missing.guardianConsentSaved", "Guardian consent recorded. Thank you.")); } else cgMsg(el, fb, mT("missing.guardianConsentFailed", "Guardian consent could not be recorded. Nothing was changed.")); }); } function wireGuardPin(el, fb) { var btn = cgEl(el, "#guardPinBtn"); if (!btn) return; btn.addEventListener("click", function () { var np = cgVal(el, "#guardPinNew"), cf = cgVal(el, "#guardPinConfirm"), cu = cgVal(el, "#guardPinCurrent"); cgClear(el, "#guardPinNew"); cgClear(el, "#guardPinConfirm"); cgClear(el, "#guardPinCurrent"); cgSetPin(np, cf, cu).then(function (code) { if (code === "ok") cgRefreshGuard(el, fb); cgMsg(el, fb, cgPinMsg(code)); }); }); }
function wireGuardWithdraw(el, fb) { var btn = cgEl(el, "#guardWithdrawBtn"); if (!btn) return; btn.addEventListener("click", function () { var pin = cgVal(el, "#guardWithdrawPin"); cgClear(el, "#guardWithdrawPin"); if (typeof window !== "undefined" && typeof window.confirm === "function" && !window.confirm(mT("missing.guardianWithdrawConfirm", "Withdraw guardian consent? This clears the consent record, the tell-a-grown-up queue, and tracked child profiles."))) return; cgWithdraw(pin).then(function (code) { if (code === "withdrawn") cgRefreshGuard(el, fb); cgMsg(el, fb, cgWithdrawMsg(code)); }); }); } function wireGuardQueue(el, fb) { var btn = cgEl(el, "#guardQueueBtn"); if (!btn) return; btn.addEventListener("click", function () { var n = cgQueueCount(), q = cgEl(el, "#guardQueueCount"); if (q && n !== null) q.textContent = String(n); cgMsg(el, fb, n === null ? mT("missing.guardianQueueUnavailable", "The guardian queue count is unavailable.") : (mT("missing.guardianQueuePre", "Guardian queue: ") + n + mT("missing.guardianQueueSuffix", " tell-a-grown-up signal(s) waiting."))); }); }
function cgBandClicked(ev) { var n = ev && ev.target; while (n) { if (n.getAttribute && n.getAttribute("data-minor-band")) return true; n = n.parentNode; } return false; } function wireMinorsGuardian(el, fb) { if (!el || !cgEl(el, "#guardMsg")) return; wireGuardConsent(el, fb); wireGuardPin(el, fb); wireGuardWithdraw(el, fb); wireGuardQueue(el, fb);
function onBand() { cgRefreshGuard(el, fb); } el.addEventListener("click", function (ev) { if (!cgBandClicked(ev)) return; if (typeof setTimeout === "function") setTimeout(onBand, 0); else onBand(); }); try { if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("nt-minor-band-changed", onBand); } catch (e) { /* event surface optional */ } cgRefreshGuard(el, fb); } NTApp.minorsGuardianUi = { cardHtml: minorsGuardianCard, wire: wireMinorsGuardian, needsConsent: cgNeedsConsent, recordConsent: cgRecordConsent, setPin: cgSetPin, withdraw: cgWithdraw, queueCount: cgQueueCount, hasPin: cgHasPin, band: cgBand };
