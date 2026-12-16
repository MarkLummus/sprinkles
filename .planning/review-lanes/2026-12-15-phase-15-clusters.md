# Phase 15 plan review: clusters of confirmed findings across ten lanes

Source: the ten verdict-*.md tables in this folder. Only rows with verdict `confirmed` are used (129 rows:
astra63 30, carbon 13, deepseek 3, ergo 19, fable 13, glm 4, kimi 23, minimax 4, neon 14, qwen 6).
Partial and refuted rows are left out, also where they touch the same point. Nothing was re-verified
against the code; this is a matching of the checkers' tables only.

Reading the lines:
- `K01` to `K69` are cluster ids. Kimi's own row ids also start with K; they always follow `KIMI:`.
- Severity of a cluster is the highest checker severity on any of its rows. (H), (M), (L) is the checker's
  severity on that row.
- Four rows state two defects each and are split into parts a and b: ASTRA63:X39, CARBON:C14, CARBON:C15,
  ERGO:E19. A part carries its row's severity, except CARBON:C15b, written `(-)`: the checker's HIGH on C15
  is argued for the second press only, so the part about a write already under way adds no severity to K11.
  With the four splits the 129 rows make 133 memberships.
- `unique` marks a cluster with confirmed rows from one lane only.

## HIGH (7)

- K01 | 15-02 reads a built sw.js that its wave 1 worktree cannot build | 15-02 | HIGH | ASTRA63:X5(H), CARBON:C3(M), FABLE:F3(M), GLM:G2(M), KIMI:K4(H), NEON:N3(H), QWEN:Q2(M)
- K02 | /probe.html is redirected to /probe and answered with the app page | 15-02, 15-04 | HIGH | ASTRA63:X6(H) | unique
- K03 | Row 26 cannot reach the new build after the session runs out | 15-10 | HIGH | ASTRA63:X35(H), DEEPSEEK:DS13(H), FABLE:F9(H), NEON:N27(H), QWEN:Q8(H)
- K04 | Update pressed in a first-visit tab that was never controlled does nothing and times out | 15-07 | HIGH | ASTRA63:X26(H), CARBON:C14b(M), MINIMAX:MM3(H)
- K05 | After a failed draft write the record is gone, so a second Update press reloads | 15-07 | HIGH | ASTRA63:X24(M), CARBON:C15a(H), ERGO:E19b(M), KIMI:K26(H)
- K06 | No spike row signs in through an installed worker (rows 12 and 13 are answered from the precache) | 15-05 | HIGH | CARBON:C9(H), NEON:N13(M)
- K07 | A failed spike deploy prints production names and the production placeholder hint | 15-02 | HIGH | DEEPSEEK:DS2(M), ERGO:E4(H)

## MEDIUM (35)

