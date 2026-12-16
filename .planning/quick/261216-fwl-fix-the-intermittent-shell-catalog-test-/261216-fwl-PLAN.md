---
phase: quick-261216-fwl
plan: 01
quick_id: 261216-fwl
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/Shell.catalog.test.jsx
autonomous: true
requirements:
  - bug-shell-catalog-test-import-not-called

estimate:
  tokens: 45000
  raw_tokens: 45000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "chooseFile in app/src/ui/Shell.catalog.test.jsx waits for a condition its caller passes (the end state of that case's import path), polled through act in 5 ms turns with a cap, not a fixed 20 ms timer. The 20 ms timer line is gone."
    - "Each of the four callers passes a condition that is false when the file is chosen and becomes true only at the handler's last step for that case: revision 1 rendered by the routed page (success), the Import error panel shown (refused), the recovery page shown (reload failed), a render at revision 1 (real provider)."
    - "Before the fix, a temporary probe that holds the first test's drafts read until the second test has queued its refusal gives both messages seen on 2026-12-16: 0 calls at the first test's importStore count, and the second test's reloadCatalog called once. With a 200 ms delay on that read, the old helper fails the first test and the new one passes all four tests. Neither probe is committed."
    - "The file passes alone (4 tests) three times after the fix, and five full-suite runs, one at a time, are reported with file and test counts. The SUMMARY says plainly that green runs lower the odds and do not prove the fix."
    - "Only app/src/ui/Shell.catalog.test.jsx changes under app/. The expect( count stays 27 and the four tests stay. Shell.flyout.test.jsx, Shell.importGuard.test.jsx and Shell.tools.test.jsx are unchanged, and the SUMMARY says for each whether its assertions depend on the import having settled."
  artifacts:
    - path: app/src/ui/Shell.catalog.test.jsx
      provides: "settled(until), a capped wait polled through act, and chooseFile(until, content) that waits for the import path's end in place of the fixed 20 ms timer"
      contains: "async function settled("
  key_links:
    - from: app/src/ui/Shell.catalog.test.jsx
      to: app/src/ui/Shell.jsx
      via: "chooseFile dispatches change on input.shell__file-input (Shell.jsx lines 789-790, onChange={handleImportChange}). handleImportChange awaits file.text() (line 600) and readDrafts() (line 612) before importStore (line 629)"
      pattern: "records = await readDrafts\\(\\)"
    - from: app/src/ui/Shell.jsx
      to: app/src/store/repository.js
      via: "readDrafts (Shell.jsx lines 93-95) calls repository.listDrafts(), which awaits dbPromise and then db.getAll('drafts') (repository.js lines 909-912). That is IndexedDB work, which fake-indexeddb runs in setImmediate turns (app/node_modules/fake-indexeddb/build/esm/lib/scheduling.js), not in microtasks"
      pattern: "async listDrafts\\(\\)"
    - from: app/src/ui/Shell.catalog.test.jsx
      to: app/src/ui/Shell.jsx
      via: "the four conditions read the end state of the handler's paths: setStoreRevision (line 653) through the Outlet context (line 865), setImportErrors (line 631) into div.shell__import-errors (line 801), setCatalogStale (line 649) into p.place__note (line 853)"
      pattern: "setStoreRevision\\(\\(revision\\) => revision \\+ 1\\)"
---

<objective>
Fix the intermittent failure in app/src/ui/Shell.catalog.test.jsx reported in Mark's List row `bug-shell-catalog-test-import-not-called` (Mark answered "Fix it"). It was seen once in about 15 full-suite runs on 2026-12-16: 1 file failed of 203, 2 tests failed, 6840 passed. The first test ("awaits reloadCatalog before storeRevision moves") got 0 calls at `expect(importStore).toHaveBeenCalledTimes(1)` (line 116). The second ("does not reload when the import is refused") had `reloadCatalog` called once when it expected none.

