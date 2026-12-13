---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 05
subsystem: infra
tags: [deploy, wrangler, d1, cloudflare-access, keychain, vitest]

requires:
  - phase: 14-the-hosted-address-behind-the-login
    provides: deploy.mjs gates, Keychain-only tokens (D-11), the outside check
provides:
  - "deploy.mjs stages the whole Worker folder and migrations from the gated commit, links node_modules once, runs PACKAGES and a real dry-run BUNDLE, a config gate, and MIGRATE before upload"
  - "outside check of /api/state and /api/copy?after=0&limit=1 on every deploy"
  - "cf.mjs: allow-listed, Keychain-backed wrangler runner for plan 16-14 and 16-15"
affects: [16-06, 16-07, 16-13, 16-14, 16-15]

actuals:
  tokens: 17865
  tasks: 3
  commits: 5
plan_head_before: 20e6f95942ed675fe50ee30524aee8093e43cb87
plan_head_after: cfbfe384e689f1aa6aceb9769c4bd86b35f86ed1

tech-stack:
  added: []
  patterns:
    - "A staging folder reaches its packages through one directory symlink to app/node_modules; listing skips symlinks and .wrangler; removal never follows the link"
    - "Pure helpers in deploy-checks.mjs, fake-dependency tests in deploy.test.mjs, one real-binary test file (deploy-bundle.test.mjs) for what a fake cannot show"
    - "A word-matching gate (migrationsLeft) answers 'unknown' for anything unrecognised and a real --local test pins the words"

key-files:
  created:
    - app/scripts/cf.mjs
    - app/scripts/cf.test.mjs
    - app/scripts/deploy-bundle.test.mjs
  modified:
    - app/scripts/deploy.mjs
    - app/scripts/deploy-checks.mjs
    - app/scripts/deploy.test.mjs
    - app/scripts/deploy-checks.test.mjs

key-decisions:
  - "SHELL_TOKEN_NAMES moved from deploy.mjs to deploy-checks.mjs so deploy.mjs and cf.mjs refuse the same shell variables"
  - "deploy.mjs gained a `read` dependency (default fs.readFileSync) so PACKAGES can be faked like every other step"
  - "cf.mjs runs wrangler piped with input '' (no terminal), so wrangler's post-create 'add it to your config?' prompt takes its non-interactive answer, no, and wrangler.jsonc is never written (read from wrangler 4.169.0 source: fallbackValue false)"

requirements-completed: [STORE-06, SIGN-02]

coverage:
  - id: D1
    description: "The deploy stages every Worker file and migration from the gated commit, never tests or app/worker-dev, and links node_modules once"
    requirement: STORE-06
    verification:
      - kind: unit
        ref: "app/scripts/deploy.test.mjs#the full chain"
        status: pass
      - kind: unit
        ref: "app/scripts/deploy-checks.test.mjs#stagedWorkerFiles"
        status: pass
    human_judgment: false
  - id: D2
    description: "A real dry-run bundle of the staged tree runs before any Keychain read; a package import resolves with the link and fails with Could not resolve without it; removing the stage leaves app/node_modules whole"
    requirement: STORE-06
    verification:
      - kind: integration
        ref: "app/scripts/deploy-bundle.test.mjs (real wrangler 4.169.0, no fake exec or spawn)"
        status: pass
      - kind: unit
        ref: "app/scripts/deploy.test.mjs#BUNDLE"
        status: pass
    human_judgment: false
  - id: D3
    description: "PACKAGES holds every direct dependency to package-lock.json before BUNDLE"
    requirement: STORE-06
    verification:
      - kind: unit
        ref: "app/scripts/deploy.test.mjs#PACKAGES"
        status: pass
    human_judgment: false
  - id: D4
    description: "MIGRATE applies remote migrations after the recheck with piped output and passes only when the list says none left; a declined prompt or changed wording is MIGRATE FAIL; wrangler's list words pinned by a real --local run"
    requirement: STORE-06
    verification:
      - kind: unit
        ref: "app/scripts/deploy.test.mjs#MIGRATE"
        status: pass
      - kind: integration
        ref: "app/scripts/deploy-bundle.test.mjs#wrangler's migration list words, measured with --local"
        status: pass
    human_judgment: true
    rationale: "Assumption A10 (the remote apply runs unattended with no terminal) cannot be shown by fakes or --local; plan 16-15 measures it on the first real deploy (MIGRATE PASS)"
  - id: D5
    description: "The config gate refuses a placeholder or unprovisioned wrangler.jsonc in every mode, and every deploy requests /api/state and /api/copy from outside, passing only on the redirect to the Access login"
    requirement: SIGN-02
    verification:
      - kind: unit
        ref: "app/scripts/deploy-checks.test.mjs#deployConfigProblems"
        status: pass
      - kind: unit
        ref: "app/scripts/deploy.test.mjs#the outside check"
        status: pass
    human_judgment: false
  - id: D6
    description: "cf.mjs runs only the allow-listed d1 commands with the Keychain token, refuses every write and second statement before any Keychain read, and masks both Keychain values in output"
    requirement: SIGN-02
    verification:
      - kind: unit
        ref: "app/scripts/cf.test.mjs"
        status: pass
    human_judgment: false

