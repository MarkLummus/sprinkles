---
phase: 11-steps-structure-save-and-print
verified: 2026-11-28T18:00:00Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - .planning/phases/11-steps-structure-save-and-print/11-01-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-01-SUMMARY.md
  - .planning/phases/11-steps-structure-save-and-print/11-02-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-02-SUMMARY.md
  - .planning/phases/11-steps-structure-save-and-print/11-03-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-03-SUMMARY.md
  - .planning/phases/11-steps-structure-save-and-print/11-04-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-04-SUMMARY.md
  - .planning/phases/11-steps-structure-save-and-print/11-05-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-05-SUMMARY.md
  - .planning/phases/11-steps-structure-save-and-print/11-06-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-06-SUMMARY.md
  - .planning/phases/11-steps-structure-save-and-print/11-07-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-07-SUMMARY.md
  - .planning/phases/11-steps-structure-save-and-print/11-08-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-08-SUMMARY.md
  - .planning/phases/11-steps-structure-save-and-print/11-09-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-09-SUMMARY.md
  - .planning/phases/11-steps-structure-save-and-print/11-10-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-10-SUMMARY.md
  - .planning/phases/11-steps-structure-save-and-print/11-11-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-11-SUMMARY.md
  - .planning/phases/11-steps-structure-save-and-print/11-12-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-12-SUMMARY.md
  - .planning/phases/11-steps-structure-save-and-print/11-13-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-13-SUMMARY.md
  - .planning/phases/11-steps-structure-save-and-print/11-14-PLAN.md
  - .planning/phases/11-steps-structure-save-and-print/11-14-SUMMARY.md
  - app/src/domain/creation.js
  - app/src/domain/creationSave.js
  - app/src/domain/creationSteps.js
  - app/src/domain/firstVersion.js
  - app/src/domain/newRecipe.js
  - app/src/router.jsx
  - app/src/store/repository.js
  - app/src/ui/CreationPage.jsx
  - app/src/ui/CreationSetup.jsx
  - app/src/ui/CreationSteps.jsx
  - app/src/ui/EditRoute.jsx
  - app/src/ui/IngredientPicker.jsx
  - app/src/ui/IngredientTable.jsx
  - app/src/ui/Method.jsx
  - app/src/ui/PrintSheetPages.jsx
  - app/src/ui/RecipePage.jsx
  - app/src/ui/Select.jsx
  - app/src/ui/SheetCodeSearch.jsx
  - app/src/ui/StepMoves.jsx
  - app/src/ui/StepReading.jsx
  - app/src/ui/VersionRow.jsx
  - app/src/ui/useKeptDraft.js
covered_digest: "v4:sha256:694d1657177aa0229c28db61d9dcd3fa84fd8556f585c8255cc38467b7de1196"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 6/6
  gaps_closed: []
  gaps_remaining: []
  regressions: []
advisory:
  - finding: "WR-03 (11-REVIEW): Save-over overwrites iceEd.style (an unlisted style name) and servingTemperatureC, which the editor cannot represent"
    category: other
    reason: "Dispositioned open in 11-REVIEW-DISPOSITION.md. Seeded versions with such names already have a batch or a child, so they are not editable; reachable only by an imported equivalent."
    evidence_status: "reviewed earlier, not re-run for this refresh"
  - finding: "WR-04: Cancel does not take the save lock; Save pressed while Cancel's delete is in flight can create the cancelled recipe"
    category: other
    reason: "Short window; dispositioned open."
    evidence_status: "reviewed earlier, not re-run for this refresh"
  - finding: "WR-05: a failed or refused Save is announced through a status paragraph inserted already filled while focus moves to Save"
    category: other
    reason: "Screen-reader announcement gap; the message does show on screen. Dispositioned open."
    evidence_status: "reviewed earlier, not re-run for this refresh"
---

# Phase 11: Steps, structure, save and print Verification Report

