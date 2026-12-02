---
phase: 14-the-hosted-address-behind-the-login
plan: 03
subsystem: hosting
tags: [cloudflare-workers, wrangler, static-assets, routing, no-transform]

requires: []
provides:
  - "app/wrangler.jsonc: one custom domain, workers.dev and preview addresses off, worker-first static assets"
  - "app/worker/index.js: app page for a page request to a path that names no file, 404 for every missing file, no-transform on HTML"
  - "wrangler 4.169.0 exact devDependency of app/ (package.json and lockfile)"
  - "Root .gitignore lines .dev.vars*, .env*, .wrangler/"
  - "14-worker-walk.mjs: the routing table replayed against wrangler dev on a scratch build"
affects: [14-04 deploy command, 14-05 Cloudflare readings, 14-06 human-action install, Phase 16 /api branch]

actuals:
  tokens: 6500
  tasks: 2
  commits: 2
plan_head_before: cdff0dbea5f261b044a7e3d9ed6a890ccec85340
plan_head_after: 8dc3f004

tech-stack:
  added: [wrangler 4.169.0 (dev)]
  patterns: ["Worker-first assets with the Worker's own fallback rule, no SPA mode", "file places (top level, /assets/, /fonts/) decide file versus route, not the last segment's extension", "wrangler lockfile written with --package-lock-only; scratch npm ci proves the pair"]

key-files:
  created:
    - app/wrangler.jsonc
    - app/worker/index.js
    - app/worker/index.test.js
    - app/tests/hosting-repo.test.js
    - .planning/phases/14-the-hosted-address-behind-the-login/14-worker-walk.mjs
  modified:
    - .gitignore
    - app/package.json
    - app/package-lock.json

key-decisions:
  - "A path names a file only when its first segment is assets or fonts, starts with a dot, or it is a single segment with an extension; every other path is an app route, so a dotted record id reloads (T-14-26)"
  - "compatibility_date 2026-11-30 kept: wrangler dev 4.169.0 accepted it"
  - "hosting-repo.test.js pins compatibility_date as well as every other key, as the plan says the values are exactly those of Task 1"

requirements-completed: [HOST-01, HOST-03, HOST-04, HOST-05, POLICY-02]

status: complete
---

# Phase 14 Plan 03: The Worker and its config Summary

**One Worker with static assets for sprinkles.marklummus.com: worker-first, the app page only for a page request that names no file, 404 for every missing file, no-transform on HTML, wrangler 4.169.0 pinned.**

## What was built

- `app/wrangler.jsonc`: exactly research Pattern 2, comment-free. `workers_dev` and `preview_urls` are false, one route with `custom_domain: true`, assets `./dist` bound as `ASSETS` with `run_worker_first: true`. No vars, secrets or SPA handling key.
- `app/worker/index.js`: default export only. `STATIC_FOLDERS = ['assets', 'fonts']`, `namesFile` (decodes the path first, an undecodable path counts as a file), `withNoTransform`. A GET or HEAD with Accept text/html that the asset service answers 404 gets the app page unless the path names a file.
- `.gitignore`: `.dev.vars*`, `.env*`, `.wrangler/` under a Phase 14 comment. No env file is tracked (`git ls-files` count 0).
- `app/package.json` and lockfile: `"wrangler": "4.169.0"`, one added devDependency line plus the comma on the line before it. The lockfile comparison against 4c6ec97f printed `PASS lockfile: earlier entries unchanged, wrangler 4.169.0 added`. Written with `--package-lock-only` from inside app/, so no node_modules folder gained wrangler.
- `app/worker/index.test.js` (38 tests): the routing table over a fake ASSETS binding, a sweep of all 16 routes in `router.jsx` with each param set to `imported.v1`, and a sweep of `assets` plus every folder under `app/public`.
- `app/tests/hosting-repo.test.js` (22 tests): config keys and values, `.gitignore` lines, no network API, no `VITE_` name and no `import.meta.env` read beyond `.DEV` under `app/src`, no outside address in `index.html` or the stylesheets outside comments, and a check-bites test for each rule on a planted fixture. `FoldRow.jsx` passes unchanged.
- `14-worker-walk.mjs`: copies the committed config and Worker into a scratch site under `$TMPDIR/sprinkles-14/walk-site` beside a `dist` symlink, spawns `wrangler dev` (no shell, every CLOUDFLARE_ variable removed, in its own process group), replays 18 requests, stops the child in a finally block (SIGTERM, 5 s, SIGKILL) and checks the port no longer answers.

