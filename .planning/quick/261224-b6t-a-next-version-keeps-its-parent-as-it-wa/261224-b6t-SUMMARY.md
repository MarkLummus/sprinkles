---
phase: quick-261224-b6t
plan: 01
quick_id: 261224-b6t
subsystem: sync
tags: [sync, next-version, madeFrom, d1-worker, merge]
requires:
  - phase: 17
    provides: "decideNewBatch (D-11, D-17), madeFrom on a new batch, the commit-time guards, kept copies"
provides:
  - "A new version fixes the version it was made from, by the rule new batches have (decideNew)"
  - "madeFrom on every new version with a parent, and the device's hold on a pulled parent while that version waits"
  - "A new recipe over 50 changes or 256 KB is sent in pieces, the recipe with its first version"
affects: [sync, worker, release-run]
actuals:
  tokens: 29712
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 9193c98bc22325e9eaebd9cc9965293dd20828d4
plan_head_after: 5bbf83662123650264c81c5d4f4a2392faf026bd
tech-stack:
  added: []
  patterns:
    - "One D-11 and D-17 rule for every record made from a version's body"
key-files:
  created:
    - .planning/quick/261224-b6t-a-next-version-keeps-its-parent-as-it-wa/261224-b6t-probe.mjs
  modified:
    - app/src/domain/merge.js
    - app/worker/merge.js
    - app/worker/changes.js
    - app/src/domain/mergeApply.js
    - app/src/store/repository.js
    - app/src/central/sync.js
    - app/src/ui/useSyncNotice.js
    - app/tests/fake-central.js
    - app/tests/api-contract.js
    - app/tests/sync-ladder.test.js
    - app/src/domain/merge.test.js
    - app/src/domain/mergeApply.test.js
    - app/src/store/sync-apply.test.js
    - app/src/central/sync.test.js
    - app/src/ui/useSyncNotice.test.jsx
    - app/worker/changes-post.workers.test.js
    - app/worker/contract.workers.test.js
    - .planning/state-machines/INVENTORY.md
key-decisions:
  - "A new version and a new batch share one rule (decideNew); the copy's lock is 'child' or 'batch' by what was sent"
  - "Every new version with a parent carries madeFrom, in a recipe never sent too"
  - "The data version stays 1: no stored record changes shape and the wire field is optional"
requirements-completed: [bug-next-version-parent-changes-under-it]
coverage:
  - id: D1
    description: "A next version made on a device that had not checked for changes leaves its parent as the maker saw it, and the other device's save is kept as a copy"
    requirement: "bug-next-version-parent-changes-under-it"
    verification:
      - kind: integration
        ref: "app/tests/sync-ladder.test.js#a next version fixes the parent it was made from (D-11, D-12, D-17)"
        status: pass
      - kind: integration
        ref: "app/worker/changes-post.workers.test.js#a next version fixes the parent it was made from (D-11, D-12, D-17)"
        status: pass
      - kind: automated_ui
        ref: "261224-b6t-probe.mjs, WebKit and Chrome, PROBE PASS 33 checks"
        status: pass
    human_judgment: false
  - id: D2
    description: "What a batch does is unchanged"
    verification:
      - kind: unit
        ref: "npm --prefix app test (7642 passed, no batch test edited)"
        status: pass
      - kind: automated_ui
        ref: "17-sync-walk.mjs --clash (36 checks) and --late (20 checks)"
        status: pass
    human_judgment: false
duration: 14min
completed: 2026-12-24
status: complete
---

# Quick 261224-b6t: A next version keeps its parent as it was made from it

A new version now names the body of the version it was made from, and the store decides it by the rule new batches already have: an unlocked parent goes back to that body and the replaced body is kept (D-11); a locked one stands and the made-from body is kept once (D-17).

## Commits

| Task | Commit | What |
| --- | --- | --- |
| 1 | 897f159a | Failing tests (nine files) and the probe |
| 2 | dd93f688 | The change (eight source files) |
| 3 | 5bbf8366 | Inventory: three additions to Part J |

## Before and after

