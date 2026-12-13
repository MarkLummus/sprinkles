---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 07
subsystem: api
tags: [jose, cloudflare-access, workerd, d1, data-version, vitest]
status: complete

requires:
  - phase: 16-05
    provides: deploy staging of the whole Worker folder, the real dry-run bundle test, stagedWorkerFiles
  - phase: 16-06
    provides: the worker Vitest project, migration 0001, DATA_VERSION = 1, DB and ACCESS vars in wrangler.jsonc
provides:
  - "worker/auth.js: verifyAccess, the Worker's own check of the Access sign-in (header only, jose, RS256)"
  - "worker/api.js: handleApi, the request pipeline, and GET /api/state"
  - "the /api branch in worker/index.js, ahead of the asset service"
affects: [16-08, 16-09, 16-10, 16-13, 16-15, 16-18]

actuals:
  tokens: 9535
  tasks: 3
  commits: 3
plan_head_before: 5fbe0c62f2b8adfc75fc0b32fb142e5cbf7e4ef5
plan_head_after: f80331d3072139ecc6c0ba6d8d25714f4af712c0

tech-stack:
  added: []
  patterns:
    - "The API pipeline order is the design: sign-in 403, data version 400/426, method 405, central version 503, route 404; one json helper; one catch for 500"
    - "Worker tests sign tokens with a local RS256 key pair and a createLocalJWKSet, so the production jwtVerify path runs unchanged"
    - "Each Worker test that writes uses an email of its own, because D1 rows persist between the tests of one file"

key-files:
  created:
    - app/worker/auth.js
    - app/worker/api.js
    - app/worker/auth.test.js
    - app/worker/api.workers.test.js
  modified:
    - app/worker/index.js
    - app/worker/index.test.js
    - app/worker/index.workers.test.js
    - app/scripts/deploy-bundle.test.mjs
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs

key-decisions:
  - "A key set answer that is not 200 (jose's plain JOSEError, code ERR_JOSE_GENERIC) reads keys, not signature, beside JWKSTimeout and a non-jose error"
  - "index.js builds the key set, issuer and audience once per isolate, lazily, and an empty or non-host team domain gives an empty issuer so verifyAccess answers config before any fetch"
  - "A 403 body is { error: 'signin', reason } with the reason word only; the 405 answer carries Allow GET as its one extra header"

requirements-completed: [SIGN-02, STORE-04, SIGN-03]

coverage:
  - id: D1
    description: "Every /api path is answered by the API branch before the asset service, and an unsigned page request gets a 403 JSON refusal, never the app page"
    requirement: SIGN-02
    verification:
      - kind: unit
        ref: "app/worker/index.test.js#api is never the app page"
        status: pass
      - kind: integration
        ref: "app/worker/api.workers.test.js#the Worker routes /api to the API branch"
        status: pass
    human_judgment: false
  - id: D2
    description: "verifyAccess verifies the header token with jose (RS256, issuer, audience, exp and iat required, non-empty lowercased email) and refuses every other case with one of nine reason words, never reading the cookie"
    requirement: SIGN-02
    verification:
      - kind: unit
        ref: "app/worker/auth.test.js (28 named tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The pipeline order: 403 before 400 before 426 before 405 before 503 before 404, every answer JSON no-store with no cookie and no CORS header, D1 errors answered 500 failed"
    requirement: STORE-04
    verification:
      - kind: integration
        ref: "app/worker/api.workers.test.js#the sign-in comes first, #the data version, #what the API refuses"
        status: pass
    human_judgment: false
  - id: D4
    description: "GET /api/state answers dataVersion, seq and total for the signed-in maker, creating the maker row on first sight with a SELECT first and an INSERT only when none exists; the owner comes from the verified token"
    requirement: SIGN-03
    verification:
      - kind: integration
        ref: "app/worker/api.workers.test.js#GET /api/state for a signed-in maker"
        status: pass
    human_judgment: false
  - id: D5
    description: "The staged Worker resolves jose in a real dry-run bundle, the Phase 15 walk's scratch site bundles the many-file Worker, and no non-test Worker file calls console"
    requirement: SIGN-02
    verification:
      - kind: integration
        ref: "app/scripts/deploy-bundle.test.mjs#bundles the working tree Worker with the node_modules link"
        status: pass
      - kind: e2e
        ref: "15-offline-walk.mjs against a scratch build: WALK PASS 96 checks"
        status: pass
      - kind: unit
        ref: "app/worker/index.test.js#the Worker logs nothing"
        status: pass
    human_judgment: false
  - id: D6
    description: "Access really sends Cf-Access-Jwt-Assertion to this Worker on sprinkl.es, and the AUD tag in wrangler.jsonc is the real one (assumption A3)"
    verification: []
    human_judgment: true
    rationale: "Cannot be shown before a deploy; plan 16-15's scripted inside check (check-api-inside) reads the 403 reason word against the live Worker"

