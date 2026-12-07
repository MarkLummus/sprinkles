---
phase: quick-261207-dos
plan: 01
quick_id: 261207-dos
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/offline/newBuild.js
  - app/src/offline/newBuild.test.js
  - .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs
  - .planning/phases/15-sprinkles-opens-with-no-connection/15-REVIEW-DISPOSITION.md
autonomous: true
requirements:
  - bug-update-dead-in-first-visit-tab

estimate:
  tokens: 85000
  raw_tokens: 85000
  tasks: 2
  confidence: low

must_haves:
  truths:
    - "In a tab the worker did not control when it registered (a first visit, or a Shift-reload), pressing Update writes every kept draft, asks the waiting worker to take over, waits until that worker is activated (within the same timeoutMs, 10 s by default), writes again, and reloads into the new build. It no longer waits for onNeedReload, which vite-plugin-pwa never calls in such a tab (WR-01). Proven by unit tests that fail on the old code, and by the --update walk in Playwright WebKit and desktop Chrome, whose new line fails on the batch base build."
    - "Every guarantee of D-05 to D-08 holds in that tab too. There is no reload unless both writes answer true (D-05, T-15-19). Calls run one at a time: two presses post SKIP_WAITING once and start one time limit. No timer runs outside a press, and there is no interval (D-07). A worker that activates with no press reloads nothing (D-08, T-15-20). A worker that never activates, or goes redundant, gives 'timeout' and reloads nothing, and leaves no timer and no listener behind."
    - "A tab the worker controls behaves exactly as before. It still waits for onNeedReload, and a new worker that merely activates does not reload it. The existing newBuild.test.js tests pass, and only the watching() helper changes, so that it says the tab is controlled. Shell.update.test.jsx passes without an edit."
    - "When the press in the uncontrolled tab makes the new worker take over another, controlled tab, that tab keeps its page and its offer (D-08). The walk line is 'controlled tab kept its page while the uncontrolled tab updated'."
    - "No new words on screen. Shell.jsx, useNewBuild.js, sw.js and main.jsx are unchanged. The full suite passes, and the --update walk ends 'WALK PASS 26 checks' (it was 20)."
  artifacts:
    - path: app/src/offline/newBuild.js
      provides: "controlledAtStart, recorded in startNewBuildWatch from an injectable nav; untilActivated(worker, timeoutMs); takeOnce choosing the wait by controlledAtStart"
      contains: "controlledAtStart"
    - path: app/src/offline/newBuild.test.js
      provides: "watching() with controlled defaulting to true; describe 'takeNewBuild in a tab the worker does not control (WR-01)' with U1 to U10 and C1"
      contains: "does not control"
    - path: .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs
      provides: "--update: a first-visit tab beside a controlled tab; three new PASS lines per engine"
      contains: "uncontrolled tab update reloads into build B"
    - path: .planning/phases/15-sprinkles-opens-with-no-connection/15-REVIEW-DISPOSITION.md
      provides: "WR-01 recorded as fixed by quick 261207-dos"
      contains: "261207-dos"
  key_links:
    - from: app/src/main.jsx
      to: app/src/offline/newBuild.js
      via: "startNewBuildWatch(registerSW). nav defaults to globalThis.navigator, so main.jsx does not change."
      pattern: "startNewBuildWatch\\(registerSW\\)"
    - from: app/src/offline/newBuild.js
      to: app/sw/sw.js
      via: "updateWorker(true) has vite-plugin-pwa post SKIP_WAITING to registration.waiting. sw.js's message handler calls self.skipWaiting(), and the worker moves to 'activated', which untilActivated hears through 'statechange'."
      pattern: "SKIP_WAITING"
    - from: app/src/ui/useNewBuild.js
      to: app/src/offline/newBuild.js
      via: "takeNewBuild({ flush: flushAllKeptDrafts }). The result set ('nothing', 'flush-failed', 'timeout', 'reloaded') is unchanged, so the hook does not change."
      pattern: "takeNewBuild"
---

<objective>
Fix Mark's List bug `bug-update-dead-in-first-visit-tab`, which is code review finding WR-01 in .planning/phases/15-sprinkles-opens-with-no-connection/15-REVIEW.md. Today, Update does nothing in a tab the service worker does not control. That is a first-visit tab, because sw.js claims no page, or a tab opened with Shift-reload. The press writes the drafts and posts SKIP_WAITING. Then it waits 10 s for onNeedReload, which never comes, and returns 'timeout'. The new worker does activate, but the tab keeps the old build and shows the offer again.

