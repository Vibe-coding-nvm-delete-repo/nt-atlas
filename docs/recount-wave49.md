# NT Atlas — Wave-49 recount audit (strict, read-only)

Date: Wave-49 audit pass at HEAD `975f800` (Wave 48).
Sources: [EPIC.md](../EPIC.md) (253 stories, US-001…US-253),
[docs/recount-wave46.md](recount-wave46.md) (Wave-46 strict recount:
A=201 / B=27 / C=25 / D=0 at HEAD `bc42540`, plus its QA addendum),
git log Waves 47–48 (`2d9c3d9` W47, `975f800` W48), and the shipped
files cited per story below. No other file was changed by this audit.

Method (same strict rule as Waves 34/43/46): a story moves B→A or D→A
only when the full EPIC acceptance text is met in code at HEAD, with a
commit/file citation. A wave landing only a slice keeps the story in
B with the exact remainder named. Where a commit message claims
completion but a shipped file states a remainder, the shipped file
wins. No A story was downgraded; no C membership changed.

## Headline counts (253 total)

| Bucket | Meaning | Wave-46 | Wave-49 |
|---|---|---:|---:|
| A | DONE (landed + verified in code) | 201 | **202** |
| B | FEASIBLE-REMAINDER (exact list below) | 27 | **26** |
| C | DESIGN-BLOCKED | 25 | **25** |
| D | TOOLING-BLOCKED (Luna) | 0 | **0** |

202 + 26 + 25 + 0 = 253. Every US-001…US-253 appears exactly once
below. One story moved to A in Waves 47–48 (US-181, B→A). No D
stories remain to move. No C acceptance was met by any Wave 47–48
commit (backend, native build, human recordings/AT sessions,
legal/fiscal/person decisions, external archives/partners — none
touched), so C stands unchanged.

Carried QA-addendum lessons from Wave-46 (folded into the verdicts
below, not repeated as a separate correction layer this wave):
US-145 is judged under its shipped-set statement (see Bucket A);
US-182 carries its reviewer caveat as a headline, not a trailing
clause (see Bucket A); US-128's PNG clause is met by the recorded
run, so its only remainder is verse-export (see Bucket B).

Candidates judged and **not** moved, honestly: US-158 (CLS now
passes real Lighthouse on both pages, but LCP still fails at
~7.5 s simulated slow-phone and the INP lab audit is absent — see
B), US-152 (the same Lighthouse clause is part of its acceptance —
see B), US-179 (the automatic check now exists but checks palette
distance, records honest FAILs, and still has no baked-in-text
rejection — see B), US-180 (the contact sheet exists, but 0 of 30
assets carry an approve flag and all 30 files already sit in
`assets/` — see B), US-191 (a 30-motif legend exists, but its
thumbnails are the full files and two exceed 8 KB, and it covers
only the Luna set — see B), US-184 (covers wired for a subset of
books only — see B), and US-022 (Overview bodies are done, the
remaining view bodies still ship English per the serialised file
header — see B).

## Waves 47–48 evidence index (commit → stories touched)

- `2d9c3d9` W47: CLS passes real Lighthouse on both pages (main
  `100svh` reserve + `scrollbar-gutter` in `assets/style.css`;
  parallel view-script loading, chunked idle pump, batched
  tab-scroll reflow in `assets/app.js`); LCP still fails honestly
  (~7.5 s simulated slow-phone, render-delay dominated; INP lab
  audit absent). Verify gates hardened: shipped search-index
  freshness hard-fail + Luna budget/hash/manifest hard-fail gate
  (US-181 remainder closed). Luna generator approve-before-write
  guard + prompt caps validation. US-022: Overview fully wired
  EN/ES (960 keys, repacked; ceiling raised deliberately to
  160 KB). Luna batch-3 wired (Gethsemane MAT26/LUK22, John 1 dawn
  head, John medallion helper, parallels spot).
