---
phase: quick-261214-dy4
plan: 01
subsystem: first-copy
tags: [signin, first-copy, router, service-worker, bug-fix]
status: complete
commits: 3
plan_head_before: fd367090c901a09e172632a8735de3a55b936358
requirements: [bug-signin-marker-stays-when-joined]
key-files:
  modified:
    - app/src/ui/FirstCopyPanel.jsx
    - app/src/ui/Shell.jsx
    - app/src/ui/Shell.firstCopy.test.jsx
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs
    - .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-SECURITY.md
metrics:
  completed: 2026-12-14
---

# Quick 261214-dy4: a device that has its copy takes the signin marker off its address

A joined device opened at an address with the signin parameter now takes it off the router's location by replace (path, rest of the query and hash kept), so a reload opens from the service worker offline.

## What changed

- `FirstCopyPanel.jsx`: new `SigninOff` component (renders nothing; one effect that calls the router's `navigate(..., { replace: true })` when `dropSignin` changes the search). The provider hands it out in the context value next to `Panel`. The D-13 comment names it. The panel's own effect is unedited, and dy3's changes are intact.
- `Shell.jsx`: reads `firstCopy.SigninOff` and renders it just before the header when `firstCopy.joined`. No import added; with no provider there is none, so nothing renders.
- `Shell.firstCopy.test.jsx`: `useNavigationType` recorded in `Where`; a new describe (J1 to J4).
- `16-first-copy-walk.mjs`: `--signin-joined` mode, 6 checks per engine.
- `16-SECURITY.md`: T-16-40 closed with the evidence, bullet replaced, audit-trail row added.

## Evidence

- PRE = `fd367090` (batch base moved on by dy3, which merged first). Baseline of the six-file verify before my change: 263 tests (plan said 258; dy3 added 5).
- RED commit (`ac660caa`): J1, J2 and J3 failed at their address expect (received `/?signin`, `/notebook?tab=1&signin#top`, `/notebook?signin=1&tab=1`). J4 and the existing tests passed (3 failed, 39 passed in that file).
- GREEN commit (`f94da80e`): the six files pass, 267 tests (263 + 4). Gates: `SigninOff` count 3 in FirstCopyPanel.jsx and 3 in Shell.jsx; panel's own effect line count 1; Shell imports nothing of FirstCopyPanel.jsx (0); `git diff --quiet fd367090 -- app/sw app/src/main.jsx app/src/router.jsx app/src/ui/firstCopyContext.js` exit 0.
- Walk on the build from before the fix (built from `git archive fd367090`, `SPRINKLES_CENTRAL=on`): exit 1, `WALK FAIL 8 lines`. In both engines the tab-kept address, reload, `/?signin` and with-server-stopped checks failed (the stopped reload: WebKit "Could not connect to the server", Chrome `ERR_CONNECTION_REFUSED`); "Start lands" and "no panel / no /api/copy" passed.
- Walk on the fixed build: exit 0, `WALK PASS 12 checks`. Per engine, all six PASS: "joined: Start lands on /notebook"; "joined device opened at /notebook?tab=1&signin#top stands at /notebook?tab=1#top, by replace"; "and keeps /notebook?tab=1#top through a reload"; "joined device opened at /?signin stands at /, by replace"; "with the server stopped, the reload opens / from the worker"; "no first-copy panel showed and no /api/copy request was made after Start".
- Full suite (`npm --prefix app test`): `Test Files 192 passed (192)`, `Tests 6383 passed (6383)`.
- "Chromium" in the batch item ran as Playwright's chromium launcher with the installed Google Chrome, because Playwright's bundled Chromium is not installed.

## Deviations from Plan

None. The plan's test counts were 5 lower than reality because dy3 merged first, as the orchestrator said.

## Notes

- Builds went to scratch folders under the session scratchpad (since removed). No app/dist was written (the worktree has none), no Vite server was started, PID 14958 was left running, nothing was deployed or pushed.
- The service worker's rule that a signin address goes to the network is unchanged.
- Nothing here is device-verified: Playwright WebKit and desktop Chrome are not the iPad. A device check needs a deploy after merge, then the iPad opening the hosted address with `?signin` added by hand on a device that has its copy. No Mark's List row was written (the executor has no ArtifactData tool).

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

Commits `ac660caa`, `f94da80e`, `1fb45570` are on the branch; all five files_modified paths exist.
