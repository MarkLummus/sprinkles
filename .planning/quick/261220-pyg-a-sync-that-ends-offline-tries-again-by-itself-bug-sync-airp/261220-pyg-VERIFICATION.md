---
phase: quick-261220-pyg
verified: 2026-12-20T19:45:00Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - .planning/quick/261220-pyg-a-sync-that-ends-offline-tries-again-by-itself-bug-sync-airp/261220-pyg-PLAN.md
  - .planning/quick/261220-pyg-a-sync-that-ends-offline-tries-again-by-itself-bug-sync-airp/261220-pyg-SUMMARY.md
  - app/src/central/sync.js
  - app/src/central/sync.test.js
  - app/src/store/repository.js
  - app/src/ui/DeviceState.events.test.jsx
  - app/src/ui/DeviceState.jsx
covered_digest: "v4:sha256:a2047f872a9ad074aa2da013939ac0476d8a60e9ce77c6d8c8c8a87cb787885e"
behavior_unverified: 0
human_verification:
  - test: "iPad: save three renames in Airplane Mode, then turn Airplane Mode off"
    expected: "The bar reads Up to date within about a minute with no press and no trip to the Home Screen"
    why_human: "Real iPad Wi-Fi reconnect timing; deferred to Mark's List after a deploy (project convention)"
  - test: "iPad: reload This device while the sign-in has run out"
    expected: "Bar reads Sign in again from the first word, never Up to date or a waiting line"
    why_human: "Device only (optional)"
  - test: "iPad: press Send now within a second of returning to the tab"
    expected: "Sent 1 change, not Nothing to send"
    why_human: "Device only (optional)"
---

# Quick 261220-pyg Verification Report

**Goal:** A sync that ends Offline tries again by itself while changes wait (bug-sync-airplane-off-does-not-send); Send now pressed just after returning does not answer "Nothing to send" for a change that run sent (bug-sync-send-now-says-nothing-to-send); a reload while signed out never shows Up to date before Sign in again (bug-sync-signed-out-reload-flashes-up-to-date). Each fix has a test that fails first.
**Status:** passed
**Re-verification:** No

## Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | After an Offline end with changes waiting and a visible page, a try again runs at 5, 10, 20, 40 s then every 60 s, and the first try that gets through sends | VERIFIED | `DeviceState.jsx` has `RETRY_WAITS_MS = [5000,10000,20000,40000,60000]`; `start()` calls `retryLater()` when `result.end === 'offline' && visible() && engine.getState().waiting > 0`; last wait repeats via `Math.min(step, len-1)`. R1/R2 pass at HEAD and fail at BASE source. |
| 2 | The tries are quiet; no new string | VERIFIED | Diff touches no word/string source; engine's `offline` flag unchanged; R1 records every provider value (offline true, waiting 1) in test and passes. No change to `syncState.js`/Shell. |
| 3 | Series stops on success, hidden page, nothing waiting, or any non-Offline end; every event restarts at 5 s; one timer, cleared on unmount | VERIFIED | `start()` resets `step=0` for any non-'retry' reason and in the else branch; timer callback ends the series when not visible or `waiting === 0`; `hidden()` clears only a retrying timer; `release()` -> `clear()`; `schedule()` clears first; `retryLater` returns when `timer !== null`. R3, R4, R5, R6 pass. No `setInterval` in DeviceState.jsx; sync.js non-comment `setTimeout(` count is 2 (unchanged). |
| 4 | A Send now press that joins a running run answers for both runs (Sent 1 change) | VERIFIED | `chainSent` added in `sync.js`, reset at new chain in `run()`, summed in `settle`, used for `lastResult`; `run()` return still `{ end, newWork }`. S1 fails at BASE source ("expected { kind: 'nothing' } to equal { kind: 'sent', count: 1 }"), passes at HEAD. |
| 5 | signedOut stored on the device row; ok end clears it; offline/busy leave it; opening read takes it, `?signin` return and re-read after ran message do not | VERIFIED | `settle` writes `recordSyncOutcome({ signedOut: true })` on signedOut end and `signedOut: false` in the ok write; `recordSyncOutcome` merges `signedOut`; `reread({ opening = false })` only sets `patch.signedOut` when opening; provider reads `?signin` in first render into a ref and passes `opening: !ref`; `takeRan`/createSync still call plain `reread()`. S2, P1, P2 pass. The parked-row test (sync.test.js ~1204-1224) is unchanged (not in the removed-lines diff). |
| 6 | Each fix has a test that failed at BASE; exactly five existing test lines changed; full suite passes; only the five planned app files change; no `.planning/phases/` change | VERIFIED | See below. |

