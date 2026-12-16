---
phase: 17-changes-travel-between-the-devices
plan: 08
subsystem: sync
tags: [sync, engine, indexeddb, web-locks, chaos, ladder]
requires: [17-06, 17-07, 17-18, 17-19]
provides:
  - "createSync: the sync engine (run, applyHeld, getState, subscribe, reread, dispose)"
  - "repository.recordSyncOutcome, takeSyncLease, releaseSyncLease"
  - "the two-device ladder over a fake central store with chaos"
affects: [17-09, 17-13]
tech-stack:
  added: []
  patterns: ["one run behind a Web Lock, with a lease row as the fallback", "diff-based state snapshot with one notify", "per-request tries with named ends"]
key-files:
  created:
    - app/src/central/sync.js
    - app/src/central/sync.test.js
    - app/tests/sync-ladder.test.js
  modified:
    - app/src/store/repository.js
key-decisions:
  - "A run that ends busy writes no stored state; an updating end sets the stored failed state (Mark, 2026-12-16)"
  - "ran is posted only when a run wrote something or changed the stored failed state"
requirements-completed: [SYNC-03, SYNC-04, SYNC-05, SYNC-06, SYNC-07, SYNC-08, CLASH-01, CLASH-02, CLASH-03, SIGN-04]
status: complete
actuals:
  tokens: 95000
  tasks: 3
  commits: 4
plan_head_before: fba5baa28319aa78c35df5be4c47ae83212fdb35
plan_head_after: 26492da7d3163d3aa3ec60c410c60f49e4dc4721
commits: 4
---

# Phase 17 Plan 08: The sync engine Summary

The engine `createSync` in `app/src/central/sync.js` runs one pass on one device behind one lock: a once-per-device kept-copies pass, pull pages, the retry of set-aside records, the send in opKey-keyed chunks, a second pull when the send wrote anything, `applyHeld`, and the settle step. A two-device ladder drives it against the fake central store with chaos.

## What was built

- `app/src/central/sync.js` (547 lines). Exports `SYNC_LOCK_NAME` and `createSync({ repository, client, openPens, tabPens, now, sleep, locks, channel })`, which returns `{ run, applyHeld, getState, subscribe, reread, dispose }`. `reread` is an extra member for plan 17-13.
  - Lock: the Web Lock `sprinkles-sync` with `ifAvailable`, else a lease row `syncState['lease']` for 60 s, else the run goes ahead. A second call during a run coalesces into one re-run inside the same promise.
  - Tries: three per request, waits of 1000 and 3000 ms. `offline` and `failed` are retried; `signedOut`, `tooOld` and `updating` end the run at once.
  - Send: opKey is the SHA-256 hex of `canonical({tbl,id,baseRev,body})`, with a fingerprint fallback. Chunks hold at most 10 changes and 256 KB (50 per request), a new recipe and its new versions kept together. `markSent` is called just before each chunk's own post (F8). A change over 1,000,000 bytes of wire JSON is never posted and is handed to `applySent` as refused `toolarge`. `guarded(call)` awaits `openPens()` just before each repository call that takes a guard (A25).
  - State: `{running, sending, sendingCount, waiting, lookAt, offline, signedOut, failed, behind, lastSentAt, lastCheckedAt, lastResult, applied}`; the same object until a field changes. The Sending display is one `setTimeout(500)` started at the run's first request. There is no `fetch` word and no `setInterval` in the file.
- `app/src/store/repository.js`: `recordSyncOutcome`, `takeSyncLease`, `releaseSyncLease`, and the fix under Deviations.
- `app/src/central/sync.test.js` (53 tests): lock, lease and coalescing; tries and ends; failed state, stuck page and updating; the unanswered send (A2); a pen opened after the read (A25); chunks (10/10/3, 256 KB, `[9,4]` for a recipe with three versions, 12 batches); toolarge; the second pull; the kept pass (K14); K41 `newWork`; K49, K28, `applyHeld`, K48; source scans; dispose.
- `app/tests/sync-ladder.test.js` (32 tests, two devices, each its own `IDBFactory`, locks and channel): an edit on A reaching B; D-01, D-03, D-04, K07, K28; CLASH-01 (both forms), K34, K35, K36; K38 (delivered twice, released out of order); CLASH-03 (also with a pen open on the late version); D-11 in both orders; D-17; SYNC-06; SYNC-07; SYNC-08; SIGN-04; 1102 after three tries; 426; updating; K14 with a third device; the three-step case (two tests) and the merged-answer variant (A2); the two amend-pen cases (A25); the stale Rename (F1). Every scenario ends on the same read: bodies equal on both devices and at the store, kept rows equal, nothing waiting, no sent mark and no held incoming on any base.

## Verification

