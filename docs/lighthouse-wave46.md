# NT Atlas — Wave-46 Lighthouse attempt (US-158 / US-152)

Date: 2026-12-27. Base HEAD `bc42540` (Wave 45). Scope: this file plus
`tools/lighthouse-run.mjs` only. Nothing staged or committed by this attempt.

## Contract

> US-158: "As a first-time visitor on a slow phone, I want Core Web Vitals in
> budget (LCP, CLS, INP) for the overview and a chapter page so that the page
> feels instant and does not shift while reading. Acceptance: Lighthouse mobile
> scores LCP ≤ 2.5s, CLS ≤ 0.1, and INP ≤ 200ms on both pages in the
> documented local run."

> US-152 (Lighthouse clause only here): "…verify, Lighthouse (LCP ≤2.5s,
> CLS ≤0.1, INP ≤200ms), and a throttled timing check all gate regressions."

Verdict up front: **real Lighthouse is runnable on this machine and the tool
now gates on it — and both pages FAIL.** US-158 stays open (B). This attempt
closes the *measurement* gap, not the performance gap. No scores were faked:
the INP gate fails as missing because Lighthouse 12 emits no INP audit.

## Probe evidence (verbatim, no downloads)

Environment: `node v24.14.0`, `npm 11.9.0`. Repo has **no** `node_modules`.

```
$ where.exe lighthouse
INFO: Could not find files for the given pattern(s).

$ npm ls -g --depth=0        (… 18 globals, no lighthouse …)
├── agent-browser@0.38.1
├── esbuild@0.25.11
├── pnpm@11.14.0
├── typescript@7.0.2
└── …

$ Test-Path C:\Users\chris\nt-atlas\node_modules
False
```

npx cache (`C:\Users\chris\AppData\Local\npm-cache\_npx`, 11 dirs) holds
eas-cli / wrangler / jest / MCP servers etc. — **no lighthouse** in any
`HasLighthouse` check, and `npm cache ls lighthouse` prints nothing.

The runnable copy is the **parent** install (Node walks up from the repo):

```
$ Get-Content C:\Users\chris\package.json
{ "dependencies": {
    "lighthouse": "^12.8.2",
    "playwright-core": "^1.49.0",
    "puppeteer-core": "^25.16.0", "fengari": "^0.1.5", "luaparse": "^0.3.1" } }

lighthouse/package.json 12.8.2 bin= {"lighthouse":"./cli/index.js", …}
chrome-launcher/package.json 1.2.2
playwright-core/package.json 1.49.0

$ cmd /c "cd /d C:\Users\chris\nt-atlas && npx --no-install lighthouse --version"
12.8.2

playwright MISSING: MODULE_NOT_FOUND
playwright-core -> C:\Users\chris\node_modules\playwright-core\index.js
lighthouse -> C:\Users\chris\node_modules\lighthouse\core\index.js
chrome-launcher -> C:\Users\chris\node_modules\chrome-launcher\dist\index.js
```

Browsers present:

```
C:\Program Files\Google\Chrome\Application\chrome.exe : True
C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe : True
%LOCALAPPDATA%\ms-playwright: chromium-1234, chromium_headless_shell-1234,
  chromium_headless_shell-1248, webkit-2370, ffmpeg-*, winldd-1007
```

So the old probe (`ROOT/node_modules/.bin` + PATH only) reported
`present=false` while Lighthouse 12.8.2 was in fact runnable via the ancestor
`node_modules`. That false-negative is fixed in the tool (below).

### Direct smoke run before wiring

One-off CLI run against `tools/server.mjs` on port 4199, mobile default,
`--only-categories=performance`:

```
lh version: 12.8.2 finalUrl: http://127.0.0.1:4199/ fetchTime: 2026-12-27T15:54:49.533Z
perf score: 0.64
audit largest-contentful-paint : displayValue=6.4 s numericValue=6371.5792 score=0.1
audit cumulative-layout-shift : displayValue=0.277 numericValue=0.277361286075759 score=0.44
audit interaction-to-next-paint : ABSENT
audit total-blocking-time : 0 ms   audit first-contentful-paint : 904.8948 ms
audit ids containing 'inp'/'interaction': inp-breakdown-insight
```

Real Lighthouse works. INP does not exist as a lab audit in 12.8.2 — only the
`inp-breakdown-insight` insight — so the US-158 INP clause cannot pass from a
Lighthouse lab run. Run-to-run LCP varies (see canonical runs below).

## Tool changes (`tools/lighthouse-run.mjs`)

- Extended probe: walks ancestor `node_modules` for
  `lighthouse/cli/index.js` and `.bin/lighthouse(.cmd)`, then PATH; every
  candidate must answer `--version`. Source is labelled honestly
  (`ancestor node_modules (C:\Users\chris)/lighthouse/cli/index.js`). Nothing
  is downloaded (`npx` is never invoked by the tool).
