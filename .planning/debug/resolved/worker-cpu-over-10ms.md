---
status: resolved
trigger: "The data service's highest CPU time was 22.82 ms against the free plan's 10 ms (bug-worker-cpu-over-10ms). Find which request it was (the one-time seeding of 39 records, or the sign-in check on a cold start) and whether it repeats; fix it if it does."
created: 2026-12-14T12:28:37.000Z
updated: 2026-12-14T14:39:39.000Z
---

## Current Focus

status: resolved by Mark's decision on 2026-12-14: no app change. See Resolution.
hypothesis: H2a, confirmed. The first API request an isolate serves pays a cold cost (first use of the D1 binding, jose's first calls and the key fetch, first-call compilation). That takes an ordinary open's GET /api/state past 10 ms of Cloudflare CPU (about 15.5 at 13:29Z) and a device's first copy further (22.82). The orchestrator's point 1 is settled: by the code, 13:24 and 13:28 were /sw.js update checks (asset path), and 13:29 was a reload (a /sw.js check plus the /api/state), as the model predicts (14:10:00 entries). The post-pause candidate is mostly the Mac (burst control, 14:10:00).
bug_class: Bohrbug (deterministic cost per request kind; the unknown is which kind, not whether it is flaky)
known_pattern_candidate: none (knowledge-base.md has no Worker, CPU or D1 entry)
test: done. harness5-burst (two runs): cold after a 90 s wait with a burst 9.27 and 8.95 (without a burst 14.59 and 23.18; no wait about 7.3); warm after a wait with a burst 2.67 and 2.46 (without 3.41 and 9.65; no wait 1.4 to 2.0)
expecting: n/a (waiting on a decision)
next_action: none. Closed. Raise it again when phase 17 is planned, or at once if Invocation Statuses ever shows Exceeded CPU Time Limits.
concurrency_note: at 13:54Z harness4-split runs started 13:53:49Z by the earlier debugger were still running, and that debugger wrote the 13:57:35 Evidence entry after this continuation began. This continuation did not start or kill them, and waited for them to finish before its own runs.
fix_levers_measured_so_far: see the 12:51:30 Evidence entries; best app-code pair (fewer D1 calls plus WebCrypto) cuts a cold open from 7.24 to 5.40 ms and a cold copy from 9.77 to 8.48 ms locally; a 10-record page cuts a cold copy to 7.50 and a warm copy from about 4 to about 2; seed out of global scope saves about 2.3 ms of startup only if Cloudflare charges global scope

## Decision for Mark

Written 2026-12-14T14:11:03Z. Nothing has been changed or deployed.

What we know:
- The data service goes over 10 ms on the first data request after a pause. That was about 15.5 ms when you reloaded the Mac's tab at 13:29, and about 22.8 ms for a device's first copy. Later requests take about 1 to 4 ms in local timing.
- The extra is the service using its data path for the first time: the database link, the sign-in check's code, and code being compiled. It is not the seeding and not your sign-in.
- Cheap requests before it do not take it away. At 13:24 and 13:28 the app only asked for its update file (about 1 ms each). The 13:29 reload then sent the data request that went over.
- Nothing has failed so far. Your reading: 0 errors in 24 hours, a window that holds every request over 10 ms seen so far. Cloudflare says each copy of the service may go over the limit now and then, and that one that goes over "consistently" is stopped. It does not say how often is too often.
- If a request is stopped: on an open you see nothing, and the app works from the device's copy. On a first copy you see "Couldn't finish" with Try again, and nothing on the device changes. No record is at risk today.
- Phase 17 adds a data request when the app opens, comes back online, comes back to the screen, after a save and on Send now. The first one after each pause will pay this cost, so it will happen more often.
- Numbers marked local come from this Mac. Cloudflare's own numbers are about 2.1 to 2.3 times higher.

The options (some can be combined):

A. Accept and watch. RECOMMENDED.
- What: change nothing now. Your reading is in: 0 "Exceeded CPU Time Limits" in 24 hours. Look at the same figure (Workers & Pages, sprinkles, Metrics, Errors, Invocation statuses) now and then.
- Then: decide again when phase 17 is planned, or at once if that figure is ever above 0.
- Numbers: opens stay about 15 ms on Cloudflare, first copies about 23 ms.
- Shows: whether Cloudflare starts stopping any of these requests. Fixes: nothing.
- Cost: no money, no code, no deploy, no privacy change. Only your time for a look now and then.
- Undo: nothing to undo.
- Why this one: nothing has failed, a stop today loses nothing, it keeps the free plan you set (STORE-05), and the choice waits until phase 17, when it starts to matter.

B. Workers Paid plan.
- What: move the account to Workers Paid. The limit per request becomes 30 seconds by default.
- Numbers: at least $5 a month. It includes 10 million requests and 30 million CPU ms a month; your use is far below that, so $5.
- Fixes: the limit, now and for phase 17, with no code. Shows nothing about the cause.
- Cost: $5 a month. STORE-05 and PROJECT.md say free tier, so both would change. No code, no deploy, no privacy change.
- Undo: move back to Free. How soon that takes effect was not checked.

C. Make the service's own work smaller.
- What: one database call per request instead of five; check the sign-in with the built-in crypto instead of the jose library; a copy page of 10 records instead of 200.
- Numbers (local, first request): open 7.24 to 5.40 ms with the first two together; copy 9.77 to 8.48, or 7.50 with the small page. By the same share on Cloudflare: open about 11.6 ms, copy about 19.8 or 17.5. Still over 10.
- Fixes: part of it, not enough on its own.
- Cost: code in the service and its tests, a review, a deploy. The crypto check is new security code that has to be right.
- Undo: revert and deploy.
- Not measured: the open check needs only the sign-in and the version, not the database. A lighter check that skips the database might bring an open under 10 ms. It does nothing for a first copy or for phase 17, which need the database.

D. Load the seed data only when it is needed.
- What: load the 292 KB of seed data only on a new person's first request, not every time the service starts.
- Numbers: start-up 3.4 to 1.2 ms (local).
- Fixes: probably nothing on the chart. The 13:24 request was about 1 ms although it was probably the service's first, so start-up does not seem to be counted.
- Cost: code and a deploy. Undo: revert and deploy.

E. Turn Workers Logs on for a while, to measure.
- What: add the logs setting to wrangler.jsonc and deploy. Read CPU time per request in the dashboard, then remove the setting and deploy again.
- Shows: the CPU time of every request on Cloudflare (whole ms), with its address and result. It would show which requests go over and how often.
- Fixes: nothing.
- Cost: a deploy to turn it on and another to turn it off. The config test and the policy page must change with it.
- Privacy: each log line keeps the address asked for, the request headers, the network address and the country, for 7 days. Cloudflare replaces the sign-in token, the cookie and the email header with REDACTED, but calls this a best guess, and says network addresses can stay. Phases 14 and 16 left logs off because the policy promises no tracking. The free allowance (0.5 GB a day) is far more than needed.
- Undo: a deploy. Lines already kept stay for up to 7 days.

F. Other options found.
- F1. A CPU profile taken on Cloudflare, with no deploy. The dashboard can profile the running service: Worker, Observability, Flamegraph. You would bring the tab forward, start a 30-second capture, then reload the tab. It shows where the first data request spends its time on Cloudflare's machines, and it holds code names, not your requests. Not known: whether it works on the Free plan. Only worth doing if you want C.
- F2. Drop or delay the open check. Today it only tells a device that it is behind. Without it, an open stays under the limit. Phase 17 needs data requests at the same moments, though, so this only moves the cost.
- F3. Trust Cloudflare Access and skip the service's own sign-in check. This saves about as much as C's crypto change (about 1.5 to 2 ms local). The security trade-off: the service would believe whatever email a request names. Today Access guards the whole address, so only signed-in requests arrive. But if one setting ever changed (a bypass rule, a path left out, the workers.dev address turned on), anyone could read anyone's records by naming an email. Cloudflare advises checking the token in the service. Not advised.

Combinations that make sense:
- A with F1, or A with E: watch, and measure if you want the detail.
- B is complete on its own. C can still follow later, for headroom.
- C with the lighter open check might keep opens under 10 ms on the free plan. First copies stay over.
- D adds nothing to any of them. F3 is not advised with any of them.

## Symptoms

expected: Every request to the data service (the Worker behind /api) uses under 10 ms of CPU, the free plan's allowance for one request. Phase 16 planned on that (16-RECORD.md, assumptions A5 and A1).
actual: Mark read the Cloudflare dashboard on 2026-12-14 (Workers and Pages, sprinkles, Metrics): "highest CPU time: 22.82ms, rows written: 114". Nothing failed: every device got its copy, and the central store holds 39 records for one maker with its sequence at 39.
errors: None seen. No request is known to have been stopped by Cloudflare.
timeline: First reading after phase 16's deploy and device checks on 2026-12-14. The service did not exist before phase 16.
reproduction: Not known. The figure is the dashboard's maximum over its window and was not broken down by request. Candidates named so far, neither measured: (a) the one request that seeded the store with 39 records on the first sign-in, which never runs again for that maker (114 rows written fits one seeding, each record also writing its index); (b) the sign-in check on a cold start (fetching and importing the login's keys, verifying the token), which would repeat on every cold start.

