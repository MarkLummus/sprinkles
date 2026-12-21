---
phase: quick-261220-pyf
verified: 2026-12-20T20:15:00Z
status: passed
score: 7/7 must-haves verified
covered_files:
  - ".planning/quick/261220-pyf-tabs-of-one-device-stay-in-step-phase-17-sync-bugs-bug-sync/261220-pyf-PLAN.md"
  - ".planning/quick/261220-pyf-tabs-of-one-device-stay-in-step-phase-17-sync-bugs-bug-sync/261220-pyf-SUMMARY.md"
  - "app/src/main.jsx"
  - "app/src/store/repository.js"
  - "app/src/ui/DeviceState.jsx"
  - "app/src/ui/openPens.js"
  - "app/src/ui/useSyncNotice.js"
covered_digest: "v4:sha256:d8502b4902581c222bcf7cb22d8d3a0ca5998a13ba459005778fbf687b4aa4f4"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "The other tab's page shows a Rename at once (two real windows; Split View on the iPad)"
    expected: "Right window's recipe page shows the new name within a second, no 'Updated from another device' sentence; its Rename field holds the new name"
    why_human: "Needs two real windows of one device"
  - test: "A Clear in one tab leaves the other tab's To look at"
    expected: "Right window drops the entry and reads '1 thing to look at' with no press"
    why_human: "Needs two real windows"
  - test: "Closing a window with an empty pen clears '1 change not shown' in the other window"
    expected: "After Command-W on the right window the left window reads 'Up to date' with no press"
    why_human: "Needs two real windows and real Web Locks lifecycle (a closed tab)"
---

# Quick 261220-pyf: Tabs of one device stay in step: Verification Report

**Goal:** An open recipe page and the This device page follow the other tabs of the same device; a Rename never erases another device's change without a kept copy and never files the device's own Rename as a clash; closing a window lets the other window's held change in.
**Verified:** 2026-12-20
**Status:** passed (the three two-window checks are deferred to Mark's List by the orchestrator)
**Re-verification:** No

## Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | bug-sync-clear-not-told-to-other-tab: a Clear in tab 1 drops the entry and count in tab 2, no run from tab 2 | VERIFIED | `clearEntry` calls `savedHere([])` (repository.js). `connectOtherTabs` onmessage calls listeners with `{ otherTab: true, recipeIds }`. DeviceState's store-change listener returns early for `otherTab`. ThisDevicePage two-tab test (asserts rows 2 to 1, lead "1 thing to look at", no new request after 1.3 s) passes. |
| 2 | bug-sync-other-tab-page-keeps-old-name: a Rename in tab 1 shows on tab 2's page at once, no notice; other-recipe saves leave the page alone; under a pen it shows after close | VERIFIED | `useSyncNotice` subscribes through `subscribeOtherTabs`, re-reads via `rereadRef.current()` (pyi's step), marks `ownStaleRef` under a pen, no sentence. RecipePage.otherTab tests (three) pass. |
| 3 | A pen or Rename in tab 2 is left as typed while tab 1 saves; page reads on close with no sentence; the pulled-change sentence is unchanged | VERIFIED | Same test file, pen case passes. `announce(UPDATED_NOTICE)` still only when `staleRef` named the recipe. |
| 4 | bug-sync-own-rename-filed-as-clash: a Rename from tab 2 goes out at the row's own rev; no copy, nothing under To look at | VERIFIED | RecipePage.otherTab test (tab 1 renames and sends via createSync, tab 2 renames, `waitingChanges` baseRev 2, `lookAtEntries()` empty, name stands) passes. |
| 5 | bug-p17-stale-rename-over-own-unsent-save: stale Rename over an own unsent Rename goes out as a clash and keeps the other device's recipe; own-base cases never clash | VERIFIED | `landItems` writes `pulled: true` only for a pulled recipe (not an answer). saveRecipe rule: `row.pulled === true && !sameRecord(expected, row.base)`. Dropped in applySent's guarded branch; applySent's setBase, applyFirstCopy and adopt write fresh rows. Four sync-apply tests pass: the bug (baseRev 1, incoming = pulled body, decideChange gives clash + keep), guard own sent base (row `toEqual` unchanged, baseRev 2), guard form read pulled (row unchanged), mark lifecycle. |
| 6 | bug-sync-closed-window-pen-keeps-change-held: closing window 2 lets window 1 apply the held change with no run, request or press | VERIFIED | `holdTabLock`/`whenAnotherTabCloses` in openPens.js over real Node lock manager; DeviceState effect waits on foreign pen entries then `engine.applyHeld()`. Closed-window test (held empties, stored V equals the change, no request after note) and unmount test pass. |
| 7 | Each fix has a test failing before it; full suite and both builds pass | VERIFIED | See Red checks below; full suite 216 files / 7293 tests pass; default and `SPRINKLES_CENTRAL=on` builds exit 0. |

