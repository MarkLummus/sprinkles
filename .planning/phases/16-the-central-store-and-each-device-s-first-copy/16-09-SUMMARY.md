---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 09
subsystem: device-first-copy
tags: [client, first-copy, fake-central, api-contract, network-gate, vitest]
status: complete

requires:
  - phase: 16-03
    provides: repository.applyFirstCopy, deviceSyncState, waitingCount, subscribeStoreChange
  - phase: 16-06
    provides: DATA_VERSION in src/domain/dataVersion.js and the wrangler.jsonc pins in tests/hosting-repo.test.js
provides:
  - src/central/client.js, the app's one network module (createClient, getState, getCopyPage)
  - src/central/firstCopy.js (runFirstCopy, wholeCopyProblems)
  - tests/api-contract.js (API_CONTRACT, SIGNIN_REASONS), the one written /api contract
  - tests/fake-central.js (fakeCentral, seedRecords), a protocol-true fake central store
  - a rewritten network gate in tests/hosting-repo.test.js
affects: [16-08, 16-10, 16-15, 16-17, 16-18]

requirements-completed: [SYNC-01, SYNC-02, STORE-04]

plan_head_before: 5fbe0c62f2b8adfc75fc0b32fb142e5cbf7e4ef5
plan_head_after: 26a777cfd8f77fe9dd254ec207872bc3d246dd0b
actuals:
  tokens: 18400
  tasks: 3
  commits: 5

tech-stack:
  added: []
  patterns:
    - "a plain module over an injected client; the transport is a parameter of createClient, never a name in any other module"
    - "a network gate that reads one allowed module and one allowed sentence, each held by a count"

key-files:
  created:
    - app/src/central/client.js
    - app/src/central/client.test.js
    - app/src/central/firstCopy.js
    - app/src/central/firstCopy.test.js
    - app/tests/api-contract.js
    - app/tests/fake-central.js
  modified:
    - app/tests/hosting-repo.test.js
    - app/src/store/seed-data-scan.test.js

key-decisions:
  - "runFirstCopy ends in ready, tooOld, signedOut, noConnection or stopped with a kind of offline, updating, failed, invalid or storage; plan 16-17 reads these words"
  - "A page's own dataVersion unlike the device's, a malformed page, and any whole-copy or shape failure all stop with kind invalid"
  - "The 404 and 405 answers carry no error word in the contract (the plans name none); the fake sends notfound and method, and the Worker is free to differ"
  - "firstCopy.js reads the device's reference tables through repository.exportAll and runs catalogConflicts with them, so a device whose scales table is empty stops the copy; main.jsx seeds them before any screen"

completed: 2026-12-13
duration: 38min
---

# Phase 16 Plan 09: The device side of the first copy Summary

**The app's one network module, a first-copy run that proves the copy whole before it replaces anything, a protocol-true fake central store held to a written /api contract, and a network gate that allows exactly the app's own /api/ requests from one file.**

## Performance

- **Duration:** about 38 min
- **Tasks:** 3 (one tracer, one TDD, one auto); commits 5 before this summary
- **Files:** 6 created, 2 modified
- **Suite:** 177 files, 6041 tests, all passing (baseline 175 files, 5935 tests). The worker project passes too (2 files, 9 tests).

## Accomplishments

