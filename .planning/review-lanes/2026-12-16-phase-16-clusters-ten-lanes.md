# Phase 16 review: uniqueness of confirmed findings per reviewer, ten lanes (Kimi and MiniMax added)

Built by Bishop on 2026-12-16 from 2026-12-15-phase-16-clusters-deepseek.md (eight lanes, kept as it was) plus verdict-kimi.md and verdict-minimax.md.
A matching job only: no finding was re-verified against the code.

Row ids: A63 = Astra 6.3, N = Neon, C = Carbon, E = Ergo, Q = Qwen, G = GLM, F2 = Fable, DS = deepseek, KIMI = Kimi, MINIMAX = MiniMax.
Kimi's own row ids are K1 to K43 and look like cluster ids. A cluster id is the first field of a line and is zero-padded (K01); a Kimi row is always written KIMI:Kn.
Old Astra's "A" rows and the "B only" clusters (K32, K42, K52) are left out, so the K numbers have gaps.
The letter in brackets after a row id is the checker's severity for that row. Only confirmed rows are used.
Cluster severity is the highest checker severity among its rows. Two clusters rose from LOW to MEDIUM on a Kimi row: K04 and K46.
Plan ids of the existing clusters are left as they were (MM8 in K79 also names 16-10).

## Clusters (84: HIGH 11, MEDIUM 35, LOW 38)

