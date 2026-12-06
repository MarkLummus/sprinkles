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

Created by Mark on 2026-12-06 from rows `todo-spike-worker-and-token` and `todo-spike-access` (both written to his List at 2026-12-06T20:17:40Z, both marked done by him).

- The Worker `sprinkles-spike`, with workers.dev and previews off (the first spike deploy replaced its Hello World). Row 4 changed once after it was written: the dashboard now says Create application and asks where the app comes from, so the orchestrator changed the row on Mark's List (version 2, 2026-12-06T20:47:38Z) to "Create application, then Start with Hello World, name it sprinkles-spike, and Deploy", with the line "Expect: never Git, a template or static files". 15-device-checks.md row 4 mirrors that.
- The token, in its own Keychain item (never read or printed).
- An Access application for try.sprinkl.es alone, with a short session; sprinkl.es's application was read back and left alone.

Mark's readings, quoted exactly as he wrote them on the rows:

- `todo-spike-worker-and-token`: "individual workers editor for sprinkles-spike worker\nWorkers Routes Write for sprinkl.es" (the two permissions as the summary showed them; neither names the Worker sprinkles; neither says Admin).
- `todo-spike-access`: "15 minutes".

Session minutes: 15

Plans 15-05 and 15-10 wait 15 plus 5 = 20 minutes from a sign-in time Mark notes.

Mark also saw, loading https://try.sprinkl.es in his browser, the Cloudflare Access login page. He did not sign in, so no service worker was installed in his browser for the spike.

### Outside readings before the device runs (executor's, plan 15-05)

Executor's reading, 2026-12-06T22:00Z, from the Mac that runs the plan: `curl -sS -m 20 -o /dev/null -w '%{http_code} %{redirect_url}'` against each address on `https://try.sprinkl.es`, with no cookie. The redirect address's query string (a key id and a signed hint) is left out here.

| Path | Answer |
|------|--------|
| `/` | 302 to `mark-fc5.cloudflareaccess.com/cdn-cgi/access/login/try.sprinkl.es` |
| `/notebook/x` | 302, the same login |
| `/privacy` | 302, the same login |
| `/sw.js` | 302, the same login |
| `/manifest.webmanifest` | 302, the same login |
| `/assets/probe` | 302, the same login |
| `/assets/probe.html` | 302, the same login |
| `/nope.js` | 302, the same login |
| `/cdn-cgi/access/authorized` | 400, Cloudflare Access's own error page (title "Error", `server: cloudflare`), not the app and not a 200; the path answers a call with no sign-in code |

No path answered 200, and none answered with the app page. Every path the app owns answers the login first.

Probe walk, run again on a fresh scratch build of this plan's base (`ca84f038`, 6 precache entries, 922.29 KiB), executor's reading, 2026-12-06: `15-probe-walk.mjs`, last line `PROBE PASS 15 checks`. The walk covers the probe's buttons, an offline Ping and the probe opening under the worker; it is Playwright WebKit on the Mac, not the iPad, and has no Access in front, so the sign-in, the Home Screen and Airplane Mode are walked only by Mark's rows.

## Deploy

Run by Claude (the orchestrator) from the main checkout at `cf0556a6`, clean outside `.planning/`, after `npm --prefix app install` (decide-spike-deploy-runner; row `run-spike-deploy`). No account id or email appears below; the workers.dev subdomain and the team host are the ones the repo already names.

**Run 1, 2026-12-06 about 20:58Z (orchestrator's reading): DEPLOY FAIL.** Every gate passed, BUILD PASS, DIST PASS. wrangler uploaded `sprinkles-spike` (version `15c312f7-daab-4c97-82ff-197b400fe106`) and attached `try.sprinkl.es` as a custom domain. Then OUTSIDE FAIL ENOTFOUND on all eight try.sprinkl.es addresses (the workers.dev addresses answered 404). Last line: `DEPLOY FAIL: the login could not be proven at https://try.sprinkl.es/`.

Cause, found by the orchestrator: public DNS (1.1.1.1) already had the name. The home router (192.168.1.254) had cached NXDOMAIN with the zone's negative TTL (SOA minimum 1800 s). After that expired (about 21:29Z, 31 minutes) macOS's own cache still held it. Row 6's step 3 and step 4 applied: wait 30 minutes, then Mark ran the DNS flush (`sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder`) at about 21:36Z. Nothing was retried on Mark's behalf before then.

**Run 2, 2026-12-06 about 21:37Z (orchestrator's reading): exit 0, last line `DEPLOY PASS`.** Its lines from the gates on:

```text
GATE PASS args
GATE PASS main
GATE PASS clean
GATE PASS env-files
GATE PASS origin
GATE PASS shell-env
GATE PASS recorded
GATE PASS wrangler
GATE PASS keychain
GATE PASS tests
BUILD PASS
DIST PASS
OUTSIDE PASS https://sprinkles-spike.mark-fc5.workers.dev/ 404
OUTSIDE PASS https://6e82cc29-sprinkles-spike.mark-fc5.workers.dev/ 404
OUTSIDE PASS https://15c312f7-sprinkles-spike.mark-fc5.workers.dev/ 404
GATE PASS alternates
GATE PASS recheck
Uploaded sprinkles-spike (2.32 sec)
Deployed sprinkles-spike triggers (1.20 sec)
  try.sprinkl.es (custom domain)
Current Version ID: 15fae076-b4c2-417d-9f73-5cecb728b555
OUTSIDE PASS https://try.sprinkl.es/ 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS https://try.sprinkl.es/notebook/x 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS https://try.sprinkl.es/privacy 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS https://try.sprinkl.es/sw.js 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS https://try.sprinkl.es/manifest.webmanifest 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS https://try.sprinkl.es/assets/probe 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS https://try.sprinkl.es/assets/index-fV3S4jR2.js 302 -> mark-fc5.cloudflareaccess.com
OUTSIDE PASS http://try.sprinkl.es/ 301 -> try.sprinkl.es
OUTSIDE PASS https://sprinkles-spike.mark-fc5.workers.dev/ 404
OUTSIDE PASS https://6e82cc29-sprinkles-spike.mark-fc5.workers.dev/ 404
OUTSIDE PASS https://15c312f7-sprinkles-spike.mark-fc5.workers.dev/ 404
OUTSIDE PASS https://15fae076-sprinkles-spike.mark-fc5.workers.dev/ 404
DEPLOY PASS
```

The deploy's outside check proved every spike path (the page, an app route, the privacy page, `/sw.js`, the manifest, the probe, a hashed script) answers the login from outside, and the workers.dev addresses answer 404.

**Finding for plan 15-05 (orchestrator's reading):** a new name on this LAN needs about 30 minutes plus a Mac DNS flush before the Mac resolves it; 1.1.1.1 had it at once. The router's cached answer is what holds it first, for the zone's negative TTL of 1800 s; the flush helps only after that has expired. Plan 15-05's iPad and iPhone runs on this Wi-Fi may be affected the same way for any further new name; try.sprinkl.es itself now resolves.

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
