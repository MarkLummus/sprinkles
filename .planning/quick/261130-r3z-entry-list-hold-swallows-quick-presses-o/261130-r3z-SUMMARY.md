---
phase: quick-261130-r3z
plan: 01
subsystem: ui/library
tags: [entry-list, double-press, touch, bug-fix]
requires:
  - quick-261130-l60
provides:
  - "EntryList holds a pointer press only within 350 ms and 22 px of the last press that acted"
affects:
  - app/src/ui/library/EntryRow.jsx
tech-stack:
  added: []
  patterns: ["hold rule reads only the click event (time, clientX, clientY, detail)"]
key-files:
  created:
    - .planning/quick/261130-r3z-entry-list-hold-swallows-quick-presses-o/261130-r3z-presses.mjs
  modified:
    - app/src/ui/library/EntryRow.jsx
    - app/src/ui/library/EntryRow.test.jsx
    - app/src/ui/ComponentsPage.test.jsx
    - .planning/phases/13-the-component-library/13-tab-walk.mjs
decisions:
  - "350 ms window and 22 px radius, measured from the last press that acted; a held press changes nothing"
metrics:
  duration: about 12 minutes
  completed: 2026-11-30
status: complete
commits: 3
plan_head_before: 3105f51ab1c8f9f98b76a7245e61e5953ca79c91
plan_head_after: baf0af1ec68bd3bf7a610772d2f65f309ec5c5fd
actuals:
  tokens: 7500
  tasks: 3
  commits: 3
---

# Phase quick-261130-r3z Plan 01: Entry list hold swallows quick presses Summary

