---
phase: 13-the-component-library
plan: 11
subsystem: ui
tags: [playwright-webkit, board-engine, sketch-018, comp-01, comp-02, hover, pressed, focus]
status: complete

requires:
  - phase: 13-the-component-library
    provides: 13-03's board engine (stills, live rest, self-tests a and b), the library Button and the /components route
provides:
  - live hover, pressed and focus in 13-board-check.mjs, held to the board's cells in Playwright WebKit
  - self-test (c), one CSSOM deletion per state, showing each live comparison can fail
  - --complete, which accounts for every board section and cell and every page stage
  - --evidence, the board and app PNG pairs for Bishop's side-by-side
affects: [13-05, 13-06, 13-07, 13-08, 13-09, 13-10]

actuals:
  tokens: 3705
  tasks: 2
  commits: 2
plan_head_before: fa2bd03c266075a864d030ae0d8d6ce04d409633
plan_head_after: b8db6e617ae9a30ad45be20119bb5e1001995b1d

tech-stack:
  added: []
  patterns:
    - "A live state is entered the way a person enters it: hover by resting the pointer, pressed by holding the mouse down on the element (so hover holds too) then leaving it before the release, focus by Tab from a throwaway start element at the top of the body"
    - "A self-test deletes the CSSOM rules naming a state's pseudo-class and requires that state's live comparisons to fail; a state equal to rest is a NOTE, not a count"
    - "--evidence refuses a directory inside PROBE_DIST or app/dist"

key-files:
  created: []
  modified:
    - .planning/phases/13-the-component-library/13-board-check.mjs
    - .planning/phases/13-the-component-library/13-board-actions.mjs

key-decisions:
  - "The focus walk starts from a throwaway tabindex -1 span prepended to the body, focused, then removed, so every walk starts from the top of the page whatever was focused before"
  - "BOARD PASS's live count is the number of live entries (4), not the number of live states compared (12)"

requirements-completed: [COMP-01, COMP-02]

coverage:
  - id: D1
    description: "The live Filled and Outline buttons at hover, pressed and focus, and the busy pair under the pointer, match actions-and-places.html in Playwright WebKit at 1366 (boxes and offsets within 1 px, every other length within 0.01 px, colours exactly)"
    requirement: COMP-02
    verification:
      - kind: other
        ref: "PROBE_DIST=<scratch build> node 13-board-check.mjs 13-board-actions.mjs --selftest prints 12 PASS live btn- lines and ends BOARD PASS 15 cells, 4 live"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit is not the iPad; the device Tab-walk is plan 13-10's"
  - id: D2
    description: "Each live state's comparison can fail: self-test (c) shows hover, pressed and focus of both buttons failing with their CSSOM rules deleted"
    requirement: COMP-02
    verification:
      - kind: other
        ref: "6 PASS selftest live lines and 2 NOTE selftest live lines (the busy entries' hover equals their rest cell)"
        status: pass
    human_judgment: false
  - id: D3
    description: "--complete fails on sections the spec leaves out; --evidence writes a board and an app PNG for each compared cell"
    requirement: COMP-02
    verification:
      - kind: other
        ref: "--complete exits 1 with 5 FAIL coverage lines for the sections 13-05, 13-06 and 13-09 draw; --evidence wrote 30 PNGs (15 cells, two each)"
        status: pass
    human_judgment: false

duration: 6 min
completed: 2026-11-30
---

# Phase 13 Plan 11: Live states, --complete and --evidence in the board engine Summary

The board engine now holds the live Filled and Outline buttons at hover, pressed (mouse held down) and focus (reached by Tab) to the board's cells, proves each comparison can fail, accounts for every section and cell of a board, and writes the evidence PNG pairs.

**Button.css did not change.** No live comparison found a defect: every live line passed on the first run against 13-03's component. Nothing under `app/` changed in this plan (`git diff fa2bd03c..HEAD -- app` prints nothing), so **this wave's dist build is safe to deploy.** Every build here went to a scratch `--outDir` under `$TMPDIR`; app/dist was not written. All results are Playwright WebKit and device-unverified.

## What was built

**Task 1, commit 5524a924.** `13-board-check.mjs` replaces the `not built yet` notes with live states, each compared as stills are (boxes and offsets within 1 px, every other computed length within 0.01 px, colours and keywords exactly):

