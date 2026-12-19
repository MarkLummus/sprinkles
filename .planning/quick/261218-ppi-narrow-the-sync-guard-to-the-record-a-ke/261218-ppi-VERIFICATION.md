---
phase: quick-261218-ppi
verified: 2026-12-18T19:15:00Z
status: human_needed
score: 9/9 must-haves verified in code and tests; 0 verified in a browser or on the iPad
covered_files:
  - .planning/quick/261218-ppi-narrow-the-sync-guard-to-the-record-a-ke/261218-ppi-PLAN.md
  - .planning/quick/261218-ppi-narrow-the-sync-guard-to-the-record-a-ke/261218-ppi-SUMMARY.md
  - app/src/router.jsx
  - app/src/store/repository.js
  - app/src/ui/EditRoute.jsx
  - app/src/ui/RecipePage.jsx
  - app/src/ui/openPens.js
covered_digest: "v4:sha256:c180a71ee4bc72d85dbad5ae1649034f76df480537ced2880f0e58a6f18328e2"
behavior_unverified: 0
human_verification:
  - test: "Open a Next version pen on one device, rename the recipe on a second device, run sync, then Cancel the pen"
    expected: "Typed words stay, no pen sentence, the store holds the new name at once; after Cancel the page shows the new name with 'Updated from another device.'"
    why_human: "Tested only against a fake-IndexedDB engine in Vitest and, by the executor's claim, in WebKit and Chrome on its worktree. Not re-run on main and never seen on the iPad."
  - test: "Open Edit of a first version, record a batch on a second device, sync, then press Save"
    expected: "Save is refused with the existing EDIT_HAS_BATCH words; only Cancel remains"
    why_human: "This is the accepted cost of the narrowing. The words and the screen state were not looked at."
---

# Quick 261218-ppi: narrow the sync guard. Verification report

**Goal:** Hold only a change to the very record a kept draft or open pen edits. Do not build the "say so" half.
**Verified:** 2026-12-18, on `main` at 57a66d40 (task commits 67d0d6c2, 5890dde7, bd4b9b81, 2bc0540f, f620c43b; base cd1e682f).
**Status:** human_needed. The code and the tests achieve the narrowing. Nothing was seen in a browser or on a device by this check.
**Re-verification:** No.

## Result per kind

The guard is now a set of `tbl:id` strings. `isGuarded` (`app/src/store/repository.js`) is `guard.has(metaKey(tbl, body.id))` after the object check. The key form is `${tbl}:${id}` in `metaKey` (repository.js line 77) and in `penKey` (openPens.js). The Web Lock name is `sprinkles-pen:` plus the key, and `devicePenVersionIds` strips the prefix, so a key from another tab comes back as the same `tbl:id` string. `central/sync.js` `guarded()` and `DeviceState.jsx` only pass the set along and never read a key.

| Kind | Key made by the kept draft (`draftGuardKeys`, repository.js 117-125) | Key made by the open pen | Matches what `isGuarded` tests | Status |
|---|---|---|---|---|
| plan (Next version) | `versions:<versionId>` | router `penKey('versions', versionId)` while `penOpen` and no amend batch | yes | VERIFIED |
| record (Record batch) | `versions:<versionId>` | same router key (the amend batch id is null for a record pen, since `onPenOpenChange` gets the batch id only when `openPen === 'amend'`) | yes | VERIFIED |
| amend (Correct, Record a tasting) | `batches:<amendingBatchId>` only | router `penKey('batches', amendingBatchId)` (RecipePage passes the id as a second argument) | yes | VERIFIED |
| edit (Edit of a first version) | `versions:<versionId>` plus `recipes:<recipeId>` read from the stored version | EditRoute registers `versions:<versionId>` and `recipes:<recipeId>` | yes | VERIFIED |
| Rename form | none (not a draft) | router `penKey('recipes', recipeId)` while `renaming` | yes | VERIFIED |
| create | `versions:<versionId>` of a version that is not stored and cannot arrive, so nothing is held | none | yes, nothing held | VERIFIED |
| unknown kind, or amend with a non-string batch id | falls back to `versions:<versionId>` | none | yes | VERIFIED |
| never guard-held: new batch, another batch of the version, a rename with no edit draft, pen or Rename form | no key is made for them | none | `isGuarded` returns false | VERIFIED |

