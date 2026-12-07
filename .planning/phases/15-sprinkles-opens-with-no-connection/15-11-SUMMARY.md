---
phase: 15-sprinkles-opens-with-no-connection
plan: 11
subsystem: infra
tags: [teardown, cloudflare, deploy, spike, access, dns]

requires:
  - phase: 15-sprinkles-opens-with-no-connection
    provides: "15-02 the deploy's site seam and worker checks; 15-04 the spike host; 15-10 and 15-12 the spike rows and --next-build, all passed by Mark"
provides:
  - "The spike's code removed from the repo; the production deploy back to its own names with the worker checks kept"
  - "15-SPIKE.md Teardown: the commit to restore the spike from, Mark's pass, and three separate observations that try.sprinkl.es is gone"
  - "15-probe-walk.mjs prints NOTE and exits 0 once the spike files are gone"
affects: [15-check.sh, 15-device-checks.md]

tech-stack:
  added: []
  patterns:
    - "A kept walk script checks for the files it stages before any import, and loads its dependencies dynamically after that"

key-files:
  created: []
  modified:
    - app/scripts/deploy.mjs
    - app/scripts/deploy.test.mjs
    - app/scripts/deploy-checks.mjs
    - app/scripts/deploy-checks.test.mjs
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-probe-walk.mjs
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-device-checks.md
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md

key-decisions:
  - "Teardown recorded the restore commit (ec1e156f, the last commit holding every spike file) in its own commit before anything was deleted"
  - "The kept production test for a missing config at STAGE stayed, as its own small describe, because it is production behaviour and not a spike case"
  - "Mark's reply on todo-spike-teardown is the single word pass; it is recorded against the row's pass rule and steps 1 to 7 are not written up as separately observed"

requirements-completed: [OFFL-01]

actuals:
  tokens: 14000
  tasks: 2
  commits: 3
plan_head_before: ec1e156ff517aeb4485d0972a01a440a8b6ca242
plan_head_after: fe7008a1c1942ac1188c12458e6ddc8c8d2cfb36

coverage:
  - id: D1
    description: "The spike's code is gone: deploy-spike.mjs and its test, wrangler.spike.jsonc and app/spike/; runDeploy has no site parameter and outsideTargets no workerName, www or extraPaths, with the production names back and the worker requirement and the /sw.js and /manifest.webmanifest targets kept"
    requirement: OFFL-01
    verification:
      - kind: unit
        ref: "app/scripts/deploy.test.mjs, deploy-checks.test.mjs (232 tests across app/scripts/ pass); full suite 165 files, 5658 tests pass"
        status: pass
      - kind: other
        ref: "git ls-files on the four spike paths is empty; grep -c 'site\\.' app/scripts/deploy.mjs is 0; requireWorker: !placeholder and '/sw.js' still present"
        status: pass
    human_judgment: false
  - id: D2
    description: "15-check.sh still ends PHASE15 PASS on a scratch build, and 15-probe-walk.mjs prints NOTE spike files removed in plan 15-11 and exits 0"
    requirement: OFFL-01
    verification:
      - kind: e2e
        ref: "sh 15-check.sh: WALK PASS 96 checks, BOARD PASS 111 cells, ROWS PASS 30 rows, PHASE15 PASS; node 15-probe-walk.mjs: NOTE line, exit 0"
        status: pass
    human_judgment: false
  - id: D3
    description: "The spike host is gone (D-02) and sprinkl.es is unchanged"
    requirement: OFFL-01
    verification:
      - kind: other
        ref: "15-SPIKE.md Teardown, observation 1: both zone nameservers answer NXDOMAIN with the zone SOA for try.sprinkl.es A and AAAA (2026-12-07 13:54:41Z)"
        status: pass
      - kind: other
        ref: "15-SPIKE.md Teardown, observation 3: this Mac's lookup prints nothing and curl cannot resolve try.sprinkl.es (13:54:42Z); sprinkl.es still answers 302 to the Access team host"
        status: pass
    human_judgment: true
    rationale: "The Cloudflare pieces, the token, the Keychain item and the Home Screen apps rest on Mark's reading (observation 2): his one word pass on todo-spike-teardown, resolved 2026-12-07T02:12:48.340Z. A token and a Keychain item cannot be proven gone from outside."

duration: 3h
completed: 2026-12-07
status: complete
---

