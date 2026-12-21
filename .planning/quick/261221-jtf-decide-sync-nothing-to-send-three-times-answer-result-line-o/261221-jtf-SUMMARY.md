---
phase: quick-261221-jtf
plan: 01
quick_id: 261221-jtf
subsystem: ui
tags: [sync, this-device, page-notice, a11y]
status: complete
commits: 2
plan_head_before: a1b5464c
plan_head_after: b1c5fae3
key-files:
  modified:
    - app/src/ui/PageNotice.jsx
    - app/src/ui/PageNotice.test.jsx
    - app/src/ui/ThisDevicePage.jsx
    - app/src/ui/ThisDevicePage.test.jsx
---

# Quick 261221-jtf: Nothing to send, said once on a never-sent device

On a device that has never sent, Send now (or Check now) with nothing waiting now shows "Nothing to send. Checked HH:MM." once, in the Result line, with no line under "Up to date" and no card at the page foot. A screen reader hears it once, through the page notice's polite region, which stays mounted and is drawn visually hidden.

## Commits

- 54e96ab2 test(261221-jtf): red tests (4 failed, 1 passed before the fix: A1, A2, A4, P1 failed; A3 guard passed)
- b1c5fae3 fix(261221-jtf): PageNotice `unseen` prop; ThisDevicePage `unseenLine` state and the said-once rule

## Verification

- Two files: 72 passed (69 before).
- `npm --prefix app test`: 216 files, 7296 tests, none failed (7293 before).
- `npm --prefix app run build` and the `SPRINKLES_CENTRAL=on` build both pass.
- The 17 walk, default mode, WebKit: WALK PASS 15 checks.
- No change to syncState.js, StateBlock.jsx, StateBlock.css; no new words.

## Deviations from Plan

None - plan executed as written.

## For Mark

1. Check now on a never-sent device whose run goes through follows the same rule, because it is the same press.
2. Before a press, and once the Result line has gone, the line still reads "Nothing to send.".
3. For the notice's five seconds, a VoiceOver user who swipes through the page meets the words twice, once in the Result line and once in the unseen region. That is the same as with the card today, and it is not a second announcement.
4. Nothing was drawn by Sid, as Mark chose.

## Deferred Human Verification

Device check, needs a device that has never sent (a fresh copy). On the iPad: press Send now on This device and expect the Result line once, no line under Up to date and no card at the foot; with VoiceOver on, expect the answer to be heard once.

The executor wrote no Mark's List row and did not close decide-sync-nothing-to-send-three-times; the orchestrator does that.

## Self-Check: PASSED

Both commits are on branch worktree-agent-a872e19c39b65ed96; all four files modified.
