---
phase: 15-sprinkles-opens-with-no-connection
plan: 04
subsystem: infra
tags: [cloudflare-access, spike, wrangler, playwright, service-worker, mark-list-rows]

requires:
  - phase: 15-sprinkles-opens-with-no-connection
    provides: "plan 15-01's worker and offline walk; plan 15-02's deploy-spike.mjs, wrangler.spike.jsonc and the device probe"
provides:
  - "15-probe-walk.mjs: the spike's whole path short of Cloudflare, walked locally in WebKit (PROBE PASS 15 checks)"
  - "15-row-check.mjs: the row check over 15-device-checks.md, with --selftest, used by plans 15-05, 15-06, 15-10 and 15-11"
  - "15-device-checks.md: this plan's six rows (decide-spike-token, decide-mac-browser, decide-clean-pen, todo-spike-worker-and-token, todo-spike-access, run-spike-deploy)"
  - "15-SPIKE.md: the spike record begun (instrument, decisions, host, Session minutes: 15, deploy)"
  - "the spike host live: Worker sprinkles-spike on try.sprinkl.es behind its own Access application, first spike deploy ended DEPLOY PASS"
affects: [15-05, 15-06, 15-07, 15-10, 15-11]

actuals:
  tokens: 10500
  tasks: 3
  commits: 3
plan_head_before: 0aca4d77c8c0ed8c6ef8986a1f45a523a22e960b
plan_head_after: 241fd1392d62fa4e7a23a25b501e2882511601af

tech-stack:
  added: []
  patterns:
    - "A local walk stages the scratch site by importing SPIKE_SITE from deploy-spike.mjs, so the walk follows what the deploy stages"
    - "A row file is checked by script (ids, options, step counts, secrets) before any row reaches Mark's List"

key-files:
  created:
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-probe-walk.mjs
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-row-check.mjs
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-device-checks.md
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-04-SUMMARY.md
  modified: []

key-decisions:
  - "Mark's token answer: second-token (the spike token is its own Keychain item, deleted with the spike host; production's token is unchanged, so no code changed)"
  - "Mark's Mac browser answer: safari"
  - "Mark's clean-pen answer: accept (the device check says 'a pen holding ink'; no gap plan, plan 15-07's precondition is met)"
  - "decide-spike-deploy-runner (added by the orchestrator): Claude runs the spike and production deploys; Mark's hands are for the dashboard and the device checks. It reverses Phase 14 decision 3; D-11 stands."

requirements-completed: [OFFL-01, OFFL-03]

coverage:
  - id: D1
    description: "The spike's whole path short of Cloudflare runs locally: the app registers the worker, the probe opens under it at /assets/probe.html (redirected) and /assets/probe, and every probe button answers; an offline Ping appends an error entry"
    requirement: OFFL-03
    verification:
      - kind: e2e
        ref: "node .planning/phases/15-sprinkles-opens-with-no-connection/15-probe-walk.mjs (PROBE PASS 15 checks)"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit on the Mac is not the iPad and has no Access in front; the device runs are plan 15-05's"
  - id: D2
    description: "The row check refuses duplicate ids, ids without their kind word or with a phase marker, decide rows without unique option ids and exactly one recommended, more than ten numbered steps, an email address, a 32-hex id and the text CLOUDFLARE_API_TOKEN; all six rows pass it"
    verification:
      - kind: other
        ref: "15-row-check.mjs --selftest (SELFTEST PASS) and 15-row-check.mjs (ROWS PASS 6 rows)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The spike host exists (Worker, token in its own Keychain item, Access application for try.sprinkl.es with a 15-minute session) and the first spike deploy ended DEPLOY PASS, with every spike path answering the login from outside"
    requirement: OFFL-03
    verification:
      - kind: other
        ref: "15-SPIKE.md Deploy, run 2 (orchestrator's reading; the deploy's own OUTSIDE PASS lines)"
        status: pass
    human_judgment: true
    rationale: "Mark did the dashboard steps and read the permissions and the session; the deploy was run by the orchestrator. No one has yet signed in on a device: the worker behind the real login is plan 15-05's"

