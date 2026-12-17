---
phase: quick-261216-tsu
plan: 01
quick_id: 261216-tsu
subsystem: sync
tags: [web-locks, open-pens, sync, cancel]
status: complete
requirements:
  - bug-sync-pen-cancel-keeps-held-change-back
key-files:
  created:
    - .planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-lock-settle-probe.mjs
    - .planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-cancel-probe.mjs
  modified:
    - app/src/ui/openPens.js
    - app/src/ui/openPens.test.js
decisions:
  - "devicePenVersionIds waits for this tab's let-go lock requests to settle, then counts every listed pen lock; no timeout added (every pen lock is shared)"
commits: 2
plan_head_before: 34b31d4890e2e3cf0fdcec9cac627f0b300fc632
plan_head_after: 440e4d669bed67f39d67b6cf902e12f612c5c004
actuals:
  tokens: 9000
  tasks: 3
  commits: 2
---

# Phase quick-261216-tsu Plan 01: Pen Cancel shows the held change at once Summary

`devicePenVersionIds()` now waits for the requests of this tab's let-go pen locks to settle before it reads the lock list, so a pen that has just closed no longer counts as open and Cancel on a pen, on Rename and on the edit route lets the held change in at once, in WebKit and Chrome.

TSU_BASE: `34b31d4890e2e3cf0fdcec9cac627f0b300fc632`

The orchestrator's SUMMARY commit follows the two work commits, so `commits: 2` counts the probe commit and the fix commit; the SUMMARY commit is the third on the branch.

## Commits

- `249ba067` test(261216-tsu): measure the lock list after a let-go lock, and probe Rename and edit Cancel
- `440e4d66` fix(261216-tsu): a closed pen's own lock no longer holds the change it let go

## The measurement (Task 1, Part A)

`261216-tsu-lock-settle-probe.mjs`, 200 rounds per engine, page at a faked `https://probe.test/`:

```
LOCKS webkit rounds 200 listed-same-step 200 listed-after-settle 0 ua Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Safari/605.1.15
LOCKS PASS
LOCKS chrome rounds 200 listed-same-step 200 listed-after-settle 0 ua Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.0.0 Safari/537.36
LOCKS PASS
```

The gate passed: both engines list a let-go lock in 200 of 200 same-step queries and in 0 of 200 queries made after the request settled. This matches the planner's reading.

## Red

Run against the base `openPens.js` with only the new test added (13 passed, 1 failed):

```
FAIL  |app| src/ui/openPens.test.js > every tab of the device (K50) > a pen closed and asked about in the same step is no pen, over Node's real lock manager (no stub)
AssertionError: expected true to be false // Object.is equality
 ❯ src/ui/openPens.test.js:199:62
    199|     expect((await devicePenVersionIds()).has('v-real-lock')).toBe(false);
```

After the fix: `openPens.test.js` 14 of 14 pass; the five suites that use the module (`openPens`, `DeviceState`, `useSyncNotice`, `EditRoute.syncNotice`, `sync`) pass, 122 tests.

## The fix

In `app/src/ui/openPens.js`: `holdLock` keeps the request's settle promise on its `myLocks` entry (`{ released, settled }`) and adds the entry only once the request call has returned. `devicePenVersionIds` awaits every let-go entry's `settled` before `locks.query()`, then counts every listed `sprinkles-pen:` lock. The per-name counts, the subtraction loop and the `name`, `granted` and `gone` fields are removed. The two comments are rewritten for the new rule. The existing fake-lock test "a lock another tab holds on the same version stays a pen while this tab's own is let go" passes unchanged.

## Walk results, fixed build (`SPRINKLES_CENTRAL=on` build of `440e4d66`)

`--pens`, last line per engine:

```
webkit: WALK PASS 13 checks
chrome: WALK PASS 13 checks
PASS webkit Cancel shows the other device's change (sucrose 71 g) with "Updated from another device."
PASS chrome Cancel shows the other device's change (sucrose 71 g) with "Updated from another device."
```

`--two-tabs`, last line per engine:

```
webkit: WALK FAIL 1 lines
chrome: WALK FAIL 1 lines
PASS webkit after Cancel in tab 2 the page shows B's change (sucrose 71 g)
PASS webkit and says "Updated from another device."
PASS chrome after Cancel in tab 2 the page shows B's change (sucrose 71 g)
PASS chrome and says "Updated from another device."
FAIL webkit tab 2's list shows the name saved in tab 1, "Pineapple, walk two" tab 2's list kept the old name; tab 2's bar showed []
FAIL chrome tab 2's list shows the name saved in tab 1, "Pineapple, walk two" tab 2's list kept the old name; tab 2's bar showed []
```

The only FAIL line in each engine is "tab 2's list shows the name saved in tab 1", which belongs to 261216-tsv. Count of any other FAIL line: 0.

## Cancel probe

Base build (`$T/dist-before`, TSU_BASE tree): rename and edit each held yes, then STILL HELD, in both engines.

```
PROBE webkit rename held under the open form: yes
PROBE webkit rename STILL HELD 6 s after Cancel
PROBE webkit edit held under the open form: yes
PROBE webkit edit STILL HELD 6 s after Cancel
PROBE chrome rename held under the open form: yes
PROBE chrome rename STILL HELD 6 s after Cancel
PROBE chrome edit held under the open form: yes
PROBE chrome edit STILL HELD 6 s after Cancel
```

Fixed build (`$T/dist-after`): rename and edit each held yes, then LANDED with no request, in both engines.

```
PROBE webkit rename held under the open form: yes
PROBE webkit rename LANDED 263 ms
PROBE webkit edit held under the open form: yes
PROBE webkit edit LANDED 253 ms
PROBE chrome rename held under the open form: yes
PROBE chrome rename LANDED 279 ms
PROBE chrome edit held under the open form: yes
PROBE chrome edit LANDED 282 ms
```

The INFO lines show the page at 71 g Sucrose with the notice "Updated from another device." for rename in both engines, and the same notice for the edit route.

## Suite and scope

- `npm --prefix app test`: 213 files, 7168 tests, all passing (the base's 7167 plus the new test).
- `git diff --name-only 34b31d48 -- app .planning/phases` lists only `app/src/ui/openPens.js` and `app/src/ui/openPens.test.js`. No walk or check script changed.

## Deviations from Plan

None to the plan's steps. One set-up flake in the probe, recorded here: the first fixed-build WebKit probe run printed `PROBE webkit edit NOT REACHED the new version did not reach B` (the rename case in that run read held yes, LANDED 267 ms; the edit case never got to its Cancel). The plan allows two tries; the second WebKit run reached both cases and gave the lines above. The probe does not check A's "Up to date" wait result before nudging B, which is the likely gap; the probe was left as committed.

## Left as they are

- The engine's `applyHeld` posts no `ran` message, so another tab is not told of a change a pen close lets in (17-HOLD.md line 207). Not fixed here.
- The `--two-tabs` line "tab 2's list shows the name saved in tab 1" belongs to 261216-tsv and still fails here.

This item makes no deploy and changes no walk line. It read and wrote nothing on Mark's List; the orchestrator closes the bug row.

## Known Stubs

None.

## Self-Check: PASSED

- `app/src/ui/openPens.js`, `app/src/ui/openPens.test.js`, both probe scripts: present.
- Commits `249ba067` and `440e4d66` are ancestors of HEAD.
