# Phase 17 record: the automated run, the deploy, the CPU readings and what is open

Written by plan 17-16, Task 1, on 2026-12-17 (UTC, read from the clock). Task 3 fills "Deploy", "CPU" and "Remote read-back". Nothing is deployed.

## Automated

`sh .planning/phases/17-changes-travel-between-the-devices/17-check.sh` ran to its last line on 2026-12-17T01:03:58Z (read from the clock), in a scratch folder of its own, from a clean tree at commit 6f40734a906781d0436560d8c7c3418ef24dae14 (the commit that added the script; `git rev-parse HEAD` at the start of the run). Its last line, with exit code 1:

PHASE17 FAIL upgrade

**The automated gate stands at PHASE17 FAIL. This is not a pass and the deploy is held.** The script stops at its first failing step, which is `upgrade` (`17-upgrade-walk.mjs`, plan 17-04's walk), so it never reaches the four known walk failures below. To see every step's result, each step was also run on its own, in the script's order, with the script's own environment, by a copy of the script that goes on after a failing step instead of stopping (it differs from `17-check.sh` only where the script says `exit 1`). The two runs agree where they overlap: every step before `upgrade` passed in both.

### Per-step results (each step run on its own, same commit)

| Step | Result | Last line |
| --- | --- | --- |
| suite-app | PASS | Test Files 205 passed; Tests 6957 passed |
| suite-worker | PASS | Test Files 8 passed; Tests 210 passed |
| build, build-central | PASS | both builds exit 0 into the check's own scratch folder |
| walk, update, pens | PASS | `WALK PASS 104 checks`; `WALK PASS 26 checks`; `WALK PASS 10 checks` (six "keeps typing across Update" lines) |
| offer, policy | PASS | `CONFORM PASS 124 elements`; `CONFORM PASS 1086 elements` |
| board-webkit, board-chrome | PASS | `BOARD PASS 122 cells, 22 live` in each engine |
| rows15 | PASS | `ROWS PASS 30 rows` |
| copy-selftest, copy | PASS | `CONFORM PASS 876 checks`; `CONFORM PASS 3806 checks` |
| behind, tools | PASS | `CONFORM PASS 1294 checks`; `CONFORM PASS 4224 checks` (the pins plan 17-15 moved) |
| fake | PASS | `FAKE PASS 27 checks` |
| first-copy, old-profile, failed-upgrade, two-tabs, second-identity | PASS | `WALK PASS 52`, `34`, `22`, `8`, `6 checks` (the version pins plan 17-04 moved) |
| rows-selftest, rows | PASS | `SELFTEST PASS`; `ROWS PASS 13 rows` |
| inside-script | PASS | `PASS the row holds the script line, check-api-inside is row 6, before 7 device rows` |
| policy-03 | PASS | `PASS POLICY-03: the register holds D16 settled; ...` |
| **upgrade** | **FAIL** | `WALK FAIL 1 lines` (WebKit; Chrome passes) |
| upgrade-failed | PASS | `WALK PASS 22 checks` |
| sync (default) | PASS | `WALK PASS 30 checks` |
| sync-clash | PASS | `WALK PASS 36 checks` |
| sync-late | PASS | `WALK PASS 20 checks` |
| **sync-pens** | **FAIL** | `WALK FAIL 2 lines` |
| **sync-two-tabs** | **FAIL** | `WALK FAIL 6 lines` |
| sync-signin | PASS | `WALK PASS 22 checks` |
| **sync-offline** | **FAIL** | `WALK FAIL 2 lines` |
| sync-couldnt-check | PASS | `WALK PASS 46 checks` |
| sync-set-aside | PASS | `WALK PASS 20 checks` |
| sync-import | PASS | `WALK PASS 22 checks` |
| sync-print | PASS | `WALK PASS 6 checks` |
| **sync-narrow** | **FAIL** | `WALK FAIL 8 lines` |
| sync-recount | PASS | `WALK PASS 8 checks` |
| conform17 | PASS | `CONFORM PASS 292 checks` |
| rows17 | PASS | `ROWS PASS 14 rows` |
| privacy-gate | PASS | `PASS app/src/ui/PrivacyPage.jsx is unchanged since 974f6b69 (D-18)` |
| parity | PASS | `PASS merge.js and canonical.js are the same file in app/src/domain and app/worker` |

Both vitest projects together: 213 files, 7167 tests (the baseline's 7166 and the one test plan 17-16 added for the new address), all passing. The deploy scripts' own three files (`deploy.test.mjs`, `deploy-checks.test.mjs`, `deploy-bundle.test.mjs`): 261 tests, all passing.

### The five failing steps

The four walk modes are the known lines, each a bug row on Mark's List awaiting his answer; nothing was fixed and no walk line was weakened or skipped:

- `sync-pens` (one line per engine) and `sync-two-tabs` (three lines per engine): Cancel on a pen leaves the other device's held change held, and a Save in tab 1 does not show in tab 2's list. Rows `bug-sync-pen-cancel-keeps-held-change-back` and `bug-sync-save-missing-from-other-tab`.
- `sync-offline` (one line per engine): "Up to date." is not said in the region after Offline, Sending, Up to date for three changes. Row `bug-sync-up-to-date-not-said-after-slow-send`.
- `sync-narrow` (four lines per engine): the Clear link's tap area ends 4 px past its row at 393 and 375. Row `bug-sync-clear-tap-area-past-row-narrow`. (The same lines list "Open batch -52" beside "Clear 4" for one row; the walk's own wording, not read further here.)

The fifth is new and is not on Mark's List: **`upgrade`, `17-upgrade-walk.mjs` in WebKit**. The line is "the recipes, versions, ... and syncMeta deep-equal their snapshot, and the syncState device row's Phase 16 fields are as they were", read as "syncMeta (39 then 40 rows); syncState (the device row's key, dataVersion, cursor or copiedAt moved)". Chrome passes the same line. It failed in two runs of the whole step and in a third run of WebKit alone, the same each time (the output of the first and third are kept in the session scratchpad). Cause, from the evidence: the walk keeps the new build from reaching the server by aborting every `/api/` request of the browser context, and WebKit's context routing does not see the requests of a page a service worker controls (plan 17-14, deviation 1); the walk reports `INFO webkit /api/ requests aborted while the new build was read: 0` against 3 in Chrome. Since plan 17-13 a joined device syncs on its own when it opens, so in WebKit the new build's open run reaches the dev entry, sends the walk's one unsent edit (a new version) and takes a cursor, which adds the syncMeta row and moves the syncState row. Plan 17-04's summary predicted this ("it will matter more once plan 17-13 syncs on open"), and its own WebKit run read 0 aborted too. So this is a fault of the walk's set-up against a build that now does what it should, not a defect of the app. It is a script error of `17-upgrade-walk.mjs`, which plan 17-16 may not edit.

## Readings carried from the summaries

- `--recount` (plan 17-14, run again inside this check): `INFO recount-ms webkit 27.0` (33.0 ms at 539 records, 6.0 ms at the seed's 39) and `RECOUNT OVER 25: webkit 27.0 ms for 500 records`; Chrome `47.6`. Plan 17-14's own runs read 28.0 and 27.0 in WebKit and 48.2 in Chrome. WebKit is over the 25 ms line on the Mac, so the dirty-marker follow-up is owed (K77; the todo row `todo-sync-dirty-marker`, owner claude, is written by the orchestrator, since this plan's executor has no Mark's List tool). The reading includes the store write and the draw, so it overstates the recount alone; the iPad's own figure is not measured (A4). Research's rule is 100 ms on the iPad at 500 records; the 25 ms line is the plan's.
- CPU harness (plan 17-05, `17-cpu-harness.mjs`, local isolate CPU, median of five on a warm isolate, three runs): `CPU changes-get` (a pull page of 25) 2.01, 2.30 and 2.44 ms; `CPU changes-post` (a send of 10 edits) 4.18, 5.75 and 5.33 ms. Cloudflare has read about 2.1 to 2.3 times this kind of local figure, so a warm pull page is about 4 to 6 ms and a send of 10 about 9 to 13 ms there. Not re-run in this task.

## Open at UAT

The phase is accepted only when the rows are answered and the checks above pass. PHASE17 PASS (when it comes) is the automated gate, not acceptance.

- The five failing steps above: four bug rows awaiting Mark's answers (`bug-sync-pen-cancel-keeps-held-change-back`, `bug-sync-save-missing-from-other-tab`, `bug-sync-up-to-date-not-said-after-slow-send`, `bug-sync-clear-tap-area-past-row-narrow`), and the `upgrade` WebKit line, which needs a change to `17-upgrade-walk.mjs` (for example holding the sync lock while the new build is read, as the other walks do with `holdSyncLock`) or an answer from the orchestrator; no row exists for it yet.
- A4: the iPad's recount at 500 records is not measured; WebKit on the Mac read 27 to 28 ms (RECOUNT OVER 25), so `todo-sync-dirty-marker` (owner claude) is owed.
- A5: a POST after a run-out sign-in answers as a GET did on the iPad (opaque redirect, read as Sign in again): not observed on the iPad; check-sync-sign-in.
- A11: the sign-in page brings the maker back to the address it was given (this device page) after Sign in again: not observed on the iPad; check-sync-sign-in.
- The pen registry on an engine without Web Locks (plan 17-09's fallback): the Safari address over plain http, such as the LAN entry, has no `navigator.locks`; the fallback is unit-tested and not walked in a browser.
- K71: every open sends both the open check and the open run, one small GET more than the run alone (plan 17-13, deferred and flagged).
- What the revision of 2026-12-16 flagged:
  - plan 17-08: an updating or busy end with nothing waiting keeps the words it had;
  - plan 17-19: a replayed send that never arrived clashes when another device wrote meanwhile;
  - plan 17-09: a pen opened in another tab between the engine's lock query and the write is covered at the save, not held;
  - Couldn't check is undrawn below 1366 and has no iPad row (the walk makes it with a 503 on the pull; `--couldnt-check`, both engines).
- Known open items on Mark's List that no check asserts as wanted: `bug-p17-second-tab-keeps-old-offline-or-signin`, `bug-p17-this-device-block-lags-bar-offline`, `bug-p17-stale-rename-over-own-unsent-save`.
- The rows under "Before the deploy" in `17-device-checks.md`, by id, to be answered before the deploy: `look-sync-entry-words`, `look-sync-narrow-entry-list` (not on the list yet: it needs the walk's `--serve-lan` entry up for the iPad), `look-sync-page-without-signin`, `decide-sync-refused-end-state`, `decide-sync-sending-a-check`, `decide-sync-unreadable-pull-item`. The rows under "After the deploy" (`check-sync-mac-ipad` and the seven after it) are written once the deploy has passed.

## Deploy

Not done. The deploy is the orchestrator's (Task 2), after PHASE17 PASS on main's HEAD and Mark's answers to the rows before it.

## CPU

Not done. The local harness's readings are under "Readings carried from the summaries". The Cloudflare reading waits on check-sync-mac-ipad. The 10 ms free limit is recorded, not gated (D-14: the paid plan is Phase 18's decision).

## Remote read-back

Not done (Task 3, after the deploy).
