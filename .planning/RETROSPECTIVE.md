# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v1 — Develop the next olive oil recipe

**Shipped:** 2026-10-13
**Phases:** 14 (Phases 1 to 4 and ten inserted phases) | **Plans:** 120 | **Sessions:** not counted

### What Was Built
- The churned olive oil recipe readable in the app with its balance figures, the 2 Aug batch recorded as what actually happened, and a version 2 developed against it without disturbing the first.
- A printed bench sheet with blank batch and tasting logs, a short code that finds the same version again, and drafts that survive a closed tab.
- A design layer in code (the App and Sheet token sets, the hand), recipe and Sheet separated in the store, per-step shared ingredients, and "Before you start" as its own Sheet section.
- 23 of 23 requirements satisfied; 2,536 tests passing at close.

### What Worked
- Framework-free domain modules and the repository seam: structure changes (portions, the recipe and Sheet split, drafts) landed without domain rewrites, and the domain suite stayed provable under the node environment.
- Mark's List as the single place for human checks, decisions and bugs, with one device check at a time on the iPad.
- Measuring the real app in WebKit and Chromium before trusting CSS reasoning.

### What Was Inefficient
- The roadmap stopped forecasting: four planned phases became fourteen through insertions, and Phase 03.5 alone took 31 plans.
- Review dispositions and verification reports went stale. At close, 12 phase verifications were stale, and 03.6's review disposition still listed four findings as open that quick tasks had fixed the same week. The audit nearly carried them as debt.
- 33 debug session files were never closed, so the close audit raised 41 open items that were mostly history.
- `RecipePage.jsx` grew to 2,683 lines holding two workflows.

### Patterns Established
- Domain math in framework-free modules; every store access through the repository seam.
- Sketch HTML as the structural authority; conformance is measured side by side in a browser, never argued from prose.
- Decisions as radio-button rows on Mark's List; device checks walked in WebKit before they are handed over.

### Key Lessons
1. Check the code before treating a review disposition as open work. The file can be older than the fix.
2. Close a debug session or a quick task when its fix lands; otherwise every milestone close re-reads them.
3. Refactor the shared editor before building the feature that needs two uses of it (creation and editing).
4. Say "reset on a version bump" and when it ends in plain words; here it ends when a recipe can be created from scratch, not when a milestone closes.

### Cost Observations
- Model mix: not measured
- Sessions: not counted
- Notable: the close audit's largest cost was re-establishing which open items were real.

## Milestone: v1.1 — Groundwork for creation

**Shipped:** 2026-10-15
**Phases:** 3 (Phases 5 to 7) | **Plans:** 12 | **Sessions:** not counted

### What Was Built
- `RecipePage`'s draft logic as pure `domain/` operations behind `usePenDraft` and `useRecordDraft`, proved against a 94-snapshot WebKit walk recorded before any code moved.
- The ingredient library as an IndexedDB store (database version 9) behind the repository seam, seeded, exported and imported with the other stores in one transaction.
- `createRecipe`, `nextStepKey` and `rowFromLibraryRecord`: framework-free, tested under node, called by no screen yet.
- 10 of 10 requirements satisfied; 2,932 tests passing at close.

### What Worked
- Recording a before-walk of the built app first, then comparing after: "the maker sees no change" became a MATCH instead of a claim.
- Small phases with one audit trail each: the milestone took two days from the first walk to the last verification.
- The integration checker confirmed the cross-phase seams (record shape, step-key rules, import check) without finding a broken path.

### What Was Inefficient
- Phase 6's verification went stale again: a Phase 7 quick task changed `store/transfer.js`, which Phase 6 covers, and the close ran as override_closeout for it.
- `RecipePage.jsx` is still 1,837 lines. The draft logic left, but the loading effects and the regions stayed.
- Two quick-task summaries had frontmatter that was not valid YAML, which blocked the close-out acknowledge until quoted.

### Patterns Established
- A source test pins a shell's shape (no draft setter, resets written once, domain modules pure) so a split cannot drift back.
- A phase's primitives land behind tests before any screen calls them; the unused-export list is expected debt, not an orphan.

