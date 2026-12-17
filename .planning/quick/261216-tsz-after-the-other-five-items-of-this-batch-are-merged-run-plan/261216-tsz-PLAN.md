---
phase: quick-261216-tsz
plan: 01
quick_id: 261216-tsz
type: execute
wave: 2
depends_on: [261216-tsu, 261216-tsv, 261216-tsw, 261216-tsx, 261216-tsy]
files_modified:
  - .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md
autonomous: true
requirements:
  - 17-16-automated-gate-record

must_haves:
  truths:
    - "17-check.sh ran once, unchanged, to its last line, at a commit whose files are main's (the five other items of quick batch 261216-tst merged), with TMPDIR set to a scratch folder of the executor's own. Its whole output is saved outside the repo, and the record names where."
    - "17-RECORD.md's '## Automated' starts with a new section, '### Run after quick batch 261216-tst (<end time>, commit <short hash>)'. It names the 40-character commit, the end time read from the clock, the script's last line verbatim on its own line, and the exit code. On PHASE17 PASS it says this is the automated gate only, the deploy still waits on Mark's rows, and nothing is deployed. On PHASE17 FAIL it says the deploy is held and quotes the failing step's lines verbatim."
    - "The new section holds a per-step table with the same 33 rows, order and grouping as the earlier table, and '#### The five steps that failed in the earlier run'. That section gives, for each of upgrade, sync-pens, sync-two-tabs, sync-offline and sync-narrow, the earlier result, this run's result verbatim, the bug row id, Mark's answer and the quick id that targeted it."
    - "The earlier run stays readable as the earlier state, under '### Earlier run, before quick batch 261216-tst (2026-12-17T01:03:58Z, commit 6f40734a)'. Its paragraph, table and five-steps text are kept byte for byte. Only its two subheadings drop one level and say 'earlier run'."
    - "'## Open at UAT' changes only the bullet on the five failing steps (and, only on PHASE17 PASS, the parenthesis after PHASE17 PASS in its first paragraph). The new bullets name each settled or still-open row by bug row id and quick id, and name the upgrade row bug-sync-upgrade-walk-webkit-syncs-on-open as on Mark's List. Every bullet from A4 to the 'Before the deploy' rows stays byte for byte."
    - "Deploy, CPU and Remote read-back still read 'Not done'. No deploy, no remote command and no Cloudflare call is made. No script, test or app file changes. Nothing is rerun to get a pass. A result that differs between two runs is recorded as a flake, with both outputs' paths."
  artifacts:
    - path: .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md
      provides: "the run after quick batch 261216-tst beside the earlier run, and Open at UAT after the batch"
      contains: "### Run after quick batch 261216-tst ("
  key_links:
    - from: .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md
      to: .planning/phases/17-changes-travel-between-the-devices/17-check.sh
      via: "the script's last line, verbatim, with its exit code and the commit it ran on"
      pattern: "^PHASE17 (PASS|FAIL )"
    - from: .planning/phases/17-changes-travel-between-the-devices/17-16-PLAN.md
      to: .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md
      via: "17-16 Task 2 reads '## Automated' for PHASE17 PASS on main's HEAD before the deploy; this item feeds that gate and deploys nothing"
      pattern: "### Run after quick batch 261216-tst"
---

<objective>
Run `.planning/phases/17-changes-travel-between-the-devices/17-check.sh` once on main's HEAD, after the other five items of quick batch 261216-tst are merged. Every walk in it runs in Playwright WebKit and desktop Chrome. Save its output and write the real result into 17-RECORD.md: the run table, the five steps that failed in the earlier run, and Open at UAT. Record only. Fix nothing, rerun nothing to get a pass, deploy nothing.

Purpose: plan 17-16's deploy waits on PHASE17 PASS on main's HEAD (17-16 Task 2). The earlier run, at 6f40734a, stood at `PHASE17 FAIL upgrade` with five failing steps. Each of the five sibling items targeted one or two of them. This record tells Mark and the orchestrator what the batch changed, step by step, and what is still open.

Output: the updated 17-RECORD.md (three commits) and this item's SUMMARY.

Names used below. SCRATCH is the executor's own session scratchpad (an absolute path under /private/tmp; never the repo, never /tmp, never the shared system TMPDIR). GATE is SCRATCH/tsz-gate and CONT is SCRATCH/tsz-continue. ROOT is the checkout's root (`git rev-parse --show-toplevel`). R is `.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md`. Shell variables do not carry between Bash calls, so every command sets them again or writes the absolute path. TSZ_BASE is `git rev-parse HEAD` at the start, written to GATE/tsz-base.txt.