Paths the tests could miss, each checked in the code and found covered:
- A draft row of each kind with no pen open: seam tests `saveDraft` rows of kind plan, record, amend, edit, create, `mystery`, and amend with a null batch id, each with `openPens: new Set()` (sync-apply.test.js 1394-1560).
- A pen with no draft row: the same describe gives each kind as literal keys with no draft saved.
- The unknown-kind fallback: pinned by the `mystery` and null-batch-id cases.
- `applySent` follows the same keys: it calls the same `isGuarded`. Tests hold a merged batch answer under `batches:<id>`, apply it under `versions:<its version>` or a kept plan draft, and hold a late version answer under `versions:<id>` and apply it under `recipes:<id>`.
- `applyHeld` and `retrySetAside` go through the same `landItems` and `isGuarded`, so they follow the same keys.
- The pen-registration side: while the pen is open the recipe page registers one key, and each registration is let go only after `flushAllKeptDrafts()` settles (Q5 kept in both router effects and in EditRoute).
- Other readers of the sets: the pen registry never reads a key, so nothing else assumed a bare version id. No remaining comment in `app/src` states the old rule.

## Unchanged things, checked

- `heldFor` 'waiting' and 'batch', the checked saves, `PEN_NOTICE`, `applyHeld` on Save or Cancel: no line of them is in the diff. `decidePulled` takes `guarded` as a boolean as before; only a doc comment and one test title changed in `mergeApply`.
- The diff of `app/` is exactly the 13 files the plan lists. No `.css` file changed. No line adding or removing a NOTICE, STATUS or other on-screen constant (the only grep hits are a comment naming `EDIT_HAS_BATCH` and test lines for `UPDATED_NOTICE`). No file for the bar or the This device page changed.
- `17-RECORD.md`: one line changed (1 insertion, 1 deletion). The inserted sentence names the three `as-built` rows and `decide-sync-change-held-behind-kept-draft` `narrow-and-say`, and says the words for the bar and This device wait for Sid's board. Nothing else in the file changed.
- The "say so" half is not built.

## Do the new tests fail against the old rule?

Yes, measured. I extracted `main`, put back the base (cd1e682f) versions of `repository.js`, `openPens.js`, `router.jsx`, `RecipePage.jsx`, `EditRoute.jsx` and `mergeApply.js` in a scratch copy, and ran the new tests there. The scratch copy was outside the repo and was not committed. Result: 6 files failed, 40 tests failed, 207 passed. Failures include every per-kind seam test (plan, pen as `versions:`, record, amend draft, amend pen, edit draft, edit route keys, Rename, the three `applySent` cases), the registration tests for the amend pen, the Next version pen and Rename, and the real-engine rename-under-a-pen test (the store still read the old name). They fail on applied or held lists and registered keys, which is what the executor's red-run claim says.

The same eight files on main: 8 passed, 287 tests passed (sync-apply, useSyncNotice, central/sync, sync-ladder, DeviceState, EditRoute.syncNotice, openPens, mergeApply).

## Weakened or deleted tests

None found. No `.skip`, `.only` or `.todo` in the six touched test files. `it` counts: sync-apply 92 to 105, useSyncNotice 30 to 32, the other four unchanged. `expect` counts rose or stayed equal in every file. Removed `it(...)` lines in sync-apply.test.js are retitles of tests that stay (the K28 amend case, the "holds" case, the A25 cases, the Rename cases), with the bare version id in their pens changed to the matching key. The "holds" case was rewritten to the narrow rule on purpose and still asserts that the version is held.

## Requirements

SYNC-06 and `decide-sync-change-held-behind-kept-draft`: satisfied in code for the narrowing half. The "say so" half is out of scope by the task.

## Found nothing blocking

No anti-pattern, no stub, no debt marker (TBD, FIXME, XXX) introduced by the diff in the files read.

## What remains unverified

The orchestrator measured the suite (213 files, 7189 tests) and the build on main. I did not re-run them. I did not run the walk, a browser, a preview, a build or a server. These stay unverified:
1. The executor's claim that `--pens` and `--two-tabs` ended WALK PASS in WebKit and Chrome is from its worktree and was not re-run on main.
2. Nothing was seen on the iPad or in Safari. The Web Lock key carried between two real tabs (`sprinkles-pen:versions:<id>` read back by another tab) is covered only by the executor's walk and by unit tests with a fake lock.
3. What Mark sees under the accepted consequence (a new batch landing while an Edit or a Next version pen is open): Save refused with the existing `EDIT_HAS_BATCH` words. The code path and words exist; the screen state was not looked at.
4. Closed quick task 261216-tsu's cancel probe now reads NOT HELD for its Rename case by design; it was not run.

## Gaps

None.

---

_Verified: 2026-12-18_
_Verifier: Claude (gsd-verifier)_
