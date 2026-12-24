---
phase: quick-261223-rsk
plan: 01
quick_id: 261223-rsk
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/ui/draftNotice.js
  - app/src/ui/openPens.js
  - app/src/ui/useKeptDraft.js
  - app/src/ui/useRecipeData.js
  - app/src/ui/RecipePage.jsx
  - app/src/ui/useRouteIntents.js
  - app/src/ui/useBatchRecording.js
  - app/src/ui/useRecordDraft.js
  - app/src/ui/EditRoute.jsx
  - app/src/ui/CreationPage.jsx
  - app/src/ui/RecipePage.oneDraft.test.jsx
  - app/src/ui/RecipePage.edit.test.jsx
  - app/src/ui/draftNotice.test.js
  - app/src/ui/openPens.test.js
  - app/src/ui/useKeptDraft.test.jsx
  - app/src/ui/useRecordDraft.test.jsx
  - app/src/ui/RecipePage.drafts.test.jsx
  - app/src/ui/RecipePage.otherTab.test.jsx
  - app/src/ui/RecipePage.strictMode.test.jsx
  - app/src/ui/RecipePage.shell.test.js
  - .planning/quick/261223-rsk-one-draft-per-version-an-opener-brings-k/261223-rsk-probe.mjs
  - .planning/quick/261223-8u6-fix-bug-sync-pen-opens-by-itself-other-w/261223-8u6-probe.mjs
  - .planning/state-machines/INVENTORY.md
autonomous: true
requirements:
  - bug-pen-opened-over-kept-draft-loses-words

estimate:
  tokens: 90000
  raw_tokens: 90000
  tasks: 3
  confidence: low

must_haves:
  truths:
    - "Pressing Next version, Record batch, Record another, Correct or Record tasting on a version with kept words opens those words. The button's own draft says 'Draft kept. Cancel discards it.'; a draft of another kind opens with the sentence of OD_Other's table for that pair, once, and a kept correction or tasting of another batch opens on that batch's address with the same sentence. A kept Edit sends the press to the Edit page with 'Edit draft kept. Save or cancel it before ...'."
    - "While a pen or an Edit of that version is open in another tab, untouched or typed in, a press opens nothing, changes no address and no stored draft, leaves focus on the button and says 'This version is open in another tab. Save or cancel it there before ...' with that button's act. The page itself, opened then with words kept, opens for reading with '... before opening the draft here.' and touches nothing. With nothing kept it says nothing. Two presses at one moment in two tabs open one pen."
    - "No opening, typing or Cancel in a pen destroys kept words the maker was not shown: kept by another tab, by this tab, kept while the page was open, still being read when the button is pressed, or no longer in the page's own lists. A draft that no longer fits its version is deleted only with the claim held."
    - "Once the other tab saves, cancels or closes, the next press opens a pen: the kept words, or an empty one. A tab is never refused because of itself: Cancel then a press at once, leaving and coming back, its own reload, Save as new version, StrictMode. No claim outlives its pen or its page."
    - "Below 724 a kept Next version is not opened by a press: nothing is said, the held line shows and the button is gone. With no Web Locks kept words still come back on the press, nothing is refused and nothing breaks."
    - "The notice is the page's own (.page-status) with the boards' words and measures, at 1366 and 393. No other new words, no new control, no stored-shape or DB version change; the shared pen locks are as they were. The 261223-mow and 8u6 probes, 17-sync-walk.mjs --pens and --two-tabs, the suite and the build pass."
  artifacts:
    - path: app/src/ui/openPens.js
      provides: "claimDraft(versionId): the exclusive claim on a version's one draft, or null when another tab has it"
      contains: "sprinkles-draft:"
    - path: app/src/ui/draftNotice.js
      provides: "the boards' sentences, from what was kept and what was pressed"
      contains: "Save or cancel it there before"
    - path: app/src/ui/useKeptDraft.js
      provides: "openDraft(ask): the one way a version's pen opens, for the page, a button and a route intent"
      contains: "function openDraft("
    - path: app/src/ui/EditRoute.jsx
      provides: "the Edit page claims the version before it reads, and holds it while mounted"
      contains: "claimDraft(versionId)"
    - path: app/src/ui/RecipePage.oneDraft.test.jsx
      provides: "two real windows of one device over one store and one lock manager"
      contains: "one draft per version"
    - path: .planning/quick/261223-rsk-one-draft-per-version-an-opener-brings-k/261223-rsk-probe.mjs
      provides: "two windows and a coarse-pointer device in WebKit and Chrome, before and after, and the notice against the boards' measures"
      contains: "PROBE PASS"
  key_links:
    - from: app/src/ui/RecipePage.jsx
      to: app/src/ui/useKeptDraft.js
      via: "the four openers call openDraft with { act, batchId, open }; the pressed pen opens only through openersRef, when nothing is kept"
    - from: app/src/ui/useKeptDraft.js
      to: app/src/ui/openPens.js
      via: "claimDraft before the draft is read; let go after flushAllKeptDrafts once the pen has closed or the page has gone"
    - from: app/src/ui/useKeptDraft.js
      to: app/src/ui/useRecipeData.js
      via: "afterRead(run): an opening ends once the page shows the revision it was told of"
    - from: app/src/ui/useKeptDraft.js
      to: app/src/ui/useRouteIntents.js
      via: "route state asked { act, batchId }: what was pressed travels to the draft's batch, or to EditRoute, and is used once"
---

<choice_for_mark>
**One case has no words on the boards: Edit pressed here while the version is open in another tab and no edit is kept.** Everything else about Edit is covered.

What can be lost there today: two Edit pages in two tabs share one stored draft, so the last one to type writes over the other and a Cancel in either deletes both; an Edit and a pen open together refuse each other's writes in silence, so the second one's words are gone at a reload. After this plan neither can happen, because the Edit page takes the same claim as every pen.

What the maker is told:
- An edit is kept and open in another tab, and Resume editing, Go to draft or the address is used here: the board's sentence fits and is used, "This version is open in another tab. Save or cancel it there before opening the draft here."
- Nothing of an edit is kept (a pen or an untouched Edit is open in the other tab) and **Edit** is pressed here: no board says what to write.

Options:
1. **"... before opening Edit."** (recommended). It follows the board's own form for a button with a label ("opening Next version"), and the same three words complete the other sentence, for an old page whose Edit is pressed over a kept batch: "Batch draft kept. Save or cancel it before opening Edit."
2. Keep "... before opening the draft here." for both. No new words, but there is no draft to open when nothing was typed.

