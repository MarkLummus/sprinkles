---
phase: 15-sprinkles-opens-with-no-connection
plan: 07
subsystem: ui
tags: [service-worker, update-offer, shell-bar, bar-button, kept-draft, playwright, offline]

requires:
  - phase: 15-sprinkles-opens-with-no-connection
    provides: "15-01 newBuild.js store and the kept update function; 15-03 BarButton and the bar tools' hover and pressed; 15-05 the spike's findings and the decide-clean-pen answer (accept); 15-13 flushAllKeptDrafts()"
provides:
  - "takeNewBuild({ flush, reload, timeoutMs }) returning 'nothing' | 'flush-failed' | 'timeout' | 'reloaded', one call at a time (app/src/offline/newBuild.js)"
  - "the visibility and online checks that ask the browser for a new build, no timer"
  - "useNewBuild() returning { offered, busy, take } (app/src/ui/useNewBuild.js)"
  - "Update (the library's Bar button) first in the Shell bar's tools from 724 up, and the always-mounted polite region saying 'Update ready.'"
  - "15-offline-walk.mjs --update, and its exported helpers (makeBuildB, openControlled, nudge, waitForUpdate, startServer, freePort)"
  - "15-offer-conform.mjs: the bar with Update against update-offer.html in WebKit and Chrome"
affects: [15-08, 15-10, 15-12]

actuals:
  tokens: 17400
  tasks: 3
  commits: 3
plan_head_before: d81891cf1a7820e4f17ec26c66828f80a2446a45
plan_head_after: 47878742095717eb19ce66dad8a0ec947236bcbd
commits: 3

tech-stack:
  added: []
  patterns:
    - "The Update sequence lives in the framework-free store (newBuild.js); the hook only adds busy and the real flush"
    - "A live region mounted at every width with only its text gated, so widening a window changes text inside a region already present"
    - "The walk file exports its helpers and runs only when it is the script (isScript guard), so a second script can import it"

key-files:
  created:
    - app/src/ui/useNewBuild.js
    - app/src/ui/Shell.update.test.jsx
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-offer-conform.mjs
  modified:
    - app/src/offline/newBuild.js
    - app/src/offline/newBuild.test.js
    - app/src/ui/Shell.jsx
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs

key-decisions:
  - "takeNewBuild is an async function whose second concurrent call adopts the running call: the same result, one SKIP_WAITING, one time limit, but not the identical promise object"
  - "The polite region is a visually hidden <p role=status aria-live=polite> as the first child of .shell, with no tabIndex; the page notice is not used for it"
  - "A failed flush or a slow takeover says nothing new: the button returns to rest and the offer stays"
  - "The takeover waits ten seconds for the new worker to control the page"

requirements-completed: [OFFL-02]

coverage:
  - id: D1
    description: "At 724 and above, as soon as a new build waits, Update shows first in the bar's tools before Search on every route, 'Update ready.' is said once through the polite region, and nothing reloads"
    requirement: OFFL-02
    verification:
      - kind: unit
        ref: "app/src/ui/Shell.update.test.jsx#the Shell at 1366"
        status: pass
      - kind: e2e
        ref: "15-offline-walk.mjs --update: update offered, update ready announced, nothing reloaded while the offer stood (WebKit and Chrome)"
        status: pass
    human_judgment: true
    rationale: "Playwright WebKit and desktop Chrome are not the iPad or the Mac's Safari, and no screen reader was run; the device rows are plan 15-10's"
  - id: D2
    description: "Pressing Update shows 'Updating' with aria-busy, awaits every kept-draft write, asks the worker to take over, awaits again and reloads in that flush's continuation into the new build; a refused or failed write, or a slow takeover, reloads nothing"
    requirement: OFFL-02
    verification:
      - kind: unit
        ref: "app/src/offline/newBuild.test.js#takeNewBuild"
        status: pass
      - kind: unit
        ref: "app/src/ui/Shell.update.test.jsx#useNewBuild over the real flush"
        status: pass
      - kind: e2e
        ref: "15-offline-walk.mjs --update: update reloads into build B, offer gone after the reload"
        status: pass
    human_judgment: true
    rationale: "A pen holding ink across a real reload for every draft kind is plan 15-12's walk; the device with two real deploys is plan 15-10's"
  - id: D3
    description: "A tab that did not press never reloads when another tab takes the build; its own press reloads it. Closing every tab starts the new build with no press. No timer; checks only on visible and online"
    requirement: OFFL-02
    verification:
      - kind: e2e
        ref: "15-offline-walk.mjs --update: other tab not reloaded, other tab takes the build on its own press, closing every tab starts build B"
        status: pass
      - kind: unit
        ref: "app/src/offline/newBuild.test.js#the event checks"
        status: pass
    human_judgment: false
  - id: D4
    description: "Below 724 there is no Update and nothing is announced, decided in Shell.jsx; Update never prints"
    requirement: OFFL-02
    verification:
      - kind: unit
        ref: "app/src/ui/Shell.update.test.jsx#below 724"
        status: pass
      - kind: e2e
        ref: "15-offer-conform.mjs: below 724 lines and the print lines (WebKit and Chrome)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The built bar with Update matches update-offer.html side by side in WebKit and Chrome at 1366 with a coarse pointer, the Tab order is Places, Sprinkles, Update, Search, Import, Export, and a fine pointer gets the library's hover and pressed on Search, Import and Export"
    requirement: OFFL-02
    verification:
      - kind: automated_ui
        ref: "15-offer-conform.mjs --selftest: CONFORM PASS 124 elements"
        status: pass
    human_judgment: true
    rationale: "Playwright is not the iPad; the Tab-walk of the bar on the iPad is plan 15-10's"