duration: 16min
completed: 2026-12-13
---

# Phase 16 Plan 07: The sign-in check, the data version gate and GET /api/state Summary

**The Worker now verifies the Cloudflare Access token itself with jose on every /api request, refuses a device at another data version before anything else, and answers GET /api/state from D1 for the signed-in maker, creating the maker's row only when none exists.**

## Performance

- **Duration:** about 16 min
- **Completed:** 2026-12-13T23:16Z
- **Tasks:** 3 (Task 1 tracer, Task 2 auto TDD, Task 3 auto)
- **Files:** 4 created, 5 modified, plus this summary

## Accomplishments

- `app/worker/auth.js`: `verifyAccess(request, { keys, issuer, audience })` returns `{ email }` or `{ refused }`. It reads only the Cf-Access-Jwt-Assertion header (the file never mentions the cookie), runs `jwtVerify` with RS256, the issuer, the audience and exp and iat required, trims and lowercases the email, and refuses an empty issuer or audience as `config` before any key is fetched.
- Reason words: missing, config, keys, signature, issuer, audience, expired, claims, email. A key set that cannot be had (JWKSTimeout, a failed fetch that is not one of jose's errors, or an answer that was not 200) reads `keys`, so a first deploy does not send Mark to the wrong fix.
- `app/worker/api.js`: `handleApi(request, env, { keys, issuer, audience, dataVersion })` runs 403, then 400 or 426 on the data version header, then 405 with Allow GET, then 503 when central_meta disagrees, then the route; an error thrown anywhere is 500 `{ error: 'failed' }`. Every answer goes through one `json` helper: application/json, no-store, no cookie, no CORS header.
- `GET /api/state` finds the maker with a SELECT, sends an INSERT (random `crypto.randomUUID()` maker_id, `ON CONFLICT (email) DO NOTHING`) only when no row exists, selects again, counts the maker's records and answers `{ dataVersion, seq, total }`. A repeat sends no INSERT (a recording D1 wrapper proves it).
- `app/worker/index.js` sends `/api` and every `/api/` path to `handleApi` before `env.ASSETS`, with the key set built once per isolate from `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` and `DATA_VERSION`.
- Counts: full suite 177 files, 6004 tests, all passing (base 175 files, 5935 tests); `--project worker` 3 files, 45 tests.

## Task Commits

1. **Task 1 (tracer): signed-in GET /api/state from D1 in workerd** - `40b330b6` (feat). This commit also holds the whole workerd refusal suite that Task 3 names (403, 400, 426, 405, 503, 404, 500, repeats, headers), because it was one file written in one pass.
2. **Task 2: the sign-in check's refusals** - `3f144cc9` (test)
3. **Task 3: guards around the API branch** - `f80331d3` (test): jose in the real bundle, the Phase 15 walk's folder-Worker scratch site, the no-console gate.

**Plan metadata:** the commit that carries this file (docs).

## TDD Gate Compliance (Task 2)

The plan's type is `execute`; only Task 2 carries `tdd="true"`. Its RED could not be a failing test: Task 1 (the tracer) already created `auth.js`, so the 28 tests written in Task 2 were green on first run. I did not fake a RED. Instead I mutation-checked that the tests have teeth, restoring `auth.js` after each (`git diff` of `auth.js` is empty):

- audience dropped from `jwtVerify`: 2 tests fail (wrong audience, refusal carries only the reason)
- `requiredClaims` emptied: 2 fail (no exp, no iat)
- `.toLowerCase()` removed: 1 fails (email lowercased)
- the non-jose-error to `keys` mapping removed: 1 fails (TypeError reads keys)
- a `console.log` added to `auth.js`: the Task 3 gate fails

There is a `test(16-07)` commit (`3f144cc9`) and the `feat(16-07)` commit (`40b330b6`) that precedes it; no `feat` follows the `test`, so the plan-level gate check reports it as GREEN-before-RED. That is the plan's own ordering (the tracer first), not a skipped gate.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] app/worker/index.workers.test.js expected 404 for GET /api/x**
- **Found during:** Task 1
- **Issue:** plan 16-06's tracer test pinned `/api/x` with Accept text/html to 404. With the API branch in, the answer is 403 JSON, so the worker project failed. The file is not in this plan's `files_modified`.
- **Fix:** the one test now expects 403 and still checks the answer is not text/html. The `GET /` test (which accepts the asset binding's answer with or without a build) is untouched.
- **Files modified:** app/worker/index.workers.test.js
- **Commit:** 40b330b6

**2. [Rule 2 - Missing critical] A non-200 answer from the key set read signature**
- **Found during:** Task 1 (reading jose 6.2.18's `jwks/remote.js`)
- **Issue:** the plan maps JWKSTimeout and non-jose errors to `keys`, but jose throws a plain `JOSEError` (code `ERR_JOSE_GENERIC`) when the key set URL answers anything but 200. That is a failed key fetch too, and read as `signature` it would send Mark to the wrong fix, which is exactly what the Fable round 2 LOW was about.
- **Fix:** `ERR_JOSE_GENERIC` also maps to `keys`; one named test. Every specific jose code still maps as the plan says.
- **Files modified:** app/worker/auth.js, app/worker/auth.test.js
- **Commit:** 40b330b6, 3f144cc9

**3. [Rule 3 - Blocking] index.test.js's fake env needed the Access vars**
- **Found during:** Task 1
- **Issue:** without `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` the node test's env gives an empty issuer, so an unsigned `/api/x` would read `config`, not `missing`.
- **Fix:** the fake env carries a made-up team domain and a 64-character AUD, so the test asserts `{ error: 'signin', reason: 'missing' }` and that ASSETS was never called.
- **Files modified:** app/worker/index.test.js
- **Commit:** 40b330b6

**Total deviations:** 3 auto-fixed (1 Rule 2, 2 Rule 3). **Impact:** none on scope.

## Both Worker states

The Worker project passed **without** a build (`app/dist` absent, 45 tests) and **with** one (`npm --prefix app run build` in this worktree, then the same project, 45 tests); the full suite also passed with the build present (177 files, 6004 tests). The dist I built was moved out of the worktree afterwards. No Worker test I wrote or changed depends on `app/dist`.

## Task 3 verify, as run

- Full suite: 177 files, 6004 tests, passed, with the real dry-run bundle of the staged tree included (it now holds `jwtVerify`).
- Build to a scratch `--outDir`, then `15-offline-walk.mjs` against it with `app/node_modules/.bin/wrangler`: **WALK PASS 96 checks**, 0 FAIL lines. `/api/x` reads PASS "not answered" in both WebKit and Chrome (it is now a 403 JSON, not the app shell). The scratch site copies every staged Worker file (listed by `stagedWorkerFiles` over `git ls-files --cached --others --exclude-standard -- app/worker`) and symlinks `node_modules`, so wrangler dev resolves jose there.

## Issues Encountered

None. The walk shares `os.tmpdir()/sprinkles-15` with any other walk running at the same time; none ran alongside mine.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-16-13 (spoofing: header only, RS256, issuer and audience, 28 named refusal tests), T-16-14 (maker from the verified email, bound into each statement), T-16-15 (no console call, no-store, no CORS) and T-16-16 (no write route; 426 before 405) are each covered by tests that ran green. T-16-37 is as accepted: the reason word is one of nine fixed words.

## Notes for the orchestrator

- Not deployable: the config gate (plan 16-05) still refuses the placeholder D1 id and AUD until plan 16-14; sprinkl.es stays frozen until plan 16-15. The dist build is unchanged by this plan (no `src` import of the Worker), so main's dist is as safe to deploy as before. No remote command was run and no token was read.
- Plan 16-15's `check-api-inside` now has the reason words to read: `audience` for a wrong AUD tag, `keys` for an unreachable key set, `missing` when Access did not send the header (assumption A3).
- Later Worker plans add routes inside `pipeline` after the 503 check (`pathname === '/api/copy'` and so on) and reuse the `json` helper; their tests should give each test its own maker email.

## Self-Check: PASSED

- Files exist: app/worker/auth.js, app/worker/api.js, app/worker/auth.test.js, app/worker/api.workers.test.js (and the five modified files).
- Commits `40b330b6`, `3f144cc9`, `f80331d3` are on this branch (`git merge-base --is-ancestor` each).
- Acceptance: `grep -c "startsWith('/api" app/worker/index.js` is 1; `'/cdn-cgi/x'` appears in index.test.js; `grep -ci 'CF_Authorization\|cookie' app/worker/auth.js` is 0; `console.` count is 0 in index.js, api.js and auth.js; `jwtVerify` appears in deploy-bundle.test.mjs; auth.test.js has 28 named tests (at least sixteen).