The cause, read from the installed packages by the planner. The executor does not need to read them again.
- workbox-window 7.4.1 (app/node_modules/workbox-window/build/workbox-window.dev.mjs:528) sets `_isUpdate = Boolean(navigator.serviceWorker.controller)` once, when it registers.
- vite-plugin-pwa 2.0.0 (app/node_modules/vite-plugin-pwa/dist/client/build/register.js) calls onNeedReload only from a `controlling` event whose isUpdate is true.
- In a tab with no controller, no controller ever changes, because sw.js has no clients.claim(). So `controlling` never fires, and isUpdate would be false if it did.
- The offer still shows. A later build's install counts as external in that tab, and the `installed` event with isExternal, or the `waiting` event, calls onNeedRefresh.

The fix follows WR-01 and the batch item:
- startNewBuildWatch records whether the page was controlled when it registered. This is the same fact workbox-window uses to decide whether onNeedReload can ever fire.
- When the page was not controlled, takeOnce does not wait for control. It posts SKIP_WAITING and waits for the registration's new worker to be activated, bounded by the same timeoutMs. Then it runs the second write and reloads only on a true answer.
- A reload after activation is served by the new worker, so the tab comes back on the new build.

Every guarantee of D-05 to D-08 is kept: no reload without a true write, one call at a time, no timer outside a press, and no reload by itself.

The planner tested this design before writing the plan, on a scratch copy of app/. It was not committed, and the scratch copy is deleted.
- jsdom: newBuild.test.js passed, and so did Shell.update.test.jsx with no edit, 45 tests in all. With the old newBuild.js, the two main new tests failed.
- Playwright: a first-visit tab beside a controlled tab, both on build A, with build B offered, on a scratch build served by wrangler on an ephemeral port.
  - With the fix, the press reloaded the uncontrolled tab into B, controlled by the new worker, in 156 ms in WebKit and 1158 ms in Chrome. The controlled tab kept its page and its offer.
  - On the old code, the tab never reloaded within 20 s in either engine.
- The walk pass in Task 2 repeats that scenario.

Out of scope:
- IN-01 (a press that fails says nothing). It would put words on screen, and the batch rules that out.
- IN-02.
- IN-03 (the lock after 'reloaded').
- app/src/ui/Shell.jsx and app/src/ui/Shell.update.test.jsx. Sibling item 261207-dov edits them, so this item leaves them alone and the two items can run in parallel.
- app/src/ui/useNewBuild.js, app/sw/sw.js and app/src/main.jsx need no change.

Output: the fix in newBuild.js, tests that fail on the old code, an uncontrolled-tab pass in the --update walk, and WR-01 recorded as fixed.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/phases/15-sprinkles-opens-with-no-connection/15-REVIEW.md
@app/src/offline/newBuild.js
@app/src/offline/newBuild.test.js
@app/src/ui/useNewBuild.js
@app/sw/sw.js

<interfaces>
These were read from the tree at 6aa1b42e, the batch base. The executor does not need to explore further.

- app/src/offline/newBuild.js (176 lines)
  - It has no imports.
  - Module state: snapshot, registration (set in onRegisteredSW at :163), updateWorker, detachChecks, taking, listeners.
  - untilControlledByNew(timeoutMs) is at :47-65. It resolves true at once when snapshot.controlledByNew is set. Otherwise it sets one setTimeout and subscribes, and it clears both on every outcome.
  - takeOnce is at :67-103:
    - It returns 'nothing' when the snapshot shows neither waiting nor controlledByNew.
    - The first flush counts only an answer of true; anything else returns 'flush-failed'.
    - If controlledByNew is already set, it reloads.
    - Then :89 `const taken = untilControlledByNew(timeoutMs);`, :91 `Promise.resolve(updateWorker?.(true)).catch(() => {});` and :92 `if (!(await taken)) return 'timeout';`.
    - Then the second flush, and reload() in that flush's continuation.
  - takeNewBuild is at :112-124. Its doc comment is at :106-111, and the lock is `taking`.
  - startNewBuildWatch(registerSW, { doc = globalThis.document, win = globalThis.window } = {}) is at :133. stop() is at :169-175 and resets every piece of module state.
  - The header comment is at :1-18. The paragraph at :9-11 says nothing reloads by itself.
