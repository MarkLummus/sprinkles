---
phase: 17-changes-travel-between-the-devices
plan: 15
subsystem: conform
tags: [conform, webkit, chrome, sketch-021, boards, status-item, this-device, notices]
requires:
  - phase: 17
    provides: "the bar item, This device, notices (plans 17-10 to 17-13, 17-18, 17-19) and the walk's exported helpers (plan 17-14)"
provides:
  - "17-sync-conform.mjs: 66 board cells per engine from seven sketch 021 boards, measured beside the built app in WebKit and Chrome, plus the app-only checks; --selftest proves a 2 px shift fails"
  - "16-behind-conform.mjs and 16-tools-conform.mjs hold the two moves plan 17-10 made on purpose, both CONFORM PASS"
affects: [17-16]
tech-stack:
  added: []
  patterns:
    - "one in-page reader (SNAP) for the board's [data-measure] window and the app alike; two lists aligned by tag and classes; one PASS line per cell, one FAIL line per differing reading"
key-files:
  created:
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-conform.mjs
  modified:
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-behind-conform.mjs
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-tools-conform.mjs
key-decisions:
  - "A cell is compared by its whole markup (every shell__*, sc-* and page-status element: words, box, computed values), not by a short list of picked properties, so a difference nobody thought to name still fails"
status: complete
actuals:
  tokens: 16100
  tasks: 2
  commits: 2
plan_head_before: 28fd974163acb0ff77371516c55e07ca218f1020
plan_head_after: 6c2b6fee0c38d38be45f5ed52a5ee8150d95da5c
commits: 2
duration: one session
completed: 2026-12-16
---

# Phase 17 Plan 15: The bar, This device and the notices held to sketch 021 Summary

The built bar item, the This device page and the page notices, measured beside the boards' own markup and CSS in Playwright WebKit and in Chrome at the boards' widths with a coarse pointer. Final run of the plan's verify command: `17-sync-conform.mjs --selftest` ends `CONFORM PASS 292 checks` (exit 0), both engines. `16-behind-conform.mjs` ends `CONFORM PASS 1294 checks` and `16-tools-conform.mjs` `CONFORM PASS 4224 checks`. No FAIL line stands. Nothing under `app/` was touched (no rule 2 fix was needed). Every result is device-unverified.

