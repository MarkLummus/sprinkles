---
phase: quick-261226-tip
plan: 01
quick_id: 261226-tip
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/DeviceState.jsx
  - app/src/ui/DeviceState.events.test.jsx
  - app/src/central/sync.js
  - app/src/central/sync.test.js
  - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
  - app/scripts/release-checks.mjs
  - .planning/state-machines/INVENTORY.md
autonomous: true
requirements: [bug-sync-save-waits-when-other-tab-run-ends-quiet, bug-sync-save-then-close-window-waits, bug-failed-sync-says-will-try-again, bug-sync-offline-clear-not-tried-again, bug-sync-send-now-says-no-connection-after-sending]
estimate:
  tokens: 60000
  raw_tokens: 60000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "A Save or a Clear made in a window that is then closed is sent by another window in sight, about 5 s later, with no press and no event."
    - "A window whose sync found another window syncing tries again by itself while something is unsent, whether the other window ended, was closed or says nothing."
    - "After a sync that ended Offline, failed or updating, the window in sight tries again after 5, 10, 20, 40 and 60 s, then every 60 s, with something waiting or nothing, until a sync goes through. A try that finds another window syncing, or another window's Save, never ends the series."
    - "Two windows of one browser never sync at the same time, and a healthy Save makes no request from the other window."
    - "A change the store refuses starts no try again."
    - "Send now says 'Sent 1 change.' when the change went, however the sync ended."
  artifacts:
    - path: app/src/ui/DeviceState.jsx
      provides: "the one try again, for a sync that did not go through and for another window's Save"
      contains: "tryLater"
    - path: app/src/central/sync.js
      provides: "the answer to a press, chosen by what was sent"
      contains: "chainSent > 0"
  key_links:
    - from: app/src/ui/DeviceState.jsx
      to: app/src/store/repository.js
      via: "waitingCount and pendingClears, read when the timer fires in a window that is neither offline nor failed; subscribeStoreChange events with otherTab true start the timer"
    - from: app/src/ui/DeviceState.jsx
      to: app/src/central/sync.js
      via: "the end of each run (offline, failed, updating, busy) decides whether a try again follows"
---

<objective>
Every Save and Clear is sent while a window is in sight, and This device's words are true about it.

Purpose: five faults, two causes. (1) The app has one try again, and it covers one ending (Offline) and one kind of work (saved changes). A window that found the lock taken, or heard another window's Save, trusts that other window to finish, and a closed window can't. (2) Send now's answer is chosen by how the sync ended, not by what was sent.
Output: the existing timer covers the missing cases, the wait for another window's message goes, one condition changes in the engine, with tests and browser checks.

Risk: **high** (sync, by the table in CLAUDE.md). One independent review of this plan on Opus and one recheck; Bishop after the build, on what has not been tried.
</objective>

<context>
@CLAUDE.md
@app/src/ui/DeviceState.jsx
@.planning/phases/17.1-one-editing-window-per-browser/17.1-RESULTS.md

**What closes what**

| Row | Ended by | Test |
|---|---|---|
| bug-sync-save-waits-when-other-tab-run-ends-quiet | task 1, a busy end | T1, walk check 3 |
| bug-sync-save-then-close-window-waits | task 1, another window's Save | T2, walk check 1 |
| bug-failed-sync-says-will-try-again | task 1, a failed or updating end | T3, walk check 4 |
| bug-sync-offline-clear-not-tried-again | task 1, an Offline end with nothing waiting | T4 |
| bug-sync-send-now-says-no-connection-after-sending | task 2 | sync.test.js |

**Decided here**
- **A window relies on its own clock, not on a message.** Tried with two windows: a closed window lets go of the sync lock but says nothing; a hung one keeps the lock and says nothing. So the row's own idea (every sync tells the others when it ends) would not cover a closed window. The timer covers all of them, and `subscribeRan` with the busy-end rule is then not needed and goes.
- **Intervals and limit.** The present ones: 5, 10, 20, 40, 60 s, then 60 s, each from the end of the last run. Each request gets three tries (at 0, 1 and 3 s), so a failing run makes three requests, or four when the check passes and the send fails; an `updating` answer is not tried again within the run, so that run makes one. One window in sight settles at under one run a minute; a hidden window runs none. A busy try makes no request. The Web Lock keeps two windows apart. Measured with two windows and a failing store: 6 runs and 18 requests in 80 s, never two at once.
- **Requests in the first hour, one window in sight** (measured in Vitest on an exact clock): 178 with a connection that fails at once or a store that answers 500, 121 when every request hangs, 64 updating, 237 when only the POST fails. Two windows at most double it.
- **One timer, judged when it fires, not when it is set.** It stops only when the engine's state is neither `offline` nor `failed` and nothing is unsent. A timer that remembered why it was set stopped for good in a window that was Offline: a busy try, or another window's Save during the failing run, had set it, and by then nothing was unsent. An `updating` end needs no word of its own there: it stores `failed` (settle in sync.js).
- **No last try for a failing store.** The page says "Sprinkles will try again", and nothing tells a store in trouble from anything else.
- **A refused change is not a failure.** The run that hears the refusal ends ok, and an ok end starts no timer.
- **Another window's Save starts the same timer** and is judged the same way when it fires. The window that saved sends after 1 s, so in the ordinary case nothing is unsent at 5 s and no request is made.
- **"Sent 2 changes." with others still waiting** is right: the bar beside it says how many wait ("Offline · 1 waiting"). The State block says Offline and gives no number.