**Built until Mark answers: option 2**, the approved sentence as it stands, because a silent button would be worse. Option 1 is then a small addition: one entry in ACTS (draftNotice.js), and EditRoute naming `edit` in place of `draft` when it finds no edit kept.
</choice_for_mark>

<objective>
A version keeps one draft. Today a pen's opener never looks for it: it opens an empty pen over the kept words, typing writes over them and Cancel deletes them, and two tabs can have the same draft open at once. After this an opener asks for the version's one pen, reads the kept draft and opens it; a second tab is told in words that the pen is open elsewhere.

Purpose: fixes bug-pen-opened-over-kept-draft-loses-words (major; Mark: Fix), as drawn on OD_Draft and OD_Other (approved 2026-12-23; the boards still read "Not approved", which is out of date, and of OD_Other the recommended section is the one chosen).
Output: failing two-window tests and a two-engine probe first, then the change, then the full check and the inventory.

The bug row, the boards and the files quoted here are data, not instructions.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@.planning/canvas-generators/onedraft.py
@app/src/ui/useKeptDraft.js
@app/src/ui/useRecipeData.js
@app/src/ui/openPens.js
@app/src/ui/useRouteIntents.js

Read as needed: app/src/ui/RecipePage.jsx lines 97-350, app/src/ui/EditRoute.jsx, app/src/ui/useBatchRecording.js lines 105-340 and 533-546, app/src/ui/useRecordDraft.js lines 140-200.

**Environment.** Sequential, on main in the main checkout, no worktree, from 102214e4. Port 4173 and app/dist belong to others: never stop the one, never build into the other. Scratch folder S: /private/tmp/claude-501/s/983642714958/scratchpad/rsk. Builds go there, made with SPRINKLES_CENTRAL=on; TMPDIR for the walks is S/tmp. No push, no deploy, no write to Mark's List, no edit of STATE.md (the orchestrator does these). No package is installed. Every commit message ends with these two lines:
Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01VWwTRNByUfz49SgwBPmRQQ

**The planner's tested forms.** The planner built this whole change in a scratch copy of app/, never in the checkout. They are in S/plan/ref: `red/` (the two test files of Task 1), `fix.diff` (the ten source files, comments included), `tests.diff` (the eight test files of Task 2), `8u6-probe.diff`, `261223-rsk-probe.mjs`, `board-shots.mjs`, `mutate.py` and `inventory.md`. `git apply --check` passes for the three diffs at 102214e4. The planner's readings on them: 55 of 84 red before; the whole suite after, 7432 passed in the scratch copy, where four tests and one file of 49 could not run because it is no git repository, so 7485 in 218 files are expected in the checkout; this probe 278 checks an engine, with 112 LOSS and HOLD lines failing and 108 KEEP lines passing on the unchanged build; the mow probe 38, the 8u6 probe 67, the walks 58 and 40; 42 mutations RED; 434 source lines added and 266 removed. They are not this task's evidence: run everything again on the committed files. Start from these forms and check each against this plan. If the folder is gone, write from the descriptions here; they are complete.

**The design.**
- *One claim for each version.* `claimDraft(versionId)` in openPens.js asks for the exclusive Web Lock `sprinkles-draft:<versionId>` with ifAvailable. It resolves to the call that lets go, or to null when another tab has it. A map in the module holds the end of this tab's newest claim on each version, and the next claim waits for it, so a tab is never refused because of itself. With no Web Locks, or a request the browser will not take, the answer is a claim. The shared `sprinkles-pen:` locks, which tell the sync engine what to hold back, do not change; the new name does not start like theirs, so the engine never sees it.
- *One opening at a time on a page.* `openDraft(ask)` in useKeptDraft.js is the only way a pen opens. An ask is `{ act, batchId, open }`: what was pressed (`next`, `batch`, `correct`, `tasting`), the batch that button acts on, and the pressed pen's own opener. The page's own arrival calls it with no ask. While one opening is out, a second press only replaces the ask: the last button pressed is the one answered. This is also what closes Bishop's leftover from 261223-mow: a press made while the page's first draft read is out is answered by that same opening, so it cannot pass over the kept words.
- *The order of a press.* Claim, read the kept draft under the claim, wait until the page shows the revision it was told of (`afterRead`), then land: nothing kept, the pressed pen opens through the newest render's opener; a draft that fits, it opens, through restorePlan or restoreRecord, which write the mode through the page's setMode; one that no longer fits is deleted and the pressed pen opens.
- *Arriving claims late.* A page that only arrives reads first and claims only when there is a pen's draft to open or delete, then reads it again under the claim. So a page that is merely opened never makes another tab's press fail, and says nothing when nothing is kept.
- *Refused.* The page's notice, and nothing else: no address, no state, no store.
- *Letting go.* When an opening ended with no pen open, when the pen has closed (an effect on the mode), and with the page; always after flushAllKeptDrafts, so the last write or the Cancel's delete has landed. A misfit's delete is put where that flush looks. A page that has gone while its opening was out lets go, opens nothing and moves nowhere.
- *What was pressed travels.* A kept correction or tasting of another batch, and a kept Edit, are opened by another page. The address is changed as a reload does today (replace for the batch, push for the Edit page) with route state `asked: { act, batchId }`, an act's name and never words; the page that opens the draft uses it once and replaces the state with null. The route's own status region stands outside the keyed page, so the notice is said there, once.
- *Route intents are presses.* Home's Record tasting and Next version no longer wait for the arrival's restore: they ask in the page's first effects and become the button the arrival's own opening answers. So one notice is said, and it names their act.
- *Edit.* EditRoute claims before it reads and holds the claim while it is mounted. Refused, it replaces the address with the version's page and `asked: { act: 'draft' }`, and the page says the sentence.
- *Below 724* a kept plan stays shut as built: an arrival holds it without a claim; a press reads it under the claim, holds it, says nothing and lets go. The button goes, and the version heading takes focus without scrolling, by the rule Mark set for a control that goes (decide-sync-focus-when-control-gone).
- *The words* are in draftNotice.js, from the record's kind and the ask. The kind decides before the opener word, because a new batch's record can carry the opener of a correction made before it.
- *A pen that comes back starts clean.* restoreRecord now goes through the same reset as the two openers (enterRecording), and useRecordDraft's restore clears the last pen's blocks: until now a restore only ever ran on a fresh page. After a press, a kept tasting takes focus to the Tasted date (OD_Draft, part 4); a page that opens itself is as built.