What the code shows (read at 8a3507f2): `chooseFile` (lines 67-74) dispatches the change event and then waits a fixed 20 ms inside `act`. Before the Shell's handler calls `importStore` (Shell.jsx line 629), it awaits the chosen file's text() (line 600; in this test an async function, so microtasks only) and readDrafts() (line 612). readDrafts() is repository.listDrafts(), which is IndexedDB work, and fake-indexeddb schedules that work with setImmediate. That read is the one step before importStore that leaves the microtask queue, so the fixed timer races it. Under full-suite load the timer can win, and then the first test sees 0 calls. The handler keeps running after its test ends: unmounting does not stop an async handler, and `importStore` is one module-level mock shared by the whole file. So the late call can land in the second test after that test has queued `mockResolvedValueOnce({ ok: false, ... })`. It takes that once-value, the second test's own call gets the default `{ ok: true }`, and the second test's `reloadCatalog` runs once. On this reading, one race explains both failures. Task 1 confirms the reading with a probe before anything is fixed.

The fix gives `chooseFile` a condition instead of a time. The first approach that comes to mind, a single condition shared by all four callers, does not work: the success path of the handler leaves nothing in the DOM that all four cases share. So each caller passes the end state of its own path. The cause is in the test's wait, not in Shell.jsx, so no app code changes. If Task 1 finds otherwise, the executor stops and reports.

Purpose: the full suite stops failing at random in this file, and its four tests keep checking everything they checked.
Output: one edited test file (a capped wait helper, chooseFile taking a condition, four call sites), one commit, and a SUMMARY. The SUMMARY holds the cause as read, both probe results quoted, the three file-alone runs, the sibling-file report, the five full-run counts, and a plain statement of what the runs prove and what they do not.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/STATE.md
@app/src/ui/Shell.catalog.test.jsx
@.planning/quick/261216-f5r-fix-the-intermittent-teardown-timeout-in/261216-f5r-SUMMARY.md
@.planning/quick/261216-bwm-fix-the-intermittent-first-copy-test-wai/261216-bwm-SUMMARY.md

Read only these ranges. None of them changes:
- app/src/ui/Shell.jsx lines 91-95 (readDrafts), 593-654 (handleImportChange), 786-792 (the file input), 800-802 (the Import error panel), 845-866 (the recovery page and the Outlet)
- app/src/store/repository.js lines 909-912 (listDrafts) and line 1326 (`export const repository = createRepository();`, a plain object, so vi.spyOn can wrap its methods)
- app/node_modules/fake-indexeddb/build/esm/lib/scheduling.js (39 lines: setImmediate under Node and jsdom)
- app/src/ui/Shell.firstCopy.test.jsx lines 179-189 (`settled`, the wait helper that quick 261216-bwm used; the new helper here has the same shape)

Facts observed at planning time (HEAD 8a3507f2):
- The file passes alone: `npm --prefix app test -- src/ui/Shell.catalog.test.jsx` gives 1 file, 4 tests passed.
- `chooseFile` has four callers (lines 115, 137, 175, 257). Each is written `await chooseFile();` and uses the default content '{}'. No case in this file expects the import to stay pending. Two cases expect a failure: the refused import (line 137) and the reload that throws (line 175).
- The file holds 27 `expect(` calls and 4 tests. The words listDrafts, lateGate and releaseLate do not appear in it. The name NavProbe does (twice), so the probe guard below does not search for the word "probe".
- vitest's default testTimeout (5000 ms) is not overridden in app/vitest.config.js.
- Each sibling file has its own chooseFile with a 0 ms timer inside act: app/src/ui/Shell.flyout.test.jsx line 359, app/src/ui/Shell.importGuard.test.jsx line 159, app/src/ui/Shell.tools.test.jsx line 254. Their callers: flyout lines 344, 380, 400, 410, 420, 432, 442, 453, 462, 471, 481, 496, 505, 508, 521, 534 (all 'not json' except 400 OLDER_EXPORT, 410 wellFormedOlder, 420 and 508 '{}'); importGuard lines 213 and 223 ('{}'); tools lines 431, 485, 527, 562 (all 'not json'). flyout mocks the repository with `listDrafts: () => Promise.resolve([])` (line 17) and lets importStore call through (line 22). importGuard mocks the repository (lines 21-50) and stubs importStore with `{ ok: true }` (line 55). tools uses fake-indexeddb (line 10).

