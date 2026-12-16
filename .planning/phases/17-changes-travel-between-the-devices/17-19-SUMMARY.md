---
phase: 17-changes-travel-between-the-devices
plan: 19
subsystem: store
tags: [sync, repository, merge-apply, a2, a25, f1, clash-01, clash-02, sync-03, sync-06]
status: complete

requires:
  - phase: 17-01
    provides: decidePulled (mergeApply.js) and mergeBatch / decideChange (merge.js)
  - phase: 17-06
    provides: the repository's sync methods (waitingChanges, markSent, applySent, applyPulled, retrySetAside, applyHeld)
provides:
  - "decidePulled counts a record with an unanswered send as waiting"
  - "repository.waitingChanges, isWaiting and waitingCount replay an unanswered send as it was sent"
  - "openPens as a function, read at each record's decision"
  - "repository.saveBatch(batch, { expected }) and repository.saveRecipe(recipe, { expected })"
affects: [17-08, 17-09, 17-11]

requirements-completed: [SYNC-03, SYNC-06, CLASH-01, CLASH-02]

actuals:
  tokens: 12300
  tasks: 3
  commits: 3
plan_head_before: 7de2ab8dfa3d4e816d75bce0c1cfbd39fe91666c
plan_head_after: 4e2e9aa98fb1fc3d1733f17d4f0242805b6d8448

key-files:
  modified:
    - app/src/domain/mergeApply.js
    - app/src/domain/mergeApply.test.js
    - app/src/store/repository.js
    - app/src/store/sync-apply.test.js

key-decisions:
  - "A row with a sent mark is left out of the bases waitingCount hands to countWaiting, so waiting.js is not edited and the record counts even when its body equals its base"
  - "The guard is built from a function that readSyncContext returns (guardNow): a list or a Set is turned into one Set at the start of the call as before, a function is called at each isGuarded and its answer joined with the kept drafts' version ids"
  - "saveBatch and saveRecipe with expected read the stored record and the syncMeta row before they queue any write, and resolve the record's id as the key, as db.put did"

duration: 12min
completed: 2026-12-16
---

# Phase 17 Plan 19: An unanswered send is settled first, the pens are read at the write, a batch save and a Rename are checked Summary

**A change made after a lost reply is sent or kept and never written over by a pull: a record with a sent mark counts as waiting and is replayed as it was sent, the pens guard is read at each record's decision, a batch amend merges by part over a batch that changed under it, and a stale Rename becomes a clash at the store.**

## Performance

