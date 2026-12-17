---
phase: quick-261216-qpj
plan: 01
quick_id: 261216-qpj
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/store/sync-apply.test.js
  - app/src/store/repository.js
  - .planning/phases/17-changes-travel-between-the-devices/17-06-SUMMARY.md
  - .planning/phases/17-changes-travel-between-the-devices/17-08-SUMMARY.md
autonomous: true
requirements:
  - 17-HOLD-applysent-late-answer-pin

estimate:
  tokens: 50000
  raw_tokens: 50000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "app/src/store/sync-apply.test.js has three new tests in one new describe inside describe('applySent'). Each calls repository.markSent and then repository.applySent with a store-shaped answer: the outcome and body come from decideChange (the store's own rule, app/src/domain/merge.js), at the rev and seq the record's syncMeta row already holds."
    - "Late answer, no pen: applySent resolves { applied: [the version], held: [] }; the stored version and its base are the store body (the base body V1); the row keeps its rev and seq, with no sent mark and no incoming; waitingChanges() is []. This is what the ladder's first CLASH-03 case asserts (app/tests/sync-ladder.test.js lines 487-491)."
    - "Late answer, pen open on the version: applySent resolves { applied: [], held: [the version] }; the stored version is still the edit and the base is the edit; incoming is { rev, seq, body: V1, answer: true }; no sent mark; waitingChanges() is []. applyHeld with no pen then writes V1 as the version and its base, clears incoming, and nothing waits. This is what the ladder's CLASH-03 pen case asserts (lines 504-513)."
    - "Amend save that changes no part: the sent batch equals B1 except for the changed stamp; decideChange answers same with the stored batch B1; after applySent the row has no sent mark, rev and seq unchanged and base B1, applied lists the batch, the stored batch is B1, and waitingChanges() is [] (the batch is not sent again)."
    - "With the three lines of commit ee14762e reverted locally, all three new tests fail and the 89 tests already in the file pass. The failing names are written in the SUMMARY. The file is restored before Task 2 (git diff of app/src/store/repository.js is empty), and the reverted state is never committed."
    - "The comment above the shortcut in applySent says the exception in plain words: the answer counts as met twice only when the stored record is no longer the sent body, or already equals the answer. Only comment lines change in app/src/store/repository.js."
    - "17-06-SUMMARY.md line 116 says plan 17-08's commit ee14762e narrowed the replay guard, and how. 17-08-SUMMARY.md deviation 1 names plan 17-06 as the owner of applySent."
    - "sync-apply.test.js passes alone with 92 tests. One full-suite run, npm --prefix app test, is reported with its file and test counts (expected 213 files and 7166 tests, all passing). Under app/src only sync-apply.test.js and repository.js change."
  artifacts:
    - path: app/src/store/sync-apply.test.js
      provides: "three tests that pin the stillSent clause of the applySent shortcut with store-shaped answers"
      contains: "an amend save that changes no part"
    - path: app/src/store/repository.js
      provides: "the comment above the shortcut naming the exception (comment only)"
      contains: "no longer the sent body"
    - path: .planning/phases/17-changes-travel-between-the-devices/17-06-SUMMARY.md
      provides: "the replay-guard line corrected for ee14762e"
      contains: "ee14762e"
    - path: .planning/phases/17-changes-travel-between-the-devices/17-08-SUMMARY.md
      provides: "deviation 1 naming plan 17-06 as the owner of applySent"
      contains: "plan 17-06's `applySent`"
  key_links:
    - from: app/src/store/sync-apply.test.js
      to: app/src/store/repository.js
      via: "markSent (line 1152) puts the sent mark; applySent (line 1178) meets the answer at the shortcut (lines 1223-1229); the stillSent condition decides whether it goes on to the rows below (lines 1231-1254); applyHeld (line 1333) lands a held answer"
      pattern: "const stillSent = heldRecord !== undefined"
    - from: app/src/store/sync-apply.test.js
      to: app/src/domain/merge.js
      via: "decideChange gives late with current.body for a locked version (line 203) and same with current.body for a batch whose parts did not change (decideStoredBatch, line 179); the tests build their answers from it"
      pattern: "return answer\\('late', false, current.body"
    - from: app/src/store/repository.js
      to: app/tests/sync-ladder.test.js
      via: "the three CLASH-03 and D-11 ladder cases are the only tests that fail today with ee14762e reverted; the new seam tests add three more"
      pattern: "CLASH-03: an edit to a version with a batch on the other device is late on both"
---

<objective>
Pin the applySent late-answer rule at the repository seam, say its exception in the code comment, and correct two phase 17 records. Tests, one comment and two records only; no behaviour change.

