---
phase: quick-261220-pyf
plan: 01
quick_id: 261220-pyf
subsystem: sync
tags: [sync, tabs, broadcastchannel, web-locks, recipe-page, phase-17]
status: complete
requires:
  - 261220-pyg
  - 261220-pyh
  - 261220-pyi
provides:
  - "repository.connectOtherTabs(channel): a maker write is told to the device's other tabs (ids only); their store-change listeners are called with { otherTab: true, recipeIds }"
  - "the recipe page reads again when another tab saves its recipe (through useSyncNotice's one re-read step), or once its pen or Rename closes"
  - "a recipe row's device-only pulled mark and saveRecipe's widened stale-form rule"
  - "a tab life lock (sprinkles-tab:<id>) and the watch that applies a held change when the window that held it goes"
affects:
  - app/src/store/repository.js
  - app/src/main.jsx
  - app/src/ui/DeviceState.jsx
  - app/src/ui/useSyncNotice.js
  - app/src/ui/openPens.js
key-files:
  created:
    - app/src/store/otherTabs.test.js
    - app/src/ui/RecipePage.otherTab.test.jsx
    - app/src/ui/DeviceState.closedWindow.test.jsx
  modified:
    - app/src/store/repository.js
    - app/src/main.jsx
    - app/src/ui/DeviceState.jsx
    - app/src/ui/useSyncNotice.js
    - app/src/ui/openPens.js
    - app/src/ui/ThisDevicePage.test.jsx
    - app/src/store/sync-apply.test.js
    - app/src/ui/openPens.test.js
decisions:
  - "Another tab's save re-reads the recipe page through rereadRef.current(), the one step pyi built, so focus is carried across it and onReread is told."
  - "The pulled mark is written only by a pull's apply of a recipe that is not a store answer; applySent's guarded branch drops it, and applySent's setBase, applyFirstCopy and adopt write fresh rows without it."
  - "An other-tab save never reaches DeviceState's runner (no schedule, so pyg's retry timer is neither armed nor reset)."
plan_head_before: 96810ffcf9afd10bf3b818763fb6b712e886cbfe
plan_head_after: df3a745e648ce7fcac3d4b7719bf72ba906357f0
actuals:
  tokens: 12200
  tasks: 3
  commits: 6
metrics:
  completed: 2026-12-20
---

# Phase quick-261220-pyf Plan 01: Tabs of one device stay in step Summary

The tabs and windows of one device now hear each other: a Save or a Clear in one tab is told to the others over a BroadcastChannel (ids only), an open recipe page follows the other tab's Rename, a stale Rename over the device's own unsent save keeps the other device's recipe as a copy, and closing a window lets the other window's held change in.

PYF_BASE: `96810ffcf9afd10bf3b818763fb6b712e886cbfe`

## Commits

| Task | Commit | Subject |
| ---- | ------ | ------- |
| 1 red | d78ddaad | test(261220-pyf): a Save or a Clear in one tab is heard by the other tabs, failing |
| 1 fix | ecb84414 | fix(261220-pyf): a Save or a Clear in one tab is heard by the device's other tabs |
| 2 red | eb2b7e50 | test(261220-pyf): the recipe page follows another tab's save, and a stale Rename keeps the other device's recipe, failing |
| 2 fix | 54421117 | fix(261220-pyf): the recipe page follows another tab's save; a stale Rename keeps the other device's recipe as a copy |
| 3 red | b2d3dc37 | test(261220-pyf): closing a window lets the other window's held change in, failing |
| 3 fix | df3a745e | fix(261220-pyf): closing a window lets the other window's held change in |

`git diff --name-only PYF_BASE -- app` lists exactly the eleven app files of the plan's files_modified.

## What was built

