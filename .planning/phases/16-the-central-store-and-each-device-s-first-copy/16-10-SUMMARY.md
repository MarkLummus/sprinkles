---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 10
subsystem: ui
tags: [first-copy, build-switch, shell, polite-region, vite-define, vitest, playwright-webkit]
status: complete

requires:
  - phase: 16-03
    provides: repository.deviceSyncState and applyFirstCopy
  - phase: 16-09
    provides: runFirstCopy and its ends, the app's one client, tests/fake-central.js
provides:
  - the __CENTRAL_STORE__ build switch (SPRINKLES_CENTRAL=on), read by src/main.jsx alone
  - FirstCopyProvider and FirstCopyPanel (Working and Ready), imported by src/main.jsx alone
  - src/ui/firstCopyContext.js (useFirstCopy, central false and joined true with no provider)
  - the Shell's first-copy mode (D-14 bar, the panel in the page's place but on /privacy)
  - the Shell's one polite region with a fixed order of lines, and src/ui/shellUpdate.js (the one Update)
  - seedIfEmpty's records option
affects: [16-11, 16-13, 16-14, 16-15, 16-17, 16-18, 16-19, 16-20]

requirements-completed: [SYNC-01, SYNC-02, STORE-04]

plan_head_before: 272346aa3e247b180d7e86e63090daba72378806
plan_head_after: 912046d59178fc85ed42c506f91eea6a01f432a1
actuals:
  tokens: 14500
  tasks: 2
  commits: 4

tech-stack:
  added: []
  patterns:
    - "a build-time define read by one module; the central code is imported only inside the branch the define makes dead"
    - "a context module with no central import (firstCopyContext.js) so the shell and the policy page can ask 'is there a copy' without pulling the central store into a default build"
    - "the shell's polite region as one owner with keyed child spans in a fixed order"

key-files:
  created:
    - app/src/ui/FirstCopyPanel.jsx
    - app/src/ui/FirstCopyPanel.test.jsx
    - app/src/ui/firstCopyContext.js
    - app/src/ui/shellUpdate.js
  modified:
    - app/vite.config.js
    - app/src/main.jsx
    - app/src/ui/Shell.jsx
    - app/src/styles/shell.css
    - app/src/store/seed.js
    - app/src/store/seed.test.js

key-decisions:
  - "FirstCopyProvider takes the repository as a prop (main.jsx passes its own) rather than importing it, and leaves the client to runFirstCopy's default (the app's own, made on first use)"
  - "The provider owns the run; the panel only starts it (once per tab, a ref guards StrictMode) and reads it, so a visit to /privacy mid-copy and back shows the state reached"
  - "A run that ends in anything but ready leaves the panel on its Working words for now; plan 16-17 draws the other ends from run.end"
  - "ShellUpdateContext wraps the contents of main (every consumer is a page or the panel); the bar itself uses the same values directly"

