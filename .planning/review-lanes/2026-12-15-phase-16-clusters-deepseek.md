# Phase 16 review: uniqueness of confirmed findings per reviewer, with deepseek added

Built by Bishop on 2026-12-15 from existing-clusters.md (Set A of 2026-12-13, kept as it was) and verdict-deepseek.md.
A matching job only: no finding was re-verified against the code.

Row ids: A63 = Astra 6.3, N = Neon, C = Carbon, E = Ergo, Q = Qwen, G = GLM, F2 = Fable, DS = deepseek.
Old Astra's "A" rows and the "B only" clusters (K32, K42, K52) are left out, so the K numbers have gaps.
The letter in brackets after a row id is the checker's severity for that row. Only confirmed rows are used.
Cluster severity is the highest checker severity among its rows. No deepseek row raised a cluster's severity.

## Clusters (79: HIGH 11, MEDIUM 32, LOW 36)

- K01 | product-requirements files still say storage is open | 16-01 | MEDIUM | A63:X2(M), C:C1(M)
- K02 | PROJECT.md line 88 still calls storage open | 16-01 | LOW | N:N1(L)
- K03 | Register reads Settled before Mark approves | 16-01 | LOW | A63:X3(L), F2:NF13(L)
- K04 | file-number option not carried through later plans (version 1 hardcoded) | 16-01,16-06 | LOW | N:N2(L), F2:R1(L)
- K05 | table-per-kind option forces a replan (and choices given to Claude go to Mark) | 16-01 | MEDIUM | E:E1(M), Q:Q2(M)
- K06 | Main-checkout install is not the lockfile-proven one; verify checks existence only | 16-02 | MEDIUM | A63:X4(L), N:N3(M), F2:R4(L), DS:DS2(L)
- K07 | No-install-script claim reads two direct packages only | 16-02 | LOW | A63:X5(L)
- K08 | Export-identical upgrade test fails on exportedAt | 16-03 | LOW | A63:X8(L), E:E4(L)
- K09 | Upgrade 10 to 11 is one-way, fix-forward only | 16-03 | LOW | F2:R6(L)
- K10 | Prohibition 'only repository.js imports idb' is false at HEAD | 16-03 | LOW | F2:NF9(L)
- K11 | seedIfEmpty check-then-write race across tabs | 16-03 | LOW | F2:NF10(L)
- K12 | Raw button in BarList fails the tabindex scan | 16-04 | HIGH | A63:X10(M), N:N7(H), C:C6(M), E:E5(M)
- K13 | Board runner is WebKit only, cannot back two-engine claims | 16-04,16-16 | MEDIUM | A63:X11(M)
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
- K33 | seq 0 / total 0 state test goes red once 16-08 seeds | 16-07,16-08 | MEDIUM | A63:X27(M), N:N14(M), E:E10(M)
- K34 | Every verify failure is one silent 403, nothing logged | 16-07,16-09 | MEDIUM | G:G10(M), F2:R13(M)
- K35 | Maker INSERT on every request against 'issues no write' | 16-08 | MEDIUM | A63:X29(M)
- K36 | Seed drops addedIn, a later seed cannot give the next seq | 16-08 | MEDIUM | A63:X30(M), C:C16(M)
- K37 | 'Above 45 records needs chunking' contradicts the research | 16-08 | LOW | A63:X31(L)
- K38 | validateStoreFile checks shape only before the replace | 16-09 | HIGH | A63:X32(H), C:C18(M), E:E13(L), DS:DS10(M)
- K39 | Paging loop trusts next: no total, cursor or unique-key check | 16-09 | MEDIUM | A63:X33(M), N:N19(L), DS:DS12(L)
- K40 | Page-2 failure test has no second page | 16-09,16-17 | LOW | A63:X35(L)
- K41 | Network gate cannot see calls made through fetchFn | 16-09 | MEDIUM | A63:X37(M), F2:R14(M)
- K43 | 10 s service-worker wait where workers are blocked | 16-09,16-17 | LOW | N:N21(L), C:C20(L), Q:Q9(L)
- K44 | Panel's policy link leads back to the panel | 16-10,16-17 | HIGH | A63:X38(H), N:N23(H), C:C22(H), G:G2(M), F2:R17(H)
- K45 | Places stays with no nav, Tab throws | 16-10 | HIGH | A63:X39(H), N:N22(H), DS:DS14(M)
- K46 | Dev config assets path wrong under worker-dev | 16-10 | LOW | A63:X40(L), F2:NF6(L)
- K47 | No local dev or preview serving past the panel | 16-10,16-09,16-17 | HIGH | A63:X41(M), N:N25(M), G:G3(H), F2:R18(H)
- K48 | Shell's kept-edit name stale after the replace | 16-10 | LOW | A63:X42(L), N:N24(L)
- K49 | components-ring.test.js breaks the suite | 16-10 | HIGH | C:C21(H), F2:R15(H)
- K50 | useFirstCopy default with no provider is unstated | 16-10 | LOW | Q:Q10(L)
- K51 | Waiting count never refreshes on a Save (storeRevision) | 16-03,16-11 | HIGH | A63:X44(H), N:N4(H), C:C4(H), E:E16(H), F2:R19(H)
- K53 | Update through take() skips the shared busy and refusal notice | 16-11,16-17 | MEDIUM | A63:X46(M), E:E17(M), E:E24(M), DS:DS16(M)
- K54 | Behind state is not remembered offline | 16-11 | LOW | A63:X47(L), F2:NF12(L)
- K55 | Status item shows below 724 | 16-11,16-12 | MEDIUM | C:C26(M), E:E18(M)
- K56 | One polite region, no precedence (16-17 lacks Shell.jsx) | 16-10,16-11,16-17 | HIGH | A63:X72(M), N:N27(M), C:C23(H)
- K57 | Existing fly-out tests pin Import and Export as buttons at 1024 | 16-12 | MEDIUM | A63:X49(M)
- K58 | Import from Tools skips the chooseImportFile guards | 16-12 | MEDIUM | A63:X50(M)
- K59 | Hidden second phrase checked by no screen reader | 16-12 | LOW | G:G13(L)
- K60 | --old-profile reload keeps the old build | 16-13 | MEDIUM | A63:X53(M), N:N31(M), E:E20(M), Q:Q13(M), G:G14(M), F2:R21(M)
- K61 | Nothing shows the app 'says so' on a failed upgrade | 16-13 | MEDIUM | A63:X56(M), DS:DS20(L)
- K62 | Existing database named sprinkles adopted by name | 16-14 | LOW | A63:X57(L), DS:DS24(L)
- K63 | Export row expects 'a file named for today' | 16-14 | MEDIUM | A63:X58(M), N:N32(M), F2:R22(M)
- K64 | Export gate: copies not devices, drafts not in the file | 16-14,16-03 | MEDIUM | A63:X59(M), F2:R5(L), DS:DS25(L)
- K65 | A phone cannot export | 16-14 | MEDIUM | A63:X60(M)
- K66 | Mark's exported answer never written to 16-RECORD.md | 16-14 | MEDIUM | A63:X61(M)
- K67 | AUD tag row has no cross-check, wrong tag found after deploy | 16-14 | LOW | Q:Q14(L)
- K68 | d1 create with no location or jurisdiction | 16-14,16-05 | MEDIUM | F2:R23(M)
- K69 | Hosted device rows skip the Update step from the Phase 15 build | 16-15 | HIGH | A63:X63(H)
- K70 | A1 has no row or query | 16-15 | LOW | A63:X65(L), N:N34(L), C:C33(L)
- K71 | Median CPU figure does not answer A5 | 16-15 | LOW | A63:X66(L)
- K72 | 16-check.sh drops Phase 15 checks (policy conformance orphaned) | 16-15,16-10,16-12 | MEDIUM | A63:X67(M), N:N35(M), C:C32(M), F2:R20(M), F2:R16(M)
- K73 | Record checks test that text exists only | 16-15 | LOW | A63:X68(L)
- K74 | check-api-inside shows a 400, no scripted inside request | 16-15 | MEDIUM | Q:Q15(M)
- K75 | Link name drops 'This device' | 16-16 | MEDIUM | A63:X69(M), N:N39(M), F2:R26(M), DS:DS29(M)
- K76 | Second-phrase span adds a flex gap | 16-16 | HIGH | A63:X70(L), N:N38(H), C:C35(M), DS:DS28(M)
- K77 | /components gets no specimen of the second prop | 16-16 | LOW | A63:X71(L)
- K78 | Reload between commit and Start skips Ready | 16-17 | LOW | A63:X73(L)
- K79 | Lapsed sign-in is a dead end on Try again | 16-17,16-09 | HIGH | F2:R27(H), DS:DS13(M)
- K80 | Stalled request has no timeout (same defect as left-out B-only K42) | 16-09 | LOW | DS:DS11(L)
- K81 | Opening Tools does not close an open Places fly-out | 16-12 | LOW | DS:DS18(L)
- K82 | Privacy page still says Export and Import are 'in the bar' | 16-12 | MEDIUM | DS:DS19(M)

