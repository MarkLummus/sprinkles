# Phase 17 review: clusters of confirmed findings across the eleven lanes

Built by Bishop on 2026-12-21 from the ten-lane list (.planning/review-lanes/2026-12-16-phase-17-clusters-ten-lanes.md, K01 to K98) and one more verdict table for the same plans at fd079163: /private/tmp/claude-501/s/727169000811/scratchpad/opus-lane/verdict-opus.md. Matching only: nothing was re-verified against the code.

Rules are those of the ten-lane list. Only confirmed rows are entered (OPUS: 15 of 23; 8 partial, 0 refuted). A "+" row names a second, separable defect; it blocks uniqueness and does not set severity. Existing ids, names, plans and severities are unchanged, also where an OPUS row was scored higher. New clusters are K99 and K100. In the unique mark and the table the lane is opus.

## Clusters

- K01 | Save-over on a version with a child not refused on the device (CLASH-03 child half) | 17-01 | HIGH | astra63:X3(H) | unique: astra63
- K02 | A version's own Sheet code can change through sync (store and pull check other ids only) | 17-01, 17-06 | MEDIUM | astra63:X4(L), neon:N3(L), deepseek:DS1(M), ergo:E2(M), KIMI:K3(M)
- K03 | Parent fields and createdAt of a stored version not held fixed at the store | 17-01 | LOW | ergo:E3(L), +deepseek:DS1(M), +KIMI:K3(M)
- K04 | Store accepts a new version without checking its recipe or parent exists | 17-01 | LOW | deepseek:DS2(L), +OPUS:O11(M)
- K05 | decidePulled applies a record the device lacks before it checks the guard | 17-01 | HIGH | carbon:C1(H), fable:R5(L)
- K06 | madeFrom never validated before a D-11 restore or D-17 kept copy writes it | 17-01 | MEDIUM | carbon:C2(M), neon:N2(M), KIMI:K15(M)
- K07 | Batch part clash: store keeps its other part, device never gets the stored body | 17-01, 17-05, 17-06 | HIGH | astra63:X16(H), neon:N4(H), fable:R1(H), OPUS:O1(H)
- K08 | Precedence test rows contradict the offline exception | 17-02 | LOW | astra63:X5(L), KIMI:K6(L)
- K09 | Failed run with nothing waiting reads "Couldn't send 0 changes" | 17-02 | MEDIUM | astra63:X6(M), carbon:C4(M), neon:N5(M), KIMI:K8(M)
- K10 | Undrawn entry words reach Mark's look row only after the deploy | 17-02, 17-16 | MEDIUM | deepseek:DS5(M), ergo:E33(M)
- K11 | "Up to date." said after every ordinary save (1 s debounce) | 17-02, 17-10, 17-13 | MEDIUM | carbon:C30(M), KIMI:K39(M)
- K12 | Send now variant picked from raw waiting does not match the board state by state | 17-02 | MEDIUM | ergo:E4(M) | unique: ergo
- K13 | Entry words use the raw label ("v2") not "Version 2" | 17-02 | LOW | fable:R6(L) | unique: fable
- K14 | A device that joins later never receives older kept copies | 17-03 | HIGH | astra63:X7(M), carbon:C10(H), deepseek:DS6(H), fable:R8(M), OPUS:O5(H)
- K15 | central-scan ownerProblems scans records statements only | 17-03 | MEDIUM | carbon:C32(M), neon:N6(M)
- K16 | Rejecting D1 mock has no batch(), test passes on a TypeError | 17-03 | LOW | neon:N7(L) | unique: neon
- K17 | /api/changes deployable from wave 1 but the outside check gains it only in 17-16 | 17-03, 17-16 | LOW | deepseek:DS8(L) | unique: deepseek
- K18 | 17-05 changes Allow on /api/changes; 17-03's test file not listed | 17-05 | MEDIUM | astra63:X17(L), MINIMAX:MM1(M)
- K19 | Upgrade walk deep-equal fails once the new build syncs on open | 17-04 | MEDIUM | astra63:X11(M), carbon:C5(M)
- K20 | Store-list and length pins in db-upgrade-11.test.js left failing | 17-04 | LOW | astra63:X12(L) | unique: astra63
- K21 | Phase 16 gate scripts pin database version 11 and 'no status item', in no file list | 17-04, 17-16 | MEDIUM | ergo:E6(M), KIMI:K62(M), MINIMAX:MM29(M)
- K22 | Write batch guards only the sent record's rev (edit and batch, child or code can both commit) | 17-05 | HIGH | astra63:X13(H), neon:N9(M), neon:N12(L), fable:R4(H), KIMI:K13(H), OPUS:O4(H)
- K23 | D-11 restore CAS has no read-back, a miss does not roll the send back | 17-05 | MEDIUM | astra63:X14(M), carbon:C7(M), ergo:E8(M), +neon:N9(M), +KIMI:K13(H), +OPUS:O4(H)
- K24 | "same" outcome not logged, a repeat is decided again as a clash | 17-05 | LOW | ergo:E7(L) | unique: ergo
- K25 | Race retry keyed on D1's error text, production wording untested | 17-05 | LOW | qwen:Q4(L), glm:G4(L), MINIMAX:MM10(L)
- K26 | Clear of an unknown or cleared id still steps makers.seq | 17-05 | LOW | carbon:C34(L), neon:N11(L), KIMI:K16(L)
- K27 | Cap of 50 changes or 100 clears passes D1's 100 bound parameters | 17-05 | LOW | carbon:C35(L) | unique: carbon
- K28 | applySent replaces the record with no pen guard (merged answer under an open pen) | 17-06, 17-12 | HIGH | astra63:X18(M), fable:R2(H)
- K29 | Held incoming not dropped and applyHeld skips the waiting-batch and rev checks (D-11 restore undone) | 17-06, 17-09 | HIGH | astra63:X19(M), carbon:C8(H), neon:N13(M), fable:R3(H), KIMI:K17(M), OPUS:O3(H), OPUS:O12(M)
- K30 | retrySetAside applies with no pen or waiting guard | 17-06 | MEDIUM | +astra63:X19(M), +carbon:C9(M)
- K31 | Unsent note never removed when the record later sends | 17-06 | MEDIUM | carbon:C9(M) | unique: carbon
- K32 | recordProblems on pull leaves out the parent and recipe reference gates | 17-06 | MEDIUM | astra63:X22(L), deepseek:DS15(M), fable:R13(L)
- K33 | Export change breaks export-shape tests outside the file list | 17-06 | MEDIUM | astra63:X23(L), neon:N15(M), KIMI:K21(M)
- K34 | Lost reply then another edit of the record: false clash with the maker's own save | 17-01, 17-06, 17-08 | MEDIUM | glm:G1(M), fable:R11(L), MINIMAX:MM2(M), OPUS:O9(M)
- K35 | Lost reply then a local revert is undone by the next pull | 17-08 | MEDIUM | astra63:X29(M) | unique: astra63
- K36 | Second save while a merged answer is in flight sends the old other part back | 17-08 | MEDIUM | astra63:X30(M), OPUS:O2(H)
- K37 | A refused record the maker cannot fix is sent again at every run | 17-06 | LOW | fable:R12(L) | unique: fable
- K38 | Chaos wrapper cannot make delivered-twice or reordered sends | 17-07 | MEDIUM | astra63:X25(M), neon:N18(L)
- K39 | Shared contract holds shape cases only; the fake computes links itself and can drift | 17-01, 17-05, 17-07 | MEDIUM | astra63:X26(M), qwen:Q1(L), deepseek:DS18(M), fable:R14(L), MINIMAX:MM15(L)
- K40 | Nothing owns the envelope check of /api/changes answers | 17-07 | MEDIUM | astra63:X28(M), KIMI:K19(M)
- K41 | newWork stays true after a failed run, so the provider loops | 17-08, 17-13 | HIGH | astra63:X32(H), carbon:C11(H), KIMI:K25(H)
- K42 | Two devices cannot be made by two database names | 17-08 | LOW | astra63:X34(L) | unique: astra63
- K43 | Sending at 500 ms has nothing to notify subscribers (timer forbidden) | 17-08 | MEDIUM | astra63:X35(M), ergo:E17(M), fable:R15(M)
- K44 | getState not required to return a stable snapshot | 17-08 | LOW | deepseek:DS20(L), +fable:R15(M)
- K45 | "A version and its batches in one chunk" cannot hold with a cap of 10 | 17-08 | MEDIUM | neon:N21(L), KIMI:K27(M), MINIMAX:MM17(L), OPUS:O15(L)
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
- K57 | Sign in again leaves without checking the draft flush succeeded | 17-11 | MEDIUM | astra63:X43(M), carbon:C48(M), OPUS:O18(M)
- K58 | withSignin cannot move without partsOf | 17-11 | LOW | astra63:X44(L), KIMI:K44(L)
- K59 | Focus and announcement after Send now (and focus after Clear) not planned | 17-02, 17-11, 17-15 | MEDIUM | astra63:X45(M), carbon:C17(M), neon:N31(M), ergo:E5(M), KIMI:K43(M), OPUS:O17(M)
- K60 | Foot policy link 32px gap cannot be drawn by the library | 17-11 | MEDIUM | carbon:C16(M) | unique: carbon
- K61 | Shell.behind.test.jsx:400,431 fail once Send now renders, not in 17-11 files | 17-11 | MEDIUM | carbon:C18(M), neon:N33(M), +KIMI:K40(M)
- K62 | Entry list 640 wide at every width, overflows below 724 | 17-11 | MEDIUM | neon:N32(M) | unique: neon
- K63 | Deploy note calls the first sending build safe while the clash holes are open | 17-11, 17-13 | MEDIUM | fable:R21(M) | unique: fable
- K64 | Rename is not a pen, a pull remounts the page and drops typed text | 17-12 | MEDIUM | astra63:X47(M), carbon:C21(M), neon:N34(M), fable:R22(M), KIMI:K48(M), OPUS:O6(H)
- K65 | Sibling version applied while a pen is open not shown after the pen closes | 17-12 | LOW | astra63:X49(L), OPUS:O19(M)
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
- K82 | 17-14 and 17-15 share wave 9: 17-15 reads the walk 17-14 writes, both empty one scratch folder | 17-14, 17-15 | MEDIUM | astra63:X59(M), neon:N42(M), fable:R26(L), KIMI:K59(M), OPUS:O22(M)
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
- K99 | Ladder and walk have no scenario for a mixed-part clash, a save during a send, a batch saved while a change is held, or a device joining after a clash | 17-08, 17-14 | MEDIUM | OPUS:O8(M) | unique: opus
- K100 | One stored record a device refuses, or a recipe whose version was refused, makes every later first copy fail whole | 17-01, 17-05 | MEDIUM | OPUS:O11(M) | unique: opus

