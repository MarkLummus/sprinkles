---
phase: quick-261226-tis
plan: 01
quick_id: 261226-tis
subsystem: ui
tags: [this-device, focus, sync, css]
requires: []
provides:
  - one focus rule over the drafts, To look at and Not shown yet on This device
  - a kept copy whose record is not on this device is named from its own body
  - a long word breaks inside its Entry row
affects: [ThisDevicePage, EntryRow, lookAtEntries, recordName, release-check 261225-041]
key-files:
  created: []
  modified:
    - app/src/ui/ThisDevicePage.jsx
    - app/src/ui/ThisDevicePage.test.jsx
    - app/src/store/repository.js
    - app/src/store/repository.test.js
    - app/src/domain/syncState.js
    - app/src/domain/syncState.test.js
    - app/src/ui/library/EntryRow.css
    - .planning/quick/261225-041-import-only-adds-what-is-missing-and-thi/261225-041-probe.mjs
    - app/scripts/release-checks.mjs
    - .planning/state-machines/INVENTORY.md
key-decisions:
  - "The row that holds the focus is read from the document during each render, not remembered from focusin"
  - "A version with neither a recipe name nor a label is named This version (as planned)"
requirements-completed: [bug-sync-cleared-row-drops-focus, bug-sync-set-aside-version-has-no-name, bug-long-word-widens-this-device-phone]
actuals:
  tokens: 6500
  tasks: 3
  commits: 7 # measured over plan_head_before..plan_head_after; 5 are this task's, 2 (d752f826, 5b35c9cb) are reply-hook commits made meanwhile
plan_head_before: 905e5f22b1d0142180df80712fbcb1d3695dbf76
plan_head_after: 68f1eb71ae0efe07a10ca191acfaeacc06fb0b65
duration: 7min
completed: 2026-12-26
status: complete
---

# Quick 261226-tis: This device rows keep focus, a name and their width

**A To look at row that leaves now passes its focus on, every set-aside or late version has a name, and a one-word name breaks inside its row.**

Nothing here is device-verified. Browser proof is Playwright WebKit and the installed Chrome on the Mac.

## The three rows and the check that closes each

| Row | Closed by |
|-----|-----------|
| `bug-sync-cleared-row-drops-focus` | Unit tests in `ThisDevicePage.test.jsx`, and two real windows in the 261225-041 probe: "a row cleared in another window hands the focus to the next row's Clear" and "the last row cleared in another window leaves the focus on the State block's heading", both engines |
| `bug-sync-set-aside-version-has-no-name` | Store tests in `repository.test.js` and the words test in `syncState.test.js`; no browser needed |
| `bug-long-word-widens-this-device-phone` | The probe's "393, 1024 and 1366: a 128 letter word stays inside its row, no sideways scroll", both engines |

## Commits

- `230dee38` test(261226-tis-01)
- `852cfe3b` fix(261226-tis-01)
- `34f26fdf` test(261226-tis-02)
- `1740c555` fix(261226-tis-02)
- `68f1eb71` test(261226-tis-03)

## Red runs

Task 1, before the change: `Tests 5 failed | 110 passed (115)`.

- "a row cleared elsewhere with the focus on its Clear hands it to the next row": `expected <body> to be <a>`
- the last row to the previous, the only row to the Lead, and a next row with no link: the same, focus on body
- "a row that had the focus once, leaving with nothing focused now, moves no focus" (drafts): `expected <h2 class="sc-h2"> to be <body>`

The other three To look at cases (another row, the title, nothing focused) passed before the change. They are guards.

Task 2, before the change: 4 failed of 301.

- `syncState.test.js`: `expected null to be 'This version'`
- `repository.test.js`: the late edit's name, and the label of a kept copy with an unknown recipe
- `ThisDevicePage.test.jsx`: `no rule for the text: expected undefined to be defined`

The third store case (the version is on this device) passed before the change. It is a guard.

Both red runs were accepted by `check tdd-red-evidence` (`RED_EVIDENCE_OK`) from a JUnit report. It refused the TAP report of the first run, because the DOM diffs in it span several lines.

## Proof on the committed code (68f1eb71)

- Both scratch builds ended without error.
- Probe: `PROBE PASS 112 checks`. Log: `/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tis/probe.log`
- Full suite: 231 files, 8440 tests passed (8428 before).
- `git diff 0a2dce5d` of `EntryRow.jsx` and `Body.css` is empty.

The six new probe checks were not run against a build without the fix.

## Deviations from Plan

None in what was built. In `ThisDevicePage.jsx` the trial diff's variable `heading` is named `target`, since it now holds a row's control too.

## Note

`recordName` also names the rows of Drafts in this browser and Not shown yet, so a version there with neither a recipe name nor a label now reads This version too.

## Known Stubs

None.

## Left open

Nothing for this task. STATE.md, ROADMAP.md and Mark's List were not touched; no push, no deploy, no release check.

## Self-Check: PASSED
