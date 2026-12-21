---
phase: quick-261220-pyg
plan: 01
quick_id: 261220-pyg
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/DeviceState.jsx
  - app/src/ui/DeviceState.events.test.jsx
  - app/src/central/sync.js
  - app/src/central/sync.test.js
  - app/src/store/repository.js
autonomous: true
requirements:
  - bug-sync-airplane-off-does-not-send
  - bug-sync-send-now-says-nothing-to-send
  - bug-sync-signed-out-reload-flashes-up-to-date

must_haves:
  truths:
    - "After a run ends Offline while changes wait and the page is visible, the device tries again by itself 5, 10, 20 and 40 seconds after each Offline end, then every 60 seconds. The first try that reaches the store sends what waited, and the bar reads Up to date with no press and no event (bug-sync-airplane-off-does-not-send). Proved in jsdom (DeviceState.events.test.jsx) and end to end in Playwright WebKit and Chrome by a scratch walk. In that walk the online event comes while /api/ still fails, as on Mark's iPad, and the walk fails at BASE."
    - "The tries are quiet. While one runs, the bar and This device still read Offline · N waiting, because sync.offline stays true until a run ends otherwise and Offline wins over Sending in whichState. No new string is added anywhere, and the polite region says nothing more until Up to date."
    - "The tries stop when a run goes through, when the page is hidden, when nothing waits, or when a run ends any other way than Offline: signed out, too old, failed, updating or busy. Every event (open, online, visible, pageshow, a change, Send now, Sign in again) starts the series again at 5 s. The runner holds one timer at a time, the debounce or the try again, never two, and unmounting the provider clears it."
    - "A Send now press that joins a run already sending answers for both runs. If the run it joined sent 1 change, the press reads Sent 1 change, not Nothing to send (bug-sync-send-now-says-nothing-to-send). A run nobody joined answers as before."
    - "A run that ends signed out is written to the device's sync row. A run that goes through clears it there, and offline and busy ends leave it as it was. The provider's opening read takes it, so after a reload while signed out the first known state is Sign in again, never Up to date or a waiting line (bug-sync-signed-out-reload-flashes-up-to-date). When the page loads with ?signin (the return from the sign-in page), the opening read does not take the stored sign-in state, so the page does not show Sign in again first. A re-read after another tab's ran message does not take it, so the parked row bug-p17-second-tab-keeps-old-offline-or-signin stays as it is (its pinning test in sync.test.js is unchanged)."
    - "Each fix has at least one test that failed at BASE for the planned reason; the failure output is in the SUMMARY. Exactly five lines of existing tests change, and each one is named in this plan. The whole suite passes. The default, --offline, --signin and --couldnt-check walk modes end WALK PASS in WebKit and Chrome. Under app/ only the five files in files_modified change. No file under .planning/phases/ changes."
  artifacts:
    - path: app/src/ui/DeviceState.jsx
      provides: "makeRunner's try again after an Offline end (RETRY_WAITS_MS, one timer shared with the debounce, hidden() for a hidden page), and the opening read that skips the stored sign-in state on a return from the sign-in page"
      contains: "RETRY_WAITS_MS"
    - path: app/src/central/sync.js
      provides: "the sent count of a chain of coalesced runs (chainSent) used for lastResult; settle writes signedOut to the device row; reread({ opening }) takes it"
      contains: "chainSent"
    - path: app/src/store/repository.js
      provides: "recordSyncOutcome takes signedOut beside failed"
      contains: "signedOut"
    - path: app/src/ui/DeviceState.events.test.jsx
      provides: "the try-again tests (six) and the opening-read tests (two)"
      contains: "bug-sync-airplane-off-does-not-send"
    - path: app/src/central/sync.test.js
      provides: "the joined-press test and the stored sign-in test"
      contains: "bug-sync-send-now-says-nothing-to-send"
  key_links:
    - from: app/src/ui/DeviceState.jsx
      to: app/src/central/sync.js
      via: "runner.start's then: when result.end is 'offline', the page is visible and engine.getState().waiting is above 0, the one timer is armed with the next wait"
      pattern: "result.end === 'offline'"
    - from: app/src/ui/DeviceState.jsx
      to: app/src/central/sync.js
      via: "the mount effect's engine.reread({ opening }) that sets counted (known) and then starts the open run"
      pattern: "reread({ opening"
    - from: app/src/central/sync.js
      to: app/src/store/repository.js
      via: "settle's recordSyncOutcome({ signedOut: true }) on a signedOut end and signedOut: false in the ok end's write"
      pattern: "signedOut: true"
    - from: app/src/ui/ThisDevicePage.jsx
      to: app/src/central/sync.js
      via: "the press's end effect reads sync.lastResult after run('send-now') resolves (ThisDevicePage.jsx lines 110-120, unchanged here)"
      pattern: "sync?.lastResult"
---

