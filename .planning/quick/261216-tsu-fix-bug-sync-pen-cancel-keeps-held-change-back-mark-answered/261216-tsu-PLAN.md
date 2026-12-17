---
phase: quick-261216-tsu
plan: 01
quick_id: 261216-tsu
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/openPens.js
  - app/src/ui/openPens.test.js
  - .planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-lock-settle-probe.mjs
  - .planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-cancel-probe.mjs
  - .planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-SUMMARY.md
autonomous: true
requirements:
  - bug-sync-pen-cancel-keeps-held-change-back

estimate:
  tokens: 70000
  raw_tokens: 70000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "In Playwright WebKit and in Chrome (channel chrome), a sprinkles-pen lock asked for in shared mode is absent from navigator.locks.query()'s held list in every one of 200 rounds once its request's promise has settled, while a query issued in the same step as the release lists it. 261216-tsu-lock-settle-probe.mjs prints one LOCKS line per engine with both counts and its user agent, then LOCKS PASS. If any after-settle round lists the lock in either engine, the executor stops before any edit under app/src and reports the numbers."
    - "openPens.test.js has one new test over Node's own lock manager (globalThis.navigator.locks, no stub) whose name contains 'real lock manager'. It asserts the lock manager is real (query is a function, and the pen's lock is in query()'s held list while the pen is open), then closes the pen and asks devicePenVersionIds() in the same step: the id is absent. Run against the base openPens.js it fails on that last assertion (the closed pen still counts); after the fix all 14 tests of the file pass."
    - "devicePenVersionIds() waits, before it asks the lock manager for its list, for the request of every lock this tab has let go of to settle, then counts every listed sprinkles-pen lock as a pen. A lock another tab holds on the same version still counts: the existing test 'a lock another tab holds on the same version stays a pen while this tab's own is let go' passes unchanged."
    - "The two-device walk, on a switch-on build of the fixed tree: --pens ends WALK PASS in WebKit and in Chrome, with the line 'Cancel shows the other device's change (sucrose 71 g) with \"Updated from another device.\"' printed as PASS once per engine. --two-tabs prints PASS for 'after Cancel in tab 2 the page shows B's change (sucrose 71 g)' and for 'and says \"Updated from another device.\"' once per engine, and its only FAIL lines, if any, are the line 'tab 2's list shows the name saved in tab 1', which belongs to 261216-tsv."
    - "261216-tsu-cancel-probe.mjs probes Cancel on Rename and Cancel on the edit route (/notebook/:recipeId/:versionId/edit) with another device's change held under the open form. For each case and engine it prints whether the change was held before Cancel, then LANDED, LANDED-BY-RUN or STILL HELD six seconds after Cancel with no run asked for. It is run on a build of the base tree (expected STILL HELD for both cases in both engines) and on a build of the fixed tree (expected LANDED for both cases in both engines). Both runs' lines are in the SUMMARY."
    - "Under app/src only openPens.js and openPens.test.js change; no walk or check script under .planning/phases changes. npm --prefix app test passes with 213 files and 7168 tests (the base's 7167 plus the new test)."
  artifacts:
    - path: app/src/ui/openPens.js
      provides: "devicePenVersionIds waits for this tab's let-go lock requests to settle before it reads the lock list"
    - path: app/src/ui/openPens.test.js
      provides: "the closed-pen test over Node's real lock manager, failing on the base file and passing on the fix"
      contains: "real lock manager"
    - path: .planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-lock-settle-probe.mjs
      provides: "the measurement in Playwright WebKit and Chrome: a lock is off query() once its request has settled"
      contains: "LOCKS PASS"
    - path: .planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-cancel-probe.mjs
      provides: "the Rename and edit-route Cancel probe, two devices, both engines, through the walk's exported helpers"
      contains: "STILL HELD"
  key_links:
    - from: app/src/ui/DeviceState.jsx
      to: app/src/ui/openPens.js
      via: "the subscribeOpenPens listener (lines 204-212) calls engine.applyHeld() in the same step as a pen's unregister, which has just let go of the pen's lock"
      pattern: "if \\(closed\\) engine\\.applyHeld\\(\\)"
    - from: app/src/central/sync.js
      to: app/src/ui/openPens.js
      via: "guarded() (line 224) awaits openPens(), which DeviceState wires to devicePenVersionIds (line 100); a closed pen still counted makes applyHeld hold the change again"
      pattern: "await openPens\\(\\)"
    - from: app/src/router.jsx
      to: app/src/ui/openPens.js
      via: "the Next version pen and Rename share one registration (holding = penOpen || renaming, lines 91-98), let go after flushAllKeptDrafts; EditRoute.jsx lines 49-54 does the same for the edit route, so one fix covers the three Cancels"
      pattern: "flushAllKeptDrafts\\(\\)\\.then\\(unregister, unregister\\)"
