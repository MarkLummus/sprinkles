---
phase: 15-sprinkles-opens-with-no-connection
plan: 06
subsystem: offline-shell
tags: [decision-12, home-screen-advice, spike-record]
requires:
  - phase: 15-sprinkles-opens-with-no-connection
    provides: plan 15-05's spike runs, findings, D-04 and rows 14 and 15
provides:
  - Mark's answers on decide-home-screen-advice (advise) and decide-manifest-and-icon (as-proposed), quoted in 15-SPIKE.md
  - the words that ship, as one json block between the words-that-ship markers, for plan 15-09
  - Outcome line "implemented"
affects: [15-09, 15-10]
actuals:
  tokens: 4500
  tasks: 3
  commits: 2
plan_head_before: d81891cf1a7820e4f17ec26c66828f80a2446a45
plan_head_after: 500d29860029410089dd1308979cf3bdd1e645ca
tech-stack:
  added: []
  patterns: []
key-files:
  created: []
  modified:
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md
key-decisions:
  - "Decision 12 answered advise (Mark, 2026-12-06T23:58:40.171Z): the advice ships with row 14's words unchanged, both proposed sentences included"
  - "Manifest answered as-proposed (Mark, 2026-12-06T23:59:10.335Z): Sprinkles, white, no icon in this phase"
requirements-completed: []
duration: 10min
completed: 2026-12-07
status: complete
---

# Phase 15 Plan 06: Decision 12 answered Summary

**Mark answered `advise` on the Home Screen advice and `as-proposed` on the manifest, so plan 15-09 builds the advice with row 14's words unchanged, held in 15-SPIKE.md as one json block.**

## What Mark answered

- `decide-home-screen-advice`: `advise`, resolved 2026-12-06T23:58:40.171Z. He wrote no words. Both proposed sentences (clearing website data; the narrow iPad window) are kept as proposed, because the option he chose names them as included and he wrote no change.
- `decide-manifest-and-icon`: `as-proposed`, resolved 2026-12-06T23:59:10.335Z. He wrote no words. Sprinkles, white, no icon; the build's manifest and its test are unchanged.

Outcome: implemented. Plan 15-09 runs and does not wait for an icon. OFFL-03 stands as written, so REQUIREMENTS.md is untouched. No skip record is written, because plan 15-09 is not skipped.

## What follows

- Plan 15-09 copies the json between `<!-- words-that-ship:start -->` and `<!-- words-that-ship:end -->` in 15-SPIKE.md "Decision 12" and checks its tests against it. The block parses, has both devices, `clearing` and `narrow` on each, and every step lead ends in a full stop.
- The iPhone words rest on Mark's `advise`, not on a device reading: the iPhone was not tried (phone work deferred); the advice rests on the iPad alone, as row 14 said.
- Deploy safety: this plan changed no app code and no build input, only planning files. The wave's deploy safety is plans 15-07's and 15-08's.

## Task Commits

1. **Task 1: Decision 12 laid out** - `5fe19887` (docs)
2. **Task 2: Mark answers** - no commit; the checkpoint was satisfied before this run (rows 14 and 15 written to Mark's List by the orchestrator, answered 2026-12-06T23:58:40Z and 23:59:10Z)
3. **Task 3: answers recorded and words set** - `500d2986` (docs)

## Files Created/Modified

- `.planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md` - "Decision 12" holds the answers, the Outcome line, the outcome table and "Words that ship"

## Decisions Made

None beyond Mark's two answers above.

## Deviations from Plan

**1. [Dispatch constraint] ROADMAP.md decision row 12 not edited by this run**
- **Found during:** Task 3
- **Issue:** The plan asks for decision row 12 of `.planning/ROADMAP.md` to be answered in place. The dispatch told this executor not to update ROADMAP.md (the orchestrator owns it), and the commit that staged ROADMAP.md was blocked. The edit was reverted in the worktree (`git checkout -- .planning/ROADMAP.md`), so the worktree's ROADMAP.md is unchanged.
- **Fix:** The exact replacement is handed to the orchestrator in the return message: the third cell of row 12, starting "OPEN." through "...raised with its result before the advice is built", becomes "ANSWERED 2026-12-06: advise (Mark, decide-home-screen-advice), on the spike's evidence in phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md (Findings, D-04, Decision 12); the words that ship are there too. OFFL-03 stands as written". No other line changes. This is open until the orchestrator applies it.
- **Files modified:** none

Task 1's row check ran in the worktree (`ROWS PASS 15 rows`, 15 `PASS row` lines). `npx vitest run tests/pwa-config.test.js` passed (17 tests) with a symlinked, uncommitted `app/node_modules`.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- 15-SPIKE.md has one `Answer:` line, no "not yet given", one `Outcome: implemented` line, and the json parses with both devices (checked by the plan's acceptance command).
- Commits `5fe19887` and `500d2986` are ancestors of HEAD.
