# NT Atlas — manual accessibility checklist (US-202)

Story (EPIC.md:291): “As a low-vision user, I want a WCAG 2.2 AA audit covering
contrast, text spacing, and target size so that the app is usable beyond focus
rings and labels. Acceptance: Automated axe checks pass on all views and a
documented manual checklist covers contrast ratios, 200% zoom, and spacing
overrides.”

This file is the documented-manual-checklist half. It covers contrast ratios
(measured), 200% zoom, text-spacing overrides, focus-visible, target sizes,
keyboard-only paths, screen-reader names, motion, and the switch/voice paths.

## Method — read this before trusting any PASS below

- **Contrast ratios were re-derived, not copied.** A Node script read the
  `--paper/--card/--card2/--ink/--muted/--accent/--accent-soft/--accent-ink/
  --ok/--mark` variables out of `assets/style.css` and computed WCAG relative
  luminance ratios for every ink/muted/accent pair in all four themes
  (light `:root`, `dark`, `sepia`, `contrast`). It also blended the four
  verse-highlight washes over the light and dark page colours.
- **Everything else is a static code audit** (axe-*style* checks): landmarks,
  names, roles, focus handling, and target sizes traced through
  `index.html`, `assets/style.css`, and the JavaScript that builds the
  views/sheets, with file:line evidence per item.
- **No axe-core run, no browser zoom session, and no screen reader were used
  for this pass.** Nothing below claims a rendered pixel or an announced name
  was observed. Items that only a real assistive-technology session can settle
  are marked KNOWN-LIMIT and listed again in the footer.
- Audit baseline: wave 21 commit `c2c466b`, working tree 2026-12-27, plus the
  `style.css` fixes made by this audit (§1, items C-5…C-8).
- Status vocabulary: **PASS** = code evidence meets the criterion;
  **FIXED** = failed this audit, repaired in `assets/style.css` in the same
  pass; **KNOWN-LIMIT** = not met, or not provable statically, stated plainly.

Summary: 34 items — 26 PASS, 4 FIXED, 0 FAIL remaining, 4 KNOWN-LIMIT
as their primary verdict (plus further limits recorded inside C-8, T-2,
K-2, K-3, A-1, M-2 and S-4). `npm run verify` was run
after the CSS fixes; see the footer note for the result.

---

## 1. Contrast (WCAG 1.4.3 normal text ≥ 4.5:1, large text ≥ 3:1, 1.4.11 non-text ≥ 3:1)

Theme variables: light `assets/style.css:2-13`, dark `:15-21`, sepia `:22-29`,
contrast `:30-37`. Thresholds are AA normal-text (4.5:1) unless stated.

### C-1 — Muted text per theme — PASS

`--muted` is the colour of secondary text everywhere (`.sub`, `.muted`,
footer, verse numbers, table headers). Measured ratios:

| Theme | on `--paper` | on `--card` | on `--card2` |
|---|---|---|---|
| light `#5c5c62` | 6.10 | 6.64 | 5.63 |
| dark `#a1a1a6` | 7.33 | 6.61 | 5.42 |
| sepia `#63503f` | 6.49 | 7.02 | 5.76 |
| contrast `#1a1a1a` | 17.40 | 17.40 | 14.20 |

Every cell ≥ 4.5:1. The minimum in the app is dark-on-`--card2` at 5.42:1,
which corroborates the wave-19 claim (“muted contrast verified ≥ 5.4:1 in all
themes”, commit `f9b3aa8`) — re-derived here from the variables, not repeated
on trust. Evidence: `assets/style.css:5` (light), `:17` (dark), `:25`
(sepia), `:33` (contrast).

### C-2 — Body ink — PASS

`--ink` on `--paper`/`--card`/`--card2`: light 16.61/18.08/15.34, dark
17.32/15.63/12.80, sepia 10.92/11.82/9.70, contrast 21.00/21.00/17.14.
All far above 4.5:1. Ink on `--mark` (search `<mark>`): 13.52 / 7.98 / 8.36 /
11.40. Ink on `--accent-soft`: 15.78 / 12.00 / 9.17 / 16.28 (evidence:
`assets/style.css:277` for `mark`, `:192` for `.vnote-single`).

