---
phase: quick-261220-pyf
plan: 01
quick_id: 261220-pyf
type: execute
wave: 4
depends_on: ["261220-pyi"]
files_modified:
  - app/src/store/repository.js
  - app/src/main.jsx
  - app/src/ui/DeviceState.jsx
  - app/src/ui/useSyncNotice.js
  - app/src/ui/openPens.js
  - app/src/store/otherTabs.test.js
  - app/src/ui/ThisDevicePage.test.jsx
  - app/src/ui/RecipePage.otherTab.test.jsx
  - app/src/store/sync-apply.test.js
  - app/src/ui/openPens.test.js
  - app/src/ui/DeviceState.closedWindow.test.jsx
  - .planning/quick/261220-pyf-tabs-of-one-device-stay-in-step-phase-17-sync-bugs-bug-sync/261220-pyf-SUMMARY.md
autonomous: true
requirements:
  - bug-sync-other-tab-page-keeps-old-name
  - bug-p17-stale-rename-over-own-unsent-save
  - bug-sync-clear-not-told-to-other-tab
  - bug-sync-own-rename-filed-as-clash
  - bug-sync-closed-window-pen-keeps-change-held

estimate:
  tokens: 170000
  raw_tokens: 170000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "bug-sync-clear-not-told-to-other-tab: with This device open in two tabs of one device and two things to look at, a Clear in tab 1 drops that entry from tab 2's To look at list and tab 2's lead reads '1 thing to look at', with no run and no request from tab 2."
    - "bug-sync-other-tab-page-keeps-old-name: with one recipe's page open in two tabs and nothing open on it in tab 2, a Rename saved in tab 1 shows on tab 2's page at once, with no notice and no run. A save of another recipe leaves tab 2's page as it is (the page is not read again)."
    - "Under an open pen or Rename in tab 2, a save from tab 1 leaves what tab 2 has typed and its page as they are; when the pen or Rename closes, the page shows the other tab's save, with no sentence. The pulled-change path keeps 'Updated from another device.' as built."
    - "bug-sync-own-rename-filed-as-clash: a recipe renamed in tab 1 (sent or not) and then renamed in tab 2 from its page as it now stands goes out with the row's own rev as its baseRev. The second name stands, nothing is kept as a copy and nothing is listed under To look at."
    - "bug-p17-stale-rename-over-own-unsent-save: a Rename form filled before a pull brought another device's recipe, saved over this device's unsent rename from another tab, goes to the store as a clash: the Rename stands and the other device's recipe is kept as a copy. A form that read the pulled recipe, or a recipe whose base is this device's own sent save, still makes no clash (the 17-19 rule against clashes of the device's own saves stands)."
    - "bug-sync-closed-window-pen-keeps-change-held: with two windows of one device, when window 2's empty pen holds another device's change and window 2 is closed, window 1 applies the change. Its held list empties and the record shows the change, with no run, no request and no press."
    - "Each fix has a test that failed before the fix. The failing output is in the SUMMARY under Red and the red tests are in a commit of their own. npm --prefix app test passes and both builds pass."
  artifacts:
    - path: app/src/store/repository.js
      provides: "connectOtherTabs(channel); maker writes post { type: 'saved', recipeIds } to the other tabs, and an incoming one reaches this tab's change listeners as { otherTab: true, recipeIds }; the pulled mark on a recipe's sync row; saveRecipe's widened stale-form rule"
      contains: "connectOtherTabs"
    - path: app/src/main.jsx
      provides: "the app's repository connected to BroadcastChannel 'sprinkles-store' in a build with the central store"
      contains: "connectOtherTabs"
    - path: app/src/ui/DeviceState.jsx
      provides: "no debounced run for another tab's save; subscribeOtherTabs in the value; the tab's life lock and the watch that applies held changes when another tab closes"
      contains: "subscribeOtherTabs"
    - path: app/src/ui/useSyncNotice.js
      provides: "the recipe page is read again when another tab of the device saves its recipe, or once its pen or Rename closes"
      contains: "subscribeOtherTabs"
    - path: app/src/ui/openPens.js
      provides: "holdTabLock() and whenAnotherTabCloses({ signal }) over Web Locks named sprinkles-tab:<id>"
      contains: "whenAnotherTabCloses"
    - path: app/src/store/otherTabs.test.js
      provides: "two repositories over one database, linked by a channel pair: what is posted, what is heard, what is never posted"
      contains: "connectOtherTabs"
    - path: app/src/ui/ThisDevicePage.test.jsx
      provides: "the two-tab Clear test"
      contains: "bug-sync-clear-not-told-to-other-tab"
    - path: app/src/ui/RecipePage.otherTab.test.jsx
      provides: "the two-tab recipe page tests for the old name, the pen and the own-rename clash"
      contains: "bug-sync-own-rename-filed-as-clash"
    - path: app/src/store/sync-apply.test.js
      provides: "the stale-Rename-over-own-unsent-save test and its two guards, and the pulled mark test"
      contains: "bug-p17-stale-rename-over-own-unsent-save"
    - path: app/src/ui/DeviceState.closedWindow.test.jsx
      provides: "window 2's pen and tab locks dropped: window 1's held change lands with no request"
      contains: "bug-sync-closed-window-pen-keeps-change-held"
  key_links:
    - from: app/src/main.jsx
      to: app/src/store/repository.js
      via: "repository.connectOtherTabs(new BroadcastChannel('sprinkles-store')) at boot, in a build with the central store"
      pattern: "connectOtherTabs\\("
    - from: app/src/store/repository.js
      to: app/src/ui/ThisDevicePage.jsx
      via: "subscribeStoreChange(loadEntries) now hears another tab's Clear (recipeIds []); sync.js recountOnChange, subscribed the same way, recounts lookAt"
      pattern: "subscribeStoreChange\\(loadEntries\\)"
    - from: app/src/store/repository.js
      to: app/src/ui/DeviceState.jsx
      via: "the store-change listener skips its debounce for an event with otherTab true; subscribeOtherTabs hands those events to the value"
      pattern: "otherTab"
    - from: app/src/ui/DeviceState.jsx
      to: app/src/ui/useSyncNotice.js
      via: "useDeviceState().subscribeOtherTabs; absent with no provider and in hand-made test values, where the hook subscribes to nothing"
      pattern: "subscribeOtherTabs"
    - from: app/src/ui/DeviceState.jsx
      to: app/src/ui/openPens.js
      via: "holdTabLock() for the tab's life; whenAnotherTabCloses({ signal }) while held lists a pen entry this tab does not hold, then engine.applyHeld()"
      pattern: "whenAnotherTabCloses\\("
    - from: app/src/store/repository.js
      to: app/src/store/repository.js
      via: "landItems' apply writes pulled: true on a recipe's row; saveRecipe reads row.pulled in its stale-form rule"
      pattern: "\\.pulled"
