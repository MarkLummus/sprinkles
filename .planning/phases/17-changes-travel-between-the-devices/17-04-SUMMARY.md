---
phase: 17-changes-travel-between-the-devices
plan: 04
subsystem: database
tags: [indexeddb, idb, schema-upgrade, fake-indexeddb, playwright, webkit, chrome]
status: complete

requires:
  - phase: 16-the-central-store-and-each-device-s-first-copy
    provides: "DB_VERSION 11 with syncMeta and syncState, the update pattern note, the 15 and 16 walks"
provides:
  - "DB_VERSION 12 with the stores kept (keyPath keptId) and syncNotes (keyPath key), both empty on upgrade"
  - "app/tests/db-upgrade-12.test.js, the 11 to 12 trial in fake-indexeddb"
  - "17-upgrade-walk.mjs, the 11 to 12 trial in WebKit and Chrome through the old build's own Update"
affects: [17-06 repository, 17-13 sync on open, 17-15, 17-16 17-check.sh]

actuals:
  tokens: 9719
  tasks: 2
  commits: 2
plan_head_before: 185b1558df0c54ee05e84512d324c12986ac71af
plan_head_after: c1ecebcd7b8016397f0cdfea94c25af52286076d

tech-stack:
  added: []
  patterns:
    - "Update pattern kind 2: guarded createObjectStore only, no drop, no clear, no lift"
    - "A walk reads its comparison snapshot after the old page's reload, because the old page's pagehide flush may rewrite a kept draft's updatedAt"

key-files:
  created:
    - app/tests/db-upgrade-12.test.js
    - .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs
  modified:
    - app/src/store/db.js
    - app/src/store/db.test.js
    - app/src/store/first-copy.test.js
    - app/tests/db-upgrade-10.test.js
    - app/tests/db-upgrade-11.test.js
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs

key-decisions:
  - "STORE_SCHEMA_VERSION stays 9 and DATA_VERSION stays 1: no record changes shape (D-19)"
  - "syncNotes rows are keyed <kind>:<tbl>:<id>, so one record has at most one note of each kind"

requirements-completed: [CLASH-02, SYNC-08]

duration: 25 min
completed: 2026-12-16
---

# Phase 17 Plan 04: kept and syncNotes stores, DB_VERSION 12 Summary

DB_VERSION 12 adds the `kept` and `syncNotes` stores behind objectStoreNames guards and nothing else, tried on a joined version-11 profile in fake-indexeddb and in WebKit and Chrome through the old build's own Update.

## Accomplishments

- `app/src/store/db.js`: `DB_VERSION = 12`; `upgradeStores` creates `kept` (keyPath `keptId`) and `syncNotes` (keyPath `key`), each guarded, no index, no other store touched. `STORE_SCHEMA_VERSION` (9) and `DATA_VERSION` (1) did not move.
- `app/tests/db-upgrade-12.test.js` (5 tests): a hand-built version-11 profile (every store, the by-version index, a kept plan draft, a syncMeta row, the device syncState row) opens at 12 with every row deep-equal and both new stores empty; a fresh install opens at 12 with thirteen stores; an upgrade made to throw on `kept` leaves the profile at 11 with every row and no new store, then the next open upgrades; reopening at 12 changes nothing; a second tab held at 11 sees `versionchange` with `newVersion` 12.
- The pins that read 11 as the version a profile opens at now read 12, each with a line saying plan 17-04 moved it on purpose: `db.test.js` (ALL_STORES), `db-upgrade-10.test.js`, `db-upgrade-11.test.js` (version pins, the thirteen-store list and count), `first-copy.test.js`. The 10 to 11 checks are unchanged.
- `17-upgrade-walk.mjs`: makes the build of c202c0ec (DB_VERSION confirmed 11 from `git show` before use) with `SPRINKLES_CENTRAL=on`, joins a device through the first copy, saves an edit through Next version and Save as new version (350 g of the milk, version "walk more milk"), leaves a line in that new version's Why pen (a kept plan draft), aborts every `/api/` request of the browser context, serves the new build on the same port and presses the old bar's Update. Both engines read the profile at 12 with recipes, versions, batches, library, the four seed tables, drafts and syncMeta deep-equal and the syncState device row's key, dataVersion, cursor and copiedAt equal; kept and syncNotes present and empty; the page shows the new version with its saved grams and its kept line. `--failed-upgrade` makes the `kept` create throw: the boot line, the database at 11 and unchanged, no new store, then a new page without the script opens at 12.
- `16-first-copy-walk.mjs`: the four checks that the new build's database is at version 11 now read 12 (tag words included), each with a moved-on-purpose line; the old build's own version-10 checks are unchanged (5 `version === 10` remain).

## Verification

