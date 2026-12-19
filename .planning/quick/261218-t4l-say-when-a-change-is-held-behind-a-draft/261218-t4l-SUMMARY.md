---
phase: quick-261218-t4l
plan: 01
subsystem: sync
tags: [sync, bar, this-device, held-change, conform, walk]
requires:
  - phase: 17-changes-travel-between-the-devices
    provides: the sync engine, the bar's status item, This device, the narrowed guard (quick 261218-ppi)
provides:
  - the held state ("N changes not shown") in the bar and on This device, with a Not shown yet section and Go to draft links
  - conform cells and walk assertions measured against sketch 021's change-held-behind-draft board in WebKit and Chrome
  - device-check row 16, check-sync-held-change-says-so
affects: [17-changes-travel-between-the-devices]
status: complete
commits: 6
plan_head_before: b84cdccacd3d1639463b74069a3d8f584ce596c4
plan_head_after: 62b630b5b8bc120eeadcba55a26155dbe1696bbc
actuals:
  tokens: 23971
  tasks: 3
  commits: 6
tech-stack:
  added: []
  patterns:
    - "one decision helper (decideItem) shared by the writer (landItems) and the reader (heldBehindDrafts), so the list of what is held can never differ from what the writer holds"
key-files:
  created: []
  modified:
    - app/src/domain/syncState.js
    - app/src/domain/syncState.test.js
    - app/src/store/repository.js
    - app/src/store/sync-apply.test.js
    - app/src/central/sync.js
    - app/src/central/sync.test.js
    - app/src/ui/Shell.jsx
    - app/src/ui/Shell.sync.test.jsx
    - app/src/ui/ThisDevicePage.jsx
    - app/src/ui/ThisDevicePage.test.jsx
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-conform.mjs
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
    - .planning/phases/17-changes-travel-between-the-devices/17-device-checks.md
requirements-completed: [SYNC-05, SYNC-06, decide-sync-change-held-behind-kept-draft, look-held-change-board, decide-held-change-own-state-or-look-at, decide-held-change-words, decide-held-change-place-in-order]
---

# Phase quick-261218-t4l Plan 01: Say when a change is held behind a draft Summary

A device that holds a change from another device behind a kept draft, an open pen or a Rename form now says so: the bar reads "1 change not shown" (the ring, "N changes not shown" for more), This device shows the held block and a "Not shown yet" section with a "Go to draft" link per record, and the polite region says it once. The build matches the approved board by measurement in WebKit and Chrome.

## What was built

- Task 1 (the bar): the held state in `app/src/domain/syncState.js` (between waiting and Up to date in `whichState`, `barLine`, `pageBlock`; `heldWords`; `recordName` shared with `entryWords`; the spoken-line rules), `heldBehindDrafts({ openPens })` in `app/src/store/repository.js` (one `decideItem` helper shared with `landItems`), `held` in the engine snapshot and `applyHeld` posting `ran` in `app/src/central/sync.js`, and the held item drawn as the library's waiting kind in `app/src/ui/Shell.jsx`.
- Task 2 (This device): the held State block, the "Not shown yet" section above the policy link, "Go to draft" per holder, focus to the Lead when a focused held row leaves, library `TextLink`, no Clear (`app/src/ui/ThisDevicePage.jsx`).
- Task 3 (measure and walk): the cells of `change-held-behind-draft.html` and a `held` stage in `17-sync-conform.mjs`; held assertions and a kept-draft round in `17-sync-walk.mjs --pens` and `--two-tabs`; row 16 in `17-device-checks.md`.
- No library file and no stylesheet changed.

Commits (in order): `d9010db4` test (red), `35f0c5a0` feat (the bar), `eca7dfb1` test (red), `1b328dee` feat (This device), `ad57ef7f` test (conform and walk), `62b630b5` docs (row 16).

## What Mark should know

