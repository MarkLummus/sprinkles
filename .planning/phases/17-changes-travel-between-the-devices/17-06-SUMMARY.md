---
phase: 17-changes-travel-between-the-devices
plan: 06
subsystem: store
tags: [sync, repository, indexeddb, fake-indexeddb, clash-02, clash-03, sync-06, sync-08]
status: complete

requires:
  - phase: 17-01
    provides: decidePulled (mergeApply.js) and sameRecord (canonical.js)
  - phase: 17-02
    provides: entryWords, whose input lookAtEntries supplies
  - phase: 17-04
    provides: the kept and syncNotes stores (DB_VERSION 12)
  - phase: 17-17
    provides: the has-child refusal on Save over, which the waitingChanges madeFrom truth rests on
provides:
  - "repository.waitingChanges, markSent, applySent, applyPulled, retrySetAside, applyHeld, lookAtEntries, clearEntry, pendingClears"
  - "transfer.js recordProblems(tbl, record, scales) and the keptCopies Export section (ignored on Import)"
  - "app/src/store/sync-apply.test.js, the device side of every outcome in fake-indexeddb"
affects: [17-08, 17-09, 17-11, 17-12, 17-13, 17-16]

requirements-completed: [SYNC-03, SYNC-06, SYNC-07, SYNC-08, CLASH-02, CLASH-03]

actuals:
  tokens: 24400
  tasks: 3
  commits: 2
plan_head_before: 6ff6d4dfdac529bbe58ecdf91fee5502d0cd3d21
plan_head_after: c238d729fe43737f91f31abe7d04f2a10da00b1f

key-files:
  created:
    - app/src/store/sync-apply.test.js
  modified:
    - app/src/store/repository.js
    - app/src/store/transfer.js
    - app/src/store/repository.test.js
    - app/src/store/transfer.test.js
    - app/src/store/seed-data-scan.test.js
    - app/tests/db-upgrade-11.test.js

key-decisions:
  - "Bodies cross the seam as objects out (waitingChanges) and as object or JSON text in (markSent, applySent, applyPulled): parseBody takes either, so plans 17-07 and 17-08 may pass the wire text as it is"
  - "applySent(sent, answer, { openPens }): sent is the posted changes ({ tbl, id, opKey, body }), answer the results array or { results }, paired by opKey and then by index"
  - "A kept row's keptAt is this device's own clock at the first store of that keptId, never changed by a later pull (A5)"

duration: 25min
completed: 2026-12-16
---

# Phase 17 Plan 06: The device side of sync behind the repository seam Summary

**Every device-side write of sync is one tested transaction in `repository.js`: what waits, what an answer changes, how a pulled page lands without touching an open pen or a kept draft, what is set aside and retried, what is listed under To look at, and kept copies in the Export.**

## Performance

- **Duration:** about 25 min
- **Tasks:** 3
- **Files:** 1 created, 6 modified
- **Tests:** 200 files, 6691 tests, all passing (baseline 199 files, 6623 tests; this plan adds sync-apply.test.js with 56 tests and 12 more across repository.test.js and transfer.test.js)

## Accomplishments