### C-3 — Reading tints and verse highlights — PASS

Chapter tints (`assets/style.css:59-62`): ink on warm/cool tints ≥ 14.02:1 in
both light and dark; muted on tints 5.68–6.23:1. Verse highlight washes
(`assets/style.css:182-185`, 32% alpha) blended over the page colour give ink
ratios ≥ 14.09:1 (light) and ≥ 7.30:1 (dark). Colour is never the only signal:
highlighted verses keep their text and starred state is a box-shadow
(`assets/style.css:202`).

### C-4 — Accent as text on page/card — PASS

`--accent` on `--paper`/`--card`: light 5.11/5.57, dark 6.26/5.64, sepia
5.76/6.24, contrast 9.05/9.05 — all ≥ 4.5:1 at the 11–15px sizes where accent
text is used (`.daily .ref` `:126`, `.badge` `:135`, `.vnote .vr` `:259`).

### C-5 — Accent on `--accent-soft` (tonal buttons, badges) — FIXED (dark)

Was: dark `--accent #2997ff` on `--accent-soft #1a324d` = **4.33:1 — FAIL**
for normal text in `.btn.tonal` (`assets/style.css:101`) and `.badge` (`:135`).
Fixed: `[data-theme="dark"] .btn.tonal, [data-theme="dark"] .badge` now use
`#6fb6ff` = 6.10:1 on `--accent-soft` (`assets/style.css:384`). Other themes
already passed (4.86 light, 4.84 sepia, 7.01 contrast).

### C-6 — Text on accent fills (primary buttons, pressed chips, tab badge) — FIXED (dark)

Was: dark `--accent-ink #ffffff` (inherited from `:root`) on `--accent
#2997ff` = **3.02:1 — FAIL** for the 15px `.btn.primary` text
(`assets/style.css:99`), 14px pressed chips (`:268`), and the 11px
`.tab-badge` (`:93`). Fixed two ways: dark `--accent-ink` is now `#05203a`
(5.47:1, `assets/style.css:18`), and the hard-coded `#fff` in `.chip`
pressed / `.tab-badge` / `[data-minor-band]` pressed gets the same `#05203a`
in dark (`assets/style.css:385`). The checkbox tick uses `--accent-ink` on
accent too (`:150`) and inherits the fix. Other themes: light 5.57, sepia
6.78, contrast 9.05 — already PASS.
Borderline note: the decorative `.brandmark` glyph is hard-coded white on
accent (`assets/style.css:75`) — 3.02:1 in dark, which passes the 3:1
non-text minimum for a purely decorative mark; it is `aria-hidden`
(`index.html:33`).

### C-7 — “Done/OK” green (`.badge.done`, read dots) — FIXED (light)

Was: light `--ok #248a3d` = 3.73:1 on `--card2` (**FAIL** for the 11px
`.badge.done` text, `assets/style.css:136`) and 4.40:1 on `--card`. Fixed:
light `--ok` darkened to `#1e6f31` = 5.28:1 on `--card2`, 6.23:1 on `--card`
(`assets/style.css:7`). Dark (6.40), sepia (6.13), contrast (8.27) already
passed. The `.pill.read` dot (`:144`) is a non-text indicator; ≥ 3:1 in every
theme after the fix.

### C-8 — Control boundaries (inputs, buttons, cards-as-controls) — FIXED, with a KNOWN-LIMIT

