---
phase: quick-261226-tit
plan: 01
subsystem: ui
tags: [react, folds, drafts, discard, vitest, playwright]
requires:
  - phase: quick-261224-gjd
    provides: the kept-draft block and its Discard
provides:
  - a section the maker opened or closed stays so while the page stands
  - a swapped draft says so, and the first Discard after it only tells
key-files:
  created: []
  modified:
    - app/src/ui/useBelowDesktop.js
    - app/src/ui/BatchRow.jsx
    - app/src/ui/useKeptDraft.js
    - app/src/ui/RecipePage.jsx
    - app/src/ui/KeptDraft.jsx
    - app/src/ui/draftNotice.js
    - app/scripts/release-checks.mjs
key-decisions:
  - "A choice made on a fold holds over every change of its width default; a page loaded again starts at its defaults."
  - "Any record not equal to the one last shown is a different draft; the first Discard after it only tells."
requirements-completed: [bug-ipad-version-reopens-after-home-screen, bug-kept-draft-block-swaps-unsaid]
coverage:
  - id: D1
    description: A section stays as the maker left it over a turn, a re-read and a form
    requirement: bug-ipad-version-reopens-after-home-screen
    verification:
      - kind: unit
        ref: app/src/ui/useFold.reset.test.jsx, app/src/ui/RecipePage.folds.test.jsx#F6
        status: pass
      - kind: e2e
        ref: 261223-mow-probe.mjs (40 checks, WebKit and Chrome)
        status: pass
    human_judgment: true
    rationale: The iPad was not turned by hand and no real Home Screen trip was made.
  - id: D2
    description: A swapped draft says so and the first Discard deletes nothing
    requirement: bug-kept-draft-block-swaps-unsaid
    verification:
      - kind: unit
        ref: app/src/ui/RecipePage.misfit.test.jsx, app/src/ui/RecipePage.place.test.jsx
        status: pass
      - kind: e2e
        ref: 261224-gjd-probe.mjs (62 checks, WebKit and Chrome, plain build)
        status: pass
    human_judgment: true
    rationale: Not device-verified, and VoiceOver was not tried.
actuals:
  tokens: 19000
  tasks: 3
  commits: 5
commits: 5
plan_head_before: eb953542a66f44ed55b06e5080ea2aa91f21b422
plan_head_after: 82e827f66522959d8725a3118d89ac892ea852ff
duration: 17min
completed: 2026-12-27
status: complete
---

# Quick 261226-tit: the recipe page keeps a closed section, and a swapped draft says so

A fold the maker set now stays as he left it. A draft that takes the place of the one in the kept-draft block is announced, and the first Discard after that deletes nothing.

## Task commits

1. Task 1: `6b576f72` (test), `97de51e2` (fix)
2. Task 2: `e66e8aa0` (test), `46fe8758` (fix)
3. Task 3: `82e827f6` (test: two probes, release counts, inventory note)

## Red runs

**Task 1**, before the change: `Tests 5 failed | 17 passed (22)`. Failing: closed, opened, second press, Tasting over a Correct, and F6 (Version details over a turn). The Tasting one read `Expected: "false" Received: "true"`.

**Task 2**, before any source change: `Tests 18 failed | 263 passed (281)`. Then R1, R2 and R3 were seen failing before the step that ends each:

| Source state | Result | What failed |
|---|---|---|
| Steps 1 to 4 | 10 failed, 271 passed | R1: `expected false to be truthy` (the block does not go). R2: `expected 'Batch draft no longer fits…' to contain 'A different draft is shown now.'` R3: the same |
| Plus step 5 | 6 failed, 275 passed | R1 passes; R2, R3 and the two moves to a batch's address fail |
| Plus step 6 (misfit file only) | 2 failed, 124 passed | R3 alone: `expected { quiet: true, swapped: true } to deeply equal { quiet: true }` |
| Plus step 7 | 1155 passed (task 2 verify) | none |

"But once that draft is gone, a later one opens no form" is a guard: it failed only because its set-up needs the block to go.

## Proof on the committed code of tasks 1 and 2

- Full suite: 231 files, 8460 tests pass (8440 before, 20 new).
- `261224-gjd`, plain build: `PROBE PASS 62 checks`.
- `261223-mow`, central build: `PROBE PASS 40 checks` in WebKit and again in Chrome.
- `git diff` of `app/src/store` and `app/worker` is empty.
- Logs for the reviewer are in `/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tit/`: `probe-gjd.log`, `probe-mow-webkit.log`, `probe-mow-chrome.log`, `full-suite.log`, `red-task1.log`, `red-task2*.log`, and screenshots in `shots-gjd/`.
- The new probe lines were not run against a build without the change.

The four expectations that change by design are the four the plan names.

## What task 1 does not end

The message Mark saw does not prove that Safari had kept the page: a page loaded again shows it too, with every section open. A page loaded again still starts at its defaults, since nothing is stored (T-03.5-37). The Home Screen trip is not claimed as fixed.

## How the two builds differ

A hosted build hears of the swap and draws it before the press. A plain build hears of it through the press, which deletes nothing and tells.

## Left alone

- A third draft of the same kind that follows a second directly leaves the hidden status's words unchanged, so it is probably not announced until the press tells.
- The press that moves the page to another batch's address says nothing itself. The next press tells and the third discards.

## Deviations from Plan

None in behaviour. Two small choices: clearing the last-shown record is its own function (`forgetShown`) beside `markSwapped`, and the mow probe's turn check also requires that some section is closed, so it can't pass on an all-open page.

## Known stubs

None.

## Not verified

The iPad turned by hand, a real Home Screen trip, VoiceOver. Bishop's pass after the build is still to come.

## Self-Check: PASSED

The five commits are on HEAD and the files exist.