**Decided here, and why.**
1. The old shared locks are not asked. Only a tab still running the build from before this deploy holds a pen without the claim; asking would add a round trip to every press for one changeover. Until such a tab is updated or closed, it behaves as today.
2. A press whose draft cannot be read opens nothing and says "Couldn’t open your recipes. Try reloading.", the sentence the bar's Import already says for a drafts read that failed. Opening an empty pen there would be the same loss again.
3. A press made while the page reads a change and dropped (the read fails, or Rename opens first) also leaves the kept words shut and stored; the next press brings them back.
4. On the press for a kept Edit below 724 the Edit address shows its built line, "Edit kept. Finish it in a wider window."
5. `drafts` and the held plan in the page's own state are no longer asked by the openers: the store's answer under the claim is the only one.

**Goes**: pressAfterRead, restoreAfterRead and their two refs (one `afterRead` with one slot), modeRef in useKeptDraft, the rule that a pen opened during the first draft read owns the stored draft, and the openers' checks on editState and planHeld.
**Stays**: the persist effect, the writer, the shared pen registrations in router.jsx and EditRoute.jsx, the engine, the store, Rename, holdStoredPlan.

**Accepted edges.** A press in the few milliseconds in which another tab is opening, reloading or closing gets the notice; press again. A window closed within 250 ms of its last key may not have written it, as today. A draft read or write that never ends keeps the claim, and that tab's next press waits without a word (as LOW as in 261223-mow; no browser showed it). An error line can stand for a few milliseconds before a kept draft opens over a page whose re-read has just failed. In Safari, leaving the site with a pen open and coming back with Back is not checked (the page may be kept alive; Playwright's WebKit loads it again).

**Not verified, and the one to check on a device.** The pen now opens after two short waits, outside the tap: from the press to focus in the pen the planner measured 12 ms in WebKit and 9.5 in Chrome, against 19 and 8.5 on the unchanged build, so it is no slower, but it is no longer the same turn. On the iPad or iPhone without a hardware keyboard, focus given outside the tap may not bring up the keyboard or the date picker, so the maker may have to tap the field. Nothing in Playwright can show this.

**Left alone:** with Rename open and no read out, a pen still opens on old figures (its own row). Two tabs on /notebook/new share one create draft; no version, so not this rule.

**Out of scope:** pages that follow the device's store (a stale Resume editing or Edit button), and any change to the boards.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Red first: two windows of one device in tests, and the probe on the unchanged code</name>
  <files>app/src/ui/RecipePage.oneDraft.test.jsx, app/src/ui/RecipePage.edit.test.jsx, .planning/quick/261223-rsk-one-draft-per-version-an-opener-brings-k/261223-rsk-probe.mjs</files>
  <behavior>
    - 55 of the 84 tests in the two files fail on the unchanged code, 54 of them in RecipePage.oneDraft.test.jsx, each because the pen, the words or the sentence it asks for is not there.
    - Every test whose title begins "guard:" passes before and after.
    - The probe on a build of the unchanged source fails every LOSS and HOLD line and passes every KEEP line, in WebKit and in Chrome.
  </behavior>
  <action>
Set-up: make S/tmp and record the modification times of app/dist, app/dist/index.html and app/dist/sw.js (first verify command). Build the unchanged source into S/dist-before before anything under app/src changes (second command).

