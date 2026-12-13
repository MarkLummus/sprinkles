---
phase: 16-the-central-store-and-each-device-s-first-copy
plan: 17
subsystem: ui
tags: [first-copy, no-connection, sign-in-again, service-worker, privacy-page, shell-update, focus, vitest, playwright-webkit]
status: complete

requires:
  - phase: 16-09
    provides: runFirstCopy and its ends (ready, tooOld, signedOut, noConnection, stopped)
  - phase: 16-10
    provides: FirstCopyProvider and the panel, firstCopyContext.js, shellUpdate.js, the Shell's one polite region
  - phase: 16-18
    provides: routeApi (the Playwright fake central store)
provides:
  - "Getting your copy in every end: Couldn't finish, No connection (D-12), Sign in again (D-13), Update needed through the one Update, Ready with or without the offline sentence (D-10)"
  - "start() once per tab and retry() for Try again; an injected limit, navigate and a signin-free openedAt"
  - "isSignInReturn in app/sw/routes.js and the navigation route's predicate in app/sw/sw.js"
  - "the policy page before the copy: Back to the panel's address, the Home Screen advice left out (D-11)"
affects: [16-11, 16-13, 16-14, 16-15, 16-19, 16-20]

requirements-completed: [SYNC-01, SYNC-02, STORE-04, POLICY-03]

plan_head_before: d78a7d274b2fa1979f3981a6167bb0fbaa823ce9
plan_head_after: e6d23bc383201d81f3fc07a0179889777d4aaede
actuals:
  tokens: 15500
  tasks: 3
  commits: 5

tech-stack:
  added: []
  patterns:
    - "the provider owns the run; start() is once per tab and only the maker's own press (Try again, Sign in) calls retry()"
    - "a pure address helper pair (withSignin, withoutSignin) so a parameter is added or taken off the search alone"
    - "the panel strips a parameter through the router's own navigate with replace, never history.replaceState"

key-files:
  created:
    - app/src/ui/Shell.firstCopy.test.jsx
  modified:
    - app/src/ui/FirstCopyPanel.jsx
    - app/src/ui/FirstCopyPanel.test.jsx
    - app/src/ui/PrivacyPage.jsx
    - app/src/ui/PrivacyPage.test.jsx
    - app/sw/routes.js
    - app/sw/routes.test.js
    - app/sw/sw.js

key-decisions:
  - "Too old sets the spoken line to empty: the title takes focus and says Update needed, and the standing Getting your copy. would be false. The Shell's behind slot (plan 16-11) is its own"
  - "Sign in sends any answer that is neither offline nor signed out (signed in elsewhere, too old, updating, failed) to retry(), so the copy itself ends where it ends"
  - "The provider strips the signin parameter from openedAt itself, since main.jsx (plan 16-11's this wave) passes the raw address"

