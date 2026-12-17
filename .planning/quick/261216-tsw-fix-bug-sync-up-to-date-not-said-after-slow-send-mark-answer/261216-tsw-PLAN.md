---
phase: quick-261216-tsw
plan: 01
quick_id: 261216-tsw
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/domain/syncState.js
  - app/src/domain/syncState.test.js
  - app/src/ui/Shell.jsx
  - app/src/ui/Shell.sync.test.jsx
autonomous: true
requirements:
  - bug-sync-up-to-date-not-said-after-slow-send

must_haves:
  truths:
    - "The polite region says 'Up to date.' when a device goes from Offline with three changes waiting and a send in flight to online, the bar shows Sending, and then Up to date. Proved in jsdom by a new Shell.sync.test.jsx test and in a browser by the two-device walk's --offline mode in WebKit and Chrome (17-14-SUMMARY.md, Defects found, item 3)."
    - "Before the fix, the cause is confirmed by two new tests that fail at BASE and by nothing else: spokenLine through Offline, Sending, Up to date answers null, and the Shell hears nothing after the online event while the bar reads Sending and then Up to date. If either new test passes at BASE, or fails for another reason, the executor stops and reports, and makes no fix."
    - "spokenLine(previous, next, { visibleWait, beforeSending }) treats Sending as never said and as not standing between Up to date and the line it follows: when previous is a Sending line, the Up to date rule reads beforeSending (the line shown before that Sending line), so Offline or a line that needs attention, then Sending, then Up to date is answered 'Up to date.' (sketch 021 five-states.html Notes: 'Up to date is said when it follows Offline, needs attention, or a wait the maker could see')."
    - "Nothing else is said that the board does not allow: Sending is never said; a save whose send shows Sending (waiting, Sending, Up to date, with no visible wait) still says only '1 change waiting.'; Up to date, Sending, Up to date says nothing; beforeSending is read only when the line before Up to date is Sending; a first render never says Up to date; the C46 clearing stands. Every existing test in syncState.test.js and Shell.sync.test.jsx passes with no existing line of either file changed or removed."
    - "The walk's --offline mode ends WALK PASS in both engines. Its default mode and --couldnt-check (the modes that cross Sending and assert the region) also end WALK PASS in both engines. No walk script, no check script and no record under .planning/phases/ is changed."
    - "Under app/ only the four files in files_modified change. The whole app suite passes."
  artifacts:
    - path: app/src/domain/syncState.js
      provides: "spokenLine with the optional beforeSending option: the Up to date rule reads the line shown before a Sending line"
      contains: "beforeSending"
    - path: app/src/ui/Shell.jsx
      provides: "beforeSendingRef: the line shown before the current Sending line, passed to spokenLine and cleared with lineRef"
      contains: "beforeSendingRef"
    - path: app/src/domain/syncState.test.js
      provides: "the failing-first domain test for Offline, Sending, Up to date and the guard tests for the other transitions"
      contains: "Sending stood between"
    - path: app/src/ui/Shell.sync.test.jsx
      provides: "the Shell reproduction of the walk's --offline sequence, and the guard for a save whose send shows Sending"
      contains: "slow-send"
  key_links:
    - from: app/src/ui/Shell.jsx
      to: app/src/domain/syncState.js
      via: "the status-line effect (Shell.jsx lines 361-391) calls spokenLine(previous, next, { visibleWait, beforeSending }); previous is lineRef.current, the last line shown, Sending included"
      pattern: "beforeSending: beforeSendingRef.current"
    - from: app/src/domain/syncState.js
      to: .planning/sketches/021-sync-in-the-bar/five-states.html
      via: "the Notes, 'Said aloud': the bar's words once per change of state; not said: Sending, and Up to date after an ordinary save that went straight through; Up to date said when it follows Offline, needs attention, or a wait the maker could see"
      pattern: "follows Offline"
    - from: .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
      to: app/src/ui/Shell.jsx
      via: "offlineEngine (walk lines 745-785) records each text of the region .shell > p.visually-hidden[role=status] after the online mark and checks it includes 'Up to date.' (line 774)"
      pattern: "and the region says \"Up to date.\""
