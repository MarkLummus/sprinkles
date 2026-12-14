---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 20
subsystem: infra
tags: [deploy, build-switch, dist-check, hosting-tests, vitest]
status: complete

requires:
  - phase: 16-05
    provides: deploy.mjs step order (STAGE, BUILD, DIST, PACKAGES, BUNDLE, DIGEST, SECRETS, ...), runDeploy's injected deps
  - phase: 16-10
    provides: the __CENTRAL_STORE__ define from SPRINKLES_CENTRAL, main.jsx as its one reader and FirstCopyPanel.jsx's one importer
  - phase: 16-11
    provides: DeviceState.jsx's importer rule in hosting-repo.test.js
provides:
  - BUILD spawns with SPRINKLES_CENTRAL=on beside the parent env
  - DIST refuses a build whose dist/assets hold no '/api/copy' (DIST FAIL the build has no central store), before any Keychain read, outside placeholder mode
  - four hosting tests (switch reader, boolean define, '/api/copy' writer, FirstCopyPanel.jsx importer), each with a planted-breach test
affects: [16-14, 16-15, 16-19]

requirements-completed: [SYNC-01, STORE-04]

plan_head_before: e78a98b4e2565951b7819981bafba9aa841b6725
plan_head_after: 181cc536bf8a00e3942d5be09697f415002e39f6
actuals:
  tokens: 3600    # chars/4 over the realized diff (14405 chars), tests included
  tasks: 2
  commits: 3      # production commits, measured from the ledger before this SUMMARY's own commit

tech-stack:
  added: []
  patterns:
    - "a deploy check reads the marker only the real feature carries ('/api/copy'), never words a gallery also holds"
    - "one importer helper over a module file name serves each 'imported by main.jsx alone' rule"

key-files:
  created: []
  modified:
    - app/scripts/deploy.mjs
    - app/scripts/deploy.test.mjs
    - app/tests/hosting-repo.test.js

key-decisions:
  - "DIST counts only files under dist/assets: an '/api/copy' in index.html does not pass (tested)"
  - "deviceStateImporters became a one-line wrapper over a generic moduleImporters helper, shared with the new firstCopyPanelImporters; its behaviour and its planted-breach tests are unchanged"
  - "The real-tree rules also assert the single allowed holder does hold the text, so a rule cannot pass vacuously if main.jsx or client.js lose it"

coverage:
  - id: D1
    description: "The deploy's BUILD spawn carries SPRINKLES_CENTRAL on beside the parent env, and overrides a parent value of off"
    requirement: SYNC-01
    verification:
      - kind: unit
        ref: "app/scripts/deploy.test.mjs#the build spawn carries SPRINKLES_CENTRAL on beside the parent env"
        status: pass
      - kind: unit
        ref: "app/scripts/deploy.test.mjs#the build spawn sets SPRINKLES_CENTRAL on even when the parent env says off"
        status: pass
    human_judgment: false
  - id: D2
    description: "DIST fails with 'the build has no central store' and exit 1, before any Keychain read, migrate or deploy, when no dist/assets file holds /api/copy; the panel's title alone and an /api/copy in index.html do not pass; placeholder mode skips the check"
    requirement: SYNC-01
    verification:
      - kind: unit
        ref: "app/scripts/deploy.test.mjs#BUILD and DIST: only a build with the central store reaches the account (5 cases)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A real default build's assets hold no '/api/copy' and a real SPRINKLES_CENTRAL=on build's hold it (counted again after plans 16-11 and 16-17)"
    requirement: SYNC-01
    verification:
      - kind: other
        ref: "npm --prefix app run build (default and SPRINKLES_CENTRAL=on, --outDir in the scratchpad) then grep -rl '/api/copy' assets: 0 and 1"
        status: pass
    human_judgment: false
  - id: D4
    description: "Four hosting rules over the real tree, each with a planted breach it reports: __CENTRAL_STORE__ read by main.jsx alone; the define a comparison with 'on'; '/api/copy' written by client.js alone; FirstCopyPanel.jsx imported by main.jsx alone"
    requirement: STORE-04
    verification:
      - kind: unit
        ref: "app/tests/hosting-repo.test.js (four real-tree tests and four 'check bites' tests)"
        status: pass
    human_judgment: false

completed: 2026-12-14
duration: 9min
---

# Phase 16 Plan 20: The deploy builds the central store in and pins the switch Summary

**The deploy now builds with SPRINKLES_CENTRAL=on and stops at DIST, before any Keychain read, on any build whose assets lack the client's '/api/copy' route; four hosting tests pin the switch's one reader, its boolean define, the one file naming '/api/copy' and the one importer of FirstCopyPanel.jsx.**

## Performance

- **Duration:** 9 min
- **Started:** 2026-12-14T23:54Z (approx.)
- **Completed:** 2026-12-14T00:03Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments

