---
phase: quick-261214-rnx
plan: 01
quick_id: 261214-rnx
subsystem: ui
tags: [this-device, state-block, device-state, sketch-021]
status: complete
requires:
  - phase-16 waitingCount and DeviceStateProvider
provides:
  - "/this-device State block on a device that is not behind (tick or ring, no button), shown once the device state is known"
  - "DeviceStateContext value gains `known`"
affects:
  - app/src/ui/ThisDevicePage.jsx
  - app/src/ui/DeviceState.jsx
  - app/src/ui/deviceStateContext.js
key-files:
  modified:
    - app/src/ui/ThisDevicePage.jsx
    - app/src/ui/DeviceState.jsx
    - app/src/ui/deviceStateContext.js
    - app/src/ui/ThisDevicePage.test.jsx
    - app/src/ui/Shell.behind.test.jsx
  created:
    - .planning/quick/261214-rnx-this-device-when-the-device-is-not-behind-decide-this-devic/261214-rnx-this-device-probe.mjs
decisions:
  - "The not-behind block waits for `known` (open check settled and count read once); with no provider `known` is false and the page keeps its Page title only."
metrics:
  tasks: 3
  commits: 3
  files: 6
actuals:
  tokens: 14000
  tasks: 3
  commits: 3
plan_head_before: a88acc38a99b93655b5c591501ab2f0943c4ea1c
plan_head_after: bcfbc012bad936f5ec20ed2832a883f0da5c6388
commits: 3
completed: 2026-12-14
---

# Phase quick-261214-rnx Plan 01: This device, not behind Summary

/this-device on a device that is not behind now shows the library State block of sketch 021 decision 9: the tick, "Up to date" and "Nothing to send." when nothing waits, or the ring, "N changes waiting" ("1 change waiting") and "Saved on this device, not yet sent." when changes were saved since the copy, with no button, only once the open-time check has answered and the count has been read.

Nothing here is device-verified: every figure is Playwright WebKit and Chrome on the Mac, not the iPad.

## Commits

- `369cf145` test: the two test files (RED)
- `5426bda0` feat: ThisDevicePage.jsx, DeviceState.jsx, deviceStateContext.js (GREEN)
- `bcfbc012` test: the WebKit and Chrome probe

## RED (Task 1)

Run of `src/ui/ThisDevicePage src/ui/Shell.behind` before the feature: `Tests 9 failed | 25 passed (34)`. The nine, all at the block's absence (a null block, or "the screen did not reach the expected state"):

- ThisDevicePage.test.jsx: not behind, known, nothing waiting; not behind, known, 1 waiting; 3 waiting; 12 waiting; 120 waiting.
- Shell.behind.test.jsx: joined, central not ahead ("Up to date" over "Nothing to send."); a Save in the same tab moves the count (1, then 3); the open check held, then "Up to date"; opened with no connection.

The held-check-on-a-behind-device test, the not-known test, the no-provider test, the behind-with-waiting test and every earlier test passed at HEAD as planned.

## GREEN (Task 2)

`npm --prefix app test -- src/ui/ThisDevicePage src/ui/Shell.behind src/ui/Shell.tools tests/hosting-repo src/ui/tabindex-scan src/ui/library/StateBlock`: 6 files, 210 tests pass. The commit names only the three source files. No CSS, token or library file changed.

Full `npm --prefix app test`: 193 files, 6419 tests pass (baseline on main 6407, plus the 12 new tests).

## Probe (Task 3)

Scratch build with `SPRINKLES_CENTRAL=on` into a scratchpad folder (not app/dist). Last line: `PROBE PASS 16 checks`, exit 0, no FAIL line. app/dist untouched (`git status --porcelain app/dist` empty); PID 14958 still running.

Figures, 1366 by 1024, hasTouch, WebKit 26.6 and Chrome 158 (same in both engines unless noted):

- Board frames now1, now2, nowA, nowW: block 640 by 98.7; titleGap 20 (now1, now2); tools x 950.5, 1081.4, 1209.8 (WebKit), 954, 1083.8, 1210.8 (Chrome); stops "Places, Sprinkles, Search, Import, Export".
- Built, nothing waiting: block 640 by 98.7, titleGap 20, lead "Up to date", line "Nothing to send.", tools x and stops identical to the board, no button, coarse pointer true. Markup, boxes of mark, lead and line, and font size, weight, line height and family match now1 and nowA within 0.5 px.
- Built, 3 changes waiting: block 640 by 98.7, titleGap 20, lead "3 changes waiting", line "Saved on this device, not yet sent.", the same matches against now2 and nowW.
- Built, 1 change waiting (not drawn): ring (one circle, no path), block 640 by 98.7, titleGap 20, no button. This also shows two batches put back exactly as they were count none.
- Built, behind: "Update needed", its line, block 640 by 121.2, titleGap 20, status item in the bar, as built.
- No page error and no failed request in either engine.

Screenshot pairs read (scratchpad `.../rnx/shots`, board frame beside built page): now1 and now2 in WebKit and Chrome, nowA and nowW in WebKit, plus built "one" and "behind". The bar (mark, wordmark, Search, Import, Export), the focused title ring, and the block's mark, lead, line, border and size look the same in each pair. The one visible difference: in WebKit the board's 380 px frame shows a thin rule along its bottom edge, which is the frame's window edge on the board, not part of the page; the page clip has none. No other difference was found.

## For Mark

- The count is of records, not of Saves: two Saves to one version read "1 change waiting", and a record changed back to its base reads none.
- A behind device opened with no connection reads "Up to date" until the next opening with a connection (the board's drawn limit, pinned by a test).
- The added `known` gate is not drawn on the board. It exists so a behind device never says "Up to date" before its check answers; a build without the central store keeps the Page title only.

## Deviations from Plan

None - plan executed as written. (The probe compares the bar readings, tools x and Tab stops, against now1 and now2 only, since nowA and nowW hold the block alone with no bar.)

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- Probe file, SUMMARY and the five source and test files exist; commits 369cf145, 5426bda0, bcfbc012 are ancestors of HEAD.
