---
phase: quick-261207-dos
plan: 01
subsystem: offline
tags: [service-worker, update, WR-01, phase-15]
requires: []
provides:
  - "Update reloads a tab the service worker does not control (first visit, Shift-reload)"
affects: [app/src/offline/newBuild.js]
key-files:
  modified:
    - app/src/offline/newBuild.js
    - app/src/offline/newBuild.test.js
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-REVIEW-DISPOSITION.md
decisions:
  - "startNewBuildWatch records controlledAtStart from an injectable nav; an uncontrolled tab waits for the new worker to be activated instead of onNeedReload"
status: complete
commits: 3
plan_head_before: ddfd3b562328d1c20b5fcbe3f2645d978c363440
plan_head_after: b5487ca40703e4757f70902ac2c44938564d7804
actuals:
  tokens: 9000
  tasks: 2
  commits: 3
completed: 2026-12-07
---

# Phase quick-261207-dos Plan 01: Update in a tab the worker does not control Summary

Update now works in a first-visit or Shift-reload tab: the press records whether the page was controlled when it registered (the fact workbox-window uses as isUpdate), and in an uncontrolled tab it waits for the new worker to be activated, then writes again and reloads. It no longer waits 10 s for an onNeedReload that never comes.

## Commits

- 8a0af09e test: RED tests (U1 to U10, C1) and a `controlled` option on the `watching()` helper
- 6695df3e fix: `controlledAtStart`, `untilActivated`, `nav` injectable, and `takeOnce` choosing the wait
- b5487ca4 test: three new walk lines per engine, WR-01 recorded as fixed

## Test results

- RED commit: U1, U2, U3, U5 and U7 failed (as predicted); U4, U6, U8, U9, U10 and C1 passed as guards, as did every existing test.
- After the fix: newBuild.test.js plus Shell.update.test.jsx, 51 passed (40 before). Shell.update.test.jsx was not edited.
- Full suite: `Test Files 165 passed (165)`, `Tests 5669 passed (5669)`.

## Update walk

- Base build (6aa1b42e) in the same harness exited 1, `WALK FAIL 2 lines`: `FAIL uncontrolled tab update reloads into build B: page.waitForFunction: Timeout 20000ms exceeded. (webkit)` and the same `(chrome)`. The other 24 lines passed, including `uncontrolled tab offered` and `controlled tab kept its page ...`.
- Fixed build: `WALK PASS 26 checks`. Per engine (webkit and chrome): `PASS uncontrolled tab offered`, `PASS uncontrolled tab update reloads into build B`, `PASS controlled tab kept its page while the uncontrolled tab updated`.

## Guards

- `controlledAtStart` 4, `untilActivated` 2, `statechange` 3, `nav = globalThis.navigator` 1 in newBuild.js.
- Non-comment `reload()` lines: 3 (unchanged, no new reload call site). `Interval`: 0.
- useNewBuild.js, sw.js, main.jsx and Shell.update.test.jsx untouched (git status showed only the files above). app/dist does not exist and was not written. Scratch builds and folders removed. PID 14958 never touched; no vite process started.

## Deviations from Plan

None. The plan's verify one-liner was run as separate steps (build, walk, checks) because the shell here refuses compound commands.

## Observations

- A controlled tab shows no offer if another tab presses within about 200 ms of the install: vite-plugin-pwa adds its controlling listener only in the prompt that follows. It predates this item and was not changed (the walk waits for kept's offer before pressing).
- The fix is device-unverified. Playwright WebKit and desktop Chrome are not the iPad. A device check needs a deploy after the merge and a tab the worker does not control, which on the iPad means clearing the site's data first.

## Known Stubs

None.

## Self-Check: PASSED

Commits 8a0af09e, 6695df3e and b5487ca4 are in the branch; the four modified files exist.
