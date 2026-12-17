---
phase: quick-261216-tsx
plan: 01
subsystem: phase-17-check-walks
tags: [walk, webkit, sync-lock, upgrade, 11-to-12]
requires:
  - 17-sync-walk.mjs exports holdSyncLock, holderPage, SYNC_LOCK_NAME
provides:
  - "17-upgrade-walk.mjs reads the new build while the device's sync lock is held, with an in-page proof that no sync request was made"
affects:
  - 17-check.sh steps upgrade and upgrade-failed
key-files:
  modified:
    - .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs
decisions:
  - "Zero requests means zero requests of a sync run; the open check GET /api/state is counted, printed and allowed"
status: complete
actuals:
  tokens: 3200
  tasks: 3
  commits: 2
plan_head_before: 34b31d4890e2e3cf0fdcec9cac627f0b300fc632
plan_head_after: 326265725f5cb1b3321956ca9f1f7ae8d371b1be
completed: 2026-12-17
---

# Phase quick-261216-tsx Plan 01: Upgrade walk holds the sync lock Summary

The 11 to 12 upgrade walk now holds the device's sync lock from a holder page while it reads the new build, so WebKit's open run is told busy and writes nothing, and two in-page records prove it in both engines.

## What changed

One file, `.planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs`. Nothing under `app/`, no edit to `17-sync-walk.mjs` or `17-RECORD.md`.

- Imports `holdSyncLock`, `holderPage` and `SYNC_LOCK_NAME` from `./17-sync-walk.mjs` (not copied).
- `recordSync` (an init script on the context) keeps `window.__walkApi` (one `METHOD /path` per /api/ fetch) and `window.__walkLocks` (per sync-lock request: asked `ifAvailable`, granted or null). Both wrappers pass every call through unchanged.
- `meetNewBuild` adds the recorder, keeps the route abort and its count, and after the new build's server starts opens the holder page and takes the lock. The holder is never navigated or closed before the context closes.
- Default mode and `--failed-upgrade`'s fresh page get two checks each: the open run asked for the lock and was told busy, and every /api/ request is `GET /api/state`. Each prints the INFO line with the entries.
- The header and `meetNewBuild` comments say what the walk now does. K19 and T-17-47 are kept.
- No comparison line was removed or changed (removed-lines gate prints 0).

## Acceptance evidence

Environment for every run: `TMPDIR=$W/tmp`, `PROBE_DIST=$W/dist-central` (a `SPRINKLES_CENTRAL=on` build), `WRANGLER=app/node_modules/.bin/wrangler`, where `W=$TMPDIR/sprinkles-261216-tsx`.

Default mode (no `--engine`), three runs, each exit 0, last line:

```
run 1: WALK PASS 30 checks
run 2: WALK PASS 30 checks
run 3: WALK PASS 30 checks
```

`--failed-upgrade`, three runs, each exit 0, last line:

```
run 1: WALK PASS 26 checks
run 2: WALK PASS 26 checks
run 3: WALK PASS 26 checks
```

INFO lines (identical in all three default runs):

```
INFO webkit /api/ requests the new build made while it was read, read in the page: 1 [GET /api/state]
INFO webkit /api/ requests aborted while the new build was read: 0
INFO chrome /api/ requests the new build made while it was read, read in the page: 1 [GET /api/state]
INFO chrome /api/ requests aborted while the new build was read: 2
```

`--failed-upgrade` prints the new INFO line for webkit and chrome, each `1 [GET /api/state]`.

New PASS lines, per engine (webkit and chrome, both modes):

```
PASS <engine> the new build's open run asked for the sync lock the walk holds and was told busy, so it ended with no request
PASS <engine> the new build made no sync request while it was read: every /api/ request it made is the open check (GET /api/state)
```

The WebKit deep-equal line (`the recipes, versions, batches, library, seed tables, drafts and syncMeta deep-equal their snapshot, ...`) passes in every default run. At HEAD it failed with syncMeta 39 then 40 rows.

### Negative probe (never committed)

`holdSyncLock` replaced in the working copy by a no-op release; WebKit default mode:

```
FAIL webkit the new build's open run asked for the sync lock the walk holds and was told busy, so it ended with no request [{"ifAvailable":true,"granted":true}]
FAIL webkit the recipes, versions, batches, library, seed tables, drafts and syncMeta deep-equal their snapshot, and the syncState device row's Phase 16 fields are as they were drafts (1 then 1 rows); syncMeta (39 then 40 rows); syncState (the device row's key, dataVersion, cursor or copiedAt moved)
FAIL webkit the page shows the new version with its saved 350 g, its kept line and "Draft kept. Cancel discards it."
FAIL webkit the new build made no sync request while it was read: every /api/ request it made is the open check (GET /api/state) ["GET /api/state","GET /api/changes","GET /api/changes","POST /api/changes","GET /api/changes"]
WALK FAIL 4 lines
```

The file was restored with `git checkout` and `git diff --quiet HEAD` on it succeeds.

## Interpretation of "zero requests" (for the orchestrator to accept or redirect)

The new build always sends one `GET /api/state` on open (DeviceState.jsx line 115, `checkOnOpen`, outside the sync lock by design, plan 17-13, K71). It writes nothing on the device, and holding the lock cannot stop it. The walk counts it, prints it and allows it; every other /api/ request fails the walk in either engine. So "zero requests" is read as zero requests of a sync run, the only requests that can move syncMeta or syncState. A strict zero would need a change under `app/` or an in-page network stand-in, which this item's answer rules out.

## Process list at set-up

`pgrep -fl 'vite|wrangler|workerd'` at start: only pid 14958, Mark's `vite preview --host` in the main checkout (left running). Later, the parallel item 261216-tsw's walk (wrangler and workerd under its own scratchpad folder, `sprinkles-tsw`) was running; it was left alone. This item started no Vite dev or preview server, and `pgrep -f sprinkles-261216-tsx` printed nothing after every run.

## Deploy safety

Nothing under `app/` changed, so this item does not move main's deploy safety.

## Deviations from Plan

None. The plan was executed as written.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- 17-upgrade-walk.mjs exists and `git diff --name-only 34b31d48` lists only that file.
- Commits 65d6fdbe and 32626572 are ancestors of HEAD.
