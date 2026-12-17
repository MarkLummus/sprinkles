---
phase: quick-261216-tsx
plan: 01
quick_id: 261216-tsx
type: execute
wave: 1
depends_on: []
files_modified:
  - .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs
autonomous: true
requirements:
  - bug-sync-upgrade-walk-webkit-syncs-on-open

must_haves:
  truths:
    - "While the new build is read, the upgrade walk holds the device's sync lock (the Web Lock sprinkles-sync) with holdSyncLock, in a holder page made by holderPage. Both come from 17-sync-walk.mjs by import and are not copied. The holder page is taken after the new build's server starts and before the old page's reload, and is never navigated, reloaded or closed before the context closes."
    - "Every comparison stays exactly as it is: COMPARED, PROFILE_STORES, SYNC_STATE_FIELDS, sameRows, syncStateFields, differing, the snapshot read after the old page's reload, the settled filter and every existing check line. No line that holds one of those names is removed or changed."
    - "The walk shows that the lock did the work. Read in the page, the new build's open run asked for the sync lock with ifAvailable and was given null, so it ended busy. The PASS line is 'the new build's open run asked for the sync lock the walk holds and was told busy, so it ended with no request'."
    - "The walk reads in the page, in both engines, how many /api/ requests the new build made while it was read, and prints them as an INFO line with each request's method and path. It fails the check 'the new build made no sync request while it was read: every /api/ request it made is the open check (GET /api/state)' when any request is anything else. The open check is the one request outside the lock (DeviceState.jsx line 115, plan 17-13, K71), and it writes nothing on the device."
    - "The default mode ends WALK PASS in WebKit and in Chrome, with no FAIL line, in three runs one after the other. Each run is the same command as 17-check.sh's upgrade step (no --engine). The line 'the recipes, versions, ... deep-equal their snapshot, and the syncState device row's Phase 16 fields are as they were' passes in WebKit, where it failed at HEAD with syncMeta 39 then 40 rows."
    - "--failed-upgrade ends WALK PASS in WebKit and in Chrome in three runs. Its new page carries the same two checks, since it opens the new build in the same context while the lock is held."
    - "The checks can fail. With the holdSyncLock call taken out of the working copy only, the WebKit default mode ends WALK FAIL on the lock line, and on the request line with /api/changes among its entries. The file is then restored and that state is never committed."
    - "Only 17-upgrade-walk.mjs changes in the repository. Nothing under app/ changes. 17-sync-walk.mjs (item 261216-tsy's file), 17-RECORD.md (item 261216-tsz's file) and every phase 17 plan and SUMMARY are untouched."
  artifacts:
    - path: .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs
      provides: "the 11 to 12 upgrade walk, with the new build read while the device's sync lock is held, and the in-page proof that no sync request was made"
      contains: "holdSyncLock"
  key_links:
    - from: .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs
      to: .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
      via: "import { holdSyncLock, holderPage, SYNC_LOCK_NAME } from './17-sync-walk.mjs' (exported there for plan 17-15's conform; importing runs nothing, K83)"
    - from: .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs
      to: app/src/central/sync.js
      via: "the Web Lock sprinkles-sync. withLock asks with ifAvailable; while the holder page holds the lock the callback gets null, runOnce settles busy, no request is sent and nothing is stored"
    - from: .planning/phases/17-changes-travel-between-the-devices/17-check.sh
      to: .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs
      via: "steps upgrade and upgrade-failed (lines 279-283) run the walk with no --engine and need ^WALK PASS"
---

<objective>
Fix bug-sync-upgrade-walk-webkit-syncs-on-open, as Mark answered (Fix: change the script only, no file under app/). This is the first failing step of 17-check.sh.

