---
phase: quick-261227-c2o
plan: 01
quick_id: 261227-c2o
subsystem: ui
tags: [react-router, useBlocker, rename]
requirements-completed: [bug-rename-words-lost-on-leaving]
actuals:
  tokens: 9600
  tasks: 2
  commits: 3
commits: 3
plan_head_before: ad088d457dd88080cec133c1fd9634d7549f1f26
plan_head_after: 0736ed051d5f92fbf2e71feb72a96ebd74d6e9e3
key-files:
  modified:
    - app/src/router.jsx
    - app/src/ui/RecipePage.jsx
    - app/src/ui/RecipeBand.jsx
    - app/src/ui/draftNotice.js
    - .planning/phases/17.1-one-editing-window-per-browser/17.1-probe.mjs
    - app/scripts/release-checks.mjs
    - .planning/state-machines/INVENTORY.md
key-decisions:
  - "The route holds the Rename form (renameFormRef), so it goes to any address of the recipe; leaving the recipe with typed words stays and says so."
  - "useBlocker sits in a thin RecipeRoute, so tests that draw RecipePageForRoute in a plain MemoryRouter are unchanged."
status: complete
---

# Quick 261227-c2o: Leaving with words typed in Rename Summary

A link or Back inside Sprinkles no longer loses what is typed in Rename: within the recipe the form goes along, and a way out of the recipe stays with "Save or cancel your changes to <recipe> before leaving this page."

## Commits

- `2c7dbf14` test(261227-c2o-01): the tests, seen red, with a bare `RecipeRoute`
- `cc884e2a` fix(261227-c2o-01): the route holds the form and blocks a way out
- `0736ed05` test(261227-c2o-02): three probe checks per engine (206 to 212), inventory entry 7

## Red run

Before the fix, the four named test files gave `Test Files 3 failed | 1 passed (4)`, `Tests 12 failed | 392 passed (404)`. The failures:

```
draftNotice > leave:  Received: "Save or cancel your changes to Coconut before undefined."
× the Print sheet link is held, and keeps the focus
× the wordmark link is held, and keeps the focus          expected [ '/', '', undefined ]
× Back is held, and held again; after Cancel it goes      expected [ '/elsewhere', '', undefined ]
× Back is held, and held again; after Save it goes
× only the description changed: held too
× a History link to another version: the form goes along  expected null to be truthy
× Back to another version: the form goes along
× a batch's address: the form goes along
× while the next version is still being read, leaving is held
× with the notice's buttons standing, a refused link gives the name field the focus
× the page after the next has the form with its words too  expected undefined to be 'typed in Rename'
```

The tests for what is not held passed already, as expected. The fourth file, `RecipePage.test.jsx`, passed because the bare `RecipeRoute` was in place.

## Proof

Run once, on `0736ed05`, one after the other so the timed browser scenes had the machine to themselves. Output is in `/private/tmp/claude-501/s/472054619142/scratchpad/step6b/261227-c2o/` (`build-central.log`, `build-plain.log`, `probe.log`, `full-suite.log`, `red.log`, `green-ui.log`).

- Both builds, with and without `SPRINKLES_CENTRAL=on`, to scratch folders: passed.
- 17.1 probe, Playwright WebKit and the installed Chrome: `PROBE PASS 212 checks`, first run.
- Full suite: 231 files, 8579 tests passed (baseline 8558, 21 new).
- `app/src/ui/useKeptDraft.js`, the store, domain, central, worker and styles are unchanged since `a18fbf0e`.

## Deviations from Plan

**1. [Rule 2] An address of the recipe with another recipe's version holds nothing.** The page draws "not found" there with no Rename form, so there would be no Cancel to press. The plan's condition (version or recipe missing) did not cover this case, since the version is stored. The blocker also asks that `version.recipeId` is the route's. Two tests added for it (a version not stored, another recipe's version). In `cc884e2a` / `2c7dbf14`.

The test group for `renameHeldStatus` was also renamed, since its sentence no longer speaks of the Edit page only.

## Accepted (from the plan)

- Two Backs in the same millisecond leave Chrome's address on another page while the recipe page and its words stay.
- A link pressed in the moment a Save is being written: within the recipe the form may stand open once more with the saved words.
- Not covered: whatever unloads the document (a reload, closing, Back to a page from before Sprinkles was opened).
- A link opened in a new tab was only read in react-router, not run.

## Not verified on a device

The iPad's swipe back is not device-verified. One check for Mark after the deploy: type a name in Rename, swipe back; the page stays with the words and the sentence.

## Known Stubs

None.

## Self-Check: PASSED

The three commits are ancestors of HEAD and the SUMMARY exists.
