# Phase 16: review coverage (round 1, 16-REVIEWS.md at 007cfe67)

Where each actionable finding of the plan review went. "Addressed" names the plan and task that carry it; each plan's own "Review Dispositions Ledger" says how. Not addressed means deferred, accepted or rejected, with the reason in that plan's ledger. Mark's decisions of 2026-12-13 (16-CONTEXT.md D-11 to D-14) answer four of the HIGH findings.

Counts: 79 clusters. Addressed 69. Not addressed 10, all LOW: rejected 1 (K04), accepted 3 (K09, K23, K78), deferred 6 (K11, K25, K43, K54, K59, K73). No HIGH or MEDIUM finding is deferred or rejected.

## The clusters

| Id | Finding (short) | Severity | Disposition | Where |
|----|-----------------|----------|-------------|-------|
| K01 | product-requirements files still say storage is open | MEDIUM | addressed | 16-01 Task 3 |
| K02 | PROJECT.md line 88 still calls storage open | LOW | addressed | 16-01 Task 3 |
| K03 | Register reads Settled before Mark approves | LOW | addressed | 16-01 Tasks 1 and 3 |
| K04 | File-number option not carried through later plans | LOW | rejected (moot: the option is gone with K05) | 16-01 ledger |
| K05 | Table-per-kind option; Claude's choices sent to Mark | MEDIUM | addressed | 16-01 Tasks 1 and 2 |
| K06 | Main-checkout install not the lockfile-proven one | MEDIUM | addressed | 16-02 Task 3 |
| K07 | No-install-script claim reads two packages only | LOW | addressed | 16-02 Task 2 |
| K08 | Export-identical upgrade test fails on exportedAt | LOW | addressed | 16-03 Task 3 |
| K09 | Upgrade 10 to 11 is one-way | LOW | accepted | 16-03 ledger |
| K10 | Prohibition names the wrong idb importer | LOW | addressed | 16-03 prohibitions |
| K11 | seedIfEmpty race across tabs | LOW | deferred (pre-existing, unchanged here) | 16-03 ledger |
| K12 | Raw button in BarList fails the tabindex scan | HIGH | addressed | 16-04 Task 1 |
| K13 | Board runner is WebKit only | MEDIUM | addressed | 16-04 Task 1 (--engine); 16-16; 16-19 |
| K14 | Escape on the Tools list reaches the pen listener | MEDIUM | addressed | 16-04 Task 2 |
| K15 | Search-is-current still breaks ComponentsPage.test | MEDIUM | addressed | 16-04 Task 1 |
| K16 | Live Bar list Search row has no target | LOW | addressed | 16-04 Task 1 |
| K17 | MIGRATE PASS on a declined prompt | MEDIUM | addressed | 16-05 Task 1 |
| K18 | Failed migration does not roll back earlier ones | LOW | addressed | 16-05 must_haves; 16-13 Task 3 |
| K19 | Bundled jose outside the staged digest | MEDIUM | addressed | 16-05 Task 1 (PACKAGES gate) |
| K20 | Fake deploy harness does not fit the new gates | LOW | addressed | 16-05 Task 1 |
| K21 | Config gate freezes every deploy, no hotfix path | MEDIUM | addressed | 16-05 output (hotfix path); 16-06 |
| K22 | cf.mjs admits any SELECT or PRAGMA | LOW | addressed | 16-05 Task 3 |
| K23 | deploy-bundle test spawns real wrangler | LOW | accepted (the real dry run is the test) | 16-05 ledger |
| K24 | Task 1 uses env.DB before the binding exists | MEDIUM | addressed | 16-06 Tasks 1 and 2 |
| K25 | Shape pin blind to an unversioned shape change | LOW | deferred | 16-06 ledger |
| K26 | Shape pin message wrong for the file number | LOW | addressed | 16-06 Task 3 |
| K27 | records_by_seq index not unique | LOW | addressed | 16-06 Task 2 |
| K28 | Header '0': 400 by the rule, 426 by the test | MEDIUM | addressed | 16-07 Task 3 |
| K29 | Header ' 1' is trimmed by the runtime | LOW | addressed | 16-07 Task 3 |
| K30 | Route test pins 404 for /api | LOW | addressed | 16-07 Task 1 |
| K31 | 'No makers row' cannot show no query ran | LOW | addressed | 16-07 Task 3 |
| K32 | D1 failure has no JSON no-store answer | LOW | addressed | 16-07 Task 1 |
| K33 | seq 0 / total 0 test red once 16-08 seeds | MEDIUM | addressed | 16-08 Task 1 |
| K34 | Every verify failure is one silent 403 | MEDIUM | addressed | 16-07 Tasks 1 and 2 (reason word); 16-09; 16-15 |
| K35 | Maker INSERT on every request | MEDIUM | addressed | 16-07 Task 1; 16-08 |
| K36 | Seed drops addedIn; next seq unstated | MEDIUM | addressed | 16-08 Tasks 1 and 2 |
| K37 | "Above 45 records needs chunking" | LOW | addressed | 16-08 flagged assumptions |
| K38 | validateStoreFile checks shape only before the replace | HIGH | addressed | 16-09 Tasks 1 and 2 (wholeCopyProblems) |
| K39 | Paging loop trusts next | MEDIUM | addressed | 16-09 Tasks 1 and 2 |
| K40 | Page-2 failure test has no second page | LOW | addressed | 16-09 Task 2 (limit 10); 16-17 |
| K41 | Network gate blind to calls through fetchFn | MEDIUM | addressed | 16-09 Tasks 1 and 3; 16-11 |
| K42 | Stalled request has no timeout | LOW | addressed | 16-09 Task 1 |
| K43 | 10 s service-worker wait where workers are blocked | LOW | deferred (an early exit races the offline sentence) | 16-09 ledger |
| K44 | Panel's policy link leads back to the panel | HIGH | addressed (D-11) | 16-10 Task 1; 16-17 Task 3; 16-19 Task 2 |
| K45 | Places stays with no nav, Tab throws | HIGH | addressed (D-14) | 16-10 Task 1; 16-19 |
| K46 | Dev config assets path wrong under worker-dev | LOW | addressed | 16-18 Task 1 |
| K47 | No local dev or preview serving past the panel | HIGH | addressed (build switch) | 16-10 Task 1; 16-20 Task 1 (was 16-10 Task 3); 16-13 Task 3; 16-18 |
| K48 | Shell's kept-edit name stale after the replace | LOW | addressed | 16-10 Task 1 (Start loads afresh) |
| K49 | components-ring.test.js breaks the suite | HIGH | addressed | 16-10 Task 1 (default build has no panel) |
| K50 | useFirstCopy default with no provider unstated | LOW | addressed | 16-10 Task 1 |
| K51 | Waiting count never refreshes on a Save | HIGH | addressed | 16-03 Task 2; 16-11 Tasks 1 and 2 |
| K52 | DeviceStateProvider mount point not said | LOW | addressed | 16-11 Task 1 |
| K53 | Update through take() skips the shared busy and notice | MEDIUM | addressed | 16-10 Task 2 (ShellUpdateContext); 16-11; 16-17 Task 2 |
| K54 | Behind state not remembered offline | LOW | deferred to Phase 17 | 16-11 ledger |
| K55 | Status item shows below 724 | MEDIUM | addressed | 16-11 Tasks 1 and 2 |
| K56 | One polite region, no precedence | HIGH | addressed | 16-10 Task 2; 16-11; 16-17 (no Shell.jsx edit) |
| K57 | Fly-out tests pin Import and Export at 1024 | MEDIUM | addressed | 16-12 Task 1 |
| K58 | Import from Tools skips chooseImportFile's guards | MEDIUM | addressed | 16-12 Tasks 1 and 2 |
| K59 | Hidden second phrase checked by no screen reader | LOW | deferred (needs VoiceOver on the iPad) | 16-12 ledger |
| K60 | --old-profile reload keeps the old build | MEDIUM | addressed | 16-13 Task 2 |
| K61 | Nothing shows the app says so on a failed upgrade | MEDIUM | addressed | 16-13 Task 2 (--failed-upgrade) |
| K62 | Existing database named sprinkles adopted by name | LOW | addressed | 16-14 Tasks 1 and 3 |
| K63 | Export row expects a file named for today | MEDIUM | addressed | 16-14 Task 1 |
| K64 | Export gate counts devices; drafts not in the file | MEDIUM | addressed | 16-14 Task 1 |
| K65 | A phone cannot export | MEDIUM | addressed | 16-14 Task 1 (sideways, read from code) |
| K66 | Mark's export answer never written to the record | MEDIUM | addressed | 16-14 Task 3 |
| K67 | AUD tag has no cross-check | LOW | addressed | 16-14 Task 3; 16-15 check-api-inside |
| K68 | d1 create with no location or jurisdiction | MEDIUM | addressed | 16-05 Task 3; 16-14 (decide-d1-location) |
| K69 | Hosted rows skip the Update step from Phase 15 | HIGH | addressed | 16-15 Task 1 |
| K70 | A1 has no row or query | LOW | addressed | 16-08; 16-15 Task 3 |
| K71 | Median CPU figure does not answer A5 | LOW | addressed | 16-15 Task 1 |
| K72 | 16-check.sh drops the Phase 15 checks | MEDIUM | addressed | 16-15 Task 1 |
| K73 | Record checks test that text exists only | LOW | deferred | 16-15 ledger |
| K74 | check-api-inside shows a 400, not stated as the pass | MEDIUM | addressed | 16-15 Tasks 1 and 2 |
| K75 | Link name drops "This device" | MEDIUM | addressed | 16-16 Task 2; 16-11 Task 1 |
| K76 | Second-phrase span adds a flex gap | HIGH | addressed | 16-16 Task 2; 16-12 conformance |
| K77 | /components has no specimen of the second prop | LOW | addressed | 16-16 Task 2 |
| K78 | Reload between commit and Start skips Ready | LOW | accepted (nothing lost; the device opens joined) | 16-10 ledger |
| K79 | Lapsed sign-in is a dead end | HIGH | addressed (D-13) | 16-09 Task 1; 16-17 Task 2; 16-18; 16-19 |