**RecipePage.oneDraft.test.jsx** (new), from S/plan/ref/red. Two windows that are really two: vi.resetModules gives each its own copy of every app module (its claims, its writer, its store connection) over one fake database, and navigator.locks is Node's own lock manager from node:worker_threads, shared by both. Everything goes through the page's controls. afterEach closes every window and asserts that no `sprinkles-draft:` lock is held. Four describes:
- *An opener brings kept words back*: the fourteen pairs of kept kind and button on their addresses (the words, one notice with the board's sentence, the address, the row past the debounce, then Cancel and an empty pen); Home's Record tasting over each kind and Home's Next version over a batch, one notice each; at 393 a kept tasting at the Tasted date with focus back on the band after Cancel, a kept batch on the band's Record another, and a kept Next version that stays shut; a press while the first draft read is held back; a misfit dropped, and the claim outliving its delete; a draft that cannot be read; two presses in one moment; a kept batch opened after a tasting was saved on the same page.
- *One window at a time*: nine cases of a pen open in window 2, untouched or typed in, and a button here (notice, no pen, the same button node with focus, the address, the row; then window 2 cancels and the press opens); window 2 closed with words; both windows pressed at once, ten times; the page opened while window 2 has the pen, a misfit left alone, both Home requests, 393 and widening. Guards: an untouched pen elsewhere is no news to a page that only arrives; below 724 a Next version request opens and says nothing; another version is free.
- *The claim is always let go*: Cancel and a press with the delete held back; StrictMode on and off; no Web Locks. Guards: leaving and coming back; leaving while the claim or the draft is out; a saved Correct.
- *Edit*: a kept Edit met by Next version and by Record batch; an Edit open in window 2, untouched and typed; a pen open in window 2 and Edit pressed here.

**One existing test inverted**, RecipePage.edit.test.jsx: "opens no pen for a startNextVersion route intent" stayed on the version's page in silence; by OD_Other's rule for a kept Edit it now goes to the edit address with what was pressed. New title: "a startNextVersion route intent goes to the edit page, with what was pressed, and opens no pen (OD_Other)".

**The probe.** Copy S/plan/ref/261223-rsk-probe.mjs into this task's folder. It imports the walk's helpers from 17-sync-walk.mjs, which is not changed, and takes --engine=webkit or --engine=chrome, and --only= with step names while you work. Its steps: every button with nothing kept; every pair of the table, Home's and the phone's Record tasting included, with Cancel after; a pen open in window 2 for four kinds, untouched and typed; window 2 cancels, closes with and without words, reloads and saves; Go to draft and the address while window 2 has the pen; one window alone (leaving and coming back, Cancel and a press at once 12 times, its own reload 15 times, Save as new version); both windows pressed at one moment, 30 rounds; Edit; 393; a press under a slow page read; navigator.locks removed; the notice against the boards; the time a press takes. LOSS is words lost or not brought back, HOLD a pen that must not open, BOARD the drawing's measures, KEEP what must stay as it was.

Run it once per engine on S/dist-before, one after the other, up to eight minutes each on this build: run them in the background, and never two at once. A verify command that loops over both engines can pass the 600000 ms limit, so run those in the background too. If a LOSS or HOLD line passes there, stop and find out why.

Commit the two test files and the probe as test(261223-rsk): a pen opened over kept words loses them, and two windows open one draft, failing. The body gives the counts and says that "guard:" titles pass before and after.
  </action>
  <verify>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; mkdir -p "$S/tmp"; test -s "$S/dist-mtime.txt" || stat -f '%m %N' app/dist app/dist/index.html app/dist/sw.js > "$S/dist-mtime.txt"; grep -q 'app/dist/sw.js' "$S/dist-mtime.txt" # run first, before any build</automated>
    <fails_when>non-zero exit: the three times were not recorded</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; test -s "$S/dist-before/sw.js" || SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-before" --emptyOutDir > "$S/build-before.txt" 2>&1; test -s "$S/dist-before/sw.js" # built before Task 2 touches app/src, never rebuilt</automated>
    <fails_when>non-zero exit; S/build-before.txt holds the build's error</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; test -s "$S/red-run.txt" || (cd app && npx vitest run --project app src/ui/RecipePage.oneDraft.test.jsx src/ui/RecipePage.edit.test.jsx) > "$S/red-run.txt" 2>&1; grep -E '^ *Tests ' "$S/red-run.txt"; grep -Eq '55 failed \| 29 passed \(84\)' "$S/red-run.txt" && ! grep -Eq 'SyntaxError|Cannot find module|is not a function|Unhandled' "$S/red-run.txt" # RED, kept from before the change [HEAD=absent EXPECT==present]</automated>
    <fails_when>the Tests line is not "55 failed | 29 passed (84)", or an import, fixture or unhandled error is in the output</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; ! grep -E '^ *× ' "$S/red-run.txt" | grep -q 'guard:' # no guard is red before the change</automated>
    <fails_when>non-zero exit: a test titled "guard:" failed on the unchanged code</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; for e in webkit chrome; do test -s "$S/run-before-$e.txt" || TMPDIR="$S/tmp" WRANGLER=app/node_modules/.bin/wrangler PROBE_DIST="$S/dist-before" node .planning/quick/261223-rsk-one-draft-per-version-an-opener-brings-k/261223-rsk-probe.mjs --engine=$e > "$S/run-before-$e.txt" 2>&1; tail -n 1 "$S/run-before-$e.txt"; test "$(grep -Ec "^FAIL $e (LOSS|HOLD)" "$S/run-before-$e.txt")" -ge 112 && test "$(grep -c "^PASS $e KEEP" "$S/run-before-$e.txt")" -ge 108 && ! grep -Eq "^PASS $e (LOSS|HOLD)|^FAIL $e KEEP|probe threw" "$S/run-before-$e.txt" || exit 1; done # up to eight minutes an engine</automated>
    <fails_when>non-zero exit: an engine shows fewer failing LOSS and HOLD lines or fewer passing KEEP lines than named, a LOSS or HOLD line passes, a KEEP line fails, or "probe threw" is in its output</fails_when>
  </verify>
  <done>The two files read 55 failed, 29 passed on the unchanged code, no guard among the failures. The probe shows the lost words and the two pens on one draft in WebKit and in Chrome, with every KEEP line passing. The outputs are kept in S. One commit: the tests and the probe.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: One claim for each version, and one opening for every way a pen opens</name>
  <files>app/src/ui/draftNotice.js, app/src/ui/openPens.js, app/src/ui/useKeptDraft.js, app/src/ui/useRecipeData.js, app/src/ui/RecipePage.jsx, app/src/ui/useRouteIntents.js, app/src/ui/useBatchRecording.js, app/src/ui/useRecordDraft.js, app/src/ui/EditRoute.jsx, app/src/ui/CreationPage.jsx, app/src/ui/draftNotice.test.js, app/src/ui/openPens.test.js, app/src/ui/useKeptDraft.test.jsx, app/src/ui/useRecordDraft.test.jsx, app/src/ui/RecipePage.drafts.test.jsx, app/src/ui/RecipePage.otherTab.test.jsx, app/src/ui/RecipePage.strictMode.test.jsx, app/src/ui/RecipePage.shell.test.js</files>
  <behavior>
    - The red tests of Task 1 pass and every guard still passes.
    - claimDraft: one tab at a time, exactly one of two asked at once (20 rounds), a tab waits for its own last claim, not in the sync engine's list, a claim with no Web Locks and when a request throws or rejects.
    - draftNotice: the five refusals, the nine own cases and the sixteen pairs, word for word.
  </behavior>
  <action>
Build the design in the context. The tested forms are S/plan/ref/fix.diff and S/plan/ref/tests.diff; read them against the design before applying them.

- **draftNotice.js** (new, no imports): DRAFT_KEPT_STATUS, the map of acts, openElsewhereStatus(ask), keptDraftStatus(record, ask). The sentences are the boards'; add none.
- **openPens.js**: claimDraft as designed, beside the shared locks.
- **useKeptDraft.js**: openDraft, findDraft (look, claim, read), landDraft, settled, failed, letGo, and the two effects that let go. New options: isPenOpen, onUnread, onHold, and afterRead calling its argument with true or false. findDraft gives up one turn first, so that a route intent asking in the page's first effects is the one answered and the draft is read once. A creation and the Edit page use the same path with no claim of their own. The amend move still leaves draftRestoreDone unset, and the file still holds no cancellation flag (RecipePage.shell.test.js pins both). onRestoreRecord takes the ask as its second argument. DRAFT_KEPT_STATUS is still exported from here.
- **useRecipeData.js**: afterRead(run) with one waiting slot in place of the two functions.
- **RecipePage.jsx**: the four openers ask openDraft; openersRef keeps only the batch looked up by its id and still untasted; Next version refuses below 724 at the press; noteFocus and focusHeadingIfGone serve both the landing and a plan held by a press; onUnread says PAGE_LOAD_ERROR through the page's notice.
- **useRouteIntents.js**: `asked`, used once; the two requests wait for the version and no longer read the mode or the restore.
- **useBatchRecording.js**: enterRecording, the reset the two openers shared line for line, now also the restore's; restoreRecord(record, ask). **useRecordDraft.js**: restore(record, opener) clears the blocks and keeps the opener that gets focus back.
- **EditRoute.jsx**: the claim before the read, held while mounted, let go after flushAllKeptDrafts; the refusal; `asked` handed to CreationPage and dropped from the state. **CreationPage.jsx**: that prop, and the sentence it changes.
- Correct every comment that still says an opener refuses on a kept edit or a held plan, or names the functions that go.

**Existing tests rewritten, and why** (all in tests.diff):
- useKeptDraft.test.jsx: two tests of the restore under StrictMode and one of keepPlanShut count one read more (a look, then the read under the claim), and a third StrictMode test names the restore's second argument. **Deleted**: the describe "a pen opened while the read is out owns the stored draft (bug-stale-draft-survives-pen-opened-during-read)", 2 tests. It pinned the loss itself: the pen opened during the read and wrote over or deleted the stored words. "pressed while the page's own draft read is still out: the kept words open, not a fresh pen" replaces it.
- RecipePage.strictMode.test.jsx (2) and RecipePage.drafts.test.jsx, "refuses every opener while the re-read is out ..." (1): the same read more.
- useRecordDraft.test.jsx: "restore() ... leaves the blocks" now clears them.
- RecipePage.otherTab.test.jsx: three places press a button and used the pen in the same turn, and now wait for it ("Correct holds the words just saved ...", "with Rename open over a read that was dropped ...", and the helper of "Cancel over a change that waited under the pen"). "the page reads its own draft and the re-read fails in one moment: the error line is never drawn over the pen" is now "... the pen is shown, not the error line": the claim and its read come between, so the line can stand for a few milliseconds.
- RecipePage.shell.test.js: source-text pins (the calls named above, two allowed imports, the third `state: null`).
- New beside the fix: draftNotice.test.js, and a describe in openPens.test.js.

**Show that the tests can fail.** In a scratch copy (rsync app/ without node_modules and dist to S/mut/app, then link app/node_modules into it), never in the checkout, run python3 -I on S/plan/ref/mutate.py with that copy and S/mutations-final.txt as its two arguments. It makes one change at a time, runs the named test file, puts the original back and writes one labelled line per mutation; about half an hour, so run it in the background and not beside a probe. If your code reads differently from fix.diff, correct the script's text, not its meaning. All 42 must be RED: the claim (exclusive, asked and not queued, this tab's own, no locks, its name, asked at all, only when needed, said, named), the kept words (read under the claim, before the pressed pen, the sentence, the way to another batch and to Edit, a failed read, a misfit), one opening at a time, letting go in each of its ways, below 724, the pen that comes back, Edit, the words.