Planner contributions (plan:pre), applied:
- security: fires. The threat_model below is at ASVS level 1, blocking on high. No threat here is high.
- ai-integration (API coverage): does not fire. No external API is integrated: the test mocks the in-repo importStore and runs fake-indexeddb, and a quick task has no phase scope or seal gate.
- assumption-delta: does not fire. A test helper gains a wait condition. Nothing goes from singular to plural, required to optional, or derived to chosen, and the query is phase-scoped.
- schema-gate: does not fire. No ORM schema file is in scope, and the IndexedDB store shape is untouched.

Rules for this run:
- One file changes: app/src/ui/Shell.catalog.test.jsx. No change to app/src/ui/Shell.jsx or to any other file that is not a test. Do not edit Shell.flyout.test.jsx, Shell.importGuard.test.jsx or Shell.tools.test.jsx; report on them only (Task 2). If the cause turns out to be in app code, stop and report instead of fixing.
- The worktree has no app/node_modules. From the worktree root run `ln -s /Users/mark/Documents/projects/sprinkles/app/node_modules app/node_modules` (this one absolute path is intended). Never run npm install or npm ci. app/.gitignore ignores the link. Commit only the named test file, by path, and stage nothing under .planning/phases/ (another agent is editing there in the main checkout).
- Never run two vitest runs at once, and never run one in the background. Start no Vite dev server. Before each full-suite run, list running processes with `pgrep -fl '[v]itest'` and record any you did not start (their load is part of the conditions). Stop only processes you started.
- The probes are temporary and never committed.
- Comments and commit messages are plain English. Commit scope: `test(quick-261216-fwl): ...`.
- Write no Mark's List row. The orchestrator closes `bug-shell-catalog-test-import-not-called` and decides on any sibling rows after this lands.
</context>

<!-- planner-discipline-allow: listDrafts -->
<!-- planner-discipline-allow: lateGate -->
<!-- planner-discipline-allow: releaseLate -->

<tasks>

<task type="tracer">
  <name>Task 1: Reproduce both failures on purpose, then make chooseFile wait for the import's end</name>
  <files>app/src/ui/Shell.catalog.test.jsx</files>
  <precondition>After linking app/node_modules, record `BASE=$(git rev-parse HEAD)` and a scratch folder `S=$(mktemp -d)`. At BASE, `npm --prefix app test -- src/ui/Shell.catalog.test.jsx` reports 4 passed. `grep -n 'JSON.parse(await file.text())\|records = await readDrafts()\|const result = await importStore(repository, parsed)' app/src/ui/Shell.jsx` prints lines 600, 612 and 629 in that order, and the gate baselines in this task's verify hold (the HEAD= values). If any of these differs, stop and report what you saw: the plan was written against 8a3507f2.</precondition>
  <action>
Step A, the cause as read. Read the ranges listed in the context: handleImportChange, readDrafts, repository.listDrafts and fake-indexeddb's scheduling. Write down for the SUMMARY what the handler awaits before importStore, and which of those awaits leaves the microtask queue. Expected: the file's text() (microtasks only here) and readDrafts(), whose IndexedDB work fake-indexeddb runs in setImmediate turns. If something else stands between the dispatch and importStore, or the slow step is in Shell.jsx's own logic rather than in the test's wait, stop and report. Do not fix app code.

Step B, Probe A, the cross-test race (temporary, never committed). The aim is to show deterministically that one late call from the first test gives both messages. Make three edits:
1. At module level, after the line that declares `current`, add a promise named lateGate and its resolver, named releaseLate.
2. In the first test ("awaits reloadCatalog before storeRevision moves"), after `await mount(...)` and before the chooseFile call, keep a reference to the original repository.listDrafts. Then wrap it with `vi.spyOn(repository, 'listDrafts')`, with an implementation that awaits the original (called on repository), then awaits lateGate, then returns the records. Restore the spy right after the chooseFile call and before the first expect. The call already in flight keeps the probe's implementation. Installing the spy after the mount leaves the Shell's mount-time drafts read alone.
3. In the second test ("does not reload when the import is refused"), call releaseLate() on the line right after `importStore.mockResolvedValueOnce(...)`.