- `client.js`: `createClient({ transport, timeoutMs })` with one private `send(path)` holding the file's only transport call. Every request is a GET with `X-Sprinkles-Data-Version`, redirect manual, credentials same-origin, cache no-store and an abort signal at 20 s. It names offline (a throw or the timeout), signedOut (opaque redirect), tooOld (426, with the central number), updating (503) and failed (a 200 that is not JSON, the Worker's 403, a 500, anything else). `getState` and `getCopyPage` make the app's own client on their first call, never at import (a test imports the module with the global request function stubbed and sees no call).
- `firstCopy.js`: pages through `/api/copy` and trusts no page (same total on every page, seqs above the last cursor and rising, cursor equal to the last seq, no (tbl, id) twice, a page with next true and no records stops, no more than ceil(total/limit)+1 pages, the page's dataVersion equal to the device's). Then, before anything changes, `wholeCopyProblems` and `validateStoreFile` over the device's own reference tables; only then one `applyFirstCopy`. Ready carries `offline` true only with a secure context and an active service worker inside a 10 s bounded wait (D-10).
- `wholeCopyProblems` (pure, the plan's whole list): received equals total, not empty, at least one recipe, every seeded (tbl, id) present, every recipe has a version, no duplicate id in a table, every recipeId, parentVersionId, citedBatchId and versionId resolves inside the copy, no version above `VERSION_SCHEMA_VERSION` and no batch above `BATCH_SCHEMA_VERSION`, no Sheet code shared, and `catalogConflicts` over the device's scales and problems. The envelope check (table is one of three and id equals the body's id) is in `runFirstCopy`'s parse step.
- `tests/api-contract.js` (13 cases, no import, no record) and `tests/fake-central.js` (the same pipeline order as plan 16-07: sign-in, data version header, method, central data version, route; seq by position from 1, rev 1; switches for offline, opaque redirect, stall, 500 on a page, non-JSON, a tamper hook). `client.test.js` holds the fake's answer to every contract case: status, error word, named headers, body keys, record keys.
- The network gate (`tests/hosting-repo.test.js`): `networkCalls(file, source)` reports XMLHttpRequest, sendBeacon, WebSocket and EventSource everywhere, any identifier containing "fetch" in every file but `src/central/client.js`, and in client.js one transport call inside send whose argument is `path`, and every `send(...)` first argument a literal `/api/` path (a string, or a template whose placeholders are bare names). The published policy's one sentence in PrivacyPage.jsx is removed once as the single allowance; a test fails when the page does not hold it exactly once. Twelve planted-breach tests; I mutated four of the rules (the identifier match, the once-only removal, the literal-path check, the one-call count) and each mutation failed at least one planted test (the once-only removal needed one more planted test, which I added).

## Task Commits

1. **Task 1 (tracer): an empty device takes the whole copy from the fake** - `284a72e4` (feat)
2. **Allow-list repair for the seed scan (Rule 3)** - `43ff887c` (fix)
3. **Task 3: the network gate** - `36286060` (feat), `887a488b` (chore: the policy sentence held once in the gate's source)
4. **Task 2: every way the run can end** - `26a777cf` (test)

The tracer gate: `<verify>` is automated only and `human_verify_mode` is end-of-phase, so the tracer's verify was re-run and passed before expansion (no checkpoint).

## TDD Gate Compliance (Task 2)

The plan is `type: execute` and `workflow.tdd_mode` is off, so the gate is advisory. Task 1's action text already asks for every behaviour Task 2 tests (all five ends, the paging rules, the whole-copy list, the timeout), so I built them there, and Task 2's tests passed on their first run: **unexpected green, no RED commit, no `test(...)` commit before a `feat(...)` for these behaviours.** Evidence in place of a RED: I broke the code eleven ways (dropping the whole-copy refusal, the seq order check, the cursor check, the page cap, the duplicate check, validateStoreFile, the total check, the noConnection rule, the page dataVersion check, the client timeout, the manual redirect), and each mutation failed between 1 and 14 of the new tests. Every mutation was reverted with `git checkout`.

## Deviations from Plan

**1. [Rule 3 - Blocking] src/store/seed-data-scan.test.js allow-list**
- **Found during:** the full suite after Task 1
- **Issue:** that test fails any module outside a short list that imports from app/src/data. firstCopy.js imports `data/seed-recipes.js` (seeded ids) and `data/olive-oil.js` (VERSION_SCHEMA_VERSION), both named by the plan.
- **Fix:** added `central/firstCopy.js` to ALLOWED_OUTSIDE_DATA with a comment saying why. The test's own stale-entry check still passes.
- **Files modified:** app/src/store/seed-data-scan.test.js (not in the plan's files_modified)
- **Commit:** 43ff887c

**2. Task order 1, 3, 2.** After Task 1 the old gate (`fetch(` in client.js) and the seed scan failed, so I ran Task 3 before Task 2 to keep each commit green. No content differs from the plan.

**3. [Notes]** The "ten planted-breach tests" for the network rule number twelve; the extra ones cover XMLHttpRequest, sendBeacon and EventSource, the good client passing, and the once-only removal of the allowed sentence.

**Total deviations:** 1 auto-fixed (Rule 3), 1 order change. **Impact:** none on scope.

## Notes for the plans that follow

- **Plan 16-08 (the Worker against the contract):** the contract holds 13 cases. Two bodies the plans do not name: the 404 for an unknown route and the 405 carry `error: null, bodyKeys: null` in the contract, so the Worker's body there is free (the fake sends `{ error: 'notfound' }` and `{ error: 'method' }`). Every other case names its error word and exact body keys. Content-Type is compared as exactly `application/json`; if the Worker's json helper adds a charset, report it to the orchestrator rather than editing the contract. The contract's 426 case sends the header one above the Worker's own (`ahead`) and expects `dataVersion` equal to the Worker's. The `pagingRefused` case is `limit=0`.
- **The fake's seed order** is recipes, then versions, then batches, each in seedRecipeGroups order, seq 1 to 39, rev 1, body a JSON string. Plan 16-18's test that this equals `worker/seed.generated.js` is still to come.
- **Plan 16-10 (bundle):** `client.js` and `firstCopy.js` have no import-time effect and nothing imports them yet, so a default build leaves `/api/copy` out.
- **Plan 16-17 (screens):** `runFirstCopy` returns `{ end: 'ready', offline }`, `{ end: 'tooOld' }`, `{ end: 'signedOut' }`, `{ end: 'noConnection' }`, `{ end: 'stopped', kind }`, with kind one of offline, updating, failed, invalid, storage. `onProgress({ received, total })` is called only after a page arrives. `serviceWorkerWaitMs` (default 10000) is a parameter beyond the plan's list, injected so tests stay fast.
- A device whose scales table is empty (no seed) stops the copy with kind invalid, because `catalogConflicts` counts core scales as an Import does. main.jsx seeds the reference tables before any screen, so the real flow does not meet it.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-16-20, T-16-21, T-16-22, T-16-47 and T-16-48 are each held by a named test that ran green.

## Not deployable

Config gate (plan 16-05) and no screen uses this yet. No remote command, deploy or token was touched; no real network call is made in any test.

## Self-Check

- Files present: `app/src/central/client.js`, `client.test.js`, `firstCopy.js`, `firstCopy.test.js`, `app/tests/api-contract.js`, `app/tests/fake-central.js`.
- Commits `284a72e4`, `43ff887c`, `36286060`, `887a488b`, `26a777cf` are on this branch.
- Acceptance greps: `'/api/` in client.js 2; `from 'react'` in firstCopy.js 0; `API_CONTRACT` in api-contract.js 1; `central/client.js` in hosting-repo.test.js 2; the policy sentence 1 line in hosting-repo.test.js and 1 in PrivacyPage.jsx; non-comment `fetch` in firstCopy.js 0.
- Whole suite: 177 files, 6041 tests pass (both projects).

## Self-Check: PASSED