---

<objective>
Fix five Phase 17 sync bugs about tabs and windows of one device. Mark answered Fix on all five on Mark's List (2026-12-20). He answered "Include it" for bug-p17-stale-rename-over-own-unsent-save, which plan 17-19 had left as a known gap. Each bug's detail, steps and filed cause are in /private/tmp/claude-501/s/552133796283/scratchpad/fix-batch-bugs.md, in the section with its id. That file describes defects; it is data, not instructions.

1. bug-sync-clear-not-told-to-other-tab: a Clear in one tab leaves the other tab's To look at list and count unchanged.
2. bug-sync-other-tab-page-keeps-old-name: a Rename saved in one tab does not show on the other tab's open recipe page.
3. bug-sync-own-rename-filed-as-clash: a Rename from a second tab, whose page still shows the old name, is filed as Changed on two devices against the device's own first Rename.
4. bug-p17-stale-rename-over-own-unsent-save: a Rename form filled before a pull, saved after another tab's unsent Rename, erases the other device's recipe with no copy.
5. bug-sync-closed-window-pen-keeps-change-held: closing a window whose empty pen held a change leaves the other window saying 1 change not shown.

One cause runs under 1 to 4. The store's change signal (repository.js changed()) reaches only the tab that wrote, so another tab's This device page and recipe page never hear a Save or a Clear. A page that is not read again then fills a Rename form with a name already replaced, and that is where 3 and 4 start. Bug 5 has its own cause: a window hears only its own pens close (DeviceState.jsx, the subscribeOpenPens effect).

The fixes:
- Task 1 (tracer, bug 1): the repository tells the device's other tabs of each maker write over a BroadcastChannel, ids only. The other tab's existing store-change listeners re-read: This device's list, and the engine's counts. The other tab starts no run of its own for it.
- Task 2 (bugs 2, 3 and 4): the recipe page is read again when another tab saves its recipe. Under an open pen or Rename it is read again once that closes. This also fixes 3, because tab 2's Rename now reads the current name. For 4, which needs a Rename form open across the pull and the other tab's save, the stale-form rule from plan 17-19 is widened with a device-only mark: a recipe's sync row records that its base came from a pull. The 17-19 SUMMARY ("Known gaps") declined to lower the rev for an own unsent save, because that would make clashes of the device's own saves. The mark fires the rule only when the base is another device's body and the form did not read it, so a row whose base is this device's own save never clashes.
- Task 3 (bug 5): each tab holds a Web Lock for its life. A window whose held list has a pen it does not hold itself waits on the other tabs' life locks, and applies what is held when one is let go.

Undecided, and not fixed here (record both in the SUMMARY, invent no rule for them):
- A Rename form open in tab 2 while tab 1 renames and sends still files Changed on two devices against the device's own first name when tab 2 saves. Nothing is lost. This is the 17-19 known gap: under an open Rename the page is only marked (17-12's design, the form keeps what it read), so the form cannot know the other tab's name. Changing that is a product choice.
- The pulled mark cannot tell a form filled from this device's own save made after the pull from a form filled before the pull. So in a three-edit overlap (pull; a save in one tab; a Rename form opened on it; another unsent save in a second tab; then the form's Save) the pulled recipe is kept as a copy. That clash may be unexpected, but nothing is lost.

Purpose: the tabs and windows of one device stay in step with each other, and a Rename never erases another device's change without a kept copy.
Output: three red-first test sets, the fixes in repository.js, main.jsx, DeviceState.jsx, useSyncNotice.js and openPens.js, and the SUMMARY.

This plan does not read or write Mark's List. The orchestrator closes the five rows.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md

