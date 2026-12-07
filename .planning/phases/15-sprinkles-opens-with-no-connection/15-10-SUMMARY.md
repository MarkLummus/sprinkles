---
phase: 15-sprinkles-opens-with-no-connection
plan: 10
subsystem: testing
tags: [playwright, webkit, service-worker, spike, device-checks, access, update-offer]

requires:
  - phase: 15-sprinkles-opens-with-no-connection
    provides: "15-07 Update and its walk; 15-08 the storage line and its conformance; 15-09 the Home Screen advice; 15-12 the pens walk and deploy-spike --next-build; 15-13 the durable flush; 15-05 the spike on real Access"
provides:
  - "15-check.sh: the phase's one command, ending PHASE15 PASS on a scratch build"
  - "15-device-checks.md rows 16 to 29: the end-of-phase device rows and the spike's last rows"
  - "15-SPIKE.md: the second and third spike deploys, Mark's readings of the three spike rows, and the findings for both lifecycle cases and success criterion 2 on the iPad"
affects: [15-11]

actuals:
  tokens: 16000
  tasks: 3
  commits: 3
plan_head_before: feec9a53a817b7abaead5e8cabaab21770f3d3c9
plan_head_after: 2d6fc0cd0534dc6e230ad9e3c50b079832943d49
commits: 3

tech-stack:
  added: []
  patterns:
    - "One shell script runs the suite, one scratch production build and every walk and conformance script, in 13-check.sh's step and need helpers"

key-files:
  created:
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-check.sh
  modified:
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-device-checks.md
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md

key-decisions:
  - "Deploy rows 16, 25 and 27 are owned by Claude (Mark's decision of 2026-12-06), not written to Mark's List"
  - "A navigation that showed no sign-in page after the session ran out is recorded as a finding, with an unverified hypothesis, not as a fail of the row"

requirements-completed: [OFFL-01, OFFL-02, OFFL-03]  # the plan's requirements, copied as the template asks; the device halves are pending, see Deferred Human Verification

status: complete
completed: 2026-12-07
---

# Phase 15 Plan 10: The phase's close, before the spike host comes down Summary

**One command, `15-check.sh`, proves everything a browser can prove for Phase 15 and ends PHASE15 PASS; the end-of-phase device rows 16 to 29 are written; and on the real login, on the iPad, a new build waited before the session ran out, was offered after it ran out, and a pen holding ink came back after Update with Update reached by Tab. Rows 26, 28 and 29 are all "Pass." in Mark's reading.**

## Is main safe to deploy to sprinkl.es

**Safe.** The conditions hold: PHASE15 PASS (both runs, the second after every change below); plan 15-05's SUMMARY recorded the worker passing on real Access; and rows `check-spike-new-build`, `check-spike-update-after-run-out` and `check-spike-update-with-pen` each passed in Mark's reading (no failure to waive). Production already runs this commit: the orchestrator deployed main at `feec9a53` on 2026-12-07 (row `run-offline-shell-deploy`, DEPLOY PASS, Worker version 9ea17f7b-3c90-43c3-aab2-e66b4cf33a1b). The reservations that stand are the device rows below, which are Mark's, and the iPhone, which is not observed (phone work deferred). The spike host is still up; plan 15-11 removes it.

## Accomplishments

- **`15-check.sh`** (Task 1, tracer): `PHASE15 PASS` on a scratch build under `$TMPDIR/sprinkles-15/dist-check`, never `app/dist`, twice (the second after the final edits). Steps and results of the last run:
  - suite: 167 files, 5727 tests passed (run as `cd app && npx vitest run`, as 13-check.sh does, because the npm form has hung in linked worktrees);
  - offline walk: `WALK PASS 96 checks`;
  - update walk: `WALK PASS 20 checks`;
  - pens walk: `WALK PASS 10 checks`, with six `PASS pen ... keeps typing across Update` lines;
  - offer conformance with `--selftest`: `CONFORM PASS 124 elements`;
  - policy conformance with `--selftest`: `CONFORM PASS 1086 elements`;
  - board check over `13-board-actions`, `13-board-pieces`, `13-board-sheet` and `15-board-library` with `--selftest --complete --evidence`: `BOARD PASS 111 cells, 21 live`, four `PASS coverage` lines;
  - row check: `ROWS PASS 29 rows`.
  It names no spike file, so it still runs after plan 15-11 removes them.
