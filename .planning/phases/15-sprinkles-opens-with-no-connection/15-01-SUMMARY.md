---
phase: 15-sprinkles-opens-with-no-connection
plan: 01
subsystem: infra
tags: [service-worker, workbox, vite-plugin-pwa, cloudflare-worker, offline, playwright]

requires:
  - phase: 14-the-hosted-address-behind-the-login
    provides: the Worker (app/worker/index.js, namesFile), wrangler.jsonc, the 14 walk's scratch-site pattern
provides:
  - a hand-written service worker (app/sw/sw.js) built through vite-plugin-pwa 2.0.0 in injectManifest mode, with the manifest
  - isAppRoute and precacheGuard (app/sw/routes.js), the route rule and the login-page guard
  - startNewBuildWatch(registerSW), subscribeNewBuild, newBuildSnapshot (app/src/offline/newBuild.js), the one owner of the worker's lifecycle in the page
  - the Worker's never-an-app-route list (api, cdn-cgi) and its no-cache rules for sw.js, the manifest, /index.html and HTML
  - 15-offline-walk.mjs, the offline walk in WebKit and Chrome (WALK PASS 96 checks)
affects: [15-02, 15-04, 15-05, 15-07, 15-08, 15-09, 15-12]

actuals:
  tokens: 12900
  tasks: 3
  commits: 3
plan_head_before: d870b3f83ecdc325ab3b8750a6fc2eb6b1b0d7c4
plan_head_after: 664f20e6a9d0bc5301873053203d4c011fdf844c

tech-stack:
  added: [vite-plugin-pwa 2.0.0, workbox-build 7.4.1, workbox-precaching 7.4.1, workbox-routing 7.4.1, workbox-window 7.4.1]
  patterns:
    - "Worker source lives in app/sw/, outside app/src, so the no-network-call scan under app/src is untouched"
    - "Two copies of the route rule (Worker one file, worker one module) held equal by a parity sweep, not shared code"
    - "A framework-free store with no import (newBuild.js) takes registerSW as an argument, so no test needs an alias"

key-files:
  created:
    - app/sw/sw.js
    - app/sw/routes.js
    - app/sw/routes.test.js
    - app/src/offline/newBuild.js
    - app/src/offline/newBuild.test.js
    - app/tests/pwa-config.test.js
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs
  modified:
    - app/package.json
    - app/package-lock.json
    - app/vite.config.js
    - app/src/main.jsx
    - app/worker/index.js
    - app/worker/index.test.js

key-decisions:
  - "Registration lives in main.jsx through the vanilla registerSW from virtual:pwa-register, handed to newBuild.js (no React hook, no Vitest alias)"
  - "The installed register.js ignores the update function's argument (updateServiceWorker = async (_reloadPage = true)), so the reviewer's reading was wrong; newBuild.js records the real contract"
  - "Precache is exactly index.html, assets/**/*.{js,css}, fonts/**/*.woff2; the guard treats only the pathname /index.html as the app page"
  - "Parity of isAppRoute with the Worker is a test, because the deploy stages the Worker as one file"

requirements-completed: [OFFL-01]

coverage:
  - id: D1
    description: "After one visit and one reload every one of the 17 router paths opens with the server stopped and reaches the same address and text as online, in Playwright WebKit and Chrome"
    requirement: OFFL-01
    verification:
      - kind: e2e
        ref: "node .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs (WALK PASS 96 checks)"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit and desktop Chrome are not the iPad or the Mac's Safari; device evidence comes from the end-of-phase rows and plan 15-05"
  - id: D2
    description: "A missing file, /api/, /cdn-cgi/access/authorized and /sw.js are never answered with the app page by the worker or the Worker"
    requirement: OFFL-01
    verification:
      - kind: unit
        ref: "app/sw/routes.test.js#parity of isAppRoute with the Worker"
        status: pass
      - kind: e2e
        ref: "15-offline-walk.mjs not answered lines (5 per engine)"
        status: pass
    human_judgment: false
  - id: D3
    description: "precacheGuard refuses a login page, a cross-origin or non-basic answer and HTML in place of a file; a failed install leaves the old worker controlling and serving"
    requirement: OFFL-01
    verification:
      - kind: unit
        ref: "app/sw/routes.test.js#precacheGuard"
        status: pass
      - kind: e2e
        ref: "15-offline-walk.mjs failed install keeps the old worker serving (both engines; fails with the guard removed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The Worker serves sw.js, the manifest and /index.html with no-cache, HTML with no-cache, no-transform, and a 304 passes through"
    verification:
      - kind: unit
        ref: "app/worker/index.test.js#headers"
        status: pass
      - kind: e2e
        ref: "15-offline-walk.mjs header lines against wrangler dev"
        status: pass
    human_judgment: false
  - id: D5
    description: "The plugin options, precache list, manifest colours (equal to --app-background) and the five exact pins are pinned"
    verification:
      - kind: unit
        ref: "app/tests/pwa-config.test.js"
        status: pass
    human_judgment: false

duration: 30min
completed: 2026-12-06
status: complete
---

