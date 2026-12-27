---
phase: quick-261226-tio
plan: 01
quick_id: 261226-tio
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/store/repository.js
  - app/src/store/sync-apply.test.js
  - app/tests/sync-ladder.test.js
  - app/src/ui/RecipePage.staleRename.test.jsx
  - app/src/ui/openPens.js
  - app/src/ui/openPens.test.js
  - app/src/ui/draftNotice.js
  - app/src/ui/draftNotice.test.js
  - app/src/ui/RecipeBand.jsx
  - app/src/ui/RecipePage.jsx
  - app/src/ui/useKeptDraft.js
  - app/src/ui/RecipePage.oneDraft.test.jsx
  - app/src/ui/RecipePage.place.test.jsx
  - .planning/phases/17.1-one-editing-window-per-browser/17.1-probe.mjs
  - .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs
  - app/scripts/release-checks.mjs
  - .planning/state-machines/INVENTORY.md
autonomous: true
requirements: [todo-rename-keeps-both-beside-held-change, bug-edit-drops-typed-rename, bug-rename-form-can-reopen-with-old-name, bug-rename-close-drops-focus]
estimate:
  tokens: 80000
  raw_tokens: 80000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "A Rename saved while another device's change to the other field waits behind the form: his field and theirs both stand on both devices, with no copy and nothing to look at."
    - "While another window has a pen open on the recipe, or that cannot be told, the change goes on waiting and the Save ends in a copy, as today."
    - "Both devices changed the same field: his stands and the other device's recipe is kept as a copy, as today."
    - "A Rename that opens on a recipe the page has not read again yet takes the stored one before anything is typed; typed words stay."
    - "A cut connection, a lost reply, a refusal or a further change after that Save loses no words."
    - "With words typed in Rename, any press that would go to the Edit page stays: 'Save or cancel your changes to <recipe> before opening Edit.' The words stay in the form. With nothing changed, Edit opens as today."
    - "A Rename form that was closed stays closed after a failed page read."
    - "Cancel in Rename puts focus on Rename."
  artifacts:
    - path: app/src/store/repository.js
      provides: "saveRecipe lands the held change first, in its own transaction"
      contains: "heldItem"
    - path: app/src/ui/openPens.js
      provides: "otherWindowHas(key)"
      contains: "otherWindowHas"
    - path: app/src/ui/draftNotice.js
      provides: "renameHeldStatus"
      contains: "renameHeldStatus"
  key_links:
    - from: app/src/store/repository.js
      to: app/src/domain/mergeApply.js
      via: "saveRecipe calls landItems, so decidePulled decides whether the held change may land"
    - from: app/src/ui/RecipePage.jsx
      to: app/src/store/repository.js
      via: "handleSaveRecipe asks otherWindowHas, and gives saveRecipe the recipe's key as openPens when the answer is yes"
    - from: app/src/ui/useKeptDraft.js
      to: app/src/ui/RecipePage.jsx
      via: "landDraft asks renameHolds(ask) before it goes to the Edit page"
    - from: app/src/ui/RecipeBand.jsx
      to: app/src/ui/RecipePage.jsx
      via: "formRef holds the open form as it stands, with `changed`; null once closed"
---

<objective>
Rename loses nothing: not what the maker typed, and not what another device changed meanwhile.

Purpose: four rows of Mark's List. Risk: **high**, because Task 1 changes what a Save writes and what is sent.
Output: one change in the store, a small one on the recipe page, tests, one probe scene and one walk round.

| Row | Task |
|---|---|
| `todo-rename-keeps-both-beside-held-change` | 1, and seen with the real Worker in 3 |
| `bug-edit-drops-typed-rename` | 2, 3 |
| `bug-rename-form-can-reopen-with-old-name` | 2 |
| `bug-rename-close-drops-focus` | 2, 3. Only Cancel's half is left; 17.1-05 ended Save's |
</objective>

<context>
@CLAUDE.md
@app/src/store/repository.js
@app/src/domain/mergeApply.js
@app/src/ui/RecipeBand.jsx
@.planning/phases/17.1-one-editing-window-per-browser/17.1-RESULTS.md

