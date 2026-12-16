# Phase 17 review: clusters of confirmed findings across the ten lanes

Built by Bishop on 2026-12-16 from the eight-lane list (.planning/review-lanes/2026-12-15-phase-17-clusters.md, K01 to K89) and two more verdict tables for the same plans at fd079163: /private/tmp/claude-501/s/603611489468/scratchpad/p17/run/verdict-kimi.md and verdict-minimax.md in the same folder. Matching only: nothing was re-verified against the code.

Rules applied (those of the eight-lane list, unchanged):
- Only rows whose verdict is confirmed (202 rows: astra63 45, carbon 30, deepseek 15, ergo 18, fable 19, glm 4, neon 25, qwen 4, kimi 33, minimax 9). Partial and refuted rows are left out.
- Each row has one home cluster. A row that names a second, separable defect is also listed in that defect's cluster with a leading "+".
- A "+" row blocks uniqueness (that reviewer did find it) but does not set the cluster severity; severity is the highest checker severity of the home rows. K30, K91 and K95 have "+" rows only and take those rows' severity.
- Unique: only one lane has a row (home or "+") in the cluster.
- The eight lanes' rows stand as they were. The new lanes' rows are appended to the lanes column, written KIMI:K13(H) and MINIMAX:MM3(M) so a Kimi row id is never read as a cluster id. In the unique column and the counts table the two lanes are kimi and minimax.
- New clusters are K90 to K98.

## Clusters

