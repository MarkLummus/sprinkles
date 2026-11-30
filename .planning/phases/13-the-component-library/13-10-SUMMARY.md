---
phase: 13-the-component-library
plan: 10
subsystem: testing
tags: [playwright-webkit, vitest, focus-ring, tab-walk, comp-01, comp-03, comp-04, d-18, d-03]
status: complete

requires:
  - phase: 13-the-component-library
    provides: 13-02's playwright-core in app; 13-03 to 13-09's /components page, library and board specs; 13-11's engine flags; 13-04's frozen-list provenance command
provides:
  - app/tests/components-ring.test.js, five WebKit tests in the app suite (D-18 ring rule on the stills, on every live Tab stop and on the live titles' focus room; the sweep shown able to fail; box stability; the Word's 44 by 44 hit area)
  - 13-tab-walk.mjs, the iPad rows' steps walked in WebKit (WALK PASS 7 steps)
  - 13-ipad-rows.md, Mark's two check rows (check-p13-components-tab-walk, check-p13-components-taps)
  - 13-check.sh, every check of the phase in one command, ending PHASE13 PASS
  - the v2.1 convention in CONVENTIONS.md and the Conventions block of .claude/CLAUDE.md, and sketch 018's fallback-corner Open item settled in README and CONTRACT
affects: [14, 16, 18]

requirements-completed: [COMP-01, COMP-03, COMP-04]

actuals:
  tokens: 14000
  tasks: 3
  commits: 3
plan_head_before: 238846bf9bba758805cd9e4afb592370e70bb1eb
plan_head_after: 9051155c69ee4ee970fdbaed66f78af76de7ee50

tech-stack:
  added: []
  patterns:
    - "A test in the app suite builds into mkdtempSync under os.tmpdir(), serves it with Vite's preview() on 127.0.0.1 and drives Playwright WebKit; the folder and server are removed in afterAll"
    - "Page-side measuring functions are passed to page.evaluate as source text and rebuilt with new Function, so one ring reader serves the stills, the Tab walk and the titles"

key-files:
  created:
    - app/tests/components-ring.test.js
    - .planning/phases/13-the-component-library/13-tab-walk.mjs
    - .planning/phases/13-the-component-library/13-ipad-rows.md
    - .planning/phases/13-the-component-library/13-check.sh
  modified:
    - .planning/codebase/CONVENTIONS.md
    - .claude/CLAUDE.md
    - .planning/sketches/018-control-library/README.md
    - .planning/sketches/018-control-library/CONTRACT.md

key-decisions:
  - "The expected Tab stops are computed from the DOM (tabIndex 0 or more, non-empty box, no inert ancestor, closest data-live) and the walk must equal that set in page order: 31 stops on /components today, none missing, none extra"
  - "A touch tap that clears a row moves focus without a ring (:focus-visible does not match after a finger); the walk asserts the ring only after keyboard clears"
  - "The Word's hit-area click test moves the pointer onto the Word once before the eight clicks, because WebKit 2359 sent the first mouse event after a scroll, aimed at the hit area's top edge, to the page behind it (elementFromPoint said Word); every point reaches the Word after that one move"

