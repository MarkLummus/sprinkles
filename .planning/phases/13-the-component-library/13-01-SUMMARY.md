---
phase: 13-the-component-library
plan: 01
subsystem: testing
tags: [playwright-webkit, screenshots, sha256, git-diff, comp-04, d-19]
status: complete

requires:
  - phase: 12-showing-a-recipe-s-own-scales-and-problems-and-the-whole-loo
    provides: 08-walk-server.mjs static server and the PROBE_DIST scratch-build convention
provides:
  - 13-route-shots.mjs capture and compare of eleven existing destinations in WebKit at 1366
  - 13-baseline.json holding the phase-start sha256 of those eleven states (start commit d640fb72)
  - 13-unchanged-check.mjs, the D-19 file check with a 15-case self-test
affects: [13-10, 13-11]

actuals:
  tokens: 6400
  tasks: 2
  commits: 2
plan_head_before: 24662426cdd0372780bc2674c80505fd9acecd85
plan_head_after: e6511c5a9e764c2162b9bdab349b58bdcfefde7e

tech-stack:
  added: []
  patterns:
    - "Existing pages are proven unchanged by two checks: a path classifier against the start commit, and byte-identical WebKit screenshots from a scratch build"

key-files:
  created:
    - .planning/phases/13-the-component-library/13-route-shots.mjs
    - .planning/phases/13-the-component-library/13-baseline.json
    - .planning/phases/13-the-component-library/13-unchanged-check.mjs
  modified: []

key-decisions:
  - "The notebook-new state is reached through New recipe, a name, Start, not by a bare visit to /notebook/new, because CreationRoute replaces the address with the Notebook when no draft is kept"
  - "The recipe-record-pen state opens from the batch row's Correct control and asserts a radiogroup, a checkbox, an axis radio and .axes-grid before shooting"

requirements-completed: [COMP-04]

duration: 25 min
completed: 2026-11-30
---

# Phase 13 Plan 01: Phase-start baseline and D-19 file check Summary

A committed, byte-stable WebKit baseline of eleven existing destinations taken from the d640fb72 build before any edit under app/src, plus a file classifier that allows only the D-19 set and a lockfile rule that admits exactly one new entry, playwright-core 1.63.0.

This wave changes nothing under app/, so the dist build is as safe to deploy as before. Every build here went to a scratch `--outDir` under `$TMPDIR/sprinkles-13`; the listing of app/dist (mtime, size, path) hashed to `3d55d6aa...` before and after. All results are Playwright WebKit, not the iPad (device-unverified).

## What was built

**Task 1, commit 661cc3c2.** `13-route-shots.mjs` has two modes, `capture <manifest> --shots <dir>` and `compare <manifest> --shots <dir>`. It loads playwright-core from `PLAYWRIGHT_CORE`, else `app/node_modules`, else the npx cache; resolves `PROBE_DIST` with `path.resolve` and refuses app/dist (proved: `FAIL PROBE_DIST resolves to app/dist`, exit 1); serves the build through `startServers({ appRoot })` on 127.0.0.1; aborts every other origin; shoots in a fresh context per shot at 1366 by 1024, `hasTouch`, fixed clock 2026-11-30 12:00 local. Capture shot each of eleven states twice: eleven `PASS stable`. Compare from the same build: `ROUTES PASS 11`. The manifest `13-baseline.json` records the full start SHA, engine, viewport, pointer, clock, and per state the url, steps, sha256, bytes and size. PNGs stay in the scratch directory.

**Task 2, commit e6511c5a.** `13-unchanged-check.mjs` classifies `git diff --name-status --find-renames d640fb72 -- app` plus untracked files. At this tree it prints `PASS allowed M app/package-lock.json`, `PASS allowed M app/package.json` (plan 13-02's pair landed first), fifteen `PASS untouched`, and `UNCHANGED PASS 2 allowed, 15 untouched`. `--selftest` prints `PASS selftest 15 planted` (ten name-status lines, router additions-only pass and removed-line fail, a package.json second key fail, a lockfile one-entry pass and a transitive-drift fail).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] notebook-new baseline repeated the notebook shot**
- **Found during:** Task 1 (first capture)
- **Issue:** A bare visit to `/notebook/new` with no kept draft makes CreationRoute replace the address with the Notebook, so the notebook and notebook-new shots had identical bytes and the second proved nothing about the creation editor (and its Button and Select controls).
- **Fix:** The notebook-new state starts at `/notebook`, clicks New recipe, fills the name "Sample recipe", clicks Start, and waits for `/notebook/new`. The manifest entry records url `/notebook` and the three steps. Stable across two fresh contexts.
- **Files modified:** 13-route-shots.mjs
- **Commit:** 661cc3c2

**Total deviations:** 1 auto-fixed (1 bug). **Impact:** the eleven states are eleven different pages; no scope change.

## Notes for plan 13-10

- The manifest's `url` for notebook-new is `/notebook`; compare repeats the same steps.
- Any change to the creation editor's visible layout between the start commit and the end would show as `FAIL differs notebook-new`, by design.
- The check's package.json rule compares against the working tree; run it from the repo root.

## Known Stubs

None.

## Threat Flags

None. The scripts bind 127.0.0.1 only, abort other origins, write nothing under app/, and start no Vite server.

## Self-Check: PASSED

- 13-route-shots.mjs, 13-baseline.json, 13-unchanged-check.mjs exist on disk.
- Commits 661cc3c2 and e6511c5a are ancestors of HEAD.
- `git status --porcelain app/src` empty; app/dist listing hash unchanged.
