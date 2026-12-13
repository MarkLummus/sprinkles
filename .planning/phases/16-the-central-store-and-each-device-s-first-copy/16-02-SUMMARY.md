---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 02
subsystem: infra
tags: [npm, jose, cloudflare, vitest, lockfile, package-legitimacy]
status: complete

requires:
  - phase: 15
    provides: wrangler 4.169.0 and vitest 5.0.0 already pinned in app/package.json
provides:
  - jose 6.2.18 as an exact dependency (the Worker's Access token check, SIGN-02)
  - "@cloudflare/vitest-plugin 1.10.0 as an exact devDependency (Worker tests in workerd)"
affects: [16-06, 16-07]

actuals:
  tokens: 600
  tasks: 3
  commits: 1
plan_head_before: 20e6f95942ed675fe50ee30524aee8093e43cb87
plan_head_after: 64f388209c5cf06a6e26080aaf2929d87e32702e

tech-stack:
  added: [jose 6.2.18, "@cloudflare/vitest-plugin 1.10.0", zod 4.6.6 (transitive), cjs-module-lexer 1.2.3 (transitive)]
  patterns: ["lockfile-only install from inside app/, proven by npm ci --ignore-scripts in a scratch folder"]

key-files:
  modified: [app/package.json, app/package-lock.json]

key-decisions:
  - "Both packages pinned exact at the versions Mark checked on npmjs.com, not at the latest tag"

requirements-completed: [SIGN-02]

duration: 10min
completed: 2026-12-13
---

# Phase 16 Plan 02: Pin jose and the Workers Vitest plugin Summary

jose 6.2.18 (dependency) and @cloudflare/vitest-plugin 1.10.0 (devDependency) are pinned exact in `app/package.json` and `app/package-lock.json`, after Mark approved both on npmjs.com; nothing already locked moved and no added entry has an install script.

## Tasks

| Task | Name | Result | Commit |
| ---- | ---- | ------ | ------ |
| 1 | Mark checks both packages (checkpoint:human-verify, blocking-human) | Approved by Mark (relayed by the orchestrator). No file changed, no commit. | none |
| 2 | Record the two exact pins, proven in a scratch install | Done. Every check in the task's verify passed. | 64f38820 |
| 3 | The main checkout's app/node_modules gains both packages (checkpoint:human-action) | Not performed by this executor. The orchestrator runs the one install command in the main checkout after the other wave 1 executors return (Mark answered "Sarge runs it"). Pending its check, see below. | none |

## npm view captures (Task 1 verify, read before installing)

- `jose@6.2.18`: no `scripts` field at all; `repository.url` is `git+https://github.com/panva/jose.git`. No preinstall, install or postinstall.
- `@cloudflare/vitest-plugin@1.10.0`: scripts are `dev`, `test`, `build`, `test:ci`, `capnp:rtti`, `check:type` only. No preinstall, install or postinstall. `repository.url` is `git+https://github.com/cloudflare/workers-sdk.git`. `peerDependencies` is `vitest ^4.1.0 || ^5.0.0`, which accepts vitest 5.0.0.
- The plugin has no wrangler peer, so the wrangler half of Task 2's stop rule checked nothing. wrangler 4.169.0 is already a devDependency from before this plan; its range was not tested against the plugin because the plugin declares none.

## Task 2 results

Run from inside `app/` (`npm install --package-lock-only --save-exact jose@6.2.18`, then `--save-dev --save-exact @cloudflare/vitest-plugin@1.10.0`). The task's verify printed:

- `PASS pins`
- `PASS direct dependencies: the two added, none changed` (against 38c7c158)
- `PASS lockfile nothing moved`
- `PASS no install script in 4 added`
- `PASS jose imports` and the plugin present, after `npm ci --ignore-scripts` in a scratch folder
- `test -e app/node_modules/jose` exits 1 in this worktree (no node_modules created, as the acceptance criterion requires)

Lockfile entries added: 4. They are `@cloudflare/vitest-plugin` 1.10.0, `jose` 6.2.18, `zod` 4.6.6 and `cjs-module-lexer` 1.2.3. The diff is 46 insertions, no deletions (2 in package.json, 44 in the lockfile).

npm printed its install-scripts warning during `--package-lock-only` for esbuild 0.28.2, fsevents 2.3.3 and workerd 1.20261127.1. All three were already in the lockfile at 38c7c158, so they are not entries this plan added and nothing here ran them.

## Task 3: pending, for the orchestrator

Run after the other wave 1 executors have returned and no suite is running (every worktree reaches packages through this folder), after this plan's branch has been merged so the main checkout holds the new `app/package.json` and lockfile:

```
cd /Users/mark/Documents/projects/sprinkles/app && npm install --no-save --ignore-scripts jose@6.2.18 @cloudflare/vitest-plugin@1.10.0
```

Expect npm to report packages added and no error. Then run the plan's Task 3 verification command from the main checkout (it reads `git worktree list`, checks both package.json files exist under the main checkout's `app/node_modules`, checks `git status --porcelain -- app/package.json app/package-lock.json` is empty there, and compares every package the lockfile gained, against 38c7c158's lockfile, with the version installed). It must print `PASS installed matches lock for 4 added`. If it prints `FAIL installed differs from lock <names>`, run in the main checkout's `app/` `npm install --no-save --ignore-scripts <name>@<locked version>` for each name, versions as listed above, and re-run the check.

## Deviations from Plan

None. The plan was executed as written; Task 3 is handed to the orchestrator as the plan and Mark's answer direct.

## Known Stubs

None.

## Threat Flags

None. Both packages are the registry-to-app boundary the plan's threat model already names (T-16-03, T-16-04, T-16-SC), and each is mitigated as planned.

## Notes for the orchestrator

The dist build is unchanged in behaviour (no src import of either package), so it stays as safe to deploy as main was.

## Self-Check: PASSED

- app/package.json and app/package-lock.json modified and committed: FOUND
- commit 64f38820 is an ancestor of HEAD: FOUND