duration: 20min
completed: 2026-12-13
status: complete
---

# Phase 16 Plan 05: Deploy gates for the folder Worker, and the allow-listed wrangler runner Summary

**FROZEN: from this plan's merge `npm --prefix app run deploy` refuses at the config gate (no provisioned D1 binding or ACCESS_AUD) in every mode, and sprinkl.es stays frozen until plan 16-15's deploy. There is no hotfix path in this phase: deploy.mjs deploys main's tip only. If a live defect cannot wait for 16-15, Claude stops and the orchestrator puts a decide row to Mark then, with the options to wait for 16-15 or to build a hotfix mode in deploy.mjs that deploys a named commit through `/gsd-quick`. The orchestrator is asked to record the freeze in STATE.md (review round 2 A8, F3, Q3).**

The deploy now stages the whole Worker folder with its migrations, proves it bundles with a real wrangler dry run before it reads a secret, migrates the central database before upload, refuses an unprovisioned config, and proves `/api/*` answers only through the login; `cf.mjs` is the one Keychain-backed, allow-listed wrangler runner for plans 16-14 and 16-15.

## Performance

- **Duration:** about 20 min
- **Completed:** 2026-12-13
- **Tasks:** 3 (1 tracer, 2 TDD)
- **Files:** 3 created, 4 modified, all under `app/scripts/`

## What was built

**Task 1 (tracer), commit f1cf5218.** deploy-checks.mjs gained `stagedWorkerFiles`, `bundleArgs`, `bundleEnv`, `migrationsLeft` and `installedDrift`. deploy.mjs STAGE now lists `git ls-tree -r --name-only <commit> app/worker`, stages every kept file with `git show`, and links `<stage>/node_modules` to `<root>/app/node_modules` (`realStage.link`). `realStage.list` skips symbolic links and `.wrangler`; `realStage` is exported. The run order is now STAGE, BUILD, DIST, PACKAGES, BUNDLE, DIGEST, SECRETS, ALTERNATES, RECHECK, MIGRATE, DEPLOY. BUNDLE runs `wrangler deploy --dry-run --outdir <stage>/bundle` with `bundleEnv` (no CLOUDFLARE_ or CF_ variable, so no token and no account). MIGRATE runs `d1 migrations apply DB --remote` then `d1 migrations list DB --remote` through the piped `d.exec` with `input: ''`, and passes only when the apply exits 0 and `migrationsLeft` says `none`. `deploy-bundle.test.mjs` runs the real wrangler: the working tree's Worker bundles; an `idb` import bundles with the link and fails with `Could not resolve` without it; removing the stage leaves app/node_modules and its wrangler; and `d1 migrations list`, `apply`, `list` with `--local` over a fixture migration read `some`, exit 0, then `none`.

**Task 2 (TDD), RED 5e1c216f, GREEN 7ffa610b.** `deployConfigProblems` (UUID database_id, not the all-zero placeholder, ACCESS_AUD 64 lowercase hex and not all zeros, ACCESS_TEAM_DOMAIN equal to TEAM_HOST) runs on the staged wrangler.jsonc right after STAGE PASS as `GATE FAIL config:` in every mode, and a staged config that does not parse fails the same gate. `outsideTargets` adds `/api/state` and `/api/copy?after=0&limit=1` as kind main; a Worker JSON 403 there is classified "the login could not be proven" and the run ends with exit 2 and the Access-application hint.

**Task 3 (TDD), RED 5e5c81c7, GREEN cfbfe384.** `cf.mjs` exports `checkCommand` and `runCf`. Allowed: `d1 list`; `d1 create sprinkles` alone or with one `--location` of wnam, enam, weur, eeur, apac, oc or with `--jurisdiction eu`; `d1 info DB`; `d1 execute DB --remote --json --command` with one SELECT, `PRAGMA table_list` or `PRAGMA table_info(name)` (one trailing semicolon allowed, any other PRAGMA or a second statement refused). Refusals exit 2 before any Keychain read; a shell token variable exits 1; both Keychain values are replaced by `***` in wrangler's stdout and stderr; the module has no file-writing call.

## TDD notes

