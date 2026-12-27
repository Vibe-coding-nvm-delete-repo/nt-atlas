# Testing the browser smoke harness (US-192 / US-193 / US-194 slice)

`tools/e2e-smoke.mjs` is a dependency-free browser smoke harness. It spawns
`tools/server.mjs` on a free port, drives the real app in a headless browser,
and prints one `PASS`/`FAIL`/`SKIP` line per check.

```
node tools/e2e-smoke.mjs
node tools/e2e-smoke.mjs --mode=playwright
node tools/e2e-smoke.mjs --mode=cdp
node tools/e2e-smoke.mjs --mode=http
node tools/e2e-smoke.mjs --base-url=http://127.0.0.1:4173/
```

Exit codes: `0` all checks passed, `1` at least one check failed, `2`
harness/setup error (server never came up, or an explicitly requested mode is
unavailable). Flags: `--mode=auto|playwright|cdp|http` (default `auto`),
`--base-url=URL` (skip spawning the server and test that origin instead).
`NT_E2E_CHROME` (or `CHROME_PATH`) can point at a Chrome/Chromium executable
for the CDP and Puppeteer drivers.

This complements, and never replaces, the headless gate: run `npm run verify`
as well (see `CONTRIBUTING.md`, hard rule 5).

## Modes

`auto` tries, in order:

| Mode | Needs | Exercises |
| --- | --- | --- |
| `playwright` | `playwright` or `playwright-core` package resolvable | Full DOM flows |
| `puppeteer` | `puppeteer` or `puppeteer-core` package resolvable | Full DOM flows |
| `cdp` | Chrome/Chromium executable (raw DevTools Protocol over the built-in WebSocket — no packages) | Full DOM flows |
| `http-fallback` | Nothing (labelled in output) | HTTP only: `/`, every asset referenced by `index.html`, and the prerender John 3 page. Reader/search/memorize DOM flows and console errors are reported as `SKIP`, never silently passed |

Explicit `--mode=playwright` or `--mode=cdp` exits `2` with the exact enable
command when that mode is unavailable, instead of silently falling back.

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
   These are smoke artifacts for eyeballing, **not** committed visual
   baselines (see US-193 below).
7. No console errors: any `console` error, page error, or (CDP) error log
   entry fails the run. Resource-load failures count too — see the known
   finding below.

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
- Chrome is installed (`C:\Program Files\Google\Chrome\Application\chrome.exe`);
  Edge is also present under Program Files (x86). The zero-dependency CDP mode
  uses whichever executable it finds first.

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

After the wave-33 fix, e2e reports **9/9 PASS in both modes**. The earlier
failure is gone:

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
exercise prefetch *from* a prerender page. The 9/9 PASS shows the gated-off
main-app runs stay clean; it is not coverage of that prerender-page path
locally.

## Scope vs US-192 / US-193 / US-194

This slice is the smoke harness only:

- US-192 (full Playwright suite over `file://`, every view): **partial** —
  this harness covers boot/title/Reader/Search/Memorize over HTTP via the
  local server, on Chromium only. Visiting every view and the `file://`
  variant remain open.
- US-193 (committed visual baselines + pixel-diff CI): **not done** —
  screenshots go to the temp folder and are never committed; no pixel
  comparison exists yet.
- US-194 (Chromium/Firefox/WebKit matrix): **not done** — Chromium only.
  The driver interface keeps the page flows engine-agnostic, so adding
  Firefox/WebKit later means new launch code, not new checks.

Harness file rules (same gates as other `tools/*.mjs`): at most 500 lines,
per-function complexity at most 12, no external URLs (only `127.0.0.1`
literals for the spawned server and the DevTools endpoint).
