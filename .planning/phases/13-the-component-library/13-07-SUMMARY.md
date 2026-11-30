---
phase: 13-the-component-library
plan: 07
subsystem: ui
tags: [react, vite, css, playwright-webkit, sketch-018, comp-01, comp-02, state-block, result-line]
status: complete

requires:
  - phase: 13-the-component-library
    provides: 13-03's /components route, base.css ring and the board engine; 13-04's Heading, Body and the pieces spec; 13-06's StatusMark (lead size); 13-11's live states
provides:
  - ResultLine, the Result line, plain (p.sc-result) or advice (a block Heading over body text), left out of the markup with no words
  - StateBlock, the State block: a lead-size Status mark, the Lead, one line of detail, a Result line once the caller gives one, and at most one action (an array or a Fragment throws)
  - the token --app-col-page (640px), which makes all eleven of CONTRACT section 5's tokens declared
  - the State block (cells 0 to 7, one live block) and Result line (cells 0 to 5) sections drawn on /components and held to the board
affects: [13-08, 13-09, 13-10, 16, 17]

requirements-completed: [COMP-01, COMP-02]

actuals:
  tokens: 6200
  tasks: 1
  commits: 3
plan_head_before: 22e2ddc6f1ad377d83f0412b66701f00cf6dd0f9
plan_head_after: 9ca04e51cd36af7de2dfc24183745120d138137d

tech-stack:
  added: []
  patterns:
    - "A composite that offers one action takes it as an element prop and throws on an array or a Fragment, as the library throws on an unknown kind"
    - "A live composite is wrapped in a cp- div carrying data-live (the composite passes no rest props); the engine compares the wrapper's library descendants"
    - "The stills' focused Lead is drawn through leadState (data-state), a hook a page never sets"

key-files:
  created:
    - app/src/ui/library/ResultLine.jsx
    - app/src/ui/library/ResultLine.css
    - app/src/ui/library/StateBlock.jsx
    - app/src/ui/library/StateBlock.css
    - app/src/ui/library/StateBlock.test.jsx
  modified:
    - app/src/styles/tokens.css
    - app/src/ui/ComponentsPieces.jsx
    - app/src/ui/ComponentsPage.css
    - app/src/ui/ComponentsPage.test.jsx
    - .planning/phases/13-the-component-library/13-board-pieces.mjs

key-decisions:
  - "StateBlock throws when its action is an array or a Fragment: at most one action is held by the API, not left as a caller convention (review round 1, Codex)"
  - "The live State block starts as cell 0 (Up to date, outline Send now) and a press answers with cell 5's words, mark and Result line and moves focus to the Lead through leadRef in an effect; jsdom proves it on the mounted page in this wave"
  - "The board's purple lb-say notes are not drawn on /components (the board says they are not in the app); the Heading section already follows this"
  - "The board's inline-flex row of the Result line's cell 4 is the page-only class .cp-beside, kept out of the library"

coverage:
  - id: D1
    description: "ResultLine is left out of the markup with no words; plain is p.sc-result; advice is div.sc-advice holding a block Heading and a Body"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/ui/library/StateBlock.test.jsx (ResultLine: null, undefined, empty and false render nothing; plain; advice; text not markup; className and style dropped)"
        status: pass
    human_judgment: false
  - id: D2
    description: "StateBlock draws mark, Lead, detail, a Result line only when given, and at most one action; no action means no button; an array or Fragment action and an unknown mark throw; the Lead takes leadRef and focus"
    requirement: COMP-01
    verification:
      - kind: unit
        ref: "app/src/ui/library/StateBlock.test.jsx (11 StateBlock tests, the import check reading the source as text), library-source.test.js, tabindex-scan.test.js"
        status: pass
    human_judgment: false
  - id: D3
    description: "The State block (cells 0 to 7) and Result line (cells 0 to 5) sections match the board within 1 px, and the live State block at rest matches cell 0"
    requirement: COMP-02
    verification:
      - kind: other
        ref: "board check over the actions, pieces and sheet specs with --selftest ends BOARD PASS 88 cells, 15 live, no FAIL: 8 PASS page-pieces \"State block\", 6 PASS page-pieces \"Result line\", PASS live state-live rest, 8 PASS selftest svg State block lines"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit measurement, device-unverified; a tap or Tab on an iPad is a device check, and where Phases 16 and 17 place the block is theirs to decide"
  - id: D4
    description: "On the mounted /components page the live State block's Send now shows the Result line and moves focus to its Lead, Offline"
    requirement: COMP-02
    verification:
      - kind: unit
        ref: "app/src/ui/ComponentsPage.test.jsx (the live State block shows its Result line and moves focus to its Lead when Send now is pressed)"
        status: pass
    human_judgment: false
  - id: D5
    description: "tokens.css gains --app-col-page 640px; all eleven of CONTRACT section 5's tokens are declared"
    requirement: COMP-01
    verification:
      - kind: other
        ref: "node check over tokens.css prints ELEVEN DECLARED"
        status: pass
    human_judgment: false

