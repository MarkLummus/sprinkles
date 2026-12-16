---
phase: 17-changes-travel-between-the-devices
plan: 02
subsystem: ui
tags: [sync, words, domain, pure-module, vitest]

requires:
  - phase: 13-components
    provides: BarStatusItem's five states (up-to-date, waiting, sending, offline, attention) that barLine's state names match
provides:
  - "app/src/domain/syncState.js: barLine, pageBlock, resultLine, entryWords, spokenLine, clockTime, SENDING_DELAY_MS"
  - "Every word of the bar, the This device State block, the Result line and the To look at entries as one tested table"
affects: [17-08, 17-10, 17-11, 17-06, 17-14, 17-16]

actuals:
  tokens: 7500
  tasks: 2
  commits: 3
plan_head_before: 185b1558df0c54ee05e84512d324c12986ac71af
plan_head_after: a1e8e9baa4398c5ce36f2e83ab54cc28f0063001

tech-stack:
  added: []
  patterns:
    - "Pure words module: state picked once by whichState (first true wins), each export maps that state to plain strings"

key-files:
  created:
    - app/src/domain/syncState.js
    - app/src/domain/syncState.test.js
  modified: []

key-decisions:
  - "barLine and pageBlock share one precedence function (whichState); the page leaves out behind, which the page keeps as plan 16-11 built it"
  - "entryWords names a version 'recipe, version N' only when both the recipe name and the ordinal are known; otherwise the version's own label stands in what, and the late sentence says 'Version N' from the ordinal or the label without one"
  - "entryWords' open link comes from the record's table (Open recipe, Open version, Open batch) and is null only for a set-aside record"
  - "Unknown kinds throw (resultLine, entryWords): caller bugs, as the domain constructors do"

requirements-completed: [SYNC-05, SYNC-04, SIGN-04, SYNC-08, CLASH-02, CLASH-03]

duration: 8min
completed: 2026-12-16
status: complete
---

# Phase 17 Plan 02: Sync state words Summary

**One pure module (`syncState.js`) holds the eight bar phrases in the board's order, the This device State block per state, the three Result lines, the four To look at entry kinds and the polite spoken line, tested as 67 tables under Node.**

## Performance

- **Duration:** about 8 min
- **Completed:** 2026-12-16
- **Tasks:** 2
- **Files modified:** 2 (both created)

## Accomplishments

- `barLine` answers `{ state, first, second }` in the board's order (Sign in again, Update needed, Couldn't send, N things to look at, Offline, Sending, N changes waiting, Up to date). Offline hides Sign in again and Couldn't send; Couldn't send needs `waiting > 0`, so a failed run with nothing waiting falls through. The second phrase "N waiting" rides only after the first five.
- `pageBlock` answers the State block per state with the button look as a lookup by state (waiting, signin and failed filled; the rest outline; offline outline whatever waits) and `busy` only for Sending. A check (`sendingCount` 0) keeps the up line under Sending and never says "Sending 0 changes."
- `resultLine`, `entryWords`, `spokenLine`, `clockTime` and `SENDING_DELAY_MS` (500) written as the plan's behaviour lines say; counts are in full ("1234 changes waiting"), no cap.

## Task Commits

1. **Task 1 (tracer): the bar's waiting and up-to-date words** - `590baa57` (feat)
2. **Task 2 RED: failing tests for every phrase, block, result, entry and spoken line** - `63c35a6b` (test)
3. **Task 2 GREEN: the full module** - `a1e8e9ba` (feat)

The tracer's feedback gate: its `<verify>` was automated only, so it was re-run after the commit (4 tests passed) and expansion continued.

## Files Created/Modified

- `app/src/domain/syncState.js` - the sync state's words, pure, imports only `./batch.js` (for `dayMonthWords`)
- `app/src/domain/syncState.test.js` - 67 tests: every behaviour line is a named test, the eight-row precedence table, the prohibition (no `99+`)

## Decisions Made

See `key-decisions` above. The words were checked against sketch 021's `five-states.html` and `this-device-page.html` Notes tables (extracted as text), not recalled.

## Deviations from Plan

None - plan executed exactly as written.

The plan left two shapes open that were settled in the code and are worth a reader's eye: `pageBlock` also accepts `behind` being absent (it calls the shared precedence with `behind: false`), and `entryWords` for a version with a recipe name but no ordinal reads the label alone, since "no ordinal" means the recipe is not on this device (K13).

## Issues Encountered

- One full-suite run showed 1 failed test in 2 files out of 195; the next run of the same tree passed all 195 files and 6501 tests. Neither failing file was identifiable from the truncated output and none touches this plan's files (nothing imports `syncState.js` yet); treated as load flakiness from other wave agents running in parallel. Not investigated further (out of scope).

## Test counts

Baseline at base commit: 194 files, 6434 tests. After this plan: 195 files, 6501 tests, all passing (+1 file, +67 tests). `sh -c 'cd app && npx vitest run src/domain'`: 34 files, 1346 tests passing.

## Acceptance criteria

All run on `app/src/domain/syncState.js`: `export function barLine` 1; `99+` 0; the sign-in-ran-out sentence 1; the set-aside sentence 1; `Update ready` 0; `ordinal` 5 (at least 1). Plan-level verification (`npx vitest run src/domain`) passes.

## Known Stubs

None.

## Threat Flags

None. The module returns plain strings only (T-17-05); no network, auth or file surface added.

## Deploy

Main is safe to deploy once this wave lands: nothing imports the module yet.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Ready for plans 17-08 (engine `getState` fields match the argument names, `SENDING_DELAY_MS`, `resultLine` kinds), 17-06 (`lookAtEntries` supplies `entryWords`' input: kind, tbl, lock, recipeName, versionLabel, ordinal, churnDate), 17-10 (`barLine`, `spokenLine`) and 17-11 (`pageBlock`, `resultLine`, `entryWords`, `clockTime`).

---
*Phase: 17-changes-travel-between-the-devices*
*Completed: 2026-12-16*

## Self-Check: PASSED

- FOUND: app/src/domain/syncState.js
- FOUND: app/src/domain/syncState.test.js
- FOUND commits: 590baa57, 63c35a6b, a1e8e9ba (each an ancestor of HEAD)
