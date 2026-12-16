---
phase: 17-changes-travel-between-the-devices
plan: 07
subsystem: sync-test-ladder
tags: [client, fake-central, contract, chaos, sync, k38, k39, k40]
status: complete
requires:
  - phase: 17-changes-travel-between-the-devices
    provides: "17-01 decideChange and sendOrder; 17-03 GET /api/changes; 17-05 POST /api/changes; 17-06 applySent and applyPulled call shapes"
provides:
  - "client.js getChanges and postChanges through the one send, a 10 s client of their own, envelope checks on both answers"
  - "tests/fake-central.js answers GET and POST /api/changes by decideChange and sendOrder, one seq across records and kept copies"
  - "tests/api-contract.js: eight /api/changes cases and API_SEQUENCES (five sequence cases), run on the Worker and the fake"
  - "tests/chaos.js chaos(transport, plan): lost answer, offline, signed out, 1102 page, 426, updating, slow, delivered twice, held"
affects: [17-08, 17-16]
requirements-completed: [SYNC-03, SYNC-04, STORE-01, SIGN-04]
actuals:
  tokens: 23500
  tasks: 3
  commits: 3
plan_head_before: 0bc38925c7f628455953e9abf35c39b604ddf69b
plan_head_after: 0aa02ad0251383c9d506c0f9222fc962681ddc80
commits: 3
key-files:
  created:
    - app/tests/chaos.js
    - app/tests/chaos.test.js
  modified:
    - app/src/central/client.js
    - app/src/central/client.test.js
    - app/tests/fake-central.js
    - app/tests/fake-central.test.js
    - app/tests/api-contract.js
    - app/worker/contract.workers.test.js
key-decisions:
  - "getChanges and postChanges throw their caller-bug TypeError synchronously, as getCopyPage does, then return the answer's promise"
  - "The API_SEQUENCES export holds the sequence cases; API_CONTRACT keeps single-request cases only, so every existing runner still iterates it unchanged"
  - "The fake follows the built Worker, not the plan text, on every point 17-05 settled (listed below)"
duration: 25min
completed: 2026-12-16
---

# Phase 17 Plan 07: The client's sync calls, a fake held to the Worker, and the failures on demand Summary

**`getChanges` and `postChanges` go through the one network module with envelope checks, a fake central store decides every send with `decideChange` and `sendOrder` under one written contract that the Worker also meets (eight single cases and five sequence cases), and `chaos()` makes the failures of a sync run on demand.**

## Performance

- **Tasks:** 3 (the first a tracer)
- **Files:** 2 created, 6 modified; all in the plan's `files_modified`
- **Tests:** 203 files, 6842 tests, all passing (baseline 202 files, 6763 tests; this plan adds 1 file and 79 tests). The worker project alone runs 210 tests.

## Accomplishments

- `client.js`: the one private `send(path, init)` now takes the method, extra headers and body. There is still one transport call and every `send` call passes a literal `/api/` path (`tests/hosting-repo.test.js` passes unchanged). `getChanges({ after, limit, only })` and `postChanges({ changes, clears })` throw a `TypeError` for caller bugs and check the envelope of the answer before they answer ok. The exported pair use a second lazily made client with a 10,000 ms timeout; `getState` and `getCopyPage` keep 20,000 ms.
- A 503 is `updating` only when its JSON body says `error: updating`. A Cloudflare 1102 page, the Worker's `busy`, or an empty 503 is `failed`. This also applies to `getState` and `getCopyPage` (the same `read`).
- The GET envelope check: whole-number `dataVersion` and `cursor`, boolean `next`, items that are each a record (`tbl`, `id`, `body` text, whole `rev`, `seq`) or a kept copy (`keptId`, `tbl`, `id`, `why`, `body` text, whole `seq`, `clearedAt` null or text). The POST check: whole-number `dataVersion`; one result per sent change in the order sent, each with the sent opKey, an outcome among the six, `rev` and `seq` for a settled outcome and a `reason` for a refusal, `body` text and `keptIds` text list when present; one `clears` entry per sent clear, in order, with a boolean `cleared`.
- `fake-central.js`: GET and POST `/api/changes` over one seq counter across records and kept copies. A record written again moves to its new seq, and `/api/state` and `/api/copy` read it there (X27). `only=kept` answers kept copies alone. The decision is `decideChange` in `sendOrder`, with the links built from the fake's own rows as `worker/changes.js` builds them; the op log, kept ids, clears and the X8 `noversion` rule follow the Worker.
- `api-contract.js`: `changesFirstPage`, `changesLaterPage`, `changesBadPaging`, `changesWrongMethod` (PUT, Allow `GET, POST`), `changesEmptySend`, `changesOneCreate`, `changesWrongType`, `changesNotJson`, and `API_SEQUENCES` with `changesClash`, `changesLateBatch`, `changesLateChild`, `changesRestore`, `changesMerged`. The file stays import-free. `contract.workers.test.js`, `client.test.js` and `fake-central.test.js` run every single case with its body and contentType (a string body as it is), and the Worker and fake files run every sequence case (one fresh maker, one fresh fake). `client.test.js` leaves the sequence cases out.
- `chaos.js` and `chaos.test.js`: the nine switches of the plan, a `requests` log, `redeliveries`, and `flush()`.

## Task Commits

1. **Task 1 and the code of Task 2: client calls, the fake's routes, the contract cases** - `be97a659`
2. **Task 2 tests: the fake held to the cases, the sequences and a record written again** - `db118b8b`
3. **Task 3: chaos** - `0aa02ad0`

The tracer's `<verify>` ran green (client, fake and hosting-repo tests, then the worker project) before expansion.

## Built behaviour each open point follows

