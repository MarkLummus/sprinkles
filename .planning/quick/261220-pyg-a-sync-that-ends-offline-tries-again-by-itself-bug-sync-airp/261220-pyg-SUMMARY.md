---
phase: quick-261220-pyg
plan: 01
quick_id: 261220-pyg
subsystem: sync
tags: [sync, offline, retry, sign-in, send-now]
status: complete
key-files:
  modified:
    - app/src/ui/DeviceState.jsx
    - app/src/ui/DeviceState.events.test.jsx
    - app/src/central/sync.js
    - app/src/central/sync.test.js
    - app/src/store/repository.js
requirements:
  - bug-sync-airplane-off-does-not-send
  - bug-sync-send-now-says-nothing-to-send
  - bug-sync-signed-out-reload-flashes-up-to-date
actuals:
  tokens: 0
  tasks: 3
  commits: 2
plan_head_before: c4c9f63638ec5275daa6d94a849c031eef6b3891
plan_head_after: 85e764590fcddc42d9ba39e0ffe31535d3dc1359
commits: 2
completed: 2026-12-20
---

# Phase quick-261220-pyg Plan 01: Offline try again, joined Send now, stored sign-in state Summary

A device that ends Offline with changes waiting now tries again by itself (one provider timer, 5, 10, 20, 40 s then every 60 s), a Send now press that joins a sending run reads Sent 1 change, and a reload while signed out reads Sign in again from the first known state.

## Commits

| Commit | Subject |
| ------ | ------- |
| 546b0b76 | fix(quick-261220-pyg): try again after a sync ends Offline while changes wait |
| 85e76459 | fix(quick-261220-pyg): Send now answers for the run it joined; keep the sign-in state for the opening read |

Under app/ only the five files in files_modified changed. No file under .planning/phases/ changed. No new on-screen string. `actuals.tokens` is 0 because no chars/4 count was taken.

## What was built

1. Try again (DeviceState.jsx makeRunner). `RETRY_WAITS_MS` is 5000, 10000, 20000, 40000, 60000 (the last repeats). One `timer` serves the debounce and the try again. A run that ends Offline, with the page visible and changes waiting, arms it. A try that ends Offline moves to the next wait. It stops on a run that goes through, a hidden page (`runner.hidden()` from the visibilitychange listener), nothing waiting, or any other end. Every event restarts at 5 s. A debounce replaces a waiting try again. No setInterval, no timer in sync.js (header comment only).
2. Send now (sync.js). `chainSent` adds each settle's `sentCount` over a chain of coalesced runs, so the joined press answers `{ kind: 'sent', count: chainSent }`. `run()` still returns `{ end, newWork }`.
3. Sign-in state (sync.js, repository.js, DeviceState.jsx). `recordSyncOutcome` takes `signedOut`. A signedOut end writes true, an ok end writes false, other ends leave it. `reread({ opening: true })` takes it. The provider reads the `?signin` marker in its first render and passes `opening: false` on the return from the sign-in page. `takeRan` still calls plain `reread()`, so the parked row bug-p17-second-tab-keeps-old-offline-or-signin and its test are untouched.

## Red first

Task 1, jsdom, `npm --prefix app test -- src/ui/DeviceState.events.test.jsx` at BASE (5 failed, 22 passed, as planned; R4 and both edited tests passed):

```
R1 ... Error: the state did not reach the expected value      (no request 5 s after the Offline end)
R2 ... Error: the state did not reach the expected value      (no POST at 5 s)
R3 ... AssertionError: expected +0 to be 1                    (vi.getTimerCount() after an Offline end)
R5 ... AssertionError: the try at 5 s, ending signedOut: expected [ ...(3) ] to have a length of 4 but got 3
R6 ... AssertionError: expected +0 to be 1                    (vi.getTimerCount() after an Offline end)
Tests  5 failed | 22 passed (27)
```

Task 1, scratch walk part a in WebKit at BASE (`$S/reconnect-a-webkit-base.txt`), exit 1:

```
PASS webkit 5 the online event came while /api/ still fails; the bar still reads Offline · 1 waiting
INFO webkit step 6 took 30091 ms
FAIL webkit 6 with the connection back and no event the bar reads Up to date within 30 s {"state":"offline","name":"This device, Offline · 1 waiting",...}
FAIL webkit 7 the bar never read Sending and ends on Up to date []
FAIL webkit 8 the region says Up to date. and not Offline again []
FAIL webkit 9 B holds the renamed recipe
WALK FAIL 4 lines
```

Task 2, `sync.test.js` at BASE (3 failed, 64 passed):

```
S1  expected { kind: 'nothing', at: 4242 } to deeply equal { kind: 'sent', count: 1 }
edited signedOut test  expected { recipes: ..., syncState: ... } to deeply equal { ... }   (the device row lacks signedOut: true)
S2  expected undefined to be true                                                          (row's signedOut)
```

Task 2, `DeviceState.events.test.jsx` at BASE (1 failed, 28 passed; P2 passed):

```
P1  AssertionError: expected false to be true     (first known value read sync.signedOut false)
```

Task 3, scratch walk part b in Chrome at BASE (`$S/reconnect-b-chrome-base.txt`), exit 1:

```
INFO chrome fromLoad ["This device, 1 change waiting","This device, Sign in again · 1 waiting"]
FAIL chrome 3 after a reload while signed out every entry includes Sign in again [same list]
PASS chrome 4 the return from sign-in reads Up to date
PASS chrome 4 and never read Sign in again after that load
WALK FAIL 1 lines
```

## Green

Test counts:

