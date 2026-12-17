---
phase: quick-261216-tsw
plan: 01
quick_id: 261216-tsw
subsystem: sync-status-bar
tags: [spokenLine, polite-region, accessibility, sync, Shell]
requires:
  - phase: 17-changes-travel-between-the-devices
    provides: spokenLine, the Shell status-line effect, the two-device walk
provides:
  - "'Up to date.' is said in the polite region after Offline, Sending, Up to date"
affects: [17-check.sh sync-offline step]
status: complete
actuals:
  tokens: 2500
  tasks: 3
  commits: 2
plan_head_before: 34b31d4890e2e3cf0fdcec9cac627f0b300fc632
plan_head_after: fcd0070529388cb83ee7b38d38deaa8a216aa453
tech-stack:
  added: []
  patterns: ["a caller-kept 'line before Sending' so a never-said line does not break a transition rule"]
key-files:
  created: []
  modified:
    - app/src/domain/syncState.js
    - app/src/domain/syncState.test.js
    - app/src/ui/Shell.jsx
    - app/src/ui/Shell.sync.test.jsx
key-decisions:
  - "Sending is never said and does not stand between Up to date and the line it follows (spokenLine option beforeSending)."
completed: 2026-12-17
---

# Phase quick-261216-tsw Plan 01: Say "Up to date." after a slow send following Offline

**spokenLine takes an optional `beforeSending` (the line shown before a Sending line), so Offline, Sending, Up to date is answered "Up to date." in the polite region; the Shell keeps that line in one ref.**

The commit count in `actuals` and `commits:` is measured over the two code commits (`plan_head_before..plan_head_after`). The docs-only SUMMARY commit that carries this file comes after `plan_head_after`.

## What was built

- `app/src/domain/syncState.js`: `spokenLine(previous, next, { visibleWait, beforeSending = null })`. In the Up to date branch only, when `previous` is a Sending line and `beforeSending` is given, the rule reads `beforeSending` in place of `previous`. The Sending null, the repeated-words check against `previous` and the first-render null are untouched. JSDoc extended.
- `app/src/ui/Shell.jsx`: `beforeSendingRef`, set to `previous` right after the `spokenLine` call when `next.state` is 'sending', cleared with `lineRef`, passed to `spokenLine`. One comment sentence added. The effect's dependency list, the `visibleWait` lines and the same-words early return are unchanged. Sending's words never vary (`barLine` answers `{ first: 'Sending', second: null }`), so a Sending to Sending step cannot reach the ref assignment.
- Tests: 6 added across the two commits (2 failing-first in the fix commit, 4 pins in the test commit). `syncState.test.js` went from 87 to 91 tests, `Shell.sync.test.jsx` from 38 to 40; 125 to 131 in the two files.

## Task 1: cause confirmed at BASE, then fixed

RED run at BASE (two tests added, no source file touched): `2 failed | 125 passed (127)`, in `Test Files 2 failed (2)`. The two failures, copied:

```
FAIL  |app| src/domain/syncState.test.js > spokenLine, the polite line once per change of words > says Up to date. after Offline when Sending stood between (bug-sync-up-to-date-not-said-after-slow-send)
AssertionError: expected null to be 'Up to date.' // Object.is equality
- Expected: "Up to date."   + Received: null
 ❯ src/domain/syncState.test.js:551:86   (expect(spokenLine(sending, up, { visibleWait: false, beforeSending: offline3 })).toBe('Up to date.'))

FAIL  |app| src/ui/Shell.sync.test.jsx > what is said aloud (spokenLine, K11, C46) > Offline with a send in flight, then online: the bar reads Sending, then Up to date, and the region says 'Up to date.' (bug-sync-up-to-date-not-said-after-slow-send)
AssertionError: expected [] to deeply equal [ 'Up to date.' ]
 ❯ src/ui/Shell.sync.test.jsx:534:31   (expect(heardFrom.heard()).toEqual(['Up to date.']))
```

Both fail for the planned reason: the Shell test passed its earlier expectations (item read "This device, Offline · 3 waiting", then "This device, Sending", then "This device, Up to date") and failed only on the region hearing nothing. Every other test passed, so the stop rule did not trip. After the fix: `127 passed`.

The WebKit `--offline` walk ended `WALK PASS 6 checks` (exit 0) before the first commit. Before the fix the saved failing output of 17-check.sh's `sync-offline` step read region `["Offline · 3 waiting."]`, bar `["This device, Sending","This device, Up to date"]` per the plan's observations; the walk's own output on a pass prints PASS lines and no lists, so after-fix lists are the PASS lines below.