What the record states about each sibling. These facts come from the batch catalog and the orchestrator. The executor records them as given and does not check them against Mark's List (it has no tool for it):
- `upgrade`: row `bug-sync-upgrade-walk-webkit-syncs-on-open`, Mark answered Fix. 261216-tsx: `17-upgrade-walk.mjs` holds the device's sync lock while the new build is read (script only). The row now exists on Mark's List.
- `sync-pens`, and the Cancel lines of `sync-two-tabs`: row `bug-sync-pen-cancel-keeps-held-change-back`, Mark answered Fix (major). 261216-tsu (`app/src/ui/openPens.js`).
- `sync-two-tabs`, its lines on the Save showing in tab 2: row `bug-sync-save-missing-from-other-tab`, Mark answered Fix. 261216-tsv (`app/src/central/sync.js`, `app/src/ui/DeviceState.jsx`).
- `sync-offline`: row `bug-sync-up-to-date-not-said-after-slow-send`, Mark answered Fix. 261216-tsw (`app/src/domain/syncState.js`, `app/src/ui/Shell.jsx`).
- `sync-narrow`: row `bug-sync-clear-tap-area-past-row-narrow`, Mark answered Not a bug (a tap area may reach past its row). 261216-tsy changed the walk's `--narrow` line: a link's tap area may reach past its row's end, while its text stays inside the row and the page does not scroll sideways.

Choices settled here (Claude's discretion), so the executor does not stop on them:
1. If the gate run ends PHASE17 FAIL, the script stops at its first failing step and never runs the steps after it. To fill the table and the five steps, Task 2 runs once a copy of the script that goes on after a failing step, outside the repo. The earlier record did the same for its table, in the same words. The gate result is always 17-check.sh's own last line. The copy's last line always reads PHASE17 PASS, whatever failed, and is never quoted. Each step's result comes from its own output file. If the failing step's result differs between the two runs, both are recorded as seen, with both paths: a flake, not a pass. Nothing runs a third time. The alternative is to record the unreached steps as "not reached"; it was rejected because the record would then not say whether each fix landed.
2. Only one Vite process per workspace (`.planning/notes/2026-10-01-engineering-notes.md`). At planning time one process was serving: pid 14958, `node .../app/node_modules/.bin/vite preview --host`. It is Mark's own preview, started Dec 5 from the main checkout. It was also up during the earlier run, and quick 261216-f5r left it alone. A preview server has no dependency optimiser, so it does not share the cache the note warns about. It is allowed and named in the SUMMARY. Any other vite, vitest, wrangler, workerd or walk process stops the item before the run. The executor kills nothing it did not start.
3. The record keeps its history, as the orchestrator asked. 17-HOLD.md says "## Automated" is "rewritten for that commit"; here it is added to instead. The newest run comes first.
4. The orchestrator speaks of "the four rows parked by Mark". The record's bullet of known open items on Mark's List names three rows. That bullet stays byte for byte, and the plan adds no row to it.

Planning-time observations, made at 636971bd on 2026-12-16 (no repo file was edited):
- How long it takes. The earlier gate run reached `upgrade` in about 8 minutes, and the earlier every-step run took about 25 minutes (scratch outputs dated 19:29 to 19:54 local). A full run is about 25 minutes, which is over the Bash tool's 10-minute foreground limit, so both runs go in the background.
- Size of the outputs. `check-copy.txt` is about 320 KB and `check-tools.txt` about 200 KB, and 17-check.out holds every step's output. Read them only with `tail` and `grep -E` on line starts. Never Read one whole.
- The earlier walk outputs hold no email shape, no standing 32-hex run and no /Users/ path.
- The script has eight command lines holding `exit 1` (lines 66, 89, 95, 104, 115, 129, 152 and 169) and one comment line holding it (line 63).
- At planning HEAD: `git diff --quiet HEAD main` with the quick folders and STATE.md excluded exits 0. No tracked file is modified, and `find .planning/quick -maxdepth 2 -name '261216-ts[uvwxy]-SUMMARY.md'` finds 0 (the siblings are not built yet).

Planner contributions. API coverage: no external API is integrated. The check runs against the local dev entry only and sends nothing to Cloudflare. Assumption delta: no identity model changes. Schema gate: no ORM schema file. Security: the threat model below (ASVS level 1, block on high).
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md

Read these, not more:
- .planning/phases/17-changes-travel-between-the-devices/17-check.sh lines 1-120 (the header, the step, need and must helpers) and lines 276-363 (the Phase 17 steps and the last lines)
- .planning/phases/17-changes-travel-between-the-devices/17-16-PLAN.md lines 114-131 (Task 2: the deploy gate this record feeds; this item runs none of it)
- each sibling's SUMMARY, found with `find .planning/quick -maxdepth 2 -name '261216-ts[uvwxy]-SUMMARY.md'`: its frontmatter and first 40 lines only; for 261216-tsy also `grep -n 'Open batch'` on its SUMMARY

The executor has no Mark's List tool: no step reads or writes Mark's List.
</context>

<tasks>

<task type="tracer">
  <name>Task 1: Check the preconditions, run 17-check.sh once, and record its last line</name>
  <files>.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md</files>
  <precondition>The five sibling items 261216-tsu to 261216-tsy are merged into main, and this checkout's HEAD holds main's files (checked in step A before anything runs).</precondition>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md (all 97 lines)
    - .planning/phases/17-changes-travel-between-the-devices/17-check.sh lines 1-120 and 276-363
  </read_first>
  <action>
A. Preconditions. Check them in this order. On any one unmet, stop and report what was seen. Change nothing to meet one, except the link in step 5.
1. Make GATE (mkdir -p). Write `git rev-parse HEAD` to GATE/tsz-base.txt (TSZ_BASE) and `git rev-parse main` to GATE/main.txt.
2. `git diff --quiet HEAD main -- . ':(exclude).planning/quick' ':(exclude).planning/quick-batches' ':(exclude).planning/STATE.md'` exits 0, so everything the check reads is main's. If it does not, report `git diff --name-stat HEAD main` for those paths. Do not rebase, reset or merge the checkout; the orchestrator owns it.
3. `find .planning/quick -maxdepth 2 -name '261216-ts[uvwxy]-SUMMARY.md' | wc -l` prints 5. If not, name the missing ids.
4. Nothing the check reads is changed or added: `git status --porcelain --untracked-files=no` prints nothing, and `git status --porcelain -- app .planning/phases .planning/sketches` prints nothing.
5. If `app/node_modules` is missing (a worktree), symlink it to the main checkout's `app/node_modules`. Take that path from the first line of `git worktree list --porcelain`. This is what quick 261216-qpj did; the path is gitignored and nothing is installed. Then `test -x app/node_modules/.bin/wrangler` succeeds.
6. `pgrep -fl 'vite|vitest|wrangler|workerd|17-check|sync-walk|upgrade-walk|offline-walk|first-copy-walk'` lists nothing, or only one `vite preview --host` started from the main checkout's app (Mark's preview; see the objective, choice 2). Write the list to GATE/processes-before.txt. Kill nothing.

