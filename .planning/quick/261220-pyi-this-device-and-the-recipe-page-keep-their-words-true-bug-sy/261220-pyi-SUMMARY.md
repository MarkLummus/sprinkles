---
phase: quick-261220-pyi
plan: 01
quick_id: 261220-pyi
subsystem: sync
tags: [sync, this-device, recipe-page, focus, notices]
status: complete
key-files:
  modified:
    - app/src/ui/ThisDevicePage.jsx
    - app/src/ui/ThisDevicePage.test.jsx
    - app/src/ui/useSyncNotice.js
    - app/src/ui/useSyncNotice.test.jsx
    - app/src/router.jsx
    - app/src/ui/RecipePage.jsx
    - app/src/ui/RecipePage.test.jsx
requirements:
  - bug-sync-result-line-outlives-its-state
  - bug-sync-update-from-other-device-drops-focus
  - bug-sync-version-saved-replaced-by-updated
actuals:
  tokens: 0
  tasks: 3
  commits: 6
plan_head_before: db4e54c8292dde52e7b77eaeea93f2cc5121d6d9
plan_head_after: c713b3908c38c702e72f83dfbdc2534755725f1a
commits: 6
completed: 2026-12-20
---

# Phase quick-261220-pyi Plan 01: This device and the recipe page keep their words true Summary

This device's Result line is kept with the State block's Lead and leaves when the Lead changes; a re-read of the recipe page after a change from another device hands keyboard focus to the same control on the page that mounts; and a Save as new version that lets a held change land on the old version keeps "Version saved." and reads the new page again with no second sentence.

Base: db4e54c8 (HEAD after 261220-pyg and 261220-pyh). The four source files the plan names (ThisDevicePage.jsx, useSyncNotice.js, router.jsx, RecipePage.jsx) were unchanged by pyg and pyh, so nothing of theirs needed keeping. No new on-screen words.

## Commits

| Commit | Subject |
| ------ | ------- |
| d325c52e | test(261220-pyi): the Result line outlives the state it answered, failing |
| 7727fee6 | fix(261220-pyi): the Result line leaves when the State block's state changes |
| e9d32735 | test(261220-pyi): focus falls to the body when a change from another device reads the page again, failing |
| 9af4470e | fix(261220-pyi): focus stays on its control when a change from another device reads the recipe page again |
| e898ceca | test(261220-pyi): Save as new version over a held change says Updated at once, failing |
| c713b390 | fix(261220-pyi): Version saved stands when Save as new version lets a held change land on the old version |

## What was built

1. Result line (ThisDevicePage.jsx). The State block's words are computed once per render above the effects (`sentWords`, `currentLead`; the behind block's Lead is "Update needed"). The ended effect stores `{ line, lead }` with that render's Lead; an effect on `currentLead`, declared after it, clears the stored line when the Lead differs; the block shows the line only when its stored Lead equals the words' Lead, so there is no one-render flash and the line does not return when the Lead returns. `press` still clears at the start and the press's answer (Result line, the Lead's focus, the page notice) is unchanged. A count change inside a Lead ("2 things to look at" to "1 thing to look at") counts as a change of state and drops the line, as the plan allowed.
2. Focus across a re-read (useSyncNotice.js, router.jsx, RecipePage.jsx). `focusPlace(root)` and `returnFocus(root, place)` are exported, framework-free DOM helpers (signature = tag, role, aria-label, trimmed text; nth among its kind; index; list length). Both raises of the page revision now go through one step (`rereadRef.current()`), which calls the caller's optional `onReread(next)` and then sets the revision. The route's `onReread` notes the focused control inside `.notebook` and stores `{ key, place }`; `RecipePage` gets `keepFocus` only when the stored key equals its own key, and returns focus once (a ref) when `editState` is no longer `'loading'`, the recipe is read and the root exists. Child effects (VersionRow's landing focus) run first. An effect in the route drops the stored place when the page key moves on, so a later arrival at the same version never receives a stale place. EditRoute passes no `onReread`.
3. Version saved (useSyncNotice.js, router.jsx). The hook takes `versionId` and `holdKey`. When a hold ends (K to K2) and the engine's held list lists K, a mark `{ key, versionId }` is kept, with the version the page showed when K began; a new hold clears it first, so the one-render `versions:<new>` the route passes before the pen closes does not end it. The first rise that names the recipe in any list spends the mark; when it is a plain `recipeIds` rise with the page on another version than the mark's, the page is read again and nothing is said. A mark is also cleared when the recipe changes. Cancel on the same version, nothing held at the close, and every kept/held branch are unchanged.

## Red first (kept in $TMPDIR/sprinkles-pyi/red-1.txt, red-2.txt, red-3.txt)

Task 1 (`-t "the Result line follows the State block"`, against the base ThisDevicePage.jsx): 2 failed, 1 passed (the guard).
```
AssertionError: expected 'No connection. Changes stay on this d…' to be null
AssertionError: expected 'Nothing to send. Checked 19:45.' to be null
```
Task 2 (`-t "focus across a re-read"`): 6 failed. The two page tests fail on focus, not on an import (`expected <body> not to be <body>`); the four helper tests fail with `TypeError: focusPlace is not a function`.
Task 3 (`-t "Save as new version from a pen holding a change|a pen that held a change is left"`): 4 failed, 2 passed (the K28 Cancel guard and the nothing-held guard). Failures: `expected [ 'Updated from another device.' ] to deeply equal []` three times, and the real-engine case `expected 'Updated from another device.' to be 'Version saved.'`. After the fix the real-engine case was also run with the mark switched off to confirm it still fails on that line.

## Verification

- Full suite: 213 files passed; 7268 tests passed, none failed. Before: 7253 (derived: 7268 minus the 15 tests this item adds; the base total was not re-measured). Per file: ThisDevicePage.test.jsx 61 to 64; useSyncNotice.test.jsx 32 to 44.
- The four-file check from Task 2 (useSyncNotice, RecipePage.strictMode, EditRoute.syncNotice, RecipePage): 160 passed.
- `npm --prefix app run build` passes; the `SPRINKLES_CENTRAL=on` scratch build passes.
- 17 walk, default mode, WebKit: `WALK PASS 15 checks`. `--pens` mode, WebKit: `WALK PASS 29 checks`. No walk check read Updated after a Save as new version.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] A source-text pin on the RecipePage key**
- **Found during:** Task 2 (four-file check)
- **Issue:** `RecipePage.test.jsx` "keys RecipePage on recipeId, versionId and batchId joined by ::" matched the literal key template in router.jsx; the plan's one-constant instruction (the key expression kept in one place) broke it.
- **Fix:** The key is now `pageKeyOf(recipeId, versionId, batchId, revision)` in router.jsx, used for the page's `key={pageKey}` and for the stored focus place; the pin now matches `pageKeyOf`'s expression, its use with `pageRevision`, and `key={pageKey}`, as plan 17-12 moved the same pin once. The key's value is unchanged.
- **Files modified:** app/src/router.jsx, app/src/ui/RecipePage.test.jsx
- **Commit:** 9af4470e

