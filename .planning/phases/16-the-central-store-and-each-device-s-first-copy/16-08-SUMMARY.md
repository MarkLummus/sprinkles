---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 08
subsystem: api
tags: [d1, workerd, seed, vitest, api-contract, json_each]
status: complete

requires:
  - phase: 16-06
    provides: migration 0001 (makers, records, UNIQUE (maker_id, seq)), the worker Vitest project
  - phase: 16-07
    provides: handleApi's pipeline, verifyAccess, GET /api/state, the json helper
  - phase: 16-09
    provides: tests/api-contract.js (13 cases), tests/fake-central.js and its seed order
provides:
  - "scripts/build-worker-seed.mjs and worker/seed.generated.js: the 39 seed records as data, SEED_REV 1"
  - "worker/seed.js: ensureSeeded, the guarded once-only write of a maker's seed"
  - "worker/seed-ledger.json: every seed id ever shipped, with tbl and addedIn"
  - "GET /api/copy?after=&limit= in api.js, paging the maker's records in seq order"
affects: [16-10, 16-13, 16-15, 16-18]

actuals:
  tokens: 89000   # chars/4 over the realized diff, the generated seed (292669 chars) included; about 16000 without it
  tasks: 3
  commits: 3
plan_head_before: e051f3276e8745a3f05aa3d8ae0b2cac8ad95ea8
plan_head_after: cfe53d142580fbc59387012685720ea126928328

tech-stack:
  added: []
  patterns:
    - "The seed is built into the Worker as data (generated module, bodies pre-serialised), never sent by a device"
    - "A seed insert is INSERT ... SELECT FROM makers WHERE maker_id = ? AND rev > seed_rev ON CONFLICT (maker_id, tbl, id) DO NOTHING, in one batch with one guarded UPDATE of the maker"
    - "The lookup of held seed records binds two parameters (maker_id and one JSON array read through json_each), whatever the seed's size"
    - "A route reads what it was asked first (paging), then the maker is found and seeded, then the route answers; an unknown path or a refused paging writes nothing"

key-files:
  created:
    - app/scripts/build-worker-seed.mjs
    - app/worker/seed.generated.js
    - app/worker/seed.js
    - app/worker/seed-ledger.json
    - app/worker/copy.workers.test.js
    - app/worker/seed.workers.test.js
    - app/worker/seed-source.test.js
    - app/worker/central-scan.test.js
    - app/worker/contract.workers.test.js
  modified:
    - app/worker/api.js
    - app/worker/api.workers.test.js

key-decisions:
  - "An unknown path answers 404 before the maker is found or seeded, so a 404 still writes nothing (plan 16-07's repeated-refusal test); 'whatever the route' means every route the API has (state, copy)"
  - "A malformed after or limit answers 400 paging before the maker is found or seeded, so a refused request writes nothing"
  - "The insert guard binds the target rev (rev > m.seed_rev), not the record's addedIn: the same value the settle UPDATE moves seed_rev to"
  - "GET /api/copy reads the page and the total in one db.batch so the two agree; one row more than the limit is read to answer next"

requirements-completed: [STORE-02, STORE-03, SIGN-03]

coverage:
  - id: D1
    description: "The seed is built into the Worker as data: build-worker-seed.mjs writes seed.generated.js (SEED_REV 1, 8 recipes, 19 versions, 12 batches, bodies as strings) and a test regenerates it in memory and compares byte for byte"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "app/worker/seed-source.test.js#equals buildWorkerSeed() byte for byte"
        status: pass
    human_judgment: false
  - id: D2
    description: "A maker's first verified request seeds the maker's copy once: three concurrent first requests end with 39 records, seed_rev 1, seq 1 to 39 each once; three empty devices in all six orders end with the same copy; a repeat request sends no write"
    requirement: STORE-02
    verification:
      - kind: integration
        ref: "app/worker/seed.workers.test.js#the first seed"
        status: pass
    human_judgment: false
  - id: D3
    description: "A seed record already in a maker's copy is never touched again; a later SEED_REV adds only the new record at the next seq (40); a body changed in D1 is kept; the lookup binds two parameters (120-record test); a seq clash fails the batch because the conflict target is named"
    requirement: STORE-03
    verification:
      - kind: integration
        ref: "app/worker/seed.workers.test.js#a later seed revision, #the seed lookup and the conflict target"
        status: pass
    human_judgment: false
  - id: D4
    description: "Every shipped seed id is held by the ledger and by every committed version of the ledger (git history), so editing the ledger and the seed together cannot erase one"
    requirement: STORE-03
    verification:
      - kind: unit
        ref: "app/worker/seed-source.test.js#the ledger of every seed id ever shipped (D-02)"
        status: pass
    human_judgment: false
  - id: D5
    description: "GET /api/copy pages the maker's records in seq order with total, cursor and next; limit clamped to 200; malformed after or limit answers 400 paging and writes nothing"
    requirement: STORE-02
    verification:
      - kind: integration
        ref: "app/worker/copy.workers.test.js"
        status: pass
    human_judgment: false
  - id: D6
    description: "Two makers with the same ids hold separate rows; each copy holds only its own; the email is lowercased before lookup"
    requirement: SIGN-03
    verification:
      - kind: integration
        ref: "app/worker/copy.workers.test.js#two makers"
        status: pass
    human_judgment: false
  - id: D7
    description: "No Worker file or migration deletes, drops, truncates or replaces a record; every SQL literal on records names maker_id; no non-test file under src imports jose or worker code; each scan has a planted-breach test"
    requirement: STORE-03
    verification:
      - kind: unit
        ref: "app/worker/central-scan.test.js"
        status: pass
    human_judgment: false
  - id: D8
    description: "The Worker answers all 13 cases of tests/api-contract.js with the contract's status, error word, named headers and body keys"
    requirement: SIGN-03
    verification:
      - kind: integration
        ref: "app/worker/contract.workers.test.js"
        status: pass
    human_judgment: false