- **Duration:** about 12 min
- **Completed:** 2026-12-16
- **Tasks:** 3
- **Files modified:** 4 (the plan's four) plus this SUMMARY
- **Tests:** 203 files, 6899 tests, all passing (baseline 203 files, 6862 tests; this plan adds 4 tests to mergeApply.test.js and 33 to sync-apply.test.js)

## Accomplishments

- **A2, decidePulled.** The waiting row is also true when `sent` holds a body, so a pulled body that is neither the record's body nor the sent body is held with `heldFor: 'waiting'` even when the record equals its base. The adopt rows (the echo of the sent body, a body equal to the record) still come first. `mergeApply.js` still imports only `canonical.js`.
- **A2, the repository.** `isWaiting` is true for a row with a sent mark, so a version named by a batch with an unanswered send is held; `waitingCount` leaves such a row out of the bases it gives `countWaiting` (waiting.js is not edited); `waitingChanges` lists, for a row with a sent mark, the change as it was sent: the sent mark's body, the row's rev as `baseRev` and, for a batch, the row's base and its madeFrom. The record's newer body goes out in the next run, after `applySent` has moved the base to the sent body and left the record (K36, built, unchanged).
- **A2, the refused replay.** In `applySent`, a refused answer for a body the record no longer holds, while the record equals its base, clears the sent mark and writes no unsent note. Every other refusal writes the note as built.
- **A25, the guard at the write.** `openPens` given to `applyPulled`, `applySent`, `applyHeld` and `retrySetAside` may be a function; the repository calls it inside its transaction at each record's decision, in the same synchronous step as the write that decision queues. A list or a Set is taken as before, and a kept draft guards its version either way.
- **A25, `saveBatch(batch, { expected })`.** With no expected, none stored, or the stored batch equal to expected, the batch is put as before. Otherwise it writes `mergeBatch({ base: expected, current: stored, incoming: batch }).body`, and nothing when no part is taken; when the stored batch equalled its base and the row has no sent mark, the row's base becomes expected with its rev and seq left.
- **F1, `saveRecipe(recipe, { expected })`.** A stale Rename is put whole when it differs from both expected and the stored recipe; when the stored recipe equalled its base and the row has no sent mark, the row's base becomes expected and its rev one below (never below 0), seq and held incoming left. The store's own `decideChange`, fed the listed change and the pulled recipe at rev 2, answers a clash with the Rename's recipe as body and the pulled recipe kept (a named test); `applySent` of that answer sets the base to the Rename at rev 3 and leaves nothing waiting.

## Task Commits

1. **Task 1 (tracer): a reverted record with an unanswered send holds another device's change and is listed as it was sent** - `002ebab5` (feat)
2. **Task 2: the replay's answers, the merged-answer variant, the refused replay** - `1958e291` (feat)
3. **Task 3: the pens are read at the write; saveBatch and saveRecipe with expected** - `4e2e9aa9` (feat)

The tracer's `<verify>` is automated only, so it was re-run after the code landed (`mergeApply.test.js`, `sync-apply.test.js`; then all of `src/domain` and `src/store`) and expansion continued. The new tests of each task were written first and run red (Task 1: two failures; Task 2: the refused replay), then the code made them pass. Task 3's tests were written after the code; four mutations of the code were each caught (see Verification).

## Executor notes from Bishop's rechecks (each recorded as the plan asks)

**Recheck of the 2026-12-16 revision, F7 (LOW): the pens function in the test.** Every `openPens` function in the tests returns `new Set(pens)`, a copy on each call, so a repository that read the pens once and kept the object could not see an id added later. One test goes further: its function adds an id to the pens on its first call and the second record of the page is held by it, which a repository that read the pens once per transaction would fail ("the function is called at each record's decision"). Mutation check: reading the pens once fails that test and no other, as expected (the other three pen tests add the id before the transaction's body runs, which the plan's wording asks for).

**Second pass, never lower the rev below 0.** Built as the note says: `rev: Math.max(0, row.rev - 1)`. The named test "the rev is never lowered below 0 when a second stale form meets a row the rule has already fired on": the rule fires on a row at rev 1 (rev 0, base the form's expected), the maker takes the recipe back to the base, a second stale form fires the rule again, and the row's rev is 0 and its base the second form's expected. A held incoming at rev 0 on such a row would be skipped by `decidePulled` (incoming rev equal to the base rev) and cleared by `applyHeld` with no write; that is harmless, and the note was followed as written (the hold is made whenever the row has no held incoming body).

**Second pass, Rename, then rename back before any send.** Built as the note says, and it fell out of the built apply functions as described: when the rule fires and the row has no held incoming body, the stored recipe being written over is held as the row's incoming at the row's rev and seq as they were before the rule. The named test "a Rename taken back before any send": after the stale Rename and the maker's save of the old values (no expected), nothing waits and the device shows R1; `applyHeld` then applies the other device's recipe (rev 2, seq 70), the base moves to it, the incoming is gone and nothing waits. No built test changed; the fallback was not needed.

**Second pass, what the recipe save does not cover.** Left as planned and named under Known gaps below.

## Deviations from Plan

None - plan executed exactly as written. No built test changed; no assertion of an existing test was moved. The existing K34 and K35 tests, the held-answer tests and every UI test that calls `saveBatch` or `saveRecipe` with one argument pass untouched.

Two small choices inside the plan's room, recorded for the reader:

- The new tests for Task 1 and Task 2 sit in one new `describe` at the end of `sync-apply.test.js` ("an unanswered send is settled first (plan 17-19, A2)") and share a helper (`lostThenReverted`), because the file's own helpers (`joinedDevice`, `titled`, `change`, `result`, `metaRow`) cover everything else.
- The "pen opened after the guard's read" test name appears on three tests (applyPulled, applySent, applyHeld with retrySetAside), so its grep count is 3.

## Known gaps

- **Two Renames in two tabs, the first form filled before a pull (from Bishop's second-pass note; the "Two Renames" flagged assumption).** A pull lands; a second tab of this device saves its own Rename over it, not yet sent; the first tab's form, filled before the pull, then saves. The row is left as it is (the device's own unsent save, or a sent mark), the store applies the send, and the pulled change is gone with no copy. Left as planned: lowering the rev there would make clashes of the device's own saves. Mark's List row `bug-p17-stale-rename-over-own-unsent-save` holds it. This executor has no ArtifactData tool and wrote no row.
- A send that never reached the store, followed by another device's write, replays as a clash over a body the maker has already changed again (the plan's flagged assumption; nothing is silent).
- The test-run flake: the first full-suite run after Task 3 reported 1 failed of 6899; the next two full runs, with no change between, passed all 6899. The failed test was not captured (the run's output was cut to its last lines). No test file other than the plan's two was touched.

## Known Stubs

None.

## Threat Flags

None. The surface touched is the one the plan's register covers (T-17-68, T-17-69, T-17-70, T-17-79); no new endpoint, file access or schema change. No record's stored shape changed: the syncMeta `sent` field is as markSent wrote it, the base written by the checked saves is a batch body or a recipe body, and the rev is a whole number.

## Verification

- `sh -c 'cd app && npx vitest run src/domain src/store'`: 57 files, 2095 tests pass.
- Task 3's verify command (`src/store` and the four UI files: `RecipePage.recordTasting`, `RecipePage.edit`, `CreationPage.twoTabs`, `Shell.behind`): 24 files, 751 tests pass.
- Full suite `npm --prefix app test`: 203 files, 6899 tests, all passing (see Known gaps for the one flaky first run).
- Four mutations tried against `sync-apply.test.js` (pens read once; the held incoming left out of the recipe rule; the recipe rev not lowered; the batch save's base left alone): they fail 1, 2, 4 and 2 tests, and every mutation was restored.
- Acceptance greps: `the three-step case` 1, `the merged-answer variant` 1, `a pen opened after the guard's read` 3, `a Rename over a recipe that changed under its form` 1, `the store's answer to a stale Rename` 1; `mergeApply.js` imports 1; `mergeBatch` in `repository.js` 3 (the import, the save and a comment); `from 'idb'` in `repository.js` 0; `decideChange` in `repository.js` 0.
- No browser walk: nothing in the app calls the new options yet.

## Deploy

Main is safe to deploy once this plan lands: nothing creates the sync engine yet, no caller passes a function as `openPens`, an expected batch or an expected recipe (plans 17-08 and 17-09), and no device holds a sent mark.

## Next Phase Readiness

Plan 17-08 hands the engine's read of the pens to the repository as a function and sends the replay with its first opKey (the change from `waitingChanges` is the same body, baseRev, base and madeFrom as the first send). Plan 17-09's Task 3 passes this tab's pens and the batch the amend pen read to `saveBatch`, and the recipe the Rename form was filled from to `saveRecipe`.

## Self-Check: PASSED

- FOUND: app/src/domain/mergeApply.js, app/src/domain/mergeApply.test.js, app/src/store/repository.js, app/src/store/sync-apply.test.js
- FOUND commits: 002ebab5, 1958e291, 4e2e9aa9 (each an ancestor of HEAD)
- Full suite: 203 files, 6899 tests passing.
