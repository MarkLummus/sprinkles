# What comes next, after the architecture reviews of 2026-12-24

For a fresh session. Read `COMPARISON.md` beside this file first; the evidence and the fault numbers are there. `71309cce` is live (deployed 2026-12-27).

## Resume here (updated 2026-12-27, after the deploy of step 6)

**2026-12-29: `a5ac71ff` is live** (Worker version a295b81c), the release before Phase 18: quicks 261227-l36, 261229-caf and 261229-cel, the policy page's corrections, the line for an older window, and History's Latest. A hotfix starts from it. Next: `/gsd-plan-phase 18`, after Mark's answer to `decide-tests-safe-clean-up`. What follows is the state before it.

`71309cce` is live and pushed (2026-12-27): steps 6 and 7 on top of Phase 17.1. A hotfix starts from it.

1. **Every browser needs Update** after this deploy: a window on an older build can still delete a draft that no longer fits (before a3867ada any kind; before 644c19e4 an Edit, by its Cancel), and before cd9df957 its Import still replaces newer work.
2. **The block on the iPad** is closed (`check-kept-draft-block-ipad`): passed in the iPad Simulator on the code of 17.1, 2026-12-26, which Mark accepted for this release; not run on his own iPad. `check-update-waits-for-rename-ipad` and `check-import-only-adds-ipad` passed on his iPad. Closed on the List: `bug-kept-draft-deleted-when-it-no-longer-fits` and `bug-kept-batch-deleted-after-import-elsewhere`.
3. **Two windows:** findings 2 and 3 of `261224-gjd-VERIFICATION.md` and both findings of `261224-ov8-VERIFICATION.md` go with step 5.
4. **Step 5 is live:** Phase 17.1, nine plans, in `.planning/phases/17.1-one-editing-window-per-browser/` (17.1-09-SUMMARY.md). Its two checks passed on Mark's iPad, 2026-12-26. The phase is not verified yet (`/gsd-verify-work 17.1`). 
   - **Answered by Mark, 2026-12-25:** the look of `17.1-02-name-form-with-row.png` is approved. The three small edits he said yes to after Fable's review of the final plans are made (2026-12-25): in plan 05 and the diff, `olderWindowHas` says no until this window's own mark is granted (two tests, red without it); plan 02's words on one Save; plan 09, the previous version goes back first if an iPad row fails.
   - Plan 03 onward: a held control pressed again while the notice stands does not move the focus to its words again unless the caller remounts it (17.1-01-SUMMARY.md).
   - Plan 03 left (17.1-03-SUMMARY.md): `press` calls flushSync, so it is for presses, never an effect; a notice that goes by itself while its words have the focus leaves the focus on the page body; nothing of the notice has been seen in a real browser before plan 04's probe.
   - Bishop's review of plan 03, 2026-12-25 (on `d6c041ae`, plain builds, WebKit and Chrome): nothing to stop a release of 01 to 03.
     - Fixed in `a83afd1d`: a Cancel on a new recipe that deleted nothing no longer says "Draft discarded." while a draft is kept (17.1-03-SUMMARY.md).
     - Accepted: a Cancel pressed as the 250 ms write is out, with the page reloaded within about 6 ms, can leave the draft (Chrome 20 of 24; before, 1 of 24). No words are lost.
     - Its two notes for plan 04 are settled there (17.1-04-SUMMARY.md): of two presses the last one opens, and focus goes to the button that opens the form.
   - The "old window" of the probes is now two builds: `05d33a42` (live; it has the place's code, takes it for nothing and carries no mark) and `cd9df957`. Scene `old` runs on both.
   - For Bishop at the end (plan 09), not tried in a browser: the refused order of two presses at the same moment, the back/forward cache and a hung window on the recipe page (plan 08 takes some of it), focus after a Record batch or a Correct is put away, and Clear beside another window (Vitest only).
   - **Step 6 is live, 2026-12-27** (`6db1d6d8`, Worker version b1d70841). Quicks 261226-tis, -tit, -tio, -tip, -tiq and 261227-1vp. Two checks wait on Mark: `check-closed-section-stays-closed-ipad` (it decides `bug-ipad-version-reopens-after-home-screen`: a page Safari loads again still opens every section) and `check-click-into-window-shows-change-mac`. Every window needs Update. Open for him: `bug-rename-words-lost-on-leaving`. Next: step 7 (his two answers, ESLint and the comment corrections), then Phase 18.
   - **Two fixes after it are live, 2026-12-27** (`550bc898`, Worker version 15c44ec1): 261227-c2o (links and Back are held while words are typed in Rename) and 261227-c2n (a tap checks for changes; iPadOS sends no focus with two apps in sight). Checks for Mark: `check-tap-brings-in-change-ipad`, `check-swipe-back-keeps-rename-words-ipad`.
   - **Step 7 is live, 2026-12-27** (`71309cce`, Worker version 5a774077): 261227-faf (ESLint: React hooks and unused code, a gate of deploy; all 36 effect findings read, no fault) and 261227-fag (the wrong comments corrected; `app/tests/comment-scan.test.js` holds each file's count of cited ids and line numbers, 2,201 in all). The two `CLAUDE.md` lines are in. 261227-ibz moved Vite to 8.2.6, React Router to 8.5.5, Wrangler to 4.171.0 and Vitest to 5.0.3 for security notes; four moderate ones are left in workbox-build and vite-plugin-pwa, whose only fix is an older major.
   - **After it: 261227-l36,** more ESLint rules from Mark's review of the configuration (correctness, the globals of each place, the project's boundaries) is built, 2026-12-27, not deployed; the app is the same but for three useless first values, so it goes out with Phase 18 and its release check.
   - Mark's List, 2026-12-26: `/marks-list` queues and starts nothing; `run` starts work. The step 6 bugs stand there as `work: queued`. Stages 1 and 2 of `.planning/notes/2026-12-26-marks-list-plan.md` are done, and two steps of stage 3 (simpler cards, the order); the rest waits for Mark's word.
   - Step 6: plan 02 may already have ended `bug-sync-lists-keep-old-name-other-window`; run its steps first. `bug-rename-close-drops-focus`: Save's half is ended by plan 05; Cancel still drops focus in both engines (17.1-05-SUMMARY.md).
   - Ask Mark before every push and deploy.
5. **The workflow review with Mark is half done:** see "The workflow review" below.

## Where it stands, 2026-12-24

- **Step 1 is live.** Quick 261224-b6q (a rename no longer blocks a kept Edit) and quick 261224-b6t (a next version keeps its parent). With them quick 261224-fkh (a save made as a check ends is sent). The app and the Worker must go out together.
- **Step 2 is approved** (boards `TR_*`, generator `threerules.py`). The new line on TR_Import part 3, whose change was kept, is not built: Mark dropped it on 2026-12-24 for names in Phase 18 (step 8).
- **Before each deploy:** `npm --prefix app run release-check` (about 40 minutes), which deploy requires. Any change under `app/` voids a pass.
- **Step 3, first part, is live:** quick 261224-gjd (Next version, Batch, Correct and Tasting drafts). Its two small fixes are quick 261224-ov8. Second part, quick 261224-r76: a kept Edit that no longer fits is read on the version's page; live. The third part goes to Phase 18.
- **For step 4's plan:** Import on a device that is behind could add a record that the central store holds in a newer state; "nothing unsent" does not rule it out (Sid, read, not run).

## Decided by Mark, 2026-12-24

1. **One editing window per browser; the others can read.** Other windows open, read, search and print as normal. A control that would change something says that Sprinkles is being edited in another window and offers "Use it here", which keeps the other window's draft and swaps the two. Mark took this over blocking the other windows. (`todo-one-editing-window`)
2. **Import adds what is missing and never replaces anything that exists.** It refuses while a draft is kept or changes are unsent. This replaces D-15 of 17-CONTEXT.md. (`todo-import-never-replaces`)

Facts he gave: he rarely renames; he corrects batches, usually only the newest of a recipe in development; he uses several browsers from habit and partly to test; he does not use two windows on purpose.

## Answered by Mark, 2026-12-24 (the first two are built)

- **Fix:** `bug-rename-blocks-kept-edit`, `bug-next-version-parent-changes-under-it` (with the rule batches already have, D-11), `bug-kept-draft-deleted-when-it-no-longer-fits` (never delete a draft unless he says so), `bug-failed-sync-says-will-try-again`, `bug-same-change-on-two-devices-taken-for-repeat` (with the work on sign-out)
- `decide-import-restore-old-backup`: leave it out for now; Import only adds.

He asked for the work to start in a fresh session, after a clear. Steps 1 and 2 below can then run side by side: step 1 changes `app/`, step 2 is Sid's and does not.

## Answered by Mark in chat, later on 2026-12-24

- `decide-window-press-nothing-open`: it just works. The notice shows only when a form is open in the other window (step 5).
- `decide-new-form-beside-old-draft`: no, discard the old draft first. One draft per version stands, and no second draft is stored (step 3). `TR_Draft` was drawn with the other choice recommended; Sid settles the board to this answer after Mark's look.
- `look-kept-draft-no-longer-fits`: approved. Step 3's design is settled, with the discard-first rule.
- `look-one-editing-window`: the words become "Sprinkles is being used in another window.", to match Use it here. No other change asked for.
- `look-import-only-adds`: a refused Import takes the maker to This device, which lists everything in the way, also when it is one thing only.
- The Edit page's refusal (`EDIT_CHANGED`) becomes "This version has changed and can no longer be edited."; the words stay, and the block for a draft that no longer fits shows them at the next opening (step 3).
- `bug-save-as-check-ends-waits`: fix, before the release check first runs (quick 261224-fkh).
- `decide-words-change-shows-once-you-save`: Sid rewords the three lines with the one editing window.
- `decide-correct-merge-by-part-or-field`: by part, as it works now.
- Fix: `bug-rename-form-can-reopen-with-old-name` and `bug-edit-drops-typed-rename` (step 6), `bug-kept-batch-deleted-after-import-elsewhere` (step 3).
- Defer: `bug-kept-next-version-overwrites-newer-version`, retested as part of step 4; `bug-parent-shows-other-change-after-cut-check`; `bug-own-save-listed-as-late-edit`.

## Answered by Mark in chat, 2026-12-25

- Import adds a batch also when its version on this device has changed since the batch was made. The batch keeps its own copy of the recipe inside; its page shows the version as it is here, and the version is locked by it, as by any batch (quick 261225-041, plan 02).

## Waiting on Mark

- `check-tap-brings-in-change-ipad`, `check-swipe-back-keeps-rename-words-ipad`, `check-click-into-window-shows-change-mac` (at the Mac); `bug-arriving-change-replaces-held-link-sentence`

Do not fix a bug before he has answered its row.

## Proposed order (each step leaves main fit to deploy)

1. **The two faults he can meet in ordinary use:** `bug-rename-blocks-kept-edit` and `bug-next-version-parent-changes-under-it`. Full process: they touch drafts and the merge rules. The second extends D-11 from batches to child versions, in the domain and Worker copies of merge.js alike.
2. **Sid, one round:** the reading window's words and the swap; Import's refusal and its result ("added", "already here"); a kept draft that no longer fits. Start from the approved boards OD_Draft and OD_Other. "This version is open in another tab" is superseded where the new rule covers it.
3. **No draft is deleted unless the maker says so.** With `bug-kept-batch-deleted-after-import-elsewhere`.
4. **Import only adds.** Checked inside the import's own transaction, not on the page alone. Then run the steps of `bug-kept-next-version-overwrites-newer-version` again: it closes if they no longer reach the fault. With it, decided by Mark on 2026-12-24: This device always lists this browser's own kept drafts, not only after a refused Import (board `TR_Drafts`, approved with part 3 as drawn: the draft's own row says that a change waits for it, and "Not shown yet" stays only for a change held by a form with no draft; other browsers join in Phase 18). Reopening a kept form seems to rewrite its `updatedAt` (Sid, read, not run), so the build must keep the old time for "Last typed" to be true.
5. **One editing window.** Probably a small phase of its own (17.1), since it is a new gate: a lock held by the editing window, the swap, a frozen window, an old build in another tab, and no Web Locks on the LAN preview. Reading windows refresh when they come back into view. Land the gate first, and delete the cross-window code it makes unnecessary in a later step. With it `bug-batch-misses-scale-imported-elsewhere`: a window reads the scales and problems again when it comes back into view.
6. **The small fixes still needed after step 5:** `bug-ipad-version-reopens-after-home-screen` (Mark: a section he closed stays closed, so turning the iPad no longer resets it; the cause is unverified, so reproduce the Home Screen trip first, for example in the iOS Simulator), `bug-rename-form-can-reopen-with-old-name`, `bug-edit-drops-typed-rename`, `bug-rename-close-drops-focus`, `bug-sync-set-aside-version-has-no-name`, `bug-sync-send-now-says-no-connection-after-sending`, `bug-sync-offline-clear-not-tried-again`, `bug-sync-lists-keep-old-name-other-window`, the check on window focus (`decide-sync-check-on-window-focus`, yes) and `bug-failed-sync-says-will-try-again`. Proposed for this step, Mark has not answered: fault 12 of `COMPARISON.md`, a stop between Save and the removal of the draft, which had no step. Check first whether step 5 has already closed `bug-sync-both-windows-pen-keeps-change-held`, `bug-sync-save-waits-when-other-tab-run-ends-quiet`, `bug-sync-save-then-close-window-waits` and `bug-sync-cleared-row-drops-focus`.
7. **ESLint, then the comment check and the comment corrections.** Trialled and sized in the session of 2026-12-23; put to Mark again on 2026-12-26 as two questions, neither answered yet:
   - ESLint with two sets of rules, React hooks and unused code, no style rules, run before each deploy: three development packages, 42 findings on the code of 2026-12-23 (23 effects to read by hand), 103 of 117 `eslint-disable` comments to delete.
   - Comments: correct the ones found wrong (first `mocha.js:10` and six files like it, `tokens.css:277`, `penDraft.js:189`, the head of `sync.js`); a rule in `CLAUDE.md` (why, three lines at most, no line numbers, counts or plan history); a scan test in the suite that fails when a file gains line numbers or plan ids in its comments.
8. **Phase 18, sign-out.** Its discussion must take in: an owner on every device copy and in every answer from the store; the server checking that owner; a separate local database for each person; a count of unsent work that includes clears, refused records and kept drafts, and never reads zero when it could not be read; what happens to kept drafts at sign-out and at the next sign-in; and a random key for each change (`bug-same-change-on-two-devices-taken-for-repeat`). The sign-out board exists: `.planning/sketches/021-sync-in-the-bar/sign-out.html`. A draft whose version is not in a first copy is kept, and Phase 18 settles where it is read (`decide-first-copy-keeps-drafts`; it replaces that part of D-04 in 16-CONTEXT.md).
   Also, decided by Mark on 2026-12-24 (`todo-name-browser-and-device`): each browser gets a random id of its own, kept with its copy, and every change and kept copy says which browser and kind of device it came from, so that To look at can say "The change from Safari on iPad was kept; the one from Chrome on Mac is saved as a copy." The browser and the kind of device are guessed from what the browser says; the exact device is never known; a name the maker gives is open. A Home Screen app, a Private tab and a browser whose data was cleared each count as a new one. Mark's purpose (2026-12-24): "for changes and resolving problems, it will help if we have device and browser to direct the user". So every message about a change or a problem that another browser holds names that browser and says what to do there. Mark also wants the open drafts shown on This device by browser and device: each browser reports the kind, recipe, version and time of its kept drafts, never the words, so another browser's list is as of its last check. It changes the server, its database and the policy page. It also corrects today's "The last change was kept": the store keeps the change sent last, which can be the one typed first.

Left until after v2.1: a stored list of changes to send, ending the hold behind open forms, saved versions that never change (try Edit as a new version that takes the old one's place), and drafts that travel (`todo-drafts-travel-between-devices`).

## The workflow review

Its text: `/Users/mark/Documents/projects/sprinkles-reviews/CLAUDE-md-workflow-review.md`, outside the repository at Mark's word. The list below was completed against it on 2026-12-24, at his word. It holds up no step above.

**Decided and built:** the risk table, the release check that deploy requires, and the principle that a program enforces what a program can check and the prose rule goes.

**Still to do, one decision at a time with Mark, in this order:**

1. The cause of the repeated checks in the long queue of 2026-12-23: found on 2026-12-24, from the session records. No repeat found a fault that the first run had missed. Two causes, both still in force, and neither is in `CLAUDE.md`: the orchestrator's prompts had the planner build and prove each change and the executor prove it all again (about 2 hours of browser runs and 50 minutes of mutation runs), and `.claude/agents/bishop.md:18` tells Bishop to rerun the tests and probes himself, against the risk table. Bishop's serious findings all came from probes he wrote himself. Accepted by Mark on 2026-12-24 and written down: one proof per change (`CLAUDE.md`, Process by risk), and Bishop reads the saved output and tries only what has not been tried (`.claude/agents/bishop.md`).
2. One job-check command: tests and both builds.
3. Done 2026-12-26: a hook refuses a badly formed row (`.claude/hooks/check-list-row.mjs`, 37 tests; it blocked a live write and let a good one through; all 77 open rows Claude wrote pass its rules).
4. Done 2026-12-26: the List's details are in `.claude/skills/marks-list/references/rows.md`; `CLAUDE.md` keeps the short rules.
5. Done 2026-12-26, with Mark's adjustments: the shorter `CLAUDE.md`, one GSD rule in the three files, and `.claude/CLAUDE.md` without GSD markers, so the generator leaves it alone. The stale lines under it are not all corrected. What it asked for:
   - one rule on Fast, Quick and what GSD covers, the same in `CLAUDE.md`, `.claude/CLAUDE.md` and `.claude/output-styles/sarge.md`;
   - the stale lines corrected at their sources, so that GSD does not bring them back: `.planning/PROJECT.md:134` (mapping waits for real code), "No project skills found" in `.claude/CLAUDE.md` (there are six), and `.planning/codebase/CONVENTIONS.md:6` (`db.js` imports `idb`, not the repository). Try the generator on a scratch copy first.
6. Shorter replies: done 2026-12-24, in `.claude/output-styles/sarge.md`. They stayed long; since 2026-12-26 there are word limits by kind of reply, fewer reports, and a hook that measures and only warns (`.claude/hooks/reply-length.mjs`).
7. Automatic checks for the code rules on storage, network, domain imports and notes shown as text. Only where no existing test covers the rule, and with ESLint (step 7 of the order above), which still needs Mark's yes.
8. A command that builds and serves the preview for the iPad. Small, not urgent.

**Declined by Mark, 2026-12-24:** a command that picks tests from the diff (the risk table asks for the full suite), and formal measuring of jobs before and after (the time limits show a slow one).

## Working notes

- Process by risk: the table in `CLAUDE.md`, accepted by Mark on 2026-12-24. Steps 3, 4, 5 and 8 are high risk.
- One executor at a time in these files. A nested orchestrator's run can end while its executor still works: watch for the SUMMARY file and `git log`.
- `architecture-review/` in the repo root is Astra's review and follow-up, run by Mark; committed 2026-12-24 at his word.
- Outside reviewers were run with `opencode run --model <id>#high --format json`, one throwaway worktree each; `--session <id>` continues the same conversation.
