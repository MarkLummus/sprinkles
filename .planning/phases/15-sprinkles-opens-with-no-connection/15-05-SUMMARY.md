---
phase: 15-sprinkles-opens-with-no-connection
plan: 05
subsystem: infra
tags: [cloudflare-access, spike, service-worker, home-screen, ipad, mark-list-rows]

requires:
  - phase: 15-sprinkles-opens-with-no-connection
    provides: "plan 15-04's live spike host, probe walk, row check and 15-SPIKE.md"
provides:
  - "15-SPIKE.md Runs, Findings and D-04 filled from Mark's five device rows"
  - "15-device-checks.md rows 7 to 13 (device runs) and rows 14 and 15 (decide-home-screen-advice, decide-manifest-and-icon)"
  - "the D-04 determination: the login completes inside a Home Screen app on the iPad, so D-04's branch does not apply (iPad alone; iPhone not observed)"
affects: [15-06, 15-07, 15-08, 15-09, 15-10, 15-11]

actuals:
  tokens: 36000
  tasks: 3
  commits: 2
plan_head_before: ca84f0382e23d2ca8d498bebf11e586681a1b4c4
plan_head_after: 1c4be87e2e221f1e5a443ff541dfab2ef228cfc6

tech-stack:
  added: []
  patterns:
    - "A device finding says what was seen, where and when, and writes 'not observed' for the rest; a failed row is quoted as it stands and recorded as a finding, not redone"

key-files:
  created:
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-05-SUMMARY.md
  modified:
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-device-checks.md

key-decisions:
  - "D-04 determination: the login completed inside Sprinkles' own Home Screen app on the iPad and returned to it; the branch does not apply, resting on the iPad alone"
  - "Recommended option on decide-home-screen-advice: advise (the evidence covers the iPad only)"
  - "The run-out check's step 5 failed (no sign-in page); it is recorded as a finding with what the built worker rules out and what stays open, and no cause is asserted"

requirements-completed: [OFFL-01, OFFL-03]

coverage:
  - id: D1
    description: "The spike host answers the login on every path from outside, and the probe walks clean in WebKit before any device row was handed over"
    requirement: OFFL-03
    verification:
      - kind: e2e
        ref: "15-probe-walk.mjs (PROBE PASS 15 checks); curl readings in 15-SPIKE.md Spike host (no 200)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A finding for every D-01 item from Mark's device rows, with 'not observed' where the runs did not show it, and the D-04 determination"
    requirement: OFFL-03
    verification: []
    human_judgment: true
    rationale: "The findings read Mark's own pastes and notes on real devices; whether they are enough is a judgment, and the iPhone and the run-out return path are unobserved"
  - id: D3
    description: "The decision-12 row and the manifest-and-icon row, word for word, passing the row check (ROWS PASS 15 rows)"
    verification:
      - kind: other
        ref: "node 15-row-check.mjs (ROWS PASS 15 rows)"
        status: pass
    human_judgment: true
    rationale: "Mark answers both rows; the words are his to keep, change or drop"

