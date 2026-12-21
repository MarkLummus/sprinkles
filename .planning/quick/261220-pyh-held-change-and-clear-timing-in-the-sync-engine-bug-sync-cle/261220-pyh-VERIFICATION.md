---
phase: quick-261220-pyh
verified: 2026-12-20T19:50:00Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - ".planning/quick/261220-pyh-held-change-and-clear-timing-in-the-sync-engine-bug-sync-cle/261220-pyh-PLAN.md"
  - ".planning/quick/261220-pyh-held-change-and-clear-timing-in-the-sync-engine-bug-sync-cle/261220-pyh-SUMMARY.md"
  - "app/src/central/sync.js"
  - "app/src/central/sync.test.js"
  - "app/src/ui/DeviceState.jsx"
covered_digest: "v4:sha256:9b4ec766320f0d81f132f520b2adda81024a3875621c7d1ae28ac6be8afda07d"
behavior_unverified: 0
human_verification:
  - test: "On This device with two things to look at, press Clear on the first, and about a second later, while that sync is sending, press Clear on the second."
    expected: "About a second after the first sync ends a second one runs; both entries are gone on the other devices with no tab switch or Save."
    why_human: "Real iPad/iPhone timing; engine logic itself is covered by unit tests (deferred to Mark's List by the orchestrator)"
  - test: "With a pen open on a version that holds another device's change, press Cancel and save another record in the same moment."
    expected: "The bar reads Up to date, not '1 change not shown'."
    why_human: "Window of a few milliseconds; device-only (deferred to Mark's List)"
---

# Quick 261220-pyh Verification Report

**Goal:** Fix two sync-engine timing bugs: bug-sync-clear-during-sync-waits (a Clear made while a run's POST is out is sent by the follow-up run) and bug-sync-held-line-stale-after-save-during-read (the held list reads under its own sequence).
**Status:** passed (device-only checks are deferred to Mark's List and do not change the status)

## Must-haves

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A Clear made while the run's POST is out makes the run end `newWork: true`; the next run sends it; other device reads nothing to look at | VERIFIED | `sync.js` execute adds each kept id from its one `pendingClears()` read to `sentClears`; `settle`'s newWork also true on a pending clear not in `sentClears`. Test at sync.test.js (describe 'newWork') asserts `{end:'ok', newWork:true}`, `pendingClears() == [second.key]`, b lookAt 1, then follow-up run, b lookAt 0. Provider path: `DeviceState.jsx:102 if (result.newWork) schedule();` unchanged. |
| 2 | A Clear or change the run sent itself asks for no further run; no chain | VERIFIED | `sentClears` is filled from every clear the run read, and the send loop sends all of them (`pendingClears.splice` loop until empty), so a clear the store left pending after the run sent it is in `sentClears` and not counted. Follow-up run in the test resolves `newWork:false`, `pendingClears() == []`. `tooOld` and `busy` settle calls pass `sentClears: new Set()`. |
| 3 | A held read that is out while this tab writes still lands its list (applyHeld, run's end, reread) | VERIFIED | `heldSeq` added; `readCounts` and `reread` keep held under `heldSeq`. it.each of three cases fails at 247fb150 (3 failed, `held` kept `versions:standard-base-v2`) and passes at aaceb329. |
| 4 | Counts and held are each dropped only when a later read of the same part began; counts end as the later counts-only read found them | VERIFIED | `readCounts` answers waiting/lookAt only if `mine === readSeq`, held only if `mineHeld === heldSeq`, else null; reread patch likewise. Test asserts `waiting` stays 1 and `held` is []. |
| 5 | Named tests exist, failed red on base, pass after; full suite passes | VERIFIED | Re-run in a scratch worktree: at db920b12 the Clear test fails on `newWork` (expected true, received false), at af143b75 it passes; at 247fb150 the 3 held cases fail, at aaceb329 pass. Engine's six suites at aaceb329: 6 files, 251 tests passed. Full `npm --prefix app test` at aaceb329: 7253 tests passed. |
| 6 | Under app/, only sync.js, sync.test.js and one DeviceState.jsx comment sentence differ from base | VERIFIED | `git diff --name-only 53156cb5 -- app` lists exactly those three files; DeviceState.jsx diff is one comment line (`a change or a Clear it had not sent ... a Save or a Clear made during a run`). Existing tests not edited (test diff is additions only). |

## Artifacts and key links

| Artifact / link | Status | Details |
|-----------------|--------|---------|
| `app/src/central/sync.js` contains `heldSeq`, `sentClears` | VERIFIED | Substantive and wired (settle spreads readCounts partial; applyHeld/recountOnChange callers unchanged and test-covered) |
| `sync.test.js` contains both bug ids | VERIFIED | One test plus it.each of three |
| `DeviceState.jsx` contains "a Clear" | VERIFIED | Comment only |
| run() newWork -> makeRunner schedule() | WIRED | DeviceState.jsx:102 |

## Anti-patterns

None found in the diff: no TBD/FIXME/XXX, no stubs. Scratch worktree removed; `git worktree list` shows only main. The vite preview on 4173 was not touched.

## Notes

- Interpretation of "next one started at once" (debounced follow-up run, one second after the first ends) is recorded in the SUMMARY and matches the plan.
- Out of scope and left as it is: WR-02 (C2), the narrow settle window (C6 Save path), sibling rows.
- Pre-existing dirty `.planning/quick-batches/261220-pye/BATCH.json` predates this item and is untouched.
- Per project rule, the two device checks above are deferred to Mark's List by the orchestrator; every automated must-have passes, so status is `passed`.