**For Mark** (planned on the recommendation)
- **Offline with nothing waiting is tried again too.** On 2026-12-20 he allowed the try again "while changes wait". Recommended: always, while the window is in sight. Otherwise the bar stays Offline after the connection is back, as it would after Send now sent the change and then lost the connection. If he says no: `offline` is left out of the condition in step 3 of task 1, `failed` stays, and R4 says that no request follows (a timer may still wait 5 s and stop). An Offline end with a Save or a Clear unsent is tried again either way.

**Tried** on a copy of 0a2dce5d, Playwright WebKit and Chrome, two windows of one device: closed 0.1 and 0.6 s after a Save, the other window sent it 5.1 s after the Save (4 of 4 each); a tab closed in the middle of its sync 2.5 s after the Save, sent at 6.1 s; a healthy Save with both open, no request from the other window in 13 s; the failing store above, and after it one send by one window. In Vitest an offline Clear went at the next try, and a refused change made no request in 200 s. With 261226-tiq's change on top, the full suite failed in 5 tests, all in DeviceState.events.test.jsx and all pins of the old rule, named below, and the walk's two-tabs and couldnt-check modes passed unchanged. After the review the condition of step 3 was tried too: the two new cases of T1 and T3 fail on the first version, for all three ends, and pass on this one, and the same five pins fail and no other in DeviceState.events.test.jsx. The diff is `/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tip/tip-fixed.diff` (no tests, no comments, `subscribeRan` still in sync.js). It may be used after the red run.

**Left alone, to be named in the SUMMARY:** a window that hangs in the middle of a sync keeps the lock, so the others show "1 change waiting" until it ends or closes (seen with a 20 s hang). A tab the iPad has put to sleep in the middle of a sync could do the same; not tried. "Last sent" keeps its older time when the connection goes right after a send. When another window's check ends failed or updating and that window closes, this one reads "Couldn't check" and "Sprinkles will try again" with no timer of its own until the next event or, after 261226-tiq, a click; nothing is lost (Bishop, in Vitest).

**Out of scope:** app/worker, the store, stored shapes, every word on screen, CSS, bug-p17-second-tab-keeps-old-offline-or-signin.