## Task 2: pins, and the dependence proof

Four guard tests added (3 domain, 1 Shell), named as the plan words them: "says Up to date. after an attention line when Sending stood between", "does not say Up to date. after Sending unless the line before it was Offline, attention or a wait the maker could see", "reads beforeSending only when the line before Up to date is Sending", and "a save whose send shows Sending (waiting 1, a run, Sending, waiting 0) says '1 change waiting.' and then nothing". The two files now run 131 tests, all passing.

Dependence check: with the line that picks `beforeSending` reverted on an uncommitted copy of `syncState.js` (`const followed = previous;`), these failed, 2 failed and 89 passed in the domain file:
- "says Up to date. after Offline when Sending stood between (bug-sync-up-to-date-not-said-after-slow-send)"
- "says Up to date. after an attention line when Sending stood between"

The file was restored with `git checkout -- app/src/domain/syncState.js` and `git diff HEAD` on it is empty. The other pins pass both ways, as planned.

Whole suite: `Test Files 213 passed (213)`, `Tests 7173 passed (7173)` (base was 213 files, 7167 tests; +6).

Diff invariant: `git diff BASE -- <both test files> | grep -c '^-[^-]'` printed `0` after each task. No existing test line changed.

## Task 3: the walk, both engines

Scratch build: `env SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-central" --emptyOutDir` (S = the scratchpad's `sprinkles-tsw`), never `app/dist`. Each mode ran with TMPDIR="$S/tmp", no `--engine` flag (WebKit, then Chrome), one after another.

`--offline` (the acceptance), exit 0:
```
WALK PASS 12 checks
PASS webkit online again, A sends and its bar reads "Up to date"
PASS webkit and the region says "Up to date."
PASS chrome online again, A sends and its bar reads "Up to date"
PASS chrome and the region says "Up to date."
```
(All twelve lines passed: the three Offline lines and "B, returning to the page, holds the three renamed recipes" in each engine as well.) Last line: `WALK PASS 12 checks`.

Default mode, exit 0, last line: `WALK PASS 30 checks`.

`--couldnt-check`, exit 0, last line: `WALK PASS 46 checks`.

Those equal the counts 17-RECORD.md records at 6f40734a for default (30) and couldnt-check (46). No line starting FAIL in any of the three outputs. No walk script, check script or record changed: `git diff --quiet BASE -- .planning/phases/` printed "phase files unchanged". Under `app/` only the four files changed (`git diff --name-only BASE HEAD -- app/`).

Processes: `pgrep -fl 'vite|vitest|wrangler|workerd'` before the walks showed only Mark's `vite preview --host` (pid 14958). During the walks it also showed a sibling item's (261216-tsx) walk processes, which were left alone. After the walks it showed only pid 14958. This run started no process that outlived its command, so it stopped none.

## Deviations from Plan

None. The plan was executed as written. One observation only: the Shell test's `onlineSpy` is restored by the file's existing `afterEach`, so the new test needs no cleanup of its own.

## Open questions (for the orchestrator to put to Mark if wanted)

Plan 17-10's SUMMARY (line 94) asked whether a Sending line counts as "a wait the maker could see". This item keeps today's answer, not said: an ordinary save whose send lasts past 500 ms (waiting, Sending, Up to date, with no visible wait) is still not answered "Up to date.". The board says "Not said: ... Up to date after an ordinary save that went straight through", and the bug row's expected result is about Offline only. It is pinned by the Task 2 test "does not say Up to date. after Sending unless ..." (the `beforeSending: w1` expectation). Nothing is built for it. If Mark wants it said, that is a separate decision and a separate change to the rule in `spokenLine`.

## Verification

VoiceOver on a device is not checked by this item: device-unverified. Every result here is Playwright WebKit and desktop Chrome on the Mac against the local dev entry, never the iPad, never sprinkl.es. Nothing is deployed.

## Known Stubs

None.

## Threat Flags

None. No new endpoint, request, storage or markup; the region still renders barLine's words as text.

## Self-Check: PASSED

- app/src/domain/syncState.js, syncState.test.js, app/src/ui/Shell.jsx, Shell.sync.test.jsx: present, modified.
- Commits 7f63190f and fcd00705 are ancestors of HEAD.
