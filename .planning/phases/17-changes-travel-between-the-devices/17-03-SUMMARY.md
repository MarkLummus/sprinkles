---
phase: 17-changes-travel-between-the-devices
plan: 03
subsystem: central-store-worker
tags: [worker, d1, migration, sync, pull, cloudflare]
status: complete
requires: []
provides:
  - "migration 0002_sync.sql: applied_ops and kept_copies, kept_by_seq and kept_by_record, forward only"
  - "GET /api/changes (after, limit, only=kept): records and kept copies in one seq cursor"
  - "per-route methods in the API pipeline; one-batch preamble"
  - "UPGRADE_DB test binding and the old-shape upgrade trial"
affects: [17-05, 17-07, 17-08, 17-16]
tech-stack:
  added: []
  patterns:
    - "route entries carry methods; the 405 Allow header is the route's own list"
    - "ownerProblems scans every statement naming records, applied_ops or kept_copies for maker_id"
    - "D1 upgrade trial on a second local database holding migration 0001 only"
key-files:
  created:
    - app/worker/migrations/0002_sync.sql
    - app/worker/changes.js
    - app/worker/json.js
    - app/worker/changes.workers.test.js
  modified:
    - app/worker/api.js
    - app/worker/seed.js
    - app/worker/schema.workers.test.js
    - app/worker/central-scan.test.js
    - app/worker/api.workers.test.js
    - app/vitest.config.js
key-decisions:
  - "json() moved to app/worker/json.js (the plan allowed a small shared module) so api.js and changes.js do not import each other in a cycle"
  - "changesPaging keeps its own small copy of the whole-number rule with default 25 and maximum 100; api.js's paging for /api/copy is untouched"
  - "applied_ops.outcome has no CHECK: plan 17-05 owns its vocabulary"
requirements-completed: [STORE-01, SYNC-03, SYNC-04]
duration: 7 min
completed: 2026-12-16
commits: 3
plan_head_before: 185b1558df0c54ee05e84512d324c12986ac71af
plan_head_after: 8d35d93c1655d001c01b32e546e608ecf5c5640f
actuals:
  tokens: 14000
  tasks: 3
  commits: 3
coverage:
  - deliverable: "Migration 0002 adds applied_ops, kept_copies and two indexes, nothing altered"
    verification:
      - { kind: test, ref: "app/worker/schema.workers.test.js#migration 0002 on a database in the old shape", status: pass }
    human_judgment: false
  - deliverable: "GET /api/changes pages records and kept copies in one cursor for one maker, with only=kept"
    verification:
      - { kind: test, ref: "app/worker/changes.workers.test.js", status: pass }
    human_judgment: false
  - deliverable: "Per-route methods and the one-batch preamble with refusal order kept"
    verification:
      - { kind: test, ref: "app/worker/changes.workers.test.js#the preamble is one D1 call", status: pass }
      - { kind: test, ref: "app/worker/api.workers.test.js", status: pass }
    human_judgment: false
  - deliverable: "ownerProblems covers applied_ops and kept_copies"
    verification:
      - { kind: test, ref: "app/worker/central-scan.test.js", status: pass }
    human_judgment: false
---

# Phase 17 Plan 03: Pull route and migration 0002 Summary

GET /api/changes pages a maker's records and kept copies by seq in one cursor, on migration 0002 (applied_ops and kept_copies, forward only, tried on an old-shape D1), with a method per route and a one-call preamble.

## What was built