**Environment.** Commit by explicit path. No push, deploy or full release check. Scratch builds and TMPDIR go to a folder in your own scratchpad, never `app/dist`; never use ports 4173 or 4174. Commit messages are plain English and end with the Co-Authored-By line of the model that makes them and `Claude-Session: https://claude.ai/code/session_01VWwTRNByUfz49SgwBPmRQQ`.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: One try again for whatever is not sent</name>
  <files>app/src/ui/DeviceState.jsx, app/src/ui/DeviceState.events.test.jsx, app/src/central/sync.js, app/src/central/sync.test.js</files>
  <read_first>
    app/src/ui/DeviceState.jsx lines 1 to 131 and 213 to 248;
    app/src/ui/DeviceState.events.test.jsx lines 85 to 192, 440 to 770 and 922 to 1160;
    app/src/ui/ThisDevicePage.test.jsx lines 850 to 870 (two repositories joined by linked channels)
  </read_first>
  <behavior>
    All in DeviceState.events.test.jsx, on the fake clock, with real IndexedDB and the fake central store.

    T1, busy. Rewrite "another tab's run: a tab whose last run ended busy..." (E28). The Save's run ends busy: no request at 4,999 ms after that end. With the lease still held at 5,000 ms: still no request, and the next try comes 10 s later. Lease let go: the next try sends once and `waiting` is 0. A `ran` message meanwhile starts nothing. Second case: the open run ends busy with nothing unsent; no request in 200 s and no timer left. Third case, for each of offline, failed and updating with nothing unsent: the run ends so, the next try finds the lease held and ends busy with no request, the lease is let go and the store answers: the try 10 s after that busy end goes through, the flag is false, no timer left.

    T2, another window's Save. A second repository over the same database, joined with `connectOtherTabs` over linked channels, stands for the other window and has no engine.
    - It saves and never sends: nothing at 4,999 ms, one POST at 5,000 ms, `waiting` 0, no timer left.
    - It saves, and the change reaches the store before 5 s (run a `createSync` engine over that repository): this window makes no request in 200 s and has no timer left.
    - It clears a To look at entry and never sends: the clear goes at 5 s (`swept({ clashes: 1 })` has one).
    - The page is hidden when the Save comes: no timer. Coming back runs at once.

    T3, failed and updating, each with one change waiting and with nothing waiting: a try 5, 10, 20, 40, 60 and 60 s after each end, in the form of R1 (three requests a run for failed, one for updating); when the store answers again the next try goes through, `failed` is false and no timer is left. The bar never reads Up to date or Sending in between.
    And for each of offline, failed and updating, nothing unsent here: while the run is out (hold its GET) the second repository saves; the run ends so; an engine over that repository sends the change; the store answers again: the next try goes through, the flag is false, no timer left.

    T4, a Clear pressed with no connection, nothing else waiting: after the connection is back the next try sends it with no event, `offline` is false, no timer left.

    T5, refused. The transport answers the POST with `refused` for every change: once with reason `recipe` (the change stays in `waitingCount`), once with `toolarge` (it does not). No request in the next 200 s and no timer left. This passes already; it is a guard.

    Changed pins:
    - R4 becomes: with nothing waiting, an Offline end is tried again at 5 s, and with the connection back the bar reads Up to date.
    - "a Save during a run that keeps ending ... is followed by one run": `later` becomes 1 for failed, updating and busy; signedOut stays 0. Its comment says why.
    - "a tab whose last run ended offline does not run on another tab's ran message either": the title loses "only a busy end is followed".
    R1, R2, R3, R5, R6 and the save sweeps stay as they are and pass.

    sync.test.js: the test of `subscribeRan` (about line 1474) goes with the function.
  </behavior>
  <action>
    Write the tests, run them, see T1 to T4 and the changed pins fail for the stated reason, and commit them as `test(261226-tip-01)`.

    In DeviceState.jsx:
    1. `makeRunner` also takes the repository. `retryLater` becomes `tryLater()`, with no argument. It arms the next wait only when the runner is active, no timer waits and the page is visible.
    2. After a run: `newWork` schedules the debounce, as now. A `busy`, `offline`, `failed` or `updating` end calls `tryLater()`. Every other end sets the step back to 0.
    3. When the timer fires and the engine's state is `offline` or `failed`, it starts a run. Otherwise it reads `waitingCount()` and `pendingClears()` from the repository and stops, step 0, when both are empty. A read that fails counts as unsent. Read the store and not the engine's count: a Clear is not in that count. Start only if no other timer was set meanwhile and the page is still visible.
    4. In the store-change listener an event with `otherTab` true calls `tryLater()`; this window's own changes are handled as now.
    5. Remove `lastEnd`, `endedBusy` and the `subscribeRan` effect. In sync.js remove `subscribeRan`, `ranListeners` and their calls and comments. The `ran` message itself, its lists and `takeRan` stay: an older window and the held list need them.
    6. Correct the comments that state the old rule: the header of DeviceState.jsx (lines 13 to 22), the one over RETRY_WAITS_MS, over makeRunner and over the events effect, and the first lines of sync.js. State the rule, the limit and the reason; no history.
    The waits, the debounce, `hidden()` and `release()` stay. Commit as `fix(261226-tip-01)`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/DeviceState.events.test.jsx src/ui/DeviceState.test.jsx src/ui/DeviceState.closedWindow.test.jsx src/central/sync.test.js src/ui/Shell.sync.test.jsx src/ui/ThisDevicePage.test.jsx</automated>
  </verify>
  <done>The red run was seen and is quoted in the SUMMARY. All six files pass. `grep -rn "subscribeRan\|endedBusy" app/src` finds nothing.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Send now answers for what was sent</name>
  <files>app/src/central/sync.js, app/src/central/sync.test.js</files>
  <read_first>app/src/central/sync.js, settle, the `lastResult` block; app/src/central/sync.test.js, "the tries and the ends"</read_first>
  <behavior>
    - One change waits; the POST is answered and every later request fails as a lost connection. The run ends `offline`, `waiting` is 0, `lastResult` is `{ kind: 'sent', count: 1 }`.
    - The same with the later requests answered 500: ends `failed`, the same `lastResult`.
    - Eleven changes, the first send answered and the second lost: `lastResult` counts the first send, and `waiting` is what is left.
    - Nothing sent and no connection: `{ kind: 'offline' }`, as today.
    - Refused only: no "sent" answer, as today.
  </behavior>
  <action>
    Tests first, red, commit `test(261226-tip-02)`. In settle, ask first whether `chainSent` is above 0, whatever the end; then the ok end with nothing sent, then the Offline end, as now. Change nothing else in settle. ThisDevicePage already words `sent`. Commit as `fix(261226-tip-02)`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/central/sync.test.js src/ui/ThisDevicePage.test.jsx</automated>
  </verify>
  <done>The five cases pass and the first three were red.</done>
