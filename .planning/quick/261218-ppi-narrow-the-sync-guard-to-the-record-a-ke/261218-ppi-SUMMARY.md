---
phase: quick-261218-ppi
plan: 01
quick_id: 261218-ppi
subsystem: sync
tags: [sync, guard, drafts, pens, SYNC-06, WR-02]
status: complete
requirements: [SYNC-06, decide-sync-change-held-behind-kept-draft]
commits: 5
plan_head_before: cd1e682fdb1279911406a223aa51ac29dd28a471
plan_head_after: f620c43ba68ca768bc2310e2615a532b4373ba17
actuals:
  tokens: 60000
  tasks: 3
  commits: 5
key-files:
  modified:
    - app/src/store/repository.js
    - app/src/ui/openPens.js
    - app/src/router.jsx
    - app/src/ui/RecipePage.jsx
    - app/src/ui/EditRoute.jsx
    - app/src/domain/mergeApply.js
    - app/src/store/sync-apply.test.js
    - app/src/central/sync.test.js
    - app/tests/sync-ladder.test.js
    - app/src/ui/DeviceState.test.jsx
    - app/src/ui/useSyncNotice.test.jsx
    - app/src/ui/EditRoute.syncNotice.test.jsx
    - app/src/domain/mergeApply.test.js
    - .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md
---

# Phase quick-261218-ppi Plan 01: Narrow the sync guard to the record a draft or pen edits Summary

The sync guard is now a set of `tbl:id` record keys, and a kept draft or an open pen holds only the record it edits: a plan or record draft its version, an amend its batch, an edit its version and its recipe, an open Rename form its recipe, a create draft nothing. A new batch and a rename of another record land at once.

This is the narrowing half of Mark's answer `narrow-and-say` on `decide-sync-change-held-behind-kept-draft` (2026-12-18). The "say so" half (the bar and This device) waits for Sid's board; no word on screen, no stylesheet, no NOTICE or STATUS constant changed.

## What was built

- `app/src/store/repository.js`: `draftGuardKeys` turns each drafts row into keys by its kind (amend with a string `amendingBatchId` gives `batches:<id>`; edit gives `versions:<id>` and `recipes:<its recipe>`; every other row, an unknown kind and an amend row without a batch id included, gives `versions:<id>`). `isGuarded` tests the record's own key with `metaKey(tbl, body.id)`. The loop over a recipe's versions is gone. The open-pen sources (list, Set, function read at each decision, A25) are unchanged and now carry keys.
- `app/src/ui/openPens.js`: new `penKey(tbl, id)` (the `tbl:id` form); the registry stays opaque. `openPens.test.js` is unchanged.
- `app/src/router.jsx`: the recipe page registers `versions:<id>` while a Next version or Record batch pen is open, `batches:<id>` while an amend pen is open, and `recipes:<id>` while Rename is open. Each key is let go only after `flushAllKeptDrafts()` settles (Q5).
- `app/src/ui/RecipePage.jsx`: `onPenOpenChange(open, amendedBatchId)` passes the amended batch id as a second argument.
- `app/src/ui/EditRoute.jsx`: registers `versions:<id>` and `recipes:<id>` while mounted.
- Comments that stated the old rule were rewritten (repository.js, openPens.js, router.jsx, EditRoute.jsx, mergeApply.js); the title of one mergeApply test lost its example of a guarded new batch. 17-RECORD.md carries one inserted sentence recording Mark's four answers.

## Commits

| Hash | Subject |
|---|---|
| 67d0d6c2 | test(261218-ppi): pin the guard to the record a draft or pen edits |
| 5890dde7 | fix(261218-ppi): hold only the record a kept draft or open pen edits |
| bd4b9b81 | test(261218-ppi): an amend pen and the edit route register the records they edit |
| 2bc0540f | fix(261218-ppi): an amend pen holds its batch, the edit route its version and recipe |
| f620c43b | docs(261218-ppi): record Mark's answers on four sync rows; the guard comment names the record |

The tree between 5890dde7 and 2bc0540f is not a shippable state: the amend pen and the edit route still register the version key there, which the guard no longer matches, so an open amend pen or edit would hold nothing. Task 2's source commit closes it. Nothing was deployed or pushed, so no build of that interval exists outside this worktree.