## Counts

| lane | confirmed rows | clusters it is in | unique HIGH | unique MEDIUM | unique LOW | unique total |
|---|---|---|---|---|---|---|
| Astra 6.3 | 53 | 53 | 1 | 7 | 12 | 20 |
| Neon | 20 | 20 | 0 | 0 | 1 | 1 |
| Carbon | 16 | 16 | 0 | 1 | 0 | 1 |
| Ergo | 12 | 11 | 0 | 0 | 2 | 2 |
| Qwen | 7 | 7 | 0 | 1 | 2 | 3 |
| GLM | 6 | 6 | 0 | 0 | 1 | 1 |
| Fable | 28 | 27 | 0 | 1 | 6 | 7 |
| deepseek | 15 | 15 | 0 | 1 | 2 | 3 |

- Astra 6.3 unique HIGH: K69 Hosted device rows skip the Update step from the Phase 15 build
- Astra 6.3 unique MEDIUM: K13 Board runner is WebKit only, cannot back two-engine claims; K14 Escape on the Tools list also reaches the pen listener; K35 Maker INSERT on every request against 'issues no write'; K57 Existing fly-out tests pin Import and Export as buttons at 1024; K58 Import from Tools skips the chooseImportFile guards; K65 A phone cannot export; K66 Mark's exported answer never written to 16-RECORD.md
- Astra 6.3 unique LOW: K07 No-install-script claim reads two direct packages only; K18 Failed migration does not roll back earlier ones (pattern overstated); K25 Shape pin compares constants, blind to an unversioned shape change; K29 Header ' 1' is trimmed before the handler; K30 Existing route test pins 404 for /api; K31 'No makers row' test cannot show that no query ran; K37 'Above 45 records needs chunking' contradicts the research; K40 Page-2 failure test has no second page; K71 Median CPU figure does not answer A5; K73 Record checks test that text exists only; K77 /components gets no specimen of the second prop; K78 Reload between commit and Start skips Ready
- Neon unique HIGH: none
- Neon unique MEDIUM: none
- Neon unique LOW: K02 PROJECT.md line 88 still calls storage open
- Carbon unique HIGH: none
- Carbon unique MEDIUM: K15 Search-is-current still is a link, breaks ComponentsPage.test
- Carbon unique LOW: none
- Ergo unique HIGH: none
- Ergo unique MEDIUM: none
- Ergo unique LOW: K20 Fake deploy harness labels and git-show fixture do not fit the new gates; K26 Shape pin message wrong for a STORE_SCHEMA_VERSION change
- Qwen unique HIGH: none
- Qwen unique MEDIUM: K74 check-api-inside shows a 400, no scripted inside request
- Qwen unique LOW: K50 useFirstCopy default with no provider is unstated; K67 AUD tag row has no cross-check, wrong tag found after deploy
- GLM unique HIGH: none
- GLM unique MEDIUM: none
- GLM unique LOW: K59 Hidden second phrase checked by no screen reader
- Fable unique HIGH: none
- Fable unique MEDIUM: K68 d1 create with no location or jurisdiction
- Fable unique LOW: K09 Upgrade 10 to 11 is one-way, fix-forward only; K10 Prohibition 'only repository.js imports idb' is false at HEAD; K11 seedIfEmpty check-then-write race across tabs; K16 Live Bar list Search row has no stated target; K22 cf.mjs admits any single SELECT or PRAGMA; K23 deploy-bundle test spawns real wrangler in the default suite
- deepseek unique HIGH: none
- deepseek unique MEDIUM: K82 Privacy page still says Export and Import are 'in the bar'
- deepseek unique LOW: K80 Stalled request has no timeout (same defect as left-out B-only K42); K81 Opening Tools does not close an open Places fly-out

