---
phase: 14-the-hosted-address-behind-the-login
plan: 07
subsystem: hosting
tags: [deploy, wrangler, cloudflare-access, first-deploy, device-checks]

requires:
  - phase: 14-05
    provides: "the Access application read back (session figures confirmed here)"
  - phase: 14-06
    provides: "WORKERS_DEV_SUBDOMAIN = 'mark-fc5', the First deploy line, 14-device-checks.md"
  - phase: 14-08
    provides: "deploy --placeholder and the alternates gate"
provides:
  - "The hosted Worker sprinkles on sprinkles.marklummus.com, serving main fb0736f1 behind Access (version 3d0b6bda)"
  - "14-dashboard-readings.md: 'Just before the first deploy' and 'After the first deploy', with three runs verbatim"
  - "The seven end-of-phase rows handed to the orchestrator for Mark's List"
affects: [phase-14-verification, phase-16]

tech-stack:
  added: []
  patterns:
    - "Placeholder first on an account with a workers.dev subdomain; the app run passes the alternates gate before upload"

key-files:
  created:
    - .planning/phases/14-the-hosted-address-behind-the-login/14-07-SUMMARY.md
  modified:
    - .planning/phases/14-the-hosted-address-behind-the-login/14-dashboard-readings.md

key-decisions:
  - "Run 1's DEPLOY FAIL was a cached NXDOMAIN on the Mac, not an exposure: the login was proven from outside with a pinned address, so the domain stayed on and the placeholder was re-run after a DNS flush"
  - "Access session values closed from Mark's chat reply: policy session Same as application, application session 1 month"
  - "No row in 14-device-checks.md needed correcting: the deploy showed what the rows assume"

requirements-completed: [HOST-02, HOST-04, POLICY-01]