B. The run, once, in the background (Bash with run_in_background). From ROOT, write `date -u +%Y-%m-%dT%H:%M:%SZ` to GATE/started.txt. Then run `TMPDIR=GATE sh .planning/phases/17-changes-travel-between-the-devices/17-check.sh`, with stdout and stderr to GATE/17-check.out. Then write its exit status to GATE/17-check.exit. Then write `date -u +%Y-%m-%dT%H:%M:%SZ` to GATE/ended.txt. Write GATE as its absolute path. The script then keeps each step's output in GATE/sprinkles-17-check/check-NAME.txt.
- Wait for the completion notification. Do not poll. Start nothing else that builds, tests or serves meanwhile.
- If it has not finished after 60 minutes, `ls -t GATE/sprinkles-17-check/check-*.txt | head -1` names the step it was in. Stop only the processes this run started, by their process ids. Record "did not finish" with that step's name as the result, and treat it as a FAIL at that step from here on.
- Do not rerun 17-check.sh or any of its steps, and change no script, test or app file to get a pass.
- After it ends, `git status --porcelain --untracked-files=no` prints nothing: the run changed no tracked file. If it did, stop and report, and restore nothing.

C. Read the result without opening the large files. Use `tail -n 1 GATE/17-check.out` (the last line), `cat GATE/17-check.exit`, GATE/started.txt and GATE/ended.txt, and `grep '^NOTE ' GATE/17-check.out`. On PHASE17 FAIL STEP, also use `grep -E '^(FAIL|WALK|INFO)' GATE/sprinkles-17-check/check-STEP.txt` and `tail -n 3 GATE/17-check.out`.