- **Task 2 RED:** target `outsideTargets > asks the login for the data API from outside` failed on its assertion (expected false to be true); `gsd_run check tdd-red-evidence` returned RED_EVIDENCE_OK. The first attempt was INVALID_RED because vitest's TAP reporter wrote a multi-line array diff that the classifier calls malformed TAP, so the target's assertion was rewritten to a one-line boolean check. Semantic assessment: the target executed and failed for the planned reason; the `deployConfigProblems` cases failed separately on the missing export.
- **Task 3 RED:** `cf.mjs` was committed as a stub (`checkCommand` returns null, `runCf` returns 0) inside the RED commit so the tests fail on assertions and not on a missing module; target `runCf: refusals read nothing from the Keychain > a refused command exits 2` failed on `expected 0 to be 2`; RED_EVIDENCE_OK. 62 of 80 tests failed in RED.
- Task 1 is `type="tracer"` with no `tdd` attribute and is one commit.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] SHELL_TOKEN_NAMES moved to deploy-checks.mjs**
- **Found during:** Task 3
- **Issue:** cf.mjs must refuse the same shell variables as deploy.mjs, but the list was an unexported constant in deploy.mjs and the plan's key_link has cf.mjs importing only from deploy-checks.mjs.
- **Fix:** exported `SHELL_TOKEN_NAMES` from deploy-checks.mjs; deploy.mjs imports it.
- **Files modified:** app/scripts/deploy-checks.mjs, app/scripts/deploy.mjs
- **Commit:** cfbfe384

**2. [Rule 3 - Blocking] A `read` dependency for PACKAGES**
- **Found during:** Task 1
- **Issue:** PACKAGES reads app/package.json, package-lock.json and each installed package's package.json; the fake-run tests need to control those reads.
- **Fix:** `runDeploy` takes `read` (default `fs.readFileSync`, utf8); the fake harness answers the three file kinds.
- **Files modified:** app/scripts/deploy.mjs, app/scripts/deploy.test.mjs
- **Commit:** f1cf5218

**Total deviations:** 2 auto-fixed (both Rule 3). **Impact:** none on behaviour or scope.

### Not done as the plan could read

- MIGRATE FAIL prints the plan's one line and does not print wrangler's own output. A failed remote migration therefore says only the exit status, and cf.mjs does not allow `d1 migrations`, so the reason cannot be read afterwards through it. A masked tail of wrangler's output on MIGRATE FAIL would help diagnosis and is a small follow-up if wanted.

## Issues Encountered

- One full-suite run (`npm --prefix app test -- --run`, run while other wave 1 agents were using the machine) reported 1 file failed and 2 tests failed out of 5828. I could not capture which; six later full runs each passed 167 files and 5828 tests (baseline 165 files and 5685 tests plus the 143 tests and 2 files added here). The new real-wrangler tests are the most load-sensitive code in this plan and are the first suspect; their timeout is 60 s per case.

## Authentication Gates

None. No Keychain item was read and nothing was sent to the Cloudflare account: only `--dry-run` and `--local` wrangler runs happened, with no CLOUDFLARE_ or CF_ variable in their environment. The cf.mjs refusal paths were exercised once for real (`d1 execute ... DROP TABLE`, and `whoami`); both exited 2 before any Keychain read.

## Flagged assumptions still open

- **A10:** `wrangler d1 migrations apply DB --remote` runs unattended with no terminal. `--local` showed wrangler's own non-interactive fallback ("Using fallback value in non-interactive context: yes"), but the remote run is measured only by plan 16-15's first deploy.
- The dry-run bundle is not the bundle wrangler uploads (accepted, round 2 A9); PACKAGES holds direct dependencies to the lockfile and reads the main checkout's app/node_modules.
- jose is not installed in the main checkout yet; nothing in this plan imports it. Plan 16-07 extends deploy-bundle.test.mjs for the jose case.

## Known Stubs

None.

## Threat Flags

None beyond the plan's threat model: T-16-08 (cf.mjs masks and writes nothing), T-16-09 (allow-list), T-16-10 (outside check of both /api paths), T-16-59 (`migrationsLeft` answers `unknown` for unrecognised words; pinned by the real --local test) and T-16-33 (BUNDLE before SECRETS, MIGRATE and DEPLOY) are mitigated as planned.

## Next Phase Readiness

Plan 16-06 adds the placeholder D1 entry, vars and migrations folder (`worker/migrations`) that this deploy stages, and 16-14 replaces the placeholders so the config gate passes. Each migration file must stand alone, because wrangler applies each on its own and an earlier file stays applied if a later one fails (review K18).

## Self-Check: PASSED

- Created files exist: app/scripts/cf.mjs, app/scripts/cf.test.mjs, app/scripts/deploy-bundle.test.mjs.
- Commits f1cf5218, 5e1c216f, 7ffa610b, 5e5c81c7 and cfbfe384 are on this branch.
- `cd app && npx vitest run scripts` passes, the real-bundle test included; the full suite passes (167 files, 5828 tests).
