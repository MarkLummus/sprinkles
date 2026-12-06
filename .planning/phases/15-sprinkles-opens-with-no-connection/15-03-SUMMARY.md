---
phase: 15-sprinkles-opens-with-no-connection
plan: 03
subsystem: ui
tags: [react, css, component-library, bar-button, shell, board-check]

requires:
  - phase: 13-the-component-library
    provides: library Button pattern, the board check engine, the /components specimen convention
provides:
  - BarButton library piece (sketch 018 decision 41), icon "update"
  - /components section for the round-3 amendment, five forced stills and two live buttons
  - 15-board-library.mjs, the board spec for round-3-amendment.html
  - Reading layout spacing for a titled block (decision 42)
  - Library hover and pressed on the bar's Search, Import and Export (decision 15, brought forward)
affects: [15-07, 15-08, 15-09, 15-10]

actuals:
  tokens: 7700
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A /components Still takes a board prop so one page can hold stills from more than one sketch board"
    - "A specimen the board draws inside a plain block stands in a plain div, so an inline-flex control keeps its display inside the flex stage"

key-files:
  created:
    - app/src/ui/library/BarButton.jsx
    - app/src/ui/library/BarButton.css
    - app/src/ui/library/BarButton.test.jsx
    - app/src/ui/library/reading-layout-rules.test.js
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-board-library.mjs
  modified:
    - app/src/ui/ComponentsActions.jsx
    - app/src/ui/tabindex-scan.test.js
    - app/src/ui/library/button-box-hold.test.js
    - app/src/ui/library/ReadingLayout.css
    - app/src/styles/shell.css
    - app/src/styles/shell.test.js
    - .planning/phases/13-the-component-library/13-board-check.mjs

key-decisions:
  - "BarButton.css is the board's BARBTN_CSS ported rule for rule, [data-state] rules included, because /components forces each still's state through data-state"
  - "The board check leaves sc-ring out of both sides' class lists, so a board written as the built component writes it (round-3-amendment) can be compared"
  - "shell.test.js's media ratchets move on purpose: the allowed set gains (hover: hover), the count goes to six, and a new test pins that block to the one hover rule"

patterns-established:
  - "Pressed, held and busy in one rule on the repeated class (0,3,0) so they outrank the hover rule whatever the file order"

requirements-completed: [OFFL-02, OFFL-03]

coverage:
  - id: D1
    description: "Bar button in the library (decision 41): markup, literal tabIndex, busy drops onClick, no className/style/disabled, unknown icon throws"
    requirement: OFFL-02
    verification:
      - kind: unit
        ref: "app/src/ui/library/BarButton.test.jsx"
        status: pass
      - kind: unit
        ref: "app/src/ui/tabindex-scan.test.js"
        status: pass
    human_judgment: false
  - id: D2
    description: "/components shows the Bar button at rest, hover, pressed, focus and busy plus two live buttons, held to round-3-amendment.html in Playwright WebKit at 1366"
    requirement: OFFL-02
    verification:
      - kind: automated_ui
        ref: "13-board-check.mjs 13-board-actions.mjs 15-board-library.mjs --selftest --complete: BOARD PASS 66 cells, 14 live"
        status: pass
    human_judgment: false
  - id: D3
    description: "The Bar button keeps its rest box when app.css's button:hover lingers after a tap, and pressed/busy outrank hover"
    requirement: OFFL-02
    verification:
      - kind: unit
        ref: "app/src/ui/library/button-box-hold.test.js#the Bar button keeps its rest box"
        status: pass
    human_judgment: true
    rationale: "Node cannot evaluate :hover; a tapped Bar button on the real iPad is checked in plan 15-10"
  - id: D4
    description: "Reading layout spaces a titled block as decision 42 says"
    requirement: OFFL-03
    verification:
      - kind: unit
        ref: "app/src/ui/library/reading-layout-rules.test.js"
        status: pass
    human_judgment: true
    rationale: "The measured result on the page is held by plan 15-08's policy-page conformance"
  - id: D5
    description: "Search, Import and Export take the library's hover (fine pointer only) and pressed surfaces; nothing changes at rest"
    requirement: OFFL-03
    verification:
      - kind: unit
        ref: "app/src/styles/shell.test.js"
        status: pass
    human_judgment: true
    rationale: "The live measure on the built bar is plan 15-07's conformance"

duration: 8min
completed: 2026-12-06
status: complete
plan_head_before: d870b3f83ecdc325ab3b8750a6fc2eb6b1b0d7c4
plan_head_after: 8ad1a7d80657d09f81f30133323f7742f23f63e9
commits: 3
---

# Phase 15 Plan 03: The library amendment Summary

**Bar button library piece (sketch 018 decision 41) held to the approved board by the board check, decision 42's titled-block spacing in the Reading layout, and the library hover and pressed on the bar's Search, Import and Export.**

This plan alone would be safe to deploy (a library piece, a /components section and two bar rules), but wave 1 is NOT safe to deploy to sprinkl.es because of plan 15-01.

Board check, last line: `BOARD PASS 66 cells, 14 live` (actions board and the round-3 amendment, `--selftest --complete`, zero FAIL lines, WebKit at 1366 with a coarse pointer, final tree).

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-06T17:26:00Z
- **Completed:** 2026-12-06T17:34:30Z
- **Tasks:** 3
- **Files modified:** 12 (5 created, 7 changed)