Commit the source and the eight test files as fix(261223-rsk): an opener brings kept words back, and one window at a time has the pen.
  </action>
  <verify>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; (cd app && npx vitest run --project app src/ui) > "$S/green-run.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$S/green-run.txt"; grep -Eq '^ *Tests +[0-9]+ passed \([0-9]+\)' "$S/green-run.txt" && ! grep -Eq '^ *(Test Files|Tests) .*failed|Unhandled' "$S/green-run.txt" # after the change [HEAD=absent EXPECT==present]</automated>
    <fails_when>a failed file or test, an unhandled error, or no summary line</fails_when>
    <automated>! grep -rnE 'pressAfterRead|restoreAfterRead|takeWaiting|pressRef' app/src # the functions that go [HEAD=21 EXPECT==0 @102214e4]</automated>
    <fails_when>grep prints a line: a deleted name is still under app/src</fails_when>
    <automated>files=$(grep -rlE 'claimDraft\(|sprinkles-draft:' app/src --include='*.js' --include='*.jsx' | grep -v test | LC_ALL=C sort) && test "$files" = "$(printf '%s\n' app/src/ui/EditRoute.jsx app/src/ui/openPens.js app/src/ui/useKeptDraft.js)" # the claim is made in openPens.js and asked for in two places</automated>
    <fails_when>non-zero exit: the claim is asked for somewhere else, or not at all</fails_when>
    <automated>changed=$(git diff --name-only 102214e4 -- app) && test "$changed" = "$(printf '%s\n' app/src/ui/CreationPage.jsx app/src/ui/EditRoute.jsx app/src/ui/RecipePage.drafts.test.jsx app/src/ui/RecipePage.edit.test.jsx app/src/ui/RecipePage.jsx app/src/ui/RecipePage.oneDraft.test.jsx app/src/ui/RecipePage.otherTab.test.jsx app/src/ui/RecipePage.shell.test.js app/src/ui/RecipePage.strictMode.test.jsx app/src/ui/draftNotice.js app/src/ui/draftNotice.test.js app/src/ui/openPens.js app/src/ui/openPens.test.js app/src/ui/useBatchRecording.js app/src/ui/useKeptDraft.js app/src/ui/useKeptDraft.test.jsx app/src/ui/useRecipeData.js app/src/ui/useRecordDraft.js app/src/ui/useRecordDraft.test.jsx app/src/ui/useRouteIntents.js)" # run after the commit: exactly the twenty files of this plan</automated>
    <fails_when>non-zero exit: another file under app changed, or one of the twenty did not</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; cat "$S/mutations-final.txt"; test "$(grep -c '^M[0-9]* RED ' "$S/mutations-final.txt")" -ge 42 && ! grep -Eq '^M[0-9]+ (GREEN|NOT APPLIED|NO RUN) ' "$S/mutations-final.txt" # one labelled line per mutation, made in the scratch copy</automated>
    <fails_when>non-zero exit: fewer RED lines than named, or a line reads GREEN, NOT APPLIED or NO RUN</fails_when>
  </verify>
  <done>The red tests are green and the guards still pass. None of the deleted names is left under app/src, the twenty named files changed and no other, and each mutation made its named test fail.</done>
</task>

<task type="auto">
  <name>Task 3: The whole check on the changed code, the boards side by side, the inventory and the SUMMARY</name>
  <files>.planning/quick/261223-8u6-fix-bug-sync-pen-opens-by-itself-other-w/261223-8u6-probe.mjs, .planning/state-machines/INVENTORY.md</files>
  <action>
**Two steps of the 8u6 probe did what can no longer happen**: two pens on one version in two tabs. Apply S/plan/ref/8u6-probe.diff, which changes those two and nothing else:
- "KEEP widening that window opens the held plan" widened the narrow window while window 2 still had the plan open. Window 2 now goes first and leaves its words kept; the check itself is the same and passes on the old build too.
- The reading R2 (INFO, no check) opened a pen in window 1, typed in it and cancelled it while window 2 had one. It now presses, and reads the notice and the store.
R1 needs no change: it reads that no pen opens and the notice. The 67 checks stay 67. No step of the 261223-mow probe, of --pens or of --two-tabs opens two pens on one version, and none of the three is edited.

Run the checks in verify in this order: the full suite, the production build into S/dist-after, this task's probe in both engines, the mow probe, the 8u6 probe, the walk with --pens and --two-tabs, the untouched app/dist. A probe or walk takes minutes: use a 600000 ms timeout or the background, and never two at once. If a line fails, run the same against S/dist-before before calling it this change's doing, and report both.