coverage:
  - id: D1
    description: "A default build holds none of the central code: its assets name no '/api/copy', and a SPRINKLES_CENTRAL=on build's do (the two-way build count)"
    requirement: SYNC-01
    verification:
      - kind: other
        ref: "npm --prefix app run build (default and SPRINKLES_CENTRAL=on, --outDir in the scratchpad) then grep -rl '/api/copy' assets: 0 and 1"
        status: pass
    human_judgment: false
  - id: D2
    description: "A fresh device in a switch-on build opens on Getting your copy under the wordmark-only bar, the count follows the pages, Ready and Start follow, and Start loads the opening address afresh with the full bar back"
    requirement: SYNC-01
    verification:
      - kind: automated_ui
        ref: "app/src/ui/FirstCopyPanel.test.jsx#a device with no copy, in a build with the central store"
        status: pass
      - kind: e2e
        ref: "Playwright WebKit and Chrome over the switch-on build with tests/fake-central.js (scratch script, results below)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The bar while the panel stands is the board's: no Places, no nav, no tabs, a plain-text wordmark at x 92 y 9, the bar 57 tall, no Tab stop of its own"
    requirement: SYNC-01
    verification:
      - kind: automated_ui
        ref: "app/src/ui/FirstCopyPanel.test.jsx#the bar while the panel stands"
        status: pass
      - kind: e2e
        ref: "38 box and style comparisons per engine against getting-your-copy.html (copy1, copy2): WebKit and Chrome, only the board's clipped main height differs"
        status: pass
    human_judgment: true
    rationale: "No iPad, no Magic Keyboard Tab walk and no screen reader were used; the measurement is Playwright WebKit and Chrome at 1366"
  - id: D4
    description: "The shell's one polite region holds the first-copy line, the behind slot and the offer line as keyed spans in a fixed order with aria-atomic false, nothing cleared by a timer; one Update is pressed through ShellUpdateContext"
    requirement: SYNC-01
    verification:
      - kind: unit
        ref: "app/src/ui/FirstCopyPanel.test.jsx#the one polite region holds up to three lines in a fixed order"
        status: pass
      - kind: unit
        ref: "app/src/ui/FirstCopyPanel.test.jsx#one Update, pressed through the Shell"
        status: pass
    human_judgment: true
    rationale: "No screen reader has heard the region: only the markup (spans added to a standing region, aria-atomic false) is held"
  - id: D5
    description: "A switch-on build seeds the reference tables only and reads the join row inside the boot's try block"
    requirement: STORE-04
    verification:
      - kind: unit
        ref: "app/src/store/seed.test.js#seedIfEmpty with records false"
        status: pass
      - kind: unit
        ref: "app/src/ui/FirstCopyPanel.test.jsx#the build switch and the boot"
        status: pass
    human_judgment: false

completed: 2026-12-13
duration: 70min
---

# Phase 16 Plan 10: Getting your copy, the build switch and the shell's one region Summary

**A fresh device in a SPRINKLES_CENTRAL=on build opens on Getting your copy under the board's wordmark-only bar, counts pages, reaches Ready and starts onto the replaced store; a default build holds none of the central code; and the Shell's polite region and Update each have one owner.**

## Performance

- **Duration:** about 70 min (2026-12-13)
- **Tasks:** 2 (one tracer, one TDD); 4 commits before this summary
- **Files:** 4 created, 6 modified
- **Suite:** 185 files, 6219 tests, all passing (baseline 184 files, 6192 tests; 27 tests added: 25 in `FirstCopyPanel.test.jsx`, 2 in `seed.test.js`). Both vitest projects ran.

## Accomplishments