## Partials still MEDIUM or HIGH

| Id | Disposition | Where |
|----|-------------|-------|
| X62 | addressed as far as D-11 (Keychain-only tokens, Phase 14) allows: no service token; the hand check reads the Worker's own answer and reason | 16-15 |
| A26 | addressed (D-14 bar) | 16-10 Task 1; 16-19 |
| N8 | addressed | 16-04 Task 2; 16-12 |
| C15 | addressed | 16-07 Tasks 1 and 2 |
| E25 | addressed | 16-10 Task 2; 16-11 |
| Q3 | addressed (same as K51) | 16-03; 16-11 |
| G7 | moot (the two offered answers are gone) | 16-01 |
| G16 | addressed with X62 | 16-15 |
| R24 | addressed (check-api-inside first, answered alone) | 16-15 Task 2 |
| F4 | addressed (D-12 No connection) | 16-17 Task 1; 16-13 |

## Steered Fable

| Row | Disposition | Where |
|-----|-------------|-------|
| F1 seed seq rule | addressed (K36) | 16-08 |
| F2 network gate | addressed (K41) | 16-09 |
| F3 completeness before the replace | addressed (K38) | 16-09 |
| F4 locked out, Couldn't finish offline | addressed (D-12) | 16-17 |
| F5 no dev or preview serving | addressed (K47) | 16-10 |
| F6 waiting count trigger | addressed (K51) | 16-03, 16-11 |
| F7 export counts devices | addressed (K63 to K65) | 16-14 |
| F8 inside check after the first device | addressed (R24) | 16-15 |
| F9 lapsed sign-in | addressed (D-13, K79) | 16-17 |
| F10 region in two plans of one wave | addressed (K56) | 16-10, 16-17 |
| New: index.test.js 404 to 403 | addressed (K30) | 16-07 Task 1 |
| New: maker_id scan trips on seed.generated.js | addressed | 16-08 Task 3 |
| New: maker INSERT on every request | addressed (K35) | 16-07 |
| New: zod and cjs-module-lexer, script check | addressed (K07) | 16-02 |
| New: idb importer prohibition | addressed (K10) | 16-03 |
| New: chunking assumption | addressed (K37) | 16-08 |
| New: privacy page "unchanged" by an empty diff | addressed | 16-16 Task 1 |
| New: no-provider default skips the copy silently | addressed (K50: main.jsx mounts the provider exactly with the switch; the switch-on build check finds the panel) | 16-10 |
| New: npm --prefix hang in worktrees | rejected (not reproduced; eight plans run it) | 16-02 ledger |
| New: PRAGMA can write | addressed (K22) | 16-05 |
| New: VERSION_SCHEMA_VERSION duplicate | addressed | 16-06 Task 3 |
| New: dev config paths | addressed (K46) | 16-18 |
| New: CPU median | addressed (K71) | 16-15 |
| New: real wrangler in the default suite | accepted (K23) | 16-05 ledger |
| New: file picker after the list closes | addressed | 16-12 Task 1 |

