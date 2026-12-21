---
phase: quick-261220-pyh
plan: 01
quick_id: 261220-pyh
subsystem: sync
tags: [sync, clear, held-list, read-sequence]
status: complete
key-files:
  modified:
    - app/src/central/sync.js
    - app/src/central/sync.test.js
    - app/src/ui/DeviceState.jsx
requirements:
  - bug-sync-clear-during-sync-waits
  - bug-sync-held-line-stale-after-save-during-read
actuals:
  tokens: 0
  tasks: 2
  commits: 4
plan_head_before: 53156cb56dedfc465db1084d6a2127dce1645cb8
plan_head_after: aaceb32952e0f4450b1aeb7d68f6a32cb6e42fcd
commits: 4
completed: 2026-12-20
---

# Phase quick-261220-pyh Plan 01: Held change and Clear timing in the sync engine Summary

A Clear made while a run's send is out now makes that run end with newWork true, so the provider's one debounced follow-up sends it; and the held list reads under its own sequence (heldSeq), so a Save in the same moment no longer drops it.

PYH_BASE: 53156cb56dedfc465db1084d6a2127dce1645cb8 (HEAD after 261220-pyg and its docs commit).

## Commits

| Commit | Subject |
| ------ | ------- |
| db920b12 | test(261220-pyh): a Clear made while the send is out asks for the next run, failing |
| af143b75 | fix(261220-pyh): a Clear made during a run is sent by the next run, with no later event |
| 247fb150 | test(261220-pyh): a held read that is out while this tab saves still lands its list, failing |
| aaceb329 | fix(261220-pyh): a store change no longer drops a held read that is out |

## What was built

1. Clear during send (sync.js). `execute` fills a `sentClears` set from the one `pendingClears()` read it makes before its sends and returns it with `sentKeys`. `settle`'s newWork is also true when `pendingClears()` answers a kept id not in `sentClears`. `runOnce`'s two settle calls without a run (tooOld, busy) pass `sentClears: new Set()`. DeviceState.jsx: the header sentence now reads "a change or a Clear it had not sent" and "a Save or a Clear made during a run"; no code changed there, because `makeRunner` already calls `schedule()` when a run resolves newWork true.
2. Held list sequence (sync.js). `heldSeq` is a third sequence beside `readSeq` and `deviceSeq`. `readCounts` takes `heldSeq` only when `withHeld`; its answer carries waiting and lookAt only while the counts' number is still the latest, and held only while the held number is still the latest; it answers null when neither stands. `reread` takes a held number and puts held in its patch under `heldSeq`, apart from waiting and lookAt (under `readSeq`). Callers (settle's spread, applyHeld's patch, recountOnChange) already took a partial answer as it is.

## Interpretation of "the next one started at once" (item 1)

Taken to mean the run that the first run's own end asks for: the debounced follow-up that a Save made during a run already gets (DeviceState.jsx header and makeRunner), one second after the run ends. Two other readings were set aside: re-reading the pending clears after the sends and sending late ones in the same run (a Clear after that re-read would still need the newWork rule, so it adds a second mechanism); and starting the follow-up with no debounce (that would change the Save rule too, which no row asks for). A Clear made in another tab of the same device during this tab's run is found by this run's settle too, with no extra code.

## Red first

Task 1, `npm --prefix app test -- src/central/sync.test.js -t "bug-sync-clear-during-sync-waits"` against the base sync.js:

```
AssertionError: expected { end: 'ok', newWork: false } to match object { end: 'ok', newWork: true }
 ❯ src/central/sync.test.js:1144:27   expect(await running).toMatchObject({ end: 'ok', newWork: true });
```

Task 2, the three cases of `-t "bug-sync-held-line-stale-after-save-during-read"` against sync.js after Task 1 (Task 2's code untouched), each failing on `expect(a.engine.getState().held).toEqual([])` (sync.test.js:1551), received the `versions:standard-base-v2` entry:

```
× ... : a pen close (bug-sync-held-line-stale-after-save-during-read)
× ... : a run's end (bug-sync-held-line-stale-after-save-during-read)
× ... : another tab's ran message (bug-sync-held-line-stale-after-save-during-read)
AssertionError: expected [ { …(9) } ] to deeply equal []    (key: "versions:standard-base-v2")
Tests  3 failed | 68 skipped (71)
```

## Green

| Run | Before (PYH_BASE) | After |
| --- | ----------------- | ----- |
| sync.test.js | 67 tests | 71 tests (one Clear test, three held cases) |
| engine's six suites (sync, DeviceState.events, DeviceState, Shell.sync, ThisDevicePage, useSyncNotice) | 247 | 251 passed |
| whole suite `npm --prefix app test` | 213 files, 7249 tests | 213 files, 7253 tests, 0 failed |

DeviceState.events.test.jsx (including the test that pins the debounced follow-up after newWork) passes unchanged.

## Scope check

`git diff --name-only 53156cb5 -- app` lists exactly app/src/central/sync.js, app/src/central/sync.test.js and app/src/ui/DeviceState.jsx. The DeviceState.jsx change is one comment sentence. No existing test was edited. The only dirty file left in the tree is .planning/quick-batches/261220-pye/BATCH.json, which was modified before this item and was not touched.

## Deviations from Plan

None - plan executed exactly as written. Line numbers had moved after 261220-pyg; code was found by name and every 261220-pyg change kept. The 261220-pyg SUMMARY gave sync.test.js 67 tests at the start, and this item added four (71).

## Left as it is

- 17-REVIEW.md WR-02 (one failed held read drops the counts; audit claim C2, reachable only under a store fault).
- The narrow window where a Save or a Clear commits between settle's read of what waits and the run's end (the Save path of audit claim C6).
- The rows of siblings 261220-pyf, 261220-pyg and 261220-pyi.

No browser walk was run, so both rows (bug-sync-clear-during-sync-waits, bug-sync-held-line-stale-after-save-during-read) stay device-unverified. The orchestrator closes the two rows on Mark's List; no List write, STATE.md or ROADMAP.md write was made here.

## Deferred Human Verification

The plan names no device check (no browser step; engine logic driven by unit tests with the real engine, the real repository over fake-indexeddb and the fake central store). Optional, if Mark wants the rows device-verified after a deploy:

1. On This device with two things to look at, press Clear on the first, and about a second later, while that sync is sending, press Clear on the second. Expect: about a second after the first sync ends a second one runs, and both entries are gone on the other devices without a tab switch or a Save.
2. With a pen open on a version that holds another device's change, press Cancel and save another record in the same moment. Expect: the bar reads Up to date, not "1 change not shown" (a window of a few milliseconds, hard to hit by hand).

## Known Stubs

None.

## Threat Flags

None. No new endpoint, header or stored field; the follow-up run sends a Clear that was already due.

## Self-Check: PASSED

- db920b12, af143b75, 247fb150 and aaceb329 are on main (`git rev-list --count 53156cb5..HEAD` is 4).
- Under app/ only the three planned files differ from PYH_BASE.
- The whole suite passes (213 files, 7253 tests).