coverage:
  - id: D1
    description: "A test inside the app suite builds the app into a temporary folder, serves it on 127.0.0.1 and in WebKit at 1366 fails on any App-look ring with a corner under 4px on the stills, on every live Tab stop and on the Page title on arrival; the Sheet look's ring is square and outside the rule; the live State panel and Reading layout titles keep the focus room"
    requirement: COMP-03
    verification:
      - kind: unit
        ref: "app/tests/components-ring.test.js (tests 1 to 3); with every sc- corner squared plus the titles' margins reset in a scratch copy, all five tests failed, and the titles' margin reset alone failed test 1 on 'panel-live: margin-left: expected +0 to be -4'"
        status: pass
    human_judgment: false
  - id: D2
    description: "No live library control's box changes size from rest to hover to pressed (the wrapped inline link and the busy buttons among them); a pressed Current Bar status item shows the pressed surface and keeps its 600 weight; a tap lands on the live Clear over one contiguous 44 by 44 square with a click at each corner and edge midpoint reaching it"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/tests/components-ring.test.js (tests 4 and 5); the scratch mutation made 56 box changes and 1100 hit-area misses"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit, device-unverified; a finger's pressed look and the Word's hit area under a finger are Mark's check-p13-components-taps"
  - id: D3
    description: "13-tab-walk.mjs walks the iPad rows' steps in WebKit with a coarse pointer: arrival ring, 31 live Tab stops in page order with rounded rings and the Sheet-look link square, the choice and Cancel, Clear on the first, last and every row, the State block's Lead, the notice and the announcer"
    requirement: COMP-04
    verification:
      - kind: other
        ref: "13-tab-walk.mjs ends WALK PASS 7 steps"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit on a Mac; the iPad's own Tab behaviour with the Magic Keyboard is Mark's check-p13-components-tab-walk"
  - id: D4
    description: "13-check.sh ends PHASE13 PASS: suite, frozen-list provenance, three boards with --selftest --complete --evidence, route shots equal to 13-baseline.json, the D-19 file check and the Tab walk, with the note that Mark's two iPad rows are pending on the line before"
    requirement: COMP-04
    verification:
      - kind: other
        ref: "sh .planning/phases/13-the-component-library/13-check.sh exit 0"
        status: pass
    human_judgment: true
    rationale: "PHASE13 PASS is the automated gate only; the phase is accepted only when Mark passes both iPad rows"
  - id: D5
    description: "CONVENTIONS.md and the Conventions block of .claude/CLAUDE.md carry the same two edits, by hand; sketch 018's README Open item and CONTRACT line 43 each end with one sentence saying D-18 settles the fallback corner, and neither file gains a line"
    requirement: COMP-03
    verification:
      - kind: other
        ref: "grep -c ui/library is 2 in each convention file; grep -c '13-CONTEXT D-18' is 1 in each sketch file; wc -l prints 141 and 63; git diff d640fb72 -- .planning/sketches/018-control-library/*.html is empty"
        status: pass
    human_judgment: false
---

# Phase 13 Plan 10: The ring test, the iPad rows and the phase's one command Summary

The D-18 ring rule, the boxes' stability and the Word's 44 by 44 hit area are five WebKit tests inside the app suite; the iPad's Tab-walk is walked in WebKit and written up as Mark's two check rows; `13-check.sh` runs every check of the phase and ends `PHASE13 PASS`; and the convention text and sketch notes say where a v2.1 page takes its controls and that the fallback corner is settled.

**No app source changed in this plan** (the only file under `app/` is the new test), so the dist build is as safe to deploy as after 13-09. **PHASE13 PASS is the automated gate only. The phase is accepted only when Mark passes both iPad rows.** Every measured result here is Playwright WebKit or jsdom and device-unverified.

## What was built

**Task 1, commit 79a91815.** `app/tests/components-ring.test.js` (node environment). `beforeAll` (120 s) builds with `npx vite build --outDir <mkdtemp folder> --emptyOutDir` and serves that folder with `preview()` on 127.0.0.1; `afterAll` closes the browser and server and removes the folder. Five tests, each 60 s:
1. every App-look ring on the stills has corners of at least 4px (the Page title among them, at least as many rings as `[data-state="focus"]` stills outside `[data-look="sheet"]`, Sheet rings counted and left out); the live State panel's and Reading layout's Page titles, focused by script after a key press, draw a rounded ring and keep margin-inline equal to minus, and padding-inline equal to, `--app-pad-word`;
2. the Tab walk from the Page title: every live stop takes a ring (4px or more App look, 0px Sheet look), and the stops reached equal the expected set in document order (31 on the page today);
3. the sweep can fail: every `sc-` corner squared and it reports violations;
4. under a fine pointer no live link or button changes width or height by more than 0.5 px from rest to hover to pressed, and a pressed Current Bar status item takes the pressed surface of a pressed waiting item and keeps weight 600;
5. every point of the 44 by 44 square centred on the live Clear lands on it, and eight clicks (corners and edge midpoints, 1 px inside) all reach it.

