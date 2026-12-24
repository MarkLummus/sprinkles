---
phase: quick-261224-gjd
plan: 01
quick_id: 261224-gjd
type: execute
wave: 1
depends_on: []
files_modified: [app/src/domain/draft.js, app/src/domain/draft.test.js, app/src/domain/keptWords.js, app/src/domain/keptWords.test.js, app/src/store/repository.js, app/src/store/repository.test.js, app/src/store/sync-apply.test.js, app/src/ui/draftNotice.js, app/src/ui/draftNotice.test.js, app/src/ui/CatalogContext.jsx, app/src/ui/catalog.fixtures.jsx, app/src/ui/useRecipeData.js, app/src/ui/useKeptDraft.js, app/src/ui/KeptDraft.jsx, app/src/ui/RecipePage.jsx, app/src/ui/RecipePage.misfit.test.jsx, app/src/ui/RecipePage.drafts.test.jsx, app/src/ui/RecipePage.edit.test.jsx, app/src/ui/RecipePage.oneDraft.test.jsx, app/src/ui/RecipePage.shell.test.js, app/src/ui/useKeptDraft.test.jsx, app/src/ui/useVersionPen.js, app/src/ui/RecipeList.jsx, app/src/ui/RecipeList.test.jsx, app/src/ui/CreationPage.jsx, app/src/ui/CreationPage.twoTabs.test.jsx, app/src/ui/CreationPage.flush.test.jsx, app/src/ui/EditFlow.test.jsx, app/src/ui/Shell.sync.test.jsx, app/src/ui/ThisDevicePage.test.jsx, app/src/central/sync.test.js, app/tests/kept-drafts.js, app/src/ui/library/StateBlock.jsx, app/src/ui/library/StateBlock.css, app/src/ui/library/StateBlock.test.jsx, app/src/ui/ComponentsPieces.jsx, app/src/styles/notebook.css, app/scripts/release-checks.mjs, .planning/quick/261224-b6q-a-rename-does-not-block-save-on-a-kept-e/261224-b6q-probe.mjs, .planning/quick/261224-gjd-a-kept-draft-is-never-deleted-by-the-app/261224-gjd-probe.mjs, .planning/state-machines/INVENTORY.md, .planning/notes/2026-12-13-update-pattern.md]
autonomous: true
requirements: [bug-kept-draft-deleted-when-it-no-longer-fits, bug-kept-batch-deleted-after-import-elsewhere]
estimate:
  tokens: 90000
  raw_tokens: 90000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "Opening a version never deletes a kept Next version, Batch, Correct or Tasting draft, whatever made it stop fitting. The words are shown on the page in the approved block and stay through reloads until Discard."
    - "A draft that fits the store's version, batches, scales and problems opens as today, also in a window whose own catalog is older than an Import made in another window."
    - "While the block stands, Next version, Edit, Record batch, Correct and Record tasting on that version open nothing and say '<kind> draft kept. Discard it before <act>.' No second draft is written."
    - "Discard deletes exactly the record whose words are on the page, says 'Draft discarded.', and focus goes to the version's heading. A record that another window has replaced meanwhile is not deleted."
    - "A Next version draft kept from now on names every ingredient, also one the version no longer has, and lists only what was typed. A draft kept by the live build shows all it holds, with 'Ingredient no longer here' where the name is gone."
    - "Every text typed into the draft is on the page before Discard is offered, also from a damaged record or one of a later build."
    - "A shown draft that fits again is opened, or held below 724. It is never kept with nothing on the page to say so."
    - "A returning Next version draft that carries typedOn cannot be saved over a version that has moved since: the built 'changed' answer stands and the words stay."
    - "A draft that no longer fits holds back no change from another device; one that fits does, as today."
    - "DB_VERSION, DATA_VERSION and DRAFT_SHAPE_VERSION do not move."
  artifacts:
    - path: app/src/domain/keptWords.js
      provides: "the kept words as [{ label, text }]: no typed text left out, for any stored record"
    - path: .planning/quick/261224-gjd-a-kept-draft-is-never-deleted-by-the-app/261224-gjd-probe.mjs
      provides: "the block, focus, two windows and a reload in WebKit and Chrome"
      contains: "PROBE PASS"
  key_links:
    - from: app/src/ui/useKeptDraft.js
      to: app/src/ui/RecipePage.jsx
      via: "misfit and discardMisfit, returned beside heldPlan"
    - from: app/src/ui/useRecipeData.js
      to: app/src/ui/CatalogContext.jsx
      via: "a read that finds a record draft of this version also reads the catalog, drawn in the same update"
