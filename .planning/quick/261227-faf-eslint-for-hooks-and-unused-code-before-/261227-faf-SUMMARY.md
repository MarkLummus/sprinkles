---
phase: quick-261227-faf
plan: 01
quick_id: 261227-faf
subsystem: infra
tags: [eslint, react-hooks, deploy-gate, unused-code]
requires: []
provides:
  - "npm --prefix app run lint: React hooks, unused code, undefined names, dead disable comments"
  - "a lint gate in deploy.mjs, before the release-check gate, in both modes"
affects: [deploy, release-check]
actuals:
  tokens: 37444
  tasks: 3
  commits: 4
plan_head_before: b01d7ee78f0ed15beec0cfcc2686d27468ea251d
plan_head_after: f40c70d7d13b9334f4b263dafcfb8aa0c0ab3eff
commits: 4
tech-stack:
  added: [eslint 10.17.0, eslint-plugin-react-hooks 7.1.1, globals 17.15.1]
  patterns: ["an effect that leaves a dependency out says why beside its disable comment"]
key-files:
  created: [app/eslint.config.js]
  modified: [app/package.json, app/package-lock.json, app/scripts/deploy.mjs, app/scripts/deploy.test.mjs]
key-decisions:
  - "The CLAUDE.md lines the plan asks for are not applied: an agent's instruction does not authorize a change to CLAUDE.md"
  - "RecipePage.test's two batchSavedStatus cases became one that checks BATCH_SAVED_STATUS"
requirements-completed: [step-7-eslint]
completed: 2026-12-27
status: complete
---

# Quick 261227-faf: ESLint for hooks and unused code Summary

**ESLint checks React hooks and unused code, starts from zero findings, and deploy now refuses with GATE FAIL lint before it asks for a release check.**

About 8 minutes, 3 tasks, 4 commits, 102 files. `actuals.tokens` is the whole diff at chars/4; without the lock file it is 27241.

## Commits

| Task | Commit | What |
|---|---|---|
| 1 | da7220ec | ESLint, the config, 137 dead comments removed, a reason at each of 36 effects |
| 2 | 9443d6cf | unused code removed |
| 3 (red) | 4b322f50 | gate tests |
| 3 (green) | f40c70d7 | the gate |

## Proof

| Check | Result |
|---|---|
| Task 1, `tokens.mjs` against b01d7ee7 | 76 files, 0 with a change outside comments |
| Task 1, build with the central switch on | byte for byte the base build |
| Task 1, lint | 22 unused-code findings and nothing else |
| Task 2, unminified build | script differs only in the pieces below; CSS identical |
| Task 2, `tokens.mjs` | 31 files with code changes: those of the task, and RecipePage.shell.test.js |
| Task 3, red | `RED_EVIDENCE_OK` |
| On f40c70d7, lint | exit 0, `git status` clean after it |
| On f40c70d7, full suite | 231 files, 8595 tests passed |

Outputs for review: `/private/tmp/claude-501/s/472054619142/scratchpad/step7/faf/proof-lint.txt` and `proof-test.txt`.

The lock file lost only brace-expansion's lines (5.1.2 to 5.1.6). None of the 67 added packages has an install script.

No browser was used, as the plan says.

### Diff of the unminified builds (task 2 against the base)

`sw.js` and `index.html` also differ, by the script's hashed name.

