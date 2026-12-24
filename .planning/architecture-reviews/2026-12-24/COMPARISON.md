# Architecture reviews of sync, drafts and windows, 2026-12-24

Code reviewed: `7ec49e7d`, which is what is live. Reviewers: Astra 6.3 (Mark's own run, `architecture-review/`), Carbon (Gemini 4), Kimi K3.1 Pro and DeepSeek V4.1 Flash (one shared prompt, `prompt.md`; no reviewer saw another's answer), then follow-up questions to the last three. Fable 5.2 checked Astra's claims and Bishop (Opus 5.6) checked the other three. Astra answered the same follow-up questions in Mark's own conversation (`architecture-review/Sprinkles-architecture-review-follow-up.md`). Its question 8 pointed at ownership, so its answer there is agreement and not an independent find.

Checks ran in Playwright WebKit, Chrome, jsdom and a local Worker. **Nothing here is device-verified.** The checkers and the app's builders are both Claude models, so they are not neutral on repair against rebuild.

## Where all four agree

1. Keep the central store, its ordering and its merge rules. The trouble is on the device side.
2. A draft must never be deleted because it no longer fits. Keep it and show it.
3. Import is too free.
4. Repair in steps. No reviewer asks for a rewrite in one go.
5. A WebSocket, an outside sync service, a CRDT library or a native app is not the answer now. (Astra: from its options table.)

Carbon, Kimi and DeepSeek also found, unprompted, that nothing ties a device's copy to a person and that this must be fixed before sign-out. Astra agreed when asked, and calls it the most important new finding. All four put sign-out before the larger rework of the device side.

## Confirmed faults

New: not on Mark's List on 2026-12-24. Severity is the checkers'.

| # | Fault | Severity | Found by | How shown | New |
|---|---|---|---|---|---|
| 1 | A kept Edit cannot be saved after the recipe is renamed or its description changed. The page says to Cancel, which deletes the work. Renaming back to the exact old text frees it | HIGH | Carbon | WebKit, one window | Yes |
| 2 | On a device that has not synced since, Next version from a version another device has just saved over: the parent changes under the new child, no copy is kept, and Show changes invents differences | HIGH | Carbon | WebKit, and the real Worker code | Yes |
| 3 | Import of an older file replaces newer saved work on every device, with no copy | HIGH | Bishop, beside Kimi and DeepSeek | Run | Yes; "file wins" was the design |
| 4 | A kept draft that no longer fits is deleted without a word. Routes: Import; an out-of-date catalog in another tab; a version put back after a clash | HIGH | All four | WebKit and Chrome | Partly: `bug-kept-batch-deleted-after-import-elsewhere` |
| 5 | A kept Next version draft overwrites a newer version after an Import | HIGH | Astra | WebKit and Chrome | No: `bug-kept-next-version-overwrites-newer-version` |
| 6 | New recipe open in two windows: one window's Cancel or typing destroys the other's kept words | HIGH | Carbon | WebKit | No row; named in the 261223-rsk plan |
| 7 | Rename open in two windows: the first save can vanish with no copy | HIGH, rare | Kimi, Astra (general case) | WebKit and Chrome | No row; `17-19-PLAN.md:103` |
| 8 | Import changes a version locked by a batch or a child. The sync restores it, unless the newer version was unsent | HIGH, rare | Carbon, Kimi, DeepSeek | WebKit and Chrome | Deferred as X21 |
| 9 | No owner on the device's copy: one person's unsent changes go to the next person who signs in | HIGH before a second email or sign-out | Carbon, Kimi, DeepSeek | Identity switched in one browser | Known in part: SIGN-05 |
| 10 | The count of waiting changes leaves out clears, refused records and kept drafts | MEDIUM; matters for the sign-out warning | DeepSeek, Carbon | Run | Yes |
| 11 | After a failed run the page says "Sprinkles will try again" and does not | LOW | DeepSeek | Run | Known: 17 D-13 |
| 12 | A crash between Save and the removal of the draft can leave a second copy to save | LOW | Astra | Read only | Wider than `bug-save-during-database-upgrade-keeps-draft` |
| 13 | Two devices make the same change from the same revision and one then changes it again: the other's send is taken for a repeat | LOW | Carbon | Real Worker code | Yes |

