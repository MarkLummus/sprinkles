---
phase: quick-261128-vhx
plan: 01
quick_id: 261128-vhx
subsystem: record-pen
tags: [churn-date, save-gate, record-pen, bug-fix]
status: complete
requires: []
provides:
  - "isChurnDateRequired(baseline) in app/src/domain/recordDraft.js"
  - "A batch saved with no churn date takes a correction or a tasting without one"
affects: [route-recipe-batch brief]
key-files:
  modified:
    - app/src/domain/recordDraft.js
    - app/src/domain/recordDraft.test.js
    - app/src/ui/useRecordDraft.js
    - app/src/ui/RecipePage.jsx
    - app/src/ui/BatchRow.jsx
    - app/src/ui/BatchRow.test.jsx
    - app/src/ui/RecipePage.recordTasting.test.jsx
    - .impeccable/surfaces/route-recipe-batch.md
decisions:
  - "The churn-date rule is keyed to the amend baseline, never the draft, so a saved date cannot be cleared (Mark 2026-11-29, decide-churn-date-on-a-saved-batch-without-one)."
actuals:
  tokens: 14000
  tasks: 3
  commits: 4
plan_head_before: a08afd75bb60e8b27687a05bf33446341c9d4e45
plan_head_after: 89ce07b3ea71e962cd9ee15c940fd82533716624
completed: 2026-11-29
---

# Phase quick-261128-vhx Plan 01: Churn date not required on a saved batch Summary

A batch saved with no churn date now takes a correction or a tasting without one: validateRecordDraft reads the amend baseline through isChurnDateRequired, and the Churned field drops Required, required and aria-required on that batch only.

## What changed

- recordDraft.js: new isChurnDateRequired(baseline) (true for a new record, true for a baseline holding a date, false only for a baseline opened with no date); validateRecordDraft(draft, baseline = null) fires the date block only when it is true.
- useRecordDraft.checkSave passes amendBaseline. RecipePage passes churnDateRequired={isChurnDateRequired(amendBaseline)} to the one BatchRow mount, so gate and field read one rule.
- BatchRow: churnDateRequired prop (default true) drives required, aria-required and the FieldFeedback Required helper. No control added, no stylesheet touched.
- route-recipe-batch.md: exception stated on the § 3 bullet and the revision on the Status paragraph, dated 2026-11-29, attributed to Mark; still 208 lines.

## Tests

- RED before the fix (test commit precedes the fix commit): U1 (Record tasting on an undated batch saves), U2 (Correct on an undated batch saves), the domain cases for isChurnDateRequired, the undated-baseline gate and the seeded Mexican Chocolate V3 case; later, the BatchRow static test and U5 (field semantics).
- Guards, passing before and after: U3 (a dated batch's emptied date is still refused), U4 (a new batch with no date is still refused), and the one-argument and dated-baseline domain cases.
- Full suite: 138 files, 4720 tests pass. app/dist untouched; no build, preview or dev server run.

Task 2's RED was observed (both new tests failed) but was committed together with its fix, not as a separate test commit.

## Deviations from Plan

None - plan executed exactly as written, except that Task 2's tests and fix share one commit.

## Device-unverified

The change is verified in jsdom only, not on the iPad.

## Deferred Human Verification

- On the iPad, from a fresh seeded database: Home, Record tasting on Mexican Chocolate, marks and a note, Save batch. It saves and the batch still reads "churned date unknown". Serve it from a build only when Mark says the 4173 server may be rebuilt.

## Known Stubs

None.

## Commits

89ce07b3 docs(quick-261128-vhx): route-recipe-batch states the churn-date exception for a batch saved without one
37151001 fix(quick-261128-vhx): the Churned field asks for nothing on a batch saved without a date
34960b1a fix(quick-261128-vhx): a batch saved with no churn date saves without one
6f899c5f test(quick-261128-vhx): a batch saved with no churn date takes a tasting or a correction (RED)
## Self-Check: PASSED
