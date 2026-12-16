---
phase: 17-changes-travel-between-the-devices
plan: 12
subsystem: ui
tags: [sync, notices, open-pens, page-notice, recipe-page, edit-route, sketch-021]
status: complete

requires:
  - phase: 17-09
    provides: openPens.js (registerOpenPen), the device state's sync and run, the Rename caller's checked save
  - phase: 17-10
    provides: the Shell raising storeRevision when sync.applied.revision rises
  - phase: 17-08
    provides: the engine's applied state (revision, recipeIds, keptRecipeIds, heldRecipeIds)
provides:
  - "useSyncNotice.js: the three sentences of notices.html and the hook that says them once per rise and raises the page revision"
  - "RecipePageForRoute registers its version while a pen or Rename is open and reads the page again only with neither open"
  - "RecipeBand reports Rename through onRenamingChange (RecipePage passes it up)"
  - "EditRoute registers its version while mounted and speaks through CreationPage's own page notice"
affects: [17-13, 17-16]

requirements-completed: [SYNC-06, CLASH-02, CLASH-03]

actuals:
  tokens: 36000
  tasks: 3
  commits: 3
plan_head_before: 92a74c7653521f908e2af7a7e6fd2b6bfd095df0
plan_head_after: 71ddfb16cfb0a9abcdb7e52fc800131af48a2d6a

key-files:
  created:
    - app/src/ui/useSyncNotice.js
    - app/src/ui/useSyncNotice.test.jsx
    - app/src/ui/EditRoute.syncNotice.test.jsx
  modified:
    - app/src/router.jsx
    - app/src/ui/RecipeBand.jsx
    - app/src/ui/RecipePage.jsx
    - app/src/ui/EditRoute.jsx
    - app/src/ui/RecipePage.test.jsx

key-decisions:
  - "One sentence per rise, by keptRecipeIds, then heldRecipeIds, then recipeIds; the page is read again whenever recipeIds (or a kept copy with no pen open) names the recipe, whichever sentence was said"
  - "A mark, not a refresh, for a rise under a pen or Rename: the page is read again once, with 'Updated from another device.', when the pen closes; the mark names its recipe so a page that moved on does not spend it"
  - "A pen's registration is let go after flushAllKeptDrafts() settles, and RecipePage puts a pen's Cancel delete where that flush looks (see deviation 1)"

duration: about 60 min
completed: 2026-12-16
---

# Phase 17 Plan 12: The sync notices and the open pens Summary

**A change pulled from another device is told on the recipe page it concerns in the board's three sentences; the page is read again only when no pen and no Rename is open; a pen, a Rename and the edit route each hold their version against a pull until their close has finished writing.**

## What was built

