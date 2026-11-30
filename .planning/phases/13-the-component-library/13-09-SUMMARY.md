---
phase: 13-the-component-library
plan: 09
subsystem: ui
tags: [react, vite, css, playwright-webkit, sketch-018, comp-01, comp-02, state-panel, reading-layout, page-notice, announcer]
status: complete

requires:
  - phase: 13-the-component-library
    provides: 13-03's /components route, Button and the board engine; 13-04's Heading and Body; 13-05's TextLink (back variant); 13-08's Actions; 13-07's --app-col-page and .cp-w640
provides:
  - StatePanel, the standalone State panel (div.sc-panel): Page title, one line of body, an optional count in figures and an optional button row
  - ReadingLayout, the reading-page layout (div.sc-read): the caller's Back link, Page title, date line and the caller's sections
  - the State panel (cells 0 to 3, one live panel), Page notice as built (cells 0 to 2, live notice), Reading layout (cell 0, one live layout) and Announcer (live) sections drawn on /components and held to the board
  - the pieces spec completed: page-pieces.html is fully accounted for (--complete), and so are the other two boards
affects: [13-10, 14, 16, 18]

requirements-completed: [COMP-01, COMP-02]

actuals:
  tokens: 14000
  tasks: 1
  commits: 3
plan_head_before: c44087bb82c4fc0a792551a1996a7e2034c19b12
plan_head_after: 63303d8dcd51286dcb4f0ee31aa7e3ef1995923d

tech-stack:
  added: []
  patterns:
    - "A composite's descendant rule sets its heading's vertical margins as margin-block, so nothing ties with the focused heading's margin-inline (13-03 port rule 8)"
    - "A built control the board draws with its own classes (the Page notice's .page-status) is compared through the spec's elements selector, now applied to the board cell as well as the page cell"
    - "A full-bleed board stage is drawn by a cp-cell--bleed cell (width 100%, stretch) holding a cp-stage--bleed stage with negative inline margins of the page padding"

key-files:
  created:
    - app/src/ui/library/StatePanel.jsx
    - app/src/ui/library/StatePanel.css
    - app/src/ui/library/ReadingLayout.jsx
    - app/src/ui/library/ReadingLayout.css
  modified:
    - app/src/ui/library/pieces.test.jsx
    - app/src/ui/ComponentsPage.test.jsx
    - app/src/ui/ComponentsPieces.jsx
    - app/src/ui/ComponentsPage.jsx
    - app/src/ui/ComponentsPage.css
    - .planning/phases/13-the-component-library/13-board-pieces.mjs
    - .planning/phases/13-the-component-library/13-board-check.mjs

key-decisions:
  - "The State panel stands in the 640 page column and its width, and the width of the body, count and button row that fill it, is a declared engine skip quoting the board's style=\"width:600px\"; every height, offset and property stays compared (review round 1; a fourth page-only width is not taken, A6 allows three)"
  - "The Reading layout needs no width skip: the bleed cell spans the main area, so .sc-read measures 1366 and its date line 1270 and the check passes with no skip"
  - "PageNotice.jsx and useAnnouncer.js are used as they are (D-06); the Page notice stills are the built PageNotice in a cp-notice-still wrapper that makes it static (A10)"