**Phase Goal:** A maker can author the new recipe's Instructions steps with the rows each uses, add, remove and reorder its steps and rows, save it as the recipe's first version, keep shaping that first version until it has a batch or a child version, and print it as a bench sheet
**Verified:** 2026-11-28T18:00:00Z (HEAD 93638c71)
**Status:** passed
**Re-verification:** Yes. This replaces the 2026-11-15 report, which went stale after Phase 12 and a run of quick fixes changed the same files. No earlier verdict was copied; each truth was re-checked against the code at HEAD.

The advisory code review, security review, UI review and state-machine audit on file in the phase directory stand. This refresh did not re-run them.

## What changed since the 2026-11-15 report

Between that report and HEAD, 60+ commits touched `app/src`. The ones that bear on Phase 11:

- Phase 12 reworked the creation editor's step and table UI (CreationSteps, IngredientTable, CreationPage, Method, StepMoves, editorKeys) and the picker. It added a keys line, Ctrl+Cmd+Up/Down moves from a step's lead-in, and Move on the version pen's steps.
- `app/src/ui/Select.jsx` (d2a2e862) is now the one shared select; the From batch menu got its field look in `notebook.css` (b1ee18e5, d4f1b6a5, da2d8301).
- Quick tasks 261115-hto and 261115-htp fixed review warnings WR-01 (a ghost create draft for a recipe another tab saved, fefd938c) and WR-02 (a kept edit reopened over another tab's save, b5771919 and 375b5153). `11-REVIEW-DISPOSITION.md` now records both as `fixed`. The old report listed them as open advisories; they are no longer.
- cad72d3f: the version pen refuses a blank lead-in, blank instruction or one-sided target, as the creation editor does.
- 1acb082b: over-long own scale words and problems are refused at Save.
- 460e7c56 (quick 261122-tqk, bug-p12-start-after-narrowing-strands-draft) and PHONE-01: below 724 the router shows a one-line page in place of the creation and edit routes (`DeskOnly` at `router.jsx:149` and `:160`). This was a deliberate later decision (no iPhone for creating recipes; phone work deferred), not a Phase 11 gap. The phase goal is about the maker's creation editor, which is the desk (724 and up) surface.

`DB_VERSION` is still 10 (`store/db.js:8`), so the rule that no phase after Phase 11's reset window changes the store shape holds. `idb` is imported only by `store/db.js`. `dangerouslySetInnerHTML` appears only in a comment (`RecipeList.jsx:204`).

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | While creating, the maker writes Instructions steps (lead-in, text, targets), says which rows each step uses and in what portions, and the balance figures still follow | VERIFIED | `domain/creationSteps.js` exports `addStep`, `setStepField`, `addTarget`, `setTarget`, `removeTarget`, `toggleStepUses`, `placeRow`, `setLineGrams`, `rowLines`, `checkAllocation`, `normalizeAllocation`. `CreationPage.jsx`, `CreationSteps.jsx` and `IngredientTable.jsx` use them. Tests pass: `CreationFlow.test.jsx` (describes "Instructions while creating" at 938 and "the Uses checklist and the table under step heads" at 1551), `creation-roundtrip.test.js:215`. |
| 2 | While creating a first version, the maker adds and removes steps and rows, and moves steps and rows within their step, with Move up and Move down by touch and keyboard; a removal deletes outright with no dangling reference; no move changes a step's stored number or a row's id | VERIFIED | `moveStep` (creationSteps.js:256) reorders the array and leaves every `n` unchanged; `removeStep` (:240) folds a row's line back into its other step and tombstones the step; `removeRow` prunes the row id from every step's `uses`. Named tests pass: `creationSteps.test.js` "moveStep (STRUCT-03)" (:265), "moveRow (STRUCT-02 ...)" (:292), "removeRow with steps (STRUCT-01)" (:521); `creation.test.js:266`; `CreationStructure.test.jsx` (Move on a step, remove on a step, remove on a row, Move on a row stays within its own step). The controls render as `Button`s (`StepMoves.jsx` Move up and Move down; Remove in `CreationSteps.jsx:278`), so they are tappable and reachable by Tab. `tabindex-scan.test.js` passes. Phase 12 added key shortcuts on top; it did not remove the buttons. |
| 3 | Save creates the recipe and its first version in one step, carrying everything authored, lands on the new page, after which the Notebook lists the recipe with no Resume; a failed save leaves neither | VERIFIED | `repository.createRecipeWithVersion` (repository.js:163) is one readwrite transaction over recipes, versions and drafts: it puts the recipe and version and deletes the version's create draft together, and aborts the transaction on any error. `CreationPage.handleSave` (:720-800) runs `creationSaveBlock`, `buildCreation`, ends the draft writer, awaits the write, then navigates with `saved: 'created'`; on a throw it resumes the writer and says so under Save, and goes to the recipe if another tab already saved it (WR-01 fix). Tests pass: `repository.test.js:541` "writes neither the recipe nor the version when the version cannot be cloned, and the create draft stays", `:560` and `:575` refusals, `CreationFlow.test.jsx:1684` "writes the recipe and its version in one call, with the Sheet code, and lands on the new page", and the refusal suite at `:1995`. |
| 4 | After Save, the first version keeps Add, Remove and Move until it has a batch or a child, then shows none; no other saved version shows them; the pen's remove and restore on later versions works as before | VERIFIED | `domain/firstVersion.js` `firstVersionRefusal` is the one rule: `not-first` (has a parent), `has-batch`, `has-child`. It is used by `editStateFor` (RecipePage.jsx:199 draws Edit in `VersionRow`), by `EditRoute.jsx:66`, and again inside `saveFirstVersionOver`'s transaction (repository.js:206), which resolves a refusal and writes nothing. Route `/notebook/:recipeId/:versionId/edit` is at `router.jsx:160`. Tests pass: `repository.test.js:648` has-batch, `:664` has-child, `:677` gone and not-first, `:742` changed; `RecipePage.edit.test.jsx`, `EditFlow.test.jsx` (including `EDIT_HAS_BATCH`), `IngredientTable.creating.test.jsx:510` "draws no move, remove or Add to step control on a table that is not the creation editor (STRUCT-04)". The version pen's own step moves and removes (Phase 12) run through the pen's draft, not the creation editor's controls; the pen suites pass. |
| 5 | The created recipe prints as a bench sheet with its Sheet code, like the seeded ones; typing the code finds it, also after a reorder or other edit; a recipe with empty targets, equipment or process prints with no gap | VERIFIED | `sheet-code-created.test.js:62` "finds the same version, with the same stored code, after a Save-over that reorders steps and rows and renames the recipe" passes. `saveFirstVersionOver` throws if the code or `createdAt` would change. I built HEAD into a scratch folder under `$TMPDIR` and ran `11-print-check.mjs` in WebKit: `32 PASS, 0 FAIL`. The gaps are `[20,20]` for no-notes-no-steps, steps-no-targets and steps-none-used, and `[20,20,20]` for the full recipe, all within the 21 px limit. The foot of each recipe ends with its stored Sheet code, and no empty heading or `.ps-before` section appears when there is nothing to print. |
| 6 | On screen the Sheet's steps read in the printed method treatment on the reading page, the pen's closed steps and the Preview step; Add note, Add ingredient and Add step sit on their heading's row; an unplaced row offers Add to step | VERIFIED | `StepReading.jsx` is imported by `Method.jsx` and `CreationSteps.jsx`. The print check's `.mp-tags`, `.mp-why`, `.mp-aside` and `.ps-before` assertions pass. `IngredientTable.jsx` carries Add to step; the heading-row placement is covered by `CreationFlow.test.jsx` "Instructions while creating: the heading row and Add step (MAKE-07, sketch 013 decisions 31 and 33)". Phase 12 later redrew some of these controls (the picker opens as the row after the one that opened it; a step's controls in two groups in the drawn Tab order). Those were deliberate redraws to approved boards, and the suites that pin them pass. |

**Score:** 6/6 truths verified (0 present, behavior-unverified). Truths 2, 3, 4 and 5 are behavior-dependent (state transitions and cleanup or ordering invariants); each has a passing named test, not presence alone. No coincidental-reliance found.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/src/domain/creationSteps.js` | pure step and row operations, allocation invariant | VERIFIED | exports listed in truth 1 and 2; imported by `CreationPage`, `CreationSteps`, `IngredientTable`, `creationSave` |
| `app/src/domain/creationSave.js` | `creationSaveBlock`, `buildCreation`, `draftFromVersion`, `applyEditToVersion` | VERIFIED | called from `CreationPage.handleSave` |
| `app/src/domain/firstVersion.js` | eligibility rule, `sameRecord`, `fingerprint` | VERIFIED | one rule used by page, route and store transaction |
| `app/src/store/repository.js` | `createRecipeWithVersion`, `saveFirstVersionOver` | VERIFIED | one-transaction writes, called from `CreationPage.jsx:752` and `:777` |
| `app/src/ui/EditRoute.jsx` | edit route over a saved first version | VERIFIED | mounted at `router.jsx:160` |
| `app/src/ui/CreationSteps.jsx`, `StepMoves.jsx`, `StepReading.jsx` | step editor, shared Move buttons, printed-treatment reading | VERIFIED | all imported and rendered |
| `app/src/ui/PrintSheetPages.jsx` | "Not in a step yet" head, no empty section | VERIFIED | print check 32 PASS |
| `.planning/phases/11-.../11-print-check.mjs` | proof harness | VERIFIED | run by me at HEAD against a scratch build |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `CreationPage.handleSave` | `repository.createRecipeWithVersion` | `buildCreation`, then await (CreationPage.jsx:777) | WIRED | lands with `saved: 'created'` |
| `CreationPage.handleSave` | `repository.saveFirstVersionOver` | `applyEditToVersion` (CreationPage.jsx:752) | WIRED | edit mode passes `expected: stored`; a refusal resumes the writer and shows under Save |
| `RecipePage` | edit route | `editStateFor` (RecipePage.jsx:199), then `VersionRow` Edit | WIRED | Edit hidden until batches, versions and drafts are read |
| `router.jsx` | `EditRoute` | path `/notebook/:recipeId/:versionId/edit` (:160) | WIRED | desk only, per PHONE-01 |
| `Method.jsx` / `CreationSteps.jsx` | `StepReading` parts | import | WIRED | reading page, pen closed steps, Show changes |
| `CreationSteps.jsx` | `StepMoves.jsx` | `StepMoveButtons` (CreationSteps.jsx:276) | WIRED | |

### Data-Flow Trace (Level 4)

| Artifact | Data variable | Source | Real data | Status |
|----------|---------------|--------|-----------|--------|
| Created recipe's page and print | stored `version.method`, `rows[].portions` | `createRecipeWithVersion` writes `buildCreation` output; page and print read it back through the repository | yes (round-trip test, print check on stored recipes) | FLOWING |
| Edit editor | seed | `draftFromVersion(version, recipe, styles)` from the stored version | yes | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Phase 11 suites (10 files: creationSteps, firstVersion, creationSave, repository, sheet-code-created, creation-roundtrip, EditFlow, CreationFlow, RecipePage.edit, tabindex-scan) | `npx vitest run <files>` from `app/` | 10 files, 467 tests passed | PASS |
| Full suite (run by the orchestrator at this HEAD just before this refresh) | `npm --prefix app test` | 138 files, 4708 tests passed | PASS |
| Print check on a scratch build of HEAD | `npm --prefix app run build -- --outDir $TMPDIR/sprinkles-11v/dist`, then `PROBE_DIST=... node 11-print-check.mjs` | `32 PASS, 0 FAIL` | PASS |

I did not run `11-walk.mjs`. The phase directory's walk baselines are fingerprinted by Phase 12's report, and the walk is supplementary evidence only. Each truth above is carried by a passing named test and the print check. `git status` was unchanged after my runs.

### Probe Execution

No `scripts/*/tests/probe-*.sh` exists and none is declared in the plans. Not applicable.

### Requirements Coverage

Every ID in the 14 plans' `requirements:` frontmatter is in REQUIREMENTS.md, and REQUIREMENTS.md maps exactly these seven IDs to Phase 11. None is orphaned. All 14 plans have a SUMMARY. REQUIREMENTS.md now shows all seven as checked and `Complete` (lines 36-48, 124-133). The 11-13 summary carries `requirements-completed: []` because it is the checkpoint plan; the other plans cover every ID.

| Requirement | Source plans | Description | Status | Evidence |
|-------------|--------------|-------------|--------|----------|
| MAKE-07 | 11-02, 11-04, 11-06, 11-07, 11-13, 11-14 | Author steps and say which rows each uses and in what portions | SATISFIED | Truths 1, 6 |
| MAKE-10 | 11-03, 11-09, 11-11, 11-13 | Save creates recipe and first version in one step; a failed save leaves neither | SATISFIED | Truth 3; forced-failure test `repository.test.js:541` |
| MAKE-12 | 11-05, 11-13 | Created recipe prints as a bench sheet; code finds it after any edit | SATISFIED | Truth 5; print check; UAT 2 |
| STRUCT-01 | 11-02, 11-08, 11-10, 11-13 | Add and remove steps and rows on a first version; removal cleans up | SATISFIED | Truths 2, 4 |
| STRUCT-02 | 11-02, 11-08, 11-10, 11-13 | Move up and Move down by touch and keyboard | SATISFIED | Truth 2; iPad UAT 2 |
| STRUCT-03 | 11-02, 11-08, 11-10, 11-13 | Step number and row id never change on reorder | SATISFIED | `moveStep (STRUCT-03)` test |
| STRUCT-04 | 11-01, 11-03, 11-10, 11-12, 11-13 | Controls only on a first version with no batch and no child | SATISFIED | Truth 4 |

### Anti-Patterns Found

None blocking. A debt-marker grep (`TBD|FIXME|XXX`) over the phase's domain, store and UI files (including `StepMoves.jsx`, `Select.jsx`, `useKeptDraft.js`) returned only `XXXX-XXXX`, a Sheet-code format string at `repository.js:149`. No stub patterns in the files read.

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `app/src/ui/StepReading.jsx` | 11-21 | duplicated comment block (IN-05, open) | Info | none |

### Human Verification

`11-UAT.md` is `status: complete`, 3 of 3 passed (last updated 2026-11-15). Mark recorded: the export-first check (D-21), the iPad create, steps, Save, print and Edit check (D-20), and the board-departure decisions. These stand as evidence and are not re-raised. Nothing in this refresh falls outside what an automated check or a recorded UAT result covers, so no human item is open.

Phase 12's later redraws of the editor controls were checked by Phase 12's own UAT (6 passed, 0 issues, 93638c71) and are not claimed here as device-verified for Phase 11.

### Review Findings (advisory, not scored)

`11-REVIEW.md` reports 0 critical, 5 warnings and 6 info items. WR-01 and WR-02 are now `fixed` (see above). WR-03, WR-04 and WR-05 and six info items stay open; none contradicts a success criterion on the paths the proof covers. The three open warnings are listed under `advisory:`.

### Gaps Summary

No gaps. The goal is achieved at HEAD: authored steps with per-step row portions, add, remove and move with the stored-number and row-id invariants, a one-transaction Save with a forced-failure test, a first-version Edit window enforced identically by the page, the route and the store transaction, a stored Sheet code that survives edits, and the printed-method treatment on every screen surface. Later changes (Phase 12 control redraws, the shared Select, the desk-only gate below 724) changed how some controls look or where they appear, not what Phase 11 delivers.

---

_Verified: 2026-11-28T18:00:00Z_
_Verifier: Claude (gsd-verifier)_
