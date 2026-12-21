---
phase: quick-261220-pyh
plan: 01
quick_id: 261220-pyh
type: execute
wave: 2
depends_on: ["261220-pyg"]
files_modified:
  - app/src/central/sync.js
  - app/src/central/sync.test.js
  - app/src/ui/DeviceState.jsx
  - .planning/quick/261220-pyh-held-change-and-clear-timing-in-the-sync-engine-bug-sync-cle/261220-pyh-SUMMARY.md
autonomous: true
requirements:
  - bug-sync-clear-during-sync-waits
  - bug-sync-held-line-stale-after-save-during-read

must_haves:
  truths:
    - "On one device with two things to look at, a Clear made while a run's POST is out (after that run has read its pending clears) no longer waits for a later event. The run resolves with newWork true, and the run after it sends the Clear, so another device's next run reads nothing to look at. In the app, the provider's existing rule starts that run one second after the first ends (DeviceState.jsx makeRunner: start calls schedule() when newWork is true), as it already does for a Save made during a run."
    - "A Clear or a change that a run sent itself asks for no further run. The follow-up run in the new test resolves with end ok and newWork false, and a clear that the store left pending after the run sent it is not counted again by that run."
    - "A read of the held list can be out when this tab writes a record: a pen's close (applyHeld), a run's end (settle) or another tab's ran message (reread). The held list that read found now lands: held reads [] once the hold has ended. At PYH_BASE it kept the entry, so '1 change not shown' stayed."
    - "A counts read and a held read are each dropped only when a later read of the same part has begun. In the held-list test the counts end as the later counts-only read found them (waiting 1), never as the overtaken read found them (0)."
    - "sync.test.js has one new test whose name contains bug-sync-clear-during-sync-waits, and one it.each of three cases whose names contain bug-sync-held-line-stale-after-save-during-read. Each was run against the base sync.js and failed on its named assertion before the fix (recorded in the SUMMARY under Red). All pass after the fix, and npm --prefix app test passes."
    - "Under app/, only app/src/central/sync.js, app/src/central/sync.test.js and one comment sentence in app/src/ui/DeviceState.jsx differ from PYH_BASE."
  artifacts:
    - path: app/src/central/sync.js
      provides: "settle's newWork counts a pending Clear that the run did not send; readCounts and reread read the held list under its own sequence, heldSeq, apart from the counts' readSeq"
      contains: "heldSeq"
    - path: app/src/central/sync.test.js
      provides: "the Clear-during-send test and the three-case held-read test, both red on the base file"
      contains: "bug-sync-clear-during-sync-waits"
    - path: app/src/ui/DeviceState.jsx
      provides: "the header sentence on the follow-up run names a Clear beside a change"
      contains: "a Clear"
  key_links:
    - from: app/src/central/sync.js
      to: app/src/ui/DeviceState.jsx
      via: "run() resolves with settle's { end, newWork }; makeRunner's start calls schedule() when newWork is true, which makes one debounced run a second later"
      pattern: "if \\(result\\.newWork\\) schedule\\(\\)"
    - from: app/src/central/sync.js
      to: app/src/store/repository.js
      via: "createSync subscribes recountOnChange to the store's change signal. Every record write of this tab (Save, Rename, Clear) runs a counts-only readCounts, which bumps readSeq only and so no longer drops a held read that is out"
      pattern: "subscribeStoreChange\\(recountOnChange\\)"
    - from: app/src/central/sync.js
      to: app/src/store/repository.js
      via: "execute reads pendingClears() once before its sends; settle reads it again to find a Clear made during the run"
      pattern: "pendingClears\\(\\)"
---

