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

Mark's notes on five rows of his List, read back by the orchestrator and relayed to plan 15-05's continuation (2026-12-06). Each row's note is quoted whole, with the time the row was resolved; "In chat" lines are what Mark said in chat and not on the row. Mark's local time is UTC-5. No line names an email address or an account id, so none is replaced with `<removed>`. User agents are kept: they are the evidence. The orchestrator's read-back abbreviates the second paste of `check-spike-mac` ("rest identical to the first paste"); that is quoted as it came.

Rows `check-spike-iphone-tab` and `check-spike-iphone-home-screen` were not run: **not observed, phone work deferred.** Mark's standing deferral of 2026-11-27 stood for Phase 15.

### check-spike-mac (Safari on the Mac), resolved 2026-12-06T22:17:16Z

```text
{
  "pings": [
    { "time": "2026-12-06T22:13:34.967Z", "type": "basic", "status": 404, "redirected": false }
  ],
  "visibility": [],
  "time": "2026-12-06T22:13:31.149Z",
  "host": "try.sprinkl.es",
  "standalone": false,
  "displayModeStandalone": false,
  "userAgent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15",
  "platform": "MacIntel",
  "maxTouchPoints": 0,
  "vendor": "Apple Computer, Inc.",
  "storage": { "present": true, "persisted": false },
  "worker": { "present": true, "controller": true,
    "registration": { "scope": "https://try.sprinkl.es/", "active": "activated", "waiting": null, "installing": null } },
  "persistAsk": { "time": "2026-12-06T22:13:18.887Z", "before": false, "answer": false, "after": false },
  "update": { "time": "2026-12-06T22:13:31.112Z", "result": "resolved" },
  "manifest": { "time": "2026-12-06T22:13:39.321Z", "controlled": true, "type": "basic", "status": 200, "contentType": "application/manifest+json" }
}

{
  "pings": [
    { "time": "2026-12-06T22:13:34.967Z", "type": "basic", "status": 404, "redirected": false },
    { "time": "2026-12-06T22:15:38.103Z", "error": { "name": "TypeError", "message": "Load failed" } }
  ],
  "visibility": [
    { "time": "2026-12-06T22:15:16.908Z", "state": "hidden" },
    { "time": "2026-12-06T22:15:33.485Z", "state": "visible" }
  ],
  ... (rest identical to the first paste: same time 22:13:31.149Z, worker controller true, persistAsk false/false/false, update resolved, manifest 200 controlled)
}
Pass.
```

Steps 1 to 4 and 7 have no separate written result; Mark wrote "Pass." against the row's pass rule.

### check-spike-ipad-tab (Safari on the iPad), resolved 2026-12-06T22:22:46Z

```text
{
  "pings": [
    { "time": "2026-12-06T22:19:46.286Z", "type": "basic", "status": 404, "redirected": false }
  ],
  "visibility": [],
  "time": "2026-12-06T22:19:37.579Z",
  "host": "try.sprinkl.es",
  "standalone": false,
  "displayModeStandalone": false,
  "userAgent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15",
  "platform": "MacIntel",
  "maxTouchPoints": 5,
  "vendor": "Apple Computer, Inc.",
  "storage": { "present": true, "persisted": false },
  "worker": { "present": true, "controller": true,
    "registration": { "scope": "https://try.sprinkl.es/", "active": "activated", "waiting": null, "installing": null } },
  "persistAsk": { "time": "2026-12-06T22:19:02.187Z", "before": false, "answer": false, "after": false },
  "update": { "time": "2026-12-06T22:19:37.488Z", "result": "resolved" },
  "manifest": { "time": "2026-12-06T22:19:53.631Z", "controlled": true, "type": "basic", "status": 200, "contentType": "application/manifest+json" }
}
```

In chat (about 23:48Z, after the row was resolved): step 8 (every try.sprinkl.es tab closed, Airplane Mode on, a new tab to try.sprinkl.es): "Sprinkles, with recipes". Steps 1 to 4 have no written result on the row.

### check-spike-ipad-home-screen (the iPad, Home Screen), resolved 2026-12-06T22:50:28Z