**Score:** 6/6

### Independent checks run by the verifier

- Reverted `DeviceState.jsx`, `sync.js`, `repository.js` to BASE c4c9f636 in a scratch worktree (since removed) with HEAD tests: **9 failed, 87 passed** in the two files. The nine are R1, R2, R3, R5, R6 (events), P1 (events), S1, the edited signedOut test and S2 (sync.test.js). R4 and P2 passed at BASE, as planned. This matches the SUMMARY's RED record (5 + 1 + 3).
- At HEAD: `npm --prefix app test -- src/central/sync.test.js src/ui/DeviceState.events.test.jsx src/ui/DeviceState.test.jsx` -> 3 files, 105 passed.
- At HEAD: whole suite `npm --prefix app test` -> 7249 passed, 0 failed.
- `git diff c4c9f636 85e76459 --name-only`: exactly `app/src/central/sync.js`, `sync.test.js`, `app/src/store/repository.js`, `app/src/ui/DeviceState.events.test.jsx`, `app/src/ui/DeviceState.jsx`. No file under `.planning/phases/` changed.
- Removed lines in the test files: sync.test.js 2 (the test name and the `toEqual(before)` line); events file 3 (K41 name, two `advance(10000)` lines). Five lines total, as planned.
- Two commits exist on main (546b0b76, 85e76459), each holding only the planned files; tests and code were committed together per the plan, the red proof being the BASE run above and in the SUMMARY.

### Key links

| From | To | Status |
|------|----|--------|
| DeviceState.jsx `start()` `result.end === 'offline'` arms the timer | sync.js run result | WIRED |
| DeviceState.jsx mount effect `reread({ opening: ... })` | sync.js `reread` opening option | WIRED |
| sync.js `settle` `recordSyncOutcome({ signedOut })` | repository.js `recordSyncOutcome` | WIRED |
| ThisDevicePage reads `sync.lastResult` after `run('send-now')` | sync.js chainSent-based lastResult | WIRED (file unchanged, reads the field) |

### Anti-patterns

Scanned the changed source files' added lines: no TBD/FIXME/XXX/TODO markers, no stubs, no `setInterval`, no `dangerouslySetInnerHTML`. None found.

### Behavior-dependent truths

Truths 1, 3, 4, 5 assert timer, cancellation and ordering behavior. Each is exercised by a passing behavioral test (R1 to R6, S1, S2, P1, P2) that I confirmed red at BASE source and green at HEAD. None is left present-but-unverified.

### Not independently re-run

The Playwright WebKit/Chrome scratch walks (part a/b and the default, --offline, --signin, --couldnt-check modes) were not re-run; their outputs live in the executor's scratch folder and the SUMMARY claims WALK PASS. The jsdom tests above cover the same behavior; the walks are corroboration, not a must-have I could falsify here. The SUMMARY also records an honest deviation: the scratch walk's step 8 was altered because the region briefly says "Offline." before "Up to date." (predates this item; same at BASE).

### Observations (not gaps)

- Plan truth 2 says the polite region says nothing more until Up to date; the SUMMARY reports it can say "Offline." for a moment when a send goes through while the offline flag still stands. It predates this item and does not touch a must-have's behavior in the tests, so it is noted, not a gap.
- Result line left by an earlier offline press stays after a try again goes through: bug-sync-result-line-outlives-its-state (item 261220-pyi), out of scope.
- Phase 17 D-13 is amended for an Offline end only, recorded in the SUMMARY and the DeviceState.jsx header comment.

### Requirements

| Requirement | Status |
|-------------|--------|
| bug-sync-airplane-off-does-not-send | SATISFIED (jsdom; device check deferred) |
| bug-sync-send-now-says-nothing-to-send | SATISFIED |
| bug-sync-signed-out-reload-flashes-up-to-date | SATISFIED |

## Human Verification (deferred to Mark's List per project convention; does not change status)

1. iPad, three renames saved in Airplane Mode, then Airplane Mode off. Expect: bar reads Up to date within about a minute with no press.
2. iPad, reload This device with sign-in run out (optional). Expect: Sign in again from the first word.
3. iPad, Send now within a second of returning to the tab (optional). Expect: Sent 1 change.

## Gaps Summary

None. Every automated must-have is delivered in code and proved by tests that fail at BASE and pass at HEAD.

---

_Verified: 2026-12-20_
_Verifier: Claude (gsd-verifier)_
