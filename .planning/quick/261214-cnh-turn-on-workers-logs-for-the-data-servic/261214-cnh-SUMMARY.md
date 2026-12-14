---
phase: quick-261214-cnh
plan: 01
quick_id: 261214-cnh
subsystem: hosting
tags: [workers-logs, observability, wrangler, config-pin]
requires: []
provides:
  - "Workers Logs on for the sprinkles Worker in the committed config (takes effect only when the orchestrator deploys)"
affects:
  - app/wrangler.jsonc
  - app/tests/hosting-repo.test.js
key-files:
  modified:
    - app/wrangler.jsonc
    - app/tests/hosting-repo.test.js
decisions:
  - "Workers Logs on now (Mark, 2026-12-14, debug session worker-cpu-over-10ms); the policy page sentence follows as its own change"
metrics:
  completed: 2026-12-14
status: complete
commits: 1
plan_head_before: 98a13ed37ff7f6ccd0a505615cf2c470836813dd
plan_head_after: c63d36a16c208556e30ab2ca1e35d3429edb9376
actuals:
  tokens: 400
  tasks: 2
  commits: 1
---

# Phase quick-261214-cnh Plan 01: Workers Logs for the data service Summary

Top-level `"observability": { "enabled": true, "head_sampling_rate": 1 }` added to `app/wrangler.jsonc`, with the hosting config pin widened by exactly that block, so every invocation of the sprinkles Worker is logged once the orchestrator deploys.

## What changed

- `app/wrangler.jsonc`: one key, last in the file, on one line, no comment (the file is strict JSON and two tests `JSON.parse` it).
- `app/tests/hosting-repo.test.js`: `observability` added to `EXPECTED_CONFIG` with a short comment, plus one test, "turns on Workers Logs: observability is enabled with every request sampled", which asserts the block equals `{ enabled: true, head_sampling_rate: 1 }`.
- Commit `c63d36a16c208556e30ab2ca1e35d3429edb9376`, exactly those two files.

No log line was added and nothing under `app/src`, `app/worker` or `app/scripts` changed (`git diff --quiet` over those paths against this commit exits 0). `PrivacyPage.jsx` and the policy boards are untouched.

## Verification

- RED: against the HEAD config, `tests/hosting-repo.test.js` failed exactly two tests, the exact-keys test (`missing key: observability`) and the new test. 47 others passed.
- GREEN: `tests/hosting-repo.test.js` and `scripts/deploy-bundle.test.mjs` (the real wrangler 4.169.0 dry-run bundle over the working tree's `wrangler.jsonc`): 2 files, 53 tests pass (baseline 52).
- Worker project (`npm --prefix app test -- --project worker`): 6 files, 97 tests pass, unchanged.
- Full suite (`npm --prefix app test`): 192 files, 6374 tests pass (baseline 192 files, 6373, plus the one new test). Three of four runs were fully clean.
- `git diff --stat` for the commit lists only `app/wrangler.jsonc` and `app/tests/hosting-repo.test.js`.

### Intermittent full-suite failure

The first full-suite run reported 1 failed file, 1 failed test (191 files, 6373 of 6374 passed). I did not capture that run's output, so the failing test is unidentified. Three further full runs, after the commit and with no change in between, all passed 192 files, 6374 tests. The failing test is not one this change touches (the hosting-repo and deploy-bundle tests pass on their own and in every clean run), but I cannot name it. If it recurs, run the suite with output captured.

## Policy page follow-up

The policy page's "Who can read it" section (`app/src/ui/PrivacyPage.jsx`, the Heading at about line 170) does not yet mention the per-request log Cloudflare now keeps for the data service: the address asked for, the result, the CPU time, the request headers with sensitive ones redacted, the network address, kept 7 days. This task changed neither the policy page nor any policy board, on purpose (Mark's decision 2026-12-14: logs on now, the sentence follows as its own change). A follow-up change owns the sentence. Until it lands and ships, the published policy is out of step with what the deployed Worker logs.

Mark's decision, 2026-12-14, after being shown that the page says "No analytics, no advertising and no tracking" and that phases 14 and 16 recorded Workers Logs as an opt-out: logs go on with the page unchanged, because he is the only user, and the policy page changes before another user is enabled. The dashboard's Flamegraph (CPU profile of the deployed Worker) is locked until logs are on, which is why logs were turned on.

## Deployment state

Nothing was deployed and nothing was pushed. The logs start only when the orchestrator deploys this commit.

## Deviations from Plan

None - plan executed as written. Task 1 is a tracer; its gate (the dry-run bundle test and the worker project) passed before Task 2.

## Threat Flags

None beyond the plan's register (T-261214-cnh-01, accepted; the log-retention disclosure gap is the follow-up above).

## Known Stubs

None.

## Self-Check: PASSED

- `app/wrangler.jsonc` holds the block exactly once and parses.
- Commit `c63d36a16c208556e30ab2ca1e35d3429edb9376` is on main (HEAD at write time).