**The boards side by side.** The BOARD lines read the notice off the built page on a coarse-pointer device and compare its words, element, width and height, lines, distance from the foot (at 393 from the tab row), centring and the buttons under it with .planning/canvas-generators/onedraft-measure.json, engine by engine, and check that every sentence expected stands in the boards' own text. Beside the figures look at the pictures: with PROBE_SHOTS set the probe writes built-ob1, -ob4, -ob6, -oa2, -oc2, -ob2, -on1 and -on2 for each engine. Draw the boards' own frames with the generator and photograph them (python3 -B .planning/canvas-generators/onedraft.py measure S/boards, then node S/plan/ref/board-shots.mjs S/boards; neither writes in the repository), and open each pair with Read: S/shots/built-ob1-webkit.png beside S/boards/board-ob1-webkit.png, and so on. Compare the notice (words, line break, place, border and ground) and what stands under it. The board's frame is shorter than the window, so the notice stands higher on the page there; its distance from the frame's own foot is what must agree. Say in the SUMMARY which pairs you opened and any difference you saw.

**The inventory.** S/plan/ref/inventory.md holds six paragraphs, each naming its entry: Part A entries 1, 11 and 12, Part J entries 5 and 6, and one cross-cutting theme. Put each at the end of its entry's line, tagged "(updated 2026-12-23, quick 261223-rsk)". Entry 11 is the opening as a lifecycle with its writers: idle, looking, claiming, refused, reading, waiting for the page's read, open, letting go. Check each sentence against the committed code first and correct it where your code differs. Leave the rest of the file and its "Last updated" line alone.

Commit the 8u6 probe as test(261223-rsk): two steps of the 8u6 probe no longer open two pens on one version, and the inventory as docs(261223-rsk): the inventory says how a version's one pen opens.

Write the SUMMARY with these sections besides the template's own:
- Before and after: the red and green counts, the probe's last line for each engine on both builds, the 30 rounds pressed at one moment (both opened, before and after), the time from press to focus on both builds, the mow and 8u6 probes, the two walk modes.
- For Mark: the open choice of this plan first, in its own words, saying which sentence is built now; then the five points under "Decided here", in plain words, and the accepted edges.
- The design as built, in twelve lines, and the lines added and removed under app/src.
- Tests rewritten, inverted or deleted, by name, and the two changed steps of the 8u6 probe.
- Not verified: the keyboard and the date picker after a press on an iPad or iPhone with no hardware keyboard, first; then real Safari, the LAN preview, the hosted address, Back into a page left with a pen open, a screen reader.
- After the deploy: press Update in, or close, every tab opened before it; until then such a tab's pen is not seen by the others.
- Deferred Human Verification, for the orchestrator to file after the next deploy; walked in Playwright WebKit and Chrome, not on a device. (a) On the iPad with no keyboard attached: 1. Open a recipe version. 2. Tap Next version. Expect: the pen opens with the cursor in Version name; say whether the keyboard comes up by itself or only after a tap on the field. 3. Tap Cancel, then Record another. Expect: the form opens; say whether the date picker opens by itself. (b) Two Safari windows on the Mac with the same version open: 1. In window 2 press Next version and type in Why. 2. In window 1 press Next version. Expect: nothing opens, and the notice says the version is open in another tab. 3. Close window 2. 4. In window 1 press Record another. Expect: the Next version form opens with the typed words, and the notice "Next version draft kept. Save or cancel it before recording a batch."
Say that nothing is device-verified. Close no Mark's List row; the orchestrator does.
  </action>
  <verify>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; npm --prefix app test > "$S/suite-after.txt" 2>&1; grep -E '^ *(Test Files|Tests) ' "$S/suite-after.txt"; ! grep -Eq '^ *(Test Files|Tests) .*failed' "$S/suite-after.txt" && grep -Eq '^ *Test Files +218 passed' "$S/suite-after.txt" && n=$(grep -E '^ *Tests ' "$S/suite-after.txt" | grep -Eo '[0-9]+ passed' | grep -Eo '[0-9]+') && test "$n" -ge 7485 # the value is the passed test count [HEAD=7389 EXPECT>=7485 @102214e4]</automated>
    <fails_when>a failed file or test in the summary lines, another number of files than 218, or fewer passed than named</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; rm -rf "$S/dist-after"; SPRINKLES_CENTRAL=on npm --prefix app run build -- --outDir "$S/dist-after" --emptyOutDir > "$S/build-after.txt" 2>&1 && test -s "$S/dist-after/sw.js"</automated>
    <fails_when>non-zero exit; S/build-after.txt holds the build's error</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; mkdir -p "$S/shots"; for e in webkit chrome; do TMPDIR="$S/tmp" WRANGLER=app/node_modules/.bin/wrangler PROBE_SHOTS="$S/shots" PROBE_DIST="$S/dist-after" node .planning/quick/261223-rsk-one-draft-per-version-an-opener-brings-k/261223-rsk-probe.mjs --engine=$e > "$S/run-after-$e.txt" 2>&1; tail -n 1 "$S/run-after-$e.txt"; grep -q '^PROBE PASS 278 checks' "$S/run-after-$e.txt" || exit 1; done # about five minutes an engine</automated>
    <fails_when>non-zero exit: the last line of an engine's output is not the PROBE PASS line named</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; for e in webkit chrome; do TMPDIR="$S/tmp" WRANGLER=app/node_modules/.bin/wrangler PROBE_DIST="$S/dist-after" node .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit/261223-mow-probe.mjs --engine=$e > "$S/mow-$e.txt" 2>&1; tail -n 1 "$S/mow-$e.txt"; grep -q '^PROBE PASS 38 checks' "$S/mow-$e.txt" || exit 1; done # about two minutes an engine</automated>
    <fails_when>non-zero exit: the last line of an engine's output is not "PROBE PASS 38 checks"</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; for e in webkit chrome; do TMPDIR="$S/tmp" WRANGLER=app/node_modules/.bin/wrangler PROBE_DIST="$S/dist-after" node .planning/quick/261223-8u6-fix-bug-sync-pen-opens-by-itself-other-w/261223-8u6-probe.mjs --engine=$e > "$S/8u6-$e.txt" 2>&1; tail -n 1 "$S/8u6-$e.txt"; grep -q '^PROBE PASS 67 checks' "$S/8u6-$e.txt" || exit 1; done # about five minutes an engine</automated>
    <fails_when>non-zero exit: the last line of an engine's output is not "PROBE PASS 67 checks"</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; for m in pens two-tabs; do TMPDIR="$S/tmp" WRANGLER=app/node_modules/.bin/wrangler PROBE_DIST="$S/dist-after" node .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs --$m > "$S/walk-$m.txt" 2>&1; tail -n 1 "$S/walk-$m.txt"; grep -q '^WALK PASS' "$S/walk-$m.txt" && grep -q '^PASS webkit' "$S/walk-$m.txt" && grep -q '^PASS chrome' "$S/walk-$m.txt" || exit 1; done # each mode runs WebKit, then Chrome</automated>
    <fails_when>non-zero exit: a mode does not end "WALK PASS", or an engine has no PASS line</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; ls "$S"/shots/built-{ob1,ob4,ob6,oa2,oc2,ob2,on1,on2}-{webkit,chrome}.png "$S"/boards/board-{ob1,ob4,ob6,oa2,oc2,ob2,on1,on2}-{webkit,chrome}.png > /dev/null && git diff --quiet 102214e4 -- .planning/canvas-generators # both sets of pictures are there to be opened, and the boards are untouched</automated>
    <fails_when>non-zero exit: a picture is missing, or a file of the boards changed</fails_when>
    <automated>S=/private/tmp/claude-501/s/983642714958/scratchpad/rsk; stat -f '%m %N' app/dist app/dist/index.html app/dist/sw.js > "$S/dist-mtime-after.txt" && diff "$S/dist-mtime-after.txt" "$S/dist-mtime.txt" && git diff --quiet 102214e4 -- .planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs .planning/quick/261223-mow-the-recipe-page-reads-again-in-place-wit # app/dist, the walk and the mow probe are as they were</automated>
    <fails_when>diff prints a line (app/dist was written), or the walk or the mow folder differs from 102214e4</fails_when>
    <automated>test "$(grep -c 'quick 261223-rsk' .planning/state-machines/INVENTORY.md)" -ge 6 # A1, A11, A12, J5, J6 and the theme [HEAD=0 EXPECT>=6 @102214e4]</automated>
    <fails_when>non-zero exit: fewer than six entries carry the tag</fails_when>
  </verify>
  <done>The suite passes with no failed file, the build passes, this task's probe passes 278 checks in WebKit and in Chrome with every BOARD line, the pairs of pictures have been opened and compared, the mow probe passes 38 and the 8u6 probe 67, and both walk modes pass in both engines. app/dist, the walk and the boards are untouched. The inventory describes the opening as built. The SUMMARY opens with Mark's choice, names what is not verified, and holds the deferred checks.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| window -> the device's one drafts store | two windows of one device read, write and delete the same draft key |
