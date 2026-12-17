---
phase: quick-261216-qpj
plan: 01
quick_id: 261216-qpj
status: complete
subsystem: store/sync
tags: [applySent, late-answer, regression-test, records]
key-files:
  modified:
    - app/src/store/sync-apply.test.js
    - app/src/store/repository.js
    - .planning/phases/17-changes-travel-between-the-devices/17-06-SUMMARY.md
    - .planning/phases/17-changes-travel-between-the-devices/17-08-SUMMARY.md
metrics:
  completed: 2026-12-16
  tasks: 3
  commits: 3
---

# Quick 261216-qpj: Pin the applySent late-answer rule at the repository seam

Three seam tests with store-shaped answers now fail when the three lines of ee14762e are reverted. One comment says the exception in plain words, and two phase 17 records match what was built.

QPJ_BASE: `6be6d3e912f8be2196b402d03fbbcd2d57e4b84f`

## Commits

- `3c8c972a` test: three store-shaped tests in `app/src/store/sync-apply.test.js`
- `421b7e84` docs: comment above the applySent shortcut (comment lines only)
- `40a01e45` docs: 17-06 line 116 and 17-08 deviation 1

## New tests

All three sit in one new describe inside `describe('applySent')`: "store-shaped answers at the base rev while the record is still the sent body (plan 17-08, ee14762e)". The outcome and body of each answer come from `decideChange`, at the rev and seq the row's base already holds, and the test asserts them.

1. a late answer with no pen takes the store body as the version and its base, and the version is not sent again
2. a late answer with a pen open on the version is held, and applyHeld with no pen lands the store body
3. an amend save that changes no part is answered same with the stored batch, and the batch is not sent again

The amend-save test uses the store-shaped answer (the stored batch B1, which differs from the sent body only in `changed`), as settled in the plan's objective, point 1. The comment names both conditions as built (point 2).

## Revert proof

The three lines of ee14762e were reverse-applied locally (`git apply -R`) to a `repository.js` that equalled HEAD. The file was run once, with output saved to `/private/tmp/claude-501/s/457082030324/scratchpad/revert-run.txt`. Result: 3 failed, 89 passed (92). Failing names:

- `applySent > store-shaped answers at the base rev while the record is still the sent body (plan 17-08, ee14762e) > a late answer with no pen takes the store body as the version and its base, and the version is not sent again`
- `... > a late answer with a pen open on the version is held, and applyHeld with no pen lands the store body`
- `... > an amend save that changes no part is answered same with the stored batch, and the batch is not sent again`

The failures are on the applied list, the held list and the waiting list, as the plan predicted. `repository.js` was then restored with `git checkout` and `git diff --quiet` confirmed it equals HEAD. The reverted state was never committed.

## Counts

- `sync-apply.test.js` alone: 92 tests pass (was 89).
- Full suite, `npm --prefix app test`, once: 213 files, 7166 tests, all passing.
- Scope check: `git diff --name-only QPJ_BASE -- app/src` lists exactly `app/src/store/repository.js` and `app/src/store/sync-apply.test.js`. The `repository.js` diff holds comment lines only.

## Deviations from Plan

None to the plan's content. One set-up note: the worktree had no `app/node_modules`, so `app/node_modules` was symlinked to the main checkout's (the path is gitignored; no package was installed and nothing was committed for it).

## Self-Check: PASSED

Commits `3c8c972a`, `421b7e84` and `40a01e45` are on the branch; the files named above exist.
