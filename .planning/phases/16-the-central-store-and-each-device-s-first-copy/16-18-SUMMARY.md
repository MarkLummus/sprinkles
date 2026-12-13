---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 18
subsystem: testing
tags: [wrangler-dev, workerd, d1, playwright, dev-entry, jose, fake-central]
status: complete

requires:
  - phase: 16-07
    provides: handleApi, verifyAccess, the folder Worker and the walk's staged Worker files
  - phase: 16-08
    provides: seed.generated.js (SEED_REV 1, 39 records), GET /api/copy
  - phase: 16-09
    provides: tests/fake-central.js and tests/api-contract.js
provides:
  - "app/worker-dev: a local stand-in for the Access login (never staged), with its own wrangler config"
  - "startServer(label, dist, port, { ip, vars, dev }) in 15-offline-walk.mjs, plain path unchanged"
  - "16-api-fake.mjs: routeApi, joinDevice and the dev entry's --selftest"
  - "tests/fake-central.test.js: the fake's seed equals the Worker's"
affects: [16-11, 16-12, 16-13, 16-17, 16-19]

requirements-completed: [SYNC-01, SIGN-02]

actuals:
  tokens: 10200   # chars/4 over the realized diff (40775 chars)
  tasks: 2
  commits: 2
plan_head_before: 272346aa3e247b180d7e86e63090daba72378806
plan_head_after: cb5ba4b1bb26e12a03218a0079b493c57de73887

tech-stack:
  added: []
  patterns:
    - "The dev entry runs the real Worker and the real API on a local D1; only the identity provider is replaced (a token minted with a per-isolate RS256 key and verified by the production verifyAccess)"
    - "A walk server is a fresh scratch site per call: its local D1 starts empty and is seeded by the first request"
    - "routeApi counts /api/copy requests per call, so page N means the Nth request, and split applies to any request with after 0"

key-files:
  created:
    - app/worker-dev/index.js
    - app/worker-dev/wrangler.jsonc
    - app/worker-dev/index.test.js
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-api-fake.mjs
    - app/tests/fake-central.test.js
  modified:
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs

key-decisions:
  - "The host check reads both the request address and the Host header, so a foreign Host is refused whichever of the two a runtime reports"
  - "routeApi returns the release function itself, with .release (itself) and .requests attached, so both `const release = await routeApi(...)` and `const { release } = ...` work for plan 16-19"
  - "tooOld is modelled as a central store at dataVersion + 1 (the device's header no longer matches), so a missing header still answers 400 first, as the Worker orders it"
  - "16-api-fake.mjs loads the Phase 15 walk only inside --selftest, so importing routeApi or joinDevice needs no PROBE_DIST"

coverage:
  - id: D1
    description: "The dev entry refuses every public host (403), mints a sign-in for only dev@ and other@sprinkles.test (any other identity 400), holds DEV_DATA_VERSION, and answers as a lapsed sign-in under DEV_SIGNED_OUT (302 to /cdn-cgi/access/login, a Dev sign-in page there)"
    requirement: SIGN-02
    verification:
      - kind: unit
        ref: "app/worker-dev/index.test.js (24 tests)"
        status: pass
      - kind: e2e
        ref: "16-api-fake.mjs --selftest: the dev entry from a scratch site (FAKE PASS 27 checks)"
        status: pass
    human_judgment: false
  - id: D2
    description: "startServer serves the dev config from a scratch site, migrates its local D1, moves the central version row with DEV_DATA_VERSION (426 for header 1, 200 for header 2, never 503), and the default path serves the production config unchanged"
    requirement: SYNC-01
    verification:
      - kind: e2e
        ref: "16-api-fake.mjs --selftest, ahead checks"
        status: pass
      - kind: e2e
        ref: "15-offline-walk.mjs (WALK PASS 96 checks) and --update (WALK PASS 26 checks) on the default build"
        status: pass
    human_judgment: false
  - id: D3
    description: "routeApi answers /api/state and /api/copy in Playwright as the written contract says, pages the Worker's seed (seq by position from 1, rev 1), and offers offline, offlineFromPage, signedOut, tooOld, updating, stopOnPage, split and holdPage"
    requirement: SYNC-01
    verification:
      - kind: e2e
        ref: "16-api-fake.mjs --selftest, routeApi checks (pages of 10, contract cases, split 20 then 19, holdPage 2 released)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The fake central store's seed equals the Worker's: same records, order and body strings, seq by position, rev 1; the fake answers the contract cases it serves"
    requirement: SYNC-01
    verification:
      - kind: unit
        ref: "app/tests/fake-central.test.js"
        status: pass
    human_judgment: false
  - id: D5
    description: "joinDevice (open, wait for the Ready h1, press Start, wait for the load) is written to plan 16-10's panel words but cannot run here: the build switch and the panel are not on this base"
    verification: []
    human_judgment: true
    rationale: "Plan 16-10 builds the panel in the same wave; plan 16-13's first-copy walk is the first caller and proves it"
---

# Phase 16 Plan 18: The local dev entry, the walk server's dev option, and the Playwright fake Summary

**A local-only dev entry that signs in as a test maker (or answers as a lapsed sign-in) in front of the real Worker and a local D1, startServer's `{ ip, vars, dev }` option to serve it from a scratch site, and 16-api-fake.mjs with routeApi and joinDevice, checked against the written contract and the Worker's seed.**

## Performance

- **Started:** 2026-12-13T23:31Z (approx.)
- **Completed:** 2026-12-13T23:40Z
- **Tasks:** 2 (Task 1 tracer, Task 2 auto)
- **Files:** 5 created, 1 modified
- **Suite:** 186 files, 6223 tests, all passing (base 184 files, 6192 tests). Phase 15 walks on a default build: WALK PASS 96 checks, and `--update` WALK PASS 26 checks. `--selftest`: FAKE PASS 27 checks.

