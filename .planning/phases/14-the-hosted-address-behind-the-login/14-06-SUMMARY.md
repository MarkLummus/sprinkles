---
phase: 14-the-hosted-address-behind-the-login
plan: 06
subsystem: hosting
tags: [deploy, wrangler, cloudflare-access, device-checks, webkit]

requires:
  - phase: 14-05
    provides: "Mark's Cloudflare readings (workers.dev subdomain mark-fc5, no sprinkles Worker, Bot Fight Mode off)"
  - phase: 14-08
    provides: "deploy --placeholder, the alternates gate, PLACEHOLDER_HTML"
  - phase: 14-02
    provides: "the /privacy page and 14-policy-conform.mjs"
provides:
  - "WORKERS_DEV_SUBDOMAIN = 'mark-fc5' in app/scripts/deploy-checks.mjs: the deploy's recorded latch released"
  - "14-dashboard-readings.md: the current DNS read, the open Access figures item, and the First deploy line"
  - "14-device-checks.md: seven Mark's List rows, steps verbatim, for after the deploy"
  - "14-ipad-walk.mjs: the iPad row's steps 3 to 6 walked in Playwright WebKit"
affects: [14-07]

tech-stack:
  added: []
  patterns:
    - "Offline wrangler dry run from a folder shaped like the deploy's staging folder, with every CLOUDFLARE_/CF_ variable unset"

key-files:
  created:
    - .planning/phases/14-the-hosted-address-behind-the-login/14-device-checks.md
    - .planning/phases/14-the-hosted-address-behind-the-login/14-ipad-walk.mjs
  modified:
    - app/scripts/deploy-checks.mjs
    - .planning/phases/14-the-hosted-address-behind-the-login/14-dashboard-readings.md

key-decisions:
  - "WORKERS_DEV_SUBDOMAIN recorded as 'mark-fc5' from Mark's reading of 2026-12-02; the first deploy is the placeholder run, then the app"
  - "The iPad row names 3 Tab presses from the last Home row's standing word Tasted, through Next version and Adapt, as measured in WebKit"
  - "The Access session figures (policy and application, 1 month) stay an open item for plan 14-07's read-back; Mark's Done on the row stands for the read-back itself"

requirements-completed: [HOST-04]

duration: about 6 minutes
completed: 2026-12-02
status: complete

actuals:
  tokens: 5250
  tasks: 2
  commits: 2
plan_head_before: 3b226e9c6d5e645565ebccc5d32a6d8aac62ba14
plan_head_after: 82da9940520848c4ee1e05ab055e19dc213615a9
---

# Phase 14 Plan 06: Ready for the first deploy Summary

**The deploy's latch now carries Mark's workers.dev reading (mark-fc5), the committed config bundles offline with the pinned wrangler as the app and as the placeholder, and the seven end-of-phase device checks are written as list rows with the iPad's local steps walked in WebKit.**

## Mark's readings, as copied

From 14-05-SUMMARY.md and the readings file (his replies of 2026-12-02):

- workers.dev subdomain: mark-fc5.workers.dev, recorded as `WORKERS_DEV_SUBDOMAIN = 'mark-fc5'`. The comment now reads "Recorded from Mark's reading of 2026-12-02 in 14-dashboard-readings.md." Nothing else in the file changed (`git show 60fea6a5 -- app/scripts/deploy-checks.mjs`: two lines).
- Worker named sprinkles existed before: no. The first deploy creates it and replaces nothing, so no confirm line for plan 14-07.
- Bot Fight Mode: off. No challenge line needed.
- CNAME: still none. `dig +short CNAME sprinkles.marklummus.com` and `dig +short A` both printed nothing at 2026-12-02T03:38:36Z; recorded under "Outside, before Mark's steps".
- Access session figures: Mark pressed Done on the row whose pass rule requires the read-back, but wrote no figures for the policy's session or the application's. The readings file now carries this as an open item for plan 14-07's read-back before the deploy. The precondition was treated as met, since the read-back itself was done.

## First deploy line (readings file)

> First deploy: `npm --prefix app run deploy -- --placeholder`, then `npm --prefix app run deploy`. The account has the workers.dev subdomain mark-fc5, so the placeholder must create the Worker first: the deploy's alternates gate refuses the app until the Worker exists with workers.dev and Version URLs answering closed (plan 14-08).

## Dry runs

`npm ci --ignore-scripts` from the committed lockfile in a scratch folder under $TMPDIR installed wrangler 4.169.0. Both runs used `env -u CLOUDFLARE_API_TOKEN -u CLOUDFLARE_ACCOUNT_ID -u CF_API_TOKEN -u CF_API_KEY WRANGLER_SEND_METRICS=false ... wrangler deploy --dry-run`, from a folder holding copies of app/wrangler.jsonc and app/worker/index.js beside a dist:

