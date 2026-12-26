# New Testament Atlas

Offline local web app: the full New Testament in the Berean Standard Bible (BSB, free to share, NA28-based Greek text), all 27 books / 260 chapters / 7,941 verses, with visualizations, per-book scholar summaries, spaced-repetition flashcards, quizzes, search, reading plans, read-aloud, and chapter progress tracking.

## Live site

https://vibe-coding-nvm-delete-repo.github.io/nt-atlas/ (GitHub Pages, served from `main`). Each visitor's progress is saved in their own browser via localStorage; export a backup in "What am I missing?" to move progress between devices.

## Run it

Option A (no server): open `index.html` in any modern browser. Everything is local files; no internet needed.

Option B (recommended for phone): 

```
npm start
```

That runs `tools/server.mjs` (Node, no dependencies) and prints `http://localhost:4173/` plus your LAN address. Open the LAN address on your phone/tablet on the same Wi-Fi.

## Verify

```
npm run verify
```

Checks: every hand-written file is at most 500 lines; no function exceeds a cyclomatic-complexity heuristic of 12; every key verse, book key verse, and cross-reference resolves to real text; data counts are 27/260/7,941 with no doubled-word corruption; chapter summaries cover all 260 chapters; characters/teachings/places/doctrines entries are complete with valid 1-10 ratings; section headings carry verse anchors; verse notes cover all 487 Gospel sections with keys matching real passages; no external URLs except the opt-in online voice endpoint (offline by default); `index.html` script order is correct.

## Structure (one reason per file)

| File | Job |
| --- | --- |
| `index.html` | Page shell, header/tabs, script load order |
| `assets/style.css` | All styling: responsive, dark theme, 3 reading fonts, print |
| `assets/util.js` | Escaping, refs, NT accessors, toast, clipboard, sampling |
| `assets/meta.js` | Hand-maintained book data, key verses, Greek glossary, timeline, parallels, cross-refs |
| `assets/chapter-summaries.js` | One-sentence summary for all 260 chapters |
| `assets/characters.js` | 142 characters rated 1-10 by importance, who-they-are + keeper info |
| `assets/teachings.js` | 98 teachings of Jesus with passage, gist, 1-10 rating, type, context |
| `assets/places.js` | 60 NT places: modern location, significance, passages, rating |
| `assets/doctrines.js` | 18 core doctrines: teaching, starter passages, common confusion |
| `assets/ot-quotes.js` | 49 OT passages quoted/echoed in the NT: [NT ref, OT ref, connection] |
| `assets/icons.js` | Inline SVG icon set (`NTApp.icon(name)`) |
| `assets/illustrations.js` | Decorative SVG illustrations (hero book, dove, lampstand, scroll) |
| `manifest.webmanifest` / `assets/icon.svg` | Installable-app manifest + favicon (works from the local server) |
| `assets/nt-data.js` | GENERATED Bible text (do not edit; see below) |
| `assets/state.js` | localStorage store (v2, migrates v1), favorites, read marks, SRS grades |
| `assets/views-overview.js` | See-it-all page: progress, book grid, size chart, timeline |
| `assets/views-read.js` | Reader: chapter text, listen (voice/speed picker, verse highlighting), mark-read, outline, scholars, stars, per-chapter dated notes |
| `assets/views-context.js` | Reader context strip: key people/teachings/places per chapter (ref index + mention scan) |
| `assets/views-quotes.js` | OT-quotes tab: filterable table, NT refs link verse-anchored into the reader |
| `assets/views-memorize.js` | Flashcards, type-the-verse, quizzes, Greek, journal |
| `assets/views-plans.js` | 7/30/90-day reading plans |
| `assets/views-parallels.js` | Gospel parallels table with links |
| `assets/views-characters.js` | Ranked, filterable characters table |
| `assets/views-teachings.js` | Sortable teachings table with (?) column help (re-renders tbody only) |
| `assets/views-places.js` | Places: tag chips (14 region/role tags), text filter, sortable Place/Importance, live count |
| `assets/views-doctrines.js` | Doctrine cards with jump chips and linked passages |
| `assets/views-search.js` | Search v2: stemmed word forms + small synonym map (faith finds believe), group filter, reference lookup; chapter summaries searchable too |
| `assets/views-missing.js` | Translation/text notes, resources, backup export/import (replace or merge) |
| `assets/speak.js` | Online natural-voice playback (opt-in, Google TTS endpoint) with device-voice fallback per verse |
| `assets/verse-notes-gospels.js` | Original plain-language verse-by-verse notes for all 487 Gospel sections (Gospels only so far) |
| `assets/views-notes.js` | Reader "Verse by verse" notes card |
| `sw.js` | Service worker: cache-first same-origin assets (offline after first visit; bump its CACHE name per release) |
| `assets/app.js` | Bootstrap: view dispatch, theme/font preferences, service-worker registration |
| `tools/build-data.py` | Regenerates `nt-data.js` from BSB USFX (assertions included) |
| `tools/server.mjs` | Zero-dependency local/LAN static server |
| `tools/verify.mjs` | Gates listed above |

## Rebuild the Bible text

```
python tools/build-data.py
```

Downloads or reuses the BSB USFX source (eBible.org / seven1m open-bibles mirror) and rewrites `assets/nt-data.js` with corruption assertions (for example Matthew 1:1 must start "This is the record" and no verse may contain doubled words). The BSB New Testament has 7,941 verses; older KJV/TR printings have 7,957 because about 16 longer readings are absent from the oldest Greek manuscripts. The app's "What am I missing?" tab explains this.

## Your data

Progress (cards, stars, read marks, plans, journal) is stored in the browser's localStorage under `nt-atlas-v2`. Use "What am I missing?" > Export backup to move it between devices or browsers.

Scholar summaries in the app are short original summaries naming real commentaries (Carson, Keener, Fee, France, Moo, Bock, Beale, Bauckham, and others); they do not reproduce those books.