</task>

<task type="auto">
  <name>Task 3: Two real windows, records, full suite</name>
  <files>.planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs, app/scripts/release-checks.mjs, .planning/state-machines/INVENTORY.md</files>
  <action>
    Extend the walk's `--two-tabs` mode (twoTabsEngine) at its end, before the contexts close, with four checks an engine. Use its `log`, whose notes carry the tab, and wait for "Up to date" in both tabs before each.
    1. Tab 2 renames a recipe and is closed at once. With no nudge, tab 1 reads "Up to date" within 15 s, the store took the change from tab 1 (one POST, tagged A-1), and none came from tab 2.
    2. A new tab stands open while tab 1 renames: in 8 s the new tab makes no request.
    3. `holdApi`, nudge the new tab, rename in tab 1, wait 2.5 s, close the new tab, release: tab 1 sends by itself within 15 s.
    4. Another new tab; `failedApi` on, rename in tab 1, wait 25 s, off: both tabs read "Up to date" within 65 s with no nudge, and no request of one tab overlapped one of the other from the Save on (the mode already computes overlaps). `failedApi` fails only the GET, which is enough: a run starts with one.
    Add a line on this to the mode's note in the file's header. The count in release-checks.mjs goes from 20 to 24.

    In INVENTORY.md, Part J, append one dated note, "(updated 2026-12-26, quick 261226-tip)", to entry 8 (run triggers: the one timer's four causes, what it reads when it fires, the busy-end rule gone), and a short one to entries 1 (`lastResult`) and 10 (the message starts nothing any more).

    Build to the scratch folder with `SPRINKLES_CENTRAL=on`, run `--two-tabs`, `--offline` and `--couldnt-check` in both engines on it, side by side but started 5 s apart (wrangler refuses starts at the same moment), then the full suite. Save the outputs for the reviewer. Run nothing else from the release list. Commit as `test(261226-tip-03)`.
  </action>
  <verify>
    <automated>for m in two-tabs offline couldnt-check; do for e in webkit chrome; do PROBE_DIST=$CENTRAL_BUILD WRANGLER=$PWD/app/node_modules/.bin/wrangler node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --$m --engine=$e || exit 1; done; done</automated>
    <automated>npm --prefix app test</automated>
  </verify>
  <done>In each engine "WALK PASS 24 checks" for two-tabs, 6 for offline and 23 for couldnt-check; the full suite passes; the build has no error.</done>
</task>

</tasks>

<threat_model>
ASVS level 1; blocks on high.

## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| device to central store | a timer now sends with nobody pressing, after more endings than before |
| window to window, one browser | one window sends what another saved |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-tip-01 | Denial of service | tryLater, DeviceState.jsx | high | mitigate | One timer a window, waits up to 60 s, none while hidden, none after an ok, signed-out or too-old end. Tests T1, T3, T5 and R5 count the requests |
| T-tip-02 | Tampering | two windows sending one change | high | mitigate | Every run still takes the sync lock; a busy try makes no request; the store's operation key answers a repeat with the first result. Walk checks 1 and 4 |
| T-tip-03 | Repudiation | "Sent 1 change." | medium | mitigate | Counted only from the store's own answers (`progress.sentCount`), never from what was posted |
</threat_model>

<verification>
- Tasks 1 and 2's targeted runs, then task 3's build, walks and full suite.
- `git diff --name-only` over the task's commits lists only the files above and this folder.
</verification>

<success_criteria>
With a window in sight and a store that answers, no Save or Clear stays unsent for longer than the next wait, and no wait is longer than a minute. Main is fit to deploy without plan 261226-tiq.
</success_criteria>

<output>
Create `.planning/quick/261226-tip-every-save-is-sent-and-the-bar-says-what/261226-tip-SUMMARY.md` when done, with the red runs, the walk's last lines, what was left alone, and that nothing is device-verified. Plan 261226-tio names 20 checks for two-tabs; after this it is 24.
</output>
