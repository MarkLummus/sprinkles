---
phase: quick-261226-tit
plan: 01
quick_id: 261226-tit
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/useBelowDesktop.js
  - app/src/ui/useFold.reset.test.jsx
  - app/src/ui/RecipePage.folds.test.jsx
  - app/src/ui/BatchRow.jsx
  - app/src/ui/VersionRow.jsx
  - app/src/ui/DerivedAdvisories.jsx
  - app/src/ui/RecipePage.jsx
  - app/src/ui/useKeptDraft.js
  - app/src/ui/KeptDraft.jsx
  - app/src/ui/draftNotice.js
  - app/src/ui/draftNotice.test.js
  - app/src/ui/RecipePage.misfit.test.jsx
  - app/src/ui/RecipePage.place.test.jsx
  - app/scripts/release-checks.mjs
  - .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs
  - .planning/quick/261224-gjd-a-kept-draft-is-never-deleted-by-the-app/261224-gjd-probe.mjs
  - .planning/state-machines/INVENTORY.md
autonomous: true
requirements: [bug-ipad-version-reopens-after-home-screen, bug-kept-draft-block-swaps-unsaid]
estimate:
  tokens: 60000
  raw_tokens: 60000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "A section the maker opened or closed on the recipe page stays as he left it while the page stands: over a turn of the iPad, a change read in place, and a form opened and cancelled. One he never touched follows the width."
    - "When another draft takes the place of the one in the kept-draft block, the block and its hidden status say 'A different draft is shown now.' for as long as that block stands."
    - "The first Discard after a swap deletes nothing and says 'This is a different draft. Read it, then press Discard again.' The next press discards. Focus stays on Discard. (Except a press that itself finds a draft of another batch: it moves the page, the next press tells, the third discards.)"
    - "On a build where the page hears of the swap only through the press, that press is the first one, with the same exception."
    - "When the draft in the block fits again while another window has the editing place, the block goes. The first time this page is read again with the place free, the draft opens here with 'Draft kept. Cancel discards it.', as it does today."
  artifacts:
    - path: app/src/ui/useBelowDesktop.js
      provides: "useFold: the maker's own choice, or the width's default while there is none"
    - path: app/src/ui/useKeptDraft.js
      provides: "the swapped state, and a Discard that tells before it deletes"
      contains: "DRAFT_SWAPPED_STATUS"
    - path: app/src/ui/draftNotice.js
      provides: "the two sentences"
      contains: "A different draft is shown now."
  key_links:
    - from: app/src/ui/useKeptDraft.js
      to: app/src/ui/RecipePage.jsx
      via: "`swapped` beside `misfit`, and onBlockGone, which moves focus to the version's heading"
    - from: app/src/ui/RecipePage.jsx
      to: app/src/ui/KeptDraft.jsx
      via: "the `swapped` prop, and the hidden status's words"
---

<objective>
Two separate faults on the recipe page. A section the maker closed stays closed (task 1, routine). A kept draft that replaced the one being read says so, and is not deleted by the press meant for the first (task 2, high risk: Discard deletes a draft). Task 3 is the browser proof of both.

Rows: task 1 answers `bug-ipad-version-reopens-after-home-screen` (see "What task 1 does not end"); task 2 closes `bug-kept-draft-block-swaps-unsaid`, with 261224-ov8 finding 2, 261224-gjd finding 2, and the lost focus of 261224-ov8 finding 1.
</objective>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@app/src/ui/useBelowDesktop.js
@app/src/ui/useKeptDraft.js
@app/src/ui/KeptDraft.jsx
@app/src/ui/draftNotice.js
@.planning/phases/17.1-one-editing-window-per-browser/17.1-RESULTS.md

Another quick (261226-tio, Rename) changes RecipePage.jsx too. The two are built one at a time; find code by its name, not by a line number. Nothing here touches Rename.

**Tried, 2026-12-26, on a copy of 0a2dce5d.** Playwright WebKit and Chrome, two devices on the central build:
- A change from another device (a new name, a changed batch) that arrives while the page is hidden and is read in place leaves every closed section closed. No remount, no key, no changed prop: **not** a second cause.
- Turning (1366 to 1024 wide and back) opens closed sections again. That is `useFold`'s effect, and the change below ends it.
- A page loaded again by the browser opens with every section at its default, **and also says "Updated from another device."** once the change lands.
- Tasting closed, Correct, Cancel: Tasting is open again, because `TastingReading`, which holds that fold, is unmounted while a form is open.
- Task 2's source as described below: the swap on the plain build (both engines) and the central one (WebKit), at 1366 and 393, said its words, deleted nothing on the first press and discarded on the second; probes 261224-gjd (58) and 261224-r76 (54) still pass. That was before the independent review.
- After the review, in Vitest only: its three findings were reproduced on that source (tests R1, R2, R3 fail there) and pass with the corrections below; of the RecipePage, useKeptDraft, CreationPage and EditFlow tests only the four changed by design fail. The browser scenes and probes were not run again.
- The corrected source is `/private/tmp/claude-501/s/472054619142/scratchpad/step6/261226-tit/trial.diff` (no Tasting change, few comments); rough tests are in `trial-tests.diff` beside it. Use them after the red run if they are there; this plan is complete without them.

