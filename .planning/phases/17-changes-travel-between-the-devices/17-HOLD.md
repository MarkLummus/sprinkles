# Phase 17: execution on hold (2026-12-16)

**Hold lifted the same day.** Wave 1 was merged at `631aea09` (build passes; 199 test files, 6623 tests, all
passing) and the route under "Decided by Mark after the clear" is in force. The sections below "Where the run
stands" describe the state before that merge and are kept as the record.

Mark paused `/gsd-execute-phase 17` after wave 1 to have Astra 6.3 review the plans as revised in rounds 4
and 5, then asked for a stop so he could clear and restart. Nothing below is decided; the next step is his.

## Where the run stands

- `main` is at `185b1558` (plans after rounds 4 and 5), pushed. No phase 17 code is on `main`.
- Wave 1 (17-01, 17-02, 17-03, 17-04, 17-17) is built, each plan in its own worktree, SUMMARY committed
  there. **Not merged.** Each executor's own full-suite run passed; no post-merge build or test run exists.
- Waves 2 to 11 (17-05 to 17-16) have not started.
- `STATE.md` and `state.json` are modified and uncommitted (`state.begin-phase` ran). This file, the Astra
  review and Bishop's verdict are uncommitted too, on purpose: a commit moves `main` off the worktrees' base.

| Plan | Worktree branch | Head |
|---|---|---|
| 17-01 | worktree-agent-a54d9e9cd77fa862a | d4d8618f |
| 17-02 | worktree-agent-a8319612d94e2912f | 7835d518 |
| 17-03 | worktree-agent-ad8b8bea3161ee9cb | 30e60903 |
| 17-04 | worktree-agent-a30da09b9c41ba248 | 35ece6f8 |
| 17-17 | worktree-agent-a62d12ac0a6c77d23 | 6c83f979 |

Worktrees are under `.claude/worktrees/agent-<id>`. The wave manifest that `worktree.cleanup-wave` needs,
with all five entries recorded, is `.gsd-returns/wave1-run/wave1-manifest.json` (ignored by git), beside the
plan index, the executor brief and the record script used for the dispatches. Baseline before wave 1: 194
test files, 6434 tests, all passing.

To merge wave 1 later: `gsd-tools query worktree.cleanup-wave --manifest <that manifest>` from the main
checkout, then the build and full suite, then the tracking update for the five plans, then push.

## The Astra review

- Review: `.review-diagnostics/20261216T113600Z-astra-after-round-5/gsd-review-opencode-astra.md`
  (22 HIGH, 31 MEDIUM, 7 LOW by its own rating; "Revise before execution").
- Bishop's verdict, same folder, `verdict-astra.md`: 48 rows after merging repeats; 23 confirmed, 25 partial,
  0 refuted; by the rubric 3 HIGH, 22 MEDIUM, 23 LOW. Astra's own probes were not re-run. Nothing is a
  device reading.

Confirmed HIGH (all narrow sequences or races; the rubric has no likelihood term):

1. A2, plans 17-01 and 17-08 (17-06 carries the rule): after a lost reply the device adopts only an exact
   echo of what it sent. A revert, then another device's write or a merged answer, is overwritten with no
   copy and no word. 17-01 is built.
2. A8, plan 17-05: a D-11 restore's read-back checks only the version's rev and seq, so it can land over a
   version another request locked in between (breaks D-17). Nothing is lost.
3. A25, plan 17-09 (with 17-06): the pen guard reads `navigator.locks.query()` once; a pen opened between
   that and the page's write is not guarded, and a batch amend then writes its old parts back.

MEDIUM rows that touch built wave 1 plans: A1 (17-01, restore does not check the body's own id), A5 (17-03,
`kept_at` stored but never returned, 17-06 sorts by it), A7 (17-04, walk controls: the executor already
filled the Version name), A47 (17-17, test file: the executor already moved it).

Astra's closing question for Mark: may a sync run report success when the device cannot establish that its
copy is current? Related plan rows: `decide-sync-unreadable-pull-item`, `decide-sync-failed-nothing-waiting`.

## Decided by Mark after the clear (2026-12-16)