# Phase 15 Plan 01: The build's service worker and the offline walk Summary

**vite-plugin-pwa 2.0.0 injectManifest worker with a login-page guard and a route rule held equal to the Worker's, proven by a walk that stops the server and reopens all 17 router paths in Playwright WebKit and Chrome (WALK PASS 96 checks)**

**Main is NOT safe to deploy to sprinkl.es after this plan.** The first build with a worker goes to the spike host first (plans 15-04 and 15-05).

**The main checkout's `app/node_modules` needs `npm --prefix app install` after this plan merges**, or Mark's deploy cannot build (five new packages; the lockfile is committed).

## Performance

- **Duration:** about 30 min
- **Completed:** 2026-12-06T17:41Z
- **Tasks:** 3
- **Files modified:** 13 (7 created, 6 modified; 7882 insertions, mostly the lockfile)

## Accomplishments

- The build emits `sw.js` and `manifest.webmanifest` (precache: 6 entries, 918.61 KiB: index.html, the hashed script and stylesheet, a workbox-window chunk, and the font). `index.html` links the manifest with `crossorigin="use-credentials"`.
- `sw.js` is hand-written: `addPlugins` (the guard), `cleanupOutdatedCaches`, `precacheAndRoute`, one navigation route bound to `/index.html` and gated by `isAppRoute`, and the `SKIP_WAITING` message as its only `skipWaiting()`. No claim of open pages, no runtime route, no address, no export.
- `main.jsx` registers the worker once through `startNewBuildWatch(registerSW)` before the store opens; nothing reloads by itself and nothing posts `SKIP_WAITING` (D-08). The literal `app-boot` still appears four times.
- The Worker treats `api` and `cdn-cgi` first segments as file shapes, and serves `/sw.js`, `/manifest.webmanifest` and `/index.html` with `no-cache` (the 307 and a 304 included) and every HTML response with `no-cache, no-transform`. It is still one file with no import; `wrangler.jsonc` and its pin are untouched.
- `15-offline-walk.mjs` ends `WALK PASS 96 checks`: per engine, install and one reload, 17 routes online then offline to the same final address and heading, Home's seeded recipes offline, five refused shapes, the real headers, and the failed-install case.

## Task Commits

1. **Task 1: the build's worker installs on one visit and every route opens with the server stopped** - `a62ba7a5` (feat)
2. **Task 2: login page kept out of the precache, Worker refusing /api/ and /cdn-cgi/, parity sweep** - `efe837f0` (feat)
3. **Task 3: no-cache headers for sw.js, manifest and HTML; plugin options and manifest colours pinned** - `664f20e6` (feat)

**Plan metadata:** the commit that adds this SUMMARY (docs).

TDD note: Task 2 and Task 3 tests were run red before the code (15 and 6 failures respectively), then green.

## Plugin option names as read from the installed package (last item on D-01's spike list)

All of RESEARCH Q1's option names held in vite-plugin-pwa 2.0.0 (`dist/index.d.ts`, `types/index.d.ts`): `strategies: 'generateSW' | 'injectManifest'`, `srcDir`, `filename`, `registerType: 'prompt' | 'autoUpdate'`, `injectRegister: 'inline' | 'script' | 'script-defer' | 'auto' | null | false`, `useCredentials`, `injectManifest.globPatterns`, and the register options `immediate`, `onNeedRefresh`, `onNeedReload`, `onRegisteredSW`, `onRegisterError` (plus `onOfflineReady`, `onRegistered`). The build is settled: injectManifest, `srcDir: 'sw'`, `filename: 'sw.js'`, `registerType: 'prompt'`, `injectRegister: false`, `useCredentials: true`. The build prints `Building sw/sw.js service worker ("es" format)` and the registration is `new Workbox('/sw.js', { scope: '/', type: 'classic' })`; the output is one bundle with no import or export, so a classic worker loads it in WebKit and Chrome (proven by the walk).

**The update function's contract, as the installed `register.js` says (this differs from the reviewer's reading):** `const updateServiceWorker = async (_reloadPage = true) => { await registerPromise; if (!auto) sendSkipWaitingMessage?.() }`. The argument is ignored (underscore name). It does not attach `onNeedReload`; that listener is attached on the `controlling` event inside the waiting prompt, in the same place `onNeedRefresh` is called, and when `onNeedReload` is absent the plugin falls back to `window.location.reload()`. So passing `false` would NOT leave `onNeedReload` unattached in this version. `newBuild.js` records this and still tells plan 15-07 to call it with `true` or no argument, never `false`, so the call reads the same if a later version honours the argument. Plan 15-07 must keep supplying `onNeedReload` (it does, in `startNewBuildWatch`), or the page reloads itself on takeover.

## Files Created/Modified

- `app/sw/sw.js` - the worker
- `app/sw/routes.js` - `isAppRoute`, `precacheGuard`
- `app/sw/routes.test.js` - route rule, guard, parity sweep, sw.js shape (text)
- `app/src/offline/newBuild.js` and `.test.js` - the lifecycle store, tested over a fake `registerSW`
- `app/tests/pwa-config.test.js` - options, precache list, colours, pins
- `app/vite.config.js` - `VitePWA` in injectManifest mode with the manifest (empty icons)
- `app/src/main.jsx` - registration
- `app/worker/index.js`, `index.test.js` - never-app folders and cache rules
- `app/package.json`, `app/package-lock.json` - five exact pins (workbox-window in dependencies)
- `.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs` - the walk