coverage:
  - id: D1
    description: "StatePanel renders div.sc-panel with a page Heading (tabindex -1, given titleRef), a Body, p.sc-count only when a count is given and Actions only when actions are given; words render as text; className and style are dropped"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/ui/library/pieces.test.jsx (library StatePanel, 4 tests), library-source.test.js"
        status: pass
    human_judgment: false
  - id: D2
    description: "ReadingLayout renders div.sc-read with the back element first, a page Heading, p.sc-date, then its children; words render as text; className and style are dropped; the composites' heading margins are margin-block"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/ui/library/pieces.test.jsx (library ReadingLayout, 2 tests; margin-block, 3 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "On the mounted /components page the State panel, Page notice and Reading layout stills carry their board cells; the live notice speaks 'Batch saved.' through usePageNotice and clears after five seconds; the live announcer writes the polite form region and clears after five seconds"
    requirement: COMP-02
    verification:
      - kind: unit
        ref: "app/src/ui/ComponentsPage.test.jsx (6 new cases)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The State panel (cells 0 to 3), Page notice (cells 0 to 2) and Reading layout (cell 0) match the board within 1 px, both live blocks at rest match their board cells, and the three boards are fully accounted for"
    requirement: COMP-02
    verification:
      - kind: other
        ref: "board check over the actions, pieces and sheet specs with --selftest --complete ends BOARD PASS 103 cells, 19 live, no FAIL: 4 PASS page-pieces \"State panel\", 3 PASS page-pieces \"Page notice · as built\", PASS page-pieces \"Reading layout\" #0 with no width skip, PASS live panel-live rest, PASS live reading-live rest, PASS coverage for all three boards"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit measurement, device-unverified; the iPad's own rendering, the Tab walk of the live panel and reading layout in WebKit (plan 13-10) and the screen reader speaking the live notice and announcer are device checks"
---

# Phase 13 Plan 09: The State panel, the Reading layout, and the Page notice and Announcer as built Summary

The State panel (a Page title, one line of body, a count in figures only when given, a button row only when given) and the Reading layout (the caller's Back link, Page title, date line and sections at the 65-character measure), drawn on /components from the State panel, Page notice, Reading layout and Announcer sections of the pieces board and held to it in Playwright WebKit, with the built Page notice and the existing Announcer shown as they are and used through their own hooks, unchanged.

**PageNotice.jsx and useAnnouncer.js are unchanged and no existing destination changed, so this wave's dist build is safe to deploy.** `git diff d640fb72 -- app/src/ui/PageNotice.jsx app/src/ui/useAnnouncer.js` prints nothing. No file an existing page loads was edited: the new files are under `app/src/ui/library/`, and the edits are to the `/components` route's own files. `13-unchanged-check.mjs` ends `UNCHANGED PASS 46 allowed, 15 untouched`. Every build went to a scratch `--outDir` under `$TMPDIR` (`app/dist` was not written). All measured results are Playwright WebKit or jsdom and device-unverified. No export is needed.

## Flagged assumptions carried

- **A8:** the board's grey `.sc-bars` (standing for the policy's wording, which round 2 writes) are drawn by the page with `cp-bars` and one `cp-bar--<width>` class per width, not by the library. ReadingLayout takes its sections from its caller.
- **A10:** the Page notice stills are the built PageNotice inside a `cp-notice-still` wrapper, and ComponentsPage.css makes `.page-status-anchor` and `.page-status` static there with no margin, as the board's `.asb` does. It is the one place a page stylesheet names an existing control's class; it reaches only those stills, and the live notice is untouched.
- **A11:** every live link and button on /components stays on /components. The live panel's Try again does nothing, its policy link and the Back link lead to /components, and the live notice and announcer buttons only speak sample words.

## What was built

**RED, commit eab97fa0.** `pieces.test.jsx` gains StatePanel (parts and order, no count line and no button row when not given, titleRef, words as text, className and style dropped), ReadingLayout (back, title, date, then the caller's sections, titleRef, words as text), a `margin-block` source check on the composites' heading rules, and a source check per new file. `ComponentsPage.test.jsx` gains 6 cases (the board cells of the three sections, the State panel's words, the Reading layout's nine headings with no Section inside it, the live panel and layout outside any inert stage with a Tab-stop Back link, the live notice speaking and clearing after five seconds with fake timers, the live announcer's region likewise). RED semantic assessment: `pieces.test.jsx` failed on its imports because the two component files did not exist (a load failure, as 13-07 and 13-08 record RED); the 6 page cases failed on their own assertions (a missing board cell, a missing `[data-live]` element). No `tdd_mode` gate was active.

**GREEN, commit 72bec874.** `StatePanel.jsx` and `ReadingLayout.jsx` with their CSS (the board's rules, `.sc` ancestor dropped, every value a token); `.sc-panel .sc-h1`, `.sc-read .sc-h1` and `.sc-read .sc-h2` set their vertical margins as `margin-block` (13-03 port rule 8). ReadingLayout's header comment tells callers to pass section Headings and Body directly, never a `<Section>`.

**Page and spec, commit 63303d8d.** `ComponentsPage.jsx` takes `usePageNotice()` and renders `<PageNotice message={message} />` before the `.cp-page` root. `ComponentsPieces.jsx` gains the State panel section (four framed stages at the page column width, plus the live Stopped panel), the Page notice section (three stills of the built PageNotice, plus the live "Show the notice" button), the Reading layout section (one bleed-stage still and one live layout, each with the board's nine headings and grey bars) and the Announcer section (nothing drawn; a live "Say a change" button through `useAnnouncer` and a visually-hidden polite region). `ComponentsPage.css` gains `cp-stage--frame`, `cp-stage--bleed`, `cp-cell--bleed`, `cp-notice-still` and the `cp-bars` classes. `13-board-pieces.mjs` gains the four sections with the width skips, the live entries, `elements: '.page-status'` and the Fold row notTarget.

## Verification

- `npx vitest run`: 146 files, 5065 tests, all passing (13-08: 5026).
- Board check, scratch build, all three specs with `--selftest --complete`: `BOARD PASS 103 cells, 19 live`, 0 FAIL lines; 4 `PASS page-pieces "State panel"` (each with its three `NOTE skip` width lines quoting the board's `style="width:600px"`), 3 `PASS page-pieces "Page notice · as built"`, `PASS page-pieces "Reading layout" #0` with no width skip, `PASS live panel-live rest`, `PASS live reading-live rest`, `PASS coverage` for all three boards (actions-and-places 70, page-pieces 37, sheet-looks 7), and every earlier section still passing.
- `13-unchanged-check.mjs`: `UNCHANGED PASS 46 allowed, 15 untouched`.
- Acceptance greps: `grep -c "usePageNotice()" ComponentsPage.jsx` is 1; `margin-block` appears 2 times in StatePanel.css and 3 in ReadingLayout.css; the PageNotice.jsx / useAnnouncer.js diff against d640fb72 is empty.

## Deviations from Plan

**1. [Rule 1 - Bug] The board engine ignored a section's `elements` selector on the board side**
- **Found during:** Task 1, writing the Page notice spec
- **Issue:** 13-03's contract says `elements` replaces the library-element walk, but `boardCell` never passed it to the board measurement, so the board's `.page-status` (a built class, no `sc-`) counted as no element while the page counted one: the three Page notice cells could not pass.
- **Fix:** `boardCell` looks up its section's `elements` and passes it to the board measurement, so both sides use the same selector. No existing spec uses `elements`, so no earlier result changes (every earlier section still passes).
- **Files modified:** `.planning/phases/13-the-component-library/13-board-check.mjs`
- **Commit:** 63303d8d

**2. [Rule 3 - Blocking] The page test that pinned the page to one live h1 now names the two live Page titles**
- **Found during:** Task 1
- **Issue:** `ComponentsPage.test.jsx`'s arrival test asserted that the only h1 outside an inert stage is "Components". The live State panel and live Reading layout each carry their own Page title, as the plan requires.
- **Fix:** the test now asserts the first live h1 is the page title and the other two live h1s are inside `panel-live` and `reading-live`.
- **Files modified:** `app/src/ui/ComponentsPage.test.jsx`
- **Commit:** eab97fa0

**Total deviations:** 2 auto-fixed (1 bug in the engine, 1 blocking test assertion). **Impact:** none on the plan's result; both are in test and check tooling.

## Notes for the orchestrator and Mark

- **Dist build:** safe to deploy after this plan. No existing destination changed; the State panel, Reading layout, Page notice stills and Announcer sample exist only on /components. No export is needed.
- **Plan 13-10's Tab walk** should walk the live panel (Try again, the policy link), the live Reading layout (the Back link is its only Tab stop) and the live notice and announcer buttons in WebKit, and focus the live panel's and reading layout's titles to check the focus room: their computed inline margin and padding must be the focus room (CONTRACT section 4). jsdom here proves the markup, not a real Tab stop.
- The live notice's card is `position: fixed` at the window's foot (the built notice), so it is visible only in the viewport, not beside its button.
- `.planning/` pre-existing dirty files (`.impeccable/config.json`, `STATE-ARCHIVE.md`, `state.json`) and the `.review-diagnostics/` folders were not touched or staged.

## Known Stubs

None. The Reading layout's grey bars are a drawn specimen, not a data stub: the board draws them to stand for the policy's wording, which round 2 writes (A8).

## Threat Flags

None. T-13-24 is mitigated: the words render as React text (pieces.test.jsx pins markup-shaped strings rendering as text for both components; library-source.test.js fails a raw-HTML prop in these files). T-13-18 is mitigated: the notice stills sit in inert stages, which remove them from the accessibility tree; only the live notice and the announcer's region speak (ComponentsPage.test.jsx pins one non-inert `.page-status`).

## Self-Check: PASSED

- FOUND: app/src/ui/library/StatePanel.jsx, StatePanel.css, ReadingLayout.jsx, ReadingLayout.css
- FOUND commits: eab97fa0, 72bec874, 63303d8d (ancestors of HEAD)
- No deletions in any of the three commits
