---
phase: quick-261214-rnx
plan: 01
quick_id: 261214-rnx
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/ThisDevicePage.test.jsx
  - app/src/ui/Shell.behind.test.jsx
  - app/src/ui/ThisDevicePage.jsx
  - app/src/ui/DeviceState.jsx
  - app/src/ui/deviceStateContext.js
  - .planning/quick/261214-rnx-this-device-when-the-device-is-not-behind-decide-this-devic/261214-rnx-this-device-probe.mjs
autonomous: true
requirements:
  - decide-this-device-now-line

must_haves:
  truths:
    - "On a joined device that is not behind and has nothing waiting, /this-device shows under the Page title the library State block with the tick, the lead 'Up to date', the line 'Nothing to send.' and no button (sketch 021 decision 9, frames now1 and nowA)."
    - "On a joined device that is not behind with changes saved since its copy, the block shows the ring, the lead 'N changes waiting' ('1 change waiting' for one, the count in full), the line 'Saved on this device, not yet sent.' and no button (frames now2 and nowW); a Save in the same tab moves the count with no reload."
    - "Until the device's open-time check has answered and its waiting count has been read, and in every build without the central store, the page shows its Page title only, as built today: it never says 'Up to date' before it knows."
    - "A device that is behind shows the page exactly as built: 'Update needed', its line, and Update when a new build waits."
    - "In Playwright WebKit and the installed Google Chrome, 1366 by 1024 with a coarse pointer, on a scratch build with the central store compiled in, the block is 640 by 98.7 and stands 20 under the Page title in both cases, its markup, words, mark and boxes equal to the board's frames now1, now2, nowA and nowW within 0.5 px; the bar has no status item and Search, Import and Export stand where the board has them."
    - "No CSS, token or library file changes; the page uses library pieces only. Nothing is device-verified."
  artifacts:
    - path: app/src/ui/ThisDevicePage.jsx
      provides: "the not-behind State block in its two cases, shown only once the device state is known"
      contains: "Nothing to send."
    - path: app/src/ui/DeviceState.jsx
      provides: "the provider's value gains `known`: the open-time check has settled and the waiting count has been read"
      contains: "known"
    - path: app/src/ui/deviceStateContext.js
      provides: "with no provider the device state is not known, so the page keeps its title only"
      contains: "known: false"
    - path: .planning/quick/261214-rnx-this-device-when-the-device-is-not-behind-decide-this-devic/261214-rnx-this-device-probe.mjs
      provides: "the side-by-side probe: the built page and the snapshot's frames, WebKit and Chrome, with READ/PASS/FAIL lines and screenshots"
      contains: "channel: 'chrome'"
  key_links:
    - from: app/src/ui/DeviceState.jsx
      to: app/src/store/repository.js
      via: "repository.waitingCount() (the records whose body differs from their syncMeta base, or that have none), re-read on every storeChangeRevision; the first answer sets counted"
      pattern: "waitingCount"
    - from: app/src/ui/DeviceState.jsx
      to: app/src/ui/ThisDevicePage.jsx
      via: "DeviceStateContext value { behind, waiting, known }, read through useDeviceState() in deviceStateContext.js (ThisDevicePage never imports DeviceState.jsx; tests/hosting-repo.test.js holds that)"
      pattern: "useDeviceState"
    - from: app/src/ui/ThisDevicePage.jsx
      to: app/src/ui/library/StateBlock.jsx
      via: "StateBlock with mark 'up-to-date' or 'waiting', a lead, a detail and no action, directly after the Reading layout's Page title (sketch 018 decision 44 puts it 20 below)"
      pattern: "StateBlock"
---

