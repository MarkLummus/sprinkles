---
phase: quick-261221-m7a
plan: 01
quick_id: 261221-m7a
subsystem: domain
tags: [sync, this-device, set-aside, wording]
status: complete
completed: 2026-12-21
requires: []
provides:
  - A set-aside version with a known recipe is named "Recipe, label" on This device
affects: []
key-files:
  created: []
  modified:
    - app/src/domain/syncState.js
    - app/src/domain/syncState.test.js
key-decisions:
  - "decide-sync-set-aside-version-name (Mark, recipe-and-label, 2026-12-21): a set-aside version is named by its recipe and its own label"
actuals:
  tokens: 1100
  tasks: 1
  commits: 2
commits: 2
plan_head_before: 50ee8686e824d51a39a78b7deed43d03f3efc82b
plan_head_after: 4ff81c29d590da8ea65d44ba94cf4c357730703f
---

# Quick 261221-m7a: a set-aside version is named by its recipe and its label

On This device a set-aside version of Pineapple now reads "Pineapple, audit aside" instead of "audit aside".

Not device-verified, and not looked at in a browser. The proof is the domain tests, the full suite and the build.

## Commits

| Commit | Message |
|---|---|
| 3662d7a1 | test(261221-m7a): a set-aside version is named by its recipe and its label, failing |
| 4ff81c29 | fix(261221-m7a): name a set-aside version by its recipe and its label |

## What changed

- `recordName` in `app/src/domain/syncState.js`, versions only:
  - no recipe name: the label, as before;
  - recipe name and number: "Recipe, version N", as before;
  - recipe name and no number: "Recipe, label", or the recipe alone when the label is absent or empty.
- The comment above `recordName` and the `ordinal` part of the `entryWords` doc comment now state this rule.
- In `syncState.test.js`, the set-aside test with a recipe name now uses the facts the store gives (`ordinal: null`), and one test was added for a version with no label.

## Verification

| Check | Result |
|---|---|
| Red run of `syncState.test.js` before the fix | 2 failed, 103 passed; the two set-aside tests |
| `syncState.test.js` after the fix | 105 passed |
| Decision cited in `syncState.js` | yes |
| Untrue comment words gone | yes |
| `npm --prefix app test` | 216 files, 7299 tests, all passed |
| `npm --prefix app run build` | exit 0 |

## Deviations from Plan

None. The plan was executed as written. `app/node_modules` was missing in the worktree and was installed with `npm ci --prefix app`; no tracked file changed.

## For Mark

- A set-aside version with no label is named by its recipe alone. One with neither a recipe name nor a label keeps an empty name line over the set-aside sentence, as before; giving it a name would need words from you.
- When another device's change to a version already on this device is refused, the entry also reads "Recipe, label", because the store gives a set-aside entry no number.
- Bug row candidate, not fixed: a late edit of a version that is itself set aside on this device reads "Edit arrived late. null has a batch, so it stays as it was." It comes from `versionName` in `entryWords`, not from `recordName`. This was measured while the plan was written; it was not re-run during execution.

No Mark's List row was written; the orchestrator closes the decide row.

## Known Stubs

None.

## Self-Check: PASSED

- FOUND: `app/src/domain/syncState.js`
- FOUND: `app/src/domain/syncState.test.js`
- FOUND: 3662d7a1
- FOUND: 4ff81c29