- Astra's closing question: **no.** A sync run that cannot establish that the device's copy is current never
  reports success, so the bar and This device never read "Up to date" after a failed check. This overturns the
  as-built fall-through in 17-02 (lines 22, 74, 117) and 17-08 line 100, and answers
  `decide-sync-failed-nothing-waiting` ahead of 17-14 and 17-16. `decide-sync-unreadable-pull-item` stays open,
  narrowed to whether the device may step past the bad item.
- Route approved: (1) merge wave 1 as built; (2) Sid draws the failed-check state ("Couldn't check" proposed)
  for Mark's look; (3) after his approval, one targeted plan revision (17-02 follow-up, 17-08, 17-10, 17-11,
  17-14, 17-16) with one Bishop recheck; (4) waves 2 and 3 run meanwhile, A8 as an executor note on 17-05 and
  A5 on 17-06. A25 goes as a note on 17-09; A2 needs a follow-up to the built 17-01 rule before wave 4.
- Later the same day Mark approved the Couldn't check board (sketch 021 decisions 15 to 17) and widened step (3):
  the one revision pass also covers A2 (a follow-up plan to the built 17-01 rule, and 17-08) and A25 (17-09, in
  the plan text and not as a note). Still one planner pass and one Bishop recheck.
- Paths in this file under `.gsd-returns/` and `.review-diagnostics/` are relative to this phase folder; both
  are ignored by git.

## Standing agreements from this session

- No more planner/Bishop revision rounds on these plans without Mark's say (five rounds was a failure mode).
- Round 5's open MEDIUM is carried as an executor note at the end of `17-06-PLAN.md`.
- `todo-p17-plans-round-4` on Mark's List is closed.

## Resume here (updated 2026-12-16, after Mark's two answers, the narrow second pass and Bishop's recheck)

State: waves 1 to 10 are built (18 of 19 plans; 17-15 merged at b577a205, build passes, 213 test files and 7163
tests passing; 17-14 and 17-15 added no file under `app/`; quick 261216-qpj then took the suite to 7166 tests).
Only 17-16 is left. On 2026-12-16 the five answer-only rows under "Before the deploy" in `17-device-checks.md`
were written to Mark's List early, word for word (`look-sync-entry-words`, `look-sync-page-without-signin`,
`decide-sync-refused-end-state`, `decide-sync-sending-a-check`, `decide-sync-unreadable-pull-item`);
`look-sync-narrow-entry-list` is not written yet, since it needs the walk's `--serve-lan` entry up for the iPad. With 17-13 a joined device syncs on its own (on open, online, return to the page, a second after a
Save). In 17-13 Hicks changed a built 17-08 rule in `sync.js` in its own commit (d6d5a249: the counts and the
device row each have their own read sequence, so a run's end no longer drops an in-flight re-read's answer about
the stored failed state); only Hicks has looked at it, and the phase's code review should. From 17-11 on, main is NOT safe to deploy until 17-16 (the first build with a button that sends). Nothing is deployed.

In 17-08 Hicks changed a built 17-06 rule in `applySent` (commit ee14762e, three lines: a late answer at the base
rev is no longer taken for the same answer met twice while the stored record is still the sent body). Bishop
checked it on 2026-12-16: right, with notes. The defect was real (the real Worker in workerd gives that answer
for the ordinary CLASH-03 case, and the edit waited for ever); the new condition holds in every case traced.
Left from that check:

