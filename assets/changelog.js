"use strict";
/* US-206 in-app changelog: "What's new" in About.
   EPIC.md US-206 -- as a user checking what I am running, I want an in-app
   changelog of user-facing changes in About so that I can see what changed
   and whether my data was affected. NTApp.CHANGELOG lists entries newest
   first, each { id, version, date, bullets[] }. Labels are wave names only
   ("Wave N") -- no calendar dates are claimed, so nothing here can predate
   the project. A parent-owned About button marked [data-changelog] opens
   the sheet by delegation (this file creates no header button); a small
   "new" dot is shown on every [data-changelog] button while the seen flag
   in localStorage (nt-atlas-changelog-seen) is not the top entry id, and
   opening the sheet records the top id and clears the dot.
   Sheet housekeeping mirrors comfort.js: role=dialog + aria-modal, Tab
   trapped among sheet buttons, Escape / backdrop / outside clicks close,
   focus returns to the element that opened the sheet, z-index 9100/9101
   below the shortcuts dialog (10000). Viewing the list changes no saved
   data. API: NTApp.CHANGELOG, NTApp.changelogHtml(), NTApp.openChangelog(),
   NTApp.closeChangelog(), NTApp.isChangelogOpen(), NTApp.wireChangelog(),
   NTApp.changelogHasUnseen(), NTApp.markChangelogSeen(),
   NTApp.updateChangelogBadges(). */
var changelogRoot = typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : {});
changelogRoot.NTApp = changelogRoot.NTApp || {};

var CHANGELOG_CSS = "#changelogBackdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9100}"
  + "#changelogSheet{position:fixed;left:0;right:0;bottom:0;z-index:9101;max-height:82vh;overflow:auto;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25)}"
  + "#changelogSheet .changelog-entry{border-top:1px solid var(--line,#e6e6ea);padding:14px 0}"
  + "#changelogSheet .changelog-entry h3{margin:0 0 2px}"
  + "#changelogSheet .changelog-when{font-weight:700;margin:0 0 6px}"
  + "#changelogSheet .changelog-entry ul{margin:0;padding-left:22px}"
  + "#changelogSheet .changelog-entry li{margin:0 0 4px;line-height:1.5}"
  + "#changelogSheet .changelog-act{min-height:48px;padding:10px 16px;font:inherit;font-size:1.05rem;cursor:pointer}"
  + "#changelogSheet[hidden],#changelogBackdrop[hidden]{display:none!important}"
  + ".changelog-new-dot{display:inline-block;width:9px;height:9px;margin-left:6px;border-radius:50%;background:var(--primary,#b3261e);vertical-align:middle}"
  + "@media print{#changelogSheet,#changelogBackdrop{display:none!important}}";

var CHANGELOG_SEEN_KEY = "nt-atlas-changelog-seen";

/* Newest first. Wave numbers descend 11 -> 1; `date` carries the same
   honest wave label as `version` rather than an invented calendar date. */