**2. [Test setup] Real-engine test order**
- The first draft of the Save as new version real-engine test retitled the version before the page mounted, so the open run applied it at once and no pen sentence came; the retitle now follows the mount, as the Q5 test does (fixed before the red commit e898ceca). After the fix, the test also waits for the child's version heading before noting it; that one-line wait rode with the fix commit c713b390.

No other deviation. No package installed.

## Notes for the batch (261220-pyf)

The re-read step is `rereadRef.current()` inside `useSyncNotice`; any other path that raises the page revision should call it, so focus is carried and `onReread` is told. If pyf reads the page again some other way, that path carries no focus.

## Known edges (accepted, from the plan)

- (a) A pen with typed words left by the browser's Back while it holds a change keeps its kept draft, so nothing lands; the mark stays until the next rise naming the recipe or a recipe change, and if that rise comes on another version's page it is read again without its sentence.
- (b) The same if a held change somehow ends without landing after Save as new version. Data stays true; one sentence is lost.
- (c) If the landing's rise ever arrives before the navigation to the new version has rendered, the page is still on the old version and says "Updated from another device." as today.
- (d) If the landing's rise arrives while the route still has the new version's one-render pen registration open (`penOpen` true), the rise takes the "open" branch (marks the page; the sentence comes when the pen closes), as before this item. The real-engine case (the gate opened after the page had moved) does not reach it.
- Focus returns only to a control that is in the page read again (same signature at the same place among its kind, else the same position when the number of focusable elements is unchanged); a control with changed words and a changed count is not found.

## For Mark

**Decision: where focus goes when the control it was on is not on the page read again** (for example its batch row went). No board or plan names that place (audit C9), so nothing is invented: returnFocus does nothing and focus stays where the re-read leaves it, as today (usually the body, or the version heading when the landing focus applies). Options: leave it as is; the version heading; the page's first heading. Recommended: none. The orchestrator files the row.

**Reading of the Version saved row.** The row's Expect is "Version saved." and its Found objects that "Updated from another device." is true of the old version but said on the new one. The pen sentence already told the maker the change shows once they save or cancel, so the landing of the change the page's own pen held, once the page shows another version, reads the page again without a sentence; nothing is queued to be said later. If Mark wants the sentence said after the five seconds of "Version saved.", that is a new decision.

**The Back edge** is (a) above: one lost sentence, data true.

## Deferred Human Verification

Nothing here is device-verified; every result above is jsdom, Playwright WebKit on the Mac, and the 17 walk.

1. On the iPad with the Magic Keyboard: open a recipe, Tab to Next version, rename the recipe from the Mac and let it send, return to the iPad. Expect: "Updated from another device." and focus still on Next version.
2. On the iPad: open the Next version pen on a version, type, change that version from the Mac so the pen sentence shows, press Save as new version. Expect: "Version saved." stays on the new version's page, with no "Updated from another device.".
3. On the iPad: with changes waiting and no connection, press Send now on This device (Offline, "No connection. Changes stay on this device."), turn Airplane Mode off and let the sync run. Expect: the block reads Up to date with no stale Result line under it.

## Self-Check: PASSED

- Files exist: ThisDevicePage.jsx, ThisDevicePage.test.jsx, useSyncNotice.js, useSyncNotice.test.jsx, router.jsx, RecipePage.jsx, RecipePage.test.jsx (all modified, none missing).
- Commits d325c52e, 7727fee6, e9d32735, 9af4470e, e898ceca, c713b390 are ancestors of HEAD; `git rev-list --count db4e54c8..HEAD` is 6.