```text
{
  "pings": [
    { "time": "2026-12-06T22:25:26.704Z", "type": "basic", "status": 404, "redirected": false }
  ],
  "visibility": [],
  "time": "2026-12-06T22:25:24.161Z",
  "host": "try.sprinkl.es",
  "standalone": true,
  "displayModeStandalone": false,
  "userAgent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15",
  "platform": "MacIntel",
  "maxTouchPoints": 5,
  "vendor": "Apple Computer, Inc.",
  "storage": { "present": true, "persisted": true },
  "worker": { "present": true, "controller": false,
    "registration": { "scope": "https://try.sprinkl.es/", "active": "activated", "waiting": null, "installing": null } },
  "register": { "time": "2026-12-06T22:25:05.680Z", "state": "activating", "outcome": "registered" },
  "persistAsk": { "time": "2026-12-06T22:25:18.666Z", "before": false, "answer": true, "after": true },
  "update": { "time": "2026-12-06T22:25:24.060Z", "result": "resolved" },
  "manifest": { "time": "2026-12-06T22:25:29.905Z", "controlled": false, "type": "basic", "status": 200, "contentType": "application/manifest+json" }
}
5. Dec 6 2026, 5:26 PM
6. Sign-in Page inside the app
7. a code was asked for
pass.
```

"5:26 PM" is 22:26Z, the start of the 20-minute wait. In chat (about 23:48Z, after the row was resolved): step 8 (Sprinkles opened from the Home Screen in Airplane Mode): "Sprinkles, with recipes". The paste is the probe app's, the separate Home Screen app; Sprinkles' own app has no readout. Steps 1 to 4 have no written result beyond the paste.

### check-spike-run-out (the iPad, a Safari tab), resolved 2026-12-06T23:16:49Z

Marked failed by Mark ("Fail."). Quoted as it stands; not redone.

```text
5:51 pm
3. {
  "pings": [
    { "time": "2026-12-06T23:12:16.009Z", "type": "opaqueredirect", "status": 0, "redirected": false }
  ],
  "visibility": [
    { "time": "2026-12-06T22:52:22.282Z", "state": "hidden" },
    { "time": "2026-12-06T23:12:08.041Z", "state": "visible" }
  ],
  "time": "2026-12-06T23:12:21.276Z",
  "host": "try.sprinkl.es",
  "standalone": false,
  "displayModeStandalone": false,
  "userAgent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15",
  "platform": "MacIntel",
  "maxTouchPoints": 5,
  "vendor": "Apple Computer, Inc.",
  "storage": { "present": true, "persisted": false },
  "worker": { "present": true, "controller": true,
    "registration": { "scope": "https://try.sprinkl.es/", "active": "activated", "waiting": null, "installing": null } },
  "update": { "time": "2026-12-06T23:12:21.217Z", "result": "error",
    "error": { "name": "SecurityError", "message": "Script https://try.sprinkl.es/sw.js load failed" } }
}
4. Privacy page showed without login
5. No sign-in page just the probe with no sign-in
8. {
  "pings": [],
  "visibility": [
    { "time": "2026-12-06T23:14:29.995Z", "state": "hidden" },
    { "time": "2026-12-06T23:15:14.609Z", "state": "visible" }
  ],
  "time": "2026-12-06T23:14:11.680Z",
  "host": "try.sprinkl.es",
  "standalone": false,
  "displayModeStandalone": false,
  "userAgent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15",
  "platform": "MacIntel",
  "maxTouchPoints": 5,
  "vendor": "Apple Computer, Inc.",
  "storage": { "present": true, "persisted": false },
  "worker": { "present": true, "controller": true,
    "registration": { "scope": "https://try.sprinkl.es/", "active": "activated", "waiting": null, "installing": null } }
}
Fail.
```

"5:51 pm" is 22:51Z, the start of the 20-minute wait. Step 6: no sign-in page showed, so no sign-in happened and the spike session was left expired. Step 8's paste has no pings: the Ping in Airplane Mode did not record. In chat (about 23:48Z): how step 5's address was opened: "Typed it in full, Go." (the whole address including `?after=1`, not a Safari suggestion or Switch to Tab). Also in chat: pasting from the iPad trips up Mark's List when the page is open on several screens, which is how this row's note was briefly wiped; the orchestrator restored it from the earlier read (row version 11), and the text above is that version.

