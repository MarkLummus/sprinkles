---
phase: 13-the-component-library
plan: 06
subsystem: ui
tags: [react, vite, css, playwright-webkit, sketch-018, comp-01, comp-02, status-mark, bar-status-item]
status: complete

requires:
  - phase: 13-the-component-library
    provides: 13-03's /components route, base.css ring and the board engine; 13-11's live states, --complete and --evidence; 13-05's TextLink and the link state-selector pattern
provides:
  - StatusMark, the five Status marks (up-to-date, waiting, sending, offline, attention) as still aria-hidden svgs at the icon size or the lead line's size
  - BarStatusItem, the pure bar status item: state and the caller's words, a react-router link with a literal tabIndex={0}
  - the token --app-surface-pressed
  - the Bar status item section drawn on /components (cells 0 to 22, three live items) and held to the board
  - the actions-and-places board fully accounted for by --complete
affects: [13-07, 13-08, 13-09, 13-10, 16, 17]

requirements-completed: [COMP-01, COMP-02]

actuals:
  tokens: 5738
  tasks: 1
  commits: 3
plan_head_before: 73ffa76be7980c52e016b4b5416f1efc95f43965
plan_head_after: 7dc61a6d211fde3f860851c47364a1f2dee084d6

tech-stack:
  added: []
  patterns:
    - "A pressed selector repeats its component class (.sc-status.sc-status:active), so a pressed item, current or not, shows the pressed surface by specificity, never by file order; current's weight 600 survives it"
    - "Attention is a 1px ink border with the padding that gives it back and no background, so it composes with hover, pressed, current and the ring and the box never grows"
    - "A link component whose app.css `a` rule reaches it restates colour, text-decoration and text-underline-offset on its own class"

key-files:
  created:
    - app/src/ui/library/StatusMark.jsx
    - app/src/ui/library/StatusMark.css
    - app/src/ui/library/BarStatusItem.jsx
    - app/src/ui/library/BarStatusItem.css
    - app/src/ui/library/BarStatusItem.test.jsx
  modified:
    - app/src/styles/tokens.css
    - app/src/ui/ComponentsActions.jsx
    - app/src/ui/ComponentsPage.css
    - app/src/ui/ComponentsPage.test.jsx
    - .planning/phases/13-the-component-library/13-board-actions.mjs

key-decisions:
  - "BarStatusItem's props follow D-17 as amended by Mark on 2026-11-30: state and the caller's words as children, a count being part of those words; there is no count prop, no hook, no store read and no sync logic"
  - "A Current Bar status item stays a link (an anchor with aria-current=\"page\" and a tab stop), as the board draws it, unlike a Current TextLink, which is a span"
  - "The five marks' shapes live in StatusMark only; BarStatusItem draws StatusMark kind={state} before the caller's words"
  - "The board's inline wrapper on the lead-size marks (display inline-flex, gap 12px) is the page-only class .cp-marks in ComponentsPage.css, kept out of the library"

