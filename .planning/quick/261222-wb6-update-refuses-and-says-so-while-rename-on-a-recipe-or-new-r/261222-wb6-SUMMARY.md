---
phase: quick-261222-wb6
plan: 01
subsystem: offline-update
tags: [update, service-worker, forms, webkit]
requires: []
provides:
  - "useHoldUpdate(line) and updateHeldLine() in app/src/ui/shellUpdate.js: a form stops Update while it holds typed text"
affects: [Shell Update press, RecipeBand Rename, Notebook New recipe]
key-files:
  created:
    - .planning/quick/261222-wb6-update-refuses-and-says-so-while-rename-on-a-recipe-or-new-r/261222-wb6-forms-walk.mjs
  modified:
    - app/src/ui/shellUpdate.js
    - app/src/ui/useNewBuild.js
    - app/src/ui/Shell.jsx
    - app/src/ui/RecipeBand.jsx
    - app/src/ui/NotebookPlace.jsx
    - app/src/ui/Shell.update.test.jsx
key-decisions:
  - "Update's existing refusal sentence speaks of another tab, so Rename and New recipe each have their own"
  - "A hold is a module-level set read by the flush handed to takeNewBuild, so it is checked before the takeover and again before the reload"
requirements-completed: [bug-update-discards-rename-and-new-recipe-text]
duration: about 5min
completed: 2026-12-22
status: complete
actuals:
  tokens: 6200
  tasks: 2
  commits: 3
commits: 3
plan_head_before: a7c4cef69626b0bb81b3e4e073b506220358c279
plan_head_after: b7e989972d1acfeeae324a5cbc8a032293e53047
---

# Quick 261222-wb6: Update refuses while Rename or New recipe holds text

Update now reloads nothing while Rename has a changed name or description, or New recipe has a typed name. The page notice says what to do, and Update works on the next press once the form is closed.

## Commits

| Commit | What |
|--------|------|
| b4955d9e | test: the eight tests, five failing |
| c14c7021 | fix: the hold, the two sentences, one check in the Update press |
| b7e98997 | test: the WebKit walk of both forms |

## Results

| Gate | Result |
|------|--------|
| Red, before the fix (`update-form-text`) | 5 failed, none passed, each on the missing notice |
| `update-form-open`, before the fix | 3 passed |
| Shell.update.test.jsx after the fix | 26 passed (18 existing, unedited, and 8 new) |
| Forms walk on the old build | WALK FAIL 11 lines: both forms reloaded and lost the text |
| Forms walk on the new build | WALK PASS 17 checks |
| Six pens walk on the new build | WALK PASS 6 checks |
| Full suite | 216 files, 7309 passed, none failed |
| Build with `SPRINKLES_CENTRAL=on` | passed |

The plan's mutation for the pens guard (`flushForUpdate` answering true without `flushAllKeptDrafts`) was also run, on a scratch copy of `app/`: the pens walk ended WALK FAIL 12 lines, so the guard can fail.

All builds went to `$TMPDIR/sprinkles-wb6/`. `app/dist`, port 4173 and `app/node_modules` were not touched. No wrangler, workerd or Playwright process was left running.

## Deviations from Plan

None in the app. Two small additions in the walk: it waits for an earlier notice to clear before each refused press (so a leftover sentence cannot pass), and it has two extra checks (the other tab's Update does not reload this one; This device is reached with no reload).

The install step was skipped, as this run was in the primary checkout. Commit trailers name Claude Sonnet 5.6, the model that did the work, not the Opus 5.6 line in the brief.

## Known Stubs

None.

## For Mark

The words are Claude's:

- Rename: "Save or cancel your changes to {recipe name} before updating."
- New recipe: "Start or cancel the new recipe before updating."

Update's existing sentence was not reused because it speaks of another tab.

Not fixed: when another tab opens a build with a newer database version, this tab reloads by itself, and text in Rename or New recipe is lost with no message.

## Deferred Human Verification

Checked in Playwright WebKit and jsdom only; nothing is verified on a device. The iPad has to confirm a real tap on Update beside an open form, including what the keyboard and the field do on that tap. It needs a build deployed after the one that carries this fix, so that Update shows.

1. On the iPad, open a recipe on sprinkl.es, press Rename and add a word to the name.
2. When Update stands in the bar, press it. Expect: the notice names the recipe, and the word is still there.
3. Press Cancel, then Update. Expect: the page reloads and Update is gone.

No Mark's List row was written. The orchestrator closes bug-update-discards-rename-and-new-recipe-text and places the check.

## Self-Check: PASSED

The walk file and the six changed app files exist, and b4955d9e, c14c7021 and b7e98997 are on main. STATE.md and ROADMAP.md were not updated; SUMMARY.md and PLAN.md are left uncommitted for the coordinator. Nothing was pushed or deployed.