### check-spike-revoke (Zero Trust on the Mac, then the iPad), resolved 2026-12-06T23:43:47Z

Done after `check-spike-run-out`, with the spike session already expired (no sign-in happened at its step 6).

```text
{
  "pings": [
    { "time": "2026-12-06T23:41:30.669Z", "type": "opaqueredirect", "status": 0, "redirected": false }
  ],
  "visibility": [
    { "time": "2026-12-06T23:25:59.726Z", "state": "hidden" },
    { "time": "2026-12-06T23:41:25.061Z", "state": "visible" }
  ],
  "time": "2026-12-06T23:41:35.858Z",
  "host": "try.sprinkl.es",
  "standalone": false,
  "displayModeStandalone": false,
  "userAgent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15",
  "platform": "MacIntel",
  "maxTouchPoints": 5,
  "vendor": "Apple Computer, Inc.",
  "storage": { "present": true, "persisted": false },
  "worker": { "present": true, "controller": true,
    "registration": { "scope": "https://try.sprinkl.es/", "active": "activated", "waiting": null, "installing": null } },
  "update": { "time": "2026-12-06T23:41:35.713Z", "result": "error",
    "error": { "name": "SecurityError", "message": "Script https://try.sprinkl.es/sw.js load failed" } }
}
4. The app opened to the home without asking
5. The app opened to the home without asking

Pass.
```

Step 1 (the revoke) was done on the "Sprinkles spike" application only, per the orchestrator's walk-through in chat; Mark reported no other revoke. Step 4 is try.sprinkl.es; step 5 is https://sprinkl.es/ (production stayed signed in).

## Findings

Each finding says what was seen, on which device and context, and when (UTC). What the runs did not show is written "not observed". Nothing here is a guess at a cause unless it says it is one. The iPhone's findings all read: **not observed, phone work deferred.**

### The login inside a Home Screen app on the iPad and on the iPhone, and whether it returns to the app

**iPad, Sprinkles' own Home Screen app, 2026-12-06, about 22:46Z to 22:50Z (`check-spike-ipad-home-screen`, steps 5 to 7).** Seen: Sprinkles was added to the Home Screen from a Safari tab, left unopened for the 20 minutes Mark timed from 22:26Z, then opened. Mark wrote "Sign-in Page inside the app" (step 6) and "a code was asked for" (step 7), and marked the row "pass.". That pass is against the row's rule: a sign-in page inside the app, and a return to Sprinkles inside it. Mark wrote no separate line for where step 7 landed; the return rests on his "pass.". In chat (about 23:48Z) he reported that, opened from the Home Screen in Airplane Mode, Sprinkles opened "with recipes" (step 8).

What this does not show: whether the app would have asked for a sign-in without the wait. The iPad's Safari tab had signed in at about 22:19Z, so the app asking again shows it did not carry a session that was still valid, but not why: a separate store for the app, or a session that had ended. Whether iPadOS carries Safari's cookies into a new Home Screen app is not observed. The icon's name (step 1) was not written, and neither was whether the probe's own app asked for a sign-in (step 2).

**The probe's separate Home Screen app, iPad, 22:25Z:** `standalone` true, `persisted` false before and true after the request (see the storage finding), a registered worker that was not yet controlling the page that registered it, Ping `basic` 404, the manifest read 200. It shows a Home Screen context's answers only; the login is read from Sprinkles' own app above.

**iPhone:** not observed, phone work deferred.

### A worker update after the session has run out

**iPad Safari tab, 2026-12-06, 23:12:21Z (`check-spike-run-out`, step 3), 53 minutes after the 22:19Z sign-in on a 15-minute session.** The Ping 5 seconds earlier had returned `opaqueredirect` (the session had run out). Check for update then returned `result: "error"`, `SecurityError`, "Script https://try.sprinkl.es/sw.js load failed". In the same read the page was still controlled (`controller: true`) and the registration still held an `active` "activated" worker with nothing waiting or installing. Mark's next steps agree: `/privacy` "showed without login" (step 4; an app route, answered by this device's copy), and the second read at 23:14:11Z shows the same registration and controller.