- `975f800` W48: LCP priority for chapter-head Luna images
  (eager+fetchpriority, scoped); diagnostics moved off the boot
  path to lazy-on-Missing-open (28 upfront scripts, cold-boot race
  fixed via `VIEW_SCRIPTS.missing`); book covers wired lazy +
  decorative (Acts cover dropped illegible, text fallback);
  US-191 motif legend at 30 motifs with compact grid CSS + short
  labels; US-180 human-review contact sheet (30 cards, 44px
  targets); US-179 automatic palette style-check in the gen tool
  (honest FAILs recorded, never silent-pass); ES streak singular
  at all sites.

## Bucket A — DONE (202 stories)

Wave-46 done set (201), unchanged — including its QA-addendum
readings, restated here so this file stands alone:

- **US-145 (shipped-set statement, stays A).** "Each entity"
  (EPIC.md:217) is judged as every entity entry that meets the
  ≥2-mention threshold for person/place, and every shipped entry
  for the other five kinds, exactly as the shipped pages print it:
  person/place entries with <2 shipped mentions get no page
  (`tools/prerender.mjs:13`; gate at `:237`), the threshold is
  printed on every person/place page (`tools/prerender.mjs:268`),
  and 89 of 202 person/place slugs are excluded while 291 entity
  pages ship (`tools/og-run-report.json` `counts.byKind`). Under a
  literal every-entry reading those 89 would be the remainder;
  this statement exists so no reader has to guess which reading
  was judged.
- **US-182 (reviewer caveat headline, stays A).** Registry ships
  at `assets/img-luna/manifest.json:2-9` with one complete row
  per file (now 30 rows / 30 `.webp` files). Headline caveat,
  promoted from a trailing clause in Wave-46 and still true at
  HEAD: **reviewer = `pending-human-review` status, no named
  reviewer** — every row records `review: "pending-human-review"`
  and `approved: false`, none names a human. The provenance
  fields themselves are present and complete per file, which is
  the EPIC.md:268 acceptance, so US-182 stays A.

Wave-49 addition (1: B→A):

| US | Wave/commit | Evidence (full acceptance judged clause by clause) |
|---|---|---|
| US-181 | W47 `2d9c3d9` | Hard-fail budget gate now in verify: `checkLunaGate` (`tools/verify.mjs:127`, called in the final pass at `:474`) fails the run on any manifest row whose on-disk bytes exceed its per-asset `budgetKB` (the EPIC per-type ceilings as recorded per asset — covers 12 KB, spots 15 KB, medallions 8 KB, scenes 20 KB, hero 40 KB in `assets/img-luna/manifest.json` rows), on any row over the 60 KB per-file hard cap, on any bytes/sha256 mismatch vs disk, on a missing file or orphan `.webp`, and on totalBytes mismatch (`lunaBadChecks` at `tools/verify.mjs:126` routes every failure to `fail()` → non-zero exit). Per-file bytes against budget are listed per row in `assets/img-luna/manifest.json` and printed per asset by the generator (`tools/gen-luna-assets.mjs` processAsset log). This was the sole Wave-46 remainder for US-181 ("A hard-fail gate remains"); it is closed, and the gate passes at HEAD (all 30 rows within `budgetKB`, largest file 19,048 B ≤ 60 KB cap) |

Done set, stated explicitly (202):
US-001–021, US-023–040, US-042–082, US-084–089, US-090–102, US-104–108,
US-110–112, US-113–116, US-118–123, US-124–126, US-129–133, US-136,
US-138–147, US-149–151, US-153–154, US-155–157, US-159–169, US-170–174,
US-176–177, US-181–182, US-185, US-189–190, US-192–193, US-195–196, US-197–202,
US-204–209, US-219–221, US-223–230, US-231–232, US-234, US-237, US-239,
US-241, US-246, US-253.

## Bucket B — FEASIBLE-REMAINDER (26 stories, exact list with remainders)

All 26 carried from Wave-46 B (US-181 removed to A; remainders
updated for Waves 47–48 where a wave landed a slice):