17-upgrade-walk.mjs keeps the new build from reaching the server by aborting the context's /api/ requests. WebKit's context routing does not see the requests of a page a service worker controls (plan 17-14 deviation 1), so in WebKit the new build's open run (plan 17-13) sends the walk's one unsent edit and takes a cursor. That moves syncMeta (39 then 40 rows) and the syncState device row, and the snapshot comparison fails. The walk reported `INFO webkit /api/ requests aborted while the new build was read: 0` against 3 in Chrome (17-RECORD.md, "The five failing steps").

The fix: hold the device's sync lock while the new build is read, as the newer walks do with holdSyncLock. Every run of the new build then ends busy at once, sends no request and writes nothing. No comparison is weakened. The proof is read in the page, because the route cannot be the proof in WebKit. The open run asked for the lock and was told busy, and no /api/ request of a run was made.

Interpretation of "zero requests", for the orchestrator to accept or redirect. The new build always sends one GET /api/state when it opens: DeviceState.jsx line 115, checkOnOpen, outside the sync lock by design (plan 17-13, K71, listed in 17-RECORD.md "Open at UAT"). That request writes nothing on the device: deviceState.js only answers 'behind' or 'unknown'. Holding the lock cannot stop it. In Chrome the route still aborts it. In WebKit it reaches the local dev entry, as it already did in plan 17-04's passing run. So the walk counts it, prints it and allows it. Every other /api/ request fails the walk in either engine. Under this plan, "zero requests" means zero requests of a sync run, which are the only requests that can move syncMeta or syncState. A strict zero of all /api/ requests would need the open check stopped too, which only a change under app/ or an in-page network stand-in could do. This item's answer rules out both.

Purpose: 17-check.sh can get past its first step, and the upgrade's no-loss proof holds in the engine that matters for the iPad.
Output: one changed file, 17-upgrade-walk.mjs, and the run evidence in the SUMMARY.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@.planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs
@.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md

Interfaces the executor uses (read from the tree at 636971bd; do not re-derive):

- 17-sync-walk.mjs line 79 re-exports SYNC_LOCK_NAME ('sprinkles-sync', from app/src/central/sync.js line 18).
- holdSyncLock(page), lines 379-404. It takes the lock in that page through navigator.locks.request. Once the lock is granted it resolves a release function. The lock is lost when that page reloads or navigates.
- holderPage(context, base), lines 408-413. It opens a new page of the context at base + '/sw.js' (waitUntil load, 20 s) and returns it.
- Importing 17-sync-walk.mjs runs no mode. Line 1788 runs the modes only when the file is node's own script (K83). 17-sync-conform.mjs line 45 imports it the same way. Both walks import ../15-sprinkles-opens-with-no-connection/15-offline-walk.mjs, so check, fail and tally are one shared instance.
- The engine, app/src/central/sync.js. withLock (lines 255-269) calls locks.request(SYNC_LOCK_NAME, { ifAvailable: true }, callback). The callback gets null while another page holds the lock and returns BUSY. runOnce (lines 501-511) then settles with end 'busy'. settle stores only on an ok, failed or updating end (lines 422-429), so a busy end sends nothing and writes nothing.
- The app, app/src/ui/DeviceState.jsx. checkOnOpen runs once per mount (line 115, GET /api/state, outside the lock). The open run starts once engine.reread() has landed (lines 139-155).
- The service worker, app/sw/routes.js. /sw.js is not an app route, so the worker never answers it with the app page. app/sw/sw.js claims no page and reloads nothing; only the app page's own Update reloads that page. A holder page at /sw.js stays put through the Update.
- The old build, c202c0ec. `git show c202c0ec:app/src/central/sync.js` fails: that tree has no sync engine and no sync lock, so the held lock changes nothing before Update.
- 17-check.sh runs steps upgrade and upgrade-failed (lines 279-283) as `node "$PHASE/17-upgrade-walk.mjs"` and `... --failed-upgrade`. It sets PROBE_DIST to a SPRINKLES_CENTRAL=on build (lines 134, 179-180), WRANGLER to app/node_modules/.bin/wrangler, which is 4.169.0 (lines 119-120), and TMPDIR to a folder of its own (lines 72-77).
- The walk's PASS and FAIL lines print as `PASS <engine> <label>` and `FAIL <engine> <label> <detail>` (15-offline-walk.mjs lines 102-110, through the walk's tag()).

