# Quick 261218-ppi: narrow the sync guard to the record a kept draft or open pen edits - Research

**Researched:** 2026-12-18. **Method:** code reading and one timed test run; no web search, no library research. Nothing under `app/` was edited.
**Confidence:** HIGH for the code facts (every line below was opened this session); MEDIUM where marked "reading" (reasoned from the code, not probed in a browser).

<user_constraints>
## User Constraints (Mark's List row `decide-sync-change-held-behind-kept-draft`, answered 2026-12-18, option `narrow-and-say`)

"Hold only a change to the very record the draft edits, let new batches and a rename in at once, and when something is held say so in the bar and on This device (Sid draws it)."

This task is the narrowing only. No new words, no change to the bar or This device. Stay as built: `heldFor` 'waiting' and 'batch', the checked saves (`saveRecipe` with `expected`, `saveBatch` with `expected`, `saveVersion` with `expected`, `saveFirstVersionOver`), the pen sentence (`PEN_NOTICE`) and its five-second notice, and `applyHeld` landing a held change on Save or Cancel.
</user_constraints>

## Summary

The guard is one string set of version ids, built in two places and read in one. The narrowing is small if the set holds record keys instead of bare version ids, and the registry stays opaque (it never parses a key). Three things in the orchestrator's reading do not hold and need a decision before planning (section "Where the reading does not hold").

**Primary recommendation:** make the guard set hold `tbl:id` keys (the repository already has `metaKey(tbl, id)` = `` `${tbl}:${id}` ``, `repository.js:80`), so `isGuarded` becomes `guard.has(metaKey(tbl, body.id))` and the recipe loop goes. Each pen and each draft row names the record(s) it edits (table below). Keep the exported names in `openPens.js`; change comments.

## 1. Where a guard is made, read and acted on [VERIFIED: files read this session]