# Phase 15 Plan 11: Take the spike host down Summary

**The spike's code, Worker, custom domain, Access application and token are gone, the production deploy is back to its own names with the worker checks kept, and try.sprinkl.es answers nothing at the zone's nameservers while sprinkl.es still answers its login.**

**Main is safe to deploy to sprinkl.es after this plan.** The production deploy is back to its own names (`app/wrangler.jsonc`, `sprinkles-cloudflare-api-token`, the Worker `sprinkles`, `npm --prefix app run deploy`), keeps the worker requirement and the `/sw.js` and `/manifest.webmanifest` outside checks, and its tests and PHASE15 pass.

## Accomplishments

- **The way back first.** 15-SPIKE.md Teardown names `ec1e156ff517aeb4485d0972a01a440a8b6ca242` as the last commit holding every spike file, the `git checkout` that restores them, `node app/scripts/deploy-spike.mjs`, and the Cloudflare pieces that would need making again. It was committed (`17429feb`) before anything was deleted.
- **The spike's code removed** with git rm: `deploy-spike.mjs` (with `--next-build`) and its test, `wrangler.spike.jsonc`, `app/spike/probe.html` and `probe.test.js`.
- **The seams reverted.** `deploy.mjs` has no `site` (no `configFile`, `workerName`, `command`, `keychainToken`, `www`, `extraPaths`, `extraDist`) and the extra-dist step is gone. Its diff against the file before plan 15-02 is only the worker requirement and its comment, plus one header sentence saying the spike host was removed in this plan. `outsideTargets({ mainHost, subdomain, versionIds, assetPath })` again names the Worker `sprinkles` and both www targets.
- **Tests.** The spike-site describe and the parameter cases are removed; the worker-requirement tests and the pinned target lists stay. The production STAGE FAIL case is kept as its own describe. The test harness's host, token and site generalisations were reverted too.
- **`15-probe-walk.mjs`** keeps its record of the spike's local walk; before staging or importing anything it prints `NOTE spike files removed in plan 15-11` and exits 0 when the files are missing. Its playwright and deploy-spike imports became dynamic so the note can print without them.
- **Row 30 `todo-spike-teardown`** written for Mark's List in the second-token version (steps 4 and 5 by his `decide-spike-token` answer), iPad only at step 6 (phone deferral), with the Website Data warning. Mark answered "pass" at 2026-12-07T02:12:48.340Z; the row is marked done in 15-device-checks.md.
- **Proved gone from outside** (15-SPIKE.md Teardown, three separate observations, each with its time): the zone's nameservers (`clint.ns.cloudflare.com`, `ali.ns.cloudflare.com`) answer NXDOMAIN with the zone's SOA for `try.sprinkl.es` A and AAAA; Mark's dashboard reading as a whole; and this Mac's own lookup and HTTPS attempt, which print nothing and cannot resolve the name, so no cached answer needed waiting out. `https://sprinkl.es/` still answers 302 to the Access team host.
- **Device rows mirrored** from Mark's List into 15-device-checks.md at the orchestrator's request: rows 17 and 18 (a blank or not-found page for `/nope.js`), row 20 step 5, row 22 (set-up, steps 1 and 2), row 23 (steps 1 and 6 and the step 6 Expect), row 24 (step 3's skip line, step 4's Expect, the pass line). Row 19 (the iPhone cold start, not on Mark's List) still has the old `/nope.js` wording.

## What Mark removed, and the read that shows each

| Piece | Removed by | Shown by |
|-------|-----------|----------|
| Custom domain try.sprinkl.es | Mark, step 1 | Authoritative DNS (observation 1): no record at either nameserver; this Mac's view (observation 3): the name does not resolve |
| Worker sprinkles-spike | Mark, step 2 | Observation 3: nothing answers; no direct read of the Worker list (Mark's reading) |
| Access application Sprinkles spike | Mark, step 3 | Mark's reading only |
| Token sprinkles-spike-deploy and Keychain item sprinkles-spike-cloudflare-api-token | Mark, steps 4 and 5 | Mark's reading only; not provable from outside |
| Home Screen apps for Sprinkles spike and the probe (iPad) | Mark, step 6 | Mark's reading only |
| Any DNS record named try | Mark, step 7 | Observation 1 |

Restore the spike from `ec1e156ff517aeb4485d0972a01a440a8b6ca242` (commands in 15-SPIKE.md Teardown, "The way back").

## Task Commits

1. **Task 1 prelude: the commit to restore from, recorded before any deletion** - `17429feb` (docs)
2. **Task 1 (tracer): the spike's code removed, the production deploy back to its own names, row 30 written** - `720f49c0` (chore)
3. **Task 2: Mark's pass, the three observations, the spike host gone, the device rows reworded and row 30 marked done** - `fe7008a1` (docs)

**Plan metadata:** the commit that adds this SUMMARY (docs). The orchestrator owns STATE.md and ROADMAP.md.

Tracer feedback gate: the tracer's `<verify>` is automated only; it was run end to end (scripts tests, the full suite, 15-check.sh, the row check, the probe walk, the Teardown heading) before Task 2, and passed.

## Verification Results

- `cd app && npx vitest run scripts/`: 3 files, 232 tests passed.
- `sh 15-check.sh` (scratch build under `$TMPDIR/sprinkles-15/dist-check`, never `app/dist`): full suite 165 files, 5658 tests passed; `WALK PASS 96 checks`; `BOARD PASS 111 cells, 21 live`; `ROWS PASS 30 rows`; last line `PHASE15 PASS`. The row check passed again after the final edits (`ROWS PASS 30 rows`).
- `node 15-probe-walk.mjs`: `NOTE spike files removed in plan 15-11`, exit 0.
- Acceptance greps: no tracked spike file; `site\.` count in `deploy.mjs` 0; `'/sw.js'` in `deploy-checks.mjs` 1; `requireWorker: !placeholder` in `deploy.mjs` 1; `Website Data` in 15-device-checks.md 1; 15-SPIKE.md `## Teardown` names the full commit and the restore command.
- From outside, 2026-12-07 13:54Z: `try.sprinkl.es` NXDOMAIN at both nameservers, unresolvable locally; `sprinkl.es` 302 to the team host.

## Deviations from Plan

**1. [Rule 3 - Blocking] `15-probe-walk.mjs` could not print its NOTE with static imports**
- **Found during:** Task 1
- **Issue:** the file imported `deploy-spike.mjs` and `playwright-core` at the top; once the spike file was deleted the import failed at link time, before any line could run, so the plan's NOTE could not be reached.
- **Fix:** the two imports became `await import(...)` after the missing-files check, which now runs first, before the `PROBE_DIST` and `WRANGLER` checks (the plan's verify runs the script with neither set).
- **Files modified:** `15-probe-walk.mjs`
- **Commit:** `720f49c0`

**2. [Orchestrator request] Device-row rewording mirrored into 15-device-checks.md**
- **Found during:** Task 2 (message from the orchestrator, from Bishop's WebKit walk; the fixes were already on Mark's List)
- **Fix:** rows 17, 18, 20, 22, 23 and 24 take the wording supplied; row 30 is marked done with Mark's "pass" and the resolve time. Two readings of mine: row 20's step 5 is the supplied opening followed by the original remainder of the sentence; row 22's set-up keeps "Full Keyboard Access stays off." and takes the supplied sentence for the rest; row 23's step 6 is exactly "Look at once: the words leave after five seconds." (the old "Read the pen." is replaced).
- **Files modified:** `15-device-checks.md`
- **Commit:** `fe7008a1`

**3. Mark gave no per-step readings.** Task 2 asks for his readings of steps 1 to 5 and 7; he wrote "pass" only. Recorded as his reading as a whole against the pass rule, never as seven readings.

## Known Stubs

None.

## Threat Flags

None. This plan removes surface and adds none. T-15-29 (spike host left reachable) is mitigated by observations 1 to 3; T-15-30 (token or Keychain item left) rests on Mark's reading of steps 4 and 5; T-15-48 (Website Data) by row 30 step 6's warning, which Mark followed to a "pass"; T-15-49 held (passing readings, the restore commit recorded first).

## Self-Check: PASSED

- Files: `15-SPIKE.md`, `15-device-checks.md`, `15-probe-walk.mjs`, `deploy.mjs`, `deploy-checks.mjs` and both tests exist; the four spike paths are absent from the tree.
- Commits `17429feb`, `720f49c0` and `fe7008a1` are ancestors of HEAD.
