# NT Atlas — Wave-46 recount audit (strict, read-only)

Date: Wave-46 audit pass at HEAD `bc42540` (Wave 45).
Sources: [EPIC.md](../EPIC.md) (253 stories, US-001…US-253),
[docs/recount-wave43.md](recount-wave43.md) (Wave-43 strict recount:
A=192 / B=25 / C=25 / D=11 at HEAD `a549aaf`),
git log Waves 44–45 (`e66302c` W44, `bc42540` W45), and the shipped
files cited per story below. No other file was changed by this audit.

Method (same strict rule as Waves 34/43): a story moves B→A or D→A only
when the full EPIC acceptance text is met in code at HEAD, with a
commit/file citation. A wave landing only a slice keeps the story in B
with the exact remainder named. Where a commit message claims
completion but a shipped file header states a remainder, the header
wins. No A story was downgraded; no C membership changed.

## Headline counts (253 total)

| Bucket | Meaning | Wave-43 | Wave-46 |
|---|---|---:|---:|
| A | DONE (landed + verified in code) | 192 | **201** |
| B | FEASIBLE-REMAINDER (exact list below) | 25 | **27** |
| C | DESIGN-BLOCKED | 25 | **25** |
| D | TOOLING-BLOCKED (Luna) | 11 | **0** |

201 + 27 + 25 + 0 = 253. Every US-001…US-253 appears exactly once below.
9 stories moved to A in Waves 44–45 (8 B→A, 1 D→A). The D bucket
dissolves: the Luna pipeline now exists and is proven (`e66302c`,
`bc42540`), so none of its 11 stories is tooling-blocked any more.
Ten of them are feasible-remainder (B) with named tails; one (US-182)
meets its acceptance and moves to A. No C acceptance was met by any
Wave 44–45 commit (backend, native build, human recordings/AT
sessions, legal/fiscal/person decisions, external archives/partners —
none touched), so C stands unchanged.

Candidates judged and **not** moved, honestly: US-022 (the `bc42540`
commit does not claim it complete, and the shipped `assets/i18n.js`
header at HEAD still states remaining view bodies stay English — see
B), US-109 (device voice landed in W45, but PIN-only exit is still
conditional on a PIN being set — see B), US-128 (the recorded OG run
report proves the PNG clause still unmet: `browser: null`, PNG 0,
SVG fallback everywhere — see B), and US-041 (W45 commit text itself
states "US-041 licensed originals still pending" — see B).

## Waves 44–45 evidence index (commit → stories touched)

- `e66302c` W44: axe-live PASS 0 violations / 18 views / all themes
  (US-202); entity pages all 7 kinds, 291 entities / 578 pages, gated
  (US-145, feeds US-148); idle loader excludes view scripts (US-154);
  i18n reconciled 858 keys (US-022 slice); US-208 seven empty states
  browser-verified in e2e; US-169 per-book storage UI + Ready-offline
  + printed key-passage links + timezone no-bug in 3 TZs; Luna batch 1:
  generation tool + prompts + manifest + 6 WebPs, unwired.
- `bc42540` W45: US-192 all 18 views over `file://`; US-193 baselines
  for every view at both widths (36 exact); shipped prebuilt search
  index 505.9 KB lazy on first search only (US-153; budget ceiling
  raised deliberately 3750→4250 KB / 151 scripts, index excluded from
  tab-open eager load, cancellable loading stage with retry); US-109
  co-read device voice (tap-only, stops on turn/exit); Luna batch 2
  (12 assets total) + batch-1 wiring live as labelled concepts,
  `approved:false` retained, US-041 still pending; US-128 recorded OG
  run report (`tools/og-run-report.json`, incl. SVG fallback form).

## Bucket A — DONE (201 stories)

