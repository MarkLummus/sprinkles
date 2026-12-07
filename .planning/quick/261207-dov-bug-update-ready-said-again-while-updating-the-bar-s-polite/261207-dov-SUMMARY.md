---
phase: quick-261207-dov
plan: 01
quick_id: 261207-dov
subsystem: app-shell
tags: [a11y, live-region, update-offer]
status: complete
requirements: [bug-update-ready-said-again-while-updating]
key-files:
  modified:
    - app/src/ui/Shell.jsx
    - app/src/ui/Shell.update.test.jsx
metrics:
  completed: 2026-12-07
actuals:
  tasks: 1
  commits: 2
plan_head_before: ddfd3b562328d1c20b5fcbe3f2645d978c363440
plan_head_after: cdd8191f5e11114444fb5adf36fa48e9bc1c9aa3
commits: 2
---

# Quick 261207-dov: polite region stays quiet while Updating

The bar's polite region now reads `showUpdate && !busy ? 'Update ready.' : ''`, so a pass below 724 and back during the press no longer says "Update ready." a second time.

## Commits

- a8a149de test: new test "pressing Update empties the region, and a pass below 724 and back while Updating says nothing again" (RED)
- cdd8191f fix: Shell.jsx condition plus one D-14 comment sentence (GREEN)

## RED evidence

`src/ui/Shell.update.test.jsx:266`: `AssertionError: expected 'Update ready.' to be ''` after the press (1 failed, 12 passed).

## GREEN

`npm --prefix app test -- src/ui/Shell`: 6 files, 106 tests pass. The region `<p>` is still mounted unconditionally with no key or tabIndex.

## Deviations from Plan

None - plan executed exactly as written.

## Known consequence (per plan, not changed)

When `busy` returns to false with the offer still standing (refused or failed flush, takeover time limit), the region says "Update ready." again alongside the button reading "Update".

## Not run here

Full `npm --prefix app test` and `15-check.sh` run after the batch merge.

## Self-Check: PASSED

Both commits are in HEAD ancestry; only Shell.jsx and Shell.update.test.jsx changed under app/.