Out of scope here: Mark's List (the orchestrator closes the bug row; the executor has no Mark's List tool), 17-RECORD.md (item 261216-tsz updates it after the whole batch is merged), and 17-sync-walk.mjs (item 261216-tsy edits its --narrow line; this plan only imports from it).
</context>

<tasks>

<task type="tracer">
  <name>Task 1: Hold the sync lock while the new build is read, with the in-page proof (default mode, WebKit end to end)</name>
  <files>.planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs</files>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs (whole file, 363 lines)
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs lines 63-79 and 371-413 (the exports, holdSyncLock, holderPage)
    - app/src/central/sync.js lines 255-269 and 501-511 (withLock, runOnce)
    - app/src/ui/DeviceState.jsx lines 113-155 and app/src/central/deviceState.js (the open check and the open run)
    - .planning/phases/17-changes-travel-between-the-devices/17-14-SUMMARY.md deviations 1 and 3, and 17-14-PLAN.md line 292 (the lock is lost when its page reloads)
    - .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md lines 53-61 (the failing WebKit line, verbatim)
  </read_first>
  <precondition>Playwright WebKit and Google Chrome are installed on the Mac, and app/node_modules/playwright-core/index.mjs and app/node_modules/.bin/wrangler exist in the worktree (if app/node_modules is missing, link it as the set-up says).</precondition>
  <action>
Set-up first. No repository file changes here.
(a) From the worktree root: if app/node_modules is missing, link it to the main checkout's: ln -s "$(git worktree list --porcelain | sed -n '1s/^worktree //p')/app/node_modules" app/node_modules (the first worktree listed is the main checkout). The path is gitignored and nothing is installed, as item 261216-qpj did.
(b) Run pgrep -fl 'vite|wrangler|workerd' and write down what runs. A process whose arguments name this worktree or the folder sprinkles-261216-tsx is a leftover of your own: stop it by its pid. Leave every other process running: another batch item's walk in its own worktree, or Mark's preview in the main checkout. Name each in the SUMMARY. The one-Vite-process rule holds because this item starts no Vite dev or preview server. Its builds are one-shot vite build runs, and its servers are wrangler dev on ports from freePort.
(c) Make the work folder W: the value of TMPDIR (or /tmp when it is unset) with any trailing slash removed, then /sprinkles-261216-tsx. Make a tmp folder inside it. Write the output of git rev-parse HEAD to W/base.
(d) Build the switch-on build into W/dist-central, as 17-check.sh line 134 does: SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$W/dist-central" --emptyOutDir.
(e) Every walk run in this plan sets TMPDIR to W/tmp, PROBE_DIST to W/dist-central and WRANGLER to the worktree's app/node_modules/.bin/wrangler. With TMPDIR set this way, the Phase 15 walk's sprinkles-15 scratch folder belongs to this item and to no parallel batch item. One walk run takes minutes: the first builds c202c0ec, and later runs reuse that build from W/tmp. Give every walk command the Bash tool's 600000 ms limit, and run one walk at a time.

Then edit 17-upgrade-walk.mjs only, per Mark's answer Fix on bug-sync-upgrade-walk-webkit-syncs-on-open.

1. Import holdSyncLock, holderPage and SYNC_LOCK_NAME from './17-sync-walk.mjs'. Do not copy either function. Do not edit 17-sync-walk.mjs: item 261216-tsy changes that file's --narrow line in the same batch, and this plan's files must stay apart from it.

