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
| K47 | No local dev or preview serving past the panel | HIGH | addressed (build switch) | 16-10 Tasks 1 and 3; 16-13 Task 3; 16-18 |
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