**The Worker does not change.** Nor do either copy of merge.js, the stored shapes or the request. The app can go out alone.

**Cause of the held-change fault.** While Rename is open, another device's recipe waits on the recipe's syncMeta row as `incoming`. `saveRecipe` never looks at it: the stored recipe still equals `expected`, so it takes the plain put, the save goes out at the old rev, and the store calls it a clash.

**The fix.** `saveRecipe` first lands the held change in its own transaction, by the rule `applyHeld` uses (`landItems`, source `held`). The stored recipe then differs from `expected`, and today's code after it (17.1, D-18) does the rest: the other field stands, and the same field is a clash with a copy.

**Decided here**
- **Only this window's own hold gives way.** Another window's pen on the recipe still holds the change, and so does a kept Edit; the Save then ends in a copy, as today. A window that lost the place keeps its Rename and its pen (D-12 of 17.1). Landing under it lost the other device's words with no copy, once this window had sent its Save (or lost the reply) and the other window then saved the same field.
- **How another window is told:** `otherWindowHas(key)` asks for a lock with a name of its own, reads the lock list inside it, and so learns this window's client id. Any `sprinkles-pen:<key>` with another id is another window's. Nothing is counted, so this window's own lock never matters. No Web Locks, a list that fails, or no answer in a second: yes, which makes a copy and loses nothing. A hung window counts; a crashed one does not, and its words are gone with it.
- **A Rename that opens while another window's Save is ending** can be filled from the recipe as it was before that Save landed the held change (Use it here pressed just after Save; seen in WebKit, 2 of 6). With the first Save's reply lost, saving the old words then lost the other device's change with no copy. So an opening form reads the stored recipe once and takes it if it differs and nothing is typed (Task 2, step 2). What is left: a window on an older build that opens Rename in the milliseconds between the answer and the transaction, and a letter typed in the few milliseconds before that read ends. Accepted.
- **An earlier save of this device not yet sent, or sent and not answered:** `decidePulled` answers hold, and the Save is as today (a copy).
- **The other device changed both fields and he changed one:** his field and their other one stand; the copy holds their recipe. Today the old description stood beside his name. This follows D-18.
- **They changed it and changed it back, or typed the same words as he did:** no copy. Today there was a false clash.
- **Save with nothing changed** lands nothing itself. `applyHeld` does it as the form closes, with "Updated from another device.", as today.
- **Ask first** when Edit is pressed, in Sid's words. The guard sits where the page is about to leave for Edit, so it also covers Next version and Record batch when another window has kept an Edit. That path was seen to lose the name.
- **Focus** stays on the pressed button. Where the read has taken that button away, the version's heading takes it, by the page's own rule.
- **One reference holds the form.** RecipePage's `renameFormRef` starts as the carried form and is null once the form closes, so the separate `carriedRename` state goes.

**Tried** on a copy of 0a2dce5d, two devices with the real engine and the fake store (it decides by the same merge.js):
- One window and two, with cuts, a lost reply and a refusal; the real Worker in both engines; `otherWindowHas` between real windows; the refill above, 0 of 9 stale in each engine. Two assertions in RecipePage.staleRename.test.jsx change with Task 1; everything else in `app/src/ui`, `app/src/store` and the ladder passed.
- **Random runs do not find the two-window loss**, with or without the pens, so they prove nothing about it: the named tests below do.

`/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tio/` has `trial.diff` (app/src, no tests, comments not finished) and `trial.test.js` (a copy of the ladder file with the groups `TRIAL`, `TWO` and `FUZZ`). The refill is in `../review-out/recipeband-with-refill.diff`. They may be used after the red runs; this plan is complete without them.

**Shared files.** Plan 261226-tit also changes RecipePage.jsx and useKeptDraft.js. This plan touches there only:
- RecipePage.jsx: `handleSaveRecipe`, the `renameFormRef`/`carriedRename` lines, a new `renameHolds`, `openersRef.current.editing`, one prop each to `useKeptDraft` and `RecipeBand`.
- useKeptDraft.js: `landDraft`, its `isForeign(record)` branch, and one new parameter `renameHolds`. Not `discardMisfit`, `holdStored` or `setMisfit`.

