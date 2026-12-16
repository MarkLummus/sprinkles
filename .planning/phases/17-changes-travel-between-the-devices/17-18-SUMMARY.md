---
phase: 17-changes-travel-between-the-devices
plan: 18
subsystem: ui
tags: [sync, words, domain, pure-module, vitest]

requires:
  - phase: 17-changes-travel-between-the-devices
    provides: "syncState.js (plan 17-02): whichState, barLine, pageBlock, clockTime, spokenLine"
provides:
  - "Couldn't check: one more state in whichState, barLine and pageBlock for a failed run with nothing waiting"
  - "pageBlock inputs lastCheckedAt and now; the line's three endings (Last checked HH:MM., Last checked D Mon., none)"
affects: [17-08, 17-10, 17-11]

actuals:
  tokens: 7200
  tasks: 2
  commits: 3
plan_head_before: 309bdcede9d3f5143ecd8e6b7aecbece38511c10
plan_head_after: b8d610c41bdf0bddd05e4eb31c77bec5c631516a

tech-stack:
  added: []
  patterns:
    - "A failed run takes one slot in the precedence function, worded by what waits (Couldn't send with waiting above 0, Couldn't check with 0)"

key-files:
  created: []
  modified:
    - app/src/domain/syncState.js
    - app/src/domain/syncState.test.js

key-decisions:
  - "The failed slot sits where Couldn't send sat: after Update needed, before N things to look at and before Sending; offline hides it, as it hides Couldn't send"
  - "Same local day is decided from local year, month and date of both times; the earlier-day date is built from the local parts and handed to dayMonthWords, never the UTC date"
  - "A lastCheckedAt on a later day than now reads with its date, as any other day does (plan's flagged assumption)"

requirements-completed: [SYNC-05]

coverage:
  - id: D1
    description: "A failed run with nothing waiting reads Couldn't check in the bar (attention, no second phrase) and in the State block (lead, line, Check now filled), never Up to date"
    requirement: SYNC-05
    verification:
      - kind: unit
        ref: "app/src/domain/syncState.test.js#Couldn't check, a failed run with nothing waiting"
        status: pass
    human_judgment: false
  - id: D2
    description: "The line ends Last checked HH:MM. (same local day), Last checked D Mon. (any other day) or with nothing (no check on record)"
    requirement: SYNC-05
    verification:
      - kind: unit
        ref: "app/src/domain/syncState.test.js#ends the line with Last checked 12 Dec. when the last check was on an earlier local day"
        status: pass
    human_judgment: false
  - id: D3
    description: "Couldn't check is said once aloud when the bar's words become it, nothing while it stands, and Up to date. when the next line is Up to date"
    requirement: SYNC-05
    verification:
      - kind: unit
        ref: "app/src/domain/syncState.test.js#spokenLine, the polite line once per change of words"
        status: pass
    human_judgment: false

duration: 4min
completed: 2026-12-16
status: complete
---

# Phase 17 Plan 18: Couldn't check Summary

**A sync run that failed with nothing waiting now reads "Couldn't check" in the bar and "Couldn't check for changes" with a "Check now" button on This device, with the time or date of the last check that went through, and never reads Up to date.**

## Performance

- **Duration:** about 4 min
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- `whichState` gives a failed run (not offline) one slot after Update needed: `Couldn't send` with waiting above 0, the new `Couldn't check` with waiting 0. It comes before N things to look at and before Sending, so a run in progress does not turn it to Sending.
- `barLine` answers `{ state: 'attention', first: "Couldn't check", second: null }` whatever `lookAt` is.
- `pageBlock` takes `lastCheckedAt` and `now`. For the new state: attention mark, lead "Couldn't check for changes", label "Check now", filled, not busy, and the line "Sprinkles will try again. Changes from other devices may not be here yet." followed by " Last checked HH:MM." (same local day), " Last checked D Mon." (any other day, through `dayMonthWords`) or nothing (`lastCheckedAt` null). Every other state is as plan 17-02 built it.
- `spokenLine` needed no change: the built rules already say "Couldn't check." once, nothing while it stands, and "Up to date." after it. Three tests pin it.
- The two K09 tests of plan 17-02 are moved on purpose, each with a comment line saying plan 17-18 moved it.

## Task Commits

1. **Task 1 (tracer): Couldn't check in the bar and the State block** - `d91f3727` (feat). Its `<verify>` was automated only, so it was re-run after the commit (69 tests passed) and expansion continued.
2. **Task 2 RED: the line's three endings, the order, what is said aloud** - `be52088c` (test). 3 tests failed as the plan predicted: the earlier-day ending, the 23:59-to-00:01 boundary and the later-day case. The other new tests (order, spoken, the variant lookup, the all-combinations test) already passed, because Task 1 built the state and the same-day and null endings.
3. **Task 2 GREEN: the earlier-day ending** - `b8d610c4` (feat)

## Files Created/Modified

- `app/src/domain/syncState.js` - the new state; `checkedWhen` for the line's ending; header and order comments updated
- `app/src/domain/syncState.test.js` - two K09 tests moved, 18 new tests (87 in the file, was 67)

## Decisions Made

See `key-decisions`. Every string is the board's (couldnt-check.html, "The words" table, and README decisions 15 to 17): "Couldn't check", "Couldn't check for changes", the two sentences, "Last checked", "Check now". No word was needed that the board does not draw.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. The file also passes under TZ=UTC, Pacific/Auckland and America/Los_Angeles.

## Test counts

Baseline at base commit: 203 files, 6842 tests. After this plan: 203 files, 6862 tests, all passing (+0 files, +20 tests). `sh -c 'cd app && npx vitest run src/domain'`: 37 files, 1446 tests passing.

## Acceptance criteria

`grep -c "Couldn't check for changes"` 1; `grep -c "Check now"` 1; `grep -c "plan 17-18 moved"` in the test file 2; `grep -c "^import"` 1; `grep -c "Last checked"` 1; `grep -c "dayMonthWords"` 4. The module reads no clock (`now` is given).

## Known Stubs

None.

## Threat Flags

None. T-17-67 is mitigated: a test over every combination of the boolean inputs with waiting 0 and failed true asserts Up to date is never answered, in the bar or on the page.

## Deploy

Main is safe to deploy once this lands: no screen calls `barLine` or `pageBlock` yet (plans 17-10 and 17-11).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plan 17-08's `getState` must supply `failed` for a run that failed with nothing waiting and `lastCheckedAt` (the time of the last check that went through, kept on the device so the state stands across a reload, decision 17); plan 17-11 must pass `lastCheckedAt` and `now` to `pageBlock`. Both are the callers' work, not this module's.

---
*Phase: 17-changes-travel-between-the-devices*
*Completed: 2026-12-16*

## Self-Check: PASSED

- FOUND: app/src/domain/syncState.js
- FOUND: app/src/domain/syncState.test.js
- FOUND commits: d91f3727, be52088c, b8d610c4 (each an ancestor of HEAD)
