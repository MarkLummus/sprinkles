---
phase: quick-261223-8u6
verified: 2026-12-23T13:12:14.000Z
status: passed
score: 3/3 must-haves verified
verifier: Bishop, read-only, at f50874d1; written down by the orchestrator from the report
---

# Quick 261223-8u6: verification

Run in Playwright WebKit and Chrome on the Mac, with the same results in both. Nothing is device-verified.

| Requirement | Verdict | Evidence |
|---|---|---|
| A re-read never opens a pen that was not open in that window | VERIFIED | The task's probe, 67 checks per engine; six re-reads in a row opened no pen |
| After a re-read, that window neither deletes nor overwrites the other window's kept words by itself | VERIFIED | The draft row was identical after window 1 re-read, renamed, reloaded and left |
| What worked before still works | VERIFIED | The probe's KEEP lines, and Bishop's own cases: a slow read, Resume editing, Go to draft, a cancelled pen, a closed window, drafts on two versions, a misfit draft dropped on reload |

Full suite at HEAD: 216 files, 7345 tests, all passing. Mutations M1 to M11 all fail their named tests.

## Defect found beside the fix

The summary does not say this. If window 2 closes with typed words and window 1 then reads its page again, window 1 no longer shows that a draft is kept. Pressing Next version there opens a blank pen, and Cancel or typing then replaces or deletes the kept words. Before the fix, window 1 opened the words itself with "Draft kept. Cancel discards it." The same loss already happened with no re-read (R2 in the summary); this fix extends it to this case.

A reload, going to another version and back, or Home's Go to draft brings the words back until a pen is opened over them. Filed as `bug-pen-opened-over-kept-draft-loses-words`.

## Not checked

Any device or real Safari; the `--pens` and `--two-tabs` walks (the executor ran them); widening during a read; a change landing just as a pen is pressed; hidden Correct and tasting drafts after window 2 closes.