- app/src/offline/newBuild.test.js (398 lines)
  - It runs in Vitest's node environment.
  - Node 24 has a global `navigator` with no serviceWorker. A watch started without an injected nav would therefore read the tab as uncontrolled, and four existing tests would then fail (the planner ran this).
  - The helpers are fakeRegisterSW (:6-14), deferred (:110-117), microtasks (:120-125), fakeDocWin (:127-131) and watching({ waiting = true } = {}) (:134-140).
  - The describe blocks are 'startNewBuildWatch' (:23), 'takeNewBuild (D-05, RESEARCH Pattern 3, T-15-19)' (:142) and 'the event checks (D-07, T-15-22)' (:329).
  - The event-check tests call onRegisteredSW('/sw.js', { update }) with a registration that has only update.
- app/src/ui/Shell.update.test.jsx. Do not edit it; sibling 261207-dov owns it.
  - It runs in jsdom, where navigator.serviceWorker is undefined.
  - It calls startNewBuildWatch(fake.registerSW, { doc, win }) and never calls onRegisteredSW.
  - After this fix its presses take the uncontrolled path with no registration. That wait sends the update request once and holds until timeoutMs, as untilControlledByNew did. So 'Updating' with aria-busy, the single update call and busy held while the takeover is out all still hold. The planner ran it: it passes.
- vite-plugin-pwa 2.0.0 register.js:
  - updateServiceWorker awaits the registration, then calls wb.messageSkipWaiting().
  - workbox-window posts SKIP_WAITING only to registration.waiting, and does nothing when no worker waits.
  - onRegisteredSW receives the same ServiceWorkerRegistration object that workbox-window uses.
- A ServiceWorker is an EventTarget. Its `state` runs installed, activating, activated, or ends in redundant, and each change fires 'statechange'. When no controlled client holds a waiting worker back, it activates without SKIP_WAITING. An uncontrolled tab does not hold it back.
- .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs (945 lines)
  - updateEngine is at :338-435.
  - Three contexts are opened on build A before the swap. :354 is `const three = await openControlled(browser, base);`, and :355 `await server.stop();` swaps the server to build B.
  - Section three ends at :428 with `await three.context.close();`, and :429 is the catch that prints 'update walk threw'.
  - The helpers are within, check, fail, pass, nudge, waitForUpdate(page, timeout), hasUpdate, onBuildB, BUILD_B_MARK and reloadedIntoB(page, timeout = 20000). reloadedIntoB is module-private and throws on timeout.
  - The header comment for --update is at :20-29.
  - Today the --update walk ends 'WALK PASS 20 checks', ten per engine (15-07-SUMMARY.md:154).