## Verification

Suite (`npm --prefix app test`, the npm form worked in the worktree):

| Run | Test Files | Tests |
|---|---|---|
| before the first edit (`suite-before.txt`) | 213 passed | 7174 passed |
| after the last commit (`suite-after.txt`) | 213 passed | 7189 passed |

No full run failed. Saved RED runs, in `$TMPDIR/sprinkles-ppi` (`/var/folders/rs/11f8grj17lz9xdsd6dn_xzpw0000gn/T/sprinkles-ppi`):
- `red-1.txt`: 38 failed, 199 passed (237) over the five Task 1 test files; every failure an assertion on applied or held lists, stored bodies or registered keys; no import, syntax or reference error.
- `red-2.txt`: 2 failed, 39 passed (41); both on registered keys only.

Builds: `npm --prefix app run build` passed; the switch-on build (`SPRINKLES_CENTRAL=on`, into the scratch folder) passed.

Walk (17-sync-walk.mjs, switch-on bundle), last line of each run:

| Mode | Engine | Last line |
|---|---|---|
| --pens | webkit | WALK PASS 13 checks |
| --pens | chrome | WALK PASS 13 checks |
| --two-tabs | webkit | WALK PASS 18 checks |
| --two-tabs | chrome | WALK PASS 18 checks |

17-RECORD.md lists sync-pens at 26 checks and sync-two-tabs at 36; these are the two engines added together (13 + 13, 18 + 18). Bounds check against the base commit: exactly the 13 planned app files, no stylesheet, no NOTICE or STATUS constant. The `--pens` webkit and `--two-tabs` webkit runs were started in the same tool call by mistake rather than one after the other; both passed. No process of mine is left running.

## Deviations from Plan

**1. [Rule 1 - Bug in my own test] The amend registration test looked for Cancel in the wrong place.**
- Found during: Task 2 GREEN.
- Issue: the test committed in bd4b9b81 looked for the Cancel button in `form`, but the amend pen is `.batch-margin--pen`. The RED run had already failed on the first registered-key assertion, as intended.
- Fix: the selector was corrected and committed with the Task 2 source commit 2bc0540f, not with its test commit.
- Files modified: app/src/ui/useSyncNotice.test.jsx.

Otherwise the plan was executed as written. The scratch folder is under `$TMPDIR` (a `/var/folders` path), as the plan says, not under the session scratchpad.

## What is not verified in a browser

The walk's `--pens` and `--two-tabs` modes only exercise a change to a version under a Next version pen. The new behaviour for amend, edit, Rename, a new batch and a rename is covered by seam tests (sync-apply.test.js, sync.test.js, sync-ladder.test.js) and component tests (useSyncNotice.test.jsx, EditRoute.syncNotice.test.jsx) in jsdom with fake-indexeddb only. No device check was run.

## What Mark should know

1. A batch recorded on another device now lands at once even while an Edit of that first version is open or kept, and the Edit can then no longer be saved. It says so with the words it already has (EDIT_HAS_BATCH), and only Cancel remains. No new wording was added.
2. Likewise, while a Next version pen is open, a batch from another device makes "Save over this version" refuse with the words it already has; "Save as new version" still keeps what was typed.
3. Under an open pen, a rename or a new batch from another device is in the store at once and shows when the pen closes, with "Updated from another device."
4. What is held now is only a change to the very record a draft or pen edits. The bar and This device still say nothing about it: that half of the answer waits for Sid's board.
5. The closed quick task 261216-tsu's cancel probe now reads NOT HELD for its Rename case, by design: its Rename case pulls a version change under an open Rename form, which is let in on purpose now.

Held rows already stored (a new batch or a rename held behind a draft by the old build) land at the first `applyHeld` of the new build; no migration is needed.

## Threat flags

None. No new network endpoint, auth path or file access. Web Lock names now carry the table name beside the id (`sprinkles-pen:versions:<id>`); same origin and same maker (T-261218-ppi-05, accepted in the plan).

## Known Stubs

None.

## Self-Check: PASSED

Files above exist; the five commits are ancestors of HEAD (`git log cd1e682f..HEAD` lists them); the suite and the walks passed as recorded.