- K01 | Save-over on a version with a child not refused on the device (CLASH-03 child half) | 17-01 | HIGH | astra63:X3(H) | unique: astra63
- K02 | A version's own Sheet code can change through sync (store and pull check other ids only) | 17-01, 17-06 | MEDIUM | astra63:X4(L), neon:N3(L), deepseek:DS1(M), ergo:E2(M), KIMI:K3(M)
- K03 | Parent fields and createdAt of a stored version not held fixed at the store | 17-01 | LOW | ergo:E3(L), +deepseek:DS1(M), +KIMI:K3(M)
- K04 | Store accepts a new version without checking its recipe or parent exists | 17-01 | LOW | deepseek:DS2(L) | unique: deepseek
- K05 | decidePulled applies a record the device lacks before it checks the guard | 17-01 | HIGH | carbon:C1(H), fable:R5(L)
- K06 | madeFrom never validated before a D-11 restore or D-17 kept copy writes it | 17-01 | MEDIUM | carbon:C2(M), neon:N2(M), KIMI:K15(M)
- K07 | Batch part clash: store keeps its other part, device never gets the stored body | 17-01, 17-05, 17-06 | HIGH | astra63:X16(H), neon:N4(H), fable:R1(H)
- K08 | Precedence test rows contradict the offline exception | 17-02 | LOW | astra63:X5(L), KIMI:K6(L)
- K09 | Failed run with nothing waiting reads "Couldn't send 0 changes" | 17-02 | MEDIUM | astra63:X6(M), carbon:C4(M), neon:N5(M), KIMI:K8(M)
- K10 | Undrawn entry words reach Mark's look row only after the deploy | 17-02, 17-16 | MEDIUM | deepseek:DS5(M), ergo:E33(M)
- K11 | "Up to date." said after every ordinary save (1 s debounce) | 17-02, 17-10, 17-13 | MEDIUM | carbon:C30(M), KIMI:K39(M)
- K12 | Send now variant picked from raw waiting does not match the board state by state | 17-02 | MEDIUM | ergo:E4(M) | unique: ergo
- K13 | Entry words use the raw label ("v2") not "Version 2" | 17-02 | LOW | fable:R6(L) | unique: fable
- K14 | A device that joins later never receives older kept copies | 17-03 | HIGH | astra63:X7(M), carbon:C10(H), deepseek:DS6(H), fable:R8(M)
- K15 | central-scan ownerProblems scans records statements only | 17-03 | MEDIUM | carbon:C32(M), neon:N6(M)
- K16 | Rejecting D1 mock has no batch(), test passes on a TypeError | 17-03 | LOW | neon:N7(L) | unique: neon
- K17 | /api/changes deployable from wave 1 but the outside check gains it only in 17-16 | 17-03, 17-16 | LOW | deepseek:DS8(L) | unique: deepseek
- K18 | 17-05 changes Allow on /api/changes; 17-03's test file not listed | 17-05 | MEDIUM | astra63:X17(L), MINIMAX:MM1(M)
- K19 | Upgrade walk deep-equal fails once the new build syncs on open | 17-04 | MEDIUM | astra63:X11(M), carbon:C5(M)
- K20 | Store-list and length pins in db-upgrade-11.test.js left failing | 17-04 | LOW | astra63:X12(L) | unique: astra63
- K21 | Phase 16 gate scripts pin database version 11 and 'no status item', in no file list | 17-04, 17-16 | MEDIUM | ergo:E6(M), KIMI:K62(M), MINIMAX:MM29(M)
- K22 | Write batch guards only the sent record's rev (edit and batch, child or code can both commit) | 17-05 | HIGH | astra63:X13(H), neon:N9(M), neon:N12(L), fable:R4(H), KIMI:K13(H)
- K23 | D-11 restore CAS has no read-back, a miss does not roll the send back | 17-05 | MEDIUM | astra63:X14(M), carbon:C7(M), ergo:E8(M), +neon:N9(M), +KIMI:K13(H)
- K24 | "same" outcome not logged, a repeat is decided again as a clash | 17-05 | LOW | ergo:E7(L) | unique: ergo
- K25 | Race retry keyed on D1's error text, production wording untested | 17-05 | LOW | qwen:Q4(L), glm:G4(L), MINIMAX:MM10(L)
- K26 | Clear of an unknown or cleared id still steps makers.seq | 17-05 | LOW | carbon:C34(L), neon:N11(L), KIMI:K16(L)
- K27 | Cap of 50 changes or 100 clears passes D1's 100 bound parameters | 17-05 | LOW | carbon:C35(L) | unique: carbon
- K28 | applySent replaces the record with no pen guard (merged answer under an open pen) | 17-06, 17-12 | HIGH | astra63:X18(M), fable:R2(H)
- K29 | Held incoming not dropped and applyHeld skips the waiting-batch and rev checks (D-11 restore undone) | 17-06, 17-09 | HIGH | astra63:X19(M), carbon:C8(H), neon:N13(M), fable:R3(H), KIMI:K17(M)
- K30 | retrySetAside applies with no pen or waiting guard | 17-06 | MEDIUM | +astra63:X19(M), +carbon:C9(M)
- K31 | Unsent note never removed when the record later sends | 17-06 | MEDIUM | carbon:C9(M) | unique: carbon
- K32 | recordProblems on pull leaves out the parent and recipe reference gates | 17-06 | MEDIUM | astra63:X22(L), deepseek:DS15(M), fable:R13(L)
- K33 | Export change breaks export-shape tests outside the file list | 17-06 | MEDIUM | astra63:X23(L), neon:N15(M), KIMI:K21(M)
- K34 | Lost reply then another edit of the record: false clash with the maker's own save | 17-01, 17-06, 17-08 | MEDIUM | glm:G1(M), fable:R11(L), MINIMAX:MM2(M)
- K35 | Lost reply then a local revert is undone by the next pull | 17-08 | MEDIUM | astra63:X29(M) | unique: astra63
- K36 | Second save while a merged answer is in flight sends the old other part back | 17-08 | MEDIUM | astra63:X30(M) | unique: astra63
- K37 | A refused record the maker cannot fix is sent again at every run | 17-06 | LOW | fable:R12(L) | unique: fable
- K38 | Chaos wrapper cannot make delivered-twice or reordered sends | 17-07 | MEDIUM | astra63:X25(M), neon:N18(L)
- K39 | Shared contract holds shape cases only; the fake computes links itself and can drift | 17-01, 17-05, 17-07 | MEDIUM | astra63:X26(M), qwen:Q1(L), deepseek:DS18(M), fable:R14(L), MINIMAX:MM15(L)
- K40 | Nothing owns the envelope check of /api/changes answers | 17-07 | MEDIUM | astra63:X28(M), KIMI:K19(M)
- K41 | newWork stays true after a failed run, so the provider loops | 17-08, 17-13 | HIGH | astra63:X32(H), carbon:C11(H), KIMI:K25(H)
- K42 | Two devices cannot be made by two database names | 17-08 | LOW | astra63:X34(L) | unique: astra63
- K43 | Sending at 500 ms has nothing to notify subscribers (timer forbidden) | 17-08 | MEDIUM | astra63:X35(M), ergo:E17(M), fable:R15(M)
- K44 | getState not required to return a stable snapshot | 17-08 | LOW | deepseek:DS20(L), +fable:R15(M)
- K45 | "A version and its batches in one chunk" cannot hold with a cap of 10 | 17-08 | MEDIUM | neon:N21(L), KIMI:K27(M), MINIMAX:MM17(L)
- K46 | Result count on a partly refused send not pinned | 17-08 | LOW | ergo:E18(L) | unique: ergo
- K47 | To look at order is not the board's; notes have no seq | 17-06, 17-11 | LOW | astra63:X46(L), +ergo:E18(L)
- K48 | Provider calls repository.applyHeld directly, so the applied revision never rises | 17-08, 17-09 | HIGH | astra63:X37(M), carbon:C12(H), neon:N23(H), deepseek:DS21(H), KIMI:K26(H)
- K49 | A run that only holds raises no revision, pen notice never said | 17-12 | MEDIUM | astra63:X48(M) | unique: astra63
- K50 | Open-pen guard is per tab; a pull in another tab can land under a pen | 17-06, 17-09, 17-12, 17-13 | MEDIUM | ergo:E11(M) | unique: ergo
- K51 | "Keep every existing assertion" in Shell.behind.test.jsx cannot hold | 17-10 | MEDIUM | astra63:X39(M), carbon:C15(M), neon:N27(M), fable:R19(M), glm:G6(M), KIMI:K40(M)
- K52 | Under 724 the item is put in .shell__lead; the board has it in .shell__tools | 17-10 | HIGH | carbon:C13(H), neon:N25(H), ergo:E20(M), KIMI:K35(M)
- K53 | No second phrase under 724 drops the count from the link's name | 17-10, 17-15 | MEDIUM | astra63:X40(M), ergo:E21(M), +carbon:C13(H), +neon:N25(H)
- K54 | Header is not 68 at 320 for the longest phrases (board 112) | 17-10 | LOW | astra63:X41(L), ergo:E22(L), +neon:N25(H), KIMI:K36(L)
- K55 | Nothing redraws the bar when the connection drops (no offline listener) | 17-10, 17-13 | MEDIUM | astra63:X42(M), carbon:C45(L), neon:N28(L), deepseek:DS25(M), fable:R20(L), KIMI:K37(L)
- K56 | .shell__lead rule in the 723.98 block fails shell.test.js, not in the file list | 17-10 | MEDIUM | carbon:C14(M), neon:N26(M)
- K57 | Sign in again leaves without checking the draft flush succeeded | 17-11 | MEDIUM | astra63:X43(M), carbon:C48(M)
- K58 | withSignin cannot move without partsOf | 17-11 | LOW | astra63:X44(L), KIMI:K44(L)
- K59 | Focus and announcement after Send now (and focus after Clear) not planned | 17-02, 17-11, 17-15 | MEDIUM | astra63:X45(M), carbon:C17(M), neon:N31(M), ergo:E5(M), KIMI:K43(M)
- K60 | Foot policy link 32px gap cannot be drawn by the library | 17-11 | MEDIUM | carbon:C16(M) | unique: carbon
- K61 | Shell.behind.test.jsx:400,431 fail once Send now renders, not in 17-11 files | 17-11 | MEDIUM | carbon:C18(M), neon:N33(M), +KIMI:K40(M)
- K62 | Entry list 640 wide at every width, overflows below 724 | 17-11 | MEDIUM | neon:N32(M) | unique: neon
- K63 | Deploy note calls the first sending build safe while the clash holes are open | 17-11, 17-13 | MEDIUM | fable:R21(M) | unique: fable
- K64 | Rename is not a pen, a pull remounts the page and drops typed text | 17-12 | MEDIUM | astra63:X47(M), carbon:C21(M), neon:N34(M), fable:R22(M), KIMI:K48(M)
- K65 | Sibling version applied while a pen is open not shown after the pen closes | 17-12 | LOW | astra63:X49(L) | unique: astra63
- K66 | A Clear arriving from another device reads as a new clash | 17-12 | LOW | astra63:X50(L) | unique: astra63
- K67 | PageStatus in EditRoute makes a second .page-status | 17-12 | MEDIUM | carbon:C20(M), neon:N35(M)
- K68 | Change held for a kept draft with no pen open is never announced | 17-12 | LOW | carbon:C49(L) | unique: carbon
- K69 | Clash notice for the device's own winning Save comes only from the second pull | 17-12 | LOW | deepseek:DS30(L) | unique: deepseek
- K70 | run('open') on mount breaks Shell.behind tests not in 17-13 files | 17-13 | MEDIUM | carbon:C22(M), neon:N38(M)
- K71 | Open check and open run both go out on every open | 17-13 | LOW | carbon:C50(L), fable:R23(L), +neon:N38(M)
- K72 | startServer wipes the local D1 on restart (set-aside mode) | 17-14 | MEDIUM | astra63:X54(M), carbon:C23(M), ergo:E30(M), KIMI:K55(M), MINIMAX:MM26(M)
- K73 | Default walk truth ("Sent 1 change.") is not what its task checks | 17-14 | MEDIUM | astra63:X55(L), deepseek:DS33(M), KIMI:K57(L)
- K74 | "1 change waiting" gone after the 1 s auto-send before it can be measured | 17-14, 17-15 | LOW | astra63:X60(L), +deepseek:DS33(M)
- K75 | Print check does not say DOM or print medium | 17-14 | LOW | astra63:X56(L) | unique: astra63
- K76 | Two-tab and lock behaviour not measured in a real browser or on the iPad | 17-08, 17-14 | MEDIUM | astra63:X57(M), qwen:Q6(M), +KIMI:K57(L)
- K77 | Recount reading (research A4, 100 ms, iPad) not acted on | 17-14 | LOW | deepseek:DS34(L), +astra63:X57(M)
- K78 | Pen walk covers Cancel only | 17-14 | LOW | astra63:X58(L) | unique: astra63
- K79 | Walk relies on context.setOffline, which the earlier walks refuse | 17-14 | MEDIUM | ergo:E29(M), fable:R24(L), KIMI:K54(M)
- K80 | Fixing the record in D1 needs a new seq past the cursor, plan does not say | 17-14 | LOW | ergo:E31(L) | unique: ergo
- K81 | --set-aside depends on where the entry keeps its SQLite file | 17-14 | LOW | glm:G8(L), +MINIMAX:MM26(M)
- K82 | 17-14 and 17-15 share wave 9: 17-15 reads the walk 17-14 writes, both empty one scratch folder | 17-14, 17-15 | MEDIUM | astra63:X59(M), neon:N42(M), fable:R26(L), KIMI:K59(M)
- K83 | Conform script rebuilds the walk's state set-up instead of sharing it | 17-15 | LOW | deepseek:DS37(L) | unique: deepseek
- K84 | Bar from 724 to 1099 not compared with its board | 17-15 | MEDIUM | astra63:X61(M) | unique: astra63
- K85 | Conformance list leaves out 723, 507 and 320 | 17-15 | LOW | ergo:E32(L) | unique: ergo
- K86 | Board draws a Sign-in section with Sign out that Phase 17 does not build | 17-15 | MEDIUM | carbon:C25(M) | unique: carbon
- K87 | 32-hex secret grep fails on a full commit hash in the record | 17-16 | LOW | qwen:Q7(L), deepseek:DS38(L), MINIMAX:MM5(L)
- K88 | Outside target breaks deploy.test.mjs, not in the file list | 17-16 | MEDIUM | astra63:X63(L), KIMI:K65(M)
- K89 | Deploy gate asks for a MIGRATE line deploy.mjs never prints | 17-16 | MEDIUM | carbon:C52(L), KIMI:K64(M)
- K90 | Walk commands set PROBE_DIST but never WRANGLER, and the helper exits without it | 17-04, 17-14, 17-15 | MEDIUM | KIMI:K10(M) | unique: kimi
- K91 | Sending not said for a check that runs long, and sendingCount missing from the engine's state | 17-02, 17-08 | MEDIUM | +KIMI:K8(M) | unique: kimi
- K92 | A stale batch send in which no part is taken has no named outcome | 17-01 | LOW | KIMI:K4(L) | unique: kimi
- K93 | Repository results lack fields the engine needs (kept items carry no why, retrySetAside has no result shape) | 17-06, 17-08 | LOW | KIMI:K31(L) | unique: kimi
- K94 | Another tab's run leaves this tab's entries and waiting count stale | 17-11, 17-13 | LOW | KIMI:K45(L) | unique: kimi
- K95 | Walk has no step for a real pageshow restore or the Export section | 17-14 | LOW | +KIMI:K57(L) | unique: kimi
- K96 | Clock words and five-second notices make the conform comparison unsteady | 17-15 | LOW | KIMI:K60(L) | unique: kimi
- K97 | A conform FAIL is to be fixed in app/, which 17-15 does not list | 17-15 | LOW | KIMI:K61(L) | unique: kimi
- K98 | Recipe page remount on a pull loses scroll, focus and folded state | 17-10, 17-12 | LOW | MINIMAX:MM19(L) | unique: minimax