## Known facts

- Phase 16 is complete and deployed. Worker code: app/worker/api.js, app/worker/auth.js, app/worker/seed.js. Worker tests run in workerd as *.workers.test.js.
- The update pattern for a change to a record's shape is in .planning/notes/2026-12-13-update-pattern.md.
- Mark's List row bug-worker-cpu-over-10ms holds the bug; run-debug-worker-cpu is the row for this session.

## Limits on this session

- The debugger and any agent it starts never deploy, never run wrangler with --remote, never run app/scripts/cf.mjs or deploy.mjs, never read the Keychain, never send anything to the Cloudflare account, and never install a package. The orchestrator runs any account command; ask for it at a checkpoint and say exactly what reading is wanted.
- The dashboard can only be read by Mark. Ask him for a specific reading at a checkpoint (which page, which figure, which time window), one at a time.
- Local workerd timings are not Cloudflare CPU time. A local measurement can rank the candidates; it cannot prove the 22.82 ms.
- A fix under app/ is allowed in this session only when the cause is shown to repeat on ordinary requests. If the cost is the one-time seeding only, report it and change nothing.
- No personal detail (email, account id, token) in any file; the repository is public.

## Evidence

- timestamp: 2026-12-14T12:31:10.000Z
  checked: app/worker/index.js, api.js, auth.js, seed.js, seed.generated.js, wrangler.jsonc
  found: Every /api request runs jose jwtVerify (createRemoteJWKSet is built once per isolate, so the certs fetch and key import happen once per cold isolate), then D1 reads (central_meta, maker, seed_rev). seed.generated.js is 292,669 bytes and is imported at module scope (index.js -> api.js -> seed.js), so it is parsed and evaluated on every isolate start. assets.run_worker_first is true, so every asset request also runs the Worker and any request kind can be the one that starts an isolate. No observability block in wrangler.jsonc, so Workers Logs (per-invocation CPU) are off.
  implication: Four candidates, not two. (a) the one-time seeding batch; (b) the sign-in check on a cold isolate; (c) /api/copy, which returns the maker's whole copy; (d) isolate startup (global scope), if Cloudflare counts it in the first request's CPU time.

- timestamp: 2026-12-14T12:31:10.000Z
  checked: app/src/central/client.js, firstCopy.js, deviceState.js, ui/FirstCopyPanel.jsx
  found: A joined device calls GET /api/state once on every app open (checkOnOpen). Each device's first copy calls GET /api/copy?after=0&limit=200, so all 39 records (about 290 KB of bodies) come back in one page; Try again repeats it. The Worker reads the page from D1 (the D1 binding parses the result JSON inside the Worker) and JSON.stringify's the response, escaping every body string a second time.
  implication: Candidate (c) ran at least once per device check on 2026-12-14 (Mac, iPad landscape, home screen, portrait, LAN) plus check-api-inside's checks 3 and 4, so it repeats; candidate (a) ran once.

- timestamp: 2026-12-14T12:31:10.000Z
  checked: Cloudflare docs (limits page, startup-time changelog) via search
  found: Startup (parse and run global scope) has its own 1 s limit; CPU time is defined as time executing Worker code, network waits excluded. No source found that says whether global-scope CPU is charged to the first request's CPU time.
  implication: Candidate (d) cannot be ruled in or out from docs; it has to be ranked by measurement and, if it ranks high, settled by a dashboard reading.

