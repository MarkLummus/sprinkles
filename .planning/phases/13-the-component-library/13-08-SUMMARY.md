---
phase: 13-the-component-library
plan: 08
subsystem: ui
tags: [react, vite, css, playwright-webkit, sketch-018, comp-01, comp-02, in-place-choice, entry-row, actions]
status: complete

requires:
  - phase: 13-the-component-library
    provides: 13-03's /components route, Button and the board engine; 13-04's Heading, Body and the pieces spec; 13-05's TextLink and Word; 13-06's StatusMark; 13-07's ResultLine and --app-col-page; 13-11's live states
provides:
  - Actions, the button row (div.sc-acts) the In-place choice and the State panel share, children in the caller's order (A7)
  - InPlaceChoice, a question answered where it was asked: a block Heading focused once on mount, one Status mark per warning (the mark the caller names), the caller's Buttons in the caller's order
  - EntryList and EntryRow, the list of entries: what, what happened (quiet), actions at the right, no action group when there are none
  - the In-place choice (cells 0 to 3, one live choice) and Entry row (cells 0 to 2, one live list) sections drawn on /components and held to the board
affects: [13-09, 13-10, 14, 16, 18]

requirements-completed: [COMP-01, COMP-02]

actuals:
  tokens: 8800
  tasks: 1
  commits: 3
plan_head_before: 86643a761dc5a4e8b9c75a67ed760460e6e3d26d
plan_head_after: 726f7d98355d17c852fa7f29cd96029968e84e2e

tech-stack:
  added: []
  patterns:
    - "A composite that takes warnings takes a list of { mark, text } and leads each line with the mark its caller names; an unknown mark throws through StatusMark"
    - "A still of a composite whose mount moves focus is drawn through a state hook (questionState), which a page never sets, so an inert still takes no real focus"
    - "Live Clear keeps a ref per row link and a 'next focus' ref set in the handler and consumed in an effect, so focus lands after the row is gone"

key-files:
  created:
    - app/src/ui/library/Actions.jsx
    - app/src/ui/library/Actions.css
    - app/src/ui/library/InPlaceChoice.jsx
    - app/src/ui/library/InPlaceChoice.css
    - app/src/ui/library/EntryRow.jsx
    - app/src/ui/library/EntryRow.css
    - app/src/ui/library/pieces.test.jsx
  modified:
    - app/src/ui/ComponentsPieces.jsx
    - app/src/ui/ComponentsPage.css
    - app/src/ui/ComponentsPage.test.jsx
    - .planning/phases/13-the-component-library/13-board-pieces.mjs

key-decisions:
  - "InPlaceChoice takes warnings as { mark, text }: the board's two-line cell leads its second line with the offline mark, so a fixed attention mark would have drawn the wrong one (review round 1)"
  - "InPlaceChoice focuses its question once on mount unless questionState is given (the stills' hook), so an inert still never pulls focus in jsdom (review round 1)"
  - "The board's Without action cell keeps each row's Open link and leaves out only Clear (review round 1)"
  - "The live choice uses cell 3's two warnings; all three of its Buttons close it and return focus to Sign out, signing nothing out (A11)"

coverage:
  - id: D1
    description: "Actions renders div.sc-acts with its children in the order given"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/ui/library/pieces.test.jsx (library Actions)"
        status: pass
    human_judgment: false
  - id: D2
    description: "InPlaceChoice renders the block Heading question (tabindex -1) focused on mount, per-warning marks and words, then the Buttons in caller order; no warnings draws no warning line; questionState moves no focus; an unknown mark throws; words render as text"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/ui/library/pieces.test.jsx (library InPlaceChoice, 6 tests), library-source.test.js, tabindex-scan.test.js"
        status: pass
    human_judgment: false
  - id: D3
    description: "EntryList and EntryRow draw what, what happened (quiet) and the actions; no actions draws no span.sc-entry__acts; words render as text"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/ui/library/pieces.test.jsx (library EntryList and EntryRow, 3 tests)"
        status: pass
    human_judgment: false
  - id: D4
    description: "On the mounted /components page the live choice opens with focus on its question and every Button closes it with focus back on Sign out; Clear moves focus to the next row's link, the previous row's on the last row, and the Entry row section's block heading when none is left"
    requirement: COMP-02
    verification:
      - kind: unit
        ref: "app/src/ui/ComponentsPage.test.jsx (8 new cases: the board cells, Without action, per-line marks, choice open and Cancel, the other two Buttons, Clear's three focus branches)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The In-place choice (cells 0 to 3) and Entry row (cells 0 to 2) sections match the board within 1 px, the warning marks' svg shapes compared exactly, and both live blocks at rest match cell 0 of their section"
    requirement: COMP-02
    verification:
      - kind: other
        ref: "board check over the actions, pieces and sheet specs with --selftest ends BOARD PASS 95 cells, 17 live, no FAIL: 4 PASS page-pieces \"In-place choice\", 3 PASS page-pieces \"Entry row\", PASS live choice-live rest, PASS live entries-live rest, PASS selftest svg for In-place choice cells 2 and 3"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit measurement, device-unverified; a tap or Tab on an iPad, and the Tab walk of the live choice and Clear in WebKit (plan 13-10), are device checks"
---

# Phase 13 Plan 08: The button row, the In-place choice and the Entry row Summary

