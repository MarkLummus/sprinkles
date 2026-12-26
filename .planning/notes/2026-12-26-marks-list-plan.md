---
date: "2026-12-26"
by: Claude
for: Mark's List, the answer to the external review of 2026-12-26
status: approved by Mark on 2026-12-26 (Fix only queues; the ideas and the v2.1 row go to Later; stage 1). Stage 1 is done: the rules, and the 37 row changes, read back on 2026-12-26. Stage 2 is done, 2026-12-26 (what was built is under Stages). Of stage 3 two steps are done, simpler cards and the order; the rest and stage 4 need his word
---

# Mark's List: what to change, and in what order

Read for this: the page's source (version 1793146106-0ead, 621 lines), rendered locally in WebKit with the live rows;
all 83 unfinished rows, read on 2026-12-26 at 14:26Z; the skill, `rows.md`, the row check and its tests. Not done:
the page on the iPad, and the review's own transcript study (I count 70 runs of `/marks-list` in 24 sessions; it says
68 in 24).

## What the live List shows

| | Count |
|---|---|
| Unfinished | 83: 32 open, 51 parked |
| Open and owned by Mark | 28 |
| of these, bugs he has already answered Fix | 14 (the review counted 15; one was fixed and closed on 2026-12-25) |
| feature ideas marked `needs: "answer"`, with questions for a design that nobody has started | 7 |
| a Run row that can't run before v2.1 closes | 1 |
| **that need him now** | **6: three iPad checks, two bugs, one decision** |
| Touched rows | 11, all parked; 4 of them hold an old Fix |
| Outstanding claims | 0 |

The page is 23,558 px tall on a 1366 by 1024 screen, about 23 screens, since every card in his two lanes opens by
itself. The 24 cards of "You answer" take 20,000 of them. The three checks come first, newest first, so "Import opens
the file chooser" stands above the check it tells him to do before it.

Reading the unfinished rows is about 136 KB; without the parked ones, 54 KB. `touched` and not parked, asked of the
server, is empty: the startup read can be that one query.

## The causes

1. **Nobody moves the owner.** The page writes `answer` and `touched`. The skill claims the row and replies, and its
   Fix route says nothing of `owner` when the fix waits. So an answered bug stays under "You answer".
2. **A parked answer stays loaded.** The skill leaves `touched` on a parked row and acts once it is unparked. For the
   four rows above, unparking to look would start work.
3. **`/marks-list` is told to run decided work at once** (step 4), and to list every open row with its links and every
   parked title (steps 6 and 7).
4. **`updatedAt` means "Mark changed something"** in the page and the skill. My `rows.md` of 2026-12-26 said to write
   it when closing; corrected the same day.
5. **Schedule is a ghost.** The page has no Schedule button; the skill, `rows.md` and the page's own comments still
   speak of one.
6. **The page reads the whole collection,** about 830 done rows with it, each time it opens.

## The review, point by point

| Section | My view |
|---|---|
| 3 Ownership | Agree, first |
| 4 Decide and run apart | Agree. Three forms, not eight |
| 5 Reporting | Agree, take its text nearly as written |
| 6 Reads | Agree. Two server filters and one local script |
| 7 Data model | Agree with the aim. `target` repeats `phase`: no. `workState` with eight states: no, one field with four |
| 8 Parking | Agree on the hazard. Review dates: not until a parked row has needed one |
| 9 Validator | All seven gaps are real; I ran them. The hook can't see the row before the change, so transitions are checked by the health script, not at each write |
| 10 Timestamps | Its first model is what the page does already. Keep it, write it down |
| 11 Health check | Agree, as a script. No command of its own |
| 12 Views | Agree. The page can be changed in place |
| 13 Guided checks | Agree with one at a time, dependencies and Passed / Failed / Can't test / Later. The table of nine properties per check: no. Device and set-up stay in words |
| 14 to 16 | Agree |
| 17 Order | Agree, in four stages rather than five |

Built already: single questions in chat, bugs always a row, short CLAUDE.md, details on demand, claims, versions,
the row check, the reply length rule.

