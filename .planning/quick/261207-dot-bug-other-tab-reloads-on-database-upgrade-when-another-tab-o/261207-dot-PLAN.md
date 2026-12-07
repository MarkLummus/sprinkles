---
phase: quick-261207-dot
plan: 01
quick_id: 261207-dot
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/store/db.js
  - app/src/store/db.test.js
  - app/src/store/repository.js
  - app/src/store/repository.test.js
  - app/src/main.jsx
  - .planning/quick/261207-dot-bug-other-tab-reloads-on-database-upgrade-when-another-tab-o/261207-dot-step-aside.mjs
autonomous: true
requirements:
  - bug-other-tab-reloads-on-database-upgrade

must_haves:
  truths:
    - "When another tab opens a newer database version, this tab first writes what the page holds through the hook main.jsx registers (repository.beforeStepAside(flushAllKeptDrafts)), on its connection that is still open, and only then closes the connection and reloads. The newer tab's own connection reads the draft the hook wrote, and the write comes before the reload (db.test.js, repository.test.js). On the code at 6aa1b42e the db.test.js case fails with the newer tab reading undefined."
    - "A hook that never settles holds the newer tab for STEP_ASIDE_MS (2000 ms) and no longer: nothing closes and nothing reloads before it, and at it the connection closes, the tab reloads once and the newer open finishes. A hook that rejects or throws still closes and reloads once, with no unhandled rejection. A hook that settles first leaves no timer behind."
    - "With nothing registered, the step-aside still lets the newer tab in without a blocked event, as today: the existing WR-08 test 'steps aside when a newer version asks' passes unchanged."
    - "The seam holds: db.js and repository.js import nothing under app/src/ui; db.js is still the only module under app/src that imports idb; DB_VERSION is still 10; main.jsx renders the same four boot lines and no new words."
    - "In Playwright WebKit and desktop Chrome, with a scratch DB_VERSION 11 build as the newer build: tab B's stored record draft equals its field's value at the moment its connection closed, B reopens on the newer build with that text in the field, and tab A (which pressed Update) opens the newer build with the app drawn. The same probe against a build of 6aa1b42e reports the loss with a FAIL line."
    - "The full app suite passes (cd app && npx vitest run); app/dist is untouched; no vite dev or vite preview is started; PID 14958 and port 4173 are untouched; every WebKit and Chrome the probe launched is closed."
  artifacts:
    - path: app/src/store/db.js
      provides: "blocking() writes through the beforeStepAside hook while the connection is open, bounded by STEP_ASIDE_MS, then closes and reloads whatever the hook answered"
      contains: "STEP_ASIDE_MS"
    - path: app/src/store/repository.js
      provides: "One hook slot and the beforeStepAside(hook) method beside onBlocked, read by openStore's option when the step-aside starts"
      contains: "beforeStepAside"
    - path: app/src/main.jsx
      provides: "Registers flushAllKeptDrafts as the step-aside hook, after the onBlocked registration"
      contains: "repository.beforeStepAside(flushAllKeptDrafts)"
    - path: app/src/store/db.test.js
      provides: "The write-before-step-aside case (red on the old code), the failing-hook cases, and the bound under a faked setTimeout"
      contains: "STEP_ASIDE_MS"
    - path: app/src/store/repository.test.js
      provides: "A hook registered through the seam writes a draft with saveDraft before the store steps aside"
      contains: "beforeStepAside"
    - path: .planning/quick/261207-dot-bug-other-tab-reloads-on-database-upgrade-when-another-tab-o/261207-dot-step-aside.mjs
      provides: "Playwright WebKit and Chrome probe of claim 4 with a scratch DB_VERSION 11 build, measuring the field at the moment the connection closes; last line STEP-ASIDE PASS n or STEP-ASIDE FAIL m"
      contains: "STEP-ASIDE PASS"
  key_links:
    - from: app/src/main.jsx
      to: app/src/ui/useKeptDraft.js
      via: "imports flushAllKeptDrafts, the same flush the Shell's Update uses"
      pattern: "flushAllKeptDrafts"
    - from: app/src/main.jsx
      to: app/src/store/repository.js
      via: "repository.beforeStepAside(flushAllKeptDrafts) fills the repository's one hook slot"
      pattern: "beforeStepAside\\(flushAllKeptDrafts\\)"
    - from: app/src/store/repository.js
      to: app/src/store/db.js
      via: "openStore({ onBlocked, beforeStepAside }): the option reads the slot when the step-aside starts, not when the store opens"
      pattern: "beforeStepAside"