Checked and found small or unreachable: draft writes landing after Cancel (60 timed Cancels an engine, none), oversized sends, malformed Sheet codes, the sync cursor going backwards, and a page read from two moments. The remaining two-window and wording faults are on the List already.

## The rules, by reviewer

| Rule | Astra | Carbon | Kimi | DeepSeek |
|---|---|---|---|---|
| One active window per browser, with a hand-over | 2 | 1 | 1 | 5 |
| Import much stricter | 1 | 4 | 2 | 4 |
| A saved version never changes | 3 | 2 | 3 | 2 |
| A change to something saved counts only when the central store accepts it | 4 | 5 | 4 | 1 |
| One main browser per device | 5, as a habit only | rejected | 5 | 3 |
| Incoming changes land at once and open forms keep their own copy | not proposed | 3 | in its design | in its design |

Asked for the single rule: Astra, Carbon and Kimi say one active window; DeepSeek says central acceptance. Asked for the single first change: Astra and Carbon say an owner on every local copy; Kimi says every save reliably schedules its send; DeepSeek says stop deleting drafts.

Facts that bear on them:
- Carbon rejected one window at first, for a workflow Mark does not have, and reversed when told so.
- Central acceptance would stop offline tastings as built, because a tasting is stored as a change to its batch (Carbon and Astra). Tastings would have to count as new records.
- Faults 1, 2 and 5 all come from changing a saved version in place. The rule removes all three. It goes against `todo-next-version-steps-and-order`, where Mark asks to edit a version before its first batch.
- One window removes faults 6 and 7 and five fixes now held: `bug-sync-cleared-row-drops-focus`, `bug-sync-save-then-close-window-waits`, `bug-sync-save-waits-when-other-tab-run-ends-quiet`, `bug-sync-both-windows-pen-keeps-change-held`, `bug-sync-lists-keep-old-name-other-window`.
- Astra would pair fixed versions with an unpublished working draft, so that small corrections do not each make a version.
- One window does nothing between browsers. Each browser is its own device to the sync.

## Where they split

- **When to replace the derived waiting list with a stored list of changes to send:** Kimi and DeepSeek before sign-out, Carbon after, Astra not at all. Astra cut its own first proposal to about 6 to 9 source files once the two rules were assumed. Kimi and DeepSeek each had to correct their own design when asked how it avoids reporting a clash with oneself.
- **Whether to stop holding changes back behind an open form:** Carbon and DeepSeek yes, Kimi yes within its redesign, Astra no. It would retire "N changes not shown", which Mark approved.
- **Draft identity:** Astra, Kimi and DeepSeek want an id per draft, Carbon a key per kind and target. Mark decided on one draft per version on 2026-12-23.

## Decided by Mark, 2026-12-24

One editing window per browser, with the other windows able to read; and Import never replaces anything that exists. What follows from it is in `PLAN.md`.

## Recommendation (the orchestrator's, for Mark to decide)

1. **Two rules now:** one active window per browser; Import never replaces anything that exists, and refuses while a draft is kept or changes are unsent.
2. **One promise in code:** no draft is deleted unless the maker says so.
3. **Fix faults 1 and 2** before anything else is built.
4. **Before sign-out:** an owner on every device copy and in every answer from the store, and an honest count of unsent work.
5. **Then sign-out.**
6. **Leave until after v2.1:** the stored list of changes, ending the hold, and saved versions that never change. For the last, ask Sid whether Edit can make a new version that takes the old one's place, so that Mark still edits and the store never overwrites.

The strongest argument against: rule 1 puts a new gate at the front of the app, in the kind of code that has produced these faults, for a case Mark rarely meets. If he would rather not have it, faults 6 and 7 are small fixes of their own.

## Not checked

Real devices and Safari, live Cloudflare Access, and how the proposed designs behave: none was built. What the reviewers say about other products is from their memory.