- App build: "Read 7 files from the assets directory", `env.ASSETS  Assets`, "--dry-run: exiting now." PASS.
- Placeholder (dist holding only index.html, written from PLACEHOLDER_HTML): "Read 1 file from the assets directory", `env.ASSETS  Assets`. PASS.
- `npx vitest run scripts`: 3 files, 197 tests, all passing with the recorded value. Full suite: 155 files, 5355 tests, all passing (the baseline).

## iPad walk

`14-ipad-walk.mjs` on a scratch build, PROBE_DIST normalised with `path.resolve` (tested with a doubled slash and a trailing slash in the path; refuses an unset PROBE_DIST and app/dist):

- PASS tap the last row's standing "Tasted", then 3 Tab presses reach "Privacy and network policy" (stops "Next version", "Adapt", the policy link)
- PASS Return opens /privacy with the title focused
- PASS reload on /privacy brings back "Privacy and network policy"
- PASS reload on /notebook/mexican-chocolate/mexican-chocolate-v4 keeps the recipe page
- Last line: `WALK PASS 4 steps`. The conformance check on the same build still ends `CONFORM PASS`.

## The seven rows (14-device-checks.md)

`check-p14-mac-sign-in`, `check-p14-off-list-emails`, `check-p14-ipad-sign-in`, `check-p14-iphone-sign-in`, `check-p14-portfolio-unchanged`, `run-p14-narrow-token-and-redeploy`, `check-p14-removal-practice`. 39 numbered step lines, no inline numbering, no email address, the Mac row names cloudflareinsights.com, /cdn-cgi/rum, /cdn-cgi/challenge-platform and email-decode.min.js and says /cdn-cgi/access/ is expected. Each row's detail sits in a fence, so the orchestrator copies it word for word after plan 14-07's deploy.

## Task Commits

1. **Task 1 (tracer): Mark's readings into the latch, dry runs** - `60fea6a5` (fix)
2. **Task 2: device-check rows and the iPad walk** - `82da9940` (docs)

## Deviations from Plan

None to the plan's outputs. Notes:

1. **[Judgment] Readings already filled.** Plan 14-05 had already put Mark's readings into the table with no "pending" left, so Task 1 step 1 added only the current DNS read; the readings were not rewritten.
2. **[Rule 2 - Missing critical] Off-list row says the code box may still show.** Cloudflare Access may show the code box for an address that gets no code. Without a line saying so, Mark could read that as a failure; the set-up line says only the inbox counts.
3. **[Rule 2 - Missing critical] Narrow-token row's fallback line.** Research says a redeploy that leaves the Custom Domain unchanged needs no Routes permission, but that is cited, not proven. One line after the pass rule says to add Workers Routes, Edit back if step 6 fails on routes or domains. The set-up line also says Phase 16 will widen the token, as research asks.
4. **[Judgment] The walk prints the Tab stops.** The PASS line names the standing word and each stop, so the iPad row can name "Tasted", "Next version" and "Adapt" from a measurement rather than a guess.
5. **Ledger.** The sandbox refused writing the plan-head ledger inside the git dir (as in 14-05); `plan_head_before` is the dispatch base, and `commits: 2` was measured with `git rev-list --count` against it (the SUMMARY commit not counted).

## Known Stubs

None.

## Threat Flags

None. T-14-30: the reading was copied verbatim and the verify accepted only a lowercase label. T-14-31: no email address, account id or token in either file (acceptance greps 0); no Keychain value was read. T-14-SC: wrangler was installed only in a scratch folder, removed afterwards. Nothing contacted Cloudflare with credentials, the deploy was not run, and no `wrangler versions` call was made.

## Safe to build and serve main after this plan?

Yes. The only change under app/ is the WORKERS_DEV_SUBDOMAIN line in app/scripts/deploy-checks.mjs; nothing under app/src, app/worker, app/package.json or the Vite build input changed, so a build of main is unchanged.

The deploy's latch is now released: the `recorded` gate passes. The deploy is ready for plan 14-07, and must not be run before the orchestrator merges and pushes this wave (the deploy's origin gate needs main equal to origin/main). The first run is `npm --prefix app run deploy -- --placeholder`.

## Self-Check: PASSED

- FOUND: app/scripts/deploy-checks.mjs, 14-dashboard-readings.md, 14-device-checks.md, 14-ipad-walk.mjs
- FOUND commits: 60fea6a5 (Task 1), 82da9940 (Task 2), each an ancestor of HEAD
