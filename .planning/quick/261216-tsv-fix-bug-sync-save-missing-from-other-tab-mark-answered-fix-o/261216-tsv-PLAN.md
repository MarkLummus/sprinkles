---
phase: quick-261216-tsv
plan: 01
quick_id: 261216-tsv
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/central/sync.js
  - app/src/central/sync.test.js
autonomous: true
requirements:
  - bug-sync-save-missing-from-other-tab

must_haves:
  truths:
    - "Before any edit under app/, the cause is confirmed twice. First, the walk's --two-tabs mode, run at the base commit in WebKit and Chrome, fails the line \"tab 2's list shows the name saved in tab 1\" with the detail \"tab 2's list kept the old name\", and passes \"tab 2's list shows the new name ... with no reload\" and \"with no request from tab 2\". Second, a scratch browser probe finds that tab 1's run after a Rename posts a bare {type:'ran'} with no applied key. Tab 2's list keeps the old name, but it shows the new name once a ran message carrying three empty lists is posted, and tab 2 makes no /api/ request at any point. If either check disagrees, the executor stops and reports, and no fix is written."
    - "The ran message of a run that sent any change (progress.sentChanges > 0) carries applied: { recipeIds, keptRecipeIds, heldRecipeIds }, ids only. The lists are empty when the run wrote nothing on this device. A run that sent nothing posts a bare { type: 'ran' }, as today, when it only set a record aside or changed the stored failed state. A run that did none of these posts nothing."
    - "When another tab's send-only run ends, this tab's engine raises applied.revision by one with all three lists empty. It also re-reads the counts and the device row, and makes no request. The Shell raises storeRevision, so the Notebook list, the recipe list, Ingredients, Search and the print sheet are read again from the device, and no page notice is said (no list names a recipe)."
    - "The tab that sent does not raise its own applied revision for a send-only run (unchanged: its patch.applied still follows acc.wrote only)."
    - "In WebKit and in Chrome, the walk's --two-tabs line \"tab 2's list shows the name saved in tab 1, \\\"Pineapple, walk two\\\"\" passes. Every --two-tabs line that passed at the base commit still passes. The only FAIL lines allowed are the two Cancel lines that belong to 261216-tsu (\"after Cancel in tab 2 the page shows B's change (sucrose 71 g)\" and \"and says \\\"Updated from another device.\\\"\"). If 261216-tsu is already in the base, the mode ends WALK PASS."
    - "Under app/ only app/src/central/sync.js and app/src/central/sync.test.js change. app/src/ui/DeviceState.jsx is read and not edited. No walk script, phase record or Mark's List row is touched."
  artifacts:
    - path: app/src/central/sync.js
      provides: "settle() posts the applied lists after a run that sent any change; the comment above the post says why"
      contains: "progress.sentChanges > 0"
    - path: app/src/central/sync.test.js
      provides: "the E27 two-tab test pins the send-only message with three empty lists, the other tab's revision rising with no request, and the sender's own revision unchanged"
      contains: "bug-sync-save-missing-from-other-tab"
  key_links:
    - from: app/src/central/sync.js
      to: app/src/central/sync.js
      via: "settle() channel.postMessage (lines 487-497) reaches the other tab's takeRan (lines 541-557), which raises applied only when message.applied is an object"
      pattern: "channel\\?\\.postMessage"
    - from: app/src/central/sync.js
      to: app/src/ui/Shell.jsx
      via: "sync.applied.revision rising raises storeRevision (Shell.jsx lines 392-399), pinned by Shell.sync.test.jsx 'sync.applied.revision rising re-renders a routed page through the outlet context, with no notice'"
      pattern: "appliedRevision > appliedSeenRef.current"
    - from: app/src/ui/Shell.jsx
      to: app/src/ui/NotebookPlace.jsx
      via: "Outlet context storeRevision; NotebookPlace's read effect depends on it (line 83)"
      pattern: "\\[storeRevision\\]"
    - from: app/src/ui/DeviceState.jsx
      to: app/src/central/sync.js
      via: "subscribeRan listener (DeviceState.jsx lines 176-178) starts a run only when this tab's last run ended busy and something waits; after the other tab's send nothing waits, so tab 2 makes no request"
      pattern: "runner.endedBusy\\(\\) && engine.getState\\(\\).waiting > 0"
---