- Task 1 command: 5 files, 42 tests pass.
- Task 2 command, run as written from the worktree (WRANGLER exported by the command, TMPDIR pointed at a scratch folder of my own): `17-upgrade-walk.mjs` WALK PASS 26 checks (WebKit and Chrome); `--failed-upgrade` WALK PASS 22; `16-first-copy-walk.mjs` WALK PASS 52; `vitest run src/store tests` 28 files, 683 tests pass.
- Also run, because their pins moved: `16-first-copy-walk.mjs --old-profile` WALK PASS 34 and `--failed-upgrade` WALK PASS 22.
- Full suite: 195 files, 6439 tests, all passing (baseline 194 files, 6434 tests; the difference is db-upgrade-12.test.js and its 5 tests).
- Acceptance greps: DB_VERSION = 12 (1), createObjectStore 'kept' (1), 'syncNotes' (1), 'kept' in db.test.js (1), STORE_SCHEMA_VERSION = 9 (1), c202c0ec in the walk (3), abort (8), `version === 11` in the 16 walk (0), `version === 10` (5), `toBe(11)` in first-copy.test.js (0).
- Every browser result is Playwright WebKit or desktop Chrome on the Mac and device-unverified.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocker] first-copy.test.js pin moved in Task 1's commit, not Task 2's**
- **Found during:** Task 1
- **Issue:** The plan lists `app/src/store/first-copy.test.js` under Task 2, but its `expect(DB_VERSION).toBe(11)` fails the moment db.js reads 12; committing Task 1 without it leaves a red commit.
- **Fix:** Moved the pin (and the test title) in Task 1's commit d55d65ac. The Task 2 acceptance line (`toBe(11)` count 0) holds.
- **Files modified:** app/src/store/first-copy.test.js

**2. [Rule 1 - Bug] The failed-upgrade unit test does not go through openStore**
- **Found during:** Task 1
- **Issue:** Making `createObjectStore('kept')` throw inside `openStore` makes idb leave the aborted versionchange transaction's `done` promise unhandled, which vitest reports as an error and fails the run. That is idb's behaviour for any aborted upgrade, not a defect of this change.
- **Fix:** The unit test opens at 12 by raw IndexedDB and runs `upgradeStores` over a database whose `createObjectStore` throws for `kept`, as db-upgrade-11.test.js does for its aborted case. The real `openStore` path is what `--failed-upgrade` walks in both engines.
- **Files modified:** app/tests/db-upgrade-12.test.js

**3. [Rule 1 - Bug] The walk's comparison snapshot is read after the old page's reload**
- **Found during:** Task 2
- **Issue:** Comparing the afterwards read to the first read (taken 600 ms after typing) fails on `drafts`: reloading the old page to meet the new build flushes the kept draft again, which rewrites its `updatedAt`. That is the old build's own doing, not the upgrade's. The plan said the profile is read before the new build is served.
- **Fix:** The first read still checks version 11, the joined-device shape, the saved 350 g and the one kept plan draft. The snapshot the upgrade is held to is read after the reload with Update on offer, and every non-draft store is also required equal to the first read. The 16 walk reads its snapshot at the same point.
- **Files modified:** 17-upgrade-walk.mjs

**4. [Rule 3 - Blocker] The plan says Save; the old build's button is "Save as new version" and needs a version name**
- **Found during:** Task 2
- **Issue:** On the pineapple version (which has a seeded batch) the pen offers "Save as new version" and refuses it until Version name holds words ("Enter a version.").
- **Fix:** The walk fills Version name ("walk more milk") and presses Save as new version; the saved version is found by its `versionLabel`, the grams by `rows[].portions[].grams`.
- **Files modified:** 17-upgrade-walk.mjs

**Total deviations:** 4 auto-fixed. **Impact:** none on scope; all four keep the plan's truths.

## Notes

- The walk's abort of `/api/` counted 0 aborted requests in WebKit and 2 in Chrome while the new build was read, so the new build already asks the server something on open; the abort is what keeps those from moving syncMeta or syncState, and it will matter more once plan 17-13 syncs on open.
- The Phase 15 helper the walks import takes its scratch folder from `os.tmpdir()`, so concurrent plans running the walks share `sprinkles-15`. I set TMPDIR to a folder of my own for every run; this walk's own names (`app-old-17`, `dist-old-17`, `*-17-*` sites) do not collide with the 16 walk's.
- Deploy: main is safe to deploy once this wave lands, with this plan's browser trial passing in both engines (it does). Nothing writes the new stores yet.

## Known Stubs

None.

## Threat Flags

None. No new endpoint, auth path or file access; the stores are device-local and empty.

## Self-Check: PASSED

- FOUND: app/tests/db-upgrade-12.test.js
- FOUND: .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs
- FOUND commits: d55d65ac (Task 1), c1ecebcd (Task 2)
