# The orchestrator's check of Fable's test review, 2026-12-29

`fable-review.md` is Fable 5.2's report, unchanged, on commit a88af9ed. `summary.tsv` has one line for each fault it planted, `mutate.mjs` is the harness and `eslint.experiment.config.js` the lint trial; the raw output stayed in the session's scratch folder.

Checked by reading:
- `RecipePage.test.jsx` has a test named "gives a recoverable storage failure without discarding the draft" that only compares a constant with its own words. True.
- `handleChangeDefect`, `handleToggleDeclaredDefect`, `handleChangeStepChange`, `handleClearAxisMark` and `handleUndoRemove` are named in no test file.
- 31 tracked test files stand in `phase-0-audit-2026-09-11/tmp/app`.
- The harness's records are there: 80 or so faults, each with the count of failing tests.

Changed since a88af9ed: quick 261229-cel added `app/tests/step-aside-wiring.test.js`, so section 7 item 3 is closed for the step aside (not for the seed switch), and quick 261229-caf added the tests of the send passes.

Not checked: the timings, the coverage figures, the lint trial, and the claims under "Unproven". `NotebookRedirects.jsx` is named in tests in a few places, so "no test" may be too strong; a broken redirect failing nothing is Fable's run.

Mark's decisions: `decide-tests-safe-clean-up`, `decide-release-check-budget`, `decide-old-reset-branch`. The CSS and markup pins (about 350 and 273 tests) stay until a browser check is shown to catch the same faults.