D. Write the record. Use the Edit tool, scoped; never Write the whole file.
1. After line 3 (the line that starts "Written by plan 17-16, Task 1"), add a blank line and one paragraph. It says: updated by quick item 261216-tsz on the end time from GATE/ended.txt; "## Automated" now starts with the run of 17-check.sh after quick batch 261216-tst; the earlier run stays below it, unchanged; nothing is deployed.
2. Right after the "## Automated" heading and its blank line, insert the new section. Its heading is "### Run after quick batch 261216-tst (END, commit SHORT)", where END is the time from GATE/ended.txt and SHORT is the first 8 characters of TSZ_BASE.
3. Under it, one paragraph in the earlier paragraph's form. It says that `TMPDIR=GATE sh .planning/phases/17-changes-travel-between-the-devices/17-check.sh` ran once to its last line on END (read from the clock; started at the time in GATE/started.txt), from a clean tree at commit TSZ_BASE in full (`git rev-parse HEAD` at the start of the run). Write GATE as the absolute scratch path. Say that main's HEAD then was the hash in GATE/main.txt with the same files, and that the five other items of the batch were merged: 261216-tsu, 261216-tsv, 261216-tsw, 261216-tsx and 261216-tsy. Say that every walk in it ran in Playwright WebKit and desktop Chrome on the Mac. Give where the output is saved: GATE/17-check.out, and each step's at GATE/sprinkles-17-check/check-NAME.txt (in the session scratchpad, not the repo). End with "Its last line, with exit code N:", where N is from GATE/17-check.exit.
4. Then a blank line, the last line verbatim on a line of its own, and a blank line.
5. On PHASE17 PASS, one bold sentence: the automated gate stands at PHASE17 PASS on this commit. This is the automated gate only, not acceptance; the deploy (plan 17-16, Task 2) still waits on Mark's answers to the rows before it; nothing is deployed. Then "The run's NOTE lines:" and each line of 17-check.out that starts "NOTE ", verbatim, in a fenced text block.
6. On PHASE17 FAIL STEP (or did not finish), one bold sentence: the automated gate stands at PHASE17 FAIL STEP; this is not a pass and the deploy is held. Then "The step's own lines, verbatim (from check-STEP.txt):" and its FAIL, WALK and INFO lines in a fenced text block. Then the sentence: nothing was fixed or rerun to get a pass.
7. Directly above the earlier paragraph (the one that starts with the backticked command and names 6f40734a), insert the heading "### Earlier run, before quick batch 261216-tst (2026-12-17T01:03:58Z, commit 6f40734a)" and a blank line.
8. Change the earlier run's two subheadings, and no other line of it. The per-step one becomes "#### Per-step results (earlier run: each step run on its own, same commit)". The five-steps one becomes "#### The five failing steps (earlier run)".

E. Commit R alone. Message: "docs(261216-tsz): record the 17-check.sh run on main after quick batch 261216-tst". Write the new commit's hash (`git rev-parse HEAD` right after the commit) to GATE/t1-commit.txt.
  </action>
  <verify>
    <automated>G=SCRATCH/tsz-gate; R=.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md; test -s "$G/17-check.exit" && grep -q "$(cat "$G/tsz-base.txt")" "$R" && grep -qxF -- "$(tail -n 1 "$G/17-check.out")" "$R" && grep -q '^### Run after quick batch 261216-tst (' "$R"</automated>
    <automated>R=.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md; grep -cx '### Earlier run, before quick batch 261216-tst (2026-12-17T01:03:58Z, commit 6f40734a)' "$R" # [HEAD=0 EXPECT==1 @636971bd]</automated>
    <automated>G=SCRATCH/tsz-gate; R=.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md; git show "$(cat "$G/tsz-base.txt")":"$R" > "$G/base-record.md" && awk '/^`sh \.planning\//{on=1} /^## Readings carried/{exit} on && NF && !/^### /{print}' "$G/base-record.md" > "$G/kept-earlier.txt" && while IFS= read -r l; do grep -qxF -- "$l" "$R" || echo "MISSING: $l"; done < "$G/kept-earlier.txt" | wc -l # [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: edit or delete any line of the earlier run's paragraph, table or five-steps text] the earlier run's 44 non-blank lines stay byte for byte</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '^### Run after quick batch 261216-tst (' R` prints 1 [HEAD=0 EXPECT==1 @636971bd]
    - `grep -cx '#### Per-step results (earlier run: each step run on its own, same commit)' R` prints 1 [HEAD=0 EXPECT==1 @636971bd]
    - `grep -cx '#### The five failing steps (earlier run)' R` prints 1 [HEAD=0 EXPECT==1 @636971bd]
    - `grep -c "$(cat SCRATCH/tsz-gate/tsz-base.txt)" R` prints at least 1 [HEAD=0 EXPECT>=1 @636971bd]
    - `grep -c '261216-tsz' R` prints at least 1 [HEAD=0 EXPECT>=1 @636971bd]
    - `git status --porcelain --untracked-files=no` printed nothing after the run, before the edit
    - `git show --name-only --format= "$(cat SCRATCH/tsz-gate/t1-commit.txt)"` lists only R
  </acceptance_criteria>
  <done>17-check.sh ran once at a commit holding main's files with the five siblings merged. Its output is saved in GATE. The record's "## Automated" starts with the new run's heading, commit, end time, exit code and last line verbatim, above the earlier run, which is kept as it was. One commit holds R alone.</done>
