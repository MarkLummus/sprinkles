---
phase: quick-261226-tis
plan: 01
quick_id: 261226-tis
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/ThisDevicePage.jsx
  - app/src/ui/ThisDevicePage.test.jsx
  - app/src/store/repository.js
  - app/src/store/repository.test.js
  - app/src/domain/syncState.js
  - app/src/domain/syncState.test.js
  - app/src/ui/library/EntryRow.css
  - .planning/quick/261225-041-import-only-adds-what-is-missing-and-thi/261225-041-probe.mjs
  - app/scripts/release-checks.mjs
  - .planning/state-machines/INVENTORY.md
autonomous: true
requirements: [bug-sync-cleared-row-drops-focus, bug-sync-set-aside-version-has-no-name, bug-long-word-widens-this-device-phone]
estimate:
  tokens: 45000
  raw_tokens: 45000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "A To look at row that leaves while one of its controls has focus, cleared in another window or taken by a sync, hands focus to the next row, else the previous row, else the State block's Lead."
    - "A row that leaves while focus is anywhere else, or nowhere, moves no focus. This holds for the drafts and Not shown yet too."
    - "A late edit of a version that is not on this device is named by its recipe and label, read from the kept copy. A version with neither a recipe nor a label here is named This version."
    - "A word too long for its row breaks inside the row, and no page with the row gets wider for it. Ordinary names keep their lines and sizes."
  artifacts:
    - path: app/src/ui/ThisDevicePage.jsx
      provides: "one focus rule over the three lists"
      contains: "look:"
    - path: app/src/store/repository.js
      provides: "a kept copy's facts from its own body when its record is not here"
      contains: "setAsideFacts"
    - path: app/src/ui/library/EntryRow.css
      provides: "the breaking rule for the row's text"
      contains: "overflow-wrap: anywhere"
  key_links:
    - from: app/src/store/repository.js
      to: app/src/domain/syncState.js
      via: "lookAtEntries gives entryWords the recipe name and label, which recordName puts in the row's first line"
    - from: app/src/ui/ThisDevicePage.jsx
      to: app/src/ui/library/EntryRow.jsx
      via: "the row that holds the focus is found by the li EntryRow draws"
---

<objective>
Three faults in the rows of This device: focus dropped, a row with no name, a long word that widens the page.

Purpose: the three rows named in `requirements`, all answered Fix by Mark.
Output: one focus rule in place of two, one line in the store, one word, one CSS rule, their tests, three browser checks per engine.

**Risk: moderate.** Focus with two windows needs a browser. Nothing here writes, sends or deletes: `lookAtEntries` only reads, and `clear` is not changed.
</objective>

<context>
@CLAUDE.md
@app/src/ui/ThisDevicePage.jsx
@app/src/domain/syncState.js
@app/src/ui/library/EntryRow.css

**What was found**
- *Focus.* The drafts and Not shown yet share a rule (`rowLinksRef`, `focusedRowRef`, `rowKeys`). To look at has only what its own Clear does. 17.1-RESULTS.md: still there, 8 of 8.
- *The shared rule has a fault of its own.* It remembers the last row link that took focus and never forgets it. Tried in WebKit and Chrome on 0a2dce5d: focus a draft's link, click an empty part of the page (focus is now on nothing), end the draft: focus jumps to the section's heading. Reused as it is, To look at would steal focus in the same way.
- *Name.* The row's cause is right about the effect, but the place is `lookAtEntries` in the store: a kept copy is named by `entryFacts`, from the records on this device. The copy's own body holds the version's label and its recipe's id. `setAsideFacts` already reads exactly that from a body.
- *Long word.* As the row says. `.sc-entry` is `1fr auto`, so the text column is never narrower than its longest word.

**Decided here**
- **Where the focus was is read during the render**, from `document.activeElement`, before React removes the row. That replaces the `focusin` listener and ends the fault above for all three lists.
- **Focus goes to the next row**, as that row's own Clear does and as the bug row expects, not to the Lead as under Not shown yet. The drafts and Not shown yet keep their targets.
- **`clear` keeps its own focus step** (`nextFocusRef`): a press by touch may leave no focus on the button.
- **The maker's other window.** The rule moves focus only inside its own page, and only when that page's focus was on the row that left. It never brings a window forward.
- **Neither recipe nor label: "This version"**, the words the same row's sentence already uses in that case (bug-sync-late-edit-line-says-null).
- **`overflow-wrap: anywhere` on the row's text, not on the row**, so the links keep their size. The same declaration is in StateBlock.css.
- **The kept copy is read only when its record is not here.** A version on this device keeps its number and stored label.