1. **Other tabs hear a Save or a Clear (bug-sync-clear-not-told-to-other-tab).** `createRepository().connectOtherTabs(channel)` keeps a channel (main.jsx makes `new BroadcastChannel('sprinkles-store')` in a build with the central store, where BroadcastChannel exists). A maker write goes through `savedHere(recipeIds)`: this tab's listeners with no argument, then `{ type: 'saved', recipeIds }` on the channel, in a try/catch. Sites: saveVersion, createVersion, createRecipeWithVersion, saveFirstVersionOver (their recipe), saveRecipe both sites, saveBatch both sites (the batch's version's recipe, read after the write and only with a channel; changed() is raised first), putAll, putAllBatches, putAllRecipes and importAll (null = every recipe), clearEntry (`[]`). The engine writes keep plain `changed()`. An incoming `type: 'saved'` calls every listener with `{ otherTab: true, recipeIds }` (recipeIds a copy when an array of strings, else null); anything else is ignored. `DeviceState.jsx`'s store-change listener returns at once for `otherTab: true`, so no debounce is armed or reset; the This device list and the engine's `recountOnChange` already ignore their argument and read again.
2. **The recipe page follows the other tab (bug-sync-other-tab-page-keeps-old-name, bug-sync-own-rename-filed-as-clash).** The provider's value gains `subscribeOtherTabs(listener)` (other-tab events only; absent with no provider and in hand-made values). `useSyncNotice` subscribes: for an event naming the recipe on screen (or null), a page with no pen or Rename reads again through `rereadRef.current()`; under a pen or Rename it sets `ownStaleRef`, and the existing pen-close effect reads once, in silence (the sentence still comes only from another device's mark). Cleared when the recipe changes. A save of another recipe leaves the page's node alone. The Rename from tab 2 now reads the current name, so its `baseRev` is the row's own rev.
3. **A stale Rename keeps the other device's recipe (bug-p17-stale-rename-over-own-unsent-save).** `landItems`' apply branch writes `pulled: true` on a recipe row (not for a store answer). `saveRecipe`'s 17-19 rule now fires when the row has a base and no sent mark and either the stored recipe equals the base (as built) or `row.pulled === true` and `expected` differs from the base. The fired row drops `pulled`, base becomes expected, rev one below (never below 0), and with no held incoming the held incoming is `{ rev: row.rev, seq: row.seq, body: row.base }`. `applySent`'s guarded branch drops the mark. The comment on `saveRecipe` is rewritten (the rule, why it never fires on this device's own base, what it leaves).
4. **A closed window lets the held change in (bug-sync-closed-window-pen-keeps-change-held).** `openPens.js`: `holdTabLock()` (exclusive Web Lock `sprinkles-tab:<Math.random + clock id>`, held until the returned release; no-op without Web Locks) and `whenAnotherTabCloses({ signal })` (false at once with no Web Locks, an aborted signal or no other life lock; otherwise waits on each other tab's life lock and resolves true when one is granted, aborting the rest). `DeviceState.jsx` holds the tab lock for its life and, while `sync.held` names a pen entry this tab does not hold itself, loops `whenAnotherTabCloses` then `engine.applyHeld()`; a changed held list or unmount aborts the wait. It starts no run and makes no request.

## Red (kept in `${TMPDIR}/sprinkles-pyf/red-1.txt`, `red-2.txt`, `red-3.txt`)

Task 1 (`-t bug-sync-clear-not-told-to-other-tab`): 7 failed, 2 passed (the never-connected guard and the engine-writes guard).
- otherTabs, recipe save: `AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times`
- otherTabs, message keys: `AssertionError: expected [] to deeply equal [ { type: 'saved', …(1) } ]`
- otherTabs, malformed data: `AssertionError: expected last "vi.fn()" call to have been called with [ { otherTab: true, recipeIds: null } ]`
- otherTabs, version save / batch save / Clear: the same shapes (`expected last "vi.fn()" call to have been called with [ { otherTab: true, …(1) } ]`, `expected "vi.fn()" to be called 1 times, but got 0 times`)
- ThisDevicePage two-tab Clear: `Error: the page did not reach the expected state` at `await settled(() => rows(container).length === 1)` (the rows stay 2), not at the earlier setup waits.

Task 2 (`-t "bug-sync-other-tab-page-keeps-old-name|bug-sync-own-rename-filed-as-clash|bug-p17-stale-rename-over-own-unsent-save"`): 5 failed, 3 passed (the other-recipe guard and both store guards, as the plan allowed).
- page follows Rename: `AssertionError: expected 'Standard Base' to be 'Renamed in tab 1'`
- under a pen: `AssertionError: expected 'Standard Base' to be 'Renamed in tab 1'` (after Cancel)
- own Rename filed as clash: `AssertionError: expected 'Standard Base' to be 'Renamed in tab 1'` (the page of tab 2 is the old name, so its form's Rename goes out at baseRev 1; the failure is earlier than the baseRev line because the page is not read again)
- stale Rename over own unsent save: `AssertionError: expected [ { tbl: 'recipes', …(3) } ] to deeply equal [ { tbl: 'recipes', …(3) } ]` (baseRev 2 where 1 is wanted)
- pulled mark: `AssertionError: expected undefined to be true`

Task 3 (`-t bug-sync-closed-window-pen-keeps-change-held`): 8 failed.
- closed window: `Error: the state did not reach the expected value` at `await settled(() => seen.value.sync.held.length === 0)` (the setup lines before it passed: window 1's held list had the one pen entry)
- unmount: `AssertionError: expected 0 to be greater than 0` (window 1 waits on nothing)
- six openPens tests: `TypeError: holdTabLock is not a function` / `TypeError: whenAnotherTabCloses is not a function`

## Verification

- Full suite: `npm --prefix app test`: 216 files, 7293 tests passed, none failed (25 new tests, so 7268 before).
- Green files: Task 1's five files 230 passed; Task 2's six files 190 passed; Task 3's four files 60 passed.
- Default build and `SPRINKLES_CENTRAL=on` build, each to a temporary folder: exit 0.
- Update-pattern kind of the pulled mark (`.planning/notes/2026-12-13-update-pattern.md`): kind 1, behaviour only. It is an optional field on a device-only `syncMeta` row, never exported or sent; `DB_VERSION` and `DATA_VERSION` do not move and a row without it reads as before. Consequence: a recipe row written before this build has no mark, so the stale-Rename rule does not fire on it until the recipe's next pull; no migration was written (nothing live depends on it).
- 261220-pyi's re-read step was in the tree (`rereadRef.current()` calling `onReread` before the revision rises); both new raises in `useSyncNotice` go through it, so focus is carried across an other-tab re-read.
- 261220-pyg's retry timer shares the runner's one slot; an other-tab event returns before `runner.schedule()`, so it neither arms nor resets it. 261220-pyh had landed (`heldSeq`, `sentClears`), so the plan's held-read interaction note no longer applies: `applyHeld`'s own `readCounts()` takes the held read, and the closed-window test lands the change with no request.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - test setup] Test fixes made between the failing run and the red commit.** The two-tab Clear test first asserted `releaseSyncLease(...)` returned a value (it returns nothing); fixed before the red commit and the red re-run kept. No effect on the behavior asserted.

**2. [Rule 3 - test setup] otherTabs.test.js import payload.** The red commit's `importAll` call used the file's own export, which lacked the seeded catalog and threw `CatalogConflictError`; the fix commit's version of the file imports `SEED_CATALOG`. The assertion (recipeIds null) is unchanged. This is the one test edit that sits in a fix commit.

**3. [Rule 3 - platform] Node's lock manager keeps an aborted request in `query().pending` until the lock it waited on is let go** (a browser drops it at once). The plan's two "no pending request after abort / unmount" assertions therefore read the list after the other tab's lock has been let go, and also assert nothing is held; the aborted request never runs its callback (probed). Files: openPens.test.js, DeviceState.closedWindow.test.jsx (committed in the Task 3 fix commit with the code).

None of these changed the fix design.

## Not fixed (undecided; left for a product decision)

1. **A Rename form open in tab 2 while tab 1 renames and sends** still files "Changed on two devices" against the device's own first name when tab 2 saves. Nothing is lost. This is the 17-19 known gap: under an open Rename the page is only marked (17-12's design, the form keeps what it read), so the form cannot know the other tab's name. Changing that is a product choice.
2. **The pulled mark cannot tell a form filled from this device's own save made after the pull from one filled before the pull.** In a three-edit overlap (pull; a save in one tab; a Rename form opened on it; another unsent save in a second tab; then the form's Save) the pulled recipe is kept as a copy. The clash may be unexpected, but nothing is lost.

## Known stubs

None.

## Threat flags

None beyond the plan's register (T-pyf-01 to T-pyf-06): the only new surfaces are the same-origin channel `sprinkles-store` (ids only; malformed data covered by tests) and the `sprinkles-tab:` Web Locks.

## Deferred Human Verification

Three device checks for the orchestrator to put on Mark's List (steps one per line; trigger named). The build to serve is `npm --prefix app run build` with the central store switched on and `preview --host`, or the hosted address after a deploy; the default build has no channel and no engine.

**1. The other tab's page shows a Rename at once.**
1. On the Mac, open one recipe's page in two Safari windows side by side (or on the iPad, in Split View).
2. In the left window tap Rename, change the name, tap Save.
3. Look at the right window without touching it (no Command-T, no tab switch).
Expect: the right window's recipe page shows the new name within a second, with no "Updated from another device" sentence.
4. In the right window tap Rename.
Expect: the field holds the new name.
Pass: both expectations hold.

**2. A Clear in one tab leaves the other tab's To look at.**
1. Have two things under To look at on This device.
2. Open This device in two windows side by side (Mac) or in Split View (iPad).
3. In the left window press Clear on one entry.
Expect: the right window drops that entry and its lead reads "1 thing to look at", with no press in it.
Pass: the right window follows without a sync.

**3. Closing a window with an empty pen clears "1 change not shown" in the other window.**
1. Open Sprinkles in two windows side by side (Mac) or in Split View (iPad).
2. In the right window open Next version on a recipe and type nothing.
3. On another device change that same version and send; in the left window press Check now.
Expect: the left window reads "1 change not shown".
4. Close the right window (Command-W on the Mac, close the tab in Split View).
Expect: the left window reads "Up to date" without a press and without switching windows.
Pass: the held line goes by itself when the window closes.

## Self-Check: PASSED

- Files: the three new test files and the eight modified files exist and are in the commits above.
- Commits: d78ddaad, ecb84414, eb2b7e50, 54421117, b2d3dc37 and df3a745e are ancestors of HEAD.
