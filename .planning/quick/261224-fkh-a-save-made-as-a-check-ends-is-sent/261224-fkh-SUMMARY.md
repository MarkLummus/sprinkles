---
phase: quick-261224-fkh
plan: 01
quick_id: 261224-fkh
subsystem: sync
tags: [sync, save, clear, debounce]
status: complete
requirements-completed: [bug-save-as-check-ends-waits]
requires:
  - phase: 17
    provides: "the sync engine and the provider's one debounced run"
provides:
  - "a Save or a Clear made at any moment of a run is sent by that run or by one starting a second after it, on every end (one window)"
  - "repository change signal { saved: true } for a maker's write"
affects: [release-check]
key-files:
  modified:
    - app/src/central/sync.js
    - app/src/store/repository.js
    - app/src/ui/DeviceState.jsx
    - app/src/central/sync.test.js
    - app/src/ui/DeviceState.events.test.jsx
    - app/src/store/otherTabs.test.js
    - .planning/state-machines/INVENTORY.md
key-decisions:
  - "The engine counts the maker's writes; a run's end asks for one more run when it did not take one in, whatever way it ended"
  - "No await between the last comparison and the setState that ends the run"
commits: 3
plan_head_before: 447f8ca4ae8b7fbc6ccd74a68e654944bb38e4d6
plan_head_after: 3d6371cfa37e91faf6b15e69001154e5bc50fde9
actuals:
  tokens: 6800
  tasks: 2
  commits: 3
duration: 9min
completed: 2026-12-24
---

# Quick 261224-fkh: a save made as a check ends is sent

The engine now asks for one more run whenever a Save or a Clear was made that the run did not take in, on every end, not only on ok.

## Commits

- `05320fbb` test(261224-fkh-01): failing tests
- `9f328d08` fix(261224-fkh-01): the change
- `3d6371cf` docs(261224-fkh-01): inventory, part J entries 1 and 8

## Red points (the old code)

Answers of a run at which something still waited 1 s and a run after the cause was lifted:

| The run ends | Answers | Lost at |
|---|---|---|
| ok, nothing to send | 16 | Save 12 to 16; Save not awaited 11, 12; Clear 13 to 16 |
| ok, something sent | 28 (see below) | Save 24 to 28; Save not awaited 23, 24; Clear 25 to 28 |
| offline | 8 | 1 to 8 |
| failed, signedOut, updating | 9 | 1 to 9 |
| busy | 4 | 1 to 4 |

Also red: the five "keeps ending" cases (1 run where 2 were expected), the joined-run case in `sync.test.js`, and the two
`otherTabs.test.js` lines. 19 failed, 110 passed. No follow-up request in the next 4 s at any point, before or after.

## Green

- Targeted (`src/central src/ui/DeviceState src/store tests/sync-ladder.test.js`): 1018 passed in 29 files.
- Full suite: 7695 passed in 219 files.
- Builds: `SPRINKLES_CENTRAL=on` and plain, both into a scratch folder. `app/dist` untouched.

## Browser reading

The planner's `race5.mjs` on the switch-on build of the committed code, 40 renames, eight busy processes beside it, once per engine.
NOT SENT in 4 s: Chrome 0, WebKit 0. Planner's figures for the old code: Chrome 4 of 40, WebKit 0 of 40. WebKit never showed
the fault, so its reading only shows no harm.

## Deviations from the plan

**The "something sent" count.** A run that sends one change has 26 repository answers, not 28. The planner's scratch sweep armed
straight after the Save it wanted sent, so that Save's recount (`waitingCount`, `lookAtEntries`) was still out and was counted.
The first red run here, with the recount settled first, stopped at "expected 26 to be greater than or equal to 28". The sweep now
starts the run right after that Save, as a press just after a Save does, which covers the 26 and the 2. The counts are the
plan's. `DeviceState.jsx` changed in comments only, as planned.

## For the release run

No new entry in the list. The sync walk modes this change touches (default, `--two-tabs`, `--offline`, `--signin`,
`--couldnt-check`, the rest of the list) were not run in this job; they run in the release check on the committed tree.

## Not verified

- Nothing on a device.
- `tooOld` has no sweep and no test of its follow-up run (the plan: read, not swept).
- Not touched, as planned: a run that ends busy beside a window whose run ends quiet, a failed run's lack of a retry, a Clear
  that waits offline with nothing else.

## Known stubs

None.

## Self-Check: PASSED

The three commits are ancestors of HEAD and the seven files are in their diff.