coverage:
  - id: D1
    description: "No connection (D-12) and Couldn't finish: the boards' words, Try again and the policy link, every store as before (also on a device holding recipes from before Phase 16), Try again with the connection down shows No connection, back shows Ready with the copy stored once"
    requirement: SYNC-01
    verification:
      - kind: unit
        ref: "app/src/ui/Shell.firstCopy.test.jsx#No connection / Couldn't finish"
        status: pass
      - kind: e2e
        ref: "scratch Playwright script, WebKit and Chrome, 1366: the panel's parts against getting-your-copy*.html, 0 differences"
        status: pass
    human_judgment: false
  - id: D2
    description: "Sign in again (D-13): the sign-in return rule in the worker, Sign in asking the central store first (No connection and no navigation, /notebook?signin or /?signin from the panel's address, or the copy), the parameter taken off the router and openedAt, the whole journey from /notebook to Start"
    requirement: SYNC-02
    verification:
      - kind: unit
        ref: "app/src/ui/Shell.firstCopy.test.jsx#Sign in again and app/sw/routes.test.js#isSignInReturn"
        status: pass
      - kind: other
        ref: "SPRINKLES_CENTRAL=on build: grep signin dist/sw.js"
        status: pass
    human_judgment: true
    rationale: "The worker's navigation route was checked as source text and in the built file, not in a browser with a live worker and a lapsed Access session; plan 16-19's dev entry walk and plan 16-15's rows prove that"
  - id: D3
    description: "Update needed through the one Update (K53, D-14): Update presses the Shell's, both read Updating together, a refusal says the page notice once, with none offered no button and the title holds focus"
    requirement: STORE-04
    verification:
      - kind: unit
        ref: "app/src/ui/Shell.firstCopy.test.jsx#Too old"
        status: pass
    human_judgment: true
    rationale: "The with-Update panel was not drawn in a browser (no worker offers a build in the scratch run); the not-yet panel was measured against the board"
  - id: D4
    description: "Ready leaves out the offline sentence where the app cannot be kept for use without a connection (D-10); the title takes focus on arrival and on each state; the spoken lines go through setSpoken"
    requirement: SYNC-01
    verification:
      - kind: unit
        ref: "app/src/ui/Shell.firstCopy.test.jsx#Ready says what is true about the connection and the title takes focus"
        status: pass
    human_judgment: true
    rationale: "No screen reader has heard the region; Ready with a real active worker was not measured (workers are blocked so routeApi can answer)"
  - id: D5
    description: "The policy page before the copy (D-11): Back reads Back and goes to the panel's address, the Home Screen advice is out of the markup, the storage line stays, and the page is unchanged once the copy is here"
    requirement: POLICY-03
    verification:
      - kind: unit
        ref: "app/src/ui/PrivacyPage.test.jsx#PrivacyPage before the first copy; Shell.firstCopy.test.jsx#the policy page under the panel's bar"
        status: pass
      - kind: e2e
        ref: "scratch Playwright script: Back link, title and body boxes against the board's pol1, WebKit and Chrome, equal"
        status: pass
    human_judgment: false
  - id: D6
    description: "Two tabs on an empty device both end Ready with one copy stored and exactly one apply returning applied true"
    requirement: SYNC-01
    verification:
      - kind: integration
        ref: "app/src/ui/Shell.firstCopy.test.jsx#two tabs opened on an empty device"
        status: pass
    human_judgment: false

completed: 2026-12-13
duration: 70min
---

# Phase 16 Plan 17: The first copy's other ends and the policy before the copy Summary

**Getting your copy now ends clearly in every case (Couldn't finish, No connection, Sign in again past the service worker, Update needed through the Shell's one Update, and Ready that tells the truth about offline use), and the policy page can be read before the copy with a Back to the panel.**

## Performance

- **Duration:** about 70 min (2026-12-13)
- **Tasks:** 3 (Task 1 tracer, Tasks 2 and 3 TDD); 5 commits before this summary
- **Files:** 1 created, 7 modified
- **Suite:** 188 files, 6297 tests, all passing (baseline 187 files, 6250 tests; 47 added). Both vitest projects ran.

## Accomplishments

