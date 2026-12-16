---
phase: 17-changes-travel-between-the-devices
plan: 01
subsystem: domain
tags: [sync, merge, clash, pure-functions, vitest]

requires:
  - phase: 16-central-store
    provides: the record shapes (recipes, versions, batches) and the sameRecord comparison the merge rule builds on
provides:
  - app/src/domain/canonical.js (canonical, sameRecord, fingerprint, moved out of firstVersion.js)
  - app/src/domain/merge.js (decideChange, mergeBatch, sendOrder, BATCH_PARTS, UNSAFE_NAMES)
  - app/src/domain/mergeApply.js (decidePulled)
affects: [17-05, 17-06, 17-07, 17-08, 17-12, 17-17]

actuals:
  tokens: 13700
  tasks: 3
  commits: 3
plan_head_before: 185b1558df0c54ee05e84512d324c12986ac71af
plan_head_after: 4a7b8b3d357eb05acbd307288e0a113f08df3608

tech-stack:
  added: []
  patterns:
    - "One pure clash rule that the Worker, the device and the test fake all call; merge.js imports only canonical.js so it can be copied byte for byte into app/worker/"
    - "Every outcome answers the body the store holds after it, so a device always learns what the store holds"

key-files:
  created:
    - app/src/domain/canonical.js
    - app/src/domain/merge.js
    - app/src/domain/merge.test.js
    - app/src/domain/mergeApply.js
    - app/src/domain/mergeApply.test.js
  modified:
    - app/src/domain/firstVersion.js

key-decisions:
  - "decideChange reads links flat per table (links.locked, links.codes, links.recipe, links.parent for a version; links.version, links.versionLocked, links.keptLate for a batch), as the behaviour lines name them"
  - "A batch the store holds is always merged by part, even at baseRev 0, where the base is ignored (a device that never had the record has no base), so a baseRev 0 send is a clash on every differing part"
  - "A batch merge answers clash when a part clashed, same when no part was taken, applied when the merged body equals the sent body, merged otherwise"
  - "An unsafe key inside madeFrom.body is refused as madefrom, not unsafe, matching the truth and the K06 behaviour line"

patterns-established:
  - "Refusals are checked in a fixed order (tbl, id, shape, id match, toolarge, unsafe, madefrom, fixed, recipe, parent, sheetcode, version) and answer the stored body with write false"
  - "The unsafe-key walk uses an explicit stack over Object.keys, so it neither assigns through a key nor overflows the call stack on a deeply nested body"

requirements-completed: [CLASH-01, CLASH-02, CLASH-03, SYNC-03, SYNC-06, SYNC-08]

coverage:
  - id: D1
    description: "canonical, sameRecord and fingerprint moved to canonical.js with their bodies unchanged; firstVersion.js re-exports sameRecord and fingerprint and firstVersion.test.js passes unchanged"
    requirement: "CLASH-01"
    verification:
      - kind: unit
        ref: "app/src/domain/firstVersion.test.js and app/src/domain/merge.test.js#canonical.js (the move out of firstVersion.js)"
        status: pass
    human_judgment: false
  - id: D2
    description: "decideChange answers applied, same, merged, clash, late or refused for one sent change, with the stored body for every outcome, equality by sameRecord and no clock"
    requirement: "CLASH-01"
    verification:
      - kind: unit
        ref: "app/src/domain/merge.test.js#decideChange"
        status: pass
    human_judgment: false
  - id: D3
    description: "A batch is merged by part (churn, tasting) against the device's base: different parts both land, the same part changed on both sides clashes with the incoming body winning and the stored body kept"
    requirement: "CLASH-02"
    verification:
      - kind: unit
        ref: "app/src/domain/merge.test.js#mergeBatch and #decideChange: a batch the store holds"
        status: pass
    human_judgment: false
  - id: D4
    description: "A version with a batch or a child is locked: a different edit is late and kept, and the D-11 restore and D-17 keep rows for a new batch's madeFrom"
    requirement: "CLASH-03"
    verification:
      - kind: unit
        ref: "app/src/domain/merge.test.js#decideChange: a version with a batch or a child is locked (CLASH-03) and #decideChange: a new batch and the version it was made from"
        status: pass
    human_judgment: false
  - id: D5
    description: "sendOrder puts recipes, version edits, new versions parent first, then batches, stable inside each group, for chains of any length and for cycles"
    requirement: "SYNC-03"
    verification:
      - kind: unit
        ref: "app/src/domain/merge.test.js#sendOrder"
        status: pass
    human_judgment: false
  - id: D6
    description: "decidePulled answers skip, setAside, hold (heldFor guard, waiting or batch), apply or adopt, with a held store answer passing the skip row at the base rev"
    requirement: "SYNC-06"
    verification:
      - kind: unit
        ref: "app/src/domain/mergeApply.test.js"
        status: pass
    human_judgment: false
  - id: D7
    description: "Refusals before any merge: table, id, shape, size, unsafe keys, fixed fields, missing recipe, parent, version, Sheet code taken, malformed madeFrom"
    requirement: "SYNC-08"
    verification:
      - kind: unit
        ref: "app/src/domain/merge.test.js#decideChange: refusals before any merge and #decideChange: the checks on a version"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-16
status: complete
---