**Made (two sources, joined at decision time):**
- Kept drafts: `readSyncContext`, `repository.js:116-141`. Line 124 `const draftVersionIds = new Set(drafts.map((draft) => draft.versionId));` takes every row of `drafts`, whatever its kind. Line 126 `staticGuard` (openPens as list or Set, plus drafts); line 130 `guardNow: () => staticGuard ?? new Set([...(penSource() ?? []), ...draftVersionIds])` (openPens as a function, read at each record's decision, A25).
- Open pens: `openPens.js` `registerOpenPen(versionId)` line 56, a `Map` keyed by id with a count; `holdLock` line 28 asks `locks.request('sprinkles-pen:' + versionId, { mode: 'shared' })` (line 40); `openPenVersionIds()` line 79 (this tab); `devicePenVersionIds()` line 85 adds every held lock whose name starts `sprinkles-pen:` (lines 94-96, `lock.name.slice(LOCK_PREFIX.length)`).
- Callers of `registerOpenPen`: `router.jsx:94` (`registerOpenPen(versionId)` while `holding = penOpen || renaming`, lines 91-97) and `EditRoute.jsx:50` (`registerOpenPen(versionId)` for the whole route). Nothing else.
- Handed to the engine: `DeviceState.jsx:100` `{ repository, openPens: devicePenVersionIds, tabPens: openPenVersionIds }`; `central/sync.js:224-227` `guarded(call)` unions both into one Set and passes it as a function to `applyPulled`, `applySent`, `retrySetAside`, `applyHeld` (sync.js lines 342, 354, 380, 395, 409, 567). `DeviceState.jsx:205-210` runs `engine.applyHeld()` when a key leaves `openPenVersionIds()` (set difference; works on any string key).

**Read (one place):** `isGuarded(ctx, tbl, body)`, `repository.js:172-183`:
```
if (tbl === 'versions') return guard.has(body.id);
if (tbl === 'batches') return guard.has(body.versionId);
if (tbl === 'recipes') { for (const version of ctx.records.versions.values()) if (version.recipeId === body.id && guard.has(version.id)) return true; }
```
Callers of `isGuarded`: `landItems` line 299 (`isGuarded(ctx, tbl, local ?? item.body)`, which serves `applyPulled`, `retrySetAside`, `applyHeld`) and `applySent` line 1245 (only when the answer body differs from the sent local record). `decidePulled` (`mergeApply.js:39`) takes `guarded` as a plain boolean and needs no code change.

**Acted on:** `decidePulled` returns `hold`/`heldFor: 'guard'` (line 43); `landItems` writes the incoming to the syncMeta row and lists the record in `out.held` for `'guard'` only (lines 317-325); `applyHeld` (line 1336) decides every held incoming again each run and when a pen key leaves the set.

**Web Lock names:** `sprinkles-pen:<id>` (shared) per pen. Plus the unrelated sync lock `SYNC_LOCK_NAME`.

## 2. Per kind: what the Save writes, what the form was filled from, what identifies it

Draft row fields today (`buildDraftRecord`, `draft.js:57-79`): `shapeVersion, versionId, kind, payload, amendingBatchId, amendBaseline, amendOpener, penOpenedAt, updatedAt`; an edit row adds `baseFingerprint` (`useKeptDraft.js` persist effect). The `drafts` store is keyed by `versionId` (one draft per version). Pen registration carries a version id only.

| Kind | Form filled from | Save writes | Row/registration identifies it by | Orchestrator's reading holds? |
|---|---|---|---|---|
| `plan` (Next version) | the version (rows, method, notes); sibling versions for label check | Save as new version: `createVersion(child)`, a NEW version, parent never written (`useVersionPen.js:215`). Save over: `saveVersion(updated, { expected: version })` (`:257`) | `versionId` | YES: holds `versions:<id>` only |
| `record` (Record batch) | the version (snapshot) + catalog | `saveBatch(record)`, a NEW batch with a fresh id (`useBatchRecording.js:492`); `createBatch` snapshots the version's rows (`batch.js:194-200`) | `versionId`, `amendingBatchId: null` | YES: holds `versions:<id>` only. The version must stay held, since the new batch copies its rows |
| `amend` (Correct, Record a tasting) | the batch (`amendFromRef`) | `saveBatch(record, { expected: amendedFrom })` (`:460`), checked, `mergeBatch` by part | `versionId` + `amendingBatchId` (required string by `draftMatchesVersion`, `draft.js:~345`) | YES (reading): holds `batches:<amendingBatchId>` only. See residual in section 3 |
| `edit` (first version, `EditRoute`/`CreationPage`) | the version AND its recipe (`stored = { version, recipe }`, `EditRoute.jsx:127`) | `saveFirstVersionOver({ recipe, version, expected: stored })` (`CreationPage.jsx:754`): writes the RECIPE and the version | `versionId` only (no recipe id in the row; resolve it through the stored version) | NO. It edits two records |
| `create` (new recipe) | nothing stored | `createRecipeWithVersion` | `versionId` of a version that does not exist | YES: holds nothing, as today |
| Rename form (not a draft; a pen via `renaming`) | the recipe (`filledFromRef`) | `saveRecipe(next, { expected })` (`RecipePage.jsx:450`) | registers the route's `versionId` today, which is the wrong record | NO. It edits the recipe |

**What protects each Save apart from the guard:**
- plan over: `putVersionChecked` throws `VersionChangedError` ('gone', 'has-batch', 'has-child', 'changed') in one transaction (`repository.js:26-53`); the pen stays open with typed words and says why (`useVersionPen.js:268-276`). A pulled new batch therefore makes Save over refuse with `VERSION_HAS_BATCH_STATUS`; Save as new version still works.
- record: cannot overwrite (new id). Staleness of the snapshot is what the version hold covers; `waitingBatchOnVersion` ('batch' hold) stays.
- amend: `saveBatch` with `expected` (`repository.js:650-672`): equal stored batch puts; a differing one writes `mergeBatch` parts and re-bases syncMeta. Nothing silent.
- edit: `saveFirstVersionOver` resolves `{ saved: false, reason }` for `gone, not-first, has-batch, has-child, draft-held, changed` (`repository.js:578-621`), writes nothing, keeps the draft, and the maker cannot save: the only exit is Cancel, which discards the typed work (`CreationPage.jsx:157-171` lines `EDIT_HAS_BATCH`, `EDIT_HAS_CHILD`, `EDIT_CHANGED`). Opening a kept edit also compares `baseFingerprint` with the version+recipe now (`EditRoute.jsx:99-103`); a different base opens refused with 'changed'.
- Rename: `saveRecipe` with `expected`: a stale form is a clash at the store, the other recipe kept as a copy (plan 17-09, test `RecipePage.staleRename.test.jsx`).
- Restore of a kept draft: `draftMatchesVersion` (`draft.js`) reads the version (rows, method, notes, declared flaws and scales), for amend the batch list and the batch's `snapshot`, and the catalog. It does not read the recipe, other batches or new batches. A draft that no longer fits is deleted quietly (`useKeptDraft.js` restore effect). This is the reason 17-RESEARCH Pattern 5 gave for the guard.

## Where the reading does not hold (decisions for the orchestrator)

1. **`edit` must hold the version AND its recipe.** Its Save writes the recipe and checks `expected.recipe`. If a pulled rename lands under a kept edit, the next Save (or the next open: `baseFingerprint` mismatch) is refused 'changed' and only Cancel is left, which loses the typed work. Recommended: the edit route registers `versions:<id>` and `recipes:<recipeId>` (two calls; the registry counts per key), and an `edit` draft row guards both (recipe id from `ctx.records.versions.get(versionId)?.recipeId`).
2. **An open Rename form should hold `recipes:<recipeId>`, not the route's version.** Under Mark's sentence the Rename form is "the very record" edit of the recipe, and holding the version for it would be the wrong record. K64 (typed words never lost) does NOT depend on the registry: it rests on `holding` gating the page re-read in `useSyncNotice` (`penOpen: holding`, `router.jsx:102`), and `useSyncNotice.test.jsx` ~444-462 proves the half-typed name survives with a simulated rise. If Rename registered nothing, a pulled rename would land under the open form and its Save would become a clash with a kept copy; holding is better and costs one more registration in the router. Recommended: hold.
3. **A new batch landing at once makes an open or kept `edit` unsavable** (`has-batch`; first-version edits close once a batch exists, STRUCT-04). Typed work is not lost until the maker cancels, and the line `EDIT_HAS_BATCH` already says why. This is the one visible regression of "let new batches in at once". Options: accept (recommended, it matches Mark's sentence and the structure rule), or have the edit kind alone keep holding its version's batches (a special case in `isGuarded`, not recommended).

## 3. Can a pen tell the registry which record it is on? Yes, small.

The registry is opaque: `registerOpenPen(key)` stores any string, the lock name is `sprinkles-pen:` + key, `devicePenVersionIds` returns the suffixes, `sync.js` and `DeviceState.jsx` only union and diff sets. Passing `versions:<id>`, `batches:<id>`, `recipes:<id>` needs no change to the lock logic. `openPens.test.js` uses bare strings ('v1', 'v-other') and stays valid as is.

Plumbing needed (the only non-trivial part): the router knows `penOpen` as a boolean (`RecipePage.jsx:329` `onPenOpenChange(derivePenState({ mode, amendingBatchId }).openPen !== null)`) and not which pen. Pass `amendingBatchId` as a second argument (`derivePenState` returns `'amend'` iff `mode === 'recording' && amendingBatchId`, `penDraft.js:148-159`); the router keeps it in state and registers `batches:<batchId>` for an amend, `versions:<versionId>` for plan and record, plus `recipes:<recipeId>` while `renaming`. The `[holding, versionId]` effect (`router.jsx:92-97`) gets the key in its dependencies. Tests that stub `onPenOpenChange` with one argument keep working.

Build skew: a tab on the old build holds the bare-id lock name, which a new-build tab would not match. Updates reload the page after `flushAllKeptDrafts`, so this window is negligible; mention only.

Residual (reading, not probed): an amend draft no longer holds its version, and `draftMatchesVersion` for amend reads `version.rows` (asMade keys). A version with a batch should never change under it, by the CLASH-03 rule and the 'has-batch' refusal, so the draft fit holds; if it ever did change, restore would delete the draft quietly.

## 4. Why the guard was wide: no stated reason that narrowing breaks

- SYNC-06 (`REQUIREMENTS.md:45`): "A change arriving from another device never destroys an open pen or a kept draft".
- 17-RESEARCH Pattern 5 (`17-RESEARCH.md:~296`): the guard exists because a restore deletes a draft that "no longer fits"; "A draft is keyed by version id ... and covers the version and its batches". Breadth followed from the key (`versionId`), not from a read: the fit check reads the version and, for amend, the amended batch, nothing else.
- 17-06 (`17-06-PLAN.md:29`): "a version by its id, a batch by its versionId, a recipe when any of its versions is". Stated as the rule, no reason given for batches or the recipe.
- 17-12 (`17-12-PLAN.md:26`): the router registers the version "so a pulled change to that version, its recipe or its batches is held and what is typed in a pen or in Rename is never lost to a refresh (K64)". The "never lost to a refresh" is delivered by `holding` blocking the page re-read; held changes to other records already take the path "not held, recipe in `recipeIds`, page marked, re-read once when the pen closes with `UPDATED_NOTICE`" (`useSyncNotice.js:49-60, 66-76`). So not holding a new batch or a rename adds no new UI path.
- 17-09 and 17-19 added the checked saves precisely "for what the guard cannot see" (A25, F1); they stay.
- 17-REVIEW WR-02 and Bishop's verdict (`17-REVIEW.md:79-85, 130`): the width ("the version's batches and its recipe, not only the version") was flagged as a product question for Mark, which his answer settles.

## 5. Tests and walk lines that pin the wide guard (all under `app/` unless noted)

Convention: if keys become `tbl:id`, every `openPens: new Set([V1.id])` for a version pen changes to `` `versions:${V1.id}` `` (mechanical). Lines below marked **behaviour** change what they assert; the rest are rename-only.

`src/store/sync-apply.test.js` (68 pen/guard lines; 8 files incl. below ran 272 tests green, 9.8 s):
- 266-283 **behaviour**: merged answer for a batch held under an amend pen, pen given as `V1.id` (271, 280). Becomes `batches:<B1.id>`.
- 610-626 **behaviour**: "a recipe with an open pen on one of its versions is held; ... a batch whose version has an open pen is held" expects `recipes:R1`, `versions:V2` (draft), `batches:B1` all held. After: pen on V1 holds only the version; recipe and batch apply; draft on V2 holds V2 only. Rewrite, and add: amend draft holds its batch only, edit draft holds version and recipe, create draft holds nothing.
- 864-880 **behaviour**: held recipe behind a V1 pen (`applyPulled recipes` with `openPens: Set([V1.id])`). Becomes a `recipes:R1` pen (Rename) or is rewritten as "a version pen lets the recipe in".
- 1098-1111 **behaviour**: applySent merged answer for a batch "whose version's pen opens after the call" (`pens.add(V1.id)`). Becomes the batch key.
- 1113-1131 **behaviour**: applyHeld leaves a held recipe held (`pens.add(V1.id)`, 1115-1118). Recipe key.
- 1135-1146 rename-only plus one **behaviour** line: kept plan draft on V2 holds V2 (still true); `openPens: [V3.id]` list form becomes a key.
- Rename-only: 100, 169, 212, 294-331, 344-460, 557-860, 1067-1096 and the `new Set()` calls need nothing.

`src/central/sync.test.js`: 684-710 (`pens.add(V1.id)`, rename-only); 1076-1086 (`pens = new Set([V1.id])`, rename-only); 1150-1166 **behaviour** ("a merged answer ... while openPens holds the batch version", `pens.add(B1.versionId)` at 1159): becomes `batches:<B1.id>`; `heldRecipeIds` still `[coconut.recipe.id]` because the reference resolves its recipe through the version.
`tests/sync-ladder.test.js`: 324-336 **behaviour** (`pens.add(BATCH.versionId)`, batch key); 496 and 573 (`new Set([VERSION.id])`) rename-only.
`src/ui/useSyncNotice.test.jsx`: 407-490 `openPenVersionIds().has(VERSION_ID)` rename-only for the plan pen; the Rename test at ~437-465 asserts "registers the version" (line 444) **behaviour**: now `recipes:<RECIPE_ID>`. Also 203 (amend pen, K28) check what it registers.
`src/ui/EditRoute.syncNotice.test.jsx`: 160-167 `openPenVersionIds().has(VERSION_ID)`: now two keys (version, recipe).
`src/ui/DeviceState.test.jsx`: 65 helper `pen(versionId)`: rename-only.
`src/ui/openPens.test.js`: opaque strings, no change needed (87-101 assert lock name `sprinkles-pen:<id>`, still true for any key).
`src/domain/mergeApply.test.js`: `guarded` is a boolean input; no change except the title at line 75 ("a new batch for a version with an open pen"), wording only.
`tests/` and `app/tests`: no other guard pin found (`sync-ladder` only).

Walk (`.planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs`, run by `17-check.sh` lines 295 and 298): `--pens` (pensEngine, 1113) opens a Next version pen on B and A saves over the VERSION; `--two-tabs` (twoTabsEngine, 1009-1040) opens the same pen in tab 2 and B saves over the version. Both hold only a version change under a plan pen, so both assertions stay true after narrowing; no line changes. No walk mode covers amend, record, edit, Rename or a new batch under a pen: the new behaviour has no browser coverage unless a mode is added (optional, not needed for the quick task). 17-RECORD.md rows: `sync-pens` WALK PASS 26, `sync-two-tabs` WALK PASS 36 (`17-RECORD.md:165-166`). Device-check rows in `17-device-checks.md` (item 6, line 33; the pen row ~213-259) are version-under-pen cases and stay valid.

## 6. Comments that state the old rule (update with the code)

- `repository.js:114-115` (readSyncContext header lists "the drafts"), `120-124` (pens read at decision; "A kept draft guards its version either way"), `172-173` ("a batch by its versionId, a recipe when any of its versions is (SYNC-06)"), `1169` and `1271-1274` (generic "guarded (an open pen or a kept draft)", still true but now keyed).
- `openPens.js:1-3` ("registers its version's id ... for that version"), `26-27`, `54-56`, `78`, `83-84` (all say version id).
- `domain/mergeApply.js:16` (`guarded: an open pen or a kept draft is on the record's version`) and `30` ("the record is guarded").
- `router.jsx:88-90` ("holds this version, its recipe and its batches") and `:54`; `EditRoute.jsx:45-47` ("this version, its recipe or its batches").
- `useSyncNotice.js:9` and the plan history in `.planning/phases/17-*/` stay as they are (history).

## 7. Running the checks locally

- Unit and component tests for this change, measured today: `cd app && npx vitest run --project app src/store/sync-apply.test.js src/ui/openPens.test.js src/domain/mergeApply.test.js src/central/sync.test.js tests/sync-ladder.test.js src/ui/DeviceState.test.jsx src/ui/useSyncNotice.test.jsx src/ui/EditRoute.syncNotice.test.jsx` -> 8 files, 272 tests, 9.8 s. [VERIFIED: run this session]
- Full suite: `npm --prefix app test` was 213 files, 7168 tests at 261216-tsu (`261216-tsu-PLAN.md:31`); no wall time is recorded in SUMMARY or RECORD files. Phase gate runs the two projects by name: `cd app && npx vitest run --project app` and `--project worker` (`17-check.sh`, after line 118; the npm form has hung inside linked worktrees).
- Walk pen modes (WebKit and Chrome, both engines unless `--engine=webkit|chrome`): from the repo root, build `SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$T/dist-central" --emptyOutDir`, then `PROBE_DIST="$T/dist-central" WRANGLER="$PWD/app/node_modules/.bin/wrangler" TMPDIR="$T/tmp" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --pens` and `--two-tabs` (same command as 261216-tsu used, `261216-tsu-PLAN.md:173`). Each ends `WALK PASS <n> checks` or `WALK FAIL <m> lines`. `sync-pens` last passed with 26 checks and `sync-two-tabs` with 36 checks (both engines). No timing is recorded; `17-check.sh` itself says the whole phase check "takes a long while". Playwright WebKit is installed (memory).
- Per CLAUDE.md, device UAT (iPad) uses the build, not the dev server; these walks do not replace it.

## Pitfalls for the plan

- Pen and draft keys must come from the same function so a pen and its draft agree (suggest one tiny pure helper, e.g. in `repository.js` for draft rows and a matching one-liner in the router; `metaKey` is already the key format).
- `landItems` passes `local ?? item.body` to `isGuarded`; a brand-new batch has no local, so with a `batches:<id>` key it is correctly unguarded unless that exact id is being amended.
- Unknown draft kinds (garbage rows) guarded their version before; keep that (fall back to the version) rather than guard nothing.
- Held rows already stored (new batches, renames held behind drafts) land at the first `applyHeld` of the new build; no migration, and `applyHeld` runs every run.
- Do not touch `heldFor` 'waiting'/'batch', the checked saves, `PEN_NOTICE`, or `decidePulled`.

## Assumptions Log

| # | Claim | Risk if wrong |
|---|---|---|
| A1 | A version that has a batch never changes rows under it (CLASH-03 plus the 'has-batch' refusal), so an amend draft needs no version hold | A pulled version change would make a kept amend draft misfit and be deleted quietly on restore (rare; reading only) |
| A2 | Application skew between an old-build tab and a new-build tab holding differently named pen locks is negligible because Update reloads | One tab's pen unseen by another for the length of an Update; low |
| A3 | `EditRoute` can resolve the recipe id from route params (`recipeId` is in `useParams`, `EditRoute.jsx:~28`) and a draft row's recipe from the stored version | If the version is not on the device the edit draft guards only itself |

## Project Constraints (from CLAUDE.md)

Surgical changes: touch only what the narrowing needs; every changed line traces to Mark's answer. Domain modules stay framework-free (`decidePulled` needs no edit). Every store access goes through the repository seam. Work starts through a GSD command (`/gsd-quick`). Commit messages in English.