duration: about 2h (spanning one checkpoint while Mark ran the devices; the executor's own work about 50 min)
completed: 2026-12-06
status: complete
---

# Phase 15 Plan 05: The device spike runs Summary

**Mark's runs on the Mac and the iPad show the login completing inside Sprinkles' own Home Screen app (D-04's branch does not apply, on the iPad alone), an update after run-out failing cleanly with the old worker still serving, and a run-out step that failed to show a sign-in page, recorded as a finding with its cause left open.**

## Main is safe to deploy to sprinkl.es, with reservations

The plan's four conditions are shown on real Access by Mark's readings, so main is safe by that rule from this wave on:

- **The sign-in completes in a Safari tab.** Mac (`check-spike-mac`, Mark: "Pass.") and iPad tab: afterwards the probe read an active, controlling worker, a manifest 200 and a Ping `basic` 404 that reached the Worker, which a signed-out request would not have got.
- **No sign-in page was kept or shown in place of the app.** After the session ran out, `/privacy` "showed without login" from the device's copy and `/` opened Home; the update failed and the old worker kept serving.
- **A missing file was reported missing.** The Mac's `/nope.js` step passed; every Ping to `/api/ping` answered `basic` 404.
- **The app opened with no connection.** In an iPad Safari tab, in the iPad's Home Screen app (both Mark in chat, "Sprinkles, with recipes") and on the Mac (`/privacy` with Wi-Fi off, Pass).

Reservations the orchestrator should weigh, none of which the plan lists as a blocker: the iPhone is not observed (phone work deferred); the login's return to a non-app address with the worker installed was never exercised on real Access, since the run-out step meant to do it showed no sign-in page (Findings, "return path"); the iPad tab row carries only the probe paste for steps 1 to 4, not Mark's per-step words.

## Accomplishments

- **From outside (Task 1).** Every try.sprinkl.es path answers 302 to the Access login with no cookie; `/cdn-cgi/access/authorized` answers 400 from Access itself, not the app and not a 200. The probe walk reran clean (`PROBE PASS 15 checks`) on a fresh scratch build. Thirteen device rows were written and passed the row check.
- **Mark's runs (Task 2, the checkpoint).** The orchestrator wrote rows 7, 8, 9, 12 and 13 to Mark's List; Mark ran all five. The iPhone rows 10 and 11 were not written: phone deferral stood.
- **Findings, one per D-01 item (Task 3).**
  - **Login inside a Home Screen app (iPad):** a sign-in page inside Sprinkles' own app, a code asked for, back to Sprinkles in the app (Mark's pass). It did not carry the Safari sign-in from 22:19Z; why is not shown (separate store or ended session), and no run without the wait was made.
  - **Update after run-out:** `SecurityError: Script ... sw.js load failed`; controller true, the registration still `active`, nothing waiting.
  - **Return path:** not observed. `check-spike-run-out` step 5 (`/assets/probe?after=1`, typed in full) showed the probe with no sign-in page and Mark marked the row "Fail."; no sign-in happened, so SIGN-04's return leg is unobserved. From the built worker: its precache and navigation rule could not have answered that address, which rules out the worker; a silent re-issue by Access is not ruled out and not shown, and the probe records no `location.href`.
  - **Manifest:** the probe's network read is 200 `application/manifest+json` behind a valid session in all three contexts; the Home Screen icon's name was not written, so the browser's own load is not observed.
  - **SIGN-04 side by side:** run-out and per-application revoke both `opaqueredirect`, status 0 (the revoke ran on an already expired session, so it is not independent and does not show a revoke ending a live session); offline on the Mac is a thrown `TypeError`; offline on the iPad is not observed (no ping recorded). A script can tell a redirect from being offline.
  - **Storage:** `persist()` was refused in a Safari tab on the Mac and the iPad and granted in a Home Screen app; whether a grant lifts the seven days is not observed (needs a week).
  - **iPad identity:** `MacIntel`, a Mac user agent and `maxTouchPoints` 5 (the Mac reads 0), as research A2 expected.
- **D-04.** The branch does not apply: no device observed failed; the iPad alone, one run.
- **Rows 14 and 15** are written word for word in 15-device-checks.md: `decide-home-screen-advice` (recommended `advise`, evidence from D-04 and Findings, the iPad and iPhone words, the two proposed sentences) and `decide-manifest-and-icon` (recommended `as-proposed`).

## Mark's answers and the rows

- Written to Mark's List by the orchestrator and resolved by Mark: `check-spike-mac`, `check-spike-ipad-tab`, `check-spike-ipad-home-screen`, `check-spike-run-out` (marked "Fail."), `check-spike-revoke`.
- Not written (phone deferral stood): `check-spike-iphone-tab`, `check-spike-iphone-home-screen`. The iPhone's findings read "not observed, phone work deferred"; OFFL-01's and OFFL-03's iPhone half stays **device-unverified** at the phase's close (plan 15-10).
- To write (the orchestrator, from this summary): `decide-home-screen-advice` and `decide-manifest-and-icon`, with the fields in 15-device-checks.md rows 14 and 15.

## Task Commits

1. **Task 1 (tracer): outside readings, probe walk, device rows 7 to 13** - `9fea3f9a` (feat)
2. **Task 2: Mark's device runs** - no commit (a checkpoint)
3. **Task 3: runs, findings, D-04, rows 14 and 15** - `1c4be87e` (docs)

**Plan metadata:** the commit that adds this SUMMARY.

## Decisions Made

- D-04 is determined on the iPad's evidence alone and says so; no finding was written as observed where Mark's paste or note did not show it.
- The cross-references in rows 9, 11, 12 and 13 name row ids (`check-spike-ipad-tab`, `check-spike-iphone-tab`, `check-spike-run-out`) instead of row numbers, as the rows read on Mark's List.
- Row 11's first step was reworded to start a sentence with "Tap the Page Menu button, then Share." so the plan's grep count holds; its meaning is unchanged.

## Deviations from Plan

**1. [Rule 3 - Blocking] `app/node_modules` symlinked to run the build and the probe walk**
- **Found during:** Task 1
- **Issue:** the worktree has no `app/node_modules`; the plan allows no install.
- **Fix:** an untracked symlink to the main checkout's `app/node_modules` (git-ignored); nothing installed. The orchestrator can delete the symlink at merge.
- **Files modified:** none tracked.

**2. [Rule 1 - Reading] `/cdn-cgi/access/authorized` answers 400, not a redirect**
- **Found during:** Task 1
- **Issue:** the plan expects every path to redirect to Access; this one is Access's own error page for a call with no sign-in code.
- **Fix:** recorded as it stands, with the reason it is neither the app nor a 200. No other path deviated.

**3. [Mark's result] `check-spike-run-out` failed at step 5**
- **Found during:** Task 3
- **Issue:** the check meant to show the sign-in page and its return showed the probe with no sign-in page.
- **Fix:** recorded as a finding under the return path, not redone, with no cause asserted (per the coordinator). SIGN-04's return leg is therefore not observed.

**Total deviations:** 3 (one blocking, one reading, one device result). **Impact:** none on scope; nothing under `app/` changed.

## Issues Encountered

- **Run-out step 5, the return leg of SIGN-04, is open.** If plan 15-10 or SIGN-04 needs it, it needs a case where the team's own session is also gone, which a typed address in the same Safari did not produce.
- **Step 8 of the run-out row recorded no ping,** so the iPad's own offline answer to the Ping is not observed; the Mac's thrown `TypeError` is the only offline reading.
- **Mark's List and pasting from the iPad:** Mark noted that pasting from the iPad trips up the page when it is open on several screens; one row's note was briefly wiped and restored by the orchestrator from the earlier read. Outside this plan; mentioned because the findings quote that restored text.

## Authentication Gates

None for the executor.

## Known Stubs

None. The two `Not yet run.` lines left in 15-SPIKE.md (Decision 12, Teardown) are the record's open sections for plans 15-06 and 15-11.

## Threat Flags

None beyond the plan's register. T-15-15 held: the revoke named the spike application only, and sprinkl.es stayed signed in. T-15-40: the Home Screen login was exercised (the app asked for a sign-in after the wait) and the run-out failure is recorded as not observed, not as a pass.

## Verification Results

- Row check: `ROWS PASS 15 rows`. `grep -c 'Not yet run'` in 15-SPIKE.md is 2 (at most 3). `PROBE PASS` appears on 2 lines. `Users, then Revoke` 1, `assets/probe?after=1` 1, `sprinkl.es/probe` 0, `Tap the Page Menu button, then Share` 2, `this tab's copy goes with it` 1, `Make this window wider first` 1.
- 15-SPIKE.md holds no email address and no 32-character hex run.

## Next Phase Readiness

- Plan 15-06 takes rows 14 and 15 to Mark and records his answers. The recommended `advise` rests on the iPad alone.
- Main may be deployed on the plan's rule above; the return path with the worker installed and the iPhone remain open for plan 15-10 and for Mark's phone decision.

## Self-Check: PASSED

- Files exist: 15-SPIKE.md, 15-device-checks.md, 15-05-SUMMARY.md (phase folder).
- Commits `9fea3f9a` and `1c4be87e` are on the branch.