<objective>
Fix bug-sync-save-missing-from-other-tab (Mark answered Fix). One device has two tabs open. A Save in tab 1 does not show in tab 2's lists until tab 2 reloads or pulls.

Cause, as Hicks read it and as this planner traced it in the code (not yet measured, so Task 1 confirms it first):
- A Rename in tab 1 writes the record and raises the repository's store-change signal. That signal has listeners only in the tab that wrote (repository.js, subscribeStoreChange).
- Tab 1's run then sends the change. applySent finds the store's answer equal to the stored body and writes no record (repository.js, the setBase(sentBody) branch near line 1256), so acc.wrote stays false.
- settle() therefore posts a bare { type: 'ran' } (sync.js lines 491-497).
- The other tab's takeRan raises applied only when the message carries lists (sync.js lines 545-555, pinned by the test 'a ran message with no lists re-reads and raises no applied revision'). So tab 2's applied.revision does not rise, the Shell does not raise storeRevision, and the Notebook list is never read again.

When the message does carry lists, the same chain already reaches tab 2's list in a real browser: the walk's line "tab 2's list shows the new name ... with no reload" passes at HEAD. The known gap is written down in 17-13-SUMMARY.md line 100.

The fix is in the sender, in settle() in app/src/central/sync.js. A run that sent any change carries the applied lists, which are empty when it wrote nothing here. Tab 2 then raises its revision and its lists are read again, with no notice and no request.

Why empty lists and not the sent recipes: useSyncNotice says "Updated from another device." for a recipe a list names. That would be false for a tab of the same device.

Why the receiver stays as it is: a bare ran (a failed-state change, a record set aside) still only re-reads, as pinned.

app/src/ui/DeviceState.jsx needs no edit. Its ran listener starts a run only when its last run ended busy and something waits, so tab 2 still makes no request. Task 1's probe and Task 3's walk prove this.

Scope: this row only. bug-p17-second-tab-keeps-old-offline-or-signin and bug-sync-save-waits-when-other-tab-run-ends-quiet are parked by Mark and stay unfixed: a Save made in tab 1 while offline still posts nothing, and that case is not touched. No walk line is weakened, skipped or edited. Item 261216-tsy alone edits a walk line.

Purpose: one of the five failing steps of 17-check.sh (sync-two-tabs, with the two Cancel lines owned by 261216-tsu).
Output: the confirmed cause, a failing then passing engine test, the fix in settle(), and the walk's --two-tabs output before and after in both engines.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@/Users/mark/Documents/projects/sprinkles/CLAUDE.md
@/Users/mark/Documents/projects/sprinkles/.claude/CLAUDE.md
@/Users/mark/Documents/projects/sprinkles/.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md
@/Users/mark/Documents/projects/sprinkles/app/src/central/sync.js
@/Users/mark/Documents/projects/sprinkles/app/src/ui/DeviceState.jsx

