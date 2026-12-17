---
phase: quick-261216-tsv
plan: 01
subsystem: sync
tags: [sync, broadcastchannel, two-tabs]
status: complete
commits: 2
plan_head_before: 34b31d4890e2e3cf0fdcec9cac627f0b300fc632
plan_head_after: 170219643b189957d79ec939a7ad5c10adb7d85a
key-files:
  modified:
    - app/src/central/sync.js
    - app/src/central/sync.test.js
---

# Quick 261216-tsv: A Save in tab 1 shows in tab 2's lists

One-liner: settle() in `app/src/central/sync.js` now posts the three applied lists (empty when nothing was written on this device) after any run that sent a change, so the other tab raises its revision and reads its lists again with no notice and no request.

BASE (base commit): `34b31d4890e2e3cf0fdcec9cac627f0b300fc632`.
Scratch folder $S: `/var/folders/rs/11f8grj17lz9xdsd6dn_xzpw0000gn/T//tsv.HJNTrU` (TMPDIR for the walks was `$S/tmp`; central build in `$S/dist-central`).

## Cause confirmation (before any edit)

Baseline walk at BASE, `--two-tabs`, both engines (outputs: `$S/two-tabs-before-webkit.txt`, `$S/two-tabs-before-chrome.txt`), each exit 1:

```
FAIL webkit tab 2's list shows the name saved in tab 1, "Pineapple, walk two" tab 2's list kept the old name; tab 2's bar showed []
FAIL webkit after Cancel in tab 2 the page shows B's change (sucrose 71 g) ["70 gSucrose7.5%"]
FAIL webkit and says "Updated from another device." ""
WALK FAIL 3 lines
FAIL chrome tab 2's list shows the name saved in tab 1, "Pineapple, walk two" tab 2's list kept the old name; tab 2's bar showed []
FAIL chrome after Cancel in tab 2 the page shows B's change (sucrose 71 g) ["70 gSucrose7.5%"]
FAIL chrome and says "Updated from another device." ""
WALK FAIL 3 lines
```

PASS at BASE in both engines: "tab 2's list shows the new name "Pineapple, walk one" with no reload", "with no request from tab 2", "a Save in tab 1 is sent and tab 1 reads "Up to date"".

Scratch probe (`$S/probe.txt`; script kept outside the repo, not committed), both engines, ended `PROBE CONFIRMED`:

```
PROBE webkit tab 2 heard: [{"type":"ran"}]
PROBE webkit tab 2 shows new name before the posted message: false
PROBE webkit tab 2 /api/ requests so far: 0
PROBE webkit tab 2 shows new name after the posted message: true
PROBE webkit tab 2 /api/ requests at end: 0
PROBE chrome tab 2 heard: [{"type":"ran"}]
PROBE chrome tab 2 shows new name before the posted message: false
PROBE chrome tab 2 /api/ requests so far: 0
PROBE chrome tab 2 shows new name after the posted message: true
PROBE chrome tab 2 /api/ requests at end: 0
PROBE CONFIRMED
```

Nothing differed from the plan's reading.

## What changed

- `app/src/central/sync.test.js` (commit 248d76d1, RED): the E27 test now expects `{ type: 'ran', applied: { recipeIds: [], keptRecipeIds: [], heldRecipeIds: [] } }`, tab B's applied at `{ revision: 1, ...three empty lists }`, the sender's own applied revision still 0, waiting 0, lastSentAt 1_000_000 and no request. It failed on the posted message against BASE with 59 other tests passing.
- `app/src/central/sync.js` (commit 17021964): the post in settle() carries the lists when `acc.wrote || progress.sentChanges > 0`, and stays a bare `{ type: 'ran' }` for a record set aside or a changed failed state alone. The comment above the post says why. takeRan, the sender's own `patch.applied` rule and `DeviceState.jsx` are untouched.

## Acceptance results

Suite after the fix:
- `sync.test.js`: 60 passed (60).
- Four UI files (DeviceState.events, Shell.sync, useSyncNotice, EditRoute.syncNotice): 4 files, 98 tests passed.
- `npm --prefix app test` (both Vitest projects): `Test Files  213 passed (213)`, `Tests  7167 passed (7167)`.
- `grep -c "toEqual(\[{ type: 'ran' }\])"` in sync.test.js: 3 (was 4).
- `git diff --name-only BASE..HEAD -- app`: only `app/src/central/sync.js` and `app/src/central/sync.test.js`.

Walk `--two-tabs` after the fix (rebuilt central build; `$S/two-tabs-after-webkit.txt`, `$S/two-tabs-after-chrome.txt`), each exit 1:

```
PASS webkit tab 2's list shows the name saved in tab 1, "Pineapple, walk two"
FAIL webkit after Cancel in tab 2 the page shows B's change (sucrose 71 g) ["70 gSucrose7.5%"]
FAIL webkit and says "Updated from another device." ""
WALK FAIL 2 lines
PASS chrome tab 2's list shows the name saved in tab 1, "Pineapple, walk two"
FAIL chrome after Cancel in tab 2 the page shows B's change (sucrose 71 g) ["70 gSucrose7.5%"]
FAIL chrome and says "Updated from another device." ""
WALK FAIL 2 lines
```

Every PASS of the before files is a PASS of the after files (no LOST PASS); the only FAIL lines are the two Cancel lines that belong to 261216-tsu (not in this base); no "walk threw" line. The "no request from tab 2" line passes in both engines.

## Deviations from Plan

None. Plan executed as written. The symlink `app/node_modules` to the main checkout's (gitignored) was made as the plan's precondition allows.

## Open, not fixed (this row's scope)

- A recipe page open in tab 2 on the recipe saved in tab 1 is not read again by this fix. useSyncNotice reads a page again only when a list names its recipe, and naming it would say "Updated from another device.", which is false for a tab of the same device.
- Tab 2's bar never reads "1 change waiting" between tab 1's Save and its send. The store-change signal stays per tab, and making tab 2 hear it would make tab 2 start runs of its own, against the walk's no-request rule. No walk line asserts this.
- The parked rows bug-p17-second-tab-keeps-old-offline-or-signin and bug-sync-save-waits-when-other-tab-run-ends-quiet are untouched. A Save made in tab 1 while offline still posts nothing.
- Mark's List was not touched (executor has no tool); the orchestrator closes the bug row. 17-RECORD.md is not edited (261216-tsz).

## Known Stubs

None.

## Threat Flags

None. The ran message gains only three id lists, empty for a send-only run; the E27 test pins the exact shape.

## Self-Check: PASSED

- app/src/central/sync.js and sync.test.js changed; commits 248d76d1 and 17021964 exist on this branch.