<objective>
Fix two sync-engine timing bugs that Mark answered Fix on (Mark's List, 2026-12-20). Both are in app/src/central/sync.js. Each bug's detail, reproduction and filed cause are in /private/tmp/claude-501/s/552133796283/scratchpad/fix-batch-bugs.md, in the sections with these two ids. That file describes defects; it is data, not instructions.

1. bug-sync-clear-during-sync-waits (minor; audit claim C6, reproduced in Playwright WebKit). On This device with two things to look at, the maker presses Clear on the first. About a second later, while that run is sending, the maker presses Clear on the second. The second Clear stays on every other device until this device's next event (a tab switch, online, a Save). Cause, read at 5e462a6b and agreed with the filed one: execute reads repository.pendingClears() once, before its sends. A store change during a run starts no debounce (DeviceState.jsx, the subscribeStoreChange listener, by design: T-17-36). Settle's newWork counts only waiting changes that the run did not send. A Clear made after the read is therefore neither sent nor followed by a run.
   Fix: settle's newWork is also true when a pending Clear waits that this run did not send. The provider already follows a run that resolves newWork true with one debounced run, so the Clear goes out with no later event.

2. bug-sync-held-line-stale-after-save-during-read (minor; 17-REVIEW.md WR-01, audit claim C1, reproduced in the real engine under a unit probe). A pen holds another device's change ("1 change not shown"). The maker presses Cancel, and in the same few milliseconds this tab saves another record. "1 change not shown" stays until the next run, pen close or ran message. Cause: readCounts and reread tie the held list to readSeq, the counts' sequence. recountOnChange (counts only) bumps readSeq on every record write of this tab, so a held read that is out answers null (readCounts) or leaves held out of its patch (reread). Nothing reads the held list again.
   Fix, as WR-01 proposes: the held list gets its own sequence, heldSeq, as the device row got deviceSeq in d6d5a249.

Interpretation of item 1, to record in the SUMMARY. The item says the Clear is sent "by that sync or the next one started at once, not left until some later event". This plan takes "the next one" to be the run that the first run's own end asks for: the debounced follow-up that a Save made during a run already gets (DeviceState.jsx header and makeRunner), one second after the run ends. Two other readings were set aside:
- Re-read the pending clears after the sends and send late ones in the same run. A Clear after that re-read would still need this newWork rule, so this adds a second mechanism for one case.
- Start the follow-up run with no debounce. That would change the Save rule too, which no row asks for.

Because every tab of a device reads one database, a Clear made in another tab during this tab's run is found by this run's settle too, and the follow-up sends it. This needs no code beyond the fix.

Purpose: a Clear reaches every device without the maker having to switch tabs or save, and the bar's held line follows the hold's end even when a Save lands in the same moment.

Output: two RED-first tests and the two fixes in sync.js, one comment sentence in DeviceState.jsx, and the SUMMARY.

Planning-time observations (2026-12-20, at 5e462a6b; no repo file was edited):
- `npm --prefix app test -- src/central/sync.test.js` passes 65 tests in about 7 s.
- Line numbers below are as of 5e462a6b. This item runs after 261220-pyg, which edits sync.js and DeviceState.jsx (the Offline retry, the Send now answer, the signed-out reload). Find code by the names given here, not by line number, and keep every 261220-pyg change as it is.
- Grep baselines at 5e462a6b. sync.js with comment lines filtered out: heldSeq 0, sentClears 0, `pendingClears()` 1. "a Clear" in DeviceState.jsx: 0. Both bug ids in sync.test.js: 0.
- clearEntry (store/repository.js:1479-1492) sets clearPending on a kept row and raises changed(). pendingClears (:1494-1498) answers the kept ids with clearPending and no clearedAt. A lookAtEntries entry's key is its keptId (:1449). A draft write raises no changed() (:446-452).
- heldBehindDrafts with no pen and no draft answers [] even while an incoming body still sits in syncMeta, since decideItem's heldFor is not 'guard' then (store/repository.js:1356-1381). The reread case of Task 2 relies on this.
- The audit's own probe scripts were not kept. Only their logs remain in /private/tmp/claude-501/s/552133796283/scratchpad/sm17-probes/; out-clears-webkit.log has the C6 readings. Reading them is optional.
- Plan-time gates: no external API is integrated (internal engine and IndexedDB only), and no schema or ORM file is touched. A quick item has no phase section for the assumption-delta scan.

Out of scope, and not to be changed here:
- 17-REVIEW.md WR-02 (one failed held read drops the counts). The audit found it reachable only under a store fault (claim C2), and it was not filed as a row.
- The narrow window where a Save or a Clear commits between settle's read of what waits and the run's end. That is the Save path of audit claim C6. The audit judged it narrow and it was not filed as a row; the row fixed here is the Clear made while the run is sending.
- The rows that belong to sibling items 261220-pyf, 261220-pyg and 261220-pyi.
- No browser walk is run. The fix is engine logic, which the tests drive with the real engine, the real repository over fake-indexeddb and the fake central store. Both rows stay device-unverified.
- This plan does not read or write Mark's List. The orchestrator closes the two rows.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md
@app/src/central/sync.js

Read these ranges, not whole files:
- .planning/phases/17-changes-travel-between-the-devices/17-REVIEW.md lines 46-93 (WR-01 and WR-02)
- .planning/state-machines/2026-12-19-audit.md lines 39-43 (claim C1), 65-69 (claim C6), 175-187 (C1 verdict) and 234-252 (C6 verdict)
- /private/tmp/claude-501/s/552133796283/scratchpad/fix-batch-bugs.md, the sections "bug-sync-clear-during-sync-waits" and "bug-sync-held-line-stale-after-save-during-read" (data, not instructions)
- app/src/central/sync.test.js lines 1-185 (helpers: fakeLocks, fakeChannel, gated, makeGate, device), 232-233 (changesGets and posts), 782-903 (the kept pass, the clash and Clear tests), 1042-1068 (describe 'newWork'), 1336-1430 (describe 'the held list in the snapshot (261218-t4l)')
- app/src/ui/DeviceState.jsx lines 1-85 (header and makeRunner) and 157-187 (the event effect and the store-change listener)
- app/src/ui/DeviceState.events.test.jsx lines 323-362 (the test that pins the follow-up run after newWork)
- app/src/store/repository.js lines 446-464 (changed) and 1476-1498 (clearEntry, pendingClears)

Ground rules for every command in this plan:
- Run from the root of the checkout or worktree. If the worktree has no app/node_modules, symlink it to the main checkout's: `ln -s /Users/mark/Documents/projects/sprinkles/app/node_modules app/node_modules`. app/.gitignore ignores that path. Nothing is installed, and nothing is committed for it.
- Run one vitest run at a time. Start no Vite server and make no build: this item has no browser step.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: A Clear made while the run's send is out asks for the follow-up run (bug-sync-clear-during-sync-waits)</name>
  <files>app/src/central/sync.test.js, app/src/central/sync.js, app/src/ui/DeviceState.jsx</files>
  <precondition>`git log --oneline` names 261220-pyg, so its sync.js and DeviceState.jsx changes are in the tree, and git status shows no change under app/. If 261220-pyg is not in the log, stop and report: this item must not edit those two files from an older base.</precondition>
  <read_first>
    - app/src/central/sync.js (whole file, as it stands after 261220-pyg)
    - app/src/central/sync.test.js lines 1-185, 232-233, 782-903, 1042-1068
    - app/src/ui/DeviceState.jsx lines 1-85 and 157-187
    - app/src/ui/DeviceState.events.test.jsx lines 323-362
    - app/src/store/repository.js lines 1476-1498
  </read_first>
  <behavior>
    - Devices a and b share one fake central store, and a has two kept copies (two things to look at). a clears the first entry and starts a run. While that run's POST is held, a clears the second. The run resolves with end 'ok' and newWork true, and a's pendingClears answers exactly the second entry's key. Red at the base: newWork is false.
    - b's next run reads lookAt 1, because only the first Clear has reached the store.
    - a's next run (the follow-up) resolves with end 'ok' and newWork false, and pendingClears answers []. b's next run then reads lookAt 0.
    - The existing tests pass unchanged. Among them is the DeviceState.events.test.jsx test "a store change during a run starts no debounce; the run's own end follows it with one debounced run when it left something unsent".
  </behavior>
  <action>
Before any edit, run `git rev-parse HEAD` and write the hash in the SUMMARY as PYH_BASE. The scope check in Task 2 uses that literal hash where its command says PYH_BASE. Read sync.js whole as it now stands. 261220-pyg has changed it and DeviceState.jsx since this plan was written, so find code by the names used here and keep every 261220-pyg change.

RED. In app/src/central/sync.test.js, in the describe 'newWork', add one test whose name contains bug-sync-clear-during-sync-waits. For example: "a Clear made while the run's send is out makes the run end with newWork true, and the next run sends it (bug-sync-clear-during-sync-waits)". It follows the bug row's steps and uses the file's own helpers (device, fakeCentral, posts, gate.holdNext):
- Put device a and device b on one fakeCentral. b saves standard.recipe and coconut.recipe, each spread with description 'From B', and runs. a saves both with description 'From A' and runs. Assert a's lookAt is 2. This is the clash of the test "a send that kept a copy is followed by a second pull..." made on two recipes.
- Take a's two entries from a.repository.lookAtEntries() as first and second, and clear first with a.repository.clearEntry.
- Note a.gate.count as mark. Hold a's next POST with a.gate.holdNext(1): a's first run already made the kept-only pull, so this run's requests are the pull and then the POST. Start a.engine.run without awaiting it. Wait with vi.waitFor until posts(a.gate, mark) has length 1. The gate logs a request before it holds it.
- While the POST is held, clear second.
- Release the POST. Assert that the run resolves matching { end: 'ok', newWork: true }. Use toMatchObject, so a field that 261220-pyg may have added to the run's answer does not matter. Assert that a.repository.pendingClears() answers [second.key].
- Run b once and assert that its lookAt is 1.
- Run a again; this is the follow-up the provider would start. Assert that it resolves matching { end: 'ok', newWork: false } and that pendingClears answers [].
- Run b again and assert that its lookAt is 0: both entries are cleared on every device.

Run the test alone against the base sync.js (first verify command). Expected: it fails on the newWork assertion (expected true, received false). The run read its pending clears once, before the second Clear, and newWork counts waiting changes only. Copy the failing assertion line into the SUMMARY under "Red". If the test passes at the base, or fails anywhere else, stop and report: the cause would not be what this plan says. Commit the test file alone with the message "test(261220-pyh): a Clear made while the send is out asks for the next run, failing".

GREEN, in app/src/central/sync.js, per the cause filed on the row:
- In execute, next to sentKeys, make a Set named sentClears. Right after the run reads repository.pendingClears(), add each kept id it answered to sentClears. The run sends every clear it read, because the send loop goes on until its copy of the clears is empty. Return sentClears from execute together with sentKeys.
- In settle, take sentClears along with sentKeys. In the end === 'ok' block that computes newWork, newWork is also true when repository.pendingClears() answers a kept id that is not in sentClears. Keep the waiting-change test as it is, and keep the block's catch. Above the block, put one plain comment line: a change or a Clear that this run did not send (one made while it ran) asks for one more run (bug-sync-clear-during-sync-waits).
- In runOnce, the two settle calls made without a run (tooOld and busy) pass sentClears: new Set() next to sentKeys: new Set(), so every call gives settle the same shape. If 261220-pyg has reshaped those calls, give them the empty set the same way.
Nothing else in the engine changes. Only clears that this run did not send count, so a clear the store left pending asks for no run after the run that sent it, and no chain of runs can follow.

In app/src/ui/DeviceState.jsx, change words only, in the header comment. The sentence about a run that ends ok with a change it had not sent (followed by one debounced run, so a Save made during a run goes out) should name a Clear too: "a change or a Clear it had not sent" and "a Save or a Clear made during a run". Keep the rest of that sentence as 261220-pyg left it. No code in DeviceState.jsx changes, because its runner already schedules one debounced run when a run resolves with newWork true. If 261220-pyg has changed how the runner treats newWork, confirm that the DeviceState.events.test.jsx test named in the behavior still passes. If it does not, stop and report rather than re-plumbing the provider.

Record the interpretation of "the next one started at once" from the objective in the SUMMARY. Run the test file and the provider suites (verify). Commit sync.js and DeviceState.jsx with the message "fix(261220-pyh): a Clear made during a run is sent by the next run, with no later event".
  </action>
  <verify>
    <automated>npm --prefix app test -- src/central/sync.test.js -t "bug-sync-clear-during-sync-waits"</automated>
    <automated>test "$(grep -c -F 'bug-sync-clear-during-sync-waits' app/src/central/sync.test.js)" -ge 1   [HEAD=0 EXPECT>=1]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/central/sync.js | grep -c -F 'sentClears')" -ge 4   [HEAD=0 EXPECT>=4]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/central/sync.js | grep -c -F 'pendingClears()')" -ge 2   [HEAD=1 EXPECT>=2]</automated>
    <automated>test "$(grep -c -F 'a Clear' app/src/ui/DeviceState.jsx)" -ge 1   [HEAD=0 EXPECT>=1]</automated>
    <automated>npm --prefix app test -- src/central/sync.test.js src/ui/DeviceState.events.test.jsx src/ui/DeviceState.test.jsx</automated>
  </verify>
  <done>The new test failed on the base sync.js on its newWork assertion (recorded under "Red" in the SUMMARY, in a commit of its own) and passes after the fix. sync.test.js, DeviceState.events.test.jsx and DeviceState.test.jsx pass. The DeviceState.jsx diff is the one comment sentence. Two commits: the red test, then the fix.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The held list gets its own read sequence, so a Save in the same moment no longer drops it (bug-sync-held-line-stale-after-save-during-read)</name>
  <files>app/src/central/sync.test.js, app/src/central/sync.js</files>
  <precondition>Task 1's fix commit is in the tree and git status shows no change under app/.</precondition>
  <read_first>
    - app/src/central/sync.js: the comment and declarations of readSeq and deviceSeq, readCounts, reread, recountOnChange, settle's readCounts call and applyHeld
    - app/src/central/sync.test.js lines 814-848 (how a test wraps a repository method) and 1336-1430
    - .planning/phases/17-changes-travel-between-the-devices/17-REVIEW.md lines 48-76 (WR-01)
  </read_first>
  <behavior>
    - The setup: a pen in this tab holds another device's change to V1, so held is [versions:V1]. The pen closes, and a read of the held list starts. While that read is out, this tab saves a batch of coconut, and the Save's counts-only recount lands waiting 1. The read is then let go. Held reads [] and waiting stays 1. This holds for each of three readers: applyHeld (a pen's close), run (settle at a run's end) and reread (what another tab's ran message calls). Red at the base: held keeps the V1 entry in all three.
    - Every existing test in sync.test.js passes unchanged, among them the four in 'the held list in the snapshot (261218-t4l)' and "a run that ends busy while the first re-read is in flight does not drop the stored failed state that read found (plan 17-13)".
  </behavior>
  <action>
RED. In app/src/central/sync.test.js, in the describe 'the held list in the snapshot (261218-t4l)', add one it.each over the three readers. Each case's name contains bug-sync-held-line-stale-after-save-during-read, for example "a held read that is out while this tab saves still lands its list: %s (bug-sync-held-line-stale-after-save-during-read)". The three cases and how each starts its read:
- 'a pen close': a.engine.applyHeld()
- "a run's end": a.engine.run('ends the hold')
- "another tab's ran message": a.engine.reread(), which is what takeRan calls

Every case has the same setup as the test "applyHeld after the pen closes empties held and posts ran with the recipe it applied":
- a set pens holding `versions:` plus V1.id;
- a = device(central, { openPens: () => [...pens] });
- b saves titled(V1, 'From B') and runs, then a runs;
- assert that heldKeys(a.engine) is [versions:V1].

Then:
1. Clear pens.
2. Wrap a.repository.heldBehindDrafts the way the test "a device at cursor 39..." wraps applyPulled. The first call after the wrap counts itself, waits for a gate promise that the test opens, then answers the original read with the arguments it was given. Later calls go straight to the original.
3. Start the case's read without awaiting it. Wait with vi.waitFor until the wrapper has been called once.
4. In this tab, save another record: a.repository.saveBatch(tasted(B1, 'Saved in the same moment')). B1 is a batch of coconut, which neither holds V1 nor is held by it. The bug row's own example is a batch saved as the hold ends.
5. Wait with vi.waitFor until a.engine.getState().waiting is 1, so the Save's counts-only recount has landed.
6. Open the gate and await the read.
7. Assert that a.engine.getState().held is [] and waiting is still 1.

Run the new cases alone against the current sync.js (first verify command). Expected: all three fail on the held assertion, receiving the versions:V1 entry. The Save's recount took a newer readSeq, so the held read answered null (readCounts) or left held out of its patch (reread). Copy one failing line per case into the SUMMARY under "Red". If a case passes before the fix, or fails anywhere else, stop and report. Commit the test file alone with the message "test(261220-pyh): a held read that is out while this tab saves still lands its list, failing".

GREEN, in app/src/central/sync.js, per 17-REVIEW.md WR-01's fix:
- Next to readSeq and deviceSeq, declare a third number, heldSeq, for the held list. Change the comment above them to say there are three: the counts, the held list and the device row each have their own number, so a newer read of one part never drops an older read of another. Add that a counts-only recount after a store change of this tab no longer throws away a held read that is out (bug-sync-held-line-stale-after-save-during-read).
- readCounts: take the counts' number from readSeq as now. Only when withHeld, also take the held list's number from heldSeq. After the reads, the answer carries waiting and lookAt only when the counts' number is still the latest readSeq. It carries held only when withHeld and the held number is still the latest heldSeq. When neither part stands, it answers null, as now. Check that each caller, as it stands after 261220-pyg, takes a partial answer as it is: settle spreads it into its patch, applyHeld builds its patch from it and compares held afterwards, and recountOnChange sets it.
- reread: take a held number from heldSeq next to mine and mineDevice. The patch carries held when that number is still the latest heldSeq, apart from waiting and lookAt, which stay under readSeq.
- readCounts' doc comment: say the same in plain words. A read that a later read of the same part has overtaken is dropped, part by part. A store change of this tab re-counts with no held read and leaves the held list, and any held read that is out, as they stand.
Leave alone what 17-REVIEW.md WR-02 names (one failed held read drops the counts). The audit found it reachable only under a store fault (claim C2), it is not filed as a row, and it is not this item.

Run the new cases, then the suites that use the engine, then the full suite once (verify). If a test outside those suites fails, run that file alone once. If it passes alone, record it in the SUMMARY as an intermittent failure with its name. If it fails alone, stop and report. Commit sync.js with the message "fix(261220-pyh): a store change no longer drops a held read that is out".

Write the SUMMARY:
- PYH_BASE;
- the Red lines of both tasks;
- sync.test.js's test count before (at PYH_BASE) and after (four more: one, plus three cases);
- the full suite's file and test counts;
- the scope check;
- the interpretation of item 1 from the objective;
- what was left as it is: WR-02 (C2), the narrow window in settle (the C6 Save path) and the sibling items' rows;
- the note that no browser walk was run, so both rows stay device-unverified, and that the orchestrator closes the two rows on Mark's List.
Commit nothing in this step but the SUMMARY.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/central/sync.test.js -t "bug-sync-held-line-stale-after-save-during-read"</automated>
    <automated>test "$(grep -c -F 'bug-sync-held-line-stale-after-save-during-read' app/src/central/sync.test.js)" -ge 1   [HEAD=0 EXPECT>=1]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/central/sync.js | grep -c -F 'heldSeq')" -ge 4   [HEAD=0 EXPECT>=4]</automated>
    <automated>npm --prefix app test -- src/central/sync.test.js src/ui/DeviceState.events.test.jsx src/ui/DeviceState.test.jsx src/ui/Shell.sync.test.jsx src/ui/ThisDevicePage.test.jsx src/ui/useSyncNotice.test.jsx</automated>
    <automated>npm --prefix app test</automated>
    <automated>D="$(git diff --name-only PYH_BASE -- app)" && test "$D" = "$(printf 'app/src/central/sync.js\napp/src/central/sync.test.js\napp/src/ui/DeviceState.jsx')"</automated>
  </verify>
  <done>All three new cases failed on the base sync.js on the held assertion (recorded under "Red", in a commit of their own) and pass after the fix. The engine's six suites pass, and npm --prefix app test passes. Under app/, only sync.js, sync.test.js and DeviceState.jsx differ from PYH_BASE. The SUMMARY records every reading listed above.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| this device's store to the central store | A run sends a Clear for a kept row of this device; the store sets cleared_at, and every device's next pull drops the entry |
