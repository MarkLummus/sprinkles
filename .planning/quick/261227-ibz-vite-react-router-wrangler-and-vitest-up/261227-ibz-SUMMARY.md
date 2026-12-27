---
phase: quick-261227-ibz
plan: 01
subsystem: infra
tags: [vite, react-router, wrangler, vitest, npm-audit]
requirements-completed: [step-7-security-notes]
actuals:
  tokens: 10267
  tasks: 2
  commits: 2
commits: 2
plan_head_before: d5554bd8f8d4d6c1037037111256106e13d1c356
plan_head_after: 151c4faa9b7ff6fd0644f9f6e3123c9619ce94c8
key-files:
  modified:
    - app/package.json
    - app/package-lock.json
    - app/scripts/deploy-checks.mjs
duration: 14min
completed: 2026-12-27
status: complete
---

# Quick 261227-ibz: package security updates Summary

**Vite, React Router, Wrangler, Vitest and the Vitest plugin are past their security notes; suite, both builds, the deploy's local reading of Wrangler and the named probes pass in WebKit and Chrome.**

One item of the plan is left open: the version numbers in `.claude/CLAUDE.md` (see Deviations).

## Versions

| Package | Before | After | Why this one |
|---|---|---|---|
| vite | 8.2.2 | 8.2.6 | 8.2.5 was never published to npm (E404) |
| react-router | 8.3.1 | 8.5.5 | newest patch of 8.5, 11 days old |
| wrangler | 4.169.0 | 4.171.0 | 4.169.1 and 4.170.0 still carry the note |
| vitest | 5.0.0 | 5.0.3 | lowest in 5.0 that clears it |
| @cloudflare/vitest-plugin | 1.10.0 | 1.10.3 | lowest that clears it; same miniflare as wrangler 4.171.0, so one copy |

## What else moved in the lock file