---

<objective>
Fix bug-sync-pen-cancel-keeps-held-change-back (Mark answered Fix, major). After Cancel on a pen, another device's change that the pen held stays held until the next sync run. It is one of the five failing steps of `.planning/phases/17-changes-travel-between-the-devices/17-check.sh` (17-RECORD.md, "The five failing steps": `sync-pens` one line per engine, `sync-two-tabs` two of its three lines per engine). No walk line is weakened, skipped or edited.

Cause, traced by Bishop on 2026-12-16 with Node's own lock manager (17-HOLD.md lines 198-208): when a pen closes, its unregister lets go of the pen's Web Lock and tells the listeners in the same step. DeviceState's listener calls `engine.applyHeld()`, which reaches `devicePenVersionIds()` through `guarded()`. That asks `navigator.locks.query()` at once. The query still lists the pen's own lock. The request's promise settles before the query answers, so `forget` has already taken the entry out of `myLocks`, and the subtraction at lines 96-99 finds nothing to take off. The closed pen counts as open and applyHeld holds the change again.

Fix (one function's worth, one file): `devicePenVersionIds()` waits for the requests of the locks this tab has let go of to settle before it asks for the list. The subtraction then has nothing to do and goes.

Purpose: Cancel on a pen, on Rename and on the edit page is meant to show the held change at once (plan 17-09: "a pen that closes applies what it held"). Today the maker sees the old figure with "Up to date" on the bar until some later run.

Output: two probe scripts in this quick directory, one new test and the fix in app/src/ui, and the SUMMARY with every reading.

Planning-time observations (2026-12-16, at 636971bd; no repo file was edited):
- Node 24.21's lock manager, HEAD's openPens.js: a pen registered, its lock granted, then closed and asked about in the same step reads as open (`has` true); one tick later it reads closed. The test is therefore red at HEAD.
- The measurement the item asks for, made once by the planner in a Playwright-fulfilled page at `https://probe.test/` (a secure origin, which navigator.locks needs), 200 rounds per engine: Playwright WebKit (user agent Version/26.6) listed the let-go lock in 200 of 200 same-step queries and in 0 of 200 queries made after the request settled. Chrome 159 (channel chrome) gave the same counts. The executor repeats this measurement in Task 1. The planner's run does not stand in for it.
- Bishop's probe files are still on disk at `/private/tmp/claude-501/s/457082030324/scratchpad/probe3/`. `gap.test.js` is the shape of the missing test. `openPens.patched.js` is a candidate fix with every comment removed; the 13 existing tests pass against it. Read them if they are there, but never copy the patched file over the real one: the real file keeps its comments. If the folder is gone, this plan holds everything needed.
- openPens.test.js: 13 tests pass at HEAD. Full suite at HEAD: 213 files, 7167 tests (17-RECORD.md; no file under app/ changed since 6f40734a).
- Every sprinkles-pen lock in the app is asked for by holdLock, in shared mode. Nothing asks for an exclusive one, so a let-go request is granted and settles within a few tasks.
- The three Cancels share one release. The Next version pen and Rename use the same effect in app/src/router.jsx (lines 91-98, `holding = penOpen || renaming`). The edit route uses its own effect in app/src/ui/EditRoute.jsx (lines 49-54). Both call the unregister after `flushAllKeptDrafts()`.
- No seeded first version can open the edit route: each has a batch or a child version. The probe makes its own recipe on device A.
- Plan-time gates: no external API is integrated (Web Locks is a browser API), so the API coverage matrix does not apply. No schema or ORM file is touched. There is no phase section for the assumption-delta scan.

Out of scope, and not to be fixed here: the engine's `applyHeld` posts no `ran` message, so another tab is not told of a change a pen close lets in (17-HOLD.md line 207; near the rows Mark parked). The `--two-tabs` line "tab 2's list shows the name saved in tab 1" belongs to 261216-tsv. No walk script, no check script and no file under app/ other than the two named is edited. This plan does not read or write Mark's List; the orchestrator closes the bug row.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md
@app/src/ui/openPens.js
@app/src/ui/openPens.test.js

Read these ranges, not whole files:
- .planning/phases/17-changes-travel-between-the-devices/17-HOLD.md lines 186-208 (the failing lines and Bishop's trace)
- .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md lines 53-62 ("The five failing steps")
- .planning/phases/17-changes-travel-between-the-devices/17-14-SUMMARY.md lines 83-90 (Defects found, item 1)
- .planning/phases/17-changes-travel-between-the-devices/17-check.sh lines 66-80 (the scratch folder and TMPDIR) and 133-134 (the switch-on build)
- .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs lines 1-80 (usage, imports, exports), 190-260 (startEntry, stopEntry), 467-499 (openDevice, joinPair, readDb), 570-617 (poll, waitBar, openRecipe, renameRecipe), 632-660 (the engine list and inEngine), 886-925 (the pen constants, openPen, saveOverWithGrams, sucroseOnPage), 1009-1031 (the --two-tabs pen and Cancel), 1092-1128 (the --pens Cancel)
- .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs lines 405-416 (creating a recipe through the app's own controls)
- app/src/ui/DeviceState.jsx lines 96-104 and 202-212
- app/src/central/sync.js lines 220-235
- app/src/router.jsx lines 88-98; app/src/ui/EditRoute.jsx lines 18-60; app/src/ui/RecipeBand.jsx lines 84-125 (the Rename form and its Cancel)

Ground rules for every command in this plan:
- Run from the root of the checkout or worktree. If the worktree has no app/node_modules, symlink it to the main checkout's: `ln -s /Users/mark/Documents/projects/sprinkles/app/node_modules app/node_modules`. The path is gitignored by app/.gitignore. Nothing is installed and nothing is committed for it.
- Every build, walk and probe uses a scratch folder of this item's own, so a sibling item's walk in another worktree never shares or empties it. As 17-check.sh does, set `T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-tsu"; mkdir -p "$T/tmp"`, and pass `TMPDIR="$T/tmp"` to every walk and probe. The shell does not keep variables between tool calls, so each call sets T again.
- Builds go to `$T/dist-before` and `$T/dist-after`, never app/dist. Start no Vite server; a build is not a server. Run one vitest run at a time.
- A walk or probe run is one engine per tool call (`--engine=webkit` or `--engine=chrome`), with the tool's 10-minute limit, and its output goes to a file under `$T`.
</context>

<tasks>

<task type="auto">
  <name>Task 1: Measure the lock list in both engines, then probe Rename and edit-route Cancel on the base build</name>
  <files>.planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-lock-settle-probe.mjs, .planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-cancel-probe.mjs</files>
  <precondition>app/node_modules holds playwright-core 1.63.0 and wrangler (a symlink to the main checkout's in a worktree), Playwright's WebKit and Google Chrome launch, and git status shows no change under app/.</precondition>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs lines 1-80, 190-260, 467-499, 570-617, 632-660, 886-925
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs lines 405-416
    - app/src/ui/RecipeBand.jsx lines 84-125
    - app/src/ui/EditRoute.jsx lines 18-60
    - /private/tmp/claude-501/s/457082030324/scratchpad/probe3/p0b-query-after-settle.mjs (if present)
  </read_first>
  <action>
Before any edit, run `git rev-parse HEAD` and write the hash in the SUMMARY as TSU_BASE. The scope checks in Tasks 1 to 3 use that literal hash where their commands say TSU_BASE.

Part A, the measurement gate. Write 261216-tsu-lock-settle-probe.mjs in this quick directory. Give it a short plain-English header: what it measures, why (this quick task's fix rests on it), and its usage line. It imports chromium and webkit from `../../../app/node_modules/playwright-core/index.mjs`, the same relative path the walk uses. The engines are the walk's two (webkit with no options; chromium with channel chrome), and `--engine=` picks one. For each engine:
- launch the browser and open a page;
- fulfil `https://probe.test/` with a bare HTML page through page.route, and go to it, so the page has a secure origin;
- in page.evaluate, run 200 rounds. Each round asks for the lock `sprinkles-pen:probe` in shared mode, with a callback that resolves a "granted" promise and returns a promise held open. It waits for the grant, then lets go, and in the same step issues `navigator.locks.query()` (the same-step reading). It then awaits the request's own promise and issues a second query (the after-settle reading). Count the rounds in which each reading lists the lock as held.
Print `LOCKS <engine> rounds 200 listed-same-step <n> listed-after-settle <m> ua <navigator.userAgent>` per engine. After the engines, print `LOCKS PASS` if every after-settle count is 0, else `LOCKS FAIL`, and exit 0 or 1 to match.

Run it once per engine (see verify). If any engine prints a non-zero after-settle count, STOP. Edit nothing under app/src. Report the LOCKS lines and the user agents in the SUMMARY and in your return, as the item says: if a browser still lists the lock, the fix would be a guess. A same-step count of 0 is not a stop; record it, since it would mean that engine does not show the defect this way.

Part B, the base build. With the tree still at TSU_BASE, build the switch-on bundle into the item's scratch folder: `SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$T/dist-before" --emptyOutDir`, as 17-check.sh line 134 does.

Part C, the cancel probe. Write 261216-tsu-cancel-probe.mjs in this quick directory. Give it a plain-English header: what it probes (Cancel on Rename and Cancel on the edit route, with another device's change held under the open form), that it is this quick task's probe and not a phase walk, its usage line (PROBE_DIST, WRANGLER and TMPDIR as the walk takes them, plus `--engine=`), and that it reaches only the local dev entry the walk starts and writes only under os.tmpdir().

It imports the walk's exports from `../../phases/17-changes-travel-between-the-devices/17-sync-walk.mjs`: DIST, freePort, startEntry, stopEntry, joinPair, openRecipe, saveOverWithGrams, nudge, poll, readDb, readNotice, waitBar, sleep. It imports the engines from playwright-core as in Part A. Importing the walk runs no mode, but the Phase 15 walk it imports exits unless PROBE_DIST and WRANGLER are set. The pen recipe and version ids are the walk's PEN_RECIPE and PEN_VERSION literals (lines 895-896), which are not exported; copy the two strings. Copy the walk's sucroseOnPage reader (lines 920-924) too.

Per engine, mirror inEngine (lines 644-659): take a free port, start the entry with the label `<engine>-tsu-probe`, launch the browser, and `joinPair(browser, entry.base)`. Always close the browser and stop the entry, whatever happens. Count device B's requests whose pathname is /api or starts with /api/, through page.on('request') on B's page.

Case rename:
1. B opens the pen recipe at the pen version with openRecipe. B presses Rename and fills the field labelled 'Recipe name' with new words, without pressing Save.
2. A calls saveOverWithGrams(a.page, base, 71) and waits for 'Up to date' on its bar.
3. B is nudged once. Poll B's syncMeta store (readDb, up to 20 s) for the row whose key is `versions:` plus the pen version id to hold `incoming`. Print `PROBE <engine> rename held under the open form: yes` or `no`. On no, print `PROBE <engine> rename NOT HELD` and skip the Cancel.
4. Note B's request count. Press Cancel inside `.notebook-recipe__form`. Then poll every 150 ms for up to 6 s, with no nudge, for that row to have no `incoming`.
5. Print exactly one of:
   - `PROBE <engine> rename LANDED <ms> ms` if it cleared and B made no /api/ request since the Cancel;
   - `PROBE <engine> rename LANDED-BY-RUN <ms> ms, <k> requests` if it cleared after B made a request;
   - `PROBE <engine> rename STILL HELD 6 s after Cancel` otherwise.
   Add one INFO line with B's sucrose row text and `.page-status` text.

Case edit:
1. A makes a recipe through the app's own controls, as 16-first-copy-walk.mjs lines 408-416 do: New recipe, the name 'Walk tsu edit cream', Start, Add ingredient, the first Heavy cream entry, 500 in the first grams field, Save. Read the recipe and version ids from A's address once it leaves /notebook/new, and wait for 'Up to date' on A's bar.
2. B is nudged. Poll B's versions store (up to 20 s) for the new version.
3. B goes to `<base>/notebook/<recipeId>/<versionId>/edit` and waits for the editor's Save button.
4. A goes to the same edit address, sets the first grams field to 510, presses Save, waits to leave the edit address, then waits for 'Up to date' on its bar.
5. B is nudged once. Poll for `incoming` on B's `versions:<versionId>` row and print held yes or no, as in rename step 3.
6. B presses the edit route's own Cancel. Read and print as in rename steps 4 and 5, with the case word `edit`.

If a set-up step cannot be reached through the app's controls after two tries, print `PROBE <engine> <case> NOT REACHED <reason>` and go on to the next case. Never edit anything under app/ to make a step reachable. After the engines, print `PROBE DONE` and exit 0. A throw prints `PROBE THREW <message>` and exits 1.

Run the probe on `$T/dist-before`, once per engine (see verify). Expected at the base: rename and edit each read held yes, then STILL HELD, in both engines. That is the pen's defect on the shared release path. Record all four result lines in the SUMMARY under "Cancel probe, base build". A LANDED at the base is a finding, not a stop: record it and say that that case's after-fix run cannot show the fix.

Commit the two probe files only, with the message "test(261216-tsu): measure the lock list after a let-go lock, and probe Rename and edit Cancel".
  </action>
  <verify>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-tsu"; mkdir -p "$T/tmp"; for E in webkit chrome; do node .planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-lock-settle-probe.mjs --engine=$E > "$T/locks-$E.txt" 2>&1; cat "$T/locks-$E.txt"; done; grep -q '^LOCKS PASS' "$T/locks-webkit.txt" && grep -q '^LOCKS PASS' "$T/locks-chrome.txt"   [HEAD=0 EXPECT>=1]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-tsu"; SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$T/dist-before" --emptyOutDir && test -f "$T/dist-before/index.html"</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-tsu"; TMPDIR="$T/tmp" PROBE_DIST="$T/dist-before" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-cancel-probe.mjs --engine=webkit > "$T/cancel-before-webkit.txt" 2>&1; grep '^PROBE' "$T/cancel-before-webkit.txt"; grep -Eq '^PROBE webkit rename (LANDED|LANDED-BY-RUN|STILL HELD|NOT HELD|NOT REACHED)' "$T/cancel-before-webkit.txt" && grep -Eq '^PROBE webkit edit (LANDED|LANDED-BY-RUN|STILL HELD|NOT HELD|NOT REACHED)' "$T/cancel-before-webkit.txt"   [HEAD=0 EXPECT>=1]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-tsu"; TMPDIR="$T/tmp" PROBE_DIST="$T/dist-before" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-cancel-probe.mjs --engine=chrome > "$T/cancel-before-chrome.txt" 2>&1; grep '^PROBE' "$T/cancel-before-chrome.txt"; grep -Eq '^PROBE chrome rename (LANDED|LANDED-BY-RUN|STILL HELD|NOT HELD|NOT REACHED)' "$T/cancel-before-chrome.txt" && grep -Eq '^PROBE chrome edit (LANDED|LANDED-BY-RUN|STILL HELD|NOT HELD|NOT REACHED)' "$T/cancel-before-chrome.txt"   [HEAD=0 EXPECT>=1]</automated>
    <automated>git diff --quiet TSU_BASE -- app</automated>
  </verify>
  <done>Both LOCKS lines read listed-after-settle 0, and LOCKS PASS is printed in each engine run. Otherwise the plan stopped here with the numbers reported and nothing under app/src edited. The base build exists in the item's scratch folder. The cancel probe printed one result line per case per engine on the base build (four lines, expected STILL HELD), and they are in the SUMMARY. One commit holds the two probe files. Nothing under app/ changed.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The closed-pen test over a real lock manager, red on the base file, then the fix in devicePenVersionIds</name>
  <files>app/src/ui/openPens.test.js, app/src/ui/openPens.js</files>
  <precondition>Task 1 printed LOCKS PASS in both engines; if it did not, this task does not run.</precondition>
  <read_first>
    - app/src/ui/openPens.js (whole file, 113 lines)
    - app/src/ui/openPens.test.js (whole file, 189 lines)
    - /private/tmp/claude-501/s/457082030324/scratchpad/probe3/gap.test.js and openPens.patched.js (if present; reference only)
  </read_first>
  <behavior>
    - With Node's own navigator.locks (no stub): a pen registered and given 20 ms has its lock `sprinkles-pen:<id>` in query()'s held list, and devicePenVersionIds() holds its id.
    - The same pen closed, and devicePenVersionIds() asked in the same step: the id is absent. This fails on the base openPens.js and passes after the fix.
    - The 13 existing tests pass before and after, unchanged: among them the fake-lock tests for a lock still listed for an instant, for another tab's lock on the same version, for a refused query and for no navigator.locks.
  </behavior>
  <action>
RED. In app/src/ui/openPens.test.js, add one test at the end of the describe 'every tab of the device (K50)'. Its name contains the words 'real lock manager', for example: "a pen closed and asked about in the same step is no pen, over Node's real lock manager (no stub)". Give it a one-line comment above it saying that the fake locks above settle a request only after their own release, so this is the test that sees the same-step close.
- Use a version id no other test uses, such as 'v-real-lock'. Register through the file's `open` helper, so afterEach closes it.
- First assert that `globalThis.navigator?.locks?.query` is a function. If Node lacks a lock manager, devicePenVersionIds falls back to this tab's set and the test would pass for the wrong reason, so this assertion must be there.
- Wait 20 ms for the grant. Assert that query()'s held list has an entry named `sprinkles-pen:v-real-lock`, and that devicePenVersionIds() holds the id.
- Call the closer. With nothing awaited in between, assert that devicePenVersionIds() does not hold the id.
- Stub nothing. The file's beforeEach already restores the real navigator with vi.unstubAllGlobals().

Run the file alone against the base openPens.js. Expected: exactly the new test fails, on its last assertion (expected true to be false), and the 13 others pass. Copy the failing test's name and assertion line into the SUMMARY under "Red". If the new test passes on the base file, or another test fails, stop and report.

GREEN. In app/src/ui/openPens.js, change only what the fix needs, keeping every other line and comment as it is:
- In holdLock, keep the promise that the request's settle step returns (the `Promise.resolve(locks.request(...)).then(forget, forget)` chain) on the entry. Add the entry to myLocks only once that promise exists, after the request call has returned. The entry then holds only what the wait needs: whether it has been let go (set by the returned release, as now) and that promise. A request that throws at once adds no entry, so its catch has nothing to forget. Keep the comment above holdLock, which says this tab's set still holds the id.
- In devicePenVersionIds, before `locks.query()`, await the settle promise of every entry in myLocks that has been let go (all of them together). Then count every listed lock whose name starts with LOCK_PREFIX as a pen.
- Remove what the change leaves unused: the per-name counts, the loop that took this tab's let-go locks off them, and the entry fields that only that loop read.
- Change the comment on myLocks (line 21) and the comment above the old loop (line 96) to say the new rule in plain words. Say that a lock this tab has let go of stays in the list until its request settles, so the list is asked for only after this tab's let-go requests have settled. Keep the file's style: plain sentences, lines up to about 120 characters.
Per Bishop's trace and the measurement in Task 1, this is the whole fix. No timeout is added: every pen lock is shared, so a let-go request is granted and settles at once.

Run the file alone: 14 pass. Then run the suites that use the module (see verify) once. Commit both files with the message "fix(261216-tsu): a closed pen's own lock no longer holds the change it let go".
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/openPens.test.js</automated>
    <automated>grep -c "real lock manager" app/src/ui/openPens.test.js   [HEAD=0 EXPECT>=1]</automated>
    <automated>npm --prefix app test -- src/ui/openPens.test.js src/ui/DeviceState.test.jsx src/ui/useSyncNotice.test.jsx src/ui/EditRoute.syncNotice.test.jsx src/central/sync.test.js</automated>
    <automated>D="$(git diff --name-only TSU_BASE -- app)" && test "$D" = "$(printf 'app/src/ui/openPens.js\napp/src/ui/openPens.test.js')"</automated>
  </verify>
  <done>The new test failed on the base openPens.js on its same-step assertion, recorded in the SUMMARY, and passes after the fix. openPens.test.js passes with 14 tests. The five suites that use the module pass. Under app/ only openPens.js and openPens.test.js differ from TSU_BASE, both in one fix commit.</done>
</task>

<task type="auto">
  <name>Task 3: The walk's Cancel lines and the Cancel probe on the fixed build, both engines, and the full suite</name>
  <files>.planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-SUMMARY.md</files>
  <precondition>Task 2's fix commit is in the tree and git status shows no change under app/.</precondition>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs lines 1009-1031 and 1092-1128
  </read_first>
  <action>
Build the fixed tree's switch-on bundle: `SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$T/dist-after" --emptyOutDir`.

Run the two-device walk on it, one engine per call, with the item's TMPDIR, PROBE_DIST set to `$T/dist-after` and WRANGLER set to the checkout's own app/node_modules/.bin/wrangler. The four runs are: --pens in WebKit, --pens in Chrome, --two-tabs in WebKit, --two-tabs in Chrome. Keep each output under `$T`. The commands are in verify.

Acceptance, per the item:
- each --pens run ends `WALK PASS`, and prints as PASS "Cancel shows the other device's change (sucrose 71 g) with "Updated from another device."";
- each --two-tabs run prints as PASS "after Cancel in tab 2 the page shows B's change (sucrose 71 g)" and "and says "Updated from another device."";
- --two-tabs' only FAIL line, if any, is "tab 2's list shows the name saved in tab 1", which is 261216-tsv's and stays failing here.
If any other line fails, run that mode once more in that engine. If it fails again, record both outputs' FAIL lines in the SUMMARY and report it. Do not change the walk, and do not fix anything outside this item.

Run the cancel probe on `$T/dist-after`, once per engine. Expected: rename and edit each read held yes, then LANDED with no request, in both engines. Record the four lines under "Cancel probe, fixed build", beside the base build's.

Run the full suite once: `npm --prefix app test`. Expected: 213 files and 7168 tests, all passing (the base's 7167 plus the new one). If a test outside the module's suites fails, run that file alone once. If it passes alone, record it as an intermittent failure with its name; if it fails alone, stop and report.

Write the SUMMARY:
- TSU_BASE;
- the LOCKS lines with their user agents;
- the red test's failing line;
- the last line and the Cancel lines of each walk run, verbatim;
- the eight probe lines (base and fixed);
- the suite's file and test counts;
- the scope check (only the two app/src files changed);
- the items left as they are: no ran message after a pen close lets a change in, and 261216-tsv's --two-tabs line.
Say that this item makes no deploy and changes no walk line. Commit nothing in this task but the SUMMARY.
  </action>
  <verify>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-tsu"; SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$T/dist-after" --emptyOutDir && test -f "$T/dist-after/index.html"</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-tsu"; OK=1; for E in webkit chrome; do TMPDIR="$T/tmp" PROBE_DIST="$T/dist-after" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --pens --engine=$E > "$T/pens-$E.txt" 2>&1; tail -1 "$T/pens-$E.txt"; grep -q '^WALK PASS ' "$T/pens-$E.txt" || OK=0; grep -Eq "^PASS $E Cancel shows the other device's change \(sucrose 71 g\)" "$T/pens-$E.txt" || OK=0; done; test "$OK" = 1   [HEAD=0 EXPECT>=1]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-tsu"; OK=1; for E in webkit chrome; do TMPDIR="$T/tmp" PROBE_DIST="$T/dist-after" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --two-tabs --engine=$E > "$T/two-tabs-$E.txt" 2>&1; tail -1 "$T/two-tabs-$E.txt"; grep -Eq "^PASS $E after Cancel in tab 2 the page shows B's change" "$T/two-tabs-$E.txt" || OK=0; grep -Eq "^PASS $E and says \"Updated from another device\.\"" "$T/two-tabs-$E.txt" || OK=0; done; test "$OK" = 1   [HEAD=0 EXPECT>=1]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-tsu"; test "$(cat "$T/two-tabs-webkit.txt" "$T/two-tabs-chrome.txt" | grep '^FAIL' | grep -vc "tab 2's list shows the name saved in tab 1")" = 0   [HEAD=4 EXPECT==0]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-tsu"; OK=1; for E in webkit chrome; do TMPDIR="$T/tmp" PROBE_DIST="$T/dist-after" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-cancel-probe.mjs --engine=$E > "$T/cancel-after-$E.txt" 2>&1; grep '^PROBE' "$T/cancel-after-$E.txt"; grep -Eq "^PROBE $E rename LANDED [0-9]" "$T/cancel-after-$E.txt" || OK=0; grep -Eq "^PROBE $E edit LANDED [0-9]" "$T/cancel-after-$E.txt" || OK=0; done; test "$OK" = 1   [HEAD=0 EXPECT>=1]</automated>
    <automated>npm --prefix app test</automated>
    <automated>D="$(git diff --name-only TSU_BASE -- app .planning/phases)" && test "$D" = "$(printf 'app/src/ui/openPens.js\napp/src/ui/openPens.test.js')"</automated>
  </verify>
  <done>Both --pens runs end WALK PASS with the Cancel line PASS. Both --two-tabs runs print both Cancel lines as PASS, and their only FAIL lines, if any, are 261216-tsv's. The cancel probe reads LANDED for rename and edit in both engines on the fixed build, against STILL HELD on the base build. npm --prefix app test passes with 213 files and 7168 tests. Only the two app/src files differ from TSU_BASE. The SUMMARY records every reading verbatim.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| tab to the browser's lock manager | Every tab of the origin shares one lock list; another tab can hold a sprinkles-pen lock on the same version |
| another device to this device's store | A pulled change waits under an open pen and lands when the pen closes; landing it early would write under the maker's open form |
| probe and walk scripts to the local dev entry | The scripts start a local Worker with a local D1 and two browser contexts; they reach no hosted store |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-tsu-01 | Tampering | devicePenVersionIds in app/src/ui/openPens.js | medium | mitigate | The fix only waits for this tab's own let-go requests and counts every listed lock, so a pen open in another tab on the same version still holds the change. The existing fake-lock test for another tab's lock on the same version stays unchanged and must pass (Task 2 verify), and the --two-tabs line "a pen open in tab 2 holds a change tab 1 pulls" stays PASS (Task 3) |
| T-tsu-02 | Denial of service | the wait before locks.query() | low | mitigate | Only let-go entries are awaited, never a pen still open. Every sprinkles-pen lock is asked for in shared mode by holdLock alone (grep at planning: app/src/ui/openPens.js is the only file naming the prefix), so a let-go request is granted and settles at once. The fake grant-late test and both engines' walks run through it |
| T-tsu-03 | Information disclosure | the two probe scripts and their outputs | low | mitigate | The probes reach only the local dev entry started by the walk's startEntry, which removes every CLOUDFLARE_ variable. Outputs stay under the item's scratch folder. The committed scripts hold no address, account id, email or token |
| T-tsu-SC | Tampering | npm/pip/cargo installs | low | accept | This plan installs no package. A worktree without app/node_modules symlinks the main checkout's, which is pinned by app/package-lock.json (playwright-core 1.63.0, wrangler 4.169.0) |
</threat_model>

<verification>
- LOCKS PASS in Playwright WebKit and Chrome: a let-go lock is off query() once its request has settled. The plan stops before any edit if not.
- The new real-lock-manager test fails on the base openPens.js and passes on the fix; openPens.test.js 14 of 14.
- 17-sync-walk.mjs --pens ends WALK PASS in both engines. --two-tabs prints both Cancel lines as PASS in both engines, with no FAIL line but 261216-tsv's.
- The Rename and edit-route Cancel probe reads STILL HELD on the base build and LANDED on the fixed build, in both engines.
- npm --prefix app test: 213 files, 7168 tests, all passing.
- git diff TSU_BASE shows only app/src/ui/openPens.js and app/src/ui/openPens.test.js under app/ and nothing under .planning/phases.
</verification>

<success_criteria>
Cancel on a pen, on Rename and on the edit page shows another device's held change at once, in WebKit and Chrome. The two-device walk's --pens mode passes and its --two-tabs Cancel lines pass. A unit test over a real lock manager guards the same-step close. No walk line was weakened, skipped or changed.
</success_criteria>

<output>
Create `.planning/quick/261216-tsu-fix-bug-sync-pen-cancel-keeps-held-change-back-mark-answered/261216-tsu-SUMMARY.md` when done.
</output>
