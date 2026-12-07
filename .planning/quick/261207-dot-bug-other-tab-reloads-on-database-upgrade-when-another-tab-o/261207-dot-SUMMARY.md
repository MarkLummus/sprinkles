---
phase: quick-261207-dot
plan: 01
quick_id: 261207-dot
subsystem: store
tags: [indexeddb, multi-tab, drafts, wr-08]
requirements: [bug-other-tab-reloads-on-database-upgrade]
key-files:
  modified:
    - app/src/store/db.js
    - app/src/store/repository.js
    - app/src/main.jsx
    - app/src/store/db.test.js
    - app/src/store/repository.test.js
  created:
    - .planning/quick/261207-dot-bug-other-tab-reloads-on-database-upgrade-when-another-tab-o/261207-dot-step-aside.mjs
decisions:
  - "The flush crosses the store-to-UI seam as a hook: openStore({ beforeStepAside }), a single slot and repository.beforeStepAside(hook), registered in main.jsx with flushAllKeptDrafts."
  - "STEP_ASIDE_MS = 2000 bounds the wait; close and reload run in the one continuation after the hook settles or the bound fires."
status: complete
completed: 2026-12-07
plan_head_before: ddfd3b562328d1c20b5fcbe3f2645d978c363440
plan_head_after: be60f4279d49d072ac49277fac4a31a3251cde2a
actuals:
  tokens: 5900
  tasks: 3
  commits: 5
---

# Phase quick-261207-dot Plan 01: Other tab keeps its typing when a newer database version arrives

A tab that is asked to step aside for a newer IndexedDB version now writes every kept draft through its still-open connection before it closes and reloads, and waits at most `STEP_ASIDE_MS` (2000 ms) for that write.

## What changed

- `app/src/store/db.js`: `openStore` takes `beforeStepAside` (default: nothing). `blocking()` races the hook (a throw or rejection is swallowed) against a `STEP_ASIDE_MS` timer, then in one continuation clears the timer, closes the connection and reloads. Exports `STEP_ASIDE_MS = 2000`. No new import; the comment above `blocking()` is rewritten.
- `app/src/store/repository.js`: one hook slot, read when the step-aside starts, and `beforeStepAside(hook)` beside `onBlocked`.
- `app/src/main.jsx`: imports `flushAllKeptDrafts` and registers it after the `onBlocked` block. No on-screen word changed.
- Tests: `db.test.js` (write-before-close, rejecting and throwing hooks, the bound under a faked `setTimeout`, no timer left behind) and `repository.test.js` (hook registered through the seam). D1, R1 and B1 were committed RED first and failed for the stated reasons: the newer connection read `undefined`; `beforeStepAside is not a function`; the never-settling hook never reloaded (the test timed out at 5 s).
- Probe `261207-dot-step-aside.mjs`: Playwright WebKit and desktop Chrome, scratch DB_VERSION 11 build as the newer build.

## Probe output (Playwright WebKit and desktop Chrome, device-unverified)

Base build of 6aa1b42e (ends `STEP-ASIDE FAIL 4`):

```
PASS typing was still inside the debounce when the newer build arrived [webkit]
FAIL the other tab wrote its typing before stepping aside [webkit] field at close "tab B line123456" (16 chars), stored "tab B line" (10 chars), chars lost 6
FAIL the other tab reopened on the newer build with its typing [webkit] ... field now "tab B line", wanted "tab B line123456"
PASS the pressing tab opened the newer build [webkit]
NOTE boot lines tab A showed [webkit]: ["Opening your recipes…"]
PASS typing was still inside the debounce when the newer build arrived [chrome]
FAIL the other tab wrote its typing before stepping aside [chrome] ... (41 chars), stored "tab B line" (10 chars), chars lost 31
FAIL the other tab reopened on the newer build with its typing [chrome] ...
PASS the pressing tab opened the newer build [chrome]
NOTE boot lines tab A showed [chrome]: ["Opening your recipes…"]
STEP-ASIDE FAIL 4
```

Fixed tree (ends `STEP-ASIDE PASS 8`, exit 0): all four checks pass in both engines.

```
NOTE boot lines tab A showed [webkit]: ["Opening your recipes…","Close other Sprinkles tabs to finish updating."]
NOTE boot lines tab A showed [chrome]: ["Opening your recipes…","Close other Sprinkles tabs to finish updating."]
```

The newer tab did show its existing "Close other Sprinkles tabs" line while the old tab wrote (the known consequence the plan accepts). No words changed.

## Verification

- `cd app && npx vitest run`: 165 files, 5664 tests, all pass.
- Gates: `beforeStepAside` appears twice outside comments in repository.js; the registration appears once in main.jsx; no `250 ms` left in the `openStore` block; `STEP_ASIDE_MS` appears twice outside comments in db.js and four times in db.test.js; store files import nothing from `ui/`; db.js is the only `idb` importer; `DB_VERSION` is 10 at line 8; main.jsx diff touches no `app-boot` or `STORE_BLOCKED_LINE =` line.
- Built to scratch folders only (since removed); `app/dist` was never built here (absent in the worktree); no vite dev or preview started; PID 14958 and port 4173 untouched; every browser the probe launched was closed by its `finally`.
- Post-run process check: the set of WebKit and Chrome probe PIDs recorded before my run was gone, and the PIDs present afterwards started after my probe had exited and belong to another agent's wrangler and WebKit (parent chain through a different worktree); I killed nothing.

## Deviations from Plan

None. One detail: the RED run for B1 fails by timing out (5 s) rather than by an assertion, because the old code never reloads; B2 passes on the old code by design (no timer exists), as the plan said it would not discriminate.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

Files found: db.js, repository.js, main.jsx, both test files, the probe. Commits found in HEAD: 93f15273, cf8a6f49, 395ca12f, 76706aba, be60f427.