duration: 14min
completed: 2026-12-13
---

# Phase 16 Plan 08: The seed, GET /api/copy and the written /api contract Summary

**The Worker now seeds each maker once from 39 records built into it as data (guarded, one batch, conflict target named, lookup through json_each), pages the maker's copy at GET /api/copy, and answers all 13 cases of the written /api contract unchanged.**

## Performance

- **Duration:** about 14 min
- **Completed:** 2026-12-13T23:29Z
- **Tasks:** 3 (Task 1 tracer, Task 2 auto TDD, Task 3 auto)
- **Files:** 9 created, 2 modified, plus this summary
- **Counts:** full suite 184 files, 6192 tests, all passing (base 179 files, 6110 tests); `--project worker` 6 files, 97 tests

## Accomplishments

- `scripts/build-worker-seed.mjs` exports `buildWorkerSeed()` and writes `worker/seed.generated.js`: `SEED_REV = 1` and `SEED_RECORDS` as `{ tbl, id, addedIn, body }` in the order recipes, versions, batches (each in seedRecipeGroups order), body a pre-serialised JSON string. That is the order `tests/fake-central.js` numbers its seed, so the two hand a device the same cursors; plan 16-18 still owes the test that holds them equal.
- `worker/seed.js` `ensureSeeded(db, makerId, { records, rev })` reads the maker's `seed_rev` first and sends nothing when it is current. Otherwise one SELECT (maker_id plus one JSON array of `tbl:id` keys through `json_each`, two bound parameters) finds what the maker holds, then one `db.batch` writes a guarded insert per missing record (seq `m.seq + place`, `ON CONFLICT (maker_id, tbl, id) DO NOTHING`) and one guarded UPDATE of `seed_rev` and `seq`.
- `api.js`: after the checks, a known route reads what it was asked, finds or makes the maker, runs `ensureSeeded`, then answers. `GET /api/copy?after=&limit=` returns `{ dataVersion, total, records: [{ tbl, id, rev, seq, body }], cursor, next }`, default limit 100, clamped to 200.
- `worker/seed-ledger.json` lists the 39 ids with tbl and `addedIn: 1`; `seed-source.test.js` checks it against the seed, against every committed version of the ledger in git history, and against byte-for-byte regeneration and fixed ids.
- `central-scan.test.js`, `copy.workers.test.js` (two makers, clamp, paging refusals) and `contract.workers.test.js` close the plan.

## Task Commits

1. **Task 1 (tracer): a new maker's GET /api/copy returns the seed from D1** - `c5ea4e18` (feat)
2. **Task 2: the seed is written once, in any order, and never over a maker's record** - `3ba03b6d` (test)
3. **Task 3: two makers, the scans, and the Worker against the written /api contract** - `cfe53d14` (test)

**Plan metadata:** the commit that carries this file (docs).

## TDD Gate Compliance (Task 2)

The plan's type is `execute`; only Task 2 carries `tdd="true"`. Its behaviours already existed after Task 1 (the tracer wrote `ensureSeeded`, the ledger source and the generator), so the new tests were green on first run and no honest RED was possible; I did not fake one. There is a `feat(16-08)` commit before the `test(16-08)` commits, so a plan-level gate check reports GREEN before RED; that is the plan's own order (tracer first), not a skipped gate. I mutation-checked the tests instead, restoring `seed.js` after each (`git diff` of `seed.js` empty after the run):

| Mutation of seed.js | Result |
| --- | --- |
| bare `ON CONFLICT DO NOTHING` | 1 fails: the seq-clash test (F14) |
| no early return when `seed_rev` is current | 2 fail: the repeat-sends-no-write test and plan 16-07's no-INSERT test |
| no lookup (every due record treated as missing) | 3 fail: rev 2 adds one record at seq 40, rev-only raise, 120-record test |
| no `addedIn <= rev` filter | 1 fails: a record above the revision is ignored |
| settle UPDATE without `seed_rev < rev` | 1 fails: three concurrent first requests (seq would double-count) |
| seq not taken from `m.seq + place` | 6+ fail: seq 1 to 39 |
| settle without the seq increment | many fail: state seq and later seq |
| insert guard `?7 > m.seed_rev` made always true | **no test fails** (see below) |

