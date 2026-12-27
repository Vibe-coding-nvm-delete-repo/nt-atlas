# NT Atlas — support and troubleshooting (US-207)

Short fixes for the problems readers actually hit. Every step below
describes behaviour that is in the code as shipped; file names are
given so you (or whoever is helping you) can check the claim.

For plain-language facts about privacy and stored data, see the
in-app **Privacy & notices** sheet (`assets/notices.js`). For what
the project measures — and does not measure — see
[charter.md](charter.md).

## 1. It opens blank, or features misbehave, as a local file

Opening `index.html` directly (`file://`) can work for reading —
`tools/server.mjs` says the folder "also works opened as a file
(index.html) with no server" — but two things only work over
`http://` / `https://`:

- **The offline cache.** The app registers its service worker
  (`sw.js`) only when the page protocol starts with `http`
  (`assets/app.js`, `wireServiceWorker`). Under `file://` there is
  no service-worker cache, so offline use and update prompts do
  not apply.
- **Consistent storage.** Progress is saved with `localStorage`
  under keys beginning `nt-atlas` (`assets/state.js`,
  `assets/diagnostics.js`). Browsers vary in how they scope
  `file://` storage, so progress saved from a `file://` copy may
  not be the progress you see when you later open the reader over
  `http://` — they can look like two different readers.

**Fix:** serve the folder over HTTP instead of opening the file.

```
npm start
```

That runs `node tools/server.mjs` (`package.json` → `start`,
no dependencies) and prints `http://localhost:4173/` plus a LAN
address for a phone on the same Wi-Fi. Open that address, and use
it consistently. Set `PORT` in the environment to change the port.

If you already saved progress under `file://`, export it there
first (section 5 below), then import it after switching to the
HTTP address.

## 2. "Saving failed" — storage full or blocked

If a save fails, the reader does not drop the change silently:
it shows the warning banner `#saveWarn` in `index.html` —
"Saving failed in this browser (storage may be full or blocked).
Your progress will not stick until this is fixed…" — and sets
`NTApp.storeOK = false` (`assets/state.js`, `persist` /
`showSaveWarn`). The in-app diagnostic bundle reports the same
state as "storage save is failing (save warning shown)"
(`assets/diagnostics.js`).

Work through this in order:

1. **Export a backup first, while the failing change is still in
   memory.** Open **What am I missing? → Your data → Export
   backup (JSON)**. The export is built from the in-memory store
   and downloaded as `nt-atlas-backup.json`; it does not need a
   successful `localStorage` write. Keep that file somewhere safe
   — it contains your notes and prayers, so treat it like a diary.
2. **Free space or unblock storage.** Close other data-heavy
   tabs, free device space, and check the browser has not blocked
   storage for this site (private/incognito windows and strict
   browser settings can refuse writes; the same refusal shows the
   same banner).
3. **Check how full you are.** The privacy panel in
   **What am I missing?** lists every `nt-atlas` key with its
   live size ("Here, now" column) — sizes and entry counts only,
   never the stored words (`assets/diagnostics.js`,
   `privacyPanelHtml`).
4. **Last resort — erase and restore.** The same panel has
   **Erase everything stored by NT Atlas**. It asks for a second
   tap to confirm, removes every `nt-atlas*` local-storage key in
   this browser (and nothing else), then reloads so nothing held
   in memory can bring the data back (`eraseAllData`). If some
   keys cannot be removed it tells you the erase was incomplete
   instead of pretending otherwise.
   Erasing here **cannot** delete backup files you already
   downloaded, and it does not touch other sites' data. After
   erasing, re-import your backup (section 5) to restore.

## 3. Listen has no voice, or the wrong voice

Read-aloud uses your **device's** voices only, through the
browser's `speechSynthesis` API (`assets/views-read.js`). There
are no server voices and no audio files to download: the Voice
drop-down is filled from `speechSynthesis.getVoices()` on this
device (`fillVoiceSelect`), local voices are sorted first, and
playback prefers your saved voice (`ui.voiceURI`), then a local
English voice, then any local voice, then the browser default
(`pickSpeakVoice`). The notices sheet says the same thing in
plain words: "Listen: read-aloud with your device voice"
(`assets/notices.js`).

If Listen is silent or the list is empty:

1. **Wait and reopen the chapter.** Several browsers return an
   empty voice list at first and fire `voiceschanged` when the
   device voices arrive; the reader refills its Voice drop-downs
   on that event. Reopening the Read view (or reloading) after a
   few seconds usually populates it.