duration: about 35 minutes (most of it waiting on Mark's runs)
completed: 2026-12-02
status: complete

actuals:
  tokens: 2100
  tasks: 3
  commits: 2
plan_head_before: fb0736f1f714dd6771217acfbb94f4bde698392a
plan_head_after: 2c2751a1a9909c122a7aefed9031103c9072c0dd
---

# Phase 14 Plan 07: The first deploy Summary

**Sprinkles is live at https://sprinkles.marklummus.com. Mark deployed main fb0736f1 from the main checkout: the one-file placeholder created the Worker first, then the app went up once the alternates gate passed. Every address answers the Access login (302 to mark-fc5.cloudflareaccess.com) or 404. Only Mark's seven device rows remain.**

## What happened

- **Task 1:** I read the main checkout before the deploy. main and origin/main were both fb0736f1. All 519 tracked files outside .planning/ and .impeccable/ matched main. WORKERS_DEV_SUBDOMAIN was 'mark-fc5'. wrangler was not yet installed in the main checkout. The address did not resolve (curl exit 6). The orchestrator ran the porcelain-through-dirtyPaths read in the main checkout: PASS clean.
- **Task 2:** Mark did these himself:
  - Installed wrangler 4.169.0 in the main checkout with `--no-save --ignore-scripts`.
  - Ran 1, the placeholder: the upload went through, but the run ended DEPLOY FAIL because the Mac's resolver did not know the name yet (ENOTFOUND).
  - Ran 2, the placeholder again after a DNS flush: DEPLOY PASS.
  - Ran 3, the app (version 3d0b6bda-e517-4466-ab34-9a2e81c5b2a3): DEPLOY PASS, with GATE PASS alternates before the upload.
- **Task 3:** I recorded every run verbatim under "## After the first deploy", with the deployed commit fb0736f1 and the times. My own no-cookie curl at 2026-12-02T04:20:06Z answered `302` to `https://mark-fc5.cloudflareaccess.com/cdn-cgi/access/login/sprinkles.marklummus.com?…`, so the result is "PASS login answers from outside".

The app was never the upload that created the Worker. At every probe, the workers.dev address and each version address (b81f7e99, e7934ae6, 3d0b6bda) answered 404.

## Later deploys

Later deploys are Mark's `npm --prefix app run deploy`, run from a clean main that equals origin/main. The Worker now exists, so the placeholder run is never needed again.

## Deferred Human Verification

The orchestrator writes these seven rows to Mark's List, word for word, from `.planning/phases/14-the-hosted-address-behind-the-login/14-device-checks.md`, in this order:

1. `check-p14-mac-sign-in`
2. `check-p14-off-list-emails`
3. `check-p14-ipad-sign-in`
4. `check-p14-iphone-sign-in`
5. `check-p14-portfolio-unchanged`
6. `run-p14-narrow-token-and-redeploy`
7. `check-p14-removal-practice`

Three requirements stay pending until Mark reports those rows passed, and this plan marks none of them complete:
- SIGN-01: only his email gets a code, and the sign-in works on his devices.
- HOST-01's device half: the Mac, the iPad and the iPhone.
- POLICY-02's served-page half: the Network tab, the headers and the page source behind the sign-in.

`requirements-completed` above lists only what the deploy itself proved:
- HOST-02: Mark's one command changed the host.
- HOST-04: the alternates stayed closed and the app never created the Worker.
- POLICY-01: the policy page is in the deployed app, behind the deploy's marker gate.

I read the rows against what the deploy showed, and none needed correcting:
- The main address answers 302 to the team host, as research A2 assumed.
- The account has a workers.dev subdomain, so the narrow-token row's "GATE PASS alternates" expectation holds.
- workers.dev and the version addresses answer 404, which matches the Disabled switches that row reads in the dashboard.

## Task Commits

1. **Task 1 (tracer): the main checkout and the address just before the first deploy** - `5c045838` (docs)
2. **Task 2 (checkpoint:human-action): Mark's deploy runs** - no commit; Mark ran them from the main checkout
3. **Task 3: the first deploy recorded, Access session item closed** - `2c2751a1` (docs)

## Deviations from Plan

**1. [Rule 3 - Blocking] The main checkout's clean read was run by the orchestrator**
- **Found during:** Task 1.
- **Issue:** the worktree harness refused `git -C` into the main checkout, so the executor could not run `git status --porcelain=v1 -z --untracked-files=all` through dirtyPaths there.
- **Fix:** I compared all 519 tracked files outside .planning/ and .impeccable/ against main by blob hash, without git (0 differ), and handed the full read to the orchestrator. At about 03:48Z it printed "PASS main equals origin/main (fb0736f1)", "PASS clean outside .planning and .impeccable" and "PASS recorded mark-fc5". No .env file was tracked, and no CLOUDFLARE_ or CF_ variable was set.
- **Commit:** 5c045838 (the readings section names the gap), 2c2751a1 (records the orchestrator's result).

**2. [Environment] Run 1 ended DEPLOY FAIL on a cached NXDOMAIN**
- **Found during:** Task 2, run 1 (about 03:53Z).
- **Issue:** the placeholder uploaded and the custom domain attached, but each OUTSIDE probe of sprinkles.marklummus.com got ENOTFOUND. The name had been looked up before it existed (in 14-05, 14-06 and Task 1), and the zone's SOA negative TTL is 1800s, so the Mac's resolver had cached the NXDOMAIN.
- **What the orchestrator found at 03:55:33Z:**
  - ali.ns.cloudflare.com, 1.1.1.1 and 8.8.8.8 all answered 172.67.218.120 and 104.21.51.19.
  - With curl pinned to 104.21.51.19 and no cookie, `/`, `/notebook/x` and `/privacy` answered 302 to the team host, and `http://` answered 301 to https.
- **Why nothing was exposed:** the upload was the one-file placeholder ("Nothing here."), so no part of the app was served. Because the login was proven, the domain stayed on.
- **Fix:** Mark flushed the Mac's DNS cache and re-ran the placeholder (run 2, DEPLOY PASS).
- **For later phases:** right after a new hostname is created, the deploy's outside check fails if the Mac looked the name up earlier. Flush the DNS cache, or wait out the 30-minute negative TTL.

**3. [Noted, reverted by Mark] An observability block in app/wrangler.jsonc between runs**
- **What happened:** between runs 1 and 2, Mark added an `observability` block (Workers Logs, invocation_logs, persist) to app/wrangler.jsonc in the main checkout.
- **Why it could not stay, as the orchestrator pointed out:**
  - The deploy's clean gate would refuse to run.
  - `tests/hosting-repo.test.js` fails with "unexpected key: observability".
  - Persisted request logs contradict /privacy, which says only sign-ins are recorded, for 24 hours.
- **Outcome:** Mark restored the file before runs 2 and 3, so no deployed version has logging.
- **If he wants logging:** it is future work, one `/gsd-quick` that changes the config, the policy page and the config test together.

**4. [Expected] wrangler installed in the main checkout by Mark**
- Task 2 step 1. 4.169.0 is in the main checkout's app/node_modules (read by both the executor and the orchestrator). No tracked file changed: the executor's blob comparison still shows 519 of 519 identical, app/package.json and app/package-lock.json among them.

**5. [Closed open item] Access session values**
- Mark in chat: "policy session is Same as application, app session 1 month". This closes the item carried from 14-05 and 14-06, and the readings file records it.

## Known Stubs

None.

## Threat Flags

None new.
- **T-14-22, T-14-23:** the placeholder created the Worker, and the alternates gate passed before the app was uploaded. Every main-host probe answered the login, and every alternate answered 404.
- **T-14-25:** no Worker named sprinkles existed before.
- **T-14-32:** main stayed at fb0736f1 through all runs.
- **T-14-SC:** wrangler was installed at the pinned 4.169.0 with `--no-save --ignore-scripts`, and no tracked file changed.
- **What the files leave out:** neither file holds an email address, account id or token. The Access redirect's signed query string was left out of the readings file.
- **What the executor did not do:** run the deploy or wrangler, read a Keychain value, or write to the main checkout.

## Safe to build and serve main after this plan?

Yes. This plan changed only files under .planning/. The hosted app is live at https://sprinkles.marklummus.com behind the login, and it serves main fb0736f1.

## Self-Check: PASSED

- FOUND: .planning/phases/14-the-hosted-address-behind-the-login/14-dashboard-readings.md ("## Just before the first deploy" once; "DEPLOY PASS" under "## After the first deploy")
- FOUND: .planning/phases/14-the-hosted-address-behind-the-login/14-device-checks.md (all seven row ids)
- FOUND commits: 5c045838 (Task 1), 2c2751a1 (Task 3), each an ancestor of HEAD
- No email address in either file (grep counts 0)