| Files | Before (BASE) | After |
| ----- | ------------- | ----- |
| sync.test.js | 65 | 67 |
| DeviceState.events.test.jsx | 21 | 29 |
| DeviceState.test.jsx | 9 | 9 |
| three files | 95 | 105 |
| whole suite (`npm --prefix app test`) | 7239 (derived: 7249 minus the 10 new tests) | 213 files, 7249 tests, 0 failed |

Walks, all against a switch-on build at `$S/dist-central` (local dev entry, no device, nothing deployed):

```
part a, WebKit   WALK PASS 7 checks     (step 6 took 3228 ms; second run 3221 ms)
part a, Chrome   WALK PASS 7 checks     (step 6 took 3240 ms)
part b, Chrome   WALK PASS 5 checks     (fromLoad ["This device, Sign in again · 1 waiting"])
default          WALK PASS 30 checks    (WebKit and Chrome)
--offline        WALK PASS 12 checks    (WebKit and Chrome)
--signin         WALK PASS 22 checks    (WebKit and Chrome)
--couldnt-check  WALK PASS 46 checks    (WebKit and Chrome)
```

Processes: `pgrep -fl 'vite|vitest|wrangler|workerd'` before the walks and after them showed only pid 14958 (Mark's `vite preview --host`), which was left alone. This run started no process that outlived its walk; each walk's wrangler dev entry was stopped by the walk itself.

Decision amended: Phase 17 D-13 ("No timer runs between events") is amended by Mark's Fix answer on bug-sync-airplane-off-does-not-send (2026-12-20). One timer tries again after an Offline end while changes wait and the page is visible, at 5, 10, 20 and 40 s and then every 60 s. Failed and updating ends still wait for the next event.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Scratch walk step 8 asserted an impossible region list**
- **Found during:** Task 1 Step 5 (part a in WebKit with the fix)
- **Issue:** The plan's step 8 says the region after the mark includes "Up to date." and does not include "Offline · 1 waiting.". With the fix the region list after the mark reads `["Offline · 1 waiting.","Offline.","Up to date."]`, and the bar passed step 6 and 7. Two causes, neither introduced by the try again:
  - The walk's observer writes the standing region text again on the first DOM change after a mark (the last list entry is then "#early", not the text), so "Offline · 1 waiting." at the head of the list is the mark's artifact.
  - "Offline." (the bar reads Offline with no second phrase for a moment) is real. When a send goes through while `sync.offline` is still true, the recount makes waiting 0 before the run's end clears offline. A probe at BASE (`--part=c`, an online event with the connection back, BASE build) gave the same bar `["This device, Offline","This device, Up to date"]` and region `["Offline · 1 waiting.","Offline.","Up to date."]`. So this is how recovery from Offline has always read, not new.
- **Fix:** Changed check 8 in the scratch script (not committed, outside the repo) to: the region list ends on "Up to date." and, past its first entry, never says "Offline · 1 waiting." again. No wait was lengthened. The BASE part a result above was recorded with the plan's original step 8 and fails there on steps 6 to 9 either way.
- **Files modified:** `$S/pyg-reconnect-walk.mjs` only.

**2. [Test setup] P1/P2 helper**
- **Issue:** The plan's helper asserted the stored row's signedOut is true before mounting; at BASE nothing writes it, so that assertion failed P2 at BASE (the plan says P2 passes at BASE). I removed the assertion from the helper (S2 covers the row) and wrote P2's final check as `toBeFalsy()` so it passes at BASE (the field is undefined there). After the fix the row's signedOut is the explicit `false`.
- **Files modified:** `app/src/ui/DeviceState.events.test.jsx` (new test code only).

None otherwise. Exactly five existing test lines changed, as named: sync.test.js lines 363 and 374, DeviceState.events.test.jsx lines 364, 373 and 513. The parked-row test at sync.test.js lines 1204-1224 is unchanged and passing. The git diff count of removed lines is 2 in sync.test.js and 3 in the events file.

## Open for the orchestrator

- After a try again that goes through, a Result line left from an earlier offline press stays on This device. That is bug-sync-result-line-outlives-its-state (item 261220-pyi), not this item.
- When a send goes through while Offline still stands, the bar reads "Offline" with no "N waiting" for a moment and the polite region says "Offline." before "Up to date.". It predates this item (same at BASE with an online event). The plan's claim that the region says nothing more until Up to date holds only for a try that fails. Not fixed here (it would touch the engine's flag order or Shell, outside the five files).
- No STATE.md, ROADMAP.md or Mark's List write was made. The three bug rows are for the orchestrator to close, with these commits.
- The first save-capable build needs no export from this item: no record shape changed. The new `signedOut` field sits on the local sync row; a row without it reads false, so DB_VERSION and DATA_VERSION stand.

## Deferred Human Verification

For the orchestrator to put on Mark's List after a deploy (this item verifies nothing on a device: every result is jsdom, Playwright WebKit and desktop Chrome on the Mac against the local dev entry; nothing is deployed):

1. On the iPad, with three renames saved in Airplane Mode, turn Airplane Mode off. Expect: the bar reads Up to date within about a minute with no press and no trip to the Home Screen (the step of check-sync-offline-ipad that failed).
2. Optional, if Mark wants it: on the iPad, reload This device while the sign-in has run out. Expect: the bar reads Sign in again from the first word, never Up to date or a waiting line first.
3. Optional: on the iPad, press Send now within a second of returning to the tab. Expect: Sent 1 change, not Nothing to send.

## Known Stubs

None.

## Threat Flags

None. No new endpoint, header or body field; the only new stored field is a boolean on the local sync row.

## Self-Check: PASSED

- 546b0b76 and 85e76459 are on main (`git rev-list --count c4c9f636..HEAD` is 2).
- The five files changed under app/ and no file under .planning/phases/.
- The whole suite passes (213 files, 7249 tests).
