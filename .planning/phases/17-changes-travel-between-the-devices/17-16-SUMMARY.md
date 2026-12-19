---
phase: 17-changes-travel-between-the-devices
plan: 16
subsystem: deploy-gate
tags: [deploy, check-sh, outside-check, api-changes, d1-migration, cpu, record, mark-list]
status: complete

requires:
  - phase: 17-14
    provides: the sync walk's modes and the rows file 17-device-checks.md
  - phase: 17-15
    provides: the Phase 16 conform pins moved for the status item
provides:
  - "17-check.sh: every check of the phase in one command, ending PHASE17 PASS"
  - "the deploy's OUTSIDE step asks the login for /api/changes from outside"
  - "17-RECORD.md: the automated runs, the deploy, the CPU readings, the remote read-back, what is open at UAT"
  - "the first build that sends changes between devices, deployed to sprinkl.es"
affects: [phase-18, uat]

requirements-completed: []

actuals:
  tokens: 70000
  tasks: 3
  commits: 7
plan_head_before: 6305f99991740c574f2ad973338e4ae08fbf4863
plan_head_after: b55cab82970cbada7a66a7df325f00283fb64ded

key-files:
  created:
    - .planning/phases/17-changes-travel-between-the-devices/17-check.sh
    - .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md
  modified:
    - app/scripts/deploy-checks.mjs
    - app/scripts/deploy-checks.test.mjs
    - app/scripts/deploy.test.mjs

key-decisions:
  - "The deploy ran from main at 2650b82c after PHASE17 PASS at ea17f678; the only change between them is under .planning/"
  - "The CPU reading on Cloudflare waits on check-sync-mac-ipad; the 10 ms free limit is recorded for Phase 18 (D-14), not gated"
  - "Row 15 of 17-device-checks.md (check-sync-pen-lets-rename-and-batch-in) is recorded open, not written to Mark's List, because nobody has walked its steps in WebKit with two devices"

duration: 3 days of calendar time, 2026-12-16 to 2026-12-19, across the executor's run, the quick tasks and the orchestrator's deploy
completed: 2026-12-19
---

# Phase 17 Plan 16: The deploy gate, the deploy and the record Summary

**One command (`17-check.sh`) runs every automated check of the phase and ends PHASE17 PASS on main at ea17f678; the deploy's outside check now asks the login for `/api/changes`; the first build that sends changes between devices went out from main at 2650b82c with DEPLOY PASS and MIGRATE PASS, and the remote store holds `applied_ops` and `kept_copies`.**

## Performance

- **Duration:** 3 days of calendar time, split between the executor (Tasks 1 and 3), the quick tasks that cleared the failing steps, and the orchestrator (Task 2, the deploy).
- **Completed:** 2026-12-19
- **Tasks:** 3 of 3
- **Files:** 5 changed by this plan, plus the record and this summary
- **Tests at the gate:** 213 test files, 7239 tests, all passing (205 app files with 7029 tests, 8 worker files with 210 tests)

## Accomplishments

- **Task 1: the check and the outside path.** `17-check.sh` (363 lines) runs both vitest projects, the default build and the central build into its own scratch folder, every Phase 15 and Phase 16 step with the pins plans 17-04 and 17-15 moved on purpose, the upgrade walks, every `17-sync-walk.mjs` mode (`--two-tabs` and `--couldnt-check` included), the conform selftest and conform, the rows check, the D-18 gate on `PrivacyPage.jsx`, and the parity of the two `merge.js`/`canonical.js` copies. It writes nothing under `app/` and sends nothing to Cloudflare. In the deploy, `/api/changes?after=0&limit=1` joined `outsideTargets` and the asked addresses the two deploy test files pin (`c8ca94bb`).
- **The first run failed on five steps, and each was cleared outside this plan.** `PHASE17 FAIL upgrade` at 6f40734a: `upgrade` (a WebKit set-up fault in the walk, not the app), `sync-pens` and `sync-two-tabs` (a closed pen's lock kept the other device's change held; a Save in one tab did not show in the other), `sync-offline` ("Up to date" not said after a slow send) and `sync-narrow` (a Clear link's tap area past its row; Mark answered Not a bug). Quick batch 261216-tst (tsu to tsy, with tsz re-running the gate) and quick tasks 261218-ppi (narrow the guard to the record a kept draft holds) and 261218-t4l (say when a change is held behind a draft) cleared them. Nothing was weakened or skipped to get a pass. The runs are in "## Automated" of `17-RECORD.md`.
- **PHASE17 PASS on main at ea17f678** (2026-12-19, 13:28:18Z to 13:52:42Z): both engines, Playwright WebKit and desktop Chrome on the Mac.
- **Task 2 (orchestrator): the deploy.** The first attempt at 14:41:40Z from 2650b82c was refused at `GATE FAIL origin` (local main was 11 commits ahead of origin); nothing was uploaded. Main was pushed, and the second run (14:41:58Z to 14:42:43Z, exit 0) passed every GATE, STAGE, BUILD, DIST, PACKAGES, BUNDLE, MIGRATE and OUTSIDE line, `/api/changes` from outside included, and ended DEPLOY PASS. Mark approved the narrow To look at list from the WebKit pictures and said "deploy now".
- **Task 3: the record.** `17-RECORD.md` now holds the deploy's lines (no account id, token or email; the account's workers.dev and Access login names are left as placeholders), the CPU section, and the remote read-back: `applied_ops` and `kept_copies` exist, and `d1_migrations` lists `0002_sync.sql` applied 2026-12-19 14:42:33 UTC. The record gate (32-hex run, token name, email shape) prints 0; `kept_copies` appears twice.

