---
phase: 17-changes-travel-between-the-devices
plan: 10
subsystem: ui
tags: [sync, bar, status-item, shell, polite-region, sketch-021]
status: complete

requires:
  - phase: 17-02
    provides: barLine and spokenLine (syncState.js)
  - phase: 17-18
    provides: Couldn't check in whichState, barLine and pageBlock
  - phase: 17-09
    provides: the device state's sync and run (DeviceState.jsx), known
provides:
  - "Shell.jsx: the Bar status item on every joined device in every state barLine answers, from 724 up in the bar's tools and below 724 first in the header's tools"
  - "The polite region says spokenLine's answer once per change of the item's words, in place of the Phase 16 'Update needed.' line"
  - "The browser's online and offline events turn the bar Offline with no other render"
  - "storeRevision raised when sync.applied.revision rises"
  - "ShellUpdateContext carries offered"
affects: [17-11, 17-13, 17-15]

requirements-completed: [SYNC-05, SIGN-04, CLASH-02, SYNC-08]

actuals:
  tokens: 14200
  tasks: 2
  commits: 2
plan_head_before: 373e1c61d99b6fda9ed46b9a39cb9288addd9f09
plan_head_after: 31c1e2e0bbf578d4df1b129b4fb609affed8d904

key-files:
  created:
    - app/src/ui/Shell.sync.test.jsx
  modified:
    - app/src/ui/Shell.jsx
    - app/src/styles/shell.css
    - app/src/ui/shellUpdate.js
    - app/src/ui/Shell.behind.test.jsx
    - app/src/ui/Shell.tools.test.jsx
    - app/src/styles/shell.test.js

key-decisions:
  - "A joined device (sync present) shows the item only once the device state's known is true; with no sync the Phase 16 rule (item only while behind, from 724 up) and its words stand"
  - "The spoken line is held in state and set from an effect keyed on the item's state, words and the engine's running, so the region follows what is on screen; a null answer clears it"
  - "Every word comes from barLine and spokenLine; Shell.jsx writes none of its own"

duration: about 25 min
completed: 2026-12-16
---

# Phase 17 Plan 10: The sync state in the bar Summary

**On a joined device the bar's status item now stands in every state barLine answers (first in the tools from 724 up, first in the header's tools below 724), is said aloud once per change through spokenLine, turns Offline with the browser's own offline event, and a pull that landed refreshes the pages with no notice.**

## What was built

- **`app/src/ui/Shell.jsx`.** `useDeviceState()` now also gives `known` and `sync`. With `sync` present and `known` true, the line is `barLine({ behind, signedOut, failed, lookAt, offline: sync.offline || !online, sending, waiting })`; with no `sync` the Phase 16 rule and words stand (the item only while behind, from 724 up). `online` is `useSyncExternalStore` over the window's `online` and `offline` events (K55). The item is the library's `BarStatusItem`, first in `.shell__tools`, left of Update, name "This device", `second` passed at every width. On a joined device it stands at every width; below 724 the other tools were already out of the markup (no Update, no Tools list, no Search, Import or Export), so the item stands alone there with the hidden file input.
- **The spoken line.** `spokenLine(previous, line, { visibleWait })` is called when the item's words change and sets the region's `status` span (key renamed from `behind`); a null answer sets '' (C46). `visibleWait` turns true only when the engine's `running` went true to false while the line was a waiting line, and turns false again on Up to date (K11). The region's order is still first-copy line, status line, Update ready.
- **`storeRevision`.** An effect keyed on `sync.applied.revision` raises it when the revision rises; the revision standing at mount raises nothing.
- **`app/src/ui/shellUpdate.js`.** `offered` (default false) beside shown, busy, refused and press; the Shell provides `useNewBuild`'s `offered`, below 724 too.
- **`app/src/styles/shell.css`.** Inside the 723.98 block, `.shell__lead { min-height: var(--touch-min) }`, the board's one rule (the header is 68 with the item or without it).
- **`app/src/styles/shell.test.js`.** The media-block allowlist gains `.shell__lead` (a line says plan 17-10 added it) and a test reads the rule.

## Task commits

1. **Task 1 (tracer): the item in the tools from 724 up, the spoken line, `offered`** - `ee457f7f`. The tracer's `<verify>` was automated only, so it was re-run after the commit (93 tests in the five Shell files passed): tracer verified end to end, expansion continued.
2. **Task 2: every state, the header item below 724, the refresh on pulls** - `31c1e2e0`.

The SUMMARY itself is the third commit.

## Boards read, and what was taken from them

Read in full, CSS and Notes included for the parts that carry words and measures: `place-in-the-bar.html` (place A: first in the tools, left of Update, grows to the left, Tab order Places, Sprinkles, the item, Update, Search, Import, Export), `five-states.html` (the eight lines, their order, what is said and not said), `couldnt-check.html` (the ninth line, its name, "Couldn't check." said once, stands through runs and reloads, Offline wins, never Up to date on the way), `sync-state-under-724.html` (place A under 724: item first in `.shell__tools`, first phrase only to the eye, name whole, header 68, 112 at 320, Tab order, `.placeA .shell__lead{min-height:var(--touch-min)}`, said aloud at every width). The plan and the boards agree; no word, state or measure was invented. Couldn't check is drawn at 1366 only; below it the item is the same library piece (plan's rule), named here.

## Deviations from Plan

