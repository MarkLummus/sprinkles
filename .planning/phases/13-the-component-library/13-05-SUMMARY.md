---
phase: 13-the-component-library
plan: 05
subsystem: ui
tags: [react, vite, css, playwright-webkit, sketch-018, comp-01, comp-02, link, word]
status: complete

requires:
  - phase: 13-the-component-library
    provides: 13-03's library Button, base.css, the /components route and the board engine; 13-11's live states, --complete and --evidence; 13-04's guards, Heading, Body and the first specimen width
provides:
  - the Word, a Button variant drawn as the Standalone link, with its 44 by 44 hit area
  - TextLink (standalone, inline, back; App and Sheet looks; current) and TextLink.css, the one .sc-link drawing the Word shares
  - the token --focus-outline-offset-inline
  - the Word, Link and sheet-looks Link sections drawn on /components, live and still, held to the boards
  - 13-board-sheet.mjs, the sheet-looks spec, accounted for in full by --complete
affects: [13-06, 13-07, 13-08, 13-09, 13-10]

requirements-completed: [COMP-01, COMP-02]

actuals:
  tokens: 8105
  tasks: 2
  commits: 4
plan_head_before: 3d3f213a2e5209f46a3cbf7f37d3776741450d2a
plan_head_after: ace22d9cb1d9e55a8f6e1c4c6c446f1e4eab8a9d

tech-stack:
  added: []
  patterns:
    - "A shared class (.sc-link) carries state rules that set the underline thickness and nothing else; the one padding app.css's button:hover would change is restated on the Word's own selector"
    - "A state selector takes three class-level parts (pressed four), so it outranks every variant of its component by specificity, never by file order"
    - "Current is a span with aria-current and no tab stop, never an anchor; its Sheet-look colour is its own selector"
    - "A live pressed state is entered through hover() then the mouse button, so the pointer lands on a box the element covers"

key-files:
  created:
    - app/src/ui/library/TextLink.jsx
    - app/src/ui/library/TextLink.css
    - app/src/ui/library/TextLink.test.jsx
    - app/src/ui/ComponentsSheet.jsx
    - .planning/phases/13-the-component-library/13-board-sheet.mjs
  modified:
    - app/src/ui/library/Button.jsx
    - app/src/ui/library/Button.css
    - app/src/ui/library/Button.test.jsx
    - app/src/styles/tokens.css
    - app/src/styles/tokens.test.js
    - app/src/ui/ComponentsActions.jsx
    - app/src/ui/ComponentsPage.jsx
    - app/src/ui/ComponentsPage.css
    - app/src/ui/ComponentsPage.test.jsx
    - .planning/phases/13-the-component-library/13-board-actions.mjs
    - .planning/phases/13-the-component-library/13-board-check.mjs

key-decisions:
  - "A4: the library's link is named TextLink, not Link, so tabindex-scan's rule for react-router's <Link> stays as it is and 13-04's new-file rule can treat every <Link in a new page as react-router's used directly"
  - "A11: every live link on /components leads to /components itself, so a Tab walk never leaves the page; ComponentsPage.test.jsx pins it"
  - "A6, approved by Mark on 2026-11-30: --cp-specimen-w-300 and --cp-specimen-w-250 (the boards' inline max-width on the inline-link sentences) declared once each in ComponentsPage.css beside --cp-specimen-w-420, with their board cells named; the three allowed names are now all declared and no other exists"
  - "The Word's padding is restated on .sc-link.sc-link--word only; .sc-link hover and pressed set thickness and nothing else, so an Inline or Sheet-look link keeps zero padding at rest, hovered and pressed"
  - "A Current link draws cursor: default, a one-line departure from the board (which draws it on an anchor, so the pointer shows a hand): a span that is not a link should not offer one"

