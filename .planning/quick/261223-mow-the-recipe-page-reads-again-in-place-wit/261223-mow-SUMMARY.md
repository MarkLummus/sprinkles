---
phase: quick-261223-mow
plan: 01
quick_id: 261223-mow
subsystem: sync
tags: [re-read, recipe-page, scroll, focus, kept-draft, two-windows]
status: complete
requirements-completed: [bug-sync-arriving-change-scrolls-page-to-top, bug-sync-reread-takes-focus-from-bar]
key-files:
  created:
    - .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs
  modified:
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
    - .planning/state-machines/INVENTORY.md
key-decisions:
  - "The recipe page is keyed by recipe, version and batch only; the page revision is a prop, and the page reads everything again in one go, drawn in one update."
  - "A read that lands while a pen or Rename is open is not taken; the page reads once more when it closes."
  - "The page asks for the drafts only once its own delete of a draft is done, so a cancelled draft is not read back."
  - "No pen opens on records older than the revision the page was told of: a press, and the kept draft's restore, wait for the read that is out."
commits: 5
plan_head_before: 65f8e55dcb37a81d96d12fe141d2217caf9e273e
plan_head_after: 92cfab47d7df7e2fad80892b3d18114e37ebdf7f
actuals:
  tokens: 47000
  tasks: 3
  commits: 5
duration: about 30 min, and a fix round after review
completed: 2026-12-23
---

# Quick 261223-mow: The recipe page reads again in place

A change from another device, or a Save in another window, now lands on an open recipe page without rebuilding it. The page keeps its scroll place, its folds and the focused control, and draws the new values. A pen asked for while that read is still out waits for it and opens on the new values.

Tested with Vitest, Playwright WebKit and the installed Google Chrome on the Mac. **Nothing here is device-verified.** Not pushed and not deployed.

## Task Commits

| Task | Commit | Files |
|------|--------|-------|
| 1. Failing tests and the two-window probe | `c5ba90b8` | five test files, 261223-mow-probe.mjs |
| 2. The change | `178ac8d3` | nine source files, four test files |
| 3. The inventory's five passages | `f409e111` | .planning/state-machines/INVENTORY.md |
| Fix round: failing tests and the probe's FRESH line | `433c8b1b` | RecipePage.otherTab.test.jsx, 261223-mow-probe.mjs |
| Fix round: a press waits for the read | `92cfab47` | RecipePage.jsx, useRecipeData.js, useKeptDraft.js, tests, probe, INVENTORY.md |

## Before and after

The first change, against 65f8e55d:

| Check | Unchanged code | Changed code (final) |
|-------|----------------|----------------------|
| The five test files of Task 1 | 31 failed, 320 passed (351), no "guard:" among the failures | all pass |
| This probe, WebKit and Chrome, last line | PROBE FAIL 15 lines, 21 passed | PROBE PASS 38 checks |
| PLACE lines, each engine | 15 of 15 reached fail | 17 of 17 pass |
| KEEP lines, each engine | 20 of 20 pass | 20 of 20 pass |
| Scroll after a change, 1366, each engine (five readings) | 500 to 0 | kept, within 2 px |
| Scroll after a change, 393, each engine | 400 to 0 | kept, within 2 px |

The unchanged build reaches two PLACE lines fewer: the two inside the slow-read case are walked only when the page stands while the read is out.

The fix round, against f409e111:

| Check | f409e111 | Final |
|-------|----------|-------|
| RecipePage.otherTab.test.jsx at the test commit `433c8b1b` | 22 failed, 58 passed (80) | |
| The same file with the tests added beside the fix | 32 failed, 55 passed (87) | all pass (88; the 88th is a guard) |
| The FRESH line, device B saves sucrose 91 under a slow read, WebKit and Chrome | fails, the pen shows 70 | passes, 91 |
| This probe, last line, each engine | PROBE FAIL 1 lines, 37 passed | PROBE PASS 38 checks |

Other checks on the final code:
- Full suite: 216 files passed, 7389 tests passed, none failed (7345 at 65f8e55d). The run before it had one file fail: the `beforeAll` of tests/first-copy-start.test.js timed out at 180 s (8 skipped). Alone it then passed 8 tests in 4 s, and the next full run was clean. The two headless Chrome processes that hung run left behind were stopped. The `window is not defined` report the planner saw did not show.
- Production build into the scratch folder: passed.
- 261223-8u6 probe: PROBE PASS 67 checks in WebKit and in Chrome. No line of it asserted the old mechanism.
- 17-sync-walk.mjs `--pens`: WALK PASS 58 checks (29 WebKit, 29 Chrome). `--two-tabs`: WALK PASS 40 checks (20 and 20).
- Mutations M1 to M34, made in a scratch copy: all 34 RED, each with a failure in its named test. 31 came from one run over all of them; M4, M6 and M27 were green there and were run again after their tests were added or named.
- The modification times of app/dist, its index.html and its sw.js are as they were. Port 4173 was not touched. The walk file and the 8u6 folder are unchanged.

## The design as built

