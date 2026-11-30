---
phase: quick-261129-ttm
plan: 01
subsystem: ui
tags: [focus, ios, date-input, tasting]
requirements: [bug-ipad-empty-date-field-shows-today]
key-files:
  modified:
    - app/src/ui/BatchRow.jsx
    - app/src/ui/useBatchRecording.js
    - app/src/ui/BatchRow.dates.test.jsx
    - app/src/ui/RecipePage.recordTasting.test.jsx
decisions:
  - "Mark, 2026-11-29: Record tasting (band and Home) and the pen's Add tasting land focus on the first focusable control of the first tasting scale, never on the Tasted date."
status: complete
actuals:
  tasks: 2
  commits: 1
plan_head_before: 56e735229f316856ae07565f7589d30a6b6e67c9
plan_head_after: e84e29ef632a60fa45589182e0025128d7c21bff
---

# Phase quick-261129-ttm Plan 01: Record tasting lands focus on the first scale Summary

Record tasting (the band's and Home's) and the pen's Add tasting now focus Hardness's first stop instead of the empty Tasted date, so iOS no longer fills today's date into it.

The iPad behaviour is **device-unverified** until Mark checks it on the device. Chromium and WebKit probes and jsdom tests pass; none of that is the iPad.

## Code commit

`e84e29ef` Record tasting lands focus on the first tasting scale, not the Tasted date (exactly the four files below; not pushed).

## What changed

- `BatchRow.jsx`: new `tastingSectionRef` on `section[aria-label="Tasting"]`. The `addTastingAttempt` effect now focuses the first `button, input` inside the first `.axis-mark` of that section. `tastedDateRef` stays (stripDateValueAttributes and the Tasted input use it). The Churned date's `autoFocus={addTastingAttempt == null}` is unchanged. Comments above the effect and above the Churned date rewritten.
- `useBatchRecording.js`: comments only, on handleStartAmending and handleAddTasting.
- `BatchRow.dates.test.jsx`: F1 and F3 rewritten (no date focus, first scale's first stop, Tasted empty); `firstScaleControl` helper; header and describe title updated. F2 and F4 untouched and green.
- `RecipePage.recordTasting.test.jsx`: helpers `firstScaleControl` and `expectLandedOnFirstScale`; T1, T6, W3, W4 and the From freezer test moved to it; new T7 (pen's Add tasting); T4 asserts `saved.tasting.tastedDate` is null.

## Verification

- RED seen first: 8 of 46 tests failed on the two target files against the old code (F1, F3, T1, T6, T7, W3, W4, From freezer).
- Target files after the change: `Test Files 2 passed (2)`, `Tests 46 passed (46)`.
- Full suite: `Test Files 138 passed (138)`, `Tests 4721 passed (4721)` (tabindex-scan included).
- Build: `npm --prefix app run build` succeeded (`built in 110ms`; the usual chunk-size warning only). app/dist is gitignored.

## Probe (plain node:http static server on 127.0.0.1:59914, app/dist, taps, fresh context per run)

Playwright 1.63.0 from the npx cache; WebKit (webkit-2359) and installed Google Chrome (channel chrome). Every run passed every assertion (exit 0). `expected` found and `active === expected` in all six; `active` is a radio; date-focus array empty; Tasted value ''; active is not the Tasted date; state unchanged after a further 500 ms.

| Engine | Run | Viewport | active.name / value | Tasted value | Date focuses | :focus-visible | Rect (top, left, bottom, right) | Inside viewport |
|---|---|---|---|---|---|---|---|---|
| webkit | R1 band Record tasting | 393x852 | axis-hardness / 1 | '' | [] | false | 405.36, 21, 447.36, 63 | yes |
| webkit | R2 Home Record tasting | 1366x1024 | axis-hardness / 1 | '' | [] | false | 519.13, 985, 561.13, 1027 | yes |
| webkit | R3 pen Add tasting | 1366x1024 | axis-hardness / 1 | '' | [] | false | 518.81, 985, 560.81, 1027 | yes |
| chrome | R1 band Record tasting | 393x852 | axis-hardness / 1 | '' | [] | false | 405.38, 21, 447.38, 63 | yes |
| chrome | R2 Home Record tasting | 1366x1024 | axis-hardness / 1 | '' | [] | false | 519.80, 985, 561.80, 1027 | yes |
| chrome | R3 pen Add tasting | 1366x1024 | axis-hardness / 1 | '' | [] | false | 519.48, 985, 561.48, 1027 | yes |

R2 href (both engines): `/notebook/mexican-chocolate/mexican-chocolate-v3/batch/mexican-chocolate-v3-batch-01`. R3's array was emptied after Correct's own Churned focus, as the plan said.

`:focus-visible` reads false on the landed radio in every run (tap-initiated focus). No focus-ring class was added, per the ruling. Whether a keyboard user sees a ring on the landed control was not probed.

The probe files live in the session scratchpad and are not in the repo. The static server was killed by its own pid; Mark's vite preview (pid 47996) was still listening on 4173 before and after, never touched. No Vite process was started.

## Deviations from Plan

- Acceptance grep `grep -c 'axis-hardness' RecipePage.recordTasting.test.jsx >= 6` reads 1, not 6 or more. The five assertions go through one shared helper, `expectLandedOnFirstScale`, which holds the `axis-hardness` check, instead of repeating it five times. The behaviour is asserted in every listed test and T7. Everything else in the acceptance greps came out as expected (the five grep counts I re-ran: tastedDateRef.current?.focus outside comments 0, tastingSectionRef 3, autoFocus guard 1, `toEqual(['Tasted'])` 0, `tastedDate).toBeNull()` 1).
- The pre-commit guard would flag `main` as protected. The orchestrator's sequential-execution ruling covers this run, and the commit went onto main as instructed.
- No other deviation. No probe failure; no fix commit.

## Observation (unverified, no change made)

Correct on a batch saved with no churn date (Coconut v2) still mounts the empty Churned date with `autoFocus`. By the same WebKit mechanism that may fill today's date into the Churned field on the iPad. Mark said to keep that rule. Not tested on a device.

## Records that now disagree with Mark's 2026-11-29 decision (not edited)

- `.planning/sketches/007-full-battery/README.md` line 131 (names the Tasted date as the Add tasting focus landing).
- `.impeccable/surfaces/route-recipe-batch.md` line 64 (same; Impeccable's to revise).

## Notes for the orchestrator

- app/dist was rebuilt from the committed code. Mark's preview on 4173 serves it after a reload. This dist changes no stored shape and adds no Save path, so it is safe for Mark to deploy.
- The executor wrote no Mark's List rows (no ArtifactData). The orchestrator owns the bug row and the iPad check.
- STATE.md's Quick Tasks table and the final docs commit are left to the orchestrator. This SUMMARY is not committed.
- Left untouched and unstaged: `.impeccable/config.json`, `.planning/state.json`, the five `.review-diagnostics` folders.

## Self-Check: PASSED

Commit e84e29ef is on main; the four files are in it; six probe runs passed; pid 47996 still listening.