- `waitingChanges()` answers, in one readonly transaction, every recipe, version and batch that differs from its base or has none, as `{ tbl, id, baseRev, body }` with `base` and `madeFrom { versionId, body }` on a batch. A record refused for a reason that depends on its body alone is left out while its body equals its unsent note's body (K37); `waitingCount()` leaves out the same records, so the bar and the send agree.
- `markSent`, `applySent`: the answer rules of the plan. A guarded record's answer body is held on `incoming` with `answer: true` and the base rev left; an unguarded record takes the answer body (merged, late, a clash where the store kept its other part); a record changed since the send takes the sent body as base only (K36); refused writes an unsent note; any other outcome removes it (K31); a held incoming at or below the answer's seq is dropped (D-10). Resolves `{ applied, held }`.
- `applyPulled(page, { openPens, moveCursor })`: items in seq order through `decidePulled`, set aside by `recordProblems`, the Sheet code rules and the reference gates (run to a fixed point, so a batch follows its set-aside version), kept items stored once with `keptAt` from the device's clock, the cursor set in the same transaction unless `moveCursor` is false (K14). Resolves `{ applied, held, kept, setAside }`, `held` naming guard holds only.
- `retrySetAside` and `applyHeld` re-run `decidePulled` with every input (guard, waiting change, waiting batch, sent), and `applyHeld` passes `answer: true` for a held store answer, so a late answer at the base rev lands when its pen is released (the round 4 recheck's HIGH, tested for cancel and for save).
- `lookAtEntries`, `clearEntry`, `pendingClears`: the To look at list newest first with the fields `entryWords` needs; Clear sets `clearPending` on a kept row (sent as a clear by the next run) or `cleared` on a note, and deletes nothing.
- `exportAll` reads `kept` in the same readonly transaction and returns it as `keptCopies`; `exportStore` writes it; Import never reads it. `STORE_SCHEMA_VERSION` stays 9.
- `recordProblems(tbl, record, scales)` in `transfer.js`: the import's own validators, the unsafe-key scan and the shape-number bound `firstCopy.js` holds.

## Task Commits

1. **Tasks 1 and 2: the device side of sync behind the repository seam** - `806968f2` (feat)
2. **Task 3: To look at, Clear, kept copies in the Export, an import as waiting changes (tests)** - `c238d729` (test)

The tracer's `<verify>` is automated only, so it was re-run after the code landed (`first-copy`, `repository` and `sync-apply` tests passed) and expansion continued.

## Executor notes from the plan

**Round 5 recheck, item 3 (guarded answer with nothing to hold).** Built as the note says: when the record is guarded and the answer has no body, or a body equal to the record, the base takes the answer's rev and seq as in the unguarded case, nothing is held and the record is not in `held`. Test: "a bodiless applied answer under a guard moves the base rev, holds nothing and leaves held empty, so the same run second pull of the own record is skipped". It asserts the base rev moves to 2, `applySent` resolves `{ applied: [], held: [] }`, and an `applyPulled` of the device's own record at that rev under the same open pen resolves empty lists (skipped, so no pen sentence is raised).

**Astra review after round 5, A5 (`keptAt`).** Built as the note says: the device sets `keptAt` from `Date.now()` when it first stores a kept row, the clock a note's `createdAt` comes from, and a later pull of the same keptId changes nothing (it only takes `clearedAt`). `lookAtEntries` sorts on that time, and for equal times the kept row with the higher seq comes first. Test: "two kept rows stored in one applyPulled share one clock value and list higher seq first; a second pull of the same keptId leaves its keptAt as it was". The clock is read once per `applyPulled`, so every kept row of one call carries one value. **Consequence:** two devices can order old entries differently. A device that joins late stores every older kept row in its first run with one `keptAt` (so they order by seq among themselves, and after nothing but its own newer entries), while a device that saw each row as it came orders them by when it saw them.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `store/transfer.js` added to the seed-data-scan allow-list**
- **Found during:** Task 1
- **Issue:** `recordProblems` holds a pulled version and batch to the shape-number bound `firstCopy.js` holds, which reads `VERSION_SCHEMA_VERSION` from `data/olive-oil.js`. `seed-data-scan.test.js` fails any module outside its allow-list that imports from `app/src/data`.
- **Fix:** Added `store/transfer.js` to `ALLOWED_OUTSIDE_DATA` with a comment saying plan 17-06 did it and why, as `central/firstCopy.js` was added for the same read (plan 16-09). The scan's "stale entry" test still holds (transfer.js does import from `data`).
- **Files modified:** app/src/store/seed-data-scan.test.js (not in the plan's file list)
- **Commit:** `806968f2`

**2. [Task order] Tasks 1 and 2's source went in one commit**
- **Found during:** Task 1
- **Issue:** The three apply methods, the guard, the checks and `recordProblems` depend on one another (`applyPulled` calls the checks, `applySent` the guard), so a tracer-only subset would have been written and then rewritten.
- **Fix:** One commit holds the repository source, `recordProblems`, the moved pins and `sync-apply.test.js`; Task 3's tests are the second commit. Every behaviour line is a named test and all pass.
- **Commits:** `806968f2`, `c238d729`

**3. [Rule 3 - Blocking] The export pins moved in the first commit**
- **Found during:** Task 1
- **Issue:** The plan moves `repository.test.js`, `transfer.test.js` and `db-upgrade-11.test.js` pins under Task 3, but `exportAll` changed in the first commit and left them red.
- **Fix:** The pins moved with the source (each with a line saying plan 17-06 moved it on purpose); the new Task 3 tests followed.

**Total deviations:** 3 (1 allow-list entry outside the file list, 2 ordering). **Impact:** none on behaviour.

### Plan ambiguities settled (no behaviour outside the plan's lines)

- **Call shapes.** The plan leaves them open. `applySent(sent, answer, { openPens })` takes the posted changes (`{ tbl, id, opKey, body }`, `body` an object or JSON text) and the results (`[{ opKey, outcome, rev, seq, body, keptIds, reason }]` or `{ results }`), paired by opKey and then by index. `markSent(changes)` takes `{ tbl, id, opKey, body }`. `applyPulled` takes `{ items, cursor }` with items as plan 17-03 answers them: `{ kind: 'record', tbl, id, rev, seq, body }` and `{ kind: 'kept', keptId, tbl, id, why, seq, body, clearedAt }`, bodies as the store's JSON text (an object is accepted too). A record body that is not JSON is set aside with its text as the incoming.
- **`waitingChanges` bodies are objects**; the caller makes the text for the wire. `base` is set on a batch only (null with no base) and omitted on a recipe or version.
- **`applied` lists the records the call wrote** (an answer that only moves a base writes none), `held` the guard holds, `kept` the kept rows new to this device with `keptId`, `why` and `clearedAt` added to `{ tbl, id, recipeId }` so plan 17-08 can build `keptRecipeIds` without a second read; `setAside` the records set aside by a pull. `retrySetAside` resolves `{ applied, held }`.
- **`lookAtEntries` entries** carry `source` ('kept' or 'note') and `key` (the keptId or the note key), which `clearEntry` takes back, `at` (keptAt or createdAt), and `route { recipeId, versionId, batchId }` (null for a set-aside record). Kept `why` maps to `kind`: clash to clash; late-batch and late-child to late with `lock` batch or child.
- **Replay guard in `applySent`.** An answer the base already holds (same rev, same seq, base equal to the answer body) only drops the sent mark, so the same merged answer twice cannot reset the base to the sent body after the record took the answer body. Plan 17-08's commit ee14762e narrowed the guard: it now applies only when the stored record is no longer the sent body, or already equals the answer. So a late answer at the base rev, while the record is still the sent body, goes on to the rows below: the store body is taken, or held under an open pen. Before, it dropped only the sent mark and left the edit waiting for ever.
- **Held rows that now fail the checks.** `applyHeld` writes a set-aside note and clears the incoming (the plan lists four actions; a fifth outcome of `decidePulled` needs one).
- **A refused answer repeated** keeps its note's `cleared` and `createdAt` while the reason and body are the same, so a dependency refusal sent at each run does not undo a Clear.
- **`markSent` calls `changed()`**, as the plan says every write method does; plan 17-08 already suppresses the debounce during a run.
- **A Clear's answer** (`clears[].cleared`) is not read here: the pull brings `clearedAt`, which drops `clearPending`.

## Known Stubs

None.

## Threat Flags

None. The plan's register covers the new surface: pulled records are checked before any write (T-17-18), guarded records are held (T-17-19, T-17-51), kept drafts never leave the device (T-17-20), Import ignores `keptCopies` (T-17-21), held incomings are dropped by rev and seq (T-17-52), the reference gates and Sheet code rules run on every pulled record (T-17-53).

## Verification

- `sh -c 'cd app && npx vitest run src/store tests'`: 29 files, 753 tests pass.
- Full suite `npm --prefix app test`: 200 files, 6691 tests, all passing.
- Two mutations tried against `sync-apply.test.js` (the answer mark ignored in `applyHeld`; the guard taken out of `applySent`): each fails 4 and 5 tests.
- Acceptance greps: `async waitingChanges(` 1, `async applyPulled(` 1, `from 'idb'` outside db.js 0, `export function recordProblems` 1, `importAll` in sync-apply.test.js at least 1 (the test spies on the method and on the transactions opened), `keptCopies` in transfer.js 3, `STORE_SCHEMA_VERSION = 9` 1.
- No browser walk: nothing in the app calls these methods yet.

## Deploy

Main is safe to deploy once this wave lands: nothing in the app calls the new methods. The Export file now carries a `keptCopies` array (empty until a kept copy is pulled); an older build reading such a file ignores the key.

## Next Phase Readiness

Plan 17-08 calls `waitingChanges`, `markSent`, `applySent`, `applyPulled` (with `moveCursor` false for every only=kept page), `retrySetAside`, `applyHeld` and `pendingClears` with the shapes above; plan 17-11 reads `lookAtEntries` and calls `clearEntry`.

## Self-Check: PASSED

- FOUND: app/src/store/sync-apply.test.js, app/src/store/repository.js, app/src/store/transfer.js
- FOUND commits: 806968f2, c238d729 (each an ancestor of HEAD)
- Full suite: 200 files, 6691 tests passing.
