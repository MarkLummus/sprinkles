---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 03
subsystem: store
tags: [indexeddb, idb, first-copy, sync, drafts, vitest]
requires:
  - phase: 15-sprinkles-opens-with-no-connection
    provides: the step-aside and kept-draft flush in db.js that the upgrade to 11 relies on
provides:
  - database version 11 with syncMeta and syncState (keyPath key, no index)
  - repository.applyFirstCopy, deviceSyncState, waitingCount, subscribeStoreChange, storeChangeRevision
  - domain/firstCopyDrafts.js draftsKeptAtFirstCopy and domain/waiting.js countWaiting (pure)
  - tests/db-upgrade-11.test.js, the old-shape proof of the 10-to-11 upgrade
affects: [16-08, 16-09, 16-10, 16-11, 17, 18]
plan_head_before: 20e6f95942ed675fe50ee30524aee8093e43cb87
plan_head_after: 0c80c9d906711c440635f7b23f3870cd728ffca1
actuals:
  tokens: 12700
  tasks: 3
  commits: 4
tech-stack:
  added: []
  patterns:
    - "one readwrite transaction over every store the replace touches, requests queued, abort by hand, rejections quieted (importAll pattern)"
    - "store change signal in the useSyncExternalStore shape: subscribe returns unsubscribe, revision is the snapshot"
key-files:
  created:
    - app/src/domain/firstCopyDrafts.js
    - app/src/domain/firstCopyDrafts.test.js
    - app/src/domain/waiting.js
    - app/src/domain/waiting.test.js
    - app/src/store/first-copy.test.js
    - app/tests/db-upgrade-11.test.js
  modified:
    - app/src/store/db.js
    - app/src/store/repository.js
    - app/src/store/db.test.js
    - app/tests/db-upgrade-10.test.js
key-decisions:
  - "applyFirstCopy keeps the clears in repository.js; db.js still holds no .clear( and no delete outside the below-10 reset block"
  - "A listener that throws is caught per listener, so a committed write never reads as a rejected one"
  - "An entry in the drafts list that is not a plain object is never kept and has no key to name, so it appears in neither array of draftsKeptAtFirstCopy"
  - "syncState's 'device' row is { key, dataVersion, cursor, copiedAt } with no makerId; syncMeta rows are { key: 'tbl:id', tbl, id, rev, seq, base }; plan 16-08 supplies the values"
patterns-established:
  - "Pure drafts rule checks the stored kind against the five kinds before draftFamily, so the family name 'pen' never decides a draft"
