# Phase 15 spike record

The record of Phase 15's spike (D-01 to D-04): a real build with the worker, run behind the real login on a host that can break without touching sprinkl.es. Written by plans 15-04, 15-05, 15-06, 15-10 and 15-11. Mark's readings are quoted and marked as his; the executor's are marked as the executor's. No email address, account id or token appears anywhere in this file; where Cloudflare printed an account id it is written `<account>`.

## Instrument

Executor's readings, 2026-12-06 (UTC), before any device run.

- Commit the instrument was built from: `0aca4d77` (main's tip when plan 15-04 started, with plans 15-01 and 15-02 merged).
- Plugin: vite-plugin-pwa 2.0.0 in `injectManifest` mode, `srcDir: 'sw'`, `filename: 'sw.js'`, `registerType: 'prompt'`, `injectRegister: false`, `useCredentials: true` (plan 15-01). Option names as read from the installed package: `strategies`, `srcDir`, `filename`, `registerType`, `injectRegister`, `useCredentials`, `injectManifest.globPatterns`, and the register options `immediate`, `onNeedRefresh`, `onNeedReload`, `onRegisteredSW`, `onRegisterError`. The update function's argument is ignored in 2.0.0; `newBuild.js` records the contract.
- Precache: 6 entries (index.html, the hashed script and stylesheet, a workbox-window chunk, the font, the manifest); 918.61 KiB as plan 15-01 printed it, 922.29 KiB in this plan's scratch build (6 entries again).
- Spike deploy: `node app/scripts/deploy-spike.mjs` stages `wrangler.spike.jsonc` as `wrangler.jsonc`, `worker/index.js`, and the build with `app/spike/probe.html` as `assets/probe.html`; every production gate applies (plan 15-02).
- Local walk of the whole spike path short of Cloudflare (`15-probe-walk.mjs`, Playwright WebKit at 1366 by 1024, `wrangler dev` with no CLOUDFLARE_ variable, no Access in front): the app registers the worker; with it controlling, `/assets/probe.html` (redirected) and `/assets/probe` both open the probe and never the app; the probe reads a controller, Register worker settles, Ping appends to its list (each `basic`, status 404), the manifest read reaches the network (status 200, controlled), Copy results copies or selects, and an offline Ping appends an error entry. Last line: `PROBE PASS 15 checks`. This is not the iPad and not the real login.

## Decisions before the spike

Mark's answers on his List, read by the orchestrator and relayed to plan 15-04's continuation (2026-12-06). Mark wrote no note on any of them.

- `decide-spike-token`: **`second-token`.** A second token with Individual Workers Editor on sprinkles-spike and Workers Routes Write on sprinkl.es, in its own Keychain item `sprinkles-spike-cloudflare-api-token`, deleted with the spike host. His deploy token does not change, so `SPIKE_SITE.keychainToken` stays as plan 15-02 wrote it and no code changed.
- `decide-mac-browser`: **`safari`.** Every Mac check in this phase names Safari.
- `decide-clean-pen`: **`accept`.** A recipe-page pen opened with nothing typed comes back closed after Update; the device check is worded "a pen holding ink". No gap plan; plan 15-07's precondition is met.
- `decide-spike-deploy-runner` (a row the orchestrator added, not in this plan's file): Mark chose that **Claude runs the deploys**, the spike's (`node app/scripts/deploy-spike.mjs`, its own Keychain item) and production's (`node app/scripts/deploy.mjs`). Recorded in `.planning/STATE.md` on main as commit `cf0556a6`. It reverses Phase 14 decision 3; D-11 stands (tokens only in the Keychain, never printed, no wrangler login). Mark's hands are needed for the dashboard (the Worker, the token, the Access application) and the device checks only.

Who runs the spike deploy: **Claude (the orchestrator)**, from the main checkout once main is pushed and rows `todo-spike-worker-and-token` and `todo-spike-access` are done. Row `run-spike-deploy` in 15-device-checks.md holds the steps and is not written to Mark's List.

## Spike host

Not yet created.

Session minutes: not yet read.

## Deploy

Not yet run.

## Runs

Not yet run.

## Findings

### The login inside a Home Screen app on the iPad and on the iPhone, and whether it returns to the app

Not yet run.

### A worker update after the session has run out

Not yet run.

### The login's return path never answered with the app page

Not yet run.

### The manifest loading behind the login

Not yet run.

### What a script request receives after the session has run out on iPad Safari, and whether it can be told from offline (for SIGN-04)

Not yet run.

### Whether asking to keep storage lifts Safari's seven-day removal

Not yet run.

### The plugin's option names with Vite 8

Executor's reading from plan 15-01, `vite-plugin-pwa` 2.0.0 with Vite 8: every option name research Q1 listed exists in the installed package (`dist/index.d.ts`, `types/index.d.ts`): `strategies: 'generateSW' | 'injectManifest'`, `srcDir`, `filename`, `registerType: 'prompt' | 'autoUpdate'`, `injectRegister: 'inline' | 'script' | 'script-defer' | 'auto' | null | false`, `useCredentials`, `injectManifest.globPatterns`, and the register options `immediate`, `onNeedRefresh`, `onNeedReload`, `onRegisteredSW`, `onRegisterError` (plus `onOfflineReady`, `onRegistered`). The build prints `Building sw/sw.js service worker ("es" format)` and registers `new Workbox('/sw.js', { scope: '/', type: 'classic' })`; the output is one bundle with no import or export, so a classic worker loads it in WebKit and Chrome (proven by the offline walk, `WALK PASS 96 checks`).

## D-04

Not yet run.

## Decision 12

Not yet run.

## Teardown

Not yet run.
