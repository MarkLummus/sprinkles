---
phase: 17-changes-travel-between-the-devices
plan: 13
subsystem: sync
tags: [sync, events, debounce, broadcast-channel, device-state, web-locks]
status: complete

requires:
  - phase: 17-08
    provides: createSync (run, applyHeld, getState, subscribe, reread, dispose), SYNC_LOCK_NAME, the channel post
  - phase: 17-09
    provides: DeviceStateProvider (the engine per mount, sync, run)
  - phase: 17-10
    provides: the bar, which reads the engine's state
  - phase: 17-11
    provides: This device (Send now, Check now), signIn
  - phase: 17-12
    provides: the pen holds and the sync notices that read sync.applied
provides:
  - "DeviceState.jsx: the events that start a run (open, online, page visible, pageshow persisted, one second after a store change, Send now) and no others"
  - "sync.js: ran posted after every run that wrote anything, with the applied lists; the receipt (one re-read, applied raised, no request); subscribeRan"
affects: [17-14, 17-15, 17-16]

requirements-completed: [SYNC-03, SYNC-04, SYNC-05]

key-files:
  created:
    - app/src/ui/DeviceState.events.test.jsx
  modified:
    - app/src/ui/DeviceState.jsx
    - app/src/central/sync.js
    - app/src/central/sync.test.js
    - app/src/ui/Shell.behind.test.jsx
    - app/src/ui/Shell.sync.test.jsx
    - app/src/ui/ThisDevicePage.test.jsx
    - app/src/ui/DeviceState.test.jsx

key-decisions:
  - "One runner per engine holds the debounce timer and the end of this tab's last run; every run it starts clears a waiting debounce, and a run is followed by one debounced run only when it ended ok with newWork"
  - "ran carries the applied lists only when the run raised applied; a run that only sent, set a record aside or changed the failed state posts a bare ran, and the receiver re-reads"
  - "The open run starts after the engine's first read of the device has landed"

actuals:
  tokens: 19000
  tasks: 3
  commits: 6
plan_head_before: 01c5671f067bacb448d40be30cd754b94c5035cd
plan_head_after: e0a37a40b16fd8b13eb05bc7d3c5088ed87a8681
commits: 6

duration: about 2 h
completed: 2026-12-16
---

# Phase 17 Plan 13: The events that start a run Summary

**A joined device now syncs on open, online, return to the page, one second after a store change and Send now, and on nothing else; a second tab follows the first tab's `ran` message with one re-read and no request, and a tab skipped for the lock runs once more when the other tab says it has run.**

## What was built

