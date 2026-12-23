---
phase: quick-261222-wb6
verified: 2026-12-23T04:38:36Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - ".planning/quick/261222-wb6-update-refuses-and-says-so-while-rename-on-a-recipe-or-new-r/261222-wb6-PLAN.md"
  - ".planning/quick/261222-wb6-update-refuses-and-says-so-while-rename-on-a-recipe-or-new-r/261222-wb6-SUMMARY.md"
  - ".planning/quick/261222-wb6-update-refuses-and-says-so-while-rename-on-a-recipe-or-new-r/261222-wb6-forms-walk.mjs"
  - "app/src/ui/NotebookPlace.jsx"
  - "app/src/ui/RecipeBand.jsx"
  - "app/src/ui/Shell.jsx"
  - "app/src/ui/Shell.update.test.jsx"
  - "app/src/ui/shellUpdate.js"
  - "app/src/ui/useNewBuild.js"
covered_digest: "v4:sha256:1a367c38b3568a36a68ee98be50c50e18da23cc44578b8cbd8bb91a6d1c62dd9"
behavior_unverified: 0
overrides_applied: 0
---

# Quick 261222-wb6: Verification Report

**Goal:** Update refuses, and says so, while Rename on a recipe or New recipe on the Notebook holds unsaved text.
**Status:** passed
**Re-verification:** No

Checked at b7e98997, in a local clone in the scratch folder with `app/node_modules` linked (removed afterwards). A plain `git archive` failed 4 tests and the walk for lack of git history, so a clone was used.

## Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Rename with a changed name or description refuses, naming the saved recipe | VERIFIED | `RecipeBand.jsx:39-42` compares both fields with the recipe the form was filled from. Named tests and the WebKit walk pass |
| 2 | New recipe with a typed name refuses with its sentence | VERIFIED | `NotebookPlace.jsx:196`. Named test and walk pass |
| 3 | After a refusal: text stays, Update at rest, no takeover, no focus moved | VERIFIED | Walk "Rename, mouse", "Rename, keyboard", "New recipe, mouse"; `expectRefused` in the tests. Text typed during a takeover also keeps the page (T5) |
| 4 | Unchanged or empty forms do not hold; save, start, cancel or leaving releases | VERIFIED | Tests T1-T3, T6-T8, walk "saved", "started", "This device", and four extra probes below |
| 5 | Bar Update and a page's own Update refuse alike, once | VERIFIED | `Shell.jsx:625-628` is the only caller of `take()`; T4 passes |
| 6 | Pen kept drafts are written as before, their sentence unchanged | VERIFIED | `flushForUpdate` runs `flushAllKeptDrafts()` first; pens walk WALK PASS 6 checks; `UPDATE_REFUSED_STATUS` unchanged |

**Score:** 6/6

## Artifacts and Links

All exist, are substantive and are wired: `shellUpdate.js` (`useHoldUpdate`, `updateHeldLine`, both sentences) is imported by `RecipeBand.jsx`, `NotebookPlace.jsx`, `useNewBuild.js` and `Shell.jsx`; `newBuild.js` calls the flush both before the takeover and before the reload.

## Checks Run

| Check | Result |
|-------|--------|
| Full suite | 216 files, 7309 passed |
| Build with `SPRINKLES_CENTRAL=on` | passed |
| Forms walk, build without the fix (b4955d9e) | WALK FAIL 11 lines, both forms lost their text |
| Forms walk, build with the fix | WALK PASS 17 checks |
| Pens walk | WALK PASS 6 checks |
| Probe: Save rejects, then Cancel | held, then released |
| Probe: Save lands, Rename reopened unchanged | not held |
| Probe: changed form unmounted, StrictMode | released |
| Probe: both forms held, one cancelled | still held |
| Mutation: hold never released | 7 tests fail |
| Mutation: press ignores holds | 5 tests fail |

No hold that stays after the form is gone was found: each hold is an effect with a cleanup. No debt markers were added.

## Requirements

`bug-update-discards-rename-and-new-recipe-text`: SATISFIED.

## Notes (none blocks the goal)

- **Words for Mark.** "Save or cancel your changes to {recipe name} before updating." and "Start or cancel the new recipe before updating." The second names Start, not Save, because that form has no Save.
- **A typed name the page no longer shows is not held.** If Start finds a creation already kept (made in another tab), the kept row takes the entry's place (`NotebookPlace.jsx:148-151`) and a later Update drops the typed name. This is the plan's decision: the entry has no Start or Cancel then, so a refusal would have no way out.
- **Another reload loses the text.** When another tab opens a build with a newer database version, this tab reloads by itself (`main.jsx`, `beforeStepAside`). It is not an Update press and is unchanged; the SUMMARY reports it.
- **Device look.** Checked in jsdom and Playwright WebKit only. A real tap on Update beside an open form on the iPad would add confidence; the steps are in the SUMMARY's Deferred Human Verification.

---

_Verifier: Claude (gsd-verifier)_