- **Run entry.** `FirstCopyProvider` now splits `start()` (once per tab, so Back from /privacy never runs a second copy) from `retry()` (Try again's and Sign in's; it begins a run only when the last ended stopped, noConnection or signedOut). It takes an injected `limit` (default 200), `navigate` (default `window.location.assign`), and strips the `signin` parameter from `openedAt`.
- **The states.** `FirstCopyPanel` draws Working, Ready, Couldn't finish, No connection, Sign in again and Update needed from `run.end`, each with the boards' words only, through the library `StatePanel`, `Button` and `TextLink`. The title takes focus on arrival and on each change of state. Spoken lines go through `setSpoken`: "Getting your copy.", "Ready. Sprinkles now works without a connection." (or "Ready." under D-10), "Couldn't finish.", "No connection.", "Sign in again.".
- **D-12.** A first request that does not get through is No connection (runFirstCopy's `noConnection`), on a fresh device and on one holding recipes from before Phase 16, whose stores deep-equal before and after. Try again with the connection still down from Couldn't finish shows No connection.
- **D-13.** Sign in asks `getState` first: offline turns the panel to No connection and calls no navigation; still signed out calls `navigate` with the panel's own path, search and hash plus `signin` (`/notebook?signin`, `/?signin`, `/notebook?tab=1&signin#top`); anything else runs `retry()`. Coming back at `/notebook?signin`, the panel strips the parameter through the router's own `navigate` with `replace`, and Start reloads `/notebook`. In `app/sw`, `isSignInReturn(url)` is true for any `signin` search parameter and the one navigation route's predicate adds `!isSignInReturn(url)`.
- **Too old.** The panel's Update is `useShellUpdate().press` (one `useNewBuild()` call stays in the Shell; the panel has none). Both read Updating together, a refusal shows the page notice once. With no build offered: the board's not-here-yet line, no button, title keeps focus.
- **D-11.** `PrivacyPage` reads `useFirstCopy()` from `firstCopyContext.js`; with no copy yet, Back reads "Back" and goes to `panelAddress` (or `/`), and the Home Screen advice block is left out of the markup. The storage line stays. No policy word changed (the allowed hosting sentence count is 1), so the policy conform script was not needed.

## Task Commits

1. **Task 1 (tracer): Couldn't finish, No connection, D-10, focus** - `69f82842` (feat)
2. **Task 2 (TDD): RED** - `ede9b5d9` (test); **GREEN** - `cda572b5` (feat)
3. **Task 3 (TDD): RED** - `5865c5d5` (test); **GREEN** - `e6d23bc3` (feat)

The tracer gate: its `<verify>` is automated only, auto mode is not set and `human_verify_mode` is end-of-phase, so the verify (Shell.firstCopy, FirstCopyPanel and tabindex-scan tests) was re-run end to end and passed before Task 2.

## Measured (Playwright WebKit and Chrome at 1366, coarse touch; nothing on a device)

A switch-on build (`SPRINKLES_CENTRAL=on`, scratch folder) served from a throwaway static server on a free port, `/api` answered by `routeApi` (16-api-fake.mjs), service workers blocked. For each state I read every box (x, y, width, height relative to the panel) and font size, weight, family, colour and line height of the title, line and each action, and compared them with the board's panel of the same words (`getting-your-copy.html`, `getting-your-copy-additions.html`, opened in the same engine):

- **WebKit:** No connection, Couldn't finish, Update needed (no build yet), Ready (offline sentence out, because no worker was active): 0 differences. **Chrome:** the same four plus Sign in again: 0 differences.
- Title focused in every state (`document.activeElement` is the h1), as the board draws it.
- **Policy page under the panel's bar** (from No connection's link): the Back link (x 44, y 48, 63.3 by 20 in WebKit; 64 by 20 in Chrome), the Page title and the lead paragraph equal the board's `pol1`; no Places, no advice text; wordmark at x 92. The title is focused. Back returns to `/notebook` showing No connection, with no further `/api` request.
- **Phase 15 offline walk** on a default scratch build: `WALK PASS 96 checks`. A switch-on build's `dist/sw.js` holds the `signin` rule.
- Not in this list because it could not be measured: Sign in again in WebKit (Playwright WebKit cannot fulfil routeApi's 302), Update needed with Update offered (no worker offered a build), Ready as drawn with a real active worker.

## Deferred Human Verification

Nothing here is device-verified. Only Mark's iPad (a switch-on build over the LAN, plan 16-15's convention) can confirm:

1. Sign in again against a real lapsed Access session: Sign in leaves the page to `/?signin` or the opened path plus `signin`, Access answers it from the network (not the cached page), and the return lands on Getting your copy and then Ready. Plan 16-19's dev-entry walk and plan 16-15's rows are the next proof; this plan checked the rule as source text, in the built `sw.js` and in jsdom only.
2. The Tab order on the Magic Keyboard under iPadOS 27: Update (when offered), then the panel's button, then its policy link; Too old with no build has no stop and the title holds focus; the policy page under the panel's bar goes Update, then Back.
3. That a screen reader says each first-copy line once ("No connection.", "Sign in again.", "Couldn't finish.", "Ready.") and the title on Back from /privacy.
4. Ready on the real device with an active worker says "Sprinkles now works without a connection."; with no worker (or no secure context) it does not.
5. Update needed with Update: pressing it reads Updating in the bar and on the panel together, and a refusal shows the notice once at the window's foot.

## TDD Gate Compliance

`workflow.tdd_mode` is off, so the gate is advisory. Task 2: RED `ede9b5d9` then GREEN `cda572b5`. Task 3: RED `5865c5d5` then GREEN `e6d23bc3`. No REFACTOR.

