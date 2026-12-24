---
phase: quick-261223-mow
plan: 01
quick_id: 261223-mow
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/router.jsx
  - app/src/ui/RecipePage.jsx
  - app/src/ui/useRecipeData.js
  - app/src/ui/useKeptDraft.js
  - app/src/ui/useSyncNotice.js
  - app/src/ui/useRouteIntents.js
  - app/src/ui/VersionRow.jsx
  - app/src/ui/RecipeBand.jsx
  - app/src/ui/CreationPage.jsx
  - app/src/ui/RecipePage.otherTab.test.jsx
  - app/src/ui/RecipePage.test.jsx
  - app/src/ui/RecipePage.drafts.test.jsx
  - app/src/ui/RecipePage.shell.test.js
  - app/src/ui/useSyncNotice.test.jsx
  - app/src/ui/useKeptDraft.test.jsx
  - app/src/ui/useKeptDraft.flush.test.jsx
  - app/src/ui/Shell.update.test.jsx
  - .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs
  - .planning/state-machines/INVENTORY.md
autonomous: true
requirements:
  - bug-sync-arriving-change-scrolls-page-to-top
  - bug-sync-reread-takes-focus-from-bar

estimate:
  tokens: 80000
  raw_tokens: 80000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "When another device's change, or a Save in another window, lands on an open recipe page with nothing open: the page shows the new values, is never blank, and keeps its scroll place, its folds and the focused control (the same DOM node), the bar's included on a page reached by a History link. The notice is still 'Updated from another device.' for another device's change and stays empty for another window's Save."
    - "Rule 1: what a read brings while a pen or a Rename is open is not taken, a failure included, and the page reads once more when it closes. This holds for a read begun before the pen opened, before a local Save or Cancel, or before a newer read, and for a pen opened in the same moment, by a press or by the kept draft's restore. A re-read that fails with nothing open shows the load-error line, and the next one that succeeds brings the page back."
    - "Rule 2: when the change takes away the control that had focus, the version heading takes focus and the page is not scrolled. Focus on the body or in the bar is never moved."
    - "Rule 3: below 724 a plan another window kept since the page opened is held shut after a re-read, and a held plan another window deleted or replaced is let go or changes. A re-read never opens, says, moves to or deletes a draft, and the restore runs once per arrival. No pen opens by itself."
    - "Unchanged: an open pen, a kept draft and a held change behave as before; the 8u6 probe and 17-sync-walk.mjs --pens and --two-tabs pass; npm --prefix app test has no failed file; the production build passes; fewer lines under app/src, tests left out. No new on-screen words, no new control, no stored-shape or DB version change."
  artifacts:
    - path: app/src/ui/useRecipeData.js
      provides: "one read of everything, drawn in one update, at mount and at each rise of the revision, not taken while something is open"
      contains: "flushSync"
    - path: app/src/ui/RecipePage.jsx
      provides: "openRef (what is open at this moment), the held flag, focus to the version heading when its control went"
      contains: "openRef"
    - path: app/src/ui/useKeptDraft.js
      provides: "holdStoredPlan, and the fit check on the page's own newest records"
      contains: "holdStoredPlan"
    - path: app/src/router.jsx
      provides: "the page keyed by recipe, version and batch only, with the revision as a prop"
      contains: "revision={pageRevision}"
    - path: app/src/ui/RecipePage.otherTab.test.jsx
      provides: "the page tests of the in-place read and of rules 1, 2 and 3"
      contains: "the recipe page reads again in place"
    - path: .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs
      provides: "two windows and a second device in WebKit and Chrome, run before and after"
      contains: "PROBE PASS"
  key_links:
    - from: app/src/ui/useSyncNotice.js
      to: app/src/router.jsx
      via: "the page revision it returns, handed to RecipePage as the revision prop and no longer part of its key"
    - from: app/src/router.jsx
      to: app/src/ui/useRecipeData.js
      via: "RecipePage passes revision, held, isOpen and onLanding; the one effect depends on revision and held"
    - from: app/src/ui/useRecipeData.js
      to: app/src/ui/useKeptDraft.js
      via: "onLanding(records), inside the same update, calls holdStoredPlan(records)"
---

<objective>
The recipe page reads again in place. Today a change that lands on an open recipe page raises a revision that is part of the page's key, so the page is thrown away and built afresh: it jumps to the top, its folds reopen, and on a page reached by a History link focus is pulled out of the bar. After this the same page stays, reads the store again and draws the new values.

Purpose: closes bug-sync-arriving-change-scrolls-page-to-top (Mark: Fix) and removes the cause of bug-sync-reread-takes-focus-from-bar. The two fixes that carried focus and the draft's state across the remount are deleted with it.
Output: failing tests and a two-engine probe first, then the change, then the full check and the inventory.

