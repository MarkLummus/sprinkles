---
phase: 10-the-creation-editor-without-save
verified: 2026-11-28T12:55:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - ".planning/phases/10-the-creation-editor-without-save/10-01-PLAN.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-01-SUMMARY.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-02-PLAN.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-02-SUMMARY.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-03-PLAN.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-03-SUMMARY.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-04-PLAN.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-04-SUMMARY.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-05-PLAN.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-05-SUMMARY.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-06-PLAN.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-06-SUMMARY.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-07-PLAN.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-07-SUMMARY.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-08-PLAN.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-08-SUMMARY.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-09-PLAN.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-09-SUMMARY.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-10-PLAN.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-10-SUMMARY.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-11-PLAN.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-11-SUMMARY.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-12-PLAN.md"
  - ".planning/phases/10-the-creation-editor-without-save/10-12-SUMMARY.md"
  - "app/src/domain/creation.js"
  - "app/src/domain/draft.js"
  - "app/src/domain/recipe.js"
  - "app/src/router.jsx"
  - "app/src/styles/notebook.css"
  - "app/src/ui/Authored.jsx"
  - "app/src/ui/CreationFlow.test.jsx"
  - "app/src/ui/CreationPage.jsx"
  - "app/src/ui/CreationRoute.jsx"
  - "app/src/ui/CreationSetup.jsx"
  - "app/src/ui/IngredientPicker.jsx"
  - "app/src/ui/NotebookPlace.jsx"
  - "app/src/ui/PageNotice.jsx"
  - "app/src/ui/RecipeSheet.jsx"
  - "app/src/ui/Segmented.jsx"
  - "app/src/ui/Select.jsx"
  - "app/src/ui/Shell.creationGuard.test.jsx"
  - "app/src/ui/Shell.jsx"
  - "app/src/ui/notebookPaths.js"
  - "app/src/ui/useKeptDraft.js"
covered_digest: "v4:sha256:bad9103f5a335474c2b64682561623012404087c6ffbdbfc0b550f00833bdcdb"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 10: The creation editor, without Save - Verification Report

**Phase Goal:** A maker can start a blank recipe from the Notebook with only a name and author everything its first version carries apart from its steps: the recipe's name and one description, its Version name, its Before you start, its rows from the library with grams and live balance figures, its own scales and problems, and its style and balance targets; a half-made recipe survives a closed tab. There is deliberately no Save, so nothing real is stored yet.
**Verified:** 2026-11-28T12:55:00Z (HEAD 93638c71)
**Status:** passed
**Re-verification:** Yes. This replaces the stale 2026-10-20 report, which was written as `human_needed` (its frontmatter said `passed` while its body said `human_needed`). The one human item it raised, the iPad check, was completed by Mark on 2026-10-21 (see 10-UAT.md below).

This refresh did not re-run the code review, security review, UI review or state machine audit; the ones on file in the phase directory stand.

## What changed since the last report

The phase goal and all five roadmap criteria were checked against the code as it is now. Later work changed the editor on purpose, and none of it is a gap:

