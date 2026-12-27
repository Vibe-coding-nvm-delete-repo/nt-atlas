# Testing the browser smoke harness (US-163 / US-192 / US-193 / US-194 / US-204 / US-205 slice)

`tools/e2e-smoke.mjs` is a dependency-free browser smoke harness. It spawns
`tools/server.mjs` on a free port, drives the real app in a headless browser,
and prints one `PASS`/`FAIL`/`SKIP` line per check.

```
node tools/e2e-smoke.mjs
node tools/e2e-smoke.mjs --mode=playwright
node tools/e2e-smoke.mjs --mode=cdp
node tools/e2e-smoke.mjs --mode=http
node tools/e2e-smoke.mjs --base-url=http://127.0.0.1:4173/
node tools/e2e-smoke.mjs --matrix
node tools/e2e-smoke.mjs --baseline
NT_E2E_ENGINE=firefox node tools/e2e-smoke.mjs
NT_E2E_ENGINE=chromium node tools/e2e-smoke.mjs
NT_E2E_ENGINE=firefox node tools/a11y-check.mjs
```

Exit codes: `0` all checks passed, `1` at least one check failed, `2`
harness/setup error (server never came up, or an explicitly requested mode is
unavailable). Flags: `--mode=auto|playwright|cdp|http` (default `auto`),
`--base-url=URL` (skip spawning the server and test that origin instead),
`--matrix` (US-194: run the browser suite on each available engine),
`--baseline` (US-193: capture committed baselines instead of comparing).
`NT_E2E_CHROME` (or `CHROME_PATH`) can point at a Chrome/Chromium executable
for the CDP and Puppeteer drivers. `NT_E2E_ENGINE=chromium|firefox` selects
that single engine in both `e2e-smoke.mjs` (the `--engine=` matrix leg) and
`a11y-check.mjs` (the axe-live leg, `--engine=` there too); CLI flags
override the env var. An unknown value exits `2` in e2e-smoke and leaves
axe-live `SKIP` with the unknown-engine reason in a11y-check.

This complements, and never replaces, the headless gate: run `npm run verify`
as well (see `CONTRIBUTING.md`, hard rule 5).

## Modes

`auto` tries, in order:

| Mode | Needs | Exercises |
| --- | --- | --- |
| `playwright` | `playwright` or `playwright-core` package resolvable | Full DOM flows |
| `puppeteer` | `puppeteer` or `puppeteer-core` package resolvable | Full DOM flows |
| `cdp` | Chrome/Chromium executable (raw DevTools Protocol over the built-in WebSocket — no packages) | Full DOM flows, incl. the US-204 real-key leg |
| `http-fallback` | Nothing (labelled in output) | HTTP only: `/`, every asset referenced by `index.html`, and the prerender John 3 page. Reader/search/memorize DOM flows and console errors are reported as `SKIP`, never silently passed |

Explicit `--mode=playwright` or `--mode=cdp` exits `2` with the exact enable
command when that mode is unavailable, instead of silently falling back.

`--matrix` ignores `--mode` and tries Chromium, Firefox, and WebKit in that
order via `playwright`/`playwright-core` (cached builds under
`%LOCALAPPDATA%\ms-playwright` are discovered by scanning for the engine
executable; Chromium also falls back to system Chrome, and to the CDP driver
when no Playwright package resolves). An engine with no launchable binary is
reported `SKIP`, never a pass, and the summary line states how many ran.

## Checks (browser modes)

1. App boots (tab bar rendered).
2. Title: served `<title>` is `New Testament Atlas - All 27 Books, Visualized`
   and the in-page `document.title` contains `NT Atlas` (the app rewrites it
   per view, e.g. `See it all · NT Atlas`).
3. Reader: open the Read tab, pick John (`#bookSel` = `JHN`), click chapter
   pill `3`; `#chapterText .v[data-v]` must number exactly 36, last verse 36.
4. Search: open the Search tab, search `love` (`#sq` + `#sbtn`); at least 10
   result buttons (`#sout [data-r]`) must render.
5. Memorize: open the Memorize tab, walk the flashcard flow (start session if
   offered → Reveal verse → a grade button `[data-g]`), and grade the card.
6. Screenshots: desktop (1280×900) and mobile (390×844) PNGs written to the
   OS temp folder as `nt-atlas-e2e-desktop.png` / `nt-atlas-e2e-mobile.png`.
   These are smoke artifacts for eyeballing, **not** the committed US-193
   baselines (see US-193 below).