- K01 | product-requirements files still say storage is open | 16-01 | MEDIUM | A63:X2(M), C:C1(M)
- K02 | PROJECT.md line 88 still calls storage open | 16-01 | LOW | N:N1(L)
- K03 | Register reads Settled before Mark approves | 16-01 | LOW | A63:X3(L), F2:NF13(L)
- K04 | file-number option not carried through later plans (version 1 hardcoded) | 16-01,16-06 | MEDIUM | N:N2(L), F2:R1(L), KIMI:K1(M)
- K05 | table-per-kind option forces a replan (and choices given to Claude go to Mark) | 16-01 | MEDIUM | E:E1(M), Q:Q2(M)
- K06 | Main-checkout install is not the lockfile-proven one; verify checks existence only | 16-02 | MEDIUM | A63:X4(L), N:N3(M), F2:R4(L), DS:DS2(L)
- K07 | No-install-script claim reads two direct packages only | 16-02 | LOW | A63:X5(L)
- K08 | Export-identical upgrade test fails on exportedAt | 16-03 | LOW | A63:X8(L), E:E4(L)
- K09 | Upgrade 10 to 11 is one-way, fix-forward only | 16-03 | LOW | F2:R6(L)
- K10 | Prohibition 'only repository.js imports idb' is false at HEAD | 16-03 | LOW | F2:NF9(L)
- K11 | seedIfEmpty check-then-write race across tabs | 16-03 | LOW | F2:NF10(L)
- K12 | Raw button in BarList fails the tabindex scan | 16-04 | HIGH | A63:X10(M), N:N7(H), C:C6(M), E:E5(M), MINIMAX:MM3(M)
- K13 | Board runner is WebKit only, cannot back two-engine claims | 16-04,16-16 | MEDIUM | A63:X11(M), KIMI:K6(L)
- K14 | Escape on the Tools list also reaches the pen listener | 16-04 | MEDIUM | A63:X12(M)
- K15 | Search-is-current still is a link, breaks ComponentsPage.test | 16-04 | MEDIUM | C:C7(M)
- K16 | Live Bar list Search row has no stated target | 16-04 | LOW | F2:NF11(L)
- K17 | MIGRATE PASS on a declined prompt | 16-05 | MEDIUM | A63:X13(M), C:C10(M)
- K18 | Failed migration does not roll back earlier ones (pattern overstated) | 16-05,16-13 | LOW | A63:X15(L)
- K19 | Bundled node_modules (jose) outside the staged digest, no gate | 16-05 | MEDIUM | A63:X16(M), F2:R9(M)
- K20 | Fake deploy harness labels and git-show fixture do not fit the new gates | 16-05 | LOW | E:E6(L)
- K21 | Config gate freezes every deploy from wave 1 to 16-14, no hotfix path | 16-05,16-06 | MEDIUM | Q:Q4(M), G:G4(M), DS:DS5(L)
- K22 | cf.mjs admits any single SELECT or PRAGMA | 16-05 | LOW | F2:NF7(L)
- K23 | deploy-bundle test spawns real wrangler in the default suite | 16-05 | LOW | F2:NF8(L)
- K24 | Task 1 uses env.DB before Task 2 adds the D1 binding | 16-06 | MEDIUM | A63:X18(M), N:N12(M), C:C13(L)
- K25 | Shape pin compares constants, blind to an unversioned shape change | 16-06 | LOW | A63:X20(L)
- K26 | Shape pin message wrong for a STORE_SCHEMA_VERSION change | 16-06 | LOW | E:E8(L)
- K27 | records_by_seq index is not unique | 16-06 | LOW | A63:X21(L), F2:R10(L)
- K28 | Header '0': 400 by the rule, 426 by the test | 16-07 | MEDIUM | A63:X22(M), F2:R11(L)
- K29 | Header ' 1' is trimmed before the handler | 16-07 | LOW | A63:X23(L)
- K30 | Existing route test pins 404 for /api | 16-07 | LOW | A63:X24(L)
- K31 | 'No makers row' test cannot show that no query ran | 16-07 | LOW | A63:X26(L)
- K33 | seq 0 / total 0 state test goes red once 16-08 seeds | 16-07,16-08 | MEDIUM | A63:X27(M), N:N14(M), E:E10(M), KIMI:K14(M)
- K34 | Every verify failure is one silent 403, nothing logged | 16-07,16-09 | MEDIUM | G:G10(M), F2:R13(M)
- K35 | Maker INSERT on every request against 'issues no write' | 16-08 | MEDIUM | A63:X29(M)
- K36 | Seed drops addedIn, a later seed cannot give the next seq | 16-08 | MEDIUM | A63:X30(M), C:C16(M)
- K37 | 'Above 45 records needs chunking' contradicts the research | 16-08 | LOW | A63:X31(L)
- K38 | validateStoreFile checks shape only before the replace | 16-09 | HIGH | A63:X32(H), C:C18(M), E:E13(L), DS:DS10(M), KIMI:K15(M)
- K39 | Paging loop trusts next: no total, cursor or unique-key check | 16-09 | MEDIUM | A63:X33(M), N:N19(L), DS:DS12(L)
- K40 | Page-2 failure test has no second page | 16-09,16-17 | LOW | A63:X35(L)
- K41 | Network gate cannot see calls made through fetchFn | 16-09 | MEDIUM | A63:X37(M), F2:R14(M)
- K43 | 10 s service-worker wait where workers are blocked | 16-09,16-17 | LOW | N:N21(L), C:C20(L), Q:Q9(L)
- K44 | Panel's policy link leads back to the panel | 16-10,16-17 | HIGH | A63:X38(H), N:N23(H), C:C22(H), G:G2(M), F2:R17(H), KIMI:K20(M)
- K45 | Places stays with no nav, Tab throws | 16-10 | HIGH | A63:X39(H), N:N22(H), DS:DS14(M)
- K46 | Dev config assets path wrong under worker-dev | 16-10 | MEDIUM | A63:X40(L), F2:NF6(L), KIMI:K18(M)
- K47 | No local dev or preview serving past the panel | 16-10,16-09,16-17 | HIGH | A63:X41(M), N:N25(M), G:G3(H), F2:R18(H), KIMI:K21(M)
- K48 | Shell's kept-edit name stale after the replace | 16-10 | LOW | A63:X42(L), N:N24(L)
- K49 | components-ring.test.js breaks the suite | 16-10 | HIGH | C:C21(H), F2:R15(H)
- K50 | useFirstCopy default with no provider is unstated | 16-10 | LOW | Q:Q10(L)
- K51 | Waiting count never refreshes on a Save (storeRevision) | 16-03,16-11 | HIGH | A63:X44(H), N:N4(H), C:C4(H), E:E16(H), F2:R19(H), KIMI:K22(H)
- K53 | Update through take() skips the shared busy and refusal notice | 16-11,16-17 | MEDIUM | A63:X46(M), E:E17(M), E:E24(M), DS:DS16(M), KIMI:K43(M)
- K54 | Behind state is not remembered offline | 16-11 | LOW | A63:X47(L), F2:NF12(L)
- K55 | Status item shows below 724 | 16-11,16-12 | MEDIUM | C:C26(M), E:E18(M)
- K56 | One polite region, no precedence (16-17 lacks Shell.jsx) | 16-10,16-11,16-17 | HIGH | A63:X72(M), N:N27(M), C:C23(H), KIMI:K23(L), KIMI:K42(H)
- K57 | Existing fly-out tests pin Import and Export as buttons at 1024 | 16-12 | MEDIUM | A63:X49(M), KIMI:K25(M)
- K58 | Import from Tools skips the chooseImportFile guards | 16-12 | MEDIUM | A63:X50(M)
- K59 | Hidden second phrase checked by no screen reader | 16-12 | LOW | G:G13(L)
- K60 | --old-profile reload keeps the old build | 16-13 | MEDIUM | A63:X53(M), N:N31(M), E:E20(M), Q:Q13(M), G:G14(M), F2:R21(M), KIMI:K28(M)
- K61 | Nothing shows the app 'says so' on a failed upgrade | 16-13 | MEDIUM | A63:X56(M), DS:DS20(L)
- K62 | Existing database named sprinkles adopted by name | 16-14 | LOW | A63:X57(L), DS:DS24(L), KIMI:K34(L)
- K63 | Export row expects 'a file named for today' | 16-14 | MEDIUM | A63:X58(M), N:N32(M), F2:R22(M), KIMI:K31(M)
- K64 | Export gate: copies not devices, drafts not in the file | 16-14,16-03 | MEDIUM | A63:X59(M), F2:R5(L), DS:DS25(L)
- K65 | A phone cannot export | 16-14 | MEDIUM | A63:X60(M)
- K66 | Mark's exported answer never written to 16-RECORD.md | 16-14 | MEDIUM | A63:X61(M)
- K67 | AUD tag row has no cross-check, wrong tag found after deploy | 16-14 | LOW | Q:Q14(L)
- K68 | d1 create with no location or jurisdiction | 16-14,16-05 | MEDIUM | F2:R23(M)
- K69 | Hosted device rows skip the Update step from the Phase 15 build | 16-15 | HIGH | A63:X63(H), KIMI:K39(M)
- K70 | A1 has no row or query | 16-15 | LOW | A63:X65(L), N:N34(L), C:C33(L), KIMI:K37(L)
- K71 | Median CPU figure does not answer A5 | 16-15 | LOW | A63:X66(L)
- K72 | 16-check.sh drops Phase 15 checks (policy conformance orphaned) | 16-15,16-10,16-12 | MEDIUM | A63:X67(M), N:N35(M), C:C32(M), F2:R20(M), F2:R16(M), KIMI:K38(M)
- K73 | Record checks test that text exists only | 16-15 | LOW | A63:X68(L)
- K74 | check-api-inside shows a 400, no scripted inside request | 16-15 | MEDIUM | Q:Q15(M)
- K75 | Link name drops 'This device' | 16-16 | MEDIUM | A63:X69(M), N:N39(M), F2:R26(M), DS:DS29(M), KIMI:K40(M)
- K76 | Second-phrase span adds a flex gap | 16-16 | HIGH | A63:X70(L), N:N38(H), C:C35(M), DS:DS28(M)
- K77 | /components gets no specimen of the second prop | 16-16 | LOW | A63:X71(L), KIMI:K41(L)
- K78 | Reload between commit and Start skips Ready | 16-17 | LOW | A63:X73(L)
- K79 | Lapsed sign-in is a dead end on Try again | 16-17,16-09 | HIGH | F2:R27(H), DS:DS13(M), MINIMAX:MM8(M)
- K80 | Stalled request has no timeout (same defect as left-out B-only K42) | 16-09 | LOW | DS:DS11(L)
- K81 | Opening Tools does not close an open Places fly-out | 16-12 | LOW | DS:DS18(L)
- K82 | Privacy page still says Export and Import are 'in the bar' | 16-12 | MEDIUM | DS:DS19(M)
- K83 | No top-level catch: a thrown D1 error escapes the JSON and no-store promise | 16-07 | LOW | KIMI:K12(L)
- K84 | outsideAddresses scans index.html and CSS only, so 'no third-party address in src' is not automated | 16-09 | LOW | KIMI:K17(L)
- K85 | Export answered before the deploy; the row does not say later edits are not in the file | 16-14 | MEDIUM | KIMI:K35(M)
- K86 | read_first says ComponentsPieces stills carry a board prop; they do not | 16-16 | LOW | MINIMAX:MM10(L)
- K87 | Validator input carries the device's own STORE_SCHEMA_VERSION, so that check proves nothing | 16-09 | LOW | MINIMAX:MM21(L)