- **`app/src/ui/useSyncNotice.js`.** `useSyncNotice({ recipeId, penOpen, announce })` reads `sync.applied` from the device state and, on each rise of its revision (the revision standing at mount raises nothing; a revision that falls, a new engine, is only taken as the new standing one), answers for the routed recipe. Sentences, exported as constants and taken from notices.html's Notes: `UPDATED_NOTICE` "Updated from another device.", `PEN_NOTICE` "Changed on another device. What you typed is kept; the change shows once you save or cancel.", `CLASH_NOTICE` "Changed on two devices. The last change was kept; the other is saved as a copy." One sentence per rise, by keptRecipeIds, then heldRecipeIds, then recipeIds (recipeIds says its sentence only with nothing open). The page revision is raised, with no pen open, when recipeIds or keptRecipeIds names the recipe; with a pen open, recipeIds only sets a mark for that recipe, and when the pen closes with the mark set the revision rises once and "Updated from another device." is said once. Nothing for another recipe. It returns the page revision.
- **`app/src/router.jsx`.** `RecipePageForRoute` holds `renaming` beside `penOpen`; while either is true it registers `versionId` with `registerOpenPen`, and the cleanup lets go only after `flushAllKeptDrafts()` settles. It calls `useSyncNotice` with `penOpen: penOpen || renaming` and `announcePageStatus` (the page's one notice), and the page revision joins RecipePage's key (`...::${pageRevision}`). The Import guard still rides `penOpen` alone.
- **`app/src/ui/RecipeBand.jsx` / `RecipePage.jsx`.** `onRenamingChange` (default no-op) is called from an effect on `renaming`, its cleanup saying false, and RecipePage passes it through to the band. `onPenOpenChange(derivePenState(...))` is unchanged (acceptance grep 1). 17-09's `onSave(next, filledFrom)` and `handleSaveRecipe(next, expected)` are untouched; `RecipePage.staleRename.test.jsx` passes unchanged.
- **`app/src/ui/EditRoute.jsx`.** Registers its version while mounted (released after the flush settles). Wraps `CreationPage` in a `PageNoticeContext` of its own: its registrar keeps CreationPage's announce in a ref and returns a release that clears the ref and calls the outer registrar's release, so the Shell still owns the notice. `useSyncNotice({ penOpen: true })` announces through the ref. No `PageStatus`, no import from the router file.
- **Tests.** `useSyncNotice.test.jsx` (30 tests): the sentences; every behaviour line of Task 2 at the hook level (nothing open, pen, amend pen with a held answer, Cancel, Rename, sibling version, kept draft, kept, recipeIds only, the four list pairs, other recipe, same revision twice, mount revision, no provider); the real page (tracer: the page re-mounts on the store's newer record and the one `.page-status` reads "Updated from another device."; a pen holds its version and keeps the typed words; the pen sentence in the one notice; Q5 with a deferred flush; Rename open with a half-typed name); and a real engine with a second device through fake-central (a pulled rename shows with nothing open; a pulled rename is held under Rename and lands on close; a pulled rename held under a Next version pen lands only after the Cancel's draft delete has landed). `EditRoute.syncNotice.test.jsx` (9 tests).

## Task commits

1. **Task 1 (tracer): a pulled change to the open recipe refreshes the page and says so** - `73104922`. The tracer's `<verify>` is automated only (end-of-phase mode), so it was re-run after the commit; passing, expansion continued.
2. **Task 2: an open pen or Rename holds a pulled change, and the clash and pen notices** - `7895c83d`.
3. **Task 3: the edit route holds its version and speaks through its own notice** - `71ddfb16`.

## Deviations from Plan

**1. [Rule 1 - Bug] The plan's Q5 premise does not hold at HEAD for a pen's Cancel; fixed inside this plan's files.**
- **Found during:** Task 2 (a real-engine test with the Cancel's delete slowed).
- **Issue:** the plan says `flushAllKeptDrafts()` waits for a Cancel's draft delete (useKeptDraft.js lines 36-58 and 208). It waits for the writer's newest write (`inflightRef`) and for a final discard's end (a creation's or an edit's Cancel), but not for a pen's plain discard (`discardDraft()` with `final` false, which never touches `endedRef` or `endWaitRef`). So the registration was let go with the delete still out, `applyHeld` ran first, found the draft, held the change again, and nothing re-applied it: the page kept the old recipe after Cancel (the test saw "held applied" before "draft deleted" and the old name).
- **Fix:** in `RecipePage.jsx`'s own `discardDraft` wrapper the delete promise is chained into `draftWriter.inflightRef` (cleared when it lands), so the flush the router waits on includes a pen's Cancel delete. `useKeptDraft.js` is not changed. The real-engine test now sees "draft deleted" before "held applied" and the new name after Cancel.
- **Files modified:** `app/src/ui/RecipePage.jsx` (in the plan's files_modified).
- **Commit:** 7895c83d.
- Note: with the delete issued at the Cancel click and the unregister a render later, an IndexedDB reader would normally queue behind the delete anyway; the fix makes it a guarantee rather than a timing, and the test slows the delete's start to prove it.

**2. [Rule 3 - moved pin] `app/src/ui/RecipePage.test.jsx` (not in files_modified).** The source-scan pin on the key (`key={`${recipeId}::${versionId}::${batchId ?? ''}`}`) now reads `...::${pageRevision}`; the line carries a comment saying plan 17-12 moved it. No other assertion moved. Commit 7895c83d.

**3. EditRoute flushes before it unregisters (not spelled out in Task 3).** Task 3 says "register the open pen on mount". The edit route's Cancel is a final discard whose delete the flush does wait for, so the same release-after-flush as the page (Q5) keeps a held change from meeting the draft the Cancel is still deleting. A test waits for the release after unmount.

**4. No test file beyond the two the plan names.** The three real-engine tests live in `useSyncNotice.test.jsx`, which therefore replaces the app repository with a per-case proxy (the pattern of `RecipePage.staleRename.test.jsx`).

Total deviations: 4 (one real bug in the plan's premise, one moved pin, two small additions). No behaviour line was changed.

## Executor notes and dispositions recorded

The plan's "Review Dispositions Ledger" (rounds 1, 2, 4, 5 and the second pass of 2026-12-16) holds no separate "Executor note" section; each ledger row is built as its truth and behaviour line state:

- K64: `onRenamingChange` through RecipeBand and RecipePage, the router registers while Rename is open, the Import guard unchanged (acceptance grep 1), T-17-61 proven with a half-typed name, also against a real engine.
- K67/E26: EditRoute's registrar and ref; one `.page-status`; no router import; no `PageStatus` (tests read the source).
- C19: the kept branch raises the revision with no pen open.
- X48/K49, E11/K50, K66, K69: plan 17-08's and 17-09's, relied on (a pen's registration is a Web Lock, a hold-only run puts the recipe in heldRecipeIds, a cleared kept row is in no list, keptRecipeIds comes from the answer's keptIds); the hook says nothing for a recipe in no list.
- R2/K28 (round 2 HIGH): the amend-pen held answer is a named test (pen sentence once, no re-mount; then the applied answer says "Updated from another device." once).
- K65, K68, E25: refresh mark; pen sentence for every heldRecipeIds case; late kept row announced as "Updated from another device." (flagged, rides plan 17-16's look row).
- Q5: see deviation 1.
- Rounds 4/5 (recheck item 5): heldRecipeIds is a guard hold only; the recipeIds-only case says "Updated from another device." with no pen sentence; the one-sentence order and the four list pairs are named tests.
- F1 (second pass): RecipeBand and RecipePage read as 17-09 left them; `onSave`'s second argument and `handleSaveRecipe`'s `expected` kept; `RecipePage.staleRename.test.jsx` passes unchanged.
- DS31 (accepted): the page's folds and scroll reset on a re-read; DS29 and N37 rejected by Bishop, nothing built.

## 17-09's uncaught mutation

17-09 named one mutation no test caught: building the amend on the page's list instead of the batch the pen opened from, because the page did not re-read its batches while a pen was open. This plan does not make the page re-read under an open pen; it does the opposite (a rise under a pen only marks the page, and the held change waits behind the registration). So the page's list and the pen's batch still cannot differ in a test, and the mutation is still not caught. A page re-read is only reachable with no pen open, where the amend pen is not open to build from. No test is added for it.

## Verification

- Task 1 verify (`useSyncNotice.test.jsx`, `RecipePage.shell.test.js`, plus the tabindex scan): 3 files, 164 tests passing. Tasks 2 and 3 verify (`npx vitest run src/ui`): 106 files, 3112 tests passing, tabindex and markup scans included.
- Full suite once, `npm --prefix app test`: **212 files, 7096 tests, all passing** (baseline 210 files, 7057 tests: +2 files, +39 tests). Output in `/private/tmp/claude-501/s/457082030324/scratchpad/full-17-12.txt`. The one-off `first-copy-start.test.js` failure did not appear.
- Acceptance greps: "Updated from another device." in useSyncNotice.js 1; `useSyncNotice` in router.jsx 2; the pen sentence's tail in useSyncNotice.js 1; `onRenamingChange` in RecipeBand.jsx 4; `onPenOpenChange(derivePenState` in RecipePage.jsx 1; `registerOpenPen` in EditRoute.jsx 2; router import in EditRoute.jsx 0; `PageStatus` in EditRoute.jsx 0.
- Mutations tried and caught: unregister at once with no flush (the Q5 test); Rename not counted for the hook, not registered, or never reported by the band (the Rename tests); a refresh under a pen (five tests); held said before kept (six tests); no registration in EditRoute, the announce ref never kept, the outer registrar not called, no notice call in EditRoute (each caught); the page revision out of RecipePage's key (the tracer). The router's flush removed from a real-engine run is what showed deviation 1 before its fix.

## Known gaps

- **Not looked at in a browser.** No Vite or preview server was started; jsdom has no layout. The notices use the page's existing notice (same card, same place, same 5 seconds, as the board's Notes say), so no CSS or layout changed. The words are pinned by exact-string tests against notices.html's Notes.
- A Save from a pen that is closing while a sibling's change is marked reads the page again and says "Updated from another device." on the page notice, which can replace the Save's own status ("Version saved." and the like) in the same breath. The board says after Save or Cancel the page says "Updated from another device." again, so this follows it; if the replaced status matters it is a look-row item for plan 17-16.
- The registration is let go only when the flush settles; a flush that never settles (an IndexedDB write that hangs) would leave the pen registered and its Web Lock held. The flush itself is bounded to five rounds; a hung write is not defended against here.
- Nothing calls `run` yet (plans 17-11 and 17-13), so on a deployed build these notices cannot fire from a real pull; the real-engine tests prove the path.

## Known Stubs

None.

## Threat Flags

None. T-17-32 and T-17-61 are mitigated and tested (no re-mount under a pen or Rename; a half-typed Rename is kept, also against a real engine). The only new surface is the Web Lock `sprinkles-pen:<versionId>` taken while a pen, Rename or the edit route is open (plan 17-09's module, this origin only).

## Deploy

Main is safe to deploy once this lands. A deployed build now takes a shared Web Lock `sprinkles-pen:<versionId>` while a version pen, a batch pen, a Rename or the edit route is open (on any device, joined or not; it holds nothing back on a device with no pull) and lets go of it after the close has finished writing. On a joined device a change pulled for the recipe on screen would now show with "Updated from another device.", wait behind an open pen with the pen sentence, or say the clash sentence; nothing calls `run` yet, so no change arrives and none of these can fire in the deployed build before plans 17-11 and 17-13. A default build and a device with no copy are unchanged.

## Self-Check: PASSED

- FOUND: app/src/ui/useSyncNotice.js, useSyncNotice.test.jsx, EditRoute.syncNotice.test.jsx, router.jsx, RecipeBand.jsx, RecipePage.jsx, EditRoute.jsx, RecipePage.test.jsx.
- FOUND commits (ancestors of HEAD): 73104922, 7895c83d, 71ddfb16.
- Full suite: 212 files, 7096 tests passing.