## Accomplishments
- `BarButton({ icon, busy, onClick, children, ref })`: `button.sc-ring.sc-barbtn`, `type="button"`, literal `tabIndex={0}` after the spread, the update icon before the words, busy sets `aria-busy` and `data-busy` and drops `onClick`, `className`, `style` and `disabled` never applied, an unknown icon throws.
- `/components` has a round-3 amendment board with the five stills (tagged "Rest", "Hover · fine pointer only", "Pressed", "Focus", "Busy", states forced through `data-state`) and live ids `barbtn` and `barbtn-busy`. The board check holds them, and the live rest, hover, pressed and focus, to `round-3-amendment.html`.
- `ReadingLayout.css` carries decision 42 (a titled block 20 below a paragraph, Steps list or block; 12 for what follows it), no new token.
- `shell.css` gives `.shell__tools > .shell__place` the subtle surface on hover (fine pointer only) and the pressed surface on press; `shell.test.js` ratchets now name the hover block and count six.
- Full suite: 157 files, 5410 tests, all passing (baseline 155 and 5381).

## Task Commits

1. **Task 1: Bar button from the library, on /components, held to the approved board** - `cf518d3f` (feat)
2. **Task 2: behaviour pinned, box held under a lingering hover, decision 42 in the Reading layout** - `7f9ac8f8` (feat)
3. **Task 3: Search, Import and Export take the library's hover and pressed** - `8ad1a7d8` (feat)

**Plan metadata:** the docs commit that carries this file.

## Files Created/Modified
- `app/src/ui/library/BarButton.jsx`, `BarButton.css` - the Bar button and its rules, every value a token
- `app/src/ui/library/BarButton.test.jsx` - markup, Tab stop, icon, busy, refusals, ref
- `app/src/ui/library/button-box-hold.test.js` - the Bar button's hold and its pressed rule's three selectors at (0,3,0)
- `app/src/ui/library/ReadingLayout.css`, `reading-layout-rules.test.js` - decision 42 and its pin
- `app/src/ui/ComponentsActions.jsx` - `Still` takes a `board` prop; the amendment board section
- `app/src/ui/tabindex-scan.test.js` - `ui/library/BarButton.jsx` in `SHARED_CONTROL_FILES`
- `app/src/styles/shell.css`, `shell.test.js` - the bar tools' hover and pressed, and the moved ratchets
- `.planning/phases/15-sprinkles-opens-with-no-connection/15-board-library.mjs` - the board spec
- `.planning/phases/13-the-component-library/13-board-check.mjs` - ring-class tolerance (see deviations)

## Decisions Made
- Ported BARBTN_CSS with its `[data-state]` rules, as the plan's review ledger required; the stills depend on them.
- The two cells the app does not draw (the 40px icon, the bar's right end) and sections 42 and 43 are notTargets in the spec, each with its holder named.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The board check compared sc-ring on the board side**
- **Found during:** Task 1 (first board check run: 22 FAIL lines, class lists "sc-barbtn sc-ring" against "sc-barbtn")
- **Issue:** The engine dropped `sc-ring` from the page side only, because the older boards' markup has no ring class. The round-3 amendment's markup is written as the built component writes it, so the board carries `sc-ring`.
- **Fix:** One line in `13-board-check.mjs`: `sc-ring` is left out of both sides' class lists (with a comment). The older boards carry no `sc-ring`, so their results are unchanged (the actions board still passes with its selftests).
- **Files modified:** `.planning/phases/13-the-component-library/13-board-check.mjs` (not in the plan's file list)
- **Verification:** BOARD PASS 66 cells, 14 live, 0 FAIL
- **Committed in:** cf518d3f

**2. [Rule 1 - Bug] The specimen's display did not match the board's**
- **Found during:** Task 1 (same run: display board=inline-flex app=flex)
- **Issue:** `.cp-stage` is a flex container and blockifies a direct child; the board stands each button in a plain `div.asb` inside its flex stage, so the button keeps `inline-flex`.
- **Fix:** each Bar button stands in a plain `div` in `ComponentsActions.jsx`, as the board does.
- **Files modified:** `app/src/ui/ComponentsActions.jsx`
- **Verification:** board check passes
- **Committed in:** cf518d3f

**3. [Rule 3 - Blocking] A second media-condition ratchet in shell.test.js**
- **Found during:** Task 3 (the full style suite after adding the hover block)
- **Issue:** "no media rule reads --app-frame-max and the cap adds no breakpoint" carries its own copy of the allowed conditions, which the plan did not name.
- **Fix:** added `HOVER_MEDIA` to that list; the test still fails on any other new condition.
- **Files modified:** `app/src/styles/shell.test.js`
- **Committed in:** 8ad1a7d8

---

**Total deviations:** 3 auto-fixed (1 bug, 2 blocking)
**Impact on plan:** None on scope. The engine change is one line and leaves the older boards' results as they were.

## Issues Encountered
None beyond the deviations. The Task 2 tests for BarButton passed on first run because Task 1 already built the component; the RED step showed only for the Reading layout rules (two assertion failures before the CSS).

## Known Stubs
None.

## Threat Flags
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Plan 15-07 can use `BarButton icon="update"`; plan 15-08 and 15-09 get decision 42's spacing in `.sc-read`.
- Not verified here: the Tab-walk of the bar on the iPad (plan 15-10), the live measure of the bar's hover and pressed on the built bar (plan 15-07), decision 43's arrival behaviour (plan 15-08). Playwright WebKit is not the iPad.
- Main safety: this plan alone is safe to deploy; wave 1 as a whole is NOT safe to deploy to sprinkl.es because of plan 15-01.

## Self-Check: PASSED

Created files exist; commits `cf518d3f`, `7f9ac8f8` and `8ad1a7d8` are on the branch; the full suite and the board check pass on the final tree.
