---
phase: 13-the-component-library
plan: 03
subsystem: ui
tags: [react, vite, css, playwright-webkit, sketch-018, comp-01, comp-02, tracer]
status: complete

requires:
  - phase: 13-the-component-library
    provides: 13-01's phase-start baseline and D-19 file check; 13-02's playwright-core devDependency
provides:
  - the library Button (Filled and Outline, busy) in app/src/ui/library/, owning its own look
  - the shared ring (base.css) and the first per-component stylesheet (Button.css)
  - the /components route, rendered inside the shell and reached by address only
  - Button · Filled and Button · Outline drawn in every board state as stills, plus four live buttons
  - six tokens in tokens.css (--app-blue-hover, --app-blue-pressed and four form-control tokens)
  - 13-board-check.mjs, the side-by-side board engine, with stills, live rest and two self-tests
affects: [13-04, 13-05, 13-06, 13-07, 13-08, 13-09, 13-10, 13-11]

actuals:
  tokens: 10942
  tasks: 2
  commits: 3
plan_head_before: 798c79aadd2ed531bf0eaf67b7a35177acc1cc97
plan_head_after: 641e7e59bf98edcfb0fbb1cf6f21bbfd3607cf6f

tech-stack:
  added: []
  patterns:
    - "A library component imports ./base.css then its own ./<Name>.css and owns its sc- classes; a caller passes words and a variant, never a class or a style"
    - "State rules carry two class-level parts so they outrank app.css's button:hover (0,1,1), and a pressed or busy rule repeats the component class so it outranks hover by specificity, not file order"
    - "A still reaches a board state through data-state and sits in an inert stage; hover is drawn only inside @media (hover: hover)"
    - "The board engine measures only after the app has mounted and fonts are ready, and a self-test mutates the page to show each comparison can fail"

key-files:
  created:
    - app/src/ui/library/Button.jsx
    - app/src/ui/library/Button.css
    - app/src/ui/library/base.css
    - app/src/ui/library/Button.test.jsx
    - app/src/ui/ComponentsPage.jsx
    - app/src/ui/ComponentsPage.css
    - app/src/ui/ComponentsActions.jsx
    - .planning/phases/13-the-component-library/13-board-check.mjs
    - .planning/phases/13-the-component-library/13-board-actions.mjs
  modified:
    - app/src/router.jsx
    - app/src/styles/tokens.css
    - app/src/styles/tokens.test.js
    - app/src/ui/tabindex-scan.test.js

key-decisions:
  - "The library Button drops the caller's onClick while busy, because the library has no disabled state to lean on (T-13-25)"
  - "className, style and disabled are taken out of the props and never applied (COMP-01, D-07, D-04)"
  - "The /components frame sets font-size: initial, because the boards' stage inherits the browser's 16px and the app body is 15px; the gap text between buttons takes its width from it"
  - "tokens.test.js leaves out every file whose name holds .test. so a fixture string can neither mask an unread token nor fail the resolve check"

requirements-completed: [COMP-01, COMP-02]

coverage:
  - id: D1
    description: "/components is a route in the production build inside the shell, reached by address only; Shell.jsx, ui/Button.jsx and main.jsx do not change"
    requirement: COMP-02
    verification:
      - kind: command
        ref: "git diff d640fb72 -- app/src/ui/Shell.jsx app/src/ui/Button.jsx app/src/main.jsx prints nothing; 13-unchanged-check.mjs ends UNCHANGED PASS 13 allowed, 15 untouched"
        status: pass
    human_judgment: false
  - id: D2
    description: "The library Button renders its own raw button with a literal tabIndex={0}, lets no className, style or disabled through, and runs no onClick while busy"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/ui/library/Button.test.jsx (9 tests, each assertion shown failing under a mutation)"
        status: pass
      - kind: unit
        ref: "app/src/ui/tabindex-scan.test.js (ui/library/Button.jsx in SHARED_CONTROL_FILES)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Button · Filled (7 cells) and Button · Outline (8 cells) match actions-and-places.html in Playwright WebKit at 1366, and the four live buttons match their rest cells"
    requirement: COMP-02
    verification:
      - kind: other
        ref: "PROBE_DIST=<scratch build> node .planning/phases/13-the-component-library/13-board-check.mjs .planning/phases/13-the-component-library/13-board-actions.mjs --selftest ends BOARD PASS 15 cells, 4 live"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit is not the iPad; live hover, pressed and focus are measured by plan 13-11, and the device Tab-walk is plan 13-10's"
  - id: D4
    description: "Six tokens declared with the contract's values; the white label clears 4.5:1 on both new blues; the guard tests read the library folder and ignore test files"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/styles/tokens.test.js"
        status: pass
    human_judgment: false

