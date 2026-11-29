---
phase: quick-261128-vhx
plan: 01
quick_id: 261128-vhx
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/domain/recordDraft.js
  - app/src/domain/recordDraft.test.js
  - app/src/ui/useRecordDraft.js
  - app/src/ui/RecipePage.jsx
  - app/src/ui/BatchRow.jsx
  - app/src/ui/BatchRow.test.jsx
  - app/src/ui/RecipePage.recordTasting.test.jsx
  - .impeccable/surfaces/route-recipe-batch.md
autonomous: true
requirements:
  - bug-tasting-refused-when-churn-date-unknown
  - decide-churn-date-on-a-saved-batch-without-one

estimate:
  tokens: 70000
  raw_tokens: 70000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "On a batch saved with no churn date (stored churn.churnDate null), Record tasting, then a note and Tempering, then Save batch writes the tasting to that batch through the amend save. The saved record's churn.churnDate is null, the page status is \"Batch saved.\", no \"Enter the date you churned.\" appears, and the batch head still reads \"churned date unknown\"."
    - "On the same batch, Correct, then a changed measurement, then Save batch saves the correction with churn.churnDate still null."
    - "A new batch with an empty Churned field is still refused: Save batch writes nothing and the field shows \"Enter the date you churned.\" (ruling 03.3.1 D-05, unchanged)."
    - "A saved batch that has a churn date cannot have it cleared: Correct, empty the Churned field, Save batch writes nothing and shows \"Enter the date you churned.\" This was refused before the change and is still refused after it."
    - "On a batch saved with no churn date the Churned field shows no \"Required\" helper and carries no required or aria-required. On a new batch, and on a batch with a date, it still shows \"Required\" and carries both. No new control is added."
    - "route-recipe-batch.md states the exception in plain words, dated 2026-11-29 and attributed to Mark, and keeps its 208 lines so every cited line number stays put."
    - "npm --prefix app test passes. app/dist is unchanged."
  artifacts:
    - path: app/src/domain/recordDraft.js
      provides: "isChurnDateRequired(baseline), the one rule, and validateRecordDraft(draft, baseline) reading it"
      contains: "export function isChurnDateRequired"
    - path: app/src/ui/useRecordDraft.js
      provides: "checkSave passes the amend baseline to the save gate"
      contains: "validateRecordDraft(draft, amendBaseline)"
    - path: app/src/ui/BatchRow.jsx
      provides: "The Churned field's required semantics and Required helper follow the churnDateRequired prop"
      contains: "churnDateRequired"
    - path: app/src/ui/RecipePage.recordTasting.test.jsx
      provides: "The end-to-end reproduction of the refusal and the two guards"
      contains: "decide-churn-date-on-a-saved-batch-without-one"
    - path: .impeccable/surfaces/route-recipe-batch.md
      provides: "The ruling's exception, dated 2026-11-29, attributed to Mark"
      contains: "decide-churn-date-on-a-saved-batch-without-one"
  key_links:
    - from: app/src/ui/useRecordDraft.js
      to: app/src/domain/recordDraft.js
      via: "checkSave calls validateRecordDraft(draft, amendBaseline); amendBaseline is the draft openAmend filled from the stored batch (draftFromBatch turns a null churnDate into ''), or null for a new record"
    - from: app/src/ui/RecipePage.jsx
      to: app/src/ui/BatchRow.jsx
      via: "churnDateRequired={isChurnDateRequired(amendBaseline)} beside blockedDateMessage on the one BatchRow mount, so the save gate and the field read the same rule"
    - from: app/src/ui/useBatchRecording.js
      to: app/src/ui/useRecordDraft.js
      via: "handleSaveBatch reads recordPen.checkSave().outcome; 'churnDate' announces CHURN_DATE_BLOCKED_STATUS and returns before any repository.saveBatch call. This file is not edited."
---

