---
phase: 15-sprinkles-opens-with-no-connection
plan: 02
subsystem: infra
tags: [cloudflare-worker, wrangler, deploy, spike, service-worker, probe]

requires:
  - phase: 15-sprinkles-opens-with-no-connection
    provides: "plan 15-01's build with sw.js and manifest.webmanifest, isAppRoute (app/sw/routes.js)"
  - phase: 14-the-hosted-address-behind-the-login
    provides: "runDeploy and its gates, deploy-checks.mjs, wrangler.jsonc"
provides:
  - "runDeploy's site seam (default production) and node app/scripts/deploy-spike.mjs, the spike host's deploy to try.sprinkl.es as sprinkles-spike"
  - "app/wrangler.spike.jsonc, the spike Worker's config"
  - "scanDist requireWorker: no non-placeholder deploy ships without sw.js precaching index.html and every /assets/ file it names"
  - "outsideTargets with workerName, www, extraPaths, and /sw.js and /manifest.webmanifest behind the login"
  - "app/spike/probe.html, the device probe, staged as assets/probe.html and opened at /assets/probe"
affects: [15-04, 15-05, 15-11]

actuals:
  tokens: 11000
  tasks: 3
  commits: 3
plan_head_before: e53b6b52b0b40b35fe8ca6a01cf44153db576544
plan_head_after: 66ff876d2fbc24e372faf48c14e2c36331e341f4

tech-stack:
  added: []
  patterns:
    - "A deploy names its own Worker, command, Keychain item and config through one site object; the default is production"
    - "Files the deploy stages into dist come from the gated commit with git show, read before the build so a missing one stops at STAGE"
    - "A probe page is tested by running its inline script against a fake window, document, navigator and fetch"

key-files:
  created:
    - app/scripts/deploy-spike.mjs
    - app/scripts/deploy-spike.test.mjs
    - app/wrangler.spike.jsonc
    - app/spike/probe.html
    - app/spike/probe.test.js
  modified:
    - app/scripts/deploy.mjs
    - app/scripts/deploy.test.mjs
    - app/scripts/deploy-checks.mjs
    - app/scripts/deploy-checks.test.mjs

key-decisions:
  - "Every production gate stays for the spike (main, clean, origin, suite): the spike build is main's, so a spike deploy needs main pushed"
  - "The precache url form is read from a real build and matched as a quoted url key with a quoted value and its closing quote, so assets/a.js.map is never taken for assets/a.js"
  - "The placeholder run takes no extraDist file: it stays one fixed page"
  - "extraDist files are read with git show at STAGE (before the build, which empties dist) and written into dist after the build"
  - "The probe's results script uses note, not status, as its page variable: a global var status collides with window.status in a browser"

requirements-completed: [OFFL-01, OFFL-03]

coverage:
  - id: D1
    description: "node app/scripts/deploy-spike.mjs drives the real runDeploy with the spike's site under every production gate, with its own Keychain item, Worker name, config and probe, and never touches sprinkl.es"
    requirement: OFFL-03
    verification:
      - kind: unit
        ref: "app/scripts/deploy.test.mjs#the spike site"
        status: pass
      - kind: unit
        ref: "app/scripts/deploy-spike.test.mjs"
        status: pass
    human_judgment: true
    rationale: "No real deploy was run (never deployed by this plan); the first real spike deploy is plan 15-04's, behind Mark's token and Access application"
  - id: D2
    description: "The staged spike site (wrangler.spike.jsonc beside worker/index.js and a scratch build) passes wrangler deploy --dry-run with no Cloudflare credential"
    requirement: OFFL-03
    verification:
      - kind: other
        ref: "wrangler deploy --dry-run in the scratch spike-site, CLOUDFLARE_ variables unset (exit 0, 'dry-run: exiting now')"
        status: pass
    human_judgment: false
  - id: D3
    description: "Both deploys fail at DIST unless sw.js is in the build and precaches index.html and every /assets/ file index.html names; the placeholder is exempt; the outside check covers /sw.js and /manifest.webmanifest"
    requirement: OFFL-01
    verification:
      - kind: unit
        ref: "app/scripts/deploy-checks.test.mjs#requireWorker"
        status: pass
      - kind: unit
        ref: "app/scripts/deploy.test.mjs#a build without sw.js stops at DIST"
        status: pass
      - kind: other
        ref: "scanDist with requireWorker over the real scratch build: [] with sw.js, one problem without"
        status: pass
    human_judgment: false
  - id: D4
    description: "The probe page reads every spike value on one page, copies them with one button, appends each Ping, reads the manifest off the precache, and names no outside address"
    requirement: OFFL-03
    verification:
      - kind: unit
        ref: "app/spike/probe.test.js"
        status: pass
      - kind: automated_ui
        ref: "probe.html served locally in Playwright WebKit: pings appended, manifest, persist and update read, Copied. (scratch run, no page error)"
        status: pass
    human_judgment: true
    rationale: "What the probe reads on Mark's iPad and Home Screen app is device evidence; Playwright WebKit on the Mac is not the device"