## Counts

Clusters: 98. HIGH 10, MEDIUM 49, LOW 39. Unique to one lane: 40. Found by two or more: 58.

| lane | confirmed rows | clusters it is in | unique HIGH | unique MEDIUM | unique LOW | unique total |
|------|----------------|-------------------|-------------|---------------|------------|--------------|
| astra63 | 45 | 47 | 1 | 4 | 6 | 11 |
| carbon | 30 | 32 | 0 | 3 | 2 | 5 |
| deepseek | 15 | 17 | 0 | 0 | 4 | 4 |
| ergo | 18 | 19 | 0 | 2 | 4 | 6 |
| fable | 19 | 20 | 0 | 1 | 2 | 3 |
| glm | 4 | 4 | 0 | 0 | 0 | 0 |
| neon | 25 | 28 | 0 | 1 | 1 | 2 |
| qwen | 4 | 4 | 0 | 0 | 0 | 0 |
| kimi | 33 | 39 | 0 | 2 | 6 | 8 |
| minimax | 9 | 10 | 0 | 0 | 1 | 1 |

## What the two new lanes changed

- kimi: 33 confirmed rows. 27 have their home in an existing cluster; 6 opened a cluster (K90, K92, K93, K94, K96, K97). Two of the 27 (K8, K57) also name a defect no cluster held, listed with "+" in K91 and K95. Four more "+" rows sit in existing clusters (K03, K23, K61, K76).
- minimax: 9 confirmed rows. 8 have their home in an existing cluster; 1 opened a cluster (K98). One "+" row sits in K81.
- Severity raised, all LOW to MEDIUM, none to HIGH: K18 (MINIMAX:MM1), K45 (KIMI:K27), K88 (KIMI:K65), K89 (KIMI:K64). In each the eight-lane rows are LOW and one new row is MEDIUM.
- No longer unique to one of the eight lanes: K08, K18, K40, K58, K88 (astra63), K11, K89 (carbon), K21 (ergo), K45 (neon), K81 (glm).