2. Add an in-page recorder under "in the page", beside failKept. It is a plain function that context.addInitScript is given with SYNC_LOCK_NAME as its argument. It keeps two arrays on window.
   - __walkApi gets one entry per fetch whose path is /api or lies under /api/. Each entry is the method in capitals, a space, then the pathname without its query, for example GET /api/state. The method comes from the init argument, else from a Request argument, else it is GET.
   - __walkLocks gets one entry per lock request for the name the recorder was given. Each entry says whether the request asked ifAvailable, and whether the callback was given a lock (granted) or null.
   Both wrappers pass every call through unchanged. The original fetch or lock request gets the same arguments. The original's own promise comes back, and so does the callback's own return value, so a held lock stays held until its callback's promise settles. Record no body and no header.
   Say in its comment why the recorder exists: WebKit's context routing does not see the requests of a page a service worker controls (plan 17-14 deviation 1), so the route's count reads 0 in WebKit whatever the page sends.

3. In meetNewBuild:
   - Add the recorder with context.addInitScript before the route.
   - Keep the context.route abort and its aborted count exactly as they are. The route still keeps Chrome's requests away from the dev entry.
   - After startServer for the new build and before page.reload, open the holder page with holderPage(context, base) and take the lock with holdSyncLock(holder). The holder page stands at /sw.js and must not be navigated, reloaded or closed before the context closes, because the lock is lost when its page reloads.
   - Return the holder and the release function along with the server and the count. The lock stays held until the context closes. Call no release before the last read.
   The old build has no sync engine, so holding the lock changes nothing before Update. From Update on, every run of the new build asks with ifAvailable, is given null and settles busy: it sends nothing and stores nothing.

4. In upgradeEngine (the default mode), add two checks.
   - After the check "Update loaded the new build" and before the after read: wait up to 15 s in the page for a __walkLocks entry that asked ifAvailable and was not granted. Check it with exactly this label: the new build's open run asked for the sync lock the walk holds and was told busy, so it ended with no request.
   - After the existing checks on the after read: read __walkApi from the page and print an INFO line of exactly this shape: INFO, the engine, then "/api/ requests the new build made while it was read, read in the page: " and the count, followed by the entries in brackets when there are any. Then check, with exactly the label "the new build made no sync request while it was read: every /api/ request it made is the open check (GET /api/state)", that every entry is exactly GET /api/state. The detail is the list.
   - Keep the existing INFO line on the aborted count word for word.
   The open check is allowed because DeviceState.jsx line 115 sends it once per mount outside the lock (plan 17-13, K71), and checkOnOpen writes nothing on the device. Any request of a run fails the check: GET or POST /api/changes, /api/copy, or any other path under /api/.

5. Rewrite two comments: the header paragraph on aborting (lines 25-27) and meetNewBuild's comment (lines 203-206). Say what the walk now does:
   - The route abort still runs, but it acts only in Chrome, since WebKit's routing does not see a worker-controlled page's requests.
   - The sync lock is held from a holder page, so every run of the new build ends busy with no request, in both engines.
   - The open check is the one request outside the lock, and it writes nothing on the device.
   - The two in-page records are the proof.
   Keep the review references K19 and T-17-47.

Do not touch COMPARED, PROFILE_STORES, SYNC_STATE_FIELDS, sameRows, syncStateFields, differing, the snapshot read, the settled filter or any existing check line. Weaken no comparison. Nothing under app/ changes. Do not edit 17-RECORD.md or any phase 17 plan or SUMMARY.

If the holder page at /sw.js cannot hold the lock in WebKit under the old build's active worker, the lock line fails. In that case, stop and report the lines verbatim. Do not move the holder by editing 17-sync-walk.mjs, and do not add a network stand-in in the page.