**Score:** 7/7.

## Red checks (scratch worktree at each red commit, removed afterwards)

| Commit | Command filter | Result |
|--------|----------------|--------|
| d78ddaad (task 1 red) | `-t bug-sync-clear-not-told-to-other-tab` | 7 failed, 2 passed (never-connected and engine-writes guards) |
| eb2b7e50 (task 2 red) | the three ids | 5 failed, 3 passed (other-recipe guard, two store guards, as the plan allowed) |
| b2d3dc37 (task 3 red) | `-t bug-sync-closed-window-pen-keeps-change-held` | 8 failed |

These match the SUMMARY's counts. Each red commit touches only test files. All 28 id-named tests pass on HEAD. SUMMARY disclosed deviations are real: the importAll payload fix in `otherTabs.test.js` and the pending-after-abort assertions in the Task 3 tests sit in the fix commits. Neither weakens a failing-first claim (the red counts above were reproduced).

## Code checks asked for

| Check | Result |
|-------|--------|
| idb imported only by the seam | Only `app/src/store/db.js` imports `idb` (non-test). repository.js does not. Other tabs receive `{ type: 'saved', recipeIds }` only; posted message has no body or name (test asserts exact keys). |
| Stale-Rename rule never fires on the device's own base | The mark is dropped on every path that makes the base this device's (applySent guarded and setBase, applyFirstCopy, adopt). Guard tests: own sent base, and form that read the pulled recipe. Fired row drops `pulled`, so a second stale form does not fire again. |
| pyg intact | Retry timer slot in DeviceState (setTimeout sites unchanged by the diff); other-tab event returns before `runner.schedule()`, so it neither arms nor resets it. `signedOut` code in sync.js and DeviceState (line 311) untouched. |
| pyh intact | `sentClears` and `heldSeq` present in sync.js; sync.js not in the diff. |
| pyi intact | `rereadRef`, `versionId`, `holdKey`, `leftHoldRef`, `onReread` present; the diff only adds. The other-tab re-read and the pen-close re-read both call `rereadRef.current()`. |
| Locks and channels released; no timer added | `holdTabLock` returned release is the effect cleanup; `whenAnotherTabCloses` aborts its inner controller in `finally`; DeviceState loop aborts on cleanup; `subscribeOtherTabs` unsubscribes through the store-change unsubscribe. No `setTimeout` or `setInterval` added in openPens.js, repository.js or the diffs. The repository's single `sprinkles-store` channel is a module-lifetime singleton in main.jsx. |
| Only the plan's eleven app files changed | `git diff --name-only 96810ffc HEAD -- app` lists exactly the eleven files in the plan's `files_modified`. |
| Debt markers, `dangerouslySetInnerHTML` | None added. |

## Requirements

All five bug ids covered by truths 1 to 6.

## Anti-patterns

None found in the changed source files (no TBD/FIXME/XXX, no stubs).

## Notes (not gaps)

- Two undecided cases recorded in the SUMMARY (a Rename form open across the other tab's send, and the three-edit overlap where a pulled recipe is kept as a copy) are as the plan directed. Nothing is lost in either.
- A recipe row written before this build has no `pulled` mark, so the widened rule does not fire on it until its next pull. The SUMMARY records this; no live data depends on it.
- `connectOtherTabs` is only called in a central-store build, so the default build has no channel and these behaviours exist only there, as planned.

## Human Verification (deferred to Mark's List by the orchestrator; does not change the status)

1. **The other tab's page shows a Rename at once.** Two windows on one recipe (Split View on the iPad). Rename in the left. Expect: right window shows the new name within a second with no "Updated from another device" sentence; its Rename field holds the new name.
2. **A Clear in one tab leaves the other tab's To look at.** Two windows on This device with two entries. Clear one in the left. Expect: right window drops it and reads "1 thing to look at" with no press.
3. **Closing a window with an empty pen clears "1 change not shown" in the other window.** Open an empty Next version pen in the right window, send a change to that version from another device, press Check now in the left (reads "1 change not shown"), then close the right window (Command-W). Expect: left reads "Up to date" without a press.

---

_Verified: 2026-12-20_
_Verifier: Claude (gsd-verifier)_