## Accomplishments

- `app/worker-dev/index.js`: host check first (localhost, 127.0.0.1, 10/8, 172.16/12, 192.168/16 only, on both the request address and the Host header; strict four-octet parsing so `10.0.0.1.example.com` is refused), then `DEV_SIGNED_OUT`, then the production default export for anything that is not `/api`. For `/api` it mints an RS256 token for `X-Dev-Identity` (default `dev@sprinkles.test`, `other@sprinkles.test` allowed, anything else 400) and calls the production `handleApi` with its local key set, issuer, audience and `dataVersion` from `DEV_DATA_VERSION`. The only addresses in the file are the two `@sprinkles.test` ones.
- `app/worker-dev/wrangler.jsonc`: every path relative to its own folder (`./index.js`, `../dist`, `../worker/migrations`), no routes, a comment saying it is never deployed.
- `startServer` in the Phase 15 walk takes `{ ip, vars, dev }`. With dev it stages worker-dev beside the Worker files, applies the migrations to the scratch site's local D1, moves the central data version row when `DEV_DATA_VERSION` is set (validated as a positive whole number), then runs wrangler dev on the dev config with one `--var` per entry. The readiness probe and the stop check use the listening address (127.0.0.1 when `0.0.0.0`). The plain path is unchanged, and the comment says a restart starts an empty local D1.
- `16-api-fake.mjs`: `routeApi(context, options)`, `joinDevice(page, url)` and `--selftest`. The self-test serves the dev entry from a scratch site and reads it (39 records, no-store, public Host 403, bad identity 400, ahead 426 and 200 with the database moved, lapsed 302 and the login page), then proves routeApi in Chrome with service workers blocked: pages of 10 join to the 39 seed records, every contract case it serves, each switch, split 20 giving 20 then 19, and a held page 2 that answers only after `release()`.
- `app/tests/fake-central.test.js`: `tests/fake-central.js`'s `seedRecords()` equals `worker/seed.generated.js` record for record (tbl, id, body, order), is served in seq order with seq by position and rev 1, and answers the five contract cases the fake serves.

## Task Commits

1. **Task 1 (tracer): the dev entry, its config, startServer's dev option, the self-test** - `a849928d` (feat)
2. **Task 2: routeApi, joinDevice, the fake held to the seed** - `cb5ba4b1` (feat)

The tracer gate: `<verify>` is automated only and `human_verify_mode` is end-of-phase, so the tracer's verify (dev-entry test, self-test, both Phase 15 walks) was re-run end to end and passed before Task 2 began; no checkpoint.

## Deviations from Plan

None - plan executed exactly as written, with three notes:

- `startServer`'s readiness and stop probes took a host argument (`accepts(port, host = '127.0.0.1')`), a small edit beyond "change nothing else", needed because `ip` can be a LAN address on which 127.0.0.1 would not answer. With no options the behaviour is byte for byte the old one.
- `cpSync` of `worker/migrations` in dev mode copies a folder `workerFiles()` already stages (the deploy's rule keeps `.sql` files); it is kept because the plan names it and it costs nothing.
- The plan's `must_haves` says the fake's switches include "stopping on page N"; the option is named `stopOnPage` (500 failed, as tests/fake-central.js's `failOnPage`).

## Issues Encountered

- `joinDevice` is untestable on this base: it waits for the panel's h1 `Ready` and the button `Start` (plan 16-10), which is not here. It follows 16-10's wording (h1 Ready, button Start, `window.location.replace` of the opening address, so a `load` event follows). Plan 16-13 is its first caller.
- The walk's scratch folder is `os.tmpdir()/sprinkles-15`, shared with any sibling running a walk. I ran every walk and self-test with `TMPDIR` set to a folder of my own (`$TMPDIR/sprinkles-16/tmp-18/`), so nothing of the sibling's was touched. The labels in the plan's verify (`dist-18`, `*-18.txt`) are as written.

## Next Phase Readiness

- Plans 16-11, 16-12, 16-13, 16-17 and 16-19 have `routeApi`, `joinDevice` and the `startServer` dev option. `routeApi` returns `release` (a function that also holds `.release` and `.requests`).
- The dist build is safe: nothing under `app/src` changes and the dev entry is never staged (`grep -c worker-dev app/scripts/deploy.mjs` is 0; `stagedWorkerFiles` keeps only `app/worker/`). It is not deployed: sprinkl.es is frozen from plan 16-05's merge until plan 16-15's deploy.
- No Mark's List row was needed; nothing in this plan asks for one.

## Self-Check: PASSED

- Files exist: app/worker-dev/index.js, wrangler.jsonc, index.test.js, 16-api-fake.mjs, app/tests/fake-central.test.js (all found).
- Commits `a849928d` and `cb5ba4b1` are ancestors of HEAD.
- Acceptance greps: `worker-dev` in deploy.mjs 0; `"../dist"` in the dev config 1; `DEV_SIGNED_OUT` in the dev entry 2; addresses outside `@sprinkles.test` 0; `export async function joinDevice` 1; `export async function routeApi` 1; `holdPage` 5.
- Plan verification: dev-entry test 24 passed; `--selftest` FAKE PASS 27 checks; Phase 15 walk WALK PASS 96 checks; `--update` walk WALK PASS 26 checks; full suite 186 files, 6223 tests passing.

---
*Phase: 16-the-central-store-and-each-device-s-first-copy*
*Completed: 2026-12-13*