| US | What landed by HEAD | Exact remainder (why still B) |
|---|---|---|
| US-022 | W47 `2d9c3d9`: Overview bodies fully wired EN/ES (960 keys; header now lists Overview as covered, `assets/i18n.js:3-4`) | Shipped header still states the limit (`assets/i18n.js:5-12`): bodies of Search/Plans/Characters/Places/Map/Parallels/Teachings/Doctrines/Quotes/Notes "and similar views-*.js remain English", and within Overview dataset-supplied text, `GROUP_HOOKS`, TIMELINE labels, care text, the `listCard` book-name list, "Matthew 1" ref fallbacks and `ILLO_ALT` strings (other than the hero aria-label) stay English. "Switching locale translates all chrome" is not met for those bodies per the file's own header. RTL no-clipping remains unevidenced in any browser check |
| US-041 | Luna concepts wired (Bethesda place/head, Mark 16 variant figure), labelled "Concept illustration", `approved:false` retained | Literal acceptance unmet: no real licensed Pool of Bethesda photograph or Mark 16 manuscript facsimile with photographer/archive credit and licence (`assets/illustrations.js:218-222`: "US-041 ship acceptance still needs a licensed real photograph … and a real manuscript facsimile") |
| US-103 | W39 cross-chapter lectionary ranges; W46 OT/psalm chips open covered NT targets (unchanged W47–48) | OT/psalm readings still reference strings only — "(see your Bible)", no outbound text links (`assets/lectionary.js:21,227`); single-year cycle, not the full three-year RCL (`assets/lectionary.js:2,246`) |
| US-109 | W45 device voice landed (unchanged W47–48) | PIN-only exit still conditional on a guardian PIN being set (Wave-46 remainder, `assets/views-read.js:1` header family; PIN-gated paths at `:40`). Acceptance requires a parent-only PIN/long-press exit; with no PIN set a child can exit plainly. Make exit unconditional (long-press always, PIN when set) |
| US-117 | Outbound-link slot mechanism + guarded renderer (pre-existing) | `assets/hymn-urls.json` is `{}` at HEAD — no real text/recording URLs ship, so nativity passages list hymns with no working outbound links (`assets/hymns.js:10,21,125`). Maintainer must supply URLs |
| US-127 | Clean share URL in prerender context (unchanged) | App-root copies still emit hash URLs because prerender is not merged at the site root. Clean-URL copy everywhere waits on US-135 root publish |
| US-128 | Recorded browser PNG run (`tools/og-run-report.json`, generatedAt 2026-12-27, build v53, real `chrome-headless-shell`): 578 PNGs, `svgFallback: 0`, largest 70,961 B — the ≤200 KB PNG clause is met (Wave-46 addendum reading, carried) | Only remainder is the second acceptance clause (EPIC.md:197): the in-browser verse-card image export (≤150 KB at 1080px in both themes with BSB credit) does not exist at HEAD (no verse-card export path in `assets/verse-actions.js` / `assets/views-read.js`). US-128 stays B on that clause alone |
| US-135 | Merge tool exists (`tools/merge-prerender.mjs`, dry-run default); generated output complete (578 pages) | Actual root publish is a maintainer deploy step (`--force-root` never taken); root `sitemap.xml` at HEAD still lists exactly 1 URL. JS-disabled `/matthew/1/` at the published root therefore still does not exist |
| US-137 | replaceState redirect gated to prerender context (`assets/app.js:459,478`, unchanged logic) | From the app root, legacy `#MAT.1.14` hashes deliberately stay hashes. Acceptance's `/#MAT.1.14` → clean URL redirect cannot fire until US-135 root publish |
| US-148 | Generated-sitemap gate complete: sitemap loc set == manifest page set (`tools/verify.mjs:474` `checkUs146148` family) | Root `sitemap.xml` still contains exactly 1 entry. "Exactly one entry per indexable URL, all returning 200" is false at the published root until US-135 publishes the generated sitemap |
| US-152 | Per-book files on demand, 28 upfront scripts (diagnostics moved lazy-on-Missing-open, `assets/app.js:417`, W48 `975f800`), budget gate counts book files + lazy search index; CLS reserve landed (`assets/style.css:65,109`) | Acceptance also requires Lighthouse (LCP ≤2.5 s, CLS ≤0.1, INP ≤200 ms) and a throttled timing check to gate regressions (EPIC.md:227): CLS passes, but LCP still fails (~7.5 s, W47 commit) and no INP lab audit exists, so the Lighthouse gate clause fails as missing/failed, never proxy-substituted. Below-fold-art fetch on cold Overview also remains unverified |
| US-158 | Real Lighthouse now runnable (`tools/lighthouse-run.mjs:1-8`); W47 `2d9c3d9`: CLS passes on both pages (reserve in `assets/style.css:65,109`); W48: chapter-head Luna images get eager+fetchpriority (`assets/illustrations.js:302-303`) | LCP still fails honestly at ~7.5 s simulated slow-phone (render-delay dominated, W47 commit text) against LCP ≤2.5 s (EPIC.md:233), and the INP lab audit is absent so the INP ≤200 ms clause fails as missing. CLS ≤0.1 is the only one of the three clauses met |
| US-178 | Pipeline + prompt manifest + approve-before-write guard and prompt caps (W47, `tools/gen-luna-assets.mjs:29,338,480`); 30 assets generated | Acceptance clause "zero files written to `assets/` until approved" (EPIC.md:264) still violated as shipped: 30 WebPs sit in `assets/img-luna/` with `approved:false` on every row (`assets/img-luna/manifest.json:6`). The new guard refuses to *overwrite approved* assets — the opposite direction — it does not stage unapproved output outside `assets/`. Stage outside `assets/` (or approve first) to meet the text |
| US-179 | Locked style template (`tools/luna-prompts.json`, `tools/gen-luna-assets.mjs:6-9`); W48 `975f800`: automatic `--check-style` palette check — dominant-colour histogram + off-palette pixel share vs tolerance 64 / max 2% (`tools/gen-luna-assets.mjs:26,30,52-55,396,402-408`), exit 1 on FAIL | Two clauses unmet (EPIC.md:265): (1) "an automatic check rejects assets containing baked-in text" — there is still no OCR/text check; the tool header states it outright: "There is no OCR dependency, so baked-in text is rejected at human review (US-180)" (`tools/gen-luna-assets.mjs:9-11`). The new check measures palette distance only. (2) "sampled colours stay within the token palette" — the recorded W48 run FAILs honestly on loaves/bethesda/samaritan/gethsemane et al. (off-palette >2%, W48 commit text; `tools/gen-luna-assets.mjs:408` prints FAIL slugs). Those assets must be regenerated/corrected to pass, and a baked-in-text check added |
| US-180 | W48 `975f800`: human-review contact sheet shipped — generator `--contact-sheet` (`tools/gen-luna-assets.mjs:25,352,354,368-369`), sheet at `docs/luna-contact-sheet.html` with 30 cards, per-asset Approve/Reject/Regenerate checkboxes (44px targets) and a review-notes textarea prompting for theological accuracy (`tools/gen-luna-assets.mjs:352`) | Acceptance sentence still unmet (EPIC.md:266): "an asset only moves to `assets/` after an explicit approve flag is recorded in the provenance manifest." At HEAD 0 of 30 manifest rows carry `approved:true` (all `approved:false` / `pending-human-review`, `assets/img-luna/manifest.json` rows), yet all 30 files already sit in `assets/img-luna/` and several are wired live as concepts. The sheet is explicitly paper-only — "it writes nothing back"; a human must manually flip `approved` in the manifest after review (`tools/gen-luna-assets.mjs:368`). Remainder: run the review, record approve flags (or move unapproved files out of `assets/`), so the flag precedes the move |
| US-183 | Regeneration possible via gen tool CLI; approve-before-write guard protects approved assets (W47) | No one-click whole-set regeneration/replacement surface, no SW-version-bump-through-reload-prompt wiring for an art swap, and no previous-set rollback at HEAD — acceptance's swap-and-rollback behaviour for returning offline users (EPIC.md:269) is absent |
| US-184 | W48 `975f800`: cover WebPs wired lazy+decorative on overview book cards (`assets/views-overview.js:266-274` `OV_BOOK_COVERS`/`bookCoverHtml`, `loading="lazy"`, text fallback on error at `:404`); all cover files ≤12 KB (largest 6,212 B) | Acceptance: all 27 cards render a ≤12 KB lazy thumbnail (EPIC.md:270). The shipped `OV_BOOK_COVERS` map contains **15 entries** (MAT, MRK, LUK, REV, ROM, 1CO, 2CO, GAL, EPH, PHP, COL, 1TH, 2TH, 1TI, 2TI at `assets/views-overview.js:267-270`) — the W48 commit text claims 16 books, but the file wins under the strict rule. Remainder: **12 books** have no wired Luna cover thumbnail: JHN, ACT (cover file exists, dropped illegible in W48, text fallback), TIT, PHM, HEB, JAS, 1PE, 2PE, 1JN, 2JN, 3JN, JUD |
| US-186 | Named set now complete on disk and wired in Read: Sermon (MAT5), Samaritan (LUK10), loaves (JHN6), Gethsemane (MAT26+LUK22, W47; `assets/illustrations.js:247-249,322`), each ≤20 KB (largest loaves 19,048 B) | Acceptance: "each scene is one ≤20 KB WebP reused from a named asset id across Read, Teachings and Plans" (EPIC.md:272). Reuse across all three surfaces is not in place: only the Samaritan scene has a Teachings caller (`parableArt`, `assets/illustrations.js:448-451`); no scene is reused in Plans, and the rest are Read-only chapter heads. Complete named-id reuse across Read/Teachings/Plans |
| US-187 | 3 medallions ≤8 KB exist: Peter net (7,742 B), Paul road (5,480 B), John eagle (4,070 B); helpers at `assets/illustrations.js:452-457` | Acceptance: "the top characters show a medallion with text fallback" (EPIC.md:273). None shows anywhere: `characterArt` has no live caller in `views-characters.js` (Peter/Paul `assets/illustrations.js:225-234`, John `:252-254`), and other top characters have no medallion. Wire the Characters slot and extend the set |
| US-188 | 2 of 6 section spots exist ≤15 KB: Teachings seedling-book (3,144 B), Parallels two-columns (3,064 B); Parallels spot now called guarded from `assets/views-parallels.js:145` (W47) | Acceptance: each section header (parallels, characters, teachings, doctrines, quotes, plans) shows a unique ≤15 KB spot (EPIC.md:274). Four spots do not exist (characters, doctrines, quotes, plans), and the Teachings spot is helper-only with no caller (`assets/illustrations.js:238-240,459-462`) — only 1 of 6 headers renders its spot |
| US-191 | W48 `975f800`: motif legend shipped — `motifLegendHtml` (`assets/views-symbols.js:38-51`) lists all 30 `LUNA_IMAGES` entries (`assets/illustrations.js:269-299`) with a one-line meaning (first alt clause, `:44`) and short label (`:27-36`), thumb at 56px in a compact grid (`assets/style.css:117-123`) | Acceptance: "legend lists **every shipped motif** with a one-line meaning and its thumbnail **≤8 KB**" (EPIC.md:277). Two gaps: (1) thumbnails are the full files (`assets/views-symbols.js:47` `src='assets/img-luna/' + img.file`) — CSS scales display only, so `scene-loaves-and-fishes` (19,048 B) and `app-icon-hero-book-dove` (8,710 B) exceed 8 KB as shipped. (2) The legend covers only the 30 Luna entries; the shipped SVG motif system (book-head/chapter motifs in `assets/illustrations.js`, incl. dove/lampstand/scroll SVG forms) is not listed. Emit ≤8 KB thumbnail derivatives and extend the legend to every shipped motif |
| US-194 | Honest Firefox SKIP with cached-binary probe evidence (`tools/e2e-smoke.mjs:5`, unchanged) | No Firefox binary on this machine; matrix has never passed on all three engines from a clean checkout via `file://`. SKIP is not a pass |
| US-240 | Roles + good-first-tasks + trial→trusted steps documented (pre-existing) | `CONTRIBUTING.md:95-100` states no mentor is named and none can be in the doc; acceptance requires a named mentor per newcomer and a recorded trial→trusted advancement. Human-process instance, cannot be fabricated in code |
| US-243 | Code of conduct + reporting route published (pre-existing) | `docs/code-of-conduct.md:143-145` walkthrough verification is an unwritten placeholder ("date and outcome … once done"); no recorded test report walked through the documented path |
| US-245 | Per-book BibTeX/CSL emit, no fabricated fields (pre-existing) | No recorded sample import into a reference manager (Zotero etc.) at HEAD; acceptance requires the import to create correct records, unrecorded in Waves 47–48 |
| US-249 | NOTICE completeness map + ls-files gate (pre-existing) | `LICENSE` still "grants nothing — licence selection pending maintainer decision" (`LICENSE:3-10`, Wave-46 reading carried). Files/map/gate done; the chosen licence itself is the open maintainer decision named in the story |

