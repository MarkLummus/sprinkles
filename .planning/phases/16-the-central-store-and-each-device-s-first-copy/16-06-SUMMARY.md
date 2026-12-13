---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 06
subsystem: worker-foundation
tags: [vitest, workerd, d1, migration, data-version, wrangler]
status: complete

requires:
  - phase: 16-01
    provides: the data version name, header and refusals, and the central schema's table and key names (16-RECORD.md)
  - phase: 16-02
    provides: "@cloudflare/vitest-plugin 1.10.0 and jose 6.2.18 pinned and installed"
provides:
  - a second Vitest project (worker) that runs *.workers.test.js in workerd with a local D1 and the migrations applied
  - worker/migrations/0001_central.sql, the central schema (central_meta, makers, records, unique records_by_seq)
  - wrangler.jsonc binding DB (placeholder id) and the vars ACCESS_TEAM_DOMAIN and ACCESS_AUD (placeholder)
  - DATA_VERSION = 1 in src/domain/dataVersion.js and worker/dataVersion.js, with a parity test and a shape pin
affects: [16-07, 16-14, 16-13]

requirements-completed: [STORE-04, STORE-06]

actuals:
  tokens: 14000
  tasks: 3
  commits: 4
plan_head_before: be485daf051f59868f9a5da59e37485cc4285c16
plan_head_after: 20a5ed8c21dca0344175787201592caa69bcae95

tech-stack:
  added: []
  patterns:
    - "two Vitest projects: app (node, jsdom by docblock) and worker (workerd through cloudflareTest)"
    - "Worker tests import { env, exports } from cloudflare:workers; migrations applied in worker/test-setup.js"

key-files:
  created:
    - app/worker/test-setup.js
    - app/worker/index.workers.test.js
    - app/worker/schema.workers.test.js
    - app/worker/migrations/0001_central.sql
    - app/worker/dataVersion.js
    - app/src/domain/dataVersion.js
    - app/src/domain/dataVersion.test.js
  modified:
    - app/vitest.config.js
    - app/wrangler.jsonc
    - app/tests/hosting-repo.test.js

key-decisions:
  - "The migration file is worker/migrations/0001_central.sql (plan 16-05's name), not the research's 0001_central_store.sql"
  - "worker/migrations holds a .gitkeep only between Task 1 and Task 2, because readD1Migrations fails on a missing folder; Task 2 removed it"

duration: 10min
completed: 2026-12-13
---

# Phase 16 Plan 06: The Worker's test ground, the first migration and the data version Summary

**Worker tests now run in workerd against a local D1 with migration 0001 applied; the central schema, the D1 binding with placeholder id and AUD, and DATA_VERSION = 1 in both builds (parity-tested and shape-pinned) are in.**

## Performance

- **Duration:** about 10 min
- **Tasks:** 3 (Task 1 tracer, Task 2 auto, Task 3 TDD)
- **Files:** 7 created, 3 modified, plus this summary

## Accomplishments

- `app/vitest.config.js` has two projects. `app` keeps environment node, the per-file jsdom docblocks and excludes `worker/**/*.workers.test.js`. `worker` uses `cloudflareTest` with `./wrangler.jsonc`, binds `TEST_MIGRATIONS` from `readD1Migrations('./worker/migrations')`, and applies them in `worker/test-setup.js`.
- The app project's passed count did not move: **5909 tests in 172 files before, 5909 in 172 after Task 1** (`npx vitest run --project app`).
- `worker/migrations/0001_central.sql`: `central_meta` (with the `data_version` row, value `'1'`), `makers`, `records` (CHECK on `tbl`, primary key `(maker_id, tbl, id)`), unique index `records_by_seq` on `(maker_id, seq)`; all `WITHOUT ROWID` tables. No DROP and no DELETE (`grep -ci` prints 0).
- `wrangler.jsonc` gained `d1_databases` (binding `DB`, database_name `sprinkles`, id the all-zero UUID, `migrations_dir` `worker/migrations`) and `vars` `ACCESS_TEAM_DOMAIN` `mark-fc5.cloudflareaccess.com` and `ACCESS_AUD` (64 zeros). No comment in the file. `tests/hosting-repo.test.js` pins exactly those keys (note beside EXPECTED_CONFIG says plan 16-14 records the real values) and a test refuses any vars value that is not the team domain or 64 lowercase hex.
- The plugin's temporary `miniflare: { d1Databases: ['DB'] }` override from Task 1 is gone; the Worker project gets DB from `wrangler.jsonc`.
- `DATA_VERSION = 1` in `src/domain/dataVersion.js` (imports nothing) and `worker/dataVersion.js`. `src/domain/dataVersion.test.js` pins: parity of the two; positive safe integer with a string form matching `/^[1-9][0-9]*$/`; the migration's `data_version` literal equals `String(DATA_VERSION)`; the shape pin `{DATA_VERSION 1, STORE_SCHEMA_VERSION 9, VERSION_SCHEMA_VERSION 6, BATCH_SCHEMA_VERSION 4}` with a message that differs when only `STORE_SCHEMA_VERSION` moved; and `newRecipe.js`'s private `VERSION_SCHEMA_VERSION` literal equals the exported one in `olive-oil.js`.

