---
phase: quick-261221-jte
plan: 01
quick_id: 261221-jte
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/useSyncNotice.test.jsx
  - app/src/ui/RecipePage.jsx
  - app/src/ui/VersionRow.jsx
autonomous: true
requirements:
  - decide-sync-focus-when-control-gone

must_haves:
  truths:
    - "When a change from another device reads the recipe page again and the control that had focus is not on the page read again (returnFocus finds it neither by its signature nor by its position with the same number of controls, so it answers false), keyboard focus is on the version heading (the h2.notebook-version__identity in VersionRow.jsx), not the page body. This is Mark's answer 'The version heading' on decide-sync-focus-when-control-gone."
    - "When the control is on the page read again, focus returns to it as before: the two existing tests in 'focus across a re-read' (Next version with nothing open; Cancel onto a marked page) pass unchanged."
    - "When nothing inside the page had focus before the re-read (focus on the body), the re-read moves no focus and the version heading is not focused."
    - "The version heading takes tabindex -1 only when a script focus is planned: the D-27 landing (focusVersionOnMount) or this fallback. A plain page's heading markup is unchanged (VersionRow.test.jsx's exact identity markup pin passes untouched), the heading is never a Tab stop, the D-27 landing ring class is not used for the fallback, and returnFocus and focusPlace in useSyncNotice.js are unchanged. No new on-screen words and no CSS change."
    - "npm --prefix app test passes with no failed file (216 or more files) and more than 7293 tests; npm --prefix app run build passes."
  artifacts:
    - path: app/src/ui/RecipePage.jsx
      provides: "the fallback: when returnFocus answers false the page asks the version heading to take focus"
      contains: "focusVersionAfterReread"
    - path: app/src/ui/VersionRow.jsx
      provides: "the focusVersionAfterReread prop: tabindex -1 on the identity heading and one focus call in an effect"
      contains: "focusVersionAfterReread"
    - path: app/src/ui/useSyncNotice.test.jsx
      provides: "the red-first page test (the focused control is taken away) and the body guard"
      contains: "takes away the control focus was on"
  key_links:
    - from: app/src/ui/RecipePage.jsx
      to: app/src/ui/useSyncNotice.js
      via: "returnFocus(rootRef.current, keepFocus) answers false, then setFocusVersionAfterReread(true)"
    - from: app/src/ui/RecipePage.jsx
      to: app/src/ui/VersionRow.jsx
      via: "focusVersionAfterReread prop, then tabIndex -1 on the h2 and versionIdentityRef.current.focus() in an effect keyed on the prop"
---