| Check | Before (9193c98b) | After |
| --- | --- | --- |
| Nine new or changed test files | 28 failed, 496 passed; no "guard:" test failed | green (527 passed, with merge-copies) |
| Full suite | 7598 passed, 218 files | 7642 passed, 218 files |
| Probe, WebKit | PROBE FAIL 25 lines, 8 passed | PROBE PASS 33 checks |
| Probe, Chrome | PROBE FAIL 25 lines, 8 passed | PROBE PASS 33 checks |
| Walk --clash | not run | WALK PASS 36 checks |
| Walk --late | not run | WALK PASS 20 checks |

- On the unchanged code every LOSS line failed and every KEEP line passed, in both engines. That reading was taken before app/worker was touched.
- Both builds (central store on, and plain) pass, built into the scratch folder.
- 14 mutations, one at a time in a scratch copy, each turned its test file red (M1 to M14). The unmutated copy passed the five test files the mutations use (391 tests), so the red lines come from the mutations.
- `merge.js` and `app/worker/merge.js` are byte for byte the same. Seventeen files under app changed and no other. app/dist's times are unmoved.

## For Mark

What each device reads after the recorded steps: the bar says "1 thing to look at", and To look at lists "Standard Base, version 2", "Edit arrived late. Version 2 has a next version, so it stays as it was. The edit is saved as a copy.", with "Open version". An open recipe page says "Updated from another device." These words are the ones already built.

Left as it is:

- **The body a kept draft came from.** madeFrom is the parent as this device holds it when it sends, not a body noted when the pen opened. A pen or a kept draft holds other devices' changes back, so the two are equal except after a write on the same device past the pen: an Import, a window without Web Locks, a tab of an older build, the first copy. Then the new version fixes its parent at that newer body. That is `bug-kept-next-version-overwrites-newer-version`, not made worse here.
- **D-17 with a device that had only not caught up.** Show changes on the new version still compares with a parent the maker did not see, and "The edit" in the sentence names the older text. Both are so for a batch today.
- **An old build's send, repeated by the new one.** A next version sent by the live build that landed with its reply lost is answered from the log when the new build repeats it. Nothing sticks, but the parent is not put back and no copy is kept: that send is as it was before this change.
- **Two sends racing over a parent that is already locked** can each keep an equal copy, so one body can be listed twice. Batches do the same today.

## Reviewer's notes

- When a new recipe's first version is refused, each sync event sends one request per piece (bounded, nothing lost).
- madeFrom counts toward the 1,000,000-byte limit for one change.

## Deviations from Plan

No rule-based fixes. The source and tests are the planner's tested forms, applied unchanged.

- The inventory sentence for entry 6 is narrower than the plan's. A held change still lands on the old version when the store has that version locked by a batch or another next version (D-17), or refuses the new version for its body.
- Added one check the plan did not ask for: the unmutated scratch copy was run as a control for the 14 mutations.
- The header comment in `app/src/ui/useSyncNotice.js` says the held change comes back as a kept copy and does not name the two cases above. It was left as tested. One line of it, and one in `repository.js`, are longer than the lines around them.

## For the release run

Once before the next deploy: `17-sync-walk.mjs --pens`, `--two-tabs`, `--offline`, `--import` and the default mode; the probes of 261223-rsk (Save as new version) and 261224-62h (step device); `17-cpu-harness.mjs` for the send's CPU.

## Found and not fixed, for the orchestrator to file

The planner ran (1) and (2) on the engine tests' devices and read (3) in the code. The executor did not reproduce any of them.

1. A pen closed after a send landed, when the pull that follows it failed, lets the held older change in on the parent until the next check. The same for a batch today.
2. A save over a version whose send never arrived, then a second save and a next version of it, ends right, but a copy of the maker's own first save is listed as "Edit arrived late". Before this change the second save itself was replaced.
3. The pen's notice "the change shows once you save or cancel" is not so after Save as new version: the change goes to To look at. It is already not so after Save batch on a new batch.

## Known Stubs

None.

## Not verified

- Nothing is device-verified and nothing is deployed. Real Safari and the hosted address were not used.
- The live build against the new Worker is tested with a test link that drops madeFrom, and the new device against the live Worker with a workerd guard run on the unchanged code. Neither used the deployed build.
- The CPU and request-size estimates in the plan were not measured.

No Mark's List row was closed. STATE.md and ROADMAP.md were not touched.

## Self-Check: PASSED

The three commits are on HEAD; the probe, the plan and this summary are in the quick task folder.