## Later reviewers

The HIGH on a lapsed sign-in is Mark's D-13: 16-09 (signedOut end), 16-17 Task 2 (Sign in again, the service worker's sign-in return rule), 16-18 (the dev entry's DEV_SIGNED_OUT) and 16-19 Task 2 (walked in WebKit and Chrome).

## Plans added

16-18 (the dev entry, the Playwright fake and joiner, split from 16-10) and 16-19 (the panel's conformance in every state, split from 16-17).

# Round 2 (16-REVIEWS.md at 944fa586)

Where each finding of the second review went. Rows are the ids Bishop scored (A for astra, Q for qwen, F for fable); the severity is Bishop's, which binds. Each plan's ledger has a "Round 2 — 944fa586" subsection saying how; the round 1 tables are unchanged.

Counts: 79 rows (57 astra, 6 qwen, 16 fable). Bishop's severities by row: 3 HIGH (A23, F5, F8), 20 MEDIUM, 53 LOW, 1 refuted (A12), and 2 scored with another row (A24 with A4, A50 with A54). Astra's summary line says 13 MEDIUM and 40 LOW; its rows say 12 and 41, and the dispositions follow the rows. Addressed 69 (A24 and A50 with their partners). Not addressed 10: rejected 1 (A12, refuted), accepted 8 (A5, A9, A13, A15, A26, A29, A36, and A4's default-build half), deferred to Mark 1 (A32, approved wording). Every one is LOW but A4, which is MEDIUM and addressed for the build that ships (plan 16-10: a switch-on build seeds no records), its default-build half deferred as pre-existing. No HIGH finding is deferred. No CHECKPOINT: Agreed Concern 8 (criterion 4's inside half) is met as written by a script run inside the login (plan 16-15), with no service token, so D-11 stands.

## The rows

| Id | Finding (short) | Severity | Disposition | Where |
|----|-----------------|----------|-------------|-------|
| A1 | Task 1 writes "settled" prose before approval | LOW | addressed | 16-01 Tasks 1 and 3 |
| A2 | A changed wording is not carried into the row's paragraph | LOW | addressed | 16-01 Task 3 |
| A3 | Main-checkout install runs scripts, checked after | LOW | addressed | 16-02 Task 3 (--ignore-scripts) |
| A4 | Seed check-then-three-puts race; K11 deferred on a wrong premise | MEDIUM | addressed for the central build; default-build half deferred (pre-existing) | 16-10 Task 1 (records false); 16-03 ledger |
| A5 | First copy keeps pen and edit drafts on the version id alone | LOW | accepted (D-04's fit test runs at reopen, as today) | 16-03 flagged assumptions and ledger |
| A6 | The older tab's flush is not guaranteed | LOW | addressed | 16-03 backstop truth |
| A7 | The board runner cannot open the Bar list | LOW | addressed | 16-04 Task 1 (live entry at four states; stills for open and current) |
| A8 | The hotfix path cannot run | MEDIUM | addressed (path removed; freeze stated; decide row if a defect cannot wait) | 16-05 output and truth |
| A9 | Dry-run bundle is not the uploaded bundle | LOW | accepted | 16-05 ledger |
| A10 | Real-bundle test pathspec lists nothing from app/ | LOW | addressed | 16-05 Task 1 (git -C at the root) |
| A11 | Plan says Mark chose the schema; dead branches | LOW | addressed | 16-06 objective, truth, Task 2 |
| A12 | Tracer needs Task 2's folder and fixture | refuted | rejected | 16-06 ledger |
| A13 | 426 answered before the central version is read | LOW | accepted as ordered (truth states the window) | 16-07 truth and ledger |
| A14 | No header value is behind version 1 | LOW | addressed | 16-07 Task 3 (options.dataVersion 2, header 1) |
| A15 | Seed lookup before the batch can leave a seq gap across revisions | LOW | accepted (needs SEED_REV 2; seed.js comment hands it on) | 16-08 truth and ledger |
| A16 | Ledger compared with the current seed only | LOW | addressed | 16-08 Task 2 (every committed ledger) |
| A17 | Seed lookup meets 100 bound parameters | LOW | addressed | 16-08 Task 1 (json_each) |
| A18 | A short consistent copy passes the checks | MEDIUM | addressed | 16-09 Task 2 (seed ids, every recipe has a version) |
| A19 | Newer per-record schema numbers pass | LOW | addressed | 16-09 Task 2 (schemaVersion caps) |
| A20 | Envelope tbl and id not tied to the body | LOW | addressed | 16-09 Task 2 |
| A21 | Cited batch outside the copy; paging order and cursor | LOW | addressed | 16-09 Tasks 1 and 2 |
| A22 | Network gate reports policy prose; literal-argument rule | LOW | addressed | 16-09 Task 3 (one send call, the allowance sentence) |
| A23 | "Getting your copy" is in the default bundle | HIGH | addressed | 16-10 Task 1 (bundle split, two-way build count); 16-20 (the /api/copy DIST check and the hosting pins, was 16-10 Task 3) |
| A24 | Central build runs seedIfEmpty before the join state | (with A4) | addressed | 16-10 Task 1 |
| A25 | deviceSyncState read outside the boot's try | LOW | addressed | 16-10 Task 1 |
| A26 | Start reloads an address the copy removed | LOW | accepted (RecipeNotFound shows, as after an Import) | 16-10 ledger |
| A27 | Default builds call /api/state through the Shell | MEDIUM | addressed | 16-11 Task 1 (main.jsx mounts the provider) |
| A28 | The Shell mounts and reads the provider | LOW | addressed | 16-11 Task 1 (deviceStateContext.js) |
| A29 | Waiting count re-reads the store on every change | LOW | accepted (tens of records, no cost measured) | 16-11 ledger |
| A30 | Tools rules can break shell.test.js's guards | LOW | addressed | 16-12 Task 1 (outside every media block) |
| A31 | The board does not draw "Update needed · 3 waiting" | LOW | addressed | 16-12 Task 3 (fixed geometry held, width MEASURED) |
| A32 | Policy page says "tap Export in the bar" | LOW | deferred to Mark (approved wording); decide row by the orchestrator | 16-12 output |
| A33 | Offline walk reopens six routes, not every route | MEDIUM | addressed | 16-13 Task 1 (every router path) |
| A34 | Two tabs together need not both show Ready | LOW | addressed | 16-13 Task 2 (/api/copy held until both show the panel) |
| A35 | Second identity indistinguishable by counts | LOW | addressed (two makers with 39 each from D1; content at the workerd rung) | 16-13 Task 2 |
| A36 | No walk beside an old-build tab holding an editor | LOW | accepted (unit rung, pre-existing machinery) | 16-13 flagged assumptions |
| A37 | A failed first d1 list is never re-run | MEDIUM | addressed | 16-14 Task 3 |
| A38 | An interrupted create leaves a database the next run refuses | LOW | addressed | 16-14 Task 3 (recorded at once) |
| A39 | Recipes saved after the export answer | LOW | addressed | 16-14 Task 1; 16-15 Task 2 |
| A40 | Criterion 4's inside half is a hand-opened address | MEDIUM | addressed (scripted inside the login) | 16-15 Tasks 1 and 2 (16-inside-check.js) |
| A41 | Nothing stops a device joining before check-api-inside | MEDIUM | addressed | 16-15 Task 2 |
| A42 | Unchanged counts do not answer A1 | LOW | addressed | 16-15 Tasks 1 and 3 |
| A43 | Hosted rows assume Update is offered | LOW | addressed | 16-15 Task 1 |
| A44 | A late word change leaves the checked build behind | LOW | addressed | 16-15 Tasks 1 and 2 |
| A45 | Status item gallery section is in ComponentsActions.jsx | LOW | addressed | 16-16 Task 2 |
| A46 | Pieces' Still has no board prop | LOW | addressed | 16-16 Task 1 |
| A47 | Sign in navigates to /?signin and loses the address | LOW | addressed | 16-17 Task 2 |
| A48 | signin stripped after the router read the address | LOW | addressed | 16-17 Task 2 |
| A49 | Back from the policy page restarts the copy | MEDIUM | addressed | 16-17 Task 1 (start and retry) |
| A50 | Page-2 failure test has no second page | (with A54) | addressed | 16-17 Task 1 (injected limit) |
| A51 | Ahead fixture leaves the local database at 1 | LOW | addressed | 16-18 Task 1 |
| A52 | Fake asked for every contract status | LOW | addressed | 16-18 Task 2 |
| A53 | SEED_RECORDS carry no rev or seq | LOW | addressed | 16-18 Task 2; 16-09 Task 1 |
| A54 | Working with a count and Couldn't finish on page 2 unreachable | MEDIUM | addressed | 16-18 (split, holdPage); 16-19 Tasks 1 and 2 |
| A55 | Precache fill joins the device | MEDIUM | addressed | 16-19 Task 2 (filled from /privacy) |
| A56 | Too old's refusal notice has nothing to cause it | MEDIUM | addressed (dropped from conformance; jsdom keeps the rule; reported for Sid) | 16-19; 16-17 |
| A57 | The board's count "120 of 340" cannot be matched | LOW | addressed (declared SKIP) | 16-19 Task 1 |
| Q1 | Three answers with option ids | LOW | addressed | 16-01 Task 3 |
| Q2 | Bar list Search link fails ComponentsPage.test.jsx:107 | LOW | addressed | 16-04 Task 1 |
| Q3 | The deploy freeze needs tracking | LOW | addressed | 16-05 output (STATE.md note for the orchestrator) |
| Q4 | Network gate reports "fetches" in policy prose | MEDIUM | addressed | 16-09 Task 3 (the allowance sentence) |
| Q5 | Default build holds the panel title | MEDIUM | addressed (Bishop's measured variant b) | 16-10 Task 1 |
| Q6 | Nothing closes the fly-out when Tools opens | MEDIUM | addressed | 16-12 Tasks 1 and 2; 16-04 flagged assumption |
| F1 | "Settled" prose before approval | LOW | addressed (with A1) | 16-01 |
| F2 | Specimen Search link fails the every-link test | LOW | addressed (with Q2) | 16-04 |
| F3 | Hotfix path cannot run | MEDIUM | addressed (with A8) | 16-05 |
| F4 | Network gate reports the policy sentence | MEDIUM | addressed (with Q4) | 16-09 |
| F5 | Default build holds "Getting your copy" | HIGH | addressed (with A23) | 16-10 |
| F6 | role=status implies aria-atomic true | LOW | addressed | 16-10 Task 2 |
| F7 | The phone takes the build; below 724 not tested | LOW | addressed | 16-10 Task 2 (a 393 test) |
| F8 | DeviceStateProvider mounts in every Shell test | HIGH | addressed | 16-11 Task 1 |
| F9 | Default builds call /api/state on open | LOW | addressed (with A27) | 16-11 |
| F10 | "Before any device joins" cannot be held by row order | MEDIUM | addressed (with A41) | 16-15 |
| F11 | Inside half is a hand-opened URL | LOW | addressed (with A40) | 16-15 |
| F12 | D-13 sequence joins the device first | MEDIUM | addressed (with A55) | 16-19 |
| F13 | MIGRATE PASS rests on unseen wording | LOW | addressed | 16-05 Task 1 (migrationsLeft; a real --local test) |
| F14 | Bare conflict clause would swallow a seq clash | LOW | addressed | 16-08 Task 1 |
| F15 | First copy skips catalogConflicts | LOW | addressed | 16-09 Task 2 |
| F16 | Too old with the refusal notice cannot occur | MEDIUM | addressed (with A56) | 16-19 |

## The LOW rows Bishop did not check

Judged here: the cheap and clearly right ones are built, the rest dispositioned in the plan's ledger.

| Plan | Built | Accepted, deferred or rejected (reason in the ledger) |
|------|-------|-----------------------------------------------------|
| 16-01 | Task 2 gate blocking-human (Fable); phase-marker id note (Qwen) | 16-06 waits on all of 16-01 (Fable: the wave waits anyway); PROJECT.md line 29 clash rule (Astra: another decision, to `/gsd-fast`) |
| 16-02 | in-place fallback (Astra); install after the other executors (Fable); prior-verify.md citation corrected (Qwen) | --no-save pruning (Qwen) |
| 16-03 | 'pen' kind removed (Astra); saved false raises nothing (Fable); ships at 16-15 (Fable); one-tab signal in the summary (Qwen) | syncState makerId for Phase 18 (Qwen) |
| 16-05 | BUNDLE before the first Keychain read (Qwen) | gate only with api.js, d1_migrations read (Fable suggestions, rejected); PACKAGES reads the main install (Qwen) |
| 16-06 | migration literal tied to DATA_VERSION (Fable); filename kept and noted (Qwen) | shape pin is a reminder (Astra, as K25) |
| 16-07 | it.each split (Astra, Qwen); keys reason (Fable); stale references (Fable) | A3 until the deploy (Qwen) |
| 16-08 | generated file out of both scans (Astra) | A1 assumed (Qwen); whole-copy minimum (Qwen, in 16-09's ledger) |
| 16-11 | behind line only from 724 (Qwen) | none |
| 16-12 | "at 723 neither" made exact (Fable) | none |
| 16-13 | D1 read after the server stops (Fable); boot line cited by place (Astra) | none |
| 16-14 | iPhone sideways and 724 (Astra, Fable); "no kid parameter" not a confirmation (Qwen) | A2 assumed (Qwen) |
| 16-15 | landscape row split (Fable); record sections kept apart (Astra); keys reason in the script (Fable, from 16-07) | PRODUCT.md precondition (Fable); paused LAN server (Qwen) |
| 16-16 | non-historical specimen identity (Astra); "inside" wording (Fable) | separator (Qwen); --engine dependency (Qwen) |
| 16-17 | storage answer settled first (Astra); Shell.jsx-untouched check by commit (Fable) | lapsed first visit (Qwen); isSignInReturn (Qwen) |
| 16-18 | scratch D1 fresh on restart (Astra, Fable); placeholder D1 plain path run (Qwen) | none |

## For the orchestrator

- sprinkl.es is frozen from plan 16-05's merge until plan 16-15's deploy; record it in STATE.md (Q3). A live defect that cannot wait goes to Mark as a decide row at that time (16-05 output).
- `decide-privacy-tools-words` for Mark after plan 16-12 lands (A32; 16-12 output).
- The Too old panel's refusal notice is a board cell the app cannot reach; Sid raises it on look-p16-copy-additions (A56, F16; 16-19 output).
- PROJECT.md line 29 to `/gsd-fast` (16-01 flagged assumptions).

## Plans added

None. The 19 plans and 10 waves stand; no plan was renumbered and no same-wave plans share a file.

# Checker revision (after round 2)

Three plan checkers read all 19 plans: 0 blockers, 5 warnings, 14 info. No review row was reopened. Each warning is answered in its plan's ledger under "Checker revision — after 944fa586".

## Plans added

16-20 (the deploy builds with SPRINKLES_CENTRAL=on and DIST refuses a build without '/api/copy'; the switch, the marker and FirstCopyPanel.jsx's one importer pinned by hosting tests), plan 16-10's Task 3 moved whole on the checker's scope warning (16-10 listed 13 files over 3 tasks). Wave 7, depending on 16-10 and 16-11 (16-11 edits hosting-repo.test.js in wave 6); 16-14 now depends on it. 20 plans in 10 waves; no other wave moved, no plan was renumbered, and no same-wave plans share a file.