1. RecipePage is keyed by recipe, version and batch. The page revision is a prop, `revision`.
2. `readRecords` reads the version, its batches, the drafts, all versions and all batches together, then the recipe. The cited batch and the parent come out of those lists.
3. One effect reads at mount and at each rise of the revision. While a pen or Rename is open it reads nothing; a newer revision or an opening pen drops the read that is out.
4. A read that lands is refused if something is open at that moment (`openRef`), and otherwise drawn in one `flushSync`.
5. The drafts are asked for only once the page's own write or delete of a draft is done (`draftsSettled`).
6. When the control that had focus has gone, the version heading takes focus, with `preventScroll`.
7. Below 724, each read sets the held plan to what is stored now (`holdStoredPlan`).
8. The kept-draft restore runs once per arrival and judges a draft against the records on the page when its wait ends (line 12).
9. The arrival's landing focus is not given again after the error line or a version that was gone.
10. The focus note, the settled flag and the two focus helpers are deleted.
11. While a read is out, a press on a pen's opener waits (`pressAfterRead`), one at most and the last one. It runs in the task that draws the read, through that render's openers; a batch is looked up again by its id. A failed read, a pen or Rename opening, or leaving the page drops it.
12. The kept draft's restore waits the same way (`restoreAfterRead`) and goes before the press. A failed read or a Rename runs it over the records the page has.

