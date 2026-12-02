---
phase: 14-the-hosted-address-behind-the-login
plan: 08
subsystem: hosting
tags: [deploy, wrangler, placeholder, alternates, recheck, cloudflare-access]

requires:
  - phase: 14-04
    provides: "app/scripts/deploy.mjs (runDeploy), deploy-checks.mjs and their fake-deps tests"
provides:
  - "npm --prefix app run deploy -- --placeholder: uploads one fixed page holding nothing of the app, after every gate and the suite"
  - "ALTERNATES gate: an app deploy on an account with a workers.dev subdomain first proves workers.dev and every listed version address closed"
  - "RECHECK gate: HEAD, branch, a fresh untrimmed tree read and the staged-files digest re-checked right before wrangler deploy"
  - "PLACEHOLDER_HTML and stageDigest exports in deploy-checks.mjs"
affects: [14-06 releases the recorded latch, 14-07 relays the placeholder run and the app run to Mark]

actuals:
  tokens: 9600
  tasks: 2
  commits: 3
plan_head_before: 007db6c8459edaaae7ad560ae31cb474a47873b5
plan_head_after: 654b2832de1cdd0b954386ca6f7b70af46216662

tech-stack:
  added: []
  patterns:
    - "A fake staging folder that is a real in-memory file map, so a test can read what is in the folder at the moment wrangler deploy is called"
    - "One shared checkAddress (request, classify, log) for the alternates gate and the final outside check"

key-files:
  created: []
  modified:
    - app/scripts/deploy.mjs
    - app/scripts/deploy-checks.mjs
    - app/scripts/deploy.test.mjs
    - app/scripts/deploy-checks.test.mjs

key-decisions:
  - "The placeholder is chosen by the single argument --placeholder and changes only what is uploaded: no gate, the suite, the dist checks or the outside check is skipped; its only skip is ALTERNATES, because it is the upload that creates the Worker"
  - "ALTERNATES probes every other address before reporting, so Mark sees every open one in a single run; the first failure names the final DEPLOY FAIL line"
  - "A Worker that lists as an empty array is refused like one that cannot be listed (no ids means nothing to prove closed)"
  - "stageDigest length-frames each name and byte count so no name can run into its own bytes"

requirements-completed: [HOST-02, HOST-04]

status: complete
---

# Phase 14 Plan 08: The placeholder run, the alternates gate and the recheck Summary

**`deploy -- --placeholder` makes the Worker-creating upload a page with nothing of the app; every app deploy then shows workers.dev and the version addresses closed before it uploads, and re-checks the commit, tree and staged files right before upload.**

## What was built

- `app/scripts/deploy-checks.mjs`
  - `PLACEHOLDER_HTML`: a complete document of about 150 bytes (title "Nothing here", one paragraph). No script, link, image, style, `http`, `//`, `id="root"` or the app's title.
  - `stageDigest(entries)`: sha256 hex over `[{ name, bytes }]`, sorted by name, each name and byte count length-framed. Same files in another order give the same digest; a changed byte, a rename or an added file changes it.
- `app/scripts/deploy.mjs`
  - Args gate admits exactly one argument, `--placeholder`; any other, or more than one, is `GATE FAIL args`. Placeholder mode prints `MODE placeholder: one fixed page, no part of the app`.
  - Placeholder mode runs every gate, the suite and STAGE, then writes `dist/index.html = PLACEHOLDER_HTML` into the staging folder (`BUILD placeholder`) instead of building. DIST runs `scanDist` with `requirePolicy: !placeholder`; OUTSIDE builds its targets with no asset path. SECRETS, the held-secret check, DEPLOY, VERSIONS and OUTSIDE are unchanged.
  - DIGEST right after DIST over the whole staging folder (config, Worker, dist).
  - ALTERNATES after the held-secret check, app mode with a string subdomain only: `wrangler versions list --json` in the staging folder with the child env. A non-zero exit, a throw from `versionIdsFrom` or no ids is `GATE FAIL alternates: the Worker sprinkles could not be listed; if this is the first deploy, run npm --prefix app run deploy -- --placeholder first`, exit 1, nothing uploaded. Otherwise workers.dev and each listed version address are requested exactly as OUTSIDE does; any failure ends `DEPLOY FAIL: before upload, <url>: the app answered | the login could not be proven; nothing was uploaded`, exit 2. A pass prints `GATE PASS alternates`. Placeholder mode prints `SKIP alternates: the placeholder is the upload that creates the Worker`; a null subdomain prints `SKIP alternates: the account has no workers.dev subdomain`.
  - RECHECK, the last step before DEPLOY: `rev-parse HEAD` equals the gated commit, `branch --show-current` is main, a fresh untrimmed porcelain read has no dirty path (outside `.planning/` and `.impeccable/`), and `stageDigest` of the staging folder equals DIGEST. Any difference is `GATE FAIL recheck: <what> changed since the gates; nothing was uploaded`, exit 1. The staging folder is still removed.
  - The request, classify and log steps for one address moved into one local `checkAddress`, used by ALTERNATES and by the final outside check, so the two read identically.
- Tests: 155 in the two deploy test files (129 after Task 1, 155 after Task 2; plan 14-04 left 120). Full suite on this worktree: 155 files, 5355 tests, all passing (baseline 155 files, 5320 tests).

## Verification

