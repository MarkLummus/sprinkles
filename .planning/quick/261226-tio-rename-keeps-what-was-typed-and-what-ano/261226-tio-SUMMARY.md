---
phase: quick-261226-tio
plan: 01
subsystem: ui, store
tags: [react, sync, rename, web-locks, indexeddb, vitest, playwright]
requires:
  - phase: quick-261226-tit
    provides: the swapped-draft work in RecipePage.jsx and useKeptDraft.js
provides:
  - a Rename Save lands the change that waited behind the form
  - typed Rename words keep the page from the Edit page
  - a closed Rename stays closed, and Cancel gives focus back
key-files:
  created: []
  modified:
    - app/src/store/repository.js
    - app/src/ui/openPens.js
    - app/src/ui/RecipeBand.jsx
    - app/src/ui/RecipePage.jsx
    - app/src/ui/useKeptDraft.js
    - app/src/ui/draftNotice.js
    - app/scripts/release-checks.mjs
    - .planning/state-machines/INVENTORY.md
key-decisions:
  - "saveRecipe lands the recipe's held change first; another window's pen, a kept Edit or an unsettled send still holds it."
  - "A changed Rename form refuses every way to the Edit page."
  - "An opening Rename reads the stored recipe once and takes it while nothing is typed."
requirements-completed: [todo-rename-keeps-both-beside-held-change, bug-edit-drops-typed-rename, bug-rename-form-can-reopen-with-old-name, bug-rename-close-drops-focus]
coverage:
  - id: D1
    description: A Rename saved over a waiting change keeps both fields, and a copy is made only for the same field
    requirement: todo-rename-keeps-both-beside-held-change
    verification:
      - kind: integration
        ref: app/src/store/sync-apply.test.js, app/tests/sync-ladder.test.js
        status: pass
      - kind: e2e
        ref: 17-sync-walk.mjs --pens (WebKit and Chrome)
        status: pass
    human_judgment: true
    rationale: Not device-verified.
  - id: D2
    description: Typed Rename words stay when a press would go to Edit
    requirement: bug-edit-drops-typed-rename
    verification:
      - kind: unit
        ref: app/src/ui/RecipePage.oneDraft.test.jsx
        status: pass
      - kind: e2e
        ref: 17.1-probe.mjs scene renaming
        status: pass
    human_judgment: true
    rationale: Not device-verified.
  - id: D3
    description: A closed Rename form stays closed after a failed page read
    requirement: bug-rename-form-can-reopen-with-old-name
    verification:
      - kind: unit
        ref: app/src/ui/RecipePage.oneDraft.test.jsx
        status: pass
    human_judgment: false
  - id: D4
    description: Cancel in Rename puts focus on Rename
    requirement: bug-rename-close-drops-focus
    verification:
      - kind: unit
        ref: app/src/ui/RecipePage.place.test.jsx
        status: pass
      - kind: e2e
        ref: 17.1-probe.mjs scene renaming
        status: pass
    human_judgment: true
    rationale: VoiceOver and the iPad's hardware Tab were not tried.
actuals:
  tokens: 13800
  tasks: 3
  commits: 5
commits: 5
plan_head_before: e5eafc08cc44db1804c0b26f4c4a434c01c340f7
plan_head_after: 183556ca624dc7c110a1884d400e12a40e85bd66
duration: 16min
completed: 2026-12-27
status: complete
---

# Quick 261226-tio: Rename keeps what was typed and what another device changed

A Rename Save now lands the change that waited behind the form, and words typed in Rename are no longer lost to Edit, a failed page read or a closed form.

## Task commits

1. Task 1: `282a58f5` (test), `8744153f` (fix)
2. Task 2: `62b2e320` (test), `1e718397` (fix)
3. Task 3: `183556ca` (test: probe scene, walk round, release counts, inventory notes)

## Red runs

**Task 1**, before the change:

- Store: `Tests 5 failed | 5 passed` (the new describe). Failing: the other field, both fields, changed back, the held version beside the recipe, the failed put.
- Ladder: `Tests 12 failed | 5 passed`. The same field and the four two-window cases passed already.
- openPens and staleRename: `Tests 11 failed | 48 passed`, among them `TypeError: otherWindowHas is not a function` and `expected 'First description' to be 'Their description'`.

**The two-window cases can fail.** With `openPens` left out of the first save: `Tests 2 failed | 2 passed`, both `expected [] to include 'B description'` (the reply lost, and the offline second save). The test file was put back.

**Task 2**, before any source change: `Tests 11 failed | 256 passed (267)`. Failing: the three sentences (`renameHeldStatus is not a function`), Cancel's focus, the three opening-read cases, the three presses that reached `/edit`, and the closed form that came back. The "nothing changed, Edit opens" guard passed.

## Proof on the committed code (183556ca)

Output is in `/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tio/proof/`.

- Full suite: 231 files, 8511 tests pass (8460 before, 51 new).
- `17.1-probe.mjs`: `PROBE PASS 206 checks` (`probe-17.1.log`).
- `17-sync-walk.mjs`: `--pens` `WALK PASS 32 checks` and `--two-tabs` `WALK PASS 20 checks`, each in WebKit and Chrome (`walk-*.log`).
- Random runs (`trial.test.js -t FUZZ`, `TOLD=yes`, seeds 0, 60 and 120): 180 of 180 pass, nothing lost (`fuzz-*.txt`). They do not prove the two-window cases. The copy in `app/tests/` was deleted.
- The two builds are in `central/` and `plain/`, and the two-window mutant run is quoted above. The walks ran beside the random runs.
- `git diff 0a2dce5d` of `app/worker`, `merge.js`, `mergeApply.js` and `app/src/styles` is empty.

## Deviations from Plan

Behaviour is as planned. Two tests needed a different shape.

**1. [Rule 1 - Test] An F1 test opened Rename after the pull**
- **Found during:** Task 2
- **Issue:** `RecipePage.staleRename.test.jsx` applied the pull, then opened Rename and expected the old description. The opening read now takes the stored recipe, which is the plan's fourth truth.
- **Fix:** The pull lands after the form is open, as the test's name says. Its assertions are unchanged.
- **Commit:** `1e718397`

**2. [Rule 1 - Test] Next version and Record batch are two cases**
- **Found during:** Task 2
- **Issue:** After the first refused press the page has read the kept edit and no longer draws the other button, so one window cannot press both.
- **Fix:** Each press has its own window.
- **Commit:** `1e718397`

## Left alone

- Leaving by another version, a link, Back or a reload with words typed in Rename loses them silently. It has its own row (bug-rename-words-lost-on-leaving).
- A change that reaches this device only after the Save still makes a copy, also for the other field. The Worker's rule is unchanged.

## Known stubs

None.

## Not verified

Nothing here is device-verified, and VoiceOver was not tried. The new probe scene and walk round were not run against a build without the change. The review after the build is still to come.

## Self-Check: PASSED

The five commits are on HEAD, the logs named above exist, and `git status` showed no trial file.