# Phase 17 Plan 01: The clash rule as pure functions Summary

**One pure clash rule under app/src/domain/: decideChange, mergeBatch and sendOrder decide what the central store does with a sent change, and decidePulled decides what a device does with a pulled record, all tested under Node.**

## Performance

- **Duration:** 8 min
- **Tasks:** 3
- **Files:** 5 created, 1 modified
- **Tests:** 196 files, 6511 tests, all passing (baseline 194 files, 6434 tests; this plan adds 2 files and 77 tests)

## Accomplishments

- `canonical.js` holds canonical, sameRecord and fingerprint exactly as they were. `firstVersion.js` re-exports sameRecord and fingerprint, so every importer (repository.js, the pens, creationSave.js) and `firstVersion.test.js` are untouched.
- `merge.js` imports only `./canonical.js`. `decideChange({ change, current, links })` answers `{ outcome, write, body, keep, restore, reason }` for every row of the research decision table, including the locked-version check ahead of every rev row, the D-11 restore and the D-17 keep for a new batch's madeFrom, and the twelve refusals.
- `mergeBatch` merges a batch by its two parts against the device's base; `sendOrder` orders a send recipes, version edits, new versions parent first, batches.
- `mergeApply.js` `decidePulled` answers skip, setAside, hold (with `heldFor`), apply or adopt in the order the plan fixes, including the held-answer rule (answer true at the base rev passes the skip row) and the `sent` echo (K34, K35).
- The VersionChangedError doc comment now lists `has-child` among its reasons, ready for plan 17-17.

## Task Commits

1. **Task 1 (tracer): canonical moved out, decideChange answers create, plain save and same** - `6bb20752`
2. **Task 2: every row of the decision table, the batch merge, the checks and the send order (tests)** - `5cd1aeac`
3. **Task 3: what a device does with one pulled record** - `4a7b8b3d`

The tracer gate ran on the proven slice: `merge.test.js` and `firstVersion.test.js` passed before the expansion tasks.

## Deviations from Plan

### Auto-fixed Issues

**1. [Task order] merge.js was committed whole in Task 1**
- **Found during:** Task 1
- **Issue:** The plan has Task 1 commit only the three plain rows of decideChange and Task 2 commit the rest of merge.js. I wrote the whole rule in one pass, so Task 1's commit holds the complete `merge.js` and only the plain-row tests; Task 2's commit adds the named tests for every other row and changes no source.
- **Impact:** None on the result. Every behaviour line is a named test and all pass.
- **Commits:** `6bb20752`, `5cd1aeac`

**2. [Plan wording] firstVersion.js imports nothing from canonical.js**
- **Found during:** Task 1
- **Issue:** The plan says firstVersion.js imports canonical, sameRecord and fingerprint and re-exports two. Nothing else in firstVersion.js uses them, so an import would be unused. The file has one line `export { sameRecord, fingerprint } from './canonical.js';`, which still satisfies the acceptance criterion (one line with `from './canonical.js'`).
- **Files modified:** app/src/domain/firstVersion.js
- **Commit:** `6bb20752`

**3. [Plan wording] decidePulled does not read baseSeq**
- **Found during:** Task 3
- **Issue:** The plan names `baseSeq` beside `baseRev`. No row of the decision reads the seq (the rev alone orders pages), so the function takes `baseRev` only. A caller that also passes `baseSeq` changes nothing.
- **Commit:** `4a7b8b3d`

### Plan ambiguities settled (no behaviour outside the plan's lines)

- The plan describes `links` once as nested per table and its behaviour lines as flat (`links.locked`, `links.codes`, `links.recipe`, `links.parent`, `links.keptLate`, a null `links.version`). I took the flat reading; the header comment of merge.js documents it. Plans 17-05 and 17-07 build `links` to this shape.
- A madeFrom body that carries an unsafe key is refused as `madefrom` (the truth's wording and the K06 behaviour line), while an unsafe key in the batch body itself is `unsafe`.
- A batch merge outcome: `clash` when any part clashed, `same` when no part was taken (nothing to write, the device adopts the stored body), `applied` when the merged body equals the sent body, `merged` otherwise. The plan names `merged` for the stale-base cases and `applied` for the plain save; this extends both to the by-part rule at any baseRev.
- `baseRev` 0 against a stored batch ignores any `base` sent and treats every differing part as changed on both sides, so it takes the clash path (Pitfall 14).

**Total deviations:** 3 wording or ordering deviations, 0 code defects. **Impact:** none on behaviour.

## Known Stubs

None.

## Threat Flags

None. The modules add no network endpoint, file access or schema; nothing in the app imports them yet.

## Issues Encountered

None.

## Next Phase Readiness

Plan 17-05 can copy `merge.js` and `canonical.js` into the Worker; plans 17-06, 17-07 and 17-08 call `decideChange`, `sendOrder` and `decidePulled` with the shapes in the headers. Deploy: main is safe to deploy once this wave lands (nothing imports the modules).

## Self-Check: PASSED

- canonical.js, merge.js, merge.test.js, mergeApply.js, mergeApply.test.js: found on disk.
- Commits `6bb20752`, `5cd1aeac`, `4a7b8b3d`: found in HEAD's history.
- Full suite: 196 files, 6511 tests passing.