</task>

<task type="auto">
  <name>Task 2: The per-step table of this run and the five steps that failed in the earlier run</name>
  <files>.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md</files>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md (as Task 1 left it: the new section and the earlier table)
    - the five sibling SUMMARYs: frontmatter and first 40 lines; `grep -n 'Open batch'` on 261216-tsy's
  </read_first>
  <action>
A. Only when the gate run's last line is not PHASE17 PASS: run the copy that goes on, once (objective, choice 1). Skip A on PHASE17 PASS.
1. Check the processes again, as in Task 1 step A6. Write the list to CONT/processes-before.txt.
2. Make CONT. Copy 17-check.sh to CONT/17-check-continue.sh. In the copy, change only the eight command lines that hold `exit 1` (lines 66, 89, 95, 104, 115, 129, 152 and 169 at 636971bd). Inside the step, need and must helpers (89, 95, 104, 115), `exit 1` becomes `return 0`. At top level (66, 129, 152, 169), `exit 1` becomes `true`. The comment on line 63 and every other line stay as they are. This is the same change the earlier record's copy made.
3. From ROOT, in the background, run `TMPDIR=CONT sh CONT/17-check-continue.sh` with stdout and stderr to CONT/17-check-continue.out. Then write its exit status to CONT/exit and `date -u +%Y-%m-%dT%H:%M:%SZ` to CONT/ended.txt. Write CONT as its absolute path. Wait for the notification. Apply the same 60-minute rule as in Task 1.
4. The copy's last line is not a result and is never quoted. Each step's result comes from CONT/sprinkles-17-check/check-NAME.txt.
5. After it ends, `git status --porcelain --untracked-files=no` prints nothing.

B. Under the new run's section, after the gate sentence and its block, add "#### Per-step results (this run)". Below it goes a table with the earlier table's columns (Step, Result, Last line), and its 33 rows in the same order and grouping (suite-app first, parity last).
- Where each row comes from: every step the gate run reached, from GATE/sprinkles-17-check/check-NAME.txt. Every step after the failing one, from CONT's file, with "(continue run)" in its Result cell.
- Result is PASS or FAIL, decided the way 17-check.sh decides it: non-zero exit, a line starting FAIL, or no line matching the step's need pattern.
- Last line holds the line the need pattern matches, verbatim (for example `WALK PASS 30 checks`). For a FAIL, it holds the WALK FAIL line. For the two suites, the "Test Files" and "Tests" counts. For the builds, that they exited 0. For inside-script, policy-03, privacy-gate and parity, their PASS line.
- Bold the step names of failing rows, as the earlier table does.
- In the sync-recount row, or one sentence under the table, give the `INFO recount-ms` lines and any `RECOUNT OVER 25` line verbatim.
- If the failing step's result differs between the gate run and the continue run, its row says both, with "seen as a flake" and both files' paths.
- Under the table, write one sentence on where each row's output is. When A ran, add: rows marked (continue run) come from a copy of 17-check.sh at CONT/17-check-continue.sh, outside the repo, that differs from it only where the script says exit 1; it ran once after the gate run, and its own last line is not a result.
- Read the step files only through `tail -n 1` and `grep -E` on line starts.