## Task Commits

1. **Task 1:** `c8ca94bb` feat(17-16): the deploy's outside check asks the login for /api/changes; `6f40734a` feat(17-16): 17-check.sh runs every check of the phase in one command; `96ec1c52` docs(17-16): 17-RECORD.md, the automated run stands at PHASE17 FAIL
2. **Between the tasks (orchestrator):** `09291ae4` docs(phase-17): record where plan 17-16 stands after Task 1; `2650b82c` docs(17-16): 17-check.sh ends PHASE17 PASS on main at ea17f678
3. **Task 3:** `b55cab82` docs(17-16): record the deploy, the CPU and the remote read-back
4. **Summary:** the commit that adds this file

`commits: 7` counts the seven commits whose message names 17-16, this summary's commit among them. The quick tasks that cleared the failing steps have their own commits and summaries and are not counted here.

## Deviations from Plan

None in the work of this plan: Task 1 and Task 3 were done as written. Two things are worth reading as departures:

- **Task 1's gate did not pass on its first run** (PHASE17 FAIL at 6f40734a, five steps). The plan expected a pass. The fixes were routed through the quick tasks Mark answered (Fix, or Not a bug for `sync-narrow`), not made inside this plan; `17-check.sh` and the record were not touched to hide a failure.
- **The deploy's first attempt was refused** at the origin gate because main had not been pushed. The orchestrator pushed main and ran again; nothing was uploaded by the first attempt.

## Authentication gates

None. The deploy used the Keychain token as before (D-11 of Phase 16); no step asked for a login.

## What is verified, and what is not

- **Verified (automated, on the Mac):** `17-check.sh` ends PHASE17 PASS at ea17f678, Playwright WebKit and desktop Chrome, against the local dev entry. The deploy ended DEPLOY PASS; MIGRATE PASS; every OUTSIDE line passed, including the Access login for `/api/changes`. The remote store holds `applied_ops` and `kept_copies`, and `0002_sync.sql` is applied.
- **Device-unverified:** everything on the iPad and the Mac in Mark's hands. The rows are listed below and none is answered; PHASE17 PASS and DEPLOY PASS are the automated gate and the deploy, not acceptance. The Cloudflare CPU reading is not read yet; it waits on `check-sync-mac-ipad`.

## Known gaps

- The conform frame `hw724` (the bar at 724 with Update offered) is not measured (owed from 261218-t4l).
- Row 15 of `17-device-checks.md`, `check-sync-pen-lets-rename-and-batch-in`, has not been walked and is not on Mark's List. Its own source says its steps must be walked in WebKit with two devices first.
- `sync-recount` still prints `RECOUNT OVER 25` in WebKit on the Mac (30.0 ms for 500 records); the iPad's figure is not measured (A4). `todo-sync-dirty-marker` (owner claude) is on Mark's List for it.
- Bugs parked on Mark's List for this phase: `bug-sync-held-line-stays-after-draft-dropped` (the bar keeps "N changes not shown" after a kept draft is dropped without Save or Cancel; Mark answered Fix and parked it, and said the deploy does not wait for it), and `bug-p17-second-tab-keeps-old-offline-or-signin`, `bug-p17-this-device-block-lags-bar-offline`, `bug-p17-stale-rename-over-own-unsent-save`.
- Other open items flagged earlier are listed under "## Open at UAT" in `17-RECORD.md`: A5 and A11 (sign-in on the iPad), the pen registry without Web Locks, K71 (two requests per open) and the plan 17-08, 17-09 and 17-19 flags.

## Rows now on Mark's List (open, all after the deploy)

`check-sync-mac-ipad`, `check-sync-clash-two-devices`, `check-sync-pen-open-ipad`, `check-sync-two-tabs-ipad`, `check-sync-sign-in-again`, `check-sync-offline-ipad`, `check-sync-under-724-ipad`, `check-sync-print`, `check-sync-held-change-says-so`, `look-sync-narrow-entry-list-ipad` (the iPad look Mark moved to after the deploy), and `todo-sync-dirty-marker` (owner claude). `look-sync-narrow-entry-list` was approved from the WebKit pictures on 2026-12-19 and is closed.

## Known Stubs

None.

## Threat Flags

None. `/api/changes` was already in the plan's threat model (T-17-42) and now has an OUTSIDE line; the record carries no account id, token or email (T-17-41, T-17-65).

## Self-Check: PASSED

The five files this plan changed or created exist (`17-check.sh`, `17-RECORD.md`, `deploy-checks.mjs`, `deploy-checks.test.mjs`, `deploy.test.mjs`), and the commits `c8ca94bb`, `6f40734a`, `96ec1c52`, `09291ae4`, `2650b82c` and `b55cab82` are on this branch.
