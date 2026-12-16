---
phase: quick-261216-fwl
plan: 01
quick_id: 261216-fwl
subsystem: testing
tags: [vitest, jsdom, fake-indexeddb, flaky-test]
status: complete
completed: 2026-12-16
key-files:
  modified:
    - app/src/ui/Shell.catalog.test.jsx
decisions:
  - "chooseFile waits for the end state of its own import path (a condition each caller passes), polled through act in 5 ms turns with a 400-turn cap, in place of a fixed 20 ms timer."
actuals:
  tokens: 1500
  tasks: 3
  commits: 1
plan_head_before: a9a12f85de00d600d8ccdcae4373267aa10f2c5c
plan_head_after: 8d2d7ac1 (code commit; this SUMMARY is committed on top of it)
---

# Quick 261216-fwl: Shell catalog test waits for the import to settle

`chooseFile` in `app/src/ui/Shell.catalog.test.jsx` now waits for the condition that ends its case's import path, through a capped `settled(until)` helper, instead of a fixed 20 ms timer. Only that one file changed under `app/`.

BASE (worktree HEAD at start): `a9a12f85de00d600d8ccdcae4373267aa10f2c5c`. `git diff --quiet 8a3507f2 BASE -- app` exited 0, so app code at BASE equals the code at 8a3507f2 the plan was written against. All precondition checks held (4 tests passed at BASE; Shell.jsx lines 600, 612 and 629 as the plan said). No vitest process other than mine was running before any run.

## Cause as read

`handleImportChange` (Shell.jsx lines 593-654) awaits, in order, before it calls `importStore` (line 629):

1. `file.text()` (line 600). In this test it is an async function that returns a string, so it runs in microtasks only.
2. `readDrafts()` (line 612, defined at lines 93-95), which calls `repository.listDrafts()`. That is `await dbPromise` and then `db.getAll('drafts')` (repository.js lines 909-912): IndexedDB work, which fake-indexeddb schedules in `setImmediate` turns.

So the drafts read is the one step before `importStore` that leaves the microtask queue, and the old fixed 20 ms timer in `chooseFile` raced it. Nothing else stands between the dispatch and `importStore`, and the slow step is in the test's wait, not in Shell.jsx's own logic, so no app code changed. The handler keeps running after its test ends and `importStore` is one module-level mock for the whole file, so a late call from one test can land in the next.

## Probes (temporary, never committed)

