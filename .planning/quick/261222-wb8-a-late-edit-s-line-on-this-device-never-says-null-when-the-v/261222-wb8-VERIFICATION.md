---
phase: quick-261222-wb8
verified: 2026-12-23T04:28:31Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - ".planning/quick/261222-wb8-a-late-edit-s-line-on-this-device-never-says-null-when-the-v/261222-wb8-PLAN.md"
  - ".planning/quick/261222-wb8-a-late-edit-s-line-on-this-device-never-says-null-when-the-v/261222-wb8-SUMMARY.md"
  - "app/src/domain/syncState.js"
  - "app/src/domain/syncState.test.js"
covered_digest: "v4:sha256:e32af75f13cfab69ed888e05a7603776e1c40a315393e2c948bf3929b511ecb2"
behavior_unverified: 0
overrides_applied: 0
---

# Quick 261222-wb8 Verification Report

**Goal:** A late edit's line on This device never says null. With no number and no label it says "This version has a batch" or "This version has a next version". Versions with a number or a label keep their words.
**Status:** passed
**Re-verification:** No, initial verification
**Checked at:** d3782a2d (git archive and a scratch clone, not the working tree)

## Observable truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Null or empty label and no number, lock batch: "Edit arrived late. This version has a batch, so it stays as it was. The edit is saved as a copy." | VERIFIED | `versionLabel \|\| 'This version'` in `entryWords`. The new test passes for both null and '' with the exact sentence. |
| 2 | The same with lock child: "... This version has a next version ..." | VERIFIED | Same test, child assertions. |
| 3 | A numbered version says "Version N"; a label-only version says its label | VERIFIED | The `ordinal ?` branch is unchanged and a non-empty label wins over the fallback. Existing late tests pass in `syncState.test.js` (106 passed). |
| 4 | The first line does not change; `recordName` is not edited | VERIFIED | The diff of d3782a2d touches only the `versionName` line and the doc comment. |
| 5 | Full suite passes with 7300 or more tests; build passes | VERIFIED | Scratch clone at d3782a2d: 216 files, 7300 tests, none failed. Build from the archive: exit 0, and the bundle holds the `This version` fallback. |

**Score:** 5/5 (0 present but behaviour-unverified)

## Artifacts and links

| Item | Status | Details |
|------|--------|---------|
| `app/src/domain/syncState.js` | VERIFIED | Holds `'This version'`; the doc comment states the rule and cites the bug. |
| `app/src/domain/syncState.test.js` | VERIFIED | One new test, cites `bug-sync-late-edit-line-says-null`. |
| `repository.lookAtEntries` to `entryWords` | WIRED | Run through the real repository over fake-indexeddb in a scratch copy: late-batch and late-child rows for versions not on the device gave facts `[null, null, null]` and both `This version` sentences. |
| `entryWords` to `ThisDevicePage.jsx` | WIRED | `words.happened` is passed to `EntryRow`, which renders it as text. `entryWords` is the only place in `app/src` that words a late edit's line (the other match is sample text in `ComponentsPieces.jsx`). |

## Behaviour checks

| Check | Result |
|-------|--------|
| `syncState.test.js` at b1a5ab95 (before the fix) | 1 failed, 105 passed; received "Edit arrived late. null has a batch, ..." |
| `syncState.test.js` at d3782a2d | 106 passed |
| Full suite, scratch clone at d3782a2d | 7300 passed, exit 0 |
| Build from a git archive of d3782a2d, scratch output folder | exit 0 |

A first full-suite run from the git archive had 4 failures in `scripts/deploy-bundle.test.mjs` and `worker/seed-source.test.js`. Each came from the archive having no git history ("not a git repository"). The clone run with history passed.

## Requirements and anti-patterns

- `bug-sync-late-edit-line-says-null`: satisfied.
- No TBD, FIXME, XXX, TODO or stub added by either commit. The two commits change only the two named files under `app/`.

## Notes (not gaps)

- For the same entry the first line is still empty, because `recordName` answers null and React draws nothing. It does not show the word null. The plan and SUMMARY keep this out of scope; a name for it would need Mark's words.
- Not device-verified and not looked at in a browser. A look on the iPad would only add confidence in how the row looks.

---

_Verifier: Claude (gsd-verifier)_
