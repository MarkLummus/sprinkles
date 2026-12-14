---
phase: quick-261214-dy6
plan: 01
quick_id: 261214-dy6
status: complete
subsystem: ui/library
tags: [focus, bar-list, tools, bug]
key-files:
  modified:
    - app/src/ui/library/BarList.jsx
    - app/src/ui/library/BarList.test.jsx
    - app/src/ui/Shell.tools.test.jsx
  created:
    - .planning/quick/261214-dy6-bug-tools-list-drops-focus-from-724-to-1099-wide-closing-the/261214-dy6-tools-focus.mjs
decisions:
  - "The outside-press restore runs at the press's mouseup, not at pointerup: on touch pointerup comes before the browser's focus step."
  - "A current link row puts focus on Tools when chosen; a non-current one leaves the next page's own arrival focus."
metrics:
  tasks: 2
  commits: 5
plan_head_before: 56638dc124fbd2538d10ec39ac5ebc99815714a1
plan_head_after: 0cb19ad10bde4d577b825f4ba0a695647f8e0a5d
actuals:
  tasks: 2
  commits: 5
---

# Quick 261214-dy6: Tools list no longer drops focus

Two ways of closing the Tools list from 724 to 1099 wide left focus on the body: a press on a blank part of the page, and choosing Search while on /search. Both now leave focus on Tools (sketch 018 decision 45; 16-UI-REVIEW finding 3; audit probe 37). Only `BarList.jsx` changed in `app/src`; its props and `Shell.jsx` are unchanged.

## Cause, as measured

Playwright WebKit and Chrome (installed Google Chrome), 1024 by 768, on a scratch build of the unchanged code. The browser's own focus step for a press comes at its mousedown. When the press lands on nothing focusable, that step moves focus to the body. `BarList` put focus on Tools at pointerdown, before that step, so its work was undone. On touch the mousedown comes after pointerup. For Search on /search, the row had focus, was removed from the markup when the list closed, and focus fell to the body.

ORDER lines from `probe-before.txt`, one outside blank case per engine and input (`outside blank /search`):

```
webkit/mouse  pointerdown@MAIN.shell__main(active=Tools) | mousedown@MAIN.shell__main(active=Tools) | focusout@Tools->null(active=BODY) | pointerup@MAIN.shell__main(active=BODY) | mouseup@MAIN.shell__main(active=BODY) | click@MAIN.shell__main(active=BODY)
webkit/touch  pointerdown@MAIN.shell__main(active=Tools) | touchstart@MAIN.shell__main(active=Tools) | pointerup@MAIN.shell__main(active=Tools) | touchend@MAIN.shell__main(active=Tools) | mousedown@MAIN.shell__main(active=Tools) | focusout@Tools->null(active=BODY) | mouseup@MAIN.shell__main(active=BODY) | click@MAIN.shell__main(active=BODY)
chrome/mouse  pointerdown@MAIN.shell__main(active=Tools) | mousedown@MAIN.shell__main(active=Tools) | focusout@Tools->null(active=BODY) | pointerup@MAIN.shell__main(active=BODY) | mouseup@MAIN.shell__main(active=BODY) | click@MAIN.shell__main(active=BODY)
chrome/touch  pointerdown@MAIN.shell__main(active=Tools) | touchstart@MAIN.shell__main(active=Tools) | pointerup@MAIN.shell__main(active=Tools) | touchend@MAIN.shell__main(active=Tools) | mousedown@MAIN.shell__main(active=Tools) | focusout@Tools->null(active=BODY) | mouseup@MAIN.shell__main(active=BODY) | click@MAIN.shell__main(active=BODY)
```

These match the planning readings in both engines and both inputs, so the work went ahead.

## The change

- Outside press (`BarList.jsx`): in the branch where focus was inside the piece and the press lands on nothing focusable, the existing `focusTools()` stays (it covers a press that ends as a scroll and takes focus off a row before the list leaves the markup), and a one-shot restore is armed. At the press's mouseup it focuses Tools only if focus is then on nothing. pointercancel, the next pointerdown and unmount drop it. No `preventDefault`.
- Search (`BarList.jsx`): the link row's click calls `focusTools()` when `row.current` is set. A row that is not current leaves the next page's own arrival focus, as before.
- Header comment rewritten for both rules.

## Before and after focus, every probe case

From the READ lines of `probe-before.txt` (unchanged build) and `probe-after.txt` (changed build). Focus is `document.activeElement`.

