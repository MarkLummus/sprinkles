---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 13
subsystem: testing
tags: [playwright-webkit, chrome, first-copy, service-worker, indexeddb, dev-entry, update-pattern, wrangler-d1]
status: complete

requires:
  - phase: 16-12
    provides: the Tools button from 724 to 1099 (the walks run at 1366, where Search, Import and Export stand in the bar)
  - phase: 16-08
    provides: the Worker's seed (39 records), GET /api/copy
  - phase: 16-17
    provides: the panel's other ends (No connection, Try again, Ready with the offline sentence)
  - phase: 16-18
    provides: the dev entry, startServer's dev option, joinDevice
  - phase: 16-19
    provides: the nearest working examples (16-copy-conform.mjs, 16-behind-conform.mjs)
provides:
  - "16-first-copy-walk.mjs: rung 4 of the test ladder, five modes, WebKit then Chrome"
  - "the one written update pattern (STORE-06) and the Conventions pointer to it"
affects: [16-14, 16-15, 16-20]

requirements-completed: [SYNC-01, SYNC-02, STORE-06, STORE-02]

plan_head_before: 0122c233e66248ee38d9fe74290b272b46cb68e9
plan_head_after: f762af9c5c2129f315b4cb6e075bf07e0643e710
actuals:
  tokens: 11800   # chars/4 over the realized diff (47129 chars)
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns:
    - "a version-10 profile is made by the previous build's own controls (git archive of 38c7c158 built in the scratch folder, one function both --old-profile and --failed-upgrade call), then reached through that build's own Update"
    - "titles a page passed through are recorded by a MutationObserver init script into sessionStorage, so a fast state (Getting your copy) is read afterwards and never raced"
    - "a failed 10 to 11 upgrade is made by a page-level init script that makes createObjectStore('syncMeta') throw; the new page of the same context, without it, upgrades"

key-files:
  created:
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs
    - .planning/notes/2026-12-13-update-pattern.md
  modified:
    - .planning/codebase/CONVENTIONS.md
    - .claude/CLAUDE.md

key-decisions:
  - "The old build (38c7c158) is served through the dev entry, the same Worker as the new build, not through the Phase 15 Worker of that commit: the old build calls no /api, the same-origin swap is what the walk needs, and it needs no second site layout"
  - "The 10 to 11 trial reads the database with a raw indexedDB.open of the name (no version), so a read never upgrades or creates anything"
  - "The D1 old-shape trial is stated in the note but not run: migration 0001 is the first, so there is no migration N-1 to start from; it is written with the first migration after it"

coverage:
  - id: D1
    description: "An empty device gets its copy in WebKit and Chrome, reaches Ready with 'Sprinkles now works without a connection.', and with the server really stopped reopens every one of the 18 paths router.jsx declares (including /this-device), each reaching what it reached online with no failed request but /api's"
    requirement: SYNC-01
    verification:
      - kind: e2e
        ref: "node 16-first-copy-walk.mjs: WALK PASS 50 checks (36 offline route PASS lines, 18 per engine)"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit and Chrome on the Mac are not the iPad; the same walk on the iPad is the deferred row below"
  - id: D2
    description: "A version-10 profile made by the 38c7c158 build's own controls (a kept plan draft on a seed version, a recipe that exists only on the device) meets the new build through the old build's own Update with the server stopped (No connection, every record deep-equal), then Try again replaces the device's records with the copy at database version 11 (D-12)"
    requirement: SYNC-02
    verification:
      - kind: e2e
        ref: "node 16-first-copy-walk.mjs --old-profile: WALK PASS 34 checks"
        status: pass
    human_judgment: true
    rationale: "Playwright, not the iPad's Safari and its own service worker"
  - id: D3
    description: "A 10 to 11 upgrade made to throw inside its versionchange transaction shows the boot line, leaves the database at 10 with every record deep-equal, and upgrades to 11 on a new page of the same context without the script"
    requirement: STORE-06
    verification:
      - kind: e2e
        ref: "node 16-first-copy-walk.mjs --failed-upgrade: WALK PASS 22 checks"
        status: pass
    human_judgment: false
  - id: D4
    description: "Two fresh tabs both end Ready with one copy while /api/copy is held until both show Getting your copy"
    requirement: SYNC-01
    verification:
      - kind: e2e
        ref: "node 16-first-copy-walk.mjs --two-tabs: WALK PASS 8 checks (2 requests held per engine)"
        status: pass
    human_judgment: false
  - id: D5
    description: "A second identity's device gets its own seed copy: the local D1 read after the server is stopped holds two distinct makers with 39 records each"
    requirement: STORE-02
    verification:
      - kind: e2e
        ref: "node 16-first-copy-walk.mjs --second-identity: WALK PASS 6 checks"
        status: pass
    human_judgment: false
  - id: D6
    description: "The update pattern note and the Conventions pointer, with the device-UAT sentence"
    requirement: STORE-06
    verification:
      - kind: other
        ref: "grep checks of the plan's verify; npm --prefix app test: 192 files, 6373 tests passing"
        status: pass
    human_judgment: false