requirements-completed: [SYNC-02, STORE-06, STORE-03]
coverage:
  - id: D1
    description: "A version-10 profile opens at 11 with every record deep-equal, the by-version index kept, and syncMeta and syncState present and empty; a profile at 9 still resets and ends at 11; a fresh install opens at 11 with eleven stores; reopening at 11 changes nothing; an aborted upgrade leaves 10 and the next open upgrades"
    requirement: STORE-06
    verification:
      - kind: integration
        ref: "app/tests/db-upgrade-11.test.js"
        status: pass
    human_judgment: false
  - id: D2
    description: "The export file after the upgrade equals what the version-10 records give, exportedAt aside, STORE_SCHEMA_VERSION unchanged at 9"
    requirement: STORE-06
    verification:
      - kind: integration
        ref: "app/tests/db-upgrade-11.test.js#exports the same file after the upgrade"
        status: pass
    human_judgment: false
  - id: D3
    description: "applyFirstCopy replaces recipes, versions and batches in one transaction, leaves the reference tables alone, writes syncMeta and syncState, is all or nothing, and a second apply returns applied false and writes nothing"
    requirement: SYNC-02
    verification:
      - kind: integration
        ref: "app/src/store/first-copy.test.js#a version-10 profile takes a first copy"
        status: pass
    human_judgment: false
  - id: D4
    description: "Two repositories over one database applying at once give exactly one applied true and one copy of every record"
    requirement: STORE-03
    verification:
      - kind: integration
        ref: "app/src/store/first-copy.test.js#[STORE-03 concurrency]"
        status: pass
    human_judgment: false
  - id: D5
    description: "The drafts rule decides each of the five stored kinds, removes 'pen' and unknown kinds, and the repository applies it at the copy"
    requirement: SYNC-02
    verification:
      - kind: unit
        ref: "app/src/domain/firstCopyDrafts.test.js"
        status: pass
      - kind: integration
        ref: "app/src/store/first-copy.test.js#the first copy keeps the drafts that fit it"
        status: pass
    human_judgment: false
  - id: D6
    description: "waitingCount and the store change signal: a Save raises the count's trigger once in the saving tab; draft, reference-table, refused and rejected writes raise nothing"
    requirement: SYNC-02
    verification:
      - kind: unit
        ref: "app/src/domain/waiting.test.js"
        status: pass
      - kind: integration
        ref: "app/src/store/first-copy.test.js#the store change signal (D-08)"
        status: pass
    human_judgment: false
  - id: D7
    description: "An older-build tab holding the database steps aside through the existing blocked and versionchange handling before the upgrade to 11 runs (best effort flush, db.js:111-122)"
    requirement: STORE-06
    verification:
      - kind: integration
        ref: "app/tests/db-upgrade-11.test.js#a second connection held open at 10; app/src/store/db.test.js step-aside tests"
        status: pass
    human_judgment: true
    rationale: "The held-open test proves the blocked and versionchange path against fake-indexeddb; the older build's own flush of kept drafts before it closes is the existing Phase 15 code and is best effort, so a real older tab on a real browser is not exercised here"
duration: 22min
completed: 2026-12-13
status: complete
---

# Phase 16 Plan 03: First copy on the device Summary

**IndexedDB version 11 with syncMeta and syncState, and `repository.applyFirstCopy` that replaces the device's recipes, versions and batches in one transaction (drafts rule, waiting count and a store change signal included), proven on a profile built in the version-10 shape.**

## Performance

- **Duration:** 22 min
- **Tasks:** 3 (one tracer, one TDD, one auto)
- **Files modified:** 10 (6 created, 4 modified)
- **Suite:** 169 files, 5723 tests, all passing (baseline 165 files, 5685 tests)

## Accomplishments

- `db.js` is at `DB_VERSION = 11` with two guarded creates (`syncMeta`, `syncState`, keyPath `key`, no index). The reset block for profiles below 10 is untouched, and `db.js` holds no `.clear(` (the static ratchet in `db.test.js` passes).
- `applyFirstCopy({ recipes, versions, batches, bases, state })` runs after `openStore` has resolved, in one readwrite transaction over recipes, versions, batches, drafts, syncMeta and syncState. It reads `syncState` 'device' first and resolves `{ applied: false }` writing nothing when the device has joined; otherwise it clears the three record stores and syncMeta, puts the copy, the bases and the state, deletes the drafts the rule names, and resolves `{ applied: true }`. A mutation check (removing the hand abort) failed the all-or-nothing test, so the test does guard the abort.
- `draftsKeptAtFirstCopy` (pure): plan, record, amend and edit drafts stay when their version is in the copy; a create draft stays when `draftMatchesCreate` passes; unknown kinds and the family name `'pen'` go.
- `countWaiting` (pure) and `repository.waitingCount()` (one readonly transaction over the three record stores and syncMeta).
- `subscribeStoreChange` and `storeChangeRevision` on the repository: eleven methods raise the revision after their transaction completes; draft writes, reference-table writes, a refused `saveFirstVersionOver`, an `applyFirstCopy` that returns applied false and any rejected write raise nothing.
- `tests/db-upgrade-11.test.js` proves the 10-to-11 upgrade on a raw-IndexedDB version-10 profile (nine stores, a record in each, a pen draft and a create draft), with the edge cases the plan lists.

