---
phase: quick-261229-cel
plan: 01
quick_id: 261229-cel
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/store/repository.js
  - app/src/store/repository.test.js
  - app/src/store/db.js
  - app/src/store/db.test.js
  - app/src/main.jsx
  - app/src/ui/useKeptDraft.js
  - app/src/ui/useKeptDraft.store.test.jsx
  - app/src/ui/useBatchRecording.js
  - app/src/ui/useVersionPen.js
  - app/src/ui/RecipePage.jsx
  - app/src/ui/RecipePage.place.test.jsx
  - app/src/ui/RecipePage.oneDraft.test.jsx
  - app/src/ui/RecipePage.drafts.test.jsx
  - app/src/ui/RecipePage.staleBatchPen.test.jsx
  - app/src/ui/RecipePage.perStep.test.jsx
  - app/src/ui/RecipePage.shell.test.js
  - app/src/ui/CreationPage.jsx
  - app/src/ui/CreationPage.place.test.jsx
  - app/src/ui/shellUpdate.js
  - app/src/ui/Shell.update.test.jsx
  - .planning/quick/261229-cel-a-window-that-steps-aside-for-a-newer-da/261229-cel-probe.mjs
  - .planning/quick/261229-cel-a-window-that-steps-aside-for-a-newer-da/261229-cel-bfcache.mjs
  - .planning/quick/261229-cel-a-window-that-steps-aside-for-a-newer-da/261229-cel-bfcache.swift
  - .planning/state-machines/INVENTORY.md
autonomous: true
requirements: [bug-save-during-database-upgrade-keeps-draft, bug-other-tab-upgrade-discards-form-text]
estimate:
  tokens: 70000
  raw_tokens: 70000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "A Save of a batch, a correction, a next version, a Save over and an Edit writes the record and removes that form's draft in one transaction. If nothing after it lands, no draft is left."
    - "Words typed before Save is pressed are in the store before the Save runs. A Save that fails leaves them there and leaves the record as it was."
    - "Words typed after Save was pressed are still kept as a draft when the Save fails or is aborted, and when the form is put away, whether that Save then lands or fails."
    - "Only the draft this form left in the store is removed. Words another window has written there since stay."
    - "While Rename or New recipe holds typed text, or that form's Save or Start is out, a window on this build does not step aside for a newer database, however long that takes, and its Save works."
    - "Saved, cancelled or cleared, it steps aside at once, and the newer window opens."
    - "A typed Rename that goes along to another address of its recipe holds all the way."
    - "No form, an untouched form, a closed form and a page that has left the site, WebKit's back/forward cache included, hold the newer window no longer than today."
    - "No new words on screen, no change of a stored record's shape, DB_VERSION stays 12."
  artifacts:
    - path: app/src/store/repository.js
      provides: "endOwnDraft, used by saveBatch, createVersion, saveVersion and saveFirstVersionOver"
      contains: "async function endOwnDraft"
    - path: app/src/ui/useKeptDraft.js
      provides: "endWith, the draft writer's half of a pen's Save"
      contains: "function endWith"
    - path: app/src/store/db.js
      provides: "a step aside that waits while a form holds"
      contains: "held"
    - path: app/src/ui/shellUpdate.js
      provides: "updateFreed, a promise for the end of the last hold"
      contains: "export function updateFreed"
  key_links:
    - from: app/src/ui/useBatchRecording.js
      to: app/src/store/repository.js
      via: "endWith hands saveBatch the draft that the writer left in the store"
    - from: app/src/ui/useVersionPen.js
      to: app/src/store/repository.js
      via: "endWith hands createVersion and saveVersion the same"
    - from: app/src/main.jsx
      to: app/src/store/db.js
      via: "repository.beforeStepAside(flushAllKeptDrafts, updateFreed)"
    - from: app/src/ui/RecipePage.jsx
      to: app/src/ui/shellUpdate.js
      via: "useHoldUpdate while the page that a typed Rename has come along to is still reading"
---