## Unique HIGH and MEDIUM clusters by lane

- astra63: HIGH: K01. MEDIUM: K35, K36, K49, K84.
- carbon: HIGH: none. MEDIUM: K31, K60, K86.
- deepseek: HIGH: none. MEDIUM: none.
- ergo: HIGH: none. MEDIUM: K12, K50.
- fable: HIGH: none. MEDIUM: K63.
- glm: HIGH: none. MEDIUM: none.
- neon: HIGH: none. MEDIUM: K62.
- qwen: HIGH: none. MEDIUM: none.
- kimi: HIGH: none. MEDIUM: K90, K91.
- minimax: HIGH: none. MEDIUM: none.

## Unsure matches made for the two new lanes

Would change a MEDIUM count (none changes a HIGH count):
- K40: KIMI:K19 (a malformed wire item has no per-record path and could wedge the cursor) merged with astra63:X28 (nothing owns the envelope check). Both name the checks app/src/central/firstCopy.js makes on its own answer and say no plan gives /api/changes the same. X28 speaks of the envelope, K19 of the items inside it. Split: one more MEDIUM cluster (MEDIUM 50), kimi gains a unique MEDIUM, astra63 keeps its unique MEDIUM on K40.
- K91: KIMI:K8 holds three points in one MEDIUM row. The zero-count words are K09 (home). The other two (Sending not said during a check, sendingCount absent from the engine's state) are in no cluster, so they are K91 with a "+" row, which by the K30 rule is MEDIUM. The checker's MEDIUM was given to the three together; the two alone may be LOW. Folded into K09 instead: MEDIUM 48, kimi's unique MEDIUM count 1.
- K72 and K81: MINIMAX:MM26's claim is K81's (the plan does not say how the local D1 file is found); the checker's MEDIUM rests on K72's defect (startServer wipes the D1), which the checker says is stronger than the claim. Home K72, "+" in K81. With the home in K81 instead, K81 is MEDIUM (MEDIUM 50, LOW 38); no unique count moves.

LOW only, or no effect on a count:
- K98 (MINIMAX:MM19, the remount loses scroll, focus and folded state) kept apart from K64 (Rename text lost at the same remount). Same mechanism, different loss and different fix. Merged: minimax has no unique cluster, LOW 38.
- K92 (KIMI:K4, no part taken) kept apart from K07 (one part taken, the stored body not returned).
- K94 (KIMI:K45, another tab's run leaves this tab stale) kept apart from K50 (the per-tab pen guard) and K76 (two tabs not measured).
- K95: the pageshow and Export halves of KIMI:K57, a "+" row only; its two-tab half is "+" in K76 and its home is K73.
- K23: KIMI:K13 says in passing that the restore has no sentinel; listed with "+" as neon:N9 is.
- K03 and K61: KIMI:K3 and KIMI:K40 each name the second defect in the same row; listed with "+".

Severity under a strict reading (a "+" row also sets severity): K03, K44, K71, K74, K77 and K81 would be MEDIUM instead of LOW; K23 and K53 HIGH instead of MEDIUM; K54 HIGH instead of LOW. That gives HIGH 13, MEDIUM 53, LOW 32, with no change to any unique count. K23's rise comes from +KIMI:K13(H).

## The eight-lane list's own unsure matches

They stand as written in .planning/review-lanes/2026-12-15-phase-17-clusters.md (K33, K35, K36, K49, K84 and the LOW ones). Two are touched by the new rows: K33 now holds KIMI:K21, which names both test files, so a split would leave neon and astra63 each sharing a cluster with kimi and neither unique; K40 is no longer unique to astra63 (see above).

## Verdict tables that were hard to match

- kimi: 33 confirmed, 31 partial, 3 refuted, as its counts line says. Its row ids are K1 to K67, the same form as cluster ids. Rows scored once for several plans (K10, K25, K26, K54, K55) are one row here. K8 and K57 hold more than one defect.
- minimax: 9 confirmed, 16 partial, 5 refuted, as its counts line says. MM26's confirmed defect is wider than the reviewer's claim (see K72 and K81 above).
- Both tables parsed cleanly: seven columns in every row.
