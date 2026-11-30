---
phase: 13-the-component-library
plan: 04
subsystem: ui
tags: [react, vite, css, playwright-webkit, sketch-018, comp-01, comp-03, heading, scan]
status: complete

requires:
  - phase: 13-the-component-library
    provides: 13-03's library Button, base.css, the /components route and the board engine; 13-11's live states, --complete and --evidence
provides:
  - tabindex-scan.test.js tells new files from existing ones by a frozen list of the 50 destinations at d640fb72 and holds new files to the library (D-09 to D-12)
  - library-source.test.js holds every library stylesheet and file to the port rules (D-18) and the page frame to the three approved specimen widths (A6)
  - the library Heading (page, lead, section, block), Section and Body, drawn on /components and held to page-pieces.html
  - /components opens with its Page title focused; every heading on it carries tabindex -1
  - tokens --app-radius-word and --app-pad-word; the page-pieces board spec 13-board-pieces.mjs
affects: [13-05, 13-06, 13-07, 13-08, 13-09, 13-10]

requirements-completed: [COMP-01, COMP-03]

actuals:
  tokens: 14884
  tasks: 2
  commits: 3
plan_head_before: c2c5896e24a8a4b6480699840d1bc3a8c72e6ed8
plan_head_after: 21dd62b0d686a4c12ae1d42be39ec59f3c3ab665

tech-stack:
  added: []
  patterns:
    - "A new .jsx file is one not on FROZEN_EXISTING_JSX and not under ui/library/; the frozen list is checked for count, order, duplicates and stale entries with no git read, and its provenance against d640fb72 runs outside the app suite"
    - "A new stylesheet selects only by its own classes: every compound holds a class and none starts with an element type or *"
    - "Each library CSS rule is a function over readAllRules output, run on the real files and on a planted fixture it must report"
    - "Heading ring on :focus (A1), focus room as longhand inline properties only; the Heading takes no sc-ring class"

key-files:
  created:
    - app/src/ui/library/library-source.test.js
    - app/src/ui/library/Heading.jsx
    - app/src/ui/library/Heading.css
    - app/src/ui/library/Body.jsx
    - app/src/ui/library/Body.css
    - app/src/ui/library/Heading.test.jsx
    - app/src/ui/ComponentsPieces.jsx
    - .planning/phases/13-the-component-library/13-board-pieces.mjs
  modified:
    - app/src/ui/tabindex-scan.test.js
    - app/src/ui/ComponentsPage.jsx
    - app/src/ui/ComponentsPage.css
    - app/src/ui/ComponentsPage.test.jsx
    - app/src/ui/ComponentsActions.jsx
    - app/src/styles/tokens.css

key-decisions:
  - "A1: the heading ring is drawn on :focus, not :focus-visible (a heading is never a Tab stop; WebKit draws no :focus-visible after script focus that follows a tap); the cost is that a click on a heading's text also shows the ring"
  - "A2: one Heading with a kind prop (page h1.sc-h1, lead h2.sc-lead, section h2.sc-h2, block h3.sc-h3); the prop is kind so role keeps its ARIA meaning; no look prop"
  - "A7: Body (p.sc-body, plain or quiet) and Section (div.sc-section over a section heading) are library pieces the boards draw inside the built pieces; Actions (div.sc-acts) follows in 13-08"
  - "A6, approved by Mark on 2026-11-30: three page-only specimen widths (--cp-specimen-w-300, -250, -420) declared once each in ComponentsPage.css, allowed by exact name in library-source.test.js; this plan adds -420"
  - "stylesheetPrefixViolations matches /\\.sc-/ with no lookbehind (the plan's lookbehind would have missed a compound such as .x.sc-btn)"

