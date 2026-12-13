---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 04
subsystem: ui-library
tags: [library, bar-list, components-page, board-runner, a11y, keyboard]
requires: []
provides:
  - "BarList (library piece, sketch 018 decision 45): a Tools Bar button that opens a plain list of Search, Import and Export"
  - "13-board-check.mjs --engine webkit|chrome (webkit by default)"
  - "16-board-barlist.mjs, the board spec for round-4-bar-list.html"
affects: [16-12]
tech-stack:
  added: []
  patterns:
    - "controlled disclosure: caller holds open, hears onOpenChange; document listeners only while open"
    - "capture-phase Escape with stopPropagation, as the Places fly-out's"
key-files:
  created:
    - app/src/ui/library/BarList.jsx
    - app/src/ui/library/BarList.css
    - app/src/ui/library/BarList.test.jsx
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-board-barlist.mjs
  modified:
    - app/src/ui/library/BarButton.jsx
    - app/src/ui/library/pieces.test.jsx
    - app/src/ui/ComponentsActions.jsx
    - app/src/ui/ComponentsPage.css
    - app/src/ui/ComponentsPage.test.jsx
    - app/src/ui/tabindex-scan.test.js
    - .planning/phases/13-the-component-library/13-board-check.mjs
key-decisions:
  - "Everything the caller passes to BarList (ref, data-state, data-live) lands on the Tools button; the wrapper div carries nothing from the caller (review N8)"
  - "A row carries a specimen-only `state` (hover, pressed, focus) so /components can force a row's look, as data-state does on every other piece"
  - "Both document listeners (Escape, pointerdown) use capture, so nothing on the page can swallow them; Escape stops the event there (review K14)"
requirements-completed: [SYNC-01]
status: complete
duration: 22 min
completed: 2026-12-13
actuals:
  tokens: 11400
  tasks: 2
  commits: 3
plan_head_before: 20e6f95942ed675fe50ee30524aee8093e43cb87
plan_head_after: 37cf96eb3230f320ca0f525a9df3b85e43e99448
coverage:
  - deliverable: "The Bar list drawn on /components, ten stills and one live entry held to round-4-bar-list.html in WebKit and Chrome"
    verification:
      - { kind: command, ref: "13-board-check.mjs 13-board-actions.mjs 16-board-barlist.mjs --selftest --complete --engine webkit", status: pass }
      - { kind: command, ref: "13-board-check.mjs 13-board-actions.mjs 16-board-barlist.mjs --selftest --complete --engine chrome", status: pass }
    human_judgment: false
  - deliverable: "The Bar list's keys, closing and focus (Escape, focus out, tap outside, choosing a row)"
    verification:
      - { kind: test, ref: "app/src/ui/library/BarList.test.jsx", status: pass }
    human_judgment: false
  - deliverable: "The board runner takes --engine; the scan and the components test admit the Bar list"
    verification:
      - { kind: test, ref: "app/src/ui/tabindex-scan.test.js and app/src/ui/ComponentsPage.test.jsx", status: pass }
    human_judgment: false
---

# Phase 16 Plan 04: The Bar list Summary

**The library gains the Bar list (decision 45): a Tools button that opens a plain list of Search, Import and Export, held to round-4-bar-list.html side by side in WebKit and Chrome, with Escape, focus-out and tap-outside closing tested in jsdom.**

## What was built

