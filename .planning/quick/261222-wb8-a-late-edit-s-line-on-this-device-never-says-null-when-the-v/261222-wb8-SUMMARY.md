---
phase: quick-261222-wb8
plan: 01
quick_id: 261222-wb8
subsystem: sync
tags: [this-device, late-edit, wording]
status: complete
requirements-completed: [bug-sync-late-edit-line-says-null]
key-files:
  created: []
  modified:
    - app/src/domain/syncState.js
    - app/src/domain/syncState.test.js
key-decisions:
  - "A late edit of a version with no number and no label (null or empty) reads This version (Mark's answer fix on bug-sync-late-edit-line-says-null, 2026-12-22)."
commits: 2
plan_head_before: f43f309ba54bf680afa27ed41044ec3e7437f2c4
plan_head_after: d3782a2d6c94defc01e4b9187a9be63d5be412e8
actuals:
  tokens: 720
  tasks: 1
  commits: 2
duration: about 1 min
completed: 2026-12-22
---

# Quick 261222-wb8: A late edit's line never says null

A late edit's line on This device now says "This version" where the version has no number and no label, for both locks.

## Task Commits

| Task | Step | Commit | Files |
|------|------|--------|-------|
| 1 | Failing test | `b1a5ab95` | app/src/domain/syncState.test.js |
| 1 | Fix and doc comment | `d3782a2d` | app/src/domain/syncState.js |

## What changed

- `entryWords`: the version's name in the line is `Version N`, else the label, else `This version`. `||` covers null and the empty string. The label is not trimmed.
- Its doc comment states the rule and cites the bug.
- One new test covers both locks with a null and an empty label.

## Verification

- Red run before the fix: 1 failed, 105 passed, and the failure was the new test (received "Edit arrived late. null has a batch, ...").
- `syncState.test.js` after the fix: 106 passed.
- Full suite: 216 files passed, 7300 tests passed, none failed.
- Build: exit 0, to `$TMPDIR/sprinkles-wb8/dist`. The files in `app/dist` have the same checksums before and after.
- The plan's build guard mutation (an unclosed quote) was not run.

## Deviations from Plan

None in the code. Two differences in how it was run:

- Run on the primary checkout on main, not in a worktree, so the install step for `node_modules` was skipped.
- The commit messages end `Co-Authored-By: Claude Sonnet 5.6`, the model that did the work and the line the session's attribution rule gives. The brief asked for `Claude Opus 5.6`.

## For Mark

The two sentences:

- "Edit arrived late. This version has a batch, so it stays as it was. The edit is saved as a copy."
- "Edit arrived late. This version has a next version, so it stays as it was. The edit is saved as a copy."

For the same entry the first line, the name, is still empty, because this device knows neither the recipe nor the version. It never shows the word null. Giving it a name would need words from you. Not changed here.

Not device-verified and not looked at in a browser. Only the iPad can show how the entry, with its empty first line, looks on This device.

## Known Stubs

None.

## Self-Check: PASSED

- `app/src/domain/syncState.js` and `app/src/domain/syncState.test.js`: found.
- Commits `b1a5ab95` and `d3782a2d`: both ancestors of HEAD.
