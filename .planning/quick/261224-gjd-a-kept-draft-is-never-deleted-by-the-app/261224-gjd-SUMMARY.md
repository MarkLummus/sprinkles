---
phase: quick-261224-gjd
plan: 01
quick_id: 261224-gjd
status: complete
completed: 2026-12-24
subsystem: kept pen drafts
tags: [drafts, data-loss, sync, TR_Draft]
requires: [261224-b6q, 261224-b6t]
provides:
  - app/src/domain/keptWords.js
  - app/src/ui/KeptDraft.jsx
  - typedOn on a pen draft
  - deleteDraft(versionId, kind, shown)
key-files:
  created:
    - app/src/domain/keptWords.js
    - app/src/domain/keptWords.test.js
    - app/src/ui/KeptDraft.jsx
    - app/src/ui/RecipePage.misfit.test.jsx
    - app/tests/kept-drafts.js
    - .planning/quick/261224-gjd-a-kept-draft-is-never-deleted-by-the-app/261224-gjd-probe.mjs
  modified:
    - app/src/ui/useKeptDraft.js
    - app/src/ui/RecipePage.jsx
    - app/src/store/repository.js
    - app/src/domain/draft.js
    - app/src/ui/RecipeList.jsx
    - app/src/ui/useVersionPen.js
decisions:
  - "A quiet opening holds back the two mount autofocus fields; where the Next version form removes the focused button, focus is left on the body."
  - "A step change taken back in Correct, the skip included, reads Cleared."
actuals:
  tokens: 64700
  tasks: 3
  commits: 5
plan_head_before: e4af3c63e48b450d9539b30fb5d66e497a4a994f
plan_head_after: a243e9ad90a1e5d6fca6b91eec1ef791979a2924
---

# Quick 261224-gjd: a kept draft is never deleted by the app

A kept Next version, Batch, Correct or Tasting draft that no longer fits is now shown on its version's page in the TR_Draft block, refuses every form there, and ends only by Discard.

`commits: 5` counts this quick's own commits. Other sessions committed to main between them, so the range from `plan_head_before` to `plan_head_after` holds more.

## Commits

| Hash | Message |
|------|---------|
| dfa863b1 | test(261224-gjd-01): failing tests for a kept draft's words, stored key and store rules |
| 298f20d0 | feat(261224-gjd-01): the kept words, the typedOn key and the store's rules |
| 83b5f628 | test(261224-gjd-02): failing tests for a page that keeps a draft that no longer fits |
| 01a6239f | feat(261224-gjd-02): the page keeps a draft that no longer fits, shows it and discards it |
| a243e9ad | test(261224-gjd-03): browser proof of the kept draft, on the release list, and the records |

Nothing pushed. No deploy, release check, List write, STATE.md or ROADMAP.md edit.

## Red and green

| | Red | Green (full suite) |
|---|---|---|
| Before | | 219 files, 7695 tests |
| Task 1 | 36 failed, 531 passed; `keptWords.test.js` did not load | 220 files, 7760 |
| Task 2 | 100 failed, 476 passed, in the 12 files of the test commit | 221 files, 7844 |
| Task 3 | | 221 files, 7844 |

Red counts were taken from `git archive` of each test commit.

## Builds and probes

- Plain build and `SPRINKLES_CENTRAL=on` build: both exit 0.
- Probe on the new build: `PROBE PASS 56 checks`.
- Probe on the build of f2d34e5d (app/ equal to 91359b3c): `PROBE FAIL 38 lines, 18 passed`. All 38 LOSS lines fail, all 18 KEEP lines pass.
- 261224-b6q probe: `PROBE PASS 14 checks`.
- DB_VERSION, DATA_VERSION, DRAFT_SHAPE_VERSION and app/worker: unchanged.

## Against the board (measured in WebKit and Chrome, equal to threerules-measure.json)