completed: 2026-12-14
duration: 65min
---

# Phase 16 Plan 13: The first copy walked in WebKit and Chrome, and the update pattern written down Summary

**16-first-copy-walk.mjs proves in Playwright WebKit and Chrome that an empty device gets its copy and reopens all 18 routes with the server stopped, that a version-10 profile written by the 38c7c158 build meets the new build through its own Update and is replaced by the copy only on Try again, that a failed 10 to 11 upgrade leaves version 10 untouched with the boot line shown, and that two tabs and two makers each end with one copy; the update pattern is written (`2026-12-13-update-pattern.md`) and Conventions points at it. No defect found in the app; nothing under `app/` was edited.**

## Performance

- **Duration:** about 65 min
- **Completed:** 2026-12-14T00:27Z
- **Tasks:** 3 (Task 1 tracer, Tasks 2 and 3 auto), two commits
- **Files:** 2 created, 2 modified; nothing under `app/` touched (`git status --porcelain` clean of `app/` after every run)
- **Suite:** 192 files, 6373 tests, all passing (the base's numbers; this plan adds no test file)

## Accomplishments

Final run of the plan's own verify commands, in order, each as `WALK PASS` in WebKit then Chrome (INFO lines name the figures):

| Mode | Checks | What it holds |
|---|---|---|
| default | 50 | An empty device shows Getting your copy then Ready; Ready says "Sprinkles now works without a connection."; Start lands on /notebook; the stores hold 39 records (8 recipes, 19 versions, 12 batches), 39 bases and one syncState row at database version 11; the server is stopped and the port refuses; each of the 18 paths router.jsx declares (read with 15-offline-walk.mjs's own rule, params filled from a seeded recipe, version and batch of the copy) reaches what it reached online with no failed request but /api's, one PASS line each (36 in all) |
| --old-profile | 34 | Database version 10 before (the old build's own controls: a recipe created by hand, a kept plan draft on the seeded pineapple version); after the reload the old build is still on screen (its entry script, not the new one's); the old bar offers Update once the new worker has installed; the server is stopped for real; Update pressed; the new build loads from its precache with No connection; the database is at 11 and recipes, versions, batches, drafts and the five reference tables deep-equal their snapshot; no syncMeta or syncState rows; the server returns at the same port; Try again shows Getting your copy then Ready; Start; version 11, 39 records, 39 bases, one syncState row; the device-only recipe is gone; the reference tables are as before; the kept draft is unchanged in the store and reopens on its version with its line and "Draft kept. Cancel discards it." |
| --failed-upgrade | 22 | The same profile reached through the old Update with a page-level init script making `createObjectStore('syncMeta')` throw: the page shows "Couldn’t open your recipes. Try reloading.", the new build is the one that failed, the database stays at 10 with every record deep-equal and no new store; a new page in the same context, without the script, upgrades to 11 and shows Getting your copy |
| --two-tabs | 8 | Service workers blocked; both tabs show Getting your copy with two `/api/copy` requests held; released, both end Ready; one copy (39 records, one syncState row); the second tab reads the same store |
| --second-identity | 6 | The default maker and `other@sprinkles.test` each join and hold 39 seed records; the server is stopped, then `wrangler d1 execute DB --local --json` on the scratch site reads two distinct maker ids with 39 records each |

The update pattern note (`.planning/notes/2026-12-13-update-pattern.md`) classifies a change as screens only, a new store, or a record shape; gives the order (migration before upload, the 503 and 426 gaps); describes the old-shape trial for the device (this phase's 10 to 11 is the worked example, with `db-upgrade-11.test.js` and the two walks) and for D1; and says a failed device upgrade leaves the copy as it was with the boot line, while a failed D1 migration is rolled back on its own but migrations applied before it in the same run stay applied, so the way on is a new migration forward or D1 Time Travel (review K18).

## Task Commits

1. **Tasks 1 and 2: the walk, all five modes, written whole** - `6b5f27bb` (test)
2. **Task 3: the update pattern note and the Conventions pointer** - `f762af9c` (docs)

The tracer gate: Task 1's `<verify>` is automated only and `human_verify_mode` is end-of-phase, so the default mode was re-run end to end (`TASK1_VERIFY_OK`, `WALK PASS 50 checks`) before the later modes were relied on; no checkpoint.

## The Conventions edits, by hand (diff of both files against the commit before this task)

`.planning/codebase/CONVENTIONS.md` and the Conventions block of `.claude/CLAUDE.md` carry the identical two changes (generate-claude-md was not run):

```diff
-- Device UAT (iPad or iPhone over the LAN) is served from `npm --prefix app run build && npm --prefix app run preview -- --host`, never the dev server; why in `.planning/notes/2026-10-01-engineering-notes.md`.
+- Device UAT (iPad or iPhone over the LAN) is served from `npm --prefix app run build && npm --prefix app run preview -- --host`, never the dev server; why in `.planning/notes/2026-10-01-engineering-notes.md`. The preview build has no central store, since `SPRINKLES_CENTRAL` is on only for the deploy and this phase's walks, so the first copy and `/api` are checked on the hosted address after a deploy, or over the LAN through the dev entry with a switch-on build.
...
+- The app reaches the central store only through `app/src/central/client.js` (same-origin `/api/` only); Worker tests run in workerd as `*.workers.test.js`; a change to a record's shape follows the update pattern in `.planning/notes/2026-12-13-update-pattern.md`.
```

The second line is added after the last Conventions bullet in both files (in `.claude/CLAUDE.md` just before `<!-- GSD:conventions-end -->`). `git diff 007cfe67 -- .claude/CLAUDE.md` shows exactly: plan 16-01's one Persistence line, the one sentence on the device-UAT bullet, and the one new bullet.

## Deviations from Plan

1. **[Note] One commit for Tasks 1 and 2.** The walk is one file written whole; its modes share the engine setup, the page helpers and the old-profile function, so no honest intermediate state existed to commit for Task 1 alone. Task 1's verify and Task 2's verify both pass on the commit (the same practice as plan 16-19's summary).
2. **[Note] The old build is served through the dev entry**, not through "the Phase 15 Worker of that commit". The old build calls no `/api`, so the dev entry (the current Worker, which serves the assets) is a faithful server for it, and both builds then share one site layout. The old build is still made from `git archive 38c7c158 app` in the scratch folder with the main checkout's `node_modules` linked, so no tracked file changed (T-16-27).
3. **[Note] `--engine=webkit|chrome`** is an extra flag for running one engine while the walk was being written; without it every mode runs both engines as the plan's verify does.

**Total deviations:** 0 of Rules 1 to 4, 3 notes. **Impact:** none on scope.

## Defects found in the app

None. Every check passed in both engines on the base; nothing in `app/` is routed to the orchestrator.

## Issues Encountered

None.

## Deferred Human Verification

Nothing here is device-verified: Playwright WebKit and Chrome on the Mac against a local dev entry standing in for Access, with the real service worker of each engine. Only Mark's iPad (a switch-on build over the LAN, through the dev entry, as the new device-UAT sentence says) can confirm:

1. An empty iPad gets its copy, reaches Ready with the offline sentence, and reopens every route in Airplane Mode.
2. An iPad whose profile the previous build wrote (a kept plan draft, a recipe made on it) is brought up by the old build's own Update: with no connection it shows No connection and every record is still there; with the connection back, Try again replaces its records with the copy and the kept draft reopens.
3. That iPad Safari's own upgrade failure (not the walk's thrown error) shows "Couldn’t open your recipes. Try reloading." and leaves the device as it was; the walk made the failure with a script, which proves the app's handling, not that the browser fails the same way.
4. Two Safari tabs opened together on an iPad end with one copy.
5. A real second Access identity gets only its own seed copy (the walk proves two maker ids with 39 records each at the dev entry; the content separation by maker is the workerd rung of plan 16-08).

## Next Phase Readiness

- `16-first-copy-walk.mjs` needs a `SPRINKLES_CENTRAL=on` scratch build and a `TMPDIR` of its own (the Phase 15 walk's folder is `os.tmpdir()/sprinkles-15`); it builds the old app itself once per run.
- The D1 old-shape trial named in the update pattern waits for the first migration after 0001.
- Not deployable on its own: the config gate refuses until plan 16-14.

## Threat Flags

None. T-16-27 (the tree during the old-build pass): the old build is made in the scratch folder and `git status --porcelain` is empty of `app/` after the runs. T-16-55 (a hand-picked route list): the walk reads every path from `router.jsx` and fails the mode when the rule yields fewer than 18.

## Self-Check

- Created: `16-first-copy-walk.mjs` and `.planning/notes/2026-12-13-update-pattern.md` present.
- Commits `6b5f27bb` and `f762af9c` are ancestors of HEAD (`git rev-list --count 0122c233..HEAD` is 2 before this summary).
- Acceptance: `grep -c 'sprinkl.es'` in the walk is 0; `grep -c 'router.jsx'` is 4; `grep -c 'update-pattern' .claude/CLAUDE.md` is 1; `grep -c 'SPRINKLES_CENTRAL' .claude/CLAUDE.md` is at least 1; `grep -c 'stay applied'` in the note is 1; the default log holds 36 offline route PASS lines (the 18 paths in each engine, among them the batch, print, edit, new, legacy redirect, Search and Ingredients paths).
- Verify: Task 1's command ended `WALK PASS 50 checks`; Task 2's four commands each ended `WALK PASS` (34, 22, 8, 6); Task 3's greps pass and the suite is 192 files, 6373 tests.
- No wrangler or workerd process of mine is left running (`ps` shows none).

## Self-Check: PASSED
