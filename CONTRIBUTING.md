# Contributing to NT Atlas (US-240)

Thanks for helping with this offline New Testament reader. This
guide is the staged onboarding path for first-time volunteers:
note-writers, proofreaders, art reviewers, and translators. It
lists each role, the hard rules every change must keep, and
good-first-tasks sized to one sitting.

## Run it locally

You need Node only — the project has no dependencies
(`package.json` has no dependency entries).

```
npm start
```

That runs `tools/server.mjs` and prints
`http://localhost:4173/` (default 4173, or the `PORT`
environment variable when set) plus a LAN address for a phone
on the same Wi-Fi. Opening `index.html` directly in a browser
also works; everything is local files.

## Verify before you submit

```
npm run verify
```

This is the headless gate (`tools/verify.mjs`, Node only, no
browser needed). It must pass clean before a change is
submitted. It checks, among other things: the gated hand
files (see rule 1 below) are at most 500 lines; no function
exceeds the cyclomatic-complexity heuristic of 12; every key
verse, book key verse, and cross-reference resolves to real
text; data counts are 27 books / 260 chapters / 7,941 verses
with no doubled-word corruption; chapter summaries cover all
260 chapters; characters/teachings/places entries are
complete with valid 1–10 ratings, and doctrines entries are
complete with all required fields present (no rating field);
section headings carry verse anchors; verse notes cover all
Gospel sections with keys matching real passages; no external
URLs (fully offline); and `index.html` script order is correct.
Quote the verify summary line in your pull request.

Work lands in numbered waves (see `git log`): one reason per
file, and a wave is not done until verify passes. Keep your
change to the one reason you came for.

## Hard rules

These are enforced by the verify gate or by the project's
licence position. A change that breaks one will be sent back.

1. **500-line cap (gated files only).** The files the verify
   gate checks are at most 500 lines: `assets/*.js` (except
   generated `assets/nt-data.js`), `tools/*.mjs`, `sw.js`,
   `assets/style.css`, `index.html`, and
   `tools/build-data.py`. Other hand-written files (docs,
   `NOTICE`, `package.json`) are not LOC-gated. Never
   hand-edit `assets/nt-data.js`; regenerate it with
   `python tools/build-data.py` (see "Rebuild the Bible
   text" in `README.md`).
2. **Complexity ≤ 12.** No function may exceed the
   branch-keyword heuristic of 12 in `tools/verify.mjs`.
   Split the function instead of adding branches to it.
3. **Fully offline — no external URLs.** Hand code may not
   contain `http://` or `https://` URLs, except the
   `localhost` and `127.0.0.1` literals the gate allows.
   `tools/server.mjs` is excluded from this check entirely:
   its localhost/LAN text is printed, never fetched. No CDN
   scripts, no web fonts, no analytics, no tracking.
4. **Original wording only.** All notes, summaries, and
   commentary must be original wording informed by named
   scholars. Modern commentary or translation text is never
   copied (EPIC synthesis decision, "Copyright"). The BSB
   text itself is free to share; other translations ship
   only where the licence permits (bundled, link-out, or
   user-supplied key).
5. **Headless test.** Run `npm run verify` and make it pass
   before submitting. A browser check via `npm start` is a
   useful extra, never a substitute for the gate.
6. **No real names by default.** Public credit uses only the
   handle you choose (see `docs/credits.md`).

## Roles and entry requirements

| Role | What you do | Entry requirement |
| --- | --- | --- |
| Note-writer | Original verse/chapter notes and summaries in your own words | One good-first-task below, reviewed; notes keyed to real passages or verify fails |
| Proofreader | Wording, reference, and data corrections | One small correction PR with verify passing |
| Art reviewer | Licence, credit, and quality checks for any image | One licence/credit check (good-first-task 2) completed before any image is proposed |
| Translator | UI-string translation on the existing i18n surfaces | A maintainer-assigned string set; no new locale ships without review |

### Mentor pairing and trial → trusted

Mentor pairing is a maintainer action, stated here so nobody
has to guess: **a maintainer names your mentor on your first
issue or pull request, before your first submission is
reviewed.** No mentor is named in this document, and none
should be invented here — pairings are recorded where the
work happens. Your first three submissions are the trial
step; completing three reviewed contributions advances you
from trial to trusted contributor, recorded by the
maintainer at that point. If you have made a submission and
heard nothing, ask on the submission rather than starting a
second one.

## Good-first-tasks

Each task is one sitting's work: a single slice of a larger
open story, with the remainder left for later. The audit in
`docs/feasibility-audit.md` is the source for what is still
open; check its row before starting, in case a later wave
has already landed your slice.

1. **Note-writer / proofreader — US-133 tail (BSB wording
   note).** Import already exists, but the plain note where
   BSB wording differs from the ESV/NIV verse a reader
   memorized is absent. Slice: write that difference note
   in original wording for one pilot verse (John 3:16) in
   `assets/migration-import.js` / the Reader, and nothing
   else. Audit row US-133: "Next: wording-difference note
   for pilot verses in `assets/migration-import.js`/Reader."
2. **Art reviewer — US-041 tail (one image licence check).**
   There is no photographic/facsimile code or image fields
   yet; the whole story is Size L. Slice: for one image —
   e.g. the Pool of Bethesda, an EPIC example (named in
   US-041's acceptance text, not an existing entry in
   `assets/places.js`) — verify the licence and draft the
   exact photographer/archive credit wording, for maintainer
   review. Do not embed anything. Audit row US-041: "Next:
   licence-verified outbound/embedded images with credit
   in `assets/places.js` + `assets/textual-variants.js`."
3. **Proofreader / developer — US-152 tail (measure first).**
   Every script (115 at the last verify run) loads up
   front via `index.html`, and the
   per-book split + lazy-loading refactor is Size L — far
   more than one sitting. Slice: record a baseline — script
   count, total KB against the verify budget, and a
   documented local Lighthouse run (the US-158 next step:
   "documented Lighthouse run in `tools/` after US-152
   profiling") — without changing loading behaviour. Audit
   rows US-152 and US-158.

## Pull-request checklist

- [ ] `npm run verify` passes; summary line quoted above.
- [ ] Every gated file touched (rule 1) is ≤ 500 lines, and
      no function exceeds complexity 12.
- [ ] No external URL added anywhere in hand code
      (`localhost`/`127.0.0.1` literals excepted; see rule 3).
- [ ] All new wording is original; no modern commentary or
      translation text copied. Named scholars may be
      credited as informing the note.
- [ ] `assets/nt-data.js` untouched (regenerate, don't edit).
- [ ] One reason per change; unrelated fixes left out.
- [ ] Credit wanted? Add your chosen handle to
      `docs/credits.md` in the same pull request (opt-in;
      see that file). No credit is published by default.
- [ ] Trial contributor? Your mentor is named by a
      maintainer on the submission before review — if the
      thread has no mentor yet, wait for that note or ask
      once, politely.

## Conduct and credit

Participation follows the code of conduct in
`docs/code-of-conduct.md`. Public attribution is opt-in and
removable: see `docs/credits.md`.