B list, explicit (26):
US-022, US-041, US-103, US-109, US-117, US-127, US-128, US-135, US-137,
US-148, US-152, US-158, US-178, US-179, US-180, US-183, US-184, US-186,
US-187, US-188, US-191, US-194, US-240, US-243, US-245, US-249.

## Bucket C — DESIGN-BLOCKED (25, unchanged)

No Wave 47–48 commit meets any C acceptance (backend, native build,
human recordings/AT sessions, legal/fiscal/person decisions, external
archives/partners). List carried from Wave 43/46 with its EPIC.md
evidence:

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
now exists and is proven end-to-end (generation tool, prompt
manifest, provenance registry, hard-fail budget gate, contact
sheet, style check — Waves 44–48). Blocked-by-tooling is therefore
no longer true of any story, as at Wave-46. Disposition stands:
US-182 and now US-181 meet their acceptance → **A**. Every other
former-D story's remainder is ordinary feasible work → **B** (see
Bucket B table).

## Counts check

- A: 201 (Wave-46) + 1 (B→A, US-181) = **202**
- B: 27 − 1 (to A) = **26** (list above)
- C: **25** (unchanged)
- D: **0**
- Total: 202 + 26 + 25 + 0 = **253** ✓ Every story appears exactly once:
  A ranges ⊕ B list ⊕ C list, with no overlaps (gaps in the A ranges
  are precisely the B/C stories; verified by set arithmetic over the
  printed lists: 253 distinct, none missing, none duplicated).