7. No console errors: any `console` error, page error, or (CDP) error log
   entry fails the run. Resource-load failures count too — see the known
   finding below.
8. US-204 keyboard journey (runs before the screenshots): skip link
   activation lands focus in the reader; `?` opens the shortcuts Help dialog
   with focus inside it; `Escape` closes it and restores focus to the trigger;
   `/` focuses the search box. Synthetic `KeyboardEvent`s (see US-204 below).
   Immediately after it, the US-204 keyboard-only grade leg drives the real
   keyboard (driver `pressKey`: Playwright/Puppeteer `keyboard.press`, CDP
   `Input.dispatchKeyEvent`) — no clicks — from a fresh load through the
   Memorize tab to Reveal and a grade, asserting the total card rep advanced.
   In `http` mode this leg is part of the skipped browser checks (`SKIP`,
   never a pass); Playwright, Puppeteer, and CDP modes all run it.
9. US-205 narrow passes (runs before the screenshots): at 320px and at 640px
   CSS width (the 200%-zoom proxy), the document must have no horizontal
   scroll and every visible `button`/`a.btn` must be at least 44px tall and
   24px wide (`--tap` in `assets/style.css`). A 320px screenshot is saved to
   temp. See US-205 below.
10. US-163 service-worker update (browser modes with the harness-spawned
    server, after the screenshots): the harness proxy serves a
    `BUILD_ID`-bumped `sw.js`; `registration.update()` installs it, the app's
    update banner shows, its Reload posts `SKIP_WAITING`, and the check
    asserts the new cache (`nt-atlas-v<NN>-e2e`) is active, the old cache is
    deleted, and a fetch of `index.html` serves the shell. Cleanup disarms
    the proxy, unregisters the worker, and deletes all caches. See US-163
    below.
11. US-193 baseline compare (browser modes, after the checks above): each
    committed baseline must match its manifest SHA-256 and PNG dimensions
    exactly. `--baseline` captures instead. See US-193 below.

## Environment probe (this machine, 2026-12-27 — recheck before quoting)

- Repo is zero-dependency by rule (`package.json` has no dependencies, no
  `node_modules`). Nothing was installed to build this harness.
- `playwright` package: **not** present in the repo or the global npm install
  (`npx --no-install playwright --version` fails with the package missing).
- `playwright-core` and `puppeteer-core` **do** resolve on this development
  machine from above the repo root, and Playwright browser builds are cached
  under `%LOCALAPPDATA%\ms-playwright` — which is why `--mode=playwright`
  works here without touching the repo. A clean checkout elsewhere will not
  have them.
- Cache contents probed 2026-12-27 (read-only listing): `chromium-1234`
  (`chrome-win64/chrome.exe`), `chromium_headless_shell-1234` and `-1248`,
  `webkit-2370` (`Playwright.exe`), ffmpeg/winldd helpers — and **no Firefox
  build at all**. The resolvable `playwright-core` expects different
  revisions (chromium `1148`, firefox `1466`, webkit `2104`), so launching by
  engine name fails; the harness discovers the cached executable paths above
  and launches with `executablePath`. Probed launches: Chromium (cached
  1234) OK, WebKit (cached 2370) OK, Firefox unavailable.
- Firefox re-probed 2026-12-27 for the `NT_E2E_ENGINE` pass: the cache above
  still has **no `firefox-*` directory** (`playwright-core` 1.49.0 from
  `C:\Users\chris\node_modules` expects firefox revision `1466`);
  `firefox` is **not on PATH**; a system install **does** exist at
  `C:\Program Files\Mozilla Firefox\firefox.exe` (the Program Files (x86)
  and LocalAppData locations do not). That system build was launch-probed
  once via `pw.firefox.launch({ executablePath })` and failed verbatim:
  `browserType.launch: Target page, context or browser has been closed`
  (Juggler pipe launch of the system exe). System Firefox is therefore not
  a runnable substitute and is never substituted for Playwright's patched
  build (same rule as the matrix probe).
- `pngjs` and `pixelmatch` are **not** resolvable from the repo or the parent
  install (probed `ERR_MODULE_NOT_FOUND`). Pixel-tolerance diffing is
  therefore not available without adding a dependency; US-193 comparison is
  exact-hash (see below).
