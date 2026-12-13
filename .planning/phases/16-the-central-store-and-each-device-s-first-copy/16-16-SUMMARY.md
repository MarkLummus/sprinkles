---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 16
subsystem: ui-library
tags: [library, reading-layout, bar-status-item, components-page, board-runner, a11y]
requires: ["16-04"]
provides:
  - "ReadingLayout with no date: the date line left out of the markup, sc-read--undated, the title followed 20 below (sketch 018 decision 44)"
  - "BarStatusItem `second` (hidden from 983.98 down, kept in the accessible name) and `name` (visually hidden lead), sketch 021 Option C, D-09"
  - "16-board-round4.mjs, the board spec for round-4-amendment.html"
affects: [16-11, 16-12]
tech-stack:
  added: []
  patterns:
    - "the app's clip pattern for visually hidden text reused in BarStatusItem.css (absolutely placed, so never a laid-out flex child)"
key-files:
  created:
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-board-round4.mjs
  modified:
    - app/src/ui/library/ReadingLayout.jsx
    - app/src/ui/library/ReadingLayout.css
    - app/src/ui/library/BarStatusItem.jsx
    - app/src/ui/library/BarStatusItem.css
    - app/src/ui/library/BarStatusItem.test.jsx
    - app/src/ui/library/pieces.test.jsx
    - app/src/ui/library/reading-layout-rules.test.js
    - app/src/ui/ComponentsPieces.jsx
    - app/src/ui/ComponentsActions.jsx
    - app/src/ui/ComponentsPage.css
    - app/src/ui/ComponentsPage.test.jsx
key-decisions:
  - "The Proposed cell is drawn in a 720 wide frame (.cp-read-720) built from tokens: --app-col-page + --gap-xl + --gap-l, because no token holds 720"
  - "The round-4 section is a second cp-board section returned beside page-pieces by ComponentsPieces, so ComponentsPage.jsx is untouched"
requirements-completed: [STORE-04]
status: complete
duration: 25 min
completed: 2026-12-13
actuals:
  tokens: 9500
  tasks: 2
  commits: 3
plan_head_before: be485daf051f59868f9a5da59e37485cc4285c16
plan_head_after: cc7bce6cede57784d8f36d723e565ccf4d519a3a
coverage:
  - deliverable: "A Reading layout with no date, drawn on /components and held to round-4-amendment.html's Proposed cell"
    verification:
      - { kind: command, ref: "13-board-check.mjs 13-board-pieces.mjs 16-board-round4.mjs --selftest --complete --engine webkit (BOARD PASS 41 cells, 6 live)", status: pass }
      - { kind: command, ref: "same, --engine chrome (BOARD PASS 41 cells, 6 live)", status: pass }
      - { kind: test, ref: "app/src/ui/library/pieces.test.jsx and reading-layout-rules.test.js", status: pass }
    human_judgment: false
  - deliverable: "A dated Reading layout is unchanged"
    verification:
      - { kind: test, ref: "pieces.test.jsx: dated layout keeps the date line and no sc-read--undated", status: pass }
      - { kind: command, ref: "15-policy-conform.mjs --selftest (CONFORM PASS 1086 elements)", status: pass }
    human_judgment: false
  - deliverable: "The status item's second phrase and name"
    verification:
      - { kind: test, ref: "app/src/ui/library/BarStatusItem.test.jsx (7 new tests) and ComponentsPage.test.jsx (status-second once)", status: pass }
    human_judgment: false
---

# Phase 16 Plan 16: Undated Reading layout and the status item's second phrase Summary

**The library gains a Reading layout that leaves its date line out (decision 44, held to its board in WebKit and Chrome) and a Bar status item that carries a second phrase, hidden from 983.98 down but kept in its accessible name, and a hidden lead name, before plan 16-11 uses them.**

## What was built