Read by line range only, as needed:
- app/src/central/sync.test.js lines 36-88 (fakeLocks, linkedChannels, fakeChannel), 556-618 (the bare ran after a failed or updating run and the applied lists after a pull: these stay as they are), 1230-1328 (the "another tab's run" describe: the twoTabs helper and the E27 test at 1250-1262 that this plan changes)
- app/src/ui/Shell.jsx lines 392-399 (applied.revision to storeRevision)
- app/src/ui/useSyncNotice.js (a revision with no list naming the recipe says nothing and reads nothing)
- app/src/store/repository.js lines 1178-1263 (applySent's result for an accepted send)
- .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs lines 440-488 (openDevice, joinPair), 586-616 (waitBar, openRecipe, renameRecipe), 644-666 (inEngine, the recipe constants), 926-1035 (the --two-tabs mode). The exports are at lines 79-87 and the export statements after them.
- .planning/phases/17-changes-travel-between-the-devices/17-check.sh lines 117-142 (WRANGLER, the build-central command)
- .planning/phases/17-changes-travel-between-the-devices/17-14-SUMMARY.md "Defects found" item 2

Interfaces the executor uses (already in the tree):
- From 17-sync-walk.mjs:
  - startEntry(label, dist, port), which returns an entry with .base
  - stopEntry(entry)
  - joinPair(browser, base), which returns { a, b }, each { context, page }
  - openRecipe(page, base, recipeId, versionId)
  - renameRecipe(page, name)
  - waitBar(page, words, timeout), which returns { ok, value }
  - poll(read, ok, timeout, interval), which returns { ok, value }
  - bodyText(page)
  - freePort(), sleep(ms), DIST, SYNC_LOCK_NAME
- The seed recipe the walk renames is 'pineapple', version 'pineapple-v1'.
- The engine's channel name is 'sprinkles-sync'. It is the same string as SYNC_LOCK_NAME, and sync.js line 19 names it.
- Playwright is at app/node_modules/playwright-core/index.mjs (webkit; chromium with { channel: 'chrome' }).
- The walk prints one line per check, "PASS <engine> <label>" or "FAIL <engine> <label> <detail>", and ends with "WALK PASS <n> checks" or "WALK FAIL <m> lines".
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Confirm the cause in both engines, then write the failing engine test</name>
  <files>app/src/central/sync.test.js</files>
  <precondition>app/node_modules/playwright-core/index.mjs and app/node_modules/.bin/wrangler exist in the tree the executor runs from, and Google Chrome is installed. If a worktree has no app/node_modules, symlink it to /Users/mark/Documents/projects/sprinkles/app/node_modules. That path is gitignored; install nothing and commit nothing for it. Precedent: 261216-fwl SUMMARY.</precondition>
  <behavior>
    - The E27 test in describe "another tab's run: the ran message and its receipt (plan 17-13)" (sync.test.js lines 1250-1262) is renamed to: "a run that only sent posts ran with the three lists, all empty; the other tab re-reads, raises applied with them and makes no request; this tab's own applied stays (E27, bug-sync-save-missing-from-other-tab)".
    - Its message expectation becomes: channelA.posted equals one message, { type: 'ran', applied: { recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] } }.
    - New assertion: tabB's applied.revision reaches 1 (vi.waitFor), and tabB's applied equals { revision: 1, recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] }.
    - New assertion: a.engine's own applied.revision is still 0.
    - Kept assertions: tabB's waiting drops to 0, lastSentAt is 1_000_000, requests equals [].
    - At the base commit's sync.js this test FAILS on the posted message. Every other test in the file still passes (59 of 60).
  </behavior>
  <action>
    First record the base commit, before any edit, as BASE (git rev-parse HEAD), and write it in the SUMMARY. Task 2's diff gate is pinned to it.

    Make a scratch folder of your own for everything this plan runs. Use mktemp -d under $TMPDIR, with a tmp folder inside it, called $S below. Never use the repo, and never use a folder a sibling item's run might share. Run every walk and probe with TMPDIR set to $S/tmp: the walk keeps its sites under os.tmpdir()/sprinkles-17. Write the absolute path of $S in the SUMMARY.

    Step 1, the baseline walk at the base commit, before any edit:
    - Build the central build into $S/dist-central with the command in 17-check.sh: env SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-central" --emptyOutDir.
    - Run the --two-tabs mode once per engine, each in its own call so a run stays under the tool's ten minutes. Use TMPDIR="$S/tmp" PROBE_DIST="$S/dist-central" WRANGLER="<repo>/app/node_modules/.bin/wrangler" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --two-tabs --engine=webkit, then --engine=chrome.
    - Save the outputs as $S/two-tabs-before-webkit.txt and $S/two-tabs-before-chrome.txt. Both runs are expected to exit 1.
    - Expected in each engine:
      - FAIL "<engine> tab 2's list shows the name saved in tab 1, "Pineapple, walk two"", with the detail "tab 2's list kept the old name".
      - PASS for "<engine> tab 2's list shows the new name "Pineapple, walk one" with no reload", for "<engine> with no request from tab 2", and for "<engine> a Save in tab 1 is sent and tab 1 reads "Up to date"".
    - The two Cancel lines may fail as well; they belong to 261216-tsu.

    Step 2, the browser probe. It is a scratch script in $S. Do not commit it. Do not put it under the repo, the walk, or the phase folder. It imports the walk helpers listed in the context and Playwright by absolute path. For each engine (WebKit, then Chrome through channel 'chrome'):
    - Start an entry with startEntry on a freePort over DIST and launch the browser.
    - Call joinPair. Open tab 1, a.page, on the pineapple recipe with openRecipe. Open tab 2 as a second page of a.context at base + '/notebook' and wait for '.shell'.
    - Wait for both bars to read "Up to date" (waitBar, 20 s), then sleep 1.5 s so tab 2's own open run has ended.
    - In tab 2, through page.evaluate, open a BroadcastChannel named 'sprinkles-sync' and push each message's data into a window array. With page.on('request'), count tab 2's requests whose path starts with /api/ from this point on.
    - In tab 1, call renameRecipe with "Pineapple, probe one". Wait for tab 1's bar to read "Up to date", then sleep 2.5 s.
    - Print, as PROBE lines, the messages tab 2 heard (JSON), whether tab 2's bodyText holds the new name, and tab 2's request count.
    - Then, from tab 1's page, post through a new BroadcastChannel('sprinkles-sync') the message { type: 'ran', applied: { recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] } } and close that channel. This is the message the fix will make the engine post.
    - Poll tab 2's bodyText for the new name for 5 s. Print whether it shows, and tab 2's request count again.
    - Close the browser and stop the entry, also on an error.
    - The script ends with the line PROBE CONFIRMED when all of the following hold in both engines:
      - tab 2 heard at least one message, and every message was a ran with no applied key;
      - the list lacked the new name before the posted message and showed it after;
      - tab 2 made 0 /api/ requests throughout.
    - Otherwise it ends with PROBE DIFFERENT and the first condition that did not hold.
    - Save its output as $S/probe.txt.

    Stop rule: stop and report, and write no fix and no test, if any of these happens:
    - Step 1 does not read as expected: the Save line passes, it fails with another detail, "a Save in tab 1 is sent" fails, or the B-change list line fails.
    - The probe prints PROBE DIFFERENT.
    In the SUMMARY, quote the FAIL lines and the PROBE lines verbatim and name what differed. Under the project notes the cause is one reader's reading, and this plan does not guess a second one.

    Step 3, the RED test. Only after both confirmations hold, change the E27 test as described in behavior. Touch only that test. Leave these unchanged:
    - 'a ran message with no lists re-reads and raises no applied revision' (lines 1279-1288): the receiver rule stands.
    - The bare-ran expectations at lines 567, 596 and 1294: failed or updating runs that sent nothing.
    - The pull's applied lists at lines 614 and 1273.
    Run the file and confirm that the changed test fails on the posted message and that the other 59 pass. Commit the test alone as "test(261216-tsv): a send-only run's ran message carries the three lists, failing".
  </action>
  <verify>
    <automated>grep -c "PROBE CONFIRMED" "$S/probe.txt" [EXPECT==1]; grep -c "^FAIL webkit tab 2.s list shows the name saved in tab 1" "$S/two-tabs-before-webkit.txt" [EXPECT==1; 17-RECORD.md and 17-14-SUMMARY item 2 record it failing]; grep -c "^FAIL chrome tab 2.s list shows the name saved in tab 1" "$S/two-tabs-before-chrome.txt" [EXPECT==1]; grep -c "bug-sync-save-missing-from-other-tab" app/src/central/sync.test.js [HEAD=0 EXPECT==1]; (cd app && npx vitest run --project app src/central/sync.test.js); test $? -ne 0 [the run fails, with exactly 1 failed and 59 passed in its summary]</automated>
  </verify>
  <done>
    - Both baseline outputs and the probe output are saved in $S, and the probe ends PROBE CONFIRMED.
    - The E27 test is changed and committed.
    - Against the base sync.js it fails on the posted message, and the file's other 59 tests pass.
    - If the cause did not confirm, the SUMMARY holds the verbatim evidence, nothing under app/ is committed, and the executor has stopped.
  </done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: A run that sent any change posts the applied lists</name>
  <files>app/src/central/sync.js</files>
  <behavior>
    - The changed E27 test passes.
    - The bare-ran tests (an updating run with nothing waiting, a run that changed the failed state, the F3 test) still see { type: 'ran' }.
    - A pull still posts its lists.
    - A quiet run and a busy or signedOut run still post nothing (the toEqual([]) tests).
  </behavior>
  <action>
    In settle() in app/src/central/sync.js (lines 487-497), change only the shape of the message:
    - The message carries applied, the three lists from acc as ids, exactly as the existing branch builds them, when acc.wrote is true or progress.sentChanges is above 0.
    - It stays the bare { type: 'ran' } when the run posts for acc.touched or failedChanged alone.
    - The condition for posting at all is unchanged.
    - Keep the rule that this tab's own patch.applied rises on acc.wrote only (lines 478-485). Tab 1 already shows its own Save.
    - A tooBig or refused send counts too, since sentChanges includes them: the maker's Save is still on the device, and the other tab has not read it.

    Rewrite the comment above the post (lines 487-490) in plain words, so it no longer says a run that only sent carries no lists. It should say that a run that sent anything carries the three lists, empty when it wrote nothing on this device. The reason: the Save it sent was written in this tab, and the other tab's store-change signal never heard it, so the other tab's lists are read again with no notice and no request.

    Leave takeRan (lines 538-557) and its comment as they are. A bare ran still only re-reads.

    Change nothing else in the file. Do not touch app/src/ui/DeviceState.jsx. If a change outside this post looks needed, stop and report instead.

    Run:
    - sync.test.js;
    - the four UI files that read the engine's ran and applied: app/src/ui/DeviceState.events.test.jsx, app/src/ui/Shell.sync.test.jsx, app/src/ui/useSyncNotice.test.jsx and app/src/ui/EditRoute.syncNotice.test.jsx;
    - then the whole app project as 17-check.sh runs it: cd app && npx vitest run --project app.

    Commit as "fix(261216-tsv): a send-only run tells the other tabs to read their lists again".
  </action>
  <verify>
    <automated>cd app && npx vitest run --project app src/central/sync.test.js [EXPECT: 60 passed, 0 failed]; cd app && npx vitest run --project app src/ui/DeviceState.events.test.jsx src/ui/Shell.sync.test.jsx src/ui/useSyncNotice.test.jsx src/ui/EditRoute.syncNotice.test.jsx [EXPECT: all passed]; grep -c "toEqual(\[{ type: 'ran' }\])" app/src/central/sync.test.js [HEAD=4 EXPECT==3]; cd app && npx vitest run --project app [EXPECT: every file and test passed, 0 failed; 17-RECORD.md baseline 205 files and 6957 tests]; git diff --name-only "$BASE"..HEAD -- app [EXPECT exactly app/src/central/sync.js and app/src/central/sync.test.js; BASE is the commit Task 1 recorded]</automated>
  </verify>
  <done>
    - settle() posts the lists after any run that sent a change, and the bare ran stays for the other two cases.
    - The comment says why.
    - sync.test.js passes 60 of 60, the four UI files pass, and the whole app project passes.
    - Under app/ only the two named files changed.
  </done>
