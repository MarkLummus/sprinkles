---
phase: quick-261222-wb7
verified: 2026-12-23T04:36:43Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - ".planning/quick/261222-wb7-on-a-saved-batch-whose-total-is-1000-g-or-more-the-as-made-t/261222-wb7-PLAN.md"
  - ".planning/quick/261222-wb7-on-a-saved-batch-whose-total-is-1000-g-or-more-the-as-made-t/261222-wb7-SUMMARY.md"
  - "app/src/styles/app.css"
  - "app/src/styles/columns.test.js"
  - "app/src/ui/IngredientTable.jsx"
covered_digest: "v4:sha256:1715d994ec21a736df2ce2d10d080fda990e3b876f149467a1451a4c750c2125"
behavior_unverified: 0
overrides_applied: 0
---

# Quick 261222-wb7: Saved batch totals Verification Report

**Item goal:** on a saved batch whose total is 1000 g or more, the As made total and the plan total keep the same clear gap the recording pen has (about 10 px).
**Verified:** 2026-12-23T04:36:43Z
**Status:** passed, with one warning (Show changes in WebKit, below)
**Re-verification:** No, initial verification

Everything below was measured on scratch builds made with `git archive` of d3782a2d (before) and a7c4cef6 (after), in Playwright WebKit and Google Chrome. Nothing was run from the working tree. `app/dist` and port 4173 were not touched. Not verified on the iPad.

## Goal Achievement

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Pineapple v1's saved gap equals the recording pen's, at 1366 and 724 | VERIFIED | The item's probe, rerun: WebKit 0.66 to 10, Chrome 9.88 to 14.78; recording 10 and 14.78, before and after |
| 2 | Both totals stay on their lines; the As made figure moves left only | VERIFIED | As-made text top and height equal; plan total unmoved |
| 3 | A saved batch below 1000 g (Olive oil) draws as before | VERIFIED | As-made text edges, all other cells and row heights equal. Only the invisible cell box narrows (56 to 55.8 WebKit, 51.91 Chrome) |
| 4 | Recording pen, column tracks, other cells, row heights and the list form at 723 unchanged | VERIFIED | Probe: equal within 0.05 px in both engines |
| 5 | Print unchanged | VERIFIED | Probe: recipe page table under print media and print sheet body equal for both recipes. The rule is inside `@media screen` |
| 6 | Test suite passes with 7300 or more tests | VERIFIED | 7297 of 7301 passed in the archive; the other 4 need git history and passed in a scratch clone at a7c4cef6 (2 files, 12 tests) |

**Score:** 6/6. The probe also reproduces the red state (before against before: `PROBE FAIL 4 lines`, all the gap), then `PROBE PASS 32 checks`. The new contract test fails on the old CSS (1 failed, 27 passed).

### Artifacts and wiring

| Artifact | Status | Details |
|----------|--------|---------|
| `app/src/styles/app.css` | VERIFIED | One rule, `justify-self: end`, in the `screen and (min-width: 724px)` block; comment above the live-total rule corrected |
| `app/src/styles/columns.test.js` | VERIFIED | One contract test: the declaration and the single media block |
| `261222-wb7-total-gap.mjs` | VERIFIED | Runs, and fails on the unfixed build |
| `IngredientTable.jsx` tfoot to the rule | WIRED | The saved cell carries `ingredient-table__col-numeric` alone; recording adds `ingredient-table__live-total`. No file change was needed |

The two commits change only `app.css` and `columns.test.js` under `app/`. No debt markers in the added lines. Requirement `bug-saved-batch-totals-run-together` is satisfied.

## Extra measurements

### Saved batch with Show changes on (not measured by the build)

No seeded version has both a parent and a saved batch of 1000 g or more, so coconut-v2's stored rows and as-made values were edited in the scratch browser's IndexedDB. Gap in px; 1366 and 724 read the same, as did WebKit with touch at 1366.

| Case | WebKit before | WebKit after | Chrome before | Chrome after |
|------|---------------|--------------|---------------|--------------|
| Plan total changed, current total 1000 g or more (1200.5 g and 1034.1 g) | -2.58 (overlap) | **6.76** | 9.88 | 14.78 |
| Current plan 800.5 g, struck 1291.5, as made 1202.5 g | 7.25 | 16.6 | 18.22 | 23.13 |

**WARNING.** With Show changes on, WebKit gives 6.76 px, not 10, when the current plan total is changed and is 1000 g or more. The two figures are clearly apart, and before this item they overlapped. The cause is the plan figure, not the As made one: with a struck total under it, the plan slot is a right-aligned column (`flex-direction: column-reverse`), so a current total wider than the 64 px plan column runs left (3.24 px for these figures) instead of right. A maker can reach this state by developing Pineapple v1 and recording a batch of the new version. It is outside the plan's must_haves and the task's "saved and recording", so it does not change the status. Whether 6.76 px is enough is for the orchestrator or Mark to decide.

The Next version pen draws no As made column, so there is nothing to measure there.

### One ingredient row of 1000 g or more against a plan of 1000 g or more (measurement only, outside this item)

Saved batch, gap in px, the same before and after at 1366 and 724.

| Row | WebKit | Chrome |
|-----|--------|--------|
| As made 1344.5 g, plan 1342.5 g | 5.92 | 10.44 |
| As made 2888.8 g, plan 2888.8 g | 5.92 | 10.44 |
| As made 1342.5 g, plan 1342 g (no decimal) | 19.35 | 22.95 |

The row's as-made figure (60.9 px) runs 4.9 px past its 56 px column, to the right. It did not touch the plan amount in any case measured.

## Notes

- In WebKit the fixed total now starts 3.34 px left of the table's left edge (Chrome: 1.09 px inside it). It is not clipped, there is no sideways scroll, the sheet has 48 px of padding, and the recording pen's total already does the same.
- A look on the iPad would add confidence: open Pineapple v1's saved batch and check that the two totals read as two numbers. The goal is judged without it.

## Human Verification Required

None.

---

_Verifier: Claude (gsd-verifier)_