- **Reading layout, no date.** `ReadingLayout.jsx` draws the date paragraph only when a date is given; with none the root is `sc-read sc-read--undated` and `ReadingLayout.css` stands what follows the Page title `--gap-m` below it (the board's rule, existing tokens only). A dated layout renders exactly as before.
- **/components.** `ComponentsPieces.jsx`'s `Still` takes a `board` parameter defaulting to `BOARD` (page-pieces), so every earlier still keeps its cell. A new "Round 4 amendment" board section draws the board's Proposed cell (index 1) under `data-board-cell="round-4-amendment/44 · A Reading layout with no date · proposed/1"`. `16-board-round4.mjs` holds that cell and names the "As built, with an empty date line" cell (0) as not a target, with its reason.
- **Status item second phrase and name.** `BarStatusItem` takes `second` and `name`, both taken out of the props so neither reaches the element. With `second`, the link's children are the mark and one `sc-status__words` span holding the caller's words and, inside it, `sc-status__second` (" · " plus the phrase) (K76). With `name`, a first `sc-status__name` span holds "name, " (K75). `BarStatusItem.css` hides the name at every width and the second phrase from `(max-width: 983.98px)` with the clip pattern the app already uses, absolutely placed, so neither is laid out. Without either prop the markup is as before.
- **/components specimen.** `StatusSection` in `ComponentsActions.jsx` has a fourth live item, `data-live="status-second"` (attention, name "This device", words "Update needed", second "3 waiting"). It has no `data-board-cell`; cell 23 stays absent and `ComponentsPage.test.jsx` requires `status-second` once.

## Verification

- Board check, `13-board-pieces.mjs` + `16-board-round4.mjs`, `--selftest --complete`: `BOARD PASS 41 cells, 6 live (webkit)` and `(chrome)`, zero FAIL lines in each; coverage passes and both self-tests (blind difference, svg) pass for the new cell. `13-board-actions.mjs --complete` still passes (`61 cells, 12 live`).
- `15-policy-conform.mjs --selftest`: `CONFORM PASS 1086 elements` on a default build, so the privacy page is unchanged.
- Full suite `npm --prefix app test -- --run`: 172 files, 5919 tests, all passing (baseline 172 files, 5909 tests; ten new tests).
- Measured on the built /components in WebKit and Chrome (scratch script, not committed): the `status-second` item's width above 983 grows by exactly the second span's own width (WebKit 165.5 to 235.5 with a 70.0 span; Chrome 163 to 230.9 with a 67.9 span), so no flex gap is added by a third child (K76). At 900 and 393 it is the same width as a plain item and the second span is 1px. Its text content at every width is "This device, Update needed · 3 waiting". This is not the in-the-bar 0.5 px conformance, which is plan 16-12's.
- Acceptance greps: `sc-read--undated` in ReadingLayout.jsx 3; `round-4-amendment` in ComponentsPieces.jsx 3; `board = BOARD` in ComponentsPieces.jsx 1; `sc-status__second` in BarStatusItem.css 2; `983.98` 2; `sc-status__words` in BarStatusItem.jsx 4; `sc-status__name` in BarStatusItem.css 2; `status-second` in ComponentsActions.jsx 1 and in ComponentsPage.test.jsx 1.

## TDD gate (Task 2)

- **RED** (`d4aef332`): 7 tests added to BarStatusItem.test.jsx; 6 failed on their planned assertions (no second or name markup, the props landing on the element, the CSS rules absent) and one (the plain markup is as before) held. Every failure was an `expect` on the planned behaviour, not a syntax or import error. `workflow.tdd_mode` is off, so `check tdd-red-evidence` was not run.
- **GREEN** (`cc7bce6c`): all 27 tests in the file pass, then the whole suite.
- **REFACTOR**: none needed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] A page-frame class added to ComponentsPage.css (not in files_modified)**
- **Found during:** Task 1, first board run (5 FAIL lines: width board 720 vs app 1366; font-size 15 vs 16)
- **Issue:** The board stands the layout in a 720 wide block at the `.asb` body size; the page's bleed stage is the window wide and `.cp-page` sets `font-size: initial`.
- **Fix:** `.cp-read-720` (width from `--app-col-page + --gap-xl + --gap-l`, font-size `--sheet-size-table-body`) with the existing `cp-stage--frame`. A page-frame class only: no `sc-` selector, no literal. Plan 16-04 did the same for its Bar list; no sibling plan lists ComponentsPage.css.
- **Files modified:** app/src/ui/ComponentsPage.css
- **Commit:** ab0ca42b

**2. [Rule 1] A CSS rule test added in reading-layout-rules.test.js (not in files_modified)**
- The plan names two pieces.test.jsx tests; I also pinned the new `.sc-read--undated .sc-h1 + *` rule in the file that already pins decision 42's, as the same pattern. Commit ab0ca42b.

**Total deviations:** 2. **Impact:** none on scope.

## Known Stubs

None.

## Threat Flags

None. Words render as text; no new network, auth or storage surface.

## Notes for the orchestrator and plans 16-11, 16-12

- **The dist build is safe**: /components gains a specimen and nothing else changes on screen. It is not deployed: sprinkl.es is frozen from plan 16-05's merge until plan 16-15's deploy.
- Plan 16-11 passes no `date` to `ReadingLayout` and `name="This device"` plus a `second` phrase to `BarStatusItem`; neither is used by a page here.
- The accessible name separator is " · " as the build writes it, not the README's comma; no screen reader was run (flagged in the plan).
- One test, `Shell.catalog.test.jsx` "awaits reloadCatalog before storeRevision moves", failed once in a 93-file run alongside other loads and passed in isolation and in the full run; it is a timing flake unrelated to this plan's files.
- No Mark's List row was needed.

## Self-Check: PASSED

- Files exist: 16-board-round4.mjs, ReadingLayout.jsx, BarStatusItem.jsx, BarStatusItem.test.jsx (checked below).
- Commits `ab0ca42b`, `d4aef332`, `cc7bce6c` are ancestors of HEAD.