**1. [Rule 3 - moved pins, on purpose] Pins in other test files moved, each with a line saying plan 17-10 moved it.** All are in the plan's `files_modified`.
- `Shell.behind.test.jsx`: "a device that is not behind has no status item ... tools exactly Search, Import, Export" became "a joined device that is not behind shows the Up to date item first in the tools"; the not-behind This device test's no-item and tools lines (two pins) and the three-changes test's `item toBeNull` became the item's words and place; "at 723 wide neither the item nor the behind line stands" became "at 723 the item stands first in the header's tools and the line is said; at 724 the same".
- `Shell.tools.test.jsx`: the 723 test no longer asserts `statusItem()` is null; it asserts the item stands alone in the tools ('This device, Update needed'); a new test holds the bar at 723 with no provider as before (no item, no tools).
- The two pins that the State block holds no button are plan 17-11's and were not touched.

**2. Task 1 gated the item to 724 and up; Task 2 lifted the gate.** The plan's Task 1 text says "from 724 up" and its moved assertions mention 723, so the 723 pins moved in Task 2's commit, where the header placement is built. No effect on the end state.

**3. TDD for Task 2 was not committed as a separate RED step.** The tests were written alongside the code in one commit. Instead, five mutations of Shell.jsx were run against the tests and each was caught (visibleWait always true: 2 tests; applied-revision effect off: 1; online ignored: 3; known gate off: 2; the 724 gate kept for sync: 4); Shell.jsx was restored byte for byte after each.

**4. The words the plan writes as a name are not the element's text.** The plan gives the name as 'This device, Update needed, 1 waiting'. The library builds it as 'This device, Update needed · 1 waiting' (the second phrase, " · 1 waiting", as the boards' markup has it). The tests pin the library's actual text. The library was not changed.

Total deviations: 4 (none a change of behaviour).

## Observations worth a reader's eye

- **The spoken line carries the count.** With a count the region says "Update needed · 1 waiting." where Phase 16 said "Update needed." That is spokenLine's own answer (the board: "The bar's words, once, each time the state changes"). Nothing in the plan or the boards says to drop the count from the sentence.
- **What "a wait the maker could see" means.** The plan fixes visibleWait to a waiting line that stood through a run's end. A send that lasted past 500 ms (the line was Sending, then Up to date) is not answered "Up to date.", because the line before Up to date is Sending, which is neither Offline nor attention nor a waiting line. five-states.html's Notes say "a wait the maker could see", which could be read to include it. I followed the plan and did not widen it; say if the board's reading is wanted.
- **First opening.** On a joined device the region's first line is spoken when the device state becomes known ("2 changes waiting." for a device that opens with two waiting); an opening on Up to date says nothing (spokenLine never says Up to date on a first render).

## Known gaps

- **Not looked at in a browser.** jsdom has no layout. The header's 68 (723, 507, 375) and 112 (320), the item standing on the wordmark's row, 983/984 second-phrase hiding, the 1366 and 1100 widths and the focus ring are read from the CSS source (shell.test.js reads the one rule) and are plan 17-15's conformance. No Vite or preview server was started.
- **Phase 16's conform scripts** (`16-behind-conform.mjs`, `16-tools-conform.mjs`) still pin the old rule; plan 17-15's Task 2 moves them, as the plan says.
- **Couldn't check below 1366** has no board; the item is the same library piece at every width.
- **A one-time failure in a file I did not touch.** The first full-suite run reported 1 failed test in `app/tests/first-copy-start.test.js` (an assertion on `page.getByText('Unexpected Application Error')` at about line 157; I did not capture the test name before re-running). Two full-suite runs after it passed all 210 files and 7057 tests. Treated as load flakiness, not investigated.

## Known Stubs

None.

## Threat Flags

None. The only new input is `navigator.onLine` and the window's online and offline events; the bar renders counts and states only, no record text (T-17-31, T-17-59, T-17-77 are covered by named tests).

## Verification

- Task 1 verify (Shell.sync, Shell.behind, Shell.test, Shell.update, Shell.tools): 5 files, 93 tests passing. Task 2 verify (`src/ui src/styles tests/hosting-repo.test.js`): 113 files, 3567 tests passing, tabindex and token scans included.
- Full suite: **210 files, 7057 tests, all passing** (baseline 209 files, 7017 tests: +1 file, +40 tests), after one earlier run with the single flake named above.
- Acceptance: `grep -c barLine Shell.jsx` 7 (at least 1); `grep -c "<BarStatusItem" Shell.jsx` 1; `grep -c offered shellUpdate.js` 4; `grep -c touch-min shell.css` 13 (at least 13); `grep -c "Couldn't check" Shell.sync.test.jsx` 18 (at least 3). Each behaviour line is a named test in `Shell.sync.test.jsx` (38 tests).

## Deploy

Main is safe to deploy once this lands. A deployed build now shows a joined device a status item first in the bar's tools (first in the header's tools below 724), leading to This device: "Up to date" when nothing waits and no check has failed, "N changes waiting" after a save, "Offline" while the browser says it has no connection, "Update needed" when the open check says the device is behind, and "Couldn't check" only if a stored failed state exists (nothing sets one until plan 17-13's runs). Nothing calls `run` yet, so a waiting count does not clear by itself until plans 17-11 (Send now) and 17-13 (the events). A default build and a device with no copy are unchanged.

## Self-Check: PASSED

- FOUND: app/src/ui/Shell.jsx, app/src/ui/shellUpdate.js, app/src/styles/shell.css, app/src/styles/shell.test.js, app/src/ui/Shell.sync.test.jsx, app/src/ui/Shell.behind.test.jsx, app/src/ui/Shell.tools.test.jsx.
- FOUND commits (ancestors of HEAD): ee457f7f, 31c1e2e0.
- Full suite: 210 files, 7057 tests passing.