---

<objective>
Fix Mark's List bug `bug-other-tab-reloads-on-database-upgrade` (state machine audit 2026-12-07, claim 4, `.planning/state-machines/2026-12-07-audit.md` line 12; severity major, latent: no build raises DB_VERSION today).

When another tab opens a newer database version, `blocking()` in app/src/store/db.js (lines 100-103) closes this tab's connection and reloads it at once. Typing still inside the draft writer's debounce is never written: the reload's pagehide flush finds the connection closed. Bishop measured the loss with a scratch DB_VERSION 11 build: 6 characters in Playwright WebKit and 32 in desktop Chrome.

The fix: before closing, write every kept draft with `flushAllKeptDrafts()` (app/src/ui/useKeptDraft.js). The connection is still open when the versionchange event arrives, so the writes go through it, and the upgrading tab waits as blocked until this tab closes. Then close and reload as today, whatever the flush answered.

Planner's choices (Claude's discretion, all reversible):
- The seam. db.js must not import UI code (D-06), so the flush travels as a hook, the way onBlocked already does. openStore takes a second option, `beforeStepAside`. repository.js keeps one hook slot and exposes `beforeStepAside(hook)` beside `onBlocked(listener)`. main.jsx, which already registers onBlocked, registers `flushAllKeptDrafts`. "Step aside" is the word the existing WR-08 test already uses for this event.
- The bound, `STEP_ASIDE_MS = 2000`, exported from db.js. flushAllKeptDrafts runs at most five rounds, each one small drafts write per mounted writer, which takes far less than this even on the iPad. While the flush runs, the newer tab shows its existing boot line ("Close other Sprinkles tabs to finish updating."), so the bound is kept short. newBuild's 10 s covers a worker takeover, not an IndexedDB write, so it is not reused here.
- Close and reload run in the one continuation after the hook settles, with no timer or task between them. flushAllKeptDrafts' comment (useKeptDraft.js 201-207) relies on this so that no keystroke can land between its last check and the reload.

Known consequence, accepted by the item ("the upgrading tab waits as blocked until this tab closes"): while this tab writes (milliseconds normally, STEP_ASIDE_MS at most), the newer tab's onBlocked fires and it shows its existing boot line. No words change. The probe in Task 3 prints a NOTE saying whether the line appeared.

Out of scope: Shell.jsx (261207-dov), newBuild.js (261207-dos), PrivacyPage.jsx (261207-dou), useKeptDraft.js (read only), RecipePage's pagehide comment, and DB_VERSION (stays 10).

Output: RED-first store tests, the bounded step-aside in db.js, the hook slot in repository.js, the registration in main.jsx, and a WebKit and Chrome probe kept beside this plan that discriminates the base build from the fix.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md
@app/src/store/db.js
@app/src/main.jsx

<interfaces>
Read from the tree at 6aa1b42e. The executor does not need to explore further.

