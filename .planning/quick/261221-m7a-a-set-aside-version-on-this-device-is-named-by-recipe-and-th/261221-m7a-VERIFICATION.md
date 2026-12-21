---
phase: quick-261221-m7a
verified: 2026-12-21T21:15:59Z
status: passed
score: 4/5 must-haves verified (truth 5, full suite and build, was not run here; the orchestrator runs it)
covered_files:
  - ".planning/quick/261221-m7a-a-set-aside-version-on-this-device-is-named-by-recipe-and-th/261221-m7a-PLAN.md"
  - ".planning/quick/261221-m7a-a-set-aside-version-on-this-device-is-named-by-recipe-and-th/261221-m7a-SUMMARY.md"
  - "app/src/domain/syncState.js"
  - "app/src/domain/syncState.test.js"
covered_digest: "v4:sha256:6b030e566e40a90877f495df8b21757899d81fd59fa5798fd16655d4f10001bb"
behavior_unverified: 0
overrides_applied: 0
---

# Quick 261221-m7a Verification Report

**Goal:** A set-aside version on This device is named by its recipe and the version's label ("Pineapple, audit aside") when the recipe's name is known; the label alone stands only when it is not. Entries whose version number can be counted keep "Recipe, version N".
**Status:** passed. The goal is met in the code. Truth 5 is outside this run: the status holds only if the orchestrator's full suite and build are green.
**Re-verification:** No.

## Observable truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Recipe on the device: "Recipe, label" | VERIFIED | `recordName` in `app/src/domain/syncState.js` lines 224-228. Real repository over fake-indexeddb: a refused pulled version gave "Pineapple, audit aside". |
| 2 | Recipe name not known: the label alone | VERIFIED | Same run: recipe id not on the device, label "v9", gave "v9". |
| 3 | Counted entries keep "Recipe, version N" | VERIFIED | Same run: a clash entry gave "Pineapple, version 1". Code trace below. |
| 4 | No label: the recipe alone; neither known: empty; never "null" | VERIFIED | Same run: label absent, empty and the number 7 each gave "Pineapple"; neither known gave `null`, as before. No new on-screen words in the diff. |
| 5 | Full suite (7299 or more) and build pass | NOT EVALUATED | Not run by instruction. The SUMMARY's figures are not evidence here. |

## The "only set-aside" claim

It holds. `recordName` has two callers, `entryWords` and `heldWords`.

- `entryFacts` (`repository.js` lines 381-400) serves clash, late, unsent and the held rows.
- It gets `recipeName` only from a recipe found through `version.recipeId`, so the version exists whenever a versions entry has a recipe name.
- The ordinal is then taken from `versionsForRecipe`, a plain filter on that same `recipeId`; `sortedVersions` drops nothing. The version is always found, so the ordinal is 1 or more.
- `setAsideFacts` (lines 404-415) is the only source of a recipe name with `ordinal: null`.

## Artifacts and links

| Item | Status | Details |
|------|--------|---------|
| `app/src/domain/syncState.js` | VERIFIED | Rule changed; both planned comments updated and accurate; the decision is cited. |
| `app/src/domain/syncState.test.js` | VERIFIED | Holds "Pineapple, audit aside" and the no-label test. |
| `repository.js` to `syncState.js` | WIRED | Run end to end: `applyPulled`, `lookAtEntries`, `entryWords`. |
| `syncState.js` to `ThisDevicePage.jsx` | WIRED | Line 284 calls `entryWords(entry)`; `words.what` goes to `EntryRow`'s `what`. |

The two commits (3662d7a1, 4ff81c29) change only the two planned files, and neither file changed between 4ff81c29 and HEAD.

## Checks run

| Check | Result |
|-------|--------|
| `npx vitest run --project app src/domain/syncState.test.js` | 105 passed, 1 file |
| `syncState.js` as of 3662d7a1 (before the fix), called directly | "audit aside" and `null` where the new tests expect "Pineapple, audit aside" and "Pineapple", so both were red |
| Real repository, scratch script outside the tree | the names in the table above |
| Debt markers (TBD, FIXME, XXX, TODO, HACK, PLACEHOLDER) in both files | none |

## Findings (information only, none blocks)

1. `app/src/store/repository.js` lines 1482-1483 still say `ordinal` is "null when the recipe is not on this device". It is also null for every set-aside entry. This was already untrue before this item, and the plan corrected only the matching comment in `syncState.js`.
2. A set-aside version whose label is the default reads "Pineapple, Version 1" (capital V), beside counted rows that read "Pineapple, version 1". This follows the decision literally, since the label is shown as stored.
3. A refused change to a version already on this device is named by the incoming label, not the label the device shows (run: v1, labelled "Version 1" here, read "Pineapple, edited elsewhere"). The SUMMARY tells Mark it reads "Recipe, label" but does not say the label is the incoming one.
4. When a recipe and its version are both new and both refused, the version is named by its label alone: the recipe is not on the device, and its name is not looked up in the other set-aside note. This matches truth 2 and is unchanged behaviour. This case was read in the code, not run.
5. The known "null has a batch" line is out of scope (bug-sync-late-edit-line-says-null).

## Not verified

- Full suite and production build.
- The page as drawn in any browser (the orchestrator's walk).
- iPad or iPhone.

## Human verification

None raised by this item. Device checks are tracked separately.

---

_Verifier: Claude (gsd-verifier)_