An Entry list now holds only a pointer press that lands within 350 ms and 22 px of the last press that acted, so a double tap still clears one row, while a press on another row or a deliberate press at a steady pace clears its row (Mark's List bug `bug-p13-entry-list-hold-swallows-quick-presses`).

## Commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 RED | 443fa17a | P5, P6 (live list) and L6, L7 (library) written first; exactly those four failed |
| 1 GREEN | 4a4b59f3 | EntryList: `DOUBLE_PRESS_MS = 350`, `DOUBLE_PRESS_PX = 22`, `lastPress = { time, x, y }`, held press returns without touching it |
| 3 | baf0af1e | 13-tab-walk.mjs notice step loses its 600 ms wait and its two comment lines |

Task 2 (the probe) is uncommitted by design: the orchestrator's docs commit carries the quick directory.

## The rule

A pointer press (click detail 1 or more) on a Button in the list is held when `now - last.time < 350` and `Math.hypot(dx, dy) <= 22` from the last press that acted. A held press calls `stopPropagation()` and returns, so it restarts nothing and moves nothing. Keyboard presses (detail 0) and links pass untouched and start no window. Markup, `ComponentsPieces.jsx`, `Button.jsx` and every stylesheet are unchanged (guard printed 0).

## Verification

- RED commit: P5, P6, L6, L7 failed, every other test passed (318 passed, 4 failed). Fix commit: 322 of 322 in the five targeted files.
- `npm --prefix app test`: 149 files, 5101 tests passed.
- `sh .planning/phases/13-the-component-library/13-check.sh` ended `PHASE13 PASS` (walk: `WALK PASS 7 steps`, with no wait between the notice taps).
- `git diff --stat 3105f51a -- app/` lists only EntryRow.jsx, EntryRow.test.jsx and ComponentsPage.test.jsx.
- app/dist untouched (nothing newer than the PLAN), port 4173 never used, WebKit PIDs equal to the before set, scratch folders removed, no server left running.

### Playwright WebKit, 1366 with touch (device-unverified)

Base build (3105f51a): `PRESS FAIL 2 of 6`, failing exactly other-row-250 (4 rows left, clicks 256 ms and 93 px apart) and paced-400 (4 rows left, gaps 408, 408, 408, 409 ms). The three double cases and keyboard passed.

Fixed build: `PRESS PASS 6`.

```
PASS double-click: 4 rows, first "Pineapple, version 2", click details [1, 2], gaps [0] ms, distances [0] px
PASS taps: 4 rows, click details [1, 1], gaps [2] ms, distances [0] px
PASS taps-drift: 4 rows, click details [1, 1], gaps [160] ms, distances [10] px
PASS other-row-250: 3 rows [Pineapple, version 2 | Batch 2 Nov, Olive Oil Ice Cream, circulator | Coconut, version 2], focus on the link of the Olive Oil row, click details [1, 1], gaps [257] ms, distances [93] px
PASS paced-400: 0 rows, focus the section heading, click details [1, 1, 1, 1, 1], gaps [404, 408, 410, 414] ms, distances [0, 0, 0, 0] px
PASS keyboard: Enter, Tab, Enter; click details [0, 0]; 81 ms from first Enter to second
```

Serve self-check: `SERVE PASS` (page carries the logger, POST /log appended as the last line, a path outside the build answers 403). Also run once against a live page: a tap on the first Clear wrote load, pointerdown, pointerup, click (detail 1, x 670, y 377, what "Batch 12 Nov, Pineapple") and `after rows 4` to the ndjson. The refusals of port 4173 and of a PROBE_DIST resolving to app/dist were exercised.

## For the orchestrator's Simulator check

Build to a scratch folder (never app/dist), then:

```
PROBE_DIST=<folder> SIMLOG=<file.ndjson> node .planning/quick/261130-r3z-entry-list-hold-swallows-quick-presses-o/261130-r3z-presses.mjs --serve
```

It prints `SIMLOG http://127.0.0.1:<port>/components?go` (default port 5199; set `PORT` to change, 4173 is refused). Open that URL in the Simulator; the page scrolls the live list to centre by itself. Each line of the file is one POSTed `{entries:[...]}`; read the click entries for `detail`, `x`, `y`, `t` and the `after` entry's `rows`. Cases to tap: a double tap on the first Clear; a tap on the first Clear then at once the Clear of the row now second; five taps on the first Clear at a steady pace. Stop the server afterwards.

## Deviations from Plan

None - plan executed as written. Two small notes: the Clear hit areas of the wrapped row measured 93 px apart in WebKit (the plan's 70 px is the minimum row height); the selfcheck's out-of-build probe expects 403, which the plan did not name.

## What the rule gives up

A double tap whose second tap drifts more than 22 px yet stays inside the moved-up row's 44 px hit area still clears two rows, and so does a double tap slower than 350 ms. A drift of more than 32 px to the left reaches the moved-up row's "Open batch" link, which is never held (unchanged since l60).

## Deferred Human Verification

For Mark's List as a `check` row (owner mark, needs hands). Not device-verified until Mark passes it. On Mark's iPad, served from a build (never the dev server), on /components, in the live Entry list; reload before each step to get five rows back.

1. Double tap the first row's Clear quickly. Expect: one row goes, four left.
2. Tap the first row's Clear, then at once the Clear of the row now second. Expect: both go, three left.
3. Tap the first row's Clear five times at a steady, unhurried pace. Expect: every row goes.
4. With the Magic Keyboard, Tab to the first row's Clear, then Enter, Tab, Enter. Expect: one row goes each time, focus on the next row's link after each.

Pass when all four hold.

## Known Stubs

None.

## Threat Flags

None. The serve mode binds 127.0.0.1 only, caps POST bodies at 64 KB, keeps paths inside the build root, and refuses app/dist and port 4173 (T-261130-r3z-02, -03).

## Self-Check: PASSED

- FOUND: app/src/ui/library/EntryRow.jsx, EntryRow.test.jsx, app/src/ui/ComponentsPage.test.jsx, 13-tab-walk.mjs, 261130-r3z-presses.mjs
- FOUND commits 443fa17a, 4a4b59f3, baf0af1e (ancestors of HEAD)
