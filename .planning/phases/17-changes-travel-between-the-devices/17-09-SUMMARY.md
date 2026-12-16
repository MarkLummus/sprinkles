---
phase: 17-changes-travel-between-the-devices
plan: 09
subsystem: ui
tags: [sync, device-state, open-pens, web-locks, checked-saves, a25, f1, k50, k48]
status: complete

requires:
  - phase: 17-08
    provides: createSync (the engine) with run, applyHeld, getState, subscribe, reread, dispose
  - phase: 17-19
    provides: repository.saveBatch and saveRecipe with { expected }, openPens read as a function at each record's decision
provides:
  - "openPens.js: registerOpenPen, openPenVersionIds, devicePenVersionIds, subscribeOpenPens (one shared Web Lock per open pen)"
  - "DeviceStateProvider makes one engine per mount; the device state carries sync and run"
  - "the amend save checked against the batch its pen opened from; the page shows the batch as stored"
  - "the Rename save checked against the recipe its form was filled from; the band shows the recipe as stored"
affects: [17-10, 17-11, 17-12, 17-13]

requirements-completed: [SYNC-05, SYNC-06]

actuals:
  tokens: 31000
  tasks: 3
  commits: 5
plan_head_before: bb40377ad75fbee9fc27145c5bfedc163dad0e4a
plan_head_after: 9f9a73182be06868ee2b93b64cb599c694bd896a

key-files:
  created:
    - app/src/ui/openPens.js
    - app/src/ui/openPens.test.js
    - app/src/ui/DeviceState.test.jsx
    - app/src/ui/RecipePage.staleBatchPen.test.jsx
    - app/src/ui/RecipePage.staleRename.test.jsx
  modified:
    - app/src/ui/DeviceState.jsx
    - app/src/ui/deviceStateContext.js
    - app/src/ui/useBatchRecording.js
    - app/src/ui/RecipeBand.jsx
    - app/src/ui/RecipePage.jsx
    - app/src/ui/RecipePage.shell.test.js

key-decisions:
  - "The engine is made in the provider's render (held in a ref) and given back by a microtask-deferred dispose, so StrictMode's simulated unmount does not dispose the engine the mount keeps"
  - "known turns true when the provider's own engine.reread() resolves (the engine exposes no first-read flag); the engine's own read at creation is overtaken by it"
  - "A lock this tab has let go of but that still lists is subtracted from the lock list, so a pen's close applies its held change at once"

duration: about 40 min
completed: 2026-12-16
---

# Phase 17 Plan 09: The engine inside the device state, the open pens, the checked amend and Rename Summary

**The provider runs one sync engine per mount and the device state carries its state and a run; each open pen holds a shared Web Lock so every tab's pens guard a pull; a pen that closes applies what it held; and an amend and a Rename save with the record they were read from as `expected`.**

## What was built