Was: the 1px `--line` border measured 1.00–1.66:1 against adjacent fills in
light/dark/sepia (only contrast theme passed, 10.37:1 on paper) — a fail against
1.4.11 wherever that border is the only boundary cue (text inputs, selects).
Fixed for interactive controls: a new `--line-strong` per theme (light
`#6e6e76` ≥ 4.29:1, dark `#85858c` ≥ 3.80:1, sepia `#77643f` ≥ 4.31:1,
contrast `#404040` 10.37:1 on paper, 8.46:1 on card2) now colours the borders
of `.btn,.pill,.chip,.iconbtn,.bookcard,select,input[type=text|number|date|checkbox],textarea`
(`assets/style.css:5,17,25,33,386`).
KNOWN-LIMIT: purely decorative hairlines still use `--line` (table row
separators `:214`, card outlines `:113`, timeline rule `:226`). They are not
the sole indicator of any control or state, so they are not claimed as a
1.4.11 pass — just not a functional failure. Also, the select chevron is a
hard-coded `#5c5c62` data-URI (`assets/style.css:147`): fine in light/sepia/
contrast, near 3:1 in dark, where the strong border now carries the boundary.

### C-9 — Focus outline colour — PASS

The focus outline is `--accent` (2px, `:103-104`; 3px in contrast theme
`:38`). Accent against paper/card is ≥ 5.11:1 in every theme (C-4), above the
3:1 non-text minimum, and forced-colours mode swaps it to `Highlight`
(`:365`). See §4.

---

## 2. 200% zoom / reflow (WCAG 1.4.10)

At 200% browser zoom a 1280px-wide window presents ~640 CSS px, which lands in
the app's `max-width:760px` layout (`assets/style.css:279-304`): single-column
grids (`:291-294`), stacked timeline (`:232-239`), hidden sub-line (`:287`),
mobile anchor offset (`:280`). The wave-20 zoom fixes are present in the
shipped CSS and are the items below (commit `7fbc7fc`); the block is labelled
at `assets/style.css:368-370`.

### Z-1 — Sheet heights use dynamic viewport units — PASS (code)

JS-injected sheets set `vh`-only `max-height`; the CSS overrides them with
`dvh` where supported so mobile browser chrome does not push sheet headers
off-screen: `#packetSheet`, `#migrationSheet`, `#noticesSheet`
(`assets/style.css:371-375`), and the full later list — `#biblioSheet`,
`#changelogSheet`, `#careSheet`, `#audioExtrasPanel`, `#comfortSheet`,
`#discussionSheet`, `#kidsSheet`, `#thumbSheet`, `#welcomeSheet`,
`.shortcuts-dialog`, `[data-va-sheet]` (`assets/style.css:398`). Sheet titles
wrap instead of forcing width (`:377-379`), and `svg{max-width:100%}` caps
injected diagrams (`:380`).

### Z-2 — Switch bar cannot grow past the viewport — PASS (code)

`#switchNavBar{max-height:45vh;max-height:45dvh;overflow-y:auto}`
(`assets/style.css:376`) — the scanning bar scrolls internally rather than
covering the verse text at 200% zoom.

### Z-3 — Text size ceiling without sideways scroll — PASS (code)

Reading sizes run to 32px (`assets/style.css:44`) on a `max-width:var(--read-col)`
column with `overflow-wrap:break-word` (`:187`); header rows wrap
(`.hrow` `:73`, `.row` `:253`). No `user-scalable=no` or fixed-pixel viewport
lock exists in `index.html`.

### Z-4 — Intentional horizontal-scroll regions — KNOWN-LIMIT

Two regions scroll horizontally by design and were **not** re-rendered at
200% zoom in this pass: data tables `.scrollx` (`assets/style.css:217-222`,
`min-width:700px`/`1020px` tables inside `overflow-x:auto`) and the desktop
timeline `.tl-wrap` (`:224-225`, stacks under 640px at `:232-239` — so at
200% zoom on a desktop window it presents stacked, see Z-1 layout above).
Wide tables also carry vertical headers/labels; content is reachable by
scrolling the region, never clipped silently. A rendered 200% check on a
real device is still owed (footer).

---

## 3. Text-spacing overrides (WCAG 1.4.12)

### T-1 — User stylesheet spacing overrides survive — PASS (by cascade)