Background. Plan 17-08's commit ee14762e changed three lines of applySent in app/src/store/repository.js (lines 1224-1226). A late answer at the base rev (the store's body, at the rev and seq the device's base already holds) is no longer taken for the same answer met twice while the stored record is still the sent body (the stillSent condition). Bishop checked it on 2026-12-16 and found it right (17-HOLD.md lines 91-101). Only the ladder (app/tests/sync-ladder.test.js) pins it: reverting the three lines fails 3 ladder tests, and sync-apply.test.js stays at 89 of 89 either way. That is because its late tests (lines 220-336) answer with a store body other than the base and a seq of their own, which is not what the store sends.

Purpose: a regression in this rule makes an edit wait for ever (the device sends it, the store answers late, the device drops only the mark, and sends it again). A seam test catches that in milliseconds without the two-device ladder.

Output: three tests in app/src/store/sync-apply.test.js, one comment in app/src/store/repository.js, two corrected SUMMARY records, and the quick SUMMARY with the revert proof.

Planning-time observations. These were made on 2026-12-16 at e9567798, on scratch copies of app/src outside the repo; no repo file was edited.
- The diff of ee14762e to app/src/store/repository.js reverse-applies cleanly at HEAD (git apply -R --check). No commit has touched repository.js since ee14762e.
- sync-apply.test.js alone: 89 tests pass.
- Probe results, built code against reverted code:
  - Late, no pen. Built: applied [version], record V1, base V1 at rev 1 and seq 3, nothing waiting. Reverted: applied [], record still the edit, the version waiting again.
  - Late, pen open. Built: held [version], base the edit, incoming { rev 1, seq 3, body V1, answer true }, nothing waiting; applyHeld with no pen lands V1. Reverted: held [], nothing held, the version waiting again.
  - Amend save that changes no part. Built: decideChange gives same with body B1; applied [batch], record B1 (changed back to null), base B1 at rev 1 and seq 6, no sent mark, nothing waiting. Reverted: applied [], record keeps the changed stamp, the batch waiting again.
  - In both versions the sent mark is gone after applySent. So the tests' failing assertions on revert are the waiting list, the applied and held lists, and the record. The mark alone does not tell the two versions apart.

Two places where the task description and the built code differ. Both are settled here from the code, so the executor does not stop on them:
1. The amend-save test. The description says "(the sent body equals the answer body)". The built code shows three things. completeRecord stamps changed on every amend save (app/src/domain/batch.js lines 208-225). When no part is taken, mergeBatch keeps the stored changed and decideStoredBatch answers same with the stored body (app/src/domain/merge.js lines 103-116 and 179). The Worker puts a body in an answer only when it differs from the body sent (app/worker/changes.js lines 523-529). So the store answers an amend save that changes no part with the stored batch, which differs from the sent body in changed only. A store answer never carries a body equal to the one sent. And if it did, stillSent would be false in both versions, so no such test could fail on revert, and Bishop called this a livelock the change fixes. The test therefore uses the store-shaped answer, and the description's "equals" is read as "equal in every part".
2. The comment. The description gives one condition: the stored record is no longer the sent body. The built condition takes the shortcut when the stored record is no longer the sent body, or already equals the answer. The comment states both conditions, because a comment describes the code.

If any outcome the executor sees differs from the ones above, or a new test passes with the three lines reverted, stop and report. Do not change an assertion to fit.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/phases/17-changes-travel-between-the-devices/17-HOLD.md

Read these ranges, not whole files:
- app/src/store/repository.js lines 1149-1260 (markSent, applySent, the shortcut at 1223-1229) and lines 1329-1352 (applyHeld)
- app/src/store/sync-apply.test.js lines 1-80 (joinedDevice, metaRow, titled, change, result, V1, B1, R1), lines 166-373 (describe('applySent'), sendOne, the late tests), lines 1105-1120 (how a test builds an answer with decideChange from a waitingChanges entry)
- app/tests/sync-ladder.test.js lines 476-519 (the two CLASH-03 cases)
- app/src/domain/merge.js lines 103-116 and 171-211
- app/worker/changes.js lines 523-529
- app/src/domain/batch.js lines 208-225