Probe A, the cross-test race. In the first test, after the mount, `vi.spyOn(repository, 'listDrafts')` was given an implementation that awaits the original read and then awaits a module-level gate promise (`lateGate`). The spy was restored right after `chooseFile`. The second test called the gate's resolver (`releaseLate()`) on the line after its `importStore.mockResolvedValueOnce({ ok: false, ... })`. Old helper, file alone: 2 failed, 2 passed. Line numbers below are the probe file's (the probe added 7 lines; in the committed file's old form they are 116 and 138):

```
FAIL ... > awaits reloadCatalog before storeRevision moves
AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times
 ❯ src/ui/Shell.catalog.test.jsx:125:25
    125|     expect(importStore).toHaveBeenCalledTimes(1);

FAIL ... > does not reload when the import is refused
AssertionError: expected "vi.fn()" to not be called at all, but actually been called 1 times
 ❯ src/ui/Shell.catalog.test.jsx:148:31
    148|     expect(reloadCatalog).not.toHaveBeenCalled();
```

These are both messages seen on 2026-12-16: one late call from the first test gives both. The last two tests passed.

Probe B, a slow drafts read. Probe A's gate was removed. The spy in the first test awaited the original read, waited a fixed 200 ms, then returned the records.

- Old helper (20 ms timer): 1 failed, 3 passed. The first test failed with `expected "vi.fn()" to be called 1 times, but got 0 times`. The second and third and fourth tests passed. The late call did not cross into the second test here, because the 200 ms read finished before the next test queued its refusal.
- New helper (`settled`): 4 passed.

Both probes were removed before the commit. `grep -cE 'listDrafts|lateGate|releaseLate'` on the file prints 0.

## The fix

- `settled(until, { turns = 400 } = {})`: same shape as `settled` in `Shell.firstCopy.test.jsx` (lines 180-189). Returns as soon as `until()` holds; otherwise each turn is one `act` around a 5 ms timer; after the last turn it throws `the import did not reach the expected state`.
- `chooseFile(until, content = '{}')`: the `act` now holds only the dispatch, then `await settled(until)`. The 20 ms timer line is gone. A comment above it says why.
- Each caller passes the end state of its own path, false when the file is chosen:
  - "awaits reloadCatalog before storeRevision moves": `() => log.includes('home:revision:1')` (setStoreRevision has rendered through the Outlet; before the import the log holds revision 0 only).
  - "does not reload when the import is refused": `() => current.container.querySelector('.shell__import-errors') !== null` (setImportErrors rendered the panel; no panel before).
  - "withholds every routed page, shows the recovery page ...": `() => current.container.querySelector('main.shell__main p.place__note') !== null` (setCatalogStale rendered the recovery page; none before).
  - "shows the routed page the new words at the first render ...": `() => renders.some((render) => render.revision === 1)` (no render is at revision 1 before).
- Narrowing: the negative checks that follow (the first test's check for no `home:revision:2`, and the fourth test's two "no render ever paired" filters) now run at the moment the end state first appears, not about 20 ms after the dispatch. The handler moves storeRevision once per run, so a second move needs a second import call.
- No assertion changed: 27 `expect(` calls and 4 tests, as before.

File alone after the fix, three runs one at a time: 4 passed each time (1 file, 4 tests).

Gate checks at the end: 20 ms timer outside comments 0; `settled` defined once; `settled(` appears twice outside comments (definition and the call in chooseFile); `chooseFile(until, ` once; `await chooseFile(` 4; `await chooseFile();` 0; probe names 0; `expect(` 27; tests 4; `git diff --name-only BASE HEAD -- app` prints only `app/src/ui/Shell.catalog.test.jsx`.

## Sibling chooseFile helpers

This section is a reading of the code, not a measurement. No sibling file was edited (`git status` is clean for them).

All three siblings use `setTimeout(resolve, 0)` inside `act`. The same-race question is whether anything before the asserted state needs a `setImmediate` or timer turn. None of them does.

**app/src/ui/Shell.flyout.test.jsx** (helper line 359; calls 344, 380, 400, 410, 420, 432, 442, 453, 462, 471, 481, 496, 505, 508, 521, 534, confirmed). Mocks: repository is `{ listDrafts: () => Promise.resolve([]) }` (line 17), so the drafts read is microtasks only; `importStore` calls through to the real one.
- 'not json' (all but the ones below): the handler stops at `JSON.parse` after `file.text()`, before `readDrafts`. Microtasks only.
- 400 `OLDER_EXPORT` and 410 `wellFormedOlder`: pass `readDrafts` (microtasks), then the real `importStore` refuses at `validateStoreFile` on its first line, before any repository call (transfer.js line 863), so no repository method is touched. Microtasks only.
- 420 `'{}'`: `importStore` is stubbed once with `mockResolvedValueOnce({ ok: false, ... })`. Microtasks only.
- 508 `'{}'`: stubbed once with `{ ok: true }`, then the fixture's `reloadCatalog` (`async () => {}`, catalog.fixtures.jsx line 7) and `setImportErrors([])`. Microtasks only.
- Verdict: its assertions depend on the import having settled (the panel is read after the call, lines 344-534, and line 508-509 reads "panel is null" after a good import), but everything the handler awaits runs in microtasks, so the 0 ms timer cannot lose the race the 20 ms timer lost here.

**app/src/ui/Shell.importGuard.test.jsx** (helper line 159; calls 213 and 223, both `'{}'`, confirmed). Mocks: the repository mock (lines 21-50) has `listDrafts: async () => [...store.drafts.values()]...`, microtasks only; `importStore` is stubbed with `async () => ({ ok: true })` (line 55); `reloadCatalog` is the fixture's no-op.
- Verdict: its assertions depend on the import having settled, at lines 214-215 and 224-225 (`importStore` called once, `revisionNow` is 1). All awaits before `setStoreRevision` are microtasks, so the 0 ms timer cannot lose the same race.

**app/src/ui/Shell.tools.test.jsx** (helper line 254; calls 431, 485, 527, 562, all `'not json'`, confirmed). Mocks: a real fake-indexeddb repository behind a proxy (line 10 and lines 18-21), but the handler stops at `JSON.parse` after `file.text()`, before `readDrafts`, so no IndexedDB work runs in these calls.
- Verdict: its assertions depend on the import having settled (the Import error panel is read after each call, for example lines 432-436 and 528), but the only await is the file's `text()`, microtasks only, so the 0 ms timer cannot lose the same race. If a case here ever passes a JSON file that reaches `readDrafts`, it would then be exposed to the same race, because that file uses the real fake-indexeddb.

No sibling needs its own bug row on this reading.

## Full-suite runs

Run one at a time, in the foreground, from the worktree root. Expected counts: 203 files, 6842 tests (app code at BASE equals 8a3507f2, and the fix adds no test).

| Run | Test Files | Tests | Failures |
|-----|-----------|-------|----------|
| 1 | 203 passed (203) | 6842 passed (6842) | none |
| 2 | 203 passed (203) | 6842 passed (6842) | none |
| 3 | 203 passed (203) | 6842 passed (6842) | none |
| 4 | 203 passed (203) | 6842 passed (6842) | none |
| 5 | 203 passed (203) | 6842 passed (6842) | none |

## What these runs prove and what they do not

The failure was seen about once in 15 full-suite runs, so an unfixed suite passes five runs in a row about 71% of the time ((14/15)^5). These five green runs lower the odds and do not prove the fix. The stronger evidence is the forced reproduction: Probe A shows one late call from the first test gives both messages seen on 2026-12-16, and Probe B shows the old timer fails and the new wait passes on the same slow read. The cause of the one real failure on 2026-12-16 is still inferred, not seen: no run captured its timing.

## Deviations from Plan

None. The plan ran as written. One note on Probe B: the plan said the late call can land in a later test; in this run the other three tests passed, and that is recorded above without judging it.

## Scope

No file outside `app/src/ui/Shell.catalog.test.jsx` changed under `app/`: no app code, no config, no package change. The deployed build is not affected, so the dist build is safe. The Mark's List row `bug-shell-catalog-test-import-not-called` was not touched; the orchestrator closes it after the merge.

## Known Stubs

None.

## Self-Check: PASSED

- `app/src/ui/Shell.catalog.test.jsx` exists and holds the fix; commit `8d2d7ac1` is an ancestor of HEAD.