C. After the table add "#### The five steps that failed in the earlier run". It has one bullet per step, in this order: `upgrade`, `sync-pens`, `sync-two-tabs`, `sync-offline`, `sync-narrow`. Each bullet gives:
- the earlier result at 6f40734a, from the earlier table (for example `WALK FAIL 1 lines`, WebKit only, for upgrade);
- this run's result: its WALK line verbatim, and any FAIL lines verbatim in a fenced text block;
- the bug row id, Mark's answer and the quick id, as the objective lists them. sync-two-tabs names both rows and both items, 261216-tsu for its Cancel lines and 261216-tsv for its Save lines;
- the item's commits, as `git log --format='%h %s' TSZ_BASE` lists them with the quick id in the subject, or as its SUMMARY names them;
- for the upgrade bullet, that the row is now on Mark's List;
- for sync-narrow, what 261216-tsy's SUMMARY says the "Open batch -52" figure is, quoted from that SUMMARY, not worked out again.
If a sibling's SUMMARY says it stopped without a fix, say so in its own words. After the five bullets, add one bullet "New in this run" for each step that passed in the earlier table and fails now, with its lines verbatim. Leave it out when there is none.

D. Commit R alone. Message: "docs(261216-tsz): per-step results after quick batch 261216-tst". Write the new commit's hash to GATE/t2-commit.txt.
  </action>
  <verify>
    <automated>R=.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md; awk '/^#### Per-step results \(this run\)$/{on=1;next} on && /^#{2,4} /{exit} on && /^\| /' "$R" | wc -l # [HEAD=0 EXPECT==35 @636971bd] header, separator and 33 rows, as the earlier table's 35 lines</automated>
    <automated>G=SCRATCH/tsz-gate; R=.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md; awk '/^#### The five steps that failed in the earlier run$/{on=1;next} on && /^#{2,4} /{exit} on' "$R" > "$G/five.txt"; for t in 261216-tsu 261216-tsv 261216-tsw 261216-tsx 261216-tsy '`upgrade`' '`sync-pens`' '`sync-two-tabs`' '`sync-offline`' '`sync-narrow`' bug-sync-upgrade-walk-webkit-syncs-on-open bug-sync-pen-cancel-keeps-held-change-back bug-sync-save-missing-from-other-tab bug-sync-up-to-date-not-said-after-slow-send bug-sync-clear-tap-area-past-row-narrow; do grep -qF -- "$t" "$G/five.txt" || echo "MISSING $t"; done | wc -l # [HEAD=15 EXPECT==0 @636971bd]</automated>
    <automated>G=SCRATCH/tsz-gate; R=.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md; test -s "$G/kept-earlier.txt" && while IFS= read -r l; do grep -qxF -- "$l" "$R" || echo "MISSING: $l"; done < "$G/kept-earlier.txt" | wc -l # [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: edit or delete any line of the earlier run's paragraph, table or five-steps text]</automated>
  </verify>
  <acceptance_criteria>
    - `grep -cx '#### Per-step results (this run)' R` prints 1 [HEAD=0 EXPECT==1 @636971bd]
    - `grep -cx '#### The five steps that failed in the earlier run' R` prints 1 [HEAD=0 EXPECT==1 @636971bd]
    - When the continue run ran: `diff .planning/phases/17-changes-travel-between-the-devices/17-check.sh SCRATCH/tsz-continue/17-check-continue.sh | grep -c '^>'` prints 8 [HEAD=0 EXPECT==8 @636971bd] (no copy exists before Task 2)
    - When the continue run ran: `diff .planning/phases/17-changes-travel-between-the-devices/17-check.sh SCRATCH/tsz-continue/17-check-continue.sh | grep '^<' | grep -vc 'exit 1'` prints 0 [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: change in the copy any line that holds no exit 1, such as the comment on line 63 or the final echo]
    - When the gate run's last line is not PHASE17 PASS: `grep -cx 'PHASE17 PASS' R` prints 0 [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: quote the continue copy's last line as a result]
    - `git show --name-only --format= "$(cat SCRATCH/tsz-gate/t2-commit.txt)"` lists only R
  </acceptance_criteria>
  <done>The new run has its own 33-row table, comparable row by row with the earlier one. Each of the five earlier failing steps has its earlier result, this run's result verbatim, its bug row, Mark's answer and the quick item that targeted it. Any flake or new failure is recorded as seen. One commit holds R alone.</done>
</task>

<task type="auto">
  <name>Task 3: Open at UAT after the batch, and the final checks</name>
  <files>.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md</files>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md section "## Open at UAT" (lines 68-84 at 636971bd)
  </read_first>
  <action>
