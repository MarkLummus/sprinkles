---
phase: quick-261214-rnz
plan: 01
quick_id: 261214-rnz
status: complete
subsystem: policy page
tags: [copy, privacy, sketch-020]
requirements: [decide-privacy-tools-words-go]
key-files:
  modified:
    - app/src/ui/PrivacyPage.jsx
    - app/src/ui/PrivacyPage.test.jsx
    - .planning/phases/15-sprinkles-opens-with-no-connection/15-SPIKE.md
commits: 2
plan_head_before: a88acc38a99b93655b5c591501ab2f0943c4ea1c
plan_head_after: 6745944e
---

# Quick 261214-rnz: the policy page's Export and Import steps name Tools

Steps 1 and 3 of the iPad Home Screen advice now say where Export and Import are at either width: in the bar, or in Tools when the window is narrower. The record in 15-SPIKE.md carries the same two sentences, so `15-policy-conform.mjs` compares the page with the board in the new words.

## Base and commits

- Base: a88acc38a99b93655b5c591501ab2f0943c4ea1c (the plan was written at 98297db4; the base only adds plan files).
- 0040e150 test: pin steps 1 and 3 naming Tools on the policy page (RED)
- 6745944e feat: name Tools in the policy page's Export and Import steps (GREEN)

## RED

`Tests  1 failed | 46 passed (47)`. The one failure: `shows on the iPad after the storage line: a titled block, Steps led "Export.", "Add to Home Screen." and "Import.", then the closing and the clearing paragraphs, in the recorded words`. After the change all 47 pass. WORDS MATCH and RECORD OK both print.

## Conform scripts, before and after

| Script | Base | After |
| --- | --- | --- |
| `15-policy-conform.mjs --selftest` | exit 1, last line `CONFORM FAIL 2 lines` (the two `FAIL selftest board substitution`, one per engine; 1092 PASS lines) | exit 0, last line `CONFORM PASS 1086 elements` |
| `16-copy-conform.mjs` | exit 0, last line `CONFORM PASS 3806 checks` | exit 0, last line `CONFORM PASS 3806 checks` |

NOTE lines in the policy script. Base: `board word step 1 text replaced by the recorded words` and `board word step 3 text replaced by the recorded words`, in webkit and chrome, plus `board clearing paragraph inserted` in both. After: only `board clearing paragraph inserted` in webkit and chrome; no step NOTE. `PASS selftest board words replaced by the recorded words` prints in both engines.

`16-copy-conform.mjs` prints the same two declared SKIP lines (`SKIP working count-width ...`, one per engine) before and after, and `PASS policy no Home Screen advice` in webkit and chrome both times.

Engines: Playwright WebKit build 2359 through playwright-core 1.63.0, and Google Chrome 158.0.8127.108. Scratch builds went to the temp folder, never app/dist; no Vite server was started; PID 14958 was not touched; no `wrangler` or `workerd` process was left running.

## Full suite

`npm --prefix app test`: 193 files passed, 6407 tests passed (same as the base). It did not hang in the worktree.

## Diff

Against the base, the three files differ only on the lines the plan names: PrivacyPage.jsx 3 added and 3 removed, PrivacyPage.test.jsx 5 and 5, 15-SPIKE.md 5 and 5. Line counts are unchanged (218, 624, 711), so the lines 15-SECURITY.md cites hold. The narrow-window sentence in the record and the date line are untouched.

## Deviations from Plan

None - plan executed exactly as written.

## Statements

- Nothing was checked on the iPad or any device. The Safari tab is stood in by its user agent in jsdom and in Playwright WebKit and Chrome.
- The new wrap (step 1 now two lines) was measured at 1366 only, by `15-policy-conform.mjs` against the board's two-line step 1.
- The narrow-window sentence in the record (and on the page below 724) was left unchanged for Mark.
- The history files named in the plan's Facts still quote the old sentences on purpose.
- No Mark's List row was written (the executor has no ArtifactData).

## Known Stubs

None.

## Self-Check: PASSED

Both commits are on the branch (0040e150, 6745944e); the three files exist and carry the new sentences.
