---
phase: quick-261214-dy5
plan: 01
subsystem: first-copy
tags: [bug, first-copy, reload, history, playwright]
requires: []
provides:
  - "Start on the Ready panel loads the page afresh at the address first opened, hash or not"
affects: [app/src/ui/FirstCopyPanel.jsx]
key-files:
  created: [app/tests/first-copy-start.test.js]
  modified: [app/src/ui/FirstCopyPanel.jsx]
status: complete
commits: 2
plan_head_before: 2d038cedb6a42da1149a2b0367dd93117a4be913
plan_head_after: 780fa2dea7cd66aa007a8a83a423c49f6ff51557
actuals:
  tasks: 1
  commits: 2
---

# Quick 261214-dy5: Start loads the page afresh, also at an address with a hash

The default `reload` in FirstCopyProvider now sets the address first opened on the page's own history entry (`history.replaceState(history.state, '', url)`) and then calls `location.reload()`, so Start always loads a new document.

## Cause

The old default was `location.replace(url)`. Replacing to the address the document already stands at is a fragment navigation within the same document when that address has a `#`, so nothing loaded: no DeviceStateProvider, no open check, and the polite region still said "Ready.".

## Commits

- e047091b `test(quick-261214-dy5)`: new real-engine test `app/tests/first-copy-start.test.js` (switch-on build into a temp folder, Vite `preview()` on 127.0.0.1, Playwright WebKit and Chrome, /api from `tests/fake-central.js`).
- 780fa2de `fix(quick-261214-dy5)`: the `reload` default and a three-line comment, in `app/src/ui/FirstCopyPanel.jsx` only.

## RED result (commit e047091b, before the fix)

`npm --prefix app test -- tests/first-copy-start.test.js`: 4 failed, 2 passed. The four hash cases failed at `Start loads a new document` (expected true, received false):

- WebKit: Start at /notebook#x
- WebKit: Start at /notebook?tab=1&signin#top
- Chrome: Start at /notebook#x
- Chrome: Start at /notebook?tab=1&signin#top

The two /notebook cases (WebKit and Chrome) passed, so the harness itself reaches a load.

## After the fix

- `tests/first-copy-start.test.js`: 6 of 6 pass (WebKit and Chrome at /notebook#x, /notebook?tab=1&signin#top, /notebook). Each case saw a load, the marker gone, the final address as planned, exactly one /api/state after Start, the status item reading "Update needed", and the region reading "Update needed.".
- `tests/first-copy-start.test.js src/ui/FirstCopyPanel src/ui/Shell.firstCopy tests/hosting-repo`: 4 files, 122 tests pass. The plan expected 113 (measured at 195df6fc); the extra 9 are tests the sibling items dy3 and dy4 added to those files.
- Full `npm --prefix app test`: 193 files, 6407 tests, all pass (base was 192 files, 6401 tests; this item adds 1 file, 6 tests).
- The signin-parameter case landed as the plan says. dy4's `SigninOff` component did not change what that test observes.
- Gates (comment lines filtered): `window.location.replace(url)` 0, `window.location.reload()` 1, `window.history.replaceState(window.history.state` 1.

## Deviations from Plan

None. The `reload` default was found by its content (it sat at line 121, not 105, after the siblings merged); dy3's and dy4's changes are untouched. The jsdom tests that hand in a reload spy pass unchanged.

## Side effect

An address whose path begins `//` (16-REVIEW.md WR-01) now makes `history.replaceState` throw a SecurityError instead of leaving the origin. WR-01 is recorded as unreachable as an open redirect; no code or test was added for it.

## Not device-verified

Everything here ran in Playwright WebKit and Google Chrome against a vite build served by `vite preview`. None of it was run on the iPad or iPhone. App/dist was not written, PID 14958 was not touched, no dev server was started, and nothing was deployed.

## Known Stubs

None.

## Self-Check: PASSED

- app/tests/first-copy-start.test.js exists; app/src/ui/FirstCopyPanel.jsx changed only in the `reload` default and its comment.
- Commits e047091b and 780fa2de are on the branch; `git rev-list --count` from the base gives 2.