## The smallest schema

Four fields are added. Every one may be missing, and old rows stay valid.

| Field | Values | Why nothing existing does it |
|---|---|---|
| `work` | `queued`, `working`, `built`, `live` | Only `reply` says it today, in prose. Missing on an approved row means approved and not scheduled |
| `blockedBy` | a list of row ids | "Do the other check first" is prose |
| `gate` | `before`, `after` | Whether a release waits for this row, or the row for the release. Missing: neither |
| `result` | `passed`, `failed`, `cant` | A pass is now "Done with an empty note" |

Timestamps: `createdAt`; `updatedAt`, Mark's last change that asks for something, written by the page alone after the
row is made; `handledAt`, claimed; `repliedAt`, answered; `resolvedAt`, closed. Correctness rests on row versions and
`touched`, not on comparing clocks. `inProgress` stays the short claim of one run and never means that work is going on.

## Transitions

| Event | Who writes it | owner / needs | Other fields |
|---|---|---|---|
| Bug filed | Claude | mark / answer | open |
| Mark picks Fix, or decides | the page (stage 3); until then `/marks-list` | claude / none | `touched` |
| He says it in chat | Claude, at once | the same | `answer`, `reply` |
| Answer processed | `/marks-list` | claude / none | `work: queued`, `phase`, `reply` |
| Work starts | `/marks-list run` | claude / none | `work: working` |
| Built and verified to its scope | Claude | claude / none | `done`, `work: built`, the commit in `reply` |
| A device must confirm it | Claude | mark / hands, on its own check row | `blockedBy`, `gate` |
| Deployed | Claude, after the outside check | unchanged | `work: live` on the rows it carries |
| Defer | the page, or Claude | unchanged | `parked`; the answer stays |
| Not a bug | Claude | unchanged | `done`, his reason |
| Unpark | the page | unchanged | `open`; starts nothing |
| Check failed | Claude | mark / answer, on a new linked bug | `result: failed` on the check, which stays |

Two rules carry the safety: an answer on a parked row is acknowledged (`touched` cleared) and never acted on; and work
starts only by `/marks-list run`, or by Mark saying so in chat.

## Commands

| Form | Does |
|---|---|
| `/marks-list` | Processes answers, moves owners, queues. Starts nothing |
| `/marks-list run [id or bugs]` | Starts approved, unblocked work, by the risk table |
| `/marks-list status [release]` | Reads only: what waits on Mark, what is working, what holds the release |

Parked rows are on the page, or shown when he asks. The health script runs at the end of each form and speaks only
when it finds an error.

## Stages

Each stands alone and can be stopped after.

1. **Rules and a clean-up of the rows.** The skill and `rows.md`: transitions, the three forms, the short report, the
   two startup queries, parked answers, timestamps, no Schedule. Then the rows below, each change shown first.
   *Done when:* every open row owned by Mark needs him, and unparking one of the four starts nothing in a dry run.
2. **Checks by program.** The row check takes the seven gaps and the four fields. The health script reads a saved
   query and separates errors from maybes: owner against answer, missing or circular `blockedBy`, stale claims, `done`
   against `work`, rows no view shows, missing todo files. Fixtures of old and new rows.
   *Done when:* each gap has a test that was red, and the script is quiet on the cleaned List.
   *Built 2026-12-26:* the row check has 65 tests, the health script (`.claude/skills/marks-list/scripts/health.mjs`) 20.
   The sixth gap went the other way: the check refuses `updatedAt` on an existing row, since only the page writes
   it. `scheduled` is no longer a status. "Rows no view shows" is a check of kind, status and owner, since the page
   shows every row by them; stage 3 changes the views and has to look at this again.