## Counts

Clusters: 100. HIGH 10, MEDIUM 51, LOW 39. Unique to one lane: 39. Found by two or more: 61.

| lane | confirmed rows | clusters it is in | HIGH clusters it is in | MEDIUM clusters it is in | unique HIGH | unique MEDIUM | unique LOW | unique total |
|------|----------------|-------------------|------------------------|--------------------------|-------------|---------------|------------|--------------|
| astra63 | 45 | 47 | 8 | 27 | 1 | 3 | 5 | 9 |
| carbon | 30 | 32 | 6 | 22 | 0 | 3 | 2 | 5 |
| deepseek | 15 | 17 | 2 | 6 | 0 | 0 | 3 | 3 |
| ergo | 18 | 19 | 1 | 11 | 0 | 2 | 4 | 6 |
| fable | 19 | 20 | 6 | 10 | 0 | 1 | 2 | 3 |
| glm | 4 | 4 | 0 | 2 | 0 | 0 | 0 | 0 |
| neon | 25 | 28 | 5 | 19 | 0 | 1 | 1 | 2 |
| qwen | 4 | 4 | 0 | 2 | 0 | 0 | 0 | 0 |
| kimi | 33 | 39 | 5 | 23 | 0 | 2 | 6 | 8 |
| minimax | 9 | 10 | 0 | 6 | 0 | 0 | 1 | 1 |
| opus | 15 | 16 | 4 | 10 | 0 | 2 | 0 | 2 |

