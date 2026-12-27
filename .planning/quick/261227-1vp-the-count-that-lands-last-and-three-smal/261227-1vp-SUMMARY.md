---
phase: quick-261227-1vp
plan: 01
quick_id: 261227-1vp
subsystem: sync
tags: [sync, counts, double-click, focus]
requires:
  - phase: quick-261226-tiq
    provides: the probe step whose wait this removes
provides:
  - A count of what waits is shown as soon as it is read, unless a count begun later has landed
  - A double-click on Discard after a swap tells and deletes nothing
  - Edit refused over words in Rename, with the focus on nothing, gives it to the name field
affects: [sync, recipe page]
tech-stack:
  added: []
  patterns:
    - "The counts give way to a newer read that has landed; the held list and the device row to one that has begun"
key-files:
  created: []
  modified:
    - app/src/central/sync.js
    - app/src/central/sync.test.js
    - app/src/ui/RecipePage.jsx
    - app/src/ui/RecipePage.misfit.test.jsx
    - app/src/ui/RecipePage.oneDraft.test.jsx
    - .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs
    - .planning/state-machines/INVENTORY.md
key-decisions:
  - "count-fix.diff applied as tried: waiting and lookAt only"
  - "The name field is found by its label from RecipePage; RecipeBand is unchanged"
requirements-completed: [step-6-review-findings]
actuals:
  tokens: 3400
  tasks: 3
  commits: 5
commits: 5
plan_head_before: e47ad286c4e70c97ba61ffc97cd7b7621c919fd8
plan_head_after: 5534fb0d68ffb067df15556b7c3ca786f3eaafe3
duration: 11min
completed: 2026-12-27
status: complete
---

# Quick 261227-1vp: The count that lands last, and three small things

**A Save's own count now shows while a run's later count is still out, a double-click on Discard no longer tells and deletes at once, and a refused Edit puts the focus on the name field.**

## Commits

- `fae7f611` test(261227-1vp-01): a count gives way only to a newer one that has landed
- `0d3e7729` fix(261227-1vp-01): the same
- `a9815f4d` test(261227-1vp-02): one gesture never tells and deletes, and a refused Edit has a focus
- `aad991d1` fix(261227-1vp-02): the same
- `5534fb0d` test(261227-1vp-03): the probe reads the bar without its wait

## Red runs

Task 1, `src/central/sync.test.js`: `Tests  2 failed | 80 passed (82)`.

```
× the first begun lands at once while the second is still out, and the second lands after it: this tab's Saves
× the first begun lands at once while the second is still out, and the second lands after it: re-reads
AssertionError: expected +0 to be 1 // Object.is equality
```

The two "first begun is dropped once the second has landed" cases passed before the fix, as the plan expects.

Task 2, `RecipePage.misfit` and `RecipePage.oneDraft`: `Tests  4 failed | 234 passed (238)`.

```
× a double-click on Discard after a swap only tells; a separate press (detail 1) discards
× a double-click on Discard after a swap only tells; a separate press (detail 0) discards
    expected [ READ_IT, "Draft discarded." ] to deeply equal [ READ_IT ]
× Edit refused with the focus on nothing: the name field takes it
× Resume editing refused with the focus on nothing: the name field takes it
    expected <body> not to be <body>
```

Each failed on the planned assertion. The `tdd-red-evidence` classifier was not run.

The two "focus on the pressed button stays there" cases are guards and passed before the fix.

## Proof

On the committed app code:

| Run | Last line |
|---|---|
| Probe 261223-mow, Chrome 1 | `PROBE PASS 40 checks` |
| Probe, Chrome 2 | `PROBE PASS 40 checks` |
| Probe, Chrome 3 | `PROBE PASS 40 checks` |
| Probe, WebKit | `PROBE PASS 40 checks` |

Full suite: 8558 tests in 231 files pass (8548 before, 10 new).

Saved output is in `/private/tmp/claude-501/s/472054619142/scratchpad/step6/261227-1vp/` (`suite.log`, `probe-*.log`, `red-task1.txt`, `red-task2.txt`, `build.log`). A restart can clear that folder.

## Deviations from Plan

None in what was built.

## Not checked

- The case the plan names for the focus (two windows, Resume editing, then Use it here) was not walked in a browser. The test stands in for it by blurring the pressed button before the refusal lands.
- The double-click was tried in jsdom with a set `detail`, not with a real mouse or finger.
- The reviewer's 40-press timing script was not run again.
- Nothing is device-verified, pushed or deployed. `release-check` was not run.

## Self-Check: PASSED

The seven modified files are committed, and the five commits are ancestors of HEAD.