### Key Lessons
1. A quick task that edits a finished phase's covered files should re-run that phase's verifier, or the close pays for it.
2. Quote flow-sequence and colon-bearing frontmatter values when writing summaries; the close tooling refuses to parse them.
3. Wait for the second consumer before the next split: extract the loader hook when v2 creation needs a page with no loaded version.

### Cost Observations
- Model mix: not measured
- Sessions: not counted
- Notable: the close audit surfaced 6 open items, all history or v2 material.

## Milestone: v2.0 — Recipe creation

**Shipped:** 2026-11-28
**Phases:** 5 (Phases 8 to 12) | **Plans:** 65 | **Sessions:** not counted

### What Was Built
- `RecipePage` as a route shell over eight job modules, so the creation editor mounts the same Sheet the recipe page reads.
- The reviewed ingredient library (112 entries, with provenance) and every stored shape creation needs, settled in one reset at database version 10; the Ingredients and Notebook places.
- The creation editor from a blank name to Save: rows from the library with live figures, a style and its bands, a recipe's own scales and problems, Instructions steps with structure edits by keyboard-reachable Move buttons.
- The whole loop on a created recipe: batch, reading, printed logs, export and import, checked on the iPad and on paper.
- 33 of 33 requirements satisfied; 4,708 tests passing at close; 191 quick tasks alongside the 65 plans.

### What Worked
- Settling every stored shape in Phase 9 while a reset was still free; Phase 11's first Save then closed the window with nothing to migrate.
- Design gates before build: each new surface was drawn on the canvas and snapshotted into a sketch before a plan cited it.
- Mark's List as the one place for decisions, device checks and bugs; device checks written one numbered step per line.
- Probe pages on the device for behaviour no engine reproduces: the iPad's lost Tab was pinned from a key log, not from reasoning.

### What Was Inefficient
- All five verifications were stale at the close. Quick tasks kept changing covered files after each phase finished, the lesson v1.1 already recorded; the refresh was left to the end by choice and cost five verifier runs.
- The iPad's lost Tab on native menus sat for four weeks: only inputs were probed in November, and nobody Tab-walked Setup on the device until the Phase 12 check.
- A control's look came from where it sat. The From batch menu took the wrong look silently and needed three fixes in a day; a sweep then found 35 placement-dependent rules.
- A device check assumed data made on one device shows on another. It cannot: each device has its own store. Phone work stopped there.
- At the close, a question was put to Mark about a command (validate-phase) before checking it could run; it was switched off in config.
- Boards generated from the build's own stylesheets agreed with the build by copying it, so "the board draws it" did not mean a decision had chosen it.

### Patterns Established
- Shared components carry platform workarounds, with a scan test that fails the build on a raw control (`Button`, `Checkbox`, `Radio`, `Select`).
- Single-line text fields are one-row textareas; a native menu keeps its `select` and parks focus beside it on the iPad.
- A verifier refresh runs with write limits: only its own report, no in-place walk or board scripts, because other reports fingerprint those files.
- Scratch builds for every measurement; `app/dist` and the preview port belong to Mark.

### Key Lessons
1. Tab-walk every new kind of native control on the device, onto it and off it, before a phase is called done. An engine pass proves nothing there.
2. Give each control its look in the component, not by its container. Planned as a phase after v2.0.
3. Do not write a check, or plan a phone job, that needs data shared between devices until central storage exists.
4. Check that a command can run under the current config before offering it as a choice.
5. Refresh verification once, when no more app changes are expected, and say up front everything the refresh runs.

### Cost Observations
- Model mix: not measured
- Sessions: not counted
- Notable: the close audit surfaced 4 open items (3 todos, 1 quick task with no summary), all acknowledged; 39 carried from earlier closes.

## Cross-Milestone Trends

| Milestone | Phases | Plans | Inserted phases | Stale verifications at close |
|-----------|--------|-------|-----------------|------------------------------|
| v1 | 14 | 120 | 10 | 12 |
| v1.1 | 3 | 12 | 0 | 1 |
| v2.0 | 5 | 65 | 0 | 5 |