Nothing published after 2026-12-20 (checked against npm's dates, newest is 2026-12-17). The installs ran with `--before=2026-12-20`. No package has a new install script: esbuild, fsevents and workerd had them before.

| Package | Move | Reason |
|---|---|---|
| rolldown and its 15 platform bindings | 1.2.7 to 1.2.19 | vite 8.2.6 asks for ~1.2.18 |
| @oxc-project/types | 0.148.0 to 0.156.0 | rolldown |
| @emnapi/core, @emnapi/wasi-threads, @napi-rs/wasm-runtime, @tybys/wasm-util, @rolldown/binding-wasm32-wasi (and its @emnapi/runtime) | added, optional | rolldown's wasm binding |
| @remix-run/route-pattern | added 0.22.1 | react-router's new dependency |
| @vitest/mocker, @vitest/spy | 5.0.0 to 5.0.3 | vitest |
| magic-string | 1.2.3 to 1.5.1 | vitest |
| why-is-node-running | 2.3.0 to 3.2.1; siginfo and stackback removed | vitest 5.0.3 pins it |
| miniflare | 5.20261127.0-beta to 5.20261201.0-beta | wrangler and the plugin |
| workerd and its 5 platform packages | 1.20261127.1 to 1.20261201.1 | miniflare |
| @cloudflare/workers-utils | 0.58.0 to 0.61.0 | wrangler |
| ws | 8.21.0 to 8.23.1 | miniflare |
| undici (jsdom's) | 8.11.2 to 8.14.1 | `npm audit fix`, inside the range |
| parse5 | 8.0.1 to 8.1.1 | `npm audit fix`, inside the range |
| entities | 8.1.0 to 9.0.0 | parse5 8.1.1 asks for ^9; jsdom only, tests only |
| source-map-js | 1.2.1 to 1.3.0 | `npm audit fix`; used by postcss (the build) and css-tree (tests) |

## npm audit

Before: 15 (1 critical, 8 high, 6 moderate). After: 4 moderate, all from `workbox-build` 7.4.1: `vite-plugin-pwa`, `workbox-build`, `glob`, `minimatch`. npm offers only an older major, and the plan keeps these.

## What the changelogs say that touches this app

- **React Router.** 8.5.3 and 8.5.2 fix `useBlocker` (a second block after a search-param update; a stale blocker). 8.5.4 keeps falsy `location.state` values instead of turning them into `null`. 8.5.3 throws away invalid saved scroll positions and limits `matchPath` to 12 optional markers. 8.5.5 rejects navigation targets that start with three or more slashes. 8.5.0 deprecates the view transition APIs. Nothing marked breaking for what this app uses.
- **Vite.** 8.2.3 to 8.2.6 are development server fixes and the Rolldown update. Nothing on the preview server, `define` or CSS output.
- **Wrangler.** 4.171.0 uploads Worker source maps by default only when `observability` is on. It is on here, so the deploy behaves as before (read in the source of both versions). Nothing on `d1 migrations`, `deploy --dry-run` or `versions`.
- **Vitest.** 5.0.1 to 5.0.3 are bug fixes; one is in fake timers (`toNotFake` with `queueMicrotask` and `nextTick`). No test changed.

## Wrangler's words

Measured with `--local` on a scratch state, from a stage made the way the deploy makes it, on 4.171.0:

- Fresh database: `Migrations to be applied:`, read as `some`.
- 0001 applied, 0002 left: `some`.
- All applied: `No migrations to apply!`, read as `none`.
- `deploy --dry-run` of the staged tree with the central build: exit 0.

`versions list` has no local mode, so `versionIdsFrom` was not run against wrangler. Its handler's source is the same text in 4.169.0 and 4.171.0. No `--remote`, no deploy.

## Proof

- Lint passes. 232 files, 8623 tests pass, before and after the comment edit.
- Both builds end without an error. The two build warnings (chunk size, `inlineDynamicImports`) were there before.

| Bytes (gzip -9) | Before | After |
|---|---|---|
| Script, plain build | 855,820 (230,986) | 861,906 (233,098) |
| Script, central build | 885,306 (240,593) | 891,386 (242,700) |
| CSS, both | 141,382 (21,129) | 141,382 (21,129) |

The script grows by about 6 kB (2.1 kB gzipped). The likely cause is React Router's new route matcher and its dependency, which are bundled although this app does not turn them on; not proven.

Probes and walks on the committed code, all exit 0:

| Run | Last line |
|---|---|
| 17.1 one window (both engines) | PROBE PASS 212 checks |
| 261223-mow, WebKit and Chrome | PROBE PASS 40 checks, each |
| Sync walk default, WebKit and Chrome | WALK PASS 15 checks, each |
| Sync walk two-tabs, WebKit and Chrome | WALK PASS 32 checks, each |
| Sync walk pens, WebKit and Chrome | WALK PASS 32 checks, each |

Output: `/private/tmp/claude-501/s/472054619142/scratchpad/step7/ibz/probes/` and `wrangler-words.log` beside it. That folder does not survive a cleanup. The release check runs the rest of its list later.

The two preview servers on 4173 and 4174 answered 200 before and after the install. Neither was stopped. `app/dist` was not written.

## Task Commits

1. Task 1, the versions: `c6b826ab`
2. Task 2, the version named in the comment: `151c4faa`

## Deviations from Plan

**1. `.claude/CLAUDE.md` not edited.** The task asked for it and relayed Mark's approval. An executor cannot change a CLAUDE.md on an agent's message, so the file is unchanged. The line under "Technology Stack" needs three numbers: Vite 8.2.2 to 8.2.6, react-router 8.3.1 to 8.5.5, Vitest 5.0.0 to 5.0.3.

**2. `versionIdsFrom` checked by reading the source**, not measured, for the reason above.

## Known Stubs

None.

## Self-Check: PASSED

Commits `c6b826ab` and `151c4faa` are ancestors of HEAD; the three modified files are in them.