<objective>
Build the State block of sketch 021 decision 9 (row `decide-this-device-now-line`, Mark's answer "Nothing to send."): /this-device on a device that is not behind shows, under its Page title, the block drawn in `.planning/sketches/021-sync-in-the-bar/update-needed.html`, section "This device when the device is not behind", frames now1, now2, nowA and nowW. Today that page shows its Page title only.

- Nothing waiting: the tick, "Up to date", "Nothing to send.", no button.
- Changes saved and not sent: the ring, "N changes waiting" ("1 change waiting"), "Saved on this device, not yet sent.", no button (no Send now).
- Behind: unchanged, as built.

The count is the one Phase 16 already keeps and the bar already shows as "Update needed · N waiting" (the board says so): `repository.waitingCount()` counts the recipes, versions and batches whose body differs from the base the device last had from the central store (`syncMeta`, written by the first copy) or that have no base (`app/src/domain/waiting.js`). `DeviceStateProvider` holds it and re-reads it on the store's change signal. So both cases are planned; no storage is added.

One addition the board does not draw and the honest words need: the provider starts at not behind and nothing waiting before it has asked, so without a gate a behind device opened at /this-device would say "Up to date. Nothing to send." until its check answered, then turn to "Update needed". The provider's value gains `known` (the open-time check has settled, whatever its answer, and the count has been read once). The page shows the not-behind block only when `known` is true. With no provider (every build without the central store) `known` is false, so those builds keep the page as built today: the Page title only.

Purpose: the page the status item leads to says what is true on a device that is not behind, in the approved words, until Phase 17 replaces it with R4_Page.
Output: failing tests first (one commit), then the page and the provider's `known` (one commit), then a WebKit and Chrome probe that measures the built page side by side with the snapshot's frames (one commit), and the SUMMARY.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/STATE.md

Read only these:
- `.planning/sketches/021-sync-in-the-bar/README.md` lines 251-267 (decision 9's words, what is left out until Phase 17, the measures, the limit) and lines 69 (decision 9). The authority is the snapshot itself: `.planning/sketches/021-sync-in-the-bar/update-needed.html`, its CSS on lines 10-1300 and the whole board on line 1303; the section starts at the h3 "This device when the device is not behind". Its frames carry `data-measure="now1"`, `"now2"`, `"nowA"`, `"nowW"`. Read the markup of those four frames and the CSS rules for `.sc-read--undated .sc-h1 + *`, `.sc-state`, `.sc-state__mark`, `.sc-state__words`, `.sc-lead`, `.sc-body`.
- `.planning/sketches/018-control-library/CONTRACT.md` lines 84-88 (decision 44: what follows the Page title stands 20 below it).
- `app/src/ui/ThisDevicePage.jsx` (the whole file, 51 lines) and `app/src/ui/ThisDevicePage.test.jsx` (the whole file).
- `app/src/ui/DeviceState.jsx` (the whole file) and `app/src/ui/deviceStateContext.js` (the whole file).
- `app/src/ui/library/StateBlock.jsx` and `app/src/ui/library/StatusMark.jsx` (the marks 'up-to-date', a path, and 'waiting', a circle of r 7). Read only; not changed.
- `app/src/store/repository.js` lines 640-661 (`waitingCount`) and `app/src/domain/waiting.js`. Read only; not changed.
- `app/src/ui/Shell.behind.test.jsx` lines 1-170 (the harness: `joinedDevice()`, `spyTransport({ ahead, hold })`, `mountShell({ repository, transport, entry, provider })`, `settled()`, `item()`, `tools()`, `region()`), and lines 340-385 (the page tests that already route /this-device to the page).
- `app/tests/fake-central.js` lines 1-30 (its switches: `dataVersion`, `offline`).
- `.planning/quick/261214-dy3-bug-copy-end-not-said-on-policy-page-while-getting-your-copy/261214-dy3-copy-end-on-policy.mjs` lines 1-140 (the probe shape this plan's probe copies: PROBE_DIST, a node http server on 127.0.0.1 that refuses app/dist, READ/PASS/FAIL lines, the exit code) and `.planning/quick/261214-dy5-bug-start-with-hash-does-not-reload-on-a-device-with-no-copy/261214-dy5-PLAN.md` lines 106-113 (joining a device in the browser: `serviceWorkers: 'block'`, the init script deleting `Navigator.prototype.serviceWorker`, /api answered by `fakeCentral()` through `context.route`, Ready then Start; swapping in `fakeCentral({ dataVersion: DATA_VERSION + 1 })` to make the device behind).
- `.planning/canvas-generators/p16-measure.mjs` lines 1-48 (how the board's figures were taken: 1366 by 1024, `hasTouch: true` for the coarse pointer, deviceScaleFactor 1, `titleGap` as the next block's top minus the title's bottom). Read only.

Facts recorded at planning time (HEAD 98297db4):
- `useDeviceState()` returns `{ behind, waiting }`; with no provider, `{ behind: false, waiting: 0 }`. `DeviceStateProvider` is mounted only by `app/src/main.jsx`, only in a build made with `SPRINKLES_CENTRAL=on` and only on a device that has joined; it starts `behind` false and `waiting` 0, sets `behind` when `checkOnOpen` answers 'behind', and sets `waiting` from `repository.waitingCount()` on mount and on every `storeChangeRevision`.
- `checkOnOpen` reads every answer but a 426 as 'unknown' (offline, signed out, failed, ok alike) and never throws. The board's limit ("opened with no connection, a device that is in fact behind reads 'Up to date'") follows from that and is drawn; it stays.
- Records are never deleted (Import only puts), and the update pattern lifts every `syncMeta` base with its record, so the count has no gap a delete or an update would open. The count is of records, not of Saves: two Saves to one version read "1 change waiting"; a record changed back to its base reads none.
- The library already gives the size and place: `.sc-state` is `--app-col-page` wide (640 at 1366), and `.sc-read--undated .sc-h1 + *` puts it `--gap-m` (20) under the title. The board measured both cases 640 by 98.7, 20 under the title, in both engines; the behind block as built is 640 by 121.2. No CSS is needed.
- The board's frames now1 and now2 (WebKit): `state` 640 by 98.7, `titleGap` 20, tools x 950.5, 1081.4, 1209.8 (Chrome 954, 1083.8, 1210.8), stops "Places, Sprinkles, Search, Import, Export", no status item (`.planning/canvas-generators/p16-measure.json`).
- `npm --prefix app test -- src/ui/ThisDevicePage src/ui/Shell.behind src/ui/Shell.tools tests/hosting-repo src/ui/tabindex-scan src/ui/library/StateBlock`: 6 files, 198 tests pass; ThisDevicePage.test.jsx holds 6, Shell.behind.test.jsx 16.
- The seed has 8 recipes, 19 versions and 12 batches; seed batches carry no `notes` field.
- Google Chrome is installed (`channel: 'chrome'`); Playwright's own Chromium is not, WebKit is (webkit-2359). PID 14958 is Mark's own `vite preview --host` serving app/dist.

Not changed here, and why:
- The bar (`Shell.jsx`): the board says "The bar does not change"; in Phase 16 the status item stands only while the device is behind, so the page is reached by its address and by Update.
- The library (`StateBlock`, `StatusMark`, `ReadingLayout` and their CSS): the block is the library's as built.
- The behind branch of the page, `checkOnOpen`, `waitingCount`, `countWaiting`, the router.
- Left out until Phase 17, as the board says: Send now, the Result line, "Last sent", the Sign-in section and the policy link. Nothing new is said aloud; the Page title keeps taking focus on arrival (sketch 018 decision 30).

The executor works in a git worktree with no node_modules: run `npm --prefix app ci` before anything else. Write no Mark's List row anywhere. Do not start a Vite dev server, do not run a build into app/dist, do not signal PID 14958, do not deploy. Nothing in this plan is device-verified, and the SUMMARY says so.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Failing tests for the not-behind block, its count and its gate (RED)</name>
  <files>app/src/ui/ThisDevicePage.test.jsx, app/src/ui/Shell.behind.test.jsx</files>
  <behavior>
    ThisDevicePage.test.jsx (the page with its contexts handed in directly):
    - U1 not behind, known, nothing waiting: the State block is the title's next sibling; its mark is `svg.sc-state__mark` holding one path with d "M5 12.5l4.5 4.5L19 7.5" and no circle; the lead reads "Up to date"; the line reads "Nothing to send."; no button anywhere in the page; no `.sc-result`; the section has two children (the mark and the words); the title has focus.
    - U2, four cases (it.each over 1, 3, 12, 120): not behind, known, N waiting: the mark holds one circle (cx 12, cy 12, r 7) and no path; the lead reads "1 change waiting", "3 changes waiting", "12 changes waiting", "120 changes waiting"; the line reads "Saved on this device, not yet sent."; no button.
    - U4 not behind but not known (known false, waiting 3): the Page title only, no `.sc-state`, no button. Replaces the existing test "when the device is not behind, shows the Page title only".
    - U5 no DeviceStateContext provider at all (a build without the central store): the Page title only.
    - U6 behind with 3 waiting: the lead reads "Update needed", not a waiting lead.
    - The five existing behind tests stay as they are.
    Shell.behind.test.jsx (the real provider over fake-indexeddb and tests/fake-central.js), a new describe "This device on a device that is not behind (sketch 021 decision 9)":
    - I1 joined, central not ahead, entry /this-device: the block reads "Up to date" over "Nothing to send.", no button in it, no status item in the bar, the tools read Search, Import, Export, the region is empty, the title has focus.
    - I2 then a `saveVersion` through the repository in the same tab makes the lead "1 change waiting" with "Saved on this device, not yet sent." and the ring; a `saveBatch` and a `saveRecipe` after it make "3 changes waiting"; still no status item and no button.
    - I3 the open check held (spyTransport with `hold`, not ahead): after the request is sent and the count has had time to land, no `.sc-state`; after the answer, "Up to date".
    - I4 the open check held, central ahead: no `.sc-state` before the answer; after it the status item and the lead "Update needed".
    - I5 opened with no connection (transport `fakeCentral({ offline: true })`): "Up to date" over "Nothing to send." (the board's limit, as drawn).
    At HEAD: U1, the four U2 cases, I1, I2, I3 and I5 fail (nine); U4, U5, U6, I4 and every existing test pass.
  </behavior>
  <action>
First run `npm --prefix app ci` (the worktree has no node_modules).

In app/src/ui/ThisDevicePage.test.jsx (per sketch 021 decision 9):
1. Extend `mount` with three options: `known` (default true), `waiting` (default 0) and `provider` (default true). The DeviceStateContext value becomes `{ behind, waiting, known }`. With `provider` false, render the page inside the router and ShellUpdateContext only, with no DeviceStateContext around it.
2. Keep the five behind tests unchanged. Replace the last test ("when the device is not behind, shows the Page title only") with U4, and add U1, U2 (one it.each over the four counts with the expected lead for each), U5 and U6, as the behavior block states them. Put the board's words in constants at the top beside WITH_BUILD and WITHOUT_BUILD: "Up to date", "Nothing to send.", "Saved on this device, not yet sent.". Check the mark by its child elements (`path` with its `d`, `circle` with its `r`), not by markup strings.
3. Add one line to the header comment: decision 9 of sketch 021 (the block on a device that is not behind) and the gate (`known`).

In app/src/ui/Shell.behind.test.jsx, add a new describe after "the page the item leads to (decision 44, R4_Behind)" holding I1 to I5, using the file's own helpers: `joinedDevice()`, `spyTransport({ ahead: false })` and `spyTransport({ ahead: false, hold })`, `mountShell({ repository, transport, entry: '/this-device' })`, `settled()`, `item()`, `tools()`, `region()`. I2 saves through `repository.saveVersion({ ...version, reason: '...' })`, then `repository.saveBatch({ ...batch, notes: '...' })` and `repository.saveRecipe({ ...recipe, name: '...' })`, each inside act, and waits with `settled()` for the lead. I3 waits with `settled(() => sent.length >= 1)` and then about 30 ms inside act so the count's read has landed before it asserts no block, then releases the hold. I5 passes `transport: fakeCentral({ offline: true })` (import nothing new: `fakeCentral` is already imported). Words in the test inputs are English.

Run `npm --prefix app test -- src/ui/ThisDevicePage src/ui/Shell.behind`. Expect exactly nine failures (U1, the four U2 cases, I1, I2, I3 at its assertion after the answer, I5) and every other test passing: 13 tests in ThisDevicePage.test.jsx (5 failing), 21 in Shell.behind.test.jsx (4 failing). If another test fails, or one of the nine fails somewhere other than at the block's absence, stop and report: the test is wrong, not the page. Record the nine failure lines for the SUMMARY. Commit the two test files alone: `test(quick-261214-rnx): pin This device's block on a device that is not behind, and its gate`.
  </action>
  <verify>
    <automated>out=$(npm --prefix app test -- src/ui/ThisDevicePage src/ui/Shell.behind 2>&1); grep -qE 'Tests +9 failed [|] 25 passed [(]34[)]' <<<"$out" && echo "RED as planned: 9 failed, 25 passed"</automated>
    The run is expected to exit non-zero (nine failing tests), so its status is not the gate: the captured summary line is.
    Gate baselines:
    - tests in the two files [HEAD=22 EXPECT==34 @98297db4]; failing after this task [HEAD=0 EXPECT==9 @98297db4]
    - `grep -cF 'Nothing to send.' app/src/ui/ThisDevicePage.test.jsx` [HEAD=0 EXPECT>=1 @98297db4]
    - `grep -cF 'Nothing to send.' app/src/ui/Shell.behind.test.jsx` [HEAD=0 EXPECT>=1 @98297db4]
  </verify>
  <done>The RED commit holds only the two test files; the run shows exactly the nine named failures and 25 passing; the existing behind tests are unchanged.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The not-behind block on This device, shown once the device state is known (GREEN)</name>
  <files>app/src/ui/DeviceState.jsx, app/src/ui/deviceStateContext.js, app/src/ui/ThisDevicePage.jsx</files>
  <behavior>
    - The nine Task 1 failures pass; the 25 that passed still pass.
    - Shell.tools, hosting-repo, tabindex-scan and the StateBlock tests pass unchanged.
  </behavior>
  <action>
app/src/ui/DeviceState.jsx (the gate; the board draws no in-between state, so the page waits for both answers):
1. Add two pieces of state, `checked` and `counted`, both starting false.
2. In the open-check effect, when the shared check settles and the effect is still live, set `checked` true whatever the answer (and `behind` true as today when the answer is 'behind'); in its rejection handler, when live, set `checked` true too. Set `behind` and `checked` in the same callback so React renders them together.
3. In the count effect, when a count arrives and the effect is live, set `waiting` and set `counted` true. A failed read leaves both as they were.
4. The value becomes `{ behind, waiting, known: checked && counted }`, memoised on all four.
5. Add one sentence to the header comment: the value also says whether both answers are in (`known`), so the This device page never says "Up to date" before the check has answered (sketch 021 decision 9).

app/src/ui/deviceStateContext.js: the no-provider value becomes `{ behind: false, waiting: 0, known: false }`, and its comment adds that with no provider nothing is known against a central store, so the This device page shows its Page title only.

app/src/ui/ThisDevicePage.jsx (per sketch 021 decision 9, library pieces only):
1. Read `{ behind, waiting, known }` from `useDeviceState()`.
2. Keep the behind branch exactly as it is.
3. When not behind and `known`: render one `StateBlock` with no `action`. With `waiting` 0: mark 'up-to-date', lead "Up to date", detail "Nothing to send.". With `waiting` above 0: mark 'waiting', lead the count in full followed by " change waiting" for 1 and " changes waiting" otherwise, detail "Saved on this device, not yet sent.". Keep the board's words in constants beside the two existing ones, character for character.
4. When not behind and not `known`: nothing after the title, as today.
5. Rewrite the header comment's sentence that says the page shows the Page title only when the device is not behind and that round 4 does not draw the case: it now says that on a device that is not behind the page shows the State block of sketch 021 decision 9 in its two cases, with no button (Send now, the Result line, "Last sent", Sign in and the policy link wait for Phase 17, which replaces the block with R4_Page), and only once the device state is known; before that, and in a build without the central store, the Page title only.
No CSS, no token, no library change, no new import beyond what the page already has (ReadingLayout, StateBlock, Button, useDeviceState, useShellUpdate). Do not import DeviceState.jsx into the page.

Run `npm --prefix app test -- src/ui/ThisDevicePage src/ui/Shell.behind src/ui/Shell.tools tests/hosting-repo src/ui/tabindex-scan src/ui/library/StateBlock`: 6 files, 210 tests, all pass. Commit the three source files: `feat(quick-261214-rnx): show This device's State block on a device that is not behind`.
  </action>
  <verify>
    <automated>out=$(npm --prefix app test -- src/ui/ThisDevicePage src/ui/Shell.behind src/ui/Shell.tools tests/hosting-repo src/ui/tabindex-scan src/ui/library/StateBlock 2>&1) && grep -qE 'Tests +210 passed [(]210[)]' <<<"$out" && test "$(grep -v '^[[:space:]]*//' app/src/ui/ThisDevicePage.jsx | grep -cF 'Nothing to send.')" -ge 1 && test "$(grep -v '^[[:space:]]*//' app/src/ui/ThisDevicePage.jsx | grep -cF 'Saved on this device, not yet sent.')" -ge 1 && test "$(grep -v '^[[:space:]]*//' app/src/ui/deviceStateContext.js | grep -cF 'known: false')" -eq 1 && test "$(grep -v '^[[:space:]]*//' app/src/ui/DeviceState.jsx | grep -cF 'known')" -ge 1</automated>
    Gate baselines (comment lines filtered out of every count):
    - tests in the six files [HEAD=198 EXPECT==210 @98297db4]
    - ThisDevicePage.jsx 'Nothing to send.' [HEAD=0 EXPECT>=1 @98297db4]; 'Saved on this device, not yet sent.' [HEAD=0 EXPECT>=1 @98297db4]
    - deviceStateContext.js 'known: false' [HEAD=0 EXPECT==1 @98297db4]
    - DeviceState.jsx 'known' [HEAD=0 EXPECT>=1 @98297db4]
    - `git diff HEAD^..HEAD --name-only`, right after the commit, names only the three source files.
  </verify>
  <done>All 210 tests in the six files pass; the page shows the two not-behind blocks only once the state is known, the behind branch is unchanged, and no CSS or library file changed.</done>
</task>

<task type="auto">
  <name>Task 3: The built page side by side with frames now1, now2, nowA and nowW, in WebKit and Chrome</name>
  <files>.planning/quick/261214-rnx-this-device-when-the-device-is-not-behind-decide-this-devic/261214-rnx-this-device-probe.mjs</files>
  <precondition>Google Chrome is installed at /Applications/Google Chrome.app and Playwright WebKit (webkit-2359) is in ~/Library/Caches/ms-playwright; app/node_modules exists from Task 1's `npm --prefix app ci`.</precondition>
  <action>
Write the probe as a node module in the quick folder, copying the dy3 probe's shape (header comment with purpose, usage and the device-unverified line; PROBE_DIST required, refused when it is app/dist or has no index.html; a node http server on 127.0.0.1 with a system-chosen port serving the files with index.html for any other path; `READ`/`PASS`/`FAIL` lines; a last line `PROBE PASS <n> checks` or `PROBE FAIL <m> lines`; exit code 1 on any failure). Its imports, relative to its own folder: `webkit` and `chromium` from `../../../app/node_modules/playwright-core/index.mjs`, `fakeCentral` from `../../../app/tests/fake-central.js`, `DATA_VERSION` from `../../../app/src/domain/dataVersion.js`. It also takes PROBE_OUT, a folder for screenshots (made if missing, never inside the repo). No Vite server: the build is served by the probe itself.

Engines: WebKit from `webkit.launch()`, Chrome from `chromium.launch({ channel: 'chrome' })`. Every context: viewport 1366 by 1024, `hasTouch: true` (the coarse pointer the board was measured with), deviceScaleFactor 1. Collect `requestfailed` and `pageerror` on every page; any is a FAIL.

The board, per engine: open `../../sketches/021-sync-in-the-bar/update-needed.html` by its file URL, await `document.fonts.ready`, and read the frames now1, now2, nowA and nowW.

The built page, per engine, in a context with `serviceWorkers: 'block'`, the init script that deletes `Navigator.prototype.serviceWorker`, and /api answered through `context.route` by a `central` function that starts as `fakeCentral()` (the dy5 handler: path plus search, the request's method and headers, fulfilled with the response's status, headers and text):
1. Join: open `/`, wait for the level 1 heading "Ready", press "Start", wait for the load and for Home.
2. Case "nothing waiting": open `/this-device`, wait for `.sc-state`, await `document.fonts.ready`.
3. Case "3 changes waiting": in the page, open IndexedDB 'sprinkles' with no version, set `notes` to "Changed by the 261214-rnx probe." on the first three of `batches` (remember their bodies first), close the connection, reload `/this-device`, wait for the lead.
4. Case "1 change waiting": put two of the three back exactly as remembered, close, reload, wait for the lead (this also shows a record equal to its base counts none).
5. Case "behind, as built": set `central` to `fakeCentral({ dataVersion: DATA_VERSION + 1 })`, reload `/this-device`, wait for the lead "Update needed".

Readings, each rounded to 0.1 and taken the same way on the board's frame and on the built page (relative to `.shell` where a frame holds one, else to `.sc-state`): the block's width and height; `titleGap` (the block's top minus `h1.sc-h1`'s bottom); the block's and the title's x and y from `.shell`; the mark's, the lead's and the line's boxes from the block; the lead's and the line's computed font-size, font-weight, line-height and font-family; the block's markup as a normalised list (each element's tag, its attributes sorted by name, its own text); whether `.shell__tools` holds an `.sc-status`; the x of each visible `.shell__tools > .shell__place` from `.shell`; the words of the bar's Tab stops; `matchMedia('(pointer: coarse)').matches`.

Checks, per engine (a number within 0.5, words and markup equal):
- nothing waiting against now1 and nowA: every reading equal; the block 640 by 98.7 and `titleGap` 20; lead "Up to date", line "Nothing to send."; no button in the page's main; no status item; stops "Places, Sprinkles, Search, Import, Export"; coarse true on both pages.
- 3 changes waiting against now2 and nowW: the same set, lead "3 changes waiting", line "Saved on this device, not yet sent.".
- 1 change waiting (not drawn): lead "1 change waiting", the ring, the block 640 by 98.7, `titleGap` 20, no button.
- behind, as built: lead "Update needed", line "This device has an older Sprinkles. Update shows in the bar when it is ready. You can still read and export.", the block 640 by 121.2, `titleGap` 20, the status item present.
Screenshots into PROBE_OUT, named by case and engine: the board's frame now1 and now2 (element screenshots of the `[data-measure]` frame) beside the built page clipped to 1366 by 380 from the top; the board's nowA and nowW blocks beside the built `.sc-state`.

Run it on a scratch build with the central store compiled in, never app/dist:
`S=$(mktemp -d) && SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist" --emptyOutDir && PROBE_DIST="$S/dist" PROBE_OUT="$S/shots" node .planning/quick/261214-rnx-this-device-when-the-device-is-not-behind-decide-this-devic/261214-rnx-this-device-probe.mjs`
Then Read every screenshot pair (board, built) and write in the SUMMARY what you saw side by side, naming any visible difference. A measured or visible difference from the board is a finding to report, not something to adjust the probe or the tolerance to hide. If a difference comes from the page, fix it in ThisDevicePage.jsx only and rerun Task 2's tests and the probe; if it would need CSS or a library change, stop and report it.

The SUMMARY records: the nine RED failure lines; the 210 passing tests; every READ line's figures for both engines; the probe's last line; the screenshot comparison; the findings below under "For Mark"; and the line "Nothing here is device-verified: every figure is Playwright WebKit and Chrome on the Mac, not the iPad." Commit the probe: `test(quick-261214-rnx): measure This device's not-behind block beside the round 4 frames in WebKit and Chrome`. Put no Mark's List step anywhere.
  </action>
  <verify>
    <automated>S=$(mktemp -d) && SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist" --emptyOutDir --logLevel warn && PROBE_DIST="$S/dist" PROBE_OUT="$S/shots" node .planning/quick/261214-rnx-this-device-when-the-device-is-not-behind-decide-this-devic/261214-rnx-this-device-probe.mjs > "$S/probe.txt"; status=$?; tail -n 1 "$S/probe.txt"; test $status -eq 0 && grep -qE '^PROBE PASS [0-9]+ checks$' "$S/probe.txt" && ! grep -q '^FAIL' "$S/probe.txt"</automated>
    Gate baselines:
    - the probe file [HEAD=absent EXPECT==present @98297db4]; its last line `PROBE PASS <n> checks`, exit 0, no FAIL line
    - app/dist untouched: `git status --porcelain app/dist` prints nothing, and PID 14958 still runs (`ps -p 14958`).
  </verify>
  <done>In WebKit and Chrome the built page matches frames now1, now2, nowA and nowW in markup, words, mark and boxes within 0.5 px, the block is 640 by 98.7 and 20 under the Page title in both cases, the behind case is as built, every screenshot pair was looked at and described, and the SUMMARY says nothing is device-verified.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| central store → device state | The open-time `/api/state` answer (same origin, behind the Cloudflare login) decides only behind or not; every other answer reads as not behind. |
| IndexedDB → the count | The waiting count is computed on the device from its own records and bases; it leaves nothing and shows only a number. |
| probe → 127.0.0.1 | The probe serves a scratch build on 127.0.0.1 and answers /api inside the browser context; nothing leaves the machine. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261214-rnx-01 | Spoofing | `/api/state` answer read by `checkOnOpen` | low | accept | A forged answer can only make the page say "Update needed" or "Up to date"; it carries no data and the request is same-origin behind the login. Unchanged by this plan. |
| T-261214-rnx-02 | Repudiation | the page saying "Up to date" before it knows | low | mitigate | `known` in `DeviceState.jsx` holds the block back until the check has settled and the count has been read; I3 and I4 in Shell.behind.test.jsx pin it. |
| T-261214-rnx-03 | Information disclosure | the State block's words | low | mitigate | The block shows a count and fixed words only, rendered as text through the library (no `dangerouslySetInnerHTML`); no record content reaches the page. |
| T-261214-rnx-04 | Tampering | the probe's server and app/dist | low | mitigate | The probe refuses app/dist, binds 127.0.0.1 on a system-chosen port, and the build goes to a `mktemp -d` folder; PID 14958 is never signalled. |
| T-261214-rnx-SC | Tampering | npm installs | low | accept | Only `npm --prefix app ci` from the committed lockfile; no package is added or upgraded. playwright-core, vite and vitest are existing devDependencies; Chrome is the installed browser. |
</threat_model>

<verification>
- `npm --prefix app test -- src/ui/ThisDevicePage src/ui/Shell.behind src/ui/Shell.tools tests/hosting-repo src/ui/tabindex-scan src/ui/library/StateBlock`: 6 files, 210 tests pass.
- The probe's last line is `PROBE PASS <n> checks` in one run covering WebKit and Chrome, with no FAIL line.
- `git log` shows the RED test commit before the feat commit, then the probe commit.
- `git diff 98297db4 --stat -- app/` names only ThisDevicePage.jsx, ThisDevicePage.test.jsx, DeviceState.jsx, deviceStateContext.js and Shell.behind.test.jsx; no `.css` file.
- After the batch merge (the coordinator, not this plan): `npm --prefix app test` in full.
</verification>

<success_criteria>
- /this-device on a device that is not behind shows the approved block in its two cases, with no button, 640 by 98.7 and 20 under the Page title, matching frames now1, now2, nowA and nowW in WebKit and Chrome.
- The waiting case uses Phase 16's own count, moves with a Save in the same tab, and reads "1 change waiting" for one.
- The page never says "Up to date" before its check has answered; a build without the central store keeps the Page title only; the behind state is as built.
- No CSS, token or library change. Nothing is device-verified.
</success_criteria>

<output>
Create `.planning/quick/261214-rnx-this-device-when-the-device-is-not-behind-decide-this-devic/261214-rnx-SUMMARY.md` when done
</output>