**Tried** on a copy of 0a2dce5d, removed since. Diff of ThisDevicePage.jsx and EntryRow.css, without comments or tests: `/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tis/trial.diff`. It may be used after the red run; this plan is complete without it.
- ThisDevicePage and library tests: 541 passed. Two throwaway tests for a row cleared elsewhere passed; the one that needs focus to move failed on the old page.
- WebKit and Chrome: a draft row that left with focus on it gave its heading the focus; after a click on an empty part, and with focus on the title, nothing moved.
- The box of every row, line, link and button on `/components` (16 rows) and on This device (2 drafts with ordinary names), at 393, 1024 and 1366, was the same before and after, in both engines. A 126-letter word went from 537 px of sideways scroll to 0 at 393, and from 30 to 0 at 1024. At 1366 it ran out of its row before, and stays in it now.
- `EntryRow` has two callers only: This device and `/components`. `/components` scrolls 349 px sideways at 393 with or without the change; that is not this fault.

**Out of scope:** a recipe whose own name cannot be read (its row is still empty; no Mark's List row); the page's title; the words of any sentence; `/components` at 393.

**Environment.** Commit by explicit path. Other planners' files may be in the tree; leave them. No push, no deploy, no full release check, nothing on Mark's List. Scratch builds go to `/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tis/`, never `app/dist`. Commit messages are plain English and end with the Co-Authored-By line of the model that makes them and `Claude-Session: https://claude.ai/code/session_01VWwTRNByUfz49SgwBPmRQQ`.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: A To look at row that leaves passes its focus on</name>
  <files>app/src/ui/ThisDevicePage.jsx, app/src/ui/ThisDevicePage.test.jsx</files>
  <read_first>
    app/src/ui/ThisDevicePage.jsx, lines 132 to 187, 259 to 320 and 440 to 480;
    app/src/ui/ThisDevicePage.test.jsx, lines 650 to 875 (makeEntries, deviceWithEntries, linkOf, clearOf), 1313 to 1326 and 1587 to 1626
  </read_first>
  <behavior>
    In "To look at on This device", with `deviceWithEntries`. "Cleared elsewhere" is `box.repo.clearEntry(entry)` inside `act`, with an entry from `box.repo.lookAtEntries()`, then waiting for the row count.
    - Three rows, focus on the middle row's Clear, that row cleared elsewhere: focus on the link of the row that was third.
    - Focus on the last row's link, cleared elsewhere: focus on the previous row's link.
    - The only row left, cleared elsewhere with focus on it: focus on the State block's Lead.
    - Next row a set-aside record (no link): focus on its Clear.
    - Focus on the first row, another row cleared elsewhere: focus does not move.
    - Focus on the page title, a row cleared elsewhere: focus stays on the title.
    In "Drafts in this browser":
    - Focus on a draft's link, then `blur()` it so `document.activeElement` is the body, then the draft deleted: focus stays on the body. This one fails today.
    And the same `blur()` case for a To look at row (a guard: it passes already).
    The existing tests of Clear, of the drafts, of Not shown yet and of "beside another window" stay as they are and pass.
  </behavior>
  <action>
    Write the tests first, run the file, see the new cases that need a change fail, and commit as `test(261226-tis-01)`.

    In ThisDevicePage.jsx:
    1. One store of refs. Drop `rowFocusRef`. Each To look at row registers its first control through `rememberLink` under `look:` plus `rowId(entry)`: the link, or Clear where there is no link, as now. The effect that serves a Clear reads the same key from `rowLinksRef`.
    2. `rowKeys` also takes the To look at rows, only while `syncShown`, between the drafts' keys and the held ones.
    3. Drop the effect with the `focusin` listener. In the render, after `rowKeys`, set `focusedRowRef.current` to the key whose row holds `document.activeElement`, else null. A row is the registered control's closest `li`, so a row's second control counts as the row; the Import button of "Before importing" stands in no `li`, so there it is the control itself.
    4. In the effect on `rowKeys`, keep the keys of the run before in a ref, and update it on every run, before any return. When the key that left is a `look:` key, the target is the nearest `look:` key after it in the old order that is still shown, else the nearest before it, else the Lead, else the title. The other two kinds keep their targets. The guard that leaves a live focus alone stays.

    Rewrite the comments the change makes untrue: the one above `rowLinksRef`, the one above the effect (why the focus is read in the render: a removed element fires no blur in every engine, and a remembered row outlives a click elsewhere), and the sentence of the file's head about To look at. Keep them short. Do not touch `clear`, `press` or `loadEntries`. Commit as `fix(261226-tis-01)`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/ThisDevicePage.test.jsx</automated>
  </verify>
  <done>Closes bug-sync-cleared-row-drops-focus in the unit tests; Task 3 proves it in two real windows. The red run is quoted in the SUMMARY; `rowFocusRef` and `focusin` are gone from the page; the file's tests pass.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Every version has a name, and a long word breaks</name>
  <files>app/src/store/repository.js, app/src/store/repository.test.js, app/src/domain/syncState.js, app/src/domain/syncState.test.js, app/src/ui/library/EntryRow.css, app/src/ui/ThisDevicePage.test.jsx</files>
  <read_first>
    app/src/store/repository.js, `entryFacts` and `setAsideFacts` (about 436 to 475) and `lookAtEntries` (about 1609 to 1664);
    app/src/store/repository.test.js, lines 1100 to 1188;
    app/src/domain/syncState.test.js, lines 460 to 510
  </read_first>
  <behavior>
    repository.test.js, "To look at, Clear and an import..." (`keptItem` sends the body '{}', so give these cases their own body):
    - A kept late-child row for a version not on the device, its body holding the id, Coconut's recipeId and the label 'less sugar': recipeName is Coconut's name, versionLabel 'less sugar', ordinal null, and `entryWords` of the entry gives the name "Coconut, less sugar" (use the seeded recipe's name).
    - The same with a recipeId this device does not hold: recipeName null, the label kept.
    - A kept late row whose version is on the device but whose body has another label: the stored label and the number, as today.
    - The existing case with the body '{}' (K13, C38) still gives nulls.
    syncState.test.js:
    - The case at line 505: with no recipe name, a label of null or '' gives `what` "This version" in place of null. The recipe alone, and the label alone, stay as they are.
    ThisDevicePage.test.jsx, "the library rules this page needs":
    - EntryRow.css has a rule for the row's text, outside any media query, whose only declaration is `overflow-wrap: anywhere`.
  </behavior>
  <action>
    Tests first, red, commit as `test(261226-tis-02)`.

    In `lookAtEntries`, a kept row whose record is on this device (its table's map has the id) takes `entryFacts` as now; any other takes `setAsideFacts` with the kept row's `body`. A kept batch or recipe gains the same way. The page draws no link either way, because the record is not here. `setAsideFacts` does not change; its comment now says it serves any record that is not on this device, read from the body kept of it. Correct the comment of `lookAtEntries` on `route` and on the names.

    In `recordName`, a version with neither name nor label answers 'This version'. Say so in the comment above it. Nothing else in syncState.js changes. The sentence of a late edit now also names the version by its label ("Edit arrived late. less sugar has a next version, ..."); that is the approved rule (K13).

    In EntryRow.css add one rule for the direct `div` of `.sc-entry`, with `overflow-wrap: anywhere` and a one-line comment: the links keep their size, only the words break. No change to the grid, the columns or Body.css.

    Commit as `fix(261226-tis-02)`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/store/repository.test.js src/domain/syncState.test.js src/ui/draftNotice.test.js src/ui/ThisDevicePage.test.jsx src/ui/library src/ui/ComponentsPage.test.jsx</automated>
  </verify>
  <done>Closes bug-sync-set-aside-version-has-no-name by the store and words tests, which need no browser; bug-long-word-widens-this-device-phone by Task 3's check. The red run is quoted in the SUMMARY.</done>
</task>

<task type="auto">
  <name>Task 3: Browser checks, records, full suite</name>
  <files>.planning/quick/261225-041-import-only-adds-what-is-missing-and-thi/261225-041-probe.mjs, app/scripts/release-checks.mjs, .planning/state-machines/INVENTORY.md</files>
  <read_first>
    The probe's helpers (lines 55 to 125), `phoneScene` and `heldScene`;
    `.planning/phases/17.1-one-editing-window-per-browser/17.1-probe.mjs`, scene `reads`, lines 1044 to 1071: how a set-aside note is put in the store
  </read_first>
  <action>
    Extend the 261225-041 probe, which already has This device at 393 and two windows of one joined device. Mark the additions 261226-tis. No existing line changes.

    1. End of `phoneScene`, one check per engine. Give the Olive Oil recipe a name that is one unbroken word of 120 letters or more (its tasting row has a link at every width). At 393, 1024 and 1366 wide, load This device: no sideways scroll, and in every row the right edge of both lines of text is inside the row. One LOSS line over the three widths, with the widths and numbers as what was seen.
    2. End of `heldScene`, two checks per engine. Put two set-aside notes in `syncNotes` with the probe's own `db` helper, in the shape 17.1's scene uses, with two names and `createdAt` a second apart. Load This device in both windows (`b.page` and `second`) and wait for both rows in each. In window 1 focus the first row's Clear; in window 2 press Clear on the same row. LOSS: window 1 has one row left, was not loaded again, and its focus is on that row's Clear. Then the same with the last row. LOSS: window 1's focus is on the State block's heading.

    In release-checks.mjs the 261225-041 entry goes from 106 to 112 checks. If another quick task has moved that number first, add 6 to what is there.

    In INVENTORY.md, the entry "This device page", append one dated note, "(updated 2026-12-26, quick 261226-tis)": the one focus rule covers To look at too, under `look:` keys; the row with the focus is read from the document during each render, not kept from focusin; a To look at row that leaves hands its focus to the next row, the previous, then the Lead. It ends the "representable but not meant" of 2026-12-22 about a row taken away by another window. If the working tree's INVENTORY.md has edits that are not yours, add your note and commit only your own hunk.

    Build both scratch builds, run the probe once on the committed code and save its output to `/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tis/probe.log`, then the full suite. Run nothing else from the release list. Commit as `test(261226-tis-03)`.
  </action>
  <verify>
    <automated>T=/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tis; SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir $T/central --emptyOutDir && npm --prefix app run build -- --outDir $T/plain --emptyOutDir</automated>
    <automated>T=/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tis; PROBE_DIST=$T/central PROBE_PLAIN=$T/plain WRANGLER=app/node_modules/.bin/wrangler node .planning/quick/261225-041-import-only-adds-what-is-missing-and-thi/261225-041-probe.mjs > $T/probe.log 2>&1; grep -x "PROBE PASS 112 checks" $T/probe.log</automated>
    <automated>npm --prefix app test</automated>
  </verify>
  <done>The probe ends "PROBE PASS 112 checks" over WebKit and Chrome (run it in the background; allow a few minutes), the full suite passes, and both builds end without an error. The board checks in the same probe pass, so the rows of ordinary names kept their size.</done>
</task>

</tasks>

<threat_model>
ASVS level 1; blocks on high.

## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| store to device | a kept copy's body comes from the central store and may be malformed |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-tis-01 | Tampering | lookAtEntries, repository.js | low | mitigate | `setAsideFacts` takes strings only and a body that is not an object reads as empty, so a malformed copy still lists. The name is drawn as text, as today |
| T-tis-02 | Denial of service | the focus rule, ThisDevicePage.jsx | medium | mitigate | Focus moves only when the page's own focus was on the row that left; a live focus anywhere else is left alone. Tests: title, another row, and nothing focused |
</threat_model>

<verification>
- Each task's targeted run, then Task 3's builds, probe and full suite.
- `git diff 0a2dce5d -- app/src/ui/library/EntryRow.jsx app/src/ui/library/Body.css` is empty.
</verification>

<success_criteria>
The three rows' steps give what each expects, and no row with an ordinary name changes its size.
</success_criteria>

**For Mark:** the name of a version whose recipe is not on the device and that has no label. Recommended and built: "This version". It is rare and has not been seen in use.

<output>
Create `.planning/quick/261226-tis-this-device-rows-keep-focus-name-and-wid/261226-tis-SUMMARY.md` when done. Say in it that nothing here is device-verified, and name the three rows with the check that closes each.
</output>