Chapter text is styled with ordinary author rules using variables
(`assets/style.css:187`: `line-height:var(--read-lh)`,
`letter-spacing:var(--read-ls)`, `word-spacing:var(--read-ws)`,
`margin:0 0 var(--read-para)` at `:189`). A user stylesheet with `!important`
(line-height 1.5, letter-spacing 0.12em, word-spacing 0.16em, paragraph
spacing 2em) outranks author-normal declarations by cascade origin, and no
author rule here uses `!important` on chapter text, sets fixed heights that
clip it (`min-height` at `:242` grows), or uses `white-space:nowrap` on verse
text. The one `nowrap` truncation, `.mini-cur` (`:174`), is a current-section
label whose full text is in its `aria-label`
(`assets/views-read.js:425`).

### T-2 — Built-in spacing controls stay inside the override envelope — PASS

The app's own dyslexia controls max out at line-height 2.05 (`:48`),
letter-spacing 0.05em (`:50`), word-spacing 0.12em (`:52`), paragraph spacing
1.8em (`:55`) — all at or below the 1.4.12 test values — with column widths
34/44/62em (`:56-58`) and `overflow-wrap:break-word` (`:187`). KNOWN-LIMIT:
the fixed-height desktop timeline labels (`.tl-ev{height:240px}`,
`assets/style.css:227`) are absolutely positioned; extreme user spacing was
not rendered against them in this pass.

---

## 4. Focus visible (WCAG 2.4.7)

### F-1 — Universal focus-visible rule — PASS

`button:focus-visible, a:focus-visible, select:focus-visible,
input:focus-visible, textarea:focus-visible` and a bare `:focus-visible` both
draw `2px solid var(--accent); outline-offset:2px`
(`assets/style.css:103-104`); the contrast theme thickens it to 3px (`:38`),
text inputs add a soft ring (`:153`), `summary` and verse-term buttons repeat
it explicitly (`:156-158`), and forced-colours mode uses 3px `Highlight`
(`:365-366`). No author rule suppresses an outline except F-2.

### F-2 — Programmatic heading focus has no outline — KNOWN-LIMIT

`h2[tabindex="-1"]:focus{outline:none}` (`assets/style.css:105`) covers the
headings that receive programmatic focus on view switch
(`assets/app.js:135`). That is the common skip-link pattern, but a sighted
keyboard user who switches views gets no visible landing marker until the
next Tab. Left as a documented limit rather than “fixed” by outlining every
view heading on navigation.

### F-3 — Focus is never lost into hidden sheets — PASS (code)

Sheets trap Tab and return focus to their opener (see K-3); the shortcuts
dialog returns focus to its trigger (`assets/shortcuts.js:66-73`); the verse
sheet refocuses its opener on close (`assets/verse-actions.js:402-405`);
skip links move focus to non-interactive targets made focusable on demand
(`assets/app.js:363-364`, targets at `index.html:25-28`).

---

## 5. Target size (WCAG 2.5.8 AA minimum 24px; app target 44px, US-066)

### S-1 — 44px floor on chrome controls — PASS

`--tap:44px` (`assets/style.css:10`) drives `button{min-height}` (`:95`),
`.iconbtn` (`:80`), tab buttons (`:89`), `.btn` (`:97`), `.pill` (`:142`),
`.chip` (`:266`), selects/inputs/textareas (`:146`), `summary` (`:155`),
`.helpbtn` (`:273`), find/go-to inputs (`:179`), and table chips (`:276`;
xref chips raised to 44px at `:161` in wave 19). A static scan of the
JavaScript stylesheets-in-JS found no `min-height` below 40px in injected
sheet CSS sampled.

### S-2 — Checkboxes: 24px box in a 44px label — PASS (AA), noted

The visible checkbox is 24×24px (`assets/style.css:148`) inside a
`label:has(…)` that is `min-height:44px` with padding (`:151`) and
`.row label` (`:152`), so the *label* is the 44px target wherever the label
text is present. 24px also meets the WCAG 2.2 AA floor (2.5.8) on its own
for any label-less instance (CSS evidence: `assets/style.css:148-152`).

### S-3 — Verse and term targets inside running text — KNOWN-LIMIT