Where the plan was silent, the fake and the written contract match the Worker as built (17-05 SUMMARY and `app/worker/changes.js`), and the client matches the 17-06 shapes:

- **A duplicate opKey inside one send:** the later change is refused `opkey` (fake test "refuses an opKey logged for another record, and a duplicate opKey in one send").
- **A bad `baseRev` (not a whole number, below 0) or an unparseable `base` text:** refused `shape`. A missing or over-long opKey is refused `opkey`.
- **`clears` required:** a send without a `clears` array is 400 `body`; at most 100 strings; at most 50 changes.
- **`madeFrom.body`:** accepted as JSON text or as an object. The contract's sequence cases send it as text, as the device does.
- **Kept ids:** `k-<opKey>-<n>`, numbered in the order the change's copies are made (a D-11 restore's kept body is the second copy if the change also keeps one). A repeat answers the stored ids.
- **The D-11 restore:** the fake writes the restored version on a seq before the batch's own, keeps the replaced body as `late-batch`, and the sequence `changesRestore` checks the version back at rev 3 with the `second` body kept. It does not model the Worker's read-back guards (A8), which are a race rule in D1; the fake is single-threaded and applies each send whole.
- **Clears:** answered `true` only when an uncleared kept row of the maker was cleared; two clears of one id in one send answer true then false; an unknown id answers false and moves no seq (matches 17-05's `meta.changes` rule).
- **A repeat of an opKey logged for another record:** refused `opkey`; for the same record, the stored outcome, rev, seq, body and kept ids.
- **`applySent` call shape (17-06):** the client hands back the answer's `data` as the Worker wrote it (`results`, `clears`), so the 17-08 engine can pass `data.results` with the posted changes to `applySent(sent, answer, { openPens })`, pairing by opKey. `postChanges` needs the sent changes to carry `opKey` (it compares them with the answer).

## Decisions Made

- The caller-bug `TypeError` is thrown synchronously (not as a rejected promise), matching `getCopyPage`.
- `API_SEQUENCES` is a separate export rather than extra entries in `API_CONTRACT`, because every existing runner iterates `API_CONTRACT` as single requests with `request`, `status`, `bodyKeys`.
- A sequence step's expectation holds `results` (outcome, number of kept ids, optional body object compared with `toEqual` on the parsed text) and, for a pull, `items` (partial objects matched with `toMatchObject` against the item with its body parsed) and `count`.
- The check functions of the sequence runner appear in two test files (Worker and fake) because `api-contract.js` must stay import-free and the plan's file list holds no shared helper file.

## Deviations from Plan

**1. [Process] Task 1 and the source of Task 2 went in one commit**
- **Issue:** the one private `send`, the envelope checks, the fake's route table and its POST handler are single edits of the same files; the Task 1 verify needs the contract cases in all three runners.
- **Fix:** commit `be97a659` holds the client, the fake, the contract and the Worker runner; `db118b8b` the fake's own tests. Every behaviour line of Tasks 1 and 2 is a named test and all pass.

**2. [Process] Tests after code for the fake and the client**
- The fake's POST handler and the sequence cases were written first; the fake and client tests followed. I checked that the sequence tests bite by breaking the fake three ways (late-child written as late-batch; a D-11 restore not written; a duplicate clear) — two of the three each fail one test; the duplicate-clear change is equivalent in behaviour (a second find after the first clear finds nothing) and does not fail, which is correct.

**3. [Plan wording] The tracer line "a Worker 503 busy"** the plan text lists `busy` among failed 503s; the client treats any 503 whose body is not `{ error: 'updating' }` as failed, as the plan's truth says.

**Total deviations:** 3, none changing a plan truth.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register: T-17-22 (one transport call, literal `/api/` paths; `hosting-repo.test.js` unchanged and passing), T-17-23 (redirect manual, opaque is signedOut, a 200 that is not JSON is failed), T-17-24 (the fake calls `decideChange`; one contract and five sequence cases run on both), T-17-55 (the envelope checks, with tests for a string rev, a missing cursor, a missing result and mismatched clears).

## Deploy note

Main is safe to deploy once this wave lands: no app module calls `getChanges` or `postChanges` yet, and every change is under `app/tests` or `app/worker/*.test.js` except `client.js`, which only gains two functions that nothing imports.

## Verification

- `npm --prefix app test`: 203 files, 6842 tests, all passing.
- `cd app && npx vitest run --project worker`: 210 tests pass, including `contract.workers.test.js` with the eight new single cases and the five sequence cases.
- Acceptance greps: `grep -c "transport(" client.js` 1; `grep -c "'/api/changes" client.js` 1; `changesFirstPage` in api-contract.js 1; `decideChange` in fake-central.js 5; `Every request is a GET` in client.js 0; `export function chaos` in chaos.js 1.
- `git status --short` is empty after the SUMMARY commit (the `app/node_modules` link is ignored).

## Next Phase Readiness

Plan 17-08's engine can build its ladder on `createClient({ transport: chaos(fakeCentral(...), plan) })`: `loseAnswer` for a lost answer after the store applied it, `deliverTwiceAt` and `holdAt` for the out-of-order sends of K38, `signedOutAt`, `stoppedAt`, `tooOldAt` and `updatingAt` for the named failures, and `slow` for the Sending state. One fake serves any number of clients, so a third device can join after edits (X27).

## Self-Check: PASSED

- FOUND: app/src/central/client.js, app/tests/fake-central.js, app/tests/api-contract.js, app/tests/chaos.js, app/tests/chaos.test.js, app/worker/contract.workers.test.js
- FOUND commits: be97a659, db118b8b, 0aa02ad0 (ancestors of HEAD)
- Full suite: 203 files, 6842 tests passing.