duration: 14min
completed: 2026-12-06
status: complete
---

# Phase 15 Plan 02: The spike host's deploy and the device probe Summary

**runDeploy gains a site seam (default production) so deploy-spike.mjs ships the gated main commit to try.sprinkl.es as sprinkles-spike under every production gate, both deploys now refuse a build without a precaching sw.js, and a device probe page is staged only into the spike's build**

**Main is NOT safe to deploy to sprinkl.es after this wave.** Plan 15-01's worker has not yet run on the spike host behind the real login, and the production deploy now also requires `sw.js` in the build.

## Performance

- **Duration:** about 14 min
- **Started:** 2026-12-06T17:36Z
- **Completed:** 2026-12-06T17:51Z
- **Tasks:** 3
- **Files modified:** 9 (5 created, 4 modified)

## Accomplishments

- `runDeploy` takes a `site` (config file, Worker name, command, Keychain item, www, extra paths, extra dist files) whose default is production; every existing deploy test passes unchanged except the pinned outside-target lists that Task 2 changed on purpose.
- `deploy-spike.mjs` (`SPIKE_HOST`, `SPIKE_SITE`) runs the same gates, suite, DIST, DIGEST, RECHECK and outside check for `try.sprinkl.es`, reading `sprinkles-spike-cloudflare-api-token`. Every hint (alternates gate, three dashboard lines) names the site's own Worker and command; a test fails a spike run that prints the production Worker path or placeholder command.
- A config, Worker or probe missing from the gated commit stops at STAGE, naming the commit path (`STAGE FAIL app/spike/probe.html is not in commit ...`), before anything is built; the production STAGE FAIL line now names the commit path too.
- `scanDist({ requireWorker })`: the build must hold `sw.js` precaching `index.html` and every `/assets/` file `index.html` names (script, stylesheet, modulepreload). The placeholder is exempt. Checked against the real scratch build: clean with `sw.js`, one problem without.
- The outside check adds `/sw.js` and `/manifest.webmanifest` to the main paths (five main paths by default); the spike's list has no www target, names `sprinkles-spike` in its workers.dev addresses, and covers `/assets/probe`.
- `app/spike/probe.html` reads the device and storage, worker registration and state, update, Ping (appended to a list), a manifest read with a `?probe=<time>` query the precache cannot match, a visibility log, and copies the JSON with one button. Tested by running its script against a fake page and in Playwright WebKit.

## Dry run and precache form