## Suggested next order (B remainder only)

1. Perf/data clause (US-158/US-152): fix the LCP render-delay tail
   (~7.5 s → ≤2.5 s simulated slow-phone on both pages) and obtain a
   real INP lab audit; only then do the Lighthouse clauses of both
   stories pass. CLS is done — do not regress it.
2. Root-publish cluster (one deploy decision unlocks four): US-135
   merge at root → US-148 root sitemap → US-137 app-root redirect →
   US-127 clean copy links.
3. Luna completion (pipeline + gates proven, tails are production
   volume and one human pass): run the US-180 contact-sheet review
   and record approve flags before any further `assets/` moves
   (also closes the US-178 staging clause); regenerate the
   US-179 `--check-style` FAIL assets to palette and add the
   automatic baked-in-text rejection; wire the remaining assets
   (US-184: 12 books — JHN, ACT, TIT, PHM, HEB, JAS, 1PE, 2PE, 1JN,
   2JN, 3JN, JUD; US-187 Characters slot + remaining top characters;
   US-188: four spots + Teachings caller; US-186 named-id reuse in
   Teachings/Plans); emit ≤8 KB legend thumbnails and extend
   US-191 to every shipped (incl. SVG) motif; US-183 swap/rollback.
4. Small honest tails: US-022 remaining view-body strings (or header
   correction with evidence), US-109 unconditional exit, US-128
   in-browser verse-card export (≤150 KB at 1080px, both themes).
5. Maintainer data/decision: US-117 hymn URLs, US-249 licence choice,
   US-041 licensed photo/facsimile sourcing, US-103 OT/psalm outbound
   links (licence decision).
6. Recorded-instance items code cannot fabricate: US-240 mentor
   pairing, US-243 walkthrough, US-245 sample import, US-194 Firefox
   pass (needs the Playwright Firefox binary).