**What task 1 does not end.** The message Mark saw does not prove that Safari had kept the page: a page loaded again shows it too, with every section open. A page loaded again still starts at its defaults, since nothing is stored (T-03.5-37). Say this in the SUMMARY; do not claim that the Home Screen trip is fixed.

**Decided here**
- *The rule holds for every `useFold` caller:* Version, History, Balance, Watch for, Tasting, the batch list, Batch. No reason against it was found. A choice made at one width also holds at the other.
- *Another version, another batch or another recipe is a new page* (RecipePage is keyed by them), so its sections start at the width's default. That stays.
- *A different draft is any record that is not equal, leaf by leaf, to the one the block last showed* (`sameRecord`, the comparison `deleteDraft` itself makes). More words typed in another window on the same draft count too: they are words he has not read. Only a Next version carries `penOpenedAt`, so no field tells "the same draft, longer" for every kind, and one would change what is stored. The cost is one press.
- *The block going in between does not hide a swap.* On the hosted build the page may hear the delete first (no block) and the new draft after. The page remembers the record it last showed until the maker's own Discard ends it, he is told it is gone, or a kept draft opens here.
- *A swap that moves the page* to its batch's address (a kept Correct in place of a Next version) carries `swapped: true` in route state, as `quiet` does. So does a move while the sentence stands: a swapped Correct whose batch comes back. The page at the new address has to tell again, also when he was told at the old one: one press more, and never one fewer. The entry's state loses `swapped` as soon as it is read, or a reload or Back would say it again of the same draft.
- *A Discard waiting behind the "used in another window" notice or for the claim while the draft is swapped* counts as the first press: it says the sentence.
- *Two quick presses are two presses.* The words say "press Discard again", so nothing measures time.
- *261224-gjd finding 2:* when an opening is refused and the stored draft fits, the block goes. "Can't be opened any more" is untrue by then, and its words are old. The refusal says only that some form is open in another window, perhaps on another recipe, so the page remembers that it took such a block away and tries the opening again at each re-read, as it does today while the block stands. This turns round the assertion "the block stands" in two tests.
- *A press that finds a draft of another batch* moves the page and gives no foot message, with the focus on the page body. Left so: rare, one press too many, and nothing is deleted unread.
- *Focus:* a block that goes by itself while it has the focus gives it to the version's heading, without scrolling, from one place.

**For Mark**
1. The extra Discard press after a swap. Recommended, and planned.
2. Should a closed section also stay closed when Safari has loaded the page again? That needs the choice stored in the tab. Recommended: not now. Build this, look again on the iPad after the deploy, and ask only if Version still opens by itself.