Seen again at 23:41:35Z (`check-spike-revoke`): the same error and the same registration, controller true.

So an update after the session ran out fails with an error and leaves the old worker in place and serving. Not observed: a new build waiting behind a run-out session (plan 15-10 does that across two spike deploys), and the Mac or iPhone doing the same.

### The login's return path never answered with the app page

**Not observed.** The check for this, `check-spike-run-out` step 5 (`https://try.sprinkl.es/assets/probe?after=1` in a new tab, an address that is neither an app route nor in the precache), was to show a sign-in page and then return to that address. It did not show one: between the reads at 23:12Z and 23:14Z Mark wrote "No sign-in page just the probe with no sign-in", typed the address "in full, Go" (per his chat note), and marked the row "Fail.". No sign-in happened at step 6, so the return to the address asked for was not exercised, and the return leg of SIGN-04 was not observed.

What the sign-ins that did happen show: each began at `/` (Mac, iPad tab, the iPad's Home Screen app) and each came back to Sprinkles at `/`, which is the app page by design, so none tests a return to a non-app address. None of them ran with the worker already installed on that device, since the worker is installed by the first load after the sign-in. The worker's rule that `/cdn-cgi/` is never the app page is proven only by the local walks (the offline walk, `WALK PASS 96 checks`; the parity test in `app/sw/routes.test.js`), not on real Access.

Why no sign-in page showed at step 5, as far as the evidence goes (executor's reading of the built worker, the build the spike runs: its hashed script `assets/index-fV3S4jR2.js` is the one the deploy's outside check named):

- Ruled out: the worker answering the address from its own copy. Its precache holds `index.html`, `manifest.webmanifest`, one font and three hashed files under `assets/` (the workbox-window chunk, the script, the stylesheet); no `probe`, `probe.html` or `probe?after=1`. Its navigation route answers only an address whose first path part is not `assets`, `fonts`, `api` or `cdn-cgi` (`app/sw/routes.js`), so `/assets/probe` is not one. The precache ignores only `utm_` and `fbclid` parameters and adds `.html` to a clean address, and `/assets/probe.html` is not in the list. The request therefore went to the network.
- Ruled out, as far as the row shows: an earlier copy of this address. Nothing earlier in the run names it (the earlier probe tab was `/assets/probe`, a different address).
- Not ruled out, and not shown: Access answering the navigation without a login page. Research Q5 says an application session that has run out while the team's own session lasts is re-issued without a sign-in page, and the iPad's Safari had signed in at 22:19Z. The Ping uses `redirect: 'manual'`, which can only show that a redirect happened (`opaqueredirect`), not where it ended. The probe does not record its own `location.href` or the response, so a re-issued session and any other answer cannot be told apart from what was pasted. No cause is asserted.

### The manifest loading behind the login

The probe's network read (`/manifest.webmanifest?probe=<time>`, which the precache cannot match), after sign-in, with a session valid: status **200**, type `basic`, content type `application/manifest+json`, on the Mac Safari tab (22:13:39Z, controlled true), the iPad Safari tab (22:19:53Z, controlled true) and the iPad probe's Home Screen app (22:25:29Z, controlled false). Those are page-script reads that send the session.

The browser's own manifest load (what the Home Screen icon's name and standalone opening show): Mark wrote nothing on `check-spike-ipad-home-screen` step 1 (the icon named Sprinkles). The probe app reported `standalone: true`, so the probe's Home Screen app opened standalone; for Sprinkles' app, standalone opening and the icon's name are **not observed**. The manifest behind a run-out session: not observed (Read manifest was not pressed at run-out). iPhone: not observed, phone work deferred.

### What a script request receives after the session has run out on iPad Safari, and whether it can be told from offline (for SIGN-04)

`fetch('/api/ping', { redirect: 'manual', cache: 'no-store' })`, side by side:

