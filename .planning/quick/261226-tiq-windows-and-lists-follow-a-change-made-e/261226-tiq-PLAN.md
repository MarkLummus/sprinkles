---
phase: quick-261226-tiq
plan: 01
quick_id: 261226-tiq
type: execute
wave: 2
depends_on: [quick-261226-tip]
files_modified:
  - app/src/ui/DeviceState.jsx
  - app/src/ui/DeviceState.events.test.jsx
  - app/src/ui/DeviceState.closedWindow.test.jsx
  - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
  - app/scripts/release-checks.mjs
  - .planning/state-machines/INVENTORY.md
autonomous: true
requirements: [bug-sync-lists-keep-old-name-other-window, bug-sync-both-windows-pen-keeps-change-held, decide-sync-check-on-window-focus]
estimate:
  tokens: 40000
  raw_tokens: 40000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "A click into a Sprinkles window checks for changes, and a change another device saved shows with no press."
    - "A return to the page always checks. When it fires focus too, before the page is visible or after it, it costs one check, not two. So does a page that has just loaded."
    - "A check started by a click moves neither the scroll place nor the focus."
    - "With Rename open in two windows and a change held behind it, Cancel in one and closing the other lets the change in at once: 'Up to date'."
  artifacts:
    - path: app/src/ui/DeviceState.jsx
      provides: "the focus listener with its one-check rule, and the closed-window wait started again when a pen here closes"
      contains: "addEventListener('focus'"
  key_links:
    - from: app/src/ui/DeviceState.jsx
      to: app/src/central/sync.js
      via: "runner.start('focus'), only while the page is visible and no run of this window started in the last second"
    - from: app/src/ui/DeviceState.jsx
      to: app/src/ui/openPens.js
      via: "whenAnotherTabCloses, asked again after a pen of this window has closed"
---

<objective>
A Sprinkles window follows a change made elsewhere when Mark clicks into it, and a held change comes in when the last window holding it goes.

Purpose: Mark's yes on decide-sync-check-on-window-focus, and what is left of bug-sync-both-windows-pen-keeps-change-held.
Output: one listener with its rule, one dependency on an existing effect, tests, and browser checks.

Risk: **high** (sync, by the table in CLAUDE.md). One independent review of this plan on Opus and one recheck; Bishop after the build, on what has not been tried. Built after 261226-tip, which changes the same function (`makeRunner`).
</objective>

<context>
@CLAUDE.md
@app/src/ui/DeviceState.jsx
@app/src/ui/openPens.js
@.planning/phases/17.1-one-editing-window-per-browser/17.1-RESULTS.md

**What closes what**

| Row | Ended by | Test |
|---|---|---|
| bug-sync-lists-keep-old-name-other-window | already gone, by 17.1 plan 02 | the run below; nothing is planned |
| bug-sync-both-windows-pen-keeps-change-held | task 1 | closedWindow tests, walk checks 25 and 26 |
| decide-sync-check-on-window-focus (answered yes) | task 2 | F1 to F7, walk checks 27 to 29 |

**The lists row is gone.** Its steps were run on the live code (0a2dce5d, central build) in Playwright WebKit and Chrome, on the Notebook and on Home: connection lost, Rename saved in window 2, connection back, window 1 sends. The new name stood in window 1's list while the connection was still away, and after the send, 6 of 6 rounds in each engine. The same after window 2 was closed right after its Save, 6 of 6 in each. `useOtherWindow` in Shell.jsx does it. The orchestrator closes the row with this.

