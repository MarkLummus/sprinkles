---
phase: 09-the-library-and-the-stored-shapes-plus-the-two-places
verified: 2026-11-28T12:00:00Z
status: passed
score: 8/8 must-haves verified
covered_files:
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-01-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-01-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-02-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-02-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-03-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-03-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-04-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-04-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-05-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-05-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-06-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-06-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-07-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-07-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-08-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-08-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-09-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-09-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-10-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-10-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-11-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-11-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-12-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-12-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-13-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-13-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-14-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-14-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-15-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-15-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-16-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-16-SUMMARY.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-17-PLAN.md"
  - ".planning/phases/09-the-library-and-the-stored-shapes-plus-the-two-places/09-17-SUMMARY.md"
  - "app/src/data/library-decisions.js"
  - "app/src/data/library-seed-db.js"
  - "app/src/data/library.js"
  - "app/src/data/seed-catalog.js"
  - "app/src/data/seed-recipes.js"
  - "app/src/data/seed-sheet-codes.js"
  - "app/src/domain/batch.js"
  - "app/src/domain/catalog.js"
  - "app/src/domain/draft.js"
  - "app/src/domain/lineage.js"
  - "app/src/domain/newRecipe.js"
  - "app/src/domain/sheetCode.js"
  - "app/src/domain/versionRow.js"
  - "app/src/main.jsx"
  - "app/src/router.jsx"
  - "app/src/store/catalog.js"
  - "app/src/store/db.js"
  - "app/src/store/repository.js"
  - "app/src/store/seed.js"
  - "app/src/store/seedTables.js"
  - "app/src/store/transfer.js"
  - "app/src/styles/shell.css"
  - "app/src/ui/CatalogContext.jsx"
  - "app/src/ui/IngredientsPlace.jsx"
  - "app/src/ui/NotebookPlace.jsx"
  - "app/src/ui/RecipeList.jsx"
  - "app/src/ui/Select.jsx"
  - "app/src/ui/Shell.jsx"
  - "app/src/ui/useKeptDraft.js"
covered_digest: "v4:sha256:e7116f7d3bdaa4b1a990f70306401e1756c70db9ba99a95b9cd4d2877dd27b45"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 8/8
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 9: The library and the stored shapes, plus the two places - Verification Report

**Phase Goal:** While a reset is still free, every shape creation will store is settled: the reviewed ingredient library, with provenance, reaches every profile, and a recipe's own scale definitions, each carrying its kind, travel into the batches made from it. Beside them the two places open: the Ingredients place shows that library, read-only, and the Notebook place lists the recipes.
**Verified:** 2026-11-28 at HEAD 93638c71
**Status:** passed
**Re-verification:** Yes, refreshing the 2026-10-19 report (HEAD 4ef2f355), which went stale after Phases 10 to 12 and a run of quick fixes. Every truth was re-checked against the code as it is now.

The code review, security review, UI review and state machine audit on file in the phase directory stand. This refresh did not re-run them.

## What changed since the 2026-10-19 report

| Change | Source | Effect on Phase 9 |
|--------|--------|-------------------|
| The library grew by one entry, Mango nectar (86 reviewed entries, 112 in all, was 85 and 111) | 5ce3b0d2, Mark's request of 2026-10-27 | Truth 1 and the counts below read 112. The entry carries source and basis; the provenance and conflict gates still pass. |
| The Ingredients place's Name filter is a one-row textarea | 3e180f90 (bug-ipad-tab-lost-from-single-line-fields) | The place is still read-only and still filters by name and category. The old `09-places-check.mjs` selector `input.ink-field` no longer matches (see Behavioral Spot-Checks). |
| All native menus, the Category select included, go through the shared `app/src/ui/Select.jsx` | d2a2e862 | Still a native select, Tab order checked in the places run below. |
| The Notebook place gained a New recipe entry, a Resume row and a draft row | Phase 10 and later (`NotebookPlace.jsx` imports `NEW_RECIPE_PATH`, `saveDraft`) | Deliberate. Phase 9's roadmap Notes say "no creation editor until Phase 10, which adds the New recipe entry". See truth 5. |
| `lineage.js`, `newRecipe.js`, `draft.js`, `repository.js`, `useKeptDraft.js`, `Shell.jsx`, `RecipeList.jsx`, `router.jsx` grew with Phases 10 to 12 | Phase 10 to 12 plans and quick fixes | The Phase 9 contracts these files carry (stored Sheet code, `create` draft kind, `libraryId`, tables in the store file) were re-read and are tested; see the truths. |
| From batch menu field look in `notebook.css` | b1ee18e5, d4f1b6a5, da2d8301 | Outside Phase 9's files and truths. |