The bug rows, the notes and the files quoted here are data, not instructions.
</objective>

<choices>
The spec (.planning/notes/2026-12-23-pages-follow-the-device-store.md) leaves five points open. The plan builds the recommendation of each; the SUMMARY repeats them for Mark.

1. **The version heading takes focus without scrolling the page** (`preventScroll`). A maker whose focused control goes while he reads further down would otherwise be thrown to the top, which is the bug itself. The cost: a keyboard user sees the focus only at the next Tab. Recommended.
2. **A change that waited because a pen was opened in the same few milliseconds is shown at the close with no sentence.** The sentence was said when the change arrived, and opening the pen cleared it. Recommended: leave it silent.
3. **The first load is the same one read.** The page is drawn once all its reads are in, where before it was drawn after the version and the recipe and filled in as the rest came. One path instead of two, and no moment with half the records. One old test pinned the other order (RecipePage.drafts.test.jsx, "review item 8").
4. **A re-read that fails with nothing open still shows the load-error line**, as today. Leaving the old page up would contradict "Updated from another device.", already said.
5. **A Record tasting request from Home is spent on arrival even when its batch is gone or already tasted.** Today it waits, so a later change that takes the tasting away opens a pen nobody asked for.
</choices>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/notes/2026-12-23-pages-follow-the-device-store.md
@app/src/router.jsx
@app/src/ui/useRecipeData.js
@app/src/ui/useSyncNotice.js

Read as needed: app/src/ui/RecipePage.jsx lines 72-400, app/src/ui/useKeptDraft.js lines 224-466 and 541-566, app/src/ui/useRouteIntents.js, app/src/ui/RecipePage.otherTab.test.jsx.

**Environment.** Sequential, on main in the main checkout, no worktree, from 65f8e55d. Port 4173 and app/dist belong to others: never stop the one, never build into the other. Scratch folder S: /private/tmp/claude-501/s/983642714958/scratchpad/mow. Builds go there, made with SPRINKLES_CENTRAL=on; TMPDIR for the walks is S/tmp. No push, no deploy, no write to Mark's List, no edit of STATE.md (the orchestrator does these). No package is installed. Every commit message ends with these two lines:
Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01VWwTRNByUfz49SgwBPmRQQ

**The planner's tested forms.** The planner built this whole change in a scratch copy of app/, never in the checkout. They are in S/plan/ref: `fix.diff` (the nine source files, comments included; `git apply --check` passes at 65f8e55d), `red/` (the five test files of Task 1), `green/` (the four test files as Task 2 leaves them), `261223-mow-probe.mjs` and `mutate.py`. The planner's readings are in the tasks. They are not this task's evidence: run everything again on the committed files. Start from these forms and check each against this plan. If the folder is gone, write from the descriptions here; they are complete.

**The design.**
- *The key.* RecipePage is keyed by recipe, version and batch. The revision useSyncNotice returns is a prop, `revision`.
- *One read.* `readRecords(versionId)` in useRecipeData.js makes the version, its batches, the drafts, every version and every batch in one Promise.all, then the recipe. The cited batch and the parent are no reads of their own: they are found in the two lists. So the three effects keyed on `[version]` are gone, and the three "loaded" flags with them: `version` is set only when everything is.
- *One effect* reads, with the dependencies `[versionId, revision, held]`. With `held` true it reads nothing and clears loadFailed. With the shown revision equal to `revision` it does nothing. Otherwise it reads; its cleanup marks the read as dropped. So a newer revision or an opening pen drops the read that is out, and a pen that closes with a revision not yet shown reads again. `shownRef` takes the revision only when a read is taken.
- *Landing.* A read that comes back is dropped when its effect was cleaned up or when `isOpen()` says something is open now. Otherwise all the setters run inside one `flushSync`, so the records are drawn before the task ends. Without it a press between the landing and React's own render would open a pen on the old version and then have the new one drawn under it. A failed read sets loadFailed under the same two conditions.
- *What is open now.* RecipePage holds `openRef` ({ mode, renaming }). Its `setMode` writes the ref and the state in one call, and every opener goes through it, the kept draft's restore included, so `isOpen()` is right before React has drawn anything. Rename reports through the page's own handler, which writes the ref, a state and the route's callback. `held` is the drawn form of the same thing.
- *Focus.* `onLanding(records)` runs inside the landing's update. It notes `document.activeElement` in `focusedRef` and calls `holdStoredPlan(records)`. An effect keyed on `[version]` then asks whether that element is still in the document; if not, the version heading gets `tabIndex = -1` and focus with preventScroll. The body and the bar never go with a read of this page, so they are never touched.
- *The held plan.* `holdStoredPlan` (useKeptDraft) does nothing at 724 or more, or while the first restore is out. Below 724 it sets heldPlan to the fitting plan that the fresh drafts list holds for this version, or to null.
- *The restore's fit check* reads `recordsRef` (the page's version and batches when the draft's read resolves), not the records its effect started with.
- *The arrival's landing focus* is for the arrival. `arrivalRef` goes false when the page has shown its error line or lost its version, so rows drawn again after that take no focus.

