---
phase: 17-changes-travel-between-the-devices
plan: 05
subsystem: central-store-worker
tags: [worker, d1, sync, merge, clash, op-log, kept-copies, cloudflare]
status: complete
requires:
  - phase: 17-changes-travel-between-the-devices
    provides: "17-01 decideChange and sendOrder; 17-03 migration 0002, GET /api/changes, per-route methods, json.js"
provides:
  - "POST /api/changes: a send decided change by change by the one merge rule, written in one D1 batch"
  - "app/worker/canonical.js and app/worker/merge.js, byte-for-byte copies held equal by merge-copies.test.js"
  - "op log (applied_ops) that makes a repeat answer the stored result and write nothing; kept_copies written on their own seq; clears"
  - "retry by state (three tries, then 503 busy) and cross-record read-backs that roll back a racing batch"
  - "17-cpu-harness.mjs, a local CPU reading of a pull page and a send"
affects: [17-06, 17-07, 17-08, 17-16]
actuals:
  tokens: 35345
  tasks: 3
  commits: 5
plan_head_before: 6ff6d4dfdac529bbe58ecdf91fee5502d0cd3d21
plan_head_after: ab18c2c52f8f2e38b9c13a182d3fda04c29a397f
tech-stack:
  added: []
  patterns:
    - "A send is one read batch (every list bound once and read through json_each) and one write batch"
    - "The op row is inserted with VALUES ((SELECT rev ...)) into a NOT NULL column, so a write that did not land rolls the whole batch back"
    - "Cross-record facts (no batch or child on an edited version, the version at the rev decided on, a free Sheet code) are folded into that read-back"
    - "A failed write is retried by re-reading state and comparing it with the first read, never by the error's text"
key-files:
  created:
    - app/worker/canonical.js
    - app/worker/merge.js
    - app/worker/changes-post.workers.test.js
    - app/src/domain/merge-copies.test.js
    - .planning/phases/17-changes-travel-between-the-devices/17-cpu-harness.mjs
  modified:
    - app/worker/changes.js
    - app/worker/api.js
    - app/worker/changes.workers.test.js
    - app/src/domain/merge.js
key-decisions:
  - "A route entry in api.js may carry post: { ask, answer }; the post reader runs before the preamble batch so a refused send costs no D1 call"
  - "A clear is answered true from meta.changes of its kept_copies update, not from reading the row's seq back"
  - "Kept ids are k-<opKey>-<n>, numbered in the order the change's copies are made, so a retried batch writes the same ids"
  - "madeFrom.body is accepted as JSON text or as an object; body and base must be JSON text"
requirements-completed: [STORE-01, SYNC-03, SYNC-04, CLASH-01, CLASH-02, CLASH-03, SYNC-08]
coverage:
  - id: D1
    description: "POST /api/changes decides every sent change by decideChange (applied, same, merged, clash, late, refused) and writes records, op rows and kept copies in one batch"
    requirement: "CLASH-01"
    verification:
      - kind: integration
        ref: "app/worker/changes-post.workers.test.js (a plain save, a batch merged by part, a locked version, the order and the checks of a send)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A repeat of an opKey answers the stored result and writes nothing, including late, same and D-11 results; an opKey logged for another record is refused opkey"
    requirement: "SYNC-03"
    verification:
      - kind: integration
        ref: "app/worker/changes-post.workers.test.js#a plain save, an equal body and a repeat; #refuses (DS10)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Clashes and late edits keep a copy on its own seq that GET /api/changes returns; a clear sets cleared_at and a new seq and deletes nothing"
    requirement: "CLASH-02"
    verification:
      - kind: integration
        ref: "app/worker/changes-post.workers.test.js#clears; #a batch merged by part"
        status: pass
    human_judgment: false
  - id: D4
    description: "A late edit to a locked version is kept, never lost: edit, batch and child race in both orders, and a D-11 restore never changes a version that something else locked"
    requirement: "CLASH-03"
    verification:
      - kind: integration
        ref: "app/worker/changes-post.workers.test.js#a version edit and what locks the version, at once; #a D-11 restore and what races it"
        status: pass
    human_judgment: false
  - id: D5
    description: "The request is refused before any D1 call (415, 413, 400, 405 with Allow GET, POST); a send at 50 changes and 100 clears is answered in full"
    requirement: "SYNC-08"
    verification:
      - kind: integration
        ref: "app/worker/changes-post.workers.test.js#the request is refused before any D1 call; #what a send touches"
        status: pass
    human_judgment: false
  - id: D6
    description: "The Worker's copies of the merge rule are byte-identical to the domain's"
    requirement: "CLASH-01"
    verification:
      - kind: unit
        ref: "app/src/domain/merge-copies.test.js"
        status: pass
    human_judgment: false
  - id: D7
    description: "A local CPU reading of a warm pull page of 25 and a warm send of 10 edits, as a reading and not a gate (D-14)"
    verification:
      - kind: other
        ref: "node .planning/phases/17-changes-travel-between-the-devices/17-cpu-harness.mjs"
        status: pass
    human_judgment: true
    rationale: "The readings are local isolate CPU; whether Cloudflare's 10 ms limit holds for a send is Mark's decision with the debug session's factor (see CPU readings)"