<objective>
A window that steps aside for a newer database loses no typed text and leaves no second draft.

Purpose: Phase 18's first release raises DB_VERSION. Both faults happen in the window still on the build before it, so the fix must be live before that release.

Output: the Save and the end of its draft in one transaction; a step aside that waits for typed text; tests; a browser probe; the inventory brought up to date.

Risk: **high** (drafts and saving). One independent review on Opus and one recheck. Bishop after the build, on what has not been tried.
</objective>

<execution_context>
@~/.claude/gsd-core/workflows/execute-plan.md
@~/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.claude/CLAUDE.md
@app/src/store/db.js
@app/src/ui/shellUpdate.js

**Fault 1, the approach.**

- The store gets one helper, `endOwnDraft(tx, draft)`. It deletes the draft only when the stored one is `sameRecord` with the one it is given. Four Saves call it inside their own transaction.
- The page must know which draft is its own. The writer does: `storedRef`. `endWith(save)` writes the newest words first (`flushInTime`), then calls `save(storedRef.current)`. Nothing else about the writer changes: it goes on keeping what is typed while the Save is out, as the live build does. A draft write that comes after the Save's transaction finds the old draft gone and stores the new words.
- The pens still call `discardDraft()` after a Save that lands with its form still there. It trims the page's list, and drops what was typed meanwhile (see what cannot be helped). For the draft the Save took, its delete finds nothing or fails; neither matters any more.
- The flush that the page registers starts its write at once and answers once the Save under way has ended. So a step aside and Update wait for that Save, within their own limits.
- The first version of this plan stopped all draft writing while a Save was out. The review showed, and the planner saw again, that this lost words the live build keeps, while the page said "Your draft is kept."

**Decision 1 and the Edit.** `saveFirstVersionOver` already deletes in its own transaction, but it takes any edit draft on the version. It now takes only its own. Another window's changed words then stay, and the version's page shows them as a draft that no longer fits. `createRecipeWithVersion` is left alone: after it, a create draft under that id could never be saved again.

**Fault 2, the approach.** The holds that Update reads (`useHoldUpdate`) are the rule, so the step aside reads the same set. After the flush, `blocking` asks `held()`. With a hold it waits for the promise, then flushes and asks again. The 2 s limit still bounds each flush; it does not bound a hold.

**Two holes the trial found. Both must be closed.**

1. A typed Rename goes along when the maker opens another address of the recipe. While that page reads, no form is drawn, so nothing held and the newer window came in: the words were lost in both engines. The page now holds for the form while it reads.
2. Safari's WebKit keeps a page that left the site while the newer window waited, with its connection open. The newer window then waited for good. The held window now closes its connection on `pagehide`. On Back the page still shows its words, as it does today.

**Tried while planning** on a copy of `app/` at 046dc7e2, with 261229-caf in it. The diff is `/private/tmp/claude-501/s/005487959964/scratchpad/cel-plan/trial2.diff`; `git apply` from the root still takes it at 8bdc5432. It has no tests and its comments are not finished. It is a guide for after the red run; this plan is complete without it. The older `trial.diff` beside it is not to be used.