## Where the deepseek rows went (15 confirmed of 29 scored)

- Into existing clusters (12): DS2 K06, DS5 K21, DS10 K38, DS12 K39, DS13 K79, DS14 K45, DS16 K53, DS20 K61, DS24 K62, DS25 K64, DS28 K76, DS29 K75.
- New clusters, unique to deepseek (3): K80 (DS11), K81 (DS18), K82 (DS19).
- Left out as partial or refuted (14): DS1, DS3, DS4, DS6, DS7, DS8, DS9, DS15, DS17, DS21, DS22, DS23, DS26, DS27. Three of the partial rows restate a cluster another lane holds as confirmed: DS4 (K22, Fable), DS6 (K27, Astra 6.3 and Fable), DS26 (K74, Qwen). They do not count, so K74 stays unique to Qwen.

## Clusters that are no longer unique to one reviewer

- K79 Lapsed sign-in is a dead end on Try again (HIGH): was unique to Fable, now Fable and deepseek. Fable has no unique HIGH left.
- K61 Nothing shows the app 'says so' on a failed upgrade (MEDIUM): was unique to Astra 6.3, now Astra 6.3 and deepseek.
- K62 Existing database named sprinkles adopted by name (LOW): was unique to Astra 6.3, now Astra 6.3 and deepseek.

