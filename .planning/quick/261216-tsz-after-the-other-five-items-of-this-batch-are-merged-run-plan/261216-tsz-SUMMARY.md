---
phase: quick-261216-tsz
plan: 01
quick_id: 261216-tsz
subsystem: phase-17-record
tags: [17-check, record, automated-gate]
status: complete
key-files:
  modified:
    - .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md
commits: 3
plan_head_before: 75bb92e049a615f4f938f6e4984c27cc433b13db
plan_head_after: 5ea269c811ec81e1c659d48a54c79c842f4e1f47
actuals:
  tasks: 3
  commits: 3
---

# Quick 261216-tsz: the 17-check.sh run after quick batch 261216-tst

`17-check.sh` ran once, unchanged, on main's HEAD with the five other items of the batch merged, and ended `PHASE17 PASS` (exit 0). The result and the per-step table are in `17-RECORD.md`.

## The run

- TSZ_BASE: `75bb92e049a615f4f938f6e4984c27cc433b13db`. `git rev-parse main` at the start: the same hash. `git diff --quiet HEAD main` (quick folders and STATE.md excluded) exited 0.
- Started 2026-12-17T03:07:08Z, ended 2026-12-17T03:30:58Z: 23 minutes 50 seconds.
- Command: `TMPDIR=<gate scratch folder> sh .planning/phases/17-changes-travel-between-the-devices/17-check.sh`, once, in the background.
- Last line, verbatim: `PHASE17 PASS`. Exit code 0.
- The continue run did not run: the gate ended PHASE17 PASS and so reached every step.
- Process list before the run (and the only one; there was no second run): `14958 node .../app/node_modules/.bin/vite preview --host` (Mark's preview, left alone, no port conflict). Nothing else matched.
- `app/node_modules` was missing in the worktree and was linked to the main checkout's (gitignored, nothing installed).
- Saved output (session scratchpad, not the repo): `/private/tmp/claude-501/s/970300341598/scratchpad/tsz-gate/17-check.out`, each step at `/private/tmp/claude-501/s/970300341598/scratchpad/tsz-gate/sprinkles-17-check/check-NAME.txt`, exit code in `17-check.exit` beside them.
- `git status --porcelain --untracked-files=no` printed nothing after the run, before the first edit.

## Suite counts, as the check printed them

- suite-app: Test Files 205 passed (205); Tests 6964 passed (6964).
- suite-worker: Test Files 8 passed (8); Tests 210 passed (210).
- Together 213 files, 7174 tests. The earlier run had 213 files, 7167 tests (+7: tsu 1, tsw 6, tsv 0 as reported).

## Per-step results

All 33 rows PASS (the record's table has the last lines). The five that failed in the earlier run:

| Step | Earlier | This run |
| --- | --- | --- |
| upgrade | WALK FAIL 1 lines (WebKit) | WALK PASS 30 checks |
| sync-pens | WALK FAIL 2 lines | WALK PASS 26 checks |
| sync-two-tabs | WALK FAIL 6 lines | WALK PASS 36 checks |
| sync-offline | WALK FAIL 2 lines | WALK PASS 12 checks |
| sync-narrow | WALK FAIL 8 lines | WALK PASS 80 checks |

`upgrade-failed` went from 22 to 26 checks (tsx). No FAIL line anywhere. `sync-recount` still prints `RECOUNT OVER 25: webkit 27.0 ms for 500 records` (the K77 dirty-marker follow-up stands); Chrome 45.3 ms.

## What the record now says

- `## Automated` starts with `### Run after quick batch 261216-tst (2026-12-17T03:30:58Z, commit 75bb92e0)`: the 40-character commit, the end time, the exit code, `PHASE17 PASS` on its own line, the sentence that this is the automated gate only and nothing is deployed, the 122 NOTE lines verbatim, the 33-row table, the sync-recount lines, and `#### The five steps that failed in the earlier run`.
- The earlier run is below it under `### Earlier run, before quick batch 261216-tst (2026-12-17T01:03:58Z, commit 6f40734a)`; its 44 non-blank lines are byte for byte (checked), only its two subheadings drop a level and say "earlier run".
- `## Open at UAT`: the bullet on the five failing steps is replaced by one bullet, "No longer open after quick batch 261216-tst (the run at 75bb92e0)", naming each of the five rows by bug row id, Mark's answer, quick id, step and `WALK PASS` line; `bug-sync-upgrade-walk-webkit-syncs-on-open` is named as on Mark's List. The parenthesis after PHASE17 PASS now reads "(reached on 75bb92e0, 2026-12-17T03:30:58Z)". No row is still open for a failing step and no step newly fails. Every bullet from A4 to the "Before the deploy" rows (18 lines, with the Deploy, CPU and Remote read-back sections) is byte for byte.
- Deploy, CPU and Remote read-back still read "Not done".

## Commits

- `9bd7575f` docs(261216-tsz): record the 17-check.sh run on main after quick batch 261216-tst
- `39f59d17` docs(261216-tsz): per-step results after quick batch 261216-tst
- `5ea269c8` docs(261216-tsz): Open at UAT after quick batch 261216-tst

Each holds `17-RECORD.md` alone. This SUMMARY is a fourth, docs-only commit after them.

## Acceptance outputs

- per-step table lines: 35; five-steps section: 0 missing terms; earlier-run lines missing: 0; kept Open at UAT / Deploy lines missing: 0 (18 checked)
- `grep -c 'no row exists for it yet'`: 0; each of the five row ids stands on a line with its quick id: 0 missing
- `grep -c 'bug-sync-upgrade-walk-webkit-syncs-on-open'`: 2; `grep -c '^Not done'`: 3; `grep -cx 'PHASE17 PASS'`: 1 (the real last line); `grep -c 'PHASE17 PASS (reached on '`: 1
- secrets/email/token-name/32-hex gate: 0; `/Users/` gate: 0
- scope: files changed since TSZ_BASE other than the record and this folder: 0
- no tracked file modified after the last commit; no wrangler, workerd, walk or 17-check process of mine left running

## Deviations from Plan

None. The 122 NOTE lines and the recount lines were spliced into the record from the saved output by a small script (verbatim, no retyping) instead of pasted through the Edit tool; the record was still changed only by scoped edits.

## Known Stubs

None.

## For the orchestrator

`PHASE17 PASS` on `75bb92e049a615f4f938f6e4984c27cc433b13db` (main's HEAD at the run). 17-16 Task 2 may go on to Mark's rows before the deploy. No deploy was run, no remote command, no Cloudflare call. The five rows are settled in the record; closing them on Mark's List is yours (this executor has no list tool).

## Self-Check: PASSED

Record found; commits `9bd7575f`, `39f59d17`, `5ea269c8` are ancestors of HEAD; the run's output files are in the scratch folder.