- Chrome is installed (`C:\Program Files\Google\Chrome\Application\chrome.exe`);
  Edge is also present under Program Files (x86). The zero-dependency CDP mode
  uses whichever executable it finds first.

## US-193 baselines (exact-hash, BRITTLE)

`node tools/e2e-smoke.mjs --baseline` captures four PNGs into
`tools/baselines/` — `overview` and `read-john3` views at 1280×900 and
390×844 — plus `manifest.json` recording each file's viewport, PNG
dimensions (IHDR), byte size, SHA-256, and the capturing driver label.
Commit `tools/baselines/` (it is not gitignored). Default browser runs then
compare every baseline: dimensions and SHA-256 must match **exactly**. A
mismatch FAILs the run (exit 1) and saves the actual screenshot to the temp
folder as `nt-atlas-diff-<name>.png` for eyeballing. With no manifest
present, the compare is a labelled `SKIP` with the capture command.

This is deliberately labelled BRITTLE: with no `pngjs`/`pixelmatch`
resolvable, there is no per-pixel tolerance threshold — any byte change
(font hinting, driver build, anti-aliasing) fails, including invisible ones.
Baselines are also driver-specific. Observed 2026-12-27: baselines captured
with `playwright-chromium` (cached Chromium 1234) match byte-exact on rerun
in the same driver, but `--mode=cdp` (system Chrome) mismatches all four
hashes at identical dimensions (exit 1, diff PNGs in temp). Capture and
compare with the same driver — the default `auto` mode on this machine — and
re-capture (`--baseline`) only as a deliberate, reviewed change. The EPIC
acceptance ("pixel diffs above an agreed threshold" for each view) is
therefore only partially met: two views, two widths, exact gate, no
threshold. Adding a decoder (e.g. `pngjs` + a percent-differing budget) is
the follow-up; it needs a dependency decision.

## US-194 matrix

`--matrix` runs the full browser suite (checks 1–9 above; baseline compare
is single-mode only) on each available engine, results prefixed per engine.
Observed 2026-12-27 on this machine:

```
SKIP matrix firefox - SKIP: engine unavailable on this machine ...
E2E SMOKE: PASS (mode=matrix, 30/31 checks passed, 0 failed) MATRIX: attempted=3 run=2 skipped=1 (SKIP = engine binary unavailable here, NOT a pass)
```