duration: 10 min
completed: 2026-11-30
---

# Phase 13 Plan 07: The Result line and the State block Summary

The Result line (plain or advice) and the State block (a lead-size Status mark, the Lead, one line of detail, an optional Result line and at most one action, throwing on a second), drawn on /components from the State block and Result line sections of the pieces board and held to it in Playwright WebKit, with a live block whose Send now answers and moves focus to its Lead, and the last of CONTRACT section 5's eleven tokens declared.

**No existing destination changed, so this wave's dist build is safe to deploy.** The only edits to files an existing page loads are `tokens.css` (one declaration and its comment appended inside `:root`, none changed) and the `/components` route's own files; the Shell and every other screen are untouched. `13-unchanged-check.mjs` ends `UNCHANGED PASS 35 allowed, 15 untouched`. Every build went to a scratch `--outDir` under `$TMPDIR` (`app/dist` was not written). All measured results are Playwright WebKit or jsdom and device-unverified. No export is needed.

## What was built

**RED, commit 282606d0.** `StateBlock.test.jsx` and the two new `ComponentsPage.test.jsx` cases first, failing on the missing files and sections: ResultLine's empty cases, plain and advice; StateBlock's order of children, no action and no result, the Result line after the detail, `leadRef` and `leadState`, focus on the Lead, an unknown mark, the array and Fragment actions throwing, words as text, className and style dropped, and an import check; on the page, the board cells of both sections and the Send now press.

**GREEN, commit 54f06cb4.** `ResultLine.jsx` and `StateBlock.jsx` with their CSS (the board's rules, `.sc` ancestor dropped, every value a token) and `--app-col-page: 640px` in tokens.css.

**Page and spec, commit 9ca04e51.** `ComponentsPieces.jsx` gains the State block section right after Heading (eight cells with the board's marks, words, Button variants, busy and the focused Lead through `leadState="focus"`, plus the live block in a `data-live="state-live"` wrapper) and the Result line section after it (six cells, cell 4 in `.cp-beside`); `13-board-pieces.mjs` gains both sections and the `state-live` rest entry and the one tag mapping; `ComponentsPage.css` gains `.cp-beside`.

## Verification

- `npx vitest run`: 145 files, 4972 tests, all passing (baseline 144 and 4928).
- Board check, scratch build, all three specs with `--selftest`: `BOARD PASS 88 cells, 15 live`, 0 FAIL lines; 8 `PASS page-pieces "State block`, 6 `PASS page-pieces "Result line`, `PASS live state-live rest`, 8 `PASS selftest svg ... State block`, every earlier section still passing.
- `13-unchanged-check.mjs`: `UNCHANGED PASS 35 allowed, 15 untouched`.
- Token check: `ELEVEN DECLARED`.

## Deviations from Plan

None - plan executed exactly as written. The RED commit preceded the GREEN commits as TDD requires, and the page and spec were committed separately from the library code, as in 13-06.

## Notes for the orchestrator and Mark

- **Dist build:** safe to deploy after this plan. No existing destination changed; the Result line and the State block exist only on /components. No export is needed.
- **The tokens.css comment** above the library block still says five tokens await their first reader; it was already stale before this plan and was left untouched (surgical). The new declaration carries its own comment saying all eleven are declared.
- **Open for Phases 16 and 17:** where the State block sits on its page and which words it carries; the components take both from their caller.
- `.planning/` pre-existing dirty files (`.impeccable/config.json`, `STATE-ARCHIVE.md`, `state.json`) and the `.review-diagnostics/` folders were not touched or staged.

## Known Stubs

None.

## Threat Flags

None. T-13-23 is mitigated: the words render as React text (StateBlock.test.jsx pins markup-shaped strings rendering as text; library-source.test.js fails a raw-HTML prop in these files). The State block says its state in the Lead's words first and the mark's shape second, nothing is red or carried by colour (D-16 holds: the sample words live in ComponentsPieces.jsx only).

## Self-Check: PASSED

- FOUND: app/src/ui/library/ResultLine.jsx, ResultLine.css, StateBlock.jsx, StateBlock.css, StateBlock.test.jsx
- FOUND commits: 282606d0, 54f06cb4, 9ca04e51 (ancestors of HEAD)
- No deletions in any of the three commits
