---
phase: 15-sprinkles-opens-with-no-connection
plan: 13
subsystem: ui
tags: [kept-draft, indexeddb, offline, flush, react-hooks]
requires: []
provides:
  - "flushAllKeptDrafts(): resolves true only when every mounted or just-unmounted writer's newest record is in the store"
  - "flushPendingDraft() returns Promise<boolean>, never rejects"
  - "endDraft(until?) takes the save's own promise"
affects: [15-07]
tech-stack:
  added: []
  patterns:
    - "chained in-flight write kept in a ref; answer is saveDraft's own result"
    - "module-level registry filled from useKeptDraft's pagehide effect (useDraftWriter stays effect-free)"
    - "generation counter plus bounded rounds (five) to drain typing during a flush"
key-files:
  created:
    - app/src/ui/useKeptDraft.flush.test.jsx
    - app/src/ui/CreationPage.flush.test.jsx
  modified:
    - app/src/ui/useKeptDraft.js
    - app/src/ui/CreationPage.jsx
key-decisions:
  - "saveDraft resolving anything but an explicit false counts as written (existing test fakes resolve undefined)"
  - "A save that rejects, or an end with no promise, answers false; only a save that resolved while the writer stays ended answers true"
  - "The generation is also raised when the persist effect clears a record, so a refused write is never put back over a draft that went clean"
requirements-completed: [OFFL-02]
status: complete
commits: 4
plan_head_before: d870b3f83ecdc325ab3b8750a6fc2eb6b1b0d7c4
plan_head_after: b8598ac394cc5e2790b227bff591d4288037b849
actuals:
  tokens: 8900
  tasks: 3
  commits: 4
duration: 5 min
completed: 2026-12-06
---

# Phase 15 Plan 13: Waitable kept-draft flush Summary

`flushAllKeptDrafts()` now tells the truth: it resolves true only when every kept draft's newest record is in the store, so plan 15-07's Update can trust it before the takeover and the reload.

This plan changes no screen and no word. It changes when a kept draft counts as written. Plan 15-07's Update depends on it.

## What changed

- **Chained writes (Task 1).** `useDraftWriter` keeps the write already out in `inflightRef`. Each write starts after the one before it settled. The flush's answer is `saveDraft`'s own result: true unless it resolved `false` (refused) or rejected (failed). A flush with nothing waiting returns the write already out, so a write the debounce or a hidden tab started a moment ago is never reported as done. The three ratchet texts in `useKeptDraft.js` (`repository.saveDraft(record)`, `setTimeout(flushPendingDraft, 250)`, the pagehide listener) each still appear once.
- **Registry and `flushAllKeptDrafts()` (Task 1, rounds in Task 2).** `useKeptDraft`'s pagehide effect adds the writer to a module-level `Set` and, on unmount, runs the final flush and keeps that promise in a second `Set` until it settles. `useDraftWriter` still declares no effect.
- **Retry (Task 2).** A refused or failed record goes back to waiting (to `pendingDraftRef`, or to `heldRef` while ended) unless the generation moved since the write began. The next flush, or Update pressed again, writes it with no new typing. The debounce is not rescheduled.
- **Drain (Task 2).** The persist effect raises a generation counter on every run (record or clear). `flushAllKeptDrafts()` runs up to five rounds, repeating while a generation moved, a writer came or went, or a record or write is still waiting. After five moving rounds it resolves false. The last check runs in the same continuation as the caller's `await`, with no task between.
- **Ended writers (Task 2).** `endDraft(until)` keeps a promise of the save's outcome; a final discard keeps its delete's. A flush while ended waits for it: true if the writer is still ended (save or delete succeeded); false if the save rejected or the end named no promise; the result of the write-back if the page gave the writer back (`resumeDraft`, or a failed delete's write-back).
- **CreationPage (Task 2).** Both saves (`saveFirstVersionOver`, `createRecipeWithVersion`) start in a deferred call, keep their promise, and pass it to `writer.endDraft(savePromise)` before awaiting it. Nothing else in the save paths changed.

## Tests

- `useKeptDraft.flush.test.jsx` (22 cases): every write is a promise the test settles by hand. Covers the write already out (true, false, rejected, no writer), chained writes, retry after refusal and after failure, never-backwards, a refused record not put back over a draft that went clean, drain in a second round, the five-round limit, ended by a save (succeeded, refused then written back, failed, no promise), ended by a final discard (delete succeeded and failed), unmount, and two writers.
- `CreationPage.flush.test.jsx` (1 case): the real page over fake-indexeddb with the creation save held by hand; a flush stays unresolved while Save is out and resolves true after it succeeded. Mutation-checked: with `endDraft()` called bare it fails.
- Two mutation checks on the writer: dropping the put-back fails the retry tests; dropping the generation guard fails the went-clean test.
- Full suite: 157 files, 5404 tests, all passing. `git diff --quiet ab9250d4 -- app/src/ui/RecipePage.shell.test.js` exits 0 (the ratchet test file is untouched).

No existing test had to change.

## Deviations from Plan

### Auto-added

**1. [Rule 2 - Missing critical] CreationPage save-in-progress test**
- **Found during:** Task 2
- **Issue:** The plan's behavior list asks that both saves pass their promise to `endDraft`, but a grep alone does not prove a flush waits for the save (T-15-43).
- **Fix:** Added `app/src/ui/CreationPage.flush.test.jsx` for the creation save. The edit save has the same shape and is covered by the grep (`endDraft(` with an argument appears twice) and the existing `EditFlow` tests.
- **Files modified:** `app/src/ui/CreationPage.flush.test.jsx` (new, not in the plan's file list)
- **Commit:** 24dd9301

**2. [Design choice within the plan] A rejected save answers false**
- **Found during:** Task 2
- **Issue:** The plan says a failed save's flush returns the write-back's result. In `CreationPage`'s catch path `resumeDraft` runs only after an awaited `getVersion` read, and never when the version was saved elsewhere, so a flush cannot wait for a write-back that may never come.
- **Fix:** A rejected `until` answers false at once if the writer is still ended; if the page has already resumed, the flush returns the write-back's result. False is the safe answer and a later flush retries.
- **Files modified:** `app/src/ui/useKeptDraft.js`

**Total deviations:** 2 (1 auto-added test, 1 clarified edge). **Impact:** none on scope; no screen or word changed.

## Known Stubs

None.

## Threat Flags

None. No new endpoint, auth path or schema; T-15-42 and T-15-43 are mitigated as planned.

## Deploy safety

Wave 1 is NOT safe to deploy to sprinkl.es because of plan 15-01. This plan on its own changes only when a kept draft counts as written.

## Self-Check: PASSED

- `app/src/ui/useKeptDraft.flush.test.jsx`, `app/src/ui/CreationPage.flush.test.jsx`, `app/src/ui/useKeptDraft.js`, `app/src/ui/CreationPage.jsx` exist.
- Commits e83ae2d0, 3c250e19, 24dd9301, b8598ac3 are on this branch.
- Acceptance: `export async function flushAllKeptDrafts` present once; `endDraft(` with an argument appears twice in `CreationPage.jsx`; `RecipePage.shell.test.js` unchanged since ab9250d4; full suite passes.