coverage:
  - id: D1
    description: "A new page's raw control, raw heading, react-router Link, old shared control import, sc- selector in a stylesheet, or element selector in a new page stylesheet fails the suite, shown on planted files; the frozen list matches d640fb72 without the suite reading git"
    requirement: COMP-03
    verification:
      - kind: unit
        ref: "app/src/ui/tabindex-scan.test.js (78 tests)"
        status: pass
      - kind: command
        ref: "plan verify: planted ui/PlantedRawControl.jsx, styles/planted-prefix.css and ui/planted-page.css each named in the failing run; PASS frozen 50 entries match d640fb72; PLANT PASS; GIT_DIR=/nonexistent run passes"
        status: pass
    human_judgment: false
  - id: D2
    description: "The library's CSS and JSX, and ComponentsPage.css, are held to the port rules by tests that can fail, each rule shown on a planted fixture"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/ui/library/library-source.test.js (43 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Heading (four roles), Section and Body are library pieces; /components opens with its Page title focused and every heading carries tabindex -1"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/ui/library/Heading.test.jsx and app/src/ui/ComponentsPage.test.jsx"
        status: pass
      - kind: other
        ref: "Playwright WebKit probe on a scratch build: document.activeElement is the h1 Components with a 2px solid ring; the mover button moves focus to the live heading (margin-left -4px, padding-left 4px, ring 2px/2px); Tab from the title reaches a button, not a heading"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit is not the iPad; arrival focus on a tapped route and the ring after a tap are device checks"
  - id: D4
    description: "The Heading section of page-pieces.html is drawn cell for cell on /components and held to the board within 1 px"
    requirement: COMP-02
    verification:
      - kind: other
        ref: "PROBE_DIST=<scratch build> node 13-board-check.mjs 13-board-actions.mjs 13-board-pieces.mjs --selftest: 8 PASS page-pieces Heading lines, PASS live heading-section rest, 8 PASS selftest page-pieces, 15 PASS selftest actions-and-places, BOARD PASS 23 cells, 5 live"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit measurement, device-unverified"

duration: 6 min
completed: 2026-11-30
---

# Phase 13 Plan 04: The guards, then the headings Summary

The scan COMP-03 asks for (frozen list of 50 existing destinations, new-file rules, sc- and element-selector stylesheet rules) and the library's source rules are in the suite and shown failing on planted files; the Heading in four roles, the Section and the body text are library pieces held to page-pieces.html, and /components opens with its Page title focused.

**No existing destination changed, so this wave's dist build is safe to deploy.** The only edits to files an existing page loads are `tokens.css` (three lines appended inside `:root`, none changed) and, for the `/components` route that already existed, its own files. `13-unchanged-check.mjs` ends `UNCHANGED PASS 21 allowed, 15 untouched`. Every build here went to a scratch `--outDir` under `$TMPDIR`; app/dist was not written. All measured results are Playwright WebKit or jsdom and device-unverified.

## What was built

**Task 1, commit c9456121 (test).** `tabindex-scan.test.js` gains `PHASE_START`, `FROZEN_EXISTING_JSX` (50 labels, sorted by JavaScript's default order), `EXISTING_STYLESHEETS` (the seven), `LIBRARY_PREFIX`, `isNewFile`, and four helpers: `newFileViolations` (raw `a`, `button`, `input`, `select`, `textarea`, `h1` to `h6`; react-router `Link` and `NavLink` as tags and as imports, aliased or not; imports that resolve to ui/Button.jsx, Checkbox.jsx, Radio.jsx, Select.jsx or Segmented.jsx), `stylesheetPrefixViolations` (a selector prelude naming an sc- class outside the library), `pageStylesheetViolations` (a compound that starts with an element type or `*`, or holds no class, in a stylesheet that is neither in the library nor one of the seven) and `frozenListProblems` (count, order, duplicate, stale; no git read). The real-tree describe asserts `ui/ComponentsPage.jsx` and `ui/ComponentsActions.jsx` are among the new files scanned and `ui/ComponentsPage.css` among the new stylesheets. `library-source.test.js` is new: eight CSS rule functions over `readAllRules` output (literals and font-family and `!important`; every selector part names an sc- class; hover only under `(hover: hover)`; the radius set; the focus ring's tokens; no `:where(`; `data-look` only on an sc- compound), the JSX rules (no raw-HTML prop; no store, domain, data or catalog import; no `disabled` attribute on a library element; each library `.jsx` imports its own stylesheet) and the page-frame rule with the three approved specimen widths by exact name. Each rule has a planted fixture it reports.

**Task 2, commits 5e375bea (RED) and 21dd62b0 (GREEN).** `Heading.test.jsx` and `ComponentsPage.test.jsx` first, failing (Heading.jsx did not exist; the page had no title). Then `Heading.jsx` (kind, ref, passthrough, tabIndex -1 last, an unknown kind throws; className and style dropped) with `Section`, `Body.jsx`, their stylesheets ported from the board's rules, `--app-radius-word` and `--app-pad-word` in tokens.css, the page title focused once on mount, frame headings on both boards, `ComponentsPieces.jsx` drawing the Heading section's eight cells and one live heading with its mover button, the page classes (`cp-board`, `cp-sub`, `cp-w420`, `cp-gap`) and `--cp-specimen-w-420`, and `13-board-pieces.mjs`.

## Verification

- `npx vitest run`: 142 files, 4859 tests, all passing (baseline 139 and 4730).
- Task 1 verify: the planted run fails and names `ui/PlantedRawControl.jsx:2`, `styles/planted-prefix.css:1` and `ui/planted-page.css:1`; the clean run passes; `PASS frozen 50 entries match d640fb72`; `PLANT PASS`; `git status --porcelain` on the three planted paths prints nothing; `GIT_DIR=/nonexistent` runs the scan green.
- Task 2 verify: scratch build, board check with `--selftest`: eight `PASS page-pieces "Heading"` lines, `PASS live heading-section rest`, eight `PASS selftest page-pieces`, fifteen `PASS selftest actions-and-places`, `BOARD PASS 23 cells, 5 live`, no FAIL. `UNCHANGED PASS 21 allowed, 15 untouched`.
- Playwright WebKit probe of the real route in the shell (preview of the scratch build on 127.0.0.1:4199, stopped afterwards): arrival focus is the h1 "Components" with a 2px solid ring; pressing the mover moves focus to the live H2 with the 4px focus room and 2px ring; Tab from the title lands on a button.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The prefix regex in the plan would miss a compound class**
- **Found during:** Task 1
- **Issue:** `(?<![\w-])\.sc-` does not match `.x.sc-btn` (the dot of `.sc-` follows a word character), so a page stylesheet could style a library control through a compound selector.
- **Fix:** `stylesheetPrefixViolations` reads `/\.sc-/` over the selector prelude. A declaration still cannot be mistaken for a selector because only preludes are read; a fixture covers `.x.sc-btn` and `var(--app-notebook-desc-leading)`.
- **Files modified:** app/src/ui/tabindex-scan.test.js
- **Commit:** c9456121

**2. [Rule 1 - Bug] The test said one h1; the board's own Page title stills are h1 too**
- **Found during:** Task 2 (first full run)
- **Issue:** the arrival test asserted exactly one `h1` on the page, but the Heading section's stills draw h1.sc-h1 twice more (cells 0 and 6) inside inert stages.
- **Fix:** the test now asserts exactly one h1 outside an inert ancestor, the Page title, which holds focus. The inert stills are out of the page's structure.
- **Files modified:** app/src/ui/ComponentsPage.test.jsx
- **Commit:** 21dd62b0

**3. [Rule 3 - Blocking issue] Task 1's RED step could not be red**
- **Found during:** Task 1
- **Issue:** the scan's rules are helpers inside the test file itself, so a test that fails "before the rule exists" has nothing to import.
- **Fix:** the rules and their tests were written together and each rule was shown failing on a planted real-tree file (the verify's three planted files) and on in-memory fixtures; committed as one `test(13-04)` commit.
- **Commit:** c9456121

**Total deviations:** 3 auto-fixed (2 bugs, 1 blocking). **Impact:** none on scope; the first closed a hole in the guard.

## Notes for the orchestrator and Mark

- **A1, A2 and A7 to show Mark:** A1 (the heading ring on `:focus`, not `:focus-visible`; a click on a heading's text also shows it), A2 (one Heading with a `kind` prop, no `look` prop) and A7 (Body and Section as small library pieces; Actions comes in 13-08).
- **A6 is the exception Mark approved on 2026-11-30:** three page-only specimen widths, declared once each in ComponentsPage.css, never in the library or tokens.css, allowed by exact name. This plan adds `--cp-specimen-w-420`; 13-05 adds the other two.
- The engine prints one `NOTE skip` line per element the 28px skip covers, so the Heading cell 7 prints three (Section, its h2 and its Body), not the one the plan's acceptance names. All three are the same documented difference, the board's inline `margin-top:28px` on a Section.
- Task 1's frozen-list provenance step (`PASS frozen 50 entries match d640fb72`) is in this plan's verify; 13-10's 13-check.sh must run it too.
- `13-board-check.mjs --complete` still fails by design on the sections 13-05, 13-06 and 13-09 draw, and now also on the page-pieces sections after Heading (not yet in the spec).
- 13-05 onward: the board's `.cp-sub` class now exists, and `.cp-w420` and `.cp-gap` are reusable. The Tab-walk ceiling is 400 presses; this plan added one live Tab stop (the mover) before nothing existing, so the Button entries still pass.

## Known Stubs

None.

## Threat Flags

None. T-13-09 and T-13-27 are mitigated by the scan and the provenance step; T-13-11 by library-source.test.js (no raw-HTML prop, no store, domain, data or catalog import in the library or the Components files, which also closes T-13-07 for /components).

## Self-Check: PASSED

- FOUND: app/src/ui/library/Heading.jsx, Heading.css, Body.jsx, Body.css, Heading.test.jsx, library-source.test.js; app/src/ui/ComponentsPieces.jsx; 13-board-pieces.mjs
- FOUND commits: c9456121, 5e375bea, 21dd62b0 (ancestors of HEAD)
- `git status --porcelain` on the three planted paths prints nothing; `git diff d640fb72 -- app/src/ui/Shell.jsx app/src/ui/Button.jsx app/src/main.jsx` prints nothing