Commits (the SUMMARY follows as one more): `ae311935` the two Phase 16 scripts; `6c2b6fee` the conform. The tracer (the waiting cell alone, five-states `st1`) was run and failing-then-fixed alone first (two harness lines: the board's static header against the app's sticky one, and the board's item drawn without the hidden "This device, " name); it is committed with Task 2 because the same file grew into it in one working session.

## Results

66 cells per engine, one PASS line each. Each PASS line carries the number of readings compared (about 300 to 770 per cell: every element's words, box, data-status, aria-current, and 40-odd computed values).

| Board | Cells held | WebKit | Chrome |
| --- | --- | --- | --- |
| five-states.html | st0 to st11 (12) | 12 PASS | 12 PASS |
| this-device-page.html | page1 to page4 (4) | 4 PASS | 4 PASS |
| notices.html | not1 to not4 (4) | 4 PASS | 4 PASS |
| sync-state-under-724.html | uA678, uA600, uS0 to uS7, uF723, uF507, uF375, uF320 (14) | 14 PASS | 14 PASS |
| this-device-under-724.html | p1a, p1b, p1c, pp1, pp2, p3a, p3b (7) | 7 PASS | 7 PASS |
| tools-from-724-to-1099.html | c10240 to c7241 (8), k1100, k1099, k984, k983, o1024, o724 (14) | 14 PASS | 14 PASS |
| couldnt-check.html (the seventh board, executor note) | fc1, fc2, fp1, fp2, fb0 to fb5, fbb (11) | 11 PASS | 11 PASS |
| app-only checks and state checks | see below | 80 PASS | 80 PASS |

Selftest: a 2 px shift of the waiting item is reported as FAIL on `a.sc-status` box x, its words box x and its mark box x, in both engines ("selftest expected FAIL" lines, not counted).

Not held, named in an INFO line at the start of every run: `u0`, `p0`, `a1024`, `a724` (the bar as built before Phase 17, or with no change: not targets) and `b10240` to `b7241` ("for comparison, not a target", README Option C).

### App-only checks (all PASS in both engines)

- Tab from the wordmark: the item, Update, Search at 1366; the item, Update, Tools at 1024; at 600 the item, then the page, then the tab row (80 presses; every `main` stop before the first `nav` stop).
- The item's `aria-current` on `/this-device`, and its absence elsewhere, compared with the board in every page cell.
- The item's name whole at 1366, 1100, 1099, 984, 983, 723, 678, 600, 507, 375 and 320 ("This device, 3 things to look at · 12 waiting", exactly one link by that name), with the second phrase drawn from 984 up and hidden from 983 down (K53, K84).
- The polite region holds one line for 1 change waiting, Offline · 3 waiting, Sign in again · 3 waiting, Couldn't check and Couldn't send · 3 waiting.
- After Send now: focus on the Lead, and the page notice says the Result line (K59).
- Clear: focus to the next row's link after a Clear that is not the last (twice), to the Lead after the last (K59).
- The notice texts: "Updated from another device.", the pen sentence, the clash sentence.

## Deviations from Plan

Rule 2 fixes (a plain visual difference fixed under the dispatch's limits): none. No FAIL was found against the app, so no commit changed `app/`.

### Harness and method (the plan's text, made concrete)

1. **One reader for every cell, not a hand-picked list.** SNAP reads every element of the library's markup under the shell (classes `shell__*`, `sc-*`, `page-status`, plus h1 and h2) in the board and in the app. What it leaves out, each on purpose:
   - `position` and the height and min-height of `main.shell__main` (the board's window frame against the app's viewport);
   - the tab row, the rail and the Places list (not this phase's), the item's two spans (the app's one markup for what the older boards draw as a bare text node: the item is read whole, its words and their box, with a clipped second phrase left out of the words), empty page-status nodes;
   - on this-device-under-724.html (a board that draws the State block only) the app's foot link and the height of the Reading column;
   - the item's name: the board's words must be the start of the app's name, since the name is whole where a board draws the first phrase only (README, Option C: "the second phrase staying in the link's name"); the whole name is held by the app-only check above.
2. **Sample words by pattern (C51).** Clock digits, dates (`12 Nov`) and counts of "N things to look at" are compared as patterns; an entry's own label (`p.sc-entry__what`) is compared by place and height, not width. The board `this-device-page.html` page2 draws "3 things to look at" over four entries; the app says "4 things to look at" there, so the count is held by pattern. This is the board's own mismatch, not a defect of the build.
3. **The board's Sign-in section** (this-device-page.html: 4 sections; couldnt-check.html: 2) is taken out before measuring and named in an INFO line (K86).
4. **Two entries.** Update needs a service worker, and the walk's WebKit contexts block it (17-14, deviation 1). Every cell with no Update is measured on the walk's pair of devices (WebKit with workers blocked) on entry one; every cell with Update (c*, k*, o*, st8, p1b, p1c, uS1, pp2) is measured on a device of its own with its worker kept, on a second entry with a fresh local D1 (`conform-<engine>-u`), which is switched to a second build (`makeBuildB`) after the device joined. The entries' sites are made by the walk's `startEntry` in the walk's own site folder under labels of their own; the scratch build is `sprinkles-17-conform/dist-central` (K82).
5. **Entries written as the engine writes them.** The clash and the set-aside entry are real (a clash between two devices; a record the build refuses, written to the local D1). For fp2 and page2 two more entries are written straight into the device's stores with the engine's own row shapes, since a real late edit and a real refused send need their own set-ups: a kept row `why: 'late-batch'` and an `unsent` note; their times are set so the order is the board's. They are removed again before the longest-line cells.
6. **fb2 and fb3** (the last good check on an earlier day; none on record) are made by writing the device row's `lastCheckedAt` and loading the page again, since the engine has no way to forget a check.
7. **The Tools list is opened from the keyboard** (focus on the button, Enter; for o724 then Tab, since the board draws the focus on Search), so the rings the boards draw stand.
8. **Waiting cells** (st1, st2, uS6, p3a, c*0, o*, and the "12 waiting" lines) are made with the walk's `holdSyncLock` from a second page that stays put: each run ends busy with no request and no flag, and "1 change waiting" stands (Mark's decision of 2026-12-16, an `updating` end reads Couldn't check). Pages are reached by the app's own links or a history push, never a reload of the page that holds the lock. The Sending cells use `holdApi` past 500 ms. Twelve changes are eight recipe renames and four batch edits.
9. **A run asked again.** After the route that failed is let go, the bar's return to Up to date is asked for up to four times (`recover`), since a check already under way answers from the old route. In one run of Chrome, made while WebKit ran beside it, Couldn't check stood for 30 s after the route was let go and the later steps failed behind it; it did not recur in the final run. It is not asserted as a defect here (log `sprinkles-17-conform/chrome-2.log`); the engine's own tries are plan 17-14's.

### Phase 16's two scripts (K21)

- `16-behind-conform.mjs`: the check that a joined device at the central version shows no status item is now "shows the status item first in the tools, reading Up to date" (the region still empty). Comment names plan 17-10.
- `16-tools-conform.mjs`: the check at 723 is now "the status item stands alone in the bar, with none of Tools, Search, Import, Export or Update" (the hidden file input stays). Comment names plan 17-10.
- Nothing else in either script moved (`git diff`: 13 and 14 changed lines).

## Defects found

None new. The four defects Mark has on his list (Cancel on a pen leaves the other device's held change held; a Save in one tab not showing in another tab's list; "Up to date." not said in the region after Offline, Sending, Up to date for several changes; the Clear tap area) are not asserted as wanted and none stopped a cell. The notice cells were reached by a pull with no pen open, so none depends on Cancel. Also known and open, not asserted: the This device State block lags the bar on Offline (no cell draws the Offline page, so none measured it); a second tab does not hear the first tab's offline or signed-out state (one tab of the device is measured).

## The Clear reading (for Mark)

The board draws no row at 393 or 375 (README: nothing below 724 is drawn for the entries; the board's frame is made of rules resolved for 1366 and does not reflow when forced narrower, so no forced reading is claimed). What the board draws at 1366, in `this-device-page.html` page2, each of its four rows (WebKit, Chrome the same to 0.1): the Clear link's box ends at x 692, its row ends at x 688, the link is 43.6 wide (43.5), the row's scrollWidth is 644 over a clientWidth of 640. So the board has the same overhang: 4 px past the row, the link's box standing 4 px outside the row. The app draws the same at 1366 (692 over 688, 644 over 640) and, with the same 4 px, at 393 (377 over 373, scrollWidth 357 over clientWidth 353) and at 375 (359 over 355, 339 over 335). The overhang is therefore in the board as drawn, not something the build added. The INFO lines are `INFO clear-reading` in the log.

## What was not measured

- The iPad, the iPhone, Safari, a screen reader, a real keyboard on the iPad (the Magic Keyboard Tab), print.
- Under 724 the page cells at 600 and 678 only (this-device-under-724.html's frames); This device at 393 and 375 (the entries' overhang aside) has no board.
- The Offline page of This device and the "Update needed" panel in the narrow State block with "Check now" (no board draws them).
- `b*`, `a*`, `u0`, `p0` (see above).
- The late sentence's other lock ("has a next version"), and a real late edit as a cell: the late entry in fp2 and page2 is written, not arrived (deviation 5).
- Hover (the boards draw none).

## Known Stubs

None.

## Threat Flags

None. The conform reaches only the two local dev entries and their local D1 (`wrangler d1 execute --local` through the walk's helpers); no remote, deploy or token command exists in the file.

## Verification

- `17-sync-conform.mjs --selftest`: `CONFORM PASS 292 checks`; per engine 66 cell lines and 80 other PASS lines; the selftest line passes in both.
- `16-behind-conform.mjs`: `CONFORM PASS 1294 checks`; `16-tools-conform.mjs`: `CONFORM PASS 4224 checks`.
- Plan greps: board names in the conform 36 (needs 6); `setOffline(` outside comments 0.
- Full suite once, after the work: 213 files, 7163 tests, all passing (the baseline; no move; nothing under `app/` changed).
- Processes: `pgrep -fl "wrangler|workerd|vite"` shows only pid 14958 (`vite preview --host` from the main checkout, not mine). The two orphaned wrangler and workerd processes left by one run I killed myself (pids 15194, 15206, 15216, 15217) were stopped by pid.

## Self-Check: PASSED

Deploy safety: main is NOT safe to deploy. Plan 17-16 deploys after PHASE17 PASS and Mark's answers to the rows before the deploy (K63).