- Real runs (default; `--proxy-only` skips): mobile Lighthouse defaults on
  Overview (`/`) and Read (`/#read/john/1`, John chapter 1 — the `#read/<slug>/<chapter>`
  hash route in `assets/app.js`), headless Chrome
  (`--chrome-flags="--headless=new --no-sandbox"`, `--chrome-path` = the
  browser exe the proxy driver resolved when it exists on disk). Full LHRs are
  written to `<out-dir>/lighthouse-overview.json` and `lighthouse-read.json`.
- Gates wired **only for runs that parse** (`status ok|partial`):
  LCP ≤ 2500 ms, CLS ≤ 0.1, INP ≤ 200 ms per EPIC US-158, per page, appended
  to the same checks/verdict as the proxy. Perf score is recorded but **not**
  gated (EPIC sets no score threshold). A run with `runtimeError`, non-zero
  exit, or unreadable LHR is `failed` with the error recorded; if every real
  run fails (or no entry is runnable) the verdict falls back to the proxy
  checks and the real status + probe evidence remain in the JSON/MD — the
  proxy stays labelled `field-proxy metrics, not Lighthouse scores`.
- INP: `interaction-to-next-paint` absent ⇒ FAIL "INP audit absent in
  Lighthouse 12.8.2 lab run … proxy INP is reported separately and never
  substituted". The proxy INP (synthetic-click Event Timing / wall latency)
  is unchanged and still labelled a proxy.
- Header, `--help`, generated MD (`## Real Lighthouse run (US-158)`), console
  summary, and exit-code docs updated. Proxy behaviour otherwise unchanged.

## Canonical tool run (quoted)

Command (out-dir redirected to TEMP so this attempt stays inside its two
files; the default out-dir is `docs/lighthouse/`):

```
node tools/lighthouse-run.mjs --out-dir=<TEMP>\lh46-run-6d9b34a4
→ exit 1
```

```
lighthouse-proxy: field-proxy metrics, not Lighthouse scores; driver=playwright-core exe=C:\Users\chris\AppData\Local\ms-playwright\chromium-1234\chrome-win64\chrome.exe url=http://127.0.0.1:52765/
lighthouse-proxy desktop run 1/3: LCP 5316 ms, CLS 0.1735, FCP 1224 ms, INP-proxy 291.8 ms
lighthouse-proxy desktop run 2/3: LCP 7584 ms, CLS 1.25, FCP 1328 ms, INP-proxy 316.4 ms
lighthouse-proxy desktop run 3/3: LCP 5320 ms, CLS 1.25, FCP 1288 ms, INP-proxy 285.4 ms
lighthouse-proxy mobile run 1/3: LCP 1296 ms, CLS 1.1176, FCP 1296 ms, INP-proxy 636.6 ms
lighthouse-proxy mobile run 2/3: LCP 1328 ms, CLS 1.1176, FCP 1328 ms, INP-proxy 294.4 ms
lighthouse-proxy mobile run 3/3: LCP 1168 ms, CLS 1.1176, FCP 1168 ms, INP-proxy 314.3 ms
lighthouse real overview: http://127.0.0.1:52765/
lighthouse real overview: perf 62, LCP 7529.6 ms, CLS 0.2774, INP n/a ms
lighthouse real read: http://127.0.0.1:52765/#read/john/1
lighthouse real read: perf 52, LCP 7266.9 ms, CLS 0.7906, INP n/a ms
FAIL real Overview Lighthouse LCP <= 2500ms - LHR LCP 7529.6 ms <= budget 2500
FAIL real Overview Lighthouse CLS <= 0.1 - LHR CLS 0.2774 <= budget 0.1
FAIL real Overview Lighthouse INP <= 200ms - INP audit absent in Lighthouse 12.8.2 lab run (only inp-breakdown-insight insight present); proxy INP is reported separately and never substituted
FAIL real Read (John 1) Lighthouse LCP <= 2500ms - LHR LCP 7266.9 ms <= budget 2500
FAIL real Read (John 1) Lighthouse CLS <= 0.1 - LHR CLS 0.7906 <= budget 0.1
FAIL real Read (John 1) Lighthouse INP <= 200ms - INP audit absent in Lighthouse 12.8.2 lab run (only inp-breakdown-insight insight present); proxy INP is reported separately and never substituted
lighthouse-proxy: FAIL (exit 1); field-proxy metrics, not Lighthouse scores
real Lighthouse: ok (Overview: perf 62 LCP 7529.6ms CLS 0.2774 INP n/ams; Read (John 1): perf 52 LCP 7266.9ms CLS 0.7906 INP n/ams)
```