---

<objective>
Fix bug-sync-up-to-date-not-said-after-slow-send (Mark answered Fix). After Offline with three changes waiting, going online shows Sending and then Up to date on the bar, but the polite region never says "Up to date.". Sketch 021's board five-states.html (Notes, "Said aloud") says Up to date is said when it follows Offline. One of the five failing steps of 17-check.sh (17-RECORD.md, "The five failing steps": `sync-offline`, one line per engine). Weaken or skip no walk line.

The cause, as planned. Hicks read it first; the planner confirmed it on a scratch copy of app/src (see the observations below). The executor confirms it again in Task 1 before any fix. The Shell's status-line effect (app/src/ui/Shell.jsx lines 361-391) passes spokenLine the line shown just before Up to date as `previous`. In this sequence that line is Sending. spokenLine (app/src/domain/syncState.js lines 238-256) says Up to date only when `previous` is Offline, an attention line, or when `visibleWait` is true. `visibleWait` turns true only when a run ended while a waiting line stood (Shell.jsx line 375). Sending is none of these, so the answer is null. Here is why the bar reads Sending at once on the online event. The run that a Save starts while the device is offline is still in its tries (1 s and 3 s apart, app/src/central/sync.js lines 324-335). Its 500 ms display timer has already set `sending` (sync.js lines 309-315), and Offline wins over Sending in whichState (syncState.js lines 58-67). So the moment the browser says online, the line goes straight from Offline to Sending. When the offline run has already ended before the device goes online (one fast change), `sync.offline` stays true until the next run settles (sync.js lines 467-469). The line then goes from Offline straight to Up to date, and that is said. This matches the bug row's note that a single change is answered.

The fix, as planned. Sending is never said, and it must not stand between Up to date and the line it follows. spokenLine gains one optional option, `beforeSending`: the line shown before the current Sending line. Only the Up to date rule reads it, and only when `previous` is a Sending line. The Shell keeps it in one ref. The rule that skips repeated words still compares against `previous`, so the C46 clearing (Shell.sync.test.jsx lines 536-546) is unchanged.

Not widened (a reading left to Mark, to report and not to build): this plan leaves one case as it stands. An ordinary save whose send lasts past 500 ms (waiting, Sending, Up to date, with no visible wait) is still not answered "Up to date.". The board says "Not said: ... Up to date after an ordinary save that went straight through", and the bug row's expected result is about Offline only. Plan 17-10's SUMMARY (line 94) asked whether a Sending line counts as "a wait the maker could see". That question stays open. The executor writes it into the SUMMARY's "Open questions" as a question for the orchestrator, and builds nothing for it.

Purpose: a maker with VoiceOver who comes back online hears that the changes went. Today the region goes silent after "Offline · 3 waiting.".

Output: the domain option and its tests, the Shell ref and its tests, three walk modes passing in both engines, and the quick SUMMARY.

