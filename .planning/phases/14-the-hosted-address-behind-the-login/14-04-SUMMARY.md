---
phase: 14-the-hosted-address-behind-the-login
plan: 04
subsystem: hosting
tags: [deploy, wrangler, keychain, outside-check, gates, cloudflare-access]

requires:
  - phase: 14-03
    provides: "app/wrangler.jsonc, app/worker/index.js and the wrangler 4.169.0 pin"
provides:
  - "npm --prefix app run deploy: Mark's one deploy command (app/scripts/deploy.mjs, runDeploy)"
  - "app/scripts/deploy-checks.mjs: pure checks and constants (dirtyPaths, classifyOutside, childEnv, setupHint, scanDist, holdsSecret, fingerprintsOf, outsideTargets, versionIdsFrom)"
  - "The WORKERS_DEV_SUBDOMAIN latch: every deploy refuses at the recorded gate until plan 14-06 records Mark's reading"
affects: [14-06 releases the latch, 14-07 relays the runs to Mark, 14-08 adds --placeholder, the alternates gate and the recheck before upload]

actuals:
  tokens: 15400
  tasks: 2
  commits: 3
plan_head_before: 154bf60cad905df05fa17ce69a1e02a6db00e44c
plan_head_after: 464a67979c02baed8ef0ac3149c0ac6b8dd47a32

tech-stack:
  added: []
  patterns:
    - "A deploy runner whose every dependency (exec, spawn, fetch, exists, stage, log) is injectable, so the whole chain runs against fakes and the gates run against real throwaway git repositories"
    - "git status read untrimmed with -z; the build staged in an mkdtemp folder from the gated commit's own bytes (git show), never from app/dist"
    - "The token lives in a local variable and the env option of wrangler's child only"

key-files:
  created:
    - app/scripts/deploy.mjs
    - app/scripts/deploy-checks.mjs
    - app/scripts/deploy.test.mjs
    - app/scripts/deploy-checks.test.mjs
  modified:
    - app/package.json

key-decisions:
  - "A data: URI in index.html or CSS is not counted as an outside address (it names no address); every other scheme or a // start is"
  - "The dashboard hint prints before the final DEPLOY FAIL line, so the last line is the one that says whether the app answered or the login could not be proven"
  - "The env-files gate reads git ls-files -z, so an unusual file name is never quoted by git"

requirements-completed: [HOST-02, HOST-04, HOST-05, POLICY-01, POLICY-02]

status: complete
---

# Phase 14 Plan 04: The deploy command Summary

**`npm --prefix app run deploy`: nine gates, the suite, a build staged from the gated commit, dist checks, a Keychain token handed only to wrangler's child, and an outside check of the main, http, workers.dev and every listed version address that counts only a positive answer as closed.**

## What was built

- `app/package.json`: one script line, `"deploy": "node scripts/deploy.mjs"`. The wrangler devDependency line and the lockfile are untouched.
- `app/scripts/deploy-checks.mjs` (pure, built-ins only):
  - `dirtyPaths` parses `git status --porcelain=v1 -z --untracked-files=all` as git wrote it, never trimmed, rename originals included, so ` M .impeccable/config.json` passes and ` M app/src/x.js` fails.
  - `classifyOutside` with three kinds. `main` passes only a 3xx to https on the team host. `http` passes a 3xx to https on the main or team host. `other` passes no such host, a 404 or 410 without the app, or the login. Every other answer (a 2xx, a fingerprint, any `cf-mitigated`, a 403, 429, 5xx, a timeout, a missing or unparsable Location, a redirect that is not https) fails; a relative Location is resolved against the request inside try/catch.
  - `childEnv`, `setupHint` (with `-U` and a trailing `-w`), `fingerprintsOf`, `outsideTargets`, `versionIdsFrom` (throws on any shape but an array of objects with a string id), `scanDist`, `holdsSecret` (names files, never values), `POLICY_MARKER`, and the constants. `WORKERS_DEV_SUBDOMAIN` stays `undefined`.
- `app/scripts/deploy.mjs`: `runDeploy(deps)`. The chain, stopping at the first failure: args, root, main, clean, env-files, origin, shell-env, recorded, wrangler, keychain, tests, STAGE, BUILD (into `<stage>/dist`), DIST, SECRETS, the held-secret check, DEPLOY, VERSIONS, OUTSIDE. Exit 0 deployed and every outside line passed; 1 refused before upload or wrangler failed with every outside line passing; 2 an address could not be shown to be behind the login. The staging folder is removed in a `finally`. No argument is accepted.
- Tests: 120 in the two deploy test files (58 after Task 1, 120 after Task 2). The full suite on this worktree is 154 files and 5306 tests, all passing (baseline 152 files, 5186 tests).

## Verification

