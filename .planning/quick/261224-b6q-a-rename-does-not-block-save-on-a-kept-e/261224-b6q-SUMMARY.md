---
phase: quick-261224-b6q
plan: 01
quick_id: 261224-b6q
subsystem: ui
tags: [kept-draft, edit, rename, indexeddb, save-over]
requires: []
provides:
  - "A kept Edit survives a rename or a changed description; Save saves the edit and does not undo the rename"
  - "editBase, editBaseWords and withNewestWords in app/src/domain/creationSave.js"
affects: [kept-edit, save-over, release-run]
actuals:
  tokens: 11389
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 83a20aa3c1e96b85e19c3ed79cd2689059815a31
plan_head_after: b354103eee319ec60a811d2795e385a5309cbd21
tech-stack:
  added: []
  patterns:
    - "A draft carries, beside the fingerprint of what it began from, enough to say which record moved"
key-files:
  created:
    - .planning/quick/261224-b6q-a-rename-does-not-block-save-on-a-kept-e/261224-b6q-probe.mjs
  modified:
    - app/src/domain/creationSave.js
    - app/src/ui/EditRoute.jsx
    - app/src/ui/CreationPage.jsx
    - app/src/ui/useKeptDraft.js
    - app/src/domain/creationSave.test.js
    - app/src/store/sync-apply.test.js
    - app/src/ui/EditRoute.staleEdit.test.jsx
    - .planning/state-machines/INVENTORY.md
key-decisions:
  - "An edit record gains two optional keys, baseVersion and baseWords, beside baseFingerprint; no database version or DATA_VERSION change, because drafts never leave the device"
  - "A name or description the maker did not touch in the edit takes the newest saved value, each field on its own; a typed one stands"
  - "A version saved over since the edit began is still refused in the same words and the draft is kept"
requirements-completed: [bug-rename-blocks-kept-edit]
coverage:
  - id: D1
    description: "A rename or changed description alone leaves a kept Edit savable, and Save keeps the rename"
    requirement: bug-rename-blocks-kept-edit
    verification:
      - kind: unit
        ref: "app/src/ui/EditRoute.staleEdit.test.jsx#a kept edit and a rename"
        status: pass
      - kind: automated_ui
        ref: "261224-b6q-probe.mjs (LOSS lines, WebKit and Chrome)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A version saved over since the edit began is still refused, renamed or not"
    requirement: bug-rename-blocks-kept-edit
    verification:
      - kind: unit
        ref: "app/src/domain/creationSave.test.js#editBaseWords and withNewestWords; app/src/ui/EditRoute.staleEdit.test.jsx guard cases"
        status: pass
      - kind: automated_ui
        ref: "261224-b6q-probe.mjs (KEEP lines, WebKit and Chrome)"
        status: pass
    human_judgment: false
duration: 3min
completed: 2026-12-24
status: complete
---

# Quick 261224-b6q: A rename does not block Save on a kept Edit

**A kept Edit now tells a rename from a version saved over: the untouched name and description take the newest words, Save keeps the rename, and a real save-over is still refused.**

## Performance

- **Duration:** 3 min from the first build (2026-12-24T13:17:29Z) to the last commit's check (13:20:27Z); reading the plan and diffs beforehand was not timed
- **Tasks:** 3 of 3
- **Files:** 9 (7 under app/, the probe, the inventory)

## Commits

1. `c8b75aa0` test(261224-b6q): a rename blocks Save on a kept edit, failing
2. `6915a88f` fix(261224-b6q): a rename no longer blocks Save on a kept edit
3. `b354103e` docs(261224-b6q): the inventory says how a kept edit meets a rename

## Before and after

| Check | Before | After |
|-------|--------|-------|
| Three test files | 11 failed, 187 passed (198); 5 in creationSave, 6 in staleEdit, no guard | 198 passed (198) |
| Probe last line | `PROBE FAIL 10 lines, 4 passed` | `PROBE PASS 14 checks` |
| Full suite | 7580 (the plan's figure, not re-run here) | 7598 passed in 218 files |
| Builds | unchanged source: passes | plain and `SPRINKLES_CENTRAL=on`: both pass |

- The six page tests fail on the unchanged source for the bug itself (the refusal standing under Save, the old name shown, a draft left behind). The five domain tests fail because the three functions did not exist.
- One of the twelve new page tests, "an edit that says nothing new once the recipe has its name leaves no draft", passes on the unchanged source too and is not titled "guard:". It is no evidence for this change.
- `app/dist` has the same modification times as before the run.

## How a rename can meet a kept edit

| Path | Reachable today | Before | After | Shown by |
|------|-----------------|--------|-------|----------|
| Rename in the same window, edit kept | yes, the bug | refused, Cancel loses the edit | saved, the rename stays | tests, probe |
| Rename in another window, edit kept | yes, the same store | refused | saved, the rename stays | tests (same stored state) |
| Rename in another window, Edit page open | yes: Rename asks no lock | the store refuses Save with 'changed', and again after reopening | Save reads the recipe again and saves; the open page's own field shows the new name only once reopened or saved | test, probe |
| Another device's rename, edit kept or open | yes; held behind `recipes:<id>` | recipe unchanged here, Save works, then the rename lands if the edit left the recipe's words alone | the same. If the edit changed a recipe word, the rename stays held; the clash rule (D-10) then applies on send | guard test for held and landing; the D-10 copy was not exercised |
| Another device's name arriving with the first copy, edit kept from before | yes | refused | saved; a typed name stands, with no copy of the other (accepted, T-261224-b6q-05) | read in the code only |

## Edits kept by the live build

They hold a payload and `baseFingerprint` only.

- Renamed once since, with the Sheet words equal to the recipe's when the edit began: now saved, typed words included.
- The recipe already renamed before that edit began, and renamed again since: the draft cannot show the version was not saved over. Refused as before, and kept.
- No base at all: refused as before, and kept.

## Deviations from Plan

None in the code: `red.diff`, `fix.diff` and the probe were read against the plan and applied unchanged.

Two judgments to check:

- **Inventory wording.** The plan says an older draft falls back on the version's Sheet words. In the code the Sheet words are the last thing tried for every record, not only older ones; the paragraph says what the code does.
- **Update pattern.** CLAUDE.md sends a change of record shape to `.planning/notes/2026-12-13-update-pattern.md`, which ties it to `DATA_VERSION`. The two new keys are on a draft record, and drafts are neither synced nor exported (`repository.js`), so I did not raise it. The note's "try on a copy in the old shape" is met in Vitest by the older-draft cases, not by a browser walk from the previous build.

## For the release run

Run once before the next deploy, since this change could affect them: the 261224-b6q, 261224-62h, 261223-rsk and 261223-8u6 probes, and `17-sync-walk.mjs` with `--clash`, `--pens` and `--two-tabs`. None but 261224-b6q's was run here.

## Found beside the change

Nothing new.

## Known Stubs

None.

## Not verified

- Nothing on a device, no real Safari, no hosted address. The browser runs were Playwright WebKit and the installed Chrome on the Mac.
- The first copy arriving over a kept edit: read in the code only.
- A failed recipe read at Save, which should land in the existing Save-failed line: read in the code only, no test.
- No independent review of the change was run here.

## Self-Check: PASSED

The files listed exist and commits c8b75aa0, 6915a88f and b354103e are ancestors of HEAD.