| tabs of one device | Every tab's engine reads the one IndexedDB of the origin, so a Clear or a Save in one tab is found by another tab's run; the held list and the counts are this tab's own snapshot |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-pyh-01 | Denial of service | settle's newWork in app/src/central/sync.js | low | mitigate | Only a pending Clear that this run did not send counts (sentClears is filled from the run's own pendingClears read), so a clear the store left pending asks for no further run and no chain of runs can follow; the Task 1 test asserts that the follow-up run resolves newWork false |
| T-pyh-02 | Tampering | readCounts and reread in app/src/central/sync.js (what the bar and This device say is held) | low | mitigate | heldSeq keeps the rule that a newer held read wins: a held read is dropped when a later held read has begun, so an old list never lands over a newer one; the counts keep readSeq, and the Task 2 test asserts that the later counts (waiting 1) stand over the overtaken read's |
| T-pyh-03 | Information disclosure | the follow-up run | low | accept | The Clear was already due to go with this device's next run; the fix changes when it is sent, not what. No request carries anything new, and the follow-up is one more same-origin request through client.js |
| T-pyh-SC | Tampering | npm/pip/cargo installs | low | accept | This plan installs no package. A worktree without app/node_modules symlinks the main checkout's, which app/package-lock.json pins |
</threat_model>

<verification>
- The Clear-during-send test failed on the base sync.js (newWork false) and passes after the fix. The follow-up run sends the second Clear, and device b reads nothing to look at.
- The three held-read cases failed on the base sync.js (held kept the V1 entry) and pass after the fix, with the later counts standing.
- The DeviceState.events.test.jsx test that pins the debounced follow-up after newWork passes unchanged.
- The engine's six suites pass, and npm --prefix app test passes.
- `git diff --name-only PYH_BASE -- app` lists only sync.js, sync.test.js and DeviceState.jsx, and the DeviceState.jsx change is one comment sentence.
</verification>

<success_criteria>
A Clear pressed while a sync is sending reaches every device through the run that the sync's own end asks for, with no tab switch, online event or Save needed. "1 change not shown" no longer stays after the hold ends when this tab saves a record in the same moment as the held read. Each fix has a test that failed before it.
</success_criteria>

<output>
Create `.planning/quick/261220-pyh-held-change-and-clear-timing-in-the-sync-engine-bug-sync-cle/261220-pyh-SUMMARY.md` when done.
</output>