- K08 | BarButton stills with no data-state rule fail the board check | 15-03 | MEDIUM | ASTRA63:X9(M), CARBON:C5(M), ERGO:E7(M), KIMI:K9(M), MINIMAX:MM6(M), NEON:N6(M)
- K09 | A sixth @media block breaks shell.test.js pins the plan does not name | 15-03 | MEDIUM | CARBON:C7(M), ERGO:E9(M), KIMI:K12(L), MINIMAX:MM7(M), NEON:N7(M)
- K10 | saveDraft resolving false counts as a successful flush | 15-07 | MEDIUM | ASTRA63:X22(M), ERGO:E19a(M), KIMI:K24(M)
- K11 | A write the debounce already started is not awaited by the flush | 15-07 | MEDIUM | ERGO:E18(M), FABLE:F7(M), KIMI:K25(M), NEON:N18(M), CARBON:C15b(-)
- K12 | Two-argument useSyncExternalStore breaks the Shell tests | 15-07 | MEDIUM | CARBON:C13(M), ERGO:E21(L), KIMI:K27(M), NEON:N17(M)
- K13 | Task 1's walk needs the visibilitychange listener that Task 2 adds | 15-07 | MEDIUM | ASTRA63:X27(L), FABLE:F6(M)
- K14 | Focusing #what-stays does not scroll it under the bar | 15-08 | MEDIUM | ASTRA63:X29(M), CARBON:C16(M)
- K15 | readDevice is unguarded for node tests (no matchMedia, getter-only navigator) | 15-08, 15-09 | MEDIUM | ASTRA63:X31(L), CARBON:C20(L), NEON:N25(M)
- K16 | Chromium keeps Google's vendor, so the Safari-tab state and the advice cannot show there | 15-08, 15-09 | MEDIUM | CARBON:C17(L), ERGO:E26(L), NEON:N22(M)
- K17 | Words Mark changes at decision 12 fail the comparison with the fixed board | 15-09 | MEDIUM | ASTRA63:X34(L), KIMI:K33(M), NEON:N26(M)
- K18 | Row 26 opens the policy page "from Places", where it is not listed | 15-10 | MEDIUM | ASTRA63:X39a(M), ERGO:E31(M), KIMI:K36(M)
- K19 | Row 22 presses a second link that may be absent; row 23 reads a tab no step opened | 15-10 | MEDIUM | ASTRA63:X39b(M), KIMI:K39(M)
- K20 | 15-check.sh uses the npm form recorded as hanging in linked worktrees | 15-10 | MEDIUM | CARBON:C21(M), ERGO:E30(L), FABLE:F10(L), QWEN:Q9(M)
- K21 | /notebook/new redirects to the Notebook in a fresh context | 15-12 | MEDIUM | ASTRA63:X44(M), ERGO:E35(L), NEON:N32(M)
- K22 | At 1366 the tasting opener is Home's link, not a control on the batch row | 15-12 | MEDIUM | ASTRA63:X46(L), NEON:N31(M)
- K23 | The pens walk can pass without the flush (press lands after the debounce) | 15-12 | MEDIUM | ERGO:E38(M), FABLE:F15(M)
- K24 | The revoke run uses the application revoke, not the SIGN-06 path, and does not record it | 15-05 | MEDIUM | GLM:G4(M), QWEN:Q4(M)
- K25 | Under `require` nothing is built and OFFL-03 is not reworded | 15-06 | MEDIUM | ASTRA63:X19(M), ERGO:E16(M)
- K26 | Under `hold` roadmap success criterion 3 stays unchanged | 15-06 | MEDIUM | ERGO:E17(L), KIMI:K21(M)
- K27 | Rows 8 and 10 leave out the paste of the readings | 15-05 | MEDIUM | ASTRA63:X17(M), KIMI:K16(M)
- K28 | Nobody is named to push main before the spike deploys | 15-04 | MEDIUM | GLM:G3(L), KIMI:K13(M)
- K29 | The offline walk reloads once first, so it does not prove "after one visit" | 15-01 | MEDIUM | ASTRA63:X2(M) | unique
- K30 | No test drives a refused precache response through the built worker | 15-01 | MEDIUM | ASTRA63:X4(M) | unique
- K31 | The Home Screen app's sign-in is never observed if it opens already signed in | 15-05 | MEDIUM | ASTRA63:X13(M) | unique
- K32 | The probe's Read manifest can be answered from the precache | 15-05 | MEDIUM | ASTRA63:X14(M) | unique
- K33 | An iPad narrower than 724 is told to tap Export and Import, which the bar hides | 15-09 | MEDIUM | ASTRA63:X32(M) | unique
- K34 | "Safe to deploy" can be said after the iPad pen check failed | 15-10 | MEDIUM | ASTRA63:X36(M) | unique
- K35 | Teardown needs readings quoted, not a pass | 15-11 | MEDIUM | ASTRA63:X41(M) | unique
- K36 | workbox-window stops hearing updates after the first one found past 60 s | 15-07 | MEDIUM | CARBON:C14a(M) | unique
- K37 | The local probe walk skips Read again and Register worker | 15-04 | MEDIUM | ERGO:E10(M) | unique
- K38 | Only SUMMARY prose keeps an un-spiked worker off sprinkl.es (no gate in the deploy) | 15-01, 15-02 | MEDIUM | FABLE:F2(M) | unique
- K39 | Row 24 signs in from a private window, where no worker is installed | 15-10 | MEDIUM | FABLE:F11(M) | unique
- K40 | After the session lapses no app route reaches the login, and T-15-21 says the opposite | cross-plan (15-07) | MEDIUM | FABLE:F17(M) | unique
- K41 | Row 29 says to delete "Sprinkles spike", but the icon is named "Sprinkles" | 15-11 | MEDIUM | KIMI:K42(M) | unique
- K42 | No browser installs a build marked by markNextBuild before the device row | 15-12 | MEDIUM | KIMI:K45(M) | unique

