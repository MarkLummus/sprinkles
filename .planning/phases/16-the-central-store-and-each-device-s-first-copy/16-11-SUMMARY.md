---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 11
subsystem: ui
tags: [update-needed, status-item, device-state, this-device, use-sync-external-store, playwright-webkit, dev-entry]
status: complete

requires:
  - phase: 16-03
    provides: repository.waitingCount, subscribeStoreChange and storeChangeRevision
  - phase: 16-04
    provides: the Bar list (not used here; the bar's Tools arrive in plan 16-12)
  - phase: 16-09
    provides: the app's one client (getState), tests/fake-central.js
  - phase: 16-10
    provides: the Shell's polite region with its behind slot, shellUpdate.js, the build switch, main.jsx's switched branch
  - phase: 16-16
    provides: BarStatusItem's second and name, ReadingLayout with no date
  - phase: 16-18
    provides: the dev entry, startServer's dev option, joinDevice
provides:
  - checkOnOpen: behind or unknown from GET /api/state through an injected client
  - DeviceStateProvider (main.jsx alone) and deviceStateContext.js (useDeviceState, no central import)
  - the bar's status item "Update needed" and "Update needed · N waiting", first in the tools from 724 up
  - the This device page and the /this-device route
  - the behind line "Update needed." in the polite region's slot
  - 16-behind-conform.mjs, the board comparison in WebKit and Chrome
affects: [16-12, 16-13, 16-17, 16-19, 16-20]

requirements-completed: [STORE-04]

plan_head_before: d78a7d274b2fa1979f3981a6167bb0fbaa823ce9
plan_head_after: fb6dc314db58b95d7d6bfffb2e9616ee816dad88
actuals:
  tokens: 17950   # chars/4 over the realized diff (71830 chars), tests and the conformance script included
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "a context module with no central import (deviceStateContext.js), the provider that reaches src/central/ imported by main.jsx alone and held by a hosting test"
    - "the open-time check held in a ref, so StrictMode's double effect shares one request"
    - "useSyncExternalStore with a server snapshot over the repository's change signal, then waitingCount() re-read on each change"

key-files:
  created:
    - app/src/central/deviceState.js
    - app/src/central/deviceState.test.js
    - app/src/ui/DeviceState.jsx
    - app/src/ui/deviceStateContext.js
    - app/src/ui/ThisDevicePage.jsx
    - app/src/ui/ThisDevicePage.test.jsx
    - app/src/ui/Shell.behind.test.jsx
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-behind-conform.mjs
  modified:
    - app/src/ui/Shell.jsx
    - app/src/main.jsx
    - app/src/router.jsx
    - app/tests/hosting-repo.test.js

key-decisions:
  - "DeviceStateProvider takes the repository as a prop, defaulting to the app's own, as FirstCopyProvider does; main.jsx passes its own. The plan names client and children only; the prop lets a test run it over its own database"
  - "The open-time check is held in a ref: one request per mount even under StrictMode, where the plan's wording ('runs checkOnOpen once') would otherwise send two in dev"
  - "The conformance script reads the title at rest for behind3 and with focus for behind2, matching what each board cell draws, and compares the item's words with its hidden name left out"
  - "The Save in the conformance script is a real one (Rename on the recipe page), so the count is raised through the repository's change signal, never by writing the database from outside"

coverage:
  - id: D1
    description: "A joined device that the central store answers 426 is behind; every other answer, and a default build, changes nothing and asks nothing"
    requirement: STORE-04
    verification:
      - kind: unit
        ref: "app/src/central/deviceState.test.js (7 tests)"
        status: pass
      - kind: unit
        ref: "app/src/ui/Shell.behind.test.jsx#with no DeviceStateProvider ... no request"
        status: pass
      - kind: other
        ref: "default build: grep -rl '/api/state' assets is 0; SPRINKLES_CENTRAL=on build: 1"
        status: pass
    human_judgment: false
  - id: D2
    description: "The bar's status item, first in the tools and left of Update, from 724 up only, with the waiting count kept fresh by the store's change signal; the behind line stands in the polite region's slot, said once"
    requirement: STORE-04
    verification:
      - kind: unit
        ref: "app/src/ui/Shell.behind.test.jsx (status item, count, 723/724, region, StrictMode, server snapshot)"
        status: pass
      - kind: e2e
        ref: "16-behind-conform.mjs: behind1, saveA1, saveA2 against update-needed.html in WebKit and Chrome (CONFORM PASS 1294 checks)"
        status: pass
    human_judgment: true
    rationale: "Only Playwright WebKit and Chrome on the Mac: no iPad, no Magic Keyboard Tab walk, no screen reader"
  - id: D3
    description: "The This device page, as R4_Behind draws it, with both details, the title taking focus, and the one Update shared with the bar"
    requirement: STORE-04
    verification:
      - kind: unit
        ref: "app/src/ui/ThisDevicePage.test.jsx and app/src/ui/Shell.behind.test.jsx (the page describe, the one polite region and the one Update)"
        status: pass
      - kind: e2e
        ref: "16-behind-conform.mjs: behind2 and behind3 in WebKit and Chrome"
        status: pass
    human_judgment: true
    rationale: "Same device limit; the not-behind page (title only) is not drawn on the board and is raised for Sid"
  - id: D4
    description: "A behind device still Exports its records, and no request but GET reaches /api"
    requirement: STORE-04
    verification:
      - kind: unit
        ref: "app/src/ui/Shell.behind.test.jsx#a behind device can still read and Export"
        status: pass
    human_judgment: false
  - id: D5
    description: "DeviceState.jsx has main.jsx as its one importer (hosting test with a planted breach)"
    requirement: STORE-04
    verification:
      - kind: unit
        ref: "app/tests/hosting-repo.test.js#has no importer of DeviceState.jsx but main.jsx; deviceStateImporters planted-breach tests"
        status: pass
    human_judgment: false

completed: 2026-12-13
duration: 35min
---

# Phase 16 Plan 11: Update needed Summary

**A joined device that the central store refuses with 426 now says "Update needed" (and "Update needed · N waiting") in the bar and on a This device page, keeps saving and Exporting locally, and holds the board's measurements in WebKit and Chrome.**

## Performance

- **Tasks:** 3 (one tracer, one TDD-marked, one auto); 3 commits before this summary
- **Files:** 8 created, 4 modified
- **Suite:** 190 files, 6284 tests, all passing (baseline 187 files, 6250 tests; 34 tests added)
- **Conformance:** `CONFORM PASS 1294 checks` (Task 3's verify), and `--selftest` `CONFORM PASS 1296 checks` with the 1px padding move reported in both engines

## Accomplishments

- **The check.** `checkOnOpen({ client })` asks `GET /api/state` through the app's client and answers `'behind'` on a tooOld and `'unknown'` on every other end. It names no request function.
- **The provider and the context.** `DeviceStateProvider` holds `behind` and `waiting`. The waiting count is re-read from `repository.waitingCount()` whenever `useSyncExternalStore(subscribeStoreChange, storeChangeRevision, () => 0)` moves, so a Save in this tab raises it with no Import and no reload. `deviceStateContext.js` imports only React and answers `{ behind: false, waiting: 0 }` with no provider. `main.jsx` is the one importer of `DeviceState.jsx` and mounts it around App exactly when the build has the central store and the syncState row existed at boot; the Shell never mounts it, so the existing Shell tests ran unchanged.
- **The bar.** From 724 up, while behind, `BarStatusItem` stands first in `.shell__tools`, state attention, name "This device", to `/this-device`, words "Update needed" with "N waiting" as the second phrase when the count is above zero, `aria-current` on its own page. The polite region's behind slot holds "Update needed." under the same condition, so below 724 neither the item nor the line exists.
- **The page.** `ThisDevicePage` is a Reading layout with no date line: the title (focused on arrival), then a State block (attention mark, lead "Update needed", the detail by whether a build waits, Update only when one does). Update is `useShellUpdate().press`, so it reads Updating together with the bar's. `/this-device` is a route inside the Shell's children and is not in PLACES.
- **The gate.** `hosting-repo.test.js` reports any file but `main.jsx` that imports `DeviceState.jsx`, with planted-breach tests (a static import, a dynamic import, a comment that must not count).

## Task Commits

1. **Task 1 (tracer): the check, the provider, the context, the bar, the page, the route, the hosting rule** - `a85ade01` (feat)
2. **Task 2 (TDD-marked): the tests** - `a3fe2944` (test)
3. **Task 3: the conformance script** - `fb6dc314` (test)

The tracer gate: `<verify>` is automated only and `human_verify_mode` is end-of-phase, so the verify (the unchanged Shell tests, the tab scan, the hosting test, the central tests, and a default build with no `/api/state` in its assets) was re-run end to end and passed before Task 2 (no checkpoint).

## TDD Gate Compliance (Task 2)

The plan is `type: execute` and `workflow.tdd_mode` is off, so the gate is advisory. Task 1's action text already builds every behaviour Task 2 names, so Task 2's tests passed on their first run: **unexpected green, no RED commit** (a `test(16-11)` commit follows the `feat(16-11)` commit, not the reverse). I did not fake a RED. Evidence in its place: I broke the code ten ways, ran the three new test files, and each mutation failed at least one test; every mutation was reverted with `git checkout`:

| Mutation | Failed tests |
| --- | --- |
| waiting count read on mount only (revision dropped from the effect) | the same-tab Save count, the Save-lands test |
| status item and line shown below 724 (`!below724` dropped) | the 723/724 test |
| behind line ignoring 724 | the 723/724 test |
| `aria-current` removed | the focus and aria-current test |
| the two details swapped | three tests |
| any non-ok answer counted as behind | four checkOnOpen tests |
| the shared check removed (StrictMode asks twice) | the once-under-StrictMode test |
| the server snapshot dropped (two-argument useSyncExternalStore) | the renderToStaticMarkup test |
| the title focus removed | two tests |
| the "N waiting" phrase removed | the same-tab Save count, the Save-lands test |

## Measured (Playwright WebKit and Chrome; nothing on a device)

`16-behind-conform.mjs` ran on a `SPRINKLES_CENTRAL=on` build in the scratchpad, served by the dev entry (the real Worker and a local D1, nothing remote): a fresh device joined (`joinDevice`: Ready, Start), the dev entry was restarted at the same port with `DEV_DATA_VERSION` 2 (the device kept its origin and its copy and was now behind), reopened, then restarted again on the walk's build B so a new build waited. 1366 by 1024, coarse pointer, each engine. Each board cell and the built page were read by the same function and compared (box position and size at 0.5, computed style at 0.01):

- **behind3** (no build waiting): the bar (item, Search, Import, Export, no Update), the page (title, State block, mark, lead, detail, no button).
- **behind2** (build waiting): the bar with the item current, Update after it, the page with Update. The title is given focus before it is read, as the board draws it.
- **behind1 and saveA1**: the bar on a recipe page with Update and no count.
- **saveA2**: the bar after one real Save (Rename, a letter, Save), "Update needed · 1 waiting".
- **In the app only:** the region reads "Update needed." and then "Update needed. Update ready."; the detail is the board's in both variants; arriving at /this-device focuses the title; Tab from the wordmark goes status item, Update, Search (and status item, Search with no build waiting); a device at the central version shows no item and an empty region.

Result: WebKit and Chrome, `CONFORM PASS 1294 checks`, no FAIL line. `--selftest` (item padding moved 1px) reports the move in both engines. `joinDevice`, which plan 16-18 wrote to 16-10's wording and had not run, ran here unchanged and worked in both engines.

## Deferred Human Verification

Not device-verified. Only Mark's iPad (or an iPad over the LAN against a switch-on build, plan 16-15's convention) can confirm:

1. The status item, Update and the page on the iPad's WebKit at 1366 coarse look as the board does (the numbers above are Playwright WebKit and Chrome on the Mac, not Safari or the iPad).
2. The Tab order with the Magic Keyboard on iPadOS 27: the status item then Update then Search, and that the title takes focus on arrival (programmatic focus; no `:focus-visible` ring is promised after a touch).
3. That a screen reader says "Update needed." once when the device becomes behind and "Update ready." as its own line (`aria-atomic="false"` and the span order are held by markup tests only), and says the item as "This device, Update needed" (the separator is the build's " · " and ", ", not a measured speech).
4. That Update from the page reloads onto a new build served from the iPad's real service worker (here a scratch build B was swapped in under the dev entry).

## Deviations from Plan

None of Rules 1 to 4. Notes:

1. **[Notes] `DeviceStateProvider` also takes `repository`.** The plan names `client` and `children`; the prop defaults to the app's own repository (main.jsx passes it) so a test can run the provider over its own database, as `FirstCopyProvider` does.
2. **[Notes] One request under StrictMode.** The open-time check is held in a ref so the double effect shares one promise; the plan only says it runs once. A test holds it.
3. **[Notes] The count is read inside the provider, so the plan's acceptance grep for `DeviceStateProvider` in `Shell.jsx` is 0 and in `main.jsx` is 3.** A comment in the Shell names the context, not the provider.

**Total deviations:** none auto-fixed; three notes. **Impact:** none on scope.

## Known Stubs and Limits

- **`/this-device` when the device is not behind** shows the Page title only (the page the board does not draw); the status item is not in the bar to lead there. Raised for Sid at verify, as the plan's flagged assumption says.
- **Phase 16 checks on open only.** Offline, signed out, updating and failed leave the bar unchanged; the state is not remembered offline (review K54, deferred to Phase 17). With `DATA_VERSION` fixed at 1, only the dev entry (`DEV_DATA_VERSION` 2) makes a device behind.
- **Below 724** there is neither the item nor the line (not drawn); a behind device there says nothing in the bar. Plan 16-17 owns the Too old panel.
- No stubs that flow to the UI.

## Threat Flags

None beyond the plan's register. T-16-25 (a behind device sends nothing: the provider and the check only GET `/api/state`, and the Save test records no other request) and T-16-45 (a default build holds no `/api/state` and no provider; the hosting test holds the one importer) are each held by a named check that ran green.

## Not deployable

The config gate refuses until plan 16-14. A default build is safe to serve locally as before: it mounts no provider and its assets hold no `/api/state` (0 files; the switch-on build holds it in 1). No deploy, remote wrangler command or token was touched; every server I started (inside the conformance script, on ports of its own, with `TMPDIR` set to a folder of my own) was stopped by the script itself, and no wrangler or workerd process was left running.

## Notes for the orchestrator and later plans

- **Plan 16-12** places the Bar list in the bar: the status item is first in `.shell__tools` and the Tab order is Places, Sprinkles, status item, Update, then the tools; the conformance script here asserts that order and will need its tool list updated when Search, Import and Export move into the list.
- **Plan 16-13** can call `joinDevice` as is: it ran green in WebKit and Chrome in this plan.
- **Plan 16-17** owns `FirstCopyPanel.jsx` and the Too old panel; this plan did not touch them. The `useDeviceState()` hook is available to it.
- No Mark's List row was needed; nothing here asks Mark for a decision, check or look beyond the Deferred Human Verification above (which the orchestrator may turn into rows).

## Self-Check

- Files present: `app/src/central/deviceState.js`, `deviceState.test.js`, `app/src/ui/DeviceState.jsx`, `deviceStateContext.js`, `ThisDevicePage.jsx`, `ThisDevicePage.test.jsx`, `Shell.behind.test.jsx`, `16-behind-conform.mjs`.
- Commits `a85ade01`, `a3fe2944`, `fb6dc314` are on this branch (`git rev-list --count d78a7d27..HEAD` is 3 before this summary).
- Acceptance: `/this-device` in router.jsx 1; `BarStatusItem` in Shell.jsx 3; non-comment `DeviceStateProvider` in Shell.jsx 0; `DeviceStateProvider` in main.jsx 3; `createObjectURL` in Shell.behind.test.jsx 1; Shell.test.jsx and Shell.flyout.test.jsx not edited.
- Verify: Task 1's command passes (default build 0 files with `/api/state`); Task 2's command passes (`src/ui` and `src/central`: 99 files, 2983 tests); Task 3's command passes (switch-on build 1 file with `/api/state`, no FAIL line, `CONFORM PASS 1294 checks`); whole suite 190 files, 6284 tests.

## Self-Check: PASSED