coverage:
  - id: D1
    description: "The Word is a Button variant drawn as the Standalone link with a 44 by 44 hit area behind it; its box stays the board's under a coarse pointer and through hover and pressed"
    requirement: COMP-02
    verification:
      - kind: other
        ref: "PROBE_DIST=<scratch build> node 13-board-check.mjs 13-board-actions.mjs --selftest: 7 PASS actions-and-places \"Button · Word\" lines (the Hit area cell's ::after box among them, under the coarse pointer), 4 PASS live word-clear; with min-height: auto and the padding restatement removed the same run fails height board=18.19 app=44 and the live hover width 43.64 against 47.64"
        status: pass
      - kind: unit
        ref: "app/src/ui/library/Button.test.jsx (11 tests)"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit is not the iPad; a tap landing on the hit area is a finger-on-device check"
  - id: D2
    description: "TextLink draws Standalone, Inline and Back in the App look and the Sheet look, Current as a span, every non-current link a react-router Link with a literal tabIndex={0}"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/ui/library/TextLink.test.jsx (10 tests), app/src/ui/tabindex-scan.test.js, app/src/ui/library/library-source.test.js"
        status: pass
    human_judgment: false
  - id: D3
    description: "The Link section (16 cells), the Word's settled cell and the sheet-looks Link section (5 cells) match the boards within 1 px, still and live; the sheet-looks board is fully accounted for"
    requirement: COMP-02
    verification:
      - kind: other
        ref: "board check over actions, pieces and sheet specs with --selftest ends BOARD PASS 51 cells, 11 live, no FAIL: 16 PASS Link lines, 5 PASS sheet-looks lines, 17 PASS live link- lines; --complete on the sheet spec prints PASS coverage sheet-looks 7 cells"
        status: pass
      - kind: other
        ref: "mutation: a padding added to the .sc-link hover rule made live link-inline hover and pressed fail on width (266.49 against 270.49) and on padding-left and padding-right (0px against 4px); restored"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit measurement, device-unverified"
  - id: D4
    description: "tokens.css gains --focus-outline-offset-inline 0px, named in tokens.test.js's shared list"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/styles/tokens.test.js"
        status: pass
    human_judgment: false

duration: 5 min
completed: 2026-11-30
---

# Phase 13 Plan 05: The Word and TextLink Summary

The library's one link drawing both ways it is used: the Word (a Button variant, a button drawn as the Standalone link with its 44 by 44 hit area behind it) and TextLink (a react-router link in Standalone, Inline and Back variants, an App and a Sheet look, and Current as a span), drawn on /components from the Word, Link and sheet-looks Link sections and held to the boards in Playwright WebKit, still and live.

**No existing destination changed, so this wave's dist build is safe to deploy.** The only edits to files an existing page loads are `tokens.css` (one declaration and its comment appended inside `:root`, none changed) and the `/components` route's own files, which already existed. `13-unchanged-check.mjs` ends `UNCHANGED PASS 25 allowed, 15 untouched`. Every build here went to a scratch `--outDir` under `$TMPDIR`; app/dist was not written. All measured results are Playwright WebKit or jsdom and device-unverified.

## What was built

