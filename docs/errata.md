# NT Atlas — errata log (US-209)

A public record of reported errors in the reader text and notes, and
what has been done about each one. Corrections are welcome: a note
that names its source and dataset version (every verse note ends
with a line such as "Source: NT Atlas notes (dataset v… [NTA-2026]) ·
Text: BSB [BSB-2020]") is meant to be checkable, and this log is how
a reported error stays visible until it is fixed.

## How to report an error

There is no in-app reporting form and no separate contact address.
Report through the project page instead:

- Open an issue at
  <https://github.com/Vibe-coding-nvm-delete-repo/nt-atlas/issues>
  (the repository remote for this project).

Until a backend exists, repo issues are the errata queue (US-209):
triage happens there, and confirmed errors are then recorded in
this log. Include as much of this as you can:

- **Passage** — book, chapter and verse (for a note, the note's
  verse range as shown in the reader).
- **Dataset version** — copy it from the note's attribution line.
  It is `NTApp.DATA_PACK.version` in `assets/bibliography.js`;
  wording may be revised between versions, so the version is what
  makes your report reproducible.
- **What you saw** — quote the text or note as shown, briefly.
- **What seems wrong** — and, if you know it, the correction and
  the source that supports it (for example the BSB text record
  `[BSB-2020]` or a named commentary in Sources & bibliography).

## States

Each entry moves through the same states:

- **triaged** — the report has been read and accepted as a real
  error (or recorded as not an error, with a reason).
- **fixed** — the text or note has been corrected in the source.
- **released** — the correction is in a released data-pack version.

## Open errata

No open errata recorded.

## Resolved errata

_None yet. Entries appear here, newest first, once a report reaches
the fixed or released state._

## Entry format

Add new entries under the headings above, newest first, in this
shape (issue numbers refer to the repo issues used as the queue):

```markdown
### ERRATA-<n>: <short title>

- **Passage:** <Book chapter:verse>
- **Dataset version reported against:** <NTApp.DATA_PACK.version from the note attribution>
- **Report:** <link or number of the repo issue>
- **State:** triaged | fixed | released
- **Problem:** <what was wrong, in one or two sentences>
- **Correction:** <what changed, and in which data-pack version it was released; omit until released>
```