duration: about 3h (spanning two checkpoints; the executor's own work about 40 min)
completed: 2026-12-06
status: complete
---

# Phase 15 Plan 04: The spike host comes up Summary

**A local WebKit walk of the whole spike path (PROBE PASS 15 checks), a row check every row file passes before Mark sees it, and the spike host live: Worker sprinkles-spike on try.sprinkl.es behind its own 15-minute Access application, first spike deploy DEPLOY PASS**

**Main is NOT safe to deploy to sprinkl.es yet.** The worker has run against the real login only as a deploy check from outside (every spike path answers the login); nobody has signed in on a device, so the worker has not yet run behind the real login. Plan 15-05's device runs come first.

## Performance

- **Duration:** executor's own work about 40 min, across two checkpoints and Mark's dashboard work
- **Completed:** 2026-12-06T21:57Z (last record commit)
- **Tasks:** 3 (Task 1 auto/tracer, Task 2 Mark's decisions, Task 3 Mark's dashboard work and the deploy)
- **Files:** 4 created by the plan, plus this SUMMARY. Nothing under `app/` changed.

## Accomplishments

- `15-probe-walk.mjs` stages the spike site as `deploy-spike.mjs` does (it imports `SPIKE_SITE`), serves it with `wrangler dev` with no CLOUDFLARE_ variable, and in Playwright WebKit at 1366 by 1024: the app registers the worker; with it controlling, `/assets/probe.html` (redirected) and `/assets/probe` both open the probe, never the app (`PASS probe opens under the worker`); the probe reads a controller; Register worker settles; Ask to keep storage, Check for update, two Pings (each `basic`, 404) and Read manifest (200, controlled) answer; Copy results copies or selects; with the server stopped one more Ping appends an error entry and keeps the first two. Last line `PROBE PASS 15 checks`, passing on its first run and again in the plan's verify command.
- `15-row-check.mjs` (no dependency) refuses the defects the plan lists; `--selftest` runs a clean row, an eleven-step row and a phase-marker id and requires one pass and two refusals. A scratch file with an email, a 32-hex id and the CLOUDFLARE_API_TOKEN text was refused on all three.
- `15-device-checks.md` holds six rows. Mark answered rows 1 to 3 (second-token, safari, accept). Rows 4 and 5 (his dashboard work) were written to his List at 2026-12-06T20:17:40Z and he marked both done. Row 6 is the orchestrator's run and was never a Mark's List row (see Decisions).
- `15-SPIKE.md` records the instrument, the decisions, the host, `Session minutes: 15`, both deploy runs and the findings placeholders for plans 15-05, 15-06, 15-10 and 15-11. The plugin-options finding is filled from plan 15-01.
- The first spike deploy ended `DEPLOY PASS` (run 2); the outside check proved `/`, an app route, `/privacy`, `/sw.js`, `/manifest.webmanifest`, `/assets/probe` and a hashed script each answer 302 to the login, with the workers.dev addresses 404.

## Mark's answers and the rows written

- Answers: `decide-spike-token` = `second-token`; `decide-mac-browser` = `safari`; `decide-clean-pen` = `accept`; and the orchestrator's added `decide-spike-deploy-runner`: Claude runs the deploys (recorded in STATE.md on main as `cf0556a6`).
- Rows written to Mark's List by the orchestrator: `decide-spike-token`, `decide-mac-browser`, `decide-clean-pen`, `todo-spike-worker-and-token`, `todo-spike-access` (rows 1 to 5). Row 6, `run-spike-deploy`, stays in 15-device-checks.md as the steps the orchestrator ran, and was not written to Mark's List.
- Mark's readings: row 4, "individual workers editor for sprinkles-spike worker\nWorkers Routes Write for sprinkl.es"; row 5, "15 minutes" (Session minutes: 15; later waits are 20 minutes from a sign-in time Mark notes).
- The clean-pen answer is `accept`, so no gap plan is needed and plan 15-07's precondition is met.

## Task Commits

1. **Task 1: local spike walk, row check, spike record, six rows** - `dc0779ce` (feat, tracer)
2. **Task 3 preparation: Mark's answers recorded, row 4 reduced to one version, row 6 reworked** - `e5d4b5b3` (docs)
3. **Task 3 close: readings, Session minutes 15, both spike deploys, row 4 and row 6 wording** - `241fd139` (docs)

**Plan metadata:** the commit that adds this SUMMARY (docs).

## Decisions Made

- Row 6 is not a Mark's List row: the List holds what waits on Mark, and Mark chose that Claude runs the deploys. The DNS flush needs his sudo password and stays his, only if a retry still fails after the router's cached answer has expired.
- Row 4's first step follows the dashboard's current wording (Create application, Start with Hello World), as the orchestrator changed it on Mark's List; the file mirrors it exactly.
- No code changed: the second-token answer keeps `SPIKE_SITE.keychainToken` as plan 15-02 wrote it.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Mark's decision after the plan] Row 6 is run by Claude, not Mark**
- **Found during:** Task 3 (the orchestrator relayed `decide-spike-deploy-runner`)
- **Issue:** The plan has Mark run `node app/scripts/deploy-spike.mjs` and paste the lines on row 6.
- **Fix:** Row 6 became the orchestrator's steps (owner `claude`, not written to Mark's List); the record says who ran it. The plan's intent (a spike deploy ending DEPLOY PASS, its lines quoted with `<account>` in place of any account id) is met.
- **Files modified:** 15-device-checks.md, 15-SPIKE.md
- **Commit:** e5d4b5b3, 241fd139

