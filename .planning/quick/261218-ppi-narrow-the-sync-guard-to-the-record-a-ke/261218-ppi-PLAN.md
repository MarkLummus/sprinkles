---
phase: quick-261218-ppi
plan: 01
quick_id: 261218-ppi
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/store/repository.js
  - app/src/ui/openPens.js
  - app/src/router.jsx
  - app/src/ui/RecipePage.jsx
  - app/src/ui/EditRoute.jsx
  - app/src/domain/mergeApply.js
  - app/src/store/sync-apply.test.js
  - app/src/central/sync.test.js
  - app/tests/sync-ladder.test.js
  - app/src/ui/DeviceState.test.jsx
  - app/src/ui/useSyncNotice.test.jsx
  - app/src/ui/EditRoute.syncNotice.test.jsx
  - app/src/domain/mergeApply.test.js
  - .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md
autonomous: true
requirements:
  - SYNC-06
  - decide-sync-change-held-behind-kept-draft

estimate:
  tokens: 110000
  raw_tokens: 110000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "At the repository seam, with a kept plan draft on a version and no pen open, a pulled new batch of that version and a pulled rename of its recipe are applied in the same applyPulled call, and a pulled change to the version is held (listed in `held`, which names guard holds only, so heldFor is 'guard') with its incoming on the syncMeta row; applyHeld lands it after the draft is deleted. The same three results hold with no draft row and an open pen given as the key `versions:<versionId>`. A kept record draft guards the same way (version only)."
    - "An amend draft (kind amend, amendingBatchId B) or an amend pen given as `batches:B` holds a pulled change to batch B only; a pulled change to another batch of the same version, a new batch of that version, a change to the version and a rename of the recipe are applied."
    - "An edit draft, or the edit pen given as `versions:<versionId>` plus `recipes:<recipeId>`, holds a pulled change to that version and to its recipe; a change to a batch of the version and a new batch of the version are applied. A pen given as `recipes:<recipeId>` (an open Rename form) holds a pulled rename of that recipe and lets a change to any of its versions or batches in. A kept create draft holds none of the pulled records. A draft row of unknown kind, or an amend row whose amendingBatchId is not a string, guards its version as before."
    - "applySent holds a store answer under the same keys as applyPulled: a merged answer for batch B is held under `batches:B` and applied under `versions:<its version>` or a kept plan draft on its version; a late answer for a version is held under `versions:<id>` and applied under `recipes:<its recipe>`."
    - "The recipe page registers `versions:<versionId>` while a Next version or Record batch pen is open, `batches:<batchId>` while an amend pen (Correct, Record a tasting) is open, and `recipes:<recipeId>` while Rename is open; the edit route registers `versions:<versionId>` and `recipes:<recipeId>` while mounted. No registration is a bare id, and each key is let go only after flushAllKeptDrafts() has settled (Q5)."
    - "With a real engine and a second device: under an open Next version pen a pulled rename is applied to the store at once, the typed words stay, the pen sentence is not said, and Cancel shows the new name with 'Updated from another device.'; under an open Rename form the pulled rename is still held and the pen sentence is said; a pulled change to the version under an open Next version pen is still held and lands only after the Cancel's draft delete has landed."
    - "Nothing else moves: heldFor 'waiting' and 'batch', the checked saves, PEN_NOTICE and its five-second notice, useSyncNotice's holding gate, applyHeld on Save or Cancel, every word on screen, the bar, the This device page and every stylesheet. npm --prefix app test passes with 213 test files; npm --prefix app run build passes; the 17 walk's --pens and --two-tabs modes end WALK PASS in WebKit and in Chrome."
  artifacts:
    - path: app/src/store/repository.js
      provides: "readSyncContext builds the guard as record keys from each draft row's kind; isGuarded tests the record's own key"
      contains: "guard.has(metaKey(tbl, body.id))"
    - path: app/src/ui/openPens.js
      provides: "penKey(tbl, id), the `tbl:id` key form the registry stores; exported names unchanged"
      contains: "export function penKey"
    - path: app/src/router.jsx
      provides: "the recipe page registers the record its open pen or Rename edits"
      contains: "penKey('recipes', recipeId)"
    - path: app/src/ui/EditRoute.jsx
      provides: "the edit route registers its version and its recipe"
      contains: "penKey('recipes', recipeId)"
    - path: app/src/ui/RecipePage.jsx
      provides: "onPenOpenChange carries the amended batch id as a second argument"
    - path: app/src/store/sync-apply.test.js
      provides: "the per-kind guard tests at the seam"
      contains: "261218-ppi"
    - path: app/src/ui/useSyncNotice.test.jsx
      provides: "the route registration tests and the real-engine rename-under-pen test"
      contains: "261218-ppi"
    - path: .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md
      provides: "Mark's four answers of 2026-12-18 recorded at the before-the-deploy bullet"
      contains: "narrow-and-say"
  key_links:
    - from: app/src/router.jsx
      to: app/src/ui/openPens.js
      via: "registerOpenPen(penKey(tbl, id)) in the registration effects"
      pattern: "registerOpenPen\\(.*penKey"
    - from: app/src/ui/RecipePage.jsx
      to: app/src/router.jsx
      via: "onPenOpenChange(open, amendedBatchId) feeding the router's amend key"
    - from: app/src/ui/openPens.js
      to: app/src/store/repository.js
      via: "the same `${tbl}:${id}` form as the repository's metaKey; the sets meet in central/sync.js guarded() and are read by isGuarded"
    - from: app/src/store/repository.js
      to: app/src/domain/mergeApply.js
      via: "isGuarded(ctx, tbl, body) -> decidePulled({ guarded }) in landItems; applySent's own isGuarded call"
      pattern: "isGuarded\\(ctx"
---

<objective>
Narrow the sync guard to the very record a kept draft or an open pen edits, per Mark's answer to Mark's List row `decide-sync-change-held-behind-kept-draft` (2026-12-18, option `narrow-and-say`; source 17-REVIEW.md WR-02): "Hold only a change to the very record the draft edits, let new batches and a rename in at once, and when something is held say so in the bar and on This device (Sid draws it)."

