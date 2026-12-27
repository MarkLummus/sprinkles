---
phase: quick-261226-tip
plan: 01
quick_id: 261226-tip
subsystem: sync
tags: [sync, retry, web-locks, two-windows]
requires:
  - phase: 17-changes-travel-between-the-devices
    provides: the sync engine, the provider's try again after an Offline end, the two-tabs walk
provides:
  - One try again for an Offline, failed, updating or busy end and for another window's Save or Clear
  - Send now answers for what was sent, however the run ended
affects: [261226-tiq, 261226-tio]
tech-stack:
  added: []
  patterns:
    - "One timer a window, judged when it fires (engine state, then what the store holds unsent), never by a message from another window"
key-files:
  created: []
  modified:
    - app/src/ui/DeviceState.jsx
    - app/src/ui/DeviceState.events.test.jsx
    - app/src/central/sync.js
    - app/src/central/sync.test.js
    - app/src/ui/ThisDevicePage.jsx
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
    - app/scripts/release-checks.mjs
    - .planning/state-machines/INVENTORY.md
key-decisions:
  - "A window relies on its own clock, not on another window's ran message; subscribeRan and the busy-end rule are gone"
  - "Offline with nothing waiting is tried again too (Mark, 2026-12-26)"
requirements-completed: [bug-sync-save-waits-when-other-tab-run-ends-quiet, bug-sync-save-then-close-window-waits, bug-failed-sync-says-will-try-again, bug-sync-offline-clear-not-tried-again, bug-sync-send-now-says-no-connection-after-sending]
actuals:
  tokens: 12700
  tasks: 3
  commits: 6
commits: 6
plan_head_before: ffeb6dbcb583d75488fd4d1b1ad1241a9cb73051
plan_head_after: 4029d3751bfd8f9f885f556160bb6ef4501dcae2
duration: 10min
completed: 2026-12-27
status: complete
---

# Quick 261226-tip: Every Save is sent and the bar says what Summary

One timer now sends whatever is unsent after an Offline, failed, updating or busy sync and after another window's Save or Clear, and Send now answers for what was sent.

## Commits

| Commit | What |
|---|---|
| be731f16 | test(261226-tip-01): red tests for the one try again |
| 136bab7c | fix(261226-tip-01): DeviceState.jsx; `subscribeRan` removed |
| 8291b250 | test(261226-tip-02): red tests for Send now's answer |
| d2676715 | fix(261226-tip-02): `settle` asks `chainSent > 0` first |
| dcce7f71 | docs(261226-tip-02): two comments in ThisDevicePage.jsx |
| 4029d375 | test(261226-tip-03): walk checks, release-checks count, inventory |

## Red runs

**Task 1**, `DeviceState.events.test.jsx` on ffeb6dbc: `Tests  17 failed | 46 passed (63)`. The failures:

- busy: "a run that finds another window syncing is tried again while something is unsent..." (no try at 5 s)
- R4, and the three "a try that finds another window syncing does not end the series" cases (offline, failed, updating)
- "another window's Save during a run that ends failed / updating does not end the series"
- the four "a run that ends failed / updating is tried again" cases
- the three changed pins (failed, updating, busy "followed by one run": `expected 2 to be 3`)
- another window's Save, and its Clear, not sent from there: no send at 5 s
- "a Clear pressed with no connection, nothing else waiting, is sent by the next try"

The rest were `Error: the state did not reach the expected value`, the wait for a run that never came. Passing already, as guards: the refused changes (T5), another window's Save that reaches the store first, the hidden page, the busy end with nothing unsent, and the Offline case of "another window's Save during a run".

**Task 2**, `sync.test.js`: `Tests  3 failed | 191 passed (194)`.

```
- "count": 1, "kind": "sent"     + "kind": "offline"      (connection lost after the send)
- "lastResult": {count 1, sent}  + "lastResult": null     (store failing after the send)
- "count": 10, "kind": "sent"    + "kind": "offline"      (eleven changes, second send lost)
```

## Proof on the committed code

The walks ran on the tree that became 4029d375, built with `SPRINKLES_CENTRAL=on`; the full suite ran on the same tree.

- Full suite: `Test Files  231 passed (231)`, `Tests  8531 passed (8531)` (baseline 8511).
- two-tabs: `WALK PASS 24 checks` in WebKit and Chrome. A closed tab's Save was sent by tab 1 after 5159 ms (WebKit) and 5158 ms (Chrome).
- offline: `WALK PASS 6 checks` in both. couldnt-check: `WALK PASS 23 checks` in both.

Outputs are in `/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tip/` (`red-1.log`, `red-2.log`, `green-1.log`, `green-2.log`, `suite.log`, `walks/`, `central/`).

## Deviations from Plan

**1. [Rule 1 - Bug] Two comments in ThisDevicePage.jsx.** Task 2 made them untrue ("none for a run that did not go through"). Comment only, in a file the plan does not list (dcce7f71).

**2. Test placement.** The `subscribeRan` test went in the fix commit, with the function. T2 and T4 sit inside the save-sweep describe to use `swept`, which now also returns its database factory. T1's "nothing unsent" case replaces "another tab's run with nothing waiting here starts no run" and mounts under the fake clock.

The code itself is the plan's, from `tip-fixed.diff` for DeviceState.jsx, with comments and the `subscribeRan` removal added.

## Left alone

- A window that hangs in the middle of a sync keeps the lock, so the others show "1 change waiting" until it ends or closes. A tab the iPad has put to sleep mid sync could do the same; not tried.
- "Last sent" keeps its older time when the connection goes right after a send.
- When another window's check ends failed or updating and that window closes, this one reads "Couldn't check" and "Sprinkles will try again" with no timer of its own until the next event or, after 261226-tiq, a click.

## Not tried

- An event that starts a run while the timer's store read is out: by reading, the timer then joins that run and one more pass follows it. No two runs overlap. No test places an event there.
- The four new walk checks were not run against the old code.
- **Nothing is device-verified.** The walks are Playwright WebKit and desktop Chrome, not the iPad or Safari.

Plan 261226-tio names 20 checks for two-tabs; it is now 24.

## Known Stubs

None.

## Self-Check: PASSED

The eight modified files are in `git diff --name-only ffeb6dbc..HEAD`, all six commits are ancestors of HEAD, and `grep -rn "subscribeRan\|endedBusy" app/src` finds nothing.