Verses are `<span class="v" tabindex="0|-1">` in the text flow
(`assets/views-read.js:52`); their tap height follows the reading font size ×
line-height (≈35px at the 20px/1.75 default, less at size `s`), though the
tap *width* is the full column. Inline `.term` buttons declare
`min-height:var(--tap)` (`assets/style.css:157`) on an inline-flex box inside
a line of text. Neither can be forced to 44px without distorting the text
block, so this is recorded as a limit, not a silent pass. Keyboard users are
unaffected (roving tabindex, K-2).

### S-4 — Map targets — PASS (code, device check owed)

Place dots are `<g role="button">` with a transparent hit circle boosted by
12 units on desktop and 60 on small screens (`assets/views-map.js:159-168,243`)
inside an 800-unit viewBox rendered at container width — ≥ ~47 CSS px at
desktop widths and ≥ ~55px at phone widths by that arithmetic; journey-stop
hit circles use `r=max(30, min(90, 26000/width))` (`:244,127-131`), and the
journey-stop *buttons* are `min-height:44px` (`:292`). A pointer-accurate
device check is still owed (footer). The 10px timeline dots
(`assets/style.css:228`) are decorative markers; the timeline's text labels
carry the information and are not interactive.

---

## 6. Keyboard-only paths (WCAG 2.1.1, 2.1.2, 2.4.3)

### K-1 — Tabs, search, and global keys — PASS (code)

Tablist arrow/Home/End navigation with roving tabindex
(`assets/app.js:201-216`); `/` jumps to Search and focuses the box
(`assets/app.js:222-227`); `?` toggles the shortcuts dialog
(`assets/shortcuts.js:153-156`); `Home/End/PageUp/PageDown` move between
verses from a focused verse (`assets/shortcuts.js:40-54`, key list at
`:93-104`). No keyboard trap exists outside a dialog (K-3), and every trap
has an Escape exit.

### K-2 — Verse-by-verse traversal without tabbing every verse — PASS (code)

One verse holds `tabindex=0`, the rest `-1` (`assets/views-read.js:52`),
maintained on focus/click (`assets/views-read.js:130`) and driven by the
shortcut keys above (`assets/shortcuts.js:44-45`). Enter/Space on a verse
opens the same action sheet as a tap (documented in-app at
`assets/shortcuts.js:93`). KNOWN-LIMIT inside this PASS: `/` (search) and
`?` (shortcuts dialog) are single-character shortcuts
(`assets/app.js:222`, `assets/shortcuts.js:155`) — they are suppressed while
typing and fire only outside form fields, but they cannot be remapped or
turned off in-app, which is a WCAG 2.1.4 (character-key shortcuts) gap to
note honestly.

### K-3 — Sheets trap Tab and return focus — PASS (code)

The house pattern, repeated per sheet with per-file traps: verse action sheet
(`assets/verse-actions.js:402-405`), comfort (`assets/comfort.js:202-220`),
care (`assets/care.js:300-316`), bibliography (`assets/bibliography.js:408-419`),
changelog/discussion/notices/packet/thumb/welcome/presenter likewise, and the
shortcuts dialog (`assets/shortcuts.js:137-142`). Every sheet is
`role="dialog" aria-modal` with backdrop/outside-click close and focus
returned to the opener (stated in each sheet's header comment; two-sheet
stacking order is documented at `assets/remainder-101-102.js:40-47`).
KNOWN-LIMIT: traps are per-sheet code, not one shared helper, so this PASS is
a traced-pattern verdict over the sheets that follow it — each sheet was read,
not exercised in a browser here.

### K-4 — Escape closes exactly one layer — PASS (code)

There is no single central arbiter; layering is by guard + `stopPropagation`,
and each layer checks the ones above it:

- Alias: a sheet that is open consumes Escape itself and stops propagation
  (e.g. `assets/verse-actions.js:405`, `assets/bibliography.js:418`,
  `assets/changelog.js:260`, `assets/thumb-sheet.js:279`).
- Focus mode exits only on a *clean* Escape — capture-phase listener that
  yields to any open dialog, typing target, or active verse range
  (`assets/focus-mode.js:105-117`).
- Switch scanning exits on a clean Escape but yields while a dialog is open
  (`assets/switch-nav.js:304-312`).