duration: 20min
completed: 2026-12-16
---

# Phase 17 Plan 05: POST /api/changes Summary

**POST /api/changes decides each sent change by the one merge rule (decideChange, copied byte for byte into the Worker), writes it in one D1 batch with an op log that makes a repeat harmless and kept copies that lose no body, and rolls back and decides again when another request got in between, including a D-11 restore over a version that was locked meanwhile.**

## Performance

- **Duration:** about 20 min
- **Completed:** 2026-12-16
- **Tasks:** 3
- **Files:** 5 created, 4 modified (one of them, `app/src/domain/merge.js`, outside the plan's list; see Deviations)
- **Tests:** 201 files, 6695 tests, all passing (baseline 199 files, 6623 tests; this plan adds 2 files and 72 tests)

## CPU readings (17-cpu-harness.mjs, local isolate CPU, V8 inspector at 25 microseconds)

The harness bundles the Worker with the deploy's dry run, runs it in Miniflare with a local D1 holding both migrations and the Access certificate address answered locally, and reads isolate CPU request by request. Each figure is the median of 5 requests on a warm isolate (the maker seeded, the routes used once). Three separate harness runs:

| Request | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| `CPU changes-get` (GET /api/changes?after=0&limit=25, 25 items) | 2.01 ms | 2.30 ms | 2.44 ms |
| `CPU changes-post` (POST of 10 version edits, all applied) | 4.18 ms | 5.75 ms | 5.33 ms |

Single readings of the POST range from 2.1 to 6.2 ms. The closed debug session (`.planning/debug/resolved/worker-cpu-over-10ms.md`) found Cloudflare about 2.1 to 2.3 times this kind of local reading; by that factor a warm pull page is about 4 to 6 ms and a warm send of 10 changes about 9 to 13 ms on Cloudflare. A send of 10 may therefore sit on or over the free plan's 10 ms. The plan makes the 10 ms limit not a gate (D-14); this is the reading for the decision, and the cold first request after a pause costs more again (the debug session's finding).

## Accomplishments