**Task 2, commit 74625e1e.** `13-tab-walk.mjs` (PROBE_DIST resolved with `path.resolve`, `app/dist` refused, ready barrier, 127.0.0.1 only) prints `PASS` per step and `WALK PASS 7 steps`: arrival; tab (31 stops, order printed, last the Sheet-look link with a square ring; the two live titles' focus room; the pressed look under a held mouse); choice (tap the title, Tab to Sign out in 15 stops with the live ids checked, Return, Tab to Cancel, Return); clear (first row, last row, every row, then the last stop on the page); state; notice (a tap 12px above and 12px below a Clear each remove a row; a tap on Show the notice; the notice goes by itself); announcer. `13-ipad-rows.md` holds `check-p13-components-tab-walk` (10 numbered steps) and `check-p13-components-taps` (7), set-up first, an Expect on each step that has one, the Sheet-look link's square ring named, and a tap in the page before the first Tab.

**Task 3, commit 9051155c.** `13-check.sh` (POSIX sh, `set -eu`): the suite, the frozen list's provenance (`PASS frozen 50 entries match d640fb72`), one scratch build under `${TMPDIR%/}/sprinkles-13`, the three boards with `--selftest --complete --evidence`, the route shots against `13-baseline.json`, `13-unchanged-check.mjs` and the Tab walk; the line before the last is the `NOTE device-unverified` line naming both rows. Convention text edited by hand in CONVENTIONS.md and `.claude/CLAUDE.md` (the existing bullet gains "or on a page new in v2.1 through `app/src/ui/library/Button.jsx`", plus one new bullet); one sentence appended to the same line of sketch 018's README (line 72) and CONTRACT (line 43).

## Verification

- `sh .planning/phases/13-the-component-library/13-check.sh`: exit 0, last line `PHASE13 PASS`, the `NOTE device-unverified` line before it. Suite 147 files, 5070 tests, all passing (13-09: 146 and 5065; the new file adds 5 tests). `PASS frozen 50 entries match d640fb72`; `BOARD PASS 103 cells, 19 live` with `PASS coverage` for actions-and-places (70), page-pieces (37) and sheet-looks (7), 167 `PASS selftest` lines and 206 evidence PNGs written to the scratch folder for Bishop; `ROUTES PASS 11`; `UNCHANGED PASS 47 allowed, 15 untouched`; `WALK PASS 7 steps`.
- The ring test was shown able to fail: a scratch copy that squared every `sc-` corner, added 20px padding on hover, hid the Word's hit area and zeroed the live titles' margins failed all five tests (22 stills under 4px, 30 Tab stops under 4px, 56 box changes, 1100 hit-area points off the Word); the titles' margin reset alone failed test 1 on `panel-live: margin-left`. The scratch copy was deleted.
- Acceptance greps: `mkdtempSync` 2, `block: 'center'` 1; `check-p13-` 4, `square` 2, `path.resolve` 4 and 17 numbered lines (10 and 7) in the rows file; sketch files 141 and 63 lines; the board HTML diff against d640fb72 is empty.
- Whether anything in the proof depends on 13-03's `.cp-page { font-size: initial }` (the page measures at the board's inherited 16px where the app body is 15px): the ring and box-stability tests compare a control with itself (rest, hover, pressed) or read corners in px, and the hit-area test centres a 44 square on whatever box the Word has, so none of them hardcodes a size that the 16px sets. The rows' wording "closer than half the word's height" and the walk's 12px taps assume the 18.19px Word that the 16px gives; on the iPad the page carries the same rule, so the same box.

## Deviations from Plan