## LOW (27)

- K43 | The Hover still's tag differs from the board's | 15-03 | LOW | CARBON:C6(L), KIMI:K10(L)
- K44 | The Keychain command lacks -U | 15-04 | LOW | CARBON:C8(L), ERGO:E11(L), NEON:N10(L)
- K45 | "Seven main targets" is the wrong count and the URL pins are not named | 15-02 | LOW | ERGO:E6(L), MINIMAX:MM4(L)
- K46 | The four storage states cannot all run under the one iPad Safari user agent | 15-08 | LOW | GLM:G7(L), QWEN:Q7(L)
- K47 | The teardown check greps a heading that already exists | 15-11 | LOW | ASTRA63:X43(L), KIMI:K43(L)
- K48 | Task 1 wants a passing no-www test while outsideTargets ignores the parameters | 15-02 | LOW | ASTRA63:X8(L) | unique
- K49 | The `widen` answer leaves 15-02's Keychain pin in deploy.test.mjs | 15-04 | LOW | ASTRA63:X11(L) | unique
- K50 | Rows wait a fixed 20 minutes though the session set may be longer | 15-04, 15-05, 15-10 | LOW | ASTRA63:X12(L) | unique
- K51 | The advice says a file brings everything across, but kept drafts are not in the export | 15-09 | LOW | ASTRA63:X33(L) | unique
- K52 | "Every route kind, two engines" overclaims what the rows and walks cover | 15-10 | LOW | ASTRA63:X38(L) | unique
- K53 | The teardown row leaves the worker and cache in ordinary browser tabs | 15-11 | LOW | ASTRA63:X42(L) | unique
- K54 | The starter Worker is deployed before workers.dev is turned off | 15-04 | LOW | DEEPSEEK:DS4(L) | unique
- K55 | "Cache unchanged" is wrong after an install that fails partway | 15-01 | LOW | ERGO:E1(L) | unique
- K56 | The safe-to-deploy statement leaves out the run-out update() result | 15-05 | LOW | ERGO:E15(L) | unique
- K57 | A and AAAA reads do not prove a leftover TXT record gone | 15-11 | LOW | ERGO:E34(L) | unique
- K58 | onNeedRefresh fires twice for a later update | 15-01 | LOW | FABLE:F1(L) | unique
- K59 | "Nothing takes over" is wrong for the timeout case | 15-07 | LOW | FABLE:F8(L) | unique
- K60 | The deploy scripts are edited again in wave 7 with unit tests only | 15-11 | LOW | FABLE:F13(L) | unique
- K61 | Teardown is not gated on the production rows | 15-11 | LOW | FABLE:F14(L) | unique
- K62 | The fake Keychain returns the account id as the spike token and the tests do not notice | 15-02 | LOW | KIMI:K6(L) | unique
- K63 | The spike's own Access settings are never read back | 15-04 | LOW | KIMI:K14(L) | unique
- K64 | Full Access redirect URLs are recorded and not cleaned | 15-05 | LOW | KIMI:K18(L) | unique
- K65 | The manifest evidence is a credentialed fetch, not iOS's own retrieval | 15-05 | LOW | KIMI:K19(L) | unique
- K66 | The row check cannot see a real token and does not read 15-SPIKE.md | 15-06 | LOW | KIMI:K23(L) | unique
- K67 | persisted() without persist() reads "No answer" | 15-08 | LOW | KIMI:K31(L) | unique
- K68 | --next-build with --placeholder silently drops the flag | 15-12 | LOW | NEON:N34(L) | unique
- K69 | The main-only gate for spike builds is never put to Mark | 15-02, 15-04 | LOW | QWEN:Q3(L) | unique

## Counts

69 clusters: 7 HIGH, 35 MEDIUM, 27 LOW. 32 are shared by two or more lanes, 37 are unique to one lane
(1 HIGH, 14 MEDIUM, 22 LOW).