- **`app/src/ui/openPens.js`** (imports nothing). `registerOpenPen(versionId)` puts the id in this tab's set and tells the listeners before it asks for the Web Lock `sprinkles-pen:<id>` (shared mode, one per id, held until the last unregister); it returns its own unregister, a second call does nothing. `openPenVersionIds()` answers a copy of this tab's set. `devicePenVersionIds()` joins it with every held `sprinkles-pen:` lock from `navigator.locks.query()`; with no `navigator.locks`, or a failed query, it answers this tab's set. `subscribeOpenPens(listener)` returns its unsubscribe.
- **`app/src/ui/DeviceState.jsx`.** One `createSync({ repository, client, openPens: devicePenVersionIds, tabPens: openPenVersionIds })` per mount, in a ref; its state is read through `useSyncExternalStore` with a server snapshot (the engine's first state). The value gains `sync` and `run(reason)`; `waiting` is the engine's (the provider's own recount is gone); `known` is the open check's answer and the engine's first read; `behind` is the open check's or `sync.behind`. The open-time check is as before. A subscription to `subscribeOpenPens` calls `engine.applyHeld()` when an id leaves the set (never `repository.applyHeld`). The engine is disposed once, after the last unmount.
- **`app/src/ui/deviceStateContext.js`.** `NO_PROVIDER` gains `sync: null` and `run: null`, with the reason in its comment.
- **`app/src/ui/useBatchRecording.js`.** A ref holds the batch the amend pen opened from (set in `handleStartAmending`, and in `restoreRecord` from the page's list for a kept amend draft; cleared on a new recording, Cancel and a finished save). The amend record is built with `completeRecord` on that batch and saved with `repository.saveBatch(record, { expected })`; when the save resolves the list takes `repository.getBatch(record.id)` (falling back to the record if the read fails). The new-batch branch, the status line, the draft handling and the save lock are as they were; no word added.
- **`app/src/ui/RecipeBand.jsx` / `RecipePage.jsx`.** The band keeps the recipe its form was filled from (at mount and at each Rename opening) and calls `onSave(renamedRecipe(thatRecipe, fields), thatRecipe)`; `handleSaveRecipe(next, expected)` saves with `{ expected }`, reads the recipe back with `repository.getRecipe(next.id)` and sets the page's recipe to it. No word added.

## Verification

- Full suite once, `npm --prefix app test`: **209 files, 7017 tests, all passing** (baseline 205 files, 6984 tests: +4 files, +33 tests).
- Task 1 verify (DeviceState, Shell.behind, ThisDevicePage, hosting-repo, tabindex-scan, openPens): passing. Task 3 verify (the nine files named): 9 files, 315 tests passing.
- Acceptance greps: `createSync` in DeviceState.jsx 2; ui modules importing `../central/` other than DeviceState.jsx, FirstCopyPanel.jsx and tests 0; imports in openPens.js 0; `repository.applyHeld` in DeviceState.jsx 0; `sprinkles-pen:` in openPens.js 1; "a pen opened after the guard's read" in DeviceState.test.jsx 1; `tabPens` in DeviceState.jsx 2; `expected` in useBatchRecording.js 2, `getBatch` 1; `expected` in RecipePage.jsx 3, `getRecipe` 1; "a Rename saved from a form opened before a pull landed" 1.
- Mutations tried and caught: `tabPens` made empty (fails the A25 test only); the pen-close `applyHeld` removed (fails both held-change tests); the dispose removed (fails X38); no `expected` on the amend (4 tests fail); no `getBatch` read back (1); no `expected` on Rename (3); the prop recipe in place of the form's (1); the opening not refreshing the form's recipe (1). One mutation is not caught: building the amend on the page's list instead of the pen's batch. At this HEAD the page's list is not re-read while a pen is open (plan 17-12 adds that), so the two batches cannot differ in a test yet.

## Deviations from Plan

**1. [Rule 3 - Blocking] Two source-scan pins in `app/src/ui/RecipePage.shell.test.js` moved (a file outside `files_modified`).**
- **Found during:** Task 3.
- **Issue:** the file counts `repository.saveBatch(record)` twice in useBatchRecording.js (the amend now reads `repository.saveBatch(record, { expected: amendedFrom })`), and lists `.getRecipe(` among the needles the shell must lack (the plan's own acceptance grep needs `getRecipe` in RecipePage.jsx).
- **Fix:** the first pin became one `saveBatch(record)` and one `saveBatch(record, { expected: amendedFrom })`; `.getRecipe(` left the shell's lacks list. Each carries a line saying plan 17-09 moved it, as the plan's last acceptance line allows for the single-argument pin. No assertion of any other test changed.
- **Commits:** 3d2700c5, 9f9a7318.

**2. Tasks 1 and 2 share the openPens.js commit.** The Web Lock half of openPens.js was written with the tab's set, so the first commit (c4792325) holds the whole module and DeviceState.test.jsx; the second (4c91b0e9) holds openPens.test.js.

**3. `known` is set from the provider's own `engine.reread()`.** The engine has no flag for its first read and a read that changes nothing makes no notify, so the provider calls `engine.reread()` once at mount and sets `counted` when it resolves (the engine's own read at creation is overtaken by it). Not a change to sync.js.

**4. A ghost-lock subtraction in `devicePenVersionIds` (not in the plan).** A lock this tab has let go of can still list for an instant after its callback's promise resolves; without a correction, the provider's `applyHeld` right after a pen's close could see its own lock and hold the change again. The module tracks the tab's own locks (granted, released, not yet gone) and takes them off the lock list's count, so another tab's lock on the same version still holds. Two tests.

## Known gaps

- A pen opened in another tab between the engine's lock query and the write is not held (the plan's flagged assumption, T-17-76); its save is the checked batch save, the checked Rename save or the built checked version save.
- StrictMode's double render of the provider: the count of engines made under StrictMode is 1 in the test at this React version, so no discarded engine leaks; this rests on the ref surviving the double render and is worth a glance if React changes.
- Nothing registers a pen yet (plan 17-12), so the pen-close path is only exercised by the tests' own `registerOpenPen`.
- The second-tab flags finding from plan 17-08 is untouched.
- No browser walk: nothing in this plan changes a word or a visual, and no Vite server was started.

## Known Stubs

None. `sync` and `run` are real; nothing reads them on screen until plans 17-10 to 17-12.

## Threat Flags

None. The only new surface is the Web Lock names `sprinkles-pen:<versionId>` (this origin only) and the engine made on a joined device, which makes no request on its own.

## Deploy

Main is safe to deploy once this lands. A deployed build on a device that has joined now makes the engine when the provider mounts: it reads the device's own counts and sync row once, listens to the store's change signal, opens the `sprinkles-sync` BroadcastChannel (nothing posts to it yet), and the open-time check asks `/api/state` once, as before. It sends no request on its own: nothing calls `run` before plan 17-11's Send now and plan 17-13's events. No pen registers until plan 17-12, so no Web Lock is taken. A default build and a device with no copy are unchanged (the provider is not mounted). The one change a maker can meet: an amend and a Rename now save with `expected`; on one device with no sync the stored record equals what the pen or form read, so they save as before, and two tabs of one device that changed the same batch now merge by part (as plan 17-19 built) instead of the later save writing its old parts back.

## Self-Check: PASSED

- FOUND: app/src/ui/openPens.js, openPens.test.js, DeviceState.jsx, DeviceState.test.jsx, deviceStateContext.js, useBatchRecording.js, RecipeBand.jsx, RecipePage.jsx, RecipePage.staleBatchPen.test.jsx, RecipePage.staleRename.test.jsx, RecipePage.shell.test.js.
- FOUND commits (ancestors of HEAD): c4792325, 4c91b0e9, 3d2700c5, d291827b, 9f9a7318.
- Full suite: 209 files, 7017 tests passing.