## Unique HIGH and MEDIUM clusters by lane

- astra63: HIGH: K01. MEDIUM: K35, K49, K84.
- carbon: HIGH: none. MEDIUM: K31, K60, K86.
- deepseek: HIGH: none. MEDIUM: none.
- ergo: HIGH: none. MEDIUM: K12, K50.
- fable: HIGH: none. MEDIUM: K63.
- glm: HIGH: none. MEDIUM: none.
- neon: HIGH: none. MEDIUM: K62.
- qwen: HIGH: none. MEDIUM: none.
- kimi: HIGH: none. MEDIUM: K90, K91.
- minimax: HIGH: none. MEDIUM: none.
- opus: HIGH: none. MEDIUM: K99, K100.

## What the OPUS lane changed

- No longer unique: K04 (LOW, was deepseek), K36 (MEDIUM, was astra63), K65 (LOW, was astra63).
- OPUS severity differs from the cluster's: K36 (O2 HIGH, cluster MEDIUM), K64 (O6 HIGH, cluster MEDIUM), K65 (O19 MEDIUM, cluster LOW), K29 (O12 MEDIUM, cluster HIGH; O3 is HIGH), K45 (O15 LOW, cluster MEDIUM); "+" rows K23 (O4 HIGH, cluster MEDIUM) and K04 (O11 MEDIUM, cluster LOW). Under the ten-lane rule (severity is the highest home row) K36 and K64 would be HIGH and K65 MEDIUM: HIGH 12, MEDIUM 50, LOW 38.

