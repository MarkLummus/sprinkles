---
phase: quick-261222-wb7
plan: 01
quick_id: 261222-wb7
subsystem: ui-styles
tags: [css, ingredient-table, bug-saved-batch-totals-run-together]
status: complete
requires: []
provides:
  - "A saved batch's As made total stands on its column's right edge (screen, 724 up)"
key-files:
  created:
    - .planning/quick/261222-wb7-on-a-saved-batch-whose-total-is-1000-g-or-more-the-as-made-t/261222-wb7-total-gap.mjs
  modified:
    - app/src/styles/app.css
    - app/src/styles/columns.test.js
decisions:
  - "The recording class ingredient-table__live-total is not reused: its containment would narrow the As made column in print."
metrics:
  duration: "about 3 minutes from the base build to this summary"
  completed: 2026-12-22
actuals:
  tokens: 3289
  tasks: 1
  commits: 2
commits: 2
plan_head_before: d3782a2d6c94defc01e4b9187a9be63d5be412e8
plan_head_after: a7c4cef69626b0bb81b3e4e073b506220358c279
---

# Quick 261222-wb7: Saved batch totals Summary

One CSS rule (`justify-self: end` on the Total's As made cell, screen from 724 up) gives a saved batch of 1000 g or more the same gap between its two totals as the recording pen.

## Gaps, as the probe printed them

Gap is the plan figure's left edge less the as-made figure's right edge, in px, on Pineapple v1 (1034.5 g as made, 1034.1 g planned).

| Engine | Width | Saved before | Saved after | Recording (before and after) |
|---|---|---|---|---|
| WebKit | 1366 | 0.66 | 10 | 10 |
| WebKit | 724 | 0.66 | 10 | 10 |
| Chrome | 1366 | 9.88 | 14.78 | 14.78 |
| Chrome | 724 | 9.88 | 14.78 | 14.78 |

Measured in Playwright WebKit and Chrome on scratch builds. **Not verified on the iPad.**

## Unchanged, measured

- Saved Pineapple and Olive oil at 1366 and 724: every other cell and every row height equal. The as-made total keeps its top and height; on Olive oil its left and width too.
- Recording at 1366: cells and both totals equal. The list form at 723: every table element equal.
- Print media at 1366: the recipe page's table and the body of the print sheet equal for both recipes.
- No sideways scroll at 1366 or 724.

Only the Total's As made cell changes its own box. It goes from 56 to 65.36 wide on Pineapple in WebKit (60.91 in Chrome). On Olive oil it narrows to its text (55.8 in WebKit, 51.91 in Chrome); the cell has no border or padding and the text does not move.

`IngredientTable.jsx`, which the task text names, did not change: the existing classes are enough to address the saved cell.

## Verification

- Probe on the base build against itself: `PROBE FAIL 4 lines`, all four the total gap.
- Probe base against fix: `PROBE PASS 32 checks`.
- Contract test: 1 failed and 27 passed before the fix, 28 passed after.
- Full suite: 216 files, 7301 tests, all passed.
- `app/dist` and the server on port 4173 were not touched.

## Commits

- e4f73c82: test(261222-wb7): the two totals of a saved batch keep a clear gap, failing
- a7c4cef6: fix(261222-wb7): keep a clear gap between the two totals of a saved batch

## Deviations from Plan

- The commit trailer reads `Co-Authored-By: Claude Sonnet 5.6`, the model that wrote the commits, not the `Claude Opus 5.6` line in the brief.
- The precondition's link step was not needed: the work ran in the primary checkout, where `app/node_modules` is present.
- Chrome's saved gap before the fix reads 9.88; the plan has 9.87.

Otherwise the plan was executed as written.

## For Mark

A single ingredient row of 1000 g or more written against a plan of 1000 g or more can still run close to its plan amount. Not fixed; a bug row if you want it.

## Self-Check: PASSED

- Both commits are ancestors of HEAD.
- The probe, `app.css` and `columns.test.js` are present with the changes described.