- Task 2's verify, run as written: the two deploy test files pass with `WORKERS_DEV_SUBDOMAIN` rewritten to `'acct'` and to `null` (155 passed each), then the full suite passes, and `deploy-checks.mjs` holds `WORKERS_DEV_SUBDOMAIN = undefined` afterwards (`grep -c` = 1). The deploy tests never read the module's own constant.
- Acceptance greps: `PLACEHOLDER_HTML` 1, `'--placeholder'` 1, `recheck` 2, `alternates` 5 (all at least 1); `shell: true` 0.
- The placeholder chain test shows the suite call recorded, no `npm run build` call, and at the wrangler deploy call a staging dist holding exactly `index.html`, equal to `PLACEHOLDER_HTML`, with no versions call and no request before DEPLOY.
- The app chain with 'acct' shows the call order `secret, secret, versions, git-rev-head, git-branch, git-status, stage-list, deploy, versions` and exactly two requests (workers.dev and the version address) before DEPLOY.
- ALTERNATES tests: a failing listing, a wrong shape, an empty list and non-JSON are each exit 1 with the `-- --placeholder` line, no request and no wrangler deploy call; workers.dev answering 200 and a version address answering 403 before upload are each exit 2, "nothing was uploaded", no wrangler deploy call; a null subdomain makes no versions call at all.
- RECHECK tests: another HEAD, another branch, a dirty tree (` M app/src/x.js`), one changed byte and an added file each give exit 1, `GATE FAIL recheck` and no wrangler deploy call; a tracked change under `.impeccable/` and an untracked `.planning/` file do not refuse.
- The staging folder is removed after a pass, a refused RECHECK, a refused ALTERNATES, a failed wrangler deploy and a throw at wrangler deploy.
- `deploy.mjs` was never run against this repository, and nothing contacted Cloudflare, read the Keychain with `-w`, or ran wrangler. No package was installed; `app/node_modules` was a symlink to the main checkout's, removed before return.

## TDD

- RED (`7956dffe`): `stageDigest` tests failed with "stageDigest is not a function" (an import-level fault, because the export did not exist yet); the ALTERNATES and RECHECK chain tests failed on real assertions (exit 2 where 1 was planned, missing `SKIP alternates` and `GATE PASS recheck` lines, the call order without the new steps). Plan type is `execute`, so `check tdd-red-evidence` was not run.
- GREEN (`654b2832`): all 155 pass. No REFACTOR commit.
- Task 1 is the tracer; its tests were written first and shown failing, then committed with the implementation in one commit (`4ed90433`).

## Deviations from Plan

None to behaviour. Notes:

1. **[Judgment] Fake staging folder is now a file map.** The fake in `deploy.test.mjs` kept a fixed `distFiles` list; to show what the staging folder holds at the wrangler deploy call (Task 1) and to change a staged byte between DIGEST and RECHECK (Task 2), it now keeps an in-memory map that `stage.write` and a fake build fill, and `stage.list` reads from it. Plan 14-04's tests all pass unchanged in meaning; only call-order expectations gained the second `stage-list` and the three recheck git calls.
2. **[Judgment] Existing post-upload tests re-pointed.** Four plan 14-04 tests (workers.dev 200, a version address 403, and the three VERSIONS listing cases) used a subdomain run whose addresses now are checked before upload too. They now answer closed until the fake deploy has run (`opensAfterDeploy`) or give the listing a per-call answer (`versionsSeq`), so each still exercises the post-upload path it was written for. The pre-upload counterparts are new tests.
3. **[Judgment] An empty version list is refused.** The plan names "no ids"; an empty array is one, and there is nothing to prove closed, so it is the same GATE FAIL alternates as a Worker that cannot be listed.
4. **[Judgment] ALTERNATES requests every address before ending.** The plan says each failure prints its OUTSIDE FAIL line and the run ends; probing all first shows Mark every open address in one run, then the first one names the final line.

## Known assumptions (from the plan)

- `wrangler versions list --json` exits non-zero, or prints no versions, for a Worker that does not exist yet. Either way the app upload is refused and the placeholder is named.
- Wrangler accepts a staged dist holding only `index.html`; plan 14-06 dry-runs the placeholder stage with the pinned wrangler before Mark runs it.

## Known Stubs

None. `WORKERS_DEV_SUBDOMAIN = undefined` is the intentional latch from plan 14-04, released by plan 14-06 after Mark's readings; this plan did not touch it.

## Threat Flags

None beyond the plan's register (T-14-27 and T-14-28 are mitigated by ALTERNATES and RECHECK). No new endpoint, auth path or file access: the new `versions list` exec uses an argument array, no shell, the staging folder as cwd, and the token only in the child env.

## Safe to build and serve main after this plan?

Yes. Only `app/scripts/` changed; nothing under `app/src`, `app/worker`, `app/package.json` or the Vite build input did, so a build of main is unchanged. Do not run `npm --prefix app run deploy` yet, with or without `--placeholder`. It refuses anyway, at the `recorded` gate, until plan 14-06 records Mark's workers.dev reading after the Access application exists. On an account with a workers.dev subdomain the first run must be `npm --prefix app run deploy -- --placeholder`, which the command enforces at its alternates gate: an app deploy on such an account is refused until the Worker exists and its other addresses answer closed.

## Self-Check: PASSED

- FOUND: app/scripts/deploy.mjs, app/scripts/deploy-checks.mjs, app/scripts/deploy.test.mjs, app/scripts/deploy-checks.test.mjs
- FOUND commits: 4ed90433 (Task 1), 7956dffe (Task 2 RED), 654b2832 (Task 2 GREEN)