- `sh -c 'cd app && npx vitest run scripts/deploy.test.mjs scripts/deploy-checks.test.mjs'`: 120 passed. Full run: 154 files, 5306 tests passed.
- Seven real-git cases in throwaway repositories (branch `side`, untracked `app/x.txt`, untracked `app/.impeccable/z`, only untracked `.planning/a` and `.impeccable/b`, a tracked `.impeccable/config.json` changed so porcelain starts ` M .impeccable/config.json`, a tracked `app/y.txt` changed, and `--force`). None of their outputs holds `GATE PASS origin`.
- Mutation check: trimming the porcelain input made 6 tests fail (including the tracked-change `.impeccable/` case and the tracked `app/y.txt` case), so the clean gate's tests bite.
- Sentinel token test: the token is found only in the env of the wrangler `deploy` spawn and the `versions list` exec; in no log line, no argument array, not in `process.env`. A build holding it stops at `DIST FAIL the build holds a Keychain value` before `wrangler deploy`.
- A real production build of this worktree (made into a scratch folder) passes `scanDist` with the policy check off: no outside address, no missing asset. With the policy check on it reports the missing policy page, as expected, because the policy page lands with plan 14-02.
- Acceptance greps all met: `deploy` script line, `WORKERS_DEV_SUBDOMAIN = undefined`, `'.planning/', '.impeccable/'`, `add-generic-password -U`, `mkdtemp`, `:app/worker/index.js`, `'versions', 'list', '--json'`, `redirect: 'manual'`, `cf-mitigated`, `POLICY_MARKER = 'Signing in leaves cookies in the browser'`; `shell: true` and `process.env.CLOUDFLARE_API_TOKEN =` appear zero times.
- `deploy.mjs` was never run against this repository, and nothing contacted Cloudflare or read the Keychain.

## Deviations from Plan

None to behaviour. Notes:

1. **[Judgment] `data:` URIs are not outside addresses.** The plan says a src, href or CSS `url(` "holding a scheme" is reported. A `data:` URI carries its bytes inline and names no address, and Vite inlines small assets that way, so `scanDist` exempts `data:` only. Every other scheme and any `//` start is still reported. No test currently pins the data: exemption; the real build holds none.
2. **Last-line order.** The plan lists the "check Workers & Pages > ..." line as a further line and also says the last line states whether the app answered. The hint prints first, `DEPLOY FAIL: ...` last.
3. **`git ls-files -z`.** The env-files gate uses `-z` so git does not quote a file name.
4. **RED semantics for Task 2.** The RED commit (`7ee26435`) failed about forty tests: the new `scanDist`, `holdsSecret`, `outsideTargets`, `versionIdsFrom`, `fingerprintsOf` and `POLICY_MARKER` tests failed with "is not a function" because the exports did not exist yet (an import-level fault, not an assertion), and the `http` and `other` kind tests and the chain tests failed on real assertions. The plan type is `execute`, not `tdd`, so the `check tdd-red-evidence` classifier was not run. Two Task 1 tests (outside request list and outside PASS count) were updated in the GREEN commit because Task 2 correctly widens the outside check from three to five addresses.
5. **Tracer order.** Task 1 is the tracer and its tests were written with the implementation in one commit; the mutation check above is the evidence the tests can fail.

## Known assumptions (carried from the plan)

- `wrangler versions list --json` is assumed to print only JSON on stdout. A different shape or a banner line makes `versionIdsFrom` throw, which ends the run as `VERSIONS FAIL` and exit 2, loudly rather than skipping the version addresses.
- A disabled workers.dev route and Version URL are expected to answer no such host or a 404; anything else fails loudly and the run ends with exit 2.
- An unsigned request to the Access-protected host is expected to answer a 302 to `mark-fc5.cloudflareaccess.com` (research A2); the main-address rule fails loudly otherwise.

## Known Stubs

None. The `WORKERS_DEV_SUBDOMAIN = undefined` latch is intentional and is released by plan 14-06.

## Threat Flags

None beyond the plan's register. The command spawns children with argument arrays and no shell, and reads the Keychain only after the gates, the suite and the dist checks.

## Safe to build and serve main after this plan?

Yes. Nothing under `app/src` changed and the Vite build input is untouched; `app/package.json` gains only a script line and `app/scripts/` is outside the build. Do not run `npm --prefix app run deploy` yet. It refuses anyway: after the args, branch, clean-tree, env-file, origin and shell-env gates it stops at the `recorded` gate, before the suite, until plan 14-06 records Mark's workers.dev reading after the Access application exists. Plan 14-08 adds the placeholder run, the alternates gate and the recheck before upload, and plan 14-06 releases the latch only after both plans have merged.

## Self-Check: PASSED

- FOUND: app/scripts/deploy.mjs, app/scripts/deploy-checks.mjs, app/scripts/deploy.test.mjs, app/scripts/deploy-checks.test.mjs
- FOUND commits: 14433e22 (Task 1), 7ee26435 (Task 2 RED), 464a6797 (Task 2 GREEN)