- app/src/store/db.js (105 lines). Line 1 imports openDB from 'idb'. Line 8 is `export const DB_VERSION = 10;`. upgradeStores is at 20-78. The openStore header comment is at 80-82 (D-06, and "`onBlocked` is told when this open has to wait for another tab (WR-08)"). `export function openStore({ onBlocked = () => {} } = {})` is at 83 and returns openDB(DB_NAME, DB_VERSION, { upgrade, blocked, blocking }). blocked() at 91-93 calls onBlocked(). The comment above blocking() is at 94-99 and is the one this plan rewrites. `blocking(currentVersion, blockedVersion, event)` at 100-103 runs event.target.close() and then globalThis.location?.reload(). event.target is the raw IDBDatabase, and idb 8.0.3 ignores the callback's return value.
- app/src/store/repository.js (544 lines). createRepository at 68. Its comment at 69-71 explains the `blocked` flag and the single `blockedListener` slot (72-73). openStore({ onBlocked() { blocked = true; blockedListener?.() } }) is at 74-79. The returned object opens with `onBlocked(listener)` at 109-112. saveDraft(record) at 468-497 resolves true or false. `export const repository = createRepository();` at 544 opens the store when the module is imported.
- app/src/main.jsx (64 lines). Imports at 1-18; `repository` comes from './store/repository.js' at 10. STORE_BLOCKED_LINE is at 23. `repository.onBlocked(...)` with its comment is at 34-38, before the first await at 42. Four `className="app-boot"` lines at 25, 37, 45 and 55.
- app/src/ui/useKeptDraft.js (read only). The keptWriters and unmountWrites registry is at 192-199. `export async function flushAllKeptDrafts()` at 208-222 resolves true or false and never rejects. It awaits Promise.allSettled over every writer's flush, up to five rounds.
- app/src/store/db.test.js (412 lines). Environment is node. fake-indexeddb 6.2.5 constructors are set on globalThis at 17-50. beforeEach at 81 installs a fresh IDBFactory. holdOpen(version) is at 234. until(condition) at 246 waits in setTimeout(0) ticks, so do NOT use it while setTimeout is faked. describe 'openStore, when another tab holds the old version open (WR-08)' is at 254, with afterEach vi.unstubAllGlobals() at 255. Its existing 'steps aside when a newer version asks: it closes its connection and reloads the tab' test at 276-297 rejects if the newer open sees blocked; it stays unchanged. The static ratchet at 389-412 scans db.js for deleteObjectStore( and .clear( outside the reset block, so use bare clearTimeout(timer).
- app/src/store/repository.test.js. The first import is 'fake-indexeddb/auto'. beforeEach at 18 installs a fresh IDBFactory. makeDraft(versionId, overrides) is at 24. describe 'drafts, through the repository seam' is at 28.
- fake-indexeddb 6.2.5 schedules its own tasks with setImmediate (build/esm/lib/scheduling.js). When the old connection does not close inside the versionchange event, it fires blocked at the newer request and polls with setImmediate until the old connection closes. `vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })` leaves that polling real. The planner checked this in a scratch prototype: the bound, rejection, no-hook and write-before-close cases all pass against the planned shape, and the write-before-close case fails against the db.js at 6aa1b42e with "expected undefined to deeply equal".
</interfaces>
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1 (tracer): a tab stepping aside for a newer database version writes its kept drafts first, through a hook main.jsx registers. RED tests first, then db.js, repository.js and main.jsx</name>
  <files>app/src/store/db.test.js, app/src/store/repository.test.js, app/src/store/db.js, app/src/store/repository.js, app/src/main.jsx</files>
  <read_first>
    - app/src/store/db.js (whole file)
    - app/src/store/repository.js lines 64-112
    - app/src/main.jsx (whole file)
    - app/src/ui/useKeptDraft.js lines 192-222 (read only)
    - app/src/store/db.test.js lines 1-50, 81-86, 233-298
    - app/src/store/repository.test.js lines 1-30
  </read_first>
  <behavior>
    - D1 (db.test.js, new, inside the WR-08 describe after the existing step-aside test). Stub location with a reload that pushes 'reload' to an order list. Open with openStore({ beforeStepAside }), where the hook puts a drafts record ({ versionId: 'stepping-aside', kind: 'record', payload: { atTheMachine: 'typed' } }) through the connection openStore resolved to, then pushes 'written'. Run a raw indexedDB.open(DB_NAME, DB_VERSION + 1). It may see blocked while the hook writes and must not treat that as a failure. When it resolves, its own connection reads the record from drafts (toEqual), the order list equals ['written', 'reload'], and a transaction on the old connection throws. RED on the old code: the newer connection reads undefined.
    - D2 (db.test.js, new). A hook that returns a rejected promise, and in a second case a hook that throws synchronously. Each case still closes the connection and reloads exactly once, the newer open resolves at DB_VERSION + 1, and no unhandled rejection is reported. This passes on the old code by design, because the hook is ignored; it pins "close and reload either way".
    - R1 (repository.test.js, new describe 'stepping aside for a newer database version, through the repository seam'). createRepository() first. Then register repository.beforeStepAside(() => repository.saveDraft(makeDraft('stepping-aside'))) after the open has started, which is the real order: main.jsx registers after repository.js's import has opened the store. Await one getDraft so the open has finished, and stub location. Do a raw open at DB_VERSION + 1, with DB_NAME and DB_VERSION imported from './db.js'. Its drafts store then holds makeDraft('stepping-aside') (toEqual), and reload was called once. RED on the old code: beforeStepAside is not a function.
    - The existing test 'steps aside when a newer version asks: it closes its connection and reloads the tab' stays unchanged and green. With nothing registered there is still no blocked event.
  </behavior>
  <action>
    Implements bug-other-tab-reloads-on-database-upgrade (audit claim 4).

    RED. Write D1 and D2 in app/src/store/db.test.js inside the WR-08 describe, and R1 in app/src/store/repository.test.js, as the behavior block describes. Use awaited promises, never fixed sleeps. Run them against the unchanged source. D1 must fail with the newer connection reading undefined, and R1 must fail because the method is missing. If D1 passes on the old code, stop and report: the test is not measuring the step-aside. Commit with the message `test(261207-dot): a tab stepping aside must write its kept drafts first (RED)`.

    db.js.
    - openStore takes a second option, beforeStepAside, whose default is a function that does nothing. Keep onBlocked as it is.
    - In blocking(currentVersion, blockedVersion, event), keep the raw connection (event.target). Call the hook so that a synchronous throw becomes a rejection, for example by calling it inside a new promise's executor and resolving with its result. Swallow any rejection.
    - Then, in the one continuation after the hook settles, close the connection and call globalThis.location?.reload(). Put no timer and no extra task between the hook settling and the close.
    - blocking() itself returns at once, because idb ignores its return value. It starts the chain and does not await.
    - db.js gains no import. The hook is a parameter, so the store still imports nothing under app/src/ui (D-06 seam), and db.js stays the only module that imports idb.

    db.js comments.
    - Rewrite the comment above blocking() (lines 94-99). It should say: a newer version wants the database (WR-08) and this tab is the old one. The connection is still open, so the tab first writes what the page holds through beforeStepAside (main.jsx registers the kept-draft flush through the repository). The newer tab waits as blocked meanwhile. Then, whatever the hook answered, the connection closes and the tab reloads onto the new build. Only typing that lands after the close goes unwritten, between the reload starting and the page going away, because the reload's pagehide flush finds the connection closed. `location` is absent under the node test environment.
    - Drop the old sentence that accepted losing the last typing, and its cross-reference to RecipePage's pagehide comment.
    - Name no millisecond figure in this comment. Task 2 adds the bound by its constant name.
    - Extend the openStore header comment (80-82) by one clause naming beforeStepAside: it is awaited before this tab lets a newer one in.

    repository.js.
    - Next to `blocked` and `blockedListener` (72-73), add one hook slot, null at first. Give it a comment in the file's style: main.jsx fills it with the kept-draft flush; the store cannot import the UI.
    - Pass openStore a beforeStepAside function that reads the slot when it is called (when the step-aside starts, not when the store opens). It calls the hook when one is registered and returns its result, and returns nothing otherwise.
    - Add the method beforeStepAside(hook), which sets the slot, right after onBlocked(listener) in the returned object.
    - No replay flag is needed, unlike onBlocked. main.jsx registers synchronously before its first await, and a versionchange event can only reach an open that has already succeeded.

    main.jsx.
    - Import flushAllKeptDrafts from './ui/useKeptDraft.js'.
    - After the onBlocked block (34-38), add a comment in the file's style: another tab opened a newer database version (WR-08), so every kept draft is written before this tab closes its connection and reloads onto the new build. Then call repository.beforeStepAside(flushAllKeptDrafts).
    - Nothing rendered changes: no new words on screen, and the four boot lines stay as they are.

    GREEN. Run the two test files until they pass. Commit with the message `fix(261207-dot): write kept drafts before stepping aside for a newer database version`. All commit messages and comments are in English.
  </action>
  <verify>
    <automated>cd app && npx vitest run src/store/db.test.js src/store/repository.test.js</automated>
    <automated>grep -v '^\s*//' app/src/store/repository.js | grep -c beforeStepAside  [HEAD=0 EXPECT>=2]</automated>
    <automated>grep -c 'repository.beforeStepAside(flushAllKeptDrafts)' app/src/main.jsx  [HEAD=0 EXPECT>=1]</automated>
    <automated>sed -n '/^export function openStore/,$p' app/src/store/db.js | grep -c '250 ms'  [HEAD=1 EXPECT==0]</automated>
    <automated>The four invariants in the verification section still hold.</automated>
  </verify>
  <done>D1 and R1 were committed RED, failing for the stated reasons, before any source change. All of D1, D2 and R1 and the existing WR-08 tests now pass. db.js awaits the registered hook before it closes and reloads, and does both either way. repository.js has the slot and the method. main.jsx registers flushAllKeptDrafts. Every gate above reads its EXPECT value.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: a write that never settles cannot hold the newer tab's upgrade for more than STEP_ASIDE_MS</name>
  <files>app/src/store/db.test.js, app/src/store/db.js</files>
  <read_first>
    - app/src/store/db.js (the openStore block as Task 1 left it)
    - app/src/store/db.test.js (the WR-08 describe as Task 1 left it)
  </read_first>
  <behavior>
    - B1 (db.test.js, new, WR-08 describe).
      - Call vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }) before openStore, and restore real timers in an afterEach or finally.
      - Use a hook that records it was called and returns a promise that never settles, and stub location.reload.
      - Start a raw newer open and keep its promise. Wait in awaited setImmediate ticks, with a bounded loop and not until(), until the hook was called.
      - Advance by STEP_ASIDE_MS - 1 and drain a few setImmediate ticks. Expect reload not yet called and the newer open not yet resolved.
      - Advance by 1. Expect reload called exactly once, and the newer open resolves at DB_VERSION + 1.
      - RED before the bound: reload is never called.
    - B2 (db.test.js, new). Under the same faked setTimeout, a hook that resolves at once. After the step-aside, reload was called once and vi.getTimerCount() is 0, because the bound's timer was cleared.
    - D1, D2, R1 and the existing step-aside test stay green.
  </behavior>
  <action>
    Implements the bound the item asks for: a flush that never settles cannot hold the other tab's upgrade forever, and the tab closes and reloads after it either way.

    RED. Write B1 and B2 as the behavior block describes, importing STEP_ASIDE_MS from './db.js'. Run them: B1 must fail because reload is never called. Commit with the message `test(261207-dot): bound the step-aside wait (RED)`.

    GREEN, in app/src/store/db.js.
    - Export STEP_ASIDE_MS = 2000, just above the openStore header comment. Give it a short comment: how long a tab stepping aside waits for its last writes before it lets the newer tab in anyway, and why 2000. Five flush rounds of small drafts writes take far less, even on the iPad. The newer tab shows its "close other tabs" line meanwhile, so the bound stays short.
    - In blocking(), race the hook's settled promise (rejections already swallowed) against a promise that a setTimeout of STEP_ASIDE_MS resolves.
    - Whichever comes first, clear the timer with bare clearTimeout(timer), then close the connection and reload, in that one continuation. When the hook wins, there is still no task between it settling and the close.
    - Add one sentence naming STEP_ASIDE_MS to the comment above blocking().
    - No re-entry guard and no other configurability: one versionchange per newer open is the case that exists.

    Run db.test.js until it passes, then commit with the message `fix(261207-dot): close and reload after STEP_ASIDE_MS when the write never settles`.
  </action>
  <verify>
    <automated>cd app && npx vitest run src/store/db.test.js src/store/repository.test.js</automated>
    <automated>grep -v '^\s*//' app/src/store/db.js | grep -c STEP_ASIDE_MS  [HEAD=0 EXPECT>=2]</automated>
    <automated>grep -v '^\s*//' app/src/store/db.test.js | grep -c STEP_ASIDE_MS  [HEAD=0 EXPECT>=2]</automated>
    <automated>The four invariants in the verification section still hold.</automated>
  </verify>
  <done>B1 was committed RED. B1, B2, D1, D2, R1 and every existing db and repository test now pass. A hook that never settles holds the newer open for exactly STEP_ASIDE_MS, and a hook that settles first leaves no timer. The static ratchet still passes.</done>