Planning-time observations (2026-12-16, at 636971bd, on a scratch copy of app/src outside the repo; no repo file was edited):
- The saved failing output of 17-check.sh's `sync-offline` step reads, in both engines: region after the online event ["Offline · 3 waiting."]; the bar showed ["This device, Sending","This device, Up to date"]. So no "3 changes waiting" line stood between Offline and Sending.
- `npm --prefix app test -- src/domain/syncState.test.js src/ui/Shell.sync.test.jsx` at 636971bd: 2 files, 125 tests, all passing.
- The Shell reproduction (Task 1's Shell test, as worded below) failed at 636971bd with heard [] and the region empty, while the item read "This device, Sending" and then "This device, Up to date".
- With the fix as worded in Task 1 applied to the scratch copy, that test heard ["Up to date."]. A save whose send showed Sending heard only ["1 change waiting."]. All 125 existing tests in the two files passed unchanged.

If anything the executor sees differs from these observations, stop and report. That includes the RED step, the jsdom sequence, and the walk's bar and region lists after the fix. Do not guess at another fix. Do not change an existing assertion, a walk line or a check script.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md

Read these ranges, not whole files:
- app/src/domain/syncState.js lines 1-67 (header, SENDING_DELAY_MS, whichState) and lines 236-256 (spoken, spokenLine and its JSDoc)
- app/src/ui/Shell.jsx lines 331-391 (the status item and the status-line effect)
- app/src/domain/syncState.test.js lines 1-10 (the `bar` helper) and lines 506-585 (describe 'spokenLine, the polite line once per change of words', its fixtures up, w1, w3, sending, offline3, offline0, signin)
- app/src/ui/Shell.sync.test.jsx lines 36-100 (onlineSpy and its reset), lines 168-257 (engineState, contextValue, mountWithContext, show, item, region, spansOf, words, watchRegion) and lines 495-555 (describe 'what is said aloud (spokenLine, K11, C46)')
- .planning/sketches/021-sync-in-the-bar/five-states.html: the Notes section, "Said aloud" (search the file for "Said aloud"). The board is the authority for what is said and when.
- .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs lines 1-62 (usage and modes), 416-459 (walkInit, regionWordsSeen, markSeen, afterMark), 675-741 (default mode), 743-785 (--offline), 787-884 (--couldnt-check). Read only; this item changes no walk line. Item 261216-tsy alone changes one walk line (--narrow).

Set-up for every task:
- Record BASE once, before any edit: `git rev-parse HEAD`.
- If the checkout has no app/node_modules (a fresh worktree), symlink app/node_modules to the main checkout's (/Users/mark/Documents/projects/sprinkles/app/node_modules), as plan 261216-qpj's executor did. The path is gitignored. Install no package and commit nothing for it.
- Run one vitest run at a time. Start no Vite dev server. Before the walks and after them, run `pgrep -fl 'vite|vitest|wrangler|workerd'`. Leave alone every process this run did not start: Mark's `vite preview --host`, pid 14958 at planning time, and anything a sibling item of the batch started. Stop only this run's own leftovers, by their pid.
- The walks: S is a folder of this executor's own outside the repo (its scratchpad), for example S=<scratchpad>/sprinkles-tsw, made with `mkdir -p "$S/tmp"`. Every walk runs with TMPDIR="$S/tmp", so its sprinkles-17 folder is never a sibling item's (261216-tsu and 261216-tsv run walks in the same batch).
- If `npm --prefix app test` hangs inside a linked worktree (17-check.sh lines 24-25 record that it has), use the same files with `cd app && npx vitest run --project app <files>` instead.
- The executor has no Mark's List tool. No step reads or writes Mark's List; the orchestrator closes the bug row.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Confirm the cause with two failing tests, then fix the one path end to end (Offline, Sending, Up to date)</name>
  <files>app/src/domain/syncState.test.js, app/src/ui/Shell.sync.test.jsx, app/src/domain/syncState.js, app/src/ui/Shell.jsx</files>
  <read_first>
    - app/src/domain/syncState.js lines 236-256
    - app/src/ui/Shell.jsx lines 361-391
    - app/src/domain/syncState.test.js lines 506-585
    - app/src/ui/Shell.sync.test.jsx lines 168-257 and 421-436 (how a test mocks navigator.onLine and dispatches online) and 495-555
    - .planning/sketches/021-sync-in-the-bar/five-states.html, Notes, "Said aloud"
  </read_first>
  <behavior>
    - Domain: spokenLine(offline3, sending, { visibleWait: false }) is null (Sending is never said). spokenLine(sending, up, { visibleWait: false, beforeSending: offline3 }) is 'Up to date.'. The same with offline0 as beforeSending is 'Up to date.'.
    - Shell: navigator.onLine false, mounted with engineState({ waiting: 3, running: true, sending: true, sendingCount: 3 }). The item reads 'This device, Offline · 3 waiting' and the region's spans are ['Offline · 3 waiting.']. Watch the region from here. Then navigator.onLine true and the window's online event: the item reads 'This device, Sending'. Then show engineState({ waiting: 0, running: false, sending: false, lastSentAt: 5, lastCheckedAt: 5 }): the item reads 'This device, Up to date', the region heard 'Up to date.', and the region's text is 'Up to date.'.
  </behavior>
  <action>
Step 1, confirm the cause (RED). Write only the two tests; touch no source file yet.

In app/src/domain/syncState.test.js, inside describe 'spokenLine, the polite line once per change of words', add one `it` named exactly "says Up to date. after Offline when Sending stood between (bug-sync-up-to-date-not-said-after-slow-send)". It uses the describe's own fixtures (sending, up, offline3, offline0) and makes the three expectations in the behavior's Domain line.

In app/src/ui/Shell.sync.test.jsx, inside describe 'what is said aloud (spokenLine, K11, C46)', add one `it` named exactly "Offline with a send in flight, then online: the bar reads Sending, then Up to date, and the region says 'Up to date.' (bug-sync-up-to-date-not-said-after-slow-send)". Build it from the file's own helpers: onlineSpy through vi.spyOn on window.navigator 'onLine', mountWithContext, contextValue, engineState, watchRegion, show, item, region, spansOf. Dispatch the online event inside act, as the test at lines 421-436 does. Make the expectations in the behavior's Shell line.

Run `npm --prefix app test -- src/domain/syncState.test.js src/ui/Shell.sync.test.jsx`. It must report exactly 2 failed tests, the two new names, and 125 passed. The domain test must fail on the 'Up to date.' expectations (received null). The Shell test must fail on 'Up to date.' not being heard, after the item has read 'This device, Sending' and then 'This device, Up to date'. Copy the two failure messages into the SUMMARY.

Stop rule. Stop and report, with no fix and no further edit, if any of these happens:
- either new test passes at this point;
- either fails on another expectation: the item never reads 'This device, Sending' after the online event, or the mount does not read 'This device, Offline · 3 waiting';
- any of the 125 existing tests fails.
Then the cause is not the one planned. Leave the two tests uncommitted and describe what was seen.

Do not commit the RED state. This repo's phase 17 work committed tests together with the code (17-10-SUMMARY.md deviation 3). The RED run's output in the SUMMARY is the proof.

Step 2, the fix (GREEN), to the board's rule: Up to date is said when it follows Offline, needs attention, or a wait the maker could see; Sending is never said.

In app/src/domain/syncState.js, spokenLine takes a second, optional option, `beforeSending`, defaulting to null, beside `visibleWait`. Inside the Up to date branch only, after the existing `if (!previous) return null`, the line Up to date follows is `beforeSending` when `previous.state` is 'sending' and `beforeSending` is given. Otherwise it is `previous`. The existing `mattered` test (offline, attention, or visibleWait) reads that line in place of `previous`.

Leave these lines of spokenLine exactly as they are: the Sending null at the top, the repeated-words check against `previous`, and the first-render null.

Update the JSDoc above spokenLine (lines 238-245). Add that `beforeSending` is the line shown before a Sending line, kept by the caller. Say that Sending, never said, does not stand between Up to date and the line it follows. Name five-states.html's Notes and the bug row.

In app/src/ui/Shell.jsx, inside the status-line block (lines 361-391), add one ref, `beforeSendingRef` (useRef(null)), declared beside visibleWaitRef. In the effect:
- where lineRef.current is set to null (the lineState null branch), also set beforeSendingRef.current to null;
- pass `beforeSending: beforeSendingRef.current` to spokenLine beside `visibleWait`;
- right after the spokenLine call, when next.state is 'sending', set beforeSendingRef.current to `previous` (which may be null on a first render).
Change nothing else in the effect. That includes its dependency list, the visibleWait lines and the same-words early return.

Extend the comment above the block (lines 361-364) by one sentence. It says the line shown before a Sending line is kept, so that Offline, Sending, Up to date is answered 'Up to date.' as Offline, Up to date is. Shell.jsx writes no word of its own; every word stays spokenLine's and barLine's.

Run the two files again: 127 passed, 0 failed.

Step 3, end to end in one engine (the tracer's far end). Build a switch-on scratch build: `env SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-central" --emptyOutDir`. Never build into app/dist. Then run the walk's --offline mode in WebKit:

PROBE_DIST="$S/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" TMPDIR="$S/tmp" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --offline --engine=webkit

Write its output to "$S/walk-offline-webkit.txt" and record its exit status. It must exit 0 with a `WALK PASS` last line and no line starting FAIL. If the line "and the region says "Up to date."" still fails, copy the line verbatim into the SUMMARY, with the region and bar lists it prints, and stop and report. Make no further change, and none to the walk.

Commit, after Step 3 passes, with only the four files: `fix(quick-261216-tsw): say Up to date after Offline when Sending stood between`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/domain/syncState.test.js src/ui/Shell.sync.test.jsx   [HEAD=125 EXPECT==127] (tests passed, 0 failed, after the fix; the RED run between, two tests added and no fix yet, reads 2 failed and 125 passed)</automated>
    <automated>grep -c "beforeSending" app/src/domain/syncState.js   [HEAD=0 EXPECT>=2]</automated>
    <automated>grep -c "beforeSendingRef" app/src/ui/Shell.jsx   [HEAD=0 EXPECT>=4]</automated>
    <automated>grep -c "slow-send" app/src/ui/Shell.sync.test.jsx   [HEAD=0 EXPECT==1]</automated>
    <automated>grep -c "Sending stood between" app/src/domain/syncState.test.js   [HEAD=0 EXPECT==1]</automated>
    <automated>git diff "$BASE" -- app/src/domain/syncState.test.js app/src/ui/Shell.sync.test.jsx > "$S/tsw-tests-1.diff" && grep -c '^-[^-]' "$S/tsw-tests-1.diff"   [HEAD=0 EXPECT==0 GUARD MUTATION: deleting or editing any existing line of either test file, such as syncState.test.js line 536, reads 1 or more] (an invariant: no existing test line changed or removed; grep -c exits 1 on a count of 0, so read the printed count, not the status)</automated>
    <automated>PROBE_DIST="$S/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" TMPDIR="$S/tmp" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --offline --engine=webkit > "$S/walk-offline-webkit.txt" 2>&1; echo "exit $?"; grep -E '^(WALK PASS|WALK FAIL|FAIL)' "$S/walk-offline-webkit.txt"   [HEAD: FAIL webkit and the region says "Up to date." / WALK FAIL 1 lines; EXPECT exit 0 and a WALK PASS line, no FAIL line]</automated>
  </verify>
  <done>The two new tests failed at BASE for the planned reason, and their failure messages are in the SUMMARY. With the fix they pass, with all 125 existing tests. The WebKit --offline walk ends WALK PASS. One commit holds exactly the four files.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Guard the board's other spoken transitions, and run the whole suite</name>
  <files>app/src/domain/syncState.test.js, app/src/ui/Shell.sync.test.jsx</files>
  <read_first>
    - .planning/sketches/021-sync-in-the-bar/five-states.html, Notes, "Said aloud"
    - app/src/domain/syncState.test.js lines 506-585 (as Task 1 left it)
    - app/src/ui/Shell.sync.test.jsx lines 495-555 (as Task 1 left it)
  </read_first>
  <behavior>
    - Up to date after an attention line, with Sending between, is said: spokenLine(sending, up, { visibleWait: false, beforeSending: signin }) is 'Up to date.', and the same with bar({ behind: true }) as beforeSending.
    - Sending between does not make Up to date said where the board does not say it. Each of these is null: spokenLine(sending, up, { visibleWait: false, beforeSending: w1 }) (an ordinary save whose send showed Sending); spokenLine(sending, up, { visibleWait: false, beforeSending: up }) (a check that showed Sending from Up to date); spokenLine(sending, up, { visibleWait: false }) and the same with beforeSending: null (no line before Sending). A wait the maker could see is still answered: spokenLine(sending, up, { visibleWait: true, beforeSending: w3 }) is 'Up to date.'.
    - beforeSending is read only when the line before Up to date is Sending: spokenLine(w1, up, { visibleWait: false, beforeSending: offline3 }) is null.
    - Shell: a save whose send shows Sending, mounted at engineState() and watched, then waiting 1, then waiting 1 with running true, then waiting 1 with running true and sending true (the item reads 'Sending'), then waiting 0 with running false and lastSentAt 5 (the item reads 'This device, Up to date'). It heard exactly ['1 change waiting.'].
  </behavior>
  <action>
These are pins of the transitions five-states.html's Notes list, so that the Task 1 fix says nothing the board does not allow.

In app/src/domain/syncState.test.js, in the same describe, add three `it`s, named exactly:
- "says Up to date. after an attention line when Sending stood between" (the first behavior line)
- "does not say Up to date. after Sending unless the line before it was Offline, attention or a wait the maker could see" (the second behavior line, every expectation in one it)
- "reads beforeSending only when the line before Up to date is Sending" (the third)
Use the describe's own fixtures.

In app/src/ui/Shell.sync.test.jsx, in describe 'what is said aloud (spokenLine, K11, C46)', add one `it` named exactly "a save whose send shows Sending (waiting 1, a run, Sending, waiting 0) says '1 change waiting.' and then nothing". It follows the fourth behavior line, in the shape of the existing test at lines 496-507.

The second test pins a reading the board leaves open. Plan 17-10's SUMMARY line 94 asked whether a Sending line counts as a wait the maker could see. This plan keeps today's answer (not said), because the board says Up to date is not said after an ordinary save that went straight through, and the bug row's expectation is about Offline only. Write that question into the SUMMARY under "Open questions" for the orchestrator to put to Mark if wanted. Do not change the rule for it.

Run the two files. Every test passes, 131 in all. The first new domain test passes only with Task 1's fix. Check this once: on an uncommitted local copy of syncState.js with Task 1's line that picks `beforeSending` reverted, this test fails. Restore the file byte for byte afterwards (git diff of syncState.js against Task 1's commit is empty), and record the failing name in the SUMMARY. The other three new tests pass both ways; they are pins.

Run the whole suite once, `npm --prefix app test`. Every test passes. Report the file and test counts in the SUMMARY.

Commit only the two test files: `test(quick-261216-tsw): pin what is said around Sending`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/domain/syncState.test.js src/ui/Shell.sync.test.jsx   [HEAD=125 EXPECT==131] (tests passed, 0 failed; 127 after Task 1)</automated>
    <automated>grep -c "reads beforeSending only when the line before Up to date is Sending" app/src/domain/syncState.test.js   [HEAD=0 EXPECT==1]</automated>
    <automated>grep -c "a save whose send shows Sending" app/src/ui/Shell.sync.test.jsx   [HEAD=0 EXPECT==1]</automated>
    <automated>git diff "$BASE" -- app/src/domain/syncState.test.js app/src/ui/Shell.sync.test.jsx > "$S/tsw-tests-2.diff" && grep -c '^-[^-]' "$S/tsw-tests-2.diff"   [HEAD=0 EXPECT==0 GUARD MUTATION: deleting or editing any existing line of either test file, such as Shell.sync.test.jsx line 504, reads 1 or more] (an invariant: only additions in the two test files; read the printed count)</automated>
    <automated>npm --prefix app test   [EXPECT every test file and test passing, no failed line; counts reported in the SUMMARY]</automated>
  </verify>
  <done>Four guard tests are added (131 in the two files), and the attention-through-Sending test is proved to depend on the fix. The whole suite passes with its counts reported. The open question about a slow ordinary save is written in the SUMMARY.</done>
</task>

<task type="auto">
  <name>Task 3: The walk in both engines: --offline (acceptance), the default mode and --couldnt-check (the guards)</name>
  <files>none (writes only under "$S"; the quick SUMMARY is the executor's own output)</files>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs lines 1-62, 675-741, 743-785, 787-884
    - .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md, "Per-step results" (sync default WALK PASS 30 checks, sync-couldnt-check WALK PASS 46 checks at 6f40734a)
  </read_first>
  <action>
On the commit Task 2 left, rebuild the scratch build the same way as Task 1 Step 3 (into "$S/dist-central", never app/dist). Then run three walk modes with no --engine flag, so each runs in WebKit and then Chrome. Run them one after another, never together. Each runs with PROBE_DIST="$S/dist-central", WRANGLER="$PWD/app/node_modules/.bin/wrangler" and TMPDIR="$S/tmp". Each writes its output to its own file under "$S" (walk-offline.txt, walk-default.txt, walk-couldnt-check.txt), and its exit status is recorded:
- `--offline`, the acceptance: both engines' line "and the region says "Up to date."" passes, and the mode ends WALK PASS.
- the default mode (no mode flag): it crosses Sending to Up to date with a visible wait, and Offline to Send now.
- `--couldnt-check`: it asserts "Couldn't check." is said once through Sending and the failing tries, and "Up to date." after Check now.
The board's other spoken transitions stand on these two guards.

Each must exit 0 with a WALK PASS last line and no line starting FAIL. A walk can take several minutes, so run it in the background or with a long timeout, and wait for it to end.

If a guard mode fails, rerun that mode once. If it fails again, copy its FAIL lines verbatim into the SUMMARY and stop and report. Leave the walk unchanged, make no further change to app/, and name whether the failing line concerns the region or the bar's words. If --offline fails in Chrome only, report it the same way.

In the SUMMARY:
- the WALK PASS lines verbatim for all three modes;
- the region and bar lists the --offline mode recorded, if its output prints them;
- the processes seen before and after (pgrep), and the ones this run stopped;
- this line under Verification: "VoiceOver on a device is not checked by this item: device-unverified. Every result here is Playwright WebKit and desktop Chrome on the Mac against the local dev entry, never the iPad, never sprinkl.es." Nothing is deployed.
  </action>
  <verify>
    <automated>PROBE_DIST="$S/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" TMPDIR="$S/tmp" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --offline > "$S/walk-offline.txt" 2>&1; echo "exit $?"; grep -E '^(WALK PASS|WALK FAIL|FAIL)' "$S/walk-offline.txt"   [HEAD: FAIL webkit ... FAIL chrome and the region says "Up to date." / WALK FAIL 2 lines; EXPECT exit 0, WALK PASS, no FAIL line]</automated>
    <automated>PROBE_DIST="$S/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" TMPDIR="$S/tmp" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs > "$S/walk-default.txt" 2>&1; echo "exit $?"; grep -E '^(WALK PASS|WALK FAIL|FAIL)' "$S/walk-default.txt"   [at 6f40734a: WALK PASS 30 checks; EXPECT exit 0, WALK PASS, no FAIL line]</automated>
    <automated>PROBE_DIST="$S/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" TMPDIR="$S/tmp" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --couldnt-check > "$S/walk-couldnt-check.txt" 2>&1; echo "exit $?"; grep -E '^(WALK PASS|WALK FAIL|FAIL)' "$S/walk-couldnt-check.txt"   [at 6f40734a: WALK PASS 46 checks; EXPECT exit 0, WALK PASS, no FAIL line]</automated>
    <automated>git diff --quiet "$BASE" -- .planning/phases/ && echo "phase files unchanged"   [invariant: EXPECT "phase files unchanged"; no walk, check script or record changed]</automated>
    <automated>git diff --name-only "$BASE" HEAD -- app/   [EXPECT exactly app/src/domain/syncState.js, app/src/domain/syncState.test.js, app/src/ui/Shell.jsx, app/src/ui/Shell.sync.test.jsx]</automated>
  </verify>
  <done>--offline, the default mode and --couldnt-check each end WALK PASS in WebKit and Chrome, with their lines verbatim in the SUMMARY. No phase file is changed. Under app/ only the four files are changed. The device-unverified line is in the SUMMARY.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| engine state to the polite region | The Shell turns the sync engine's state (counts and flags, no record content) into words through barLine and spokenLine, and renders them as text in the polite region. This item adds no input, no request and no storage. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-tsw-01 | Information disclosure | polite region (app/src/ui/Shell.jsx) | low | mitigate | The region still speaks only barLine's words: a state's name and a count, never a record's name or body. The fix adds no word; 'Up to date.' is barLine's own. The words stay text in a span, not markup (T-17-05; no dangerouslySetInnerHTML under app/src). |
| T-tsw-02 | Tampering | spokenLine's new option (app/src/domain/syncState.js) | low | mitigate | A stale or wrong `beforeSending` could make Up to date be said after a line the board does not allow. The option is read only when `previous` is a Sending line, pinned by Task 2's test "reads beforeSending only when the line before Up to date is Sending". The Shell clears the ref with lineRef and sets it fresh at each Sending line. |
| T-tsw-03 | Denial of service | the walks inside a parallel batch | low | mitigate | Each walk runs with TMPDIR of this executor's own, so its sprinkles-17 folder is never a sibling item's. Ports come from freePort. Only processes this run started are stopped, by pid; Mark's vite preview and the siblings' processes are left alone. |
| T-tsw-SC | Tampering | npm/pip/cargo installs | low | accept | No package is installed. A missing app/node_modules in a worktree is a symlink to the main checkout's, which installs nothing. No package-legitimacy checkpoint is needed. |
</threat_model>

<verification>
- Task 1's RED run: the two new tests fail at BASE for the planned reason, and every other test passes (output in the SUMMARY). Its GREEN run: 127 passing.
- Task 2: 131 passing in the two files. The whole suite passes, with its counts reported.
- Task 3: --offline, the default mode and --couldnt-check end WALK PASS in WebKit and Chrome. This is the item's acceptance: the walk's --offline line passes in both engines.
- Scope: under app/ only the four files in files_modified change. No file under .planning/phases/ changes. No existing test line is changed or removed.
- Device-unverified: VoiceOver on a device is not checked by this item. Every result is Playwright WebKit and desktop Chrome on the Mac against the local dev entry, never the iPad or sprinkl.es. Nothing is deployed.
</verification>

<success_criteria>
- After Offline with three changes waiting, going online shows Sending and then Up to date, and the polite region says "Up to date." in jsdom and in both engines' --offline walk.
- Sending is still never said. A save whose send shows Sending, with no visible wait, is still answered only "1 change waiting.". Couldn't check is still said once. The C46 clearing stands.
- The cause was confirmed before the fix. If it had differed, the executor would have stopped with a report and no guessed fix.
- The open question about a slow ordinary save is in the SUMMARY for the orchestrator, unbuilt.
</success_criteria>

<output>
Create `.planning/quick/261216-tsw-fix-bug-sync-up-to-date-not-said-after-slow-send-mark-answer/261216-tsw-SUMMARY.md` when done
</output>