**Decided here**
- **Two events, one check.** The note of 2026-12-23 says a run in progress absorbs a second ask. It does not: `run()` in sync.js notes the second ask and runs once more. So the provider decides. `focus` starts a run only when the page is visible and no run of this window started in the last second. `visibilitychange` and `pageshow` always start one, as today.
- **Never a missed check, at the price of a rare second one.** A return is never skipped because of a `focus` just before it: that run may have ended busy and hiding the page clears its timer, and `performance.now()` may stand still while a device sleeps. The cost: a browser that fires `focus` with the page visible already, and `visibilitychange` after it, makes two checks.
- **Which event comes first** in real Safari or Chrome was not seen (Playwright's pages always count as focused), so both orders are covered: `focus` while the page is still hidden does nothing, and the visibility event checks.
- **Before the open run has started** `focus` does nothing. Without this a page loaded under the pointer checked twice (seen in both engines on the first try).
- **A closing file chooser or print dialog also fires `focus`.** It costs one small request. `useOtherWindow` has no focus listener for that reason and gets none now.
- **The held change.** The wait for another window to close is decided only when the held list changes. Cancel leaves the list as it was, so the wait never starts. It is now decided again whenever a pen of this window closes, with the windows open at that moment.

**Tried** on a copy of 0a2dce5d with 261226-tip's change, WebKit and Chrome: Rename with words in window 1, Rename and Use it here in window 2, the other device renames the recipe, Cancel in one and close the other: "Up to date" within 0.1 s, both ways round, 4 of 4 each (before: never). Focus alone, visible then focus at once and 200 ms later: one GET each, the other device's name shown, scroll place 500 and focus on Search unchanged. The walk's two-tabs and couldnt-check modes passed. After the review the rule above was tried in Vitest: F2 passes, and F6 and F7 fail on the first version and pass on this one. That version has not been run in a browser. The diff of both plans is `/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tiq/both-fixed.diff`. It may be used after the red run.

**Left alone, to be named in the SUMMARY:** with three windows, one opened after the wait began is not waited for. On the print sheet a change that arrives redraws the sheet, as it already does on a return to the page.

**Out of scope:** app/worker, the store, sync.js, Shell.jsx, words, CSS, a check that runs by itself while the window is only looked at.

**Environment.** Commit by explicit path. No push, deploy or full release check. Scratch builds and TMPDIR go to a folder in your own scratchpad, never `app/dist`; never use ports 4173 or 4174. Commit messages are plain English and end with the Co-Authored-By line of the model that makes them and `Claude-Session: https://claude.ai/code/session_01VWwTRNByUfz49SgwBPmRQQ`.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: The held change comes in when the last window holding it goes</name>
  <files>app/src/ui/DeviceState.jsx, app/src/ui/DeviceState.closedWindow.test.jsx</files>
  <read_first>
    app/src/ui/DeviceState.jsx, the two effects on open pens and on `sync.held`;
    app/src/ui/DeviceState.closedWindow.test.jsx, whole (windowTwo stands for the other window's locks)
  </read_first>
  <behavior>
    Two new tests beside the present ones, with `registerOpenPen` from openPens.js as this window's own pen on the same record.
    - Both windows hold the record; the change is held. This window's pen closes: the change is still held and nothing lands. Window 2's locks go: the change lands, `held` is empty, and no request was made.
    - The other way: window 2's locks go first: still held. This window's pen closes: the change lands.
    The first is red today; the second is a guard.
    The present unmount test stays: no tab request is left pending.
  </behavior>
  <action>
    Tests first, red, commit `test(261226-tiq-01)`. In DeviceState.jsx keep a count of the pens closed in this window (state, raised in the `subscribeOpenPens` listener where a closed pen already calls `engine.applyHeld()`), and add it to the dependencies of the closed-window effect. The effect's own test for a foreign pen stays: it then runs with this window's pens as they are after the close. Correct that effect's comment and the one over the pens effect. Nothing else changes. Commit as `fix(261226-tiq-01)`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/DeviceState.closedWindow.test.jsx src/ui/DeviceState.events.test.jsx src/ui/openPens.test.js</automated>
  </verify>
  <done>The first new test was red and passes; the other files pass unchanged.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: A click into the window checks, once</name>
  <files>app/src/ui/DeviceState.jsx, app/src/ui/DeviceState.events.test.jsx</files>
  <read_first>
    app/src/ui/DeviceState.jsx, makeRunner and the events effect, as 261226-tip left them;
    app/src/ui/DeviceState.events.test.jsx, "the browser events that start a run" and "the provider gives its listeners and its timer back"
  </read_first>
  <behavior>
    Requests are counted as the neighbours count them. The rule reads `performance.now()`; the tests move it with a spy, since the file's fake clock holds only the timers.
    - F1: `focus` on the window, more than a second after the last run: one run, one GET.
    - F2: `focus` while the page is hidden, then `visible`; `visible` then `focus`, at once and 200 ms later; a persisted `pageshow` then `focus`. Each also while the first GET is held: one GET in all, and none after it is let go.
    - F3: `focus` twice within a second: one run. Again after a second: a second run.
    - F4: `focus` before the open run has started, and just after it: only the open run's requests.
    - F5: with the store failing, `focus` runs at once and the next try comes 5 s after that run ends; one timer.
    - F6: the lock is held elsewhere (the lease), and another window has saved and closed. `focus` runs and ends busy; the page is hidden 0.3 s later and visible again 0.6 s after the focus, the lock now free: the return sends the Save.
    - F7: `performance.now()` stands still. `focus` checks; hidden, then visible: a second check.
    - Unmounted: `focus` starts nothing.
    "two events during one run make one coalesced run after it" and every other present test stay as they are.
  </behavior>
  <action>
    Tests first, red, commit `test(261226-tiq-02)`. In makeRunner note the time of each start (`performance.now()`, which a changed clock can't move), and offer one question to the events effect: has a run started, and was the last start at least 1,000 ms ago. In the events effect `focus` on `window` starts a run only when the page is visible and the answer is yes. `visibilitychange`, `pageshow`, `online` and the rest do not change.
    Remove the listener with the others. In the file's header add the window's focus to the list of events, with Mark's yes of 2026-12-24, and state the one-check rule in one sentence. Commit as `feat(261226-tiq-02)`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/DeviceState.events.test.jsx src/ui/DeviceState.test.jsx src/ui/DeviceState.closedWindow.test.jsx src/ui/Shell.sync.test.jsx src/ui/useSyncNotice.test.jsx</automated>
  </verify>
  <done>F1, F3 and F5 were red and pass. F2, F4, F6 and F7 guard the rule: today's code has no focus listener, so some of them pass before it. All five files pass.</done>
</task>

<task type="auto">
  <name>Task 3: Two real windows, records, full suite</name>
  <files>.planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs, app/scripts/release-checks.mjs, .planning/state-machines/INVENTORY.md</files>
  <action>
    Extend the walk's `--two-tabs` mode after the checks 261226-tip added, with five checks an engine. Use fresh pages of device A on standard-base-v2, which is long enough to scroll, and device B for the other device's Save.
    25. Set-up: window 1 has Rename open with a word typed in Recipe description; window 2 presses Rename and Use it here; B renames the recipe; nudge window 2: both bars read "1 change not shown".
    26. Cancel in window 1, then close window 2: window 1 reads "Up to date" within 8 s and shows B's name, with no nudge.
    27. B renames again. Window 1 is scrolled and has focus on Search in the bar. Dispatch one `focus` event on `window`: B's name shows, with one GET to /api/changes from window 1.
    28. After it the scroll place is within 2 px and Search still has the focus. The recipe page scrolls an inner element; `arrange` and `snap` in the 261223-mow probe show how to set and read it.
    29. One GET each: `focus` dispatched while the page reads hidden (override `document.visibilityState` in the page), then visible with `visibilitychange`; and `visibilitychange` then `focus` on a visible page.
    Leave more than a second between a check and the next event. Add a line to the mode's note in the header. The count in release-checks.mjs goes from 24 to 29.

    In INVENTORY.md, Part J, append one dated note, "(updated 2026-12-26, quick 261226-tiq)", to entry 8 (the focus event, only on a visible page and a second after the last start) and to entry 15 (the wait is decided again when a pen here closes; the window opened later is still not waited for).

    Build to the scratch folder with `SPRINKLES_CENTRAL=on`, run `--two-tabs` and `--pens` in both engines on it, started 5 s apart (wrangler refuses starts at the same moment), and the 261223-mow probe in both engines, since clicks now read the recipe page again more often. Then the full suite. Save the outputs for the reviewer. Run nothing else from the release list. Commit as `test(261226-tiq-03)`.
  </action>
  <verify>
    <automated>for m in two-tabs pens; do for e in webkit chrome; do PROBE_DIST=$CENTRAL_BUILD WRANGLER=$PWD/app/node_modules/.bin/wrangler node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --$m --engine=$e || exit 1; done; done</automated>
    <automated>for e in webkit chrome; do PROBE_DIST=$CENTRAL_BUILD WRANGLER=$PWD/app/node_modules/.bin/wrangler node .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs --engine=$e || exit 1; done</automated>
    <automated>npm --prefix app test</automated>
  </verify>
  <done>In each engine "WALK PASS 29 checks" for two-tabs, the count release-checks.mjs names for pens at that commit, and "PROBE PASS 38 checks"; the full suite passes; the build has no error.</done>
</task>

</tasks>

<threat_model>
ASVS level 1; blocks on high.

## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| device to central store | each click into the window can now make a request |
| window to window, one browser | a change held for another window's form is let in when that window goes |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-tiq-01 | Tampering | a held change landing under an open form | high | mitigate | The close only asks `engine.applyHeld()`, which reads every window's pen locks at each record and lets in only what nobody holds. Task 1's two tests; the walk's pens mode |
| T-tiq-02 | Denial of service | the focus event | medium | mitigate | `focus` starts at most one run a second in a window, each still under the sync lock. F2 and F3 count the requests |
| T-tiq-03 | Tampering | a check landing while the maker clicks into a form | medium | mitigate | A pulled change is held behind an open form or kept draft, as after every other check. The walk's pens mode and the 261223-mow probe |
</threat_model>

<verification>
- Tasks 1 and 2's targeted runs, then task 3's build, walks, probe and full suite.
- `git diff --name-only` over the task's commits lists only the files above and this folder; app/src/central is not in it.
</verification>

<success_criteria>
Clicking into a window shows what another device saved, for one request, with nothing moved; and no change stays "not shown" once no window holds it.
</success_criteria>

<output>
Create `.planning/quick/261226-tiq-windows-and-lists-follow-a-change-made-e/261226-tiq-SUMMARY.md` when done. Say that the focus events were dispatched by script and nothing is device-verified, and offer this check for the orchestrator to walk and hand to Mark after the deploy: "Put Safari and Chrome side by side on the Mac, both on the same recipe. Rename it in one and wait for Up to date. Click once on an empty part of the other. Expect: the new name within a few seconds, with the page where it was."
</output>