| | Board | Built |
|---|---|---|
| 1366 block | 640 by 241.2, 28 under the head | 640 by 241.19, 28 |
| 1366 Discard | 93.7 by 44 (93.3 Chrome) | 93.66 by 44 (93.33) |
| 393 block | 353 by 345.9, 24 under the head | 353 by 345.88, 24 |
| Past the window | none | none, no sideways scroll |

Looked at beside the board's frames: same wrapping, order, label column at 1366 and label over value at 393. The one difference seen is the bar's "Up to date" item, which the plain build does not draw.

## The final review's six notes

1. The refused Save over says "This version has changed. Save as new version instead." (`changed`, also `gone`) and "This version has a later version now. Save as new version instead." (`has-child`). `has-batch` is as built.
2. An opening a re-read starts holds back the version name and churn date autofocus unless the focus was in the block, waits under Rename (also opened after it began), and carries this across the move to a batch page. Tested in jsdom only. See Limits.
3. Correct reads the baseline's `asMade` and `stepChanges` keys, so emptied amounts and step changes read "Cleared", in the form's order.
4. A note is compared with its own old note, by `noteOrigins` or place.
5. Left: Discard during an opening does nothing (tested).
6. The `keptDraftStatus` and `editState` comments are back at their code.

## Old tests changed

- Named by the plan: `RecipePage.drafts` (row missing, prototype key, missing batch, below 724, failed delete, now Discard's), `RecipePage.edit` (the four misfit cases), `RecipePage.oneDraft` (two), `useKeptDraft.test` (three), `repository.test` (two calls, "with no kind" removed), `sync-apply.test`, `CreationPage.twoTabs`, `CreationPage.flush`, `EditFlow` (literal), `RecipePage.shell.test` (pins), and the draft fixtures of `sync.test`, `Shell.sync`, `ThisDevicePage`.
- Mocked stores in `RecipePage.drafts` and `.edit` gained the five catalog lists.
- **Not in the plan's trial:** `RecipeList.test`, five Home cases that expected a misfit to go unnamed, and B10. The plan's Home rule requires it.
- **Note 1:** `RecipePage.stalePen`, the `changed` literal and the `has-child` expectation.
- **Not named:** `release-check.test` pins the number of listed runs, 35 to 36 for the new entry. `RecipePage.shell.test` pins `claimDraft` and `openElsewhereStatus` twice each, since Discard uses both.

## Deviations

- [Rule 2] `.notebook-kept-draft` CSS and the Home change: the trial had neither.
- `keptWords` differs from the trial beyond notes 3 and 4: a removed step is named by the number it had ("Removed step 3, lead-in", as `Method.jsx`), amounts and steps are ordered as the version has them, and the list is drawn only when it has entries.
- A first attempt at handing focus to the version heading after a quiet opening was removed: the Next version form draws no such heading.

## Limits

- A window still on the live build deletes a misfit until it is updated.
- A focused button that a quiet Next version form removes leaves focus on the body.
- Route state `quiet` outlives a reload of that batch address, so a kept Correct there then opens without focus.
- A removed line or step that the maker put back is not listed: nothing was typed and there is no approved word for it. No seeded version has a removed one.
- While another window holds the version's form open, each re-read that finds the draft fits again says the "open in another tab" sentence again.
- `bug-kept-next-version-overwrites-newer-version` closes for Save over from drafts kept by the new build only.

## Not verified

- Nothing on an iPad, iPhone, the Simulator or Mac Safari.
- Note 2 (focus and Rename) in a real browser.
- Widths from 724 to 1365.
- The release check and sync walks. **main needs a new release check before a deploy.**
- The sync guard in a browser or against a real Worker (Vitest only).

## For Bishop

A Rename form open under the block; StrictMode in development; a run that lands a held change while the block stands; an old build's window beside a new one; repeated re-reads while a second window holds the form; a Correct misfit whose batch comes and goes.

## Note

`.planning/canvas-generators/` was being edited by another session. Nothing there was written or committed by this quick. The board frames were rendered with `threerules.py measure` into scratch.

## Known Stubs

None.

## Self-Check: PASSED

The five commits are ancestors of HEAD and the six created files exist.