## Matching calls I was unsure about (5 new; the nine of 2026-12-13 stand as written)

1. DS2 placed in K06 only. Its row also states the K19 point (bundled node_modules has no gate; it cites the same deploy.mjs:192-194 as R9), because the checker folded deepseek's 16-05 concern into it. In K19 instead, or in both, no unique count and no severity changes; in both, deepseek is in 16 clusters.
2. DS11 made K80 because K42 (old Astra's A23, the same defect) is a B-only cluster and left out of this set. Numbering only.
3. DS14 merged into K45. DS14's claim is "the plan does not say what Places does"; X39 and N22 say the button stays with no nav and Tab throws. Same lines, same defect, but the checker rated DS14 MEDIUM against HIGH for the others. Split, deepseek gains one unique MEDIUM.
4. K14 and K81 kept separate: both are a second Escape listener beside the Tools list, but K14 is the recipe page's pen (16-04) and K81 is Places and Tools open together (16-12). Merged, Astra 6.3 loses one unique MEDIUM and deepseek one unique LOW, and there is one LOW cluster fewer.
5. DS20 merged into K61. X56 says no plan names the words or a test for "says so"; DS20 says the line exists and no test ties a failed upgrade to it. Split, Astra 6.3 regains one unique MEDIUM and deepseek gains one unique LOW.

Not unsure, but it carries the largest change: DS13 into K79. Claim, plans and citations are R27's (16-17-PLAN.md:87, 16-09-PLAN.md:107, app/sw/sw.js:27-31, 16-10-PLAN.md:29). The checker rated R27 HIGH on 2026-12-13 and DS13 MEDIUM on 2026-12-15; the cluster keeps HIGH.

## Notes on the inputs

- verdict-deepseek.md states 15 confirmed, 12 partial, 2 refuted; my count of its table agrees. Its severities are 0 HIGH, so deepseek could not have raised a cluster.
- The checker folded four repeated deepseek concerns into other rows, so DS2, DS13 and DS16 each stand for two plans.
- Deepseek's 15 LOW concerns were counted and not checked, as for every lane but Fable. Fable's unique-LOW figure is still not comparable with the others (see existing-clusters.md).
- Set A recomputed from existing-clusters.md before adding deepseek: 76 clusters, HIGH 11, MEDIUM 31, LOW 34, as stated there.