Wave-43 done set (192), unchanged:
US-001–021, US-023–040, US-042–082, US-084–089, US-090–102, US-104–108,
US-110–112, US-113–116, US-118–123, US-124–126, US-129–133, US-136,
US-138–144, US-146–147, US-149–151, US-155–157, US-159–168, US-170–174,
US-176–177, US-185, US-189–190, US-195–196, US-197–201, US-204–207,
US-209, US-219–221, US-223–230, US-231–232, US-234, US-237, US-239,
US-241, US-246, US-253.

Waves 44–45 additions (9: 8 B→A + 1 D→A):

| US | Wave/commit | Evidence (full acceptance judged clause by clause) |
|---|---|---|
| US-145 | W44 `e66302c` | All 7 kinds ship as clean-URL entity pages (291 entities / 578 pages; `tools/og-run-report.json` counts.byKind: person 77, place 36, teaching 98, doctrine 18, quote 49, parallel 7, plan 6). Verify gate `checkUs146148` (`tools/verify.mjs:474`) fails unless every entity page has exactly one `<title>` and one `<h1>`, ≥1 listed shipped reference, passage links == references (quote kind: NT links), and manifest byKind sums match. Caveat stated on the pages themselves: person/place entities with <2 shipped mentions get no page (`tools/prerender.mjs:13,269-271`) — "each entity" is met for every shipped entity entry, with the ≥2-mention threshold printed on each person/place page |
| US-153 | W45 `bc42540` | Separately shipped lazy index now exists: `assets/search-index.js` (505.9 KB, `tools/build-search-index.mjs`, ceiling `SEARCH_INDEX_FILE_KB` in `tools/verify.mjs:10`). Opening a non-Search tab downloads no index file: idle loader excludes all VIEW_SCRIPTS union scripts (`assets/app.js:398`) and tab-open eager load explicitly filters the index out (`assets/app.js:435`, loads only on first search). Search builds from the index (parity-probed per W45 commit) without loading all book texts through the old in-memory scan path (`assets/views-search.js` first-search stage) |
| US-154 | W44 `e66302c` | Idle loader fixed: `loadLazyScripts` preloads only genuinely-lazy non-view scripts; every VIEW_SCRIPTS union script waits for its view to open (`assets/app.js:398`, `wireLazyScripts` at `:399`). Cold Overview therefore requests no `views-memorize.js` / `views-parallels.js` / `verse-notes-gospels.js` until those views open — the exact W42 remainder is closed |
| US-169 | W44 `e66302c` (+W40 `68b38fe`) | Every acceptance clause now has evidence: pack check + portable ZIP (W40); airplane/cache-only check with named unpacked items (`assets/diagnostics.js:466`); "Ready offline" indicator matching SW cache (`assets/diagnostics.js:468` `dgReadyText`/`dgRefreshReadyOffline`); per-book storage/remove UI (`assets/diagnostics.js:468` book-storage rows + `removeBookData`); printed key-passage links (`assets/diagnostics.js:468` `DG_KEY_PASSAGES`/`keyPassageLinksHtml`, print-only block); search names not-downloaded books with Fetch buttons (`assets/views-search.js:427` `searchIncompleteHtml`); timezone clause: verified no-bug in 3 TZs per W44 commit text (commit-claim evidence only — no per-TZ test file at HEAD) |
| US-182 | W44 `e66302c` + W45 `bc42540` (D→A) | Provenance registry ships at `assets/img-luna/manifest.json:2-9` (model "gpt-6-luna low", source tool, total bytes) with one row per file (12 `.webp` files under `assets/img-luna/`, 12 slug rows), each row recording prompt, palette, model, generatedAt date, licence/source note, file bytes, sha256 (`manifest.json` first row, luna-001). Caveat: `reviewer` is recorded as `pending-human-review` and `approved: false` on every row — no named human reviewer exists until US-180 approval; the registry fields themselves are present and complete for the shipped set |
| US-192 | W45 `bc42540` | Suite visits all views over `file://`: `FILE_VIEWS = ALL_VIEWS` (`tools/e2e-smoke.mjs:22`), per-view file leg at `:297`; read/search/grade flows run in the same suite; any console error fails the run (`tools/e2e-smoke.mjs:329` "no console errors", collectors at `:139,143`; file:// expected platform limits narrowed and labelled at `:266`) |
| US-193 | W45 `bc42540` | Baselines for each view at two widths committed: 36 PNGs in `tools/baselines/` (18 views × 1280×900 + 390×844, read seeded as read-john3) with `tools/baselines/manifest.json`. Default browser runs compare and fail on any byte/dims/sha mismatch (`tools/e2e-smoke.mjs:353,380` `baselineProblems`). Caveat: comparison is exact-SHA, deliberately stricter than a pixel threshold (no pngjs resolvable, labelled BRITTLE at `:5,353`) — it fails on every above-threshold diff, but there is no agreed numeric pixel threshold and no separate CI config in-repo |
| US-202 | W44 `e66302c` | Automated half: axe-live PASS, 0 violations, 18 views, all themes (W44 commit; gate `tools/a11y-check.mjs:1-3` exits 1 on critical/serious/moderate FAIL when run, live layer covers every tab view). Manual half: `docs/a11y-checklist.md:1-13` documents contrast ratios (re-derived per theme), 200% zoom, text-spacing overrides, target sizes, keyboard and motion paths. Caveat: the checklist's own method note states its static pass used no axe-core/browser-zoom/screen-reader session (Wave-21 baseline text) — the automated PASS is the W44 recorded run, not a claim inside that doc |
| US-208 | W44 `e66302c` | All seven listed states (search, favourites, bookmarks, notes, due, plan, quizComplete) browser-verified in e2e: `pageEmptyStates` + `runEmptyStatesLeg` (`tools/e2e-smoke.mjs:97-98`) assert each state is found, visible, has an `aria-hidden="true"` SVG icon, and retains its why-text plus working action label. Each state has its own keyed inline SVG via `emptyStateHtml` (unique ≤10 KB inline SVG per state; suite leg checks presence/visibility/text/action, not per-SVG bytes) |

Done set, stated explicitly (201):
US-001–021, US-023–040, US-042–082, US-084–089, US-090–102, US-104–108,
US-110–112, US-113–116, US-118–123, US-124–126, US-129–133, US-136,
US-138–147, US-149–151, US-153–154, US-155–157, US-159–169, US-170–174,
US-176–177, US-182, US-185, US-189–190, US-192–193, US-195–196,
US-197–202, US-204–209, US-219–221, US-223–230, US-231–232, US-234,
US-237, US-239, US-241, US-246, US-253.

## Bucket B — FEASIBLE-REMAINDER (27 stories, exact list with remainders)

17 carried from Wave-43 B (unchanged membership, remainders updated for
Waves 44–45) + 10 former-D stories whose tooling now exists but whose
acceptance tails remain:

| US | What landed by HEAD | Exact remainder (why still B) |
|---|---|---|
| US-022 | W42/W44/W45 keys: 864 en/es keys at `bc42540`; RTL dir/lang wiring (`assets/i18n.js:365-370` `applyDir`); no hreflang anywhere in `tools/prerender.mjs`/`index.html` (grep: zero hits), so "no hreflang to a missing URL" holds vacuously | Shipped header at HEAD still states the limit (`assets/i18n.js:2-8`): bodies of Overview/Search/Plans/Characters/Places/Map/Parallels/Teachings/Doctrines/Quotes/Notes "remain English", Bible text English by design. "Switching locale translates all chrome" is not met for those view bodies per the file's own header — finish those strings or correct the header with evidence. RTL no-clipping is also unevidenced in any browser check |
| US-041 | W45 Luna concept art wired at the Bethesda place and Mark 16 variant, labelled "Concept illustration", `approved:false` retained (`assets/img-luna/manifest.json` rows; `bc42540` commit text) | Literal acceptance unmet: no real licensed Pool of Bethesda photograph or Mark 16 manuscript facsimile with photographer/archive credit and licence (`assets/illustrations.js:399` "BLOCKED remainder"). W45 commit itself: "US-041 licensed originals still pending" |
| US-103 | W39 `02eeee5` cross-chapter lectionary ranges parse (unchanged W44–45) | OT/psalm readings still reference strings only — "(see your Bible)", no outbound text links (`assets/lectionary.js:11-21,213,232`); single-year cycle, not the full three-year RCL |
| US-109 | W45 `bc42540` device voice landed: opt-in tap-only speech on the current narrator turn, stops on turn switch/exit/hide, honest unsupported label (`assets/views-read.js:1` header) — the W37 "voice answer deferred" remainder is closed | PIN-only exit is still conditional: "PIN exit via checkGuardianPin when a guardian PIN is set else honestly-labelled plain exit" (`assets/views-read.js:1`). Acceptance requires a parent-only PIN/long-press exit; with no PIN set a child can exit plainly. Make exit unconditional (long-press always, PIN when set) |
| US-117 | Outbound-link slot mechanism + guarded renderer (pre-existing) | `assets/hymn-urls.json` is `{}` at HEAD — no real text/recording URLs ship, so nativity passages list hymns with no working outbound links (`assets/hymns.js:9-21,125`). Maintainer must supply URLs |
| US-127 | Clean share URL in prerender context (`assets/verse-actions.js:27,54-56`, unchanged) | App-root copies still emit hash URLs because prerender is not merged at the site root. Clean-URL copy everywhere waits on US-135 root publish |
| US-128 | W45 `bc42540` recorded OG run report (`tools/og-run-report.json`): honestly records `browser: null`, per-kind `png: 0` / `svgFallback` = all pages | Acceptance requires a 200 PNG ≤200 KB og:image. The recorded run produced zero PNGs (browser probe absent) and every page falls back to SVG (`tools/prerender.mjs:451` usage note). Recording the run is done; a verified PNG run (3 distinct chapter PNGs) still is not |
| US-135 | Merge tool exists (`tools/merge-prerender.mjs`, dry-run default); generated output now complete (578+ pages incl. all entity kinds) | Actual root publish is a maintainer deploy step (`--force-root` never taken); root `sitemap.xml` at HEAD still lists exactly 1 URL. JS-disabled `/matthew/1/` at the published root therefore still does not exist |
| US-137 | replaceState redirect gated to prerender context (`assets/app.js:449-468`, unchanged) | From the app root, legacy `#MAT.1.14` hashes deliberately stay hashes. Acceptance's `/#MAT.1.14` → clean URL redirect cannot fire until US-135 root publish |
| US-148 | Generated-sitemap gate complete: sitemap loc set == manifest page set (books+chapters+all 7 entity kinds), count mismatch fails verify (`tools/verify.mjs:474` `checkUs146148`; `tools/prerender.mjs:449`) — the W43 entity-gap remainder is closed | Root `sitemap.xml` still contains exactly 1 entry (app root only, with its explanatory comment). "Exactly one entry per indexable URL, all returning 200" is false at the published root until US-135 publishes the generated sitemap |
| US-152 | Per-book files on demand, 29-script core, budget gate counts book files + shipped search index lazy-only (W42/W45) | Acceptance also requires Lighthouse (LCP/CLS/INP) and throttled gates to gate regressions: only proxy metrics exist (US-158 tail), and below-fold-art fetch on cold Overview remains unverified (inline SVG art ships in core `illustrations.js`) |
| US-158 | Lighthouse-proxy tool (`tools/lighthouse-run.mjs:1-13`, unchanged) | Tool states outputs are "field-proxy metrics, not Lighthouse scores"; no documented real Lighthouse run with LCP ≤2.5 s / CLS ≤0.1 / INP ≤200 ms on both pages at HEAD |
| US-178 | Pipeline + prompt manifest exist: `tools/gen-luna-assets.mjs:1-25`, `tools/luna-prompts.json` (id, slug, slot, prompt, palette, target format, KB budget per asset); 12 assets generated | Acceptance clause "zero files written to `assets/` until approved" is violated as shipped: 12 WebPs sit in `assets/img-luna/` and were wired live in W45 with `approved:false` (`assets/img-luna/manifest.json` note). Stage unapproved output outside `assets/` (or approve first) to meet the text |
| US-179 | Locked style template in `tools/luna-prompts.json` (pallette sampled from app tokens, no-text/no-faces rules per `tools/gen-luna-assets.mjs:6-13`) | "An automatic check rejects assets containing baked-in text" — no OCR/automatic text check exists; the tool header states baked-in text "is rejected at human review (US-180)" (`tools/gen-luna-assets.mjs:10-12`). Automatic rejection remains |
| US-180 | Manifest records `approved:false` + `review:pending-human-review` per asset (`assets/img-luna/manifest.json`) | No human-review contact sheet with approve/reject/regenerate exists in `tools/` at HEAD, and assets were wired into app slots (W45) without any recorded approve flag — acceptance's "only moves to `assets/` after an explicit approve flag" is not met (concept labelling is the stated exception, in the manifest note itself) |
| US-181 | Convert/optimise step exists: width/quality WebP ladder until per-asset budget met (`tools/gen-luna-assets.mjs:193-204`); manifest rows list bytes vs `budgetKB` per file | Acceptance: "the build report lists per-file bytes against budget and fails any file over budget." Failures are "recorded in the manifest, never fatal" (`tools/gen-luna-assets.mjs:26`) and `tools/verify.mjs` has no Luna/img-luna gate (grep: zero hits). A hard-fail gate remains |
| US-183 | Regeneration is possible via the gen tool CLI (`tools/gen-luna-assets.mjs` usage lines 23-25) | No one-click whole-set regeneration/replacement surface, no SW-version-bump-through-reload-prompt wiring for an art swap, and no previous-set rollback at HEAD — acceptance's swap-and-rollback behaviour for returning offline users is absent |
| US-184 | 3 book-cover motifs generated ≤12 KB: Revelation throne-door, Luke road, Matthew star-house (`assets/img-luna/*.webp`, W44–45) | Acceptance: all 27 book cards render a ≤12 KB lazy thumbnail. 24 books have no Luna cover motif at HEAD |
| US-186 | 3 scenes generated ≤20 KB (Good Samaritan road, loaves and fishes, Sermon on the Mount) and wired as labelled concepts (W45) | Acceptance names Gethsemane among the scenes; no Gethsemane asset exists at HEAD, and scene reuse across Read/Teachings/Plans is partial (concept-labelled, unapproved). Complete the named set |
| US-187 | 2 medallions ≤8 KB shipped: Peter net (7,742 B), Paul road (5,480 B) (`assets/img-luna/manifest.json` rows; W44–45) | Acceptance: "the top characters" medallions with text fallback. Only Peter and Paul exist; other top characters have no medallion at HEAD |
| US-188 | 1 section spot generated (teachings seedling-book, ≤15 KB) + hero icon variant (W44–45) | Acceptance: each section header (parallels, characters, teachings, doctrines, quotes, plans) shows a unique ≤15 KB spot, none reused. Five of six section spots do not exist at HEAD |
| US-191 | Nothing new | No motif legend exists at HEAD (grep over `assets/*.js`: zero hits for a motif legend). Acceptance: legend listing every shipped motif with one-line meaning and ≤8 KB thumbnail remains unwritten |
| US-194 | Honest Firefox SKIP with cached-binary probe evidence (`tools/e2e-smoke.mjs:5`, unchanged) | No Firefox binary on this machine; matrix has never passed on all three engines from a clean checkout via `file://`. SKIP is not a pass |
| US-240 | Roles + good-first-tasks + trial→trusted steps documented (pre-existing) | `CONTRIBUTING.md:95-100` states no mentor is named and none can be in the doc; acceptance requires a named mentor per newcomer and a recorded trial→trusted advancement. Human-process instance, cannot be fabricated in code |
| US-243 | Code of conduct + reporting route published (pre-existing) | `docs/code-of-conduct.md:143-145` walkthrough verification is an unwritten placeholder ("date and outcome … once done"); no recorded test report walked through the documented path |
| US-245 | Per-book BibTeX/CSL emit, no fabricated fields (pre-existing) | No recorded sample import into a reference manager (Zotero etc.) at HEAD; acceptance requires the import to create correct records, unrecorded in Waves 44–45 |
| US-249 | NOTICE completeness map (162/162 tracked files at W38, since re-inventoried per wave) + ls-files gate (`tools/verify.mjs:445-448` `checkNoticeMap`) | `LICENSE` still "grants nothing — licence selection pending maintainer decision" (`LICENSE:3-10`). Files/map/gate done; the chosen licence itself is the open maintainer decision named in the story |

B list, explicit (27):
US-022, US-041, US-103, US-109, US-117, US-127, US-128, US-135, US-137,
US-148, US-152, US-158, US-178, US-179, US-180, US-181, US-183, US-184,
US-186, US-187, US-188, US-191, US-194, US-240, US-243, US-245, US-249.

## Bucket C — DESIGN-BLOCKED (25, unchanged)

No Wave 44–45 commit meets any C acceptance (backend, native build,
human recordings/AT sessions, legal/fiscal/person decisions, external
archives/partners). List carried from Wave 43 with its EPIC.md evidence:

US-083 (recordings+licence, EPIC.md:137), US-134 (signed Android package +
store accounts), US-175 (backend-deferred, EPIC.md:21,256), US-203 (scripted
NVDA/VoiceOver human walkthroughs), US-210 (donation route/fiscal home),
US-211 (second-person publish approval system), US-212 (named successor),
US-213 (second locale deferred/funded), US-214 (post-funding tooling),
US-215 (LLM+retrieval service deferred), US-216 (distribution agreement),
US-217 (verified partner listing), US-218 (co-distribution agreement),
US-222 (SSO deferred on US-175), US-233 (depends on US-083 recordings),
US-235/US-236/US-238 (native build flag, EPIC.md:365), US-242 (operated
submission/review workflow), US-244 (named approvers + walkthroughs),
US-247 (versioned revision hosting), US-248 (external IIIF archives),
US-250 (named fiscal home), US-251 (published rights-holder contact +
operated removal), US-252 (published security contact + human dry run).

Count: 1×083, 134, 175, 203, 210, 211, 212, 213, 214, 215, 216, 217, 218,
222, 233, 235, 236, 238, 242, 244, 247, 248, 250, 251, 252 = **25**.

## Bucket D — TOOLING-BLOCKED (0, dissolved)

**0 stories.** The Luna pipeline whose absence defined this bucket
(Waves 23–43: no Luna/manifest/prompt-queue tooling in `tools/`) now
exists and is proven end-to-end: `tools/gen-luna-assets.mjs` +
`tools/luna-prompts.json` + `assets/img-luna/manifest.json` (W44
`e66302c`, W45 `bc42540`; 12 assets generated, compressed, and wired
as labelled concepts). Blocked-by-tooling is therefore no longer true
of any story. Disposition of the former 11: US-182 meets its
acceptance → **A** (see Bucket A). US-178, US-179, US-180, US-181,
US-183, US-184, US-186, US-187, US-188, US-191 do not yet meet their
full acceptance text but every remainder is ordinary feasible work
(approve-before-write gating, an automatic text check, a hard-fail
budget gate in verify, the missing cover/scene/medallion/spot assets,
a motif legend) → **B** (see Bucket B table). Wave-43's D evidence
(probes failed at Waves 22/35/39) is superseded by the proven W44–45
pipeline; historical probe failures no longer block anything.

## Counts check

- A: 192 (Wave-43) + 8 (B→A) + 1 (D→A, US-182) = **201**
- B: 25 − 8 (to A) + 10 (from D) = **27** (list above)
- C: **25** (unchanged)
- D: 11 − 1 (to A) − 10 (to B) = **0**
- Total: 201 + 27 + 25 + 0 = **253** ✓ Every story appears exactly once:
  A ranges ⊕ B list ⊕ C list, with no overlaps (gaps in the A ranges
  are precisely the B/C stories; verified by set arithmetic over the
  printed lists: 253 distinct, none missing, none duplicated).

## Suggested next order (B remainder only)

1. Root-publish cluster (one deploy decision unlocks four): US-135 merge
   at root → US-148 root sitemap → US-137 app-root redirect → US-127
   clean copy links.
2. Luna completion (pipeline proven, tails are production volume):
   US-180 review/approve gate first (unblocks honest wiring for
   US-178/US-184/US-186/US-187/US-188), then US-181 hard-fail budget
   gate in verify, US-179 automatic text check, remaining assets
   (US-184: 24 covers; US-186: Gethsemane; US-187: other top
   characters; US-188: five spots), US-191 legend, US-183 swap/rollback.
3. Small honest tails: US-109 unconditional exit, US-022 remaining
   view-body strings (or header correction with evidence), US-128 a
   real-browser PNG run recorded in `tools/og-run-report.json`.
4. Maintainer data/decision: US-117 hymn URLs, US-249 licence choice,
   US-041 licensed photo/facsimile sourcing, US-103 OT/psalm outbound
   links (licence decision), US-152/US-158 a real Lighthouse run.
5. Recorded-instance items code cannot fabricate: US-240 mentor
   pairing, US-243 walkthrough, US-245 sample import, US-194 Firefox
   pass (needs the Playwright Firefox binary).

## Wave-46 QA addendum (no count changes)

This addendum corrects and sharpens four entries above. It moves no
story between buckets: A=201 / B=27 / C=25 / D=0 stands, and every
list above is unchanged. Where an addendum remainder contradicts the
B table, the "candidates judged and not moved" paragraph, or the
next-order list, this section wins.

### US-145 — shipped-set interpretation (headline, stays A)

Read the A verdict under this stated definition, which is the
definition the shipped pages themselves print: "each entity"
(EPIC.md:217) means every entity entry that meets the ≥2-mention
threshold for person/place, and every shipped entry for the other
five kinds. Person/place entries with fewer than 2 shipped BSB
mentions get no page (`tools/prerender.mjs:13`; gate
`mentions.length >= 2` at `tools/prerender.mjs:237` over
`entitySources` CHARACTERS+PLACES at `:233`), and that threshold is
printed on every person/place entity page
(`tools/prerender.mjs:268`). The excluded set is disclosed, not
hidden: 142 CHARACTERS + 60 PLACES = 202 distinct person/place
slugs at HEAD, of which 77 person + 36 place = 113 ship pages
(`tools/og-run-report.json` `counts.byKind`) and **89 person/place
entries are excluded** by the threshold. The other kinds ship one
page per shipped entry (teaching 98, doctrine 18, quote 49,
parallel 7, plan 6), for 291 entity pages in all. US-145 stays A
per that shipped-set definition; under a literal every-entry
reading the 89 excluded entries would be the remainder, and this
headline exists so no reader has to guess which reading was judged.

### US-182 — caveat promoted (stays A, headline caveat)

The `reviewer` position in the registry is a status, not a person.
Every manifest row records `review: "pending-human-review"` and
`approved: false` (`assets/img-luna/manifest.json`, all rows
including the batch-3 rows below); no named human reviewer exists
anywhere in the registry until US-180 approval. The provenance
fields themselves (prompt, model "gpt-6-luna low", date,
licence/source note, bytes, sha256) are present and complete per
file, which is the EPIC.md:268 acceptance ("every file under the
new art directory has a matching registry row"), so US-182 stays
A — with this caveat promoted from a trailing clause to the
headline: **reviewer = pending-human-review status, no named
reviewer**.

### US-128 — remainder updated (stays B; PNG clause now met)

Supersedes the B-table row and the "PNG 0" candidate note above.
The recorded browser PNG run now exists:
`tools/og-run-report.json` (`generatedAt` 2026-12-27, build `v52`)
records a real browser
(`chromium_headless_shell-1248\chrome-headless-shell-win64\chrome-headless-shell.exe`,
not `browser: null`) and **578 PNGs** across all kinds
(book 27, chapter 260, doctrine 18, parallel 7, person 77,
place 36, plan 6, quote 49, teaching 98), `svgFallback: 0`
everywhere, largest PNG 70,961 bytes (≤200 KB clause met). The
only remainder is the second acceptance clause (EPIC.md:197): the
in-browser verse-card image export (≤150 KB at 1080px in both
themes with BSB credit). US-128 stays B on that clause alone.

### US-184 / US-186 / US-187 / US-188 — remainders post batch-3 (stay B)

Luna batch 3 (in the working tree at this writing; manifest now
18 rows, all still `approved:false` /
`review:"pending-human-review"`) adds the next asset for each of
these four stories. In every case the asset now exists at or
under budget but is **unwired**: none of the four batch-3 files
appears in `LUNA_IMAGES` (`assets/illustrations.js:312-325`; zero
hits for these slugs in that file's slots), and the earlier
batch-1/2 assets they join are likewise not live on the relevant
surfaces (`assets/illustrations.js:292-311`: covers "NOT wired",
medallions have "no live caller", the teachings spot is
"helper only … nothing renders yet"). Updated remainders:

- **US-184** (stays B): 4 of 27 cover motifs now exist ≤12 KB —
  Revelation throne-door (5,872 B, W44), Luke road (5,044 B,
  W45), Matthew star-house (2,278 B, W45), and batch-3 Mark
  desert-dawn (2,480 B, `cover-mark-desert-dawn.webp`,
  luna-013). Remainder: 23 books still have no motif, and none
  of the 4 renders as a lazy thumbnail on its overview book card.
- **US-186** (stays B): the named set is now complete on disk —
  Sermon on the Mount, Good Samaritan road, loaves and fishes
  (W44–45, wired as labelled concepts at MAT5/LUK10/JHN6), plus
  batch-3 Gethsemane garden (6,600 B ≤20 KB,
  `scene-gethsemane-garden.webp`, luna-014). Remainder: the
  Gethsemane asset is unwired, and named-id reuse across Read /
  Teachings / Plans (EPIC.md:272) is not yet in place for the set.
- **US-187** (stays B): 3 medallions ≤8 KB now exist — Peter net
  (7,742 B) and Paul road (5,480 B, W44–45) plus batch-3 John
  eagle (4,070 B, `medallion-john-eagle.webp`, luna-015).
  Remainder: John is unwired (not in `LUNA_IMAGES`), Peter/Paul
  have no live Characters art slot (`assets/illustrations.js:292-300`),
  and other top characters still have no medallion.
- **US-188** (stays B): 2 of 6 section spots now exist ≤15 KB —
  Teachings seedling-book (3,144 B, W45, helper only) plus
  batch-3 Parallels two-columns (3,064 B,
  `spot-parallels-two-columns.webp`, luna-016). Remainder: four
  spots do not exist (characters, doctrines, quotes, plans), and
  neither existing spot renders in its section header.


