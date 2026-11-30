---
phase: 13-the-component-library
plan: 02
subsystem: testing
tags: [playwright-core, webkit, npm, devDependency, supply-chain]

requires: []
provides:
  - "playwright-core 1.63.0 exact devDependency of app/ (package.json and lockfile)"
  - "playwright-core 1.63.0 in the main checkout's app/node_modules, launching the installed WebKit 2359"
affects: [13-10 ring test (D-18)]

actuals:
  tokens: 250
  tasks: 3
  commits: 1
plan_head_before: a3b6cf5090d09431fd1243a27db4d52927464519
plan_head_after: 43aba6cf

tech-stack:
  added: [playwright-core 1.63.0 (dev)]
  patterns: ["lockfile written with --package-lock-only; node_modules filled separately with --no-save"]

key-files:
  created: []
  modified: [app/package.json, app/package-lock.json]

key-decisions:
  - "playwright-core pinned exactly at 1.63.0, the version whose browsers.json names the WebKit revision (2359) already installed on this Mac; no browser download"
  - "Task 2 recorded the pin with --package-lock-only, so it wrote no node_modules folder; the main checkout's folder gained the package only at Task 3"

requirements-completed: [COMP-01]

coverage:
  - id: D1
    description: "playwright-core 1.63.0 pinned exactly in app/package.json devDependencies"
    requirement: COMP-01
    verification:
      - kind: other
        ref: "Task 2 automated verify: PASS pin"
        status: pass
    human_judgment: false
  - id: D2
    description: "Lockfile differs from d640fb72 only by the node_modules/playwright-core entry and the root devDependency"
    requirement: COMP-01
    verification:
      - kind: other
        ref: "Task 2 automated verify: PASS lockfile one entry added"
        status: pass
    human_judgment: false
  - id: D3
    description: "The pinned pair installs with npm ci --ignore-scripts and launches the installed WebKit (scratch folder and main checkout)"
    requirement: COMP-01
    verification:
      - kind: other
        ref: "Task 2 verify: PASS webkit 26.6, PASS webkit revision 2359; Task 3 verify: PASS main node_modules 1.63.0, PASS webkit 26.6 from the main checkout"
        status: pass
    human_judgment: false
  - id: D4
    description: "Existing app suite still passes"
    verification:
      - kind: unit
        ref: "cd app && npx vitest run (138 files, 4720 tests)"
        status: pass
    human_judgment: false

duration: 2min
completed: 2026-11-30
status: complete
---

# Phase 13 Plan 02: playwright-core Devdependency Summary

**playwright-core 1.63.0 exact-pinned as a devDependency of app/ (one lockfile entry added) and installed in the main checkout, where it launches the WebKit already on this Mac, for plan 13-10's ring test.**

## Performance

- **Duration:** about 2 min
- **Started:** 2026-11-30T14:34:05Z
- **Completed:** 2026-11-30T14:35Z
- **Tasks:** 3 of 3 (two checkpoints answered by Mark before dispatch, one auto)
- **Files modified:** 2

## Accomplishments

- app/package.json gains the one line `"playwright-core": "1.63.0"` in devDependencies; no other dependency moved.
- app/package-lock.json gains only the `node_modules/playwright-core` entry (1.63.0) and the root entry's new devDependency; the verify compared every other entry with d640fb72's and found them deep-equal (14 lines added).
- A scratch `npm ci --ignore-scripts` from the two files installed 83 packages and `npm ls` printed `playwright-core@1.63.0`.
- The scratch smoke and the main-checkout smoke both launched WebKit 26.6 with no download. playwright-core's browsers.json names WebKit revision 2359, matching `~/Library/Caches/ms-playwright/webkit-2359`.
- The app suite passes: 138 files, 4720 tests.

## Checkpoint answers

- **Task 1 (checkpoint:human-verify, blocking-human):** Mark replied "approved" on 2026-11-30, through the orchestrator, before dispatch. Evidence shown: `npm view playwright-core@1.63.0` lists maintainers including microsoft1es and microsoft-oss-releases, repository git+https://github.com/microsoft/playwright.git, and no scripts field.
- **Task 3 (checkpoint:human-action):** Mark's word was "run it", relayed by the orchestrator. The orchestrator-dispatched executor (this run, on the main checkout under sequential dispatch) ran `cd app && npm install --no-save playwright-core@1.63.0` after Task 2 passed. Background: Mark had earlier run an install from the repo root by mistake; the orchestrator removed that root node_modules, restored app/package-lock.json to HEAD and ran `npm ci` in app/, so this run began from a clean baseline.

## `npm view` scripts output

`npm view playwright-core@1.63.0 scripts` printed nothing (exit 0): the package lists no preinstall, install or postinstall entry.

## Task Commits

1. **Task 1: Mark checks playwright-core 1.63.0** - no commit (checkpoint, approved)
2. **Task 2: Record playwright-core 1.63.0 as an exact devDependency** - `43aba6cf` (chore)
3. **Task 3: main checkout's app/node_modules gains playwright-core 1.63.0** - no commit (`--no-save`, ignored folder; `git status` on app/package.json and app/package-lock.json stayed clean)

## Files Created/Modified

- `app/package.json` - one devDependency line
- `app/package-lock.json` - one added entry plus the root entry's devDependency

## Decisions Made

- Task 2 ran `npm install --package-lock-only --save-dev --save-exact playwright-core@1.63.0` from inside app/ (not `--prefix`) and wrote no node_modules folder. The main checkout's folder gained the package only at Task 3, run with `--no-save`, so later linked worktrees read it through their node_modules link.
- No Playwright browser install was run; WebKit 2359 was already cached.

## Deviations from Plan

None - plan executed exactly as written. (The npm "install-scripts" warning about fsevents is expected and not a failure.)

## Issues Encountered

None. `npm audit` still reports the vite and vitest advisories; left alone as instructed (Mark scheduled that fix separately).

## Authentication Gates

None.

## Known Stubs

None.

## Threat Flags

None. The threat register's T-13-SC, T-13-04, T-13-05 and T-13-26 mitigations all held: Mark cleared the package first, no install hook exists, the lockfile diff is the one entry, and the main checkout's folder changed only at Task 3 with `--no-save`.

## Dist build

This plan changes no app source, so the dist build is as safe to deploy as before.

## Next Phase Readiness

Plan 13-10's ring test can import `webkit` from playwright-core inside `npm --prefix app test`.

## Self-Check: PASSED

- app/package.json and app/package-lock.json exist and carry the pin.
- Commit 43aba6cf is an ancestor of HEAD.
- Task 3 verify printed PASS main node_modules 1.63.0, PASS main tracked files untouched, PASS webkit 26.6 from the main checkout.