- timestamp: 2026-12-14T12:35:19.000Z
  checked: .planning/phases/16-*/16-inside-check.js (the first sign-in), 16-device-checks.md section 13
  found: check-api-inside sent, in order, r1 /api/state with no cookie (Access refuses at the edge), r2 /api/state with no data version (the Worker's first verified sign-in: 400), r3 /api/state (maker insert and the seeding: 200, total 39), r4 /api/copy?after=0&limit=200 (39 records). So the seeding ran on r3, right after the first sign-in check r2, inside one minute. The device checks came after 2026-12-14T02:21:49Z.
  implication: A peak inside the check-api-inside minute cannot tell seeding from the first sign-in check on a cold isolate; a peak after it can only be a repeating kind (cold sign-in check, first copy, startup), since the seeding never ran again.

- timestamp: 2026-12-14T12:35:19.000Z
  checked: Node 24 timings of the Worker's pure-JS parts, fresh process each (scratchpad cpu/parts.mjs, copy-steps.mjs, startup.mjs); esbuild bundle of app/worker/index.js as wrangler would build it
  found: The bundle is 296.5 KB, of which the seed data is about 292 KB (jose tree-shakes small). Parse and run of the bundle's global scope: about 3.2 ms over a trivial Worker. /api/copy's own JS for 39 records (parse the D1 rows, build objects, stringify about 290 KB, encode): about 1.2 ms first run, 0.9 ms later. Seeding batch serialisation: about 1.2 ms. jwtVerify with a fresh key set: about 0.7 ms first call, 0.1 ms after.
  implication: No single pure-JS part reaches 10 ms on this Mac; the cost must be the sum on one request, plus runtime work (the D1 binding, first-call compilation).

- timestamp: 2026-12-14T12:35:19.000Z
  checked: local workerd (Miniflare 5, the esbuild bundle, local D1, Access keys served by outboundService, no network), V8 CPU profiler on the user isolate through the inspector, 25 us sampling, non-idle sample time per request (scratchpad cpu/harness.mjs), in check-api-inside's order on an isolate that had served no request
  found: r2-like first sign-in check (400) 6.27 ms (validateClaimsSet 1.93, importKey 1.18, verify 0.72: first-call compilation of jose plus the key import); r3-like seeding /api/state 4.72 ms; first /api/copy 3.74 ms; ordinary /api/state on the warm isolate 1.27 to 1.54 ms; /api/copy again 3.51 to 3.74 ms; a second maker's seeding on the warm isolate 5.70 ms (toJson 2.64, the D1 binding serialising the batch); its copy 3.13 ms. The keys were fetched once (certsFetches 1). Global-scope evaluation is not in these numbers (workerd runs it at load, before the profiler starts).
  implication: Locally the first sign-in check on a fresh isolate costs more than the seeding, and it recurs on every isolate that serves an API request. Ranking (local, not Cloudflare CPU): first API request on an isolate (6.3, plus about 3.2 of startup if Cloudflare charges it) > seeding (4.7 to 5.7) > copy (3.5) > ordinary state (1.4).

- timestamp: 2026-12-14T12:38:24.000Z
  checked: the same local harness, one scenario per run, five runs each (scratchpad cpu/harness2.mjs): a preparing instance migrates (and for two scenarios seeds the maker), then a NEW workerd instance serves the profiled requests, so the first request is the isolate's first API request (global scope still excluded)
  found: First request on a fresh isolate, then the same request warm, in ms of isolate CPU:
    coldseed (first sign-in: maker insert + seeding, /api/state)  11.29 to 13.90; then 0.64 to 1.71
    coldcopy (a device's first copy, /api/copy limit 200, 39 records)  8.82 to 10.62; then 3.49 to 4.31
    coldopen (an ordinary app open, /api/state, maker already seeded)  6.41 to 7.53; then 0.83 to 2.47
  The cold extra (5 to 8 ms) sits mostly in "(program)" (native runtime work and first-call compilation) and the D1 binding's internal _send/toJson on first use, not in one function of the app's.
  implication: Every cold-isolate API request carries 5 to 8 ms locally that warm ones do not; that part repeats on every cold isolate. Which of seeding, first copy or a cold open made 22.82 ms on Cloudflare cannot be read from local numbers: all three would pass 10 ms at a Cloudflare-to-this-Mac factor of 1.7 (seed), 2.2 (copy) or 3.3 (open). The check-api-inside order (r2 before r3) would have made r3 a warm-ish seeding (about 4.7 local) if both landed on one isolate.

- timestamp: 2026-12-14T12:38:24.000Z
  checked: startup of the bundle with the seed data replaced by an empty array (esbuild plugin, scratchpad cpu/noseed), Node 24, five fresh processes each
  found: 303,659-byte bundle 3.43 to 3.65 ms wall; 43,284-byte bundle without the seed 1.14 to 1.19 ms. The seed data adds about 2.3 ms to every isolate start, asset requests included, and is used only by a first sign-in.
  implication: If Cloudflare charges global scope to an isolate's first request, the seed module is a repeating cost that is not the seeding itself. Lever for a fix, if one is warranted: keep the seed out of the global scope.

- timestamp: 2026-12-14T12:38:24.000Z
  checked: timeline in 16-RECORD.md and git commit offsets (Mark's clock is UTC-5)
  found: check-api-inside (r2 first sign-in check, r3 seeding, r4 copy) ran between 02:11:33Z and 02:21:49Z on 14 December, that is 9:11 to 9:22 pm on 13 December in Mark's time. The hosted device checks (Mac, iPad landscape, home screen, portrait) ran after 02:21:49Z and were answered by 03:15Z (9:22 to 10:15 pm). check-first-copy-lan and check-update-needed-lan ran on the local LAN server, not on Cloudflare.
  implication: The Workers CPU time chart over 9:00 to 10:30 pm on 13 December separates the one-time minute (9:11 to 9:22 pm) from the repeating kinds after it (device first copies and app opens). A point above 10 ms after 9:25 pm means a repeating request kind; none above 10 ms after 9:25 pm puts the peak in the first sign-in minute.

- timestamp: 2026-12-14T12:47:27.000Z
  checked: Mark's dashboard reading, verbatim "can't change to UTC on the cpu time chart. it shows 22.82 at Dec 13, 21:40"; this Mac's zone (EST, UTC-5); 16-RECORD.md First deploy and check-api-inside timeline; the pre-phase-16 Worker (git show 664f20e6:app/worker/index.js)
  found: Read as browser-local time, the 22.82 point is 02:40Z on 14 December: 18 minutes after the latest moment check-api-inside's seeding could have run (r3 between 02:11:33Z, when the row was written, and 02:21:49Z, when the device rows were written after Mark's pass), and inside the hosted device checks (02:21:49Z to 03:15Z). The deploy's own OUTSIDE checks (02:10 to 02:11:28Z) were all refused by Access at the edge (302) and never ran the Worker; the D1 read-backs (02:22:55Z, 03:09:33Z) went through cf.mjs to D1, not through the Worker. Read as UTC instead, the point is 16:40 EST on 13 December, before phase 16's deploy, when the Worker was phase 15's 60-line asset front (no jose, no D1, no seed module): not the seeding either. A point labelled :40 cannot be a 15-minute, 30-minute or hourly bucket; to reach back to 21:21:49 it would have to be a 20-minute bucket labelled by its end, with r3 in the window's last two minutes.
  implication: H1 is eliminated on either reading of the time zone. The peak came from a request kind that repeats (device first copy, cold app open, or an isolate start), not from the one-time seeding. Which of those is still open: the device checks ran first copies and app opens together.

- timestamp: 2026-12-14T12:51:30.000Z
  checked: app/src/central (client.js, firstCopy.js, deviceState.js), ui/FirstCopyPanel.jsx, ui/DeviceState.jsx
  found: A device's first copy sends GET /api/copy?after=0&limit=200 as its first API request (no /api/state before it, except after Sign in); a joined device sends GET /api/state on every open (checkOnOpen). /api/state for a seeded maker makes five D1 calls in sequence (central_meta, findMaker, ensureSeeded's seed_rev, makers seq, count); /api/copy makes four (central_meta, findMaker, seed_rev, one batch of page and count).
  implication: On a cold isolate the API request that pays the cold cost is the copy on a device's first open and /api/state on every later open.

- timestamp: 2026-12-14T12:51:30.000Z
  checked: local workerd, harness3.mjs (harness2 plus the ASSETS binding with app/dist, run_worker_first): a fresh isolate serves GET / (text/html) and GET /sw.js first, then the API request is profiled (first), then twice more (warm); five runs each, median (range), ms of isolate CPU
  found: asset requests first do not take the cold cost off the API request:
    cold /api/state 7.24 (6.13 to 8.12), warm 0.7 to 1.74
    cold /api/copy limit 200 9.77 (7.78 to 10.20), warm 3.44 to 4.47
    cold /api/copy limit 10 7.50 (5.54 to 7.71), warm 1.42 to 2.43
  Cold profile split (one run each, TOP=1): /api/state's first request is mostly "(program)" and the D1 binding's first use (text, _send, setAttributes, toJson) with jose about 1.5 to 2 (fetchJwks 0.9 to 1.2, validateClaimsSet 0.3, verifySignature 0.1 to 0.2); /api/copy adds the D1 binding parsing 39 bodies (_send 2.4) and the response stringify (json 1.4).
  implication: Every first API request on an isolate carries about 5 ms (local) that the warm request does not, wherever the isolate was started.

- timestamp: 2026-12-14T12:51:30.000Z
  checked: fix levers as measurement-only bundles (scratchpad cpu/variants: api-fewer.js folds the per-request reads into one statement, so /api/state is one D1 call and /api/copy two; auth-webcrypto.js verifies the Access token with crypto.subtle and no jose call; both together), harness3 with asset warm-up, five runs each, median (range)
  found:
    baseline     cold state 7.24 (6.13 to 8.12)   cold copy 9.77 (7.78 to 10.20)
    fewer D1     cold state 6.31 (3.78 to 6.96)   cold copy 8.87 (6.60 to 9.35)
    WebCrypto    cold state 5.56 (4.59 to 7.16)   cold copy 8.92 (7.89 to 9.60)
    both         cold state 5.40 (3.18 to 5.75)   cold copy 8.48 (7.98 to 8.70)
    limit 10 page (baseline code)                 cold copy 7.50 (5.54 to 7.71), warm about 2 instead of about 4
    seed out of global scope: startup 3.43 to 3.65 -> 1.14 to 1.19 (Node, earlier entry); not in a request's local profile, charged by Cloudflare only if global scope counts
  implication: No app-code lever removes most of the cold cost: the best pair cuts a cold open by about a quarter and a cold copy by about an eighth. Consistency check: if the 22.82 was a cold first copy, Cloudflare runs about 2.3 times this Mac (22.82 / 9.77) and a cold app open would be about 17 ms (about 12 with both levers); if it was a cold open, the factor is about 3.2 and a cold copy would have read about 30. Either story predicts that an ordinary cold app open passes 10 ms on Cloudflare. Not yet observed: that prediction is the next reading.

- timestamp: 2026-12-14T12:51:30.000Z
  checked: Cloudflare limits and Error 1102 pages (search)
  found: The free plan's CPU time is 10 ms per request; a Worker over its CPU limit is answered with Error 1102 "Worker exceeded resource limits". No Cloudflare source found for a burst allowance or loose enforcement. Mark's device checks all passed with the 22.82 ms request among them.
  implication: The 22.82 ms request was not seen to fail, but no source says over-limit requests will keep being served; whether repeated overruns get stopped is unknown.

- timestamp: 2026-12-14T12:56:38.000Z
  checked: the orchestrator's reading of a dashboard screenshot Mark sent (Workers CPU time chart; the orchestrator's values read off the axis by eye, about plus or minus 0.5 ms and 3 min, not Mark's words)
  found: The axis reads Dec 14, 02:20 to 03:40, so the axis is UTC and the tooltip's "Dec 13, 21:40" is EST: the 22.82 point is 02:40Z, confirmed. Series P50, P90, P99, P999; points about 5 minutes apart. The P999 line passes 10 ms in three separate bursts and sits at 0 to 1.5 ms between them:
    1. about 02:18Z: about 15.6 (P50 about 7.4), the check-api-inside minute (first sign-in check and seeding)
    2. about 02:40Z: 22.82, and about 02:45Z: about 21.7 (P90 about 6.9 then 4.2, P50 about 1): two adjacent points over 20 ms, inside the hosted device checks
    3. about 03:15 to 03:25Z: about 7.7, then 10, then about 13.1 (P90 about 7.5 at 03:15)
  The orchestrator's D1 read-backs (02:22:55Z, 03:09:33Z) went to the D1 API, not the Worker; the LAN checks did not use the hosted Worker. No Access bypass or public path exists (14.1 prohibition), so only Mark's signed-in browsers reach the Worker.
  implication: Requests over 10 ms came at three separate times, two of them after the seeding: the cost repeats. Burst 2 fits the hosted first copies (each check opened with Update, so a new build download plus /api/copy).

- timestamp: 2026-12-14T12:56:38.000Z
  checked: git log times for 13 December evening (EST), 16-RECORD.md "Device rows answered", 16-UAT.md, 16-UI-REVIEW.md, 16-device-checks.md rows 7 to 13, app/src/offline/newBuild.js and central/ triggers
  found: Every hosted first-copy row (Mac, iPad landscape, Home Screen, portrait) was answered before commit 152e654b at 03:15:19Z ("record the device rows Mark answered"); UAT was recorded from those answers at 03:18 to 03:19Z with no new device run; the UI review used local Playwright and system Chrome only, "the deployed sprinkl.es was not read". The portrait row is on an already-joined device (no first copy). The app sends GET /api/state once per page load (checkOnOpen) and GET /sw.js through the Worker on every navigation and every time the tab becomes visible again (registration.update in newBuild.js); there is no timer.
  implication: No recorded first copy falls in burst 3 (03:20 and 03:25 points, 10 and about 13.1 ms, are after the last answer). H2b (only first copies pass 10 ms) survives only if Mark made an unrecorded first copy there; the recorded activity points at ordinary requests (an app open or a tab brought back). Suggestive, not observed: what Mark did at 03:15 to 03:25Z is not known. Rough scale check: 13.1 against a local cold open of 7.24 is a factor of 1.8, and a cold copy at the factor burst 2 implies (about 2.3) would read about 22, not 13.

- timestamp: 2026-12-14T13:35:40.000Z
  checked: the idle-open checkpoint. Mark made the open and sent a screenshot of the CPU time chart, range "Today, 13:20 to 13:30 UTC", 14 December, with no words. Values are the orchestrator's reading by eye (about plus or minus 0.3 ms and 30 s), not Mark's words.
  found: P999 line 0 from 13:20 to 13:23; about 1.0 ms at 13:24 (P50 about 0.5); 0 from 13:25 to 13:27; about 1.3 ms at 13:28 (P50 about 1.3); about 15.5 ms at 13:29 (P50 about 0.9); the segment to 13:30 dashed (incomplete). One point over 10 ms, in a minute that held more than one request, one of them expensive. As far as is known no device joined (Mark was asked to open on the Mac only, a device already joined), so the expensive request was an ordinary open's GET /api/state, not a first copy; not confirmed by Mark. What Mark did at 13:24 and 13:28 is not known; he did not say whether he was asked to sign in, or which browser he used.
  implication: The prediction of the 12:51:30 entry is met: an ordinary open after idle passed 10 ms on Cloudflare (about 15.5 ms, predicted about 17 from the 22.82 copy at a factor of 2.3). Factor this reading gives against the local cold open: 15.5 / 7.24 = 2.1, close to the 2.3 burst 2 gave against the local cold copy, so one Cloudflare-to-this-Mac factor of about 2.1 to 2.3 fits both readings. H2a holds; H2b (only first copies pass 10 ms) is eliminated on this reading, with the caveat that no first copy is confirmed absent.

- timestamp: 2026-12-14T13:52:36.000Z
  checked: the orchestrator's point 1 (cheap Worker requests at 13:24 and 13:28 before the expensive one at 13:29). Local harness4.mjs (harness3 with a step list and waits): fresh isolate, maker seeded, ASSETS with app/dist and run_worker_first, ms of isolate CPU per request, three runs each; Cloudflare docs and blog (search)
  found:
    no wait     page, sw, state, state, state: cold state 7.13, 8.12, 7.34; warm 1.03 to 1.91; sw 0.71 to 1.19
    wait 60 s   page, sw, wait 60, sw, wait 5, state x3: sw after the wait 0.47 to 1.72; cold state 12.11, 9.76, 16.55; then 1.47 to 3.08
    wait 240 s  page, sw, wait 240, sw, wait 60, state x3 (the 13:24 / 13:28 / 13:29 pattern): sw 0.25 to 0.56; cold state 9.79, 20.16, 16.96; then 1.36 to 2.81
    control     page, sw, state, wait 240, sw, state x2: first state 5.48 to 6.11; after the wait, an already-warm state costs 4.44, 7.80, 2.99, then 2.09 to 3.43
  certsFetches 1 in every run (jose's key cache held across the waits). Cloudflare: since September 2025 requests for a Worker in a data center go to one shard server on a consistent hash ring (blog "Eliminating Cold Starts 2: shard and conquer"), so 13:24, 13:28 and 13:29 most likely reached one isolate. The limits page says each isolate has built-in flexibility for a Worker that infrequently runs over the limit, and execution is ended at the limit once it hits the limit consistently; a stop is Error 1102 and shows in Metrics, Errors, Invocation statuses as "Exceeded CPU Time Limits".
  implication: Confirmed, not corrected: cheap asset and /sw.js requests on an isolate do not take the cold cost off its first API request, with or without a wait of minutes; the 13:24 / 13:28 / 13:29 pattern is what the local model predicts (an asset-only request never runs jose, the key fetch or the D1 binding). New: after an idle gap the next API request costs more locally even on an isolate whose API path was warm (control 3.0 to 7.8 against 1.0 to 1.9), and a cold one after a gap more than without (9.8 to 20.2 against 7.1 to 8.1). The cold cost is therefore at least once per isolate and may be once per idle gap. Not separated yet: a V8 effect (garbage collection or code flushing charged to the next request, which Cloudflare would also count) against a Mac effect (power state after idle). Also: the 13:24 point (about 1.0 ms) on the isolate's first request means isolate startup, about 3.4 ms of global scope locally and about 7 at the factor, did not land in that request's CPU time, so moving the seed out of global scope is not expected to move the chart.

- timestamp: 2026-12-14T13:57:35.000Z
  checked: harness4-split.mjs (SPLIT=1: each request's CPU split into "(garbage collector)", "(program)" and JS), two runs each: no wait; warm then wait 90 s; asset-only then wait 90 s
  found:
    no wait          cold state 6.02 and 7.85 (gc 0.00 to 0.04, program 0.42 to 0.61, JS 5.56 to 7.24); warm 1.36 to 2.02
    warm, wait 90 s  before the wait cold 8.02 and 7.89, warm 1.65 and 1.39; after it sw 1.23 and 2.58, state 3.41 (program 0, JS 3.41) and 9.65 (program 4.18, JS 5.47), then 2.38 and 1.79
    asset, wait 90 s sw after the wait 0.36 and 2.65; cold state 14.59 (program 0.98, JS 13.53) and 23.18 (program 11.30, JS 11.81), then 2.75 and 1.51
  Garbage collection is 0.00 to 0.07 ms in every request.
  implication: The post-gap excess is not garbage collection; it sits in JS and "(program)" (recompilation, or the same code running slower). Whether that is V8 (charged on Cloudflare too) or this Mac's power state after idle (a slower core for the first work after a gap, not a Cloudflare cost) is not separated, and does not need to be for the decision: either way the cold cost of the first API request survives cheap requests and waits, and the lever fractions measured without a wait are the best estimate. Lever predictions are therefore taken as fractions of the Cloudflare readings, not through a fixed factor: open 15.5 x 5.40/7.24 = about 11.6 ms; copy 22.82 x 8.48/9.77 = about 19.8 ms; 10-record copy page 22.82 x 7.50/9.77 = about 17.5 ms.

- timestamp: 2026-12-14T14:10:00.000Z
  checked: Mark's words about the 13:20 to 13:30Z window, verbatim, relayed by the orchestrator at the checkpoint: (1) "I reloaded the tab at 13:29." (2) "I logged into my computer at about 13:24 and the sprinkles site was already open in Safari" (3) "Safari was not on top, so I switched to Safari" (4) "I was not asked to sign in" (5) "Profiling CPU usage page in Cloudflare docs: https://developers.cloudflare.com/workers/observability/dev-tools/cpu-usage/"
  found: The Mac woke at about 13:24 with a Sprinkles tab already open in Safari, behind another app. Mark then brought Safari forward (the 13:28 point falls there), and reloaded the tab at 13:29. No sign-in was asked, so the Access cookie was still good: Access let every request through with its token, and the Worker verified that token on the /api request. The Mac is a joined device, so a reload mounts the open-time check and no first copy runs.
  implication: Closes the 13:35:40 caveat: the 15.5 ms request at 13:29 was not a first copy and not a sign-in. It was an ordinary reload of a joined tab on a device with a live sign-in. Item 5 is a pointer; it is read in the docs entry below.

- timestamp: 2026-12-14T14:10:00.000Z
  checked: which requests the app and the service worker send, and which run the API path: app/src/main.jsx, app/src/offline/newBuild.js, app/sw/sw.js, app/sw/routes.js, app/vite.config.js (injectManifest globPatterns), app/src/central/client.js and deviceState.js, app/src/ui/DeviceState.jsx, FirstCopyPanel.jsx, useKeptDraft.js, app/worker/index.js, app/wrangler.jsonc
  found: Every request that reaches the host runs the Worker (assets.run_worker_first true). Only /api/* runs the API path (jose, the key fetch, D1). Everything else is env.ASSETS.fetch plus the cache-header rule.
    load or reload of a tab the service worker controls: the navigation is answered from the precache (createHandlerBoundToURL('/index.html')), and so are the JS, CSS and fonts (globPatterns index.html, assets/**, fonts/**), so none of them reaches the Worker. The browser's own update check on navigation fetches /sw.js through the Worker (asset path). registerSW re-registers the same script URL, which by the service worker spec fetches nothing. On a joined device, DeviceStateProvider sends GET /api/state once per mount (checkOnOpen, held in a ref so StrictMode sends one). That is the one API request of a reload. A Shift-reload, or a tab the worker does not control, also fetches the page from the Worker (asset path).
    tab visible again (visibilitychange to visible): registration.update(), so one GET /sw.js (asset path). No API request.
    back online ('online' event): registration.update(), one GET /sw.js (asset path). No API request.
    focus, pageshow, resume, wake: no listener under app/src. useKeptDraft's visibilitychange handler only writes a draft to IndexedDB when the tab goes hidden. No timer anywhere.
  implication (inference, not observed): 13:24 (about 1.0 ms) was a /sw.js update check when the Mac woke, from the 'online' event as the network came back or from Safari reporting the tab visible again. 13:28 (about 1.3 ms) was another /sw.js check when Mark brought Safari forward. 13:29 was the reload: the browser's /sw.js check (cheap) plus GET /api/state (the 15.5 ms), which fits a minute with P50 about 0.9 and P999 about 15.5. Neither cheap point ran the API path, so the 13:29 /api/state was the API path's first use on that isolate, if all three reached one isolate. Safari did not reload the tab by itself at 13:28: a reload would have sent /api/state, and 13:28 shows no expensive request.

- timestamp: 2026-12-14T14:10:00.000Z
  checked: harness4 outputs on disk (scratchpad cpu/wait60.txt, wait240.txt, warmwait.txt, three runs each; ranges already in the 13:52:36 entry), the split runs (13:57:35 entry), and a new control, harness5-burst.mjs. It is harness4-split plus a "burst" step: 40 unprofiled GET /sw.js back to back, right before the measured request. The burst wakes the workerd process and the core without running jose, D1 or api.js. Two runs, one at a time, ports 9251 and 9252, steps page, sw, wait 90, burst, state, state, wait 90, burst, state, state (cpu/burst1.txt and burst2.txt)
  found: medians where there are three runs, ms of isolate CPU, local:
    no wait (harness4)                    cold state 7.34 (7.13 to 8.12)
    wait 60 s, sw, wait 5 s               cold state 12.11 (9.76 to 16.55)
    wait 240 s, sw, wait 60 s             cold state 16.96 (9.79 to 20.16)
    asset, wait 90 s (split)              cold state 14.59 and 23.18
    asset, wait 90 s, burst               cold state 9.27 and 8.95 (program 0.45 and 2.29, gc 0)
    warm, then wait 240 s (control)       state before the wait 6.10 (5.48 to 6.11); after it 4.44 (2.99 to 7.80)
    warm, then wait 90 s (split)          after the wait 3.41 and 9.65
    warm, then wait 90 s, burst           after the wait 2.67 and 2.46 (warm with no wait: 1.36 to 2.02)
  implication: The orchestrator's reading of the files is right. It corrects the old expecting line ("costs the same whatever the wait"): locally the first API request after a pause costs more. The burst control shows most of that extra is this Mac, not the isolate. Forty cheap requests that never touch the API path take a cold-after-a-wait request from 14.6 to 23.2 ms down to 9.0 to 9.3 (no wait: about 7.3), and a warm-after-a-wait one from 3.4 to 9.7 down to 2.5 to 2.7 (no wait: 1.4 to 2.0). About 1 to 2 ms remains after the burst. It may be inside the isolate, or the burst may be too short to wake the core fully; that is not separated. So the candidate "an idle pause, not only a new isolate, raises the next API request's cost" is mostly not supported locally. The cost that matters is the API path's first use on an isolate. No lever estimate uses the after-a-wait numbers; the lever fractions come from the no-wait runs (12:51:30).

- timestamp: 2026-12-14T14:10:00.000Z
  checked: Cloudflare docs, read as markdown into scratchpad cpu/docs/ (no account, no wrangler): workers/platform/limits, workers/platform/pricing, workers/observability/logs/workers-logs, observability/pricing, workers/observability/logs/real-time-logs, support/.../error-1102, workers/observability/dev-tools/cpu-usage (Mark's pointer), workers/observability/profiling-in-production; web search for the rest; app/src/ui/PrivacyPage.jsx; phase 14 and 16 records on logging
  found:
    10 ms enforcement (limits, #cpu-time): "Each isolate has some built-in flexibility to allow for cases where your Worker infrequently runs over the configured limit. If your Worker starts hitting the limit consistently, its execution will be terminated according to the limit configured." No source found for how much flexibility, over what window, or what "consistently" means. A stop is Error 1102 "Worker exceeded resource limits", shown as "Exceeded CPU Time Limits" under Metrics > Errors > Invocation Statuses (outcome exceededCpu).
    start-up (limits, #worker-startup-time): global scope must run within 1 second, its own limit, checked at deploy (error 10021). No source found that says global scope is or is not charged to a request's CPU time. Indirect evidence: the 13:24 point, about 1.0 ms on what was likely the isolate's first request, argues it is not.
    Workers Paid (pricing): minimum $5 USD a month per account; 10 million requests and 30 million CPU ms a month included, then $0.02 per million CPU ms; CPU per invocation up to 5 minutes, default 30 seconds (limits: cpu_ms). At Mark's use (hundreds of requests a day at a few ms) nothing beyond the $5. No source checked for how a move back to Free takes effect.
    Workers Logs (workers-logs): written only with observability.enabled in the Wrangler file and a deploy; head_sampling_rate defaults to 1. Each invocation log has $workers.cpuTimeMs and wallTimeMs (rounded down to whole ms), the outcome (exceededCpu), the request URL, method, request headers, selected cf properties, and the response status; no bodies, no response headers. Redaction: a header value is replaced when the name is cookie or set-cookie or contains auth, jwt, key, secret or token. So Cf-Access-Jwt-Assertion (jwt), the sign-in cookie, and Cf-Access-Authenticated-User-Email (its name contains "auth") would read REDACTED. But the page says redaction is heuristic and "Logs can retain client IP addresses in headers such as cf-connecting-ip". Kept 7 days. Allowance (observability/pricing, from 1 December 2026): Free 0.5 GB ingested a day, kept seven days, ingestion stops for the day at the cap; Paid 50 GB a cycle. The page also says "All newly created Workers will come with the observability setting enabled by default". The repo's wrangler.jsonc has no observability key, tests/hosting-repo.test.js refuses one ("unexpected key"), and phase 14 recorded that no deployed version has logging (14-07-SUMMARY item 3, 14-SECURITY). Phases 14 and 16 COVERAGE list Workers logs as OPT-OUT ("the policy promises no tracking"). PrivacyPage "Who can read it" says the hosting service records each sign-in (email, time, network address, country, let in or not) for 24 hours; it names no request log.
    Real-time logs (real-time-logs): the dashboard's Logs > Live view and wrangler tail stream invocation logs without Workers Logs and store nothing. No source found that either shows CPU time per request.
    Mark's pointer (dev-tools/cpu-usage): local wrangler dev, DevTools Profiler, Start, send requests, Stop. The harness already does this: the same V8 inspector Profiler on the same workerd, scripted per request at 25 us sampling. The page adds nothing to that method. But it links to "Profiling in production", which is new: the dashboard (Worker > Observability > Flamegraph, CPU, a capture of 1,000 to 50,000 ms) takes a CPU profile of the deployed Worker on Cloudflare. It "targets a recently active, already-loaded isolate, rather than starting a new invocation", and the requests to profile must arrive during the capture. The 13:24 / 13:28 / 13:29 order (cheap /sw.js requests load the isolate, then the first /api/state) is the order a capture needs. A profile holds code frames, not request data. No source found for whether it works on the Free plan or with Workers Logs off (the Cloudflare workers-profiling skill does not say either).
    Error 1102's HTTP status: the 1102 page names no status code; it lists Error 503 as related ("can be caused by Workers CPU or memory limits").
    Access token at the origin (cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json, by search): Cloudflare says to validate the token with the team's public keys "to ensure that the request came from Access and not a malicious third party". Validation is optional only for an origin reached through Cloudflare Tunnel, which this one is not. The page's Worker example is the jose jwtVerify check that auth.js already does.
  implication: The free plan tolerates occasional overruns per isolate, but the docs do not say how many. Our overrun happens once per isolate by design, and with a few opens a day most API requests are an isolate's first, so whether that counts as "consistently" is unknown. The Paid plan removes the question for $5 a month. Workers Logs would give per-request CPU on Cloudflare, at the price of a request log the policy does not name. A production profile would attribute the cold cost on Cloudflare with no deploy and no request log, if the Free plan allows it.

- timestamp: 2026-12-14T14:10:00.000Z
  checked: what a maker sees when /api/state or /api/copy fails with a 5xx (Error 1102 or a 503): app/src/central/client.js (read), deviceState.js, DeviceState.jsx, firstCopy.js (pageThroughCopy, runFirstCopy), FirstCopyPanel.jsx (stateOf and its words), app/worker/api.js and seed.js; ROADMAP phase 17 criterion 1, REQUIREMENTS STORE-05, PROJECT.md
  found: A 503 from /api/* reads as { ok: false, kind: 'updating' }, any other non-200 as 'failed'. An HTML error page is never read as data. On an open, checkOnOpen turns every failure into 'unknown', so nothing shows and the app works from the device's own copy. The only loss is that a device behind the store's data version is not told so on that open. On a first copy, a failed page stops the run: the panel says "Couldn't finish" / "Nothing was changed on this device. Check the connection, then try again." with Try again. Nothing is written to the device until the whole copy has been checked (one applyFirstCopy). On the Worker, phase 16 writes nothing but a new maker's row and seed: the seed is one D1 batch (one transaction), and the maker insert is ON CONFLICT DO NOTHING, so the next request repeats a stopped first request with nothing half-written. Phase 17's sync runs "on opening the app, on coming back online, on returning to the app, after a save, and on Send now", and "a failed or repeated send loses nothing and duplicates nothing" (ROADMAP phase 17, criterion 1). STORE-05 and PROJECT.md set the Cloudflare free tier.
  implication: If Cloudflare starts stopping the cold request, "accept and watch" costs this. An open's check says nothing (no visible effect today). A first copy says "Couldn't finish" and needs Try again, which lands on a warm isolate (warm copy 3.4 to 4.5 local, about 7 to 10 at the factor, close to the line itself). No data is at risk in phase 16. Phase 17 raises the stakes: the visibility and online checks that are asset-only today become API requests, the first one after each pause is a cold API request, and a send does more work than /api/state.

- timestamp: 2026-12-14T14:13:19.000Z
  checked: Mark's dashboard reading, asked for by the orchestrator (Workers & Pages, sprinkles, Metrics, Errors, Invocation Statuses, past 24 hours, any "Exceeded CPU Time Limits"); answer verbatim "0 errors in 24 hours". The orchestrator's own read of the limits page (#cpu-time) gives the same sentences as the 14:10:00 docs entry ("some built-in flexibility ... infrequently runs over"; "hitting the limit consistently ... terminated"), a stop as Error 1102 shown as "Exceeded CPU Time Limits" (outcome exceededCpu), and no statement on startup charging or on the size of the flexibility; it reads "Log data per request 256 KB" (console output, exceptions, request metadata and headers) as confirming that Workers Logs keep headers, consistent with the 14:10:00 redaction finding.
  found: No request stopped for CPU in the 24 hours before about 14:00Z on 14 December. That window covers the phase 16 deploy (about 02:10Z), all three bursts (02:18Z, 02:40 to 02:45Z, 03:15 to 03:25Z) and the 13:29Z reload of about 15.5 ms, so at least six requests over 10 ms (two over 20 ms) were served.
  implication: The pattern seen so far (one expensive request on an isolate's first API use, then about 1 ms) is inside the flexibility Cloudflare tolerates today. Option A's reading is in (0), so A needs no further reading now; the open risk is phase 17, which adds work and API requests after each pause. An earlier "borrowed CPU time" claim (not in this file) rested on a forum thread; the limits page's own sentences above replace it.

- timestamp: 2026-12-14T14:33:15.000Z
  checked: Workers Logs, turned on by Mark's decision (quick task 261214-cnh, commit c63d36a1, deployed 2026-12-14 about 14:22Z, version a3672726). Mark's screenshot of Observability > Events, read by the orchestrator: timestamp, $workers.cpuTimeMs (whole ms, rounded down), request.
  found: 14:24:35 /sw.js 1; 14:25:11 /sw.js 1; 14:25:24 /sw.js 0; 14:26:24.028 /api/state 21; 14:26:24.447 /sw.js 1; 14:26:36.056 /api/state 5; 14:26:36.781 /sw.js 0; then eleven /sw.js lines from 14:27:02 to 14:27:59 at 0 or 1. The dashboard's Flamegraph capture refused three times with "No recent executions were found for this Worker", before and after these requests; cause not known.
  implication: Direct observation, per request, on Cloudflare: the first /api/state on a fresh version cost 21 ms after three cheap /sw.js requests had already been served, the second /api/state 12 s later cost 5 ms, and every /sw.js cost 0 to 1 ms. This is the first per-request evidence for H2a; the earlier evidence was percentiles and local timings. 21 ms is higher than the 15.5 ms percentile reading at 13:29Z; this was the first data request after a deploy, which may add cost, not separated. The second request's 5 ms is above the local warm figure times the 2.1 to 2.3 factor (about 1.5 to 4), so the path may take more than one request to settle.

- timestamp: 2026-12-14T14:35:55.000Z
  checked: the stored log entry for the 21 ms /api/state request, pasted by Mark from Observability > Events (field names and kinds recorded here; no values that identify him or the account, the repository is public).
  found: cpuTimeMs 21, wallTimeMs 432, outcome ok, status 200, the Worker version id, the Cloudflare data centre. Headers stored as REDACTED: cookie, cf-access-jwt-assertion, cf-access-authenticated-user-email. Headers stored in full: cf-connecting-ip and x-real-ip (the full network address, twice), user-agent (browser and system), referer (the address of the app page the request came from), accept-language, x-sprinkles-data-version. The cf block also stores: country, region, city, postal code, latitude and longitude, time zone, the network provider's name and number, TLS details. The entry also carries the account id. No body, no recipe content.
  implication: Cloudflare's redaction covers the sign-in email, token and cookie, confirmed on a real entry. The entry holds more than the orchestrator told Mark before the deploy: besides the network address it keeps an approximate location (city, postal code, coordinates), the browser, and the referer. The referer is the page address, which on a recipe or batch page includes that record's id. The policy sentence (todo-policy-names-request-log) must name location and the page address, not only the network address. wallTimeMs 432 against cpuTimeMs 21 says most of the request's time is waiting (the key fetch, the database), which CPU time does not count.

- timestamp: 2026-12-14T14:56:44.000Z
  checked: baseline after the session closed, read by the orchestrator through the Cloudflare MCP server (read-only grant, Workers analytics, per-minute maximum CPU time for the sprinkles Worker), window 2026-12-13T02:56Z to 2026-12-14T14:56Z.
  found: 193 requests in 62 minutes with traffic; 0 errors; every request's status success. Minutes whose slowest request passed 10 ms: 8 (02:20Z 15.64; 02:41Z 22.82; 02:46Z 21.75; 02:48Z 10.82; 03:24Z 10.17; 03:25Z 13.12; 13:29Z 15.52; 14:26Z 21.10). Median CPU per hour 0.55 to 0.91 ms. The per-minute figure is a maximum, so this is at least 8 requests over the limit out of 193 (about 4 percent), not an exact count. The log query endpoint that would count them exactly needs a write scope, which is not granted.
  implication: the baseline for phase 17 to compare against. The earlier times read off screenshots by eye were 1 to 4 minutes out; these are the exact minutes.

## Harness notes (local measurement, for a continuation)

- Scripts: /private/tmp/claude-501/s/758992768309/scratchpad/cpu/ (harness.mjs: check-api-inside order on one isolate; harness2.mjs <coldopen|coldcopy|coldseed> [bundle]: first request on a fresh isolate; startup.mjs <bundle>; noseed/build.mjs <out>: bundle with an empty seed). The scratchpad can be cleared; rebuild from these notes if so.
- Bundle as wrangler would: app/node_modules/.bin/esbuild worker/index.js --bundle --format=esm --platform=neutral --conditions=workerd,worker,browser --main-fields=browser,module,main --outfile=<scratch>/worker.js (from app/).
- Miniflare 5 (beta) refuses v4 options: wrap them in convertV4MiniflareOptions({...}) and pass resourcePersistencePath at the top level (d1Persist is gone). outboundService answers https://<team>/cdn-cgi/access/certs with a locally made RS256 JWK, so the production createRemoteJWKSet path runs with no network.
- CPU: inspector on inspectorPort, ws from /json/list (core:user:<name>), Profiler.enable, setSamplingInterval 25, start/stop around mf.dispatchFetch; isolate CPU = sum of timeDeltas for samples not named (idle). Global scope runs at workerd load, so it is never in a request's profile; time it with startup.mjs.
- harness3.mjs <coldopen|coldcopy> [bundle]: harness2 plus the ASSETS binding (app/dist, run_worker_first); WARM=asset sends GET / and GET /sw.js first on the fresh isolate; LIMIT=n sets the copy page. variants/build.mjs <out> <fewer|webcrypto|both> builds the measurement bundles from variants/api-fewer.js and variants/auth-webcrypto.js (scratch only, never app code).
- harness4.mjs: harness3 with a step list. STEPS=page,sw,state,copy,wait:N (comma-separated), INSPECTOR=<port>. harness4-split.mjs: the same, and SPLIT=1 prints gc / program / js per step. harness5-burst.mjs: harness4-split plus a "burst" step (40 unprofiled GET /sw.js). Outputs: wait60.txt, wait240.txt, warmwait.txt, split-*.txt, burst1.txt, burst2.txt.
- Docs read for this session are saved as markdown in cpu/docs/ (fetched from developers.cloudflare.com with curl; public pages, nothing sent to the account).
- No wrangler. The harnesses use no network; the only network use was reading public docs. Nothing sent to the account.

## Eliminated

- hypothesis: H1, the 22.82 ms was the first sign-in minute (r3's seeding) and no later request passed 10 ms
  evidence: Mark's reading puts the 22.82 point at 21:40 on 13 December (02:40Z if browser-local), 18 minutes after the seeding's latest possible moment and inside the device checks; read as UTC it falls before the phase 16 deploy. Neither reading reaches 21:11 to 21:22.
  timestamp: 2026-12-14T12:47:27.000Z

- hypothesis: H2b, only a device's first copy (GET /api/copy, 39 records) passes 10 ms, so the overrun repeats once per device join and never on an ordinary open
  evidence: the 13:20 to 13:30Z idle open on the Mac (an already-joined device, no first copy known) shows one request of about 15.5 ms at 13:29Z; burst 3 (03:20 to 03:25Z) had already fallen after every recorded first copy. Caveat: that no first copy ran at 13:29 rests on what Mark was asked to do, not on his words.
  timestamp: 2026-12-14T13:35:40.000Z

## Resolution

root_cause: the first API request an isolate serves (an ordinary open's GET /api/state, or a device's first GET /api/copy) pays a one-off cold cost that warm requests do not: first-call compilation of the Worker's API path and jose, the key fetch and import, and the D1 binding's first use. Cheap asset and /sw.js requests before it do not remove it (local harness3 and harness4; Cloudflare 13:24 / 13:28 / 13:29). Isolate start-up (global scope) does not appear to be charged (the 13:24 point, about 1.0 ms). Locally, a pause before the request adds more, but the burst control (14:10:00) puts most of that on this Mac's power state, with about 1 to 2 ms not separated. Locally about 5 to 6 ms of a 7.24 ms cold open is the cold part. At the factor of about 2.1 to 2.3 that both Cloudflare readings give, an ordinary open after a pause reads about 15.5 ms and a first copy about 22.8 ms, against the free plan's 10 ms. AND-gate: three conditions together: the runtime's cold path (environment), the free plan's 10 ms (config), and the app's own work on top (code). The best app-code pair measured (fewer D1 calls plus a WebCrypto verifier, 5.40 ms local) still predicts about 11.6 ms for a cold open on Cloudflare, so app code alone is not shown to bring it under 10. Phase 17 adds API requests on returning to the app and coming back online, so the cold request will come more often.
fix: none, by Mark's decision (2026-12-14): "let's close now with no app change, watch the errors count and the events list and carry the limit into phase 17". Workers Logs were turned on to observe it (quick task 261214-cnh, commit c63d36a1, deployed 2026-12-14), with the policy page unchanged until another user is enabled (Mark's List row todo-policy-names-request-log).
verification: confirmed per request on Cloudflare (Events, 14:26Z): first /api/state on a fresh version 21 ms, the next one 12 s later 5 ms, every /sw.js 0 to 1 ms. Invocation Statuses showed 0 errors over 24 hours covering every over-limit request seen. The dashboard Flamegraph capture was not obtained (refused with "No recent executions were found for this Worker"); it stays an option if leaner Worker code is ever considered.
files_changed: app/wrangler.jsonc, app/tests/hosting-repo.test.js (the observability block and its test only; no change to the Worker's code)
