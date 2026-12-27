# NT Atlas — measurement-ethics charter (US-253)

This charter states what NT Atlas measures, and — more
importantly — what it refuses to measure. It is a description of
the shipped code, written so readers can check the claims
against named files. Where a claim is about the absence of a
feature, the relevant code is the place that would have to
change for the claim to stop being true.

**Status: not yet adopted.** The sign-off line at the end is
left blank on purpose. Until the maintainers sign it, treat
this document as a draft statement of intent that matches the
current code, not as a signed commitment.

## What "measurement" means here

NT Atlas has no accounts and no server-side reader data. There
is no analytics pipeline to opt out of. The only measurements
the reader makes are:

- **On-device diagnostics** (`assets/diagnostics.js`): version,
  browser and screen facts, online/offline state, whether a
  service worker controls the page, per-key storage sizes and
  entry counts, and counts of cards, favourites, prayers and
  read chapters. The bundle is built in the page, never fetched
  anywhere, and reaches anyone else only if the reader
  explicitly copies it (`Copy diagnostics`) or downloads it
  (`Download diagnostics` → `nt-atlas-diagnostics.txt`).
- **Storage bookkeeping** (`assets/state.js`,
  `assets/notices.js`): day stamps such as when a backup was
  last exported or the reader was last opened, kept in
  `localStorage` under `nt-atlas*` keys so the reader itself can
  behave (reminders, welcome-back note). These stay on the
  device.

## Principles

1. **No analytics, no tracking.** The reader sends no data
   anywhere: no analytics service, no advertising identifier,
   no account. The privacy panel states it plainly — "No
   analytics, no tracking, fully offline"
   (`assets/diagnostics.js`), and the notices sheet repeats it
   (`assets/notices.js`). Adding any third-party measurement
   script would break this charter on its face.
2. **Diagnostics are on-device only, and content-free.** The
   diagnostic bundle carries counts, sizes, version and browser
   facts only. It never copies the text of notes, chapter
   notes, prayers, journal or mnemonics, and never copies
   stored values (`assets/diagnostics.js`, header comment and
   `buildDiagnostics`). Counts are shown in the privacy panel
   the same way: sizes and entry counts, never the stored
   words.
3. **No per-user reporting.** Nothing in the reader identifies
   a person, persists a visitor id, or reports reading
   behaviour to the maintainers. There is no per-user data to
   report: progress, notes and prayers exist only in the
   reader's own browser. If a maintainer learns anything about
   an individual reader, it is because that reader chose to
   send it (principle 4).
4. **Data leaves the device only through the reader's own
   hands.** The exits are all user-initiated and visible:
   downloading a backup (`nt-atlas-backup.json`), a progress
   CSV, an Anki deck, a study journal or a diagnostics file;
   copying a verse, citation, chapter or the diagnostic bundle
   to the clipboard; and sharing a verse or passage through
   the operating system's share sheet (`navigator.share`,
   with copy as fallback). Nothing is uploaded silently, in
   the background, or on a timer.
5. **Same-origin fetches are for the app shell, not for
   telemetry.** The service worker (`sw.js`) handles only
   `GET` requests to its own origin and returns everything
   else untouched; diagnostics deliberately does not fetch the
   worker's `BUILD_ID`, because "fetching it would need the
   network, so this bundle stays offline"
   (`assets/diagnostics.js`). Optional publisher links, when a
   reader turns them on, are plain outbound navigation under
   the publisher's own terms; no publisher text or reader data
   travels with them beyond normal browser navigation
   (`assets/notices.js`).
6. **Users can see and erase what is stored.** The privacy
   panel lists every `nt-atlas*` key live, and **Erase
   everything stored by NT Atlas** removes them all from the
   browser (after a second confirming tap) and reloads. A
   downloaded backup is the reader's own file afterwards;
   erasing in the browser cannot delete it, which is why the
   panel warns readers to treat backups like a diary.

## If this charter and the code ever disagree

The code wins as a description of what the reader does today,
and the disagreement is a bug to fix in whichever side is
wrong — but measurement features must never be added by
quietly editing this document afterwards. A change to any
principle above is a change to the product, and should be made
deliberately, in the open, with this file updated in the same
change.

Adopted by the maintainers on ______