- **Task 2 RED:** 12 of 28 tests in `Shell.firstCopy.test.jsx` failed on their planned assertions (no Sign in again state, no Update needed state, `signin` not stripped) and 9 `routes.test.js` tests failed (no `isSignInReturn`). The two-tabs test passed at RED: its behaviour is plan 16-03/16-09's single all-or-nothing apply, already in the base, so no honest RED exists; instead the test asserts the applied results through a wrapper on `applyFirstCopy` and the stored counts (8 recipes, 19 versions, 12 batches).
- **Task 3 RED:** 7 of 80 tests failed on their planned assertions (Back read Home; the advice showed). "Tab goes to Update, then Back" passed at RED because it compares against the page's first link, which was already after Update; it guards that order rather than the new text.
- **Mutation checks (each edit failed at least one test and was reverted):** Task 1: D-10's branch dropped, the start-once guard removed, the title focus removed, noConnection mapped to stopped. Task 2: Sign in navigating to a fixed `/?signin`, the router strip removed, openedAt left raw, Too old using the one body, the panel's Update press made a no-op (this first survived because my test pressed the bar's Update; the test now presses the panel's own button). Task 3: the advice shown before the copy, Back fixed to Home, Back fixed to `/`, `beforeCopy` ignoring `joined`. Survivors: the `retry()` guard against a run still going or an unretryable end (no button reaches it in the UI), and Sign in's explicit offline branch (an offline answer falling through to `retry()` also ends No connection, only without being explicit).

## Deviations from Plan

1. **[Rule 3 - Blocking] Edited plan 16-10's `FirstCopyPanel.test.jsx`.** D-10 makes Ready without an active worker say "Your copy is on this device." only, so two 16-10 tests that ran with `secureContext: false` and expected the offline sentence failed. I changed that file's `RUN_OPTIONS` to an active worker in a secure context (one constant, four lines); the no-worker Ready is held in `Shell.firstCopy.test.jsx`. File outside this plan's `files_modified`.
2. **[Note] Tests added to `PrivacyPage.test.jsx`'s `mountPage`** take an optional first-copy value (provided through `FirstCopyContext`, not the central provider), so the page's tests never import FirstCopyPanel.jsx.
3. **[Note] Too old's spoken line is empty** (see key decisions); the plan lists no spoken line for it.

**Total deviations:** 1 Rule 3 (test file outside the list), 2 notes. **Impact:** none on scope; no word beyond the boards' on screen; no Export prompt; `Shell.jsx`, `main.jsx` and `router.jsx` untouched (checked by `git log --grep='(16-17)'` over `Shell.jsx`: empty).

## Known Stubs and Limits

- `isSignInReturn` treats any `signin` parameter as a sign-in return (T-16-40, accepted). A joined device opened at `?signin` keeps the parameter until its next start.
- A first visit whose sign-in has already run out never loads the app (Access answers at the edge); the panel's Sign in covers a session that lapses after the app has loaded (accepted in the plan).
- Not deployable: the config gate refuses until plan 16-14, and until plan 16-20 the deploy does not build with the switch.

## Threat Flags

None beyond the plan's register. T-16-35 (every store unchanged after a stop and after No connection; copy stored once after Try again), T-16-49 (Back-from-/privacy tests after Ready, Couldn't finish and No connection; the start-once guard mutation fails 5 tests) and T-16-40 (accepted) are held by the tests named above.

## Self-Check

- Created: `app/src/ui/Shell.firstCopy.test.jsx` present.
- Commits `69f82842`, `ede9b5d9`, `cda572b5`, `5865c5d5`, `e6d23bc3` are ancestors of HEAD (`git rev-list --count d78a7d27..HEAD` is 5 before this summary).
- Acceptance: `No connection` in FirstCopyPanel.jsx 4; `Couldn` 3; `Export` 0; `now works without a connection` in Shell.firstCopy.test.jsx 4; `isSignInReturn` in sw.js 2; `registerRoute(` in sw.js 1; `Sign in again` in FirstCopyPanel.jsx 3; `useNewBuild` in FirstCopyPanel.jsx 0; Shell.jsx untouched by this plan's commits; `useFirstCopy` and `firstCopyContext` in PrivacyPage.jsx present; the hosting sentence in PrivacyPage.jsx 1; non-comment `Back` in PrivacyPage.jsx 1.
- Verify: Task 2's command passes (96 files, 2970 tests in `src/ui` and `sw`; a switch-on build whose `sw.js` holds `signin`); Task 3's passes, with the whole suite 188 files, 6297 tests.

## Self-Check: PASSED