Counts: the full suite (`npm --prefix app test -- --run`) now runs 175 files, 5925 tests (before 172 and 5909). The 16 added are: 2 hosting-repo, 5 dataVersion, 2 index.workers, 7 schema.workers.

## Task Commits

1. **Task 1 (tracer): two projects, a Worker test in workerd** - `f697dbff` (feat)
2. **Task 2: schema as migration 0001, config binding** - `1e50075d` (feat)
3. **Task 3 RED: failing data version tests** - `55b8a4e4` (test)
4. **Task 3 GREEN: DATA_VERSION in both builds** - `20a5ed8c` (feat)

No REFACTOR commit (nothing to clean).

## TDD Gate Compliance (Task 3)

- RED: the five tests failed on `Cannot find module '/src/domain/dataVersion.js'` raised by a dynamic import inside each test body (so the target executed and failed; no syntax, collection or fixture fault). `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` (`target_test_failed`). Semantic assessment: the failing assertion's precondition is the planned module itself; a missing new module is the only honest RED for a constant that does not exist yet. The shape-pin and migration-literal tests also read files that exist, so they fail only through the missing import.
- GREEN: the two constants; all five pass.
- The plan's type is `execute` (the TDD flag is on Task 3 only), so the plan-level gate sequence is advisory.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] A placeholder file in worker/migrations between Task 1 and Task 2**
- **Found during:** Task 1
- **Issue:** `readD1Migrations` errors on a missing folder (verified by removing it), and git does not track an empty folder, so Task 1's commit would not run on a fresh checkout. The plan's own fallback was to add Task 2's file first.
- **Fix:** Task 1 committed `worker/migrations/.gitkeep`; Task 2 removed it when 0001_central.sql arrived.
- **Commits:** f697dbff, 1e50075d

**2. [Rule 1 - Bug in the plan's assumption] D1 rows persist between the tests of one file**
- **Found during:** Task 2
- **Issue:** the plugin's per-test isolation did not reset the D1 rows inside `schema.workers.test.js` (the research said it does); my first schema tests collided.
- **Fix:** each schema test uses a maker id of its own, with a comment saying why. Later Worker test plans (16-07 and on) should do the same or clean up themselves.
- **Files:** app/worker/schema.workers.test.js
- **Commit:** 1e50075d

**Total deviations:** 2 auto-fixed. **Impact:** none on scope.

### Notes

- One of the five full-suite runs (the first, run while sibling wave 2 worktrees were running) reported 1 failed file with 2 failed tests; the four runs after it, with no code change, passed 175 files and 5925 tests each. I could not capture which file failed (the second run was cut by a `tail`). Treat as a load-time flake until a repeat shows it; the plan's own files were all green in isolation.
- `GET /` in a test run answers 404 from the plugin's asset binding because `./dist` holds no build; the tracer test asserts that 404 and that `/api/x` with `Accept: text/html` is a 404 that is not the app page. No fake ASSETS binding was needed.

## Known Stubs

None. The placeholder D1 id and ACCESS_AUD in `wrangler.jsonc` are intentional (plan 16-14 records the real ones; plan 16-05's gate refuses them until then).

## Threat Flags

None beyond the plan's register. T-16-11 (vars pinned to the team domain or 64 hex) and T-16-12 (CHECK on `tbl`, per-maker primary key, no DROP or DELETE in the migration) are mitigated by tests that ran green.

## Notes for the orchestrator

- Not deployable: the config gate (plan 16-05) refuses the placeholder D1 id and AUD until plan 16-14; sprinkl.es stays frozen until plan 16-15's deploy. The dist build is unchanged (no src import of the new modules), so it is as safe to deploy as main was. No remote command was run.
- Later Worker plans: write `*.workers.test.js`, import `{ env, exports }` from `cloudflare:workers`, and give each test its own maker id.

## Self-Check: PASSED

- Files exist: app/vitest.config.js, app/worker/test-setup.js, app/worker/index.workers.test.js, app/worker/schema.workers.test.js, app/worker/migrations/0001_central.sql, app/worker/dataVersion.js, app/src/domain/dataVersion.js, app/src/domain/dataVersion.test.js.
- Commits f697dbff, 1e50075d, 55b8a4e4, 20a5ed8c are on this branch.
- Acceptance: `grep -c projects app/vitest.config.js` at least 1; `d1_databases` in wrangler.jsonc 1; `CREATE TABLE` 3; `DROP|DELETE` in the migration 0; `DATA_VERSION = 1` once in each module; `0001_central.sql` named twice in dataVersion.test.js; full suite green on both projects (175 files, 5925 tests).