- **`app/src/ui/DeviceState.jsx`.** `makeRunner(engine)` (module level) holds the one debounce timer (1000 ms) and the end of this tab's last run. `start(reason)` clears a waiting debounce, runs the engine and, when the run ended ok with `newWork`, schedules one debounced run; any other end schedules none (K41). The value's `run` and `signIn` go through it, so Send now, Check now and Sign in again clear a waiting debounce (a Save followed at once by Send now makes one run and its Result line is that run's). One effect adds `online` (window), `visibilitychange` to visible (document) and `pageshow` with `persisted` true (window), subscribes to the store's change signal (a change while `sync.running` starts no debounce, T-17-36) and to the engine's `subscribeRan`, and removes all of it, and clears the timer, on unmount. The `offline` event starts nothing. The open run starts once per mount (a ref shared under StrictMode) after the engine's first read of the device has landed (Deviation 2). A `sleep` prop (default none) reaches `createSync`, so tests need not wait out the real tries.
- **`app/src/central/sync.js`.** `ran` is posted at the end of every run that wrote anything: `acc.wrote` (an answer to a send that changed a record, a pull, a hold, a kept row), `acc.touched` (a pull that set a record aside, new), a send of any change (`progress.sentChanges > 0`, so a send-only run posts), or a changed stored failed state. The message carries `applied: { recipeIds, keptRecipeIds, heldRecipeIds }` (ids only) when the run raised applied, and is a bare `{ type: 'ran' }` otherwise. On receipt (`channel.onmessage`) the engine calls its one `reread()` (counts and the device row, F3), raises `applied` with the lists the message carries when it carries them, then calls the `subscribeRan` listeners. No request is made. A busy tab's provider listener schedules one debounced run when its own last run ended `busy` and `waiting > 0` (E28, X51).
- **Tests.** `DeviceState.events.test.jsx` (21 tests): the open run, the three browser events and the offline event, the behind device, the debounce (one second, not before; three changes, one run; no debounce during a run; a run's end with unsent work followed by one; an offline end followed by none; Send now, online and visible each clear the debounce so one run is made), two events in one run coalesced with at most one request in flight, the busy-then-`ran` case, a tab whose last run ended ok or offline not running on `ran`, applied raised from a message with no request, unmount, StrictMode, and the no-`setInterval` scan. `sync.test.js` gains seven tests: `ran` after a send-only run and the other tab's count dropping with no request (E27), the applied lists, a bare `ran` that only re-reads, the failed state turning true and then false in a second engine (F3), `subscribeRan`, junk messages ignored and dispose.

## Task commits

1. **Task 1 (tracer): opening the app sends what waits** - `dd4a01e3`. The `<verify>` was automated only, so it was re-run after the commit (22 tests in `DeviceState.events.test.jsx` and `Shell.behind.test.jsx` passed): tracer verified end to end, expansion continued.
2. **Deviation 1, first: a run's end must not drop the first re-read** - `d6d5a249`.
3. **Task 2: the provider-backed tests hold with the open run** - `112c5e07` (also holds Deviation 2's DeviceState.jsx change).
4. **Task 3 RED** - `8b978035`; **GREEN** - `2246f713`; the two-tab test's channel fix - `e0a37a40`.

## Deviations from Plan

**1. [Rule 1 - Bug, a built rule in a file this plan owns] `sync.js`: a run's end dropped the first re-read's answer about the device row (own commit, `d6d5a249`).** The engine had one read sequence for `readCounts` and `reread`. The open run can end `busy` (another tab holds the lock) while the provider's first `reread()` is still in flight, and a run's end re-counts, which bumped the sequence and dropped the re-read's whole answer, the stored failed state and the check and send times included: a device whose stored failed state was true opened reading Up to date. At HEAD nothing ran at open, so nothing could overtake the read. The counts and the device row now have a sequence each; a run's end that writes the row still outranks an older re-read. One test (`sync.test.js`, "a run that ends busy while the first re-read is in flight...") fails without the change. This is what makes the plan's rule for Shell.sync.test.jsx (the lease held, the open run ends busy, the words stand) true.

**2. The open run starts after the engine's first read has landed, not at mount (`DeviceState.jsx`).** The plan says an effect runs `run('open')` once per mount. Started at mount, the run's end (re-count) overtook the provider's first `reread()` and `known` turned true with the engine's first, empty counts: a device with a change waiting was "known" at 0 for an instant (a flash of Up to date, and a flaky `DeviceState.test.jsx`). Starting the run in the first re-read's `.then` fixes it; the run is still once per mount (a ref), still under StrictMode, and still goes out beside the open check. Effect on Shell.behind.test.jsx: the StrictMode request test waits for the run's request.

**3. `sleep` prop on `DeviceStateProvider`** (not in the plan; the same kind of test seam as `navigate`). Shell.behind.test.jsx's offline pin needs the open run's three tries to pass at once; the real waits are 1 s and 3 s.

**4. `ran` is posted after a run that only set a record aside** (`acc.touched`), beyond the plan's list ("a send's answers, a pull, a hold, a kept row"): a set-aside note changes the To look at count another tab reads. It is the same condition and costs nothing.

**5. Moved pins, each with a line saying plan 17-13 moved it.**
- `Shell.behind.test.jsx`: the Save test's "only GET /api/state" became GET /api/state or /api/changes with nothing posted; the StrictMode test is one /api/state and one `/api/changes?after=0&limit=25&only=kept`, a sorted list; the "opened with no connection" test reads Offline over "Changes are kept on this device and send when the connection returns." once the open run has ended offline (the plan said "Offline"; the words are `pageBlock`'s). The "1, then 3 changes waiting" test waits for the open run's end before its Saves (it was flaky otherwise: the run sent the first Save).
- `Shell.sync.test.jsx` (two tests: the "2 changes waiting" words and the stored-failed-state test), `DeviceState.test.jsx` (the send test, the known test, both held-version tests), `ThisDevicePage.test.jsx` (the Send now tests, every Couldn't check test, the To look at tests through `deviceWithEntries`, and the Sign in again tests through `signedOutDevice`): by the plan's rules. Words read at open mount with `repository.takeSyncLease('another tab', Date.now(), 60000)` taken first on the repository the provider is given; a test that wants a run calls `releaseSyncLease('another tab')` first; tests that make their own states wait for the open run's end (the device row's `lastCheckedAt` is set) and only then save and press. The held-version tests register the pen before the provider mounts and clear the request list after the test's own run. `Shell.tools.test.jsx` is run and not changed.

Total: 5 (one a built rule changed in an owned file, first as the plan asks).

## Executor notes from Bishop's recheck, each recorded

- **F3, a second tab follows the first tab's check.** On receipt of `ran` the engine calls its one `reread()` (counts and device row), never a narrower read; the post for a changed failed state is kept. The line asked for in `sync.test.js` is there: a `ran` message turns a second engine's `failed` true and a later one turns it false.
- **Nine states.** `Shell.sync.test.jsx` holds nine lines already (the plan 17-10 file reads "nine"); the count is unchanged and no test was added or removed.
- **The Couldn't check tests** of plans 17-10 and 17-11 seed the stored failed state over a healthy fake; they are moved by the line-124 rule, and (decided with Mark, `decide-p17-updating-reads-couldnt-check`) that rule is the held sync lease, not an `updating` switch, because an `updating` end sets the stored failed state. Every test the rule covers mounts one way.
- **Release the held lease before a run that is meant to go through.** `releaseSyncLease('another tab')` is called before Send now, Check now, Sign in again and the engine runs in `DeviceState.test.jsx`. `takeSyncLease(owner, nowMs, ms)` and `releaseSyncLease(owner)` were read in `repository.js` as built before use.
- **Mark's decisions of 2026-12-16 hold.** An `updating` end sets the stored failed state and a `busy` end sets none; nothing here changes either.

## Known gaps

- **The two open rows are not settled by this plan's lines, so the plan is built as written.** A tab whose run ended `busy` does not hear the other tab's offline or signedOut flag until its own next run (`bug-p17-second-tab-keeps-old-offline-or-signin`): the plan keeps `ran` for a changed failed state only, and the receipt re-reads the stored fields only. The State block on This device reads `sync.offline` only while the bar also reads the browser's connection (`bug-p17-this-device-block-lags-bar-offline`): untouched. No test asserts either defect as wanted behaviour (the 17-08 test that documents the first stays as it was).
- **A narrow window.** A Save that lands after a run's `newWork` check and before its `running` flag clears is made while the run is "in progress", so it starts no debounce and the run's own end has already said "no new work". It waits for the next event. The window is a few milliseconds; closing it needs the engine to say newWork after clearing `running`, which is a change to plan 17-08's rule, not made here.
- **A ran message with no lists** (a send-only run) does not raise `applied`, so a page keyed on `applied` does not refresh after it: a sent record is unchanged on the device. The counts and the bar follow.
- **The sleep prop and the fake BroadcastChannel** are test seams; the provider's default engine uses the browser's channel and Web Locks as before.
- **Not looked at in a browser.** No Vite or preview server was started; nothing in this plan adds or changes a word or a visual. The real BroadcastChannel and Web Locks across two tabs, and a real `pageshow` from the back-forward cache on WebKit, are for plan 17-14's walk and plan 17-15's conformance.

## Known Stubs

None.

## Threat Flags

None. The only new surface is the `sprinkles-sync` channel's `ran` message, which carries ids only (T-17-33 neighbour; the trust boundary in the plan's model), and the provider's listeners.

## Verification

- Task 1 verify (`DeviceState.events.test.jsx`, `Shell.behind.test.jsx`): passing, 22 tests. Task 2 verify (the five files): passing. Task 3 verify (`src/ui src/central tests`): 122 files, 3546 tests passing.
- Full suite, `npm --prefix app test`, twice in a row: **213 files, 7163 tests, all passing** (baseline 212 files, 7135 tests: +1 file, +28 tests).
- Acceptance: `'open'` in DeviceState.jsx 1 (at least 1); `'online'` 3; `pageshow` 4; the `setInterval` scan 0; `plan 17-13 moved` in Shell.sync.test.jsx 3, ThisDevicePage.test.jsx 17, DeviceState.test.jsx 6; `Shell.tools.test.jsx` has no commit of this plan.
- Mutations tried and caught: no clear of the debounce in `start` (Send now test); the running check removed (two tests); newWork ignored (three); the busy rule removed (the offline-end test); waiting check removed (the nothing-waiting test); persisted ignored (the pageshow test); no clear on unmount (the unmount test); sentChanges left out of the post (E27); the receipt's re-read removed (four); the applied raise removed (one). Without the Deviation 1 change, the new engine test fails.

## Deploy

**Main is not safe to deploy once this lands** (K63), and stays so until plan 17-16 deploys it after PHASE17 PASS and Mark's answers to the rows before the deploy. This is the first build that sends on its own. A deployed build on a device that has joined, with the sign-in good, would now do this against the central store with no press: when the app opens (once the device's first read has landed, beside the open `/api/state` check) it runs the engine, which is `GET /api/changes` (the kept copies once per device, then the pull), `POST /api/changes` with everything that waits (the first writes this app makes to the maker's D1 copy), and a pull again; it runs again when the browser says it is online, when the page becomes visible or returns from the back-forward cache, one second after the last Save (and once more after a run that left a Save unsent), and when another tab says it has run and something still waits here; Send now and Check now run it as before. It never polls, and the offline event starts nothing. A default build and a device that has not joined are unchanged (the provider is not mounted).

## Self-Check: PASSED

- FOUND: app/src/ui/DeviceState.jsx, app/src/ui/DeviceState.events.test.jsx, app/src/central/sync.js, app/src/central/sync.test.js, app/src/ui/Shell.behind.test.jsx, app/src/ui/Shell.sync.test.jsx, app/src/ui/ThisDevicePage.test.jsx, app/src/ui/DeviceState.test.jsx.
- FOUND commits (ancestors of HEAD): dd4a01e3, d6d5a249, 112c5e07, 8b978035, 2246f713, e0a37a40.
- Full suite: 213 files, 7163 tests passing.