Run the file alone and save the output: `npm --prefix app test -- src/ui/Shell.catalog.test.jsx > "$S/probe-a-old.log" 2>&1`. Expected: 2 failed and 2 passed. The first test fails at its importStore count with `expected "vi.fn()" to be called 1 times, but got 0 times`. The second fails with `expected "vi.fn()" to not be called at all, but actually been called 1 times`. The last two tests pass. Copy both failure messages, with their file and line, into the SUMMARY. If the result differs, record exactly what you saw and stop: the reading in the objective is wrong or incomplete, and the orchestrator decides what comes next. If vi.spyOn cannot wrap the method, record the error and stop.

Step C, Probe B, a slow drafts read (temporary, never committed). Remove Probe A completely: the module-level promise, the release in the second test, and the gate await in the spy. Keep the spy in the first test with a different implementation: it awaits the original, then waits a fixed 200 ms (ten times the old 20 ms), then returns the records. Nothing else changes. Run the file alone into "$S/probe-b-old.log". Expected: the first test fails at line 116 with 0 calls. The late call can land in a later test of the file. Record what each of the other three tests did, without judging it. Leave Probe B in place for Step D.

Step D, the fix (D-03a's checks are unchanged). Probe B stays in place for this step.
1. Directly above chooseFile, add a module-level helper `settled(until, { turns = 400 } = {})` with the same shape as `settled` in app/src/ui/Shell.firstCopy.test.jsx lines 180-189. It returns as soon as `until()` holds. Otherwise each turn is one `act` around a 5 ms timer, and after the last turn it throws an Error whose message says the import did not reach the expected state. Put a one-line comment above it.
2. Change chooseFile to `chooseFile(until, content = '{}')`. Keep the file setup line as it is. The `act` around the dispatch keeps only the dispatch: the 20 ms timer line (line 72) goes. After that act, `await settled(until)`. Replace nothing else in the helper. Above chooseFile, add a short plain-English comment. It says that the helper waits for the condition that marks the end of the import's path, not for a fixed time; that the handler reads the drafts store before importStore, and under a full-suite load that read outlasted the old 20 ms timer, so the call landed in the next test (seen once on 2026-12-16); and it ends with "quick 261216-fwl". The comment names no probe.
3. Each of the four callers passes the condition that the handler's last step for its case makes true (Shell.jsx lines 629-653):
   - "awaits reloadCatalog before storeRevision moves": `() => log.includes('home:revision:1')`. setStoreRevision has rendered through the Outlet.
   - "does not reload when the import is refused": `() => current.container.querySelector('.shell__import-errors') !== null`. setImportErrors(result.errors) has rendered the Import error panel.
   - "withholds every routed page, shows the recovery page ...": `() => current.container.querySelector('main.shell__main p.place__note') !== null`. setCatalogStale(true) has rendered the recovery page.
   - "shows the routed page the new words at the first render that sees the new storeRevision": `() => renders.some((render) => render.revision === 1)`.
   Check by reading each test that its condition is false when chooseFile is called. Before the import the log holds only revision 0, there is no error panel, there is no recovery page, and no render is at revision 1. A condition that already holds would return at once and prove nothing. No expect line changes, no test is added or removed, and the mock, hooks, beforeEach and afterEach stay as they are.
4. One narrowing to record in the SUMMARY: the negative checks that follow (the first test's check for no `home:revision:2`, and the fourth test's two "no render ever paired" filters) now run at the moment the end state first appears, instead of about 20 ms after the dispatch. The handler moves storeRevision once per run, so a second move needs a second import call.

With Probe B still in place, run the file alone into "$S/probe-b-new.log". Expected: 4 passed. That is the fixed helper holding where the timer failed. Record it.

Step E, remove Probe B: the saved reference, the spy and its restore line. The file's diff against BASE is now only the helper, its comment, the chooseFile change and the four conditions. Run the file alone three times, one at a time, each into its own log in "$S", and record each count (expected: 4 passed each time). Commit app/src/ui/Shell.catalog.test.jsx alone: `test(quick-261216-fwl): wait for the import to settle in the Shell catalog test`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/Shell.catalog.test.jsx</automated>
    <automated>grep -v '^[[:space:]]*//' app/src/ui/Shell.catalog.test.jsx | grep -cF 'setTimeout(resolve, 20)' # [HEAD=1 EXPECT==0 @8a3507f2]</automated>
    <automated>grep -cE '^async function settled\(' app/src/ui/Shell.catalog.test.jsx # [HEAD=0 EXPECT==1 @8a3507f2]</automated>
    <automated>grep -v '^[[:space:]]*//' app/src/ui/Shell.catalog.test.jsx | grep -cF 'settled(' # [HEAD=0 EXPECT==2 @8a3507f2] the definition and the one call inside chooseFile</automated>
    <automated>grep -cE '^async function chooseFile\(until, ' app/src/ui/Shell.catalog.test.jsx # [HEAD=0 EXPECT==1 @8a3507f2]</automated>
    <automated>grep -cF 'await chooseFile(' app/src/ui/Shell.catalog.test.jsx # [HEAD=4 EXPECT==4 @8a3507f2 GUARD MUTATION: dropping or adding a caller]</automated>
    <automated>grep -cF 'await chooseFile();' app/src/ui/Shell.catalog.test.jsx # [HEAD=4 EXPECT==0 @8a3507f2] every caller passes its condition</automated>
    <automated>grep -cE 'listDrafts|lateGate|releaseLate' app/src/ui/Shell.catalog.test.jsx # [HEAD=0 EXPECT==0 @8a3507f2 GUARD MUTATION: leaving any part of either probe in the file]</automated>
    <automated>grep -c 'expect(' app/src/ui/Shell.catalog.test.jsx # [HEAD=27 EXPECT==27 @8a3507f2 GUARD MUTATION: removing or adding any expect call]</automated>
    <automated>grep -cE "^[[:space:]]+it\('" app/src/ui/Shell.catalog.test.jsx # [HEAD=4 EXPECT==4 @8a3507f2 GUARD MUTATION: removing or adding a test]</automated>
    <automated>git diff --name-only "$BASE" HEAD -- app # prints exactly app/src/ui/Shell.catalog.test.jsx</automated>
  </verify>
  <done>The SUMMARY has the cause as read (what the handler awaits before importStore, with line numbers), Probe A's two failure messages quoted with file and line, Probe B's result before the fix (each test's outcome) and after it (4 passed), and the three file-alone counts. chooseFile takes a condition and waits through settled with no fixed timer. Each of the four callers passes the end state of its own path. No probe is left, the 27 expect calls and 4 tests are unchanged, and one commit names only app/src/ui/Shell.catalog.test.jsx.</done>
</task>

<task type="auto">
  <name>Task 2: Report on the three sibling chooseFile helpers (read only)</name>
  <files>.planning/quick/261216-fwl-fix-the-intermittent-shell-catalog-test-/261216-fwl-SUMMARY.md</files>
  <action>
Do not edit any of the three files. For each of app/src/ui/Shell.flyout.test.jsx, app/src/ui/Shell.importGuard.test.jsx and app/src/ui/Shell.tools.test.jsx, read its repository and transfer mocks, its chooseFile helper, and every chooseFile call (the call lines are listed in the context; confirm them). For each call, write down three things:
- the content it passes and how far the handler gets with it. 'not json' stops at JSON.parse after the file's text(), before readDrafts. '{}' and the older exports go on through readDrafts and importStore.
- what the handler awaits before the state that the following assertions read, and whether all of it runs in microtasks or some of it needs a timer or setImmediate turn. This depends on that file's mocks: a stubbed listDrafts that returns Promise.resolve, the importGuard repository mock, or the real fake-indexeddb in tools. It also depends on whether importStore is a stub or calls through to the real one, and on what the real one awaits with that file's repository.
- whether those assertions would read a different result if the import had not settled by the time chooseFile returned.

Then give each file a one-line verdict: "its assertions depend on the import having settled, at lines ..." or "its assertions do not depend on the import having settled", with the reason. Say whether the 0 ms timer can lose the same race the 20 ms timer lost here. This is a reading, not a measurement, and the SUMMARY says so. The orchestrator uses it to decide whether a file needs its own bug row. Put it in a SUMMARY section headed "Sibling chooseFile helpers".
  </action>
  <verify>
    <automated>git diff --quiet "$BASE" -- app/src/ui/Shell.flyout.test.jsx app/src/ui/Shell.importGuard.test.jsx app/src/ui/Shell.tools.test.jsx # exits 0: the three sibling files are unchanged</automated>
    <automated>test -z "$(git status --porcelain -- app/src/ui/Shell.flyout.test.jsx app/src/ui/Shell.importGuard.test.jsx app/src/ui/Shell.tools.test.jsx)" # exits 0: nothing uncommitted in them either</automated>
  </verify>
  <done>The SUMMARY has a "Sibling chooseFile helpers" section. For each of the three files it lists every chooseFile call, states what the handler awaits before the asserted state and whether that runs in microtasks, and gives a one-line verdict on whether its assertions depend on the import having settled. It also says the section is a reading, not a measurement. The three files are unchanged.</done>
</task>

<task type="auto">
  <name>Task 3: Five full-suite runs, one at a time, then the SUMMARY</name>
  <files>.planning/quick/261216-fwl-fix-the-intermittent-shell-catalog-test-/261216-fwl-SUMMARY.md</files>
  <action>
Expected counts: if `git diff --quiet 8a3507f2 "$BASE" -- app` exits 0, the baseline is the orchestrator's (203 files and 6842 tests, all passing at 8a3507f2). The fix adds no test, so every run should report 203 files and 6842 tests. If app/ differs between 8a3507f2 and BASE, compare runs 2 to 5 against run 1's counts and say so.

Make five full-suite runs from the worktree root with the loop in verify. They go one at a time in the foreground, never in the background, with no other vitest run of yours going. Give the tool call a 10-minute timeout, or run one iteration per call. The loop prints the vitest processes running before each run. If it lists one you did not start, record it in the SUMMARY.

Stop rule: if a run fails in Shell.catalog.test.jsx, the loop stops. The fix did not hold: quote the failing test names and full messages from that run's log in the SUMMARY and report it. If a run fails only in other files, quote the failing item and its full message in the SUMMARY, count it as one of the five, and go on. Do not rerun to replace it. It is a separate intermittent failure for the orchestrator's own row, not part of this fix.

Then write the SUMMARY. It records:
- the BASE commit, and the processes seen before the runs;
- the cause as read in Task 1 Step A, with Shell.jsx line numbers;
- Probe A's two failure messages, quoted; Probe B before the fix (each test's outcome) and after it (4 passed); and a description of both probes in prose, stating that neither was committed;
- the fix: the settled helper, chooseFile's new signature, the four conditions and why each one marks the end of its path, and the narrowing from Task 1 Step D item 4;
- the three file-alone counts after the fix;
- the "Sibling chooseFile helpers" section from Task 2;
- a table of the five runs, with Test Files and Tests counts for each and any failure quoted;
- in plain words: the failure was seen about once in 15 runs, so an unfixed suite passes five runs in a row about 71% of the time ((14/15)^5). These green runs lower the odds and do not prove the fix. The stronger evidence is the forced reproduction: Probe A shows one late call from the first test gives both messages seen on 2026-12-16, and Probe B shows the old timer fails and the new wait passes on the same slow read. The cause of the one failure on 2026-12-16 is still inferred, not seen: no run captured its timing;
- that no file outside app/src/ui/Shell.catalog.test.jsx changed under app/, so the deployed build is not affected and the dist build is safe.
  </action>
  <verify>
    <automated>( for i in 1 2 3 4 5; do echo "before run $i: $(pgrep -fl '[v]itest' | tr '\n' ';')"; npm --prefix app test > "$S/full-$i.log" 2>&1; rc=$?; echo "run $i rc=$rc: $(grep -E 'Test Files|Tests ' "$S/full-$i.log" | tr -s ' ' | tr '\n' ';')"; if [ "$rc" -ne 0 ] && grep -q 'FAIL .*Shell\.catalog\.test\.jsx' "$S/full-$i.log"; then echo "Shell.catalog.test.jsx failed in run $i, log at $S/full-$i.log"; exit 1; fi; done ) # exits 0 and prints five run lines; any rc=1 line is a failure in another file and is quoted in the SUMMARY</automated>
    <automated>git diff --name-only "$BASE" HEAD -- app # prints exactly app/src/ui/Shell.catalog.test.jsx</automated>
    <automated>test -z "$(git diff --name-only "$BASE" HEAD -- app/src/ui/Shell.jsx app/vitest.config.js app/vite.config.js app/package.json app/package-lock.json)" # exits 0: no app code, config or package change</automated>
  </verify>
  <done>Five full-suite runs were made one at a time and each is reported with its Test Files and Tests counts, or the loop stopped on a failure in Shell.catalog.test.jsx and that failure is quoted in full. Any failure in another file is quoted and was not rerun. The SUMMARY holds every item in the action, including the plain statement that green runs lower the odds and do not prove the fix, and that the forced reproduction is the stronger evidence. Since BASE, only app/src/ui/Shell.catalog.test.jsx has changed under app/.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| none crossed | Test code only, in jsdom with fake-indexeddb and a mocked importStore. No user input, no app code, no network, no package added. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261216-fwl-01 | Tampering | the verification signal of Shell.catalog.test.jsx (a wait that hides a real defect) | low | mitigate | Each condition is the end state of its own path in handleImportChange and is false before the dispatch. The wait is capped (400 turns), so a flow that never ends still fails its own test. Every expect line (27) and every test (4) is pinned by count, and no assertion changes. |
| T-261216-fwl-02 | Tampering | a temporary probe left in the committed file | low | mitigate | Task 1's guard gate fails on any repository spy or gate promise left in the file, by name, and the scope check shows only the one test file changed under app/. |
| T-261216-fwl-03 | Denial of service | full-suite run time | low | accept | A flow that never ends now costs up to the cap (about 2 s, under the 5 s test limit) instead of 20 ms, once per call. A passing flow ends as soon as its condition holds. |
| T-261216-fwl-SC | Tampering | npm installs | low | accept | No package is added and nothing is installed: the worktree links the main checkout's app/node_modules, and Task 3's scope check shows package.json and the lockfile unchanged. |
</threat_model>

<verification>
- `npm --prefix app test -- src/ui/Shell.catalog.test.jsx`: 4 passed, three times after the fix.
- Probe A on the old helper gives both 2026-12-16 messages. Probe B fails the old helper's first test and passes all four with the new helper. Both are quoted in the SUMMARY, and neither is in the commit.
- Outside comments, the 20 ms timer is gone. settled is defined once and called once, inside chooseFile. All four callers pass a condition.
- The 27 expect calls and the 4 tests are unchanged, and no probe identifier remains.
- Five full-suite runs, one at a time, are reported with counts. Any failure is quoted.
- `git diff --name-only "$BASE" HEAD -- app` lists only app/src/ui/Shell.catalog.test.jsx. The three sibling files are unchanged and reported on.
</verification>

<success_criteria>
- chooseFile in Shell.catalog.test.jsx waits for the end of the import path its caller names, not a fixed time, so a late importStore call can no longer cross into the next test.
- The cause is confirmed by a forced reproduction of both messages before the fix, and the fix holds against the same slow read that fails the old helper.
- No app code, config or package changes. Every test and assertion in the file is unchanged.
- The SUMMARY reports each sibling helper's dependence on the import having settled, gives the five runs' counts, and says plainly that green runs lower the odds and do not prove the fix.
</success_criteria>

<output>
Create `.planning/quick/261216-fwl-fix-the-intermittent-shell-catalog-test-/261216-fwl-SUMMARY.md` when done
</output>