- Done on 2026-12-16 as quick 261216-qpj (merge 5372dbb5; 213 files, 7166 tests passing; the three new tests
  fail with ee14762e reverted). The amend-save test uses the store's real answer (the stored batch, differing
  from the sent body only in `changed`); one clause of the condition stays unpinned, since it matters only for
  an answer the Worker never sends. The item as first written: pin the rule at the repository
  seam in `app/src/store/sync-apply.test.js` with a store-shaped late answer (base body, base rev, base seq),
  with and without a pen, and one test for an amend save that changes no part; say the exception in the comment
  at `app/src/store/repository.js` about line 1223; correct `17-06-SUMMARY.md` line 116 and the "plan 17-07's"
  wording in `17-08-SUMMARY.md` deviation 1 (the rule is 17-06's).
- On Mark's List as `bug-p17-second-tab-keeps-old-offline-or-signin`: a tab whose run ended busy does not hear
  the other tab's offline or signedOut, in either direction, until its own next run. If Mark answers Fix before
  wave 8, it rides 17-13 as an executor note; otherwise a quick task.

The one plan revision is done and committed, with Bishop's recheck. No further round has run.

- New plans, both wave 3 and sharing no file: 17-18 (Couldn't check in `app/src/domain/syncState.js`, follows
  built 17-02) and 17-19 (the lost-reply rule, A2, and the repository half of the pen guard, A25; follows built
  17-01 and 17-06). Both are in 17-08's `depends_on`. Waves 4 to 11 keep their numbers.
- Revised: 17-08, 17-09, 17-10, 17-11, 17-14, 17-16. Not edited by the planner: every built plan, 17-12, 17-13,
  17-15.
- Bishop's verdict: A2 closed as written. Item 1 delivered for a run that ends failed, every word from the board.
  A25 partly: the batch save and the guard in the engine's tab are closed; the other-tab gap stays, covered by
  the checked saves, except one save (F1 below).
- Bishop's lower findings are executor notes at the end of 17-08 (F5, F6, F8, F10), 17-13 (F3, F9), 17-15 (F4)
  and 17-19 (F7). The notes on 17-13 and 17-15 are appended sections; their plan text is unchanged.

Mark answered both rows on 2026-12-16, and the one narrow second pass he approved has run, with Bishop's one
recheck. No further round.

- `decide-p17-rename-over-changed-recipe`: "Fix it now". `saveRecipe` takes what the form read (17-19 Task 3,
  wave 3) and the Rename caller passes it (17-09 Task 3, wave 5). A recipe is one part (D-09), so a stale Rename
  is a clash at the store: the Rename stands, the other device's recipe is kept as a copy, and both devices list
  it under To look at. No new words. Between wave 3 and wave 5 `saveRecipe` has no caller passing `expected`;
  no built app can sync in that window (Bishop confirmed: the engine is wired in 17-09, the same plan).
- `decide-p17-updating-reads-couldnt-check`: "Yes". In 17-08 a run that ends `failed` or `updating` sets the
  stored failed state; only an `ok` end clears it; `busy`, offline, signedOut and tooOld leave it. The test
  set-ups that stopped the open run with an `updating` answer now hold the sync lock (17-13 by the lease row,
  17-14 and 17-15 by `holdSyncLock` on the Web Lock `sprinkles-sync`).
- Second pass edited 17-08, 17-09, 17-12, 17-13, 17-14, 17-15, 17-19. Bishop: both jobs delivered with notes, no
  HIGH, no MEDIUM. The eight LOW findings are executor notes at the end of 17-19, 17-08, 17-13, 17-14 and 17-15.
- One residual an executor cannot repair, on Mark's List as `bug-p17-stale-rename-over-own-unsent-save`: with
  two tabs on one device, an unsent Rename of the device's own between the pull and the stale form still lets
  the stale form erase the pulled change with no copy.

Wave 11 (17-16) is part built. Task 1 is merged at d1d4dc24 (build passes; 213 test files, 7167 tests): the
deploy's outside check asks the login for `/api/changes`, `17-check.sh` runs every check of the phase, and
`17-RECORD.md` stands at PHASE17 FAIL. No `17-16-SUMMARY.md` exists and the plan is not marked complete. Every
step of `17-check.sh` passes on its own except five: the four walk modes above, and `upgrade`
(`17-upgrade-walk.mjs`, WebKit only), which fails first, so the script's last line today is `PHASE17 FAIL
upgrade`. That one is an error in the walk script (its `/api/` block does not reach a service-worker page in
WebKit, and since 17-13 the new build syncs on open); it is on Mark's List as
`bug-sync-upgrade-walk-webkit-syncs-on-open`, fix recommended, and is not fixed before he answers.

The phase's code review ran early, on 2026-12-17, so it lands before the deploy: `17-REVIEW.md` (0 critical,
2 warnings, 4 info; d6d5a249 and ee14762e both judged sound), with Bishop's verdicts at its end. From it, on
Mark's List: `decide-sync-change-held-behind-kept-draft` (a kept draft holds its version, that version's batches
and the recipe's name, and the bar reads Up to date meanwhile; confirmed; needs his decision and probably Sid),
`bug-sync-up-to-date-when-device-store-unreadable`, `bug-sync-save-waits-when-other-tab-run-ends-quiet` and
`bug-sync-couldnt-check-flashes-while-recovering`. None of the four stops `17-check.sh`; whether the decide row
must be settled before the deploy is Mark's to say. IN-01 and IN-04 have no row. The review gate at the phase's
end need only cover what changes after f3a767f3.

Added 2026-12-18. Mark answered the four decide rows: `decide-sync-refused-end-state`, `decide-sync-sending-a-check` and
`decide-sync-unreadable-pull-item` as built, and `decide-sync-change-held-behind-kept-draft` `narrow-and-say`. Quick 261218-ppi
(merge 57a66d40; 213 test files, 7189 tests, build passes) narrowed the guard to the record a draft or pen edits: plan and
record hold their version, amend its batch, edit its version and recipe, an open Rename form its recipe. The "say so" half is
not built: Sid drew it (sketch 021 decision 18, boards `change-held-behind-draft.html` and its picks board), and it waits on
`look-held-change-board`, `decide-held-change-own-state-or-look-at`, `decide-held-change-words` and
`decide-held-change-place-in-order` on Mark's List. Whether the deploy waits for that build is Mark's to say; he has not said.
On main at 57a66d40 the walk's `--pens` (26 checks) and `--two-tabs` (36 checks) pass in WebKit and Chrome; the whole of
`17-check.sh` has not been run from main since this merge, and "## Automated" in `17-RECORD.md` still describes 75bb92e0.
`17-device-checks.md` gained row 15, `check-sync-pen-lets-rename-and-batch-in`, not yet walked in WebKit.

Added 2026-12-19. The "say so" half is built: quick 261218-t4l, merged at 8400cbc3, after Mark approved board R4_Held and
its three picks (sketch 021 decisions 19 to 22). The bar reads "N changes not shown" in Up to date's place and This device
lists each held record under "Not shown yet". On main at 8400cbc3: 213 test files, 7239 tests, the build passes. The
executor's runs on the switch-on build: the conform `--selftest` passes 168 checks in WebKit and in Chrome, the walk passes
29 checks in `--pens` and 20 in `--two-tabs` in each engine; the verifier reran `--pens` and the conform stages
`notices,look,held` in WebKit. So the deploy no longer waits for this build. Owed: the conform frame `hw724` (the bar at 724
with Update offered) is not measured; the whole of `17-check.sh` has still not been run since 57a66d40; nothing has been on a
device. Device-check rows 15 and 16 (`check-sync-pen-lets-rename-and-batch-in`, `check-sync-held-change-says-so`) are in
`17-device-checks.md`; row 16's kept-draft steps are walked in WebKit except its step 6, row 15 is not walked. Two defects
the verifier found are bug rows on Mark's List: `bug-sync-held-line-stays-after-draft-dropped` and
`bug-sync-held-line-not-said-after-sending-open`.

What is left of 17-16, all the orchestrator's until Task 3:

1. Mark's answers to the five gating bug rows and the "Before the deploy" rows; each fix through `/gsd-quick` or
   `/gsd-quick-batch`; then `17-check.sh` from main to PHASE17 PASS, and "## Automated" in `17-RECORD.md`
   rewritten for that commit.
2. `look-sync-narrow-entry-list` written to the List once the walk's `--serve-lan` entry is up from main (it
   needs the switch-on build in `${TMPDIR}/sprinkles-17-check/dist-central`); stop it by pid after his answer.
3. Ask Mark, then the deploy from main (Task 2), its lines pasted; after DEPLOY PASS the eight "After the deploy"
   rows and `todo-sync-dirty-marker` (text in Hicks's hand-back for Task 1: the recount read 27 to 28 ms in
   WebKit for 500 records) go on the List.
4. After Mark answers `check-sync-mac-ipad`: the CPU reading through the read-only Cloudflare MCP.
5. A continuation executor for Task 3 (the record of the deploy, the CPU and the remote read-back) and the
   SUMMARY; then the phase-end gates (code review, which should read d6d5a249 in `sync.js`; verification).

Next steps, in order:

1. Done: 17-18 is built and merged.
2. Done: 17-19, wave 4 (17-08) and wave 5 (17-09) are built and merged. Waves 6 to 8 (17-10, 17-12,
   17-11, 17-13), wave 9 (17-14, the walk) and wave 10 (17-15, conformance) are built too. Next: wave 11
   (17-16). 17-16 is not autonomous, and its `17-check.sh` cannot end PHASE17 PASS while a walk mode fails (see
   "The walk's failing lines" below).
3. The deploy is held: it applies migration 0002 to the central store and moves devices to database version 12.
   Ask Mark before running it.

The walk's failing lines (17-14, WebKit and Chrome alike; nine modes pass, four fail, each on a line that
reports what the app does; `--serve-lan` was written and not started). Each is a bug row for Mark; nothing is
fixed before he answers. 17-16 needs every mode to pass, so each row must end in a fix or a changed walk line:

- `--pens`, `--two-tabs`: Cancel on a pen leaves the held change held until the next run
  (`bug-sync-pen-cancel-keeps-held-change-back`, major, cause not traced).
- `--two-tabs`: a Save in tab 1 does not show in tab 2's list (`bug-sync-save-missing-from-other-tab`).
- `--offline`: "Up to date." is not said after Offline, Sending, Up to date for three changes
  (`bug-sync-up-to-date-not-said-after-slow-send`).
- `--narrow`: Clear's tap area reaches 4 px past its row at 393 and 375
  (`bug-sync-clear-tap-area-past-row-narrow`; may be the wanted 44 px tap area).

Bishop traced the Cancel defect on 2026-12-16 (proven with Node's own lock manager, not in a browser): in
`app/src/ui/openPens.js`, `devicePenVersionIds()` issues `locks.query()` in the same step as the pen's release;
the request's promise settles first, so `forget` drops the entry from `myLocks`, the query still lists the lock,
and the subtraction at lines 96 to 99 finds nothing. The closed pen counts as open and `applyHeld` holds. Fix
sketch (a quick task, one file): keep the request's settle promise on the entry, await it for every released
entry before `locks.query()`, drop the `granted`/`gone` subtraction. It needs one measure in WebKit and Chrome
that a query after the settle no longer lists the lock. The missing test, for `openPens.test.js` with no lock
stub: register a pen, wait 20 ms, expect the device set to hold it, close it, expect the device set not to hold
it in the same step. Rename-cancel and Edit-cancel use the same registration (not probed). Also seen: the
engine's `applyHeld` posts no `ran` message, so another tab is not told of a change a pen close lets in. The
probes are in the session scratchpad (`probe3/`), not in the repo. The row carries all of this.

17-15's conform (the seven sketch 021 boards, WebKit and Chrome): CONFORM PASS 292 checks, no FAIL, no fix under
`app/`; the two Phase 16 conform scripts pass with their moved checks. The Clear overhang is in the approved
board too (692 against 688 at 1366 in all four rows), so the build matches the board and the walk's rule is the
stricter one; the row says so. One unexplained one-off for Bishop's phase check: in one Chrome run made beside a
WebKit run, Couldn't check stood for 30 s after the failed route was let go and Check now was pressed; it did
not recur, and the conform's `recover` step now asks again up to four times, which could hide a slow recovery.

`--recount` read 28.0 ms in WebKit for 500 records (RECOUNT OVER 25), so 17-16 writes the dirty-marker todo (K77).
The walk's pictures are in the session scratchpad only (`shots/`), not in the repo.

Known and not built: Couldn't check is not drawn below 1366 (the plans reuse the same library pieces and flag
it); Couldn't check has no iPad check, since neither the hosted address nor the LAN entry can be made to fail a
check on demand (17-14 walks it in WebKit and Chrome on the Mac; named in 17-16's "Open at UAT").

Open on Mark's List for this phase: `bug-p17-stale-rename-over-own-unsent-save`,
`bug-p17-second-tab-keeps-old-offline-or-signin`, `bug-p17-this-device-block-lags-bar-offline`,
`bug-first-copy-start-error-page-assertion-once`, the four `bug-sync-` rows above, and `decide-review-default-lanes`
(after phase 17). The `updating` route to Couldn't check shows at once, not after the quick tries the board's
note names, and no browser walk covers it (17-08's unit tests and ladder do).