## Points other lanes raised that were not confirmed there

- K99: fable:R18 (partial, MEDIUM) makes the same point for the ladder and fable:R25 (partial, LOW) for the walk. Under the rule K99 is unique to opus, but opus was not the only lane to say it.
- K100: astra63:X8 (partial, LOW) makes the same point: the store can hold a recipe without its version and first copy refuses such a copy whole.
- K57: ergo:E24, neon:N30 and kimi:K41 are partial rows on the same point. K45: astra63:X31 and carbon:C41, partial. K22: deepseek:DS11, partial (the Sheet code half).

## Unsure matches

- O8 (K99): kept as its own cluster because the missing scenarios are a gap in 17-08 and 17-14, not the defects themselves. Read as part of K07, K36, K29 and K14, K99 goes: MEDIUM one lower, opus one unique MEDIUM fewer.
- O11 (K100): kept apart from K04. K04 is the missing store check on a new version's recipe and parent; O11 is the first copy failing whole, also for a recipe without its version and for a record only the device refuses, which K04's check would not stop. O11's evidence names K04's check, so it is "+" there. Merged into K04: MEDIUM one lower, opus one unique MEDIUM fewer.
- O4 "+" in K23: the claim names the restore that misses silently; entered as neon:N9 and kimi:K13 are. Without it opus is in one MEDIUM cluster fewer; no cluster or unique count moves.

## Partial OPUS rows, not entered

- O7: K21.
- O10: no cluster (ergo:E23 and kimi:K38 are the same point, both partial).
- O13: K32.
- O14: K39.
- O16: K50.
- O20: K71.
- O21: K79.
- O23: no cluster (nearest is K63, the deploy note that calls the build safe; a different defect).
