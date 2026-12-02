---
phase: 14-the-hosted-address-behind-the-login
plan: 01
subsystem: ui-library
tags: [component-library, reading-layout, steps, sketch-018, webkit]
requires:
  - phase: 13-the-component-library
    provides: ReadingLayout, Body, Heading, the /components gallery and the 13-board-check engine
provides:
  - Steps and Step, a library piece for numbered steps a person follows in order (sketch 018 decision 39)
  - 12px between blocks in a Reading layout (decision 38) and 6px under the Page title (decision 40)
  - The "Reading layout · amendment" section on /components, cells 2, 3 and 8, held to the board in WebKit
affects: [14-02 policy page at /privacy]
tech-stack:
  added: []
  patterns:
    - "A piece with a list part and an item part exported from one file (Steps, Step), as EntryRow does"
key-files:
  created:
    - app/src/ui/library/Steps.jsx
    - app/src/ui/library/Steps.css
    - app/src/ui/library/Steps.test.jsx
  modified:
    - app/src/ui/library/ReadingLayout.css
    - app/src/ui/ComponentsPieces.jsx
    - app/src/ui/ComponentsPage.test.jsx
    - app/src/ui/library/pieces.test.jsx
    - app/tests/components-ring.test.js
    - .planning/phases/13-the-component-library/13-board-pieces.mjs
    - .planning/phases/13-the-component-library/13-board-check.mjs
key-decisions:
  - "The /components Reading layout specimen keeps its nine stand-in headings and 29 Nov date. It is held to sketch 018's Reading layout cell 0; the eight-section policy is its own page at /privacy (plan 14-02), so D-20 is not contradicted."
  - "The board check's isLib excludes .sc-amended, the board's scoping wrapper for the amendment, so it is not counted as a library element."
requirements-completed: []
duration: 25min
completed: 2026-12-01
status: complete
actuals:
  tokens: 5900
  tasks: 3
  commits: 4
plan_head_before: cdff0dbea5f261b044a7e3d9ed6a890ccec85340
plan_head_after: 9bbadb502640d7b63e6b6f81a13426347117188a
---

# Phase 14 Plan 01: Library amendment (decisions 38 to 40) Summary

Reading layout now spaces blocks 12px apart and keeps 6px under the Page title, and the library has a Steps piece (ol with role list, hidden numbers, optional lead); /components shows the approved panels and the Phase 13 board check ends BOARD PASS with --complete.

## What was built

- **Decision 40 (title room).** `.sc-read .sc-h1` margin-block is now `var(--gap-s) var(--gap-xs)`: 6px under the title at rest and when focused, so the focus ring stands 2px clear of the date line.
- **Decision 38 (block space).** One rule in ReadingLayout.css gives `.sc-body + .sc-body`, `.sc-body + .sc-steps` and `.sc-steps + .sc-body` inside `.sc-read` a `margin-top` of `var(--gap-s)`. No new token.
- **Decision 39 (Steps).** `Steps` numbers its real children (null children are skipped) in `ol.sc-steps[role=list]`; each `li.sc-step` holds an `aria-hidden` number span and the child. `Step` is a Body paragraph; a truthy lead renders `span.sc-step__lead` plus one space, an empty or missing lead renders neither. className and style are dropped. The header comment claims only what the markup does; no screen-reader announcement is claimed.
- **Gallery.** `ReadingAmendmentSection` renders between the Reading layout and Announcer sections with cells 2 ("Steps, each led by its name"), 3 ("Steps without a lead") and 8 ("At rest"). Tags are the board tags' first text nodes exactly. Steps sit in the existing `cp-w640` wrapper.
- **Board spec.** `13-board-pieces.mjs` gains the amendment entry: targets 2, 3, 8; a width skip on the title and date line in cell 8 (board sets `width:520px`); notTargets for cells 0, 1, 4, 5, 6, 7 with reasons.

## Verification results