| lane | confirmed rows | clusters it is in | unique HIGH | unique MEDIUM | unique LOW |
|------|----------------|-------------------|-------------|---------------|------------|
| astra63 | 30 | 31 | 1 | 7 | 6 |
| carbon | 13 | 15 | 0 | 1 | 0 |
| deepseek | 3 | 3 | 0 | 0 | 1 |
| ergo | 19 | 20 | 0 | 1 | 3 |
| fable | 13 | 13 | 0 | 3 | 4 |
| glm | 4 | 4 | 0 | 0 | 0 |
| kimi | 23 | 23 | 0 | 2 | 6 |
| minimax | 4 | 4 | 0 | 0 | 0 |
| neon | 14 | 14 | 0 | 0 | 1 |
| qwen | 6 | 6 | 0 | 0 | 1 |
| total | 129 | 133 | 1 | 14 | 22 |

"Clusters it is in" is above "confirmed rows" for astra63 (X39), carbon (C14, C15) and ergo (E19) because
of the split rows.

## Matches I was unsure about (10)

Each was resolved by keeping the clusters separate, as instructed, except 9 (left merged).

Would change a HIGH or MEDIUM count:
1. K36: exists only because CARBON:C14 is split. Unsplit, carbon has 0 unique MEDIUM and there are 34 MEDIUM clusters.
2. K11: if CARBON:C15's HIGH is carried into its part b, K11 becomes HIGH (8 HIGH, 34 MEDIUM). No unique count moves.
3. K39 (FABLE:F11, row 24 in 15-10) against K06 (rows 12 and 13 in 15-05): same mechanism (app routes come
   from the precache, so no sign-in passes through an installed worker), different row and plan. Merged,
   fable's unique MEDIUM drops from 3 to 2.
4. K40 (FABLE:F17) against K03 (row 26): same run-out mechanism; F17 is about the product behaviour and the
   threat register's wording, K03 about a device row that cannot pass. Merged, fable's unique MEDIUM drops by 1.
5. K31 (ASTRA63:X13, sign-in inside the Home Screen app) against K06: both are a spike sign-in that is never
   observed, in different rows for different D-01 items. Merged, astra63's unique MEDIUM drops by 1.
6. K32 (ASTRA63:X14, precache answers the manifest read) against K65 (KIMI:K19, the read is a credentialed
   fetch, not iOS's): same instrument and conclusion, different cause. Merged, one MEDIUM cluster shared by
   two lanes: astra63's unique MEDIUM drops by 1, kimi's unique LOW by 1.
7. K35 (ASTRA63:X41, teardown not gated on a pass of the spike rows) against K61 (FABLE:F14, teardown not
   gated on the production rows). Merged, astra63's unique MEDIUM drops by 1, fable's unique LOW by 1.

LOW only, or no count moves:
8. K57 (ERGO:E34, leftover TXT record) against K47: ASTRA63:X43's claim also says the close reads "gone"
   while a record still answers. Merged, ergo's unique LOW drops by 1.
9. K27: ASTRA63:X17 also says row 12 assumes a probe tab that row 8 closed. Kimi raised that too, but as a
   partial row (K15), so it is not counted. Left unsplit; split, astra63 gains one more unique cluster.
10. K16 (vendor stand-in missing in Chromium) against K46 (which user agent each storage state runs under):
    GLM:G7 names both. Merged, one LOW cluster fewer; no unique count moves.

Worst case for the unique MEDIUM counts if every doubtful pair above is merged or unsplit: astra63 4,
carbon 0, ergo 1, fable 1, kimi 2.

## Notes on the tables

- All ten tables were readable and each header count of confirmed rows matched the rows found.
- The checkers did not use one severity scale: minimax's and neon's verdicts state their own rules, and the
  same defect is rated differently across lanes (K01: HIGH in 3 tables, MEDIUM in 4; K12: LOW to MEDIUM).
  The cluster severity is the highest of these, as instructed, so K01, K04, K05, K06 and K07 are HIGH on the
  word of some of their checkers, not all.
- Points that a lane raised but its checker scored partial are not in the clusters, so a cluster marked
  unique may still have been raised, less well, by another lane (examples: K62 by astra63, ergo, minimax
  and neon; K55 by astra63 and kimi; K58 by carbon; K39 by astra63 and kimi; K61 by ergo; K67 by astra63
  and neon).
- Carbon's table has no row C23 (ids run C1 to C26, 25 rows).