- Phase 11 added Save, steps, structure and the Edit act to the same `CreationPage`. The phrase "there is no Save" in the goal and in criterion 5 described Phase 10's own deliverable and was true when the phase closed. It is no longer true of the app, by design (ROADMAP Phase 11). What Phase 10 owned still holds: nothing writes a record until the maker presses Save, and before Save the only thing a creation writes is its draft.
- Quick 261101-lec and batch 261101-nrg turned the single-line fields (Recipe name, Version name, Notebook Name, the picker's Name, scale and problem fields, band ends, serving temperature, grams) into one-row textareas so the iPad's Tab moves on. The code reads as `<textarea rows="1">` with `holdReturn` and `stripNewlines`.
- d2a2e862 moved the Style menu, and the picker's Category menu, to the shared `app/src/ui/Select.jsx`.
- The Notebook's New recipe entry is not drawn below 724 (261122-tqk), and the picker, step and row work of Phase 11 and 12 sits in the same page.
- 1acb082b added length limits on a recipe's own scale words and problems at Save (Phase 12 review decision).

## Goal Achievement

### Observable Truths (the five ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | The Notebook place offers New recipe; a maker starts a blank recipe with only a name; a name another recipe has is allowed and the Notebook warns; the editor opens with Version name "Version 1", which the maker can change | VERIFIED | `NotebookPlace.jsx` `NotebookHead` draws New recipe only while no draft is kept, then the Name entry. `recipeNameMessage` refuses a blank name; `recipeNameTaken` (`domain/recipe.js`) is a trimmed, case-insensitive warning that never blocks, and the line reads `RECIPE_NAME_TAKEN` ("Another recipe already has this name. You can still use it."), pinned in `NotebookPlace.test.jsx:590`. `handleStart` re-reads drafts, writes one name-only `create` draft through `repository.saveDraft`, then navigates to `/notebook/new`. `blankCreateDraft` sets `versionLabel: 'Version 1'` (`domain/draft.js:569`); `CreationPage` binds it to an editable Version name field. `CreationFlow.test.jsx:258` pins Start's write and the "Version 1" value. |
| 2 | While creating, the maker writes the recipe's name, one description filling both descriptions, and Before you start notes | VERIFIED | `CreationPage.jsx` has Recipe name and Recipe description fields. The draft holds one `description`, and `creationSheetVersion` projects it as `sheetDescription`; Save's `buildCreation` takes it from the same draft field. Before you start is `beforeYouStart`, edited through `addNote`, `updateNote`, `removeNote` (`domain/creation.js`), wired to `RecipeSheet` through `onChangePenNoteText`, `onRemovePenNote` and `beforeAct`, and `Authored.jsx` makes the list editable when `mode === 'creating'`. |
| 3 | The maker picks rows from the library, enters grams, removes a row outright, and the balance follows; an ingredient not in the library reads "Not in the library yet" and adds nothing | VERIFIED | `IngredientPicker.jsx` filters the library through `filterLibrary`; an entry already on the recipe reads Added and does nothing; an empty result renders "Not in the library yet" with no list (`IngredientPicker.test.jsx:135`). `handlePick` mints the row id and calls `addRow` or `addRowAfter`. Grams go through `setLineGrams`; `removeRow` filters the row out and prunes it from every step's `uses`. `creationSheetVersion` projects each row through `rowFromLibraryRecord` with grams that do not parse or are not finite read as 0, and `CreationPage` rebuilds the Sheet view from it on every draft or library change, so the figures follow. |
| 4 | The maker defines 0 to 2 scales (name, an end label each, kind) and 0 to 2 problems; chooses a style so the bands fill, then edits or blanks them; an empty target reading shows no gap or error | VERIFIED | `CreationSetup.jsx` and `domain/creation.js`: `addScale` throws past `MAX_RECIPE_SCALES` and `addProblem` past `MAX_RECIPE_PROBLEMS`, and the add controls are not drawn at two. A scale carries name, Low end, High end and Kind ("Right in the middle" is goldilocks, "Low to high" is magnitude), with a per-scale radio group. `applyStyle` replaces the six bands and the serving temperature from the catalog's style row; `setBandEnd` keeps typed ends and drops a band left blank at both ends; `clearStyle` empties the style and temperature. `creationTargets` hands the Balance only bands whose two ends parse and are finite with low at or below high, so an unread band reads "no target set" with no error (`CreationFlow.test.jsx:1363`, `:1375`, `:1405`). The editor offers no machine and no pasteurise fields (the Style region holds only the menu, temperature and bands). |
| 5 | A half-made recipe survives a closed tab: the Notebook offers Resume and reopens it as left, scales, problems and targets included; abandoning it leaves no record; before Save, the only record a creation writes is its draft | VERIFIED | `useKeptDraft.js` has a `creating` branch (debounced write, flush on pagehide, hidden tab and unmount, restore through the create fit check and `onRestoreCreate`). `CreationFlow.test.jsx:592` "a creation survives a closed tab" runs the pagehide, visibilitychange and unmount cases and asserts Resume keeps the description and that none of `WRITE_SPIES` (saveVersion, createVersion, saveRecipe, saveBatch, putAll*, importAll) is called. `NotebookPlace` reads drafts at load and draws the draft row with Resume. Cancel (`handleCancel`) discards the draft and navigates only after the delete succeeds; a failed delete releases the lock and says so. The Phase 11 Save paths (`createRecipeWithVersion`, `saveFirstVersionOver`) are reached only from `handleSave`, after `creationSaveBlock` passes; that is Phase 11 scope and not a Phase 10 gap. Import is refused while a creation is kept (`Shell.jsx` `creationStateRef`, `CREATION_IMPORT_BLOCKED_STATUS`; `Shell.creationGuard.test.jsx`). |

**Score:** 5/5 truths verified (0 present, behavior-unverified). The closed-tab, Cancel and Import-refusal truths are behavior-dependent. Each is backed by a passing test that exercises the transition, and by Mark's device UAT below.

### Human verification already recorded

10-UAT.md (status complete, 1 of 1 passed): Mark's List row `check-creation-editor-ipad` closed 2026-10-21 with steps 1 to 6 passed and step 7 failed (the Import notice scrolled off); that was fixed by quick 261021-07s (61d2fe9c), and the follow-up row `check-creation-editor-ipad-2` closed the same day with "Pass" (Import notice sticky beside Import, Resume and Cancel as expected). That UAT is the device evidence for the closed tab, Resume, Import refusal and Cancel. This refresh did not repeat any device check.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/src/domain/creation.js` | Framework-free helpers for notes, rows, style, bands, scales, problems | VERIFIED | 402 lines; imports only other domain modules. |
| `app/src/ui/CreationRoute.jsx` | The `/notebook/new` wrapper | VERIFIED | Finds the newest create draft, otherwise replaces the address with the Notebook; wired in `router.jsx:149` inside `DeskOnly`. |
| `app/src/ui/CreationPage.jsx` | The editor | VERIFIED | Mounts `RecipeSheet` in `creating` mode, `IngredientPicker`, `CreationSetup`, `CreationSteps` and `useKeptDraft`. |
| `app/src/ui/CreationSetup.jsx` | Style, Scales and Problems regions | VERIFIED | Rendered as the page's "Setup" aside. |
| `app/src/ui/IngredientPicker.jsx` | The picker | VERIFIED | Rendered by `CreationPage`; uses the shared `Select`. |
| `app/src/ui/PageNotice.jsx` | Page-scoped notice | VERIFIED | Used by `CreationPage` and `NotebookPlace`. |
| `app/src/ui/NotebookPlace.jsx` | New recipe, entry, draft row, Resume | VERIFIED | As above. |
| `app/src/ui/Shell.jsx` | Import refusal while a creation is kept | VERIFIED | Refusal at the click and again after the file read. |
| `app/src/ui/useKeptDraft.js` | `creating` branch kept until Cancel | VERIFIED | Writes a create record on every change; the writer family is `create` or `edit`. |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| `NotebookPlace.handleStart` | `/notebook/new` | `repository.saveDraft`, then `navigate(NEW_RECIPE_PATH)` | WIRED |
| `CreationRoute` | `CreationPage` | `repository.listDrafts` filtered by `draftMatchesCreate` | WIRED |
| `CreationPage` | `RecipeSheet` | `creationSheetVersion` into `sheetView({ baseline: null, mode: 'creating' })` | WIRED |
| `CreationPage` | drafts store | `useKeptDraft({ creating: true, createDraft })` | WIRED |
| `CreationPage` | library | `repository.listLibrary`, shared by the picker and the projection | WIRED |
| `CreationSetup` | draft | updater callbacks into `domain/creation.js` through `setCreateDraft` | WIRED |
| `Shell.chooseImportFile` | creation state | `creationStateFromRoute` and `creationStateRef` | WIRED |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Real data | Status |
|----------|------|--------|-----------|--------|
| Balance figures in `RecipeSheet` | `view.figures` | draft rows through `repository.listLibrary` through `rowFromLibraryRecord` through `sheetView` | Yes | FLOWING |
| Style menu options | `catalog.styles` | boot catalog (`useCatalog`) from the seeded styles table | Yes | FLOWING |
| Notebook draft row | `draft` | `repository.listDrafts` | Yes | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Phase 10 domain and UI tests | `npm --prefix app test -- --run` on `creation.test.js`, `draft.test.js`, `recipe.test.js`, `CreationFlow.test.jsx`, `CreationSetup.test.jsx`, `NotebookPlace.test.jsx`, `IngredientPicker.test.jsx`, `Shell.creationGuard.test.jsx`, `CreationPage.twoTabs.test.jsx`, `useKeptDraft.test.jsx` | 10 files, 512 tests passed | PASS |
| Full suite (run by the orchestrator at this HEAD just before this refresh) | `npm --prefix app test` | 138 files, 4708 tests passed (stated in the refresh rules, not re-run by me) | PASS (reported) |

The Phase 10 strict 94-snapshot walk, the sketch 013 board run and the WebKit device-steps script from the original report were not re-run. They were proofs of the phase as closed; later phases deliberately changed the editor, so a byte match against the old baseline would not be meaningful now, and running them risked writing tracked files.

### Probe Execution

Step 7c: SKIPPED. The phase declares no `probe-*.sh` scripts.

### Requirements Coverage

All eight phase IDs appear in PLAN frontmatter (10-10 claims all eight) and in REQUIREMENTS.md. No Phase 10 requirement is orphaned.

| Requirement | Source plans | Status | Evidence |
|-------------|--------------|--------|----------|
| MAKE-04 | 10-02, 10-03, 10-10 | SATISFIED | Truth 1 |
| MAKE-05 | 10-02, 10-05, 10-10 | SATISFIED | Truths 1 and 2 |
| MAKE-06 | 10-06, 10-07, 10-12, 10-10 | SATISFIED | Truth 3 |
| MAKE-08 | 10-05, 10-10 | SATISFIED | Truth 2 |
| MAKE-09 | 10-08, 10-10 | SATISFIED | Truth 4 |
| MAKE-11 | 10-01, 10-02, 10-04, 10-11, 10-10 | SATISFIED | Truth 5, and the iPad UAT |
| TASTE-01 | 10-09, 10-10 | SATISFIED | Truth 4 |
| TASTE-02 | 10-09, 10-10 | SATISFIED | Truth 4 |

REQUIREMENTS.md now ticks all eight and its traceability table reads Complete for each, so the bookkeeping gap the old report noted is closed.

### Anti-Patterns Found

| File | Pattern | Severity | Impact |
|------|---------|----------|--------|
| `CreationPage.jsx`, `CreationSetup.jsx`, `NotebookPlace.jsx`, `IngredientPicker.jsx`, `useKeptDraft.js`, `CreationRoute.jsx`, `PageNotice.jsx`, `domain/creation.js` | `TBD`, `FIXME`, `XXX` | none found | No unreferenced debt markers in the phase's main files. |
| `app/src` outside tests | `beforeunload` | none found | Leaving is free (D-09). |
| `app/src` outside tests | `dangerouslySetInnerHTML`, `idb` imports | none beyond the rule | The one `dangerouslySetInnerHTML` match is a comment in `RecipeList.jsx`; the only `idb` import is `store/db.js`. |

Advisory review findings stand as recorded in 10-REVIEW-DISPOSITION.md (0 critical, 3 warnings, 8 info, all open). I looked at the code again for the three warnings and each is unchanged: WR-01 (a stale Import refusal across tabs), WR-02 (`NotebookPlace` sets `failed` when any of its four reads, `listDrafts` included, rejects) and WR-03 (a band end beyond two decimals or with a comma is dropped from the targets without a message). None defeats a success criterion, so they do not change the status. They are candidates for a quick task.

### Gaps Summary

No gaps. All five roadmap success criteria and all eight requirement IDs hold against the code as it is at HEAD 93638c71, after the later deliberate changes listed above. The device evidence is Mark's recorded UAT pass, so no human item is open.

---

_Verified: 2026-11-28T12:55:00Z_
_Verifier: Claude (gsd-verifier)_