Not fixed by the board (the planner's rulings, applied as written):

- Where "Go to draft" leads. A plan or record draft goes to the version's page; an amend draft to the batch's page; an edit draft to the Edit route, for both of its rows (version and recipe). Every hold with no draft behind it (a pen opened with nothing typed, an open Rename form, another tab's pen) goes to the recipe's page. The board draws only the first case.
- Row order is by the held change's `seq`, ascending; an Edit's version and recipe stand together, version first, at the earlier of their two seqs. The board draws four rows in that order but does not say why.
- What counts. Only a guard hold whose held body differs from the device's own record counts. A hold kept for the device's own waiting change or waiting batch is not counted. A store answer held under a guard (`applySent`) counts, since `applySent` holds an answer only when its body differs from the record. A pulled guard hold whose body equals the record is not counted, because it ends as an adopt with no change shown and no notice.
- Focus. When a held row leaves while its link has focus, focus goes to the State block's Lead.

Known limits, not fixed here:

- Another tab's pen opening raises no re-read in this tab; the count catches up at this tab's next run, visibilitychange or `ran` message.
- A misfit draft deleted with no pen open writes no store-change signal, so the count is stale until the next re-read.
- This tab's own pen opening on a record that already has a waiting hold is counted only at the next re-read.
- A hold first pulled by an opening run that began as Sending is not said aloud by the bar.
- The held count is not re-read on a local save (deviation 1 below).

Nothing was checked on a device. Playwright WebKit and Chrome are not the iPad or the Mac's Safari; row 16 is for Mark's hands.

## Verified

Last line of each run (every output is saved under `/var/folders/rs/11f8grj17lz9xdsd6dn_xzpw0000gn/T/sprinkles-t4l/`):

| Run | File | Last line |
|---|---|---|
| Suite before | `suite-before.txt` | 213 files, 7189 tests passed |
| Red run, Task 1 | `red-1.txt` | `Tests 24 failed \| 301 passed (325)` |
| Red run, Task 2 | `red-2.txt` | `Tests 16 failed \| 198 passed (214)` |
| Suite after Task 2 | `suite-after.txt` | 213 files, 7239 tests passed |
| Suite at the end of Task 3 | `suite-final.txt` | `Test Files 213 passed (213)`, `Tests 7239 passed (7239)` |
| `npm --prefix app run build` | `build-default.txt` | exit 0, `files generated  dist/sw.js` |
| Conform baseline on the base build, WebKit | `conform-base-webkit.txt` | `CONFORM FAIL 10 lines` (ten `FAIL notices not2 ...` lines: the board draws "1 change not shown" where the base build says Up to date) |
| Conform `--selftest`, WebKit, all stages | `conform-webkit.txt` | `CONFORM PASS 168 checks` |
| Conform `--selftest`, Chrome, all stages | `conform-chrome.txt` | `CONFORM PASS 168 checks` |
| Walk `--pens`, WebKit | `walk-pens-webkit.txt` | `WALK PASS 29 checks` |
| Walk `--pens`, Chrome | `walk-pens-chrome.txt` | `WALK PASS 29 checks` |
| Walk `--two-tabs`, WebKit | `walk-twotabs-webkit.txt` | `WALK PASS 20 checks` |
| Walk `--two-tabs`, Chrome | `walk-twotabs-chrome.txt` | `WALK PASS 20 checks` |
| Row check on `17-device-checks.md` | (stdout) | `ROWS PASS 16 rows` |

Frames measured, each with a PASS line in both engines' full runs: `hb1`, `hp1`, `hp2`, `hl2` (the four required) and `not2` (required; it now passes on the new build), plus `hl1`, `hk4`, `hb3`, `hn600`, `hn678`, `hn375`. `hl2` is measured in the notices stage with the board file opened first; it read the notice at the first raising, so no second raising was needed. Both full conform runs have no FAIL line, so every older cell still passes.

Iteration runs on the way (not the final evidence): `conform-iter-1-webkit.txt` (first run: `hl1` and `hl2` failed on the notice's y, built 2140 and 2116 against board 430 and 406; see deviation 5), `conform-iter-2-webkit.txt` (`CONFORM PASS 32 checks`), `conform-iter-3-chrome.txt` (`CONFORM PASS 40 checks`).

## Not verified

- `hw724`: owed. Update offered at 724 is made only in the update stage, on another entry; this check does not measure it. It is named in the conform's cells-not-held INFO line.
- `ht0` (the bar before this is built) and `hw724l` (for comparison) are not targets and are not measured.
- Every walk mode but `--pens` and `--two-tabs` was not run, and `--recount`'s timing was not run (T-261218-t4l-04). Planning found that no other mode keeps a pen, Rename form or draft open on a device that pulls another device's change of that record.
- Nothing on a device. Row 16's iPad taps and what Safari shows are not walked; its `source` says the kept-draft round of `--pens` stood in for it in Playwright.

## Existing tests, conform cells and walk lines that changed

None was changed, weakened, loosened or dropped. The one older cell whose result changed is `not2`, which failed on the base build and now passes, as expected. In the walk, the `--pens` and `--two-tabs` header text was extended and lines were added; no existing line was edited. Tasks 1 and 2: see deviations 3 and 4 for the two edits to the executor's own new tests and the `mount()` options.

## Deviations from Plan

1. [Rule 1 - Bug] `recountOnChange` (this tab's own store change) does not read the held list (`readCounts({ withHeld: false })`): with it, the existing test "Sending is false before 500 ms of a run and true after... (K91)" in `app/src/central/sync.test.js` failed every time. The held list is read at `reread`, at the end of a run and in `applyHeld`. The test is unchanged. Task 1.
2. [Rule 1 - Bug] `heldBehindDrafts` starts with a one-store probe of `syncMeta` and returns `[]` when no row has `incoming`, for the same test. Task 1.
3. One of the executor's own Task 1 tests in `Shell.sync.test.jsx` was edited in the feat commit (the reload-says-nothing assertion moved to Task 2's test). Task 1.
4. `mount()` in `ThisDevicePage.test.jsx` gained optional `sync` and `run` options, and `heldWords` was added to an import. Task 2.
5. [Rule 3 - Blocking] In `17-sync-conform.mjs`, `measureCell` read a frame's height from the board's `.shell`; the held board's `hl1` and `hl2` frames set a shell 2098 tall inside a 500 tall clipped window (`.lb-win`), and the page notice stands fixed at the window's foot. The app, set to 2098 tall, put the notice 1700 px lower than the board. For scope `head+notice` the viewport is now the window's height when the shell sits in an `.lb-win`, else the shell's height. The notices board's own frames (`not1` to `not3`) have a window as tall as the shell (1024 both, measured), so their cells read what they read before; both full runs show them passing. The cell was not bent: the board and the build are compared at the same window.
6. Row 16's numbered steps follow the plan's note 5 (the Mac's steps split into open and Next version, change grams and name, and Save over), nine steps in all.

## Threat flags

None. No new network surface, auth path or schema; the held read is one readonly transaction through the repository seam and writes nothing.

## Self-Check: PASSED

- All six commits are on the branch (`git log b84cdcca..HEAD`).
- All thirteen files in the plan's `files_modified` changed; no other file changed outside `.planning/quick/261218-t4l-`.
- The two final conform runs, the four walk runs, the full suite, the default build and the row check ended as quoted above.
