---
phase: quick-261227-fag
plan: 01
quick_id: 261227-fag
subsystem: testing
tags: [comments, ratchet, vitest]
requires:
  - phase: quick-261227-faf
    provides: "ESLint, which tokens.mjs parses with"
provides:
  - "app/tests/comment-scan.test.js: no source file gains a line number or an id in its comments"
  - "npm --prefix app run comment-counts: lowers the stored counts, never raises one"
affects: [every edit of a source comment]
actuals:
  tokens: 13776
  tasks: 2
  commits: 4
plan_head_before: 7c888b2a6570784bf07b42068649f23c13d9b815
plan_head_after: d393e256d7e4a51a07e3d0f27ac8a13e22cd08fa
commits: 4
tech-stack:
  added: []
  patterns: ["a comment says why; the suite refuses line numbers and plan, quick, bug and decision ids in it"]
key-files:
  created: [app/scripts/comment-counts.mjs, app/tests/comment-scan.test.js, app/tests/comment-counts.json]
  modified: [app/package.json, "24 source and style files, comments only"]
key-decisions:
  - "CLAUDE.md is not edited; the orchestrator puts its line to Mark"
requirements-completed: [step-7-comments]
completed: 2026-12-27
status: complete
---

# Quick 261227-fag: Wrong comments corrected, and a check that stops new citations Summary

**The listed comments now say what the code does, no built byte moved, and the suite fails when a source file gains a citation in its comments.**

About 7 minutes, 2 tasks, 29 files under `app/`.

## Commits

| Task | Commit | What |
|---|---|---|
| 1 | 0efb4a37 | the comment corrections |
| 2 (red) | 6875b394 | the tests |
| 2 (green) | d393e256 | the counting, the stored counts, the script |

The measured `commits: 4` includes d6322436 (`.impeccable/config.json`), made by someone else while this ran. It is not part of this task.

## Proof

| Check | Result |
|---|---|
| Build with the central switch on, after task 1 and on d393e256 | byte for byte the build of 7c888b2a |
| `tokens.mjs` against 7c888b2a, after task 1 | 18 files, 0 with a change outside comments |
| Worker files changed | none |
| Task 1 targeted tests | 14 files, 618 tests passed |
| On d393e256, lint | exit 0 |
| On d393e256, full suite | 232 files, 8623 tests passed (8595 and 28 new) |
| `comment-counts` run again | no change to the JSON |
| The counting against the planner's tried expression | 229 files, 0 differ |

Outputs: `/private/tmp/claude-501/s/472054619142/scratchpad/step7/fag/proof-lint.txt`, `proof-test.txt`, `proof-build.txt`.

**Stored total: 2201 citations in 201 files** (2,210 at 03aaf995).

### The ratchet, on the real tree

`// see decision 33` added to `src/ui/Method.jsx`, then taken out again (list cut here):

```
AssertionError: src/ui/Method.jsx: 46 citations in comments, 45 stored: 03-10, D-23, D-25, ..., 03-09, decision 33
A comment says why. Take out the line number or the plan, quick, bug or decision id; the commit and .planning hold the history. For a renamed file, rename its key in app/tests/comment-counts.json. After taking some out: npm --prefix app run comment-counts.
      Tests  1 failed | 27 passed (28)
citations stored before: 2201, after: 2201 in 201 files
```

The last line is the command run while the file was over: it raised nothing.

## The entries

Every entry of task 1 was corrected. Where part of a claim was true, that part stayed:

| Entry | What stayed or differs, and why |
|---|---|
| tokens.css, stop height "below 724px" | still true through the width-only block, so it stays; "under any coarse pointer and in the log from 1366" is added |
| tokens.css, "the other four ... read by no component yet" | true, left (`--app-radius-box` is read by a test only) |
| notebook.css, "the 759.98px rung gives the band its own inline padding" | the block at 723.98 does give it, so the claim stays and now says "the phone block" |
| sync.js, head | the one timer also serves the wait after a click or a touch, so that is named too |
| DeviceState.jsx, both places | "a second later if none is out": a change that lands during a run starts no debounce |
| app.css, `.recipe-band` | the whole comment was stale, not only the pointer: the band holds the headnote alone, not two rows |

## TDD

- RED (6875b394): against a stub that returned nothing, 17 of 28 failed. The classifier could not parse the whole-file report (multi-line values), so one target ("broken over two lines of a block comment") was run alone with `-t`: `RED_EVIDENCE_OK`, failing on `expected [] to have a length of 1`. The stub was not committed.
- GREEN (d393e256): 28 passed.
- No refactor commit.

## Deviations from Plan

**1. CLAUDE.md is unchanged,** as instructed. The line for Mark, for "Working", after the bullet on changing only what the request needs:

> - A comment says why, in three lines at most, and counts nothing that the code can change. The suite refuses line numbers and plan ids in it.

The check works without it.

**2. Two commits for task 2,** `test` then `feat`, not one `test` commit, so the red run is in the history.

**3. [Rule 1] The `.recipe-band` comment** was rewritten whole (see the table).

## Noted, not changed

- The head of `shell.css` still speaks of "the one html rule"; there are two. It was not on the list.
- The CSS is better, not certified: measurements, sketches and intended effects were not checked (as the plan says).

No push, deploy, release check, browser run, or change to STATE.md, ROADMAP.md or Mark's List.

## Known Stubs

None.

## Self-Check: PASSED

- The three commits are on HEAD; the three new files and the three proof files exist.