The executor runs one vitest run at a time and starts no Vite server.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Three seam tests with store-shaped answers, and the revert proof</name>
  <files>app/src/store/sync-apply.test.js</files>
  <read_first>
    - app/src/store/repository.js lines 1149-1260 and 1329-1352
    - app/src/store/sync-apply.test.js lines 1-80, 166-373, 1105-1120
    - app/tests/sync-ladder.test.js lines 476-519
    - app/src/domain/merge.js lines 171-211
  </read_first>
  <behavior>
    - Late, no pen: the store body becomes the record and the base; applied lists the version; held is empty; the rev and seq stay; there is no sent mark and no incoming; nothing waits.
    - Late, pen open on V1: held lists the version; the record and the base are the edit; incoming is the store body marked as an answer at the base rev and seq; there is no sent mark; nothing waits. After the pen closes, applyHeld writes the store body as the record and base and clears incoming; nothing waits.
    - Amend save that changes no part: decideChange answers same with B1; the sent mark goes; applied lists the batch; the record and base are B1; nothing waits, so the batch is not sent again.
    - With ee14762e's three lines reverted, each of the three fails.
  </behavior>
  <action>
Before any edit, run git rev-parse HEAD and note the result in the SUMMARY as the quick base (QPJ_BASE). Task 3's scope check uses it.

Add one nested describe inside describe('applySent'), right after the describe 'a late answer for a version with an open pen, at the base rev (the round 4 recheck HIGH)' (it ends at line 336) and before the test 'a bodiless applied answer under a guard ...'. Title it with the words "store-shaped" and "still the sent body", for example: 'store-shaped answers at the base rev while the record is still the sent body (plan 17-08, ee14762e)'. Put a comment of two or three lines above it. It should say: the store's own rule (decideChange) decides each answer, at the rev and seq the record's base already holds; the late tests above answer with another body and a seq of their own, so they pass with or without the rule; each test here fails with ee14762e's three lines reverted.

Shared steps, which a small helper inside the describe may hold:
- Use joinedDevice() and save the record.
- Read the record's row with metaRow, and take the change from waitingChanges(), as the test at lines 1105-1120 does.
- Decide the answer with decideChange. The change is the waiting entry plus size (the length of JSON.stringify of its body). current is { rev: row.rev, seq: row.seq, body: row.base }, plus the links named below.
- Assert inside the test that the decision's outcome and body are as named below. That way the answer shape is the store's, not invented.
- Call repository.markSent with [change(tbl, body, 'op')], as the engine does before each post.
- Call repository.applySent with the same change list and [result('op', outcome, row.rev, row.seq, decidedBody, extra)].
Use the existing helpers (change, result, metaRow, titled, joinedDevice, V1, B1, R1). Read row.seq from the row; do not write the number in.

Test A, the late answer with no pen. Save titled(V1, a new sheet title). links is { locked: 'batch' }, a batch at the store locking V1 as B's batch does in the ladder. Assert the decision is late with body equal to V1. Pass extra { keptIds: ['k-late'] } as the store does, and openPens new Set(). Assert:
- the resolved value equals { applied: [{ tbl: 'versions', id: V1.id, recipeId: R1.id }], held: [] }
- getVersion(V1.id) equals V1
- metaRow matches { rev: row.rev, seq: row.seq, base: V1 }, and its sent and incoming are undefined
- waitingChanges() equals []

Test B, the same late answer with openPens new Set([V1.id]). Assert:
- the resolved value equals { applied: [], held: [{ tbl: 'versions', id: V1.id, recipeId: R1.id }] }
- getVersion(V1.id) equals the edit
- metaRow's base equals the edit, its rev is row.rev, and its incoming equals { rev: row.rev, seq: row.seq, body: V1, answer: true }
- metaRow's sent is undefined
- waitingChanges() equals []
Then call applyHeld({ openPens: new Set() }) and assert:
- its applied equals [{ tbl: 'versions', id: V1.id, recipeId: R1.id }]
- getVersion(V1.id) equals V1
- metaRow matches { rev: row.rev, seq: row.seq, base: V1 }, and its incoming is undefined
- waitingChanges() equals []

Test C, named so that it contains the words 'an amend save that changes no part'. Build the amended batch as structuredClone(B1) with changed set to a fixed ISO string, for example '2026-12-16T10:00:00.000Z'. That is what completeRecord gives for an amend save that keeps both parts. B1.changed is null in the seed. Save it with saveBatch. links is { version: { rev: 1, body: V1 }, versionLocked: false }, as at line 1116. Assert the decision is same with body equal to B1. Use openPens new Set(). Assert:
- metaRow's sent is undefined, and the row matches { rev: row.rev, seq: row.seq, base: B1 }
- the resolved applied equals [{ tbl: 'batches', id: B1.id, recipeId: R1.id }]
- getBatch(B1.id) equals B1
- waitingChanges() equals [] (the batch is not sent again)

In the test name or a one-line comment, say that the store answers with its stored batch because only changed differs (mergeBatch keeps the stored changed when no part is taken). Do not call it a body equal to the sent body. See the objective, settled point 1.