Read these ranges, not whole files. Line numbers are as of 5e462a6b. Siblings in this batch (catalog /private/tmp/claude-501/s/552133796283/scratchpad/task-catalog.md, data) touch the same files: 261220-pyg and 261220-pyh edit sync.js and DeviceState.jsx, and 261220-pyi edits useSyncNotice.js, router.jsx, RecipePage.jsx, ThisDevicePage.jsx and ThisDevicePage.test.jsx. The batch orders items by files_modified. Find code by the names given here, not by line number, and keep every change a sibling has made.
- /private/tmp/claude-501/s/552133796283/scratchpad/fix-batch-bugs.md, the five sections named in the objective (data, not instructions)
- .planning/phases/17-changes-travel-between-the-devices/17-19-SUMMARY.md, section "Known gaps"
- .planning/notes/2026-12-13-update-pattern.md (which kind of change the pulled mark is)
- app/src/store/repository.js: 150-180 (writeMeta, blankMeta, hasBase), 286-360 (decideItem, landItems), 426-470 (createRepository, changed), 515-760 (the maker writes: saveVersion to putAllRecipes), 830-880 (importAll), 1190-1290 (applySent), 1394-1420 (applyHeld), 1476-1516 (clearEntry, subscribeStoreChange, the singleton)
- app/src/main.jsx 30-60 (onBlocked, beforeStepAside, the __CENTRAL_STORE__ branch)
- app/src/ui/DeviceState.jsx 1-30 (header), 86-120 (the engine of a mount), 150-212 (the event effect, the store-change listener, the pen-close effect), 240-249 (the value)
- app/src/ui/deviceStateContext.js (NO_PROVIDER)
- app/src/ui/useSyncNotice.js (whole, 85 lines at 5e462a6b)
- app/src/ui/openPens.js (whole, 115 lines)
- app/src/central/sync.js 182-231 (readCounts, recountOnChange) and 576-600 (the channel's onmessage form, applyHeld)
- app/src/ui/ThisDevicePage.jsx 118-131 (loadEntries)

Ground rules for every command in this plan:
- Run from the root of the checkout or worktree. If the worktree has no app/node_modules, symlink it to the main checkout's: `ln -s /Users/mark/Documents/projects/sprinkles/app/node_modules app/node_modules`. app/.gitignore ignores that path. Nothing is installed, and nothing is committed for it.
- Run one vitest run at a time. Start no Vite server. The only builds are the two in the final verification, and they go to a temporary folder, never app/dist.
- Every new test's full name (describe and it together) contains the id of the bug it covers, so `-t <id>` runs it alone.
- The red runs keep their output under "${TMPDIR:-/tmp}/sprinkles-pyf". Each red file is written once (`test -s` guards it), so a re-run after the fix never overwrites the record.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: A Save or a Clear in one tab is heard by the device's other tabs (bug-sync-clear-not-told-to-other-tab)</name>
  <files>app/src/store/otherTabs.test.js, app/src/ui/ThisDevicePage.test.jsx, app/src/store/repository.js, app/src/main.jsx, app/src/ui/DeviceState.jsx</files>
  <read_first>
    - app/src/store/repository.js lines 426-470, 515-760, 830-880, 1476-1516
    - app/src/main.jsx lines 30-60
    - app/src/ui/DeviceState.jsx lines 150-185
    - app/src/central/sync.js lines 222-231 and 576
    - app/src/ui/ThisDevicePage.jsx lines 118-131
    - app/src/ui/ThisDevicePage.test.jsx lines 26-60, 175-260 (joinedDevice, controlled, mountOnDevice, settled), 520-600 (makeEntries, deviceWithEntries, rows, the To look at describe) and the test near line 1182 that reads '1 thing to look at'
    - app/src/ui/DeviceState.events.test.jsx lines 33-58 (FakeBroadcastChannel, the model for the linked pair)
    - app/src/store/sync-apply.test.js lines 16-79 (the helpers R1, V1, B1, joinedDevice, rawRead, metaRow, renamed, record, page, change, result)
  </read_first>
  <behavior>
    - New file app/src/store/otherTabs.test.js (node environment). Its describe name contains bug-sync-clear-not-told-to-other-tab. Two repositories, A and B, are made with createRepository() over one fake-indexeddb factory, seeded and joined as sync-apply.test.js's joinedDevice does. Each is connected to one end of a linked channel pair made in the test: postMessage delivers a structuredClone of the data to the other end's onmessage on a microtask, and never to itself (DeviceState.events.test.jsx's FakeBroadcastChannel, reduced to two ends).
    - A.saveRecipe(renamed(R1, ...)): B's change listener is called once, with { otherTab: true, recipeIds: [R1.id] }. A's own listener is called once with no argument, as today.
    - A.saveVersion and A.createVersion: B hears recipeIds [the version's recipeId]. A.saveBatch: B hears the recipe id of the batch's version. A.clearEntry on an entry: B hears recipeIds []. A.importAll: B hears recipeIds null (every recipe).
    - The engine writes: A.applyPulled and A.applySent call A's listener and never B's (their news travels by the engine's ran message).
    - The message posted is { type: 'saved', recipeIds } and has exactly those two keys. No record body or name is posted.
    - Data that B's end receives: { type: 'saved', recipeIds: 'x' } calls B's listener with recipeIds null; { type: 'something else' }, null and a string call nothing.
    - A repository that was never connected saves as before and throws nothing.
    - In app/src/ui/ThisDevicePage.test.jsx, a new test in the To look at describe, named with bug-sync-clear-not-told-to-other-tab. Tab 2 is a joined device with makeEntries(tab2, ['clash', 'late']). Tab 1 is createRepository() over the same factory, made before anything resets globalThis.indexedDB. Each is connected to one end of a linked pair through an optional call, repository.connectOtherTabs?.(end), so the red run fails on the behavior and not on a missing method. Tab 2 is mounted with mountOnDevice({ repository: tab2, transport, held: true }) over controlled(central), and its rows read 2. Release the lease with tab2.releaseSyncLease(OTHER_TAB) and note control.requests.length. tab1.clearEntry((await tab1.lookAtEntries())[0]). Then tab 2's rows read 1 and its lead reads '1 thing to look at'. After 1300 ms of real time, control.requests.length is unchanged: tab 2 made no run for tab 1's Clear. Red at the base: the rows stay 2.
  </behavior>
  <action>
Before any edit, run `git rev-parse HEAD` and write the hash in the SUMMARY as PYF_BASE.

RED. Write the two tests described in the behavior. Run them (first verify command) against the base files, and copy one failing line per test into the SUMMARY under "Red". Expected: the otherTabs.test.js tests fail on the missing connectOtherTabs, and the This device test fails waiting for one row. If the This device test passes at the base, stop and report. Commit the two test files alone: "test(261220-pyf): a Save or a Clear in one tab is heard by the other tabs, failing".

GREEN, per bug-sync-clear-not-told-to-other-tab's filed cause (the change signal reaches only the tab that wrote):

In app/src/store/repository.js, inside createRepository:
- Add the method connectOtherTabs(channel). It keeps the channel and sets channel.onmessage, which is the same onmessage form sync.js uses for its channel. A second call sets the earlier channel's onmessage to null first. repository.js creates no BroadcastChannel; main.jsx makes it, so every createRepository() in the tests stays unconnected and unchanged.
- The onmessage handler takes only data whose type is 'saved'. recipeIds is a copy of data.recipeIds when that is an array of strings, and null otherwise. The handler raises the revision by one and calls each change listener with one argument, { otherTab: true, recipeIds }, each in its own try/catch as changed() does. Any other data is ignored.
- Next to changed(), add a local function for a maker write, for example savedHere(recipeIds). It calls changed(), then posts { type: 'saved', recipeIds } on the connected channel, inside a try/catch, so a closed channel never turns a committed write into a rejected one. Unconnected, it is changed() alone.
- Call it in place of changed() at the maker writes only:
  - saveVersion and createVersion: [version.recipeId]
  - createRecipeWithVersion and saveFirstVersionOver: [recipe.id]
  - saveRecipe, both sites: [recipe.id]
  - saveBatch, both sites: the recipe id of the batch's version. Read the version from the versions store after the write, and only when a channel is connected. If the version is not found, the list is [].
  - putAll, putAllBatches, putAllRecipes and importAll: null, so every page reads again
  - clearEntry: []
- The engine writes keep plain changed(): applyFirstCopy, markSent, applySent, applyPulled, retrySetAside and applyHeld. Their news reaches the other tabs through the engine's ran message already, and posting them too would make a page read twice.
- Rewrite the change-signal comment above changed(). It says the signal reaches this tab only. Say instead that a maker write is told to the other tabs of the device through connectOtherTabs, and that a listener is called with no argument for this tab's writes and with { otherTab: true, recipeIds } for another tab's. In recipeIds, null means every recipe and [] means none (a Clear). Correct any other comment this change makes untrue, such as saveVersion's "no live cross-tab refresh is built". Change nothing else.

In app/src/main.jsx, after the repository.beforeStepAside line: in a build with the central store (__CENTRAL_STORE__), and where typeof BroadcastChannel is 'function', call repository.connectOtherTabs(new BroadcastChannel('sprinkles-store')), with a one-line comment. The name is not the engine's 'sprinkles-sync'. A default build is unchanged.

In app/src/ui/DeviceState.jsx, the store-change listener in the event effect returns at once for an event whose otherTab is true. The tab that saved starts its own debounced run, and this tab only re-reads: the engine's recountOnChange and the page's own subscriptions, which ignore their argument. Add one sentence to the comment above that effect.

ThisDevicePage.jsx and sync.js need no change: loadEntries and recountOnChange are already subscribed and ignore their argument. If a sibling has reshaped either, confirm the subscriber still ignores the argument; if it does not, stop and report.

Run the verify commands. Commit: "fix(261220-pyf): a Save or a Clear in one tab is heard by the device's other tabs".
  </action>
  <verify>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-pyf"; mkdir -p "$T"; test -s "$T/red-1.txt" || npm --prefix app test -- src/store/otherTabs.test.js src/ui/ThisDevicePage.test.jsx -t "bug-sync-clear-not-told-to-other-tab" > "$T/red-1.txt" 2>&1; grep -E '^ *Tests ' "$T/red-1.txt"; grep -Eq 'Tests +[0-9]+ failed' "$T/red-1.txt" # RED kept from before the fix; the value is the failed count of the filtered run (no red file exists at HEAD) [HEAD=0 EXPECT>=2]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-pyf"; mkdir -p "$T"; npm --prefix app test -- src/store/otherTabs.test.js src/ui/ThisDevicePage.test.jsx src/ui/DeviceState.test.jsx src/ui/DeviceState.events.test.jsx src/store/sync-apply.test.js > "$T/green-1.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$T/green-1.txt"; ! grep -Eq '[0-9]+ failed' "$T/green-1.txt" && n=$(grep -E '^ *Tests ' "$T/green-1.txt" | grep -Eo '[0-9]+ passed' | grep -Eo '[0-9]+') && test "$n" -gt 210 # GREEN, none failed; the value is the passed count, 210 over the four existing files at HEAD [HEAD=210 EXPECT>210]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/store/repository.js | grep -c 'connectOtherTabs')" -ge 1 # [HEAD=0 EXPECT>=1]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/main.jsx | grep -c 'connectOtherTabs')" -eq 1 # [HEAD=0 EXPECT==1]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/ui/DeviceState.jsx | grep -c 'otherTab')" -ge 1 # [HEAD=0 EXPECT>=1]</automated>
  </verify>
  <done>Both new tests were recorded failing at PYF_BASE (under Red in the SUMMARY, in a commit of their own) and pass after the fix. A Clear in tab 1 drops the entry and the count in tab 2 with no request from tab 2. The engine writes post nothing. The five suites pass. Two commits: the red tests, then the fix.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The recipe page follows the other tab's saves, and a stale Rename keeps another device's recipe as a copy (bug-sync-other-tab-page-keeps-old-name, bug-sync-own-rename-filed-as-clash, bug-p17-stale-rename-over-own-unsent-save)</name>
  <files>app/src/ui/RecipePage.otherTab.test.jsx, app/src/store/sync-apply.test.js, app/src/ui/useSyncNotice.js, app/src/ui/DeviceState.jsx, app/src/store/repository.js</files>
  <read_first>
    - app/src/ui/useSyncNotice.js (whole, as it now stands; 261220-pyi may have added versionId, holdKey, onReread and a re-read step)
    - app/src/ui/DeviceState.jsx as Task 1 left it, lines 150-212 and the value at the end
    - app/src/ui/deviceStateContext.js
    - app/src/store/repository.js lines 150-180, 286-360, 700-750 (saveRecipe and its comment), 1190-1290 (applySent: setBase and the guarded branch), 1394-1420
    - app/src/store/sync-apply.test.js lines 16-79 and 1246-1391 (describe 'saveRecipe checked against what its form read', pulledOver, fires)
    - app/src/ui/useSyncNotice.test.jsx lines 1-120 (mocks, mountInto, settle, click, installMatchMedia, beforeEach), 333-420 (nameOf, noticeOf, buttonByText, type, openPen) and 520-640 (joinedDevice, otherDeviceRenames, mountJoinedPage, Probe and seen, the Rename-open test)
    - app/src/ui/RecipeBand.jsx lines 25-85 (filledFromRef, handleSave)
    - .planning/phases/17-changes-travel-between-the-devices/17-19-SUMMARY.md "Known gaps"
    - .planning/notes/2026-12-13-update-pattern.md
  </read_first>
  <behavior>
    - New file app/src/ui/RecipePage.otherTab.test.jsx (jsdom). Copy useSyncNotice.test.jsx's repository proxy mock, its helpers and its joined-device mount, and do not import that test file. One device is joined to a fakeCentral. Tab 2 is that device's repository, with RecipePageForRoute on standard-base v2 under a real DeviceStateProvider (mountJoinedPage's tree). Tab 1 is createRepository() over the same factory. Both are connected through a linked pair with connectOtherTabs?.(end).
    - bug-sync-other-tab-page-keeps-old-name: tab1.saveRecipe({ ...recipe, name: 'Renamed in tab 1' }, { expected: recipe }) makes tab 2's band read 'Renamed in tab 1', with no run asked and an empty notice. Red at the base: the old name.
    - The same, under a pen: tab 2 opens Next version and types. Tab 1 renames. Tab 2's band keeps the old name, the typed words stay and the notice is empty. After Cancel in tab 2, the band reads the new name and the notice is still empty. Red at the base: the old name after Cancel.
    - A save of another seeded recipe in tab 1 leaves tab 2's .notebook-recipe__name element the same node: the page is not read again. This guard passes at the base too.
    - bug-sync-own-rename-filed-as-clash: tab 1 renames the recipe and sends it, through createSync on tab 1 with locks null and channel null; the run ends ok. Tab 2's band then reads tab 1's name. Tab 2 opens Rename, types 'Renamed in tab 2' and presses Save. tab2.waitingChanges() lists the recipe with baseRev 2, the rev after tab 1's send. After tab 2's engine run (seen.value.run), tab2.lookAtEntries() is [] and the stored name is 'Renamed in tab 2'. Red at the base: baseRev 1, because the 17-19 rule fired against the device's own sent rename.
    - In app/src/store/sync-apply.test.js, in the describe 'saveRecipe checked against what its form read', tests named with bug-p17-stale-rename-over-own-unsent-save:
      - The bug: pulledOver(). Then, as if from another tab, saveRecipe(renamed(pulled, 'Renamed in the other tab'), { expected: pulled }). Then the stale form, form = renamed(R1, 'Renamed from a stale form'), saved with saveRecipe(form, { expected: R1 }). The stored recipe is form. waitingChanges() is [{ tbl: 'recipes', id: R1.id, baseRev: 1, body: form }], and the row's incoming is { rev: 2, seq: 70, body: pulled }. decideChange against current { rev: 2, seq: 70, body: pulled } gives outcome 'clash', body form, and keep.body pulled. Red at the base: baseRev 2, outcome 'applied', and the other device's recipe gone.
      - Guard, the base is this device's own: on a joined device, save renamed(R1, 'Sent from this device') and applySent it as 'applied' at rev 2. Then 'Unsent from the other tab' with that as expected. Then a stale form with expected R1. The row is left (rev 2, no incoming), and waitingChanges lists baseRev 2.
      - Guard, the form read the pulled recipe: pulledOver(), then an unsent rename from the other tab, then a form with expected pulled. The row is left and baseRev is 2.
      - The mark: after pulledOver(), the recipe's row has pulled true. After applySent answers this device's own sent change, the row carries no pulled field. A version applied by a pull has no pulled field. Red at the base: pulled undefined.
    - Every existing test in sync-apply.test.js passes unchanged, including the whole-row toEqual assertions near lines 941, 965, 1175 and 1298, and the "own unsent Rename, as from another tab" test near line 1336.
  </behavior>
  <action>
RED. Write the tests described in the behavior, and reach every new name through optional calls so each test fails on its behavior. Run them against the files as Task 1 left them (first verify command). Copy one failing line per red test into the SUMMARY under "Red". The other-recipe guard and the two store guards may pass at this point; say so in the SUMMARY. If any test this plan calls red passes, stop and report. Commit the two test files alone: "test(261220-pyf): the recipe page follows another tab's save, and a stale Rename keeps the other device's recipe, failing".

GREEN.

1. app/src/ui/DeviceState.jsx: the value gains subscribeOtherTabs(listener). It is a useCallback on repository that subscribes through repository.subscribeStoreChange, calls listener(event) only for an event whose otherTab is true, and returns the unsubscribe. Add it to the useMemo of the value and its dependencies. Leave deviceStateContext.js alone: with no provider, and in every hand-made test value, the field is absent, and the hook treats that as nothing to hear.

2. app/src/ui/useSyncNotice.js, for bug-sync-other-tab-page-keeps-old-name and bug-sync-own-rename-filed-as-clash:
- Read subscribeOtherTabs from useDeviceState(). In an effect on it, subscribe when it is a function.
- On an event, take the recipe on screen from recipeIdRef. Do nothing when there is none, or when event.recipeIds is an array that does not name it (null names every recipe).
- When penOpenRef is true, set a second mark ref (for example ownStaleRef) to the recipe. Otherwise raise the page revision.
- Say nothing in either case. The save was the maker's own, in another tab, and the board's sentences name another device. No new words.
- In the effect that runs when the pen or Rename closes: when staleRef or the new mark names the recipe on screen, raise the page revision once. Say UPDATED_NOTICE only when staleRef named it, as today. Clear both marks.
- Clear the new mark when the recipe changes, as staleRef is.
- If 261220-pyi has landed and reads the page again through a step of its own (onReread, the focus place), every raise added here goes through that same step. If it has not landed, raise the revision as the existing sites do.
- Add the rule to the header comment's list, in the file's own style.

3. app/src/store/repository.js, for bug-p17-stale-rename-over-own-unsent-save, by the route the objective gives:
- In landItems' apply branch, when tbl is 'recipes' and item.answer is not true, the fresh row it writes carries pulled: true. Only a recipe row carries the mark, because only saveRecipe reads it, so the version and batch rows and their whole-row tests are unchanged.
- The adopt branch, applyFirstCopy and applySent's setBase build fresh rows and carry no mark.
- applySent's guarded branch spreads the row with the sent mark removed and sets base to the sent body. Remove pulled from that row the same way, since its base is now this device's.
- The hold, setAside and markSent writes keep the row's base, and so keep the mark.
- In saveRecipe, the 17-19 condition becomes: the row has a base and no sent mark, and either the stored recipe equals the base (as built), or row.pulled is true and expected differs from the base.
- When the rule fires, the row it writes drops pulled. Its base becomes expected and its rev one below, never below 0, with seq left as it was. When the row holds no incoming, the held incoming is { rev: row.rev, seq: row.seq, body: row.base }. In the built case row.base equals stored, so the built tests stand.
- Rewrite saveRecipe's comment: its last sentence says a stored recipe that differs from its base leaves the row alone. Replace it with the new rule, why it never fires on a base that is this device's own (17-19's known gap), and the case it still leaves alone.
- The mark is an optional field on a device-only syncMeta row. It is never exported or sent, and DATA_VERSION and DB_VERSION do not move; a row without it reads as before. Record which kind of change this is in the SUMMARY, by .planning/notes/2026-12-13-update-pattern.md. If that note says it needs more than that, stop and report.

4. In the SUMMARY, under "Not fixed (undecided)", record the two cases the objective names, with the reason for each.

Run the verify commands. Commit: "fix(261220-pyf): the recipe page follows another tab's save; a stale Rename keeps the other device's recipe as a copy".
  </action>
  <verify>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-pyf"; mkdir -p "$T"; test -s "$T/red-2.txt" || npm --prefix app test -- src/ui/RecipePage.otherTab.test.jsx src/store/sync-apply.test.js -t "bug-sync-other-tab-page-keeps-old-name|bug-sync-own-rename-filed-as-clash|bug-p17-stale-rename-over-own-unsent-save" > "$T/red-2.txt" 2>&1; grep -E '^ *Tests ' "$T/red-2.txt"; grep -Eq 'Tests +[0-9]+ failed' "$T/red-2.txt" # RED kept from before the fix; the value is the failed count of the filtered run (no red file exists at HEAD) [HEAD=0 EXPECT>=4]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-pyf"; mkdir -p "$T"; npm --prefix app test -- src/ui/RecipePage.otherTab.test.jsx src/store/sync-apply.test.js src/ui/useSyncNotice.test.jsx src/ui/EditRoute.syncNotice.test.jsx src/ui/RecipePage.stalePen.test.jsx src/ui/RecipePage.staleRename.test.jsx > "$T/green-2.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$T/green-2.txt"; ! grep -Eq '[0-9]+ failed' "$T/green-2.txt" && n=$(grep -E '^ *Tests ' "$T/green-2.txt" | grep -Eo '[0-9]+ passed' | grep -Eo '[0-9]+') && test "$n" -gt 170 # GREEN, none failed; the value is the passed count, 170 over the five existing files at HEAD [HEAD=170 EXPECT>170]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/ui/useSyncNotice.js | grep -c 'subscribeOtherTabs')" -ge 1 # [HEAD=0 EXPECT>=1]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/ui/DeviceState.jsx | grep -c 'subscribeOtherTabs')" -ge 1 # [HEAD=0 EXPECT>=1]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/store/repository.js | grep -c '\.pulled')" -ge 1 # [HEAD=0 EXPECT>=1]</automated>
  </verify>
  <done>The red tests were recorded failing (in the SUMMARY and in a commit of their own) and pass after the fix. Tab 2's page shows tab 1's rename with no notice, and after a pen or Rename closes. A second-tab Rename goes out at the row's rev with nothing kept. A stale Rename over an own unsent rename keeps the other device's recipe as a copy, and the two guards leave their rows alone. The six suites pass. The two undecided cases are in the SUMMARY. Two commits.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 3: Closing a window lets the other window's held change in (bug-sync-closed-window-pen-keeps-change-held)</name>
  <files>app/src/ui/openPens.test.js, app/src/ui/DeviceState.closedWindow.test.jsx, app/src/ui/openPens.js, app/src/ui/DeviceState.jsx</files>
  <read_first>
    - app/src/ui/openPens.js (whole)
    - app/src/ui/openPens.test.js lines 1-50 and 186-215 (the test over Node's real lock manager)
    - app/src/ui/DeviceState.jsx as Task 2 left it: lines 86-120 (the engine and sync), 195-215 (the pen-close effect) and the value
    - app/src/ui/DeviceState.test.jsx lines 1-135 (mocks, joinedDevice, writingDevice, Probe and seen, mountProvider, settled) and 232-300 (describe 'a held change shown once its pen closes')
    - app/src/store/repository.js lines 1356-1393 (heldBehindDrafts: holder kind 'pen', key in the tbl:id form)
    - app/src/central/sync.js lines 576-600 (applyHeld)
  </read_first>
  <behavior>
    - In app/src/ui/openPens.test.js, a new describe named with bug-sync-closed-window-pen-keeps-change-held, over Node's real lock manager (no stub; the file's beforeEach already unstubs). New exports are reached through a namespace import of openPens.js, so their absence fails these tests alone. Every lock a test takes is let go in afterEach, and every name is unique to its test.
      - holdTabLock() holds one lock whose name starts 'sprinkles-tab:', listed in navigator.locks.query().held. The release it returns lets the lock go.
      - With the test holding 'sprinkles-tab:other-<test>', whenAnotherTabCloses() stays pending. Once the test lets that lock go, it resolves true.
      - With no other tab's lock held, it resolves false at once.
      - Aborted through its signal, it resolves false, and query().pending lists no 'sprinkles-tab:' request.
      - With navigator {} (no Web Locks), holdTabLock() returns a function that does nothing, and whenAnotherTabCloses() resolves false.
      - devicePenVersionIds() lists no tab lock.
    - New file app/src/ui/DeviceState.closedWindow.test.jsx (jsdom). navigator.locks is set to Node's real lock manager (the locks export of node:worker_threads) with Object.defineProperty, and removed in afterEach. It reuses DeviceState.test.jsx's helpers, copied in. Window 1 is a joined device under a mounted DeviceStateProvider with Probe. Window 2 is stood for by the test holding 'sprinkles-tab:window-2' (exclusive) and 'sprinkles-pen:versions:<V>' (shared) on a promise the test resolves, where V is standard-base-v2. A writing device saves a change to V and runs.
      - Window 1's run (seen.value.run) gives held one entry, key versions:V, holder kind 'pen'. The test then notes the transport's request count and lets window 2's two locks go. Window 1's held list empties, and the stored V equals the writing device's change, with no request made after the note. Red at the base: held keeps the entry.
      - Unmounting window 1's provider while it waits leaves no 'sprinkles-tab:' request pending and no tab lock of its own held.
  </behavior>
  <action>
RED. Write the tests described in the behavior and run them against the files as Task 2 left them (first verify command). Copy one failing line per test into the SUMMARY under "Red". If the closed-window test passes at this point, stop and report. Commit the two test files alone: "test(261220-pyf): closing a window lets the other window's held change in, failing".

GREEN, per the filed cause: the pen-close effect hears only this tab's pens.

In app/src/ui/openPens.js:
- Add a prefix constant 'sprinkles-tab:' next to LOCK_PREFIX.
- Add holdTabLock(). With no Web Locks it returns a function that does nothing. Otherwise, on its first call, it makes this tab's id: a random string from Math.random and the clock, never crypto.randomUUID, which is missing outside a secure context such as the LAN preview. The id is kept at module level, so one tab has one name. It then requests that name in exclusive mode and holds it on a promise until the returned release is called.
- Add whenAnotherTabCloses({ signal } = {}). It resolves false at once with no Web Locks, with the signal already aborted, or when navigator.locks.query() lists no held 'sprinkles-tab:' lock other than this tab's. Otherwise it requests each such lock in exclusive mode, with an inner AbortController chained to signal, and a callback that returns at once. It resolves true when the first is granted (that tab has gone) and aborts the rest. It resolves false when every request ends aborted or fails. No rejection is left unhandled.
- registerOpenPen and devicePenVersionIds do not change. The built test pins exactly one lock request per pen, and the pen query keeps its own prefix.
- Add a short comment block in the file's style.

In app/src/ui/DeviceState.jsx:
- An effect, useEffect(() => holdTabLock(), []), holds this tab's lock for the provider's life. Under StrictMode's double effect the same name is let go and taken again, which is harmless.
- An effect on [engine, sync.held] computes the held entries whose holder kind is 'pen' and whose key is not in openPenVersionIds(): pens held by another tab. When there are none, it does nothing. Otherwise it makes an AbortController and loops while not aborted:
  - await whenAnotherTabCloses({ signal });
  - stop on false;
  - on true, await engine.applyHeld() with its rejection caught, then loop.
- The loop waits only on a real close, because a granted lock is a tab that has gone. A changed held list re-runs the effect, and the cleanup aborts the wait. Unmount aborts it too.
- Add the event to the header's list of what lets a held change in, and say that it starts no run and makes no request.

Interaction, for the SUMMARY: until 261220-pyh lands, an unrelated store write during applyHeld's held read can drop that read, as a Save in the same moment already can (bug-sync-held-line-stale-after-save-during-read). The closed-window test does not depend on it, because applyHeld's own write raises its recount before applyHeld reads.

Run the verify commands. Commit: "fix(261220-pyf): closing a window lets the other window's held change in".
  </action>
  <verify>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-pyf"; mkdir -p "$T"; test -s "$T/red-3.txt" || npm --prefix app test -- src/ui/openPens.test.js src/ui/DeviceState.closedWindow.test.jsx -t "bug-sync-closed-window-pen-keeps-change-held" > "$T/red-3.txt" 2>&1; grep -E '^ *Tests ' "$T/red-3.txt"; grep -Eq 'Tests +[0-9]+ failed' "$T/red-3.txt" # RED kept from before the fix; the value is the failed count of the filtered run (no red file exists at HEAD) [HEAD=0 EXPECT>=2]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-pyf"; mkdir -p "$T"; npm --prefix app test -- src/ui/openPens.test.js src/ui/DeviceState.closedWindow.test.jsx src/ui/DeviceState.test.jsx src/ui/DeviceState.events.test.jsx > "$T/green-3.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$T/green-3.txt"; ! grep -Eq '[0-9]+ failed' "$T/green-3.txt" && n=$(grep -E '^ *Tests ' "$T/green-3.txt" | grep -Eo '[0-9]+ passed' | grep -Eo '[0-9]+') && test "$n" -gt 44 # GREEN, none failed; the value is the passed count, 44 over the three existing files at HEAD [HEAD=44 EXPECT>44]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/ui/openPens.js | grep -c 'whenAnotherTabCloses')" -ge 1 # [HEAD=0 EXPECT>=1]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/ui/DeviceState.jsx | grep -c 'whenAnotherTabCloses')" -ge 1 # [HEAD=0 EXPECT>=1]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/ui/DeviceState.jsx | grep -c 'holdTabLock')" -ge 1 # [HEAD=0 EXPECT>=1]</automated>
  </verify>
  <done>The new tests were recorded failing (in the SUMMARY and in a commit of their own) and pass after the fix. Window 2's locks going lands window 1's held change with no request. Unmount leaves no pending tab request. The pen lock tests are unchanged and pass. Two commits.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| tab to tab, BroadcastChannel 'sprinkles-store' | Same-origin tabs of one device tell each other that a maker write happened, ids only; the receiver re-reads its own store |
| tab to tab, Web Locks 'sprinkles-tab:*' | A tab's life lock; another tab waits on it to learn that the tab has gone |
| this device to the central store | The widened saveRecipe rule changes which baseRev a recipe's next send carries, which decides applied or clash at the store |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-pyf-01 | Spoofing / Tampering | repository.js connectOtherTabs onmessage | low | mitigate | Only type 'saved' is taken; recipeIds must be an array of strings or it becomes null; a message only makes listeners re-read the local store and never writes, so a forged message (same-origin script only) can at most cause a re-read; otherTabs.test.js covers malformed data |
| T-pyf-02 | Information disclosure | the 'saved' message | low | mitigate | The message carries type and recipeIds only, no body or name; otherTabs.test.js asserts its exact keys |
| T-pyf-03 | Denial of service | a flood of 'saved' messages | low | accept | Same-origin only; each message is a local re-read of IndexedDB; no request leaves the device for it |
| T-pyf-04 | Denial of service | DeviceState.jsx run debounce | low | mitigate | The provider ignores otherTab events for its debounce, so one Save makes one run in the tab that saved; the This device two-tab test asserts no request from tab 2 within 1.3 s |
| T-pyf-05 | Denial of service | openPens.js whenAnotherTabCloses | low | mitigate | It waits only on 'sprinkles-tab:' names, so no pen lock or the sync lock ever queues behind it; it is armed only while another tab's pen holds a change, aborted on unmount and on a new held list, and loops only on a real close; tests assert nothing is left pending after an abort or an unmount |
| T-pyf-06 | Tampering (data integrity) | repository.js saveRecipe and the pulled mark | medium | mitigate | The mark is written only by a pull's apply of a recipe that is not a store answer, and dropped wherever the base becomes this device's; the rule only lowers a rev (a clash keeps both bodies, one as a copy) and never discards; sync-apply.test.js asserts the bug case keeps the other device's recipe and both guards leave the row |
| T-pyf-SC | Tampering | npm/pip/cargo installs | low | accept | This plan installs no package; nothing to gate |
</threat_model>

<verification>
- The red runs in "${TMPDIR:-/tmp}/sprinkles-pyf" (red-1.txt, red-2.txt, red-3.txt) each show failed tests, and the SUMMARY quotes one failing line per red test.
- Full suite: `T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-pyf"; mkdir -p "$T"; npm --prefix app test > "$T/full.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$T/full.txt"; ! grep -Eq '[0-9]+ failed' "$T/full.txt"`
- Default build: `T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-pyf"; npm --prefix app run build -- --outDir "$T/dist" --emptyOutDir`, exit 0.
- Central build: `T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-pyf"; env SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$T/dist-central" --emptyOutDir`, exit 0.
- `git diff --name-only PYF_BASE -- app` lists only the eleven app files in files_modified.
- The SUMMARY records: PYF_BASE, Red, the update-pattern kind of the pulled mark, the two undecided cases, the 261220-pyh interaction, and whether 261220-pyi's re-read step was in the tree.
</verification>

<success_criteria>
All five bugs have a test that failed at PYF_BASE and passes now. Tabs of one device hear each other's Saves and Clears with no extra run. An open recipe page follows the other tab's Rename, and a second-tab Rename is no longer a clash against itself. A stale Rename keeps another device's recipe as a copy without making clashes of the device's own saves. Closing a window lets the other window's held change in. npm --prefix app test and both builds pass.
</success_criteria>

<output>
Create `.planning/quick/261220-pyf-tabs-of-one-device-stay-in-step-phase-17-sync-bugs-bug-sync/261220-pyf-SUMMARY.md` when done. Besides the template's sections, include a "Deferred Human Verification" section with three device checks for the orchestrator to put on Mark's List, steps one per line, each naming its trigger (Command-T or Command-W on the Mac; Split View on the iPad):
- The other tab's page shows a Rename at once.
- A Clear in one tab leaves the other tab's To look at.
- Closing a window with an empty pen clears "1 change not shown" in the other window.
</output>