---
<objective>
The app stops deleting kept pen drafts. One that no longer fits is read on its page and ends only by Discard.
First of three plans; each leaves main fit to deploy.
1. **This plan:** Next version, Batch, Correct and Tasting drafts. These are the only ones deleted on opening.
2. **A kept Edit that no longer fits is read on the version's page.** It is not deleted today: its editor opens and refuses Save. That plan brings the block, the seed in the record, EditRoute, DeskOnly, Notebook, Import's name for it, and "holds nothing back".
3. **The first copy keeps every draft.** Waits on Mark: such a draft may have no version page.
Purpose: high risk, it can lose words. Output: one domain module, one block, the opening rule, tests, one probe.
</objective>
<context>
@CLAUDE.md
@.planning/canvas-generators/threerules.py
@app/src/ui/useKeptDraft.js
@app/src/domain/draft.js
The board is `.planning/canvas-generators/boards/TR_Draft.dc.html` (threerules.py lines 28 to 40, 72 to 75 and 275 to 326 hold its words, CSS and notes; `threerules-measure.json` its measures: da1, db1, dc1, dd1, dd2). It is the authority.
**Environment.** On main in the main checkout, one executor. Start only when the release check has ended and its deploy is done: this change voids its record. Commit by explicit path; never stash, reset or switch branches. app/dist and port 4173 belong to others; scratch goes to S=/private/tmp/claude-501/s/112315075151/scratchpad/gjd. No push, deploy, install, List write or STATE.md edit. Commits end with the Co-Authored-By line of the model that makes them and `Claude-Session: https://claude.ai/code/session_01VWwTRNByUfz49SgwBPmRQQ`.
**Tried form:** `S/ref/trial.diff`, run on a copy of 91359b3c: every rule marked (tried) below passes there, and the suite fails only in the old tests named below (and in tests/hosting-repo, which needs .planning beside it). It has no CSS, no board look, no RecipeList and few comments. Take it with `git apply --3way` and finish it; without it these descriptions are complete.

**Every place that removes a draft** (read at 91359b3c)