Commit only the walk file, with a plain English message such as: test(261216-tsx): hold the sync lock while the upgrade walk reads the new build.
  </action>
  <verify>
    <automated>W="${TMPDIR:-/tmp}"; W="${W%/}/sprinkles-261216-tsx"; F=.planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs; node --check "$F" && TMPDIR="$W/tmp" PROBE_DIST="$W/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node "$F" --engine=webkit > "$W/t1-webkit.txt" 2>&1; S=$?; grep -E '^(INFO|FAIL|WALK)' "$W/t1-webkit.txt"; [ "$S" -eq 0 ] && grep -q '^WALK PASS ' "$W/t1-webkit.txt" && ! grep -q '^FAIL' "$W/t1-webkit.txt" && grep -q '^PASS webkit the new build.s open run asked for the sync lock the walk holds and was told busy' "$W/t1-webkit.txt" && grep -q '^PASS webkit the new build made no sync request while it was read' "$W/t1-webkit.txt" && grep -q '^INFO webkit /api/ requests the new build made while it was read, read in the page: ' "$W/t1-webkit.txt"</automated>
  </verify>
  <acceptance_criteria>
    - The verify command's exit status. At HEAD, WebKit's default mode ends WALK FAIL 1 lines (17-RECORD.md, three runs). After the change it ends WALK PASS with no FAIL line, the two new PASS lines and the new INFO line [HEAD=error:1 EXPECT==0]
    - `grep -v '^\s*//' .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs | grep -c "from './17-sync-walk.mjs'"` prints at least 1 [HEAD=0 EXPECT>=1]
    - `grep -v '^\s*//' .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs | grep -c 'holdSyncLock'` prints at least 2 (the import and the call) [HEAD=0 EXPECT>=2]
    - `grep -v '^\s*//' .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs | grep -c 'holderPage'` prints at least 2 [HEAD=0 EXPECT>=2]
    - `grep -v '^\s*//' .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs | grep -c '__walkLocks'` prints at least 2 [HEAD=0 EXPECT>=2]
    - `grep -v '^\s*//' .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs | grep -c '__walkApi'` prints at least 2 [HEAD=0 EXPECT>=2]
    - An invariant, which guards the change rather than detecting it: no comparison line is removed or changed. `W="${TMPDIR:-/tmp}"; W="${W%/}/sprinkles-261216-tsx"; D=$(git diff "$(cat "$W/base")" -- .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs) && printf '%s\n' "$D" | grep -E '^-[^-]' | grep -cE 'COMPARED|PROFILE_STORES|SYNC_STATE_FIELDS|sameRows|syncStateFields|differing|isDeepStrictEqual|settled'` prints 0, and the git status is captured before the pipe [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: taking 'syncMeta' out of the COMPARED line makes it print 1]
    - An invariant: no file under app/, and neither 17-sync-walk.mjs nor 17-RECORD.md, differs from the base. `W="${TMPDIR:-/tmp}"; W="${W%/}/sprinkles-261216-tsx"; N=$(git diff --name-only "$(cat "$W/base")" -- app .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md) && test -z "$N"` exits 0 [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: any edit to app/src/central/sync.js makes N non-empty and the test exit 1]
  </acceptance_criteria>
  <done>In WebKit, the default mode reads the new build while the sync lock is held. The open run is seen to be told busy, the only /api/ request the new build made is GET /api/state, and every row deep-equals its snapshot. The change is committed, touches only the walk file, and leaves every comparison line as it was.</done>
</task>