**2. [Rule 1 - Row wording] Row 4 step 1 and row 6 step 4**
- **Found during:** Task 3 (Mark found the dashboard's new wording; the orchestrator found the router's DNS cache)
- **Fix:** Row 4 step 1 mirrors the version on Mark's List; row 6 step 4 says the DNS flush helps only after the router's cached answer has expired.
- **Files modified:** 15-device-checks.md
- **Commit:** 241fd139

**Total deviations:** 2 (one Mark decision after the plan, one wording correction). **Impact:** none on scope; nothing under `app/` changed.

## Issues Encountered

- Run 1 of the spike deploy ended `DEPLOY FAIL` (OUTSIDE FAIL ENOTFOUND on all eight try.sprinkl.es addresses): the home router had cached NXDOMAIN for the new name with the zone's negative TTL of 1800 s, and after it expired macOS's own cache still held it. The orchestrator waited, Mark flushed the Mac's DNS, and run 2 ended DEPLOY PASS. Finding for plan 15-05: a new name on this LAN needs about 30 minutes plus a Mac flush; 1.1.1.1 had it at once. Recorded in 15-SPIKE.md.

## Authentication Gates

None for the executor. Mark's token went into the Keychain only through the Keychain's own prompt; no token, account id or email appears in any file.

## Known Stubs

None. The `Not yet run.` lines in 15-SPIKE.md Runs, Findings, D-04, Decision 12 and Teardown are the record's open sections for plans 15-05, 15-06, 15-10 and 15-11, not stubs.

## Threat Flags

None beyond the plan's register (T-15-12, T-15-13, T-15-38, T-15-39, T-15-SC). T-15-14 does not apply (the answer was second-token, not widen).

## Verification Results

- Task 1's verify command (build to a scratch outDir, the probe walk, the row check's self-test and the row check) exited 0: `PROBE PASS 15 checks`, `SELFTEST PASS`, `ROWS PASS 6 rows`.
- `grep -cE '^Session minutes: [0-9]+$' 15-SPIKE.md` is 1; `grep -c 'DEPLOY PASS' 15-SPIKE.md` is 2; 15-SPIKE.md holds no `@` and no 32-character hex run; `grep -cE '^If (second-token|widen)'` over 15-device-checks.md is 0.
- No deploy, Keychain read or `app/` change by this plan's executor; every wrangler process it started was stopped.

## Next Phase Readiness

- Ready for 15-05: the spike host answers behind its own login with the real worker deployed; the probe is at https://try.sprinkl.es/assets/probe; the session is 15 minutes (wait 20 from a sign-in time Mark notes); Mac checks use Safari; the clean-pen decision is accept.
- Main is NOT safe to deploy to sprinkl.es until plan 15-05's device runs show the worker behind the real login.

## Self-Check: PASSED

- Files exist: 15-probe-walk.mjs, 15-row-check.mjs, 15-SPIKE.md, 15-device-checks.md (all under the phase folder).
- Commits `dc0779ce`, `e5d4b5b3`, `241fd139` are on the branch.
