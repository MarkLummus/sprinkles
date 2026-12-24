---
phase: quick-261223-rsk
plan: 01
quick_id: 261223-rsk
subsystem: sync
tags: [kept-draft, web-locks, two-windows, recipe-page, edit-route, rename]
status: complete
requirements-completed: [bug-pen-opened-over-kept-draft-loses-words, bug-pen-opens-on-old-figures-while-rename-open]
key-files:
  created:
    - app/src/ui/draftNotice.js
    - app/src/ui/draftNotice.test.js
    - app/src/ui/RecipePage.oneDraft.test.jsx
    - .planning/quick/261223-rsk-one-draft-per-version-an-opener-brings-k/261223-rsk-probe.mjs
  modified:
    - app/src/router.jsx
    - app/src/ui/openPens.js
    - app/src/ui/useKeptDraft.js
    - app/src/ui/useRecipeData.js
    - app/src/ui/RecipePage.jsx
    - app/src/ui/RecipeBand.jsx
    - app/src/ui/useRouteIntents.js
    - app/src/ui/useBatchRecording.js
    - app/src/ui/useVersionPen.js
    - app/src/ui/useRecordDraft.js
    - app/src/ui/EditRoute.jsx
    - app/src/ui/CreationPage.jsx
    - app/src/ui/RecipePage.edit.test.jsx
    - app/src/ui/openPens.test.js
    - app/src/ui/useKeptDraft.test.jsx
    - app/src/ui/useRecordDraft.test.jsx
    - app/src/ui/RecipePage.drafts.test.jsx
    - app/src/ui/RecipePage.otherTab.test.jsx
    - app/src/ui/RecipePage.staleBatchPen.test.jsx
    - app/src/ui/RecipePage.strictMode.test.jsx
    - app/src/ui/RecipePage.shell.test.js
    - .planning/quick/261223-8u6-fix-bug-sync-pen-opens-by-itself-other-w/261223-8u6-probe.mjs
    - .planning/state-machines/INVENTORY.md
key-decisions:
  - "A version's one pen is claimed with an exclusive Web Lock, sprinkles-draft:<versionId>, before its kept draft is read; the Edit page claims it too."
  - "openDraft is the only way a pen opens: kept words first, the pressed pen only when nothing is kept."
  - "A kept draft is judged, and a pen opened, only on records read from the store under the claim (readNow), never on the page's."
  - "Edit refused with no edit kept says \"... before opening Edit.\" (Mark, 2026-12-23, decide-words-edit-open-in-another-tab); over a kept edit the board's sentence stays."
commits: 13
plan_head_before: 102214e49b7de16f9a2d912544e81dc6335a9cfa
plan_head_after: ee9ae7d14ce12ca419d020e13acc38dbe4daa5e1
actuals:
  tokens: 69000
  tasks: 4
  commits: 13
duration: about 1 h 45 min, and the fix round about 1 h
completed: 2026-12-24
---

# Quick 261223-rsk: One draft per version, in one window

Pressing Next version, Record batch, Record another, Correct or Record tasting on a version with kept words now opens those words. Only one window at a time has a version's pen or its Edit page; the other is told so in the page's notice.

**The first build of this task could delete a kept draft without a word.** Bishop found it in verification, and the fix round below closes it. That build was never pushed (by the local `origin/main`) and this task did not deploy it.

Tested with Vitest, Playwright WebKit and the installed Google Chrome on the Mac. **Nothing here is device-verified.** Not pushed and not deployed.

## Task Commits

| Task | Commit | What |
|------|--------|------|
| 1. Failing tests and the probe | `333b1da5` | RecipePage.oneDraft.test.jsx, RecipePage.edit.test.jsx, the probe |
| 2. The change | `a6f71df8` | ten source files, eight test files |
| 2, Mark's words: failing tests and probe lines | `5ba4bf3e` | draftNotice.test.js, RecipePage.oneDraft.test.jsx, the probe |
| 2, one case of those tests corrected | `5c579e0f` | RecipePage.oneDraft.test.jsx |
| 2, Mark's words: the change | `7fab2fb4` | draftNotice.js, EditRoute.jsx, useKeptDraft.js |
| 2, one probe line relabelled | `a904b036` | the probe |
| 2, one test tightened | `3823bcef` | RecipePage.oneDraft.test.jsx |
| 3. The 8u6 probe's two steps | `85d6843d` | 261223-8u6-probe.mjs |
| 3. The inventory | `40ca770e` | INVENTORY.md |
| Fix round A. Failing tests and probe steps | `aebb4dcb` | RecipePage.oneDraft.test.jsx, RecipePage.otherTab.test.jsx, the probe |
| Fix round B. The change | `8bafe6fd` | eight source files, two test files |
| Fix round D. The inventory | `ee9ae7d1` | INVENTORY.md |