- BUILD's spawn env is `{ ...d.env, SPRINKLES_CENTRAL: 'on' }`; the parent's own value cannot turn it off.
- DIST, outside placeholder mode, requires some `assets/` file to hold `/api/copy`; otherwise `DIST FAIL the build has no central store`, exit 1, no `security -w`, no migrate, no deploy. deploy.mjs holds no word of the panel (`grep -c 'Getting your copy'` is 0).
- DEFAULT_DIST in deploy.test.mjs gained `/api/copy` in its script asset, so all existing cases still pass DIST; only the new cases remove it.
- Real builds, counted again after 16-11 and 16-17 added their modules: default build 0 files with `/api/copy`, switch-on build 1.
- hosting-repo.test.js: four named real-tree tests and four planted-breach tests.

## Task Commits

1. **Task 1 RED:** `ae4d728e` (test) five failing deploy cases
2. **Task 1 GREEN:** `d7cc4757` (feat) BUILD env and DIST check in deploy.mjs
3. **Task 2:** `181cc536` (test) the four hosting pins

**Plan metadata:** the docs commit holding this SUMMARY.

## Files Created/Modified

- `app/scripts/deploy.mjs` - BUILD env and the DIST central-store check
- `app/scripts/deploy.test.mjs` - seven new cases in one describe; DEFAULT_DIST and the sentinel-token dist carry `/api/copy`
- `app/tests/hosting-repo.test.js` - `moduleImporters`, `switchReaders`, `switchDefineProblems`, `copyRouteWriters`, their real-tree tests and bite tests

## Decisions Made

See key-decisions. The step order (STAGE, BUILD, DIST, PACKAGES, BUNDLE, DIGEST, SECRETS, ALTERNATES, RECHECK, MIGRATE, DEPLOY) and the config gate are unchanged; the full-chain call-order test passes as it was.

## TDD

- **Task 1 (tracer, tests first):** RED `ae4d728e`: 5 of the 7 new cases failed on the planned assertions (env undefined; exit 0 where 1 was planned; and the placeholder and passing cases passed, as they should, since existing behaviour). GREEN `d7cc4757`: 382 passing in `scripts/`. No format-classifier record was written; the RED evidence is the vitest run output named above.
- **Task 2 (tdd="true"): no honest RED.** The behaviour it pins already existed from plans 16-10 and 16-11, so the four real-tree rules pass on first run, and the planted-breach tests exercise helpers defined in the same file. A fake RED was not written. Instead the rules were mutation-checked against the real tree, each mutation reverted with `git checkout -- <file>`:
  1. `__CENTRAL_STORE__` appended to Shell.jsx: the switch-reader test fails.
  2. vite.config.js define changed to `JSON.stringify(process.env.SPRINKLES_CENTRAL)`: the define test fails.
  3. `'/api/copy'` appended to ComponentsPieces.jsx: the copy-route test fails.
  4. an import of FirstCopyPanel.jsx appended to Shell.jsx: the importer test fails.
  5. `/api/copy` in client.js changed to `/api/cop`: the copy-route test fails (the rule is not vacuous).
  Each time exactly one test failed; after the reverts the file passes 48 of 48.
- **TDD Gate Compliance:** plan type is `execute`, not `tdd`; the `test` then `feat` order holds for Task 1. Task 2 is a single `test` commit by nature (no implementation to add).

## Deviations from Plan

None - plan executed exactly as written. The plan's own sentinel-token case in deploy.test.mjs needed `/api/copy` in its custom dist so it still reaches the Keychain-value check it tests; that is the same fix the plan makes to DEFAULT_DIST.

## Issues Encountered

None. The full suite passed on the first run: 191 files, 6346 tests (baseline 6331 plus 15 new). No rule failed on the real tree, so no defect in plans 16-10 or 16-11 is reported.

## Verification

- `npx vitest run scripts/deploy.test.mjs` and `tests/hosting-repo.test.js`: pass.
- Full suite `npx vitest run` in app/: 191 files, 6346 tests, all passing.
- Task 1 acceptance: `SPRINKLES_CENTRAL` 1, `no central store` 1, `/api/copy` 1, `Getting your copy` 0 in deploy.mjs; the two real builds count 0 and 1.
- No real deploy, no Keychain read, no wrangler `--remote`, nothing sent to the account; the deploy tests drive `runDeploy` with injected fakes only.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Not deployable: the config gate still refuses until plan 16-14, and sprinkl.es stays frozen until plan 16-15's deploy. From this plan on, the deploy builds with the switch and refuses any build without the central client. Plan 16-19's conformance script and 16-12's Shell change share no file with this plan.

## Self-Check: PASSED

- app/scripts/deploy.mjs, app/scripts/deploy.test.mjs and app/tests/hosting-repo.test.js exist and are committed.
- Commits ae4d728e, d7cc4757 and 181cc536 are on this branch.

---
*Phase: 16-the-central-store-and-each-device-s-first-copy*
*Completed: 2026-12-14*
