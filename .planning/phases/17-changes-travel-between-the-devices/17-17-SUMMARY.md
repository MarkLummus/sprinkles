---
phase: 17-changes-travel-between-the-devices
plan: 17
subsystem: store
tags: [clash-03, repository, recipe-page, version-pen]

requires:
  - phase: 11-changes-save-over
    provides: "saveVersion with expected, VersionChangedError, the pen's VERSION_CHANGED_STATUS"
provides:
  - "putVersionChecked refuses 'has-child' inside the write transaction"
  - "RecipePage canSaveOver is true only with no batch and no child"
affects: [17-01, 17-11, 17-16]

actuals:
  tokens: 3500
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 185b1558df0c54ee05e84512d324c12986ac71af
plan_head_after: b925ae151fb3574ffff7ddbae7550d8b432892d2

tech-stack:
  added: []
  patterns: ["a refusal reason added to the one shared write transaction, before the Sheet code rule"]

key-files:
  created: []
  modified:
    - app/src/store/repository.js
    - app/src/store/repository.test.js
    - app/src/ui/RecipePage.jsx
    - app/src/ui/RecipePage.stalePen.test.jsx

key-decisions:
  - "A Save over refused for 'has-child' says VERSION_CHANGED_STATUS, so no new words ship"

requirements-completed: [CLASH-03]

coverage:
  - id: D1
    description: "The store refuses a Save over of a version a stored version names as its parent ('has-child'), writes nothing, and answers before the Sheet code rule"
    requirement: CLASH-03
    verification:
      - kind: unit
        ref: "app/src/store/repository.test.js#throws 'has-child' when a stored version names the version as its parent, writing nothing"
        status: pass
      - kind: unit
        ref: "app/src/store/repository.test.js#answers 'has-child' before the Sheet code rule is read"
        status: pass
    human_judgment: false
  - id: D2
    description: "The page offers Save as new version alone on a version with a child, and both saves on one with no batch and no child"
    requirement: CLASH-03
    verification:
      - kind: automated_ui
        ref: "app/src/ui/RecipePage.stalePen.test.jsx#a version with a child offers no Save over (CLASH-03)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A stale page whose version gained a child meets the refusal with the existing words, the pen open and the typed ink kept"
    requirement: CLASH-03
    verification:
      - kind: automated_ui
        ref: "app/src/ui/RecipePage.stalePen.test.jsx#cannot save over a version that gained a child since its page read it"
        status: pass
    human_judgment: false

duration: 6min
completed: 2026-12-16
status: complete
---

# Phase 17 Plan 17: Version with a child is fixed on the device Summary

**The device now holds the child half of CLASH-03: putVersionChecked refuses a Save over of a version another version names as parent ('has-child'), and RecipePage offers Save over only when the version has no batch and no child.**

## Performance

- **Duration:** about 6 min
- **Completed:** 2026-12-16T11:26:25Z
- **Tasks:** 2
- **Files modified:** 4 (two source, two test)

## Accomplishments

- `putVersionChecked` (app/src/store/repository.js) throws `VersionChangedError(version.id, 'has-child')` when any stored version has `parentVersionId` equal to the version's id. It sits after the 'has-batch' check, before 'changed' and before the Sheet code rule, in the same transaction, so nothing is written.
- `canSaveOver` in RecipePage.jsx is `batches.length === 0` and no version in `versions` names this one as parent. A version with a child offers Save as new version alone, as a churned one does.
- The pen needed no change: `useVersionPen` already announces VERSION_CHANGED_STATUS for any reason other than 'has-batch' and keeps the pen open. No new words ship; `useVersionPen.js` is untouched.
- Tests: two in repository.test.js (refusal writes nothing; refusal comes before the Sheet code rule), three in RecipePage.stalePen.test.jsx (no Save over with a child; Save over still offered with no child; two-tab stale pen keeps its ink and says VERSION_CHANGED_STATUS).

## Task Commits

1. **Task 1: A version with a child offers no Save over, and the store refuses one** - `ef7be214` (fix)
2. **Task 2: A page that read the version before its child arrived keeps the pen and says why** - `b925ae15` (test)

## Files Created/Modified

- `app/src/store/repository.js` - the 'has-child' refusal and its comment
- `app/src/store/repository.test.js` - two tests beside the 'has-batch' ones
- `app/src/ui/RecipePage.jsx` - canSaveOver reads no batch and no child; comment updated
- `app/src/ui/RecipePage.stalePen.test.jsx` - page-level and two-tab tests

## Decisions Made

None beyond the plan: the refused Save over reuses VERSION_CHANGED_STATUS.

## Deviations from Plan

**1. [Rule 3 - Blocking] Page-level test placed in RecipePage.stalePen.test.jsx, not RecipePage.test.jsx**
- **Found during:** Task 1
- **Issue:** The plan asks for a RecipePage.test.jsx test that mounts a page over a mocked repository. That file runs in the node environment, stubs `repository` as `{}` and only renders VersionRow through `renderToStaticMarkup`; it cannot mount RecipePage and compute canSaveOver from versions.
- **Fix:** The test mounts the real page over the fake-indexeddb store in RecipePage.stalePen.test.jsx (jsdom), the file Task 2 already owned. RecipePage.test.jsx is unchanged. I confirmed the test fails with the old `canSaveOver = batches.length === 0` and passes with the new one.
- **Files modified:** app/src/ui/RecipePage.stalePen.test.jsx
- **Committed in:** ef7be214

**Total deviations:** 1 (Rule 3). **Impact:** none on behaviour; the same assertion lives in a file that can run it.

## Issues Encountered

None.

## Verification

- Full suite `npm --prefix app test`: 194 files, 6439 tests, all passing (baseline 6434; +5 new). This includes `app/src/ui/tabindex-scan.test.js`.
- Acceptance greps: `VersionChangedError(version.id, 'has-child')` in repository.js = 1; `parentVersionId === version.id` in RecipePage.jsx = 1; `has-child` in the stalePen test = 1; numstat shows 0 lines removed in the test files; `git diff HEAD -- app/src/ui/useVersionPen.js` is empty.

## Known Stubs

None.

## Threat Flags

None. T-17-54 is mitigated as planned: the refusal runs inside the write transaction, the page does not offer Save over, and tests cover the store, the page and two tabs.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Main is safe to deploy once this wave lands: a version with a child stops offering Save over and nothing is sent. The VersionChangedError doc comment in app/src/domain/firstVersion.js gaining 'has-child' stays with plan 17-01, which owns that file in this wave.

## Self-Check: PASSED

Files above exist; commits ef7be214 and b925ae15 are ancestors of HEAD.
