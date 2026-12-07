---
phase: 15-sprinkles-opens-with-no-connection
plan: 08
subsystem: offline
tags: [persistence, storage-persist, safari-tab, policy-page, react, vitest, playwright]

requires:
  - phase: 15-sprinkles-opens-with-no-connection
    provides: "plan 15-01's worker and main.jsx boot (startNewBuildWatch); plan 15-03's library Result line advice and Reading layout spacing (decisions 41 to 43); plan 15-05's spike, with persisted() per context and the spike's own user agents"
provides:
  - "askToKeepStorage(): the silent ask on every open until granted (D-10), the kept-answer store, storageLineState"
  - "safariTab.js: readDevice, isSafariTab, isIosSafariTab, iosDevice, for this plan and plan 15-09's advice"
  - "the policy page's storage line, 'Kept on this device?', in the four approved states (D-09, sketch 020)"
  - "the arrival at /privacy#what-stays: scroll under the bar, then focus, keyed on the hash (decision 43), ready for Home's advice link in plan 15-09"
  - "15-policy-conform.mjs: the policy page side by side with the 020 board in WebKit and Chrome"
affects: [15-09, 15-10, 15-12]

actuals:
  tokens: 90000
  tasks: 3
  commits: 3
plan_head_before: d81891cf1a7820e4f17ec26c66828f80a2446a45
plan_head_after: 9663fa184910c008abdf449e75e6b42b4cab046b

tech-stack:
  added: []
  patterns:
    - "A framework-free module store (subscribe and snapshot) read with useSyncExternalStore, so main.jsx asks once per open and the page only reads"
    - "Device reading by user agent, vendor, platform and touch points, never by width; pure functions over passed-in values"

key-files:
  created:
    - app/src/offline/persistence.js
    - app/src/offline/persistence.test.js
    - app/src/offline/safariTab.js
    - app/src/offline/safariTab.test.js
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs
  modified:
    - app/src/main.jsx
    - app/src/ui/PrivacyPage.jsx
    - app/src/ui/PrivacyPage.test.jsx

key-decisions:
  - "The Safari-tab words are built as approved, whatever persisted() says in a Safari tab: the spike did not observe a granted request lifting the seven days, so no constant widens one device's observation to every Safari tab"
  - "iPad and iPhone are told apart by device (user agent, MacIntel with more than one touch point), not by width"
  - "'No answer' wins over the Safari words: a line must not claim what the browser did not say"
  - "The board's four small frames are widened from 560 to 900px in the conformance, so the block stands at its 65ch measure as it does in the app"

patterns-established:
  - "A page's arrival effect is keyed on the router hash; scrollIntoView block start (honouring html's scroll-padding-top) then focus with preventScroll"

requirements-completed: [OFFL-03]

duration: 40min
completed: 2026-12-07
status: complete
---

# Phase 15 Plan 08: The storage line and the arrival at #what-stays Summary

**The app asks the browser to keep its storage on every open until it agrees, and the policy page shows this device's answer in the four approved states, with `/privacy#what-stays` scrolling to and focusing its section heading; WebKit and Chrome conformance against the 020 board passes 202 checks.**

## Performance

- **Duration:** about 40 min
- **Started:** 2026-12-06T23:27Z (approx.)
- **Completed:** 2026-12-07T00:10Z
- **Tasks:** 3
- **Files modified:** 8 (5 created, 3 modified)

## Accomplishments