The button row, the In-place choice (a question that opens under the Button that asked, takes focus once on mount, leads each warning with the Status mark its caller names, and keeps the caller's Button order) and the Entry row and its list (what, what happened, actions at the right), drawn on /components from the In-place choice and Entry row sections of the pieces board and held to it in Playwright WebKit, with a live choice that returns focus to Sign out and a live Clear that moves focus to the next row, the previous row or the section heading.

**No existing destination changed, so this wave's dist build is safe to deploy.** No file an existing page loads was edited: every new file is under `app/src/ui/library/`, and the edits are to the `/components` route's own files (`ComponentsPieces.jsx`, `ComponentsPage.css`, its test). `13-unchanged-check.mjs` ends `UNCHANGED PASS 42 allowed, 15 untouched`. Every build went to a scratch `--outDir` under `$TMPDIR` (`app/dist` was not written). All measured results are Playwright WebKit or jsdom and device-unverified. No export is needed.

## Flagged assumptions carried

- **A7:** `Actions` (div.sc-acts) is a library piece the roadmap's list does not name: the row of Buttons the In-place choice and the State panel share. It is built here with its first user; 13-09's State panel reuses it.
- **A11:** every live link and button on /components stays on /components. The choice's three Buttons close it and sign nothing out; Clear removes a sample row only (on the board it puts a notice away and deletes nothing).

## What was built

**RED, commit 1bd77cfb.** `pieces.test.jsx` (Actions order; InPlaceChoice's block Heading, focus on mount, no move with `questionState`, no warnings and two warnings each led by its own mark, an unknown mark throwing, words as text, className and style dropped; EntryList/EntryRow's three parts, no action group without actions, words as text; a source check per new file) and 8 new `ComponentsPage.test.jsx` cases (the board cells of both sections, the Without action cell keeping its two Open links and no Clear, each warning line's mark, the live choice opening and Cancel returning focus, the other two Buttons, and Clear's three focus branches). RED semantic assessment: the 8 page cases failed on their own assertions (a missing board cell, a missing `[data-live]` element); `pieces.test.jsx` failed on its imports because the three component files did not exist yet, a load failure rather than an assertion, which is how this phase's earlier plans (13-07) record RED. No `tdd_mode` gate was active (`gsd_run check tdd-red-evidence` was not run).

**GREEN, commit fa1c378e.** `Actions.jsx`, `InPlaceChoice.jsx`, `EntryRow.jsx` with their CSS (the board's rules, `.sc` ancestor dropped, every value a token).

**Page and spec, commit 726f7d98.** `ComponentsPieces.jsx` gains the In-place choice section (four cells in the board's two rows, each inside a `.cp-w640` context with the Result line above Sign out, stills drawing the question through `questionState="focus"` and each warning with its own mark, plus the live `choice-live` block) and the Entry row section (cells 0 to 2, plus the live `entries-live` list), both placed after the State block as on the board. `ComponentsPage.css` gains `.cp-w640` and `.cp-above`. `13-board-pieces.mjs` gains both sections and both live rest entries.

## Verification

- `npx vitest run`: 146 files, 5026 tests, all passing (13-07: 145 files, 4972 tests).
- Board check, scratch build, all three specs with `--selftest`: `BOARD PASS 95 cells, 17 live`, 0 FAIL lines; 4 `PASS page-pieces "In-place choice"`, 3 `PASS page-pieces "Entry row"`, `PASS live choice-live rest`, `PASS live entries-live rest`, `PASS selftest svg page-pieces "In-place choice"` for cells 2 and 3, every earlier section still passing.
- `13-unchanged-check.mjs`: `UNCHANGED PASS 42 allowed, 15 untouched`.
- Acceptance greps: `grep -c "focus()" InPlaceChoice.jsx` is 1; `StatusMark kind="attention"` in InPlaceChoice.jsx is 0.

## Deviations from Plan

None - plan executed exactly as written. Two small additions beyond the plan's prop lists, both the library's standing rule and not features: `InPlaceChoice`, `EntryList` and `EntryRow` take and drop `className` and `style` (D-07), as every earlier composite does.

## Notes for the orchestrator and Mark

- **Dist build:** safe to deploy after this plan. No existing destination changed; the In-place choice and the Entry row exist only on /components. No export is needed.
- **Plan 13-10's Tab walk** should walk the live choice (open, Tab through its three Buttons, Cancel) and clear the last row and every row of the live list in WebKit; jsdom proves the focus targets here, not a real Tab stop.
- **The board's "Five entries" small note** and its "Decided" box are board prose and are not drawn (the boards say such notes are not in the app); the sub-title "Five entries" is drawn as a `.cp-sub` line.
- `.planning/` pre-existing dirty files (`.impeccable/config.json`, `STATE-ARCHIVE.md`, `state.json`) and the `.review-diagnostics/` folders were not touched or staged.

## Known Stubs

None.

## Threat Flags

None. T-13-17 is mitigated: the words render as React text (pieces.test.jsx pins markup-shaped strings rendering as text; library-source.test.js fails a raw-HTML prop in these files). T-13-19 is mitigated: Cancel and the other two Buttons return focus to Sign out, and Clear moves focus to the next row's link, the previous row's or the section heading, each branch a jsdom test of the mounted page; plan 13-10's walk checks them again in WebKit.

## Self-Check: PASSED

- FOUND: app/src/ui/library/Actions.jsx, Actions.css, InPlaceChoice.jsx, InPlaceChoice.css, EntryRow.jsx, EntryRow.css, pieces.test.jsx
- FOUND commits: 1bd77cfb, fa1c378e, 726f7d98 (ancestors of HEAD)
- No deletions in any of the three commits