- The shortcuts dialog closes and returns focus (`assets/shortcuts.js:121-122,66-73`);
  the find bar clears and refocuses its input (`assets/views-read.js:474`);
  the term popover closes on Escape (`assets/views-terms.js:248`); the OT-quote
  panel stops propagation so lower layers don't also fire
  (`assets/ot-quote.js:239`).
- With nothing else open, Escape stops read-aloud speech
  (`assets/app.js:221`).

Stacked-sheet order (US-102 over US-101, shortcuts above sheets by z-index)
is documented at `assets/remainder-101-102.js:40-47`. A live multi-layer
Escape walkthrough was not performed in this pass (footer).

---

## 7. Screen-reader names and structure (WCAG 4.1.2, 1.3.1, 2.4.6, 4.1.3)

### A-1 — Icon-only buttons carry names — PASS (static audit)

- Header: `themeBtn` has `aria-label="Switch to dark theme"` +
  `data-i18n-aria` (`index.html:37`); `focusBtn` has `aria-label` +
  `aria-pressed` and a decorative glyph (`index.html:38`).
- Every SVG from `NTApp.icon()` is `aria-hidden="true" focusable="false"`
  (`assets/icons.js:39`), so icon+text buttons announce only their text, and
  icon-only uses must supply the name — the static scan found the pattern
  held: e.g. Simple Home buttons (`assets/views-overview.js:147-149`), the
  mark-read toggle (`assets/views-read.js:43`), teaching help buttons
  `aria-label="What does X mean?"` (`assets/views-teachings.js:50`), map
  places `role="button"` with `<place>, <region>` labels
  (`assets/views-map.js:164-165`).
- Counts from this audit's scan (all hand code incl. `index.html`):
  100 `aria-label=` attributes, 36 `aria-labelledby`, 32 `aria-hidden`.
  KNOWN-LIMIT: this is a source scan, not a rendered-DOM enumeration — a
  runtime audit (axe-core `button-name`/`link-name` over every view and
  sheet state) is still owed, and is the honest reading of the story's
  “automated axe checks pass on all views” clause (footer).

### A-2 — Landmarks, headings, skip links, live regions — PASS (code)

`<header>`, `<nav role="tablist">`, `<main role="main">`, tabpanels labelled
by their tabs (`index.html:31,40-58,62-72`); four skip links — content,
chapter text, notes, controls (`index.html:25-28`, already working from
Overview since wave 11); `#srAnnouncer` `role="status"` (`index.html:29`)
announces chapter changes, de-duplicated (`assets/app.js:337-356`, wired at
`:390`); panels start with `h2[tabindex="-1"]` headings per view; the
current-section label carries its full text in `aria-label`
(`assets/views-read.js:425`) despite visual truncation (T-1). The overall
progress pill uses `role="img"` with a spoken total (`index.html:36`) beside
its visible percentage.

### A-3 — Images and decorative art — PASS (vacuously for `<img>`)

No `<img>` element exists in hand code (scan found only a comment mention in
`assets/verse-card.js:16`); all illustration is inline SVG. Decorative
illustrations are `aria-hidden` (inventory in the comment at
`assets/style.css:340-343`; brandmark at `index.html:33`), informative
graphics keep text equivalents (map list/buttons, timeline labels,
progress bars — `assets/style.css:344-347`).

---

## 8. Motion (WCAG 2.3.3 / prefers-reduced-motion)

### M-1 — Reduced-motion media query kills CSS animation — PASS

`@media (prefers-reduced-motion:reduce){ *,*::before,*::after{
animation:none !important; transition:none !important} }`
(`assets/style.css:306-308`) covers the view fade (`:107-108`), toast slide
(`:247`), progress fills, and the verse flash (`:211`).

### M-2 — Art-off and Lite mode also stop motion — PASS