- `app/worker/canonical.js` and `app/worker/merge.js` are copies of the domain files; `merge-copies.test.js` fails on any difference.
- `/api/changes` answers GET and POST (405 `Allow: GET, POST` for anything else). The POST's type (415), size (413) and JSON shape (400) are judged before the preamble batch, so a refused send makes no D1 call.
- `applyChanges`: one read batch (records, batches naming the versions, children, Sheet code holders, recipes that hold a versions, late copies, op rows; every list bound once through `json_each`), `decideChange` per change in `sendOrder` against a view that earlier changes of the send move forward, then one write batch.
- The write batch gives each written row its seq from the `makers` counter (`seq = seq + 1`, the row takes that seq), updates a record only where its rev is still the one decided on, and inserts the op row with `VALUES ((SELECT rev ...))` into a NOT NULL column, so a write that did not land makes the batch fail and roll back whole.
- Op rows are logged for applied, merged, clash, late and same (a same takes no seq step); a refusal is not logged. A repeat answers the stored rev, seq, body and every kept id; a repeat is honoured only for the op row's own tbl and id.
- Kept copies are written for clashes, late edits, D-11 (restore keeps the version's previous body) and D-17 (keeps the madeFrom body once), on their own seq, ids `k-<opKey>-<n>`.
- Clears set `cleared_at` and a new seq on an uncleared kept row of the maker; the seq step runs only when such a row exists, so an unknown, foreign or already cleared id moves nothing and answers `cleared: false`.
- A new recipe whose every version in the send was refused, with no version stored, is refused `noversion`.

## Task Commits

1. **Task 1 (tracer): one new record sent end to end, the merge rule copied into the Worker** - `a511b1a6`
2. **Task 2: every outcome, the op log, kept copies, D-11 and D-17 restores, clears and the refusals** - `a3cb5a29`
3. **Task 3: races, retry by state, the A8 note** - `759e0a3d`; the CPU harness - `c3f3fba2`; the central-scan fix to `sendOrder` - `ab18c2c5`

The tracer gate ran on the proven slice (its test and `cmp` of both copies passed) before Task 2.

## The Astra review note A8 (executor note after round 5)

Built as the note says. A D-11 restore's op-row read-back now holds, besides the version at the rev decided on plus one and at the restore's new seq (the restore's seq step is the one just before the batch's, so the version stands at the batch's seq minus one), the fact the restore rested on: no batch other than the change's own batch names the version (`json_extract(body, '$.versionId')`, own id excluded) and no version names it as parent (`json_extract(body, '$.parentVersionId')`), each binding `maker_id`. A version edit's read-back carries the same two clauses; a new batch's read-back holds its version at the rev decided on; a new version's holds a free Sheet code. When any is false the write batch rolls back and the change is decided again from what is then stored (D-17 or late, as for any race).

Tests, in `changes-post.workers.test.js`, describe "a D-11 restore and what races it (K23, A8)":

- `Promise.all` of a restore and a second new batch of the same version made from the stored body, both orders: both batches stored, both version bodies still visible as the version or a kept copy.
- `Promise.all` of a restore and a new child of the version, both orders: child and batch stored, both bodies visible.
- A DB wrapper that stores a batch for the version between the restore's read batch and its write batch: the restore rolls back (two write batches ran), the version keeps its stored body at rev 2, the madeFrom body is kept `late-batch`.
- The same wrapper storing a child, and one rewriting the version (K23): the same.
- Beside them, `Promise.all` of a restore and an edit of the version in both orders, and the K22 lines (edit and batch, edit and child, two new versions with one Sheet code, same opKey twice, a pull page during a send). I checked the guards bite: with `entry.guards = {}` ten of these tests fail.

## Decisions Made

- `post: { ask, answer }` on the route entry, `ask` before the preamble and `answer` after, with a Response from `ask` returned as is.
- Duplicate opKey inside one send: the later change is refused `opkey`. A `baseRev` that is not a whole number, and an unparseable `base`, are refused `shape`. `clears` is required (an array of at most 100 strings), like `changes`.
- `madeFrom.body` is accepted as JSON text or as an object; the plan names text for `body` and `base` only.
- The clear's answer comes from `meta.changes` of the update, because that is direct; the plan's wording (the row's seq read back) gives the same answer. Two clears of one id in one send answer true then false.

## Deviations from Plan

**1. [Rule 3 - Blocking] `sendOrder` called a Set removal method, which central-scan reads as the banned word on the Worker's copy**
- **Found during:** Task 3, the full suite (`central-scan.test.js` runs in the app project, which the plan's `--project worker` verify does not include)
- **Issue:** `pending.delete(change.id)` in `app/src/domain/merge.js` (plan 17-01) made `merge.js: DELETE` fail the STORE-03 scan once the file was copied into `app/worker/`.
- **Fix:** a second set `placed` replaces the removal; behaviour is the same (`merge.test.js`'s sendOrder cases pass). Both copies changed together.
- **Files modified:** `app/src/domain/merge.js`, `app/worker/merge.js` (the first is outside `files_modified`)
- **Commit:** `ab18c2c5`

**2. [Rule 1 - Test consequence of the plan's change] A second case in `changes.workers.test.js` moved with the route's methods**
- The plan names the PUT case's Allow line. The refusal-order case "a wrong method is 405 with no D1 call" used POST on `/api/changes`, which is now the route's own method (415 without a JSON type). It now uses PUT. `changes.workers.test.js`, `a511b1a6`.

**3. [Process] Tests after code for Tasks 2 and 3**
- The route, the read batch and the write batch were written first and the behaviour tests after, as in plan 17-01. All pass; no red run was made against an unfixed version. For the guards I made the check the other way: with the guards removed ten of the race and hook tests fail.

**4. [Plan wording] "toolarge" is tested past the request cap**
- A body over 2,000,000 bytes cannot arrive through a request capped at 1,048,576 bytes, so that test calls `applyChanges` directly. The 413 for the request itself is tested through the route.

**5. [Plan wording] Clears: the answer reads `meta.changes`, not the seq**
- See Decisions Made.

**6. [Verify wording] The plan's `--project worker` runs do not include `central-scan.test.js` or `merge-copies.test.js`, which are in the app project.** I ran `npm --prefix app test` (the whole suite) as the final check.

**Total deviations:** 1 blocking fix, 1 test consequence, 4 process or wording notes. **Impact:** none on the plan's truths.

## Issues Encountered

- Miniflare 5 failed to start the Worker (an uncaught "internal error" at startup) whenever the script path was not under the process's working directory, or sat behind a symlinked temporary folder (macOS `/var` to `/private/var`). Module names get `..` in them. The harness passes `modulesRoot` as the bundle's own folder.
- The first POST CPU readings vary by about 3 ms between single requests (GC), which is why the harness reports a median of five.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register (T-17-12 to T-17-17, T-17-48 to T-17-50 are the new POST route's own). Assumption A14 stands: no Origin check; the Cloudflare login and the JSON Content-Type rule stand in for it.

## Deploy note

Main is safe to deploy once this wave lands. The route answers only a device that sends, and no build sends before plan 17-11. The Worker's tests (`npx vitest run --project worker`) now run 196 tests; `deploy-bundle.test.mjs` bundles the staged Worker with the two new files.

## Next Phase Readiness

Plan 17-06 can adopt the answer shape (`body` whenever the store's body differs from the sent one, `keptIds`, `reason`). Plan 17-07's fake can be held to these outcomes through the sequence cases. Open for later plans: DS13 (two batches with one madeFrom body in separate requests at once can each keep a D-17 copy; deferred in the plan).

## Self-Check: PASSED

- Created files found on disk: canonical.js, merge.js, changes-post.workers.test.js, merge-copies.test.js, 17-cpu-harness.mjs.
- Commits `a511b1a6`, `a3cb5a29`, `759e0a3d`, `c3f3fba2`, `ab18c2c5` are in HEAD's history.
- `cmp` of both copies exits 0; full suite 201 files, 6695 tests passing; the harness prints `CPU changes-get`, `CPU changes-post` and `CPU DONE`.