Chromium and WebKit pass every check; Firefox is an honest `SKIP` (no cached
build — see probe above), not a pass. Exit is 0 when every engine that ran
passed; the summary line always states run/skipped counts. EPIC acceptance
("passes on all three engines from a clean checkout via `file://`") is not
met: Firefox is unverified here, and the harness serves over HTTP via
`tools/server.mjs`, not `file://` (US-192's `file://` variant remains open).

### `NT_E2E_ENGINE` Firefox pass (2026-12-27)

Both tools now honour `NT_E2E_ENGINE=chromium|firefox` (CLI `--engine=`
overrides). Firefox is **absent** as a Playwright build on this machine
(see probe above), so both Firefox legs ran once and recorded honest
`SKIP`s with the probe evidence verbatim — never passes:

```
SKIP matrix firefox - SKIP: engine unavailable on this machine - no cached firefox build (cache C:\Users\chris\AppData\Local\ms-playwright contains: .links, chromium-1234, chromium_headless_shell-1234, chromium_headless_shell-1248, ffmpeg-1011, ffmpeg-1013, webkit-2370, winldd-1007; searched subpaths firefox/firefox.exe, firefox/firefox) (install: npx playwright install firefox; see docs/testing.md)
E2E SMOKE: PASS (mode=matrix, 0/1 checks passed, 0 failed) MATRIX: attempted=1 run=0 skipped=1 engines=firefox (SKIP = engine binary unavailable here, NOT a pass)
```

```
SKIP axe-live             checked=0 pass=0 fail=0 dynamic=0 (no cached Playwright Firefox build (firefox-* absent; cache contains: .links, chromium-1234, chromium_headless_shell-1234, chromium_headless_shell-1248, ffmpeg-1011, ffmpeg-1013, webkit-2370, winldd-1007; system Firefox C:\Program Files\Mozilla Firefox\firefox.exe is never substituted for Playwright's patched build); install: npx playwright install firefox)
RESULT: PASS
```

The Firefox code paths are ready and reuse the existing legs: e2e runs the
full browser suite via the matrix driver when a cached `firefox-*` build
appears; a11y launches `pw.firefox` on the cached exe and injects axe via
`page.evaluate(axeSource)` (protocol expression, same CSP bypass as the
Chromium CDP path — Juggler has no CDP session). Neither Firefox path has
run live yet; both stay `SKIP` until `npx playwright install firefox`
provisions the cached build (a dependency decision — see Enabling below).
Invalid env values are honest too: e2e exits `2` with
`E2E SMOKE: ERROR unknown engine(s): bogus (valid engines: chromium,firefox,webkit)`;
a11y reports axe-live `SKIP ... unknown engine "bogus"`.

The Chromium env path was run once per tool as the control (2026-12-27):

```
E2E SMOKE: PASS (mode=matrix, 43/44 checks passed, 0 failed) MATRIX: attempted=1 run=1 skipped=0 engines=chromium (SKIP = engine binary unavailable here, NOT a pass)
PASS axe-live             checked=0 pass=0 fail=0 dynamic=0 (ran axe-core on 1 page(s), 18 view run(s) via Chrome)
```

(The one non-pass in the Chromium e2e count is the labelled US-192
`file://` EXPECTED-FAIL `SKIP` inside the file:// leg, not a failure. Note
the env/matrix leg does not run the US-193 baseline compare; that stays
single-mode only.)

Clean-checkout matrix status (US-194 acceptance, honest):

| Engine | This dev machine | Clean checkout (zero-dep) |
| --- | --- | --- |
| Chromium | PASS (cached 1234; incl. `file://` leg) | CDP leg only; Playwright needs install |
| Firefox | SKIP (no cached build; both tools) | SKIP until `npx playwright install firefox` |
| WebKit | PASS (cached 2370, earlier matrix) | SKIP until install |

"Passes on all three engines from a clean checkout" is therefore **not
met** and not claimed: Firefox is unverified everywhere until its cached
build is provisioned, and a clean checkout has no Playwright cache at all
(only the zero-dependency CDP Chromium leg runs there).

## US-204 keyboard journey

The journey runs inside the page with synthetic `keydown` events dispatched
on the focused element (bubbling to the app's document handlers) — uniform
across Chromium, WebKit, and CDP, and honest about its limit: these are not
OS-level keystrokes, and skip-link activation uses `click()` as the
Enter-equivalent because synthetic events cannot trigger anchor activation.
What is verified is the app's own keyboard logic: skip link moves focus into
the reader, `?` opens the shortcuts Help dialog (`assets/shortcuts.js`) with
focus moved inside it, `Escape` closes it and returns focus to the `?`
trigger, and `/` focuses `#sq`. Chapter reading, search, and card grading
are exercised by checks 3–5 with pointer-style activation; only the
Help/focus/search-focus steps are keyboard-event driven. A real-key
Playwright `keyboard.press` variant was probed in WebKit and rejected:
`Shift+/` produced `/` (search focus) instead of `?` there.

Setup note and finding: the journey preseeds `nt-atlas-welcomed=1`
(returning user) and closes the welcome sheet if open. Without this, the
first-run welcome auto-open (`assets/welcome.js`, 800ms after `load`)
steals focus from the Help dialog in WebKit, where `load` lands mid-journey
— observed focus on the welcome "Go to Read" button with the dialog open.
That is a real first-run focus defect worth an app fix (suppress/queue the
welcome while a dialog is open); it is recorded here, not fixed by this
slice, and the preseed keeps the Help-dialog check deterministic.

Keyboard-only grade leg (real keys, no clicks): after the synthetic journey
the leg reloads the app shell, then presses only real keys through the
driver (`pressKey`). Tab reaches the tab bar; because the tabs use roving
`tabindex` (only the selected tab is tabbable), `ArrowRight` moves across
tabs with automatic activation — the app's documented tab pattern
(`assets/shortcuts.js`) — so a strict Tab-only path cannot reach Memorize.
One recovery is needed: with persisted reader state, switching to Read can
restore focus to a verse instead of staying on the tab, so the leg Tabs
back into the tab bar whenever focus has left it, until `tab-memorize` is
focused. `Enter` opens Memorize, `Tab` reaches Review-weakest-anyway (if
shown) or Reveal verse, `Enter` reveals (focus lands on the first grade,
Again `data-g=0`, which resets rep to 0, so the leg Tabs on to a
rep-advancing grade — Hard/Good/Easy), and `Space` grades. The assertion
is the sum of `rep` over all stored cards strictly increasing (observed
`repTotal 1->2` in Playwright-Chromium, the earlier pointer grade having
counted the first rep). The CDP driver's `pressKey` sends real keystrokes
via `Input.dispatchKeyEvent` — `rawKeyDown`/`keyDown` plus `keyUp` carrying
`windowsVirtualKeyCode`/`nativeVirtualKeyCode`, `key`, `code`, and `text`
where applicable (Tab, Enter, Space, ArrowRight, Escape, `/`) — in the
headless session as-is, with no `Page.bringToFront` (wave-40 probed: the
CDP leg passes with `tabbar=true memorizeTab=true revealVia=fcReveal`;
before this, the CDP driver had no `pressKey` and the leg was a labelled
`SKIP`). The leg ends by
reloading the app shell so the narrow passes and screenshots that follow
run on the same view as before this leg existed.

## US-163 service-worker update (v1 -> v2)

The leg proves the update path end to end on the harness-spawned origin:
the first load registers the real worker (`nt-atlas-v46` precached); the
harness then arms its proxy (see below) to serve `sw.js` with `BUILD_ID`
bumped to `v46-e2e`; `registration.update()` installs the new worker; the
app's update banner (`#updateBar`, "Update available — Reload") appears —
that banner is the refresh notice US-163 asks for; clicking its Reload
posts `SKIP_WAITING`; and the leg asserts the new cache
`nt-atlas-v46-e2e` is present, the old `nt-atlas-v46` cache is gone (so old
and new shell assets cannot be mixed — the new worker deleted every other
cache on activate), and a controlled `fetch("index.html")` returns the
200 shell. Cleanup disarms the proxy, unregisters the worker, deletes all
caches, and reloads the app shell so later checks (console-error tally,
baselines) start clean.

Why a proxy: the obvious interception routes do not see service-worker
script fetches. Probed on this machine (2026-12-27): Playwright
`page.route("**/sw.js*")` recorded **zero** hits for both a reload-triggered
update check and a manual `register("sw.js?e2e=bump")`, and CDP
`Fetch.enable` with a `*sw.js*` pattern recorded **zero**
`Fetch.requestPaused` events for the initial registration and for
`registration.update()`. The browser fetches the worker script outside
both interception layers, so the only reliable override point is the
server the harness itself spawns: `startServer()` now puts a tiny
in-process proxy in front of `tools/server.mjs` and serves the whole run
from the proxy origin; when armed it answers `/sw.js` with the bumped
script and forwards everything else byte-for-byte. Consequences, stated
honestly: with `--base-url` (someone else's server) the leg is a labelled
`SKIP` (no proxy to arm); engines without `navigator.serviceWorker` are
also `SKIP`, never passes; in `--mode=http` it is part of the skipped
browser checks. The bumped id is derived at runtime from the served
`sw.js` (`BUILD_ID = "vNN"` -> `vNN-e2e`), so the leg tracks future
releases without editing.

## US-205 narrow widths and 200% zoom proxy

Two passes run the narrow probe: 320×568 (the EPIC width) and 640×450 CSS
px. The second is the standard layout equivalence for 200% browser zoom on
a 1280px-wide screen (zoom halves the CSS viewport), labelled as a proxy
because headless drivers here expose no browser-zoom control; it verifies
reflow at that CSS width, which is what zoom changes for layout. Each pass
requires `documentElement.scrollWidth <= clientWidth + 1` (no document
horizontal scroll) and zero visible `button`/`a.btn` controls under 44px
tall or 24px wide. The tab bar scrolls internally by design
(`nav.tabs { overflow-x: auto }`), so "clipped controls" is judged at
document level plus target size, not by tab-button rectangles. Observed
2026-12-27: both passes green in Chromium, WebKit, and CDP (`scrollW` =
`clientW` at both widths; 249–251 visible controls, 0 small). A 320px
screenshot is saved to temp (`nt-atlas-e2e-320.png`) for eyeballing; it is
not a committed baseline.

## Enabling the Playwright mode on a clean checkout

This adds a dependency and therefore breaks the project's zero-dependency
rule — it is a maintainer decision, not something to do casually:

```
npm install --save-dev playwright
npx playwright install chromium
node tools/e2e-smoke.mjs --mode=playwright
```

The dependency-free alternative needs only a browser binary:

```
# Chrome/Chromium already installed, or point NT_E2E_CHROME at one
node tools/e2e-smoke.mjs --mode=cdp
```

## Known finding (resolved): prefetch 404

After the wave-33 fix, the prefetch 404 is gone. Browser modes now run
21 checks: Playwright reports **21/21 PASS**; CDP reports 17/21, where the
4 failures are only the documented US-193 baseline driver mismatch
(baselines captured with `playwright-chromium` — see US-193 above) and
every functional check, including the US-204 real-key leg, passes. In
`http` mode the browser checks are reported `SKIP`, never passed. The
earlier failure was:

```
FAIL no console errors - ... 404 (Not Found) @ http://127.0.0.1:<port>/acts/1/
```

Root cause was: the US-155 idle prefetch in `assets/app.js` requested the
next book's chapter-1 prerender page as `/acts/1/` at the site root. Under
`tools/server.mjs` from the repo root that path does not exist (prerender
pages live under `/prerender/acts/1/index.html` locally; the deployed root
layout differs). The prefetch treated the failure as silent, but the browser
still logged a resource-load console error, and US-192 requires failing on
any console error.

The prefetch is now prerender-gated: `prefetchFetch` returns without
fetching unless `document.querySelector("article.prerender")` is present,
and `nextBookPrefetchUrl` prefixes `../../` only on a prerender page. On
the main app page there is no `article.prerender`, so the idle prefetch
issues no request and logs no resource-load error.

Caveat (unchanged): local serving via `tools/server.mjs` from the repo root
still serves prerender pages under `/prerender/...`, not at the deployed
root layout, and this harness drives the main app at `/` — so it does not
exercise prefetch *from* a prerender page. The clean gated-off main-app runs above are not coverage of that
prerender-page path locally.

## Scope vs US-163 / US-192 / US-193 / US-194 / US-204 / US-205

This slice is the smoke harness plus the checks above:

- US-163 (service-worker cache-version update test): **slice done** —
  harness-proxy `BUILD_ID` bump drives a real v1->v2 install, the app
  banner (refresh notice) is asserted, the new cache activates with the
  old cache deleted, and a controlled fetch serves the new shell; cleanup
  unregisters and clears caches. Labelled `SKIP` (never a fake pass) with
  `--base-url`, in http mode, and on engines without
  `navigator.serviceWorker`. See US-163 above.

- US-192 (full Playwright suite over `file://`, every view): **partial** —
  this harness covers boot/title/Reader/Search/Memorize over HTTP via the
  local server. Visiting every view and the `file://` variant remain open.
- US-193 (committed visual baselines + pixel-diff CI): **partial** —
  baselines for two views at two widths are captured to `tools/baselines/`
  and gated by exact SHA-256/dimensions (BRITTLE, no pixel tolerance; see
  US-193 above). Remaining views and a threshold diff need a decoder
  dependency decision.
- US-194 (Chromium/Firefox/WebKit matrix): **partial** — `--matrix` runs
  Chromium + WebKit green here; Firefox is `SKIP` (no cached build) in both
  `e2e-smoke.mjs` and the `a11y-check.mjs` axe-live leg, with
  `NT_E2E_ENGINE=chromium|firefox` wired into both (code paths ready,
  Firefox legs unverified live — see US-194 above). The transport is HTTP
  (with a Chromium `file://` leg), not a three-engine `file://` pass.
- US-204 (keyboard-only journey): **partial+** — scripted synthetic-key
  journey covers skip link, Help dialog focus in/out, and `/` search focus,
  after pointer-driven read/search/grade checks; the Memorize grade leg is
  now driven by real driver key presses (Tab/ArrowRight/Enter/Space, no
  clicks) from a fresh load through Reveal to a rep-advancing grade —
  via Playwright/Puppeteer `keyboard.press` and CDP
  `Input.dispatchKeyEvent` alike (in `http` mode it is `SKIP`).
  Still not OS-level keystrokes end-to-end for the earlier steps, and the
  tab bar needs ArrowRight (roving tabindex), so a strict Tab-only journey
  remains impossible by design (see US-204 above, including the welcome
  focus-theft finding).
- US-205 (320px / 200% zoom / touch targets): **slice done** — 320px and
  640px-proxy passes verify no document horizontal scroll and ≥44px-tall
  targets in Chromium, WebKit, and CDP, with a temp 320px screenshot.

Harness file rules (same gates as other `tools/*.mjs`): at most 500 lines,
per-function complexity at most 12, no external URLs (only `127.0.0.1`
literals for the spawned server and the DevTools endpoint).