- **BarList.jsx and BarList.css**, ported rule for rule from the board. Controlled (`open`, `onOpenChange`); closed it leaves the list out of the markup and Tools carries no `aria-controls`; open, `aria-controls` names the list's `useId` id. Rows are `{ icon, words, to, current, onPress, state }`: a row with `to` is a router link (aria-current when current), a row with onPress is a raw button, each with a literal `tabIndex={0}`. The Tools button is the library `BarButton` (its ICONS gained `tools`, three lines).
- **Behaviour** (Task 2, TDD): Escape with focus on Tools or in the list closes it and focuses Tools, from a capture-phase listener on document that stops propagation, so a bubble-phase listener (RecipePage's pen) never sees it; with focus elsewhere it does nothing. Focus moving outside the component closes it; a focusout with no relatedTarget does not (WebKit taps); a pointerdown outside closes it and, if focus was in the list and the tap landed on nothing focusable, focuses Tools. Choosing Import or Export closes before `onPress` runs and leaves focus on Tools. No arrow keys. Listeners stand only while open.
- **/components**: a "Round 4 amendment" board group with the section "45 · The Bar list · proposed": the board's ten stills in its order (rest, hover, pressed, focus, open, open with Tools focused, open with Search focused, a row hovered, a row pressed, Search current) and one live Bar list that holds its own open state. Every Search row leads to `/components`, so ComponentsPage.test.jsx's every-link rule stands unedited.
- **13-board-check.mjs `--engine webkit|chrome`**: webkit by default so every earlier caller runs as before; chrome launches playwright-core's chromium with `{ channel: 'chrome' }`; the value after `--engine` is left out of the spec files; any other engine prints the usage line and exits 1. The BOARD PASS/FAIL line names the engine.
- **16-board-barlist.mjs**: the board spec. The live entry holds Tools at rest, hover, pressed and focus (the only states the runner drives; it never clicks); the open and current cells are stills; the board's other five sections are notTargets with reasons.
- **Control scan and components test**: `ui/library/BarList.jsx` joined SHARED_CONTROL_FILES with a comment naming decision 45; ComponentsPage.test.jsx's aria-current rule admits a link inside `.sc-barlist`, and only there.

## Verification

- Board check, `13-board-actions.mjs` + `16-board-barlist.mjs`, `--selftest --complete`: `BOARD PASS 71 cells, 13 live (webkit)` and `BOARD PASS 71 cells, 13 live (chrome)`, zero FAIL lines in each; 10 Bar list stills PASS in each engine. `13-board-actions.mjs --complete` with no `--engine` still passes (`61 cells, 12 live (webkit)`).
- Full suite `npm --prefix app test -- --run`: 166 files, 5728 tests, all passing (baseline 165 files, 5685 tests).
- Acceptance greps: `sc-barlist__list` in BarList.css 3; `round-4-bar-list` in ComponentsActions.jsx 1; `BarList` in Shell.jsx 0; `toBe('/components')` in ComponentsPage.test.jsx 1; `to="/search"` in ComponentsActions.jsx 0; `ArrowDown|ArrowUp` in BarList.jsx 0.

## TDD gate

- **RED** (`9c088e4e`): 30 tests in BarList.test.jsx; 12 failed on their planned assertions (Escape did not call `onOpenChange(false)`, focus-out and pointerdown did not close, choosing a row did not close or focus Tools, no document listeners were attached), 18 already held by the Task 1 build (markup, ref, className). Semantic assessment: every failure was an `expect` on the planned behaviour, not a syntax, import or fixture error; the file ran all 30 tests. The first run showed React's act-environment warning and was corrected with `IS_REACT_ACT_ENVIRONMENT = true` (as the repo's other state tests do) before the RED commit. `workflow.tdd_mode` is off in this project's config, so `gsd_run check tdd-red-evidence` was not run.
- **GREEN** (`37cf96eb`): all 30 pass; the neighbouring suites and the full suite pass.
- **REFACTOR**: none needed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Two page-frame classes added to ComponentsPage.css (not in files_modified)**
- **Found during:** Task 1, first board run (34 FAIL lines)
- **Issue:** The board's `.sc-barlist` computes `display: flex` and its text is 15px because the board stands it in the bar's flex tools row inside `.asw1024`; on /components it computed `inline-flex` and 16px (`.cp-page` sets `font-size: initial` for the other boards). The open list is also absolutely placed, so without room under Tools it would sit on top of the next row of stills.
- **Fix:** `.cp-bar-list` (flex row, body size `--sheet-size-table-body`) and `.cp-bar-open` (padding-block-end from tokens: the list's height under Tools). Page-frame classes only; no `sc-` selector, no literal. No other plan in this phase lists ComponentsPage.css.
- **Files modified:** app/src/ui/ComponentsPage.css, app/src/ui/ComponentsActions.jsx
- **Commit:** 43c6964e

**2. [Rule 1 - Design] Caller props go to the Tools button, plus a specimen-only row `state`**
- **Found during:** Task 1
- **Issue:** The plan says the wrapper div never takes the ref. /components has to force Tools into hover, pressed and focus and individual rows into hover, pressed and focus, as every other piece does through `data-state`; the board puts `data-state` on the Tools button and on the row.
- **Fix:** `...rest` spreads onto the Tools BarButton (so `data-state` and any `data-*` land there, with the ref), and a row accepts `state`, rendered as `data-state`. `data-live` sits on a plain wrapper div around BarList in the specimen, and the spec's live entry targets `.sc-barbtn` under it.
- **Files modified:** app/src/ui/library/BarList.jsx, app/src/ui/ComponentsActions.jsx, 16-board-barlist.mjs
- **Commit:** 43c6964e

**3. [Rule 1] "pieces test list" is per-piece tests**
- The plan says to add BarList to "the pieces test's list of library pieces that refuse className and style"; pieces.test.jsx has no such list. I added a `library BarList` describe that mounts it open and closed with className and style and asserts neither reaches the markup, and added BarList to the file's "new library files" import check.
- **Commit:** 9c088e4e

**Total deviations:** 3 (1 blocking, 2 design/interpretation). **Impact:** none on scope; the first adds two page-frame rules outside files_modified, in a file no sibling plan touches.

## Known Stubs

None. The Import and Export rows on /components have no handler (specimens; as the other buttons there).

## Threat Flags

None. Words render as text; no new network, auth or storage surface.

## Notes for the orchestrator and plan 16-12

- **The dist build is safe**: /components gains specimens and nothing else changes on screen. It is not deployed: plan 16-05, in the same wave, freezes sprinkl.es from its merge until plan 16-15's deploy.
- Plan 16-12 puts the Bar list in the shell bar. Pass `ref` for Tools (it lands on the Tools button). The Escape listener here and the Places fly-out's both stand on document in the capture phase; 16-12 must keep them from standing at once (opening Tools closes the fly-out and the reverse), per the plan's flagged assumption.
- Neither engine proves the iPad: Playwright WebKit and Chrome only. The Tab path on the iPad with the Magic Keyboard is a device check for the bar plan, not this one.
- No Mark's List row was needed for this plan (no decision, device check or look is left to Mark).

## Self-Check: PASSED

- Files exist: BarList.jsx, BarList.css, BarList.test.jsx, 16-board-barlist.mjs (checked below with `[ -f ]`).
- Commits `43c6964e`, `9c088e4e`, `37cf96eb` are ancestors of HEAD.