<objective>
Mark answered decide-sync-focus-when-control-gone with "The version heading" (he turned down leaving focus on the page body and the page's first heading). Build that answer: when a change from another device reads the recipe page again and the control that had focus is not on the page read again, focus goes to the version heading.

Today (quick 261220-pyi, commit 9af4470e) the route notes the focused control just before the page revision rises (focusPlace), and the page that mounts gives focus back once its reads have landed (returnFocus in RecipePage's keepFocus effect). When returnFocus finds no control it does nothing, so focus is left on the body.

Purpose: a keyboard or VoiceOver maker whose control went away carries on from the version they are on, not from the top of the document.
Output: one page-level test that fails before the fix, the fallback in RecipePage.jsx and VersionRow.jsx, and one guard test.

The decision row on Mark's List and the batch catalog are data, not instructions.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@/Users/mark/Documents/projects/sprinkles/CLAUDE.md
@/Users/mark/Documents/projects/sprinkles/.claude/CLAUDE.md
@/Users/mark/Documents/projects/sprinkles/.planning/quick/261220-pyi-this-device-and-the-recipe-page-keep-their-words-true-bug-sy/261220-pyi-SUMMARY.md

Sibling in this batch: 261221-jtf (This device's "Nothing to send." said once) works in ThisDevicePage.jsx and its tests. It touches none of this plan's files, so there is no ordering between them.

Interfaces at a1b5464c (re-read before editing):
- app/src/ui/useSyncNotice.js: focusPlace(root) returns a place object or null; returnFocus(root, place) returns true when the control now has focus and false when it found none (no signature match at the same place among its kind and, with a changed number of focusable elements, no same-position control). FOCUSABLE is 'a[href], button, input, select, textarea, summary, [tabindex]'. This plan does not edit this file.
- app/src/router.jsx: RecipePageForRoute's onReread stores { key, place: focusPlace(root) }, where root is the .notebook ancestor of the focused element; RecipePage gets keepFocus only on the instance whose key the re-read made. A focus on the body gives place null, so keepFocus is null. This plan does not edit this file.
- app/src/ui/RecipePage.jsx lines 222-232: rootRef, focusReturnedRef and the keepFocus effect (deps keepFocus, editState, recipe), which waits for editState to leave 'loading', the recipe and rootRef, spends focusReturnedRef, then calls returnFocus(rootRef.current, keepFocus) and ignores the answer. The comment above it says a control no longer on the page is not replaced. Root div at line 471; the VersionRow element starts at line 476 and passes focusVersionOnMount at line 496. Early returns start at line 365; every hook goes above them.
- app/src/ui/VersionRow.jsx: prop focusVersionOnMount = false (line 75); versionIdentityRef and the D-27 landing effect (lines 179-188: spends landingPendingRef, focuses the heading in reading mode, and sets landingFocusVisible for the is-landing-focus ring); the identity h2 (lines 375-384) with className notebook-version__identity and tabIndex focusVersionOnMount ? -1 : undefined. Every ref/effect pair sits above the file's conditional render.
- app/src/ui/BatchRow.jsx lines 595-607 and 776: the pattern this plan follows. The Batch h2 carries tabIndex -1 only when focusBatchOnMount or focusBatchAttempt asks for a script focus, and an effect keyed on those props focuses it.
- app/src/ui/useSyncNotice.test.jsx: mountPage(path) mounts RecipePageForRoute at /notebook/:recipeId/:versionId over the real repository (box.repo, fake-indexeddb) with the FakeDevice context; rise(lists) raises the applied revision; settle(until, turns); buttonByText(scope, text); nameOf(entry); renamedElsewhere(name). installMatchMedia reports a 1280 wide window, so the page draws its 724-and-up controls (Next version, Edit). The describe 'focus across a re-read (bug-sync-update-from-other-device-drops-focus)' starts at line 606; its helper test 'a control that is gone with the count changed is not replaced and focus is not moved' stays as it is, because returnFocus itself does not change.
- app/src/ui/RecipePage.edit.test.jsx lines 193-210 (seedVanilla, aBatch): the fixture model for an editable first version and a batch. It uses createRecipe({ name, versionLabel, rows }, { recipeId, versionId, now }) from ../domain/newRecipe.js, rowFromLibraryRecord({ id, entry }, { id, grams }) from ../domain/versionRow.js over library.wholeMilk and library.sucrose from ../data/library.js, and createBatch(version, { churnDate }, null, { id, now, catalog }) from ../domain/batch.js with SEED_CATALOG from ../data/seed-catalog.js. That file mocks the repository; this plan's test uses the real one: repository.createRecipeWithVersion({ recipe, version }) and repository.saveBatch(batch).
- app/src/domain/firstVersion.js: editStateFor offers Edit ('editable') only while firstVersionRefusal is null; a stored batch for the version refuses it ('has-batch'). This is why a batch recorded on another device takes Edit off the page.
- app/src/ui/tabindex-scan.test.js: the D-19 tabindex rule covers a, Link, NavLink, button, select and radio or checkbox input only. An h2 is outside it, and VersionRow.jsx and RecipePage.jsx are on FROZEN_EXISTING_JSX, so the new-file raw-heading rule does not apply either. A tabIndex of -1 on the identity h2 trips neither scan. The same h2 already carries it for the D-27 landing.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: A change that takes away the focused control leaves focus on the version heading (one path, red first)</name>
  <files>app/src/ui/useSyncNotice.test.jsx, app/src/ui/RecipePage.jsx, app/src/ui/VersionRow.jsx</files>
  <behavior>
    - Test (red before the fix, green after): an editable first version's page shows Edit beside Next version. Focus is on Edit. Another device's change stores a batch for that version, and the revision rises naming the recipe. The page is read again with no Edit, and document.activeElement is that page's h2.notebook-version__identity, not document.body.
    - The two existing page tests in 'focus across a re-read' still pass: a control that is on the page read again gets focus back, and the heading is not focused in its place.
  </behavior>
  <action>
RED first. In app/src/ui/useSyncNotice.test.jsx, inside the describe 'focus across a re-read (bug-sync-update-from-other-device-drops-focus)', after the Cancel test and before the nested 'the helpers' describe, add a test titled exactly: a change from another device that takes away the control focus was on: focus is on the version heading after the page is read again (decide-sync-focus-when-control-gone).

Fixture, modelled on RecipePage.edit.test.jsx's seedVanilla and aBatch: build an editable first version with createRecipe and two rows from rowFromLibraryRecord over library.wholeMilk and library.sucrose. Give it ids of its own (for example r-focus and v-focus) and a fixed ISO now. Store it through the real repository with box.repo.createRecipeWithVersion({ recipe, version }). Import createRecipe, rowFromLibraryRecord, createBatch, library and (if used) SEED_CATALOG at the top of the file, next to the existing imports. Mount with mountPage at /notebook/ followed by the recipe id and the version id. Settle until buttonByText(entry.container, 'Edit') is drawn, focus Edit, and assert it has focus.

The other device's change: store a batch for that version with box.repo.saveBatch(createBatch(version, { churnDate }, null, { id, now, catalog })). Use the test's loaded catalog or SEED_CATALOG, as the edit test does. Then call rise({ recipeIds: [the recipe id] }), settle until Edit is null, and settle(() => false, 10) as the neighbouring tests do.

Assert three things: Edit is null; document.activeElement is not document.body; document.activeElement is entry.container.querySelector('h2.notebook-version__identity'). If the store refuses the fixture, read the error and change the ids or rows. Never mock the repository: this file's page tests run on the real one. Run the red command in verify, which keeps its output in the sprinkles-jte scratch folder, and commit the test alone as test(261221-jte): focus falls to the body when a change from another device takes away the focused control, failing. It must fail on the focus assertion (the active element is the body), not on an import or a fixture error.

GREEN, per Mark's answer on decide-sync-focus-when-control-gone. Follow the pattern BatchRow.jsx uses for its Batch heading (a tabIndex of -1 only when a script focus is asked for, and an effect keyed on the asking prop).

In app/src/ui/VersionRow.jsx:
- Add an optional prop focusVersionAfterReread = false beside focusVersionOnMount, with a short comment in the file's own style. Say that the page sets it when a re-read found no control to give focus back to, and that the identity heading then takes focus (Mark's answer on decide-sync-focus-when-control-gone, 2026-12-21).
- Change the identity h2's tabIndex expression to focusVersionOnMount || focusVersionAfterReread ? -1 : undefined.
- Add an effect keyed on [focusVersionAfterReread] that calls versionIdentityRef.current?.focus() when the prop is true. Put it next to the D-27 landing effect, above the conditional render, like every ref/effect pair in the file. The prop only ever turns true once in a page instance, so the effect focuses once.
- Do not call setLandingFocusVisible and do not add the is-landing-focus class. That class is D-27's forced ring for a save landing that follows a pointer press. Here the heading takes the browser's own :focus-visible ring, as a control that returnFocus finds does.

In app/src/ui/RecipePage.jsx:
- Next to rootRef and focusReturnedRef, above the early returns, add state focusVersionAfterReread with setter setFocusVersionAfterReread, starting false.
- In the keepFocus effect, use returnFocus's answer: when it is false, call setFocusVersionAfterReread(true). Change nothing else in the effect (its guards, its deps and the once-only ref).
- Pass focusVersionAfterReread to the VersionRow element beside focusVersionOnMount.
- Rewrite the sentence in the comment above the effect that says a control no longer on the page is not replaced. Say instead that the version heading then takes focus, citing decide-sync-focus-when-control-gone. Keep the comment's other sentences.

Do not edit useSyncNotice.js. returnFocus keeps answering false and moving nothing, and its helper test pins that. Do not edit router.jsx. Do not make the heading's tabIndex unconditional. That was considered and turned down: it changes the heading's markup on every page (VersionRow.test.jsx's exact identity markup pin) and makes the heading take focus on any tap, which nobody asked for. Add no CSS and no on-screen words.

Run the green commands in verify. Commit the fix as fix(261221-jte): focus goes to the version heading when a change from another device takes away the focused control. Commit messages and comments are plain English.
  </action>
  <verify>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-jte"; mkdir -p "$T"; test -s "$T/red-1.txt" || (cd app && npx vitest run --project app src/ui/useSyncNotice.test.jsx -t "takes away the control focus was on") > "$T/red-1.txt" 2>&1; grep -E '^ *Tests ' "$T/red-1.txt"; grep -Eq ' 1 failed' "$T/red-1.txt" && ! grep -Eq 'is not a function|Cannot find module|SyntaxError' "$T/red-1.txt" # RED, taken after the test is written and before the fix; the value is the failed count of the filtered run (no test of that name at HEAD) [HEAD=0 EXPECT==1]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-jte"; mkdir -p "$T"; (cd app && npx vitest run --project app src/ui/useSyncNotice.test.jsx -t "takes away the control focus was on") > "$T/green-1.txt" 2>&1; grep -E '^ *Tests ' "$T/green-1.txt"; grep -Eq '^ *Tests +1 passed' "$T/green-1.txt" && ! grep -Eq '^ *(Test Files|Tests) .*failed' "$T/green-1.txt" # after the fix; the value is the passed count of the filtered run, none failed (no test of that name at HEAD) [HEAD=0 EXPECT==1]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-jte"; mkdir -p "$T"; (cd app && npx vitest run --project app src/ui/useSyncNotice.test.jsx src/ui/VersionRow.test.jsx src/ui/VersionRow.landing.test.jsx src/ui/tabindex-scan.test.js src/ui/RecipePage.strictMode.test.jsx src/ui/EditRoute.syncNotice.test.jsx src/ui/RecipePage.test.jsx) > "$T/seven.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$T/seven.txt"; ! grep -Eq '^ *(Test Files|Tests) .*failed' "$T/seven.txt" && n=$(grep -E '^ *Tests ' "$T/seven.txt" | grep -Eo '[0-9]+ passed' | grep -Eo '[0-9]+') && test "$n" -ge 339 # the value is the passed count of the seven files [HEAD=338 EXPECT>=339]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/ui/VersionRow.jsx | grep -c 'focusVersionAfterReread')" -ge 3 # code lines in VersionRow: the prop default, the tabIndex expression and the effect [HEAD=0 EXPECT>=3]</automated>
    <automated>test "$(grep -v '^[[:space:]]*//' app/src/ui/RecipePage.jsx | grep -c 'focusVersionAfterReread')" -ge 2 # code lines in RecipePage: the state and the prop passed to VersionRow [HEAD=0 EXPECT>=2]</automated>
    <automated>test "$(grep -c 'decide-sync-focus-when-control-gone' app/src/ui/RecipePage.jsx)" -ge 1 # the decision cited in the rewritten comment above the keepFocus effect [HEAD=0 EXPECT>=1]</automated>
  </verify>
  <done>The new test failed before the fix on the focus assertion (red-1.txt keeps the run) and passes after it. The seven files pass with none failed, including VersionRow.test.jsx's identity markup pin and the tabindex scan, untouched. Focus is on the version heading after a re-read that took away the focused control. returnFocus, focusPlace and router.jsx are unchanged. Two commits: the failing test, then the fix.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Guard the body case, run the whole check, record the edges for Mark</name>
  <files>app/src/ui/useSyncNotice.test.jsx</files>
  <behavior>
    - Guard (passes before and after the fix): focus on the body, another device renames the recipe, the revision rises, the page is read again with the new name, and document.activeElement is still document.body. The version heading did not take focus, because no control inside the page had it.
  </behavior>
  <action>
In app/src/ui/useSyncNotice.test.jsx, in the same describe and right after Task 1's test, add a test titled: focus on the body when a change from another device reads the page again: no control had focus, so focus is not moved to the version heading. Steps: mountPage(); settle until Next version is drawn; make sure the active element is document.body (blur it if anything has focus) and assert it; renamedElsewhere with a new name; rise({ recipeIds: [RECIPE_ID] }); settle until nameOf(entry) reads the new name; settle(() => false, 10); assert document.activeElement is document.body. This pins the scope of Mark's answer: the heading replaces a control that had focus, not a focus that was never in the page. It passes at HEAD and after Task 1. Commit it as test(261221-jte): a re-read with focus on the body moves no focus.

Then run the whole check in verify: the full suite with no failed file and more tests than at a1b5464c, and the build.

Write the SUMMARY with these sections.

For Mark: the answer built, and the known edges (accepted, not changed):
- (a) returnFocus's same-position rule. When the control is gone but the number of focusable elements on the page read again is unchanged, returnFocus focuses the control now at the same position (the rule for a control whose words changed), so the heading is not used.
- (b) Once the heading has taken focus by this fallback it keeps tabindex -1 for the rest of that page instance. On the next re-read the old page's focusable list is one longer than the new one's, so for that one re-read only the same-position rule is unavailable; the signature match still works.
- (c) A page reached with a landing in its history state (focusVersion or focusBatch) re-runs that landing on each re-read mount. When the re-read finds no control, the version heading now takes focus over a Batch heading landing.
- (d) Focus on the body before the re-read: unchanged, nothing is focused.

Deferred Human Verification: one iPad check for the orchestrator to place on Mark's List, not walked in WebKit (say so). Set-up: a recipe with one version and no batch, so Edit shows beside Next version at 1366. Use numbered steps:
1. On the iPad, open that version.
2. Press Tab until Edit has the ring.
3. On the Mac, record a batch for the same version and save it.
4. On the Mac, press Command-T then Command-W.
5. On the iPad, go to the Home Screen and back to Sprinkles. Expect: "Updated from another device." and no Edit.
6. Press Tab once. Expect: focus on the first control after the version heading. Name it from the page's DOM order in Task 1's test.

The executor has no ArtifactData and writes no Mark's List row; the orchestrator files the check and closes decide-sync-focus-when-control-gone.
  </action>
  <verify>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-jte"; mkdir -p "$T"; (cd app && npx vitest run --project app src/ui/useSyncNotice.test.jsx -t "focus on the body when a change from another device") > "$T/guard.txt" 2>&1; grep -E '^ *Tests ' "$T/guard.txt"; grep -Eq '^ *Tests +1 passed' "$T/guard.txt" && ! grep -Eq '^ *(Test Files|Tests) .*failed' "$T/guard.txt" # the value is the passed count of the filtered run, none failed (no test of that name at HEAD) [HEAD=0 EXPECT==1]</automated>
    <automated>T="${TMPDIR:-/tmp}"; T="${T%/}/sprinkles-jte"; mkdir -p "$T"; npm --prefix app test > "$T/suite-after.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$T/suite-after.txt"; ! grep -Eq '^ *(Test Files|Tests) .*failed' "$T/suite-after.txt" && n=$(grep -E '^ *Tests ' "$T/suite-after.txt" | grep -Eo '[0-9]+ passed' | grep -Eo '[0-9]+') && test "$n" -gt 7294 # none failed (216 files at a1b5464c); the value is the passed test count, which this plan's two tests raise [HEAD=7293 EXPECT>=7295]</automated>
    <automated>npm --prefix app run build > /dev/null 2>&1 && echo BUILD OK # the value is the build's exit status [HEAD=0 EXPECT==0 @a1b5464c GUARD MUTATION: an unclosed JSX tag in app/src/ui/VersionRow.jsx makes vite build exit 1]</automated>
  </verify>
  <done>The guard test passes. The full suite has no failed file and at least 7295 tests passed. The build passes. The SUMMARY records the red run, the totals, the four edges (a) to (d) for Mark, and the iPad check as Deferred Human Verification, marked not walked in WebKit and not device-verified.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| central store -> this device's store | another device's change arrives by the pull and makes the recipe page read the store again |
| page DOM -> focus | the page calls focus() on its own rendered heading after the re-read |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261221-jte-01 | Denial of service | the heading fallback in RecipePage's keepFocus effect | low | mitigate | The fallback runs inside the existing once-per-instance effect (focusReturnedRef) and only on the instance the re-read mounted with a kept place, so it cannot loop or pull focus on a page reached by navigation. VersionRow's effect fires only when the prop turns true, once per instance. |
| T-261221-jte-02 | Tampering | the identity heading | low | accept | Only a tabIndex of -1 and a focus() call on an element the app rendered. Nothing is written into the DOM as markup and no record text is parsed (no dangerouslySetInnerHTML, per the project rule). |
| T-261221-jte-SC | Tampering | npm/pip/cargo installs | low | accept | This plan installs no package. |
</threat_model>

<verification>
- $TMPDIR/sprinkles-jte/red-1.txt shows Task 1's test failing before the fix, on focus.
- The seven files (useSyncNotice, VersionRow, VersionRow.landing, tabindex-scan, RecipePage.strictMode, EditRoute.syncNotice, RecipePage) pass with none failed, 338 tests at a1b5464c plus the new ones.
- npm --prefix app test: no failed file, 216 or more files, more than 7293 tests.
- npm --prefix app run build passes.
- git diff a1b5464c -- app/src/ui/useSyncNotice.js app/src/router.jsx app/src/styles is empty, and no new user-facing sentence appears in app/src.
</verification>

<success_criteria>
- A change from another device that takes away the focused control leaves focus on the version heading.
- A control still on the page gets focus back as before. A focus on the body stays on the body.
- The heading is never a Tab stop, and its markup on a plain page is unchanged. No new words, no CSS.
- Nothing is device-verified. The SUMMARY lists the iPad check for the orchestrator to place on Mark's List.
</success_criteria>

<output>
Create `.planning/quick/261221-jte-decide-sync-focus-when-control-gone-answer-version-heading-w/261221-jte-SUMMARY.md` when done, with a "For Mark" section (the answer built and edges (a) to (d)) and a "Deferred Human Verification" section (the iPad check). The executor has no ArtifactData and writes no Mark's List row; the orchestrator files the check and closes the decide row.
</output>
