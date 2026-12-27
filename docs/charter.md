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

## What must never be measured

The following are prohibited metrics for NT Atlas — not
measurements to be added later, aggregated, or anonymised
into acceptability (US-253):

- **Prayer and journal content.** The text of a reader's
  prayers, journal entries, chapter notes, notes and
  mnemonics must never be measured, transmitted, or used for
  metrics. This matches the shipped code today: the
  diagnostic bundle "never copies the text of notes, chapter
  notes, prayers, journal or mnemonics"
  (`assets/diagnostics.js`, header comment). A local count
  of how many such items exist on the reader's own device is
  not their content — and even that count is shown only to
  the reader, or sent only if the reader sends the bundle
  themselves (principle 4 below).
- **Precise location.** No precise location of a reader may
  be measured. The reader makes no location request and the
  diagnostic bundle carries no location fact
  (`assets/diagnostics.js`); the notices sheet states the
  reader "makes no requests to outside services"
  (`assets/notices.js`).
- **Usage by faith-persecution-risk cohorts.** Reading,
  usage, or non-usage must never be measured in a way that
  identifies, groups, or could expose readers by religious
  belief or by risk of faith-based persecution. There is no
  per-user reporting (principle 3), no visitor id, and no
  cohort segmentation; nothing in the reader is aimed at
  learning who is reading, where, or under what risk.

## Metrics honesty

NT Atlas collects only what the app itself states it
collects, and only in the form the app states:

- The storage inventory in the notices sheet
  (`assets/notices.js`, "Your data") and the privacy panel
  (`assets/diagnostics.js`) are the complete statement of
  what is stored locally, with this qualification: the
  notices sheet's known-keys list does not name
  `nt-atlas-minor-signals` (`assets/minors.js`) or
  `nt-atlas-care-intentions` (`assets/care.js`); the privacy
  panel instead enumerates the `nt-atlas*` keys actually
  present live in this browser (alongside its known list),
  so a present key appears there even when the notices list
  omits it. A metric that is not in that inventory is not
  collected.
- On-device counts and sizes are labelled as what they are:
  counts in one reader's browser. They are never presented
  as readership, population, or engagement analytics, and
  no identity, location, belief, or cohort is inferred
  from them.
- If a number cannot be produced from the named code above,
  it must not be quoted as an NT Atlas measurement.

## Review gate for any future analytics or telemetry

There is no analytics or telemetry today, and none is on by
default (principle 1). Adding any is gated, not assumed:

- Any proposal to add analytics or telemetry requires an
  explicit charter review before implementation — a review
  of this charter, in the open, in the same repo change
  that would add the measurement. Quietly adding a script,
  an endpoint, or a counter does not pass this gate.
- Any future analytics proposal must cite a charter review exception:
  it must name this section, state which
  principle it seeks an exception to and why, and confirm
  that none of the prohibited metrics above is involved.
  A proposal that cannot cite such an exception must not
  proceed. The prohibited metrics are not available for
  exception as a way to measure prayer/journal content,
  precise location, or faith-persecution-risk cohort usage.
- Until such an exception is recorded, the default stands:
  no tracking, no telemetry, no per-user reporting.

## Principles

1. **No analytics, no tracking.** The reader sends no data
   anywhere: no analytics service, no advertising identifier,
   no account. The privacy panel states it plainly — "No
   analytics, no tracking, fully offline."
   (`assets/diagnostics.js`), and the notices sheet states its
   own version — "No accounts, no analytics, everything local."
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
   CSV, an Anki deck, a study journal, a diagnostics file, an
   evidence pack (`nt-atlas-evidence-pack.json`), or an ePub
   export of the current book (`nt-atlas-<book>.epub`,
   `assets/journal-export.js`);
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
change, through the review gate above. An analytics proposal
that edits this charter to permit itself, without citing a
charter review exception, has not passed the gate.

Adopted: ___ (maintainer sign-off pending)