## Walk output (wrangler 4.169.0, compatibility date 2026-11-30)

```
PASS GET / page 200
PASS GET /notebook/a/b page 200
PASS GET /privacy page 200
PASS HEAD /notebook/a/b page 200
PASS GET /notebook/a/b plain 404
PASS POST /notebook/a/b page 404
PASS GET /assets/index-NOPE.js plain 404
PASS GET /assets/index-NOPE.js navigation 404
PASS GET /nope.png page 404
PASS GET /fonts/nope.woff2 404
PASS GET /assets/index-CpgmQSvk.js 200
PASS GET /notebook/olive-oil-ice-cream/imported.v1 navigation 200
PASS GET /privacy/ page 200
PASS GET /assets/gone navigation 404
PASS GET /assets/index-NOPE.js/ navigation 404
PASS GET /assets/gone%2Ejs navigation 404
PASS GET /fonts/gone navigation 404
PASS GET /nope.png/ page 404
WALK PASS 18 requests
```

Run twice (once against the Task 1 scratch install, once against the scratch `npm ci` of the committed package.json and lockfile). No workerd process remained after either run. wrangler `--version` printed 4.169.0 both times. `wrangler dev` accepted compatibility date 2026-11-30, so it was not changed.

## Test results

Full suite on this worktree: 151 files, 5162 tests, all passing (baseline 149 files, 5102 tests; this plan adds the two files and 60 tests). Mutation check: replacing the single-top-level-file rule with `return false` made the `/nope.png` and `/nope.png/` tests fail, so the table bites.

## Deviations from Plan

None to the plan's behaviour. Three notes:

1. **Tracer and TDD order.** Task 1 is the tracer and committed the Worker first; Task 2's tests were written after it and passed on the first run against it (no failing-test commit exists, because the implementation came from the tracer). The mutation check above is the evidence the tests can fail.
2. **Plan commit ledger.** The persisted `gsd-plan-head-before` ledger file could not be written from the isolated worktree (writes under the shared `.git` directory are refused). `plan_head_before` is the dispatch base cdff0dbe, which the branch check confirmed, and `commits: 2` is `git rev-list --count cdff0dbe..HEAD`.
3. **One flaky full-suite run.** The first full run showed `1 failed | 150 passed`; the three runs after it, and a second pair captured to a file, were all 151 of 151 and 5162 of 5162. The failing test was not identified and none of the new files was involved in the later runs. Likely load from the two other executors running in parallel; recorded here so the orchestrator is not surprised if it recurs.

The worktree had no `app/node_modules`, so a symlink to the main checkout's folder was used to build and run tests, and it was removed before the summary. Nothing was installed into the main checkout.

## Known Stubs

None.

## Threat Flags

None. The Worker reads only method, path and Accept, parses no body and no cookie, and logs nothing (T-14-10).

## Safe to build and serve main after this plan?

Yes. Nothing in the app changes (`FoldRow.jsx`, `transfer.js` and `notebookPaths.js` are untouched), and no deploy command exists yet. The new files sit outside the Vite build input except `app/package.json`, which only gains a devDependency. No deploy, no Cloudflare credential and no network call to Cloudflare happened.

## Self-Check: PASSED

- FOUND: app/wrangler.jsonc, app/worker/index.js, app/worker/index.test.js, app/tests/hosting-repo.test.js, 14-worker-walk.mjs
- FOUND commits: 4c3268be (Task 1), 8dc3f004 (Task 2)