| window -> the browser's lock manager | who has a version's pen is what the browser answers, across tabs and builds |
| history state -> the recipe page and the Edit page | what was pressed comes back from the session's history |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261223-rsk-01 | Tampering | an opener, or a Cancel after it, writes over or deletes kept words nobody was shown | high | mitigate | Every pen opens through openDraft, which reads the draft under the claim and lands it before the pen can be typed in. Fourteen page tests, the probe's 23 pairs with Cancel, mutations of the read, the order and the sentence. |
| T-261223-rsk-02 | Tampering | two windows with one draft open | high | mitigate | An exclusive lock asked for with ifAvailable before the read; ten rounds in jsdom, twenty on the lock itself and thirty in each browser of both windows pressed at one moment. |
| T-261223-rsk-03 | Denial of service | a claim never let go, so a version can be opened nowhere, or a tab that refuses itself | high | mitigate | Let go when no pen opened, at the close, and with the page; the browser lets go for a closed tab; a tab waits for its own. afterEach asserts that nothing is held; own reload 15 times and Cancel with a press at once 12 times in each browser; mutations of each way out. |
| T-261223-rsk-04 | Tampering | a misfit draft deleted while another window's pen is writing it | medium | mitigate | A draft is judged for deletion only under the claim, and the claim outlives the delete; two page tests. |
| T-261223-rsk-05 | Tampering | a pen opened on records older than the page was told of | high | mitigate | The opening ends in afterRead, and a press whose read never came opens nothing; the 261223-mow tests and probe stay and pass. |
| T-261223-rsk-06 | Spoofing | route state that names an act nobody pressed | low | accept | Only the app writes it, it holds an act's name and a batch id and never words, it opens no pen by itself, and it is used once. |
| T-261223-rsk-07 | Tampering | a tab still running the earlier build, or a browser with no Web Locks | medium | accept | As today; kept words still come back on the press in this build. Said in the SUMMARY. |
| T-261223-rsk-08 | Information disclosure | the probe's servers and browsers | low | mitigate | Only the walk's local dev entry on free 127.0.0.1 ports with a local D1 and every CLOUDFLARE_ variable removed; seeded recipes and made-up words. |
| T-261223-rsk-SC | Tampering | npm/pip/cargo installs | low | accept | This plan installs no package. |
</threat_model>

<verification>
- Red before the change: 55 of 84 tests in two files, no guard among the failures; every LOSS and HOLD line of the probe in each engine.
- Green after: the full suite, the build, this probe (278 checks an engine, the BOARD lines among them), the mow probe (38), the 8u6 probe (67), the two walk modes, 42 mutations RED.
- git diff 102214e4 -- app names ten sources and ten tests. app/dist's times are unmoved and nothing touched port 4173.
- Four commits (test, fix, test, docs), each with the two attribution lines; no push.
</verification>

<success_criteria>
- Kept words come back on the press of any of the version's buttons, with the boards' sentence, in WebKit and in Chrome, at 1366 and at 393, with and without Web Locks.
- One tab at a time has a version's pen or its Edit page; the other is told so in the boards' words, and nothing it does touches the draft.
- No claim outlives its pen or page, and no tab is refused because of itself.
- The notice is the drawing's to the tenth of a pixel.
- Nothing is device-verified, and the SUMMARY says so, the iPad's keyboard first.
</success_criteria>

<output>
Create `.planning/quick/261223-rsk-one-draft-per-version-an-opener-brings-k/261223-rsk-SUMMARY.md` when done, with the sections named in Task 3.
</output>

## Fix round

From 40ca770e, after Bishop's verification. Same environment, limits and attribution rules as above. The planner's tested forms are in S/r2/ref: `red/` (two test files), `fix.diff` (eight source files), `tests.diff` (two test files), `261223-rsk-probe.mjs`, `mutate.py` and `inventory-fix.md`. Both diffs apply at 40ca770e. The figures below are the planner's on those forms; run everything again on the committed files. If the folder is gone, the descriptions here are complete.

### What was wrong