duration: 7 min
completed: 2026-11-30
---

# Phase 13 Plan 03: The tracer, the library Button and the board engine Summary

The library's Filled and Outline Button, with the shared focus ring and six tokens, drawn on a new /components route in every state sketch 018's board draws, and held to the board cell by cell by a WebKit side-by-side engine that has shown it can fail.

`/components` is new and reachable by its address only. No link to it was added anywhere, and Shell.jsx, ui/Button.jsx and main.jsx are byte-identical to the phase start, so no existing destination changed. **This wave's dist build is safe to deploy.** The only edits to files an existing page loads are `router.jsx` (one import, one route) and `tokens.css` (six lines appended inside `:root`, none changed); 13-01's unchanged check ends `UNCHANGED PASS 13 allowed, 15 untouched`. Every build in this plan went to a scratch `--outDir`; app/dist was not written. All measured results are Playwright WebKit and device-unverified.

## What was built

**Task 1 (tracer), commit a034ff9c.** The library Button renders a raw `<button>` with `type`, then the caller's other props, then its own variant classes, `aria-busy` and `data-busy` only when busy, and a literal `tabIndex={0}` last. `className`, `style` and `disabled` are taken out and never applied, and `onClick` is dropped while busy. The page is `ComponentsPage` over `ComponentsActions`, framed by `cp-` classes that name no `sc-` class. The route is added to the shell's children. `tabindex-scan.test.js` lists `ui/library/Button.jsx` beside the four shared controls; `tokens.test.js` reads `ui/library/*.css` and `ui/Components*.css` as token readers and, with `jsSourceFiles` now leaving out names holding `.test.`, no longer counts a fixture string as a read. `13-board-check.mjs` was written to the contract: playwright-core resolution, `PROBE_DIST` resolved with `path.resolve` and refused when it is app/dist, the ready barrier (`.cp-page` present, no `.app-boot`, `document.fonts.ready`, two frames), a coarse still context and a hover live context, stills compared on tags, `sc-` classes, text, boxes and offsets within 1 px and 40 computed properties (lengths within 0.01 px), the svg child comparison, live rest, and self-tests (a) and (b).

**Task 2 (TDD), commits e3c29fd4 and 641e7e59.** `Button.test.jsx` (9 tests) pins the tab stop under `tabIndex={-1}`, the variant classes, the busy attributes and label, a busy click reaching no `onClick`, the three dropped props, and the pass-through of `data-state`, `data-live` and a ref. `base.css` holds the ring (`.sc-ring:focus-visible` and `[data-state="focus"]`) and the conventions every component file follows. `Button.css` ports the board's Filled and Outline rules: hover only inside `@media (hover: hover)` plus a `[data-state="hover"]` hook; pressed and busy as `.sc-btn.sc-btn:active`, `[data-state="pressed"]` and `[data-busy]`, outranking hover by specificity; every hover, pressed and busy rule restates `border-width` and `padding` against app.css's `button:hover`. The page draws all fifteen stills in the board's order, rows and words, then four live buttons (`btn-filled`, `btn-outline` and a busy one each).

## Verification