- `askToKeepStorage()` reads `persisted()` first: true is `granted` with no ask; false calls `persist()` when the browser has it and reads again; no `persist()` still keeps a readable `not-granted`; a missing storage or `persisted()`, or any throw, is `no-answer`. It never throws, and `main.jsx` calls it once per open without waiting.
- The policy page's "What stays on this device" section shows, after its approved paragraph and unchanged by it, the Result line's Advice "Kept on this device?" with the state's approved words (Yes, Not promised, Not promised in a Safari tab, No answer). While the first answer is awaited the block is left out of the markup. The date line, the eight sections, the Steps and the one link to Home are unchanged.
- State precedence: awaiting, nothing; no-answer; a Safari tab (Apple vendor, `Version/` and `Safari/`, none of CriOS, FxiOS, EdgiOS, OPiOS, GSA, DuckDuckGo, Chrome/, Chromium, not standalone), the Safari words whatever `persisted()` says; granted, Yes; otherwise Not promised.
- Arriving at `/privacy#what-stays`, on first load or by a hash change while the page is open, scrolls the heading to just under the bar and focuses it; `/privacy` without the hash (or with another hash) still focuses the Page title. The effect is keyed on the hash; the heading stays `tabindex -1`.
- `15-policy-conform.mjs`: the policy page against `policy-storage-and-advice.html` in Playwright WebKit and in the installed Google Chrome at 1366 by 1024, coarse pointer: every state's block (box, title and sentence words, face, size, weight, colour, line height, the 20px above), the arrival's focus, position under the bar, ring, and the arrival by a hash change.

## Spike finding, quoted

From 15-SPIKE.md, "Whether asking to keep storage lifts Safari's seven-day removal": "Whether a granted request lifts the seven-day removal: **not observed** (it needs a week without use; no tab was ever granted here, so the question has no case in a tab), and the seven-day removal itself was not observed either. The storage line's Safari-tab state stays as sketch 020's README says."

The finding records no lift as observed, so the executor did not stop: **the Safari words were built as approved.** Observed `persisted()` (the spike): Mac Safari tab false, false, false; iPad Safari tab false, false, false; the probe's iPad Home Screen app false, true, true.

## Task Commits

1. **Task 1 (tracer): the app asks on open; the policy page shows the answer and arrives at #what-stays** - `e4776e05` (feat)
2. **Task 2: the ask, the states and the device reading pinned in node** - `7ea59145` (test)
3. **Task 3: the policy page's tests** - `9663fa18` (test)

**Plan metadata:** the SUMMARY commit follows this file (docs).

_Note: Tasks 2 and 3 are `tdd="true"` but the plan puts the implementation in the Task 1 tracer, so their tests pass on first run and there is no RED. See "TDD note"._

## Tracer gate

Task 1's `<verify>` was run end to end (scratch build, 15-policy-conform.mjs with `--selftest`): `CONFORM PASS 202 elements`, no FAIL lines, `PASS arrival by hash change` and `PASS selftest` in both engines. Tracer verified end-to-end; expansion followed. Also mutation-checked: removing the `scrollIntoView` call makes the conformance print `FAIL arrival under the bar` and `FAIL arrival by hash change` in both engines.

## TDD note

This is a `type: execute` plan with two `tdd="true"` test tasks. The plan builds `persistence.js`, `safariTab.js` and the page in Task 1 (the tracer), so Tasks 2 and 3 were never RED: their tests were written against finished code, and an unexpected green was the designed outcome, not a sign of a wrong test. Test strength was checked instead by mutation: 9 mutations of the two modules and 10 of PrivacyPage.jsx, each reverted after; the first run let two safariTab mutations survive (dropping the `Safari/` and the vendor checks), two tests were added, and then all 19 mutations were killed.

## Files Created/Modified

- `app/src/offline/persistence.js` - the ask, the kept-answer store (`subscribeKeptAnswer`, `keptAnswerSnapshot`, `resetKeptAnswer`), `storageLineState`
- `app/src/offline/safariTab.js` - `readDevice`, `isSafariTab`, `isIosSafariTab`, `iosDevice`
- `app/src/main.jsx` - one `askToKeepStorage()` call after `startNewBuildWatch`, not awaited; the boot line's class still appears 4 times (binder.test.js)
- `app/src/ui/PrivacyPage.jsx` - the storage line and the arrival
- `app/src/offline/persistence.test.js`, `safariTab.test.js` - node tests, with the spike's own user agents (Mac, iPad tab, iPad Home Screen) and research's examples for the browsers the spike did not run
- `app/src/ui/PrivacyPage.test.jsx` - 13 Body paragraphs with no answer and 14 with one, the six state cases, the arrival cases including a hash change in the same router
- `.planning/phases/15-sprinkles-opens-with-no-connection/15-policy-conform.mjs` - the conformance