3. **The page's views.** Needs an answer, Ready to check, Waiting on another check, With Claude (counts), Later, Done.
   Cards closed but for the first. An answer moves the owner in the same write. Release line from `gate`. Done rows
   read only when opened. *Done when:* the first screen shows everything that needs him, at 1366 and 1024.
   **First step, simpler cards** (asked for by Mark, 2026-12-26). Every open card shows a button for each of the 33 phases
   ever used, done rows' too: 160 to 201 px of a card that is 470 to 1330 px tall (WebKit, 1366 and 1024). Instead:
   - the phase stands once, as a word in the card's top line, as it does now;
   - a Phase button beside Park opens the field and its choices, and they close again once one is picked;
   - the choices are the phases of unfinished rows (13 today); any other is typed;
   - the id, the place and the source go into one quiet line at the foot of the card. The top line keeps the kind,
     the severity, the phase and the age.
   *Done when:* a closed Phase button adds no height, and a phase can still be set, changed and cleared by touch and
   by keyboard.
   *Built 2026-12-26:* page version 1798302276-ed08. 23 checks in WebKit and Chrome at 1366, 1024 and 393 wide, on a copy
   of the rows with a stand-in database. Not seen on the iPad.
   **Second step, the order** (Mark, 2026-12-26). A lane is in the order to work in: ready before waiting, `gate: before`
   first in each part, then oldest first. A card says "Holds the release" and "After: ..." for what it waits for. No
   priority field. *Built 2026-12-26*, 11 checks at the same three widths in both engines. The rest of stage 3 is not
   started and needs his word.
4. **Guided checks on the iPad.** "Start iPad checks" shows one ready check at a time, in `blockedBy` order, with
   Passed, Failed, Can't test, Later. Failed keeps his words, and the next `/marks-list` files the bug.
   *Done when:* he has done a real set of checks with it.

The page's source is in the repository since 2026-12-26, before stage 3, so that there is a version to go back to:
`.claude/skills/marks-list/page/index.html`; commit 51be0939 is version 1793146106-0ead, the page before stage 3.

## The rows stage 1 would change

- **To Claude, no `needs`, `work: queued`:** bug-edit-drops-typed-rename, bug-failed-sync-says-will-try-again,
  bug-ipad-version-reopens-after-home-screen, bug-rename-close-drops-focus, bug-rename-form-can-reopen-with-old-name,
  bug-same-change-on-two-devices-taken-for-repeat (phase 18), bug-sync-both-windows-pen-keeps-change-held,
  bug-sync-cleared-row-drops-focus, bug-sync-lists-keep-old-name-other-window, bug-sync-offline-clear-not-tried-again,
  bug-sync-save-then-close-window-waits, bug-sync-save-waits-when-other-tab-run-ends-quiet,
  bug-sync-send-now-says-no-connection-after-sending, bug-sync-set-aside-version-has-no-name.
- **`touched` cleared, still parked, answer kept:** the 11 touched rows. Two of them, todos Mark added, have no file yet and
  get one with `where`: `7qvpxt0vpojqm3qia8zm` (Add Print Options for Notebook) and `r6j1x369ub70bj7uwql1` (Publish a
  recipe version from Notebook to Recipe Book).
- **`blockedBy`:** check-import-only-adds-ipad on check-update-waits-for-rename-ipad. **`gate: before`:** the three
  iPad checks, by Mark's hold of 2026-12-26.
- **`work: built`:** todo-one-editing-window; it closes when it is live.
- **To Later (Mark agreed):** todo-about-version-and-updated-times, todo-drafts-travel-between-devices,
  todo-enter-feedback-in-the-app, todo-next-version-steps-and-order, todo-print-preview-while-editing,
  todo-round-amounts-by-scale, todo-scale-recipe-up, and run-new-milestone-balance-and-batch-size.
- **To look at, not an error for certain:** bug-worker-cpu-over-10ms is parked with Fix, and its reply says close with
  no change.

## Limits of the platform

- The page's writes are last writer wins: no version check and no transaction. Claude's writes do check versions, so
  Claude never writes over Mark; the page can write over Claude, field by field.
- The page can't start or tell a Claude session. An answer waits until a session reads the List.
- A query returns whole rows. Reading titles alone needs a file and a local script.
- The row check runs in Claude Code sessions of this project. It sees neither the page nor `ArtifactData`.
- Claude can't see the published page as Mark does. It is rendered here from its source, and the iPad is his.