| Case | WebKit and Chrome, two windows | Before | After |
|---|---|---|---|
| Rename typed, newer window opens | words kept 3.5 s, "Close other Sprinkles tabs to finish updating." in the newer | lost | kept |
| Then Save, Cancel or clear | newer window opens at once (5 to 30 ms in Chrome); the saved name is stored | | works |
| New recipe typed, then Start | the draft is kept and the editor opens on it in the new build | lost | works |
| Rename typed, then another address | | lost | kept |
| No form, untouched Rename, closed Rename | newer opens in about 60 ms | same | same |
| Save batch pressed as the newer window asks | drafts left | 1 | 0 |
| Words typed after the press, the window hangs, another window presses Use it here, the Save lands | the page says "Your draft is kept." | the words are a draft | same |
| Save out for 1.2 s as the newer window asks | one batch; no draft is left | | works |
| Typed, then left for another site (Safari's WebKit, real cache) | newer opens in under 100 ms | same | same |

- The full suite with the change and no test altered: 9 existing tests fail, each on the arguments of a Save, on a caller that names no draft, or on the draft written just before the Save. Task 1 lists them.
- Five page tests of fault 1 (the four pens' Saves with the later delete failing, and a form put away while its Save is out) fail on today's code and pass with the change.
- Seven page tests on words typed around a Save, over the real repository: all pass with the change. On today's code only the one of fault 1 fails (nothing typed after the press, form put away, Save lands). They are in `/private/tmp/claude-501/s/005487959964/scratchpad/cel-plan/ZProof.keep`, in its last describe.

**What still cannot be helped.** Put these in the SUMMARY.

- **A window the iPad has put to sleep.** It runs no code, so it can neither step aside nor say that it holds text. The newer window waits until that window wakes or is closed. That is so today, with or without text. While it waits it shows "Opening your recipes…" and not the line about other tabs, because the browser reports the block only once the sleeping page has taken the event (seen with a stopped WebKit page). What changes: on waking with typed text, the window keeps the text and the newer one goes on waiting; today it reloads and the text is gone. If the iPad throws the sleeping tab away, the text goes with it, as today. A better line belongs to the newer build, so to Phase 18.
- **Words typed after Save was pressed, when that Save lands and the form is still there.** The form closes and those words go, as today. Keeping them would bring back a draft that also holds every word of the saved batch, and a second Save would make the second batch this plan is to prevent. The cure would be a form that takes no typing while its Save is out, as the Edit page has. That changes behaviour, so it is Mark's to decide.
- **A page that closes while its Save waits behind a busy store.** What was typed before the press is kept, what was typed after it is not. Tried: the live build does the same in both engines.
- **A typed Rename that Safari brings back with Back** after the newer window has opened. Its words are on screen, but its Save cannot work, since the connection is closed: "Couldn’t save the name. Try again." A reload ends it. The live build does the same when the page left before the newer window opened.
- **The window that holds says nothing.** Only the newer one does, and it asks to close the other tabs, where the typed words are. A sentence in the holding window is a point for Phase 18.
- **A third window.** While one window holds, any other window that opens, or that has just stepped aside, reads "Opening your recipes…" until the hold ends. Then all of them open on the new build (tried).
- **New recipe in a window narrower than 724** draws no form but keeps its typed name, so it holds. Widening the window brings the form back; closing the tab ends it.
- **A pen whose draft the store refuses to write** still steps aside, as today.
- **The same words saved twice** stays possible in one case: the place is taken while a Save is out, the form is opened again before that Save ends, and Save is pressed with nothing changed.

**261229-caf has landed** (029b06b4 to ceaeccf4, and 65fa7e29). It changed other functions of `repository.js` and other entries of `INVENTORY.md`. This plan does not touch `app/src/central/sync.js`.

**Environment.** Commit by explicit path. A designer agent writes in `.planning/sketches` and `.planning/canvas-generators`: leave both alone. No push, no deploy, no `release-check`. Scratch builds go under `/private/tmp/claude-501/s/005487959964/scratchpad/cel/`, never `app/dist`. Other Vite previews are running; do not stop them. Commit messages are plain English and end with the Co-Authored-By line of the model that makes them and the session's `Claude-Session` line.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: A Save ends its draft in the same write</name>
  <files>app/src/store/repository.js, app/src/store/repository.test.js, app/src/ui/useKeptDraft.js, app/src/ui/useKeptDraft.store.test.jsx, app/src/ui/useBatchRecording.js, app/src/ui/useVersionPen.js, app/src/ui/RecipePage.jsx, app/src/ui/RecipePage.place.test.jsx, app/src/ui/CreationPage.jsx, app/src/ui/CreationPage.place.test.jsx, app/src/ui/RecipePage.drafts.test.jsx, app/src/ui/RecipePage.staleBatchPen.test.jsx, app/src/ui/RecipePage.perStep.test.jsx, app/src/ui/RecipePage.shell.test.js</files>
  <read_first>
    - app/src/store/repository.js: putVersionChecked, inTransaction, saveVersion, createVersion, createRecipeWithVersion, saveFirstVersionOver, saveBatch, deleteDraft
    - app/src/ui/useKeptDraft.js: useDraftWriter, whole
    - app/src/ui/RecipePage.place.test.jsx: `gate`, `theft`, and the describe "a Save that ends after its form was put away, with the form open again"
    - app/src/ui/CreationPage.jsx: handleSave
  </read_first>
  <behavior>
    RecipePage.place.test.jsx (the real repository), a new describe:
    - For a new batch, a Correct, Save as new version and Save over this version: type, wait until the draft is written, make the next `deleteDraft` fail, press Save. The record is stored once and no draft is left.
    - Save as new version held, the form put away for another window, the Save let through: no draft is left.
    - Words typed after the press, for Save batch: the form put away and the Save then landing, failing or aborted by the store; the form left standing and the Save failing or aborted. Each time those words are the stored draft, and the batches number one more only when the Save landed. For "landing", hold the store itself with a transaction on batches taken before the press, not a gate, so that the draft's write queues behind the Save's.
    - Save pressed within 250 ms of typing: with the Save out, the typed words are already in the store, also after a `pagehide`. The place then taken and the Save failing: they are still there.
    - Typed after the press, the Save lands, the form still there: one batch, no draft, the form closed (as today).
    - guard: the existing "with the form open again" cases pass unedited. A draft typed since stays.
    These, beyond the first two groups, guard what the live build does. Name them as guards: they pass before the change. Those with the form put away, and those pressed within 250 ms, failed on this plan's first version.

    repository.test.js:
    - For saveBatch (new, and with `expected`), createVersion and saveVersion: with `draft` equal to the stored draft, both the record and the removal are there after one call, and the draft listeners are told once.
    - With a stored draft that differs in one leaf, or with no `draft` given: the record is written, the draft stays, the draft listeners are not told.
    - A Save that is refused or fails (VersionChangedError, SheetCodeError, a batch the store cannot clone) leaves the draft and the record as they were.
    - saveBatch with `expected` whose merge takes nothing: no batch is written, no store listener is told, the draft goes.
    - Two Saves naming the same draft, started together: both records are written, the draft is gone, nothing rejects.
    - saveFirstVersionOver: its own edit draft goes; one changed since stays, with `{ saved: true }`.

    useKeptDraft.store.test.jsx, for a writer of the family 'pen' (a small harness over `useDraftWriter`; the last case needs `useKeptDraft` with a `savingRef`):
    - endWith called while a draft write is out, and with a key typed inside the debounce: the save is called after the write, and is given the record it stored. With nothing kept it is given null.
    - A draft write that is refused: the save still runs, with the record stored before it.
    - flushAllKeptDrafts with a Save out (`savingRef`): the waiting words are written at once, and the answer comes only when the Save has ended.

    CreationPage.place.test.jsx: an Edit whose draft another window has changed since. Save over this version succeeds and that draft stays.
  </behavior>
  <action>
    Write the tests first, run them, and see each new one fail for its own reason. The guards, the refused and failed Saves, and "no draft given" pass already. Commit them as `test(261229-cel)`.

    In repository.js:
    1. Add `endOwnDraft(tx, draft)` beside putVersionChecked. Null does nothing and answers false. Otherwise read the drafts row under `draft.versionId`, delete it only when it is sameRecord with `draft`, and answer whether it did.
    2. putVersionChecked takes `{ expected = null, draft = null }`, opens batches and drafts only when it needs them, calls the helper after queueing the put, and answers the helper's answer. createVersion takes a second argument `{ draft }`, and saveVersion takes `draft` beside `expected`. Each calls draftSavedHere after savedHere when a draft went.
    3. saveBatch takes `draft` beside `expected`. Drop its separate path for no `expected`: the one inTransaction covers batches, syncMeta and drafts, and puts the batch as it is when there is no `expected`. The removal must not count as a written batch, so keep it out of `queued`. It still resolves the batch's id.
    4. saveFirstVersionOver takes `draft` and removes only that one. Its 'draft-held' check still reads whatever is stored.
    Correct the sentences in the comments above putVersionChecked, saveBatch and saveFirstVersionOver that this makes untrue.

    In useKeptDraft.js:
    1. In useDraftWriter add and export `endWith(save)`: flushInTime(), then `save(storedRef.current)`. It answers the save's promise. endDraft, resumeDraft, discardDraft and putAwayDraft stay as they are; the editors use the first two, the pens do not.
    2. The entry that useKeptDraft registers in keptWriters: its `flush` calls flushInTime() at once and answers that result after `savingRef.current` has settled. The pagehide, visibility and unmount flushes stay as they are.

    In useBatchRecording.js and useVersionPen.js take `endWith` as a parameter and wrap the four Saves with it, in place of the `Promise.resolve().then(...)` they start with. `saving` stays the whole chain, assigned to savingRef in the same task as the press. RecipePage.jsx passes `draftWriter.endWith` to both.

    In CreationPage.jsx's Edit branch only: just before saveFirstVersionOver, await `writer.inflightRef.current`, then pass `draft: writer.storedRef.current`.

    Existing tests that must change, and no others: three in RecipePage.staleBatchPen.test.jsx and one in RecipePage.perStep.test.jsx (the Save's options now carry `draft`), and the new-batch case beside those three; the two saveBatch markers in RecipePage.shell.test.js; the first case of saveFirstVersionOver in repository.test.js, which must hand over its draft; and two in RecipePage.drafts.test.jsx, "Save batch writes the batch once and deletes the draft, and nothing writes it back" and "Save batch on a restored Correct draft…", where a draft restored a moment ago is now written once before the Save: assert that no saveDraft call comes after the saveBatch call. If any other test fails, find out why before touching it.

    Comments: why only, three lines at most, no line numbers and no ids.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/store/repository.test.js src/store/sync-apply.test.js src/store/kept-drafts.test.js src/ui/useKeptDraft src/ui/RecipePage src/ui/CreationPage src/ui/EditFlow.test.jsx src/ui/EditRoute</automated>
  </verify>
  <done>Every case above passes, the listed existing tests are the only ones edited, and the red run's failures are named in the SUMMARY. Committed as `fix(261229-cel)`.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: A window with typed text waits before it steps aside</name>
  <files>app/src/store/db.js, app/src/store/db.test.js, app/src/store/repository.js, app/src/store/repository.test.js, app/src/main.jsx, app/src/ui/shellUpdate.js, app/src/ui/Shell.update.test.jsx, app/src/ui/RecipePage.jsx, app/src/ui/RecipePage.oneDraft.test.jsx</files>
  <read_first>
    - app/src/store/db.test.js: the describe on openStore with another tab, the bound on the wait included
    - app/src/ui/Shell.update.test.jsx: the describe "Rename and New recipe beside a waiting build, over the real forms"
    - app/src/ui/RecipePage.oneDraft.test.jsx: "moves to another address, and the form goes along"
    - app/src/ui/RecipePage.jsx: renameHolds, the leaveRef effect and the early returns
  </read_first>
  <behavior>
    db.test.js:
    - While `held` gives a pending promise the newer open waits, also past STEP_ASIDE_MS (faked timers), and a write through the old connection still commits.
    - The promise settles and `held` gives null: the flush has run again, the connection closes, one reload, the newer open resolves.
    - The promise settles but `held` gives another: it goes on waiting.
    - `pagehide` while held: the connection closes and nothing reloads.
    - guard: every existing case passes unedited. With no `held` it steps aside as today, and leaves no timer.

    repository.test.js, "stepping aside for a newer database version": the second hook given to beforeStepAside is asked after the first has answered. With none given it steps aside as today.

    Shell.update.test.jsx, over the real forms: updateFreed() is null with no form, with an untouched Rename, and with New recipe open and empty. With a typed name in either it is a promise that settles on Cancel, on clearing the text, and once the Save or the Start has landed, not before.

    RecipePage.oneDraft.test.jsx: Rename typed, a move to another address of the recipe with that page's read held. updateHeldLine() is not null at any moment between, and is null after Cancel there.
  </behavior>
  <action>
    Write the tests first, see them fail, commit them as `test(261229-cel)`.

    shellUpdate.js: export `updateFreed()`. It is null when no hold stands, else a promise that settles when the last hold goes. The cleanup in useHoldUpdate settles the waiting promises when the set is empty. The one who waits must look again, since a hold may be put back in the same commit.

    db.js: openStore takes `held`, by default a function that answers null. `blocking` becomes async and loops: the flush raced against STEP_ASIDE_MS as now, then `held()` with nothing awaited between, and on a promise one `pagehide` listener that closes the connection (optional chaining on addEventListener, since Node has none), then the wait, then round again. With null: close and reload, as now. Rewrite the comment above it in at most three lines for each part: why it waits, why each flush is bounded, why pagehide closes.

    repository.js: `beforeStepAside(hook, held)` fills a second slot that openStore reads. main.jsx passes updateFreed beside flushAllKeptDrafts and its comment says so.

    RecipePage.jsx: while the version is still being read, and not after a failed read, hold with useHoldUpdate and renameUpdateBlockedStatus when `renameFormRef.current` belongs to this recipe and is `changed`. It stands above the early returns. The band's own hold takes over in the commit that draws it.

    No new sentence anywhere. If one seems needed, stop and say which.
  </action>
  <verify>
    <automated>npm --prefix app test -- src/store/db.test.js src/store/repository.test.js src/ui/Shell.update.test.jsx src/ui/RecipePage src/ui/RecipeBand.test.jsx src/ui/NotebookPlace.test.jsx tests/db-upgrade-12.test.js</automated>
  </verify>
  <done>Every case above passes and no existing test was edited. `export const DB_VERSION = 12;` is unchanged. Committed as `fix(261229-cel)`.</done>
</task>

<task type="auto">
  <name>Task 3: Two real windows, the full proof, and the records</name>
  <files>.planning/quick/261229-cel-a-window-that-steps-aside-for-a-newer-da/261229-cel-probe.mjs, .planning/quick/261229-cel-a-window-that-steps-aside-for-a-newer-da/261229-cel-bfcache.mjs, .planning/quick/261229-cel-a-window-that-steps-aside-for-a-newer-da/261229-cel-bfcache.swift, .planning/state-machines/INVENTORY.md</files>
  <read_first>
    - /private/tmp/claude-501/s/005487959964/scratchpad/cel-plan/probe.mjs, bf.mjs and bf.swift (the planner's trials), and /private/tmp/claude-501/s/005487959964/scratchpad/cel-review/probeS.mjs (the reviewer's)
    - .planning/quick/261207-dot-bug-other-tab-reloads-on-database-upgrade-when-another-tab-o/261207-dot-step-aside.mjs, buildNewer
    - .planning/phases/17.1-one-editing-window-per-browser/17.1-bfcache.mjs
  </read_first>
  <precondition>Tasks 1 and 2 are committed.</precondition>
  <action>
    Make the trials into the two scripts of this folder. PROBE_DIST names the build under test, an absolute path and never app/dist. The newer build is made from a scratch copy of app/ with DB_VERSION one higher and a marker, as buildNewer does. Use the plain build: the step aside is the same code in both.

    261229-cel-probe.mjs, in Playwright WebKit and the installed Chrome, each a check:
    - Rename typed: after 3.5 s the old window still has its words and the newer one shows "Close other Sprinkles tabs to finish updating.". Then Save, Cancel and clearing, one scene each: the newer opens within 1.5 s, the old one is on the new build, the stored name is right.
    - Rename typed, then a batch's own address: still held, the form there with its words.
    - New recipe typed, then Start: the draft is stored and the editor opens on it.
    - No form, an untouched Rename and a closed Rename: the newer opens within 1.5 s. The same in Chrome for a hidden old window, told so by CDP or by a tab in front of it.
    - Save batch, and Save as new version, pressed inside the versionchange event with the draft already written: one record more, no draft, and no pen opens by itself.
    - Words typed after Save batch is pressed, with the store busy, the window hung and Use it here pressed in another window of the same build: one batch more, the notice, and those words as the draft (probeS.mjs, its first scene).
    - Typed, then gone to another site before the newer opens, and while it waits: the newer opens within 1.5 s.
    It ends "PROBE PASS n checks" (exit 0) or "PROBE FAIL m lines, n passed" (exit 1).

    261229-cel-bfcache.mjs and .swift: the last scene in the Mac's own WebKit, with its real back/forward cache, plus an untouched form. After Back a typed form still shows its words. The same last line and exit codes. Remove the compiled program at the end.

    Run both once on a build of the commit before Task 1, to see the lines of the two faults fail, and note which.

    Then the full proof, once, on the committed code: the full suite, lint, a build, and both scripts. Save the output and the commit's hash to 261229-cel-proof.txt in this folder. Redirect to the file and read the exit codes; do not pipe the runs. Run it again only if the code changes.

    Neither script goes on the release list: each needs a second build with a raised database version, and Vitest holds the rules on every run. Phase 18 raises the version, so its plans run both scripts against the live build and its own. For that, PROBE_NEWER may name a ready newer build; without it the script makes one. Say this in the SUMMARY and in the head of each script.

    INVENTORY.md, one dated addition each, in its own style: the DB open/upgrade line (blocking waits for the holds; pagehide closes), batch save and version save (the draft ends in the Save's transaction), the kept draft writer (endWith; the registered flush waits for a pen's Save), and Holds on Update (a third holder, the page reading for a form that came along; a third reader, the step aside).

    Leave no server, browser or probe process of yours running.
  </action>
  <verify>
    <automated>tail -n 1 .planning/quick/261229-cel-a-window-that-steps-aside-for-a-newer-da/261229-cel-proof.txt && npm --prefix app test && npm --prefix app run lint</automated>
  </verify>
  <done>Both scripts pass on the committed code and fail on the build before it for the two faults. The suite, lint and the build pass. The proof file, INVENTORY.md and the SUMMARY are committed.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| window to window, one browser | Two builds share one database; each may hold the other up |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-cel-01 | Tampering | endOwnDraft deletes another window's words | high | mitigate | sameRecord check inside the Save's transaction; store and page tests with a draft changed since |
| T-cel-02 | Denial of service | a window that never lets the newer one in | high | mitigate | only typed text holds; each flush stays bounded; pagehide closes the connection; probe and back/forward cache script |
| T-cel-SC | Tampering | package installs | low | accept | nothing is installed |
</threat_model>

<verification>
- Every must-have truth has a test or a probe line that fails on the commit before Task 1, or is named a guard.
- `git diff` of the commits touches neither `app/src/central/` nor `app/worker/`, and changes no user-facing string.
- The guards on words typed around a Save pass on the commit before Task 1 and after it.
- Bishop looks at what was not tried: Mac Safari, the iPad, and a Save under way when the newer window asks on the central build.
</verification>

<success_criteria>
- With this build live, a release that raises DB_VERSION costs no typed Rename, no new recipe's name and no second batch in a window that is awake.
- The two rows can be closed once this is deployed: `bug-save-during-database-upgrade-keeps-draft` and `bug-other-tab-upgrade-discards-form-text`.
</success_criteria>

<output>
Create `.planning/quick/261229-cel-a-window-that-steps-aside-for-a-newer-da/261229-cel-SUMMARY.md` when done. It says what still cannot be helped, the sleeping iPad window first.
</output>