Lines under app/src against 65f8e55d, tests left out: **372 added, 502 removed**, in nine files (275 and 405 ignoring whitespace; the restore's body moved two columns into a function of its own).

No new on-screen words, no new control, no stored-shape or DB version change.

## For Mark: the choices

1. When the control you were on disappears, the version heading takes focus and the page does not move. A keyboard user sees the focus only at the next Tab.
2. As first written, this choice hid something. It said a pen opened within a few milliseconds of a change would show the change at its close, with no sentence. It left out that such a pen was filled from the old figures and could save them over the new ones: a Sucrose of 91 saved on another device went back to 70 in a new version, and Correct wrote over words another window had just saved, with no copy kept. That is fixed: a press now waits until the page has read the change, a few milliseconds as a rule, and the pen opens on the new figures. Nothing is shown while it waits. If the read fails, the press is lost and the load-error line shows.
3. A recipe page is now drawn once all of it has been read, where before the version showed first and the rest filled in.
4. If reading again fails while nothing is open, the page shows the load-error line, as before.
5. A "Record tasting" link from Home is used up when you arrive, even if the batch is already tasted or gone. Before, a later change could open that pen unasked.
6. If you press Rename while the page is still reading a change, and then press a pen's button with the Rename form still open, nothing happens. Close the form and press again. No words say why.
7. If a kept draft of yours is about to open and you press a pen's button in the same moment, your kept words open and the press is dropped. One order is the exception, forced in a test only: if the whole re-read lands before the page's first draft read ends, the pressed pen opens fresh, and typing in it writes over the kept draft. The next quick task (one draft per version) reads the draft on the press.

## Accepted edges

- After an amend's Save or a Go to batch on this page, a failed re-read followed by a good one puts focus on the Batch heading (INVENTORY, part B).
- Below 724, a plan another window keeps in the milliseconds between the first restore's own read and its end is held only from the next re-read.
- **Review finding 2, low:** a draft read or write that never ends holds the page, a waiting press and the kept draft's restore. No browser showed it by itself. With a forced hang of the drafts list on a first load, both browsers show a blank page where 65f8e55d drew the page.
- **Review finding 3, low, now fixed:** the restore's delete of a draft that no longer fits could leave Edit away. Bishop forced two orders on the final code and Edit came back in each; f409e111 failed one of them and 65f8e55d the other.
- **Low, not reachable today:** the restore deletes a kept draft as a misfit when its version is missing from the read it waited for. Nothing in the app removes a single version. It matters if deleting a version is ever built.
- A kept Correct draft restored over newer records saves its own values over parts another window changed since it was typed, as every fresh load of the page already does. On f409e111, when the draft was read before the change, the save was merged part by part instead.
- A pen that opens after a wait takes focus outside the tap that asked for it. On the iPad and iPhone that may not raise the keyboard or the date picker. Not checked on a device.

## For the next quick task (one draft per version)

A pen may only be opened through RecipePage's openers (which go through `pressAfterRead`) or through the restore (`restoreAfterRead`). An opening that has a wait of its own must end in one of them, so that it cannot open on records older than the page was told of. Let it set the mode through `setMode`, or a state written the same way, ref and state in one call: a landing refused by the ref alone, with no drawn `held` after it, is not read again until the next rise.

## Deviations from Plan

**1. [Addition from the orchestrator's review, then Rule 1] Cancel over a change that waited under the pen.**
- **Added:** six tests in RecipePage.otherTab.test.jsx, three for each trigger, in Task 1.
- **The page's own order:** the delete is asked before React redraws, so the store answers in that order by itself. Those two tests are "guard:" tests and pass before and after.
- **The forced order** (delete held back until the read had asked for the drafts): four tests failed on the unchanged code and, run against the planner's change alone, failed there too (4 failed, 755 passed of 759). Edit stayed away, and below 724 the cancelled plan read as held.
- **Fix:** `readRecords` waits for `draftWriter.inflightRef.current` before `listDrafts` (four lines of code in useRecipeData.js and RecipePage.jsx). Mutation M19 removes the wait and is RED.
- The bad order was not seen to happen without holding the delete, so this is a guard on an order nothing in the store's contract promises.
- **Commits:** `c5ba90b8` (tests), `178ac8d3` (fix).

**The counts this moves, against the plan's verify commands:**

| Figure | Plan | Now |
|--------|------|-----|
| Red run | 27 failed, 318 passed (345) | 31 failed, 320 passed (351) |
| Full suite | at least 7354 | 7360 |
| Mutations RED | 18 | 19 |
| Source lines | 186 added, 395 removed | 190 added, 395 removed |

The figures above are of the first change; the fix round moves them again (suite 7389, mutations 34, source 372 added and 502 removed).

To write the tests, the two `change` functions of TRIGGERS took a recipe id (default coconut, as before), and the new tests make their own first version with no batch, since no seeded version can be edited.

Everything else in the first change is the planner's tested form, applied as it stood.

**2. [Review finding 1, Rule 1] A pen asked for while a re-read was out opened on the old records.** New in this change: at 65f8e55d the page was blank in that moment. Found by Bishop.
- **Fix:** design lines 11 and 12 above.
- **Differs from the request:** a press with the Rename form open over a read that was dropped opens nothing (choice 6), where the request's rule alone ("runs at once when no read is out") would have opened it on the old records. The restore runs before the waiting press (choice 7).
- The probe's slow-read case opened Next version over the old page. It now opens the Rename form there, the one thing that can still be open over a read.
- **Commits:** `433c8b1b` (tests), `92cfab47` (fix).

## Tests rewritten, inverted or deleted

Rewritten or inverted:
- RecipePage.otherTab.test.jsx: "a save of another recipe leaves tab 2's page as it is" (counts reads); "two re-reads, the second before the first has read the version: the page keeps standing, shows the second, and opens no pen"; "a page still reading its own kept draft when a change lands shows the change, and opens the draft once it is read" (was a guard); "a page reached from another version and still reading its own kept draft opens it once it is read, after a change has landed" (was a guard). RouteProbe draws one button standing in for the bar.
- useSyncNotice.test.jsx: "with nothing open, focus on Next version stays on Next version ..." and "the page lands on the new version with "Version saved." ..." (the same node now). Titles that said "re-mount" now say "re-read".
- RecipePage.test.jsx: "keys RecipePage on recipeId, versionId and batchId ..." (the revision is a prop).
- RecipePage.drafts.test.jsx: "opens the tasting pen from a startTasting intent ... (review item 8, moved by 261223-mow)".
- RecipePage.shell.test.js: the source-text pins of useRecipeData, useKeptDraft, useRouteIntents and the hook order.

Corrected in the fix round, because they had a pen open at once over the records from before the change:
- "a pen opened while the read is out: the read lands, and the pen and its words stand on the page they were opened on" and its "fails" twin: now "a pen asked for while the read is out is not opened on the page as it was: the read lands" and "... fails".
- "a pen opened and saved while the read is out: the read is dropped, and the page shows what was saved": removed, since no pen can be opened while a read is out.
- "the page's own draft and the read arrive in one moment, the draft first ...": the pen now opens over the page the read brought, in both orders.

Deleted:
- useSyncNotice.test.jsx, describe "the helpers" (4 tests of `focusPlace` and `returnFocus`).
- useKeptDraft.test.jsx, describe "keepDraftShut and draftSettled (bug-sync-pen-opens-by-itself-other-window)" (12 tests).
- `batchesLoaded` removed from the harnesses of useKeptDraft.test.jsx, useKeptDraft.flush.test.jsx and Shell.update.test.jsx.

## Deferred Human Verification

For the orchestrator to file after the next deploy. Walked in Playwright WebKit and Chrome, not on a device.

Set-up: the same recipe version open on the iPad and on the Mac, both bars reading Up to date.

1. On the iPad, close the Version fold and scroll halfway down the page.
2. On the Mac, press Rename, change the name and press Save.
3. On the iPad, go to the Home Screen and open Sprinkles again. Expect: "Updated from another device.", the page at the same place, the Version fold still closed.
4. Scroll up. Expect: the new name.

No Mark's List row was written or closed; the orchestrator does that.

## Not checked

- Nothing on an iPad or iPhone, and nothing with hardware Tab, touch or print.
- The LAN preview and the hosted address.
- Review finding 3 was forced in unit tests only.

## Found beside the change, not changed

**With Rename open, a pen still opens on old figures** (same at 65f8e55d; Bishop, both engines). Window 1 opens Rename, window 2 saves over the version, window 1 presses Next version with the form still open: the pen shows the old figure and Save as new version stores it. It lasts as long as the form is open. For the orchestrator to file.

## Known Stubs

None.

## Self-Check: PASSED

The files named above exist, the five commits are ancestors of HEAD, `git rev-list --count` from plan_head_before reads 5, and each commit ends with the two attribution lines.
