# NT Atlas — Wave-43 recount audit (strict, read-only)

Date: Wave-43 audit pass at HEAD `a549aaf` (Wave 42).
Sources: [EPIC.md](../EPIC.md) (253 stories, US-001…US-253),
[docs/feasibility-audit.md](feasibility-audit.md) (Wave-34 strict recount:
A=170 / B=47 / C=25 / D=11 at HEAD `c699dcd`),
git log Waves 35–42 (`96eed1a` W35, `6618f5d` W36, `e14808a` W37,
`e1d3899` W38, `02eeee5` W39, `68b38fe` W40, `ed7e44e` W41, `a549aaf` W42),
and `gh issue view 1 --comments` (per-wave comments through Wave 42, read-only).
Note on the brief's range: `a549aaf..02eeee5` is reversed in time —
`02eeee5` (Wave 39) is an ancestor of `a549aaf` (Wave 42, HEAD). The audited
range is therefore Waves 35–42, `96eed1a`..`a549aaf` (8 commits).

Method (same strict rule as Wave 34): a story moves B→A only when the full
EPIC acceptance text is met in code at HEAD, with a commit/file citation.
A wave landing only a slice keeps the story in B with the exact remainder
named. Where a commit message claims completion but the shipped file header
states a remainder, the header wins (the Wave-34 audit's own evidence rule).
No A story was downgraded; no C/D bucket changed membership.

## Headline counts (253 total)

| Bucket | Meaning | Wave-34 | Wave-43 |
|---|---|---:|---:|
| A | DONE (landed + verified in code) | 170 | **192** |
| B | FEASIBLE-REMAINDER (exact list below) | 47 | **25** |
| C | DESIGN-BLOCKED | 25 | **25** |
| D | TOOLING-BLOCKED (Luna) | 11 | **11** |

192 + 25 + 25 + 11 = 253. Every US-001…US-253 appears exactly once below.
22 stories moved B→A in Waves 35–42. No C acceptance was met by any
Wave 35–42 commit, and no Luna pipeline was added (probe failed again in
Wave 35, `96eed1a` commit text and issue #1 Wave-35 comment; third failure
recorded in the Wave-39 issue comment), so C and D stand unchanged.

Discrepancy with the issue-#1 running estimates: the Wave-39→42 comments
estimate "remaining B (~21…~13…~8…~6)". Those counts treat slices as done.
Under the strict rule the remainder is 25, because Waves 38–42 landed
slice-shaped versions of several items whose acceptance has a named tail:
US-022 (commit says "complete"; `assets/i18n.js:2-4` still states
"NOT full US-022 … view bodies beyond wired chrome remain English"),
US-145/US-148 (113 person/place pages shipped; teachings/doctrines/quotes/
parallels/plans entities absent, root `sitemap.xml` still lists 1 URL),
US-135/US-137/US-127 (merge tool exists; root publish and app-root clean
redirect have not happened), US-152/US-154 (per-tab loader exists; the idle
loader still downloads view scripts regardless of tab, see B notes),
US-128 (PNG generation is browser-probed with SVG fallback; no recorded
verified PNG run), US-158 (proxy metrics, explicitly "not Lighthouse scores").

## Waves 35–42 evidence index (commit → B stories touched)

- `96eed1a` W35: US-022 Missing/Memorize Spanish slices; US-160 throttled
  gate tool (`tools/perf-throttled.mjs`); Luna probe failed again.
- `6618f5d` W36: US-081 auto-advance; US-089 deck hooks/cues; US-104 packet
  templates; US-107 scope labels; US-165 install offer; US-208 favourites.
- `e14808a` W37: US-108 short-verse/streak; US-109 co-read slice; US-123
  orientation bar + storage banner; US-127 clean URLs (prerender context);
  US-128 slice precursor; US-133 wording notes; US-228 consent/PIN UI.
- `e1d3899` W38: US-112 pseudonym/report-hide; US-127/227 Continue;
  US-128 OG PNG tooling; US-246 dated citations + pack gate; US-249 NOTICE map.
- `02eeee5` W39: US-103 cross-chapter parse slice; US-219 bundle boot;
  US-221 evidence hash/stale gate; US-224 care scopes; US-229 ack API/UI;
  US-230 all-bands share PIN gate.
- `68b38fe` W40: US-135 merge tool (dry-run); US-137 prerender-context
  redirect; US-146 120-word intros; US-148 sitemap==manifest gate;
  US-158 Lighthouse-proxy tool; US-163 SW v1→v2 simulation; US-169 ZIP pack
  + airplane check; US-204 keyboard grade leg.
- `ed7e44e` W41: US-145 person/place entity pages (113); US-153 lazy
  in-memory search index; US-154 per-tab loader (dormant wiring);
  US-152 split tool staged; US-192 file:// leg (6 views); US-193 baselines (7).
- `a549aaf` W42: US-152/US-154 lazy activation (29 core, per-book files);
  US-022 Reader/welcome Spanish keys (783 total); US-196 substring gate;
  US-202 axe live over 18 views (75 serious/critical findings deferred).

## Bucket A — DONE (192 stories)

Wave-34 done set (170), unchanged:
US-001–021, US-023–040, US-042–080, US-082, US-084–088, US-090–102,
US-105–106, US-110–111, US-113–116, US-118–122, US-124–126, US-129–132,
US-136, US-138–144, US-147, US-149–151, US-155–157, US-159, US-161–162,
US-164, US-166–168, US-170–174, US-176–177, US-185, US-189–190, US-195,
US-197–201, US-205–207, US-209, US-220, US-223, US-225–226, US-231–232,
US-234, US-237, US-239, US-241, US-253.

Waves 35–42 additions (22, B→A):

| US | Wave/commit | Evidence |
|---|---|---|
| US-081 | W36 `6618f5d` | Auto-advance 3/5/8 s armed on cue end, cancels on reveal/grade/hidden (`assets/views-memorize.js:2-3` header, `mzAutoArm`) |
| US-089 | W36 `6618f5d` | Deck export includes hook + image cue by default, Missing opt-out, guest-refused (`assets/deck-share.js:2-12,63-66`) |
| US-104 | W36 `6618f5d` (+W26/W30) | Packet templates save/list/duplicate/apply, guest-blocked, cap 50 (`assets/packet.js:11-14`); leader/participant + ePub pre-existing |
| US-107 | W36 `6618f5d` | Every stored pref labelled device-wide in Missing; transient scanning untagged (`assets/views-missing.js` scope labels) |
| US-108 | W37 `e14808a` | ≤12-word new-card limit + skipped notice; broken-streak suppressed incl. Overview/welcome-back (`assets/minors.js:339-346`, `assets/views-memorize.js:37-43`) |
| US-112 | W38 `e1d3899` | Under-13 bands default pseudonym + sharing off; deck exports pseudonym-only; report-and-hide local with exclusion counts (`assets/state.js:439-469`, `assets/deck-share.js:63-66`) |
| US-123 | W37 `e14808a` | Orientation bar (start/jump/keep) gated verse>1, deferred behind tour; storage-blocked honest banner (`assets/welcome.js:17-27`) |
| US-133 | W37 `e14808a` | BSB-vs-common-wording note in import preview from compare diffs (`assets/migration-import.js:256`) |
| US-146 | W40 `68b38fe` | ≥120-word unique intros on all 27 book pages, uniqueness+count gated in verify |
| US-160 | W35 `96eed1a` | Throttled-CPU gate tool with committed budgets, exits 1 on regression (`tools/perf-throttled.mjs:1-11`; standalone by design, not in verify.mjs) |
| US-163 | W40 `68b38fe` | SW v1→v2 lifecycle simulation in e2e harness (`tools/e2e-smoke.mjs:243`) |
| US-165 | W36 `6618f5d` | Install offer after first chapter completion + 30-day suppression (`assets/app.js` install-offer wiring) |
| US-196 | W42 `a549aaf` | Verbatim ≥4-word-run gate with exact ALLOW196 list; unlisted mismatch fails, stale/phantom allowances fail (`tools/verify.mjs:482-484`; 846/1415 supported) |
| US-204 | W40 `68b38fe` | Keyboard-only grade leg with real key presses (`tools/e2e-smoke.mjs:215-221`) plus synthetic-event journey (skip link, Help dialog focus in/out/restore, `/` search focus, `:70-90`) |
| US-219 | W39 `02eeee5` | Boot consumes bundle startView/startPlan; name/version/date shown in Missing data card; corrupt bundles rejected (`assets/progress-export.js:188-192`, `assets/app.js:433-434`). Caveat: `offlinePacks` records selection only |
| US-221 | W39 `02eeee5` | SHA-256 pack hash with real BUILD_ID stamp; stale-pack gate in verify (`assets/diagnostics.js:238-239,287-292`, `tools/verify.mjs:490` `checkUs221`) |
| US-224 | W39 `02eeee5` | anonymous/first-name/named/follow-up taxonomy drives share+print+handover at generation; legacy migrates to anonymous (`assets/care.js:17,104,248-263`) |
| US-227 | W38 `e1d3899` | Grown-up-gated Continue (PIN/consent opens one verse, focus moved); skip-for-now deferrals persist, guardian-resettable, chapter not marked read (`assets/views-read.js:1` header) |
| US-228 | W37 `e14808a` | Creation-time consent tick + PIN UI, withdraw deletes only tracked child partitions (`assets/views-missing.js:472-494`, `assets/minors.js:21-28`). Caveat: pin-less withdraw remains when no PIN is set, honestly labelled |
| US-229 | W38 `e1d3899` + W39 `02eeee5` | PIN-unlocked queue UI + acknowledgement API live; phantom/ambiguous acks refused, guest acks session-scoped (`assets/views-missing.js:488-494`, `assets/minors.js` ack header) |
| US-230 | W39 `02eeee5` | Share/copy PIN gate for all minor bands, one-shot per correct PIN; flagged copy blocked even with PIN (`assets/minors.js:48-53` header, `assets/views-read.js:227`). Caveat: hymn outbound links do not ship yet (US-117), so that exit surface is vacuous until URLs are added |
| US-246 | W38 `e1d3899` (+W40 `68b38fe`) | Dated citations (calendar-validated); verify runs the pack tool in TEMP and gates counts/checksums/ZIP CRC + tamper detection (`tools/verify.mjs:485-489` `checkUs246`, `tools/build-data-pack.mjs:28-30,316-318`) |

Done set, stated explicitly (192):
US-001–021, US-023–040, US-042–082, US-084–089, US-090–102, US-104–108,
US-110–112, US-113–116, US-118–123, US-124–126, US-129–133, US-136,
US-138–144, US-146–147, US-149–151, US-155–157, US-159–168, US-170–174,
US-176–177, US-185, US-189–190, US-195–196, US-197–201, US-204–207,
US-209, US-219–221, US-223–230, US-231–232, US-234, US-237, US-239,
US-241, US-246, US-253.

## Bucket B — FEASIBLE-REMAINDER (25 stories, exact list with remainders)

| US | What landed Waves 35–42 | Exact remainder (why still B) |
|---|---|---|
| US-022 | W35 `96eed1a` Missing+Memorize keys; W42 `a549aaf` Reader/welcome tail keys, 783 en/es keys | `assets/i18n.js:2-4` header at HEAD still states "NOT full US-022 … view bodies beyond wired chrome remain English" (Bible text stays English by design; no hreflang). Commit claim "complete" conflicts with the shipped header — reconcile header or finish the remaining view-body strings |
| US-041 | Nothing new; hand-SVG slice pre-existing | Literal acceptance unmet: no real licensed Pool of Bethesda photograph or Mark 16 manuscript facsimile with credit/licence (`assets/illustrations.js:352-364` "BLOCKED remainder"). Needs externally sourced, licence-checked files. Luna probes failed W35/W39 but the blocker is licence sourcing, so B stands |
| US-103 | W39 `02eeee5` cross-chapter lectionary ranges parse | OT/psalm readings are still reference strings only — "(see your Bible)", no outbound text links (`assets/lectionary.js:11-21,213,232`); single-year cycle, not the full three-year RCL |
| US-109 | W37 `e14808a` co-read: alternating turns, counts, typed prompt, PIN/long-press exit, bypass locks | Slice per shipped header: "voice answer deferred in this slice", typed only (`assets/views-read.js:1`); exit is plain/labelled when no guardian PIN is set, so PIN-only exit is conditional (`assets/state.js:426`) |
| US-117 | Outbound-link slot mechanism + guarded renderer (pre-existing, verified at HEAD) | `assets/hymn-urls.json` is `{}` — no real text/recording URLs ship, so nativity passages list hymns with no working outbound links (`assets/hymns.js:9-21,125`). Maintainer must supply URLs |
| US-127 | W37 `e14808a` clean share URL in prerender context (`assets/verse-actions.js:27,54-56`) | App-root copies still emit hash URLs because prerender is not merged at the site root (same header). Clean-URL copy everywhere waits on US-135 root publish |
| US-128 | W38 `e1d3899` 1200×630 OG PNG generation in `tools/prerender.mjs:11,316-333` | Build-time browser probe with SVG fallback (`og: SKIP png … og:image uses .svg`); `prerender/` is gitignored and holds no recorded verified PNG run, so "200 PNG ≤200 KB" evidence is environment-dependent, not in-repo |
| US-135 | W40 `68b38fe` merge tool (`tools/merge-prerender.mjs`, dry-run default) | Actual root publish is a maintainer deploy step (`--force-root` never taken); root `sitemap.xml` still lists 1 URL; entity/verse crawl completeness inherits US-145 gap |
| US-137 | W40 `68b38fe` replaceState redirect gated to prerender context (`assets/app.js:449-468`) | From the app root, legacy `#MAT.1.14` hashes deliberately stay hashes ("App-root hash context returns null here"). Acceptance's app-root redirect cannot fire until US-135 root publish |
| US-145 | W41 `ed7e44e` 113 person/place entity pages in prerender | Only persons/places shipped. Teachings, doctrines, quotes, parallels, and reading-plan entities have no clean-URL pages; acceptance names all seven kinds |
| US-148 | W40/W41 sitemap==manifest set-identity gate for the generated prerender sitemap (400 = 260 chapters + 113 entities + books) | Root `sitemap.xml` still contains exactly 1 entry; generated sitemap inherits the US-145 entity gap, so "exactly one entry per indexable URL (260 chapters plus entities)" is not yet true at the published root |
| US-152 | W42 `a549aaf` per-book files on demand + 29-script core, budget gate counts book files | Acceptance also requires Lighthouse (LCP/CLS/INP) and throttled gates to gate regressions: only proxy metrics exist (US-158 tail), and below-fold-art fetch on cold Overview is unverified (inline SVG art ships in core `illustrations.js`) |
| US-153 | W41/W42 lazy chunked index built on first search, cancel + progress, invalidates on book load (`assets/views-search.js:131-134`) | No separately shipped lazy search-index file exists; the index is built in memory from the full text on first search. "Builds results from the index without loading all book texts" is not literally met |
| US-154 | W41 `ed7e44e` VIEW_SCRIPTS loader; W42 `a549aaf` activation, 67 view scripts lazy | Idle loader still downloads the full LAZY_SCRIPTS list (which includes view scripts such as `views-memorize.js`) on idle/timeout regardless of the open tab (`assets/app.js:393` `wireLazyScripts`/`loadLazyScripts`), so "no views-memorize.js until that view opens" fails after idle |
| US-158 | W40 `68b38fe` Lighthouse-proxy tool (`tools/lighthouse-run.mjs:1-13`) | Tool states outputs are "field-proxy metrics, not Lighthouse scores"; real Lighthouse CLI probed absent/absent-binary, no documented Lighthouse run with LCP ≤2.5 s / CLS ≤0.1 / INP ≤200 ms on both pages |
| US-169 | W40 `68b38fe` portable ZIP data pack + cache-only airplane check in Diagnostics (`assets/diagnostics.js:458-467`) | Sub-clauses with no evidence at HEAD: timezone-proof ±12-day handling, search naming not-downloaded books with fetch action, per-book storage/remove UI, "Ready offline" indicator matching SW cache, printed key-passage links |
| US-192 | W41 `ed7e44e` file:// leg, narrowed expected-fail regex | FILE_VIEWS covers 6 of 18 views (read/overview/memorize/search/plans/missing, `tools/e2e-smoke.mjs:23`); acceptance requires visits to all views over file:// |
| US-193 | W41 `ed7e44e` phone baselines added (7 total) | Baselines cover overview/read-john3 at two widths + memorize/search/plans mobile only (`tools/baselines/manifest.json`, `tools/e2e-smoke.mjs:5,21-22`); not each view at two widths. Comparison is exact-SHA "BRITTLE: no pngjs resolvable", no pixel-diff threshold/CI gate (`tools/e2e-smoke.mjs:351,402`) |
| US-194 | W42 `a549aaf` honest Firefox SKIP with cached-binary probe evidence | No Firefox binary on this machine; matrix has never passed on all three engines from a clean checkout via file:// (`tools/e2e-smoke.mjs:5,423`). SKIP is not a pass |
| US-202 | W42 `a549aaf` axe live over all 18 views; region moderates fixed | 75 pre-existing serious/critical axe findings surfaced for Wave 43 (characters label-mismatch ×62, read required-children, quotes contrast, missing prohibited-attr). "Automated axe checks pass on all views" is not met; manual checklist doc exists |
| US-208 | W36 `6618f5d` favourites wired (`assets/views-read.js:113`); all seven states now call `emptyStateHtml` | Acceptance tail "verified in the browser suite" has no per-state browser check: verify.mjs/e2e assert no empty-state renders. Wiring done, suite verification remains |
| US-240 | Pre-existing (Waves ≤34): roles + good-first-tasks + trial→trusted steps documented | `CONTRIBUTING.md:95-100` states no mentor is named and none can be in the doc; acceptance requires a named mentor per newcomer and a recorded trial→trusted advancement. Human-process instance, cannot be fabricated in code |
| US-243 | Pre-existing: code of conduct + reporting route published | `docs/code-of-conduct.md:143-145` walkthrough verification is an unwritten placeholder ("date and outcome … once done"); no recorded test report walked through the documented path |
| US-245 | Pre-existing: per-book BibTeX/CSL emit, no fabricated fields | No recorded sample import into a reference manager (Zotero etc.) at HEAD; acceptance requires the import to create correct records, unrecorded in Waves 35–42 |
| US-249 | W38 `e1d3899` NOTICE completeness map (162/162 tracked files) + ls-files gate (`tools/verify.mjs:445-448` `checkNoticeMap`) | `LICENSE` still "grants nothing — licence selection pending maintainer decision" (`LICENSE:3-10`). Files/map/gate done; the chosen licence itself is the open maintainer decision named in the story |

B list, explicit (25):
US-022, US-041, US-103, US-109, US-117, US-127, US-128, US-135, US-137,
US-145, US-148, US-152, US-153, US-154, US-158, US-169, US-192, US-193,
US-194, US-202, US-208, US-240, US-243, US-245, US-249.

## Bucket C — DESIGN-BLOCKED (25, unchanged)

No Wave 35–42 commit meets any C acceptance (backend, native build,
human recordings/AT sessions, legal/fiscal/person decisions, external
archives/partners). List carried from Wave 34 with its EPIC.md evidence:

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

## Bucket D — TOOLING-BLOCKED (11, unchanged)

US-178, US-179, US-180, US-181, US-182, US-183, US-184, US-186, US-187,
US-188, US-191 = **11**. No Luna/manifest/prompt-queue tooling exists in
`tools/` at HEAD (Waves 23–42 added prerender/static-api/a11y/perf/e2e/lazy
tools, no Luna route). Probes: failed at Wave 22 (Codex start failure +
OpenCode usage limit), again Wave 35 (`96eed1a`: "Luna image probe failed
again (same Codex start failure; D stands)"), third failure per issue #1
Wave-39 comment. US-184/186/187/188 note hand-SVG continuations are
code-feasible in principle (US-185/189/190 prove the hand route) but the
named ≤KB asset sets still do not ship, so D membership stands as at Wave 34.

## Counts check

- A: 170 (Wave 34) + 22 (W35–42 above) = **192**
- B: 47 − 22 = **25** (list above)
- C: **25** (unchanged)
- D: **11** (unchanged)
- Total: 192 + 25 + 25 + 11 = **253** ✓ Every story appears exactly once:
  A ranges ⊕ B list ⊕ C list ⊕ D list, with no overlaps (gaps in the A
  ranges are precisely the B/C/D stories).

## Suggested next order (B remainder only)

1. Evidence-backed quick tails: US-202 (fix the 75 axe findings),
   US-208 (per-state browser-suite checks), US-022 (reconcile the
   `i18n.js` header claim, then finish or correct it).
2. Root-publish cluster (one deploy decision unlocks four): US-135 merge
   at root → US-148 root sitemap → US-137 app-root redirect → US-127 clean
   copy links; plus US-145 remaining entity kinds feeding US-148.
3. Loading honesty: US-154 idle-loader exclusion for view scripts,
   US-153 shipped index file, US-152 below-fold/Lighthouse clauses,
   US-158 a real Lighthouse run (CLI absent today).
4. Recorded-instance items that code cannot fabricate: US-240 mentor
   pairing, US-243 walkthrough, US-245 sample import, US-194 Firefox pass
   (needs the Playwright Firefox binary), US-192/193 test completeness.
5. Maintainer data/decision: US-117 hymn URLs, US-249 licence choice,
   US-041 licensed photo/facsimile sourcing, US-128 recorded PNG run,
   US-103 OT/psalm outbound links (licence decision), US-109 voice answer
   + unconditional PIN exit, US-169 pack sub-clauses.