</task>

<task type="auto">
  <name>Task 3: The walk's --two-tabs mode after the fix, in WebKit and Chrome</name>
  <files>$S/two-tabs-after-webkit.txt, $S/two-tabs-after-chrome.txt (scratch outputs outside the repo; no file under the repo changes)</files>
  <action>
    This task reads only; it edits and commits nothing under app/.

    Rebuild the central build from the fixed tree into $S/dist-central with the same command as Task 1. Run the --two-tabs mode per engine with the same environment, saving $S/two-tabs-after-webkit.txt and $S/two-tabs-after-chrome.txt.

    Acceptance in each engine:
    - The line "PASS <engine> tab 2's list shows the name saved in tab 1, "Pineapple, walk two"" is present.
    - Every PASS line of the matching before-file is also a PASS line of the after-file.
    - The only FAIL lines are "after Cancel in tab 2 the page shows B's change (sucrose 71 g)" and "and says "Updated from another device."". Both belong to 261216-tsu. If that item is already in the base, there is no FAIL line and the mode ends WALK PASS.
    - No line reads "walk threw".

    If the Save line still fails in either engine, or a line that passed before now fails, stop and report. Quote the FAIL lines verbatim, with the bar words the detail prints. Do not try a second fix, and do not edit the walk.

    In the SUMMARY:
    - Record both engines' last lines and every FAIL line verbatim, before and after.
    - Record the absolute path of $S.
    - Under "Open, not fixed (this row's scope)", say two things:
      - A recipe page open in tab 2 on the recipe saved in tab 1 is not read again by this fix. useSyncNotice reads a page again only when a list names its recipe, and naming it would say "Updated from another device.", which is false for a tab of the same device.
      - Tab 2's bar never reads "1 change waiting" between tab 1's Save and its send. The store-change signal stays per tab, and making tab 2 hear it would make tab 2 start runs of its own, against the walk's no-request rule. No walk line asserts this.
    - Note that the parked rows bug-p17-second-tab-keeps-old-offline-or-signin and bug-sync-save-waits-when-other-tab-run-ends-quiet are untouched. An offline Save in tab 1 still posts nothing.
    - Write nothing on Mark's List and edit no phase record. The orchestrator closes the bug row, and 261216-tsz updates 17-RECORD.md.
  </action>
  <verify>
    <automated>grep -c "^PASS webkit tab 2.s list shows the name saved in tab 1" "$S/two-tabs-after-webkit.txt" [EXPECT==1]; grep -c "^PASS chrome tab 2.s list shows the name saved in tab 1" "$S/two-tabs-after-chrome.txt" [EXPECT==1]; for E in webkit chrome; do test "$(grep '^FAIL' "$S/two-tabs-after-$E.txt" | grep -v "after Cancel in tab 2 the page shows B.s change" | grep -v 'and says "Updated from another device."' | wc -l | tr -d ' ')" = 0 || echo "UNEXPECTED FAIL $E"; done [EXPECT no UNEXPECTED line]; for E in webkit chrome; do grep '^PASS' "$S/two-tabs-before-$E.txt" | sort > "$S/p-before-$E"; grep '^PASS' "$S/two-tabs-after-$E.txt" | sort > "$S/p-after-$E"; test "$(comm -23 "$S/p-before-$E" "$S/p-after-$E" | wc -l | tr -d ' ')" = 0 || echo "LOST PASS $E"; done [EXPECT no LOST line]; git status --short -- app [EXPECT empty]</automated>
  </verify>
  <done>
    - In WebKit and in Chrome, the walk's Save line for tab 2's list passes, no line that passed before fails, and the only failures left are 261216-tsu's two Cancel lines (or none, if that item is in the base).
    - The SUMMARY holds the before and after lines verbatim and the two open observations.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| tab to tab (BroadcastChannel 'sprinkles-sync') | Same-origin tabs of one device; a ran message crosses here and makes the other tab re-read its device copy |