- **Rows 16 to 29** in 15-device-checks.md (Task 2 and Task 3's five rows). Every wait is 20 minutes (Session minutes 15 plus 5). Each source line names the script, the engine and what only a device shows.
- **The spike's last runs** (Task 3): second spike deploy (00:39Z, version 4b0a5a2c, DEPLOY PASS) and third (`--next-build`, 01:30Z, `BUILD next-build 2026-12-07T01:29:48.122Z`, version 171b73c6, DEPLOY PASS), both quoted in 15-SPIKE.md "Deploy"; Mark's three rows quoted whole with their probe pastes in "Runs"; findings in "Findings".

## Required rows and Mark's readings

| Row | Required | Mark's reading |
|-----|----------|----------------|
| `check-spike-new-build` (26) | before this plan closes | Pass. Probe at 00:40Z shows `active` activated plus `waiting` installed, update resolved; step 6 "As expected."; step 8 "Sprinkles, with no sign-in page."; step 9 "Kept on this device? Is there now." |
| `check-spike-update-after-run-out` (28) | before this plan closes | Pass. Step 7 "No sign-in" (expected a sign-in page; see Findings, not a fail of the row); step 8 probe shows `waiting` installed; step 9 "Update is in the bar." Step 6 covered by his Pass, not separately observed |
| `check-spike-update-with-pen` (29) | before this plan closes | Pass. Step 2 "Draft kept shown."; step 3 "Still shows update - did not update or reload by itself"; step 4 "Tabbing with focus rings works as expected."; step 5 "As expected." Step 1 and the return of both line and word covered by his Pass, not separately observed |
| `check-mac-cold-start-offline` (17), `check-ipad-tab-cold-start-offline` (18), `check-ipad-advice-and-home-screen` (20), `check-ipad-tab-order` (22), `check-update-across-deploys` (23), `check-sign-in-with-the-worker` (24) | at the phase's acceptance | Not yet run: written to Mark's List at the phase's end |

No required row failed, so no bug row was drafted and nothing was waived.

## Coverage per requirement: which engine or device proved which part

- **OFFL-01** (every route opens with no connection; a missing file is missing; sign-in still completes). Playwright WebKit and desktop Chrome, against `wrangler dev` with no Access: every route opened online, then again with the server really stopped (96 checks); a missing file, `/api/` and `/cdn-cgi/` not answered by the worker. iPad (spike host, plan 15-05): Sprinkles opened with recipes in Airplane Mode in a Safari tab and as a Home Screen app, on the first spike build, by Mark's report in chat. **Device-unverified, pending rows 17, 18 and 24:** the Mac's Safari and the iPad on sprinkl.es, and the sign-in completing with the worker installed. **Not observed, phone work deferred:** the iPhone.
- **OFFL-02** (a new build is offered and waits; a pen holding ink survives Update). WebKit and Chrome: the offer, the press, the second tab, closing every tab (update walk, 20 checks). WebKit only: six pens and a refused write and a genuine rebuild across a real reload (pens walk, 10 checks). iPad on real Access, the spike host (rows 26, 28, 29, Mark): the new build waiting before the session ran out and starting on the next cold open (D-08); the new build deployed after the session ran out, with no Update while it was out and Update afterwards; the pen back with "Draft kept." after Update, the second tab waiting for its own press, Update reached by hardware Tab. **Pending:** row 23 confirms it on sprinkl.es after the next deployed change; row 22 does the Tab order on sprinkl.es. **Not observed:** the Mac and the iPhone.
- **OFFL-03** (the app asks the browser to keep its storage, shows whether that was granted; advice on Safari tabs on the iPad and iPhone). WebKit and Chrome: the storage line in its four states, the advice and Home's foot link against sketch 020's boards (1086 elements). iPad (plan 15-05): a Safari tab refused the request, a Home Screen app was granted. **Pending:** rows 17 and 18 (the storage line's words on the Mac and the iPad) and row 20 (the advice and the Home Screen app on the iPad). **Not observed, phone work deferred:** the iPhone's advice (rows 19 and 21 are not written) and its storage line.

## Deviations from Plan

**1. [Rule 1 - plan wording corrected] The update walk runs in WebKit and Chrome, not WebKit only.** The plan says the update and pens walks are WebKit only. Plan 15-07's SUMMARY and this run's output show the update walk in both engines (`PASS update offered (webkit)` and `(chrome)`, 20 checks). The rows' source lines and 15-check.sh's closing NOTE say: the pens walk WebKit only; the offline walk, the update walk and both conformance scripts WebKit and Chrome. This widens nothing past what ran. Commit 80960b83 carries the script; the rows are in 78fd7820.

**2. [Rule 1 - row wording] Row 26's steps 6 and 9, and the policy-page steps of rows 17 to 19.** The plan said to open the policy page "from Places". Places holds Home and Search only; the policy page is Home's foot link "Privacy and network policy". Mark asked what it meant; the orchestrator changed the row on the List and I mirrored it in 15-device-checks.md, and gave rows 17, 18 and 19 the same words at their policy-page steps. Commit 2d6fc0cd.

**3. [Owner change, from the orchestrator] Rows 16, 25 and 27 are Claude's deploys**, owner `claude`, not written to Mark's List (Mark's decision of 2026-12-06). Their set-ups and the check rows that used to say "run row on the Mac" say "ask Claude to run it and wait for Claude's DEPLOY PASS". Row 16 is recorded done with the orchestrator's 2026-12-07 readings.

**4. [Rule 3 - environment]** `app/node_modules` is a symlink to the main checkout's, not committed.

## Findings worth carrying forward

- A top-level navigation showed no sign-in page after the session had run out, twice on the iPad (`check-spike-run-out` step 5 in plan 15-05 and `check-spike-update-after-run-out` step 7), while a fetch ping returned `opaqueredirect`. The cause is not shown; 15-SPIKE.md states one hypothesis, explicitly unverified (the Access team-domain session outliving the 15-minute application session), and what would confirm it (the team-domain session length in Zero Trust settings, or a run after a full Access logout). For SIGN-04, "Sign in again" must not rely on a navigation showing a sign-in page.
- Row 28's order of events is not fully separated: the probe read at step 8 follows a navigation that needed no sign-in, so it is not shown whether the worker update check found the new build before or after the session was renewed. The tab's behaviour at step 6 (no Update, still working) is covered by Mark's Pass, not separately observed.

## Known Stubs

None. This plan adds no UI.

## Threat Flags

None. No network endpoint, auth path or file-access pattern was added; only scripts, rows and the spike record.

## Deferred Human Verification

All Mark's, written to his List by the orchestrator at the phase's end (human_verify_mode end-of-phase), in this order:

1. `check-mac-cold-start-offline` (17)
2. `check-ipad-tab-cold-start-offline` (18)
3. `check-ipad-advice-and-home-screen` (20): written because decision 12 is advise
4. `check-ipad-tab-order` (22)
5. `check-sign-in-with-the-worker` (24): after row 17, in the same Mac Safari
6. `check-update-across-deploys` (23): waits for the first later deploy of a changed build; Claude says when

Not written: `check-iphone-tab-cold-start-offline` (19) and `check-iphone-advice-and-home-screen` (21), because Mark's phone deferral of 2026-11-27 stood for Phase 15. The iPhone's cold start and advice are **not observed, phone work deferred**, and the iPhone half of OFFL-01 and OFFL-03 is **device-unverified** at the phase's close. Rows 16, 25 and 27 are Claude's deploys and not on his List. A failing required row (17, 18, 20, 22, 23, 24) blocks the phase's acceptance until fixed or waived by Mark in his own words on a decide row; a failure becomes a bug row for his triage, never a fix.

## Self-Check: PASSED

- FOUND: 15-check.sh, 15-device-checks.md, 15-SPIKE.md (all under `.planning/phases/15-sprinkles-opens-with-no-connection/`)
- FOUND commits: 80960b83, 78fd7820, 2d6fc0cd
- PHASE15 PASS and ROWS PASS 29 rows after the final edit; 15-SPIKE.md holds no email address and no 32-character hex run.