- `npx vitest run`: 139 files, 4730 tests, all passing (baseline 138 and 4720; plus the 9 Button tests and one contrast test).
- Board check (`--selftest`, scratch build): fifteen `PASS actions-and-places "Button · ..."` lines (7 Filled, 8 Outline), `PASS live` at rest for `btn-filled`, `btn-filled-busy`, `btn-outline` and `btn-outline-busy`, fifteen `PASS selftest actions-and-places` lines, `BOARD PASS 15 cells, 4 live`, no FAIL.
- A one-off WebKit probe of the live buttons (hover with a fine pointer, mouse held down, busy under the pointer) showed the box 107.94 by 44 in every state, Filled going to rgb(19, 110, 208) on hover and rgb(17, 99, 188) pressed, Outline taking a 2px border with 11 and 19 px padding on hover and the subtle surface pressed, and a busy button holding the pressed look under the pointer. Plan 13-11 proves these in the engine.
- Contrast: the white label on `--app-blue-hover` and `--app-blue-pressed` clears 4.5:1 (tokens.test.js).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The board's real-words row drifted by 1.2 px at the fourth button**
- **Found during:** Task 2 (first full board run)
- **Issue:** `Button · Filled #6 Real words` failed `button.sc-btn[3] offset-x board=351.47 app=350.25`. The text between the buttons (two no-break spaces) takes its width from the stage's inherited font size: the boards' body sets none, so a stage reads the browser's 16px, while the app body is 15px. Each gap was 0.4 px short, and three gaps carried the error past 1 px.
- **Fix:** `.cp-page` sets `font-size: initial` (a keyword, no literal), so the stage inherits the same size as the board's. The component, not the board or the comparison, was changed.
- **Files modified:** app/src/ui/ComponentsPage.css
- **Verification:** the board check, 15 cells and 4 live passing
- **Commit:** 641e7e59

**2. [Rule 3 - Blocking issue] The RED step of Task 2 could not be red**
- **Found during:** Task 2
- **Issue:** The plan makes Task 1 a tracer that builds the Button first, then asks Task 2's test to "fail until the component holds" the behaviours. Every behaviour was already in Button.jsx, so the new test passed on first run (tdd.md fail-fast rule 1).
- **Fix:** Investigated rather than proceeding blind: the feature exists because the tracer built it, and the test is not wrong. To prove each assertion can fail, four mutations of Button.jsx were run and each failed exactly the matching test: the busy guard removed, the caller's `className` applied, `tabIndex` placed before the spread, `disabled` left in the spread. Button.jsx was restored byte-identical and the test was committed as its own `test(13-03)` commit before the GREEN work.
- **Commit:** e3c29fd4

**Total deviations:** 2 auto-fixed (1 bug, 1 blocking). **Impact:** none on scope; the first closed a real 1.2 px mismatch against the board, the second is a property of the plan's own ordering (tracer first).

## Notes for later plans

- Self-test (b), removing every child of every library svg, printed nothing here because this plan draws no svg; the svg comparison code (viewBox, fill, stroke, stroke-width and each child's tag and `d`, `cx`, `cy`, `r`, `x1` to `y2`) is written but first runs against real marks in plan 13-06.
- `--complete` and `--evidence` print `FAIL <flag> not built yet`; live hover, pressed and focus print `NOTE live <id> <state>: not built yet`. Plan 13-11 adds them to the contract as written.
- The library has no `index.js` barrel; a page imports `./library/<Name>.jsx`. The remaining five contract tokens land with their first reader (13-04, 13-05, 13-06, 13-07).
- Running the engine with `PROBE_DIST` from a `$TMPDIR` that ends in a slash works because the path is resolved first; a standalone script that serves the build without `path.resolve` gets 404 for every request.

## Known Stubs

None.

## Threat Flags

None. The one new surface, the `/components` route in the production build, is the plan's own T-13-07: it shows the boards' sample words only and imports no store, repository, domain, data or catalog module.

## Self-Check: PASSED

- FOUND: app/src/ui/library/Button.jsx, Button.css, base.css, Button.test.jsx; app/src/ui/ComponentsPage.jsx, ComponentsPage.css, ComponentsActions.jsx; 13-board-check.mjs and 13-board-actions.mjs
- FOUND commits: a034ff9c, e3c29fd4, 641e7e59 (all ancestors of HEAD)
- `ls app/src/ui/library/index.js` fails (no barrel); `git diff d640fb72 -- app/src/ui/Shell.jsx app/src/ui/Button.jsx app/src/main.jsx` prints nothing