## Decisions Made

- Safari words are built as approved; no constant, no third argument (the plan's `LIFTED_BY_GRANT` is absent, count 0).
- Device by user agent, vendor, platform and touch points, not width (an iPad in narrow Split View is still an iPad); `readDevice` binds `matchMedia` to the window, since a detached call throws "Illegal invocation".
- The conformance stands `navigator.storage`, `vendor`, `platform`, `maxTouchPoints` and `userAgent` in with an init script before any app script; `persisted()` answers 40 ms late for the refused state so the ready barrier (which waits for the block's title) is what holds measuring back. The Yes and Not promised states run under a Chrome user agent and Google's vendor; Safari and No answer run under the spike's iPad user agent (so No answer is also checked to beat the Safari words).
- The hash-change check pushes a history entry and dispatches `popstate`, which is how the router hears a link; nothing scrolls the page natively, so the effect has to.

## Deviations from Plan

None - plan executed exactly as written. Small implementation choices inside the plan's latitude are listed under Decisions Made (the board frames' width, the stand-in storage, the hash-change mechanism).

**Total deviations:** 0.

## Issues Encountered

- A first run of `safariTab.test.js` had `readDevice(undefined, undefined)` fall through to Node's own `navigator` (default parameters), so the "empty device" test read `Node.js/24`; the test now passes `null`. No source change.
- The worktree had no `app/node_modules`; the main checkout's was symlinked into `app/` (not committed; git does not list it).

## Verification run

- `cd app && npx vitest run`: 166 files, 5657 tests pass.
- Scratch build (never `app/dist`) and `15-policy-conform.mjs --selftest`: `CONFORM PASS 202 elements`, 0 FAIL lines.
- Acceptance greps: `Kept on this device?` 2, `what-stays` 3, `askToKeepStorage()` 1, `Changed 3 Dec 2026` 1, `scrollIntoView({ block: 'start' })` 1, `LIFTED_BY_GRANT` 0, `app-boot` in main.jsx 4; test files `no-answer` 17, `CriOS` 2; no React or store import in either module.

## Known Stubs

None.

## Threat Flags

None. `persist()` and `persisted()` are not network requests, the user agent is read on the device and never sent (T-15-24), no package was installed (T-15-SC), and the Safari and in-app web view tests cover T-15-23 and T-15-45.

## Self-Check: PASSED

- Created files exist: persistence.js, persistence.test.js, safariTab.js, safariTab.test.js, 15-policy-conform.mjs.
- Commits `e4776e05`, `7ea59145`, `9663fa18` are on this branch.

## Is main safe to deploy to sprinkl.es

**Not safe after wave 5.** This plan's part is safe: plan 15-05's SUMMARY says main is safe on real Access (with reservations), and the full suite and the conformance pass here. But main after wave 5 holds plan 15-07's Update, which D-05 holds back until plan 15-12's walk passes, so wave 5's main is NOT safe to deploy.

## Not verified

- Nothing on a device: the storage line's states on the iPad and the Mac are plan 15-10's rows (device-unverified). Playwright WebKit and Chrome are not the iPad or Safari on the Mac.
- The Safari-tab state's claim that Safari may clear after about a week is Apple's published rule (webkit.org), not observed here; whether a granted `persist()` lifts it is not observed.
- The iPhone: not observed, phone work deferred.
- `persist()` in a Safari tab was refused on both devices in the spike; no tab was ever granted.

## Next Phase Readiness

- Plan 15-09 can add Home's advice line linking to `/privacy#what-stays` (the arrival is built and checked) and the Home Screen advice on the policy page after the storage line's Safari-tab state; `iosDevice`/`isIosSafariTab` are in place for it; 15-policy-conform.mjs is where 15-09 adds its checks.

---
*Phase: 15-sprinkles-opens-with-no-connection*
*Completed: 2026-12-07*