- 15-check.sh's update step needs only '^WALK PASS ' and no FAIL line, so it needs no change.
</interfaces>
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1 (tracer): Update reloads a tab the worker does not control. RED tests first, then the recorded fact and the activation wait in newBuild.js</name>
  <files>app/src/offline/newBuild.test.js, app/src/offline/newBuild.js</files>
  <read_first>
    - app/src/offline/newBuild.js (whole file, 176 lines)
    - app/src/offline/newBuild.test.js:1-21, :108-142, :175-237, :285-327 (helpers, the timeout test, the main sequence test, the takeover-without-press test)
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-REVIEW.md:64-84 (WR-01)
  </read_first>
  <behavior>
    The new describe is 'takeNewBuild in a tab the worker does not control (WR-01)'. Its helpers:
    - worker(state) is an EventTarget with a writable `state`.
    - moveTo(w, state) sets the state and dispatches a new Event('statechange').
    - uncontrolled({ waiting, active }) calls watching({ controlled: false }), then calls onRegisteredSW('/sw.js', reg), where reg = { update: vi.fn(), waiting, active }. The defaults are worker('installed') and worker('activated').
    - activate(t) sets reg.waiting to null, makes reg.active the worker that was waiting, then moves it to 'activating' and then 'activated'.
    Write every RED test so that the old code fails it at an expect after microtasks() or a fake-timer advance, never at Vitest's 5 s test timeout.

    - U1 (RED): the full sequence, with fake timers and two deferred flushes.
      - Before the first flush resolves, update has not been called.
      - After it resolves true, update has been called once, with true or with no argument, and reload has not been called.
      - moveTo 'activating': flush is still called once.
      - Set reg.waiting to null and reg.active to the worker, then moveTo 'activated'. Flush is now called twice, and reload has not been called.
      - Resolve the second flush true. After microtasks only, with no timer advanced, reload has been called once, the result is 'reloaded', and vi.getTimerCount() is 0.
      - onNeedReload is never called in this test. The old code leaves flush at one call.
    - U2 (RED): an activation inside the update call is not missed.
      - update's implementation calls activate(t) synchronously.
      - After microtasks(), reload has been called once. Assert that before awaiting the result. Then the result is 'reloaded'.
    - U3 (RED): the build was already activated before the press, by another tab's press or because every controlled tab closed. Set up with waiting null and active a worker in 'activated'.
      - After microtasks(), flush has been called twice and reload once, and the result is 'reloaded'.
    - U4: the worker never activates. Fake timers, timeoutMs 1000.
      - At 999 ms, update has been called once and the timer count is 1.
      - At 1000 ms the result is 'timeout'. Flush was called once, reload never, and the timer count is 0.
      - A later activate(t) changes nothing: flush is still called once, and reload never.
    - U5 (RED): the waiting worker goes redundant. Fake timers, timeoutMs 1000.
      - After first flush true, call moveTo(next, 'redundant') and run microtasks() with no timer advanced. The result is 'timeout'. Read it through a flag set in .then, asserted before advancing.
      - No second flush, no reload, and the timer count is 0.
    - U6: no registration, because onRegisteredSW was never called. This is the environment of Shell.update.test.jsx.
      - Use watching({ controlled: false }) and fake timers.
      - update has been called once. The press holds until timeoutMs (timer count 1 at 999 ms), then the result is 'timeout' and reload has never been called.
    - U7 (RED): after activation the second flush answers false, or rejects. Loop over both, as the existing test at :222-236 does.
      - The result is 'flush-failed', and reload is never called.
      - Assert flush was called twice after microtasks(), before awaiting the result.
    - U8: the first flush answers false. update is never called, reload never called, and the result is 'flush-failed'.
    - U9: two calls before the first settles. Fake timers, timeoutMs 1000.
      - One update call and one timer.
      - Both results are 'timeout' after 1000 ms, and the timer count is then 0.
    - U10 (D-08, T-15-20): activation with no press. Stub location.reload the way :304-316 does.
      - activate(t) and microtasks(). Nothing is reloaded.
      - newBuildSnapshot() equals { waiting: true, controlledByNew: false }.
    - C1 (a guard, kept in 'takeNewBuild (D-05, ...)'): a tab the worker controls still waits for onNeedReload.
      - Use watching(), then onRegisteredSW with reg = { update: vi.fn(), waiting: worker('installed'), active: worker('activated') }, and press.
      - After the first flush, activate the worker. Flush is still called once and reload never.
      - Then call onNeedReload. The result is 'reloaded'.
    Expected at the RED commit: U1, U2, U3, U5 and U7 fail. U4, U6, U8, U9, U10, C1 and every existing test pass. The planner measured U1 and U2 failing on the old code; the rest of this list is reasoned. Record the actual list in the SUMMARY.
  </behavior>
  <action>
    Step 0, baseline. Run the verify command at the base and confirm the two files pass, 40 tests.

    Step 1, RED, in app/src/offline/newBuild.test.js only.
    - Give watching() a second option, controlled, defaulting to true.
      - Build nav as { serviceWorker: { controller } }. controller is a plain object when controlled is true, and null when it is false.
      - Pass { doc, win, nav } to startNewBuildWatch.
      - Add a one-line comment: the existing takeNewBuild tests describe a tab the worker controls. Node's own navigator has no serviceWorker, so the tab must say so.
      - The old code ignores nav, so every existing test still passes.
    - Add the describe 'takeNewBuild in a tab the worker does not control (WR-01)' after the takeNewBuild describe. Give it the helpers and U1 to U10 from behavior, using the existing deferred, microtasks and watching helpers.
    - Add C1 at the end of the takeNewBuild describe.
    - Do not change any existing test body.
    - Start the file's header with one more line: "261207-dos: the Update sequence in a tab the worker does not control (WR-01)".
    - Run the file. If U1 passes on the old code, stop and report: the test does not reproduce WR-01.
    - Commit the test file alone: "test(quick-261207-dos): Update must reload a tab the worker does not control (RED)".

    Step 2, GREEN, in app/src/offline/newBuild.js only.
    - Add the module state controlledAtStart, starting false.
    - Add a third injectable to startNewBuildWatch, nav = globalThis.navigator, beside doc and win.
      - Make its first statement record controlledAtStart as Boolean(nav?.serviceWorker?.controller).
      - Above it, a two-line comment: this is the fact workbox-window reads as isUpdate when it registers (workbox-window 7.4.1, build/workbox-window.dev.mjs:528). It decides whether onNeedReload can ever be called. sw.js claims no page, so it cannot change while the page is open.
      - main.jsx keeps calling startNewBuildWatch(registerSW) as it does now.
    - In stop(), set controlledAtStart back to false.
    - Add untilActivated(worker, timeoutMs) next to untilControlledByNew, in the same style:
      - It resolves true at once when worker?.state is 'activated'.
      - Otherwise it starts one setTimeout of timeoutMs that resolves false.
      - When there is a worker, it adds a 'statechange' listener. It resolves true when the state becomes 'activated' and false when it becomes 'redundant', and ignores 'activating'.
      - Every outcome clears the timer and removes the listener.
      - With no worker, only the timer runs. That is the no-registration case, and it waits out the limit like the controlled wait.
      - Give it a comment in plain English. It resolves true when the new build's worker is activated, so a reload is served by it. The listener is in place before the update function is called, so an activation that lands at once is not missed.
    - In takeOnce, replace only the line at :89. When controlledAtStart is true, keep untilControlledByNew(timeoutMs). Otherwise use untilActivated(registration?.waiting ?? registration?.active, timeoutMs).
      - Add a comment above it. The offer came from the waiting worker. When no worker waits any more at the press, the build has already activated, by another tab's press or because every controlled tab closed, and registration.active is that worker.
      - Leave the update call at :91, the 'timeout' return at :92, and the second flush and reload after them untouched. The uncontrolled tab reuses the same second write and the same reload. No new reload call is added.
    - Update the comments in plain, short English:
      - In the header, after the paragraph at :9-11, add one paragraph. It covers what a tab the worker did not control is (the first visit, since sw.js claims no page, or a Shift-reload); why onNeedReload never reaches it (vite-plugin-pwa calls it only from a controlling event with isUpdate, and isUpdate is fixed when the worker registers); and what the press does there instead (waits for the new worker to be activated, then writes again and reloads). Cite WR-01, 15-REVIEW.md.
      - In takeNewBuild's doc comment at :106-111, make "wait for it to control the page" say "wait for it to control the page (or, in a tab it did not control, to be activated)", and let 'timeout' cover both waits.
    - Leave takeNewBuild, the lock, the event checks, untilControlledByNew and useNewBuild.js unchanged.
    - Run verify. Every test in both files must pass, Shell.update.test.jsx unedited.
    - Commit: "fix(quick-261207-dos): Update reloads a tab the service worker does not control".
  </action>
  <reversibility rating="reversible">One recorded flag, one wait function and one changed line in takeOnce. No stored data and no worker change are involved; a revert restores the old wait.</reversibility>
  <verify>
    <automated>sh -c 'cd app && npx vitest run src/offline/newBuild.test.js src/ui/Shell.update.test.jsx'</automated>
    Gates, each recorded with its baseline at 6aa1b42e:
    - `grep -c "controlledAtStart" app/src/offline/newBuild.js` [HEAD=0 EXPECT>=3]
    - `grep -c "untilActivated" app/src/offline/newBuild.js` [HEAD=0 EXPECT>=2]
    - `grep -c "statechange" app/src/offline/newBuild.js` [HEAD=0 EXPECT>=2]
    - `grep -c "nav = globalThis.navigator" app/src/offline/newBuild.js` [HEAD=0 EXPECT>=1]
    - `grep -c "does not control" app/src/offline/newBuild.test.js` [HEAD=0 EXPECT>=1]
    - `grep -c "serviceWorker: { controller" app/src/offline/newBuild.test.js` [HEAD=0 EXPECT>=1]
    - Preservation guard, not a deliverable gate: no new reload call site. The three lines at HEAD are the default argument at :112 and the two `reload();` calls; the comment line at :10 is filtered out. `grep -v '^\s*//' app/src/offline/newBuild.js | grep -c 'reload()'` [HEAD=3 EXPECT<=3 GUARD MUTATION: a second reload call added for the uncontrolled path prints 4]
    - Preservation guard, not a deliverable gate: no interval timer. `grep -v '^\s*//' app/src/offline/newBuild.js | grep -c 'Interval'` [HEAD=0 EXPECT==0 GUARD MUTATION: a polling interval added to newBuild.js prints 1]
    - Preservation guard, not a deliverable gate. It prints git's exit status: 0 means unchanged. `git diff --quiet 6aa1b42e -- app/src/ui/useNewBuild.js app/sw/sw.js app/src/main.jsx app/src/ui/Shell.update.test.jsx; echo $?` [HEAD=0 EXPECT==0 @6aa1b42e GUARD MUTATION: any edit to useNewBuild.js, sw.js, main.jsx or the sibling-owned Shell.update.test.jsx prints 1]
    - `git log --format=%s -2` shows the RED test commit before the fix commit.
  </verify>
  <done>
    U1 failed at the test commit; record which others failed. At the fix commit every test in newBuild.test.js and Shell.update.test.jsx passes. The controlled path is unchanged (C1), and the uncontrolled path reloads only after two true writes.
  </done>