Art-off (`data-art="off"`, set by `assets/art-toggle.js:78` with
reduced-motion/Save-Data auto-defaults at `:61,116`) hides decorative art via
`visibility:hidden` — no layout shift — and disables animation/transition
(`assets/style.css:349-357`). Lite mode (`assets/lite-mode.js:67-74`) forces
the same art-off visuals plus `animation/transition:none`,
`scroll-behavior:auto`, and shadow/blur removal, injected CSS only. The one
JS animation, the map route SMIL dash (`assets/views-map.js:118`), is gated
by `mapMotionAllowed()` checking the reduced-motion query
(`assets/views-map.js:25,233`) and is inside the art-hidden group
(`assets/style.css:353`).
KNOWN-LIMIT: the verse flash (`assets/style.css:203,211`) runs a 2.2s
background fade whose first frame is hard-coded white text on accent —
5.57:1 in light, 3.02:1 in dark (the C-6 fix does not reach keyframes). It
is transient decoration over already-visible text, not a state indicator,
and reduced-motion users never see it (M-1).

### M-3 — Forced colours — PASS

`@media (forced-colors:active)` restores control borders in `ButtonText`,
`LinkText` links, `Highlight` focus outlines, and borderless fills for the
few elements that keep `forced-color-adjust:none` with a reason
(`assets/style.css:359-367`).

---

## 9. Switch and voice paths (US-074 slice)

### V-1 — Switch scanning — PASS (code)

Scanning cycles the active view's buttons/links/inputs plus Read verses,
then the scan bar's own controls (`assets/switch-nav.js:6-8,144-161`);
Space/Enter chooses, Escape exits (`:305-317`); the highlighted item gets a
3px outline (`:15`) and the bar reports progress via `aria-live="polite"`
status (`:152`). It pauses while a dialog is open (`:236`), travels between
views and recollects items (wave 20, `:234-235`), excludes text inputs from
the cycle so a single-switch user is never trapped typing, and its interval
is adjustable 400–4000ms (`assets/switch-nav.js:11-14` header constants).
The bar itself is capped/scrollable at zoom (Z-2).

### V-2 — Voice navigation — KNOWN-LIMIT

Commands run through the Web Speech API where offered
(`assets/switch-nav.js:326-330`, parser at `:335-339`), with spoken/toast
confirmation and guarded no-op behaviour (e.g. “pause” never toggles playing
audio off — header contract `:2-8`). Where SpeechRecognition is unavailable
or fails to start, the app says so and scanning still works
(`assets/switch-nav.js:427,458`). Not verified here: no microphone, no
SpeechRecognition engine, and no physical switch device were available to
this pass, and recognition quality/permission prompts are browser-owned.
Treat V-2 as code-reviewed, device-unproven.

---

## Footer — what this pass did NOT do (still owed)

Everything above is static: contrast arithmetic from the CSS variables, plus
code-tracing of names, traps, keys, and motion gates. The following were
**not** done here and are not claimed anywhere above:

1. **A real axe-core run** (“Automated axe checks pass on all views” in US-202)
   in a browser over every view *and* every sheet/popover state. The static
   scan (A-1) is a substitute only for the `button-name`/landmark classes it
   can see in source; duplicate-ID, aria-validity, and runtime-name checks
   need the DOM. This repo has no test dependency by design (offline,
   zero-deps), so axe would be a dev-only addition.
2. **A real screen reader session** — NVDA, VoiceOver, or TalkBack walking
   heading-to-heading, verse names, the chapter announcer, sheet traps, and
   focus return (F-3/K-3 phrasing above is code-traced only). US-067's
   acceptance names exactly this test; it remains open.
3. **Real-device checks**: 200% zoom rendering (Z-4 wide tables/timeline),
   320px-wide reflow with the largest reading size, switch hardware timing,
   and voice recognition with a microphone (V-1/V-2 code-reviewed only).
4. **Forced-colours rendering** on Windows High Contrast (M-3 is CSS-traced).

Fixes shipped by this audit (all in `assets/style.css`, ≤ 500 lines enforced
by `npm run verify`): C-5 dark tonal/badge text, C-6 dark accent-ink + pressed
states, C-7 light `--ok`, C-8 `--line-strong` control borders
(`assets/style.css:384-386` and the variable lines cited per item).
`npm run verify` result for this change is recorded in the handoff to the
parent agent; no commit was made by this audit.