## Task Commits

1. **Task 1: version-10 profile opens at 11 and takes a first copy (tracer)** - `0096baa2` (feat)
2. **Task 2: drafts rule, waiting count, change signal (TDD)**
   - RED `acdaba35` (test)
   - GREEN `d7799511` (feat)
   - REFACTOR: none needed
3. **Task 3: old-shape proof of the upgrade, two pinned tests moved** - `0c80c9d9` (test)

**Plan metadata:** the docs commit after this file.

## TDD Gate Compliance

Task 2 only (the plan is `type: execute`; `workflow.tdd_mode` is not set). RED then GREEN, in order.

- **RED:** `firstCopyDrafts.test.js` and `waiting.test.js` run against stub modules (stubs return `{ keep: [], remove: [] }` and `-1`) and failed on their assertions (14 of 15 failed; the empty-list case passed on the stub). In `first-copy.test.js` the three drafts tests failed on assertions (the copy kept every draft, as Task 1 does) and the waiting-count and change-signal tests failed with `repository.waitingCount is not a function` and `repository.subscribeStoreChange is not a function`, the methods the task adds. Every target test ran and failed for the planned reason; none failed on load, syntax or fixture. The `gsd_run check tdd-red-evidence` classifier was not run: the gate is plan-level and `tdd_mode` is off.
- **GREEN:** all 578 tests under `src/domain` plus `src/store` pass.

## Decisions Made

- Clears stay in `repository.js`; nothing in `db.js` deletes records.
- A listener that throws is caught one at a time, so a committed write is never reported as rejected.
- Non-object entries in the draft list are not kept and are not named in `remove` (they have no key); a stored draft always has one, so this is a guard, not a path.
- The change signal reaches the saving tab only. Another tab's save is seen on that tab's next own change or open; sending between tabs and devices is Phase 17's.
- `syncState` carries no `makerId`. Phase 18's SIGN-05 (a copy kept after sign-out is never shown to another sign-in) needs to know whose copy it is and will add it; the field is additive, so do not assume it exists.

## Deviations from Plan

None - plan executed exactly as written. Two small points inside the plan's latitude: the RED commit carries two stub domain modules so the pure-function tests fail on assertions rather than on a missing import, and the draft kept/removed repository test uses a separate version id for the edit draft because a draft's key is its version id, so a record draft and an edit draft cannot share 'old-version'.

**Total deviations:** 0.

## Issues Encountered

None. The worktree has no `node_modules`; the main checkout's was linked (gitignored), no install run.

## User Setup Required

None - no external service configuration required.

## Deploy note (read before any deploy)

The dist build is NOT safe to deploy on its own. It raises every device to database version 11, which an older build cannot open, before any first copy exists. It ships with the rest of the phase at plan 16-15's deploy, and sprinkl.es is frozen from plan 16-05's merge until then.

## Next Phase Readiness

- Plans 16-08 to 16-11 can call `applyFirstCopy`, `deviceSyncState`, `waitingCount` and `subscribeStoreChange` (plan 16-11 recounts on the signal so a Save raises "Update needed - N waiting").
- Forward needs: `makerId` on `syncState` for Phase 18; between-tab change signal for Phase 17.

## Self-Check

- Created files present: firstCopyDrafts.js, firstCopyDrafts.test.js, waiting.js, waiting.test.js, first-copy.test.js, db-upgrade-11.test.js (all committed).
- Commits `0096baa2`, `acdaba35`, `d7799511`, `0c80c9d9` are on this branch.
- Whole suite passes: 169 files, 5723 tests.
- Acceptance greps: `DB_VERSION = 11` present; `syncState` in db.js; `.clear(` count in db.js 0; no `toBe(10)` left in db-upgrade-10.test.js; `'syncMeta'` in db.test.js; domain modules import no idb, react or store.

## Self-Check: PASSED