- Task 1 engine run over the pieces spec (`--selftest`): `BOARD PASS 38 cells, 6 live`; `PASS page-pieces "Reading layout" #0` and `... amendment ... #8`.
- Final engine run over actions, pieces and sheet specs with `--selftest --complete`, against a scratch build (never app/dist): **last line `BOARD PASS 106 cells, 19 live`**, no FAIL line. Cells #2, #3, #8 of the amendment PASS, and so do their selftests. At cdff0dbe the same check ended `BOARD FAIL 3 lines`.
- Full suite from `app/`: 150 files, 5126 tests, all passing (baseline 149 files, 5102 tests). The WebKit ring run in verbose mode lists `sketch 018 decision 40: the reading-live Page title keeps 6px under it and its focus ring stands 2px clear of the date line` as passing.

### Mutation record (Task 3)

With the title's margin-block bottom put back to `var(--gap-hair)`, both new tests go red, then green again once restored:

- pieces.test.jsx "keeps 6px (--gap-xs) under the Page title": fails on the margin-block pattern.
- components-ring.test.js decision 40: `AssertionError: date top 12022.578125 under title bottom 12020.578125: expected 4 to be less than or equal to 0.5` (the date line top stood 2px under the title's bottom, 4px short of the expected 6).

## TDD notes

- **Task 2 RED** (`test(14-01)` 38c0e381): `Steps.test.jsx` run against the missing `Steps.jsx` failed on module resolution, so none of the 7 tests were collected. The plan directed this form of RED ("fail on the missing module"). By the classifier's rules that is a load failure, not an assertion failure; semantic assessment: the tests then passed 7 of 7 against the implementation, each asserting the planned behaviour. The tdd-red-evidence classifier was not run because the plan is `type: execute`, not `type: tdd`, and TDD gating is not enabled in config for it.
- **Task 3** tests assert behaviour implemented in Tasks 1 and 2, so they have no separate RED commit; the mutation above is their red evidence.
- GREEN commit for Task 2 is `feat(14-01)` 5b5220e8.

## Task commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | dfa909b5 | decisions 38 and 40 in ReadingLayout.css, title-at-rest cell on /components, board spec entry, engine ignores .sc-amended |
| 2 RED | 38c0e381 | failing Steps tests |
| 2 GREEN | 5b5220e8 | Steps.jsx and Steps.css, gallery cells 2 and 3, spec cells [2, 3, 8] |
| 3 | 9bbadb50 | pieces, ComponentsPage and WebKit ring tests |

The tracer gate passed: the end-to-end board check was re-run and passed before Task 2 began.

## Deviations from Plan

None to the work itself. Two small execution notes, neither a rule deviation:

- Builds ran as `npx vite build --outDir <scratch> --emptyOutDir` from inside `app/` rather than `npm --prefix app run build`, which the plan says has hung inside linked worktrees. Same command underneath (`"build": "vite build"`); output went to the session scratchpad, never app/dist.
- Task 3's component-order test includes a back link, so the child order reads A, H1, P.sc-date, P, P, OL, P as the plan states.

## Known Stubs

None.

## Threat Flags

None. Steps renders words as React text (T-14-01, covered by the "<b>x</b>" test and library-source.test.js); the gallery section imports only library components (T-14-02).

## Open items

- A VoiceOver pass over Steps was deferred by the plan's review; no screen-reader run is claimed for it.
- Cells 1 and 4 of the amendment (a bare Reading layout column) and the focused title (cell 7) are not drawn on /components; their reasons are in the spec. Decision 38 in place is held on /privacy against sketch 019 by plan 14-02's conform script.

## Is main safe to build and serve after this plan?

Yes. Only /components changes on screen (the new amendment section, the Reading layout specimen's title and date line sit 4px lower, and block spacing in the specimen); the policy page is not yet routed. No store, domain or Home change.

## Self-Check: PASSED

All created files present; commits dfa909b5, 38c0e381, 5b5220e8, 9bbadb50 are ancestors of HEAD; `commits: 4` measured with `git rev-list --count` from the plan's recorded base.
