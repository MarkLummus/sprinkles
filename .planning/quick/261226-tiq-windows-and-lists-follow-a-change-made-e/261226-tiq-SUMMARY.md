---
phase: quick-261226-tiq
plan: 01
quick_id: 261226-tiq
subsystem: sync
tags: [sync, focus, web-locks, two-windows]
requires:
  - phase: quick-261226-tip
    provides: makeRunner's one timer, which this builds on
provides:
  - A focus of a visible window checks for changes, at most once a second
  - A held change lands when the last window holding it goes, also when this window held the record too
affects: [sync, two-windows]
tech-stack:
  added: []
  patterns:
    - "Only focus gives way to a recent run; a return to the page always checks"
key-files:
  created: []
  modified:
    - app/src/ui/DeviceState.jsx
    - app/src/ui/DeviceState.events.test.jsx
    - app/src/ui/DeviceState.closedWindow.test.jsx
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
    - app/scripts/release-checks.mjs
    - .planning/state-machines/INVENTORY.md
    - .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs
key-decisions:
  - "The rule reads performance.now() and applies to focus only; visibilitychange, pageshow and online are unchanged"
  - "The closed-window wait is decided again on each pen close in this window, by a count of closes"
requirements-completed: [bug-sync-lists-keep-old-name-other-window, bug-sync-both-windows-pen-keeps-change-held, decide-sync-check-on-window-focus]
actuals:
  tokens: 5400
  tasks: 3
  commits: 5
commits: 5
plan_head_before: 8f756552871aa9f5ae1cda3e3f8178ea0979d4dc
plan_head_after: 79d6b90dcfb529e02f3d504a943909ed6bf5a855
duration: 32min
completed: 2026-12-27
status: complete
---

# Quick 261226-tiq: Windows and lists follow a change made elsewhere Summary

A click into a Sprinkles window now checks for changes, and a change held for two windows lands when the last of them lets go.

The focus events in the tests and the walk were dispatched by script. **Nothing is device-verified.**

## Commits

| Commit | What |
|---|---|
| 1b10b66b | test(261226-tiq-01): the two held-change tests |
| 4683fca5 | fix(261226-tiq-01): `pensClosed` added to the closed-window effect |
| c419c90a | test(261226-tiq-02): F1 to F7 and the unmount |
| f4d2ab12 | feat(261226-tiq-02): the focus listener and `focusDue` |
| 79d6b90d | test(261226-tiq-03): walk checks 25 to 29, count 29, inventory, one probe line |

`bug-sync-lists-keep-old-name-other-window` needed no code: the plan records it as already gone (17.1 plan 02). It was not rerun here.

## Red runs

**Task 1**, `DeviceState.closedWindow.test.jsx`: `Tests  1 failed | 3 passed (4)`.

```
× this window's pen closes first: still held; then window 2 goes: the change lands, with no request
  Error: the state did not reach the expected value   (in landed(), after window 2 goes)
```

The other new test passed already, as the guard the plan expected.

**Task 2**, `DeviceState.events.test.jsx`: `Tests  6 failed | 72 passed (78)`.

```
× F1: a focus more than a second after the last run checks once
× F3: a second focus within a second of the last run does nothing; a second after it, it checks
× F5: with the store failing, a focus runs at once, and the next try comes 5 s after that run ends, on the one timer
× F6: a focus whose run found another window syncing does not stop the return that follows from sending
× F7: with the clock standing still, a focus checks, and a return after it checks again
× after the unmount a focus starts nothing, and its listener is gone   (expected [] to have a length of 1)
```

F2 (8 cases) and F4 passed already, as guards. F6 and F7 were red because each first asserts that the focus ran.

The guards were then tried against two wrong rules (the file was restored after each):
- focus always runs: 10 failed (the 8 F2 cases, F3, F4);
- a return is also skipped after a recent run: 2 failed (F6, F7).

## Proof

Build of f4d2ab12 with `SPRINKLES_CENTRAL=on`; the walks and the probe ran on it, the full suite on 79d6b90d.

- Full suite: `Test Files  231 passed (231)`, `Tests  8548 passed (8548)` (baseline 8531).
- two-tabs: `WALK PASS 29 checks`, WebKit and Chrome.
- pens: `WALK PASS 32 checks`, WebKit and Chrome.
- 261223-mow probe: `PROBE PASS 40 checks`, WebKit and Chrome (the plan says 38; the count is 40).

Outputs are in `/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tiq/run/` (`walks/`, `suite.log`, `red-1.log`, `red-2.log`, `mutant-*.log`); the failed first runs are in `walks/first/`.

## Deviations from Plan

**1. [Rule 3 - Blocking] One line in the 261223-mow probe, a file the plan does not list.** Its step "another device's change, page reached by a History link" failed in Chrome on the committed build in 3 of 4 runs: device B's bar read "Up to date" right after its Rename, so window 1 was nudged before B had sent. `renameOnB` now waits 700 ms before that wait, as the walk does. No check changed.

- A build without this task's two app commits passed the probe (1 run).
- A separate script doing B's Rename during B's own run saw the early "Up to date" 4 of 24 times without them and 5 of 24 with them.
- So the early answer is not new with this task. Why the probe met it so often on the new build is not explained.

**2. Tests.** The unmount case also asserts that the listener is removed, since a disposed engine would make no request either way.

The app code is the plan's.

## Issues Encountered

My first walk section failed two checks in Chrome: B renamed the recipe before pulling A's earlier name, which made a real clash copy. The walk's `renameOnB` now waits for B to show A's name. The fix is in 79d6b90d.

## Found, not fixed

**A window's bar can read "Up to date" for a moment after a Save made while its own sync is running.** The Save is still sent about a second later. Seen by script in Chrome only, with and without this task; whether it is older than 261226-tip was not checked. It needs a List row if Mark is to triage it.

## Left alone

- With three windows, one opened after the wait began is not waited for.
- On the print sheet a change that arrives redraws the sheet, as it already does on a return to the page.
- A browser that raises focus with the page already visible, and visibilitychange after it, checks twice (decided in the plan).

## Not tried

- Which event real Safari or Chrome raises first on a return. No real focus event appeared in the Playwright runs that logged them.
- By reading only: a window that closes in the few milliseconds between this window's pen closing and the wait being set again is not waited for; the next run would land the change.

## Check for Mark, after the deploy

For the orchestrator to walk first and then hand over: "Put Safari and Chrome side by side on the Mac, both on the same recipe. Rename it in one and wait for Up to date. Click once on an empty part of the other. Expect: the new name within a few seconds, with the page where it was."

## Known Stubs

None.

## Self-Check: PASSED

The five commits are ancestors of HEAD, the seven modified files are in `git diff --name-only 8f756552..79d6b90d`, and `app/src/central` is not among them.