- `npx vitest run src/central src/store`: 24 files, 844 tests, passing.
- Full suite once, `npm --prefix app test`: **205 files, 6984 tests, all passing** (baseline 203 files, 6899 tests).
- Acceptance greps: `fetch` in sync.js 0; D-11/D-17/SYNC-06/SYNC-07/SIGN-04 in the ladder 9; "the three-step case"/"the merged-answer variant" 3; "the stale Rename" 2.
- The three CLASH-03/D-11 ladder tests fail without the repository fix (seen before the fix was made).

## Bishop's executor notes

- **F5:** at `createSync` the counts and the device row arrive in one snapshot change with one notify. Done; tested.
- **F6:** when this tab's run writes `failed` through `recordSyncOutcome`, the engine takes `lastCheckedAt` from the row that call wrote.
- **F8:** `markSent` runs for each chunk just before that chunk's own post. Tested by a call-order spy.
- **F10 (flagged assumption):** a run whose pull succeeded, with nothing waiting, whose send of the pending clears failed, ends failed and so reads Couldn't check. The code does this without a special case; nothing else was assumed.
- **Locks and channel in node tests:** every engine in both test files gets its own injected locks and channel; `locks: null` is never defaulted back.
- **Plan line 160 against lines 25, 150, 152:** no `ran` after a run that applied nothing and left the stored failed state as it was; a run that changes the stored failed state posts `ran`. A send-only run therefore posts none (plan 17-13 extends this).
- **Second tab's offline and signedOut flags (the finding):** a tab whose run ended `busy` keeps its own last offline and signedOut flags. If the other tab's run ended offline or signedOut, that run applied nothing and left the stored failed state as it was, so it posts no `ran`, and the busy tab never learns of it until its own next run. No stored field was added. One test documents this.
- **Mark's decision of 2026-12-16:** an `updating` end sets the stored failed state; a `busy` end sets none. Both tested.

## Deviations from Plan

**1. [Rule 1 - Bug] A late answer at the base rev was swallowed by the "same answer met twice" shortcut**
- **Found during:** Task 3 (the CLASH-03 and D-11 ladder scenarios, the version a batch on the other device had locked).
- **Issue:** at HEAD, `repository.applySent` treated an answer whose rev, seq and body equalled the stored base as an answer met twice and dropped only the sent mark. A late edit comes back exactly so (the store's body at the base rev), so the edit stayed in the store, waiting for ever, and the devices never settled. The plan's behaviour line (the late edit ends as a kept row on both, nothing waiting) and the code at HEAD could not both hold.
- **Fix:** the shortcut applies only when the stored record is not still the body that was sent, or equals the answer (3 lines in `app/src/store/repository.js`). I made this narrow fix instead of stopping, because the file is in the plan's `files_modified`, the change is three lines, and all 844 store and central tests plus the full suite pass. **Flag for review:** this is a change to plan 17-07's `applySent`, not new code of this plan.
- **Files modified:** `app/src/store/repository.js`
- **Commit:** ee14762e

**2. Most of Task 2's engine code landed in Task 1's commit (09f6dc6c).** The run, chunking, tries and settle code were written together; the Task 2 commit (a768d6ef) holds the tests only.

**3. SYNC-08 scenario.** The store refuses a version whose recipe is missing, so a reference-gate set-aside cannot be made through the store. The scenario instead has A declare a scale under the key `hardness` (a core scale on B), which B refuses and sets aside; B's scales table is then swapped through `importAll` (hardness becomes declared, `firmness` becomes the fourth core scale) and B's next run lands the version. Contrived, but it is a real device-state check that later passes.

**4. Chaos `holdAt` cannot reorder two runs in my harness** (each run's first request releases a held one). The ladder holds requests at a gate in front of chaos (`gate.holdNext`) for the two K38 order cases and K36.

**5. Small additions:** `SYNC_LOCK_NAME` is exported, and the engine has the extra `reread()` member. The ladder repeats a few helpers from `sync.test.js` because `files_modified` allows no shared helper file.

## Known gaps

- `ran` is not posted after a run that only sent (see the line-160 note); plan 17-13 extends it.
- The toolarge limit is measured on the whole wire change (over 1,000,000 bytes), as the plan says; the Worker's own body cap is 2,000,000.
- The second-tab flag finding above.
- No mutation checks were run on the new `sync.test.js` tests beyond the repository fix.

## Known Stubs

None. Nothing creates the engine yet, so nothing screen-side calls it; that is plan 17-09 and later, not a stub.

## Threat Flags

None. The engine reaches the store only through `client.js` (same-origin `/api/`) and the repository seam; it adds no endpoint, no auth path and no markup rendering.

## Deploy safety

Main is safe to deploy once this lands: nothing creates the engine, so no build behaviour changes. The only edit to code that runs today is the 3-line `applySent` fix, which only matters once a send happens.

## Self-Check: PASSED

- Files found: app/src/central/sync.js, app/src/central/sync.test.js, app/tests/sync-ladder.test.js, app/src/store/repository.js.
- Commits found in HEAD: 09f6dc6c, a768d6ef, ee14762e, 26492da7.