<objective>
Fix bug-tasting-refused-when-churn-date-unknown per Mark's decision of 2026-11-29 (decide-churn-date-on-a-saved-batch-without-one, option "Do not ask on a saved batch that has no date"): correcting, or recording a tasting on, an already-saved batch whose churn date is empty saves without a churn date, and the batch keeps reading "churned date unknown". No new control. A new batch still requires its churn date (ruling 03.3.1 D-05 and the 2026-09-16 entry in route-recipe-batch.md stand for new batches).

The cause, read at planning time: draftFromBatch (app/src/domain/recordDraft.js) turns a stored churnDate of null into ''. validateRecordDraft blocks on draft.churnDate === '' with no knowledge of whether the pen is amending, so useRecordDraft.checkSave returns outcome 'churnDate'. useBatchRecording.handleSaveBatch then announces "Check the churn date. Your entries have been kept." and returns before any save. BatchRow focuses the Churned field on blockedDateAttempt, which is the scroll Mark saw. The seeded Mexican Chocolate Version 3 batch (app/src/data/mexican-chocolate.js, churnDate null) is the real-data instance.

The rule is keyed to the amend baseline (what the batch held when the pen opened), never to the current draft. So a batch that has a date cannot become clearable: emptying the field still fails the gate, as it does at HEAD (the guard).

Planner's reading, flagged for the orchestrator: "Do not ask" also covers the field's own "Required" helper and native required semantics on such a batch. A field that says Required, then saves empty, says something untrue. Task 2 drops both on that batch only. It adds no control and no visual value. If the orchestrator reads the decision more narrowly, drop Task 2 and the matching sentence from Task 3's wording; Task 1 alone fixes the refusal.

Purpose: Mark can record a tasting on the seeded Mexican Chocolate batch, and on any batch imported or seeded without a date, without inventing a churn date.
Output: the gate change with its tests, the field's semantics on that batch, and the amended surface brief.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md
@.impeccable/surfaces/route-recipe-batch.md
@app/src/domain/recordDraft.js
@app/src/ui/useRecordDraft.js
@app/src/ui/RecipePage.recordTasting.test.jsx

Constraints that bind every task:
- Do not run npm run build, vite preview or any dev server, and do not touch app/dist. Mark has a preview server running from app/dist on port 4173. Verification is npm --prefix app test only.
- Domain modules stay framework-free: recordDraft.js imports no React, DOM or store module.
- Every control renders through app/src/ui/Button.jsx, Checkbox.jsx, Radio.jsx or Select.jsx. This plan adds no control.
- No literal visual values. This plan changes no stylesheet.
- Messages stay in plain familiar words. No new message is added; "Enter the date you churned." and "Check the churn date. Your entries have been kept." are unchanged.
- Executors have no ArtifactData. Do not try to read or write Mark's List; the orchestrator closes the bug and decide rows.