The last row is an honest finding. With the insert guard always true, no outcome changes: a stale second batch hits the primary key and `DO NOTHING`, and its settle UPDATE is still guarded by `seed_rev < rev`. The insert guard is therefore defence in depth the plan specifies (16-RESEARCH.md Pattern 3), kept as written; I could not construct a test where only it matters, and I did not claim one.

For the source tests: removing a ledger entry fails both the "lists every id" test and the git-history test (`olive-oil-ice-cream shipped in 3ba03b6d and is gone from the ledger`). For the scans: a planted `DELETE FROM records` and a planted `SELECT 1 FROM records WHERE seq > 0` in the real `api.js` each fail the matching scan; changing the Worker's `Allow: GET` fails the contract test for `wrongMethod`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Plan 16-07's tests in api.workers.test.js went red once the seed landed**
- **Found during:** Task 1
- **Issue:** beyond the seq 0 / total 0 expectation the plan names (K33), three more assertions depended on an unseeded maker: the "counts only the signed-in maker's records" test inserted records at seq 1 and 2 (a clash with the seed's seq 1 to 39 on the UNIQUE index), the "exactly one INSERT" test counted every INSERT (now 1 maker plus 39 seed), and the 404 list held `/api/copy`, which is now a real route.
- **Fix:** the counts test inserts after the seed (seq 40 and 41, total and seq 41) and still proves the other maker's record is not counted; the one-INSERT test counts `INSERT INTO makers`; the 404 list holds `/api/copy/` (trailing slash) instead of `/api/copy`. Every other assertion is as it was.
- **Files modified:** app/worker/api.workers.test.js (in this plan's files_modified)
- **Commit:** c5ea4e18

**2. [Rule 1 - Bug] "On every verified request" would have broken 16-07's no-write 404**
- **Found during:** Task 1
- **Issue:** seeding on every verified request, including an unknown path, makes the maker row for a request that 16-07's repeated-refusal test says writes nothing.
- **Fix:** the route table is read first. An unknown path answers 404 and a malformed `after`/`limit` answers 400 before the maker is found or seeded. A first request to either real route (state, copy) seeds. The plan's "whatever the route" is read as every route the API has.
- **Files modified:** app/worker/api.js
- **Commit:** c5ea4e18

**Total deviations:** 2 auto-fixed (2 Rule 1). **Impact:** none on scope; both keep plan 16-07's tests meaningful.

## Both Worker states

The Worker project passed **without** a build (`app/dist` absent: 6 files, 97 tests) and **with** one (`npm --prefix app run build` in this worktree, then the same project: 97 tests; the full suite, 184 files and 6192 tests, also passed with the build present). The dist was moved out of the worktree afterwards. No test I wrote depends on `app/dist`.

## Issues Encountered

None. The 16-09 contract needed no change and the Worker met every case first time, including `Content-Type` exactly `application/json`.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-16-17 (maker_id bound from the token in every records statement: two-maker tests, scan with planted breach), T-16-18 (named conflict target, `seed_rev` guard, edited-body test, ledger test against every committed ledger), T-16-61 (the seq-clash test fails the batch) and T-16-19 (limit clamped, malformed paging 400) are each covered by tests that ran green.

## Notes for the orchestrator

- Not deployable: the config gate still refuses until plan 16-14, and sprinkl.es stays frozen until plan 16-15's deploy. `app/src` is untouched, so main's dist is as safe to deploy as before. No remote command was run and no token was read.
- `seed-ledger.json` and `seed.generated.js` are staged into the Worker by `stagedWorkerFiles` (they are not test files); the dry-run bundle test in the full suite passed with both present. The ledger is not imported by the Worker, so it adds no code.
- Plan 16-18 owes the test that `tests/fake-central.js`'s seed equals `worker/seed.generated.js`; the order (recipes, versions, batches in seedRecipeGroups order), the bodies (`JSON.stringify(record)`) and the seq (position from 1) are the same by construction.
- Assumption A15 stands as the plan narrows it: `seed.js`'s header says the phase that ships SEED_REV 2 takes the lookup into the batch.

## Self-Check: PASSED

- Files exist: all nine created and two modified files under app/, checked with `[ -f ]`.
- Commits `c5ea4e18`, `3ba03b6d`, `cfe53d14` are on this branch.
- Acceptance: `SEED_REV = 1` in seed.generated.js (1), `/api/copy` in api.js (1), the named conflict clause in seed.js (2), the bare clause (0), `json_each` (2), delete/drop/truncate counts 0 in api.js, seed.js and the migration, `API_CONTRACT` in contract.workers.test.js, a planted-breach test for each scan.