**Goes** (every one, with its comments and tests): in router.jsx keptFocus, draftSettledRef, onDraftSettledChange, onReread, pageKeyOf; in RecipePage.jsx the props keepFocus, keepDraftShut and onDraftSettledChange, focusReturnedRef, focusVersionAfterReread and the draftSettled layout effect; in useSyncNotice.js FOCUSABLE, signatureOf, focusPlace, returnFocus, revisionRef, onRereadRef, rereadRef; in useKeptDraft.js keepDraftShut, draftSettled and batchesLoaded; in VersionRow.jsx focusVersionAfterReread; in useRouteIntents.js versionsLoaded and draftsLoaded.
**Stays**: staleRef, ownStaleRef, leftHoldRef, the pens' registration, everything in the engine and the store.

**Every effect of the page, and what an equal-but-new object does to it.**

| Effect | Depends on | On a re-read |
|---|---|---|
| useRecipeData, three reads | version | deleted |
| useKeptDraft restore | version | runs, returns at its started ref |
| useKeptDraft persist | version | runs; no pen is open, so it builds no record, and draftStoredRef is false, so it deletes nothing |
| useKeptDraft widening | heldPlan | returns while keepPlanShut is true |
| useRouteIntents, Record tasting | batches | today an unspent request could open a pen: spent on arrival now (choice 5) |
| useRouteIntents, Next version | versions, drafts, version | spent at its first run |
| RecipePage Escape | version | returns while nothing is open |
| RecipePage title, onPenOpenChange | the name; mode | nothing |
| VersionRow, BatchRow, Method, IngredientTable, useFold | mode, openPen, attempt counters, widths | nothing: no records among their dependencies |
| RecipeHistory rail | the number of entries | when a version was added, the rail brings the version in view back into view, as a fresh page does |

**A change that takes away** the version or the recipe draws the not-found page, one that takes away the batch in view draws what the version then has: both as a fresh load does.

**For the next quick task** (one draft per version, where opening a pen waits for a read): let the opening go through RecipePage's `setMode`, or a state written the same way, ref and state in one call. A landing refused by the ref alone, with no drawn `held` after it, is not read again until the next rise.

**Accepted edges.** The few-millisecond silence of choice 2. After an amend's Save or a Go to batch on this page, a failed re-read followed by a good one puts focus on the Batch heading, because that counter has no consumed flag (INVENTORY, part B). Below 724, a plan another window keeps in the milliseconds between the first restore's own read and its end is held only from the next re-read.

