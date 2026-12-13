# Phase 16 review: uniqueness of confirmed findings per reviewer

Built by Bishop on 2026-12-13 from the eight verdict tables in this folder (verdict-fable.md left out).
A matching job only: no finding was re-verified against the code.

Row ids: A63 = Astra 6.3 (X rows), A = old Astra (A rows), N = Neon, C = Carbon, E = Ergo, Q = Qwen, G = GLM,
F2 = Fable (R rows from its table; NF6 to NF13 are rows 6 to 13 of its "New findings: true" table, which are not
in its main table. Rows 1 to 5 of that table restate R27, R23, R1, R10, R4 and are not counted twice).
The letter in brackets after a row id is the checker's severity for that row.

Only rows with verdict confirmed are used ("confirmed (probe)", "confirmed (read, not run)" and
"confirmed (not measured here)" count as confirmed). Partial and refuted rows are left out. The checker's own
"found while checking" notes in the Astra, Neon and GLM files are not reviewer findings and are left out.

Cluster severity is the highest checker severity among the rows of the lanes in the set. It is given for Set A;
where Set B differs it is shown as "B: ...". "A only" and "B only" mark clusters that exist in one set only.

## Clusters (79 across all eight lanes)

- K01 | product-requirements files still say storage is open | 16-01 | MEDIUM | A63:X2(M), C:C1(M)
- K02 | PROJECT.md line 88 still calls storage open | 16-01 | LOW | N:N1(L)
- K03 | Register reads Settled before Mark approves | 16-01 | LOW | A63:X3(L), A:A2(L), F2:NF13(L)
- K04 | file-number option not carried through later plans (version 1 hardcoded) | 16-01,16-06 | LOW | A:A13(L), N:N2(L), F2:R1(L)
- K05 | table-per-kind option forces a replan (and choices given to Claude go to Mark) | 16-01 | MEDIUM | E:E1(M), Q:Q2(M)
- K06 | Main-checkout install is not the lockfile-proven one; verify checks existence only | 16-02 | MEDIUM | A63:X4(L), A:A3(M), N:N3(M), F2:R4(L)
- K07 | No-install-script claim reads two direct packages only | 16-02 | LOW | A63:X5(L), A:A4(L)
- K08 | Export-identical upgrade test fails on exportedAt | 16-03 | LOW | A63:X8(L), E:E4(L)
- K09 | Upgrade 10 to 11 is one-way, fix-forward only | 16-03 | LOW | F2:R6(L)
- K10 | Prohibition 'only repository.js imports idb' is false at HEAD | 16-03 | LOW | F2:NF9(L)
- K11 | seedIfEmpty check-then-write race across tabs | 16-03 | LOW | F2:NF10(L)
- K12 | Raw button in BarList fails the tabindex scan | 16-04 | HIGH | A63:X10(M), N:N7(H), C:C6(M), E:E5(M)
- K13 | Board runner is WebKit only, cannot back two-engine claims | 16-04,16-16 | MEDIUM (A only) | A63:X11(M)
- K14 | Escape on the Tools list also reaches the pen listener | 16-04 | MEDIUM (A only) | A63:X12(M)
- K15 | Search-is-current still is a link, breaks ComponentsPage.test | 16-04 | MEDIUM | C:C7(M)
- K16 | Live Bar list Search row has no stated target | 16-04 | LOW | F2:NF11(L)
- K17 | MIGRATE PASS on a declined prompt | 16-05 | MEDIUM | A63:X13(M), A:A9(M), C:C10(M)
- K18 | Failed migration does not roll back earlier ones (pattern overstated) | 16-05,16-13 | LOW | A63:X15(L), A:A34(L)
- K19 | Bundled node_modules (jose) outside the staged digest, no gate | 16-05 | MEDIUM | A63:X16(M), F2:R9(M)
- K20 | Fake deploy harness labels and git-show fixture do not fit the new gates | 16-05 | LOW | E:E6(L)
- K21 | Config gate freezes every deploy from wave 1 to 16-14, no hotfix path | 16-05,16-06 | MEDIUM | Q:Q4(M), G:G4(M)
- K22 | cf.mjs admits any single SELECT or PRAGMA | 16-05 | LOW | F2:NF7(L)
- K23 | deploy-bundle test spawns real wrangler in the default suite | 16-05 | LOW | F2:NF8(L)
- K24 | Task 1 uses env.DB before Task 2 adds the D1 binding | 16-06 | MEDIUM | A63:X18(M), A:A12(L), N:N12(M), C:C13(L)
- K25 | Shape pin compares constants, blind to an unversioned shape change | 16-06 | LOW (A only) | A63:X20(L)
- K26 | Shape pin message wrong for a STORE_SCHEMA_VERSION change | 16-06 | LOW | E:E8(L)
- K27 | records_by_seq index is not unique | 16-06 | LOW | A63:X21(L), F2:R10(L)
- K28 | Header '0': 400 by the rule, 426 by the test | 16-07 | MEDIUM (B: LOW) | A63:X22(M), A:A14(L), F2:R11(L)
- K29 | Header ' 1' is trimmed before the handler | 16-07 | LOW | A63:X23(L), A:A15(L)
- K30 | Existing route test pins 404 for /api | 16-07 | LOW (A only) | A63:X24(L)
- K31 | 'No makers row' test cannot show that no query ran | 16-07 | LOW (A only) | A63:X26(L)
- K32 | D1 failure has no JSON no-store answer | 16-07 | LOW (B only) | A:A17(L)
- K33 | seq 0 / total 0 state test goes red once 16-08 seeds | 16-07,16-08 | MEDIUM | A63:X27(M), A:A20(L), N:N14(M), E:E10(M)
- K34 | Every verify failure is one silent 403, nothing logged | 16-07,16-09 | MEDIUM | G:G10(M), F2:R13(M)
- K35 | Maker INSERT on every request against 'issues no write' | 16-08 | MEDIUM (A only) | A63:X29(M)
- K36 | Seed drops addedIn, a later seed cannot give the next seq | 16-08 | MEDIUM | A63:X30(M), A:A18(M), C:C16(M)
- K37 | 'Above 45 records needs chunking' contradicts the research | 16-08 | LOW (A only) | A63:X31(L)
- K38 | validateStoreFile checks shape only before the replace | 16-09 | HIGH | A63:X32(H), A:A21(H), C:C18(M), E:E13(L)
- K39 | Paging loop trusts next: no total, cursor or unique-key check | 16-09 | MEDIUM | A63:X33(M), A:A22(M), N:N19(L)
- K40 | Page-2 failure test has no second page | 16-09,16-17 | LOW | A63:X35(L), A:A43(L)
- K41 | Network gate cannot see calls made through fetchFn | 16-09 | MEDIUM | A63:X37(M), A:A24(M), F2:R14(M)
- K42 | Stalled request has no timeout | 16-09 | LOW (B only) | A:A23(L)
- K43 | 10 s service-worker wait where workers are blocked | 16-09,16-17 | LOW | N:N21(L), C:C20(L), Q:Q9(L)
- K44 | Panel's policy link leads back to the panel | 16-10,16-17 | HIGH | A63:X38(H), A:A25(M), N:N23(H), C:C22(H), G:G2(M), F2:R17(H)
- K45 | Places stays with no nav, Tab throws | 16-10 | HIGH | A63:X39(H), N:N22(H)
- K46 | Dev config assets path wrong under worker-dev | 16-10 | LOW | A63:X40(L), A:A27(L), F2:NF6(L)
- K47 | No local dev or preview serving past the panel | 16-10,16-09,16-17 | HIGH | A63:X41(M), A:A28(M), N:N25(M), G:G3(H), F2:R18(H)
- K48 | Shell's kept-edit name stale after the replace | 16-10 | LOW | A63:X42(L), N:N24(L)
- K49 | components-ring.test.js breaks the suite | 16-10 | HIGH | C:C21(H), F2:R15(H)
- K50 | useFirstCopy default with no provider is unstated | 16-10 | LOW | Q:Q10(L)
- K51 | Waiting count never refreshes on a Save (storeRevision) | 16-03,16-11 | HIGH | A63:X44(H), A:A29(M), N:N4(H), C:C4(H), E:E16(H), F2:R19(H)
- K52 | DeviceStateProvider mount point not said | 16-11 | LOW (B only) | A:A30(L)
- K53 | Update through take() skips the shared busy and refusal notice | 16-11,16-17 | MEDIUM | A63:X46(M), A:A31(M), E:E17(M), E:E24(M)
- K54 | Behind state is not remembered offline | 16-11 | LOW | A63:X47(L), F2:NF12(L)
- K55 | Status item shows below 724 | 16-11,16-12 | MEDIUM | C:C26(M), E:E18(M)
- K56 | One polite region, no precedence (16-17 lacks Shell.jsx) | 16-10,16-11,16-17 | HIGH | A63:X72(M), N:N27(M), C:C23(H)
- K57 | Existing fly-out tests pin Import and Export as buttons at 1024 | 16-12 | MEDIUM (A only) | A63:X49(M)
- K58 | Import from Tools skips the chooseImportFile guards | 16-12 | MEDIUM | A63:X50(M), A:A32(M)
- K59 | Hidden second phrase checked by no screen reader | 16-12 | LOW | G:G13(L)
- K60 | --old-profile reload keeps the old build | 16-13 | MEDIUM | A63:X53(M), A:A33(M), N:N31(M), E:E20(M), Q:Q13(M), G:G14(M), F2:R21(M)
- K61 | Nothing shows the app 'says so' on a failed upgrade | 16-13 | MEDIUM (A only) | A63:X56(M)
- K62 | Existing database named sprinkles adopted by name | 16-14 | LOW (A only) | A63:X57(L)
- K63 | Export row expects 'a file named for today' | 16-14 | MEDIUM | A63:X58(M), N:N32(M), F2:R22(M)
- K64 | Export gate: copies not devices, drafts not in the file | 16-14,16-03 | MEDIUM (B: LOW) | A63:X59(M), F2:R5(L)
- K65 | A phone cannot export | 16-14 | MEDIUM (A only) | A63:X60(M)
- K66 | Mark's exported answer never written to 16-RECORD.md | 16-14 | MEDIUM (B: LOW) | A63:X61(M), A:A36(L)
- K67 | AUD tag row has no cross-check, wrong tag found after deploy | 16-14 | LOW | Q:Q14(L)
- K68 | d1 create with no location or jurisdiction | 16-14,16-05 | MEDIUM | F2:R23(M)
- K69 | Hosted device rows skip the Update step from the Phase 15 build | 16-15 | HIGH (A only) | A63:X63(H)
- K70 | A1 has no row or query | 16-15 | LOW | A63:X65(L), A:A39(L), N:N34(L), C:C33(L)
- K71 | Median CPU figure does not answer A5 | 16-15 | LOW | A63:X66(L), A:A40(L)
- K72 | 16-check.sh drops Phase 15 checks (policy conformance orphaned) | 16-15,16-10,16-12 | MEDIUM | A63:X67(M), A:A41(M), N:N35(M), C:C32(M), F2:R20(M), F2:R16(M)
- K73 | Record checks test that text exists only | 16-15 | LOW (A only) | A63:X68(L)
- K74 | check-api-inside shows a 400, no scripted inside request | 16-15 | MEDIUM | Q:Q15(M)
- K75 | Link name drops 'This device' | 16-16 | MEDIUM | A63:X69(M), N:N39(M), F2:R26(M)
- K76 | Second-phrase span adds a flex gap | 16-16 | HIGH | A63:X70(L), N:N38(H), C:C35(M)
- K77 | /components gets no specimen of the second prop | 16-16 | LOW (A only) | A63:X71(L)
- K78 | Reload between commit and Start skips Ready | 16-17 | LOW (A only) | A63:X73(L)
- K79 | Lapsed sign-in is a dead end on Try again | 16-17,16-09 | HIGH | A:A42(M), F2:R27(H)