<task type="auto">
  <name>Task 2: The same two checks on --failed-upgrade's new page, both engines</name>
  <files>.planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs</files>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs as Task 1 left it (failedUpgradeEngine, and meetNewBuild's new return)
  </read_first>
  <action>
failedUpgradeEngine already gets the held lock and the recorder from meetNewBuild, which both modes share. The fresh page it opens is a new page of the same context, so the holder page's lock and the context's init script cover it too.

Today the fresh page carries the same fault as the default mode: it opens the new build, which syncs on open in WebKit. The step passed in 17-RECORD.md's run only because its read lands before the run's send. The lock now closes that gap, and these two checks prove it.

In failedUpgradeEngine:
- After fresh's '.shell' wait and before the upgraded read: wait up to 15 s on fresh for the refused entry in __walkLocks, and check it with the same label as Task 1.
- After the two existing checks on the upgraded read: read fresh's __walkApi, print the same INFO line and check with the same label as Task 1.

The page that runs failKept shows the boot line and mounts no engine, so it gets no new check.

Touch nothing else in the mode. In particular, leave the boot line check, the version checks, the two differing comparisons and the no-new-store check as they are. If the header's --failed-upgrade description no longer matches what the mode does, correct only that wording.

Commit only the walk file, for example: test(261216-tsx): the failed-upgrade walk's new page proves no sync request too.
  </action>
  <verify>
    <automated>W="${TMPDIR:-/tmp}"; W="${W%/}/sprinkles-261216-tsx"; F=.planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs; node --check "$F" && TMPDIR="$W/tmp" PROBE_DIST="$W/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node "$F" --failed-upgrade > "$W/t2-failed.txt" 2>&1; S=$?; grep -E '^(INFO|FAIL|WALK)' "$W/t2-failed.txt"; [ "$S" -eq 0 ] && grep -q '^WALK PASS ' "$W/t2-failed.txt" && ! grep -q '^FAIL' "$W/t2-failed.txt" && for E in webkit chrome; do grep -q "^PASS $E the new build.s open run asked for the sync lock the walk holds and was told busy" "$W/t2-failed.txt" && grep -q "^PASS $E the new build made no sync request while it was read" "$W/t2-failed.txt" || exit 1; done</automated>
  </verify>
  <acceptance_criteria>
    - The verify command's exit status. At HEAD, --failed-upgrade ends WALK PASS 22 checks but prints neither new line. After the change it ends WALK PASS in both engines, and each engine prints both new PASS lines [HEAD=error:1 EXPECT==0]
    - The two Task 1 invariants still hold: the removed-lines gate prints 0 [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: taking 'syncMeta' out of the COMPARED line makes it print 1], and nothing under app/, in 17-sync-walk.mjs or in 17-RECORD.md differs from W/base [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: any edit to app/src/central/sync.js makes the list non-empty]
  </acceptance_criteria>
  <done>--failed-upgrade's new page proves the same two things in WebKit and Chrome: the open run was told busy, and the only /api/ request was the open check. The mode passes in both engines, and the change is committed.</done>
</task>

<task type="auto">
  <name>Task 3: Prove the checks can fail, then three acceptance runs of each mode</name>
  <files>.planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs (working copy only, for the probe; restored and never committed)</files>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs as committed by Task 2
    - .planning/phases/17-changes-travel-between-the-devices/17-check.sh lines 276-283 (the two steps these runs stand for)
  </read_first>
  <action>
(a) Negative probe. Tasks 1 and 2 must be committed and the walk file clean.
- Edit the working copy so meetNewBuild does not take the lock. For example, replace the statement that awaits holdSyncLock with a release that does nothing. Keep the holder page and the recorder.
- Run the default mode in WebKit, with the same environment as Task 1, into W/t3-nolock-webkit.txt.
- Restore the file with git checkout on it, and confirm that git diff --quiet HEAD on the file succeeds.
- Expected: WALK FAIL. The lock line fails (no refused entry within 15 s). The request line fails with /api/changes among its entries. The deep-equal line most likely fails as 17-RECORD.md reports it (syncMeta 39 then 40 rows); record whatever it reads.
- If the lock line or the request line passes without the lock, the checks prove nothing. Stop and report, and commit nothing from the probe.

(b) Acceptance runs.
- Run the default mode three times and --failed-upgrade three times. Run each without --engine, so it covers WebKit and then Chrome, as 17-check.sh's upgrade and upgrade-failed steps do.
- Write each run to its own file, W/t3-default-N.txt or W/t3-failed-N.txt for N = 1, 2, 3, with the exit status in a file beside it named the same plus .exit.
- Give each run a 600000 ms limit, one run per command.
- After each run, pgrep -f sprinkles-261216-tsx must print nothing: the walk stops its own servers. Stop any leftover of your own by its pid.
- If a run fails, keep its output and weaken or skip no line. Find whether the fault is the walk's or the app's.
  - The walk's: fix it in the walk file, commit the fix, and start the three runs again.
  - The app's: stop and report the failing lines verbatim. Nothing under app/ changes in this item.

(c) The SUMMARY records:
- every run's last line, and its INFO lines for each engine (the new count line and the aborted count line);
- the negative probe's FAIL lines, verbatim;
- the process list from the set-up;
- that nothing under app/ changed, so this item does not move main's deploy safety;
- the interpretation of "zero requests" in the objective (the open check GET /api/state counted, printed and allowed), stated so the orchestrator can accept or redirect it.
It does not touch 17-RECORD.md or Mark's List.
  </action>
  <verify>
    <automated>W="${TMPDIR:-/tmp}"; W="${W%/}/sprinkles-261216-tsx"; ok=1; for m in default failed; do for i in 1 2 3; do f="$W/t3-$m-$i.txt"; good=1; [ "$(cat "$f.exit" 2>/dev/null)" = 0 ] && grep -q '^WALK PASS ' "$f" && ! grep -q '^FAIL' "$f" || good=0; for E in webkit chrome; do grep -q "^PASS $E the new build.s open run asked for the sync lock the walk holds and was told busy" "$f" && grep -q "^PASS $E the new build made no sync request while it was read" "$f" || good=0; done; [ "$good" -eq 1 ] || { echo "NOT PASS $f"; ok=0; }; grep -E '^(INFO|WALK)' "$f"; done; done; n="$W/t3-nolock-webkit.txt"; { grep -q '^WALK FAIL ' "$n" && grep -q '^FAIL webkit the new build.s open run asked for the sync lock' "$n" && grep '^FAIL webkit the new build made no sync request while it was read' "$n" > "$W/t3-nolock-request-line.txt" && grep -q '/api/changes' "$W/t3-nolock-request-line.txt"; } || { echo "THE PROBE DID NOT FAIL AS EXPECTED"; ok=0; }; git diff --quiet HEAD -- .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs || { echo "THE WALK FILE HAS UNCOMMITTED CHANGES"; ok=0; }; if pgrep -f sprinkles-261216-tsx >/dev/null; then echo "A PROCESS OF THIS ITEM IS STILL RUNNING"; ok=0; fi; [ "$ok" -eq 1 ]</automated>
  </verify>
  <acceptance_criteria>
    - The verify command's exit status. At HEAD, no run file exists and the default mode ends WALK FAIL 1 lines in WebKit. After the change, all six run files end WALK PASS with exit status 0 and no FAIL line, each holds both new PASS lines for webkit and for chrome, and the probe file holds the lock line's FAIL and the request line's FAIL naming /api/changes [HEAD=error:1 EXPECT==0]
    - `git diff --quiet HEAD -- .planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs` succeeds after the probe, so the probe state is not left in the tree [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: the probe's own edit, before it is restored, makes it exit 1]
    - `W="${TMPDIR:-/tmp}"; W="${W%/}/sprinkles-261216-tsx"; N=$(git diff --name-only "$(cat "$W/base")") && test "$N" = ".planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs"` exits 0 before the SUMMARY is written: only the walk file differs from the base [HEAD=error:1 EXPECT==0]
  </acceptance_criteria>
  <done>The checks fail without the lock and pass with it. The upgrade step (default mode) and the upgrade-failed step pass in WebKit and Chrome, three runs each. The SUMMARY holds the evidence, and the tree holds only the committed walk change.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| walk → its own browser contexts | The init script runs inside pages the walk opens: the old build, the new build, the holder page |
| walk → local dev entry | wrangler dev with a local D1 on 127.0.0.1. No hosted store, account or token is reached |
| this item ↔ parallel batch items | Other worktrees may run walks and servers at the same time on the same Mac |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261216-tsx-01 | Tampering | 17-upgrade-walk.mjs's proof (a walk that passes without proving that the upgrade keeps every row) | high | mitigate | The comparison names (COMPARED, PROFILE_STORES, SYNC_STATE_FIELDS, sameRows, syncStateFields, differing, isDeepStrictEqual, settled) are guarded by the removed-lines gate. The lock's effect is shown in the page by the lock line, and requests are counted in the page in both engines by the request line. Task 3's probe shows both lines fail without the lock, and the probe state is restored and never committed. |
| T-261216-tsx-02 | Repudiation | the open check that the request line allows | medium | mitigate | Exactly one method and path is allowed, GET /api/state (DeviceState.jsx line 115; checkOnOpen writes nothing on the device). Every other /api/ path fails. The INFO line lists every request by method and path, the SUMMARY records it, and the objective states the interpretation for the orchestrator. |
| T-261216-tsx-03 | Tampering | the in-page recorder (wrapped fetch and lock request) | low | mitigate | It runs only in the walk's own contexts. It passes every call through with the same arguments and gives back the original's promise and the callback's value, so a held lock stays held. It records method and path only: no body and no header. |
| T-261216-tsx-04 | Information disclosure | walk output and the SUMMARY | low | mitigate | The walk reaches only the local dev entry. startServer removes every CLOUDFLARE_ variable from what it starts (15-offline-walk.mjs lines 170-171). The plan runs no remote wrangler command, no deploy and no Keychain read, and the SUMMARY quotes walk lines only. |
| T-261216-tsx-05 | Denial of service | parallel batch items' walks, servers and scratch folders | low | mitigate | This item uses its own TMPDIR (sprinkles-261216-tsx), so the Phase 15 walk's sprinkles-15 folder is not shared, and freePort gives every server its own port. The executor stops only processes whose arguments name its own folder or worktree, and starts no Vite dev or preview server. |
| T-261216-tsx-SC | Tampering | npm/pip/cargo installs | low | accept | No package is added or installed. A worktree without app/node_modules links the main checkout's (gitignored). |
</threat_model>

<planning_gates>
- API coverage: this item integrates no external API. The walk reaches only the app's own local /api/ through the dev entry, and nothing is added to any API's surface.
- Assumption delta: skipped. A quick-batch item has no ROADMAP phase section to scan.
- Schema push: none. No ORM or schema file is in scope.
</planning_gates>

<verification>
- Task 1 verify: the WebKit default mode passes with the two new PASS lines and the new INFO line.
- Task 2 verify: --failed-upgrade passes in both engines with the two new PASS lines for each engine.
- Task 3 verify: the probe fails as expected, six acceptance runs pass, the walk file is clean against HEAD, and none of this item's processes is left running.
- Scope: git diff --name-only against W/base lists only 17-upgrade-walk.mjs (and this item's SUMMARY). Nothing under app/, 17-sync-walk.mjs or 17-RECORD.md changes.
</verification>

<success_criteria>
- The upgrade step of 17-check.sh (node 17-upgrade-walk.mjs, no --engine) ends WALK PASS in WebKit and Chrome, three runs each. The upgrade-failed step does the same.
- Every deep-equal comparison is as it was. The WebKit line that failed (syncMeta 39 then 40 rows; the syncState device row moved) now passes because the new build sends no sync request while it is read.
- The walk reports, in both engines, how many /api/ requests the new build made while it was read, and fails if any is a request of a sync run.
- The checks are shown to fail when the lock is not held.
</success_criteria>

<output>
Create `.planning/quick/261216-tsx-fix-bug-sync-upgrade-walk-webkit-syncs-on-open-mark-answered/261216-tsx-SUMMARY.md` when done
</output>