var CHANGELOG_ENTRIES = [
  {
    id: "wave-49", version: "All 27 covers & leaner boot", date: "Wave 49",
    bullets: [
      "Every book card now has cover art (27 books), the Search tab is fully translated to Spanish (1,011 interface strings), and five more non-essential scripts moved off the critical boot path (23 upfront).",
      "Strict recount: 202 done, 26 feasible remainders, 25 blocked by design. Firefox legs now record honest environment skips with the engine switch wired in both test tools.",
      "The worst palette-offending illustrations are being regenerated inside the locked palette; the automatic style check keeps failing honestly until they pass."
    ]
  },
  { id: "wave-48", version: "Book covers, motif legend & style gate", date: "Wave 48",
    bullets: [
      "Book cards now carry generated cover art for the first sixteen books (lazy, with the existing motif fallback), chapter-head illustrations load eagerly as the likely largest paint, and non-essential diagnostics code moves off the critical boot path.",
      "A motif legend in Symbols lists every shipped illustration with its meaning, the image tool gains a human-review contact sheet and an automatic palette check (which currently fails several scenes honestly, recorded rather than hidden), and it still refuses to overwrite approved art."
    ]
  },
  {
    id: "wave-47", version: "Layout stability fixed, gates hardened", date: "Wave 47",
    bullets: [
      "Layout stability now passes Lighthouse on both pages (CLS within budget) after reserving viewport space for async views and parallelising tab script loading; largest-content paint on a simulated slow phone still misses its target and stays recorded as open work.",
      "Build gates now fail hard on a stale shipped search index and on any illustration over its size budget or mismatching its manifest hash, and the image generator refuses to overwrite human-approved assets.",
      "The Overview tab is fully translated to Spanish (960 interface strings), and the third Luna illustration batch is wired (Gethsemane and John 1 chapter art, John medallion, parallels spot)."
    ]
  },
  { id: "wave-46", version: "Real Lighthouse numbers & third Luna batch", date: "Wave 46",
    bullets: [
      "Strict recount at this wave: 201 stories done, 27 feasible remainders, 25 blocked by design, tooling blockers cleared.", "Real Lighthouse now runs in the documented local check and both pages fail its targets honestly (slow-phone LCP ~7s, layout shift above budget) — recorded as the performance work queue, with proxy numbers never substituted.", "Social preview images now have a real recorded browser run (578 PNGs within limits), lectionary Old Testament readings link to covered passages, and a third Luna illustration batch ships." ] },
  { id: "wave-45", version: "Full coverage & second Luna batch", date: "Wave 45",
    bullets: [
      "Smoke coverage now spans every view from disk and every view at both phone and desktop sizes (36 exact baselines), so layout regressions are caught wherever they land.", "Search ships a prebuilt index (loaded only when you search) instead of building one from scratch, while keeping identical results; co-reading gains an opt-in device voice for the reader's turn.", "A second set of Luna illustrations is generated and the first set is wired into chapter art slots as honest labelled concepts, with a recorded social-preview run report as evidence." ] },
  { id: "wave-44", version: "Contrast, entities & Luna images", date: "Wave 44",
    bullets: [
      "Colour contrast strengthened across all themes and the panel fade replaced with a subtle slide, so automated accessibility checks pass at rest in light, dark, sepia and contrast modes.", "Entity pages now cover all seven kinds (291 pages: people, places, teachings, doctrines, quotes, parallels and plans), and the idle loader no longer downloads tab tools before you open them.", "First Luna-generated illustrations ship (compressed, with a reproducible generation tool and manifest), per-book offline storage gets a remove/retry interface with a Ready-offline indicator, and the Spanish interface is completed in Memorize." ] },
  { id: "wave-43", version: "Accessibility fixes & strict recount", date: "Wave 43",
    bullets: [
      "Live accessibility auditing across all 18 views is now clean of the previously surfaced defects: character chips announce name and role together, the chapter text no longer misuses list semantics, and contrast and labelling violations are fixed.", "Hymn entries gained honest external-link slots (rendered only when a maintainer supplies a verified https address in the new hymn-urls.json — no invented links).", "A strict recount puts the programme at 192 of 253 stories fully done, with the feasible remainder, design-blocked and tooling-blocked sets itemised in docs/recount-wave43.md; the Luna image route works again via CLI, reopening illustration work." ] },
  { id: "wave-42", version: "Lazy activation & full Spanish reader", date: "Wave 42",
    bullets: [
      "First load is dramatically lighter: only 29 core scripts load upfront and each tab's tools load when you open it; book text loads per-book on demand (first-paint payload cut by roughly three quarters).",
      "The Reader surfaces — help, chapter cards, flagged-passage prompts, co-reading bar and toasts — are now fully in Spanish too, completing the interface translation.",
      "Accessibility auditing now covers all 18 views live (landmark violations fixed), and the checker gained a verbatim-substring gate tying commentary claims to the underlying verse text."
    ]
  },
  { id: "wave-41", version: "Entity pages & lazy loading", date: "Wave 41",
    bullets: [
      "113 entity pages (people and places) join the published site: every person and place named in at least two verses gets a page listing each mention, all derived only from the shipped text.",
      "Search now builds its index lazily on your first search instead of when you open the tab, and the app gains per-tab view loaders and a per-book data loader (activation staged carefully so nothing reads empty text).",
      "The smoke harness now also verifies the app opened straight from disk (file://) across the main views and captures size baselines for the Memorize, Search and Plans views on phones."
    ]
  },
  {
    id: "wave-40", version: "Book intros & offline pack", date: "Wave 40",
    bullets: [
      "Every book page now opens with a full guided introduction (200+ words, drawn from the book's own summary data), and the sitemap is gated to match the generated page manifest exactly.", "The portable data pack ships as a ZIP (USFM, checksums, licence and citation) with per-item ready status, and Diagnostics can verify the pack from cache alone in airplane mode.", "Checker coverage grew: service-worker update simulation and a keyboard-only grading journey in the smoke tests, a documented Lighthouse-proxy measurement run, and a safe prerender-merge tool for publishing clean chapter URLs."
    ]
  },
  { id: "wave-39", version: "Guardian queue & care scopes", date: "Wave 39",
    bullets: [
      "Guardians can now acknowledge a child's signals from the PIN-unlocked queue (recorded on this device, guest-safe), and sharing in any younger-reader band asks for the guardian PIN first — one share per correct PIN, nothing copies on cancel or a wrong PIN.",
      "Care requests carry a scope (anonymous, first-name, named, follow-up) that controls exactly what share summaries and handover sheets reveal; older entries migrate to anonymous until upgraded.",
      "Deployment bundles land you where they intended (start view/plan honoured, bundle name and date shown in Missing), evidence packs carry a SHA-256 hash with a stale-build gate, and lectionary rows link Old Testament references to the New Testament passages quoting them."
    ] },
  { id: "wave-38", version: "Continue, pseudonyms & OG images", date: "Wave 38",
    bullets: [
      "Flagged passages gain a grown-up-gated Continue (PIN or recorded consent opens that one verse; refusals queue a signal for a grown-up), and Skip-for-now deferrals now persist across reloads with a guardian reset.",
      "Profiles get pseudonym defaults for sharing, decks can report-and-hide entries, and the guardian queue can be unlocked by PIN to read a child's signals (acknowledgement waits on a minors API that does not exist yet, labelled honestly).",
      "Prerendered pages now carry 1200×630 social-preview images, citations carry their emission date with a data-pack gate in the checker, and NOTICE maps every tracked file to its licence row with a completeness gate."
    ]
  }, { id: "wave-37", version: "Co-reading, kids limits & guardian tools", date: "Wave 37",
    bullets: [
      "Kids modes gain short-verse limits for new cards (12 words or fewer in the younger bands) and a calmer streak experience, and a co-read mode lets a grown-up and a child take turns reading verse by verse with a typed discussion prompt and PIN-gated exit.",
      "New arrivals get a dismissible orientation bar when they land mid-chapter, and if saving is blocked by the browser the app says so plainly instead of pretending.",
      "Guardians get consent recording, PIN setting and PIN-gated withdrawal in Missing; shared verse links use clean book/chapter URLs on prerender pages, and import previews note where the bundled wording differs from familiar KJV phrasing (John 3:16 and friends)." ]
  }, { id: "wave-36", version: "Auto-advance, templates & install prompt", date: "Wave 36",
    bullets: [
      "Memorize gains an optional auto-advance pause (3, 5 or 8 seconds after the first-words cue; off by default), deck exports can carry your memory hooks and image cues, and study packets can be saved as reusable templates.", "Every stored preference now says whether it applies to this profile or the whole device, the favourites empty state gets its illustration, and the install offer appears once after your first finished chapter — dismissing it pauses offers for 30 days."
    ] },
  { id: "wave-35", version: "Missing & Memorize in Spanish", date: "Wave 35",
    bullets: [
      "The Missing view and Memorize now follow your language setting in Spanish too — their cards, controls and dialogs, not just the Reader.",
      "The size budget checker tightens: first-visit download, per-file and script-count ceilings now fail the build when they grow, and a throttled-CPU performance gate joins the perf tooling so slowdowns on modest phones get caught in testing.",
      "A fresh feasibility recount (170 of 253 stories strictly done) now ships in the docs with evidence per remaining item."
    ] },
  { id: "wave-34", version: "Book art everywhere & Spanish Reader", date: "Wave 34",
    bullets: [
      "Every book now opens with its own hand-drawn head illustration — all 260 chapters covered — and the remaining empty states (Memorize with no cards or nothing due, and no active plan) get illustrations with a plain reason and a working next step; a notes illustration now stands ready for any chapter that ever lacks notes.",
      "The Reader's chrome — pickers, transport, voice, font and spacing controls — now follows your language setting (English and Spanish), joining the Missing view and notices translated earlier.",
      "Developer testing gains committed screenshot baselines, a Chromium + WebKit browser matrix, and extra phone-viewport smoke passes in the headless harness."
    ]
  }, { id: "wave-33", version: "On-demand notes, WebDAV sync & test harness", date: "Wave 33",
    bullets: [
      "Verse notes for Acts, the later Paul letters, Hebrews–Jude and Revelation now load when you open those books instead of at startup, joining the other optional modules deferred in wave 32.",
      "Bring your own WebDAV server to sync backups between devices: server and username are saved on this device only, the password is asked fresh each sync and never stored, remote backups merge with an undo snapshot, and failures queue for retry.",
      "New developer tooling: a headless browser smoke harness, an accessibility checker (static + axe), a performance baseline report, and a data-pack card in Diagnostics that can verify all 7,941 bundled verses against their hashes in your browser."
    ]
  }, { id: "wave-32", version: "Faster first load & empty states", date: "Wave 32",
    bullets: [
      "Fifteen optional modules (exports, QR, picture-in-picture, notices and more) now load quietly after first paint instead of blocking the cold start — about 248 KB less upfront; everything still works offline once loaded. Large downloads on slow connections now ask first with the size in KB.",
      "Empty states gain small illustrations with a plain reason and a working next action — wired first for search, bookmarks and finished quizzes — and place cards gain hand-drawn SVG scene marks where licensed photos are not available.",
      "The checker now also verifies every Old Testament quote target exists, and progress can be exported as a study bundle or cohort roster (counts only, no note text)."
    ]
  }, { id: "wave-31", version: "Care requests, guardian PIN & flagged verses", date: "Wave 31",
    bullets: [
      "Care requests can be marked shared (visible in the care panel on this device) or private, and revoked any time; notes and prayers marked device-only are never included in backups, even when private notes are.",
      "Guardians can record consent and set a local PIN for the children's reading bands (a deterrent on this device, not strong security), withdraw consent to erase held signals, and give each child their own profile. Flagged verses show a preview card in younger bands with Skip for now and Tell a grown-up.",
      "Bibliography exports now carry the sourced BSB organisation/URL (corporate author in CSL) with honest omissions elsewhere, and the data pack also ships a USFM text with licence/citation sidecars and checksums for every file."
    ]
  }, { id: "wave-30", version: "ePub export, evidence pack & project docs", date: "Wave 30",
    bullets: [
      "Export the current book as an ePub for your ebook reader (headings, summaries and your chapter notes included; private notes stay out unless you include them), and download an evidence pack (storage inventory, counts and settings — never your notes or prayers) for support.",
      "Every backup and import now states its scope plainly: backups cover all profiles; imports restore per profile (merge keeps your active profile, replace switches to the backup's active profile and warns about profiles it drops). LICENSE and NOTICE files document what is bundled and that the project licence choice is still the maintainer's to make; the ethics charter, code of conduct, contributing guide and credits registry are published."
    ]
  }, { id: "wave-29", version: "Care plans, guest sessions & full quiz coverage", date: "Wave 29",
    bullets: [
      "Care: pick a situation (grief, anxiety, illness, loneliness and more) to generate a care plan with passages and reasons, an opening line, listening questions and a printable participant page; dated check-in intentions can be completed or snoozed and surface when due.",
      "Try the app as a guest: a guest session discards its changes on exit and never writes them to storage; deleting a custom deck moves its cards back to the main deck. Children get a Tell a grown-up button that queues a private signal for the guardian.",
      "Chapter quizzes now cover every chapter (summary-built questions labelled honestly where no curated quiz exists) with an Explain it back self-check; every verse note shows its dataset source, an errata log lives in docs, and versioned static JSON endpoints with an OpenAPI description are generated from the text."
    ]
  }, { id: "wave-28", version: "Profiles, full lectionary & import choices", date: "Wave 28",
    bullets: [
      "Separate profiles per person (switch or create in What am I missing?) keep each reader's cards, progress, notes and prayers apart while settings stay shared.",
      "The lectionary now covers a full 52-Sunday year with Old Testament and psalm references (see your Bible for those texts), original collects, and a daily morning/evening office cycle.",
      "Backup import previews per-section differences (chapters, starred verses, card conflicts with mine/backup values, notes) with keep/skip choices and a keep-both mode for notes; notices storage-key descriptions now read in Spanish too, and the next book's first chapter page prefetches quietly on idle when your connection allows."
    ]
  }, { id: "wave-27", version: "Prerendered pages, encrypted backups & anchors", date: "Wave 27",
    bullets: [
      "A prerender build now generates a crawlable page per chapter and per book (287 pages with canonical URLs, structured data, breadcrumbs and verse lists) that search engines can index while still opening the full app; every verse also has a stable anchor id like john-1-14.",
      "Backups can be encrypted with a passphrase (AES-GCM, nothing leaves the device) and decrypted on import with the same preview and undo flow; marking a chapter read now hints at the three pray-this-passage prompts in the prayer card.",
      "When saving fails, the warning banner now shows real storage status (persisted or not, usage against quota) with a one-tap request for persistent storage, and Help gains illustrated iPhone/iPad install steps."
    ]
  }, { id: "wave-26", version: "Named decks, hymns & assignment links", date: "Wave 26",
    bullets: [
      "Flashcards can now be organized into named decks (create decks, move cards between them, and review one deck at a time with its own due count); the Reader gains its floating picture-in-picture opener with an honest Chromium-only label.",
      "Printed packets come in Participant and Leader versions (leader adds discussion prompts and answers), with an optional checkbox to seed the passage verses into your deck; assignment links (#assign/…) open a set passage and record completion locally when you mark the chapter read.",
      "A hymn index (36 entries, titles and tunes with passage links, no lyrics) is searchable from the home screen, and two backup/progress files can be compared side by side in the Missing view without importing either."
    ]
  }, { id: "wave-25", version: "Chapter art, icon set & sensitive-note privacy", date: "Wave 25",
    bullets: [
      "John chapters now open with a small hand-drawn scene for each chapter (21 in total), hidden automatically when art is turned off; the icon set gains the missing everyday icons plus filled variants for starred and key states.",
      "Chapter notes and prayers marked sensitive stay on this device: they are left out of journal and backup exports unless you explicitly include them, and the comparison view now marks where the KJV wording differs from the base text with a licence badge per text.",
      "Bibliography records carry structured author/year/publisher data where the repo evidences it (BibTeX and CSL exports use it), and a data-pack builder tool generates a checksummed USFM pack of the bundled text for reuse."
    ]
  }, { id: "wave-24", version: "Voice commands, QR presenter & honest imports", date: "Wave 24",
    bullets: [
      "Voice control for switch scanning now understands go to John 3:16 (including spoken numbers), view names like go to search, and start/stop scanning phrases, alongside the existing verse commands.",
      "Memorize cards gain a Hear first words cue that speaks only the first three words before you reveal, and the daily examen now introduces itself once instead of on every visit.",
      "A QR code for the current passage can be shown for phones to scan, with the link as copyable text; Anki exports now carry your mnemonic hooks in a fourth column, and the import sheet wording now states exactly what import does (starred plus a due-now card per verse, chapters preview-only)."
    ]
  }, { id: "wave-23", version: "Install shortcuts, due banner & licences", date: "Wave 23",
    bullets: [
      "Long-press the installed app icon for Read, Memorize and Search shortcuts, and the app now remembers the browser install prompt so it can be offered at a natural moment.",
      "When cards are due, the home screen opens with a clear due banner and a Review now button (Later dismisses it for the session only).",
      "Canonical and Open Graph URLs plus WebSite structured data (JSON-LD) help search engines and link previews find the real app; LICENSE and NOTICE files now record exactly what may be reused and what may not.",
      "New docs cover support and troubleshooting, a measurement-ethics charter, and a code of conduct."
    ]
  }, { id: "wave-22", version: "Notices in Spanish, contrast fixes & honest audit", date: "Wave 22",
    bullets: [
      "The Privacy & notices sheet now translates with the language toggle (headings, controls and body; the storage-key list stays English), re-rendering in place if the language changes while open.",
      "A documented accessibility checklist now records measured contrast ratios, zoom behaviour and keyboard paths; four low-contrast pairings it found are fixed.",
      "An honest feasibility audit of every remaining story is published in the repo docs: 125 stories verified complete in code, 91 feasible tails scheduled, 12 waiting on illustration tooling, 25 blocked on decisions outside the codebase. Luna illustration generation was probed twice and is currently unavailable (provider start failure, then usage limit), so the illustration set waits on tooling."
    ]
  },
  { id: "wave-21", version: "Word highlight, certificates & floating reader", date: "Wave 21", bullets: [
      "While listening, the current word lights up in many browsers so your eyes can follow along word by word (verse highlighting everywhere else, unchanged).",
      "Settings gains Certificates (earned milestones you can print with your name), Reset one book (clear a single book after seeing exact counts), and a Floating reader that pops the chapter into picture-in-picture where supported.",
      "All settings and tab labels now translate with the language toggle, the audio popover surfaces pause/resume and voice choices, and parallel passages gained synoptic cross-references."
    ]
  },
  { id: "wave-20", version: "Scanning everywhere & exports", date: "Wave 20",
    bullets: [
      "Switch scanning now travels with you: start it on any screen and it highlights that screen's buttons, re-collecting automatically when you move.",
      "Backup reminders grow up: wording escalates after 90 days, a snooze of 30 days follows an ignored reminder, and your first starred verse earns its own gentle prompt.",
      "Low battery (at or under 20%, unplugged) now offers Lite mode once, and the bibliography can be downloaded as BibTeX or CSL JSON for your own notes.",
      "Zooming to 200% now keeps sheet headers, the progress percentage and the scan bar usable instead of squeezing them off screen."
    ]
  },
  { id: "wave-19", version: "Imports, notices & polish", date: "Wave 19",
    bullets: [
      "Paste a list of references from notes or another app and import the valid ones straight into your starred verses, with a preview of what was skipped.",
      "A Privacy & notices sheet now explains exactly what is stored on your device, the text licences, and accessibility features - no tracking, ever.",
      "Memorize cards can now be heard aloud, keyboard focus is clearer everywhere, and small tap targets were brought up to size."
    ]
  },
  { id: "wave-18", version: "Age profiles, packets & icons", date: "Wave 18",
    bullets: [
      "Reader age presets (6-9, 10-12, 13-17) simplify the home screen and hide adult surfaces for younger readers - a comfort preset, not parental controls, and always reversible.",
      "Build a printable study packet for any passage: text, summary, discussion questions and lined note pages.",
      "A gentle nudge appears in Settings when your saved progress has no recent backup, and search and home empty states now offer a clear next step.",
      "Proper install icons, a sitemap, and a stricter security policy (CSP) ship with this release."
    ]
  },
  { id: "wave-17", version: "Scanning, lite mode & visiting", date: "Wave 17",
    bullets: [
      "Switch scanning highlights verses one by one so you can choose with a single key or tap, and simple voice commands like next verse and memorize now work where supported.",
      "Lite mode turns off pictures and animation for slow connections or older phones, without changing anything you have saved.",
      "Visiting someone now has a care sheet with short passages to read or hear, plus a small visit checklist that stays on your device.",
      "Sources & citations lists exactly what this reader is built from, with stable IDs you can quote."
    ]
  },
  { id: "wave-16", version: "Languages, questions & card tags", date: "Wave 16",
    bullets: [
      "Chrome labels now switch between English and Spanish, with a right-to-left layout option for Arabic, Hebrew, Persian and Urdu readers (the Bible text itself stays in English).",
      "Some chapters end with friendly check questions, and group discussion questions sit beside the Listen button.",
      "Your audio choices gained a small popover, flashcards gained tags and tiny memory hooks, and there is a printable kids checklist for all 260 chapters."
    ]
  },
  { id: "wave-11", version: "What's new in About", date: "Wave 11",
    bullets: [
      "A What's new list now lives in About, so you can see what changed without leaving the app.",
      "A small dot marks the button while there is an entry you have not opened yet; opening the list clears it.",
      "Reading this list changes nothing you have saved - bookmarks, highlights, plans and progress stay as they are."
    ]
  },
  { id: "wave-10", version: "Accessibility & comfort", date: "Wave 10",
    bullets: [
      "A Comfort button opens calming passages in large text, with Listen, Read and Share one tap away and no streak demands attached.",
      "Focus mode clears the clutter down to plain text, and a reading ruler dims everything except the line you are on.",
      "Reader controls moved within thumb reach at the bottom of the screen, with bigger tap targets.",
      "Keyboard shortcuts gained a help dialog and fuller arrow, Home and Page key support for long chapters."
    ]
  },
  { id: "wave-9", version: "Plans & memorization", date: "Wave 9",
    bullets: [
      "Reading plans became easier to start, follow and finish, with gentle weekly goals instead of all-or-nothing streaks.",
      "Memorization decks grew up: starred verses turn into flashcards you can review a few at a time.",
      "Chapter quizzes and a flexible weekly rhythm help spaced review fit around a real week."
    ] }, { id: "wave-8", version: "Offline reading", date: "Wave 8",
    bullets: [
      "The atlas now works offline: once loaded, chapters and tools stay available without a connection.",
      "When a newer version is ready the app says so and lets you reload, instead of swapping pages under you.",
      "The app can be added to your home screen and opens like a regular app."
    ] }, { id: "wave-7", version: "Themes & display", date: "Wave 7",
    bullets: [
      "Reading themes and text sizes expanded, including larger sizes, bolder text and wider spacing choices.",
      "An Auto theme follows your device light or dark setting, and sepia and high-contrast options cover bright light.",
      "Decorative art can be switched off entirely when you want plain text and nothing else."
    ]
  },
  { id: "wave-6", version: "Maps, places & journeys", date: "Wave 6", bullets: [
      "Places gained a map view with region tags, so geography can be pictured alongside the list.",
      "Journey routes for Jesus' ministry and Paul's travels are drawn over the map, step by step.",
      "People pages now trace each character's appearances in story order, keeping same-name figures distinct." ] },
  { id: "wave-5", version: "Study notes & cross-references", date: "Wave 5", bullets: [
      "Section-by-section study notes sit beside the text for the Gospels, Acts, the letters and Revelation.",
      "Single-verse notes split out the hardest passages so no tricky verse is buried in a paragraph.",
      "Old Testament quotations are labelled by kind - quote, citation, allusion or echo - with the source passage alongside." ] },
  { id: "wave-4", version: "Search & reference tools", date: "Wave 4", bullets: [
      "Search understands quoted phrases, abbreviations and misspellings, so typed references resolve the forgiving way.",
      "Tappable words open glossaries and concordance entries in place, without leaving the passage you are reading.",
      "Cross-references, timelines and parallel passages make it easier to follow threads across the canon." ] },
  { id: "wave-3", version: "Languages", date: "Wave 3", bullets: [
      "The app interface can be shown in more than one language, with book names following the chosen language.",
      "Other translations were handled honestly: freely usable texts are shown with their licence, others by publisher link.",
      "Spoken book and chapter names in search were added, so references can be typed the way they are heard." ] },
  { id: "wave-2", version: "Bookmarks, highlights & journal", date: "Wave 2", bullets: [
      "Bookmarks, colour highlights and personal notes keep study marks separate from memorization stars.", "Tapping a verse opens one tidy action sheet - copy, share, listen, highlight, note - instead of accidental toggles.", "Your marks can be exported as a readable study sheet, and mistakes can be undone from the toast." ] },
  { id: "wave-1", version: "Reader foundations", date: "Wave 1", bullets: [
      "The Reader opened at the exact verse where you left off, with a contents bar that always shows where you are.", "Find-in-chapter and go-to-verse boxes made long chapters quick to navigate.", "Listen lets any chapter be heard aloud, with speed control, one tap from where you are reading." ] }
];