| Case (engine/input) | Path | Before | After |
|---|---|---|---|
| outside blank /search (webkit/mouse) | /search | BODY | Tools |
| outside blank / (webkit/mouse) | / | BODY | Tools |
| search here (webkit/mouse) | /search | BODY | Tools |
| search elsewhere (webkit/mouse) | /search | BODY | BODY |
| other control (webkit/mouse) | /search | TEXTAREA | TEXTAREA |
| route link (webkit/mouse) | /notebook/mexican-chocolate/... | BODY | BODY |
| search here keys (webkit/keys) | /search | BODY | Tools |
| escape (webkit/keys) | / | Tools | Tools |
| outside blank /search (webkit/touch) | /search | BODY | Tools |
| outside blank / (webkit/touch) | / | BODY | Tools |
| search here (webkit/touch) | /search | BODY | Tools |
| search elsewhere (webkit/touch) | /search | BODY | BODY |
| other control (webkit/touch) | /search | TEXTAREA | TEXTAREA |
| route link (webkit/touch) | /notebook/mexican-chocolate/... | BODY | BODY |
| outside blank /search (chrome/mouse) | /search | BODY | Tools |
| outside blank / (chrome/mouse) | / | BODY | Tools |
| search here (chrome/mouse) | /search | BODY | Tools |
| search elsewhere (chrome/mouse) | /search | BODY | BODY |
| other control (chrome/mouse) | /search | TEXTAREA | TEXTAREA |
| route link (chrome/mouse) | /notebook/mexican-chocolate/... | BODY | BODY |
| search here keys (chrome/keys) | /search | BODY | Tools |
| escape (chrome/keys) | / | Tools | Tools |
| outside blank /search (chrome/touch) | /search | BODY | Tools |
| outside blank / (chrome/touch) | / | BODY | Tools |
| search here (chrome/touch) | /search | BODY | Tools |
| search elsewhere (chrome/touch) | /search | BODY | BODY |
| other control (chrome/touch) | /search | TEXTAREA | TEXTAREA |
| route link (chrome/touch) | /notebook/mexican-chocolate/... | BODY | BODY |

Search elsewhere lands on /search and route link lands on /notebook/...; both read the same before and after (no focus stolen). `probe-before.txt` ended `PROBE FAIL 14 lines` (8 outside blank, 4 search here, 2 search here keys; 14 controls pass). `probe-task1.txt` ended `PROBE FAIL 6 lines` (only search here and search here keys; all 8 outside blank pass). `probe-after.txt` ended `PROBE PASS 28 checks`. The readings are in the scratch folder `${TMPDIR}/sprinkles-dy6/`, not in the repo.

## Verification

- `npm --prefix app test`: 192 files, 6392 tests passed (includes `tabindex-scan.test.js`, `pieces.test.jsx`).
- Probe against the changed build: `PROBE PASS 28 checks`, WebKit then Chrome, mouse, touch and keys.
- Mutation checks on the new tests: removing the unmount cleanup, and removing the next-pointerdown drop, each fails the matching test.
- Mark's preview (PID 14958) was not signalled and still runs. Every build went to a scratch `--outDir`. `app/dist` is untouched. No dev server was started, nothing deployed or pushed. The probe's own preview ran on a free 127.0.0.1 port and was stopped by its own handle.

## Commits

| Hash | Message |
|---|---|
| 26ee7d99 | test(quick-261214-dy6): browser probe for the Tools list closes, red on the unchanged build |
| e3e64052 | test(quick-261214-dy6): a whole press outside leaves focus on nothing (RED) |
| 15c56dd2 | fix(quick-261214-dy6): an outside press on nothing focusable returns focus to Tools after the browser's own focus step |
| a7ac0feb | test(quick-261214-dy6): choosing Search on the Search page leaves focus on nothing (RED) |
| 0cb19ad1 | fix(quick-261214-dy6): choosing Search where you are returns focus to Tools |

## Deviations from Plan

**1. [Probe] Blank-point selection hardened.** Found during the first red run: in Chrome touch on `/`, the tap landed on a Home action link because the page was still filling in and Chrome's touch adjustment snaps a tap to a nearby link. The probe now waits 600 ms after load and picks a blank point at least 28 px clear of any focusable element. This changed the probe only, before its first commit.

**2. [Count] Five RED tests at HEAD, not four.** The plan's whole-press behaviours are written once per input (mouse and touch), which gives two tests for focus on Tools and two for focus on the Export row, plus the Shell test. The unmount test's "listeners were added" assertion was dropped so it passes at HEAD as a guard; its removal check is meaningful after the change (mutation checked).

**3. [Location] SUMMARY written in the worktree.** The Write tool refused the main checkout path from inside the worktree, so this file sits at the same relative path in the worktree, uncommitted, for the orchestrator to copy and commit.

## Not checked on a device

Nothing was checked on the iPad, the iPhone or the Mac's Safari. Neither engine is the iPad's Safari, so on the iPad the fix is device-unverified.

On record: on /components, the live Bar list specimen's Search row leads to /components without `current`, so choosing it there leaves focus as before. That is not a maker path and is unchanged by this item.

No Mark's List row was written: the executor has no ArtifactData tool, so the orchestrator files any check.

## Self-Check: PASSED

- Probe, BarList.jsx and both test files exist in the worktree; all five commits are ancestors of HEAD.