| scratch probe and walk to the local dev entry | Test-only; the probe and the walk reach the local dev entry and a local D1 only |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261216-tsv-01 | Information disclosure | settle() ran message (sync.js) | low | mitigate | The message gains only the three id lists, empty for a send-only run: no record body, name, opKey or identity. The E27 test pins the exact message with toEqual, so any extra field fails it. |
| T-261216-tsv-02 | Spoofing / Tampering | takeRan receiving a forged ran | low | accept | Only same-origin script can post on the channel, and it already holds the database. takeRan keeps only string ids (idsOf), makes no request and writes nothing; it is unchanged. |
| T-261216-tsv-03 | Denial of service | extra list re-reads in other tabs | low | accept | At most one message per run, and runs start only on events (D-13, no timer). A re-read is a local IndexedDB read through the repository with no request; it is the same path a pull already takes. |
| T-261216-tsv-04 | Tampering | scratch probe and walk runs | low | mitigate | The probe and the walk run with TMPDIR inside a scratch folder of their own, reach only the local dev entry through startEntry, and write nothing under app/. Nothing from them is committed, and there is no deploy, remote wrangler command or token. |
| T-261216-tsv-SC | Tampering | npm/pip/cargo installs | low | accept | No package is installed. A worktree's missing app/node_modules is a symlink to the main checkout's, and is gitignored. |
</threat_model>

<verification>
- Task 1's evidence confirms the cause in both engines before any fix: baseline walk FAIL lines, PROBE CONFIRMED, and the RED test.
- `cd app && npx vitest run --project app` passes with 0 failed.
- In both engines, the --two-tabs Save line for tab 2's list passes, and no previously passing line regresses.
- Under app/ the diff names only app/src/central/sync.js and app/src/central/sync.test.js.
</verification>

<success_criteria>
- A Save in tab 1, once tab 1's run has sent it, shows in tab 2's lists, with no reload, no request from tab 2 and no page notice. Proved by the walk's line in Playwright WebKit and Chrome.
- The sent-only ran message carries three empty lists. Every other message shape stays as pinned.
- Nothing parked is fixed, no walk line is changed, and no Mark's List step is taken.
</success_criteria>

<output>
Create `.planning/quick/261216-tsv-fix-bug-sync-save-missing-from-other-tab-mark-answered-fix-o/261216-tsv-SUMMARY.md` when done.
</output>