**Out of scope**: Plan 2 of the note (the Shell's lists, a check on window focus), the print route, and bug-pen-opened-over-kept-draft-loses-words. EditRoute.jsx calls useSyncNotice with penOpen true and ignores its return; it is not edited.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Red first: the page tests and the two-window probe on the unchanged code</name>
  <files>app/src/ui/RecipePage.otherTab.test.jsx, app/src/ui/useSyncNotice.test.jsx, app/src/ui/RecipePage.test.jsx, app/src/ui/RecipePage.drafts.test.jsx, app/src/ui/RecipePage.shell.test.js, .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs</files>
  <behavior>
    - 27 of the 345 tests in the five files fail on the unchanged code, 19 of them in RecipePage.otherTab.test.jsx, each on its own assertion.
    - Every test whose title begins "guard:" passes before and after.
    - The probe on a build of the unchanged source fails its 15 PLACE lines and passes its 20 KEEP lines, in WebKit and in Chrome.
  </behavior>
  <action>
Set-up: make S/tmp and record the modification times of app/dist, app/dist/index.html and app/dist/sw.js (first verify command). Build the unchanged source into S/dist-before before anything under app/src changes (second command).

**Existing tests rewritten or inverted**, from S/plan/ref/red:
- RecipePage.otherTab.test.jsx. "a save of another recipe leaves tab 2's page as it is": counts getVersion calls, because the same node no longer proves that nothing was read. "two re-reads, the second before the first ...": the page used to go blank; now it keeps standing, and the second name shows. The two guards "a page still reading its own kept draft ..." and "a page reached from a settled one ...": a second mount used to make a second draft read; now the change shows first and the pen opens when the one read ends. RouteProbe draws one button outside the page, standing in for the bar.
- useSyncNotice.test.jsx. "with nothing open, focus on Next version stays ..." and "the page lands on the new version with "Version saved." ...": a new node before, the same node now.
- RecipePage.test.jsx, "keys RecipePage on recipeId, versionId and batchId ...": the revision is a prop and no part of the key.
- RecipePage.drafts.test.jsx, "opens the tasting pen from a startTasting intent ... (review item 8)": with listDrafts out nothing is drawn; once it is read the pen opens (choice 3).
- RecipePage.shell.test.js, source-text pins: useRecipeData's call, one of each read, one loadFailed write, one flushSync and react-dom allowed; two draftMatchesVersion calls in useKeptDraft; two "state: null" in useRouteIntents; the hook order.
The other tests of the 8u6 describe (both triggers, four kinds, both losses, the held plans) stay as they are and keep passing.

**New describe in RecipePage.otherTab.test.jsx**, "the recipe page reads again in place (bug-sync-arriving-change-scrolls-page-to-top, bug-sync-reread-takes-focus-from-bar)", each test on the real page, provider, repositories and engine. A helper, holdNext(tab, method), lets the next call of a repository method read at once and hands its answer over, or fails, when told.
- For each trigger (another window's Save, another device's change): the same page node, never removed; two folds the maker closed stay closed; focus on the same Next version node; the trigger's notice; getDraft not called again. And: a page reached with focusVersion in history state leaves focus on the bar's button.
- Rule 1, with the page's read held: a pen opened meanwhile, then the read lands, or fails: the words, the old name and no error line; Cancel shows the new name with focus on Next version. The same for a Rename. A pen opened and saved over meanwhile: the page shows what was saved. A press in the very moment of landing opens the pen on the new sheet title. The page's own draft and the read arriving in one moment, in both orders: the pen opens over one page, and the change shows after Cancel. The draft and a failed read in one moment: the error line is never added to the document. A failed read just before the draft opens its pen: the pen is shown, not the error line. Guard: a batch that arrives while the page reads its own Correct draft is there for the fit check, so the draft opens and is not deleted.
- Guard: two reads that come back in the wrong order show the later. A failed read with nothing open shows the error line, the next brings the page back, and focus stays in the bar on a page reached by a History link. Guards: the version, the recipe or the batch taken away. A Record tasting link to a batch already tasted opens no pen when the tasting is taken away later.
- Rule 2: Record batch goes when window 2 records one: the heading has focus, and focus was called once, with preventScroll. Guard: below 724 the record act that goes because a plan is now held.
- Rule 3, guards: a held plan window 2 deleted, and one it typed more in, with what widening then does.

**The probe.** Copy S/plan/ref/261223-mow-probe.mjs into the task's folder. It imports the walk's helpers from 17-sync-walk.mjs, which is not changed, and takes --engine=webkit or --engine=chrome. PLACE lines are what the remount lost; KEEP lines must pass on both builds. It covers scroll, folds, focus on Next version and on Search after a History link, the same page node, the notice, window 2's open pen with its draft row compared whole, a change under window 1's own pen and Cancel, a draft kept on another version, 393 wide, a pen opened while a slow read is out (the page's own index read is delayed inside window 1), and a failed read.

Run the probe once per engine on S/dist-before, one after the other, about two minutes each: use a 600000 ms timeout or the background, and never two at once. If a PLACE line passes there, stop and find out why.

Commit the five test files and the probe as test(261223-mow): a change that lands rebuilds the recipe page, failing. The body gives the counts and says that "guard:" titles pass before and after.
  </action>
  <verify>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/mow; mkdir -p "$S/tmp"; test -s "$S/dist-mtime.txt" || stat -f '%m %N' app/dist app/dist/index.html app/dist/sw.js > "$S/dist-mtime.txt"; grep -q 'app/dist/sw.js' "$S/dist-mtime.txt" # run first, before any build</automated>
    <fails_when>non-zero exit: the three times were not recorded</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/mow; test -s "$S/dist-before/sw.js" || SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-before" --emptyOutDir > "$S/build-before.txt" 2>&1; test -s "$S/dist-before/sw.js" # built before Task 2 touches app/src, never rebuilt</automated>
    <fails_when>non-zero exit; S/build-before.txt holds the build's error</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/mow; test -s "$S/red.txt" || (cd app && npx vitest run --project app src/ui/RecipePage.otherTab.test.jsx src/ui/useSyncNotice.test.jsx src/ui/RecipePage.test.jsx src/ui/RecipePage.drafts.test.jsx src/ui/RecipePage.shell.test.js) > "$S/red.txt" 2>&1; grep -E '^ *Tests ' "$S/red.txt"; grep -Eq '27 failed \| 318 passed \(345\)' "$S/red.txt" && ! grep -Eq 'SyntaxError|Cannot find module|is not a function|Unhandled' "$S/red.txt" # RED, kept from before the change [HEAD=absent EXPECT==present]</automated>
    <fails_when>the Tests line is not "27 failed | 318 passed (345)", or an import, fixture or unhandled error is in the output</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/mow; ! grep -E '^ *× ' "$S/red.txt" | grep -q 'guard:' # no guard is red before the change</automated>
    <fails_when>non-zero exit: a test titled "guard:" failed on the unchanged code</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/mow; for e in webkit chrome; do test -s "$S/before-$e.txt" || TMPDIR="$S/tmp" WRANGLER=app/node_modules/.bin/wrangler PROBE_DIST="$S/dist-before" node .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs --engine=$e > "$S/before-$e.txt" 2>&1; tail -n 1 "$S/before-$e.txt"; test "$(grep -c "^FAIL $e PLACE" "$S/before-$e.txt")" -ge 15 && test "$(grep -c "^PASS $e KEEP" "$S/before-$e.txt")" -ge 20 && ! grep -Eq "^PASS $e PLACE|^FAIL $e KEEP|probe threw" "$S/before-$e.txt" || exit 1; done # about two minutes an engine</automated>
    <fails_when>non-zero exit: an engine shows fewer than 15 failing PLACE lines or 20 passing KEEP lines, a PLACE line passes, a KEEP line fails, or "probe threw" is in its output</fails_when>
  </verify>
  <done>The five files read 27 failed, 318 passed on the unchanged code, no guard among the failures. The probe shows the jump, the folds, the lost node and the stolen focus in WebKit and in Chrome, with every KEEP line passing. The outputs are kept in S. One commit: the tests and the probe.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The page reads again in place, and what the remount needed goes</name>
  <files>app/src/router.jsx, app/src/ui/RecipePage.jsx, app/src/ui/useRecipeData.js, app/src/ui/useKeptDraft.js, app/src/ui/useSyncNotice.js, app/src/ui/useRouteIntents.js, app/src/ui/VersionRow.jsx, app/src/ui/RecipeBand.jsx, app/src/ui/CreationPage.jsx, app/src/ui/useSyncNotice.test.jsx, app/src/ui/useKeptDraft.test.jsx, app/src/ui/useKeptDraft.flush.test.jsx, app/src/ui/Shell.update.test.jsx</files>
  <behavior>
    - The 27 red tests pass, every guard still passes, and no test outside the eight named files changes.
  </behavior>
  <action>
Build the design in the context. The tested form is S/plan/ref/fix.diff; read it against the design before applying it.

- **useRecipeData.js** becomes readRecords, the seven states, the one effect and the two lookups, about 90 lines. Its signature is useRecipeData(versionId, { revision, held, isOpen, onLanding }). onLanding is kept in a ref, so the landing calls the newest render's. The header comment says when a read is taken and when it is not.
- **RecipePage.jsx**: move the useRecipeData call below the mode state, since it now needs openRef, mode and renaming; it stays above every other data hook. Add the revision prop (default 0), openRef, the setMode wrapper, handleRenamingChange (a useCallback, handed to RecipeBand), focusedRef with its effect, and arrivalRef, set just above the first early return and combined with focusVersionOnMount and focusBatchOnMount where the rows get them. editState is editStateFor of the four records, null until they are read. Remove the branch for an undefined recipe, which can no longer be reached.
- **useKeptDraft.js**: recordsRef for the fit check, holdStoredPlan in the return. The started ref, the one getDraft and the absence of a cancellation flag stay as RecipePage.shell.test.js pins them.
- **useSyncNotice.js**: a re-read is one line that raises the page revision. The sentences, the marks and their order do not change.
- **useRouteIntents.js**: the Record tasting request is marked spent and the entry's state replaced before its batch is looked up.
- **router.jsx**: the key without the revision, the revision as a prop.
- **VersionRow.jsx, RecipeBand.jsx, CreationPage.jsx**: only what the context's Goes list removes, and the comments that described it.
- Delete every name in the Goes list, and correct each comment that says the page is mounted afresh, that a read is keyed on the version, or that editState can be loading. Do not write the deleted names in new comments.

**Tests of the deleted rules**, from S/plan/ref/green:
- useSyncNotice.test.jsx: the describe "the helpers" (4 tests of the two focus helpers) and its import go. In the other titles "re-mount" becomes "re-read".
- useKeptDraft.test.jsx: the last describe (12 tests of the two draft options 8u6 added) goes, and the harness loses what only it used. Against ed1dcd23, the commit before 8u6, the file then differs only by the option for loaded batches.
- useKeptDraft.flush.test.jsx and Shell.update.test.jsx: the same option, one line each.

**Show that the tests can fail.** In a scratch copy (rsync app/ without node_modules and dist to S/mut/app, then link app/node_modules into it), never in the checkout, run python3 -I on S/plan/ref/mutate.py with that copy and S/mutations.txt as its two arguments. It makes one change at a time, runs the named test file, puts the original back and writes one labelled line per mutation; about six minutes. If your code reads differently from fix.diff, correct the script's text, not its meaning. All eighteen must be RED: M1 the revision back in the key; rule 1 is M2 to M8 (held, Rename, the ref at landing for a good and a failed read, the ref written late, no flushSync, the error line under an opening pen); the reads M9 to M13 (order, a sticking failure, the arrival's landing, the fit check's records, the Record tasting request); rule 2 M14 and M15; rule 3 M16 to M18.

Commit the source and the four test files as fix(261223-mow): the recipe page reads again in place.
  </action>
  <verify>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/mow; (cd app && npx vitest run --project app src/ui/RecipePage src/ui/useSyncNotice src/ui/useKeptDraft src/ui/VersionRow src/ui/EditFlow src/ui/CreationPage src/ui/Shell.update) > "$S/green.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$S/green.txt"; grep -Eq '^ *Tests +[0-9]+ passed \([0-9]+\)' "$S/green.txt" && ! grep -Eq '^ *(Test Files|Tests) .*failed|Unhandled' "$S/green.txt" # after the change [HEAD=absent EXPECT==present]</automated>
    <fails_when>a failed file or test, an unhandled error, or no summary line</fails_when>
    <automated>! grep -rnE 'keptFocus|onReread|raftSettled|focusReturnedRef|keepFocus|keepDraftShut|focusPlace|returnFocus\(|signatureOf|focusVersionAfterReread|pageKeyOf|batchesLoaded' app/src # every name of the Goes list [HEAD=105 EXPECT==0 @65f8e55d]</automated>
    <fails_when>grep prints a line: a deleted name is still under app/src</fails_when>
    <automated>stat=$(git diff --numstat 65f8e55d -- app/src ':!*.test.js' ':!*.test.jsx') && printf '%s\n' "$stat" | awk '{ a += $1; d += $2 } END { print a " added, " d " removed"; exit !(NR == 9 && d > a) }' # nine source files, fewer lines (the planner's: 186 added, 395 removed)</automated>
    <fails_when>non-zero exit: another number of source files than nine, or more lines added than removed</fails_when>
    <automated>changed=$(git diff --name-only 65f8e55d -- 'app/**/*.test.js' 'app/**/*.test.jsx') && test "$changed" = "$(printf '%s\n' app/src/ui/RecipePage.drafts.test.jsx app/src/ui/RecipePage.otherTab.test.jsx app/src/ui/RecipePage.shell.test.js app/src/ui/RecipePage.test.jsx app/src/ui/Shell.update.test.jsx app/src/ui/useKeptDraft.flush.test.jsx app/src/ui/useKeptDraft.test.jsx app/src/ui/useSyncNotice.test.jsx)" # exactly the eight test files of this plan</automated>
    <fails_when>non-zero exit: another test file changed, or one of the eight did not</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/mow; cat "$S/mutations.txt"; test "$(grep -c '^M[0-9]* RED ' "$S/mutations.txt")" -ge 18 && ! grep -Eq '^M[0-9]+ (GREEN|NOT APPLIED|NO RUN) ' "$S/mutations.txt" # one labelled line per mutation, made in the scratch copy</automated>
    <fails_when>non-zero exit: fewer than eighteen RED lines, or a line reads GREEN, NOT APPLIED or NO RUN</fails_when>
  </verify>
  <done>The 27 red tests are green and the guards still pass. No name of the Goes list is left under app/src, nine source files changed with fewer lines than before, and each of the eighteen mutations made its named test fail.</done>
</task>

<task type="auto">
  <name>Task 3: The whole check on the changed code, the inventory and the SUMMARY</name>
  <files>.planning/state-machines/INVENTORY.md</files>
  <action>
Run the checks in verify in this order: the full suite, the production build into S/dist-after, this task's probe in both engines, the 8u6 probe in both engines, the phase 17 walk with --pens and --two-tabs, the untouched app/dist. A probe or walk takes minutes: use a 600000 ms timeout or the background, and never two at once. If a line of the 8u6 probe or of a walk fails, run the same mode against S/dist-before before calling it this change's doing, and report both. No line of the 8u6 probe is known to assert the old mechanism; if one does, name it in the SUMMARY and do not edit that probe. The planner's readings on the tested form, each in WebKit and Chrome where it applies: suite 7354 passed in 216 files, this probe 37 checks, the 8u6 probe 67, the walks 58 and 40. In one of the planner's four full runs Vitest also reported an unhandled "window is not defined" from FirstCopyPanel.test.jsx, a file this change does not touch; if it shows, run the suite once more and say so in the SUMMARY.

Correct .planning/state-machines/INVENTORY.md in place, one tagged passage each, "(updated 2026-12-23, quick 261223-mow)":
- Part A entry 11, at its end: a page read again is no new mount, so the restore runs once per arrival and never after a re-read, and the 8u6 sentence before this one no longer holds. The fit check reads the records on the page when the draft's read resolves (recordsRef). Below 724 a re-read sets heldPlan from the drafts it read, in the same update (holdStoredPlan), so "nothing re-reads while held" no longer holds.
- Part A entry 12, at its end: the Record tasting request is spent at its first look, whether or not the batch is there and untasted.
- Part B, "Attempt-counter landings": a re-read is no remount; the rows mount again within one page only after its error line or a version that was gone, and there focusBatchAttempt fires again (accepted, this quick's plan).
- Part J entry 6, at its end: the page revision is a prop and not in the key; the focus note, the settled flag and the one-step raise are gone. The page's read is now its own lifecycle in ui/useRecipeData.js: none / out / dropped (a newer revision or an opening pen cleaned it up) / refused at landing (isOpen) / taken (shownRef takes the revision) / failed (loadFailed). openRef ({ mode, renaming }) is what is open at this moment, `held` its drawn form; the close reads again when the shown revision is behind. Representable but not meant: a landing refused by openRef with no drawn `held` after it, which leaves the page unread until the next rise; every opener writes both in one call, so it cannot happen today.
- Cross-cutting themes, the 2026-12-22 entry on a re-read being a fresh mount: no longer true; what runs once per arrival runs once, and a new cause of a re-read adds nothing to carry.
Leave the rest of the file and its "Last updated" line alone. Commit as docs(261223-mow): the inventory says the recipe page reads again in place.

Write the SUMMARY with these sections besides the template's own:
- Before and after: the red and green counts, the probe's last line for each engine on both builds, the scroll figures (500 to 0 before), the 8u6 probe and the two walk modes.
- The design as built, in ten lines, and the lines added and removed under app/src.
- The five choices of this plan, for Mark, in plain words, and the accepted edges.
- For the next quick task: how an opening that waits must report itself (the context's paragraph).
- Tests rewritten, inverted or deleted, by name.
- Deferred Human Verification, for the orchestrator to file after the next deploy; walked in Playwright WebKit and Chrome, not on a device. Set-up: the same recipe version open on the iPad and on the Mac, both bars reading Up to date. 1. On the iPad, close the Version fold and scroll halfway down the page. 2. On the Mac, press Rename, change the name and press Save. 3. On the iPad, go to the Home Screen and open Sprinkles again. Expect: "Updated from another device.", the page at the same place, the Version fold still closed. 4. Scroll up. Expect: the new name.
Say that nothing is device-verified. Close no Mark's List row; the orchestrator does.
  </action>
  <verify>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/mow; npm --prefix app test > "$S/suite-after.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$S/suite-after.txt"; ! grep -Eq '^ *(Test Files|Tests) .*failed' "$S/suite-after.txt" && grep -Eq '^ *Test Files +216 passed' "$S/suite-after.txt" && n=$(grep -E '^ *Tests ' "$S/suite-after.txt" | grep -Eo '[0-9]+ passed' | grep -Eo '[0-9]+') && test "$n" -ge 7354 # the value is the passed test count [HEAD=7345 EXPECT>=7354 @65f8e55d]</automated>
    <fails_when>a failed file or test in the summary lines, another number of files than 216, or fewer than 7354 passed</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/mow; rm -rf "$S/dist-after"; SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-after" --emptyOutDir > "$S/build-after.txt" 2>&1 && test -s "$S/dist-after/sw.js"</automated>
    <fails_when>non-zero exit; S/build-after.txt holds the build's error</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/mow; for e in webkit chrome; do TMPDIR="$S/tmp" WRANGLER=app/node_modules/.bin/wrangler PROBE_DIST="$S/dist-after" node .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs --engine=$e > "$S/after-$e.txt" 2>&1; tail -n 1 "$S/after-$e.txt"; grep -q '^PROBE PASS 37 checks' "$S/after-$e.txt" || exit 1; done # about two minutes an engine</automated>
    <fails_when>non-zero exit: the last line of an engine's output is not "PROBE PASS 37 checks"</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/mow; for e in webkit chrome; do TMPDIR="$S/tmp" WRANGLER=app/node_modules/.bin/wrangler PROBE_DIST="$S/dist-after" node .planning/quick/261223-8u6-fix-bug-sync-pen-opens-by-itself-other-w/261223-8u6-probe.mjs --engine=$e > "$S/8u6-$e.txt" 2>&1; tail -n 1 "$S/8u6-$e.txt"; grep -q '^PROBE PASS 67 checks' "$S/8u6-$e.txt" || exit 1; done # about five minutes an engine</automated>
    <fails_when>non-zero exit: the last line of an engine's output is not "PROBE PASS 67 checks"</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/mow; for m in pens two-tabs; do TMPDIR="$S/tmp" WRANGLER=app/node_modules/.bin/wrangler PROBE_DIST="$S/dist-after" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --$m > "$S/walk-$m.txt" 2>&1; tail -n 1 "$S/walk-$m.txt"; grep -q '^WALK PASS' "$S/walk-$m.txt" && grep -q '^PASS webkit' "$S/walk-$m.txt" && grep -q '^PASS chrome' "$S/walk-$m.txt" || exit 1; done # each mode runs WebKit, then Chrome</automated>
    <fails_when>non-zero exit: a mode does not end "WALK PASS", or an engine has no PASS line</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/mow; stat -f '%m %N' app/dist app/dist/index.html app/dist/sw.js > "$S/dist-mtime-after.txt" && diff "$S/dist-mtime-after.txt" "$S/dist-mtime.txt" && git diff --quiet 65f8e55d -- .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs .planning/quick/261223-8u6-fix-bug-sync-pen-opens-by-itself-other-w # app/dist, the walk and the 8u6 probe are as they were</automated>
    <fails_when>diff prints a line (app/dist was written), or the walk or the 8u6 folder differs from 65f8e55d</fails_when>
    <automated>test "$(grep -c 'quick 261223-mow' .planning/state-machines/INVENTORY.md)" -ge 5 # A11, A12, part B, J6 and the theme [HEAD=0 EXPECT>=5 @65f8e55d]</automated>
    <fails_when>non-zero exit: fewer than five passages carry the tag</fails_when>
  </verify>
  <done>The suite passes with no failed file, the build passes, this task's probe passes 37 checks and the 8u6 probe 67 in WebKit and in Chrome, and both walk modes pass in both engines. app/dist is untouched. The inventory's five passages are right again. The SUMMARY holds the before and after readings, the choices, the accepted edges, the note for the next task and the deferred check, marked not device-verified.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| central store or another window -> this page | a change arrives and the page takes new records without the maker's act |
| window -> the device's one drafts store | two windows of one device read and write the same draft key |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261223-mow-01 | Tampering | new records drawn under an open pen, so Save over writes old figures over another device's change | high | mitigate | A landing is refused while anything is open (openRef, written with the opening call) and drawn in its own task (flushSync), so no pen can hold one version while the page holds another. The rule 1 page tests, M2 to M8 and the probe's slow read cover it (Tasks 1 and 2). |
| T-261223-mow-02 | Denial of service | typed words lost to the load-error line, or a page that never reads again | high | mitigate | A failed read is refused under a pen and cleared when one opens; the close reads again; a later good read clears the failure. Four page tests, M5, M8, M10 and the probe's failed read. |
| T-261223-mow-03 | Tampering | another window's kept draft opened, written over or deleted by this page | high | mitigate | The restore runs once per arrival and a re-read touches no draft; draftStoredRef stays unset. The 8u6 page tests and probe stay and pass, M17 and M18 fail them. |
| T-261223-mow-04 | Tampering | a window's own draft judged against old records and deleted as a misfit | medium | mitigate | The fit check reads the page's newest records when the draft's read resolves; one guard and M12. |
| T-261223-mow-05 | Tampering | a pen opened by hand over another window's kept draft (bug-pen-opened-over-kept-draft-loses-words) | medium | accept | Not made better or worse here; it is the next quick task. |
| T-261223-mow-06 | Information disclosure | the probe's servers and browsers | low | mitigate | Only the walk's local dev entry on free 127.0.0.1 ports with a local D1 and every CLOUDFLARE_ variable removed; seeded recipes and made-up words. |
| T-261223-mow-SC | Tampering | npm/pip/cargo installs | low | accept | This plan installs no package; react-dom is already a dependency. |
</threat_model>

<verification>
- Red before the change: 27 tests in five files, no guard among them; 15 PLACE lines in each engine.
- Green after: the full suite, the build, this probe (37 checks an engine), the 8u6 probe (67 an engine), the two walk modes, eighteen mutations RED.
- git diff 65f8e55d -- app names nine sources and eight tests, with fewer source lines than before. app/dist's times are unmoved and nothing touched port 4173.
- Three commits (test, fix, docs), each with the two attribution lines; no push.
</verification>

<success_criteria>
- A change that lands on an open recipe page moves neither the page, its folds nor the focus, in WebKit and in Chrome, at 1366 and at 393.
- Nothing lands under an open pen or Rename, and what waited shows when it closes.
- Below 724 the page's knowledge of a kept plan follows each re-read; no draft is opened, said, moved to or deleted by one.
- The remount's compensating code, its tests and its comments are gone.
- Nothing is device-verified, and the SUMMARY says so.
</success_criteria>

<output>
Create `.planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-SUMMARY.md` when done, with the sections named in Task 3.
</output>