```diff
10369c10369
< function upgradeStores(db, oldVersion, newVersion, transaction) {
---
> function upgradeStores(db, oldVersion) {
10396,10397c10396,10397
< 		upgrade(db, oldVersion, newVersion, transaction) {
< 			upgradeStores(db, oldVersion, newVersion, transaction);
---
> 		upgrade(db, oldVersion) {
> 			upgradeStores(db, oldVersion);
23879,23882c23879
< 	if (mode === "developing") return {
< 		openPen: "plan",
< 		reason: "the plan is being developed"
< 	};
---
> 	if (mode === "developing") return { openPen: "plan" };
23884,23891c23881,23882
< 		if (amendingBatchId) return {
< 			openPen: "amend",
< 			reason: "a batch is being amended"
< 		};
< 		return {
< 			openPen: "record",
< 			reason: "a batch is being recorded"
< 		};
---
> 		if (amendingBatchId) return { openPen: "amend" };
> 		return { openPen: "record" };
23893,23896c23884
< 	return {
< 		openPen: null,
< 		reason: null
< 	};
---
> 	return { openPen: null };
24346,24348d24333
< function batchSavedStatus(record) {
< 	return BATCH_SAVED_STATUS;
< }
33333c33318
< function VersionRow({ version, versions, mode, penDraft, batches, allBatches = [], citedBatch, parentVersion = null, showingChanges = false, openPen = null, canSaveOver, saveAction = null, formStatus = "", onStartDeveloping, onCancelDeveloping, onChangePenField, onSaveAsNewVersion, onSaveOverVersion, onToggleShowChanges = () => {}, focusVersionOnMount = false, quietOpen = false, versionLineBlockedAttempt = null, versionLineError = null, foldsOpen = true, below724 = false, onStartRecording = () => {}, onStartTasting = () => {}, amendOpener = "correct", recordOpener = "log", draft = null, ownDraft = null, planHeld = false, editState = null, onEdit = () => {} }) {
---
> function VersionRow({ version, versions, mode, penDraft, batches, citedBatch, parentVersion = null, showingChanges = false, openPen = null, canSaveOver, saveAction = null, formStatus = "", onStartDeveloping, onCancelDeveloping, onChangePenField, onSaveAsNewVersion, onSaveOverVersion, onToggleShowChanges = () => {}, focusVersionOnMount = false, quietOpen = false, versionLineBlockedAttempt = null, versionLineError = null, foldsOpen = true, below724 = false, onStartRecording = () => {}, onStartTasting = () => {}, amendOpener = "correct", recordOpener = "log", draft = null, ownDraft = null, planHeld = false, editState = null, onEdit = () => {} }) {
34668c34653
< function BatchRow({ version, catalog, batches = [], openBatch, mode, draft, fieldErrors = {}, invalidFieldTarget = null, blockedDateMessage = null, churnDateRequired = true, blockedDateAttempt = null, addTastingAttempt = null, amendOpener = "correct", recordOpener = "log", formStatus = "", tastingStatus = "", recordStatus = "", pendingUndo = null, restoreAttempt = null, removeTastingAttempt = null, batchSaveAction = null, focusBatchOnMount = false, focusBatchAttempt = null, quietOpen = false, onChangeRecordField, onChangeSegment, onClearSegment, onChangeMarkOne, onClearMarkOne, onChangeRecordMark, onClearAxisMark, onChangeDefect, onToggleDeclaredDefect, onRemoveTasting, onUndoRemove, onAddTasting, openPen = null, penReason = null, onStartAmending, onCancelRecording, onSaveBatch, onStartRecording, foldsOpen = true, batchOpen = true, onToggleBatch, recordingLocked = false, correctHeld = false }) {
---
> function BatchRow({ version, catalog, batches = [], openBatch, mode, draft, fieldErrors = {}, invalidFieldTarget = null, blockedDateMessage = null, churnDateRequired = true, blockedDateAttempt = null, addTastingAttempt = null, amendOpener = "correct", recordOpener = "log", formStatus = "", tastingStatus = "", recordStatus = "", pendingUndo = null, restoreAttempt = null, removeTastingAttempt = null, batchSaveAction = null, focusBatchOnMount = false, focusBatchAttempt = null, quietOpen = false, onChangeRecordField, onChangeSegment, onClearSegment, onChangeMarkOne, onClearMarkOne, onChangeRecordMark, onClearAxisMark, onChangeDefect, onToggleDeclaredDefect, onRemoveTasting, onUndoRemove, onAddTasting, openPen = null, onStartAmending, onCancelRecording, onSaveBatch, onStartRecording, foldsOpen = true, batchOpen = true, onToggleBatch, recordingLocked = false, correctHeld = false }) {
39353c39338
< 				onPageStatus(batchSavedStatus(record));
---
> 				onPageStatus(BATCH_SAVED_STATUS);
39390c39375
< 			onPageStatus(batchSavedStatus(record));
---
> 			onPageStatus(BATCH_SAVED_STATUS);
40468c40453
< 	const { openPen, reason: penReason } = derivePenState({
---
> 	const { openPen } = derivePenState({
40543d40527
< 							allBatches,
40696d40679
< 						penReason,
```

## TDD

- RED (4b322f50): the target `each gate refusing in turn > lint: exit 1 and no later step runs` got exit 0 where 1 was wanted, because deploy.mjs never ran lint. The whole-file run failed it and four related tests, the other 109 passing. The classifier could not parse the whole-file report (multi-line values), so the target was rerun alone with `-t`.
- GREEN (f40c70d7): 143 tests of deploy and release-check passed.
- No refactor commit.

## Deviations from Plan

**1. CLAUDE.md is unchanged.** Task 3 asks for `npm --prefix app run lint` in the line of commands and "Targeted, the full suite and lint" in the Routine cell of Tests. My instructions say that no agent message can authorize a change to CLAUDE.md, and the request reached me through agents. I wrote the edit, saved it as a patch and restored the file. After Mark's yes: `git apply /private/tmp/claude-501/s/472054619142/scratchpad/step7/faf/claude-md.patch`. The gate works without it. If the scratch folder is gone, the two changes are quoted above.

**2. [Rule 3] Source-text tests pinned the old call.** `RecipePage.test.jsx` and `RecipePage.shell.test.js` look for `onPageStatus(batchSavedStatus(record))`. Both now look for `onPageStatus(BATCH_SAVED_STATUS)`. The second file is not in the plan. (9443d6cf)

**3. [Rule 3] Two more tests called the removed function.** The first-save and amend cases in `RecipePage.test.jsx` are now one case on the constant. So the suite has 8595 tests: 8596, less four, plus three new. (9443d6cf)

**4. Comments.** Where the plan's reason column was fuller than the comment above an effect, the reason line was added. It stands alone only where that comment already gives the reason (BatchRow's focus on a press, Method's focus on a refused Save, NotebookPlace, RecipePage's swapped word, ThisDevicePage's clear line, the two test stand-ins). The Escape reason says "refs, setters and the page's own version id", not "refs and setters only". The comment over `derivePenState` lost its sentences about `reason`. (da7220ec, 9443d6cf)

**5. A verify command reports more than the plan says.** `npx eslint . --rule 'no-unused-vars: off'` reports 9 disable comments for that rule as unused, because the rule is off. The full lint at that point showed the 22 findings only.

## Noted, not changed

- `fourValueShorthands` in cross-cutting.test.js was never called, so no test looked for four-value margin or padding. It is removed as planned.
- `npm audit` lists advisories in packages that were here before, among them react-router (high) and vite (critical). None names one of the three new packages.

## Known Stubs

None.

## Self-Check: PASSED

- app/eslint.config.js and the two proof files exist; da7220ec, 9443d6cf, 4b322f50 and f40c70d7 are on HEAD.