<objective>
Fix three Phase 17 sync bugs Mark answered Fix on (Mark's List, 2026-12-20), each with a test that fails first:

1. bug-sync-airplane-off-does-not-send (major). On the iPad, three renames were saved offline. Airplane Mode off did not send them, and neither did a trip to the Home Screen and back. Send now did. The filed cause is unverified, read from the code: the online event and the return came while Wi-Fi was still reconnecting. Each run tries three times, at 0, 1 s and 3 s (TRY_WAITS_MS, sync.js line 22), then ends Offline, and nothing tries again until the next event. Mark read the proposed fix, a try again after a run ends Offline while changes wait (the sync's first timer), and answered Fix. This amends Phase 17 D-13 ("No timer runs between events") for an Offline end only. A failed or updating end still waits for the next event, as D-13 says.

2. bug-sync-send-now-says-nothing-to-send (minor). A press of Send now within about half a second of returning to the tab reads "Nothing to send. Checked HH:MM.", although the run that the return started sent the change. Planner probe on a scratch copy of app/ at 5e462a6b: a run asked for while one is out returns the same promise (sync.js lines 530-535). The do/while loop then runs once more, and that follow-up run's settle writes lastResult { kind: 'nothing' } over the first run's { kind: 'sent', count: 1 }. The page reads that after the press resolves (ThisDevicePage.jsx lines 110-120).

3. bug-sync-signed-out-reload-flashes-up-to-date (cosmetic). A reload on a device whose sign-in ran out shows Up to date, or the waiting line, until the open run ends, and only then Sign in again. Planner probe: after a signedOut end, a new engine's re-read over the same repository answers signedOut false. The device row holds only key, dataVersion, cursor and copiedAt, because signedOut is a snapshot field the engine never stores (sync.js lines 137-138; recordSyncOutcome, repository.js lines 1062-1076, takes only lastSentAt, lastCheckedAt, keptPulled and failed).

The try again: the waits, and why (Claude's choice, as the batch asked)
- The waits are 5 s, 10 s, 20 s and 40 s after each Offline end, then 60 s after every later Offline end (RETRY_WAITS_MS = 5000, 10000, 20000, 40000, 60000; the last wait repeats). A run's own tries already cover the first 4 s or so after an event (0, 1 s, 3 s). A first wait of 5 s after the run ends puts the first try about 9 s after the event, which is the reconnect window Mark hit. The later tries come about 19 s, 39 s, 79 s and 139 s after it, then about once a minute. Doubling finds a connection that is back quickly and keeps a long outage cheap. The 60 s cap means a device whose connection is back, with someone looking at it, sends within about a minute. The tries are never closer than 5 s.
- There is no limit on how many tries a series makes. A limit would bring back what Mark saw on a slow reconnect: Offline with changes waiting and nothing trying. The series stops on what the batch named instead. A run that goes through stops it. A hidden page stops it (an iPad's screen lock hides the page). Nothing waiting stops it. A signed-out or too-old end stops it, and so does any other end that is not Offline (failed, updating, busy). On a device that is really offline, a try fails in the browser at once and no request reaches the Worker. A try that reaches the store is the same GET, plus a POST of what waits, that the run behind any event makes. The cold-request CPU note in STATE.md (10 ms) applies only to those.
- Every event restarts the series at 5 s: the open run, online, visible, pageshow, the debounce after a change, Send now and Sign in again. A try again that ends Offline moves the series on to the next wait.
- Never two timers: the runner already has one timer for the debounce, and the try again shares it. A debounce replaces a try again that is waiting. A try again is armed only when no debounce waits, and every run the runner starts clears whatever waits. A page going hidden clears a waiting try again, never a debounce (a Save made just before the Home Screen still goes a second later, as today).
- Quiet: nothing in the engine or the words changes. sync.offline stays true from the Offline end until a run ends otherwise, and whichState (domain/syncState.js lines 61-71) puts Offline before Sending. The bar (Shell.jsx line 348) and This device's block (pageBlock, case 'offline', busy false) therefore read "Offline · N waiting" / "Offline" through every try. The first try that goes through turns the bar to the existing words "Up to date". The polite region says "Up to date." after Offline, as today (bug-sync-up-to-date-not-said-after-slow-send). No new string is written anywhere.

Send now's answer. The engine keeps one count, chainSent: the changes sent by the runs of the chain in progress. A run started with no run out begins a chain at 0, and each settle adds its run's sentCount. An ok end answers { kind: 'sent', count: chainSent } when chainSent is above 0. Otherwise it answers as today: nothing when nothing was sent, null when all were refused. With no join, the answer is the same as today. The return value of run(), { end, newWork }, is unchanged; many tests compare it with toEqual.

The sign-in state on reload. settle writes signedOut: true to the device row on a signedOut end, and signedOut: false in the ok end's existing write (beside failed: false). Offline, busy, failed, updating and tooOld ends leave it as it is. reread takes the stored value into the snapshot only when it is called with { opening: true }. The provider makes that call at mount: it sets `known` and then starts the open run (DeviceState.jsx lines 139-155). The opening read skips the stored value when the page was loaded at an address carrying the signin marker, the return from the sign-in page that Sign in again leaves for (DeviceState.jsx lines 217-243). Without that skip, a successful sign-in would come back to Sign in again until its open run ended. The provider reads the marker during its first render. A child's effect takes it off the address (SigninOff, FirstCopyPanel.jsx lines 57-66), and React runs child effects before the parent's. The re-read after another tab's ran message (takeRan) does not take it, so the parked row bug-p17-second-tab-keeps-old-offline-or-signin stays exactly as it is. Its test, "a tab whose run ended busy keeps the offline and signedOut flags of its own last run" (sync.test.js lines 1204-1224), is left unchanged and must still pass. The new field sits on a local bookkeeping row, like failed and keptPulled (plan 17-08), not on a synced record. A row without it reads false, so DB_VERSION and DATA_VERSION stay as they are (update-pattern note, kind 1).

Not touched, and why:
- ThisDevicePage.jsx. Item 261220-pyi edits it (the Result line). After a try again that goes through, a Result line "No connection. Changes stay on this device." left from an earlier offline press stays on the page. That is bug-sync-result-line-outlives-its-state, pyi's, and is not built here.
- The parked rows bug-p17-second-tab-keeps-old-offline-or-signin and bug-p17-this-device-block-lags-bar-offline stay as they are.
- No product decision is left open by these three bugs. The waits are Claude's choice, as the batch asked, and are stated above for Mark to change if he wants.

Planning-time observations (2026-12-20, at 5e462a6b, on a scratch copy of app/ outside the repo; no repo file was edited):
- `npm --prefix app test -- src/central/sync.test.js src/ui/DeviceState.events.test.jsx src/ui/DeviceState.test.jsx`: 3 files, 95 tests passing (65, 21, 9).
- Joined-press probe: the first run sent 1 change (one POST). The joined promise resolved to { end: 'ok', newWork: false }, and lastResult was { kind: 'nothing', at: 4242 }. With the chainSent change it was { kind: 'sent', count: 1 }.
- Sign-in probe: after a signedOut end, a new engine's reread answered signedOut false, and the row was { key, dataVersion, cursor, copiedAt }. With the change, reread({ opening: true }) answered true and a plain reread() answered false.
- Try-again probe with the planned runner, in jsdom with a fake clock and the provider's real engine: nothing before 5 s; one run of 3 GETs at 5 s, with sync.offline still true; the next at 10 s sent the change once the connection was back (waiting 0, offline false); then no request in 200 s and no timer left. A hidden page left no timer and made no request in 200 s. The return to the page ran at once, and the next try came 5 s after that run ended.
- With all three changes, the three files had exactly three failures, all predicted. Each is an existing test whose line this plan names and changes: K41's advance of 10000, the ran-offline test's advance of 10000, and the signedOut snapshot. The whole app project had no other failure that was not an artifact of the scratch copy (hosting-repo, deploy-bundle and seed-source need git; they pass in the repo). ThisDevicePage, Shell.sync, Shell.behind, useSyncNotice, Shell.tools and FirstCopyPanel tests: 218 passing.

If what the executor sees differs from these observations, stop and report rather than guess a different fix. That includes a RED test that passes at BASE, an existing test failing that this plan does not name, and a walk line that fails after the fix.

Purpose: changes saved offline reach the other devices once the connection returns, with no press, on a device whose online event comes too early. Send now says what was sent. A signed-out device never claims Up to date.

Output: the runner's try again and its tests, the chain count and the stored sign-in state with their tests, a scratch walk result in both engines, four walk modes passing in both engines, and the quick SUMMARY.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md

Read these ranges, not whole files (DeviceState.jsx is short enough to read whole):
- app/src/ui/DeviceState.jsx, all 249 lines
- app/src/central/sync.js lines 1-40 (header, TRY_WAITS_MS), 120-160 (createSync, the snapshot, the sequences, current and again), 176-232 (readCounts, reread, recountOnChange), 432-553 (settle, runOnce, run), 555-633 (takeRan, applyHeld, the returned object)
- app/src/store/repository.js lines 999-1004 (deviceSyncState) and 1057-1076 (recordSyncOutcome)
- app/src/domain/syncState.js lines 54-106 (whichState, barLine) and 161-169 (pageBlock's offline case)
- app/src/ui/ThisDevicePage.jsx lines 110-120 and 168-189 (read only; this item does not edit it)
- app/src/ui/Shell.jsx lines 331-356 (read only: the bar's offline is sync.offline or the browser's word)
- app/src/central/sync.test.js lines 1-185 (helpers: fakeLocks, fakeChannel, snapshot, failure, gated, makeGate, device), 235-251, 336-377, 488-520, 1001-1068, 1173-1224
- app/src/ui/DeviceState.events.test.jsx lines 1-191 (helpers: FakeBroadcastChannel, joinedDevice, watched, Probe, mountProvider, settled, pump, pumpUntil, advance, openedDevice, quiet, showAs), 262-286, 364-378, 502-517, 531-560
- .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs lines 60-90 (imports, exports; importing the file runs nothing, K83), 192-235 (startEntry, restartEntry, stopEntry), 309-357 (holdApi, offlineApi with passRequests), 416-461 (walkInit, barWordsSeen, regionWordsSeen, markSeen, afterMark), 469-493 (openDevice, joinPair), 529-626 (readBar, readBlock, poll, waitBar, openRecipe, renameRecipe, goThisDevice), 637-661 (ENGINES, inEngine), 677-741 (default mode), 743-785 (--offline), 1043-1094 (--signin). Read only. This item changes no file under .planning/phases/.
- .planning/phases/17-changes-travel-between-the-devices/17-CONTEXT.md line 44 (D-13; read only, amended by Mark's answer for an Offline end only; the SUMMARY records the amendment)

Set-up for every task:
- Record BASE once, before any edit: `git rev-parse HEAD`.
- S is a folder of this executor's own outside the repo (its scratchpad), for example S=<scratchpad>/sprinkles-pyg, made with `mkdir -p "$S/tmp"`. Every build goes under "$S", never into app/dist. Every walk, including the scratch walk, runs with TMPDIR="$S/tmp", so its sprinkles-17 folder is never a sibling item's.
- If the checkout has no app/node_modules (a fresh worktree), symlink it to the main checkout's (/Users/mark/Documents/projects/sprinkles/app/node_modules). The path is gitignored. Install no package and commit nothing for it.
- Run one vitest run at a time. Start no Vite dev server. Run `pgrep -fl 'vite|vitest|wrangler|workerd'` before the walks and after them. Leave alone every process this run did not start: Mark's `vite preview --host` (pid 14958 at planning time) and anything a sibling item started. Stop only this run's own leftovers, by pid.
- If `npm --prefix app test` hangs inside a linked worktree, run the same files with `cd app && npx vitest run --project app <files>`.
- Write new tests with new helpers inside the new describe blocks. Do not edit an existing helper or an existing test, except the five lines named below.
- The executor has no Mark's List tool. No step reads or writes Mark's List. The orchestrator closes the three bug rows and adds any device check.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Try again after an Offline end, red in jsdom and in a WebKit scratch walk, then the one timer</name>
  <files>app/src/ui/DeviceState.events.test.jsx, app/src/ui/DeviceState.jsx, app/src/central/sync.js</files>
  <read_first>
    - app/src/ui/DeviceState.jsx (all of it: makeRunner lines 45-84, the events effect lines 157-187)
    - app/src/ui/DeviceState.events.test.jsx lines 1-191, 271-286, 364-378, 502-517, 531-560
    - app/src/central/sync.js lines 1-40 and 518-553
    - app/src/domain/syncState.js lines 54-106
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs, the ranges listed in the context
  </read_first>
  <behavior>
    - R1: an Offline end with 1 change waiting, on a visible page, is followed by a try again 5000 ms later. A try again that ends Offline is followed by the next one after 10000, 20000, 40000, 60000 and 60000 ms. Each wait has no request at wait-1 ms and exactly one run (3 requests while control.offline is true) at the wait. Every recorded provider value from the first Offline end to the end of the sixth try has sync.offline true, waiting 1 and lastResult { kind: 'offline' }. barLine of each, built as the Shell builds it, reads first 'Offline' and second '1 waiting'.
    - R2: with the connection back (control.offline false) before the first wait ends, the try again at 5000 ms sends: one POST, then waiting 0, sync.offline false, lastResult { kind: 'sent', count: 1 }. After it, advancing 200000 ms makes no request, and vi.getTimerCount() is 0.
    - R3: after an Offline end, the page going hidden (showAs('hidden') and a visibilitychange) leaves vi.getTimerCount() at 0, and 200000 ms make no request. The return (showAs('visible') and a visibilitychange) runs at once. That run ends Offline, and the next try comes 5000 ms after it ends, not before.
    - R4 (a guard, passes at BASE): with nothing waiting, an online event while control.offline is true runs once and ends Offline. vi.getTimerCount() is then 0, and 200000 ms make no further request.
    - R5: a try again that ends signed out, and in a second device one that ends too old, ends the series. The try at 5000 ms makes its one request, sync.signedOut (resp. sync.behind) turns true, and the next 200000 ms make no request with vi.getTimerCount() at 0.
    - R6: never two timers. After an Offline end vi.getTimerCount() is 1. At 3000 ms an online event (still offline) runs and ends Offline, and vi.getTimerCount() is still 1. At the old due time (5000 ms after the first end) nothing runs. The next try comes 5000 ms after the online run's end.
  </behavior>
  <action>
Step 0, before any edit. Record BASE and make S. Then build the BASE scratch build, switch on: `env SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-base" --emptyOutDir`. Task 3 also uses this build, for its RED of the sign-in walk.

Step 1, RED in jsdom. Touch no source file yet.

In app/src/ui/DeviceState.events.test.jsx, add a new describe named exactly "the try again after an Offline end (bug-sync-airplane-off-does-not-send)" after the describe 'a second after a change (the debounce) and the rules around it'. Give it six `it`s, R1 to R6 of the behavior, each named for its behavior line. Each test runs under a fake clock for setTimeout and clearTimeout only, with real event-loop turns (pump, pumpUntil, advance), as the debounce describe does; give the new describe its own small withFakeClock. Each test sets showAs('visible') first. R1 records every provider value with a small recording child of its own (it pushes useDeviceState() into an array in an effect), mounted by a helper of the describe's own. It builds barLine (import it from '../domain/syncState.js') from each value as Shell.jsx lines 343-352 do. R5 needs answers that watched() does not give. Wrap the fake central in a small transport of the test's own: in mode 'signedOut' it answers the object sync.test.js's failure('signedOut') returns, in mode 'tooOld' a 426 JSON response with dataVersion 1e6 (sync.test.js line 117), otherwise it passes. Hand that wrapper to watched(), so control.offline still works.

Change exactly three existing lines of this file, so that the two tests built on "no timer" keep their claim before the first try:
- line 364, the name of the K41 test, becomes: 'a run that ends offline with a record waiting is followed by no debounced run, and nothing before the first try again 5 s later (K41)'
- line 373, `await advance(10000);` in that test, becomes `await advance(4999);`
- line 513, `await advance(10000);` in the test "a tab whose last run ended offline does not run on another tab's ran message either", becomes `await advance(4999);`
No other existing line of the file changes.

Run `npm --prefix app test -- src/ui/DeviceState.events.test.jsx`. It must report exactly 5 failed (R1, R2, R3, R5, R6) and 22 passed (the 21 existing, both edited tests among them, and R4). Each failing test must fail on the missing try again: no run at the first wait, or, for R6, no timer waiting after the Offline end. Copy the failure lines into the SUMMARY.

Stop rule. Stop and report, with no fix and no further edit, if R4 or either edited test fails, if any of R1, R2, R3, R5, R6 passes, or if any failure is not the missing try again.

Step 2, RED end to end: the iPad's case, in WebKit. Write a scratch script "$S/pyg-reconnect-walk.mjs" (not committed, outside the repo). It takes --engine=webkit|chrome and --part=a|b; Task 3 adds part b. It imports, by absolute path from this checkout's .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs, these exports: DIST, check, tally, sleep, freePort, startEntry, restartEntry, stopEntry, joinPair, offlineApi, openRecipe, renameRecipe, waitBar, readBar, poll, nudge, readDb, markSeen, barWordsSeen, regionWordsSeen, afterMark. Importing that file runs nothing (K83). It imports webkit and chromium from this checkout's app/node_modules/playwright-core/index.mjs, launching chromium with channel 'chrome', as ENGINES does. Like inEngine, it takes a free port, starts an entry over DIST, launches the browser, and gives both back in a finally. It ends like the walk: "WALK PASS n checks" and exit 0 when every check passed, else "WALK FAIL n lines" and exit 1.

Part a, one device pair (joinPair), A on pineapple / pineapple-v1:
1. waitBar A 'Up to date' (20 s).
2. offline = offlineApi(A's context); offline.on(); rename the recipe to 'Pineapple, reconnect one'; waitBar 'Offline · 1 waiting' (15 s).
3. sleep 6000. The Save's debounced run ends Offline after its tries.
4. markSeen(A, 'early'). Then in A's page, set sessionStorage 'walk-online' to 'true' and dispatch the window's online event, while /api/ still aborts. This is the online event that came while Wi-Fi was reconnecting.
5. sleep 6000. Check that A's bar still reads 'Offline · 1 waiting' (readBar words).
6. offline.passRequests(): the connection works now, with no event. Check that waitBar A 'Up to date' within 30000 ms passes, and record the milliseconds it took.
7. Check that afterMark(barWordsSeen(A), 'early') holds no entry with 'Sending', and that its last entry holds 'Up to date'.
8. Check that afterMark(regionWordsSeen(A), 'early') includes 'Up to date.' and does not include 'Offline · 1 waiting.'.
9. nudge(B), then poll readDb(B, ['recipes']) for a recipe named 'Pineapple, reconnect one' (30 s, 1 s interval). Check that it arrives.

Run part a at BASE in WebKit, with PROBE_DIST="$S/dist-base", WRANGLER="$PWD/app/node_modules/.bin/wrangler" and TMPDIR="$S/tmp", writing to "$S/reconnect-a-webkit-base.txt". It must exit 1, failing on step 6 (the bar stays 'Offline · 1 waiting') and step 9. Copy its FAIL lines into the SUMMARY. If it passes at BASE, or fails before step 5, the reproduction does not hold: stop and report, and make no fix.

Step 3, GREEN: the one timer, in app/src/ui/DeviceState.jsx only.
- Beside DEBOUNCE_MS, add RETRY_WAITS_MS with the waits 5000, 10000, 20000, 40000 and 60000. Above it, write a comment with one line of reason per choice, from this plan's objective: the run's own tries cover about 4 s; doubling; a 60 s cap; no limit on the count, and the stop conditions; one timer.
- makeRunner keeps its one `timer` for both the debounce and the try again, plus a flag saying the waiting timer is a try again, and a step index.
- start(reason) clears whatever waits, as now. A reason other than 'retry' sets the step back to 0. When the engine's run resolves: newWork schedules the debounce, as now. Otherwise, if result.end is 'offline', the page is visible (document.visibilityState is 'visible') and engine.getState().waiting is above 0, the try again is armed. Otherwise the step goes back to 0.
- Arming takes the wait at the step (the last one once past the end of the list) and moves the step on. It arms only when the runner is held (active) and no timer waits; a waiting debounce starts a run sooner, and that run's Offline end arms the try again.
- When the try again fires, the timer clears. If the page is no longer visible, or nothing waits, the series ends (step back to 0) with no run. Otherwise it calls start('retry'), with errors swallowed as the debounce does.
- schedule() (the debounce) clears whatever waits first, as now, so a debounce replaces a waiting try again.
- Add hidden() to the runner's answer: it clears the timer only when that timer is a try again, and sets the step back to 0. release() clears either, as now.
- In the events effect, onVisibility calls runner.hidden() when the page is not visible. Every listener and its removal stay as they are.
- The JSDoc of makeRunner and the file's header comment (lines 7-14) say the try again in place of "There is no timer between events": after a run ends Offline while changes wait and the page is visible, one timer tries again at the waits named, stopping as the objective says. Mark accepted it on 2026-12-20 (bug-sync-airplane-off-does-not-send), amending D-13 for an Offline end only. The offline event still starts nothing.
- Do not write the name of the repeating-timer function that the test 'nothing polls' forbids anywhere in DeviceState.jsx, comments included. That test reads the whole file.

In app/src/central/sync.js change only the header comment, lines 2-3: "no timer between events (D-13, roadmap decision 7)" becomes words saying the engine itself keeps no timer between runs, and that the provider's one try again after an Offline end (DeviceState.jsx) is the only timer between events. Add no setTimeout call to sync.js, and no comment holding that call on a code line. sync.test.js line 1174 counts them.

Step 4. Run `npm --prefix app test -- src/ui/DeviceState.events.test.jsx` (27 passed, 0 failed), then `npm --prefix app test -- src/ui/DeviceState.test.jsx src/central/sync.test.js` (9 and 65 passed).

Step 5, GREEN end to end. Build `env SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-central" --emptyOutDir` and run part a in WebKit with PROBE_DIST="$S/dist-central", writing to "$S/reconnect-a-webkit.txt". It must exit 0 with WALK PASS. Record in the SUMMARY how long step 6 took. If a check fails, copy it verbatim into the SUMMARY and stop and report. Do not lengthen a wait in the script to make it pass.

Commit only the three files: `fix(quick-261220-pyg): try again after a sync ends Offline while changes wait`. Do not commit the RED state: this repo's Phase 17 work commits a test together with its code, and the RED output in the SUMMARY is the proof.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/DeviceState.events.test.jsx   [HEAD=21 EXPECT==27] (tests passed, 0 failed, after Step 3; the RED run after Step 1 reads 5 failed and 22 passed)</automated>
    <automated>npm --prefix app test -- src/ui/DeviceState.test.jsx src/central/sync.test.js   [HEAD=74 EXPECT==74 GUARD MUTATION: a runner change that breaks the engine's module test at sync.test.js line 1174 or a provider test in DeviceState.test.jsx reads 73 or fewer] (tests passed, 0 failed)</automated>
    <automated>grep -c "RETRY_WAITS_MS" app/src/ui/DeviceState.jsx   [HEAD=0 EXPECT>=2]</automated>
    <automated>grep -c "bug-sync-airplane-off-does-not-send" app/src/ui/DeviceState.events.test.jsx   [HEAD=0 EXPECT>=1]</automated>
    <automated>grep -v '^\s*//' app/src/central/sync.js | grep -c "setTimeout("   [HEAD=2 EXPECT==2 GUARD MUTATION: a setTimeout call added to sync.js for the try again reads 3] (the engine gains no timer; the try again lives in the provider)</automated>
    <automated>git diff "$BASE" -- app/src/ui/DeviceState.events.test.jsx > "$S/pyg-events-1.diff"; grep -c '^-[^-]' "$S/pyg-events-1.diff"   [HEAD=0 EXPECT==3 GUARD MUTATION: editing any other existing line, such as line 375 expect(requests).toHaveLength(made), reads 4 or more] (read the printed count; grep -c exits 1 on 0)</automated>
    <automated>PROBE_DIST="$S/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" TMPDIR="$S/tmp" node "$S/pyg-reconnect-walk.mjs" --engine=webkit --part=a > "$S/reconnect-a-webkit.txt" 2>&1; echo "exit $?"; grep -E '^(WALK PASS|WALK FAIL|FAIL)' "$S/reconnect-a-webkit.txt"   [at BASE with "$S/dist-base": exit 1, FAIL on the Up to date line and on B receiving the rename; EXPECT exit 0 and WALK PASS, no FAIL line]</automated>
  </verify>
  <done>R1, R2, R3, R5 and R6 failed at BASE on the missing try again; R4 and the two edited tests passed. Part a of the scratch walk failed at BASE in WebKit because the bar stayed Offline. With the runner's one timer, all 27 tests in the events file pass, the other two files are unchanged at 74, and part a passes in WebKit. One commit holds exactly the three files.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Send now answers for the run it joined; the sign-in state is kept for the opening read</name>
  <files>app/src/central/sync.test.js, app/src/ui/DeviceState.events.test.jsx, app/src/central/sync.js, app/src/store/repository.js, app/src/ui/DeviceState.jsx</files>
  <read_first>
    - app/src/central/sync.js lines 120-160, 176-232, 432-553, 610-633 (as Task 1 left it)
    - app/src/store/repository.js lines 999-1004 and 1057-1076
    - app/src/central/sync.test.js lines 1-185, 235-251, 336-377, 488-520, 1001-1068, 1204-1224
    - app/src/ui/DeviceState.jsx lines 133-155 and 217-243 (as Task 1 left it)
    - app/src/ui/FirstCopyPanel.jsx lines 57-66 (SigninOff takes the marker off in an effect)
    - app/src/ui/signinAddress.js (withSignin, dropSignin)
  </read_first>
  <behavior>
    - S1 (sync.test.js): a device with 1 change saved. A first run is asked for, and its POST is held (gate.holdNext(2): the kept pass, the pull, then the POST). Once the log has 3 requests, a second run is asked for. It is the same promise. With the POST let go, the promise resolves to { end: 'ok', newWork: false }, lastResult is { kind: 'sent', count: 1 }, and exactly one POST was made. A later lone run answers { kind: 'nothing', at } (a new chain starts at 0).
    - S2 (sync.test.js): a device with 1 change saved, and a run that ends signedOut. deviceSyncState() then has signedOut true. A second engine over the same repository answers signedOut true after reread({ opening: true }), before any run. A third engine answers signedOut false after a plain reread(). An offline end (gate.fail('offline', 3)) leaves the row's signedOut true. So does a busy end, from an engine whose locks answer null. An ok end sets it false, and a fresh engine's opening read then answers false.
    - Edited existing test (sync.test.js lines 363-377): a signedOut end still makes one request, no sleep and no ran message. The only stored difference from before is the device row of syncState carrying signedOut: true.
    - P1 (DeviceState.events.test.jsx): a device whose last run ended signed out is mounted again. Its transport answers every request as signed out, and holds GETs until let go. Every recorded value with known true reads sync.signedOut true. barLine of each, built as the Shell does, reads first 'Sign in again', never 'Up to date' and never a waiting line. After the GET is let go, the open run ends signedOut and the values still read Sign in again.
    - P2 (a guard, passes at BASE): the same stored row, with the page at '/this-device?signin' (history.replaceState before mount, put back to '/' after) and a transport that passes, GETs held. The first known value reads sync.signedOut false, and its barLine never reads 'Sign in again'. After the GET is let go, the open run ends ok and the row's signedOut is false.
  </behavior>
  <action>
Step 1, RED. Touch no source file yet.

In app/src/central/sync.test.js:
- In describe 'two runs at once, and the lock', add S1, named exactly "a run asked for while one is sending answers for both: the joined press reads Sent 1 change, not Nothing to send (bug-sync-send-now-says-nothing-to-send)".
- In describe 'the failed state, the stuck page and the updating answer', add S2, named exactly "a signedOut end is kept on the device row for the opening read; an ok end clears it; offline and busy ends leave it; a plain re-read never takes it (bug-sync-signed-out-reload-flashes-up-to-date)".
- Use the file's own helpers (device, fakeLocks, fakeChannel, makeGate's fail and holdNext, posts). Make the second and third engines with createSync over a.repository and a.client, as the test at lines 1204-1224 does.
- Change exactly two existing lines, in the test at lines 363-377. Line 363, its name, becomes 'signedOut ends the run at once: one request, no sleep, nothing written but the sign-in state on the device row'. Line 374, `expect(await snapshot(a.factory)).toEqual(before);`, becomes one line expecting the snapshot to equal `before` with syncState's 'device' row carrying signedOut: true and every other row and store as before. No other existing line of sync.test.js changes; the test at lines 1204-1224 stays exactly as it is.

In app/src/ui/DeviceState.events.test.jsx, add a new describe named exactly "the sign-in state at the opening read (bug-sync-signed-out-reload-flashes-up-to-date)" with P1 and P2, each named for its behavior line. Make the stored row the way a run does: a createSync over the joined device's repository, with a client whose transport answers the signed-out object, sleep a no-op, locks null and channel null. Run it once (end signedOut) and dispose it, before the provider mounts. Mount through the describe's own helpers and recording child, which may be written as Task 1's are.

Run `npm --prefix app test -- src/central/sync.test.js` (exactly 3 failed: S1 on lastResult 'nothing', S2 on the row's signedOut, the edited test on the snapshot; 64 passed). Run `npm --prefix app test -- src/ui/DeviceState.events.test.jsx` (exactly 1 failed, P1, on the first known value reading signedOut false; 28 passed). Copy the failure lines into the SUMMARY.

Stop rule. Stop and report, with no fix, if any other test fails, if S1, S2 or P1 passes, if P2 fails, or if a failure is on another expectation than the one named here.

Step 2, GREEN.

app/src/central/sync.js:
- Beside `current` and `again`, add `chainSent` (0), with a comment: the changes the runs of the chain in progress have sent, so a run joined while one is out answers for both (bug-sync-send-now-says-nothing-to-send).
- run() sets chainSent to 0 just before it makes a new chain (where current is null). settle adds progress.sentCount to chainSent before it works out lastResult. For an ok end, lastResult is { kind: 'sent', count: chainSent } when chainSent is above 0. Otherwise it is { kind: 'nothing', at: now() } when progress.sentChanges is 0, and otherwise null. What run() returns stays { end, newWork }.
- In settle's device-row writes, the ok write gains signedOut: false beside failed: false. A new branch writes recordSyncOutcome({ signedOut: true }) on a signedOut end. The existing failed/updating branch stays as it is. The row read back flows into the patch as now; the snapshot's own signedOut stays `end === 'signedOut'` for every end but busy, as now.
- reread takes an options object, { opening = false } = {}. Only when opening is true, and in the same branch that writes the device fields (mineDevice === deviceSeq), does the patch set signedOut from `device?.signedOut === true`. Its comment says this is the provider's opening read only: a re-read on another tab's ran message leaves signedOut alone, so the parked row bug-p17-second-tab-keeps-old-offline-or-signin is as it was. createSync's own read at line 232 and takeRan keep calling reread() with no options. Update the comment on `reread` in the returned object (around line 621) to name the opening option.

app/src/store/repository.js: recordSyncOutcome takes signedOut beside failed and merges it the same way (`if (signedOut !== undefined) next.signedOut = signedOut;`). Its comment (lines 1057-1061) adds "whether the last run found the sign-in run out". It still never calls changed().

app/src/ui/DeviceState.jsx: during the provider's first render, read once into a ref whether the page was loaded at an address carrying the signin marker: `new URLSearchParams(window.location.search).has('signin')`, guarded for no window. It is read in render, not in an effect, because SigninOff, a child, takes the marker off in its own effect, and React runs child effects before the parent's. The mount effect (lines 139-155) calls engine.reread({ opening: !that ref's value }). Its comment (lines 133-138) adds that the opening read also takes the sign-in state the last run found, so a reload while signed out shows Sign in again from the first known state, except on the return from the sign-in page.

Step 3. Run `npm --prefix app test -- src/central/sync.test.js src/ui/DeviceState.events.test.jsx src/ui/DeviceState.test.jsx`: 105 passed (67, 29, 9), 0 failed.

Commit only the five files: `fix(quick-261220-pyg): Send now answers for the run it joined; keep the sign-in state for the opening read`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/central/sync.test.js src/ui/DeviceState.events.test.jsx src/ui/DeviceState.test.jsx   [HEAD=95 EXPECT==105] (tests passed, 0 failed; 101 after Task 1; the RED run after Step 1 reads 4 failed, 3 in sync.test.js and 1 in the events file, and 101 passed)</automated>
    <automated>grep -c "chainSent" app/src/central/sync.js   [HEAD=0 EXPECT>=4]</automated>
    <automated>grep -c "signedOut" app/src/store/repository.js   [HEAD=0 EXPECT>=2]</automated>
    <automated>grep -c "reread({ opening" app/src/ui/DeviceState.jsx   [HEAD=0 EXPECT==1]</automated>
    <automated>grep -c "bug-sync-send-now-says-nothing-to-send" app/src/central/sync.test.js   [HEAD=0 EXPECT==1]</automated>
    <automated>grep -c "bug-sync-signed-out-reload-flashes-up-to-date" app/src/ui/DeviceState.events.test.jsx   [HEAD=0 EXPECT>=1]</automated>
    <automated>git diff "$BASE" -- app/src/central/sync.test.js > "$S/pyg-sync-tests.diff"; grep -c '^-[^-]' "$S/pyg-sync-tests.diff"   [HEAD=0 EXPECT==2 GUARD MUTATION: editing line 1222 expect(second.getState().signedOut).toBe(false) of the parked-row test reads 3] (read the printed count)</automated>
    <automated>git diff "$BASE" -- app/src/ui/DeviceState.events.test.jsx > "$S/pyg-events-2.diff"; grep -c '^-[^-]' "$S/pyg-events-2.diff"   [after Task 1 3; EXPECT==3] (Task 2 only adds to this file)</automated>
  </verify>
  <done>S1, S2, the edited signedOut test and P1 failed at BASE for the reasons named; P2 passed at BASE. With the chain count and the stored sign-in state, the three files pass at 105. The parked-row test at sync.test.js lines 1204-1224 is unchanged and passing. One commit holds exactly the five files.</done>
</task>

<task type="auto">
  <name>Task 3: The whole suite, the scratch walk in both engines with the sign-in reload, and the guard walk modes</name>
  <files>none under app/ (writes only under "$S"; the quick SUMMARY is the executor's own output)</files>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs lines 677-741 (default mode: an Offline end, then Send now and "Sent 1 change."), 743-785 (--offline), 787-884 (--couldnt-check: reloads, Offline wins), 1043-1094 (--signin: DEV_SIGNED_OUT, the return to /this-device?signin)
    - .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md, "Per-step results" (the last WALK PASS counts of these modes)
  </read_first>
  <action>
Step 1. Run the whole suite once, `npm --prefix app test`. Every test file and test passes. Report the counts in the SUMMARY.

Step 2, the sign-in reload end to end, in Chrome. Chrome keeps the app's service worker, so a reload while signed out opens the app. In WebKit the walk blocks the worker, and a signed-out reload goes to the sign-in address. Add part b to "$S/pyg-reconnect-walk.mjs" for Chrome only: the script refuses --part=b --engine=webkit with a FAIL line.
1. joinPair. A on pineapple / pineapple-v1. waitBar A 'Up to date' (20 s).
2. restartEntry(entry, { DEV_SIGNED_OUT: 1 }). Rename to 'Pineapple, signed out one'. Check that waitBar A 'Sign in again · 1 waiting' passes within 30 s.
3. Reload A (waitUntil load), wait for '.shell', then sleep 4000. Let fromLoad be afterMark(barWordsSeen(A), 'load'). Check that fromLoad is not empty and that every entry includes 'Sign in again'.
4. restartEntry(entry, {}). goto `${base}/this-device?signin`, wait for '.shell'. Check that waitBar A 'Up to date' passes within 40 s, and that afterMark(barWordsSeen(A), 'load') holds no entry with 'Sign in again'.

First run part b at BASE (PROBE_DIST="$S/dist-base") into "$S/reconnect-b-chrome-base.txt". It must exit 1, failing at step 3: the first entry after the load is the waiting line, not Sign in again. Step 4 passes at BASE. Copy the FAIL line and the fromLoad list it prints into the SUMMARY. If step 3 passes at BASE, report it, and do not count part b as proof of the fix.

Then rebuild "$S/dist-central" at Task 2's commit, the same way as in Task 1, and run four times with PROBE_DIST="$S/dist-central", each into its own file:
- part b in Chrome (reconnect-b-chrome.txt);
- part a in WebKit again (reconnect-a-webkit-2.txt);
- part a in Chrome (reconnect-a-chrome.txt);
- nothing else for this step.
Each must exit 0 with WALK PASS.

Step 3, the guard walk modes. Run them one after another with no --engine flag, so each runs in WebKit and then Chrome. Each uses PROBE_DIST="$S/dist-central", WRANGLER="$PWD/app/node_modules/.bin/wrangler" and TMPDIR="$S/tmp", writes to its own file under "$S", and has its exit status recorded:
- the default mode (no flag): an Offline end, then the online run held busy and Send now ending "Sent 1 change.", then a second press reading "Nothing to send. Checked HH:MM.". It guards the try again being cleared by the online event's run, and the chain answer.
- --offline: "Offline · 3 waiting." is said once while the tries run offline, and "Up to date." once online. It guards quiet.
- --signin: Sign in again, and the return to /this-device?signin sending what waited. It guards the stored sign-in state and the return skip.
- --couldnt-check: reloads with the failing route, and Offline wins. It guards the opening read on reload.
Each must exit 0 with a WALK PASS last line and no line starting FAIL. A walk can take several minutes: run it in the background or with a long timeout, and wait for it. If a mode fails, rerun it once. If it fails again, copy its FAIL lines verbatim into the SUMMARY and stop and report. Leave the walk unchanged and make no further change to app/.

In the SUMMARY:
- the RED failure lines from Tasks 1 and 2 and from both parts of the scratch walk at BASE;
- the WALK PASS lines verbatim for the scratch walk (part a in both engines, part b in Chrome) and for the four modes;
- how long part a's step 6 took in each engine;
- the processes seen before and after (pgrep), and the ones this run stopped;
- a "Decision amended" line: Phase 17 D-13 ("No timer runs between events") is amended by Mark's Fix answer on bug-sync-airplane-off-does-not-send (2026-12-20). One timer tries again after an Offline end while changes wait and the page is visible, at 5, 10, 20 and 40 s and then every 60 s. Failed and updating ends still wait for the next event;
- an "Open for the orchestrator" line: after a try again that goes through, a Result line left from an earlier offline press stays on This device. That is bug-sync-result-line-outlives-its-state (item 261220-pyi), not this item;
- under "Deferred Human Verification", for the orchestrator to put on Mark's List after a deploy: on the iPad, with three renames saved in Airplane Mode, turning Airplane Mode off makes the bar read Up to date within about a minute with no press and no trip to the Home Screen (the step of check-sync-offline-ipad that failed). This item verifies nothing on a device: every result here is jsdom, Playwright WebKit and desktop Chrome on the Mac against the local dev entry, never the iPad or sprinkl.es. Nothing is deployed.
  </action>
  <verify>
    <automated>npm --prefix app test   [EXPECT every test file and test passing, no failed line; counts reported in the SUMMARY]</automated>
    <automated>PROBE_DIST="$S/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" TMPDIR="$S/tmp" node "$S/pyg-reconnect-walk.mjs" --engine=chrome --part=b > "$S/reconnect-b-chrome.txt" 2>&1; echo "exit $?"; grep -E '^(WALK PASS|WALK FAIL|FAIL)' "$S/reconnect-b-chrome.txt"   [at BASE with "$S/dist-base": exit 1, FAIL on "every entry includes Sign in again"; EXPECT exit 0 and WALK PASS]</automated>
    <automated>PROBE_DIST="$S/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" TMPDIR="$S/tmp" node "$S/pyg-reconnect-walk.mjs" --engine=chrome --part=a > "$S/reconnect-a-chrome.txt" 2>&1; echo "exit $?"; grep -E '^(WALK PASS|WALK FAIL|FAIL)' "$S/reconnect-a-chrome.txt"   [EXPECT exit 0 and WALK PASS]</automated>
    <automated>PROBE_DIST="$S/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" TMPDIR="$S/tmp" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs > "$S/walk-default.txt" 2>&1; echo "exit $?"; grep -E '^(WALK PASS|WALK FAIL|FAIL)' "$S/walk-default.txt"   [EXPECT exit 0, WALK PASS, no FAIL line]</automated>
    <automated>PROBE_DIST="$S/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" TMPDIR="$S/tmp" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --offline > "$S/walk-offline.txt" 2>&1; echo "exit $?"; grep -E '^(WALK PASS|WALK FAIL|FAIL)' "$S/walk-offline.txt"   [EXPECT exit 0, WALK PASS, no FAIL line]</automated>
    <automated>PROBE_DIST="$S/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" TMPDIR="$S/tmp" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --signin > "$S/walk-signin.txt" 2>&1; echo "exit $?"; grep -E '^(WALK PASS|WALK FAIL|FAIL)' "$S/walk-signin.txt"   [EXPECT exit 0, WALK PASS, no FAIL line]</automated>
    <automated>PROBE_DIST="$S/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" TMPDIR="$S/tmp" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --couldnt-check > "$S/walk-couldnt-check.txt" 2>&1; echo "exit $?"; grep -E '^(WALK PASS|WALK FAIL|FAIL)' "$S/walk-couldnt-check.txt"   [EXPECT exit 0, WALK PASS, no FAIL line]</automated>
    <automated>git diff --quiet "$BASE" -- .planning/phases/ && echo "phase files unchanged"   [invariant: EXPECT "phase files unchanged"]</automated>
    <automated>git diff --name-only "$BASE" HEAD -- app/   [EXPECT exactly app/src/central/sync.js, app/src/central/sync.test.js, app/src/store/repository.js, app/src/ui/DeviceState.events.test.jsx, app/src/ui/DeviceState.jsx]</automated>
  </verify>
  <done>The whole suite passes. Part a of the scratch walk passes in WebKit and Chrome. Part b passes in Chrome, after failing at BASE on the reload. The default, --offline, --signin and --couldnt-check modes end WALK PASS in both engines. No phase file changed, and under app/ exactly the five files did. The SUMMARY holds the RED lines, the PASS lines, the D-13 amendment, the pyi note and the device check for the orchestrator.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| device to /api/ (same origin, behind Access) | The try again adds requests to the existing /api/changes calls, made only through client.js with the existing timeouts and envelope checks. It adds no new endpoint, header or body field. |
| device's own IndexedDB sync row | A new boolean on the local bookkeeping row (key 'device'), written by the engine through the repository seam. It holds no record content and is never sent. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-pyg-01 | Denial of service | the try again (app/src/ui/DeviceState.jsx makeRunner) | medium | mitigate | The tries never come closer than 5 s and are 60 s apart at most. They run only after an Offline end, only while the page is visible and something waits, and one timer at a time. A run that goes through, a hidden page, nothing waiting and any end other than Offline stop them, and unmounting clears them. R1 to R6 pin this. An offline try fails in the browser and reaches no Worker, so the Worker's CPU sees only tries that reach it (STATE.md cold-request note). |
| T-pyg-02 | Tampering | the stored sign-in state (sync.js settle, repository.js recordSyncOutcome) | low | mitigate | A stale signedOut could show Sign in again after the sign-in was renewed. An ok end writes false. The opening read skips the stored value on the return from the sign-in page (P2). A plain re-read never takes it (S2). The row holds only a boolean, written by the engine and never read from the network. |
| T-pyg-03 | Information disclosure | the bar and This device words | low | accept | No word is added. The only words shown are the existing barLine, pageBlock and resultLine strings (Offline, Up to date, Sign in again, Sent N changes), rendered as text and never as markup (no dangerouslySetInnerHTML under app/src). |
| T-pyg-04 | Denial of service | the scratch walk and the guard walks inside a parallel batch | low | mitigate | Every walk runs with this executor's own TMPDIR, so its sprinkles-17 folder is never a sibling item's. Ports come from freePort. Builds go under "$S", never into app/dist. Only processes this run started are stopped, by pid; Mark's vite preview is left alone. |
| T-pyg-SC | Tampering | npm/pip/cargo installs | low | accept | No package is installed. A missing app/node_modules in a worktree is a symlink to the main checkout's, which installs nothing. No package-legitimacy checkpoint is needed. |
</threat_model>

<verification>
- Task 1: R1, R2, R3, R5 and R6 failed at BASE on the missing try again, and part a of the scratch walk failed at BASE in WebKit. With the fix, the events file passes at 27 and part a passes in WebKit.
- Task 2: S1, S2, the edited signedOut test and P1 failed at BASE for the named reasons. With the fix, the three files pass at 105, and the parked-row test at sync.test.js lines 1204-1224 is unchanged.
- Task 3: the whole suite passes. Part a passes in both engines, and part b passes in Chrome after failing at BASE. The default, --offline, --signin and --couldnt-check modes end WALK PASS in both engines.
- Scope: under app/ only the five files in files_modified change. Exactly five existing test lines change, and each is named in this plan. No file under .planning/phases/ changes. No new on-screen string.
- Device-unverified: the iPad's Airplane Mode case is for the orchestrator to put on Mark's List after a deploy. Nothing is deployed by this item.
</verification>

<success_criteria>
- With changes waiting after an Offline end, the device sends them by itself once the connection returns, even when the online event came too early. It tries at 5, 10, 20 and 40 s and then every 60 s while the page is visible, quietly, with one timer, and stops when the batch said it should.
- Send now pressed just after returning to the app answers Sent 1 change for a change the run it joined sent.
- A reload while signed out shows Sign in again from the first known state. The return from signing in does not show Sign in again first.
- Each fix was proved red first, in jsdom and, for the try again and the reload, end to end in a browser at BASE.
</success_criteria>

<output>
Create `.planning/quick/261220-pyg-a-sync-that-ends-offline-tries-again-by-itself-bug-sync-airp/261220-pyg-SUMMARY.md` when done
</output>