**Environment.** Commit by explicit path. No push, no deploy, no full release check. Scratch builds go under your own scratch folder, never `app/dist`; below it is `$SCRATCH`, an absolute path. Commit messages are plain English and end with the Co-Authored-By line of the model that makes them and the session line you were given.
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: A section stays as the maker left it (routine)</name>
  <files>app/src/ui/useBelowDesktop.js, app/src/ui/useFold.reset.test.jsx, app/src/ui/RecipePage.folds.test.jsx, app/src/ui/BatchRow.jsx, app/src/ui/VersionRow.jsx, app/src/ui/DerivedAdvisories.jsx, app/src/ui/RecipePage.jsx</files>
  <behavior>
    useFold.reset.test.jsx (the file keeps its name; other files' comments cite it). Rewrite its header and its one test to the new rule:
    - Untouched: open follows the default at every change, both ways.
    - Closed at an open default, then the default goes false and true again: closed throughout.
    - Opened at a closed default, then true and false again: open throughout.
    - A second press puts it back the other way.
    - The real BatchRow (props as BatchRow.signed.test.jsx mounts it; any seed batch with a tasting, and its version): press the row that controls `fold-tasting`, render again with `mode="recording"` and `openPen="amend"` and a draft, then as reading again: still closed.

    RecipePage.folds.test.jsx: its header ("Each fold returns to its own width's default when the window crosses its own cut") and F5's title ("while the others reset") say the old rule; correct both. Its assertions hold. Add one case: Version closed at 1366, then 1024 and 1366 again: still closed.
  </behavior>
  <action>
    Write the tests, see the closed, opened and Tasting cases fail, commit as `test(261226-tit-01)`.

    In `useFold`, hold the maker's own choice, null until his first press; the section is open by that choice, or by `openByDefault` while there is none; `toggle` turns round what is shown now. The effect goes. The signature and the returned pair stay.

    In BatchRow.jsx move the Tasting fold's `useFold(foldsOpen)` from `TastingReading` up to `BatchRow`, beside the batch list's, and hand `TastingReading` `open` and `onToggle` in place of `foldsOpen`. Name it so that it can't be taken for the draft's `tastingOpen`.

    Comments that tell the old rule, each corrected in as few words as it takes: above `useFold`; VersionRow's `foldsOpen` prop; BatchRow at the Tasting fold, at its `foldsOpen` prop and at the batch list if it says so; the header of DerivedAdvisories; RecipePage above `belowDesktop` and above `batchOpen` ("Each fold returns to its own width's default on every visit or crossing"). Leave the dated planning documents alone. Commit as `fix(261226-tit-01)`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/useFold.reset.test.jsx src/ui/useBelowDesktop.test.js src/ui/BatchRow src/ui/VersionRow.test.jsx src/ui/RecipeHistory.test.jsx src/ui/DerivedAdvisories.test.jsx src/ui/RecipePage</automated>
  </verify>
  <done>The red run is quoted in the SUMMARY; all pass; no comment under app/src says that a crossing resets a section; nothing is stored.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: A swapped draft says so, and the first Discard only tells (high risk)</name>
  <files>app/src/ui/draftNotice.js, app/src/ui/draftNotice.test.js, app/src/ui/KeptDraft.jsx, app/src/ui/useKeptDraft.js, app/src/ui/RecipePage.jsx, app/src/ui/RecipePage.misfit.test.jsx, app/src/ui/RecipePage.place.test.jsx</files>
  <read_first>
    useKeptDraft.js: `setMisfit`, `holdPlace`, the refused claim in `findDraft`, `landDraft`, `holdStored`, `discardMisfit`;
    RecipePage.jsx: the focus effect on `[version]`, the `useKeptDraft` call, `handleDiscard`, the hidden status above the block;
    RecipePage.misfit.test.jsx: `misfitIn1`, `keptRecord`, `gateNextClaim` and the block "what clears the block, and Discard"
  </read_first>
  <behavior>
    draftNotice.test.js pins both sentences word for word.

    RecipePage.misfit.test.jsx. "Told" is `win.tell()`; without it the page is as on the plain build.
    - Replaced, told: the block's detail begins with the sentence and then reads as before; the hidden status holds the lead and the sentence; no foot message yet. First Discard: `deleteDraft` not called, the record stands, the foot message, focus on Discard. Second: "Draft discarded.", focus on the heading.
    - Replaced, not told: the first press deletes nothing, shows the new words with the sentence and gives the foot message; the second discards.
    - Gone and told (no block, focus on the heading if Discard had it), then another one and told: as replaced.
    - After his own Discard, a later block has no such sentence. The same record read again never has it.
    - A third draft after the message was given: the next press only tells again.
    - A Next version replaced by a Correct of batch 2 that does not fit, pressed and told: the page is on the batch's address with the sentence; first press tells, second discards.
    - R2: a Next version replaced by a Correct whose batch is gone, told (the sentence, on the version's page); the batch comes back, told: the batch's address, the sentence still there, the first press tells, the second discards. Twice: with no press before the move, and with one that told.
    - R3: after a move that sent `swapped` with `quiet`, the entry's state is exactly `{ quiet: true }`; a window opened on that address and state shows the block without the sentence, and one Discard discards. Also under StrictMode (`openWindow`'s `strict`).
    - Discard waiting on the claim (`gateNextClaim`), another draft put and told, then released: nothing deleted, the foot message.
    - The failed delete, the refused claim, the gone draft and the 393 case stay as they are.

    RecipePage.place.test.jsx (the real place):
    - R1: the block shown, `formElsewhere()`, a fitting draft saved by `tab1`: the block goes, nothing is said, no form. The other window's `release()`, then a longer draft saved by `tab1`: the form opens with it and `DRAFT_KEPT_STATUS`.
    - The same, but the draft is deleted by `tab1` before the release and a later one saved after it: no form opens (a guard).

    R1, R2 and R3 fail on a build without steps 5 to 7 as they stand here. See each fail by itself before the step that ends it.

    Tests that change by design:
    - misfit, "a pen open in window 2 on the draft that fits again": the block goes and nothing is said, while window 2 types on. Its count of `getDraft` calls still rises: the page keeps trying. Assert that no form is open here. Rename the test.
    - misfit, "Discard while the closing editor's last write is still out": one more press, the first giving the foot message.
    - place, "another draft has come into the block meanwhile": the status is the foot message.
    - place, "a change under the block says nothing" (finding 2): the block is gone, still nothing said.
  </behavior>
  <action>
    Write the tests, see them fail, commit as `test(261226-tit-02)`.

    draftNotice.js: two constants beside `DRAFT_GONE_STATUS`: `DRAFT_SWAPPED` ("A different draft is shown now.") and `DRAFT_SWAPPED_STATUS` ("This is a different draft. Read it, then press Discard again."). Copy them exactly.

    KeptDraft.jsx: a `swapped` prop puts `DRAFT_SWAPPED` and a space before the detail. The words of the hidden status come from one function here: the lead, and when swapped a full stop and `DRAFT_SWAPPED`. The lead itself does not change.

    useKeptDraft.js, all beside `misfit`:
    1. Three things are kept: the record last shown (ref), `swapped` (state, returned to the page), and whether the maker still has to be told (ref). The last two start from `arrivedState?.swapped`.
    2. `setMisfit(record)`: a record that differs from the last one shown sets both. Null keeps all three; it only takes the block away, and when the block has the focus (`blockHasFocus`) it calls the new option `onBlockGone` first.
    3. All three are cleared when a kept draft opens here (`landDraft`, where it calls `setMisfit(null)` before the restores) and in `discardMisfit` when the draft was deleted or was already gone. There call `onDiscarded()` before `setMisfit(null)`, so the focus moves once.
    4. `discardMisfit`: after the early returns for no block, an opening out or a Discard out, a press that still has to be told, or whose `pressed` is not the record shown, gives the foot message, marks it told and returns, before the claim. The same where another block stands after the claim. When the store holds another record (`again`), wait for `openDraft()` to end, without holding up the finally, and tell then if a swapped block still untold stands and the page is there. The only delete stays `deleteDraft(versionId, shown.kind, shown)`.
    5. The two places that show a kept draft after a refusal (`holdPlace`, and the refused claim in `findDraft`) share one small function: nothing for no record or one of another batch's address; otherwise the block for a record that is ours and does not fit, and no block for the rest. When that takes away a standing block because the draft is ours and fits, a ref says that a fitting draft waits unseen; it stays set through later refusals. `setMisfit` clears it whenever it changes or removes the block, so this function sets it after that call: every ending of `landDraft`, a Discard and a re-read that finds nothing stored clear it with no line of their own. `holdStored` starts the page's own opening for a standing block or for that ref.
    6. The move to a batch's address adds `swapped: true` to the state it already sends when the record differs from the last one shown, or while `swapped` stands. Read `swapped` from `recordsRef` (the newest render): the opening may run in an older render's closure.
    7. In RecipePage.jsx an effect at the mount takes `swapped` out of the entry's state and keeps the rest, once, guarded by a ref, as router.jsx does for `saved`: `navigate` with the same path, search and hash and `replace`. Use the plain `navigate`, not `navigateWithForm`.

    RecipePage.jsx: take `swapped`, hand it to `KeptDraft` and to the hidden status. The heading focus is written out twice today; make it one function in the component, used by the `[version]` effect, by `onDiscarded` (which scrolls, as now) and by `onBlockGone` (`preventScroll`). `handleDiscard` stays.

    Keep comments to one short line where the reason is not plain, and correct the one above `misfit` that says what clears the block. No change to the store, a stored shape, CSS, router.jsx or DeskOnly. RecipePage.shell.test.js pins how often some calls stand in the source; no pin should move. Commit as `fix(261226-tit-02)`.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/ui/draftNotice.test.js src/ui/RecipePage src/ui/useKeptDraft src/ui/CreationPage src/ui/EditFlow.test.jsx</automated>
  </verify>
  <done>The red run is quoted in the SUMMARY; all pass; outside the four assertions above no existing expectation changed; `git diff` of app/src/store and app/worker is empty.</done>
</task>

<task type="auto">
  <name>Task 3: Browser proof, records, full suite</name>
  <files>.planning/quick/261224-gjd-a-kept-draft-is-never-deleted-by-the-app/261224-gjd-probe.mjs, .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs, app/scripts/release-checks.mjs, .planning/state-machines/INVENTORY.md</files>
  <action>
    **261224-gjd probe** (plain build): a scene `swapped` after `gone`, at DESK, marked 261226-tit. Window 1 keeps a Next version on Coconut that no longer fits, as `gone` does, and shows the block. Window 2 discards it, types another, leaves, and that one has `row-03` taken out of its stored payload too. In window 1 reach Discard with `tabTo` and press Enter, then Enter again without moving. Two LOSS checks an engine: after the first press the new words, the sentence in the block and in the hidden status, the foot message, the record unchanged and the focus on Discard; after the second no record, "Draft discarded." and the focus on the version's heading. In release-checks.mjs its `last` goes from 58 to 62 checks.

    **261223-mow probe** (central build): in `place`, after the first landing's checks, set window 1 to 1024 by 1366 and back to 1366 by 1024, and add one PLACE check that `snap`'s folds are the same as before the turn. `place` runs for two triggers, so its count goes from 38 to 40 for each engine.

    **INVENTORY.md**, Part A entry 11 (Kept draft restore): one dated note, "(updated <date>, quick 261226-tit)": what a swap is, what sets and clears it, that the first Discard after it only tells, and that a refused opening takes away a block whose draft fits.

    Build both builds to `$SCRATCH`, run the two probes on the committed code of tasks 1 and 2, and keep their output for the reviewer; then the full suite. Run nothing else from the release list. The mow probe takes about two minutes an engine: run it in the background. Commit as `test(261226-tit-03)`.
  </action>
  <verify>
    <automated>npm --prefix app run build -- --outDir $SCRATCH/plain --emptyOutDir && PROBE_DIST=$SCRATCH/plain node .planning/quick/261224-gjd-a-kept-draft-is-never-deleted-by-the-app/261224-gjd-probe.mjs</automated>
    <automated>SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir $SCRATCH/central --emptyOutDir && TMPDIR=$SCRATCH PROBE_DIST=$SCRATCH/central WRANGLER=app/node_modules/.bin/wrangler node .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs --engine=webkit</automated>
    <automated>TMPDIR=$SCRATCH PROBE_DIST=$SCRATCH/central WRANGLER=app/node_modules/.bin/wrangler node .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs --engine=chrome</automated>
    <automated>npm --prefix app test</automated>
  </verify>
  <done>"PROBE PASS 62 checks" once, "PROBE PASS 40 checks" for each engine, the full suite passes, and the output is saved.</done>
</task>

</tasks>

<threat_model>
ASVS level 1; blocks on high.

## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| window to window, one browser | two windows share one drafts store; the record on the page may be older than the stored one |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-tit-01 | Tampering | discardMisfit, useKeptDraft.js | high | mitigate | A press that meets a record other than the one last shown returns before the claim and the delete. The one delete still compares the whole record inside its own transaction. Tests: replaced (told and not), gone then another, a third draft, the wait on the claim, the move to a batch's address, R2 |
| T-tit-02 | Denial of service | the told mark | medium | mitigate | The press that tells clears it, so on one page the next press discards. A move to a batch's address asks for one more. R3: a reload or Back does not set it again. Tests: every case ends in a Discard that deletes |
| T-tit-03 | Repudiation | a block that goes by itself | medium | mitigate | The draft is safe in the store, but the refusal does not prove it is open elsewhere. The page remembers it and opens it at the first re-read with the place free; a press opens it too. Test: R1 |
</threat_model>

<verification>
- Tasks 1 and 2: the targeted runs, red first. Task 3: two builds, two probes, the full suite.
- One independent review of this plan on Opus before the build, and Bishop on Opus after it, on what has not been tried: the central build in Chrome, a kept Batch or Edit as the draft that comes in, StrictMode, a draft swapped while Rename is open under the block.
- Not device-verified: the iPad turned by hand, a real Home Screen trip, VoiceOver.
</verification>

<success_criteria>
No section the maker set changes by itself while the page stands. No Discard deletes a draft whose words were not on the page, announced as different, before that press.
</success_criteria>

<output>
Create `.planning/quick/261226-tit-the-recipe-page-keeps-a-closed-section-a/261226-tit-SUMMARY.md` when done. Say in it what task 1 does not end, and that a hosted build draws the swap before the press and a plain build on it. Name as left alone: a third draft of the same kind that follows a second directly leaves the hidden status's words unchanged, so it is probably not announced until the press tells; and the press that moves the page to another batch's address, which says nothing itself.
</output>