## Counts

| lane | confirmed rows | clusters it is in | unique HIGH | unique MEDIUM | unique LOW | unique total |
|---|---|---|---|---|---|---|
| Astra 6.3 | 53 | 53 | 0 | 5 | 11 | 16 |
| Neon | 20 | 20 | 0 | 0 | 1 | 1 |
| Carbon | 16 | 16 | 0 | 1 | 0 | 1 |
| Ergo | 12 | 11 | 0 | 0 | 2 | 2 |
| Qwen | 7 | 7 | 0 | 1 | 2 | 3 |
| GLM | 6 | 6 | 0 | 0 | 1 | 1 |
| Fable | 28 | 27 | 0 | 1 | 6 | 7 |
| deepseek | 15 | 15 | 0 | 1 | 2 | 3 |
| Kimi | 23 | 22 | 0 | 1 | 2 | 3 |
| MiniMax | 4 | 4 | 0 | 0 | 2 | 2 |

No lane holds a unique HIGH any more.

Unique MEDIUM by lane: Astra 6.3 K14, K35, K58, K65, K66; Carbon K15; Qwen K74; Fable K68; deepseek K82; Kimi K85.

## Where the Kimi rows went (23 confirmed of 43 scored)

- Into existing clusters (20 rows, 19 clusters): K1 K04, K6 K13, K14 K33, K15 K38, K18 K46, K20 K44, K21 K47, K22 K51, K23 K56, K25 K57, K28 K60, K31 K63, K34 K62, K37 K70, K38 K72, K39 K69, K40 K75, K41 K77, K42 K56, K43 K53.
- New clusters, unique to Kimi (3): K83 (K12, LOW), K84 (K17, LOW), K85 (K35, MEDIUM).
- Left out as partial or refuted (20): K2, K3, K4, K5, K7, K8, K9, K10, K11, K13, K16, K19, K24, K26, K27, K29, K30, K32, K33, K36. Some restate a cluster another lane holds as confirmed (K2 K03, K8 K22, K10 K21, K13 K36, K32 K66, K36 K74); they do not count, so K66 stays unique to Astra 6.3 and K74 to Qwen.