Run the file alone and confirm 92 pass.

Revert proof. It is never committed, and it happens before Task 2 touches repository.js:
1. Confirm git diff --quiet -- app/src/store/repository.js succeeds, so the file equals HEAD.
2. Revert the three lines in two steps, so a failing git is not hidden by a pipe. First write the commit's diff to a file outside the repo: git diff ee14762e^ ee14762e -- app/src/store/repository.js > "$TMPDIR/ee14762e.diff". Then apply it in reverse: git apply -R "$TMPDIR/ee14762e.diff". This applied cleanly at planning time.
3. Run npm --prefix app test -- src/store/sync-apply.test.js once. Send its output to a file outside the repo, for example under $TMPDIR. Expected: exactly the three new tests fail and the other 89 pass. Copy the FAIL lines (the full test names) into the SUMMARY under "Revert proof".
4. Restore with git checkout -- app/src/store/repository.js. Confirm git diff --quiet -- app/src/store/repository.js succeeds.
5. Run the file alone once more: 92 pass.
If a new test passes under the revert, or an old test fails under it, stop and report.

Commit only the test file. Message: "test(261216-qpj): pin the applySent late-answer rule at the repository seam".
  </action>
  <verify>
    <automated>git diff --quiet -- app/src/store/repository.js && npm --prefix app test -- src/store/sync-apply.test.js</automated>
    <automated>grep -c "an amend save that changes no part" app/src/store/sync-apply.test.js   [HEAD=0 EXPECT==1]</automated>
    <automated>grep -c "store-shaped" app/src/store/sync-apply.test.js   [HEAD=0 EXPECT>=1]</automated>
  </verify>
  <done>sync-apply.test.js passes alone with 92 tests. The SUMMARY lists the three new tests' names as failing under the revert, with the other 89 passing. repository.js equals HEAD after the restore. One commit holds the test file only.</done>
</task>

<task type="auto">
  <name>Task 2: Say the exception in the comment above the shortcut</name>
  <files>app/src/store/repository.js</files>
  <read_first>
    - app/src/store/repository.js lines 1219-1230
  </read_first>
  <action>
Line 1223 of app/src/store/repository.js reads "// The same answer met twice: the base already holds it, so only the sent mark goes." Keep that sentence and add one or two plain sentences after it, wrapped like the comments around it (lines up to about 120 characters). Say:
- that a late answer at the base rev looks the same
- that the answer counts as met twice only when the stored record is no longer the sent body, or already equals the answer
- that while the record is still the sent body the answer goes on to the rows below, or the edit would wait for ever
The sentence must contain the words "no longer the sent body". It names both conditions, as settled in the objective (point 2).

Change no code line. The three lines from ee14762e (heldRecord, stillSent, the if) and every other line stay byte for byte. Use plain words, without the condition's identifiers spelled out as code.

Run the file alone once (comment only, so it should be 92 passing). Commit with the message "docs(261216-qpj): say the late-answer exception above the applySent shortcut".
  </action>
  <verify>
    <automated>grep -c "no longer the sent body" app/src/store/repository.js   [HEAD=0 EXPECT==1]</automated>
    <automated>git diff -U0 -- app/src/store/repository.js > "$TMPDIR/qpj-comment.diff" && grep '^[-+]' "$TMPDIR/qpj-comment.diff" | grep -v '^[-+][-+]' | grep -v '^[-+][[:space:]]*//' | wc -l   [invariant: EXPECT==0, only comment lines changed; run before the commit, while the edit is uncommitted]</automated>
    <automated>npm --prefix app test -- src/store/sync-apply.test.js</automated>
  </verify>
  <done>The comment above the shortcut says the exception with both conditions. The commit's diff to repository.js changes only comment lines. The file passes with 92 tests.</done>
</task>

<task type="auto">
  <name>Task 3: Correct the 17-06 and 17-08 records, then one full-suite run</name>
  <files>.planning/phases/17-changes-travel-between-the-devices/17-06-SUMMARY.md, .planning/phases/17-changes-travel-between-the-devices/17-08-SUMMARY.md</files>
  <read_first>
    - .planning/phases/17-changes-travel-between-the-devices/17-06-SUMMARY.md line 116
    - .planning/phases/17-changes-travel-between-the-devices/17-08-SUMMARY.md lines 71-76
  </read_first>
  <action>