var changelogSheetEl = null, changelogBackdropEl = null, changelogReturnEl = null, changelogWired = false, changelogBadgeGuard = false;

function changelogEsc(s) {
  if (typeof changelogRoot.NTApp.esc === "function") return changelogRoot.NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function changelogTop() { return CHANGELOG_ENTRIES.length ? CHANGELOG_ENTRIES[0] : null; }
function changelogTopId() { var t = changelogTop(); return t && t.id ? String(t.id) : ""; }
function changelogSeenId() {
  try {
    if (typeof localStorage === "undefined" || !localStorage) return null;
    return localStorage.getItem(CHANGELOG_SEEN_KEY);
  } catch (e) { return null; }
}
function changelogMarkSeen() {
  var id = changelogTopId();
  if (!id) return id;
  try {
    if (typeof localStorage !== "undefined" && localStorage) localStorage.setItem(CHANGELOG_SEEN_KEY, id);
  } catch (e) { /* storage unavailable: badge logic simply stays unseen */ }
  return id;
}
function changelogHasUnseen() {
  if (!changelogTopId()) return false;
  return changelogSeenId() !== changelogTopId();
}
function changelogEntryHtml(e) {
  var items = (e.bullets || []).map(function (b) { return "<li>" + changelogEsc(b) + "</li>"; }).join("");
  return "<section class='changelog-entry'><h3>" + changelogEsc(e.version) + "</h3>" +
    "<p class='changelog-when muted'>" + changelogEsc(e.date) + "</p><ul>" + items + "</ul></section>";
}
function changelogHtml() { var items = CHANGELOG_ENTRIES.map(changelogEntryHtml).join("");
  return "<div class='row' style='align-items:center;justify-content:space-between'>" +
    "<h2 id='changelogSheetTitle' style='margin:0'>What's new</h2>" +
    "<button type='button' class='btn tonal changelog-act' data-changelog-act='close'>Close</button></div>" +
    "<p class='muted' style='font-size:1.05rem'>Recent changes to this app, newest first. Opening this list does not change your bookmarks, highlights, plans or progress.</p>" +
    items +
    "<p class='muted'>Entries are labelled by release wave rather than date. Your saved work stays in this browser unless you export it.</p>";
}
function changelogIsOpen() { return !!(changelogSheetEl && !changelogSheetEl.hidden); } function changelogClose(returnFocus) {
  if (changelogSheetEl) changelogSheetEl.hidden = true; if (changelogBackdropEl) changelogBackdropEl.hidden = true;
  if (!returnFocus) return;
  var target = changelogReturnEl && changelogReturnEl.focus ? changelogReturnEl : null;
  if (target && target.focus) target.focus();
}
function changelogOpen() {
  if (!changelogEnsureEls()) return false;
  changelogReturnEl = (typeof document !== "undefined" && document.activeElement) || null;
  changelogSheetEl.innerHTML = changelogHtml();
  changelogMarkSeen();
  changelogUpdateBadges();
  changelogBackdropEl.hidden = false;
  changelogSheetEl.hidden = false;
  var btns = changelogSheetEl.querySelectorAll ? changelogSheetEl.querySelectorAll("button") : [];
  if (btns[0] && btns[0].focus) btns[0].focus();
  return true;
}
function changelogTrapTab(e) {
  var btns = changelogSheetEl.querySelectorAll ? changelogSheetEl.querySelectorAll("button") : [];
  var visible = [];
  for (var i = 0; i < btns.length; i++) { if (!btns[i].hidden && !btns[i].disabled) visible.push(btns[i]); }
  if (!visible.length) return;
  var first = visible[0], last = visible[visible.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function changelogOnKeydown(e) {
  if (!changelogIsOpen() || !e) return;
  if (e.key === "Escape") {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    changelogClose(true);
    return;
  }
  if (e.key === "Tab") changelogTrapTab(e);
}
function changelogOnSheetClick(e) {
  if (!e || !e.target) return;
  var el = e.target;
  while (el && el !== changelogSheetEl) {
    if (el.dataset && el.dataset.changelogAct === "close") {
      if (e.preventDefault) e.preventDefault();
      changelogClose(true);
      return;
    }
    el = el.parentNode;
  }
}
function changelogTriggerOf(target) {
  var el = target;
  while (el) {
    if (el.getAttribute && el.getAttribute("data-changelog") !== null && el.getAttribute("data-changelog") !== undefined) return el;
    if (el.dataset && "changelog" in el.dataset) return el;
    // A plain [data-changelog] attribute with no value reads as "" via
    // getAttribute; the check above already caught it, so only the
    // parent chain remains to walk.
    el = el.parentNode;
  }
  return null;
}
function changelogInside(target) { var el = target;
  while (el) {
    if (el === changelogSheetEl || el === changelogBackdropEl) return true;
    el = el.parentNode;
  }
  return false;
}
function changelogOnDocClick(e) { if (!e || !e.target) return;
  var trigger = changelogTriggerOf(e.target);
  if (trigger) {
    if (e.preventDefault) e.preventDefault();
    changelogOpen();
    return;
  }
  if (!changelogIsOpen()) return;
  if (changelogInside(e.target)) return;
  changelogClose(false);
}
function changelogDotOf(btn) {
  if (!btn || !btn.querySelectorAll) return null; var dots = btn.querySelectorAll(".changelog-new-dot");
  return dots && dots.length ? dots[0] : null;
}
function changelogSyncBadge(btn, unseen) {
  var dot = changelogDotOf(btn);
  if (unseen && !dot && btn.appendChild) {
    var span = document.createElement("span");
    span.className = "changelog-new-dot"; if (span.setAttribute) { span.setAttribute("role", "img"); span.setAttribute("aria-label", "New"); }
    span.setAttribute("aria-hidden", "true");
    btn.appendChild(span);
  } else if (!unseen && dot && dot.parentNode && dot.parentNode.removeChild) {
    dot.parentNode.removeChild(dot);
  }
}
function changelogUpdateBadges() {
  if (changelogBadgeGuard) return false;
  if (typeof document === "undefined" || !document.querySelectorAll) return false;
  changelogBadgeGuard = true;
  try {
    var unseen = changelogHasUnseen();
    var btns = document.querySelectorAll("[data-changelog]");
    for (var i = 0; i < btns.length; i++) changelogSyncBadge(btns[i], unseen);
    return true;
  } finally {
    changelogBadgeGuard = false;
  }
}
function changelogEnsureStyle() {
  if (document.getElementById("changelogStyle")) return true; var el = document.createElement("style"); el.id = "changelogStyle";
  el.type = "text/css";
  el.textContent = CHANGELOG_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function changelogEnsureEls() {
  if (changelogSheetEl && changelogBackdropEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  changelogEnsureStyle();
  changelogBackdropEl = document.createElement("div");
  changelogBackdropEl.id = "changelogBackdrop";
  changelogBackdropEl.className = "changelog-backdrop";
  changelogBackdropEl.setAttribute("aria-hidden", "true");
  changelogBackdropEl.hidden = true;
  changelogBackdropEl.addEventListener("click", function () { changelogClose(true); });
  changelogSheetEl = document.createElement("div");
  changelogSheetEl.id = "changelogSheet";
  changelogSheetEl.className = "changelog-sheet";
  changelogSheetEl.setAttribute("role", "dialog");
  changelogSheetEl.setAttribute("aria-modal", "true");
  changelogSheetEl.setAttribute("aria-labelledby", "changelogSheetTitle");
  changelogSheetEl.hidden = true;
  changelogSheetEl.addEventListener("click", changelogOnSheetClick);
  document.body.appendChild(changelogBackdropEl);
  document.body.appendChild(changelogSheetEl);
  return true;
}
function changelogWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!changelogEnsureEls()) return false;
  changelogUpdateBadges();
  if (changelogWired) return true; changelogWired = true;
  document.addEventListener("click", changelogOnDocClick, false);
  document.addEventListener("keydown", changelogOnKeydown, false);
  if (typeof MutationObserver === "function" && document.body) {
    var observer = new MutationObserver(function () { changelogUpdateBadges(); });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  return true;
}

changelogRoot.NTApp.CHANGELOG = CHANGELOG_ENTRIES.slice(); changelogRoot.NTApp.changelogHtml = changelogHtml; changelogRoot.NTApp.openChangelog = changelogOpen;
changelogRoot.NTApp.closeChangelog = function () { changelogClose(true); }; changelogRoot.NTApp.isChangelogOpen = changelogIsOpen; changelogRoot.NTApp.wireChangelog = changelogWire;
changelogRoot.NTApp.changelogHasUnseen = changelogHasUnseen; changelogRoot.NTApp.markChangelogSeen = changelogMarkSeen; changelogRoot.NTApp.updateChangelogBadges = changelogUpdateBadges;
if (typeof document !== "undefined") {
  if (document.body) changelogWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", changelogWire);
}