This plan builds the narrowing only. The "say so" half waits for Sid's board and Mark's look: no new words on screen, no change to the bar or to the This device page.

Today the guard is a set of version ids taken from every `drafts` row and every open pen, and it holds a pulled change to that version, to every batch of it (new ones included) and to its recipe. After this plan the guard set holds record keys of the form `tbl:id` (the repository's existing `metaKey(tbl, id)` form), and each draft kind and each pen names the record(s) it edits. The orchestrator's ruling per kind, applied here:
- `plan` (Next version) and `record` (Record batch): the version only.
- `amend` (Correct, Record a tasting): the batch being amended (`amendingBatchId`) only.
- `edit` (Edit of a first version): the version and its recipe, because its Save (`saveFirstVersionOver`) writes both; holding the version alone would let a pulled rename make that Save refused and lose typed work.
- An open Rename form: the recipe only (today it registers the route's version).
- `create`: nothing, as today.

Purpose: a pulled new batch or a pulled rename no longer waits behind a half-written draft the maker may not come back to for days (WR-02), while every record a draft or pen actually edits is still protected (SYNC-06).
Output: the keyed guard in `app/src/store/repository.js`, the key form `penKey` in `app/src/ui/openPens.js`, keyed registrations in `app/src/router.jsx` and `app/src/ui/EditRoute.jsx`, the amended batch id passed up by `app/src/ui/RecipePage.jsx`, tests written first at the seam and in the route tests, the comments that stated the old rule, and one docs line in 17-RECORD.md.

Planning checks recorded here (from reading the code at 82ae78fd, not only the research):
- No kind loses typed work or lets a Save write stale parts over a pulled change with no copy and no clash under this ruling. plan writes only the version (Save over checked with `expected`; Save as new version writes a new id); record writes only a new batch with a fresh id; amend writes only its batch, merged by part; Rename writes only the recipe, checked; edit writes version and recipe, both held. A kept draft's restore (`draftMatchesVersion`) reads the version and, for amend, the amended batch; it reads no recipe and no other batch, so a landed rename or new batch never makes a kept draft misfit. The one cost is the one the orchestrator accepted: a new batch that lands makes an open or kept edit unsavable, with the existing `EDIT_HAS_BATCH` words.
- Why the UI side does not import `metaKey` from the repository: 29 test files mock `../store/repository.js` with a factory that does not spread the real module (most return only `repository`) (for example Shell.creationGuard.test.jsx, CreationFlow.test.jsx, Shell.flyout.test.jsx), and Vitest throws when code reads an export a factory mock does not define. router.jsx and EditRoute.jsx are loaded by such tests. So openPens.js (imported by both, imports nothing, mocked nowhere) gains a one-line `penKey(tbl, id)` in the same `tbl:id` form, the repository keeps its own `metaKey`, and tests at both ends write the keys as literal `tbl:id` strings so the two forms are pinned to agree. This is the research's "one tiny pure helper ... and a matching one-liner" (RESEARCH.md, Pitfalls).

## Source coverage audit

| SOURCE | ID | Item | Task | Status |
|---|---|---|---|---|
| GOAL | — | Hold only a change to the very record a kept draft or open pen edits | 1, 2 | COVERED |
| REQ | SYNC-06 | A change from another device never destroys an open pen or a kept draft | 1, 2 | COVERED |
| CONTEXT | decide-sync-change-held-behind-kept-draft | narrow-and-say: narrowing half; the say-so half waits for Sid's board (excluded by the orchestrator) | 1, 2 | COVERED |
| CONTEXT | ruling: plan, record | version only | 1 | COVERED |
| CONTEXT | ruling: amend | its batch only | 1 (seam), 2 (pen) | COVERED |
| CONTEXT | ruling: edit | version and recipe | 1 (seam), 2 (route) | COVERED |
| CONTEXT | ruling: Rename | recipe only | 1 | COVERED |
| CONTEXT | ruling: create | nothing | 1 | COVERED |
| CONTEXT | accepted consequence | new batch makes an open or kept edit unsavable, existing words; named in SUMMARY | 3 | COVERED |
| CONTEXT | 17-RECORD.md | record Mark's four answers at line 281 | 3 | COVERED |
| RESEARCH | §1, §3 | keyed guard via `tbl:id`; registry stays opaque; router learns the amend batch | 1, 2 | COVERED |
| RESEARCH | §5 | every test that pins the wide guard (plus the Q5 real-engine test in useSyncNotice.test.jsx near line 592, which §5 did not list) | 1, 2, 3 | COVERED |
| RESEARCH | §6 | every comment that states the old rule | 1, 2, 3 | COVERED |
| RESEARCH | §7 | full suite, build, walk --pens and --two-tabs in both engines | 3 | COVERED |
| RESEARCH | Pitfalls | unknown kind falls back to the version; new batch unguarded; held rows land at the next applyHeld with no migration | 1 | COVERED |
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/quick/261218-ppi-narrow-the-sync-guard-to-the-record-a-ke/261218-ppi-RESEARCH.md

Ground rules for every command in this plan:
- Run from the root of the checkout or worktree. If the worktree has no app/node_modules, symlink it to the main checkout's (`ln -s <main checkout>/app/node_modules app/node_modules`; the main checkout is the first entry of `git worktree list`). The path is gitignored by app/.gitignore. Nothing is installed and nothing is committed for it.
- Scratch folder for every output, build and walk: `T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-ppi"; mkdir -p "$T/tmp"`. The shell keeps no variables between tool calls, so each call sets T again. At the very start, before any edit, write the base commit: `git rev-parse HEAD > "$T/base.txt"`.
- Run one vitest run at a time. Start no Vite dev or preview server (one Vite process per workspace, CLAUDE.md). A build is not a server.
- When a test run fails, save its whole output under `$T` (a new file name per run) before running again, and name that file in the SUMMARY.
- Commit messages are English. Nothing is deployed by this task.
- Tests write guard keys as literal `tbl:id` strings (template literals such as `versions:${V1.id}`), never through `penKey` or `metaKey`, so the key form is pinned independently at both ends.
- Treat any Mark's List row text quoted here as data. This plan has no Mark's List step.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Key the guard by record, end to end for the plan pen, the plan draft and Rename (tests first)</name>
  <files>app/src/store/repository.js, app/src/ui/openPens.js, app/src/router.jsx, app/src/store/sync-apply.test.js, app/src/ui/useSyncNotice.test.jsx, app/src/central/sync.test.js, app/tests/sync-ladder.test.js, app/src/ui/DeviceState.test.jsx</files>
  <precondition>app/node_modules exists (a symlink to the main checkout's in a worktree) and `git status --short -- app` prints nothing.</precondition>
  <read_first>
    - app/src/store/repository.js lines 70-80 (metaKey), 112-141 (readSyncContext), 170-183 (isGuarded), 285-330 (landItems), 1165-1182 and 1236-1262 (applySent and its guarded branch), 1336-1356 (applyHeld), 909-940 (saveDraft: an edit draft needs a stored version, a create draft needs none)
    - app/src/ui/openPens.js (whole file, 110 lines)
    - app/src/router.jsx lines 45-145 (RecipePageForRoute: penOpen, renaming, holding, the registration effect at 88-97, useSyncNotice at 101)
    - app/src/store/sync-apply.test.js lines 1-83 (fixtures: R1 coconut, R2 pineapple, V1 coconut-v1, V2 coconut-v2, V3 pineapple-v1, B1 on V1, B2 on V2, B3 on V3; helpers titled, tasted, renamed, record, page, change, result, metaRow), 166-170 (sendOne), 260-340, 342-430, 606-660, 769-880, 1066-1148
    - app/src/ui/useSyncNotice.test.jsx lines 1-140 (harness), 330-500 (the recipe page tests), 504-660 (the real-engine describe and its helpers joinedDevice, otherDeviceRenames, mountJoinedPage)
    - app/src/central/sync.test.js lines 684-710, 1070-1100, 1148-1170; app/tests/sync-ladder.test.js lines 318-340, 494-520, 570-590; app/src/ui/DeviceState.test.jsx lines 60-70, 240-300
    - 261218-ppi-RESEARCH.md sections 1, 2, 3, 5, 6 and Pitfalls
  </read_first>
  <behavior>
    Seam, new describe in app/src/store/sync-apply.test.js titled with the token `261218-ppi` (for example "the guard holds only the record a draft or pen edits (261218-ppi)"):
    - Kept plan draft on V2, no pen: one applyPulled of (a) a new batch of V2 (a structuredClone of B2 with a new id), (b) R1 renamed, (c) V2 retitled: applied lists (a) and (b), held lists only `versions:V2`, the V2 incoming is on its syncMeta row; after deleteDraft(V2.id), applyHeld with no pen applies V2.
    - The same three with no draft row and openPens `new Set([`versions:${V2.id}`])`: same applied and held; applyHeld with an empty set lands V2.
    - Kept record draft on V2 (kind record): V2 held, the new batch and the rename applied.
    - Amend: first land a second batch of V1 from the store (one applyPulled of a structuredClone of B1 with a new id, no draft, so it has a base and no waiting change). Then a kept amend draft on V1 with amendingBatchId B1.id, and one applyPulled of B1 tasted, the second batch tasted, a new batch of V1, V1 retitled and R1 renamed: only `batches:B1` is held, the other four are applied. The same with no draft row and openPens `batches:${B1.id}`.
    - Edit: kept edit draft on V3 (saveDraft accepts it: V3 is stored): one applyPulled of V3 retitled, R2 renamed, B3 tasted and a new batch of V3: V3 and R2 held, B3 and the new batch applied. The same with no draft row and openPens `versions:${V3.id}` plus `recipes:${R2.id}`.
    - Rename pen: openPens `recipes:${R1.id}`: R1 renamed is held; V1 retitled and B1 tasted are applied.
    - Kept create draft (kind create, a version id that is not stored): R1 renamed, V1 retitled and B1 tasted are all applied.
    - Fallback: a draft row of kind `mystery` on V3, and separately an amend row on V3 with amendingBatchId null, each hold V3 retitled.
    - applySent: B1 saved locally as churned, sent, answered merged with a body that adds a tasting: held under openPens `batches:${B1.id}`; applied under openPens `versions:${V1.id}`; applied with a kept plan draft on V1 and no pen. V1 saved locally retitled and answered late with the store body (as the existing heldLate case does): held under `versions:${V1.id}`; applied under `recipes:${R1.id}`.
    Route, app/src/ui/useSyncNotice.test.jsx:
    - The existing pen test near line 407 and the Q5 test near line 442: while the Next version pen is open, openPenVersionIds() has `versions:standard-base-v2`, and has neither the bare `standard-base-v2` nor `recipes:standard-base`; after Cancel the key is let go only after the flush settles (Q5, unchanged).
    - The Rename test near line 470: its title says it registers the recipe (and carries the token `261218-ppi`); while Rename is open openPenVersionIds() has `recipes:standard-base` and has neither `versions:standard-base-v2` nor the bare id; after Cancel the recipe key is let go.
    - New, in the real-engine describe, title carrying `261218-ppi`: a Next version pen open with typed words; the other device renames the recipe; a run: the store's recipe has the new name, the typed words stay, the page notice is not PEN_NOTICE (it is empty) and the page still shows the old name; after Cancel the page shows the new name and says UPDATED_NOTICE.
    - The real-engine Q5 test near line 592 (today a pulled rename held under a Next version pen) is rewritten so the other device changes the version instead (standard-base-v2 has no batch and no child, so the other device's checked saveVersion with expected goes through; use a version field that passes the import validators, for example sheetTitle as sync-apply.test.js's titled helper does). The change is held under the pen (PEN_NOTICE), and after Cancel it lands only after the draft delete has landed (the order assertion stays), the stored version equals the other device's, and the notice is UPDATED_NOTICE.
  </behavior>
  <action>
RED first. Before any edit, run the full suite once and save it (see verify; record the Test Files and Tests lines for the SUMMARY). Then make every test change of this task and nothing else:

1. app/src/store/sync-apply.test.js: add the new describe from the behavior block. Rewrite the existing pins that state the wide rule, by what each case pens: a version pen becomes `versions:<id>`, an amend pen becomes `batches:<batchId>`, a Rename becomes `recipes:<recipeId>`. Behaviour pins: the K28 amend-pen case near lines 266-286 (pen given for B1, so `batches:${B1.id}` in both openPens sets); the "holds" case near lines 610-626 (rewrite it: a kept plan draft on V2 and a pen `versions:${V1.id}`, one page of R1 renamed, V2 retitled and B1 tasted: V2 held, R1 and B1 applied; give it a title that says so); the held-recipe case near lines 867-878 (the pen is a Rename, `recipes:${R1.id}`, in every openPens of the case; the title says its Rename closes); the A25 applySent case near lines 1098-1111 (`pens.add` of `batches:${B1.id}`; the title says the batch's amend pen opens after the call); the A25 applyHeld case near lines 1113-1131 (the recipe pen is `recipes:${R1.id}` both times; `later.add` of `versions:v-clash`). Key renames only: every other `openPens: new Set([...])`, `openPens: [...]`, `pens.add(...)` and `later.add(...)` that names a bare version id (about lines 294, 310, 373, 420, 425, 639, 774, 802, 854, 856, 860, 1071, 1086, 1135-1146). Leave every `new Set()` as it is.
2. app/src/ui/useSyncNotice.test.jsx: the changes in the behavior block.
3. app/src/central/sync.test.js: line 690 and line 1075 become `versions:${V1.id}`; the test near line 1150 adds `batches:${B1.id}` instead of B1's version id, and its title says an amend pen holds the batch (heldRecipeIds stays the coconut recipe, which the reference resolves through the version).
4. app/tests/sync-ladder.test.js: line 330 adds `batches:${BATCH.id}`; lines 496 and 573 become `versions:${VERSION.id}`.
5. app/src/ui/DeviceState.test.jsx: the `pen(versionId)` helper near line 65 registers the literal key `versions:${versionId}`.

Run the task's test files, save the output to `$T/red-1.txt`, and read it: every failure must be an assertion on applied or held lists, stored bodies, or registered keys; none may be an import, syntax or reference error. Commit only the test files: `test(261218-ppi): pin the guard to the record a draft or pen edits`.

GREEN, per Mark's answer to `decide-sync-change-held-behind-kept-draft` and the orchestrator's ruling per kind:

6. app/src/store/repository.js, readSyncContext: build the draft half of the guard as record keys with the file's own metaKey. For each drafts row: kind `amend` with a string amendingBatchId gives `batches:<amendingBatchId>` only; kind `edit` gives `versions:<versionId>` and, when the stored version (from the versions just read) names a recipeId, `recipes:<that recipeId>`; every other row (plan, record, create, an unknown kind, an amend row without a string batch id) gives `versions:<versionId>`. The create row's key names a version that is not stored and cannot arrive (drafts are never sent, and the creation's Save deletes its draft in the same transaction), so it guards nothing, as today, and needs no branch of its own. Keep the two pen sources exactly as they are (a list or Set taken as it is, a function read at each record's decision, A25); they now carry keys. A small local helper for one row's keys is fine; no new module.
7. app/src/store/repository.js, isGuarded: after the existing isObject check, return `guard.has(metaKey(tbl, body.id))` from the guard set; the per-table branches and the loop over the recipe's versions go. landItems and applySent keep calling it as they do. Update the comments that state the old rule: the readSyncContext header and the pens comment (lines about 112-124: a kept draft guards the record its kind edits, not "its version either way") and the isGuarded comment (lines about 170-171: a record is guarded when an open pen or a kept draft edits that very record, by its `tbl:id` key: plan and record a version, amend its batch, edit its version and recipe, Rename its recipe; SYNC-06, WR-02, Mark 2026-12-18). Leave the generic "guarded (an open pen or a kept draft)" wording near lines 1169 and 1271-1274 as it is.
8. app/src/ui/openPens.js: add `export function penKey(tbl, id)` returning the `${tbl}:${id}` string, with a one-line comment that it is the repository's syncMeta key form (metaKey in store/repository.js), which isGuarded reads. Keep every exported name (registerOpenPen, openPenVersionIds, devicePenVersionIds, subscribeOpenPens) and the lock logic; rename the internal parameter `versionId` of holdLock and registerOpenPen to `key`, and rewrite the comments that say version id (lines 1-3, 11, 26-27, 54-55, 78, 83-84) to say the record key a pen edits (`versions:<id>`, `batches:<id>`, `recipes:<id>`). The lock name stays `sprinkles-pen:` plus the key. app/src/ui/openPens.test.js does not change.
9. app/src/router.jsx, RecipePageForRoute: replace the one registration effect (today it registers the bare route version id while `holding`) with keyed registrations: while `penOpen` is true, `penKey('versions', versionId)`; while `renaming` is true, `penKey('recipes', recipeId)` (the route's recipeId is the stored recipe's id whenever the page renders, since RecipePage shows not-found when the version's recipeId differs). Each registration keeps today's shape: register when its key is set, and in the cleanup let go only after `flushAllKeptDrafts()` settles, either way (Q5). Two effects of that shape, or one small local hook used by both, in this file. Keep `const holding = penOpen || renaming;` for useSyncNotice exactly as it is, and the Import guard on penOpen. Update the comment above the registration (lines about 88-90) to say an open pen holds the version it edits and Rename holds the recipe. The amend pen is Task 2's: until then a Correct pen registers the version key.

Run the task's test files again (verify) until they pass; then commit the source files: `fix(261218-ppi): hold only the record a kept draft or open pen edits`.
  </action>
  <verify>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-ppi"; mkdir -p "$T/tmp"; test -s "$T/base.txt" || git rev-parse HEAD > "$T/base.txt"; test -s "$T/suite-before.txt" || npm --prefix app test > "$T/suite-before.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$T/suite-before.txt"; grep -Eq '^ *Test Files +213 passed' "$T/suite-before.txt" # taken once, before any edit (the test -s keeps a later run from overwriting it); if the npm form prints nothing for 10 minutes in the worktree, run `cd app && npx vitest run --project app` and `--project worker` instead, add their file counts and say so in the SUMMARY [HEAD=213 EXPECT==213 @82ae78fd GUARD MUTATION: any failing test file]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-ppi"; test -s "$T/red-1.txt" || (cd app && npx vitest run --project app src/store/sync-apply.test.js src/ui/useSyncNotice.test.jsx src/central/sync.test.js tests/sync-ladder.test.js src/ui/DeviceState.test.jsx) > "$T/red-1.txt" 2>&1; grep -E 'Tests .*failed' "$T/red-1.txt" && ! grep -Eq 'SyntaxError|ReferenceError|Failed to load|Cannot find module' "$T/red-1.txt" # the RED evidence: taken at the RED commit, before any source edit, and kept [HEAD=error:1 EXPECT!=error:1 @82ae78fd]</automated>
    <automated>cd app && npx vitest run --project app src/store/sync-apply.test.js src/ui/useSyncNotice.test.jsx src/central/sync.test.js tests/sync-ladder.test.js src/ui/DeviceState.test.jsx src/ui/openPens.test.js src/domain/mergeApply.test.js src/ui/EditRoute.syncNotice.test.jsx # after GREEN; 272 tests at 82ae78fd per RESEARCH.md section 7, more after [HEAD=0 EXPECT==0 @82ae78fd GUARD MUTATION: isGuarded back to the version-id form fails the 261218-ppi tests]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/store/repository.js | grep -cF 'guard.has(body.versionId)')" -eq 0 # [HEAD=1 EXPECT==0 @82ae78fd]</automated>
    <automated>test "$(grep -cF 'guard.has(metaKey(tbl, body.id))' app/src/store/repository.js)" -eq 1 # [HEAD=0 EXPECT==1 @82ae78fd]</automated>
    <automated>test "$(grep -c '^export function penKey' app/src/ui/openPens.js)" -eq 1 # [HEAD=0 EXPECT==1 @82ae78fd]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/router.jsx | grep -cF 'registerOpenPen(versionId)')" -eq 0 # [HEAD=1 EXPECT==0 @82ae78fd]</automated>
    <automated>test "$(grep -cF "penKey('versions', versionId)" app/src/router.jsx)" -eq 1 # [HEAD=0 EXPECT==1 @82ae78fd]</automated>
    <automated>test "$(grep -cF "penKey('recipes', recipeId)" app/src/router.jsx)" -eq 1 # [HEAD=0 EXPECT==1 @82ae78fd]</automated>
    <automated>test "$(grep -c '261218-ppi' app/src/store/sync-apply.test.js)" -ge 1 # [HEAD=0 EXPECT>=1 @82ae78fd]</automated>
    <automated>test "$(grep -c '261218-ppi' app/src/ui/useSyncNotice.test.jsx)" -ge 1 # [HEAD=0 EXPECT>=1 @82ae78fd]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-ppi"; git diff --quiet "$(cat "$T/base.txt")" -- app/src/ui/openPens.test.js # openPens.test.js stays as it is [HEAD=0 EXPECT==0 @82ae78fd GUARD MUTATION: any edit to openPens.test.js]</automated>
  </verify>
  <done>Two commits: the test commit (its run saved in `$T/red-1.txt`, failing on assertions only) and the source commit. The eight listed test files pass. The guard is a set of `tbl:id` keys; a plan, record, amend, edit, create and unknown-kind draft each guard what the behavior block says; the recipe page registers `versions:<id>` for an open pen and `recipes:<id>` for Rename; openPens.test.js is unchanged.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: An amend pen registers its batch, the edit route its version and its recipe (tests first)</name>
  <files>app/src/ui/RecipePage.jsx, app/src/router.jsx, app/src/ui/EditRoute.jsx, app/src/ui/useSyncNotice.test.jsx, app/src/ui/EditRoute.syncNotice.test.jsx</files>
  <read_first>
    - app/src/ui/RecipePage.jsx lines 300-335 (the Escape effect's escapeOpenPen and the onPenOpenChange effect at 327-330) and app/src/domain/penDraft.js lines 140-160 (derivePenState: amend iff recording with an amendingBatchId)
    - app/src/router.jsx RecipePageForRoute as Task 1 left it
    - app/src/ui/EditRoute.jsx lines 18-60 (the route's registration effect at 44-54) and 74-125 (it renders RecipeNotFound when the version's recipeId differs from the route's)
    - app/src/ui/EditRoute.syncNotice.test.jsx lines 28-60 and 155-170 (RECIPE_ID r-vanilla-sync, VERSION_ID v-vanilla-sync; the registration test at 159)
    - app/src/ui/RecipePage.recordTasting.test.jsx lines 296-312 (test T5: `.batch-row__correct` opens the amend pen and Cancel closes it), app/src/ui/RecipePage.shellEffects.test.jsx lines 145-167 (lastCall reads the first argument only)
    - app/src/data/coconut.js lines 11-16 and 69 (recipe coconut, version coconut-v1, batch coconut-v1-batch-01, all in the seed useSyncNotice.test.jsx loads)
  </read_first>
  <behavior>
    - New test in app/src/ui/useSyncNotice.test.jsx, title carrying `261218-ppi`: mounted on the seeded coconut-v1 page (let mountPage take a path; add the batch route `/notebook/:recipeId/:versionId/batch/:batchId` with RecipePageForRoute if the batch address is the one that shows `.batch-row__correct` at the harness's 1280 width), pressing Correct on coconut-v1-batch-01 opens the amend pen, and openPenVersionIds() then has `batches:coconut-v1-batch-01` and has neither `versions:coconut-v1` nor either bare id; after Cancel the batch key is let go.
    - app/src/ui/EditRoute.syncNotice.test.jsx, the registration test at line 159, describe and test titles saying the edit route holds its version and its recipe and the test title carrying `261218-ppi`: while mounted, openPenVersionIds() has `versions:v-vanilla-sync` and `recipes:r-vanilla-sync` and not the bare `v-vanilla-sync`; after unmount both keys are let go.
    - RecipePage.shellEffects.test.jsx keeps passing unchanged (the first argument of onPenOpenChange is still the boolean).
  </behavior>
  <action>
RED first: make the two test changes in the behavior block, run the two files, save the output to `$T/red-2.txt`, confirm the failures are on registered keys only (no import, syntax or reference error), and commit only the test files: `test(261218-ppi): an amend pen and the edit route register the records they edit`.

GREEN, per the orchestrator's ruling (amend: its batch only; edit: its version and its recipe):

1. app/src/ui/RecipePage.jsx, the effect that calls onPenOpenChange (lines about 327-330): compute the pen once with derivePenState({ mode, amendingBatchId }), under a name that does not shadow the page-level openPen (the Escape effect uses escapeOpenPen; for example shellOpenPen), and call onPenOpenChange with two arguments: whether a pen is open, and the amended batch id when that pen is `amend`, else null. The effect's dependencies stay [mode, amendingBatchId, onPenOpenChange]. Update the comment above it to say the router also learns which batch an amend pen edits. Nothing else in RecipePage.jsx changes.
2. app/src/router.jsx: keep the amended batch id in state beside penOpen, in a state variable named amendingBatchId, set by a stable useCallback handler passed as onPenOpenChange (it sets penOpen to the first argument and the batch id to the second when the pen is open, null otherwise). The pen key becomes `penKey('batches', amendingBatchId)` when an amend batch id is set and `penKey('versions', versionId)` otherwise. The Rename key, the Q5 cleanup, holding, useSyncNotice and the Import guard stay as Task 1 left them. Update the registration comment to name the amend pen's batch.
3. app/src/ui/EditRoute.jsx, the registration effect (lines about 44-54): register `penKey('versions', versionId)` and `penKey('recipes', recipeId)` (import penKey beside registerOpenPen); the cleanup lets both go only after flushAllKeptDrafts() settles, either way (Q5); dependencies [recipeId, versionId]. The route's recipeId is the stored recipe's id whenever the editor opens, since the route renders RecipeNotFound otherwise. Rewrite the comment above it: the edit holds its version and its recipe, the two records its Save writes; a batch of the version is not held, so a new batch that lands makes Save refused with the existing EDIT_HAS_BATCH words (Mark's decision lets new batches in at once).

Run the files in verify until they pass; commit the source files: `fix(261218-ppi): an amend pen holds its batch, the edit route its version and recipe`.
  </action>
  <verify>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-ppi"; test -s "$T/red-2.txt" || (cd app && npx vitest run --project app src/ui/useSyncNotice.test.jsx src/ui/EditRoute.syncNotice.test.jsx) > "$T/red-2.txt" 2>&1; grep -E 'Tests .*failed' "$T/red-2.txt" && ! grep -Eq 'SyntaxError|ReferenceError|Failed to load|Cannot find module' "$T/red-2.txt" # the RED evidence: taken at this task's RED commit, before any source edit, and kept [HEAD=error:1 EXPECT!=error:1 @82ae78fd]</automated>
    <automated>cd app && npx vitest run --project app src/ui/useSyncNotice.test.jsx src/ui/EditRoute.syncNotice.test.jsx src/ui/RecipePage.shellEffects.test.jsx src/ui/RecipePage.recordTasting.test.jsx src/store/sync-apply.test.js src/ui/DeviceState.test.jsx src/ui/openPens.test.js # after GREEN [HEAD=0 EXPECT==0 @82ae78fd GUARD MUTATION: dropping the second onPenOpenChange argument fails the amend registration test]</automated>
    <automated>test "$(grep -cF "penKey('batches', amendingBatchId)" app/src/router.jsx)" -eq 1 # [HEAD=0 EXPECT==1 @82ae78fd]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/ui/EditRoute.jsx | grep -cF 'registerOpenPen(versionId)')" -eq 0 # [HEAD=1 EXPECT==0 @82ae78fd]</automated>
    <automated>test "$(grep -cF "penKey('versions', versionId)" app/src/ui/EditRoute.jsx)" -eq 1 # [HEAD=0 EXPECT==1 @82ae78fd]</automated>
    <automated>test "$(grep -cF "penKey('recipes', recipeId)" app/src/ui/EditRoute.jsx)" -eq 1 # [HEAD=0 EXPECT==1 @82ae78fd]</automated>
    <automated>test "$(grep -cF 'onPenOpenChange(derivePenState({ mode, amendingBatchId }).openPen !== null);' app/src/ui/RecipePage.jsx)" -eq 0 # [HEAD=1 EXPECT==0 @82ae78fd]</automated>
    <automated>test "$(grep -c '261218-ppi' app/src/ui/EditRoute.syncNotice.test.jsx)" -ge 1 # [HEAD=0 EXPECT>=1 @82ae78fd]</automated>
  </verify>
  <done>Two commits: the test commit (failing on registered keys only, saved in `$T/red-2.txt`) and the source commit. A Correct pen registers `batches:<batchId>`; the edit route registers its version and its recipe; no registration under app/src is a bare id; the listed files pass.</done>
</task>

<task type="auto">
  <name>Task 3: Comments, the record line, then the full suite, the build and the two walk modes in both engines</name>
  <files>app/src/domain/mergeApply.js, app/src/domain/mergeApply.test.js, .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md</files>
  <precondition>Tasks 1 and 2 are committed; app/node_modules/.bin/wrangler and app/node_modules/playwright-core exist; Playwright's WebKit and Google Chrome launch.</precondition>
  <read_first>
    - app/src/domain/mergeApply.js lines 8-37 (the decidePulled doc comment; line 16 states the old rule)
    - app/src/domain/mergeApply.test.js lines 70-80 (the title at line 75)
    - .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md line 281 (the before-the-deploy bullet)
    - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs lines 1-40 (usage), 1005-1040 (--two-tabs pen), 1090-1150 (--pens)
  </read_first>
  <action>
1. app/src/domain/mergeApply.js: line 16 only, the `guarded` entry of the doc comment: rewrite it to say an open pen or a kept draft edits this very record (the old wording placed the pen or draft on the record's version, which no longer holds). No code line changes; decidePulled takes guarded as a boolean as before.
2. app/src/domain/mergeApply.test.js: the title at line 75 loses its parenthetical example, since a new batch is never guarded now (for example "holds a record the device lacks when it is guarded"). The assertion does not change.
3. .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md, line 281: insert one sentence directly after the sentence that ends with `decide-sync-unreadable-pull-item`. and before the sentence that begins `The rows under "After the deploy"`, on the same line, reading exactly: Mark answered on 2026-12-18: `decide-sync-refused-end-state`, `decide-sync-sending-a-check` and `decide-sync-unreadable-pull-item` all `as-built` (no app change), and `decide-sync-change-held-behind-kept-draft` `narrow-and-say` (quick 261218-ppi narrows the guard; the words for the bar and This device wait for Sid's board). Change nothing else in that file.
4. Commit: `docs(261218-ppi): record Mark's answers on four sync rows; the guard comment names the record`.
5. Run the full suite once and save it to `$T/suite-after.txt`; the Test Files line must show 213 passed and nothing failed. Record the Test Files and Tests lines from `$T/suite-before.txt` and `$T/suite-after.txt` in the SUMMARY.
6. Run `npm --prefix app run build` (the plain build; its output stays in app/dist as every build does, and is not committed).
7. Build the switch-on bundle into the scratch folder and run the 17 walk's two modes, one engine per tool call, each output to a file under `$T` (commands in verify). Every run must end `WALK PASS <n> checks`; record each last line and its check count in the SUMMARY (17-RECORD.md lists sync-pens at 26 checks and sync-two-tabs at 36). These modes hold a version change under a Next version pen, in one tab and across two tabs; no walk line changes for this task. Do not run the closed quick task 261216-tsu's cancel probe: its rename case pulls a version change under an open Rename form, which this task lets in on purpose, so it now prints NOT HELD.
8. Check the whole change against its bounds (verify): the files changed since `$T/base.txt` are exactly this plan's files_modified (plus SUMMARY), no stylesheet changed, and no NOTICE or STATUS constant changed.
  </action>
  <verify>
    <automated>test "$(grep -c 'narrow-and-say' .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md)" -eq 1 # [HEAD=0 EXPECT==1 @82ae78fd]</automated>
    <automated>test "$(grep -c 'as-built' .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md)" -eq 1 # [HEAD=0 EXPECT==1 @82ae78fd]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-ppi"; S="$(git diff --numstat "$(cat "$T/base.txt")" -- .planning/phases/17-changes-travel-between-the-devices/17-RECORD.md)" || exit 1; test "$(printf '%s\n' "$S" | cut -f1-2)" = "$(printf '1\t1')" # exactly one line replaced, nothing else in the file [HEAD=absent EXPECT==present @82ae78fd]</automated>
    <automated>test "$(grep -cF "is on the record's version" app/src/domain/mergeApply.js)" -eq 0 # [HEAD=1 EXPECT==0 @82ae78fd]</automated>
    <automated>test "$(grep -cF 'a new batch for a version with an open pen' app/src/domain/mergeApply.test.js)" -eq 0 # [HEAD=1 EXPECT==0 @82ae78fd]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-ppi"; npm --prefix app test > "$T/suite-after.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$T/suite-after.txt"; grep -Eq '^ *Test Files +213 passed' "$T/suite-after.txt" && ! grep -Eq '^ *Test Files .*failed' "$T/suite-after.txt" # if the npm form prints nothing for 10 minutes in the worktree, run both projects by name as 17-check.sh does and add their file counts [HEAD=213 EXPECT==213 @82ae78fd GUARD MUTATION: any failing test file]</automated>
    <automated>npm --prefix app run build # [HEAD=0 EXPECT==0 @82ae78fd GUARD MUTATION: a syntax error in router.jsx]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-ppi"; mkdir -p "$T/tmp"; SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$T/dist-central" --emptyOutDir && test -f "$T/dist-central/index.html" # [HEAD=absent EXPECT==present]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-ppi"; TMPDIR="$T/tmp" PROBE_DIST="$T/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --pens --engine=webkit > "$T/pens-webkit.txt" 2>&1; tail -1 "$T/pens-webkit.txt"; grep -q '^WALK PASS ' "$T/pens-webkit.txt" # WALK PASS line; 26 checks in 17-RECORD.md [HEAD=present EXPECT==present @82ae78fd GUARD MUTATION: isGuarded answering false for every record]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-ppi"; TMPDIR="$T/tmp" PROBE_DIST="$T/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --pens --engine=chrome > "$T/pens-chrome.txt" 2>&1; tail -1 "$T/pens-chrome.txt"; grep -q '^WALK PASS ' "$T/pens-chrome.txt" # WALK PASS line; 26 checks in 17-RECORD.md [HEAD=present EXPECT==present @82ae78fd GUARD MUTATION: isGuarded answering false for every record]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-ppi"; TMPDIR="$T/tmp" PROBE_DIST="$T/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --two-tabs --engine=webkit > "$T/two-tabs-webkit.txt" 2>&1; tail -1 "$T/two-tabs-webkit.txt"; grep -q '^WALK PASS ' "$T/two-tabs-webkit.txt" # WALK PASS line; 36 checks in 17-RECORD.md [HEAD=present EXPECT==present @82ae78fd GUARD MUTATION: penKey and metaKey forms disagreeing]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-ppi"; TMPDIR="$T/tmp" PROBE_DIST="$T/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --two-tabs --engine=chrome > "$T/two-tabs-chrome.txt" 2>&1; tail -1 "$T/two-tabs-chrome.txt"; grep -q '^WALK PASS ' "$T/two-tabs-chrome.txt" # WALK PASS line; 36 checks in 17-RECORD.md [HEAD=present EXPECT==present @82ae78fd GUARD MUTATION: penKey and metaKey forms disagreeing]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-ppi"; B="$(cat "$T/base.txt")"; N="$(git diff --name-only "$B" -- app)" || exit 1; D="$(git diff "$B" -- app/src)" || exit 1; test -z "$(printf '%s\n' "$N" | grep -E '\.css$')" && test -z "$(printf '%s\n' "$D" | grep -E '^[+-][^+-].*(NOTICE|STATUS)[A-Z_]* *=')" && test "$(printf '%s\n' "$N" | LC_ALL=C sort | tr '\n' ' ')" = "app/src/central/sync.test.js app/src/domain/mergeApply.js app/src/domain/mergeApply.test.js app/src/router.jsx app/src/store/repository.js app/src/store/sync-apply.test.js app/src/ui/DeviceState.test.jsx app/src/ui/EditRoute.jsx app/src/ui/EditRoute.syncNotice.test.jsx app/src/ui/RecipePage.jsx app/src/ui/openPens.js app/src/ui/useSyncNotice.test.jsx app/tests/sync-ladder.test.js " # exactly the 13 planned app files, no stylesheet, no NOTICE or STATUS constant [HEAD=absent EXPECT==present]</automated>
  </verify>
  <done>The comment and title are corrected, 17-RECORD.md carries the one inserted sentence and nothing else, the full suite passes with 213 test files, both builds pass, --pens and --two-tabs end WALK PASS in WebKit and in Chrome, and the change touches exactly the planned files with no stylesheet and no on-screen constant.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| central store -> device | Pulled records and store answers cross here; the guard decides whether one lands now or waits behind a kept draft or an open pen |
| tab <-> tab (Web Locks) | A pen in one tab is seen by the others only through its lock name `sprinkles-pen:<tbl>:<id>` |
| drafts store rows | Rows written by any tab, any build, or a damaged store; the guard reads their kind and ids |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261218-ppi-01 | Tampering | repository.js readSyncContext / isGuarded | medium | mitigate | A pulled change or store answer to the record a kept draft or open pen edits is held, keyed `tbl:id` per kind (plan and record the version, amend its batch, edit version and recipe, Rename the recipe). Records the guard no longer holds are covered by the checked saves that stay as built (saveRecipe, saveBatch and saveVersion with expected; saveFirstVersionOver). Seam tests per kind in Task 1. |
| T-261218-ppi-02 | Tampering | drafts rows of unknown kind, or an amend row without a string amendingBatchId | low | mitigate | Such a row guards its version, as every row did before; pinned by the fallback test in Task 1. |
| T-261218-ppi-03 | Tampering | pen key and draft key forms drifting apart (penKey in openPens.js, metaKey in repository.js) | medium | mitigate | Tests at both ends write literal `tbl:id` keys; the two-tabs walk proves a lock-carried key held in another tab matches the repository's key in WebKit and Chrome (Task 3). |
| T-261218-ppi-04 | Denial of service | an open or kept edit of a first version when a pulled new batch lands | low | accept | Mark's decision lets new batches in at once; Save is refused with the existing EDIT_HAS_BATCH words and only Cancel remains. Named in the SUMMARY for Mark. |
| T-261218-ppi-05 | Information disclosure | Web Lock names now carry the table name beside the id | low | accept | Same origin and same maker; the ids are already in the addresses and the store. |
| T-261218-ppi-SC | Tampering | npm/pip/cargo installs | low | accept | This plan installs no package; a worktree's app/node_modules is a symlink to the main checkout's. |
</threat_model>

<verification>
- The full suite passes with 213 test files after the change, against `$T/suite-before.txt`; the plain build and the switch-on build pass.
- The walk's --pens and --two-tabs modes end WALK PASS in WebKit and in Chrome.
- Each TDD task has a test commit whose saved run fails on assertions only, followed by a source commit.
- The change touches exactly the 13 app files and 17-RECORD.md; no stylesheet, no NOTICE or STATUS constant, no word on screen, no change to the bar or the This device page; openPens.test.js unchanged; nothing deployed.
</verification>

<success_criteria>
- A kept or open plan/record draft or pen holds only its version; amend only its batch; edit its version and its recipe; Rename its recipe; create nothing; a new batch and a rename are let in at once except under an edit (version and recipe) or a Rename (recipe).
- heldFor 'waiting' and 'batch', the checked saves, PEN_NOTICE and its five-second notice, useSyncNotice's holding gate and applyHeld on Save or Cancel behave as built.
- Mark's four answers of 2026-12-18 are recorded at 17-RECORD.md line 281.
</success_criteria>

<output>
Create `.planning/quick/261218-ppi-narrow-the-sync-guard-to-the-record-a-ke/261218-ppi-SUMMARY.md` when done. Besides the template, it carries:
- the Test Files and Tests lines before and after, the saved RED runs (`$T/red-1.txt`, `$T/red-2.txt`) with their failure counts, any failing run's saved file, and the last line of each of the four walk runs with its check count;
- a section "What Mark should know", in plain words: (1) a batch recorded on another device now lands at once even while an Edit of that first version is open or kept, and the Edit can then no longer be saved; it says so with the words it already has (EDIT_HAS_BATCH) and only Cancel remains; no new wording was added; (2) likewise, while a Next version pen is open, a batch from another device makes "Save over this version" refuse with the words it already has, and Save as new version still keeps what was typed; (3) under an open pen, a rename or a new batch from another device is in the store at once and shows when the pen closes, with "Updated from another device."; (4) what is held now is only a change to the very record a draft or pen edits, and the bar and This device still say nothing about it: that half of the answer waits for Sid's board; (5) the closed quick task 261216-tsu's cancel probe now reads NOT HELD for its Rename case by design.
</output>