## Decisions Made

- Vanilla `registerSW` in `main.jsx` rather than the React hook; one owner of the lifecycle in `newBuild.js` (plan 15-07 adds the Update sequence there).
- Parity between the two route rules is a test; the Worker stays one file because the deploy stages only `wrangler.jsonc` and `worker/index.js`.
- Worker source in `app/sw/`, outside `app/src`, so `hosting-repo.test.js`'s scan for network calls is unchanged.
- The failed-install case identifies the old worker by object identity within one page session (the script URL is the same for both builds), plus the reload showing the seeded recipes while the server serves a login-like page.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug in the plan's reading] The update function's argument is ignored in the installed package**
- **Found during:** Task 1 (reading `register.js`)
- **Issue:** The plan's truth and the reviewer's reading said `updateSW(false)` leaves `onNeedReload` unattached. The installed 2.0.0 file ignores the argument.
- **Fix:** `newBuild.js`'s header and this SUMMARY state the real contract; the "true or no argument, never false" rule is kept as a precaution.
- **Files modified:** app/src/offline/newBuild.js
- **Committed in:** a62ba7a5

**2. [Rule 3 - Walk robustness] The failed-install case waits for every install attempt to end**
- **Found during:** Task 2 (Chrome run)
- **Issue:** The page's own registration check on reload starts an install attempt of its own; sampling `registration.installing` right after `update()` read it mid-flight in Chrome and reported a false failure.
- **Fix:** the walk waits until no worker is installing before sampling. Mutation check: with `addPlugins` removed from sw.js, the walk fails in both engines (the new install ends `installed`, not `redundant`), so the case does discriminate.
- **Files modified:** 15-offline-walk.mjs
- **Committed in:** efe837f0

**3. [Rule 2 - Verification the plan's headers truth needs] Header checks against the real asset service**
- **Found during:** Task 3
- **Issue:** Worker unit tests use a fake `ASSETS`; the 307 for `/index.html` and the 304 for `/sw.js` are Cloudflare asset-service behaviours the fake only imitates.
- **Fix:** the walk fetches `/sw.js`, `/manifest.webmanifest`, `/index.html` (manual redirect, got 307), a conditional `/sw.js` (got 304) and an app route against `wrangler dev`, and requires the plan's headers.
- **Files modified:** 15-offline-walk.mjs
- **Committed in:** 664f20e6

---

**Total deviations:** 3 (1 plan reading corrected, 1 walk robustness, 1 added verification). **Impact on plan:** none on scope; no files outside the plan's list were touched.

## Issues Encountered

- npm warns that `esbuild`, `fsevents` and `workerd` install scripts are not covered by `allowScripts`; `workerd` and `wrangler dev` still ran (the platform package carries the binary), so nothing was approved or changed.
- The lockfile diff is large (6868 insertions, 1744 deletions) because the workbox tree sorts into the middle of the file; the version lines removed and added are moves, not upgrades.

## Known Stubs

None. `icons: []` in the manifest is intentional: the icon and the manifest's words go to Mark with decision 12 (plan 15-06).

## Threat Flags

None beyond the plan's register: the new surface (a worker and its precache fetches) is the plan's T-15-01 to T-15-05, T-15-33 and is covered by the guard, the route rule, the parity sweep and the walk.

## Verification Results

- `npx vitest run` over the whole app workspace: 158 files, 5488 tests, all passing (baseline 155 files, 5381 tests).
- `binder.test.js`, `hosting-repo.test.js`, `pwa-config.test.js`, `worker/index.test.js`, `sw/routes.test.js`, `newBuild.test.js` pass; `git diff d870b3f8 -- app/wrangler.jsonc app/tests/hosting-repo.test.js` is empty.
- Walk last line: `WALK PASS 96 checks` (webkit: 17 route lines, 17 after-failed-install lines, Home offline, 5 not-answered, failed-install; chrome: the same). Everything is device-unverified: neither Playwright WebKit nor desktop Chrome is the iPad or the Mac's Safari, and the walk runs against `wrangler dev` with no Access in front (the real login is the spike's, plans 15-04 and 15-05).
- All servers started were stopped; no wrangler or workerd process remains.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for 15-02 (the spike host's deploy). 15-07 adds the Update sequence to `newBuild.js` and an update mode to the walk.
- Main is not safe to deploy to sprinkl.es until the spike host has run the first worker build behind the real login.

## Self-Check: PASSED

- Files exist: app/sw/sw.js, app/sw/routes.js, app/sw/routes.test.js, app/src/offline/newBuild.js, app/src/offline/newBuild.test.js, app/tests/pwa-config.test.js, 15-offline-walk.mjs.
- Commits a62ba7a5, efe837f0, 664f20e6 are on the branch.