(Console lines reproduced from `console.txt` in the TEMP out-dir; the
preceding run's Read CLS was 0.865 — see repeatability note below.)

### Real Lighthouse results (canonical run, `generatedAt 2026-12-27T15:59:37.193Z`)

Lighthouse 12.8.2, mobile form factor (412×823, DSF 1.75), simulated
throttling (Slow 4G, 4× CPU). Requested Read URL `/#read/john/1`; the LHR
`finalUrl` drops the fragment (`http://127.0.0.1:52765/`).

| Page | Perf | LCP ms | CLS | INP ms | TBT ms | FCP ms | Speed Index | Interactive |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| Overview | 62 | 7529.6 | 0.2774 | absent | 0 | 903.4 | 1022.6 | 7529.6 |
| Read (John 1) | 52 | 7266.9 | 0.7906 | absent | 28.5 | 906.6 | 3292.6 | 12638.4 |

Overview `fetchTime 2026-12-27T15:59:16.942Z`; Read `2026-12-27T15:59:28.103Z`.
Repeatability: the immediately preceding canonical run gave Overview perf 62,
LCP 7529.2, CLS 0.2774 and Read perf 52, LCP 6682.2, CLS 0.865 — same gates,
same verdict; LCP/Read-CLS wobble run to run, Overview CLS is stable at 0.2774.

### Proxy medians (same run, labelled proxy — not Lighthouse scores)

| Viewport | LCP ms | CLS | FCP ms | INP-proxy ms |
|---|---:|---:|---:|---:|
| Desktop 1280×900 | 5320 | 1.25 | 1288 | 291.8 |
| Mobile 390×844 | 1296 | 1.1176 | 1296 | 314.3 |

Proxy gate state: no `--baseline` was supplied, so proxy timings were
collected but not budget-gated (pre-existing behaviour); the US-158 FAIL
above comes from the real-Lighthouse gates. Console/page errors: 0 in both
viewports (PASS).

## Fallback verification

```
node tools/lighthouse-run.mjs --proxy-only --runs=1 --out-dir=<TEMP>\lh46-proxyonly-a5f51f5d
→ real Lighthouse: skipped - --proxy-only supplied; real Lighthouse not attempted
→ lighthouse-proxy: PASS (exit 0)   (proxy-only, no baseline timings gated)
```

The "no runnable entry ⇒ unavailable + proxy verdict" branch is code in place
(`realLighthouse.status="unavailable"`, note recorded, no real gate checks
added) but was not live-forced in this attempt — `--proxy-only` is the
exercised skip path. `node --check tools/lighthouse-run.mjs` passes; `--help`
lists `--proxy-only`.

## How to re-run

```
node tools/lighthouse-run.mjs
node tools/lighthouse-run.mjs --proxy-only
node tools/lighthouse-run.mjs --baseline=<budgets.json>   # also gates proxy medians
```

Default outputs land in `docs/lighthouse/`: `lighthouse-proxy.json`,
`lighthouse-proxy.md`, `lighthouse-overview.json`, `lighthouse-read.json`.
Exit: 0 pass, 1 gate/metric regression, 2 setup error. Real Lighthouse needs
a resolvable install (repo or ancestor `node_modules`, or PATH) — on a clean
clone without one it reports `unavailable` and falls back to the labelled
proxy instead of downloading anything.

## Remainder (honest)

- **US-158 stays B.** The documented local run now exists and gates, but
  Overview and Read fail LCP (≥6.7s vs 2.5s) and CLS (0.28 / 0.79 vs 0.1) on
  real Lighthouse mobile, and INP is unmeasured by the lab run (proxy INP
  medians 291.8 / 314.3 ms are a separate synthetic-click proxy, not a pass).
  Closing US-158 is product perf work (LCP element / layout-shift sources on
  both pages) outside this two-file attempt.
- **US-152 stays B on this evidence.** Its Lighthouse clause is now runnable
  and gated in `tools/lighthouse-run.mjs`; US-152 also needs the verify and
  throttled-timing gates (owned by other tools/waves) and, per its text, cold
  Overview loads fetching one book only — not re-verified here.
- Fragility: on this machine Lighthouse comes from the parent
  `C:\Users\chris\node_modules` (ancestor walk), not from the repo. A clean
  checkout will report `unavailable` until Lighthouse is installed; that is
  stated in the tool output rather than papered over.

## Files changed by this attempt

- `tools/lighthouse-run.mjs` (modified: real-Lighthouse probe/run/gates,
  `--proxy-only`, honest INP handling, docs).
- `docs/lighthouse-wave46.md` (this report, created).

No stage/commit. Verification outputs from the runs above live only under
`%TEMP%\lh46-*`; `docs/lighthouse/` was not created in the repo.