`git rev-list --count` from plan_head_before reads 13: the twelve above and `4caa4067`, another session's commit to .planning/config.json, made while this task ran and left as it was.

## Before and after

"Before" is a build or tree of 102214e4. "After" is the fix round's end, `ee9ae7d1`, unless a row says otherwise.

| Check | Before | After |
|-------|--------|-------|
| RecipePage.oneDraft and RecipePage.edit tests (the plan's red run) | 55 failed, 29 passed (84); no "guard:" among the failures | all pass |
| Full suite | 7389 passed (the mow SUMMARY's figure) | 218 files, 7526 tests passed, none failed |
| This probe, WebKit, last line | first build's lines: PROBE FAIL 135 lines, 113 passed | PROBE PASS 317 checks |
| This probe, Chrome, last line | first build's lines: PROBE FAIL 135 lines, 113 passed | PROBE PASS 317 checks |
| 30 rounds pressed in both windows at one moment, each engine | both windows opened a pen, 30 of 30 | one pen each round, and the other window gave the notice |
| Press to focus in the pen, 12 presses, median (longest), WebKit | 19.0 ms (29.0) | 18.0 ms (26.0) |
| The same, Chrome | 9.1 ms (13.1) | 11.9 ms (17.7) |
| Mow probe, each engine | | PROBE PASS 38 checks |
| 8u6 probe, each engine | | PROBE PASS 67 checks |
| 17-sync-walk.mjs --pens | | WALK PASS 58 checks (29 WebKit, 29 Chrome) |
| 17-sync-walk.mjs --two-tabs | | WALK PASS 40 checks (20 and 20) |

Press to focus was measured in both rounds. In the first, 102214e4 read 19.0 ms in WebKit and 9.1 in Chrome against the first build's 11.0 and 9.3. In the fix round, the first build (`40ca770e`) and the fix were measured back to back: 12.0 ms (20.0) then 18.0 ms (26.0) in WebKit, and 8.8 ms (15.3) then 11.9 ms (17.7) in Chrome. So the fix costs about 6 ms in WebKit and 3 ms in Chrome: an opening now reads all the page's records and draws them.

The first round's before-runs. The first, with the planner's probe as it stood, read in each engine: PROBE FAIL 130 lines, 111 passed (112 LOSS and HOLD lines failing, 108 KEEP lines passing, none the wrong way round). The second: 116 LOSS and HOLD lines failed, 18 BOARD lines failed, 3 passed, and 110 KEEP lines passed. One line it labelled KEEP also failed; it is a HOLD line (the second pen rewrites the stored row) and was relabelled in `a904b036` after that run, so read it as 117 LOSS and HOLD failing. That run was not repeated for the label.

Mark's words, red before green:
- draftNotice and oneDraft tests against `a6f71df8`: 11 failed, 92 passed (103).
- The probe's Edit step against a build of `a6f71df8`: 3 lines failed, 20 passed, in each engine. All three are the new sentence.

First round's mutations, made in a scratch copy: 48 (the plan's 42 and 6 for Mark's words). One run over all of them read 47 RED and 1 GREEN. M21 ("two presses make two openings") was GREEN: its named test could not see a second opening, which waits behind the first one's claim. The planner's own full run had read the same line GREEN and had not run it again. The test now counts the draft reads (`3823bcef`), and M21 run alone is RED. S/mutations-final.txt holds the merged 48 lines, and S/mutations-run.log the run as it was. Two of the planner's entries needed their text corrected for the moved code. The fix round's mutations are below.

## Fix round

### What was wrong

1. **A press could delete kept words without a word.** A press read the kept draft and judged it against the records the page was showing. A page that had not read another window's save (because Rename was open, or on any page of the build with no central store, which is never told of one) found that a good draft did not fit, and deleted it as a misfit. Two examples: a kept Correct of a batch this page had not read, and a kept Next version of a version whose rows had changed. Bishop found this.
2. **With Rename open a pen opened on the page's old figures** (bug-pen-opens-on-old-figures-while-rename-open, Mark: Fix). The same cause, and closed here. It was listed as an accepted edge of the first build; that edge is gone.
3. A refused Edit went to the Edit page only to be sent back, which lost focus and scroll and left a history entry.
4. Older than this task: a page left while a slow Save was out let go of the claim, and the Save's late delete could remove a draft another window had since typed.

### What it does now

Under the claim, one opening reads the kept draft and the page's records from the store in the same moment, draws them, and lands the draft in the same task. So a draft is judged, and a pen opened, only on records at least as new as the claim, on every build. The scales and problems are the exception: they still come from the tab's own catalog (see Known gaps). Edit and Resume editing ask like every other button and are refused in place. The claim is let go only after a save that is out, and its draft's delete. No new words, control, stored shape or database version. 143 lines added and 119 removed in eight source files.

**A Rename form now stays open with its text across Save batch and Save as new version** (and a pen's other moves inside the recipe), where its text was lost before.

### Figures

| Check | Reading |
|-------|---------|
| Red, on 40ca770e: RecipePage.oneDraft and RecipePage.otherTab | 32 failed, 154 passed (186); no "guard:" among the failures |
| Red, on a build of 40ca770e: probe steps edit, underRead, staleHosted, hostedWalk, plainBuild, each engine | PROBE FAIL 18 lines, 40 passed: 17 STALE lines and the plain build's WALK |
| `src/ui` tests with the fix | 111 files, 3461 passed |
| Mutations, scratch copy, one run | 69 lines, 69 RED |
| Full suite | 218 files, 7526 passed |
| This probe, with the plain build too, each engine | PROBE PASS 317 checks |
| Mow probe, 8u6 probe, each engine | 38 and 67 checks passed. In Chrome each failed a set-up line once in Bishop's runs, then passed: window 1 looks before device B has sent |
| Walks `--pens` and `--two-tabs` | 58 and 40 checks passed |
| Two more random walks, seeds 4127 and 90813, each engine | PROBE PASS 14 checks each |
| app/dist times, port 4173 | unmoved; the same process is still listening |

All of these match the planner's figures. The press-to-focus times differ from its by about a millisecond.

### Tests changed, and why

- New in RecipePage.oneDraft.test.jsx: seven cases where window 2 has saved since window 1 read its page, each with Rename closed and open; a Rename form carried along by a pen's move; a page left during each of the four saves, with the delete slowed; Edit and Resume editing refused in place; a version that can no longer be edited (guard).
- New in RecipePage.otherTab.test.jsx: Next version and Correct with Rename open, after another window's save and after another device's change; a page's own older read that comes back after an opening's.
- otherTab, the slow reads of "a pen asked for while a read is out ..." and its neighbours use `holdAll` in place of `holdNext`: a press makes a read of its own now, so the whole store is slow. What they prove is the same, no pen on the old records.
- otherTab, inverted: "Rename opened meanwhile drops it ..." and "with Rename open over a read that was dropped, a press opens nothing ..." (the pen now opens on the store's records and the typed name stands); "the read fails: the pen opens with its words over the page as it was ..." (no pen opens on records nobody could read; the words stay stored and a press brings them back).
- otherTab, deleted: "after a read that failed, the read made at Cancel is waited for too". No pen can be open after a failed read.
- otherTab, "Rename opened meanwhile: the pen opens with its words, over the page as it was" is now beside the form, over the store's records.
- oneDraft, "the other tab lets go while the refused Edit page is looking ..." opens the address, since the button is refused in place.
- RecipePage.shell.test.js: two source-text pins (`getDraft(versionId)` twice, `readNow()` twice in place of `afterRead(`).
- RecipePage.staleBatchPen.test.jsx: three waits for a pen that no longer opens in the same turn.

## For Mark

**The open choice is answered.** Edit refused because the version is open in another tab, with no edit draft kept, says "This version is open in another tab. Save or cancel it there before opening Edit." With an edit kept (Resume editing, Go to draft, a link, a reload) it says "... before opening the draft here." A failed look at the draft counts as no edit kept.

Edit and Resume editing are now refused on the version's page, with focus left on the button. Only a direct address of the Edit page still goes to the version's page to be told. If the other tab lets go in the moment before that page can say so, nothing opens by itself and nothing is said; press Edit again. Kept words of a pen open there with "Draft kept. Cancel discards it."

**Edit pressed while a pen's draft is kept and no tab has it open** (an old page that still draws Edit): the version's page opens the kept words and says "Draft kept. Cancel discards it." Below 724 a kept Next version is not opened and nothing is said. No sentence of the form "... draft kept. Save or cancel it before opening Edit." was added.

Decided in the plan, built as written:
1. A tab still running the build from before this deploy is not asked about. Until it is updated or closed it behaves as before.
2. A press whose draft or records cannot be read opens nothing and says "Couldn’t open your recipes. Try reloading."
3. A press never opens a pen on records nobody could read: if the read fails, the kept words stay shut and stored, and the next press brings them back. With Rename open, the press now opens the pen beside the form.
4. On the press for a kept Edit below 724, the Edit address shows its own line, "Edit kept. Finish it in a wider window." (not walked at that width).
5. The buttons no longer ask the page's own list of drafts, which may be old. They ask the store, once they hold the version.

Accepted edges:
- A press takes a little longer to reach focus in the pen than in the first build (figures above).
- A change pulled from another device in the few milliseconds between an opening's read and the pen's registration leaves the pen on the records before it, as at any pen's opening before.
- Edit pressed with Rename open still leaves the page and the typed name, as before; so does a press that meets a kept Edit.
- A Rename form now stays open across Save batch and Save as new version.
- A page left during a Save that never ends keeps the claim for as long as its tab lives.
- A press that meets a kept Edit while Rename is open: typed Rename words are kept only within the recipe page.
- A second button pressed in the few milliseconds in which a refused Edit looks at the draft gets no answer of its own: the notice names Edit. Read in the code, not walked.
- A press in the few milliseconds in which another tab is opening, reloading or closing gets the notice; press again.
- A window closed within 250 ms of its last key may not have written it, as before.
- A draft read or write that never ends keeps the claim, and that tab's next press waits without a word.
- An error line can stand for a few milliseconds before a kept draft opens over a page whose re-read has just failed.
- In Safari, leaving the site with a pen open and coming back with Back is not checked.
- At 393, a kept new batch brought back by the band's Record tasting: Cancel returns focus to the log's opener, not the band's button (read in the code, not walked).
- Two tabs on /notebook/new still share one create draft.

## Known gaps, found in the last check and not fixed

One fix round was planned, so these are reported, not built.

1. **MEDIUM, words can still be lost: a kept new batch that uses a scale or problem this tab does not know.** The catalog is read at boot and reloaded only by an Import in the same tab. Window 2 imports a file with a new problem word, records another batch with that word and leaves; window 1 presses Next version: an empty pen, no notice, the draft deleted. The press route is new in this task; the same deletion when a page is reached by a link is older (102214e4). A reload of window 1 first avoids it. Walked with a problem word in both engines; a new scale takes the same path by the code. Correct and Next version drafts do not read the catalog.
2. **LOW, new: an old Rename form can reopen by itself.** `carried` stays in the page's state after the form has closed. After a carried form is saved or cancelled, a page read that fails and then one that works bring it back with the old text, and Save there writes the old name over a newer one. Seen with a forced failed read, both engines.
3. **LOW, new: with Rename open, a change that lands during an opening's read is missed.** The window is as long as the read (a few milliseconds; 3 s when slowed).
4. **LOW, new: the hold on the recipe drops for 8 to 11 ms while a Rename form is carried.** Nothing was lost.

## The design as built

1. `claimDraft(versionId)` (openPens.js): an exclusive Web Lock, `sprinkles-draft:<versionId>`, asked with ifAvailable. A tab waits for its own last claim. No Web Locks means granted.
2. `openDraft(ask)` (useKeptDraft.js) is the only way a pen opens: the page's arrival, the four buttons, Edit and Resume editing, and the route intents. One opening at a time; the last press wins.
3. The order: claim; read the kept draft and the page's records from the store (`readNow`); draw them (`land`, one flushSync); in the same task open the kept draft, or the pressed pen when none is kept. A version or recipe gone from the store opens and deletes nothing.
4. A page that only arrives reads first and claims only if there is a pen's draft to open or delete, so it refuses nobody.
5. Refused: the page's notice and nothing else. No address, state or store change. A refused Edit looks at the draft to pick its sentence.
6. The claim is let go when no pen opened, when the pen has closed and with the page, after a save that is out, the last write and the delete.
7. A kept correction or tasting of another batch, and a kept Edit, are opened by their own page. `asked: { act, batchId }` travels in route state and is used once. An open Rename form goes along on a pen's move inside the recipe.
8. With Rename open an opening draws everything but the recipe, and the page reads once more when the form closes.
9. The Edit page claims before it reads and holds while mounted. Refused at a direct address, it replaces itself with the version's page, asking `draft` or `edit`.
10. `edit` with no button (back from the Edit page) opens kept pen words and nothing else. The Edit button goes on to the Edit page with a kept Edit, or with nothing kept while the version can still be edited.
11. Below 724 a kept Next version stays shut: the held line, no notice, the button goes and the version heading takes focus.
12. The words are in draftNotice.js. A restored pen starts from the same reset as a new one; after a press a kept tasting goes to the Tasted date.

Lines under app/src against 102214e4, tests left out: **517 added, 313 removed**, in thirteen files (474 and 270 ignoring whitespace). No new control, stored shape or database version. The only new words beyond the approved boards are "opening Edit", from Mark's answer.

## The boards side by side

The BOARD lines read the notice off the built page on a coarse-pointer device and pass in both engines for ob1, ob4, ob6, oa2, ob2, oc2, on1 and on2: the words, the element, the size, the line count, the distance from the foot (at 393 from the tab row), centring, and the buttons under it. They passed again in the fix round's full runs. The pictures below were opened in the first round only.

| Frame | Words | Size, WebKit / Chrome | Lines | From the foot |
|-------|-------|-----------------------|-------|---------------|
| ob1, ob2, ob4, ob6 | the refusals | 634.8 / 578.2 by 74 | 2 | 20 px |
| oa2, on2 | "Draft kept. Cancel discards it." | 256.5 / 254.2 by 50 | 1 | 20 px; on2 20 px above the tab row |
| oc2 | "Batch draft kept. ..." | 499.1 / 496 by 50 | 1 | 20 px |
| on1 | refusal at 393 | 353 by 74 | 2 | 20 px above the tab row |

Pictures opened and compared: all eight pairs in WebKit, and ob1 and on2 in Chrome. Words, line break, border, ground and what stands under the notice agree. Differences seen:
- The boards' 1366 frames are shorter than the window, so the notice stands higher on the board's page; its distance from the frame's foot is the same.
- ob4 and ob6 are drawn as the notice alone, so only the notice was compared there.
- The built pictures show the focus ring (Version name, Churned, Tasted); the static boards do not.
- The History draft node read "24 Dec" in the built oa2 and "23 Dec" on the board. The picture was taken at 23:09 local on the 23rd; see "Found beside the change".

The sentence "... before opening Edit." is on no board; no board was changed.

## Tests rewritten, inverted or deleted (first round)

The fix round's are listed in its own section.

Deleted: useKeptDraft.test.jsx, describe "a pen opened while the read is out owns the stored draft (bug-stale-draft-survives-pen-opened-during-read)", its two tests ("deletes the stored draft once when that pen is cleared back to clean", "writes that pen over the stored draft after the debounce while it stays dirty"). It pinned the loss itself. RecipePage.oneDraft.test.jsx, "pressed while the page's own draft read is still out: the kept words open, not a fresh pen", replaces it.

Inverted: RecipePage.edit.test.jsx, "opens no pen for a startNextVersion route intent" is now "a startNextVersion route intent goes to the edit page, with what was pressed, and opens no pen (OD_Other)".

Rewritten:
- useKeptDraft.test.jsx: the three tests of "restores once under React.StrictMode" (one read more, or the restore's second argument) and "flipping keepPlanShut to false restores the held record once with the notice, through the one read path" (one read more).
- RecipePage.strictMode.test.jsx: both tests of "a kept plan draft restores once" (one read more).
- RecipePage.drafts.test.jsx: "refuses every opener while the re-read is out, then opens the pen with the draft and its notice" (one read more).
- useRecordDraft.test.jsx: "restore() reopens ... and leaves the blocks" now says it clears them.
- RecipePage.otherTab.test.jsx: "Correct holds the words just saved ...", "with Rename open over a read that was dropped ..." and the helper `changeUnderPen` now wait for the pen. "... the error line is never drawn over the pen" is now "... the pen is shown, not the error line".
- RecipePage.shell.test.js: source-text pins.

New: draftNotice.test.js, a describe in openPens.test.js, RecipePage.oneDraft.test.jsx.

8u6 probe, two steps, because two pens on one version in two tabs can no longer happen:
- "KEEP widening that window opens the held plan": window 2 now goes away first and leaves its words kept.
- The reading R2 (no check): it now presses Next version and reads the notice and the store.

## Deviations from Plan

1. **[Addition from the coordinator, Mark's answer] "before opening Edit."** Built in its own test and fix commits because Task 2 was already committed. It moved the first round's counts from the plan's 7485 tests, 278 probe checks, 42 mutations and 434 and 266 source lines to 7497, 285, 48 and 447 and 267. The fix round's figures above replace them.
2. **[Rule 1] A test that did not test.** M21 was GREEN; see "Before and after".
3. **[Rule 1] A stale comment** in RecipePage.jsx still said `draftRestoreDone` gates the route intents. Corrected in `a6f71df8`.
4. **Attribution line.** The commits end with `Co-Authored-By: Claude Sonnet 5.6`, the model that made them, not the "Opus 5.6" line the plan names. The session line is as named.
5. The planner's tested forms, of both rounds, were applied after reading them against the design. Its probe readings and counts were not taken over: each was run again here.

## Not verified

- **First: the keyboard and the date picker after a press on an iPad or iPhone with no hardware keyboard.** The pen opens after the claim and the reads, outside the tap, so the maker may have to tap the field. Playwright cannot show this.
- Real Safari, the LAN preview, the hosted address.
- Back into a page left with a pen open.
- A screen reader.

## After the deploy

Press Update in, or close, every tab opened before it. Until then such a tab's pen is not seen by the others.

## Deferred Human Verification

For the orchestrator to file after the next deploy. Walked in Playwright WebKit and Chrome, not on a device.

(a) On the iPad with no keyboard attached:
1. Open a recipe version.
2. Tap Next version. Expect: the pen opens with the cursor in Version name; say whether the keyboard comes up by itself or only after a tap on the field.
3. Tap Cancel, then Record another. Expect: the form opens; say whether the date picker opens by itself.

(b) Two Safari windows on the Mac with the same version open:
1. In window 2 press Next version and type in Why.
2. In window 1 press Next version. Expect: nothing opens, and the notice says the version is open in another tab.
3. Close window 2.
4. In window 1 press Record another. Expect: the Next version form opens with the typed words, and the notice "Next version draft kept. Save or cancel it before recording a batch."

No Mark's List row was written or closed; the orchestrator does that.

Other checks: the production build passed. The modification times of app/dist, its index.html and its sw.js are as they were. Port 4173 was not touched. The walk file, the mow folder and the boards are unchanged.

## Found beside the change, not changed

The History draft node takes its date from the draft's `penOpenedAt`, a UTC timestamp: at 23:09 local on 23 December it read "24 Dec". Seen in one picture and not investigated further. For the orchestrator to file if wanted.

## Known Stubs

None.

## Self-Check: PASSED

The files named above exist, the twelve commits of this task are ancestors of HEAD, each ends with the two attribution lines and none deletes a file.