- **Migration 0002** (`app/worker/migrations/0002_sync.sql`): `applied_ops` and `kept_copies` as the plan's truths name them, both WITHOUT ROWID, `tbl` CHECKed as in 0001, `why` CHECKed to clash, late-batch or late-child; `kept_by_seq` (unique, maker_id and seq) and `kept_by_record`. `records` is not altered. The header comment says why and what `applied_ops.body` holds.
- **GET /api/changes** (`app/worker/changes.js`): one statement, the maker's records UNION ALL the maker's kept copies, ordered by seq, limit plus one; item shapes `{ kind: 'record', ... }` and `{ kind: 'kept', keptId, ... clearedAt }`; limit default 25, clamped to 100; `only=kept` reads kept copies only; any other `only`, and bad `after` or `limit`, answer 400 paging.
- **Pipeline** (`app/worker/api.js`): `methods` on every route (`GET` for state, copy and changes); the 405 `Allow` header is the route's methods joined by `, `, and a path that is no route keeps `Allow: GET`. The central data version and the maker row (maker_id, seed_rev) come from one `db.batch`. `ensureSeeded` takes the `seedRev` it was given and reads it again only when it was not.
- **Tests**: `changes.workers.test.js` (shapes, paging edges, two makers, only=kept, methods, D1 call counts, refusal order), the UPGRADE_DB trial in `schema.workers.test.js`, the wider `ownerProblems` with two named cases in `central-scan.test.js`, and a `batch` on the rejecting D1 mock in `api.workers.test.js` (one line added, none removed).

## Verification

- `npx vitest run --project worker`: 7 files, 129 tests pass.
- `npm --prefix app test`: 195 files, 6469 tests pass (base 194 files, 6434 tests; +1 file, +35 tests). This includes `tests/hosting-repo.test.js`, so the `wrangler.jsonc` guard holds.
- Acceptance: `0002_sync.sql` exists; `'/api/changes'` appears once in api.js; `methods` 6 times; no ALTER TABLE in 0002; `UPGRADE_DB` once in vitest.config.js; `kept_copies` 5 times in central-scan.test.js; `only` 7 times in changes.js; `wrangler.jsonc`, `seed.workers.test.js` unchanged; `.batch(` 2 times in api.js; api.workers.test.js diff is +1 -0; `batch: () => Promise.reject` once.
- Measured D1 calls: seeded maker GET /api/changes 2, GET /api/state 3; a warm repeat request of a once-new maker 2.

## Deviations from Plan

### Auto-fixed Issues

None needed fixing. Sequencing and placement notes:

**1. [Process] The preamble batch and `ensureSeeded`'s `seedRev` option landed in Task 1's commit, and `only=kept` in Task 1 too**
- **Found during:** Task 1
- **Issue:** api.js's route lookup, the batch and the seed.js change are one edit of the same pipeline function, and `changesPaging` and the two SQL strings were written together in changes.js. Splitting them would have needed interactive staging.
- **Fix:** Task 1's commit holds them; Tasks 2 and 3 hold the tests for them (kept shapes, only=kept, the call counts, the mock's batch). The tests were written after the code for those parts, not before, so the TDD red step was not run for Tasks 2 and 3. The tests pass against the code as written; no red run against an unfixed version was made.
- **Files modified:** app/worker/api.js, app/worker/seed.js, app/worker/changes.js
- **Commit:** eb7abcc9

**2. [Placement] json() moved to a new file, app/worker/json.js**
- The plan allowed "a small shared module both import". The file is not in `files_modified`; it is a new Worker file with no SQL. central-scan reads it and finds nothing.

Total deviations: 2 (both process or placement, no behaviour change). Impact: none on the plan's truths.

## Known Stubs

None.

## Threat Flags

None. The only new surface is GET /api/changes, which is T-17-06, T-17-46 and T-17-07 in the plan's register and goes through the same verifyAccess pipeline as /api/state and /api/copy.

## Deploy note

Main is safe to deploy once this wave lands. The deploy's MIGRATE step applies 0002 (two new tables, nothing altered) before the upload; the route only reads and no build calls it yet. Nothing was deployed or run against the live Cloudflare account in this plan.

## Commits

- eb7abcc9 feat(17-03): GET /api/changes pulls a maker's records, with migration 0002
- ecad4aaa feat(17-03): kept copies share the pull cursor, with the upgrade trial and a wider ownership scan
- 8d35d93c test(17-03): count the preamble's D1 calls and keep every refusal in its place

## Self-Check: PASSED

Files found: app/worker/migrations/0002_sync.sql, app/worker/changes.js, app/worker/json.js, app/worker/changes.workers.test.js. Commits found on this branch: eb7abcc9, ecad4aaa, 8d35d93c.