- hover: `locator.hover()` on the live element or its `target`.
- pressed: the mouse goes down at the element's centre, so hover is active too (port rule 3b); the page is measured; then the mouse moves to the top-left corner and is released, so no click lands.
- focus: Tab from the top of the page, at most 400 presses, FAIL `not a Tab stop` after that.
- self-test (c): for each of hover, pressed and focus, the app page is reloaded past the barrier, every CSSOM rule (top level and inside `@media`) whose selector names `:hover`, `:active` or `:focus`/`:focus-visible` is deleted, and the state's live comparisons are re-run with their FAIL lines held back; `PASS selftest live <id> <state>` when one failed, `FAIL ... blind` when none did. A state whose board cell equals the entry's rest cell prints `NOTE selftest live <id> <state>: same as rest` and is not run.

`13-board-actions.mjs`: `btn-filled` and `btn-outline` take `rest 0, hover 1, pressed 2, focus 3`; `btn-filled-busy` and `btn-outline-busy` take `rest 4, hover 4`.

**Task 2, commit b8db6e61.** `--complete` checks, per board, that every `.lb-sec` is a spec section or a top-level notTarget, every `.lb-cell` index of a spec section is in `cells` or `notTargets` (and no listed index overshoots the board), the spec names no section the board lacks, and every page `[data-board-cell]` with the stem is listed and appears once; it prints `PASS coverage <stem> <n> cells` or one `FAIL coverage` line per gap. `--evidence <dir>` creates the directory, refuses one inside PROBE_DIST or app/dist, and writes `<stem>-<section slug>-<i>-board.png` and `-app.png` for each compared cell.

## Verification

- `--selftest`: 15 `PASS actions-and-places "Button ·` lines, 12 `PASS live btn-` lines (rest, hover, pressed, focus for Filled and Outline; rest and hover for each busy button), 6 `PASS selftest live`, 2 `NOTE selftest live` (the busy hovers), no FAIL, last line `BOARD PASS 15 cells, 4 live`.
- `--evidence`: 30 PNGs, `actions-and-places-button-filled-0-board.png` and `-app.png` among them; an Outline pressed pair was opened and shows the 2 px border on the subtle surface on both sides.
- `--complete`: exits 1 with `FAIL coverage actions-and-places` for "Button · Word, and Link · Standalone: one drawing" (11 cells), "Link" (17), "Place · as built" (10), "Bar status item, with its five Status marks" (27) and the Tokens section. Against a spec with Filled's cell 6 removed it also prints `cell #6 is in neither cells nor notTargets` and `page stage ".../6" is not listed by the spec`.
- Two scratch builds of a mutated component, restored afterwards (Button.css and Button.jsx are byte-identical to HEAD): (1) `tabIndex={-1}` made both live focus comparisons print `FAIL live ... focus: not a Tab stop (400 presses)`; (2) a pressed rule lowered to one class plus a later hover rule of equal specificity made `live btn-filled pressed` fail with `background-color board=rgb(17, 99, 188) app=rgb(19, 110, 208)`, the wrong-order case port rule 3b exists for.
- `13-unchanged-check.mjs`: `UNCHANGED PASS 13 allowed, 15 untouched`. `npx vitest run`: 139 files, 4730 tests, all passing.

## Deviations from Plan

None - plan executed exactly as written.

## Notes for later plans

- The pressed mutation above shows the live pressed comparison only catches a hover-over-pressed order bug when a hover rule of equal specificity stands later in the file; the rules as written (two class-level parts beyond hover) are what keep it correct, and the engine will fail it if a later plan regresses that.
- The Tab walk presses Tab from a fresh start point each time, so 13-04's Page title (focused on arrival, never a Tab stop) does not change the walk; the 400-press ceiling grows tighter as later boards add live controls ahead of a given button on the page, and 13-05 onward should watch for a `not a Tab stop` that is really a count past 400.
- `--complete` currently fails by design on the five sections 13-05, 13-06 and 13-09 draw; each of those plans closes its board with it once its sections are in the spec.

## Known Stubs

None.

## Threat Flags

None. The engine's one write surface, `--evidence`, writes only into the directory its caller names and refuses PROBE_DIST and app/dist (T-13-28); T-13-29 is covered by self-test (c) and the shown-failing `--complete`.

## Self-Check: PASSED

- FOUND: 13-board-check.mjs, 13-board-actions.mjs
- FOUND commits: 5524a924, b8db6e61 (ancestors of HEAD)
- `git diff fa2bd03c..HEAD -- app` prints nothing
