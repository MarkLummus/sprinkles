---
phase: quick-261227-c2n
plan: 01
subsystem: sync triggers
tags: [sync, pointerdown, focus, ipad]
status: complete
requires: [quick-261226-tiq]
provides: "a click or a touch into the window checks for changes, one rule on the runner's one timer"
key-files:
  modified:
    - app/src/ui/DeviceState.jsx
    - app/src/ui/DeviceState.events.test.jsx
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
    - app/scripts/release-checks.mjs
    - .planning/state-machines/INVENTORY.md
decisions:
  - "pointerdown (window, capture) and focus ask for a check 1 s later, and no sooner than 10 s after the last run's start"
actuals:
  tokens: 14500
  tasks: 2
  commits: 3
commits: 3
plan_head_before: 91447daebff74b97106a8899b4c3dab0e4a5f364
plan_head_after: 5bf16deee8fe448090aedcfc74f62665dcb49fdb
completed: 2026-12-27
---

# Quick 261227-c2n Summary: a tap into the window checks for changes

A click or a touch into a Sprinkles window now checks for changes, also where the browser sends no focus (iPadOS with both windows in sight). Not device-verified.

## What changed

- `pointerdown` on `window`, in the capture phase, and `focus` share one handler. In a visible page it arms the runner's one timer: 1 s, or what is left of 10 s from the last run's start. It asks for nothing before the open run, during a run, in the first second after a start, or while a debounce or a check already waits. It replaces a try again. A hidden page drops it.
- `FOCUS_QUIET_MS`, `focusDue` and `retrying` are gone.
- A return no longer checks twice.
- F1 to F7 are reworked into P1 to P11, F6, F7 and the unmount case. F5 (focus runs at once) is replaced by P5c. Tests outside that describe are unchanged.
- The two-tabs walk has three more checks an engine (30 to 32); the release list expects 32.

## Commits

- `2ed06029` test(261227-c2n-01): a press in the page asks for a check
- `97ac35d9` fix(261227-c2n-01): a tap into the window checks for changes
- `5bf16dee` test(261227-c2n-02): a real press in both engines, and the records

## RED

`DeviceState.events.test.jsx -t "click or a touch"` on the old code: 15 failed. The quoted lines:

```
P1: a press more than 10 s after ...          Error: the state did not reach the expected value
P1: a focus more than 10 s after ...          AssertionError: expected [ Array(1) ] to deeply equal []
P3: a press every 400 ms for 60 s ...         AssertionError: expected [] to have a length of 6 but got +0
P4: the iPad's own order ...                  AssertionError: expected [ …(2) ] to have a length of 1 but got 2
P5a: another window saves, a press here ...   Error: the state did not reach the expected value
P5b: a long offline spell ... / failed ...    Error: the state did not reach the expected value
P8: a focus while a run is out ...            AssertionError: expected [ …(2) ] to have a length of 1 but got 2
```

Also red: P2 (both entries), P5c, P10, F6 and F7 with a press, and the unmount case. P6, P9, P11 and the other P4 cases passed before the change; they are guards. `check tdd-red-evidence` on the P3 run: `RED_EVIDENCE_OK`. Semantic assessment: the target ran and failed on its planned assertion, because nothing listened for a press.

## Verification

- Targeted files (task 1): 199 of 199.
- Build with `SPRINKLES_CENTRAL=on` into the scratch folder: no error.
- On the committed code (`5bf16dee`), WebKit and Chrome each: two-tabs `WALK PASS 32 checks`, pens `WALK PASS 32 checks`, 261223-mow probe `PROBE PASS 40 checks`.
- Full suite: 8596 tests in 231 files pass (8579 before, 17 more).
- Outputs for the reviewer are in `/private/tmp/claude-501/s/472054619142/scratchpad/step6b/261227-c2n/exec/`: `red.log`, `build.log`, `two-tabs-*.log`, `pens-*.log`, `mow-*.log`, `suite.log`.

## Deviations from Plan

- The red message for the iPad's order first read "did not reach the expected value"; one redundant wait was removed from P4 before the test commit, so that it reads "got 2".
- The walk, list and inventory were committed before the walks ran, so that the runs are of committed code.
- The walks and the probe ran side by side, 5 s apart, each with its own TMPDIR (the walk's scratch folder is fixed under it), not one after another as in the plan's verify line.
- `hidden()` is as in the trial: with nothing waiting it also puts the try-again series back to its start, which the next return does anyway.
- The RED record is in `.gsd/tdd-evidence/quick-261227-c2n/` (self-ignored).

## Left alone

- A press on the keyboard alone starts no check. A page that loads and is shown a moment later can still ask twice (seen once, in planning).
- As after any check, but now a second after a press: the print sheet jumps to the top when a change lands (300 to 0), so also while he scrolls it; on the Notebook a batch from another device moves its recipe to the top and the rows down about 97 px, so a second tap can open the wrong one; a selection in the changed name is lost.
- In Windowed Apps the return from the Home Screen tells the page nothing, so the next press is what checks.
- Not tried: Mark's iPad, Chrome on iPad, Safari's own second window, a real click between two Mac windows, and the `signin`, `late`, `import` and `set-aside` walks (the release check runs them before the deploy).

## For the orchestrator

The row bug-click-into-window-does-not-check closes when the change is live and Mark has seen it on the iPad. The check to hand over after the deploy:

"On the iPad, open Sprinkles in Safari and take the Update if the bar offers it. Put Chrome beside it, both on the same recipe. Rename it in Chrome, Save, and wait for Up to date. Tap once on an empty part of the page in Safari. Expect: the new name about a second later, ten seconds at worst, with the page where it was."

## Self-Check: PASSED