</task>

<task type="auto">
  <name>Task 2: an uncontrolled-tab pass in the --update walk, proven on the base build and passing on the fix, then the full suite and WR-01 recorded</name>
  <files>.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs, .planning/phases/15-sprinkles-opens-with-no-connection/15-REVIEW-DISPOSITION.md</files>
  <precondition>Phase 15 already installed app/node_modules/.bin/wrangler, app/node_modules/playwright-core/index.mjs, Playwright WebKit and Google Chrome, and 15-check.sh uses them. Nothing is installed.</precondition>
  <read_first>
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:1-50 (header), :296-336 (openControlled, nudge, waitForUpdate, hasUpdate, onBuildB, reloadedIntoB), :338-435 (updateEngine)
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-REVIEW-DISPOSITION.md (whole file)
  </read_first>
  <action>
    Step 1, the walk pass. Edit 15-offline-walk.mjs's updateEngine and nothing else in the walk.
    - Setup, while build A is still served: right after `const three = await openControlled(browser, base);` (:354), before the server swap.
      - Open a fourth context with browser.newContext({ viewport: { width: 1366, height: 1024 } }).
      - In it, page u: goto `${base}/` (waitUntil 'load', timeout 20000), wait for '.shell', and wait with within(30000, …) for navigator.serviceWorker.ready. Do not reload: u is a first visit, so the worker does not control it.
      - Then page kept: a second page of the same context, goto `${base}/`, wait for '.shell', and wait for navigator.serviceWorker.controller (15000). It is controlled from its first load, so build B will wait for it, as on a device with another Sprinkles tab open.
    - The pass: after `await three.context.close();` (:428) and before the catch. Start with a short comment.
      - What it covers: a tab the worker does not control (WR-01, quick 261207-dos).
      - Why a first visit stands for a Shift-reload tab: the page sees the same thing (no controller when the worker registered), and Playwright has no Shift-reload.
      - Why it waits for kept's offer before pressing: kept's offer comes from its own waiting event about 200 ms after the install. vite-plugin-pwa adds kept's controlling listener only in that prompt. A press before it would leave kept with no offer to keep. The planner observed this. It is a lifecycle order that predates this item, and no person presses within 200 ms.
    - Then:
      - Set window.__walkOld = true in u and in kept.
      - nudge(u), then waitForUpdate(u).
      - check(offered and u's navigator.serviceWorker.controller is null, tag('uncontrolled tab offered')). Put both facts in the detail.
      - Wait for kept's own offer with waitForUpdate(kept, 10000) in a try. Keep the result for the last check.
      - Click '.shell__tools > button.sc-barbtn' in u.
      - In a try, reloadedIntoB(u), then check(onBuildB(u) and a non-null controller in u, tag('uncontrolled tab update reloads into build B')).
      - In the catch, fail(tag('uncontrolled tab update reloads into build B') plus the error's first line). The walk must go on to the next check rather than end in 'update walk threw'.
      - kept.waitForTimeout(2500). Then check(kept's window.__walkOld is still true, kept offered before the press, and hasUpdate(kept) is still true, tag('controlled tab kept its page while the uncontrolled tab updated')). Put all three in the detail.
      - Close the fourth context.
    - Header: in the --update paragraph at :20-29, add one sentence on the first-visit tab beside a controlled tab, and add the three lines after the existing list: PASS uncontrolled tab offered, PASS uncontrolled tab update reloads into build B, PASS controlled tab kept its page while the uncontrolled tab updated.

    Step 2, the bug in the same harness. Do this before the fixed run, and never run two walks at once, because they share the walk's scratch site names.
    - Run `D=$(mktemp -d "${TMPDIR:-/tmp}/sprinkles-dos.XXXXXX")`.
    - Then `mkdir "$D/base" && git archive 6aa1b42e app | tar -x -C "$D/base"`.
    - Symlink the checkout's app/node_modules into "$D/base/app/node_modules".
    - Build with `npm --prefix "$D/base/app" run build -- --outDir "$D/dist-base" --emptyOutDir`.
    - Run `PROBE_DIST="$D/dist-base" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs --update`.
    - Expect exit 1, with 'FAIL uncontrolled tab update reloads into build B (webkit)' and '(chrome)'. Every one of the 20 existing lines must still pass. This shows the pass can see the bug.
    - If the base build fails for tooling reasons, record the error and go on. Task 1's RED tests and the planner's probe already showed the bug.

    Step 3, the fix. Run the automated verify below, with a 600000 ms timeout or in the background.
    - It must end 'WALK PASS 26 checks', with two lines of each of the three new names.
    - If it does not, stop and report the failing lines. Do not change newBuild.js to suit the walk.

    Step 4, the full suite: `sh -c 'cd app && npx vitest run'`. Every test must pass.

    Step 5, record WR-01 in 15-REVIEW-DISPOSITION.md.
    - In the frontmatter, set WR-01's disposition to fixed, and set open from 4 to 3.
    - In the table, the WR-01 row reads `| WR-01 | warning | fixed | quick 261207-dos |`.
    - Change nothing else.

    Step 6, clean up.
    - Run `rm -rf "${D:?}"` and the scratch build of Step 3.
    - Confirm with `find app/dist -newer .planning/quick/261207-dos-bug-update-dead-in-first-visit-tab-update-does-nothing-in-a/261207-dos-PLAN.md -print -quit` that app/dist was not written.
    - The walk closes its browsers and servers in finally. Kill no process you did not start, and never PID 14958, Mark's vite preview.
    - Start no vite dev or vite preview, and do not deploy.

    Commit the walk and the disposition: "test(quick-261207-dos): the update walk presses Update in a tab the worker does not control".
  </action>
  <verify>
    <automated>T0="${TMPDIR:-/tmp}" && S="${T0%/}/sprinkles-15" && mkdir -p "$S" && npm --prefix app run build -- --outDir "$S/dist-dos" --emptyOutDir > "$S/build-dos.txt" 2>&1 && PROBE_DIST="$S/dist-dos" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs --update | tee "$S/walk-dos.txt" && tail -1 "$S/walk-dos.txt" | grep -q '^WALK PASS 26 checks' && test "$(grep -c '^PASS uncontrolled tab update reloads into build B' "$S/walk-dos.txt")" -ge 2 && test "$(grep -c '^PASS controlled tab kept its page while the uncontrolled tab updated' "$S/walk-dos.txt")" -ge 2 # [HEAD=error:1 EXPECT==0 @6aa1b42e]</automated>
    At HEAD the command exits 1: the walk has no uncontrolled pass, so it ends 'WALK PASS 20 checks'.
    Gates:
    - `grep -c "uncontrolled tab update reloads into build B" .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs` [HEAD=0 EXPECT>=2] (the check and the header line)
    - `grep -c "261207-dos" .planning/phases/15-sprinkles-opens-with-no-connection/15-REVIEW-DISPOSITION.md` [HEAD=0 EXPECT>=1]
    - `sh -c 'cd app && npx vitest run' | grep -E 'Tests +[0-9]+ passed'` prints a line, and no 'failed' count appears.
    <human-check>Deferred and not blocking; this item deploys nothing. The fix is device-unverified. Playwright WebKit and desktop Chrome are not the iPad. A device check needs a deploy after the merge and a tab the worker does not control, which on the iPad means clearing the site's data first. The orchestrator decides whether that becomes a row alongside the batch's other device checks.</human-check>
  </verify>
  <done>
    The base build's walk printed FAIL on 'uncontrolled tab update reloads into build B' in both engines, or the SUMMARY says why the base build could not be made. The fixed build's walk ends 'WALK PASS 26 checks'. The full suite passes. WR-01 reads fixed. app/dist is untouched, no server ran on 4173, and the scratch folders are gone.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| maker's press → reload | The Update press is the only way the page reloads. A reload drops whatever was not written to the store. |
| service worker → page | The worker's state changes ('statechange') and the controller decide when the press may reload. |
| one tab's press → other tabs | SKIP_WAITING makes the new worker take over every controlled tab of the registration. |
| scratch build → local wrangler server | The walk serves scratch builds on an ephemeral 127.0.0.1 port. |
| work → app/dist and PID 14958 | Mark's build and his running vite preview --host are outside this item. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261207-dos-01 | Tampering (data loss) | takeOnce's uncontrolled path (app/src/offline/newBuild.js) | high | mitigate | The uncontrolled path changes only which wait runs. The first write must answer true before SKIP_WAITING, and the reload stays in the second write's continuation, on a true answer only (D-05, T-15-19). U7 and U8 pin both writes. The preservation gate keeps the count of reload() lines at 3, so no new reload call site appears. |
| T-261207-dos-02 | Tampering (data loss) | other tabs taken over by the uncontrolled tab's SKIP_WAITING | high | mitigate | Controlled tabs hear the takeover only through onNeedReload, which sets state and reloads nothing (D-08, T-15-20). untilActivated's listener exists only inside a press (U10). The walk line 'controlled tab kept its page while the uncontrolled tab updated' proves it in WebKit and Chrome. |
| T-261207-dos-03 | Denial of service | untilActivated (a wait that never ends, or a leaked listener) | low | mitigate | Each wait is bounded by timeoutMs. Every outcome clears the timer and removes the 'statechange' listener. 'redundant' ends the wait at once. U4, U5 and U9 assert the timer count returns to 0 and that a late activation does nothing. The lock and its release are unchanged. |
| T-261207-dos-04 | Information disclosure | requests the maker did not cause (D-07, T-15-22) | low | mitigate | The fix adds no request, no poll and no interval. The only timer is the press's own time limit. The existing 'starts no timer and no interval' test still passes, and the interval gate is 0. |
| T-261207-dos-05 | Tampering | app/dist, port 4173 and PID 14958 | medium | mitigate | Builds go only to ${TMPDIR}/sprinkles-15/dist-dos and a mktemp folder. The walk refuses a PROBE_DIST of app/dist. `find app/dist -newer PLAN` must print nothing. No vite dev or preview is started, PID 14958 is never signalled, and nothing is deployed. |
| T-261207-dos-SC | Tampering | npm/pip/cargo installs | high | accept | No package is installed or upgraded. wrangler, playwright-core, WebKit and Chrome are the ones Phase 15 already uses. The base build symlinks the existing app/node_modules. |
</threat_model>

<verification>
- At the test commit U1 failed, along with the others recorded in the SUMMARY. At the fix commit, every test in newBuild.test.js and Shell.update.test.jsx passes, and the RED commit comes before the fix commit in git log.
- The --update walk on the batch base build printed FAIL 'uncontrolled tab update reloads into build B' in both engines, or the SUMMARY says why it could not run. On the fixed build it ends 'WALK PASS 26 checks'.
- `sh -c 'cd app && npx vitest run'` passes in full.
- `git diff --stat 6aa1b42e -- app/` lists only app/src/offline/newBuild.js and app/src/offline/newBuild.test.js, plus whatever sibling items committed in their own files.
- No file under app/dist is newer than this PLAN.md. PID 14958 is still running, untouched.
- After the merge, the orchestrator runs the full suite and 15-check.sh, per the batch.
</verification>

<success_criteria>
- In a first-visit or Shift-reload tab, Update writes the drafts and reloads into the new build, in WebKit and Chrome, instead of timing out after 10 s.
- No reload happens without two true writes, the press runs one at a time, no timer runs outside a press, and no tab reloads by itself (D-05 to D-08).
- A controlled tab's Update is unchanged, and so is every sibling-owned file.
</success_criteria>

<output>
Create .planning/quick/261207-dos-bug-update-dead-in-first-visit-tab-update-does-nothing-in-a/261207-dos-SUMMARY.md when done. Record:
- Which new tests failed at the RED commit, and which passed as guards.
- The base-build walk's FAIL lines, or why the base build could not be made.
- The fixed walk's last line, and the three new PASS lines per engine.
- The full suite's last lines.
- The observation that a controlled tab shows no offer if another tab presses within about 200 ms of the install. It predates this item and was not changed.
- That the fix is device-unverified.
</output>