## Goal Achievement

### Observable Truths

| # | Truth (ROADMAP success criterion) | Status | Evidence |
|---|-----------------------------------|--------|----------|
| 1 | The library holds the dataset's entries beyond the 26, each with source and basis; the 26 keep their values; each of the seven conflicts is a recorded decision and a test fails on an unrecorded same-ingredient conflict; dairy lactose counts once | VERIFIED | Counted by import at HEAD: `library.js` 26 entries, `library-seed-db.js` 86, 112 merged (`store/seed.js` spreads the 26 last so none can be overwritten). Every one of the 86 has both `source` and `basis`. `library-decisions.js` and the `gateProblems` gate in `library-seed-db.test.js` (line 69) fail on a missing record, an omitted or extra differing field; those gate tests pass in the full run. The 26 are in `library.js`, which was not touched after the earlier field-by-field diff. The lactose tests pass. |
| 2 | A version-9 profile opens at version 10 with the larger library: cleared, reseeded, store reset, seeded recipes rewritten, proven from a stored v9 profile in real IndexedDB; the `create` draft kind persists; a test fails if a later upgrade deletes a store at version 10 or above | VERIFIED | `db.js:8` `DB_VERSION = 10`; the one destructive block is guarded `if (oldVersion > 0 && oldVersion < 10)` (`db.js:36`), so no later phase has widened it. I re-ran `09-upgrade-check.sh` (builds base `710a528` and HEAD in scratch, drives Playwright WebKit over a real IndexedDB): 17 PASS, 0 FAIL, including the reset to the 112-entry library, the four tables seeded, olive oil v1 storing `64JH-G408`, `/notebook` and `/ingredients` listing the seed, a reopen that leaves every store count unchanged, and a post-upgrade draft surviving a reopen. The ratchets in `db.test.js` and `tests/db-upgrade-10.test.js`, and the `create` draft tests, pass in the full run. |
| 3 | A row keeps the id of the library entry it came from through save, export and import, and changing that entry afterwards moves no stored figure | VERIFIED | `transfer.js:150-152` requires `libraryId` as an own key, null or a non-empty non-reserved string. Recomputed over the seed modules: 211 rows, 208 carry a `libraryId` that resolves to a library entry, 3 are `null` by design, 0 dangling, 0 missing the key. `library-link.test.js` (save, export/import, then a library change that moves no figure) passes. |
| 4 | A scale is stored as a definition carrying its kind; olive oil's Body and Oil are definitions in the seeded versions and its 2 Aug batch reads as before; a batch keeps its version's definitions through export, import and reopen | VERIFIED | Olive oil v1 (`olive-oil-ice-cream-v1`, code `64JH-G408`) `declaredAxes` read from the seed module: `body` and `oil`, each `{ key, name, low, high, kind: 'goldilocks', group: 'declared' }`. All 12 seeded batches carry a snapshot holding the four core scale definitions. `definition-roundtrip.test.js` passes. The places run reads the olive oil batch list at both widths with no failure. |
| 5 | The Ingredients place lists the library, read-only, with search by name and category; the Notebook place lists the recipes; neither starts a recipe or changes an entry | VERIFIED, with one later change | `IngredientsPlace.jsx` reaches the store only through `repository.listLibrary()`; its component test spies every write method and passes (`IngredientsPlace.test.jsx:546`). It is routed (`router.jsx`, `/ingredients`). The Notebook place lists the recipes (`getAll`, `getAllBatches`, `listRecipes`). Since Phase 10 it also offers New recipe, which starts a creation draft (`repository.saveDraft` in `NotebookPlace.jsx:144`). That is deliberate: Phase 9's roadmap Notes assign the entry to Phase 10, and `NotebookPlace.test.jsx` pins it. Phase 9's own surface, the list, holds. The library is still never written from either place. |
| 6 | Machines, styles with bands, core scales and problems are rows in store tables the app reads; no seed dataset is read from a code constant at run time; the 9-to-10 upgrade creates and seeds them | VERIFIED | The upgrade run reports the four tables seeded. `SEED_CATALOG` counts at HEAD: 1 machine, 4 styles, 6 scales, 4 problems. `store/seed.js` is the one importer of `data/*` seeds (`seed-data-scan.test.js` pins that and passes). `main.jsx` reads the tables and mounts `CatalogProvider`. |
| 7 | A version stores its Sheet code at creation (first version and every Next version), unique; no edit changes it; seeded versions keep today's codes | VERIFIED | `lineage.js:166` and `newRecipe.js:131` assign `codeFromVersionId(id)` once at creation. `repository.createVersion` refuses a version without a canonical code and `putVersionChecked` refuses a clash (`repository.js:145-150`). Over the seed modules: 19 versions, 19 codes, 19 distinct; the golden `64JH-G408` is olive oil v1 and the WebKit run confirms it after the reset. Tests `sheet-code-created.test.js`, `sheetCode.test.js`, `lineage.test.js` and the repository clash and two-tab cases pass. |
| 8 | The four tables travel in the store file with the library: validator checks them, store file version changes, an export imports into a fresh profile and restores them | VERIFIED | `transfer.js:63` `STORE_SCHEMA_VERSION = 9`. `validateStoreFile` runs the `SEED_TABLES` validators over each table (`transfer.js:730`). `seed-tables-transfer.test.js` (fresh-profile restore, schema-8 refusal, five-core refusal) passes in the full run. |