coverage:
  - id: D1
    description: "StatusMark draws the five marks as still, aria-hidden svgs in App ink from the board's own paths, at the icon size or the lead line's size"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/ui/library/BarStatusItem.test.jsx (StatusMark: each kind's shapes child by child, lead class, unknown kind throws)"
        status: pass
      - kind: other
        ref: "board check --selftest: 23 PASS selftest svg actions-and-places \"Bar status item\" lines, the engine comparing each cell's svg child shapes exactly"
        status: pass
    human_judgment: false
  - id: D2
    description: "BarStatusItem is pure: state and the caller's words in, a link out; imports only react, react-router, StatusMark and its own CSS; className and style dropped; an unknown state throws"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/ui/library/BarStatusItem.test.jsx (10 tests, the import check reading the source as text), app/src/ui/library/library-source.test.js, app/src/ui/tabindex-scan.test.js"
        status: pass
    human_judgment: false
  - id: D3
    description: "The Bar status item section (cells 0 to 22) matches the board within 1 px, still and live, in rest, hover, pressed, focus, Current and Attention including the combined cells; the actions board is fully accounted for"
    requirement: COMP-02
    verification:
      - kind: other
        ref: "board check over the actions, pieces and sheet specs with --selftest ends BOARD PASS 74 cells, 14 live, no FAIL: 23 PASS actions-and-places \"Bar status item lines, 4 PASS live status-waiting, 8 PASS live status- (waiting x4, attention rest and focus, current rest and hover), 23 PASS selftest svg lines"
        status: pass
      - kind: other
        ref: "--complete on the actions spec: PASS coverage actions-and-places 70 cells, BOARD PASS 61 cells, 12 live"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit measurement, device-unverified; a tap or Tab on an iPad is a device check, and the item's Tab order in the bar is a Phase 17 question"
  - id: D4
    description: "tokens.css gains --app-surface-pressed var(--app-divider)"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/styles/tokens.test.js (the --app- prefix rule); grep of tokens.css"
        status: pass
    human_judgment: false

duration: 3 min
completed: 2026-11-30
---

# Phase 13 Plan 06: The Status marks and the Bar status item Summary

The five Status marks and the pure Bar status item (a react-router link taking a state and the caller's words, no count prop), drawn on /components from the Bar status item section of the actions board and held to it in Playwright WebKit, still and live, with the actions board now fully accounted for.

**No existing destination changed and the shell bar is untouched (`git diff d640fb72 -- app/src/ui/Shell.jsx app/src/styles/shell.css` prints nothing), so this wave's dist build is safe to deploy.** The only edits to files an existing page loads are `tokens.css` (one declaration and its comment appended inside `:root`, none changed) and the `/components` route's own files. `13-unchanged-check.mjs` ends `UNCHANGED PASS 30 allowed, 15 untouched`. Every build went to a scratch `--outDir` under `$TMPDIR`; app/dist was not written. All measured results are Playwright WebKit or jsdom and device-unverified.

The item's props follow D-17 as amended by Mark on 2026-11-30: `state` and the caller's words as children, a count being part of those words; there is no count prop.

## What was built

**RED, commit 08a3cdec.** `BarStatusItem.test.jsx` first, failing on the missing files: StatusMark's five shapes child by child, the lead class, an unknown kind throwing; BarStatusItem's anchor, classes, `data-status`, tabindex "0" held against a caller's `-1`, `aria-current` when current, an unknown state throwing, className and style dropped, a ref, words as text not markup, and a check that its source imports only react, react-router, StatusMark and its own stylesheets.

**GREEN, commit 992defcd.** `StatusMark.jsx` (the board's paths, `sc-mark` or `sc-state__mark` when lead, an unknown kind throws) and its CSS; `BarStatusItem.jsx` (RouterLink, `data-status`, `aria-current`, `sc-ring sc-status`, a literal `tabIndex={0}` last, the mark then the words) and its CSS; `--app-surface-pressed` in tokens.css. Pressed is written `.sc-status.sc-status:active` and `[data-state="pressed"]`, one class-level part above hover and current; attention is the 1px ink border with the padding that gives it back.

**Page and spec, commit 7dc61a6d.** `ComponentsActions.jsx` gains the section in the board's four sub-groups (Status mark, the five meanings, two phrases, States; cells 0 to 22) and three live items; `13-board-actions.mjs` gains the section (cells 0 to 22, cells 23 to 26 named as not targets, three live entries) and the two top-level not-target sections; `ComponentsPage.css` gains `.cp-marks`.

## Verification

- `npx vitest run`: 144 files, 4928 tests, all passing (baseline 143 and 4885).
- Board check, scratch build, all three specs with `--selftest`: `BOARD PASS 74 cells, 14 live`, no FAIL; 23 `PASS actions-and-places "Bar status item` lines, 4 `PASS live status-waiting`, 8 `PASS live status-` (status-attention at rest and focus, status-current at rest and hover), 23 `PASS selftest svg actions-and-places "Bar status item` lines, every earlier section still passing.
- `--complete` on the actions spec: `PASS coverage actions-and-places 70 cells`.
- `13-unchanged-check.mjs`: `UNCHANGED PASS 30 allowed, 15 untouched`.
- 13-03's svg comparison ran against real marks for the first time here: it compared all 23 cells' shapes and produced no false result.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] app.css's `a` rule left a 2px underline offset on the item and its mark**
- **Found during:** the first board run (50 FAIL lines, all one property)
- **Issue:** `FAIL ... a.sc-status[0] text-underline-offset board=auto app=2px` (and the svg inside it, which inherits it). The item draws no underline, but app.css's `a` rule sets `text-underline-offset: var(--offset-link-underline)`, which the board's bare anchor does not carry. The plan named colour and underline as the two `a` properties the library rule must set; the offset is a third.
- **Fix:** `text-underline-offset: auto` on `.sc-status`.
- **Files modified:** app/src/ui/library/BarStatusItem.css
- **Verification:** the second run had no FAIL line.
- **Commit:** 7dc61a6d

**2. [Rule 1 - Bug] 13-05's A11 test was wider than its subject**
- **Found during:** the full suite, after the page section was drawn
- **Issue:** `ComponentsPage.test.jsx` required every `[aria-current="page"]` on the page to be a span with no tab stop. That holds for a Current TextLink, but the board draws a Current Bar status item as an anchor, and the plan keeps it a link carrying `aria-current` (it leads to its own page).
- **Fix:** the test keeps its span rule for text links and requires a Current Bar status item (`[data-status]`) to be an anchor with tabindex "0". A new page test pins cells 0 to 22, their absence at 23, and each live id once.
- **Files modified:** app/src/ui/ComponentsPage.test.jsx
- **Commit:** 7dc61a6d

**Total deviations:** 2 auto-fixed (2 bugs). **Impact:** none on scope.

## Notes for the orchestrator and Mark

- **Dist build:** safe to deploy after this plan. No existing destination changed and the shell bar is untouched; the item exists only on /components. No export is needed.
- **The pressed Current item** is not drawn on the board; 13-10's box-stability test is to hold it (its background equals the pressed surface, its weight stays 600). The rule that guarantees it is in BarStatusItem.css and was not separately measured in this plan.
- **Phase 17 questions left open:** the item's Tab order in the bar and its placement (cells 23 to 26, named as not targets with that reason).
- `.planning/` pre-existing dirty files (`.impeccable/config.json`, `STATE-ARCHIVE.md`, `state.json`) and the `.review-diagnostics/` folders were not touched or staged.

## Known Stubs

None.

## Threat Flags

None. T-13-14 is mitigated: the words render as React text (BarStatusItem.test.jsx pins a markup-shaped string rendering as text; library-source.test.js fails a raw-HTML prop in these files). T-13-15 is mitigated: the import check fails any import beyond react, react-router, StatusMark and its CSS, and /components feeds the item the board's sample words. T-13-16 is mitigated: every state reads in words, then the mark's shape, then an ink outline; the board check compares colours exactly and nothing carries a state by colour.

## Self-Check: PASSED

- FOUND: app/src/ui/library/StatusMark.jsx, StatusMark.css, BarStatusItem.jsx, BarStatusItem.css, BarStatusItem.test.jsx
- FOUND commits: 08a3cdec, 992defcd, 7dc61a6d (ancestors of HEAD)
- `git show --diff-filter=D --name-only` on the last commit prints nothing; `git diff d640fb72 -- app/src/ui/Shell.jsx app/src/styles/shell.css` prints nothing