| Case | Device and time | Answer |
|------|-----------------|--------|
| session valid | Mac 22:13:34Z, iPad tab 22:19:46Z, iPad Home Screen probe app 22:25:26Z | `basic`, status 404 (the Worker's own not-found, reached through the login) |
| session run out (about 53 minutes after the sign-in) | iPad Safari tab 23:12:16Z | `opaqueredirect`, status 0, `redirected` false |
| after the spike application's own Revoke existing tokens | iPad Safari tab 23:41:30Z | `opaqueredirect`, status 0, `redirected` false |
| offline | Mac Safari tab, Wi-Fi off, 22:15:38Z | thrown `TypeError`, "Load failed" (no response) |
| offline | iPad Safari tab, Airplane Mode | **not observed**: the `check-spike-run-out` step 8 paste holds no ping entry |

What follows. After the run-out, a script request gets a redirect answer, not a response with a body and not a thrown error (research assumption A1 holds for this iPad). That differs from a connection failure, which on the Mac threw a `TypeError`; so a script can tell a run-out session from being offline (the `opaqueredirect` answer against the thrown error), seen on the Mac for the offline half and on the iPad for the run-out half, and not seen offline on the iPad.

Whether a revoke differs from a run-out: **not shown.** The revoke ran against an already-expired spike session (no sign-in at run-out step 6), so the two Pings are the same state with the same answer. The row shows that the per-application revoke left production signed in (step 5: `https://sprinkl.es/` "opened to the home without asking") and that `try.sprinkl.es/` opened Home from the device's copy (step 4); it does not show a revoke ending a live session.

### What the iPad's Safari tab and Home Screen app say about themselves

Seen on the iPad (all three contexts, 22:19Z to 23:41Z): `platform` "MacIntel", `userAgent` "Macintosh; Intel Mac OS X 10_15_7 ... Version/27.2", `maxTouchPoints` 5, `vendor` "Apple Computer, Inc.". The Mac Safari tab read `maxTouchPoints` 0. So the iPad reports itself as a Mac and only `maxTouchPoints` tells them apart, as research assumption A2 expected, and `standalone` is false in the iPad's tab and true in the probe's Home Screen app (`displayModeStandalone` false in both). Not observed: any third-party iOS browser, and the iPhone.

### Whether asking to keep storage lifts Safari's seven-day removal

`navigator.storage.persisted()` before and after `persist()`:

| Context | Time | before | `persist()` | after |
|---------|------|--------|-------------|-------|
| Mac Safari tab | 22:13:18Z | false | false | false |
| iPad Safari tab | 22:19:02Z | false | false | false |
| iPad Home Screen (the probe's app) | 22:25:18Z | false | true | true |

Later reads in the iPad tab (23:12Z, 23:14Z, 23:41Z) say `persisted` false. So Safari refused the request in a tab on both devices, and granted it in a Home Screen app. Whether a granted request lifts the seven-day removal: **not observed** (it needs a week without use; no tab was ever granted here, so the question has no case in a tab), and the seven-day removal itself was not observed either. The storage line's Safari-tab state stays as sketch 020's README says. Sprinkles' own Home Screen app's `persisted()` is not read (the probe's app was). iPhone: not observed, phone work deferred.

### The plugin's option names with Vite 8

Executor's reading from plan 15-01, `vite-plugin-pwa` 2.0.0 with Vite 8: every option name research Q1 listed exists in the installed package (`dist/index.d.ts`, `types/index.d.ts`): `strategies: 'generateSW' | 'injectManifest'`, `srcDir`, `filename`, `registerType: 'prompt' | 'autoUpdate'`, `injectRegister: 'inline' | 'script' | 'script-defer' | 'auto' | null | false`, `useCredentials`, `injectManifest.globPatterns`, and the register options `immediate`, `onNeedRefresh`, `onNeedReload`, `onRegisteredSW`, `onRegisterError` (plus `onOfflineReady`, `onRegistered`). The build prints `Building sw/sw.js service worker ("es" format)` and registers `new Workbox('/sw.js', { scope: '/', type: 'classic' })`; the output is one bundle with no import or export, so a classic worker loads it in WebKit and Chrome (proven by the offline walk, `WALK PASS 96 checks`).

## D-04

D-04's branch: if the login does not complete inside a Home Screen app, the phase still ships the offline shell, the offer and the storage line, the Home Screen advice is held back, and decision 12 is reopened with the evidence.

- **iPad: the login completed inside Sprinkles' own Home Screen app and returned to Sprinkles inside it.** A sign-in page showed inside the app, a code was asked for, and Mark's pass against the row's rule (back in Sprinkles inside the app) stands; the app then opened with its recipes with no connection (Mark in chat). This was exercised, not carried: the app asked for the sign-in. See Findings, "The login inside a Home Screen app".
- **iPhone: not observed, phone work deferred.** Mark's deferral of 2026-11-27 stood for Phase 15; rows `check-spike-iphone-tab` and `check-spike-iphone-home-screen` were never written to his List.

**Determination: D-04's branch does not apply on this evidence.** No device observed failed. The determination rests on the iPad alone: one device, one run, and the iPhone is unobserved. What it leaves open: whether the first open needs the wait, the sign-in's return to an address other than `/`, and a session that runs out while the app is open (the run-out check was made in a Safari tab, where the typed address showed no sign-in page and the cause is not shown). The recommended option on `decide-home-screen-advice` is therefore `advise`, with that limit stated on the row. If Mark lifts the phone deferral later, the iPhone rows can still be run against the spike host before it is removed; that is his choice, not this plan's.

## Decision 12

Rows: `decide-home-screen-advice` (row 14 of 15-device-checks.md) and `decide-manifest-and-icon` (row 15). Both are answered by Mark on his List, on the spike's evidence above (Findings and D-04), and the answers are quoted below by plan 15-06.

Answer: Mark answered both rows on his List, read back by the orchestrator and relayed to plan 15-06's continuation (recorded 2026-12-07T00:00:25Z). He wrote no words on either row; there is no note on either.

- `decide-home-screen-advice`: **`advise`**, resolved 2026-12-06T23:58:40.171Z. The option he chose reads: "Advise it: build the advice on Home's foot and the policy page, iPad and iPhone, with these words, the two proposed sentences included, and any change you write; to change or drop either, say so in your answer." He wrote no change, so the words are the row's as proposed.
- `decide-manifest-and-icon`: **`as-proposed`**, resolved 2026-12-06T23:59:10.335Z. The option he chose reads: "Sprinkles, white, no icon in this phase; an icon is drawn in a later design round." He wrote no words, so the manifest and its test stay as built.

Outcome: implemented

Plan 15-09 runs and builds the advice with the words under "Words that ship"; the phase's OFFL-03 stands as written in REQUIREMENTS.md. The advice rests on the iPad alone, as the row said: the iPhone was not tried (phone work deferred), so its words are the proposed ones from D-16, built on Mark's `advise` and not on a device reading. The manifest answer changes nothing in the build, and plan 15-09 does not wait for an icon.

What each answer leads to (one outcome each):

| Row | Answer | Outcome | What follows |
|-----|--------|---------|--------------|
| `decide-home-screen-advice` | `advise` | implemented | Plan 15-09 builds the advice, with the words under "Words that ship". |
| `decide-home-screen-advice` | `hold` | accepted scope change | OFFL-03 takes the wording Mark approved in his answer (D-04). Plan 15-09 is skipped and plan 15-06 writes its skip record. |
| `decide-home-screen-advice` | `require` | blocked pending design | Nothing is built for it in this phase. The orchestrator raises a design round and a gap plan. OFFL-03 stays unmet and the phase cannot be accepted until that work is built, unless Mark's answer moves that part of OFFL-03 to a later phase, which is then an approved scope change. Plan 15-09 is skipped and plan 15-06 writes its skip record. |
| `decide-manifest-and-icon` | `as-proposed` | no change | The manifest stays as built: Sprinkles, white, no icon. |
| `decide-manifest-and-icon` | `change-words` | no change to the plan | Plan 15-06 Task 3 puts Mark's values in `app/vite.config.js` and `app/tests/pwa-config.test.js`. |
| `decide-manifest-and-icon` | `icon-first` | waiting for an icon | Plan 15-09 waits until Sid's icon is drawn and approved; the orchestrator raises it. |

### Words that ship

Decision 12 is `advise` (resolved 2026-12-06T23:58:40.171Z), with no words written. The advice ships exactly as row 14 proposed it; **no sentence changed**.

What Mark answered on each proposed sentence: nothing, and his chosen option names both as included ("the two proposed sentences included, and any change you write; to change or drop either, say so in your answer"). With no change written, both ship as proposed:

- The sentence on clearing website data (the carried-forward rule in 15-CONTEXT): kept as proposed. It ships as its own paragraph after the closing sentence on the iPad and after the step on the iPhone.
- The iPad's narrow-window sentence: kept as proposed. It shows on the iPad only in a window narrower than 724 points, before the steps.

The iPad advice, as it will be built:

- Title: Add Sprinkles to Home Screen
- Sentence: "A Home Screen app is not cleared after a week without use. It starts with its own copy, holding only the recipes Sprinkles comes with, so bring yours across with a file."
- Narrow window only, before the steps: "In a narrow window the bar leaves out Export and Import. Make this window wider first."
- Step 1, lead "Export.": "In this Safari tab, tap Export in the bar."
- Step 2, lead "Add to Home Screen.": "Tap Share, then View More, then Add to Home Screen. Turn on Open as Web App, then tap Add."
- Step 3, lead "Import.": "Open Sprinkles from the Home Screen, tap Import in the bar, and choose the file you exported."
- Closing sentence: "The Home Screen app and this tab keep separate copies: what you save in one does not show in the other."
- Clearing paragraph, after the closing sentence: "If you clear Sprinkles' website data in Safari's settings, this tab's copy goes with it, and Sprinkles needs a connection to open again."

The iPhone advice, as it will be built (D-16: it keeps the Add to Home Screen step and leaves out Export and Import; no closing sentence and no narrow-window sentence):

- Title: Add Sprinkles to Home Screen
- Sentence: "A Home Screen app is not cleared after a week without use. It starts with its own copy, holding only the recipes Sprinkles comes with, and this tab keeps its own."
- Step, lead "Add to Home Screen.": "Tap the Page Menu button, then Share. Scroll down and tap Add to Home Screen. Turn on Open as Web App, then tap Add."
- Clearing paragraph, after the step: "If you clear Sprinkles' website data in Safari's settings, this tab's copy goes with it, and Sprinkles needs a connection to open again."

The same words once more for plan 15-09 to copy, each step's lead keeping its trailing full stop as the board and the policy page carry it:

<!-- words-that-ship:start -->
```json
{
  "ipad": {
    "title": "Add Sprinkles to Home Screen",
    "sentence": "A Home Screen app is not cleared after a week without use. It starts with its own copy, holding only the recipes Sprinkles comes with, so bring yours across with a file.",
    "steps": [
      { "lead": "Export.", "text": "In this Safari tab, tap Export in the bar." },
      { "lead": "Add to Home Screen.", "text": "Tap Share, then View More, then Add to Home Screen. Turn on Open as Web App, then tap Add." },
      { "lead": "Import.", "text": "Open Sprinkles from the Home Screen, tap Import in the bar, and choose the file you exported." }
    ],
    "closing": "The Home Screen app and this tab keep separate copies: what you save in one does not show in the other.",
    "clearing": "If you clear Sprinkles' website data in Safari's settings, this tab's copy goes with it, and Sprinkles needs a connection to open again.",
    "narrow": "In a narrow window the bar leaves out Export and Import. Make this window wider first."
  },
  "iphone": {
    "title": "Add Sprinkles to Home Screen",
    "sentence": "A Home Screen app is not cleared after a week without use. It starts with its own copy, holding only the recipes Sprinkles comes with, and this tab keeps its own.",
    "steps": [
      { "lead": "Add to Home Screen.", "text": "Tap the Page Menu button, then Share. Scroll down and tap Add to Home Screen. Turn on Open as Web App, then tap Add." }
    ],
    "closing": null,
    "clearing": "If you clear Sprinkles' website data in Safari's settings, this tab's copy goes with it, and Sprinkles needs a connection to open again.",
    "narrow": null
  }
}
```
<!-- words-that-ship:end -->

## Teardown

Not yet run.