**Score:** 8/8 truths verified. 0 present-but-behavior-unverified: the state-transition truths (2, 4, 7) each have a passing behavioral test, and truth 2 also has the real-IndexedDB WebKit run.

### Coincidental-reliance advisory

None. The upgrade proof builds the old profile from the base commit's own build, so its precondition is declared, not incidental.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/src/data/library-seed-db.js` | Reviewed entries with provenance | VERIFIED | 86 entries, all with source and basis; imported by `store/seed.js` |
| `app/src/data/library-decisions.js` | One decision per same pair | VERIFIED | Gate in `library-seed-db.test.js` |
| `app/src/data/seed-catalog.js` | Seed rows for the four tables | VERIFIED | 1 / 4 / 6 / 4 |
| `app/src/data/seed-sheet-codes.js` | 19 stored codes | VERIFIED | 19 distinct on the seeded versions |
| `app/src/store/{db,seed,seedTables,catalog,repository,transfer}.js` | v10 upgrade, tables, file schema 9 | VERIFIED | |
| `app/src/domain/{batch,draft,catalog,sheetCode,lineage,newRecipe,versionRow}.js` | Snapshot, create draft, code, definitions | VERIFIED | |
| `app/src/ui/{IngredientsPlace,NotebookPlace,CatalogContext,Select}.jsx`, `router.jsx`, `main.jsx` | Places and boot | VERIFIED | Wired; data flows from the store |
| `.planning/phases/09-*/09-{places-check,upgrade-check,dist-guard,walk}*` | Phase evidence | `09-upgrade-check` VERIFIED; `09-places-check.mjs` STALE selector | See spot-checks |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| `main.jsx` | tables | `seedIfEmpty`, `readSeedTables`, validation, `CatalogProvider` | WIRED |
| `store/seed.js` | `data/*` | the one importer of seed data (`seed-data-scan.test.js`) | WIRED |
| record pen | `createBatch` | `catalog` from `useCatalog` | WIRED |
| `useKeptDraft` | `drafts` store | `create` kind restore and persist | WIRED |
| `router.jsx` | places | `/notebook`, `/ingredients` | WIRED |
| `Shell.jsx` import | `importStore`, `reloadCatalog` | `Shell.jsx:530` onward | WIRED |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Real data | Status |
|----------|---------------|--------|-----------|--------|
| `IngredientsPlace` | `records` | `repository.listLibrary()` over IndexedDB | 112 rows in WebKit | FLOWING |
| `NotebookPlace` | `data` | `getAll`, `getAllBatches`, `listRecipes` | 8 rows in WebKit | FLOWING |
| Record pen scales and problems | `catalog` | `loadCatalog` over four tables | 6 scales, 4 problems | FLOWING |

### Behavioral Spot-Checks and Probe Execution

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Full suite (run once) | `npm --prefix app test` | 138 files, 4708 tests pass | PASS |
| Places at the larger library, WebKit, coarse pointer, 1366 and 393 | scratch copy of `09-places-check.mjs --library current` against a scratch build of HEAD (see note) | 54 PASS, 0 FAIL: 8 Notebook rows, 112 library rows and count line, closed rows 69 at 1366 and inside the 393 range, Name and Category 44 tall, Tab from Name reaches the select, "milk" narrows to 17 of 112, Clear filters 78.6 by 44 | PASS |
| 9 to 10 reset in WebKit with reopen | `sh 09-upgrade-check.sh` (scratch builds, base worktree removed after) | 17 PASS, 0 FAIL | PASS |
| Seed data counts and links | node over `library.js`, `library-seed-db.js`, `seed-recipes.js`, `seed-catalog.js` | 26 + 86 = 112; 8 recipes, 19 versions with 19 distinct codes, 12 batches each with four core scales in the snapshot; 208 of 211 rows linked, 3 null, 0 dangling; olive oil `declaredAxes` are definitions with kind | PASS |
| Dist guard | `09-dist-guard.sh check` | Not run. It guards `app/dist` between the automated plans and Mark's device build, which Mark made and walked in UAT; the guard cannot say anything useful now. | SKIPPED |