`wrangler deploy --dry-run` of the staged spike site (`wrangler.spike.jsonc` as `wrangler.jsonc`, `worker/index.js`, a symlinked scratch build as `dist`) with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` unset, exit 0. Last lines:

```
✨ Read 10 files from the assets directory .../sprinkles-15/spike-site/dist
Total Upload: 1.72 KiB / gzip: 0.80 KiB
Your Worker has access to the following bindings:
env.ASSETS         Assets
--dry-run: exiting now.
```

The precache url form in the built `sw.js` (read from a real build, not assumed): a JSON array with quoted keys and urls with no leading slash, e.g. `[{"revision":"a5964205...","url":"index.html"},{"revision":null,"url":"assets/index-fV3S4jR2.js"},{"revision":null,"url":"assets/index-D2OiopE3.css"},{"revision":"568bb37d...","url":"fonts/caveat-regular.woff2"},{"revision":"ebf1eb9c...","url":"manifest.webmanifest"}]`. `index.html` names the script, the stylesheet and the manifest link; the workbox-window chunk is precached but not named by `index.html`.

## Task Commits

1. **Task 1: deploy-spike.mjs drives the real runDeploy with the spike's site; the staged spike site dry-runs** - `ff5e81c5` (feat, tracer)
2. **Task 2: both deploys require the worker in the build and check sw.js and the manifest behind the login** - `57f60d79` (feat; tests written and run red first: 11 and 7 failures, then green)
3. **Task 3: the device probe page, staged only into the spike's build** - `66ff876d` (feat; the test file was run red against the missing page first)

**Plan metadata:** the commit that adds this SUMMARY (docs).

## Files Created/Modified

- `app/scripts/deploy.mjs` - the site seam, extra dist files, requireWorker, site-named hints
- `app/scripts/deploy-checks.mjs` - `outsideTargets` parameters and worker paths, `scanDist` worker requirement
- `app/scripts/deploy-spike.mjs` - `SPIKE_HOST`, `SPIKE_SITE`, the spike's command
- `app/wrangler.spike.jsonc` - sprinkles-spike on try.sprinkl.es, workers.dev and previews off
- `app/spike/probe.html` - the probe
- tests: `deploy.test.mjs`, `deploy-checks.test.mjs`, `deploy-spike.test.mjs`, `spike/probe.test.js`

## Decisions Made

- Every production gate stays for the spike, so a spike deploy needs main pushed (the structural choice the plan surfaced; nothing was loosened).
- The placeholder takes no extra dist file: it is the upload that creates the Worker and stays one fixed page.
- The extra files are read at STAGE so a missing one stops before the build, and written after it (the build empties dist).
- Production's `app/wrangler.jsonc` and `app/tests/hosting-repo.test.js` are untouched.

## Deviations from Plan

None - plan executed exactly as written. Two readings the plan left open were settled and are listed under Decisions Made (placeholder takes no probe; extra files read at STAGE and written after the build). A global `var status` in the probe would have collided with `window.status` in a real browser; the page variable is `note`, found while reading the script, before any run.

**Total deviations:** 0 auto-fixed.

## Issues Encountered

None. `wrangler` printed its telemetry notice and an update notice in the dry run; nothing was sent with a credential (none was set).

## Authentication Gates

None. No Keychain item was read or created and nothing was deployed; no server was left running (the probe check's local server and the WebKit instance were closed by the script).

## Known Stubs

None.

## Threat Flags

None beyond the plan's register (T-15-06 to T-15-09, T-15-34 to T-15-36, T-15-SC). The probe sends nothing and reads no cookie or store; the spike token is read at run time from its own Keychain item and is never written.

## User Setup Required

None in this plan. Plan 15-04 asks Mark to create the Keychain item `sprinkles-spike-cloudflare-api-token`, the Access application for try.sprinkl.es, and the token; until then `node app/scripts/deploy-spike.mjs` stops at the Keychain gate.

## Verification Results

- `npx vitest run` over the app workspace: 164 files, 5601 tests, all passing (baseline after wave 1: 162 files, 5540 tests).
- `deploy.test.mjs`, `deploy-checks.test.mjs`, `deploy-spike.test.mjs`, `probe.test.js`, `hosting-repo.test.js` pass; `app/wrangler.jsonc` and `app/tests/hosting-repo.test.js` have no diff.
- Task 1 acceptance greps: `site.configFile` 1, `'try.sprinkl.es'` 1, `"sprinkles-spike"` 1, `to: 'assets/probe.html'` 1, production dashboard path outside comments 0, `site.workerName` 5. Task 2: `'/sw.js'` 1, `requireWorker: !placeholder` 1, `requireWorker` in the test file 5. Task 3: `Copy results` 2, `https?://` 0, `redirect: 'manual'` 2.
- Nothing was deployed and no Cloudflare or Keychain call was made.

## Next Phase Readiness

- Ready for 15-04: Mark's token and Access application for try.sprinkl.es, then `node app/scripts/deploy-spike.mjs` from the repo root with main pushed. The probe is at `https://try.sprinkl.es/assets/probe`.
- Main is not safe to deploy to sprinkl.es until the spike has run the first worker build behind the real login.

## Self-Check: PASSED

- Files exist: app/scripts/deploy-spike.mjs, app/scripts/deploy-spike.test.mjs, app/wrangler.spike.jsonc, app/spike/probe.html, app/spike/probe.test.js.
- Commits ff5e81c5, 57f60d79, 66ff876d are on the branch.