In 17-06-SUMMARY.md, line 116 (the "Replay guard in `applySent`" bullet) states the old rule as built. Keep its sentence and append one sentence. It should say that plan 17-08's commit ee14762e narrowed the guard: it now applies only when the stored record is no longer the sent body, or already equals the answer. So a late answer at the base rev, while the record is still the sent body, goes on to the rows below: the store body is taken, or held under an open pen. Before, it dropped only the sent mark and left the edit waiting for ever. Change no other line.

In 17-08-SUMMARY.md, deviation 1's "Flag for review" sentence (line 74) names the wrong plan as the owner of applySent. Change that plan number from 17-07 to 17-06, so it reads "a change to plan 17-06's `applySent`". Leave the frontmatter requires list on line 6 as it is. Change no other line.

Then run the full suite once: npm --prefix app test. The baseline is 213 files and 7163 tests, all passing; expected after this plan is 213 files and 7166 tests. Report the counts in the SUMMARY. If a test outside sync-apply.test.js fails, report its name and output in the SUMMARY and change no file for it. Run that one file alone once to say whether it repeats.

Scope check: git diff --name-only QPJ_BASE -- app/src must list exactly app/src/store/repository.js and app/src/store/sync-apply.test.js. Use the hash noted in Task 1 for QPJ_BASE.

Commit the two records. Message: "docs(261216-qpj): correct the 17-06 and 17-08 records of the applySent replay guard".
  </action>
  <verify>
    <automated>grep -c "ee14762e" .planning/phases/17-changes-travel-between-the-devices/17-06-SUMMARY.md   [HEAD=0 EXPECT==1]</automated>
    <automated>grep -c "17-07's" .planning/phases/17-changes-travel-between-the-devices/17-08-SUMMARY.md   [HEAD=1 EXPECT==0]</automated>
    <automated>grep -c "plan 17-06's \`applySent\`" .planning/phases/17-changes-travel-between-the-devices/17-08-SUMMARY.md   [HEAD=0 EXPECT==1]</automated>
    <automated>npm --prefix app test</automated>
  </verify>
  <done>Both records say what was built. The full suite was run once and its file and test counts are in the SUMMARY. The scope check shows only the two app/src files changed.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| none crossed | Test code in fake-indexeddb, one code comment, two planning records. No user input, no network, no behaviour change, no package added. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261216-qpj-01 | Tampering | app/src/store/repository.js (the revert proof left in place or committed) | high | mitigate | The revert runs before Task 2 on a file that equals HEAD. It is restored with git checkout and checked with git diff --quiet before Task 1's commit, which holds the test file only. Task 2's gate shows only comment lines changed, and Task 3's scope check lists exactly two app/src files. |
| T-261216-qpj-02 | Repudiation | the new tests' expected outcomes (invented, not built) | medium | mitigate | Each answer is built by decideChange and its outcome and body are asserted in the test. The expected repository state is the built code's, confirmed by the planning probe, and matches the ladder's CLASH-03 assertions (sync-ladder.test.js lines 487-491 and 504-513). Any difference stops the executor. |
| T-261216-qpj-03 | Tampering | the verification signal of sync-apply.test.js | low | mitigate | The SUMMARY records the three new tests failing under the revert and passing after the restore, so they pin the rule and do not merely pass. |
| T-261216-qpj-SC | Tampering | npm installs | low | accept | No package is added and nothing is installed. |
</threat_model>

<verification>
- npm --prefix app test -- src/store/sync-apply.test.js: 92 tests pass (was 89).
- Revert proof in the SUMMARY: under the reverted three lines, exactly the three new tests fail and 89 pass. After the restore, git diff of repository.js is empty.
- repository.js: only comment lines differ from QPJ_BASE.
- The two record gates pass (ee14762e named in 17-06 line 116; plan 17-06 named in 17-08 deviation 1).
- One full-suite run, npm --prefix app test, with counts reported (expected 213 files, 7166 tests).
- git diff --name-only QPJ_BASE -- app/src lists exactly app/src/store/repository.js and app/src/store/sync-apply.test.js.
</verification>

<success_criteria>
- The applySent shortcut's stillSent condition is pinned at the repository seam by three store-shaped tests: late with no pen, late with a pen, and an amend save that changes no part. Each fails with ee14762e reverted.
- The code comment says the exception in plain words; no code line changes.
- The 17-06 and 17-08 records match what was built.
- The full suite passes, with its counts reported.
</success_criteria>

<output>
Create `.planning/quick/261216-qpj-pin-the-applysent-late-answer-rule-at-th/261216-qpj-SUMMARY.md` when done. Include QPJ_BASE, the revert proof (the failing test names under the revert), the counts of the file run and the full-suite run, and a line that the amend-save test uses the store-shaped answer (stored batch, changed differs) as settled in the objective.
</output>