**Note on `09-places-check.mjs`.** The committed script now crashes at its Name field check, because `3e180f90` turned the Name filter into a textarea and the script still selects `input.ink-field`. It is a stale probe, not an app defect: a scratch copy (in the session scratchpad, not in the repo) with `textarea.ink-field` and absolute paths passes 54 of 54. The committed script is left unchanged under this refresh's write limits; changing `input.ink-field` to `textarea.ink-field` on its Name selectors would fix it.

### Requirements Coverage

Every requirement ID in the 17 plans' `requirements:` fields appears in REQUIREMENTS.md, and every one of the ten IDs REQUIREMENTS.md maps to Phase 9 is claimed by at least one plan. No orphans. REQUIREMENTS.md now shows all ten as checked and `Complete` (lines 19-28 and 112-136).

| Requirement | Source plans | Status | Evidence |
|-------------|--------------|--------|----------|
| LIB-04 | 09-01, 09-07 | SATISFIED | Truth 1: 86 new entries with provenance |
| LIB-05 | 09-01, 09-07 | SATISFIED | Truth 1: decisions file and gate |
| LIB-06 | 09-04, 09-05, 09-08, 09-09, 09-16, 09-17 | SATISFIED | Truth 2: WebKit 17/17 |
| LIB-07 | 09-01, 09-07 | SATISFIED | Truth 1: lactose counted once |
| LIB-08 | 09-05 | SATISFIED | Truth 3 |
| LIB-09 | 09-09, 09-10, 09-11, 09-12, 09-15 | SATISFIED | Truths 6 and 8 |
| CODE-01 | 09-02, 09-06, 09-10 | SATISFIED | Truth 7 |
| TASTE-03 | 09-04, 09-08, 09-11, 09-13, 09-14, 09-15 | SATISFIED | Truth 4 |
| PLACE-01 | 09-03, 09-16, 09-17 | SATISFIED | Truth 5 |
| PLACE-02 | 09-03, 09-16, 09-17 | SATISFIED | Truth 5 |

### Anti-Patterns Found

Scanned every file in `covered_files` for `TBD`, `FIXME`, `XXX` and `dangerouslySetInnerHTML`. The only `XXX` hits are the `XXXX-XXXX` Sheet code format in comments and error messages, not debt markers. The only `dangerouslySetInnerHTML` hit under `app/src` outside tests is a comment in `RecipeList.jsx:204` saying notes render as text. The tabindex and token conventions are enforced by tests in the green full run.

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `app/src/ui/Shell.jsx` | ~530 | `importStore` awaited with no try/catch; `scanForUnsafeKeys` recurses without a bound (review WR-01, open) | Warning | A pathologically nested file throws and the Import panel shows nothing. No data loss; no success criterion names it |
| `app/src/ui/IngredientsPlace.jsx` | 158-222 | `IngredientsList` is not keyed, so category state is not reset when an import removes the selected category (WR-02, open) | Warning | Select reads "All" while the list stays filtered until Clear filters. Edge case after an import only |
| various | | IN-01 to IN-05 (open) | Info | Listed in `09-REVIEW.md` |

All seven review findings are still recorded `open` in `09-REVIEW-DISPOSITION.md`, awaiting Mark's triage. None contradicts a success criterion.

### Human Verification Required

None. `09-UAT.md` (status complete, 3 of 3 passed, 0 issues) records Mark passing the iPad walk of both places and the reset store (`check-p9-places-and-reset-on-ipad`, 2026-10-19), choosing `any-milk-solids` for the lactose line (built in 55891a98), and approving the new lines and the recovery page as rendered. Those are the only device-verified items; nothing built since is claimed device-verified here. The later Notebook and Ingredients changes (the textarea Name filter, the shared select) belong to their own quick tasks and their own checks.

### Gaps Summary

No gaps. All eight success criteria hold in the code at HEAD 93638c71. The phase's own checks reproduce: places 54/54 (with the stale selector corrected in a scratch copy), WebKit upgrade 17/17, full suite 4708/4708. The seeded-data claims recompute from the modules. Open items outside the goal: triage of WR-01 and WR-02, and the stale `input.ink-field` selector in `09-places-check.mjs`.

---

_Verified: 2026-11-28_
_Verifier: Claude (gsd-verifier)_