- **Build switch.** `vite.config.js` defines `__CENTRAL_STORE__` as the boolean `process.env.SPRINKLES_CENTRAL === 'on'`. `src/main.jsx` is the only file that reads it and the only importer of `FirstCopyPanel.jsx`. Counted on the real app with this plan's own two builds: a default build's assets name `/api/copy` in 0 files, a switch-on build's in 1.
- **Boot.** In a switch-on build `seedIfEmpty(repository, { records: !__CENTRAL_STORE__ })` seeds the library and the four reference tables only, then `readSeedTables`, then `repository.deviceSyncState()`, all inside the boot's `try`, so a failed read shows the boot's own failure line. A source-text test holds that placement, since no test imports `main.jsx`.
- **The panel.** `FirstCopyProvider` owns the run (started once per tab through a ref, so StrictMode's double effect and a return from /privacy never start a second); `FirstCopyPanel` renders the library `StatePanel` with the board's Working words, the count `N of M` (left out of the markup until the first page), the `/privacy` link, then Ready and Start. Start marks the device joined and calls the injected `reload` with the address the app was opened at (default `window.location.replace`).
- **The Shell.** With `useFirstCopy()` central and not joined: no Places button, no nav rail, no bottom tabs, the wordmark as plain text, the lead carrying `shell__lead--no-places` (the board's seat rule, added to `shell.css` outside every media block), Update kept when offered and Search, Import and Export left out, the context's `Panel` in the Outlet's place on every address but `/privacy`, and the Places effect returning early with no nav. With no provider the Shell is as before.
- **One region, one Update.** The polite region now holds up to three keyed spans (first-copy line, the behind slot for plan 16-11, the offer line), joined by one space, `aria-atomic="false"`, nothing cleared by a timer. `shellUpdate.js` provides `{ shown, busy, refused, press }` with `press` the bar's own `pressUpdate`; the one `useNewBuild()` call stays in the Shell.

## Task Commits

1. **Task 1 (tracer): the switch, the panel, the D-14 bar** - `a138d140` (feat)
2. **Task 2 (TDD): RED** - `26baaed8` (test); **GREEN** - `574feca6` (feat)
3. **A test for the seat rule's CSS** - `912046d5` (test)

The tracer gate: its `<verify>` is automated only, auto mode is not set and `human_verify_mode` is end-of-phase, so the verify was re-run end to end and passed before Task 2 (no checkpoint).

## Measured (Playwright WebKit and Chrome; nothing on a device)

The switch-on build (`SPRINKLES_CENTRAL=on`, built into the scratchpad), served from a throwaway static server on a port of its own, with `/api` answered by `tests/fake-central.js` through Playwright's route; service workers blocked. 1366 wide, touch enabled. Compared with `getting-your-copy.html`'s Working (`copy1`) and Ready (`copy2`) windows, 19 boxes and style readings each (position, size, font size and weight, colour, line height):

- **Bar:** wordmark at x 92, y 9 (WebKit; Chrome compared against the board in Chrome), 114 by 26; bar 1366 by 57; lead, sprinkles and tools identical to the board. Places, nav and the wordmark's link are absent; the only Tab stops are the policy link (Working) and Start (Ready).
- **Panel:** title 34px/800, line 15px, count 14px/600, actions and Start identical to the board once the title has focus (focus on the title is plan 16-17's: without it the title differs by the board's 4px focus room, and I confirmed that by focusing the title in the app, which makes it equal to the board's focused still).
- **The one difference left** is `.shell__main`'s height, which is the board's clipped window (291 and 266 against the page's 643), not a page property.
- **Start** (both engines): click Start on `/notebook`, the page loads `/notebook` afresh with the full bar, Places back and the Notebook page, and a reload after it opens as a joined device with no panel.
- **Default build** in WebKit at `/`: no panel, Places and Export present, no `/api` request made. **Switch-on build at `/privacy`** with no copy: the routed policy page under the wordmark-only bar, no copy request made yet.

## Deferred Human Verification

Not device-verified. Only Mark's iPad (or an iPad over the LAN against a switch-on build, plan 16-15's convention) can confirm:

1. The wordmark does not move and the bar keeps its height between this state and a joined device, on the iPad's WebKit at 1366 coarse (the 57-tall and x 92 figures above are Playwright WebKit on the Mac).
2. The Tab order with the Magic Keyboard on iPadOS 27: Update first when offered, then the panel's link or button, and nothing from the bar (the bar has no stop of its own).
3. That a screen reader says "Getting your copy.", "Ready. Sprinkles now works without a connection." and "Update ready." as single new lines, not the whole region again (`aria-atomic="false"` is held by markup tests only).
4. Start's full load served by the service worker's precache on the real device (here the worker was blocked, so the load came from the static server).

## TDD Gate Compliance (Task 2)

The plan is `type: execute` and `workflow.tdd_mode` is off, so the gate is advisory. Task 2: RED `26baaed8` then GREEN `574feca6`, in order; no REFACTOR.

- **RED:** 8 of 24 tests in `FirstCopyPanel.test.jsx` failed on their planned assertions (the region held no spans, `aria-atomic` was absent, a page's `press` did nothing, no first-copy line). The other 16 were Task 1's. The test that the hook with no provider shows nothing passed at RED, because the scaffold carries that default; it guards the default, not new behaviour. `shellUpdate.js` (the context and its default) went into the RED commit so the tests could import it; it provides nothing to the Shell. I did not run `gsd_run check tdd-red-evidence` (the gate is advisory); my semantic assessment is that each failure was the target test failing on the planned assertion, not a load failure, with one exception: the "first-copy span follows the spoken value" test failed through the `settled` helper timing out waiting for a span that did not exist.
- **Task 1 (tracer, not `tdd="true"`):** its behaviour and tests were written together and passed on their first run. Because no honest RED exists for them, I mutation-checked them instead. Each of these edits failed at least one test, and each was reverted with `git checkout`: `aria-atomic` true; the first-copy line dropped from the region; the one Update's `press` replaced by a no-op; the wordmark link kept with no copy; the `/privacy` exception removed; the Places button kept with no copy; the nav kept with no copy; the start-once guard removed; Start reloading `/` instead of the opening address; main.jsx's `records: true`; seed.js's `if (!records) return;`; the seat rule's `padding-inline-start` removed (after I added the CSS test, which the first pass of this check showed was missing). The one guard no test can see is the Places effect's `noCopy` return: `open` cannot be true with no Places button, so a Tab press cannot reach it either way; it stays as the plan's belt for the K45 Tab crash.

## Deviations from Plan

1. **[Notes] `ShellUpdateContext` wraps the contents of `<main>`, not the header and main.** Every consumer is a page or the panel; the header is Shell's own JSX and uses the same values directly. Wrapping the whole return would have re-indented about 200 more lines of Shell.jsx. The nav rail and bottom tabs wrapped in `!noCopy` already re-indent about 80 lines (the diff's size is that, not new logic).
2. **[Notes] The panel component is `Panel` inside Shell.jsx**, not `FirstCopyPanel`, so the plan's acceptance grep (no non-comment `FirstCopyPanel` in Shell.jsx) is 0.
3. **[Notes] The provider takes `repository` as a prop** (main.jsx passes its own) instead of importing the singleton, and takes `runOptions` (limit, `secureContext`, `serviceWorkerWaitMs`) for tests; plan 16-17 adds its own `limit` on top. No `client` is made here: runFirstCopy's default is the app's own client, made on first use.
4. **[Notes] The count shows the first page's size in the Playwright run as `39 of 39`** because the app's default limit is 200 and the fake holds 39 records; the tests use limit 10 and see `10 of 39`.

**Total deviations:** none of Rules 1 to 4; four notes. **Impact:** none on scope.

## Known Stubs and Limits

- A run that ends tooOld, signedOut, noConnection or stopped leaves the panel on its Working words and the last spoken line (`run.end` holds the end for plan 16-17). Not deployable in this state anyway (the config gate refuses until plan 16-14, and until plan 16-20 the deploy does not build with the switch), and plan 16-17 is in the same phase. A user-visible dead end exists only in a switch-on build.
- The title does not take focus here (plan 16-17, decision 30), and D-10's Ready without the offline sentence is plan 16-17's.
- Below 724 the Update button and the offer line are out of the Shell by Phase 15's rule, so a too-old device below 724 has no Update; below 724 is not drawn and plan 16-17 owns the Too old panel.

## Threat Flags

None beyond the plan's register. T-16-24 (replace while a pen is open: the provider starts the run only after boot, never inside the upgrade), T-16-39 (the define is a boolean comparison; no reader but main.jsx, grep 0), T-16-42 (build count 0 and 1), T-16-43 (`records` false, seed test), T-16-44 (read inside the try, source-text test) are held by the checks named above. Plan 16-20 pins the one reader, the define and the one importer with hosting tests.

## Not deployable

The config gate refuses until plan 16-14, and until plan 16-20 the deploy does not build with the switch. A default build is safe to serve locally as before; only a switch-on build shows the panel. No deploy, remote command or token was touched; the one local server I started (inside the measuring script) closed with it.

## Self-Check

- Created files present: `app/src/ui/FirstCopyPanel.jsx`, `FirstCopyPanel.test.jsx`, `firstCopyContext.js`, `shellUpdate.js`.
- Commits `a138d140`, `26baaed8`, `574feca6`, `912046d5` are on this branch (`git rev-list --count 272346aa..HEAD` is 4 before this summary).
- Acceptance: `__CENTRAL_STORE__` in main.jsx 4; files outside main.jsx and tests that name it 0; `SPRINKLES_CENTRAL` in vite.config.js 2; `shell__lead--no-places` in shell.css 1; `Getting your copy` in FirstCopyPanel.jsx 3; non-comment `FirstCopyPanel` in Shell.jsx 0; `records = true` in seed.js 1; `ShellUpdateContext` in Shell.jsx 3; `useNewBuild()` in Shell.jsx 1; `aria-live="polite"` 1; `aria-atomic="false"` 1. No edit to the existing Shell tests or `tests/components-ring.test.js`.
- Verify: Task 1's command passes (8 files, 229 tests, default build 0, switch-on build 1); Task 2's command passes, including the whole suite (185 files, 6219 tests).

## Self-Check: PASSED