2. **If you hear "Read-aloud is not available in this browser"**,
   this browser/OS exposes no `speechSynthesis` at all. That is
   a device limitation, not a reader setting — try another
   browser on the same device, or install/enable a system voice
   for your language in your OS text-to-speech settings.
3. **Pick "Default voice".** If your saved voice no longer
   exists on this device (changed browser, OS voice removed),
   the reader falls back as described above; choosing Default
   voice in the drop-down clears the stale saved choice.
4. **Check the language.** Voices are listed as "name (lang)".
   A device with no voice for the language you want will read
   that text with whatever voice it has, or not at all — install
   a voice for that language at OS level.

## 4. The reader looks stale after an update

The service worker (`sw.js`) is cache-first for same-origin
assets, so an already-visited reader can keep serving the old
shell until an update is accepted. Updates are deliberately
never silent: a new worker waits, and the reader shows an
**"Update available — Reload"** bar with **Reload** and
**Dismiss** buttons (`assets/app.js`, `showUpdateBanner`).

- **Reload** posts `SKIP_WAITING` to the waiting worker and
  reloads the page once the new worker activates. A new
  `BUILD_ID` in `sw.js` also means a fresh cache name
  (`nt-atlas-<BUILD_ID>`), and the old caches are deleted on
  activate.
- **Dismiss** only removes the bar for now. The waiting worker
  stays waiting; the bar is offered again when the reader next
  notices the waiting worker installed.
- **Self-heal:** on activate the worker checks its precached
  shell files and re-fetches missing or unsound entries
  (bypassing the HTTP cache). If you see the built-in
  "You're offline" page, reconnect and reload — the comment in
  `sw.js` is the promise: "the missing pieces will be repaired
  automatically".

**If the prompt never appears and pages still look old**, clear
the worker manually — there is no in-app "unregister" button:

1. Open the reader over `http://` (section 1), then open your
   browser's developer tools for that tab.
2. Go to the **Application** panel (called **Storage** in some
   browsers) → **Service Workers**, and choose **Unregister**
   for this site's `sw.js`.
3. Under **Cache Storage**, delete caches named `nt-atlas-*`.
4. Reload the page. The reader re-registers `sw.js` and
   re-precaches the shell; if you are offline at that moment,
   reconnect and reload once more.

Note that unregistering the worker does **not** erase your
reading progress — that lives in `localStorage` (section 2).
Use the panel's **Erase everything** only when you mean to
wipe progress, and export a backup first.

## 5. Moving or restoring progress: backup import (JSON)

Backups live in **What am I missing? → Your data**
(`assets/views-missing.js`):

- **Export backup (JSON)** downloads `nt-atlas-backup.json`:
  format 2, with a checksum over the data
  (`backupPayload`). New exports are checksummed; older raw
  backups still import.
- **Import backup** takes a `.json` file (2 MB limit). Before
  anything changes you get a preview — counts for cards,
  chapters, notes and favourites, and, in replace mode, what
  current progress will be replaced. Confirm or Cancel applies
  or discards it.
- **Merge with current progress (keep both)** combines two
  backups instead of replacing: progress from both sides is
  kept, and the stronger flashcard schedule wins per verse.
  Theme/font and last position stay with the current device.
- **Undo last import** restores the exact pre-import snapshot
  the import saved (`nt-atlas-preimport`), until the next
  import overwrites it.

Failure is reported, not hidden: a corrupt file, a checksum
mismatch, or a file that is not an NT Atlas backup stops the
import with "Nothing was changed." So if an import is rejected,
re-export from the source device/browser and try that file —
do not edit the JSON by hand to make it pass.

## 6. Privacy questions

Plain version: **no accounts, no analytics, everything local.**
Nothing you read, highlight, bookmark or write leaves the
device; once loaded the reader works fully offline and makes no
requests to outside services (`assets/notices.js`,
`assets/diagnostics.js`). The known `localStorage` keys and what
each holds are listed in the **Privacy & notices** sheet, and
the privacy panel in **What am I missing?** shows the same keys
live, with sizes. The diagnostic bundle you can copy or download
from that panel contains counts, sizes, version and browser
facts only — never note, prayer or journal text.

The project's measurement commitments are in
[charter.md](charter.md); community expectations and how to
report a problem are in [code-of-conduct.md](code-of-conduct.md).
