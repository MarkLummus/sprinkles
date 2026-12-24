---
phase: quick-261224-ov8
plan: 01
quick_id: 261224-ov8
status: complete
subsystem: kept drafts
tags: [drafts, discard, notices]
requirements-completed: [261224-gjd-finding-4, 261224-gjd-finding-5]
key-files:
  created: []
  modified:
    - app/src/ui/draftNotice.js
    - app/src/ui/useKeptDraft.js
    - app/src/ui/draftNotice.test.js
    - app/src/ui/RecipePage.misfit.test.jsx
    - app/src/ui/RecipePage.drafts.test.jsx
    - app/src/ui/RecipePage.shell.test.js
    - app/scripts/release-checks.mjs
    - .planning/quick/261224-gjd-a-kept-draft-is-never-deleted-by-the-app/261224-gjd-probe.mjs
    - .planning/state-machines/INVENTORY.md
key-decisions:
  - "A Discard that deleted nothing reads the draft again under the version's claim: none found says it is gone, a record found is never deleted."
duration: 9min
completed: 2026-12-24
actuals:
  tokens: 10200
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 34e15064fcde626ce6250e270b6df93231c579db
plan_head_after: 1e40069071d1141d6e083aa3bcdb542b83f24da5
---

# Quick 261224-ov8: Discard on a kept draft says what happened

Discard now has its own words when the delete fails, when another window holds the version, and when the draft is already gone. Openings keep their words.

## Commits

- `71f88f2b` test(261224-ov8-01): the failing tests
- `f48e131e` fix(261224-ov8-01): `draftNotice.js` and `discardMisfit` in `useKeptDraft.js`
- `1e400690` test(261224-ov8-02): the browser scene, the release-list count (56 to 58) and the inventory note

The measured count is 4 because `19fe7c4c` ("docs: shorter replies, in the Sarge output style") landed on main during the run. It is not part of this task. It changes `.claude/output-styles/sarge.md` and the architecture-review `PLAN.md` only.

## Results

- Red run, six targeted files: 10 failed, 402 passed. The failures were the old or missing words, and the `getDraft` pin in the shell test.
- Green run, same files: 412 passed.
- Full suite: 221 files, 7849 tests passed.
- Build to the scratch folder: no error.
- Probe on that build: `PROBE PASS 58 checks`.
- Probe on the earlier scratch build (`dist-head`, without this change): `PROBE FAIL 2 lines, 56 passed`. The two are the new check, in WebKit and Chrome, so it does catch the fault.

## Deviations from Plan

- One word in the comment above `discardMisfit`: "it acts only while its own block still stands" is now "it deletes only", because a press whose block has gone now gets an answer.
- One probe run more than the plan asked, on the earlier build (above).
- `STATE.md` and `ROADMAP.md` not updated, as instructed.

## Left alone

- A draft replaced by a kept Edit still ends the block with no notice.
- Findings 1, 2, 3 and 6 of 261224-gjd's verification.
- A block that a re-read removes with nobody pressing.

## Not verified

- Nothing is device-verified.
- In a real browser only the "already gone" case was run for the new words. The failed delete and the refusal are proved in Vitest.
- The release check was not run. No push or deploy.

## Self-Check: PASSED

The three commits are ancestors of HEAD, and the nine files listed are in them.