duration: 30min
completed: 2026-12-07
status: complete
---

# Phase 15 Plan 07: The new-build offer Summary

**Update in the shell bar from the library's Bar button: a waiting build is offered at 724 and above, pressing it writes every kept draft (plan 15-13's flush) before the worker takes over and again before the one reload, no tab ever reloads unless its own Update was pressed, and a real two-build walk plus a side-by-side check against the approved board pass in WebKit and Chrome**

**Main is NOT safe to deploy to sprinkl.es yet.** D-05 holds the offer back until plan 15-12's walk shows every draft kind kept across Update. It becomes safe with plan 15-12 if plan 15-05's SUMMARY said the worker passed on real Access and this plan's walk and conformance pass (they do). The first deploy with Update only offers builds deployed after it. A session that has run out makes the browser's update check fail until the maker signs in again (accepted, T-15-21).

## Performance

- **Duration:** about 30 min
- **Completed:** 2026-12-07T00:09Z
- **Tasks:** 3
- **Files:** 7 (3 created, 4 modified; 1392 insertions, 27 deletions)

## Accomplishments

- `takeNewBuild` in `newBuild.js`: returns `'nothing'` when no build waits; awaits `flush()` (a throw or anything but true is `'flush-failed'`, nothing else done); if another tab already took the build over it reloads in that flush's continuation with no takeover request; otherwise it calls the kept update function with `true`, waits up to `timeoutMs` (ten seconds) for `controlledByNew` (`'timeout'` on a miss), awaits `flush()` again and reloads only on a true answer, in that same continuation. One call at a time; the lock clears on every result but `'reloaded'` and in `stop()`.
- The two event checks in `startNewBuildWatch(registerSW, { doc, win })`: a `visibilitychange` to visible and an `online` event each call `registration.update()` with the rejection caught. No timer. `stop()` removes both.
- `useNewBuild()` (`{ offered, busy, take }`) over `useSyncExternalStore` and plan 15-13's `flushAllKeptDrafts`; busy goes back to false on every result but `'reloaded'`.
- `Shell.jsx`: `BarButton icon="update"` first in `.shell__tools` when `!below724 && offered` ("Updating" while busy), and a visually hidden polite region mounted at every width from the first render, no tabIndex, holding "Update ready." only when `!below724 && offered`.
- `15-offline-walk.mjs --update` (WebKit and Chrome): build B is built from A (marker meta tag plus a new precache revision), the server is swapped, the page's visibility check finds B; Update shows first before Search with "Update ready."; pressing it reloads into B and the offer is gone. Two tabs of one context: both offered, the first press reloads the first only, the second keeps its page and Update until its own press. Closing every tab starts B with no press.
- `15-offer-conform.mjs`: the built bar and `update-offer.html` side by side in both engines (Update's box, padding, icon, icon-to-words gap, font, colour, background, radius, gap to Search, and the boxes of Search, Import and Export), Tab order, hover and pressed on the three tools with a fine pointer, print, below 724 and the same region element across a resize.

## Task Commits

1. **Task 1 (tracer): a new build waits, Update shows, drafts are written, the worker takes over, the page reloads into B** - `9e9c0d3a` (feat)
2. **Task 2: every way the offer can go, plus the two-tab and close-every-tab walk passes** - `4f643c55` (test)
3. **Task 3: the bar with Update held to the approved board** - `47878742` (test)

**Plan metadata:** the commit that adds this SUMMARY (docs).

Tracer feedback gate: auto mode was not active and the tracer's verify is automated only; its verify was re-run end to end (vitest, scratch build, `--update` walk, `WALK PASS 12 checks` at that point) before expansion.

## Verification Results

- Full suite: 165 files, 5633 tests, all passing (the wave's base was 164 files, 5601 tests at the first run).
- Build to a scratch outDir (`$TMPDIR/sprinkles-15/dist-07`), never `app/dist`.
- `15-offline-walk.mjs --update`: last line `WALK PASS 20 checks` (ten lines per engine).
- `15-offer-conform.mjs --selftest`: last line `CONFORM PASS 124 elements`, zero `FAIL` lines; the self-test's four expected failing lines (box x, box width, padding-left, icon x) print with the `selftest expected FAIL` prefix in each engine. Without `--selftest`: `CONFORM PASS 122 elements`.
- Measured against the board in both engines: Update 113.28 by 44 at x 816.2 to 817.2 in WebKit (the README's 113.3 by 44 at 817.2) and 112.17 by 44 in Chrome, 20px from Search; Search, Import and Export at the board's positions to the half pixel.
- Acceptance greps: `export async function takeNewBuild` 1; `flushAllKeptDrafts` in useNewBuild.js 3; `addEventListener('visibilitychange'` 1; `updateSW(false)|update(false)` 0; `BarButton` in Shell.jsx 3; `Update ready.` in Shell.jsx 2; `dangerouslySetInnerHTML` 0; non-comment `setInterval|setTimeout` in newBuild.js 1; `addEventListener('online'` 1; `PASS other tab not reloaded` in the walk 1; `CONFORM PASS` and `channel: 'chrome'` in the conform script 2 each.
- No wrangler or workerd process remains.
- Everything is device-unverified: Playwright WebKit and desktop Chrome are not the iPad or the Mac's Safari, no screen reader ran, and the walk runs against `wrangler dev` with no Access in front.

## Deviations from Plan

**1. [Rule 1 - Contract wording] The second concurrent `takeNewBuild` call adopts the first, it is not the identical promise object**
- **Found during:** Task 1
- **Issue:** The plan says a second call "returns the same promise" and also pins `export async function takeNewBuild`; an async function always returns a new promise object.
- **Fix:** `if (taking) return taking;` inside the async function, so the second call resolves to the first's result with no second takeover request and no second time limit (the Task 2 test asserts exactly that: one update call, one flush, one timer). The identity itself is not asserted.
- **Files modified:** app/src/offline/newBuild.js
- **Commit:** 9e9c0d3a

**2. [Rule 2 - Test settle] Shell.update.test.jsx settles every write left out in `afterEach`**
- **Found during:** Task 2 (the failed-write case)
- **Issue:** `useKeptDraft.js` keeps unmount writes in a module-level set; a write left unsettled by one test made the next test's flush wait forever (busy stayed true).
- **Fix:** `afterEach` resolves every outstanding write and settles microtasks, as `useKeptDraft.flush.test.jsx` does.
- **Files modified:** app/src/ui/Shell.update.test.jsx
- **Commit:** 4f643c55

**3. [Rule 3 - Walk output] Walk lines carry the engine in brackets, and three lines were added**
- **Found during:** Task 1
- **Issue:** The plan names `PASS update offered` and its siblings; the walk runs in two engines.
- **Fix:** each line reads `PASS <name> (<engine>)`, so the plan's names are the line's start. Added `no Update while no new build waits`, `nothing reloaded while the offer stood` and `other tab offered the same build`, so the first and the second tab's states are asserted before and after the press. The literal names are also listed in the walk's header comment (the plan's acceptance grep reads the source file).
- **Files modified:** 15-offline-walk.mjs
- **Commit:** 9e9c0d3a, 4f643c55

**4. [Rule 2 - Verification the plan's closing-every-tab truth needs] Up to four openings after the tabs are closed**
- **Found during:** Task 2
- **Issue:** A browser may take a moment to count closed tabs out of a worker's clients.
- **Fix:** the walk waits 1.5 s and opens a fresh page, up to four times, each a fresh visit with nothing pressed; it passes only if one is build B. Both engines passed on the first opening.
- **Files modified:** 15-offline-walk.mjs
- **Commit:** 4f643c55

**Total deviations:** 4 (1 contract wording, 1 test hygiene, 2 verification additions). **Impact on plan:** none on scope; no file outside the plan's list was touched.

## TDD note

Task 1 is a tracer, so its tests were written in Task 2 against code that already held the behaviour; the new vitest cases passed on first run rather than failing first. They are not vacuous: the Shell tests check the same region element across a resize, the flush-continuation test has no timer or task to advance, and the hook tests settle writes by hand. The conformance self-test and the walk's other-tab check each fail when the thing they guard moves (the self-test is shown failing; the other-tab check reads a flag that a reload clears).

## Known Stubs

None.

## Threat Flags

None beyond the plan's register: T-15-19 (flush before takeover and again before reload; anything but true stops), T-15-20 (the other tab keeps its page, walk-proven), T-15-22 (no timer), T-15-44 (one call at a time) are mitigated as planned; T-15-21 is accepted as planned.

## Notes for the next plans

- Plan 15-12's `--pens` mode can import `makeBuildB`, `openControlled`, `nudge`, `waitForUpdate`, `hasUpdate`, `announcement`, `onBuildB`, `startServer`, `freePort` from `15-offline-walk.mjs`; importing runs nothing.
- Not verified here: a pen holding ink across a real reload for every draft kind (plan 15-12), the Tab-walk and a tap on the iPad, a screen reader on "Update ready." (plan 15-10).
- The clean-pen answer (`accept`, recorded in 15-SPIKE.md): a recipe-page pen opened with nothing typed comes back closed after Update; the device checks say "a pen holding ink".

## Self-Check: PASSED

- Files exist: app/src/offline/newBuild.js, app/src/offline/newBuild.test.js, app/src/ui/useNewBuild.js, app/src/ui/Shell.jsx, app/src/ui/Shell.update.test.jsx, 15-offline-walk.mjs, 15-offer-conform.mjs.
- Commits 9e9c0d3a, 4f643c55 and 47878742 are on the branch.
- Full suite, the update walk and the conformance run passed on the final tree.