Interfaces the executor needs (read at planning time, HEAD a08afd75):
- recordDraft.js: export const CHURN_DATE_BLOCKED_MESSAGE = 'Enter the date you churned.'. validateRecordDraft(draft) returns { fieldErrors, invalidFieldKey, blockedDateMessage, parsed }; it checks the measurements first, then the date. draftFromBatch(batch) sets churnDate to churn.churnDate ?? ''. amendDraftFromBatch(batch, opener) is draftFromBatch plus tastingOpen true for 'record-a-tasting'. buildChurnFieldsFromDraft already maps a '' churnDate to null.
- useRecordDraft.js: state amendBaseline (null for a new record; a structuredClone of the filled draft after openAmend; restored from a kept draft's record.amendBaseline). checkSave() calls validateRecordDraft(draft) and returns { outcome: 'measurement' | 'churnDate' | 'ok', parsed }.
- RecipePage.jsx line 8 imports isDraftDirty from '../domain/recordDraft.js'. It destructures amendBaseline from useBatchRecording (line 133) and mounts BatchRow once (about line 550), passing blockedDateMessage and blockedDateAttempt.
- BatchRow.jsx about lines 857-882: the Churned date input carries a literal required and aria-required="true", and FieldFeedback with error={blockedDateMessage}, errorId={CHURN_DATE_ERROR_ID} and required. FieldFeedback renders span.field-requirement "Required" only when required is true and there is no error.
- RecipePage.recordTasting.test.jsx already has mountAt(path, batches), band(), pen(), buttonByText(), click(), setValue(), flush() and installMatchMedia(), a mocked repository whose store.saveBatch is a vi.fn, the fixture awaiting (augustSecondBatch with tasting null, churnDate '2026-08-02'), and VERSION_PATH. Its T4 test is the model for a Record tasting save.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: A batch saved with no churn date takes a tasting or a correction (failing test first, then the save gate)</name>
  <files>app/src/ui/RecipePage.recordTasting.test.jsx, app/src/domain/recordDraft.test.js, app/src/domain/recordDraft.js, app/src/ui/useRecordDraft.js</files>
  <read_first>app/src/domain/recordDraft.js (validateRecordDraft, draftFromBatch, amendDraftFromBatch), app/src/ui/useRecordDraft.js (openAmend, restore, checkSave), app/src/ui/useBatchRecording.js lines 395-480 (handleSaveBatch, read only), app/src/ui/RecipePage.recordTasting.test.jsx (the harness and T4), app/src/domain/recordDraft.test.js lines 1-100 (gateDraft and the validateRecordDraft block), app/src/data/mexican-chocolate.js lines 400-425 (mexicanChocolateV3Batch)</read_first>
  <behavior>
    - Page test U1 (RED at HEAD): store holds undated, a clone of augustSecondBatch with tasting null and churn.churnDate null. The band reads Record tasting and .batch-row__date reads "churned date unknown". Click the band, set "How did it turn out?" to a sentence and Tempering to 10, then click Save batch and flush until the pen closes. Expect store.saveBatch called once with a record whose id is undated.id, whose churn.churnDate is null, and whose tasting.note is the sentence. Expect pageStatus to have been called with "Batch saved.", no #field-error-churnDate in the container, and .batch-row__date still "churned date unknown".
    - Page test U2 (RED at HEAD): the same undated batch. Click .batch-row__correct, set the input with aria-label "Out of machine, degrees Celsius" to -6, then click Save batch. Expect one save whose churn.churnDate is null and churn.outOfMachineTempC is -6.
    - Page test U3 (guard, passes before and after): the file's awaiting fixture, dated 2026-08-02. Click Correct, set the pen's input[type="date"] to '', then click Save batch. Expect store.saveBatch not called, the pen still open, and #field-error-churnDate reading "Enter the date you churned.".
    - Page test U4 (guard, passes before and after): mountAt(VERSION_PATH, [augustSecondBatch]); the band reads Record another. Click it, then click Save batch with Churned empty. Expect store.saveBatch not called and #field-error-churnDate reading "Enter the date you churned.".
    - Domain tests: isChurnDateRequired(null) is true; isChurnDateRequired of a baseline whose churnDate is '' is false; isChurnDateRequired of a baseline whose churnDate is '2026-08-02' is true. validateRecordDraft(gateDraft()) with no baseline still returns CHURN_DATE_BLOCKED_MESSAGE, so the existing one-argument test stays as it is. validateRecordDraft(gateDraft(), a baseline with churnDate '') returns blockedDateMessage null. validateRecordDraft(gateDraft(), a baseline with churnDate '2026-08-02') returns CHURN_DATE_BLOCKED_MESSAGE (the guard). With a malformed measurement and an undated baseline, the measurement error still comes first.
    - Domain test tied to the seed: take amendDraftFromBatch(mexicanChocolateV3Batch, 'record-a-tasting') as the baseline, and the same draft with a note written through setRecordField. validateRecordDraft returns blockedDateMessage null, and recordFieldsFromDraft(draft, parsed).churnFields.churnDate is null.
  </behavior>
  <action>
    RED first. Add the four page tests above as a new describe block at the end of app/src/ui/RecipePage.recordTasting.test.jsx. Name the block after the decision row decide-churn-date-on-a-saved-batch-without-one and cite bug-tasting-refused-when-churn-date-unknown in a short comment above it. Use only the file's existing helpers and the selectors its tests already use; build undated next to awaiting. Add the domain tests to app/src/domain/recordDraft.test.js: import isChurnDateRequired, and mexicanChocolateV3Batch from '../data/mexican-chocolate.js'. Run npm --prefix app test -- src/ui/RecipePage.recordTasting.test.jsx src/domain/recordDraft.test.js and confirm that U1, U2 and the new domain cases fail for the expected reason (no save; isChurnDateRequired not exported) while U3 and U4 pass. Commit as test(quick-261128-vhx).

    GREEN. In app/src/domain/recordDraft.js, add export function isChurnDateRequired(baseline). It is true when baseline is null (a new record) and when baseline.churnDate is not '' (a saved batch that has a date); it is false only when a saved batch was opened with no date. Give it a comment citing Mark's decision of 2026-11-29 (decide-churn-date-on-a-saved-batch-without-one) and ruling 03.3.1 D-05, which still holds for new batches. Change validateRecordDraft to validateRecordDraft(draft, baseline = null): the date block fires only when draft.churnDate is '' and isChurnDateRequired(baseline) is true. Leave the measurement-first order, the return shape and CHURN_DATE_BLOCKED_MESSAGE as they are, and add one line to the comment above it about the second argument. In app/src/ui/useRecordDraft.js, change checkSave's call to validateRecordDraft(draft, amendBaseline) and add one comment line saying why (the baseline is what the batch held when the pen opened, so a dated batch's date can still not be cleared).

    Keying on the baseline, never on the draft, is what keeps the guard. Do not change draftFromBatch, buildChurnFieldsFromDraft, completeRecord, createBatch, useBatchRecording.js, BatchRow.jsx or any message string. Re-run the same command until it passes, then commit as fix(quick-261128-vhx).
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/RecipePage.recordTasting.test.jsx src/domain/recordDraft.test.js</automated>
    <automated>grep -v '^[[:space:]]*//' app/src/domain/recordDraft.js | grep -c "isChurnDateRequired" # [HEAD=0 EXPECT>=2 @a08afd75]</automated>
    <automated>grep -c "validateRecordDraft(draft, amendBaseline)" app/src/ui/useRecordDraft.js # [HEAD=0 EXPECT==1 @a08afd75]</automated>
  </verify>
  <done>U1 and U2 failed before the gate change and pass after it; U3 and U4 pass both before and after. The new domain cases pass. The two test files are green, and the test commit comes before the fix commit in git log.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The Churned field asks for nothing on a batch saved without a date</name>
  <files>app/src/ui/BatchRow.jsx, app/src/ui/RecipePage.jsx, app/src/ui/BatchRow.test.jsx, app/src/ui/RecipePage.recordTasting.test.jsx</files>
  <read_first>app/src/ui/BatchRow.jsx lines 476-500 (props) and 840-885 (the Churned field), app/src/ui/FieldFeedback.jsx, app/src/ui/RecipePage.jsx line 8 and lines 540-575 (the BatchRow mount), app/src/ui/BatchRow.test.jsx lines 1104-1153 (the "Churned states its requirement" block)</read_first>
  <behavior>
    - BatchRow static test: renderBatchRow({ openPen: 'record', mode: 'recording', draft: emptyRecordDraft, churnDateRequired: false }) has no "field-requirement" in its markup, and its type="date" ink-field input has neither required="" nor aria-required. The existing block's four tests still pass unchanged, because the prop defaults to true.
    - Page test U5: on undated, Record tasting opens a pen whose input[type="date"] has .required false and no aria-required attribute, and whose pen().querySelector('.field-requirement') is null. On awaiting (dated), Correct opens a pen whose date input has .required true and aria-required "true", and whose .field-requirement reads Required. On augustSecondBatch, the band's Record another opens a new pen whose .field-requirement reads Required.
  </behavior>
  <action>
    Add the BatchRow static test to the "Churned states its requirement beneath the control" describe block in app/src/ui/BatchRow.test.jsx, and U5 to Task 1's describe block in app/src/ui/RecipePage.recordTasting.test.jsx. Run them and confirm they fail.

    Then, per decide-churn-date-on-a-saved-batch-without-one ("Do not ask on a saved batch that has no date"), add a churnDateRequired prop to BatchRow, defaulting to true, next to blockedDateMessage in the props list. Give it a one-line comment saying it is false only on a batch saved with no date (Mark, 2026-11-29). On the Churned input, replace the literal required with required={churnDateRequired}, and aria-required="true" with an aria-required that is 'true' when churnDateRequired is true and absent otherwise. Pass required={churnDateRequired} to its FieldFeedback. Extend the existing comment above FieldFeedback by one clause for the exception. In app/src/ui/RecipePage.jsx, add isChurnDateRequired to the existing import from '../domain/recordDraft.js' on line 8. On the one BatchRow mount, pass churnDateRequired={isChurnDateRequired(amendBaseline)} beside blockedDateMessage, so the gate and the field read one rule.

    Do not edit useRecordDraft.js, useBatchRecording.js, FieldFeedback.jsx or any stylesheet. Add no element, control or class, and leave the caption "Churned" as it is. Run the tests until they pass, then commit as fix(quick-261128-vhx).
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/BatchRow.test.jsx src/ui/RecipePage.recordTasting.test.jsx src/ui/FieldFeedback.test.jsx</automated>
    <automated>grep -v '^[[:space:]]*//' app/src/ui/BatchRow.jsx | grep -c "churnDateRequired" # [HEAD=0 EXPECT>=4 @a08afd75]</automated>
    <automated>grep -c "churnDateRequired={isChurnDateRequired(amendBaseline)}" app/src/ui/RecipePage.jsx # [HEAD=0 EXPECT==1 @a08afd75]</automated>
  </verify>
  <done>On a batch saved with no date the Churned field carries no required, no aria-required and no Required helper. New pens and dated-batch pens are unchanged. BatchRow, RecipePage.recordTasting and FieldFeedback tests are green.</done>
</task>

<task type="auto">
  <name>Task 3: Amend the surface brief, then run the whole suite</name>
  <files>.impeccable/surfaces/route-recipe-batch.md</files>
  <read_first>.impeccable/surfaces/route-recipe-batch.md lines 10, 68 and 72 (the Status paragraph, the "Saving says what it wrote, and the churn date is named required" heading paragraph, and the bullet "The churn date states its requirement before refusal, outside the caption.")</read_first>
  <action>
    Amend the brief without adding or removing a line. It has 208 lines; research, plans and code comments cite its line numbers, so extend existing lines only.

    (a) At the end of line 72's bullet (the one that begins "The churn date states its requirement before refusal"), append the exception in plain words: a bold lead "Exception, 2026-11-29 (Mark, decide-churn-date-on-a-saved-batch-without-one):", then sentences saying that a batch already saved with no churn date (the seeded Mexican Chocolate Version 3 batch is one) is not asked for one later; that correcting it, or recording a tasting on it, saves without a date and the batch keeps reading "churned date unknown"; that on that batch the Churned field shows no Required helper and carries no required or aria-required, and Save never refuses for the date; that no new control is added; and that a new batch still needs its churn date, and a batch saved with a date cannot have it cleared, because Save still refuses with "Enter the date you churned." Cite bug-tasting-refused-when-churn-date-unknown and quick 261128-vhx in a closing parenthetical. Write the row ids in backticks, as the brief already does for decide rows.

    (b) At the end of line 10's Status paragraph, append one sentence in the brief's own revision style: "Revised 2026-11-29 (Mark, decide-churn-date-on-a-saved-batch-without-one; quick 261128-vhx):", then that the churn date's requirement now holds for new batches and for batches that have a date, not for a batch saved without one (§ 3, "Saving says what it wrote").

    Change nothing else in the file. Then run the full suite, and check that app/dist is untouched and that the brief still has 208 lines. Commit as docs(quick-261128-vhx).
  </action>
  <verify>
    <automated>grep -c "2026-11-29" .impeccable/surfaces/route-recipe-batch.md # [HEAD=0 EXPECT>=2 @a08afd75]</automated>
    <automated>grep -c "decide-churn-date-on-a-saved-batch-without-one" .impeccable/surfaces/route-recipe-batch.md # [HEAD=0 EXPECT>=2 @a08afd75]</automated>
    <automated>wc -l < .impeccable/surfaces/route-recipe-batch.md | tr -d ' ' # [HEAD=208 EXPECT==208 @a08afd75 GUARD MUTATION: a line inserted into or removed from the brief]</automated>
    <automated>npm --prefix app test</automated>
    <automated>test -z "$(find app/dist -newer .planning/quick/261128-vhx-churn-date-not-required-on-a-saved-batch/261128-vhx-PLAN.md -print -quit)" # app/dist is gitignored, so no file in it may be newer than this plan [GUARD MUTATION: npm --prefix app run build]</automated>
  </verify>
  <done>Line 72 states the exception and line 10 records the revision, both dated 2026-11-29 and attributed to Mark. The brief still has 208 lines. The full suite passes, and app/dist has no changes.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| stored batch record → record pen | A batch read from IndexedDB, or brought in through import (app/src/store/transfer.js lets churn.churnDate be a string or null), fills the amend draft and its baseline. |
| kept draft → record pen | A kept amend draft restores amendBaseline from the drafts store (useKeptDraft → useRecordDraft.restore). |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261128-vhx-01 | Tampering | validateRecordDraft / isChurnDateRequired (app/src/domain/recordDraft.js) | medium | mitigate | The exception is keyed to the amend baseline, never to the current draft. A batch that had a date when the pen opened still fails the gate when its field is emptied. Page test U3 and the dated-baseline domain case pin this; both pass before and after the change. |
| T-261128-vhx-02 | Tampering | kept amend draft restore (useRecordDraft.restore) | low | accept | A kept draft whose stored amendBaseline says the batch had no date, made while it really had none and restored after another tab dated it, could save the batch undated again. This is the same stale whole-record overwrite completeRecord already does with every other field; the drafts store is the maker's own same-origin IndexedDB, and restore already checks the draft against the version and its batches. |
| T-261128-vhx-03 | Information disclosure | Churned field semantics (BatchRow.jsx) | low | accept | Only the required and aria-required attributes and a static helper word change. No data crosses a boundary. |
| T-261128-vhx-SC | Tampering | npm/pip/cargo installs | high | accept | No package is installed or upgraded. Only existing Vitest and jsdom from app/package.json are used. |
</threat_model>

<verification>
- npm --prefix app test passes (full suite).
- U1 and U2 failed before Task 1's gate change and pass after it (test commit before fix commit). U3 and U4 pass at both points.
- No file under app/dist is newer than this PLAN.md (app/dist is gitignored, so git status cannot show it); no build, preview or dev server was run.
- git diff --stat touches only the eight files in files_modified.
</verification>

<success_criteria>
- Following Mark's bug steps (Record tasting on a batch reading "churned date unknown", tasting marks and a note, Save batch) saves the tasting, and the batch keeps reading "churned date unknown" (U1).
- Correcting that batch saves without a date (U2).
- A new batch without a churn date is still refused (U4), and a dated batch's date cannot be cleared (U3).
- The Churned field on that batch does not say Required. Elsewhere it does (U5 and the BatchRow static test).
- route-recipe-batch.md carries the dated exception, and its line count is unchanged.
</success_criteria>

<output>
Create .planning/quick/261128-vhx-churn-date-not-required-on-a-saved-batch/261128-vhx-SUMMARY.md when done. Say there which tests were RED before the fix and which were guards, and that the change is Device-unverified. Add a Deferred Human Verification line: on the iPad, from a fresh seeded database, Home, Record tasting on Mexican Chocolate, marks and a note, Save batch, saves and reads "churned date unknown". Serve it from a build only when Mark says the 4173 server may be rebuilt.
</output>