## Set A (Astra 6.3, Neon, Carbon, Ergo, Qwen, GLM, Fable)

Clusters: 76 (HIGH 11, MEDIUM 31, LOW 34)

| lane | confirmed rows | clusters it is in | unique HIGH | unique MEDIUM | unique LOW | unique total |
|---|---|---|---|---|---|---|
| Astra 6.3 | 53 | 53 | 1 | 8 | 13 | 22 |
| Neon | 20 | 20 | 0 | 0 | 1 | 1 |
| Carbon | 16 | 16 | 0 | 1 | 0 | 1 |
| Ergo | 12 | 11 | 0 | 0 | 2 | 2 |
| Qwen | 7 | 7 | 0 | 1 | 2 | 3 |
| GLM | 6 | 6 | 0 | 0 | 1 | 1 |
| Fable | 28 | 27 | 1 | 1 | 6 | 8 |

- Astra 6.3 unique HIGH: K69 Hosted device rows skip the Update step from the Phase 15 build
- Astra 6.3 unique MEDIUM: K13 Board runner is WebKit only, cannot back two-engine claims; K14 Escape on the Tools list also reaches the pen listener; K35 Maker INSERT on every request against 'issues no write'; K57 Existing fly-out tests pin Import and Export as buttons at 1024; K58 Import from Tools skips the chooseImportFile guards; K61 Nothing shows the app 'says so' on a failed upgrade; K65 A phone cannot export; K66 Mark's exported answer never written to 16-RECORD.md
- Astra 6.3 unique LOW: K07 No-install-script claim reads two direct packages only; K18 Failed migration does not roll back earlier ones (pattern overstated); K25 Shape pin compares constants, blind to an unversioned shape change; K29 Header ' 1' is trimmed before the handler; K30 Existing route test pins 404 for /api; K31 'No makers row' test cannot show that no query ran; K37 'Above 45 records needs chunking' contradicts the research; K40 Page-2 failure test has no second page; K62 Existing database named sprinkles adopted by name; K71 Median CPU figure does not answer A5; K73 Record checks test that text exists only; K77 /components gets no specimen of the second prop; K78 Reload between commit and Start skips Ready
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
- Fable unique HIGH: K79 Lapsed sign-in is a dead end on Try again
- Fable unique MEDIUM: K68 d1 create with no location or jurisdiction
- Fable unique LOW: K09 Upgrade 10 to 11 is one-way, fix-forward only; K10 Prohibition 'only repository.js imports idb' is false at HEAD; K11 seedIfEmpty check-then-write race across tabs; K16 Live Bar list Search row has no stated target; K22 cf.mjs admits any single SELECT or PRAGMA; K23 deploy-bundle test spawns real wrangler in the default suite