**Task 1, commits d3fb747c (RED) and c64c61ab (GREEN).** Two Button tests first, failing (the word variant fell back to the Filled classes). Then `variant: 'word'` in Button.jsx (`sc-ring sc-link sc-link--word`, importing the shared `TextLink.css`), the shared `.sc-link` drawing in TextLink.css with hover and pressed setting the underline's thickness only, and in Button.css the Word's own rules: `position: relative`, `min-height: auto` (answering app.css's coarse-pointer 44px floor), the padding restated on hover and pressed against `button:hover`, and the `::after` hit area. The Word section is drawn on /components (cells 3 to 8, `.cp-words` row, live `word-clear`).

**Task 2, commits 3d616a69 (RED) and ace22d9c (GREEN).** `TextLink.test.jsx` first, failing (no TextLink.jsx). Then TextLink.jsx (react-router `Link` imported as `RouterLink`, `data-look`, a literal `tabIndex={0}` after the spread, Current as a span, the Back chevron, an unknown variant or look throws, `className` and `style` dropped), the link variants and Sheet look in TextLink.css, `--focus-outline-offset-inline` in tokens.css and tokens.test.js, the Word's settled cell 9, the Link section (cells 0 to 10 and 12 to 16, four live entries), `ComponentsSheet.jsx` (sheet-looks cells 2 to 6 on Sheet ground and a live `link-sheet`), the two remaining A6 widths, and `13-board-sheet.mjs`, which names the board's other four sections as not targets.

## Verification

- `npx vitest run`: 143 files, 4883 tests, all passing (baseline 142 and 4859).
- Board check, scratch build, all three specs with `--selftest`: 7 `PASS actions-and-places "Button · Word` lines, 16 `PASS actions-and-places "Link"` lines, 5 `PASS sheet-looks "Link · Sheet look"` lines, 17 `PASS live link-` lines (standalone, inline, back and sheet in all four states, `link-inline-wrapped` at focus), `PASS live word-clear` in four states, the self-test (c) lines for every new live state, ends `BOARD PASS 51 cells, 11 live`, no FAIL.
- `--complete` on the sheet spec: `PASS coverage sheet-looks 7 cells`. `13-unchanged-check.mjs`: `UNCHANGED PASS 25 allowed, 15 untouched`.
- Two mutations, each restored byte-identical afterwards: (1) removing `min-height: auto` and the padding restatement from Button.css made the Word fail on height (18.19 against 44), the `::after` top and the live hover width; (2) adding a padding to the `.sc-link` hover rule made the live Inline link fail at hover and pressed on width and both paddings.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The Back link's hover underline lost to its own `text-decoration: none` by file order**
- **Found during:** Task 2 (first board run)
- **Issue:** `FAIL actions-and-places "Link" #14 Hover: a.sc-link.sc-link--back text-decoration-thickness board=1.5px app=auto` (and the live equivalent). The plan's hover selector `.sc-link:hover` (0,2,0) ties with `.sc-link.sc-link--back` (0,2,0); the variant stands later and its `text-decoration` shorthand resets the thickness, so the result rested on file order. The board reaches 1.5px because its state rules (0,3,0) outrank its variants (0,2,0).
- **Fix:** hover is `.sc-link.sc-link:hover` and `[data-state="hover"]` (three class-level parts) and pressed `.sc-link.sc-link.sc-link:active` and `[data-state="pressed"]` (four), so a state outranks every variant, and pressed outranks hover, by specificity.
- **Files modified:** app/src/ui/library/TextLink.css
- **Commit:** ace22d9c

**2. [Rule 1 - Bug] The engine's pressed state missed an inline link that wraps over two lines**
- **Found during:** Task 2 (first board run)
- **Issue:** `FAIL live link-inline pressed: ... text-decoration-thickness board=2px app=1px`. 13-11's pressed state put the mouse down at the centre of the element's bounding box; the Inline link at 300 wide breaks over two lines, and that centre sits on the sentence's own words, so the link was never pressed. The app was right and the engine wrong.
- **Fix:** `enterLiveState` presses through `target.hover()` (a point the element's own boxes cover, with Playwright's receives-events check) then `mouse.down()`. For an unwrapped element the point is the same centre as before, so no earlier result changed (every earlier live pressed line still passes).
- **Files modified:** .planning/phases/13-the-component-library/13-board-check.mjs
- **Commit:** ace22d9c

**3. [Rule 2 - Missing critical functionality] A Current link would show a hand**
- **Found during:** Task 2
- **Issue:** the board draws Current on an anchor, which carries `cursor: pointer`; the app draws it as a span that is not a link, so it would offer a click that does nothing.
- **Fix:** `cursor: default` on `.sc-link[aria-current="page"]`. The engine does not compare the cursor, so no cell changed.
- **Files modified:** app/src/ui/library/TextLink.css
- **Commit:** ace22d9c

**4. [Rule 3 - Blocking issue] The token's RED step could not be red**
- **Found during:** Task 2
- **Issue:** tokens.test.js accepts a name on its shared list that tokens.css does not yet declare, so adding `--focus-outline-offset-inline` to the list first fails nothing.
- **Fix:** the test edit and the declaration went in the one GREEN commit; the TextLink RED commit (3d616a69) is the real RED for the task.
- **Commit:** ace22d9c

**Total deviations:** 4 auto-fixed (2 bugs, 1 missing, 1 blocking). **Impact:** none on scope; the first closed a file-order dependency the port rules forbid, the second made the engine press what it says it presses.

## Notes for the orchestrator and Mark

- **A4 and A11 to show Mark:** A4 (the link is `TextLink`, reversible until the first v2.1 page imports it) and A11 (every live link on /components leads to /components itself).
- **A6 is the exception Mark approved on 2026-11-30:** all three page-only specimen widths (`--cp-specimen-w-420`, `-300`, `-250`) are now declared once each in ComponentsPage.css, never in the library or tokens.css, allowed by exact name in library-source.test.js, which allows no other.
- The sheet-looks board is complete and the first board `--complete` passes on; the actions-and-places `--complete` still fails by design on the sections 13-06 and 13-09 draw.
- Plan 13-10's `13-check.sh` should keep the pressed change in 13-board-check.mjs: a pressed state is entered through `hover()`.
- Inline links on the page sit in `.cp-w300` and `.cp-w250` wrappers using `max-width`, as the boards set it on the sentence; `.cp-w420` stays a fixed width.

## Known Stubs

None.

## Threat Flags

None. T-13-13 is mitigated: link words render as React text and library-source.test.js fails a raw-HTML prop in TextLink.jsx and the page files. T-13-12 is accepted as planned: every destination here is the constant `/components`.

## Self-Check: PASSED

- FOUND: app/src/ui/library/TextLink.jsx, TextLink.css, TextLink.test.jsx; app/src/ui/ComponentsSheet.jsx; .planning/phases/13-the-component-library/13-board-sheet.mjs
- FOUND commits: d3fb747c, c64c61ab, 3d616a69, ace22d9c (ancestors of HEAD)
- `git show --diff-filter=D --name-only` on both feature commits prints nothing; `git diff d640fb72 -- app/src/ui/Shell.jsx app/src/ui/Button.jsx app/src/main.jsx` prints nothing
