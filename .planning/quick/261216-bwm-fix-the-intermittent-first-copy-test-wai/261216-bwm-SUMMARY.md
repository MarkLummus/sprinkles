---
phase: quick-261216-bwm
plan: 01
quick_id: 261216-bwm
subsystem: testing
tags: [vitest, flaky-test, first-copy, shell]
status: complete
key-files:
  modified:
    - app/src/ui/Shell.firstCopy.test.jsx
decisions:
  - "Wait for the copy's end by reading the Shell's polite region (working line 'Getting your copy.' gone) instead of a fixed 60 ms timer"
actuals:
  tokens: 1200
  tasks: 2
  commits: 2
plan_head_before: efd70df0de64e4cda32a18165ab2c4f08c34345a
plan_head_after: b8a1bee04a591fd25b8b6e378346df4c8646a095
---

# Quick 261216-bwm: Fix the intermittent first-copy Ready/Back test

The two fixed 60 ms timers in `app/src/ui/Shell.firstCopy.test.jsx` are replaced by `copyEnded(container)`, a wait on the Shell's polite region until its working line is gone. The fix is in and committed. The five-run full-suite check did NOT complete: run 1 failed in a different file (see "Full-suite runs").

## What changed

- New module-level helper `copyEnded`, after `reached`: `settled(() => !spokenOf(container).includes('Getting your copy.')).catch(() => {})`, with a short comment.
- The Ready Back test uses it in place of the fixed timer line.
- `endOnPolicyPage` uses it in place of the same timer line.
- Every assertion is unchanged: `expect(` count stays 127, and both request-count waits (`=== 4` and `=== requests`) are unchanged.
- No app code changed, so the deployed build is not affected.

Commits:
- 84610c02 test(quick-261216-bwm): wait for the copy to end before Back in the Ready test
- b8a1bee0 test(quick-261216-bwm): wait for the copy to end in endOnPolicyPage

## Probe (mechanism shown, never committed)

With `applyFirstCopy` delayed 200 ms in the Ready Back test only (repository spread, as in the 'two tabs' test), the old 60 ms timer failed exactly that test and the other 41 passed:

```
FAIL  Back from the policy page never starts a copy (review round 2 A49, T-16-49) > after Ready, Back shows Ready and the copy was asked for once
AssertionError: expected 'Getting your copy' to be 'Ready' // Object.is equality
Expected: "Ready"
Received: "Getting your copy"
 ❯ src/ui/Shell.firstCopy.test.jsx:328:30
    expect(title(container)).toBe('Ready');
```

With the fix and the probe still in place the file passed (42 passed). After the probe was removed the file passed again (42 passed), and the `applyFirstCopy` count was back to 2.

This shows the mechanism (a slow apply makes a fixed timer too short), not the cause of the one observed failure. The cause of that failure stays unverified: its message was not captured, and none of the runs below captured a failing message for this test.

## Full-suite runs

Run 1 of the five FAILED, and I stopped as the plan says (no rerun to collect greens):

- Test Files: 1 failed | 202 passed (203). Tests: 6842 passed (6842). No test in `Shell.firstCopy.test.jsx` failed.
- Failing item: `tests/first-copy-start.test.js` (a suite-level failure, not a test).
- Full message:
  ```
  FAIL  |app| tests/first-copy-start.test.js [ tests/first-copy-start.test.js ]
  Error: Hook timed out in 10000ms.
  If this is a long-running hook, pass a timeout value as the last argument or configure it globally with "hookTimeout".
   ❯ tests/first-copy-start.test.js:64:1
       62| }, 180_000);
       63|
       64| afterAll(async () => {
  ```
  The file's 8 tests ran (the file line shows 15038 ms), and the failing item is its `afterAll` hook (closing the WebKit and Chrome browsers, closing the preview server, removing the build directory), which timed out at 10 s.
- Runs 2 to 5 were not made. The five-in-a-row evidence is therefore not collected.

This failure is in a file this task did not touch, and it is a browser-teardown timeout under load, not the first-copy Ready/Back test. It looks like another intermittent test, not a result of this change, but that is unverified from one run. Whoever picks it up should treat it as a new bug row for Mark's List (a flaky `afterAll` in `tests/first-copy-start.test.js`), not as part of this fix.

## Deviations from Plan

None in the code. The only departure is that the verify loop stopped at run 1 under the plan's own stop rule.

## Verification run

- `npm --prefix app test -- src/ui/Shell.firstCopy.test.jsx`: 42 passed after each task.
- `grep -c 'setTimeout(resolve, 60)'`: 0. `copyEnded` outside comments: 3 (definition and two uses). `expect(`: 127. `settled(() => copyRequests(central) === requests)`: 1.
- `git diff --name-only <BASE> HEAD -- app`: only `app/src/ui/Shell.firstCopy.test.jsx`.

## Known Stubs

None.

## Self-Check: PASSED

Commits 84610c02 and b8a1bee0 exist on the branch; the edited test file exists.

## Orchestrator's check after the merge

The executor stopped at its first full-suite run, which failed in another file (`tests/first-copy-start.test.js`, its
`afterAll` hook timed out at 10000 ms; all 6842 tests had passed). After the merge at dc6de41f the orchestrator ran
`npx vitest run` in `app/` five times in a row on `main`: 203 files and 6842 tests passed in every run. The teardown
timeout did not recur and is filed on Mark's List as its own bug row. The cause of the one failure seen on 2026-12-16
stays unverified: no run captured it. The probe shows only that the old 60 ms wait fails when the copy is slow.