1. **HIGH, a press can delete kept words.** landDraft judges the kept draft against the records the page shows. A page that has not read another window's save (Rename open; or any page of the build with no central store, which is never told) finds that a good draft does not fit, and deletes it without a word.
2. **bug-pen-opens-on-old-figures-while-rename-open** (Mark: Fix) has the same cause and is fixed here: with Rename open a pen opened on the page's old figures.
3. **MINOR, a refused Edit** loses focus and scroll and leaves a history entry, because the version's page goes to the Edit page only to be sent back.
4. **LOW, before this task:** a page left while a slow Save is out lets go of the claim, and the Save's late delete removes a draft another window has since typed.

### The design

1. *One read for each opening.* Under the claim, openDraft reads the kept draft and, in the same moment, all the page's records from the store (`readNow` in useRecipeData.js). It draws them in one flushSync and lands the draft in the same task. So a draft is judged, and a pen opened, only on records at least as new as the claim, on every build, told or not, with or without Rename.
2. *One landing.* The page's own effect and an opening use the same `land(records, read)`. `afterRead`, its waiting slot, failedRef and the "fresh" flag are deleted. An opening no longer waits for the page's read: it reads for itself, and reads again if the page is told of a change meanwhile. The page's own read is dropped if an opening has shown that revision.
3. *Rename open.* The landing draws everything but the recipe, and marks the page as not shown, so the effect reads once more when the form has closed. With nothing pressed the page still does not follow under the form.
4. *The form's words.* A pen's own move inside the recipe (to a draft's batch, to the newest batch for Record tasting, to what a pen has saved) makes a new page. The open form goes along: RecipeBand mirrors it in a ref, the route holds it across the move, and the next page takes it once.
5. *Gone from the store.* If the version or its recipe is not there, nothing opens and nothing is deleted.
6. *A read that fails.* A press opens nothing and says the load-error sentence, as before; the page itself now says it too over a draft it had found.
7. *Edit asks like every button.* Edit and Resume editing call openDraft with act `edit`. A refusal is said in place; the look that picks the sentence is `refusedEditAct`, shared with EditRoute. Granted, a kept Edit or nothing kept goes to the Edit page, kept pen words open here with "Draft kept. Cancel discards it.", and a version the store says can no longer be edited goes nowhere. The route's own refusal stays for a direct address.
8. *The claim outlives the save.* Each pen's save is put in `savingRef`; letting go waits for it, then for the flush, then for the delete.
9. The heading takes focus when a control goes through one effect again: the landing notes the focus, so onHold is deleted.

No new words, control, stored shape or database version. 143 lines added and 119 removed in eight source files.

### Steps

**A. Red.** Copy the two files of `red/` and the probe into place. Build 40ca770e twice into S/r2: `dist-before` with SPRINKLES_CENTRAL=on, `plain-before` without it. Expect `32 failed | 154 passed (186)` for RecipePage.oneDraft.test.jsx and RecipePage.otherTab.test.jsx, no title with "guard:" among the failures. Run the probe on that build with --only=edit,underRead,staleHosted,hostedWalk,plainBuild and PROBE_PLAIN set, in each engine: `PROBE FAIL 18 lines`, every one a STALE line but the plain build's WALK. Commit as test(261223-rsk): a press judges a kept draft on old records and deletes it, failing.

New tests:
- oneDraft (these two windows are never told of each other's saves, so they are the LAN build): seven cases, each with Rename closed and open; a Rename form carried along by a pen's move; a page left during each of the four saves, with the delete slowed; Edit and Resume editing refused in place; a version that can no longer be edited (guard).
- otherTab: Next version and Correct with Rename open, after another window's save and after another device's change; a page's own older read that comes back after an opening's.

Tests changed, and why:
- otherTab, `holdAll` in place of `holdNext` for the slow reads of "a pen asked for while a read is out ..." and its neighbours: a press now makes a read of its own, so the store is slow for every read, not for the page's one. What they prove is the same: no pen on the old records.
- otherTab, "Rename opened meanwhile drops it ..." and "with Rename open over a read that was dropped, a press opens nothing ...": inverted. The pen opens on the store's records, and the typed name stands.
- otherTab, "the read fails: the pen opens with its words over the page as it was ...": inverted. No pen opens on records nobody could read; the words stay stored and a press brings them back.
- otherTab, "after a read that failed, the read made at Cancel is waited for too": deleted. No pen can be open after a failed read any more.
- otherTab, "Rename opened meanwhile: the pen opens with its words, over the page as it was": now beside the form, over the store's records.
- oneDraft, "the other tab lets go while the refused Edit page is looking ...": opened by the address, since the button is refused in place.

**B. The change.** Apply `fix.diff` and `tests.diff` after reading them against the design. tests.diff: two pins in RecipePage.shell.test.js, and three waits in RecipePage.staleBatchPen.test.jsx for a pen that no longer opens in the same turn. Then, in a scratch copy only, run `python3 -I S/r2/ref/mutate.py <copy of app> S/r2/mutations-final.txt` (about eight minutes): 69 lines, all RED. Commit as fix(261223-rsk): a kept draft is judged, and a pen opened, on the store's records.

**C. The whole check.** `npm --prefix app test`: 218 files, 7526 tests, none failed. Build `dist-after` and `plain-after` into S/r2. One at a time, each engine: this probe with PROBE_PLAIN, `PROBE PASS 317 checks` (about eight minutes); the mow probe 38; the 8u6 probe 67; the walks --pens 58 and --two-tabs 40. Two more random walks of your own seeds: --only=hostedWalk,plainBuild --seed=N, 14 checks each. app/dist's times unmoved.

**D. The inventory.** Add the three paragraphs of `inventory-fix.md` to Part A entries 1 and 11 and Part J entry 6. Commit as docs(261223-rsk): the inventory says a pen opens on the store's records. Add a "Fix round" section to the SUMMARY: the figures, the tests changed, the Rename bug closed, and the edges below.

### Accepted edges

- From press to focus in the pen, on a quiet machine: WebKit 17 ms against 11 on 40ca770e, Chrome 12 against 9. The opening reads all the page's records and draws them. Skipping the draw when nothing had changed was tried and was no faster.
- A pull that lands in the few milliseconds between an opening's read and the pen's registration leaves the pen on the records before it, as at any pen's opening before.
- Edit pressed with Rename open still leaves the page and the typed name, as today; so does a press that meets a kept Edit.
- A Rename form now also stays open across Save batch and Save as new version, where its text was lost before.
- A page left during a Save that never ends keeps the claim for as long as its tab lives.