**1. [Rule 1 - Bug in the plan's own step] The Word's click test moves the pointer onto the Word once first**
- **Found during:** Task 1, test 5
- **Issue:** with the first mouse event after a scroll aimed at the hit area's top edge, WebKit 2359 sent the mousedown to the page behind (`.cp-page`), although `elementFromPoint` said Word at every one of the 44 by 44 points; a repeat of the same click, or any first click at the centre or bottom edge, reached the Word. Seven of eight clicks counted.
- **Fix:** `page.mouse.move` onto the Word's centre before the eight clicks, with a comment saying why. The finger's first tap after a scroll is left to Mark: row 2 step 5 asks for a tap just above Clear straight after scrolling, with no touch on the word first.
- **Files modified:** `app/tests/components-ring.test.js`
- **Commit:** 79a91815

**2. [Rule 1 - Bug in the walk] A tap-cleared row's link takes focus without a ring**
- **Found during:** Task 2
- **Issue:** the first draft of the clear step expected a rounded ring on the link focus moved to after a touch tap on Clear; none shows, because `:focus-visible` does not match after a finger.
- **Fix:** the ring is asserted after keyboard clears only; the tap steps assert row counts and the walk's keyboard route carries the ring checks. Row 1 uses the keyboard, row 2 uses fingers and asserts no ring.
- **Files modified:** `13-tab-walk.mjs`
- **Commit:** 74625e1e

**3. [Plan shape] The iPad rows' steps are the walk's steps**
- The walk's `choice` and `clear` steps were rewritten after the first draft to follow the keyboard route the rows give (tap title, Tab until Sign out, and so on), so that every numbered row step is literally walked; the taps row's steps 5 to 7 are walked inside the `notice` step with `page.touchscreen.tap`. The count of seven walk steps and the `WALK PASS 7 steps` line are as the plan has them.

**Total deviations:** 2 auto-fixed (1 test-input quirk, 1 walk expectation), 1 shape note. **Impact:** none on the plan's result.

## Deferred Human Verification

Two device checks for the orchestrator to put on Mark's List at the end-of-phase UAT (an executor has no ArtifactData). Their ids, titles, `source` links, steps and pass rules are in `.planning/phases/13-the-component-library/13-ipad-rows.md`; every field is there, one row after the other, ready to write. Both are kind `check`, owner `mark`, needs `hands`, phase `13`; each names the other in `source`.

1. `check-p13-components-tab-walk`: Tab reaches every control on /components with a rounded ring, and the last link has a square one (10 steps).
2. `check-p13-components-taps`: a finger on a button, a word or a status item shows the pressed look, and a tap beside Clear still clears (7 steps).

**The phase is accepted only when Mark passes both rows.** `PHASE13 PASS` is the automated gate, and the backstop truth in the plan abstains until then. Steps 1 to 4 of row 2 (a finger held on a control) could not be walked with a finger: the walk holds the mouse down on the same four controls and reads the pressed look, so reachability is shown and the pressed look exists; whether `:active` shows under a finger on the iPad is A12, and a failure is a fix in `base.css` alone. Row 2 step 5 is also the iPad's check of the first-tap-after-scroll behaviour that WebKit on the Mac showed (Deviation 1).

## Notes for the orchestrator and Mark

- **Dist build:** no app source changed here, so the dist build is as safe to deploy as after 13-09. No export is needed.
- `app/dist` was rebuilt at 10:39 by Mark's own `npm run build` and `vite preview --host` (the terminal that is still running that preview); this plan's builds all went to scratch `--outDir` folders under `$TMPDIR` or a `mkdtemp` folder, and its own before-and-after listing of `app/dist` matched until that 10:39 rebuild.
- The ring test's preview server binds 127.0.0.1 (port 4417, falling back if taken) and only for the test run; it is not a second dev server.
- The 13-04 carry-forward is met: `13-check.sh` runs the frozen-list provenance step. 13-05's hover-then-press stays in 13-board-check.mjs, untouched. 13-06's pressed Current status item is measured by ring-test test 4. 13-08's live choice, Clear on the last row and on every row, and 13-09's live State panel and Reading layout titles, Back link, notice and announcer buttons are all in the Tab walk. 13-11's 400-press ceiling is not reached: the whole page is 31 stops.
- Pre-existing dirty files (`.impeccable/config.json`, `.planning/STATE-ARCHIVE.md`, `.planning/state.json`) and the `.review-diagnostics/` folders were not touched or staged.

## Known Stubs

None.

## Threat Flags

None. T-13-20 is mitigated (scratch and mkdtemp builds only; `13-tab-walk.mjs` refuses `app/dist`), T-13-21 (the preview and walk servers bind 127.0.0.1; every request to another origin is aborted in the walk) and T-13-22 (every line is labelled device-unverified; `13-check.sh` prints the pending-rows NOTE before `PHASE13 PASS`).

## Self-Check: PASSED

- FOUND: app/tests/components-ring.test.js, 13-tab-walk.mjs, 13-ipad-rows.md, 13-check.sh, and the four edited files
- FOUND commits: 79a91815, 74625e1e, 9051155c (ancestors of HEAD)
- No deletions in any of the three commits