## Set B (old Astra in place of Astra 6.3; old Astra's row only)

Clusters: 64 (HIGH 10, MEDIUM 22, LOW 32)

| lane | confirmed rows | clusters it is in | unique HIGH | unique MEDIUM | unique LOW | unique total |
|---|---|---|---|---|---|---|
| old Astra | 30 | 30 | 0 | 1 | 9 | 10 |

- old Astra unique HIGH: none
- old Astra unique MEDIUM: K58 Import from Tools skips the chooseImportFile guards
- old Astra unique LOW: K07 No-install-script claim reads two direct packages only; K18 Failed migration does not roll back earlier ones (pattern overstated); K29 Header ' 1' is trimmed before the handler; K32 D1 failure has no JSON no-store answer; K40 Page-2 failure test has no second page; K42 Stalled request has no timeout; K52 DeviceStateProvider mount point not said; K66 Mark's exported answer never written to 16-RECORD.md; K71 Median CPU figure does not answer A5

## Matching calls I was unsure about (9)

1. K01 and K02 kept separate: N1 is PROJECT.md line 88, X2 and C1 are the product-requirements files. Merged, Neon has no unique cluster.
2. K05 merged: E1 (choices given to Claude go to Mark, and table-per-kind needs a replan) with Q2 (table-per-kind voids later plans). Split, Ergo and Qwen each gain one unique MEDIUM.
3. K06 merged: R4 (verify checks existence, not versions) with the install rows; X4's evidence cites the same line. Split, Fable gains one unique LOW.
4. K25 and K26 kept separate: both about the shape pin, different defects (blind to an unversioned change; wrong message). Merged, Astra 6.3 and Ergo each lose one unique LOW.
5. K34 and K67 kept separate: Q14 is the provisioning row's missing cross-check, G10 and R13 are the silent 403. Merged, Qwen loses one unique LOW.
6. K56 merged: C23 is the wider form (16-17 has no Shell.jsx in its files) of X72 and N27 (no precedence in the one polite region). Split, Carbon gains one unique HIGH and the X72/N27 cluster is MEDIUM.
7. K64 merged: R5 (drafts not in the export, row does not say) with X59 (copies not devices, and nothing of drafts). Split, Astra 6.3 gains one unique MEDIUM and Fable one unique LOW.
8. K72 merged: R16 (policy conformance orphaned) with the dropped-checks rows; A41, N35 and C32 state the same point inside their one row. Split, Fable would show one unique MEDIUM that Neon and Carbon also hold.
9. K60 and K69 kept separate: same service-worker mechanism, but K60 is the 16-13 walk step (fails loudly) and K69 is the 16-15 hosted device rows (Mark's devices fail at the second step); the Fable verdict's Part 2 also lists them as two findings. Merged, Astra 6.3 has no unique HIGH and the cluster is HIGH for all seven lanes that hold K60.

## Notes on the inputs

- Every verdict table has the checker-severity column. My confirmed counts match each file's stated count (53, 30, 20, 16, 12, 7, 6, 20).
- Only the Fable file has reviewer findings under the table. They carry a severity but no verdict column (the heading says "true"); I took that as confirmed. All eight that are not in its main table are LOW, and five of Fable's six unique LOW clusters come from them. The other lanes' LOW concerns were counted and not checked, so Fable's unique-LOW figure is not comparable with theirs.
- Ergo has two rows in K53 (E17, E24) and Fable two in K72 (R16, R20), so their cluster counts are one below their row counts.
- Three clusters change severity between the sets because the Astra row carrying the higher severity changes: K28, K64, K66.