**Out of scope:** leaving by a link, by Back or by a reload with words typed; a change that arrives after the Save; `app/worker`; CSS; the first item of Sid's words (261226-tit).

**Environment.** Commit by explicit path. No push, deploy or full release check. Scratch builds go to your own scratch folder, never `app/dist`. Never use ports 4173 or 4174. Commit messages are plain English and end with the Co-Authored-By line of the model that makes them and `Claude-Session: https://claude.ai/code/session_01VWwTRNByUfz49SgwBPmRQQ`.

**For Mark** (the plan stands on the recommendations)
1. Leaving by another version, a link, Back or a reload with words typed in Rename loses them silently. Recommendation: a row of its own for links and Back.
2. A change that reaches this device only after the Save still makes a copy, also for the other field. Ending that means changing the Worker's rule. Recommendation: leave it.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: A Rename lands the change that waited behind it</name>
  <files>app/src/store/repository.js, app/src/store/sync-apply.test.js, app/tests/sync-ladder.test.js, app/src/ui/openPens.js, app/src/ui/openPens.test.js, app/src/ui/RecipePage.jsx, app/src/ui/RecipePage.staleRename.test.jsx</files>
  <read_first>
    app/src/store/repository.js: landItems and decideItem (about 340 to 425), saveRecipe with its comment (848 to 892), applyHeld (1583 to 1610);
    app/src/store/sync-apply.test.js 1326 to 1580; app/tests/sync-ladder.test.js, `device`, `makeGate`, `expectConverged` and "the stale Rename (F1)";
    app/src/ui/openPens.js, `olderWindowHas`, and its tests (openPens.test.js, about 220 to 278); app/src/ui/RecipePage.jsx, `handleSaveRecipe`
  </read_first>
  <behavior>
    sync-apply.test.js, a new describe beside "saveRecipe checked against what its form read". Hold the change with `applyPulled(page, { openPens: new Set(['recipes:' + R1.id]) })`, then save with `expected: R1`.
    - Other field: the record has both; the row is at rev 2 with the pulled body as base, `pulled` true, no `incoming`; the one waiting change has baseRev 2; `heldBehindDrafts` is empty.
    - Same field: the form's name stands; the waiting change has baseRev 1; `incoming` is the pulled recipe at rev 2; `decideChange` against the store's rev 2 answers clash and keeps the pulled body.
    - They changed both, he changed the name: his name, their description, clash as above.
    - The held body equals the stored recipe (changed and changed back): the Save goes out at the held rev, with no `incoming`.
    - Nothing changed in the form: the Save lands nothing and `incoming` stays; `applyHeld` then lands it and names the recipe in `applied`.
    - Guard, `openPens` with the recipe's key: the change stays held, the record is the form's, and the waiting change has baseRev 1.
    - Guard, another record: a version held under its own open pen, beside the held recipe, is still held after the Save, and its record is unchanged.
    - Guard, a kept Edit on that recipe (`fittingEdit`, set up as in the test near line 939): the change stays held, the record is the form's, and the waiting change has baseRev 1.
    - Guard, a sent mark on the row, with neither its body nor the record equal to the held one: the row is left exactly as it was.
    - A put that fails after the landing (make the recipes store's put throw once): the record and the row are as before the Save.

    sync-ladder.test.js, a new describe after "the stale Rename (F1)": device A's `pens` holds the recipe, B saves and runs, A runs, A saves, the pen goes and `engine.applyHeld()` runs.
    - Other field: both devices have both, no copy, nothing to look at, and A's `held` list is empty. Same field: one copy, on both.
    - The other field, with A cut off at its first, second and third request after the Save: the same end. Once more with another Rename saved before the connection is back.
    - The other field, with the reply lost after the store wrote it (`chaos` `loseAnswer`, or a transport that throws after the POST and stays down): no copy; then also with B changing the description again from the merged recipe.
    - A second change by B before A's Save: B's newest words stand, no copy. After A's Save and before its send: one copy that holds B's second words.
    - Two windows on A (two forms filled before B's change; the pen stays until the second has saved). The first saves a name with the key as `openPens`; the second then saves a description. Four cases: the first save is unsent; answered; sent with the reply lost; answered, then the first window saves another name offline. In each B's description is in a copy on both devices.
    - Refused (`applySent` with outcome refused, reason `shape`), then renamed again: both fields stand, no copy.

    openPens.test.js, `otherWindowHas`, with stubbed locks that carry client ids, as the D-19 tests have: this window's pen alone, no; another client's pen on the key, yes, also beside this window's own; another client's pen on another key, no; no Web Locks, a list that throws, a list with nothing in it, one that never comes (within a second), yes.

    RecipePage.staleRename.test.jsx: with Web Locks (Node's, as RecipePage.oneDraft.test.jsx gives them), Rename open and the change held under a pen, Save: the band shows his name and their description at once. With another client's pen in the list: `saveRecipe` gets the key as `openPens`, and the change stays held. Two existing tests compare the whole options object with `{ expected: FIRST }`; compare its `expected`.
  </behavior>
  <action>
    Write the tests first, run them, see the new ones fail (the same-field case, the nothing-changed case, the guards and the two-window ladder cases may pass already), and commit as `test(261226-tio-01)`.

    In repository.js:
    1. Give the object `applyHeld` builds from a syncMeta row a name, `heldItem(row)`, beside `landItems`, and use it in `applyHeld`.
    2. In `saveRecipe`'s checked branch open the transaction over `SYNC_STORES`. Take a new option `openPens`. When the row has an `incoming` and the form's recipe is not `expected`, read `readSyncContext(tx, queued, openPens)`, call `landItems` for that one item with source `held`, and take the stored recipe and the row again from the context. The rest of the function stays as it is and works on those two. The branch without `expected` does not change.
    3. Add to saveRecipe's comment, briefly: the form is what held the change back and it closes with this Save (D-10 of phase 17 gives way to 17.1's D-18); `openPens` is other windows' pens only, and they and a kept Edit still hold it, and why.

    In openPens.js add `otherWindowHas(key)` as "Decided here" describes it, beside `olderWindowHas`, with `wait(SILENT_MS, ...)`. In RecipePage.jsx `handleSaveRecipe` awaits it for `penKey('recipes', next.id)` before the save, and passes `openPens` with that key, or empty.

    Before the commit, see that the two-window ladder cases can fail: with `openPens` left out of the first save, the lost reply and the offline save lose B's words. Say so in the SUMMARY.

    Do not touch merge.js, mergeApply.js, app/worker or central/sync.js. Commit as `fix(261226-tio-01)`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/store src/central tests/sync-ladder.test.js src/domain/merge-copies.test.js src/ui/openPens.test.js src/ui/RecipePage.staleRename.test.jsx</automated>
  </verify>
  <done>The red run is quoted in the SUMMARY; the files pass; `git diff` of app/src outside tests touches only repository.js, openPens.js and RecipePage.jsx.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The form keeps its words, stays closed, and gives focus back</name>
  <files>app/src/ui/draftNotice.js, app/src/ui/draftNotice.test.js, app/src/ui/RecipeBand.jsx, app/src/ui/RecipePage.jsx, app/src/ui/useKeptDraft.js, app/src/ui/RecipePage.oneDraft.test.jsx, app/src/ui/RecipePage.place.test.jsx</files>
  <read_first>
    app/src/ui/RecipePage.jsx 145 to 160, 280 to 330, 380 to 415; app/src/ui/useKeptDraft.js, landDraft (about 680 to 730);
    app/src/ui/RecipePage.oneDraft.test.jsx 855 to 920 and 1012 to 1030
  </read_first>
  <behavior>
    draftNotice.test.js: `renameHeldStatus('Coconut', { act })` word for word for `edit`, `next` and `batch`: "Save or cancel your changes to Coconut before opening Edit.", "... before opening Next version.", "... before recording a batch."

    RecipePage.oneDraft.test.jsx, on EDITABLE:
    - A name typed in Rename, then Edit: the address stays, the sentence is the only notice and has the saved name, the field keeps the typed name, focus is not on the body, and nothing holds the version's claim. Cancel, then Edit: the Edit page.
    - The same with an edit kept and Resume editing.
    - A name typed, then an edit kept in the store by another window (`keep('edit', ...)` after the typing), then Next version, and again Record batch: the address stays, that button's sentence, and the typed name and the kept edit are both still there.
    - Rename open with nothing changed: Edit goes to its page.
    - Bishop's steps: a name typed, Record another, Save batch, so that the form goes along; Cancel it; reject window 1's `getAllBatches` once. Join both windows' repositories with `connectOtherTabs` and a pair of ends, as RecipePage.misfit.test.jsx does (about line 509), and part them again in a `finally`. A draft kept in window 2 (`keep('planE', ...)`) makes window 1 read and show its error line. `modules[1].repository.saveDraft` of that same record makes it read again, and that read works: the page is back, with no Rename form. The existing "the form goes along" cases stay green.

    RecipePage.place.test.jsx, "Rename, which keeps no draft":
    - Cancel puts focus on Rename, asserted straight after the press.
    - The stored recipe has a new description that this page has not read again: Rename opens, and the field takes the new description. A name typed and saved then leaves that description standing.
    - The same with a name typed before that read answers (hold `getRecipe`): the typed name stays, and nothing in the form changes.
    - Closed and opened again before the first read answers: the late answer changes nothing.
  </behavior>
  <action>
    Tests first, red, commit as `test(261226-tio-02)`. Then:
    1. draftNotice.js: `renameHeldStatus(name, { act })`, built with `creationTitle` and `ACTS` as its neighbours are.
    2. RecipeBand.jsx: work out `filled` and `changed` before `formRef.current` is set, and put `changed` in it. `handleCancel` closes inside `flushSync`, as the Save does, so the button is on the page when it is given focus. After `open()` has opened the form it calls `readStored()`; when that opening still stands, nothing is typed and the answer is a recipe that differs from the one the form was filled from (`sameRecord`), that recipe becomes `filledFromRef.current` and fills the fields. A read that fails changes nothing.
    3. RecipePage.jsx: `renameFormRef` starts as `carriedRenameRef.current`; remove the `carriedRename` state; pass `carried={renameFormRef.current}`. Add `renameHolds(ask)`: when the form is changed, say `renameHeldStatus(form.filledFrom.name, ask)` through `onPageStatus` and answer true. `openersRef.current.editing` asks it with `{ act: 'edit' }` before it navigates. Pass it to useKeptDraft.
    4. useKeptDraft.js: a parameter `renameHolds = () => false`. In `landDraft`, where a press is about to go to the Edit page of a kept edit, ask it first. When it answers true, call `settled()`, which lets go of the claim and the place, and return. An opening nobody pressed for is not asked.
    Update the comments these lines make untrue. Commit as `fix(261226-tio-02)`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui</automated>
  </verify>
  <done>The red run is quoted; all of src/ui passes; `carriedRename` no longer appears in RecipePage.jsx.</done>
</task>

<task type="auto">
  <name>Task 3: Browser checks, records, full proof</name>
  <files>.planning/phases/17.1-one-editing-window-per-browser/17.1-probe.mjs, .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs, app/scripts/release-checks.mjs, .planning/state-machines/INVENTORY.md</files>
  <action>
    **17.1-probe.mjs:** a scene `renaming` of its own on the plain build, in the same group as `forms`, and a line about it in the header. Two checks per engine; the runner adds its own "no page error" check:
    - on coconut-v2, Rename and Cancel by keyboard: focus is on Rename;
    - on the recipe `firstVersion` makes, a name typed in Rename, then Edit by keyboard: the address and the typed name stay, the sentence shows, focus is on Edit.
    The entry `17.1-one-window` goes from 200 to 206 checks.

    **17-sync-walk.mjs, `pensEngine`:** a round before "Round 2", when both bars read "Up to date", on pineapple. A opens Rename and types a name. B changes the description through its own Rename and its bar reads "Up to date". A is nudged. Three checks:
    - A's bar reads "1 change not shown" and the typed name is still in the field;
    - after A's Save its bar reads "Up to date", and its page shows both the name and the description;
    - B, nudged, holds both, and neither device has a row in `kept`.
    `walk('pens', 29)` becomes 32.

    The counts are those of 0a2dce5d. If another plan of step 6 has changed either since, add 6 and 3 to what release-checks.mjs then names. This plan does not change `two-tabs`: its count is the one that file names when you run it.

    **INVENTORY.md:** one dated note, "(updated, quick 261226-tio)", at entry 7 (Recipe rename): Cancel closes at once; the page holds the form in one reference, null when closed; a changed form refuses every way to the Edit page. One at Part J entry 4 (Held changes): saveRecipe lands the held change itself unless another window's pen, a kept Edit or an unsent save holds it; an opening Rename reads the stored recipe once; the engine's `held` list is read again when the form closes, right after.

    Commit as `test(261226-tio-03)`. Then the full proof, once, on the committed code, with the output saved for the reviewer:
    - both builds (with and without `SPRINKLES_CENTRAL=on`) to scratch folders;
    - the probe; the walk's `--pens` and `--two-tabs` in both engines. Run long ones in the background;
    - the full suite;
    - the random runs (up to two windows a device, but no proof of the two-window cases): copy `trial.test.js` to `app/tests/`, run it with `-t FUZZ`, `TOLD=yes` and `SEED_FROM` 0, 60 and 120, then delete the copy. If that file is gone, say so and go on.
  </action>
  <verify>
    <automated>PROBE_DIST=$CENTRAL_BUILD PROBE_PLAIN=$PLAIN_BUILD WRANGLER=$PWD/app/node_modules/.bin/wrangler node .planning/phases/17.1-one-editing-window-per-browser/17.1-probe.mjs</automated>
    <automated>for m in pens two-tabs; do for e in webkit chrome; do PROBE_DIST=$CENTRAL_BUILD WRANGLER=$PWD/app/node_modules/.bin/wrangler node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --$m --engine=$e || exit 1; done; done</automated>
    <automated>npm --prefix app test</automated>
  </verify>
  <done>The probe and the two walk modes end with the `last` lines release-checks.mjs names (206 and 32 with no other plan in between), in each engine; the full suite passes; the random runs lose nothing; `git status` shows no trial file.</done>
</task>

</tasks>

<threat_model>
ASVS level 1; blocks on high.

## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| device to central store | a save names the rev it was made from, and the store decides a clash by that rev alone |
| window to window, one browser | a kept Edit and a Rename may both hold one recipe |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-tio-01 | Tampering | saveRecipe | high | mitigate | The rev moves up only together with the other device's words, in one transaction, and only when decidePulled says apply or adopt. The same field lowers it again, so the store keeps a copy. Tests: same field, both fields, failed put, the ladder |
| T-tio-02 | Tampering | a kept Edit on the same recipe | high | mitigate | Kept drafts still guard; the kept-Edit guard test pins it |
| T-tio-05 | Tampering | a Rename still open in another window | high | mitigate | `otherWindowHas` gives the recipe's key as `openPens`, so the change stays held and the store keeps a copy; every doubtful answer is yes. Tests: the four two-window ladder cases, and `otherWindowHas` |
| T-tio-03 | Repudiation | the sentence before Edit | low | mitigate | Said only when a field differs from what the form was filled with; the saved name is the one shown |
| T-tio-04 | Denial of service | a refused way to Edit | medium | mitigate | `settled()` lets go of the claim and the place; the test asserts that nothing is held and that Edit opens after Cancel |
</threat_model>

<verification>
- Tasks 1 and 2: their targeted runs. Task 3: the full proof, once.
- `git diff 0a2dce5d -- app/worker app/src/domain/merge.js app/src/domain/mergeApply.js app/src/styles` is empty, but for other plans' commits.
</verification>

<success_criteria>
No words typed in Rename go through Edit, a page read or a sync, and a copy is made only when both devices changed the same field or one device could not yet know of the other's change.
</success_criteria>

<output>
Create `.planning/quick/261226-tio-rename-keeps-what-was-typed-and-what-ano/261226-tio-SUMMARY.md` when done. Name in it, as left alone: the two items under "For Mark", and that nothing here is device-verified.
</output>