## Where the MiniMax rows went (4 confirmed of 35 scored)

- Into existing clusters (2): MM3 K12, MM8 K79.
- New clusters, unique to MiniMax (2): K86 (MM10, LOW), K87 (MM21, LOW).
- Left out as partial or refuted (31). Some restate a confirmed cluster (MM4 K30, MM5 K36, MM6 K41, MM15 K21, MM31 K62, MM33 K74); they do not count.

## Severity changes and lost uniques

- K04 LOW to MEDIUM: KIMI:K1 is rated MEDIUM where N2 and R1, the same claim with the same citations, were rated LOW.
- K46 LOW to MEDIUM: KIMI:K18 is rated MEDIUM where X40 and NF6 were LOW.
- K69 (HIGH) was unique to Astra 6.3, now Astra 6.3 and Kimi. Astra 6.3 has no unique HIGH left.
- K13 and K57 (MEDIUM) were unique to Astra 6.3, now shared with Kimi. K77 (LOW) likewise.

## Matching calls I was unsure about (3 new; the earlier ones stand as written)

1. KIMI:K35 made K85, not merged into K64. Both are about what the export-first row at 16-14-PLAN.md:90 fails to tell Mark; K64 is separate copies and drafts, K35 is edits made between the export and the replace. Merged, Kimi has no unique MEDIUM and there are 34 MEDIUM clusters, 83 in all.
2. KIMI:K17 made K84, not merged into K41. Same gate and the same regex line (hosting-repo.test.js:50); K41 is the fetchFn call the gate cannot see, K17 is the scan covering only index.html and stylesheets plus the regex missing optional and bracketed calls. Merged, Kimi loses one unique LOW; no HIGH or MEDIUM count moves.
3. MINIMAX:MM21 made K87, not merged into K38. Both say validateStoreFile is a weaker gate than 16-09 claims; K38 is the missing cross-record checks, MM21 is the schema-version check being vacuous. Merged, MiniMax loses one unique LOW; no HIGH or MEDIUM count moves.

Not unsure, but it carries the largest change: KIMI:K39 into K69. Claim, plan line (16-15-PLAN.md:92) and the fresh-context point are X63's. The checker rated X63 HIGH and K39 MEDIUM; the cluster keeps HIGH.

## Notes on the inputs

- verdict-kimi.md states 23 confirmed (2 HIGH, 14 MEDIUM, 7 LOW); verdict-minimax.md states 4 confirmed (none HIGH). My counts of both tables agree.
- Two Kimi rows sit in K56 (K23 the precedence half, K42 the Shell.jsx half), so Kimi has 23 rows in 22 clusters.
- The eight-lane file was already in the line form; nothing was converted, and no lane lacked a row id.
- Eight-lane set recomputed before adding: 79 clusters, HIGH 11, MEDIUM 32, LOW 36, as stated there.