A. In "## Open at UAT", replace one bullet: the one that starts "- The five failing steps above:" (line 72 at 636971bd). That bullet ends with a clause saying the upgrade line has no row on Mark's List; that clause goes with the bullet. Put in its place:
1. When at least one row is settled: one bullet that starts "- No longer open after quick batch 261216-tst (the run at SHORT):". It names each row whose step passes in this run as the bug row id in backticks, then Mark's answer and the quick id in brackets, then the step and its WALK PASS line verbatim. `bug-sync-pen-cancel-keeps-held-change-back` counts as settled only when both sync-pens and the Cancel lines of sync-two-tabs pass. `bug-sync-save-missing-from-other-tab` counts as settled only when the Save lines of sync-two-tabs pass.
2. One bullet for each row still open, in the earlier order. It gives the bug row id, Mark's answer, the quick id (merged), the step that still fails with its WALK FAIL line verbatim, and "its lines are under 'The five steps that failed in the earlier run'". For the upgrade line the row is `bug-sync-upgrade-walk-webkit-syncs-on-open`, now on Mark's List.
3. One bullet for each step that newly fails (Task 2's "New in this run"): the step, its WALK line, and that no row is on Mark's List for it yet; the orchestrator writes one.
B. Only when the gate run's last line is PHASE17 PASS: in the paragraph under the heading, replace the parenthesis after "PHASE17 PASS" with "(reached on SHORT, END)". Otherwise leave that paragraph as it is.
C. Every other line of the section stays byte for byte. That is every bullet from "- A4:" to the bullet on the rows under "Before the deploy", including the bullet of known open items on Mark's List. "## Deploy", "## CPU" and "## Remote read-back" keep their "Not done" lines as they are.
D. Final checks. Run each acceptance command below and report its output in the SUMMARY.
E. Commit R alone. Message: "docs(261216-tsz): Open at UAT after quick batch 261216-tst".

Then the SUMMARY (this item's folder). It gives:
- TSZ_BASE and main's hash at the start, and the process list before each run;
- the last line and exit code verbatim, and whether the continue run ran;
- the saved output paths;
- the acceptance outputs.
End it with one line for the orchestrator. On PHASE17 PASS: 17-16 Task 2 may go on to Mark's rows before the deploy, and no deploy was run. On FAIL: the failing steps and their lines verbatim, for the orchestrator to put to Mark (this executor writes no row).
  </action>
  <verify>
    <automated>R=.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md; grep -c 'no row exists for it yet' "$R" # [HEAD=1 EXPECT==0 @636971bd]</automated>
    <automated>G=SCRATCH/tsz-gate; R=.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md; awk '/^## Open at UAT$/{on=1;next} on && /^## /{exit} on' "$R" > "$G/open.txt"; for p in bug-sync-upgrade-walk-webkit-syncs-on-open:261216-tsx bug-sync-pen-cancel-keeps-held-change-back:261216-tsu bug-sync-save-missing-from-other-tab:261216-tsv bug-sync-up-to-date-not-said-after-slow-send:261216-tsw bug-sync-clear-tap-area-past-row-narrow:261216-tsy; do grep -F -- "${p%%:*}" "$G/open.txt" | grep -qF -- "${p##*:}" || echo "MISSING $p"; done | wc -l # [HEAD=5 EXPECT==0 @636971bd] each row id stands on a line with its quick id</automated>
    <automated>G=SCRATCH/tsz-gate; R=.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md; test -s "$G/base-record.md" && { awk '/^- A4:/{on=1} on && NF{print} /^- The rows under "Before the deploy"/{exit}' "$G/base-record.md"; awk '/^## Deploy$/{on=1} on && NF{print}' "$G/base-record.md"; } > "$G/kept-open.txt" && while IFS= read -r l; do grep -qxF -- "$l" "$R" || echo "MISSING: $l"; done < "$G/kept-open.txt" | wc -l # [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: edit any bullet from A4 to the Before the deploy rows, or fill Deploy, CPU or Remote read-back] 12 Open at UAT lines and 6 lines of the last three sections</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c 'bug-sync-upgrade-walk-webkit-syncs-on-open' R` prints at least 1 [HEAD=0 EXPECT>=1 @636971bd]
    - `grep -c '^Not done' R` prints 3 [HEAD=3 EXPECT==3 @636971bd GUARD MUTATION: write a deploy, CPU or read-back result into its section] (no deploy)
    - `grep -c -E "(^|[^0-9a-f])[0-9a-f]{32}([^0-9a-f]|$)|CLOUDFLARE_API_TOKEN|@[a-z0-9.-]+\.[a-z]{2,}" R` prints 0 [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: paste an output line holding an email shape, the token name or a 32-hex account id] (17-16's K87 gate)
    - `grep -c '/Users/' R` prints 0 [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: quote the run command with the checkout's absolute path] (no home path in the public record)
    - On PHASE17 PASS only: `grep -c 'PHASE17 PASS (reached on ' R` prints 1 [HEAD=0 EXPECT==1 @636971bd]
    - Scope: `git diff --name-only "$(cat SCRATCH/tsz-gate/tsz-base.txt)" HEAD > SCRATCH/tsz-gate/scope.txt && grep -vxF '.planning/phases/17-changes-travel-between-the-devices/17-RECORD.md' SCRATCH/tsz-gate/scope.txt | grep -v '^\.planning/quick/261216-tsz-' | wc -l` prints 0 [HEAD=0 EXPECT==0 @636971bd GUARD MUTATION: change any script, test or app file] (no script, test or app file changed)
    - `git status --porcelain --untracked-files=no` prints nothing after the last commit
    - `pgrep -fl 'wrangler|workerd|sync-walk|upgrade-walk|17-check'` lists nothing this executor started
  </acceptance_criteria>
  <done>Open at UAT names each row this batch settled, and each row still open, by bug row id and quick id. The upgrade row is named as on Mark's List. Every other open line, and the Not done Deploy, CPU and Remote read-back sections, are unchanged. The SUMMARY carries the result for the orchestrator. Nothing was deployed.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| run output → public repo | walk and suite output, quoted verbatim into a committed record of a public repository |
| record → deploy gate | 17-16 Task 2 deploys only on PHASE17 PASS on main's HEAD, read from "## Automated" |
| checkout → main | the executor's checkout may be a worktree forked from a base other than main's HEAD |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261216-tsz-01 | Tampering | "## Automated" (a PASS the run did not show) | high | mitigate | The result is 17-check.sh's own last line, from GATE/17-check.out, with its exit code. The continue copy's last line is never quoted (Task 2 gate). Nothing is rerun to get a pass, and a differing result is recorded as a flake with both paths. |
| T-261216-tsz-02 | Tampering | the commit the run is on | high | mitigate | Before the run: the checked paths equal main's (git diff --quiet HEAD main), the five sibling SUMMARYs are present, and nothing the check reads is changed. TSZ_BASE in full is written into the record. The executor never rebases or resets the checkout. |
| T-261216-tsz-03 | Information disclosure | 17-RECORD.md in the public repo | medium | mitigate | Gates for a standing 32-hex run, the token name, an email shape and a /Users/ path. Scratch paths under /private/tmp carry no user name. The walks run against the local dev entry only. |
| T-261216-tsz-04 | Elevation of privilege | a deploy or remote call from this item | high | mitigate | No deploy.mjs, deploy-spike.mjs, cf.mjs, remote wrangler command or Cloudflare MCP call. 17-check.sh sends nothing to Cloudflare. The three Not done lines are checked to stay. |
| T-261216-tsz-05 | Denial of service | the run's results (a duplicate Vite or a stray server) | low | mitigate | A process check before each run, allowing only Mark's `vite preview --host`. Stop on anything else, and kill nothing this executor did not start. |
| T-261216-tsz-SC | Tampering | npm installs | low | accept | Nothing is installed. A missing app/node_modules is linked to the main checkout's, which is already installed. |
</threat_model>

<verification>
- 17-check.sh ran once at TSZ_BASE, whose files are main's with the five siblings merged. Its output is in GATE/17-check.out, its exit code in GATE/17-check.exit.
- The record's new run section quotes that last line verbatim and names TSZ_BASE. On FAIL it quotes the failing step's lines.
- The new 33-row table and the five-steps section are filled from the step files.
- The earlier run's lines are kept byte for byte (invariant gate), as are the open lines from A4 on and the three Not done sections.
- Open at UAT names each of the five rows with its quick id. The clause saying the upgrade line has no row is gone.
- The scope gate shows only R (and this item's folder) changed. No deploy.
</verification>

<success_criteria>
- The record says, with evidence from one unaltered run of 17-check.sh on main's HEAD, whether the phase's automated gate stands at PHASE17 PASS. If it does not, it quotes the failing lines.
- A reader can see, step by step, what changed since 6f40734a, and which quick item targeted it.
- Open at UAT is true after the batch, and nothing else in the record moved.
</success_criteria>

<output>
Create `.planning/quick/261216-tsz-after-the-other-five-items-of-this-batch-are-merged-run-plan/261216-tsz-SUMMARY.md` when done. Include TSZ_BASE, main's hash, the process lists, the last line and exit code verbatim, whether the continue run ran, the saved output paths, every acceptance command's output, and the closing line for the orchestrator (PASS: 17-16 Task 2 may go on to Mark's rows before the deploy; FAIL: the failing steps verbatim). No deploy.
</output>