</task>

<task type="auto">
  <name>Task 3: show the fix in Playwright WebKit and desktop Chrome with a scratch DB_VERSION 11 build, against the base build too, and run the full suite</name>
  <files>.planning/quick/261207-dot-bug-other-tab-reloads-on-database-upgrade-when-another-tab-o/261207-dot-step-aside.mjs</files>
  <precondition>app/node_modules/.bin/wrangler, app/node_modules/playwright-core/index.mjs, ~/Library/Caches/ms-playwright/webkit-2359 and /Applications/Google Chrome.app exist (checked by the planner on 2026-12-07). Nothing is installed.</precondition>
  <read_first>
    - /private/tmp/claude-501/s/406562103699/scratchpad/sma15/claim4.mjs (Bishop's 47-line probe to adapt; read only; if the scratchpad has been cleared, the action below is complete without it)
    - /private/tmp/claude-501/s/406562103699/scratchpad/sma15/lib.mjs lines 1-28 (twoBuildsLaunch, the swap pattern; read only)
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs lines 1-30 (usage header style), 60-110 (PROBE_DIST and WRANGLER guards, SCRATCH, sleep, within, pass, fail, check, tally, freePort), 133-160 (startServer), 279-330 (openControlled, nudge, waitForUpdate), 876-890 (buildRebuilt: an app/ copy with node_modules symlinked, built with the copy's vite), 916 (the isScript guard: importing the walk runs nothing)
  </read_first>
  <action>
    Write the probe as an ES module beside this plan.

    Header comment, in the style of the walk's header:
    - What the probe measures: claim 4 of the 2026-12-07 audit, with the field's value at the moment the old tab's connection closes.
    - Usage from the repo root: PROBE_DIST set to a scratch build, WRANGLER set to "$(pwd)/app/node_modules/.bin/wrangler", then node on the probe.
    - Its output: PASS, FAIL and NOTE lines, each with the engine in brackets. The last line is STEP-ASIDE PASS n (exit 0) or STEP-ASIDE FAIL m (exit 1).
    - Every result is Playwright WebKit or desktop Chrome and is device-unverified.

    Imports. Take the named helpers from the walk module (it guards PROBE_DIST, refuses app/dist, requires WRANGLER, and runs nothing on import). Take webkit and chromium from app/node_modules/playwright-core/index.mjs.

    The newer build:
    - Copy app/ into SCRATCH/app-dot-v11, without node_modules, dist and .vite, and symlink app/node_modules into the copy.
    - In the copy's src/store/db.js, replace the DB_VERSION declaration's number n with n + 1. Throw if the declaration is not found.
    - Append to the copy's src/main.jsx one line setting globalThis.__dotNewer = true.
    - Build with the copy's node_modules/vite/bin/vite.js to SCRATCH/dist-dot-v11 with --emptyOutDir. Throw on a non-zero status.
    - The checkout's app/ is never edited, and its DB_VERSION never moves.

    Setup, per engine (WebKit through webkit.launch(), Chrome through chromium.launch with channel 'chrome'):
    - Take an ephemeral port from freePort and serve PROBE_DIST with startServer, labelled dot-ENGINE-a. Never use port 4173.
    - openControlled gives the context and tab A.
    - Add an init script to the context that records, in sessionStorage under dot-boot-lines, every text the .app-boot paragraph shows (a MutationObserver on the document).
    - Open tab B in the same context at /notebook/pineapple/pineapple-v1 and wait for navigator.serviceWorker.controller.
    - Click the button named 'Record another' (exact), click textarea[aria-label="At the machine"], type 'tab B line', and wait 600 ms so that the debounce writes it.
    - Stop the server and serve SCRATCH/dist-dot-v11 on the same port (label dot-ENGINE-b). nudge tab A, and run waitForUpdate on A with a 15 s limit.

    The measurement, in tab B:
    - Replace IDBDatabase.prototype.close with a wrapper. The wrapper stores the field's value in sessionStorage under dot-at-close, sets window.__dotClosed, then calls the original.
    - Start a 40 ms interval. Each tick appends one digit to the field through the native HTMLTextAreaElement value setter, dispatches a bubbling input event, and stores the value under dot-typed. It stops once __dotClosed is set, or after 100 keystrokes.
    - Wait 200 ms, then click Update in A (.shell__tools > button.sc-barbtn).
    - Wait, up to 20 s each, until A shows globalThis.__dotNewer and .shell, and until B does the same. B's page object survives its reload.
    - Read from B: dot-at-close and dot-typed, and the field's value after its restore (wait up to 5 s for the textarea). Read the record drafts' payload.atTheMachine through a fresh indexedDB.open('sprinkles') with no version, closed after the read. Read A's dot-boot-lines.

    Checks per engine:
    1. Typing was still inside the debounce when the newer build arrived: dot-at-close is longer than 'tab B line'. Otherwise the run proves nothing.
    2. The other tab wrote its typing before stepping aside: the stored record draft equals dot-at-close. On failure, print both values and the characters lost.
    3. The other tab reopened on the newer build with its typing: B shows __dotNewer, and its field holds dot-at-close.
    4. The pressing tab opened the newer build: A shows __dotNewer and .shell.

    Also print a NOTE with A's boot lines. "Close other Sprinkles tabs to finish updating." among them means the newer tab saw blocked while B wrote; that is informational, not a check. Close the browser and stop the server in a finally on every path.

    Runs, in order:
    1. Keep the PIDs from pgrep -f 'ms-playwright/webkit-2359' and pgrep -f 'playwright_chromiumdev_profile' as the before set. Mark's own Chrome runs from the same app bundle, so never match on the Chrome app path, and never kill a process outside these two patterns.
    2. Make D with mktemp -d "${TMPDIR:-/tmp}/sprinkles-dot.XXXXXX".
    3. Build the fixed tree with npm --prefix app run build -- --outDir "$D/dist" --emptyOutDir.
    4. Build the base:
       - mkdir "$D/base", then git archive 6aa1b42e app | tar -x -C "$D/base".
       - Symlink the repo's app/node_modules to "$D/base/app/node_modules".
       - npm --prefix "$D/base/app" run build -- --outDir "$D/dist-base" --emptyOutDir.
    5. Run the probe with PROBE_DIST="$D/dist-base". Expected: check 2 prints FAIL in both engines, with the characters lost (Bishop measured 6 and 32), and the run ends STEP-ASIDE FAIL.
       - If an engine passes check 2 on the base, rerun once.
       - If it still passes, record it in the SUMMARY as a non-discriminating run in that engine. Task 1's RED commit remains the proof against the old code.
    6. Run the probe with PROBE_DIST="$D/dist". Expected: STEP-ASIDE PASS 8, which is four checks in two engines.
    7. Run the full suite with cd app && npx vitest run.
    8. Compare the PIDs matching the two patterns with the before set: kill only new ones this run left, and report any.

    Paste both probe outputs, the NOTE lines and the suite tally into the SUMMARY.

    Never build to app/dist, never start vite dev or vite preview, never touch PID 14958, and do not deploy. Commit the probe with the message `test(261207-dot): WebKit and Chrome probe of the step-aside with a scratch DB_VERSION 11 build`.
  </action>
  <verify>
    <automated>PROBE_DIST="$D/dist" WRANGLER="$(pwd)/app/node_modules/.bin/wrangler" node .planning/quick/261207-dot-bug-other-tab-reloads-on-database-upgrade-when-another-tab-o/261207-dot-step-aside.mjs | tail -1 prints STEP-ASIDE PASS 8 (exit 0). The same command with PROBE_DIST="$D/dist-base" prints a FAIL line for check 2 and ends STEP-ASIDE FAIL (exit 1).</automated>
    <automated>cd app && npx vitest run</automated>
    <automated>find app/dist -newer "$D" | wc -l prints 0. app/dist is git-ignored and was last built 2026-12-06; D is the mktemp folder made in step 2.</automated>
  </verify>
  <done>The probe exists beside this plan and runs in both engines. On the fixed build it ends STEP-ASIDE PASS 8. On the 6aa1b42e build, check 2 fails with the characters lost, or a non-discriminating engine is recorded after one rerun. The full suite passes. No browser this run started is left open, and app/dist, port 4173 and PID 14958 are untouched.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| other tab (same origin) to this tab, through IndexedDB versionchange | A tab on a newer build asks this tab's connection to close; the event is trusted to start the step-aside but not to wait on it without limit |
| store (app/src/store) to UI (app/src/ui) | The store may not import UI code (D-06); the flush crosses only as a registered hook |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261207-dot-01 | Tampering (integrity of the maker's record) | db.js blocking() | high | mitigate | Task 1: the hook (flushAllKeptDrafts) writes every kept draft through the still-open connection before close; D1, R1 and probe check 2 prove the stored draft equals the field at the close |
| T-261207-dot-02 | Denial of service | db.js blocking(), the newer tab's open | medium | mitigate | Task 2: STEP_ASIDE_MS (2000 ms) bounds the wait; close and reload run either way, on a rejection, on a throw and at the bound (D2, B1, B2) |
| T-261207-dot-03 | Elevation of privilege (seam breach) | db.js, repository.js | low | mitigate | The flush crosses as a parameter registered by main.jsx; gates assert db.js and repository.js import nothing under app/src/ui and that db.js is still the only idb importer |
| T-261207-dot-04 | Information disclosure | drafts store | low | accept | Drafts stay in this device's own IndexedDB and are never exported (repository.js FILE_STORES); the step-aside adds no network call and no new storage |
| T-261207-dot-SC | Tampering | npm/pip/cargo installs | high | accept | No package is installed or upgraded. playwright-core, WebKit 2359 and wrangler are already in app/node_modules and the Playwright cache; the base build symlinks the existing app/node_modules |
</threat_model>

<verification>
- `cd app && npx vitest run` passes in full (Task 3).
- The probe on the fixed build ends STEP-ASIDE PASS 8. On the 6aa1b42e build, check 2 fails (Task 3).
- The Task 1 and Task 2 gates read their EXPECT values.
- Four invariants. Each already holds at 6aa1b42e and must still hold after every task. They are guards, not progress gates.
  1. The store imports nothing from the UI: `cat app/src/store/db.js app/src/store/repository.js | grep -Ec "from '(\.\./)+ui/"` prints 0.
  2. db.js is the only idb importer: `grep -rl "from 'idb'" app/src` prints app/src/store/db.js and nothing else.
  3. DB_VERSION is not raised: `grep -n 'export const DB_VERSION' app/src/store/db.js` prints line 8 holding the value 10.
  4. No words change on screen: `git diff 6aa1b42e -- app/src/main.jsx | grep '^[-+]' | grep -c 'app-boot\|STORE_BLOCKED_LINE ='` prints 0.
- After the merge (the orchestrator's step, a batch constraint): the full suite and `sh .planning/phases/15-sprinkles-opens-with-no-connection/15-check.sh`, which must end "PHASE15 PASS".
- Not done, on purpose: no deploy, no DB_VERSION raise, no vite dev or second vite preview, PID 14958 untouched.
</verification>

<success_criteria>
- Another tab opening a newer database version no longer costs this tab its last typing. The kept drafts are written before the connection closes (jsdom-free store tests, plus Playwright WebKit and desktop Chrome, device-unverified).
- A flush that never settles holds the newer tab for at most STEP_ASIDE_MS, and the tab closes and reloads either way.
- The store-to-UI seam, the single idb importer, DB_VERSION 10 and the on-screen words are all unchanged.
- A test that fails on the old code is committed RED before the fix.
</success_criteria>

<output>
Create `.planning/quick/261207-dot-bug-other-tab-reloads-on-database-upgrade-when-another-tab-o/261207-dot-SUMMARY.md` when done
</output>