| Place | After this plan |
|---|---|
| useKeptDraft landDraft: a misfit on opening | **Never deleted.** Pen: the block. Creation or Edit page: the record is left. There the first keystroke writes over it, until plan 2. Only a build that narrows the checks could make one; none has |
| The same, a kind that is none of the five | Left; Edit is not drawn while it is there, as today. Another form opens, and its first word is written over it, as saveDraft does today. No build has written one |
| Persist effect: typed back to what the version or batch says | Stays: the record says nothing new |
| Cancel; Escape on an untouched pen; Cancel on the Edit and New recipe pages | Stays: the maker's press, or no words |
| Save of a pen (after the write), of a new recipe and of an Edit (inside the write's transaction) | Stays: the words are saved |
| CreationPage handleSave's catch, when another window already saved this new recipe | Stays: that save removed the record, and saveDraft refuses a new one. Nothing stored is deleted |
| applyFirstCopy: a draft whose version the copy does not hold, or that has no known kind | **Still deleted; plan 3.** With the central store on, a device with no copy shows only the panel, so only a browser last used before Phase 16 can have one |
| upgradeStores below DB_VERSION 10 | Stays: it resets the recipes too, and is bounded to pre-Phase 9 profiles |
| Import, sync, a restore after a clash, a new build | They delete no draft. They can make one stop fitting, and the first row covers it |
| A window still on the live build | Limit: it deletes a misfit until it is updated. After the deploy every open window is updated; say so in the SUMMARY |

**Decided here**
- **Judged on the store.** Records are already read afresh at an opening. The catalog is not: only the Shell's own Import reloads it. That is the second bug's cause.
- **Stored shape.** A pen draft gains one optional key, `typedOn`: the version record as the form had it. Drafts are neither synced nor exported and the fit check ignores keys it does not know, so no number moves and nothing is lifted. An older draft has none and gets none when the new build restores it. The live build reads a newer one unchanged.
- **It holds nothing back** (board, Notes). It can never be saved over the version, so there is nothing to protect. The bar and This device then do not list it, and a change already held lands at the next check. If that makes the draft fit again, the page's next read opens it.
- **Save over this version** expects the version the draft was typed on, so the store refuses once it has moved (`VERSION_CHANGED_STATUS`). A draft with no `typedOn` behaves as today. **Save as new version** is left: it makes a child with the draft's own amounts, the older ones where nothing was typed, and does not touch the parent. So `bug-kept-next-version-overwrites-newer-version` closes for Save over from drafts kept by the new build only; it stays open for step 4's retest.
- **An Import in the same window** does not read the recipe page again, as today: the block stays, and the next press opens the draft.
- **Home** says "Draft open on this version · Go to draft" for the newest pen draft, fitting or not, also below 724; "Finish it in a wider window" stays for a Next version that fits. Below 724 the block stands as dd2, and the record button stays and answers with the refusal. **Notebook** shows no pen draft, as today. **Import** is unchanged: it refuses kept drafts in step 4. **/edit** with a pen draft kept goes to the version's page, as today.
- **EDIT_CHANGED** changes here, because today's sentence tells the maker to Cancel, which deletes. Ways out that keep the words: Back and every link in the bar; both write the draft first. Until plan 2 the next opening shows them in the Edit page.
**The final review's notes (passed 2026-12-24, no blocker). Each binds, with a test:**
1. The refused Save over must not send the maker to Cancel. Mark closed the look at TR_Words on 2026-12-24 with no change asked for, so its two lines go in here: "This version has changed. Save as new version instead." for the `changed` answer and "This version has a later version now. Save as new version instead." for `has-child`.
2. An opening that a re-read starts takes the focus only when the focus was inside the block, and waits while Rename is open, also when Rename opens after it began.
3. In Correct, an emptied as-made amount or step change is listed as "Cleared": compare the baseline's `asMade` and `stepChanges` keys.
4. A note is compared with its own old text, by `noteOrigins` or by position, never with any note's.
5. Discard pressed while an opening is out does nothing. That is safe; leave it.
6. Put the trial's misplaced comments (keptDraftStatus, editStateFor) back where they belong.
</context>
<tasks>
<task type="auto" tdd="true">
  <name>Task 1: The words, the stored key and the store (nothing changes on the page yet)</name>
  <files>app/src/domain/draft.js, app/src/domain/draft.test.js, app/src/domain/keptWords.js, app/src/domain/keptWords.test.js, app/src/store/repository.js, app/src/store/repository.test.js, app/src/store/sync-apply.test.js, app/src/central/sync.test.js, app/src/ui/Shell.sync.test.jsx, app/src/ui/ThisDevicePage.test.jsx, app/tests/kept-drafts.js, app/src/ui/draftNotice.js, app/src/ui/draftNotice.test.js, app/src/ui/library/StateBlock.jsx, app/src/ui/library/StateBlock.css, app/src/ui/library/StateBlock.test.jsx, app/src/ui/ComponentsPieces.jsx</files>
  <precondition>The release check has ended, its deploy is done, and `git status --short app` is empty.</precondition>
  <behavior>
    - Next version with typedOn, Dextrose lost: Version name, Why, Sucrose "30 g", Dextrose "88 g" and nothing left as it was. An untouched draft of every seeded version and batch lists nothing. Without typedOn: all it holds.
    - 4,000 damaged records of the three kinds, typedOn missing, wrong or another version's: no throw, and every non-blank typed text still in the payload is in the list. Only ids are left out: a use, a cited batch, where a note came from.
    - deleteDraft with a shown record deletes only an equal one; an aborted transaction leaves it stored.
    - Sync: a misfit of each kind guards nothing (its version lands, a missing batch arrives, heldBehindDrafts is empty); a fitting one of each kind, an edit draft and an open pen hold as today.
  </behavior>
  <action>
Tests first. This task alone is fit to deploy (tried: with the old page over it, only the one assertion named last fails).
draft.js: buildDraftRecord takes `typedOn` and writes the key only when given. Add `isPenDraft(record)`: a plain object of kind plan, record or amend.
keptWords.js, pure: `keptWords(record, { version, batches, catalog })` returns [{ label, text }] and never throws. The base is penDraftFromVersion(typedOn) for a plan, amendBaseline for an amend, blank for a new batch; a base that cannot be built is none, and then all the record holds is listed. A field is listed when it differs from its base; an emptied one says "Cleared".
- Plan, in the form's order: Version name, Why, From batch (its date, else "Batch no longer here"), Sheet title, Sheet description, Before you start (a removed note: "Removed: " and its text), each ingredient, each step. An amount is the raw text and " g", a split row "Sucrose, portion 2", a line taken out "Removed". Steps by displayNumbers with Method.jsx's names ("Step 2, lead-in", "Step 2, target 1", "Step 2, uses"); a moved one "was step 3".
- Batch and Correct: "Sucrose, as made", "Step 2" "Skipped", "Step 2, done differently", Churned, Out of machine, Duration, At the machine, Ingredient notes, At draw, Exit consistency, Airiness (estimated), Next time, Tasted, Tempering, Temperature, How did it turn out?, Melt test, Melt style, From freezer, each scale by name with readMarkText, Any problems? A number has its BATTERY_FIELDS unit, or stands alone when it does not read.
- Names come from typedOn, then the version, else "Ingredient no longer here" or "Step no longer here"; scales from the batch's snapshot, the version, the catalog, else the key.
- Last (tried): every other non-blank string in the payload that its base does not hold at the same place is listed as "Also kept", so nothing is skipped in silence.
draftNotice.js: `draftKindWord(record)` out of keptDraftStatus; `misfitStatus(record, { act })`: kind word, " draft kept. Discard it before ", ACTS[act], "." (the board's five endings, no "another"); `DRAFT_DISCARDED_STATUS`.
repository.js: deleteDraft(versionId, kind, shown = null): with `shown`, only when sameRecord(stored, shown), in its one transaction; the branch for no kind stays until Task 2. SYNC_STORES, readSyncContext and heldBehindDrafts also read `problems`; the guard keys of each draft are worked out once in the context, for the writer and the list alike, and a pen draft gives none unless draftMatchesVersion says it fits its stored version, that version's batches and { scales, problems } (tried).
StateBlock takes `entries` and draws them as a dl after the detail, in StateBlock.css by the board's KEPT_CSS and KEPT_NARROW, top aligned when entries stand; one still on /components.
Old fixtures: `kind: 'plan', payload: {}` drafts in sync-apply.test.js (three places and its two draftRow helpers), sync.test.js, Shell.sync.test.jsx and ThisDevicePage.test.jsx become drafts that fit, through app/tests/kept-drafts.js. Their assertions stay (tried), but for one: an amend row whose batch id is not a string now guards nothing.
  </action>
  <verify>
    <automated>npm --prefix app test</automated>
    <fails_when>non-zero exit; the new cases must first have failed</fails_when>
  </verify>
  <done>The whole suite passes with the page unchanged, and the task is committed.</done>
</task>
<task type="auto" tdd="true">
  <name>Task 2: The page keeps it, shows it, refuses over it and discards it</name>
  <files>app/src/ui/useKeptDraft.js, app/src/ui/useKeptDraft.test.jsx, app/src/ui/KeptDraft.jsx, app/src/ui/RecipePage.jsx, app/src/ui/RecipePage.misfit.test.jsx, app/src/ui/RecipePage.drafts.test.jsx, app/src/ui/RecipePage.edit.test.jsx, app/src/ui/RecipePage.oneDraft.test.jsx, app/src/ui/RecipePage.shell.test.js, app/src/ui/useRecipeData.js, app/src/ui/CatalogContext.jsx, app/src/ui/catalog.fixtures.jsx, app/src/ui/useVersionPen.js, app/src/ui/RecipeList.jsx, app/src/ui/RecipeList.test.jsx, app/src/ui/CreationPage.jsx, app/src/ui/CreationPage.twoTabs.test.jsx, app/src/ui/CreationPage.flush.test.jsx, app/src/ui/EditFlow.test.jsx, app/src/store/repository.js, app/src/store/repository.test.js, app/src/store/sync-apply.test.js, app/src/styles/notebook.css</files>
  <behavior>
    - Four kinds, each by a row lost, a step lost, a problem no longer known, the batch gone, a damaged payload, a later build's field: stored after opening, reload and press, with no deleteDraft call before Discard; the block on the board's page for its kind; every act against every kind gives the board's sentence, with focus on the button. The same for records without typedOn; those that fit open.
    - Fits again on a re-read (tried): plan, batch and Correct at 1280 open with "Draft kept. Cancel discards it.", at no moment with neither block nor form; a Correct whose batch is back, fitting or not, goes to that batch's page; a plan at 393 becomes the held line; with a pen open in window 2 the block stays and the notice says so.
    - Old catalog (tried): window 2 imports a problem and keeps a batch naming it; window 1 opens it on arrival, on a re-read and on a press, and draws that problem.
    - The block stays after a failed read, a refused claim and a version that is gone (tried).
    - Discard (tried): record gone, "Draft discarded.", focus on `.notebook-version__identity`, Edit back and Next version empty. A failed delete keeps block and record. Waiting on the claim while the page goes, the draft is replaced, or at 393 it fits again: nothing is deleted. A re-read of the same record does not lose the press. Both windows at once: one delete.
    - Save over (tried): refused when the version moved, words, draft and its typedOn still there; an older draft saves as today and stays without typedOn; Save as new version leaves the parent as it was.
    - Guards: a fitting draft, one typed back to clean, Cancel and Save, as today.
  </behavior>
  <action>
RecipePage.misfit.test.jsx takes the two real windows of RecipePage.oneDraft.test.jsx, with a DeviceStateContext that can tell a window to read again.
useRecipeData's readRecords reads loadCatalog(repository) once its drafts list holds this version's record draft, and returns it. CatalogContext gives `takeCatalog(next)`, which keeps the old object when sameRecord. RecipePage's onLanding calls it before holdStored; it runs inside land()'s flushSync, so page and provider draw one read together. recordsRef then holds `catalog` beside version and batches, and fitsPage reads it there, never the render that called openDraft.
useKeptDraft: `misfit` is state with a ref; the old object stays when the record read is the same. Only a read that finds no record, a foreign one, one of no known kind, or a fitting one that has opened or is held clears it; a failed read, a refused claim, an ended opening and a land() that answers false leave it.
- landDraft, in order: ended; none or no known kind (goes on as none kept); foreign; a creation's or edit's record that does not fit (left, settled); an amend whose batch is stored and is not this address (moves there, fitting or not); a misfit: set it, say misfitStatus only when a button asked (never for act 'draft'), settle with no opener; then as today. The deleting block and onMisfitDeleted go.
- holdStoredPlan becomes holdStored: below 724 heldPlan as today; and, unless an opening is out, on every re-read: none or foreign clears misfit; a misfit that belongs on this page is set; one shown that fits again, or whose batch is back, runs the page's own opening (draftRestoreStartedRef false and a new restoreRound, as the widening does) and the block stands until that has ended. The opening's own land() must not start another.
- discardMisfit: refused while an opening or another Discard is out. Takes the version's claim (another window has it: openElsewhereStatus for 'draft'). After the claim it goes on only if the page is there, no pen is open, no opening is out and `misfit` is still that record. deleteDraft(versionId, kind, record), held in inflightRef; true: clear, onDiscarded, DRAFT_DISCARDED_STATUS; false: openDraft with no ask; failure: onUnread. The claim is let go in every case.
- The persist effect writes `typedOn`: a restored draft's own, or none if it had none; else the version the form opened on. onRestorePlan passes it on.
useVersionPen: keeps that typedOn while the pen is open (null for a fresh one); saveVersion's `expected` is typedOn ?? version.
repository.js: deleteDraft without a kind goes, its one caller being the misfit delete; correct the comments on 'draft-held' and in draft.js that say a misfit is deleted.
KeptDraft.jsx: StateBlock, mark attention, "<kind> draft no longer fits", "It can’t be opened on this version any more. Your words stay here until you discard them." ("batch" for an amend), keptWords as entries, library Button (outline) Discard. RecipePage draws it between the header and .notebook-body while no pen is open, in `.notebook-kept-draft` (board's padding), with a visually hidden polite status that holds the heading. editStateFor gets the drafts without this version's misfit, so Edit is drawn and refused in words. useRouteIntents gets only pen drafts that fit their version, plus the edits, so a misfit elsewhere does not silently stop Home's Next version. The band and History name only drafts that fit, as today.
RecipeList: the draft named is the newest pen draft whose version is stored; heldPlans and the "wider window" line stay for a fitting plan; an amend links to its batch when stored, else to the version.
CreationPage: EDIT_CHANGED = "This version has changed and can no longer be edited."; its literal in EditFlow.test.jsx and CHANGED in the 261224-b6q probe (committed in Task 3) follow.
Old tests, all named by the trial. They expected the delete, and become the kept case: RecipePage.drafts (a row missing, a prototype key, a missing batch, below 724, "survives a failed delete of a stale draft"), RecipePage.edit (four in the misfit describe), RecipePage.oneDraft ("is dropped on the press", "the claim outlives the delete"), useKeptDraft.test (create, edit, keepPlanShut). A mocked store needs the five catalog lists: the kept record draft cases in RecipePage.drafts and RecipePage.edit. deleteDraft needs a kind: repository.test (2 calls; the case "with no kind" goes), sync-apply.test (2), CreationPage.twoTabs, CreationPage.flush. Source pins: RecipePage.shell.test (useKeptDraft, useRecipeData's import, the amend redirect). Weaken no other.
  </action>
  <verify>
    <automated>npm --prefix app test</automated>
    <fails_when>non-zero exit. RecipePage.misfit's cases, but for the guards, must first have failed</fails_when>
    <automated>git diff --quiet 91359b3c -- app/src/store/db.js app/src/domain/dataVersion.js app/worker && grep -q "DRAFT_SHAPE_VERSION = 1;" app/src/domain/draft.js</automated>
    <fails_when>non-zero exit: a shape number or the Worker moved</fails_when>
  </verify>
  <done>Every behaviour above is a passing test, the whole suite passes, and it is one commit after its red tests.</done>
</task>
<task type="auto">
  <name>Task 3: The browser proof, the release list and the records</name>
  <files>.planning/quick/261224-gjd-a-kept-draft-is-never-deleted-by-the-app/261224-gjd-probe.mjs, .planning/quick/261224-b6q-a-rename-does-not-block-save-on-a-kept-e/261224-b6q-probe.mjs, app/scripts/release-checks.mjs, .planning/state-machines/INVENTORY.md, .planning/notes/2026-12-13-update-pattern.md</files>
  <action>
Probe, in the form of the 261224-b6q probe (plain build, vite preview on a free port, both engines in one run). Only what needs a browser:
1. 1366: a Next version typed on Coconut version 2 and left; window 2 takes Dextrose (`row-03`) out by the app's own Import of a changed export; the page is opened: record stored, the block's words equal the board's rules, block 640 wide, 28px under the head, Discard 44 high, nothing past the window (threerules-measure.json, 1px).
2. A press on Next version: no pen, the sentence, focus on the button. A reload: the block again.
3. Discard by keyboard: block gone, the notice, focus on the version's heading.
4. Two windows: window 2 imports a new problem and keeps a batch naming it; window 1, loaded before that, goes there by a link with no reload and the form opens. Then window 1's Discard after window 2 replaced the draft.
5. The right backup imported in the window that shows the block, then Next version pressed: the form with the words. Save over this version after another Import moved it: refused, words there.
6. 393: a misfit tasting as dd2, no sideways scroll, Discard by touch.
7. A draft put into the store without typedOn: "Ingredient no longer here".
LOSS lines must fail on a build of the commit before this quick; KEEP lines pass on both. Lay the pictures beside the board and look.
release-checks.mjs: one entry in 261224-b6q's form with its exact last line; add the board and the measure file to `shared` if the probe reads them. Import no earlier probe and rerun none but 261224-b6q, whose sentence changed.
INVENTORY.md: Part A entries 10 and 11 and Part J entry 4, each with "(updated <date>, quick 261224-gjd)": the misfit state, who sets and clears it, typedOn and what Save over expects, and that a misfit guards nothing. Update-pattern note, under kind 1: a kept draft may gain an optional key with no number moved; narrowing what a draft may hold sends every kept one to the block, so keptWords must still read the old fields; a lift of versions must lift typedOn too.
SUMMARY: tests changed, red and green counts, the probe's last lines, what Bishop should try, and that main needs a new release check.
  </action>
  <verify>
    <automated>S=/private/tmp/claude-501/s/112315075151/scratchpad/gjd; mkdir -p "$S" && npm --prefix app run build -- --outDir "$S/dist" --emptyOutDir > "$S/build.txt" 2>&1 && PROBE_DIST="$S/dist" node .planning/quick/261224-gjd-a-kept-draft-is-never-deleted-by-the-app/261224-gjd-probe.mjs > "$S/probe.txt" 2>&1 && grep -q '^PROBE PASS' "$S/probe.txt"</automated>
    <fails_when>non-zero exit: the build failed or the probe does not end PROBE PASS. The same probe on the earlier commit's build must end PROBE FAIL with every LOSS line failing</fails_when>
    <automated>S=/private/tmp/claude-501/s/112315075151/scratchpad/gjd; PROBE_DIST="$S/dist" node .planning/quick/261224-b6q-a-rename-does-not-block-save-on-a-kept-e/261224-b6q-probe.mjs > "$S/b6q.txt" 2>&1 && grep -qx 'PROBE PASS 14 checks' "$S/b6q.txt"</automated>
    <fails_when>non-zero exit</fails_when>
    <automated>npm --prefix app test</automated>
    <fails_when>non-zero exit</fails_when>
  </verify>
  <done>The probe passes in WebKit and Chrome and was seen to fail on the unchanged build; the release list, the inventory and the note are committed.</done>
</task>
</tasks>
<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| stored draft -> page | a damaged or older record is read and drawn |
| two windows -> one draft key | one may discard while the other writes |
| pulled change -> device | a misfit no longer holds it back |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261224-gjd-01 | Tampering | Discard deletes a newer draft than the one shown | high | mitigate | deleteDraft compares the shown record in its own transaction; competing-window tests |
| T-261224-gjd-02 | Tampering | a pen opens over a misfit and writes over it | high | mitigate | the opening reads the store and settles with no opener; every act against every kind tested |
| T-261224-gjd-03 | Tampering | a draft that fits is taken for a misfit by sync, so a change lands under it | high | mitigate | the same draftMatchesVersion over the transaction's own reads; fitting drafts of each kind still hold |
| T-261224-gjd-06 | Tampering | old amounts written over a newer version | high | mitigate | Save over expects typedOn; the store refuses |
| T-261224-gjd-04 | Denial of service | a damaged record throws while drawn or inside a sync transaction | medium | mitigate | keptWords and the guard tested on damaged records |
| T-261224-gjd-05 | Elevation | kept text drawn as markup | medium | mitigate | text children only; the prototype-key case kept |
| T-261224-gjd-SC | Tampering | npm/pip/cargo installs | low | accept | no package is installed |
</threat_model>
<verification>
Every LOSS test and probe line fails on the unchanged code and passes after; the whole suite and both probes pass. Bishop reviews the finished code on what was not tried: a Rename form open under the block, StrictMode, a run that lands a held change while the block stands, and an old build's window beside a new one.
</verification>
<success_criteria>
The truths above hold in WebKit and Chrome, and no draft of the live build is lost or hidden by the update.
</success_criteria>
<output>
Create `.planning/quick/261224-gjd-a-kept-draft-is-never-deleted-by-the-app/261224-gjd-SUMMARY.md` when done.
</output>
