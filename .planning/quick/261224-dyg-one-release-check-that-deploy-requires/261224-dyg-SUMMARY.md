---
phase: quick-261224-dyg
plan: 01
quick_id: 261224-dyg
subsystem: release
tags: [release-check, deploy, gate]
status: complete
completed: 2026-12-24
---

# Quick 261224-dyg: One release check, and deploy refuses without its pass

`npm --prefix app run release-check` builds the app twice into scratch, runs the fixed list in `app/scripts/release-checks.mjs` one at a time in WebKit and Chrome, and records a pass in `.git/release-check/`. `deploy.mjs` refuses without a pass for exactly this `app/` tree and these check scripts.

| Task | Commit |
|---|---|
| 1. The list, the command, the record and the gate: tests, then code | `6c990698`, `182669e5` |
| 2. CLAUDE.md and the architecture plan name the command | `486e50f9` |
| 3. The interrupted run and the full run | no code |

Tests: 36 of 140 red first, then all green; the full suite passed (7676 then, 7695 with quick 261224-fkh). Read against the plan by the orchestrator; no separate review.

## The interrupted run

SIGINT to the command while a WebKit check ran: exit 130, "RELEASE CHECK FAIL: interrupted by SIGINT; no record", no process, scratch folder or record left. The signal went to the node process, not through npm.

## The full run, on the main checkout, app/ tree 7f4936ab

38 min 34 s. 35 checks and both builds passed, each on its only run.

```
PASS build central 1s
PASS build plain 1s
PASS 261224-b6q both 15s
PASS 261224-b6t webkit 41s
PASS 261224-b6t chrome 20s
PASS 261223-mow webkit 73s
PASS 261223-mow chrome 51s
PASS 261223-8u6 webkit 136s
PASS 261223-8u6 chrome 108s
PASS 261224-62h webkit 216s
PASS 261224-62h chrome 182s
PASS 261223-rsk webkit 428s
PASS 261223-rsk chrome 370s
PASS 17-sync-walk-default webkit 34s
PASS 17-sync-walk-default chrome 13s
PASS 17-sync-walk-clash webkit 44s
PASS 17-sync-walk-clash chrome 23s
PASS 17-sync-walk-late webkit 66s
PASS 17-sync-walk-late chrome 45s
PASS 17-sync-walk-pens webkit 40s
PASS 17-sync-walk-pens chrome 18s
PASS 17-sync-walk-two-tabs webkit 37s
PASS 17-sync-walk-two-tabs chrome 16s
PASS 17-sync-walk-offline webkit 27s
PASS 17-sync-walk-offline chrome 6s
PASS 17-sync-walk-import webkit 28s
PASS 17-sync-walk-import chrome 7s
PASS 17-sync-walk-signin webkit 28s
PASS 17-sync-walk-signin chrome 8s
PASS 17-sync-walk-couldnt-check webkit 71s
PASS 17-sync-walk-couldnt-check chrome 50s
PASS 17-sync-walk-set-aside webkit 27s
PASS 17-sync-walk-set-aside chrome 6s
PASS 17-sync-walk-print webkit 24s
PASS 17-sync-walk-print chrome 3s
PASS 17-sync-walk-narrow webkit 36s
PASS 17-sync-walk-narrow chrome 15s
RELEASE CHECK PASS
```

## Server timing, read by hand afterwards for 261224-b6t

`17-cpu-harness.mjs`, three runs: a pull page 2.18, 2.17 and 2.08 ms; a send of ten edits 5.14, 4.50 and 5.04 ms. Phase 17 read 2.01 to 2.44 and 4.18 to 5.75, so nothing moved. The harness sends edits, not new versions, so the cost of `madeFrom` itself was not measured.

## Limits

- Any change under `app/`, to the list or to a check script voids the pass. An urgent fix waits for a new run too. `--placeholder` asks for no pass, so the app can be taken off the address at once.
- Archiving `.planning/phases/` or `.planning/quick/` makes the checks fail as missing until the paths in the list are changed.
- SIGKILL of the command itself cannot be cleaned up after. A check that runs past 20 minutes is stopped and fails.
- Nothing here is a device, real Safari or the hosted address.
- The list is one computer's: the record is not in version control.
