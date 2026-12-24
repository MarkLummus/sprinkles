## 1. Patterns from other systems

All product/library examples below are from memory and unverified.

- **Version control (Git):** immutable revisions, explicit parent links, and a conflict that preserves both sides. Mistake here: letting clients merge histories or treating every field as a mergeable text.
- **Offline field surveys (ODK-style tools):** a durable local outbox of completed forms, client-generated ids and idempotent replay; the server assigns order. Mistake: editing an already-submitted record in place without a revision.
- **Accounting/laboratory records:** posted entries are corrected by a new entry or reversal, never silently rewritten; superseded values remain auditable. Mistake: deleting a kept draft or overwriting a posted version.
- **Mail drafts:** a draft is its own object, autosaved locally and independent of the sent item. Mistake: one draft slot tied to the record’s identity.
- **Shared documents:** stable per-part identity lets incoming changes be rebased without blocking the editor. Mistake: freezing synchronization while a form is open; a full CRDT is overkill for this edit rate.
- **Point of sale:** one durable local ledger, a monotonically recorded outbox replayed in order, and no assumption that two browser stores are one device. Mistake: treating a push notification as correctness.

## 2. Constraints that simplify

I would change one part of my earlier recommendation: because offline correction frequency is unknown while offline new-batch recording is the main job, requiring central acceptance for edits is worth its cost. It makes corrections pending until accepted, but leaves the main kitchen job immediate.

1. **New records save at once anywhere; an edit to something already saved counts only when the central store accepts it.** Deletes local merge of edits: `saveBatch`’s merge (`app/src/store/repository.js:728-741`), `saveRecipe`’s base rollback (`:789-802`), and `applySent` replacing local records from answers (`:1318-1332`). Removes most of findings 4 and 8’s write-side races, and much of 1/6’s conflict machinery. Cost: an offline correction stays a draft/pending item and is not shown as saved until sync.
2. **A saved version never changes, including through Import.** Deletes version save-over and its checks (`app/src/store/repository.js:26-53`, `:649-693`), the version edit route (`app/src/router.jsx:217-220`), and version `late`/restore handling (`app/src/domain/merge.js:149-169`, `:202-204`). Removes finding 3, and makes finding 2 less reachable. Cost: correcting version text means making a child version, even before a batch exists.
3. **One main browser per device; other browsers are read-only test copies.** Deletes their drafts, outbox, pen claims and local writes. Removes findings 5 and 7 there, and greatly reduces 2, 4, 6 and 9 exposure. Cost: no saving from a secondary browser; he must switch to the main one.
4. **Import only into an empty store, never over current records or while drafts are unsent.** Deletes overwrite import and its guard chain (`app/src/store/repository.js:892-923`; `app/src/ui/Shell.jsx:638-661`). Removes findings 2 and 3 from the import path, and most of 9. Cost: Import becomes restore, not merge; an old export cannot be layered onto current work.
5. **One active window per browser, with an explicit hand-over.** Deletes cross-tab pen/claim/channel logic (`app/src/ui/openPens.js:62-139`; `app/src/central/sync.js:537-543`; `app/src/store/repository.js:542-551`; `app/src/ui/DeviceState.jsx:281-296`). Removes findings 5 and 7, and reduces 8. Cost: a reload or hand-over when changing windows—small, since he does not work side by side.

## 3. Enforcement

1. **Central acceptance:** server revision/CAS and idempotent op log; local store records an edit as pending, not as the saved record. Leaks: offline shows pending work, not a saved change; an old build can still write locally, but the central revision check rejects its stale edit. A frozen window merely holds a pending proposal.
2. **Immutable versions:** local-store check, central check and page. Leaks: an old build or Import can write locally; central returns late and preserves the stored version (`app/src/domain/merge.js:202-204`). Offline, the local check must also cover Import.
3. **Main browser read-only:** page and local-store flag; optionally the central store rejects writes from a non-writer device identity. Leaks: old builds ignore the flag; another browser can bypass UI checks. Offline writes are prevented only if storage refuses them.
4. **Empty-store Import:** checked inside the local write transaction, plus page. Leaks: an old build or another tab can ignore it; the central store is not involved. No-connection operation is fine.
5. **One window:** page plus an IndexedDB lease or Web Lock, with explicit release. Leaks: a frozen or crashed window needs lease expiry; no Web Locks needs the IndexedDB fallback; old builds ignore it. Different browsers are separate devices and are handled by rule 3.

## 4. One store per physical device

Not through ordinary web storage. Safari, Chrome and Firefox isolate IndexedDB, and an iOS Home Screen app can have its own container again. Sharing would require a native wrapper with a native file store, or an installed helper/local server—large additions. Not worth pursuing for this maker: a main browser per device plus the central copy already gives one working store per device, while test browsers can stay read-only.

## 5. Shells and channels

- **Native wrapper with native store:** could genuinely make one store and one window per device and remove the multi-browser class, but still needs the outbox, drafts, central merge and account isolation. It adds distribution and platform work. It would change the recommendation only if cross-browser storage becomes the dominant pain; it is not.
- **Home Screen/Dock app:** a useful way to give each device one designated app, but it does not unify Safari and other browsers. It supports rule 3; it does not change the core design.
- **One active window with hand-over:** aligns with actual use and removes cross-tab machinery. Worth doing; no change to the main recommendation.
- **WebSocket wake-up:** only shortens the wait before a check. Correctness still rests on revisions, outbox replay and pulls. Keep polling; optional later.

## 6. Ordinary versus stale edits without a base body

`baseRev` alone is not enough. I refine my proposal: use a **per-part base revision plus the pending operation chain**.

- An ordinary next edit carries the revision returned when the previous send was accepted, so it matches the store and is accepted without notice.
- Two offline edits to one part before any send coalesce into one latest-value operation against the same base: ordinary, no warning.
- If the first edit was sent but its answer is lost and a second edit is made, keep the second behind the first. Retry the first idempotently; the server recognises the second’s predecessor in that device’s outbox chain and applies it atop the returned revision. `baseRev` alone would falsely call this a clash.
- A stale edit’s base names a revision whose latest change is not in this device’s unacknowledged chain: another writer changed that part. The store applies the last save to arrive, archives the other body, and tells the maker.
- For a correction typed over a batch whose tasting arrived beneath the open form: if the maker changed only churn, only churn carries the old base; tasting is untouched and the new tasting survives silently. If the form also changes tasting from the old value it displayed, tasting is stale; the save applies while the iPad’s tasting is kept and the maker is told.

## 7. Two walks and the new ranking

**New version from version 3.** The form holds version 3 and its own typed fields. The iPad records a batch; the central store keeps version 3 unchanged and adds the batch, which locks version 3 (`app/src/domain/merge.js:234-236`). The pull updates the local batch list beneath the open form. If this is “Save as new version”, the save creates a child of version 3; locking a parent does not reject a new child, so it succeeds and version 3 remains untouched. If it is Save over version 3, the store refuses it as late (`app/src/domain/merge.js:202-204`). The maker sees the refusal and should be offered “Save as a new version”; nothing typed is lost.

**Correcting a batch.** Mac opens Correct at churn C0, tasting T0. iPad saves tasting T1; it lands beneath the open form. The Mac form still shows T0 and only C1 churn is edited. Saving sends a churn-only change; churn is applied to the current batch and T1 remains. The maker sees C1 with T1, no warning. If he also edits tasting to T2 while looking at T0, tasting is stale: T2 is the later save, T1 is archived as a kept copy, the saved batch shows C1 with T2, and the maker is told. Central part merge and clash/keep are at `app/src/domain/merge.js:103-115`, `:172-181`.

**Ranking by chance of meeting it in a month:** 8 (mixed page read) first; 6 (save during a failed run); 5 (stale other-window status/reminders); 2 (misfit draft deleted, mainly if offline corrections or Import meet a draft); 4 (refused record blocking incoming); 1 (ownerless kept copy—first if sign-out ships this month); 3 (Import changing a locked version); 7 (missing Web Locks); 9 (first copy deleting drafts—likely a one-time past risk); 10 (unbounded log, certain cost but invisible).

**First change and rule.** Stop deleting a draft: a draft that no longer fits its record should remain as an orphan the maker can read or discard. Ask the maker to accept that **a correction to something already saved counts only after the central store accepts it, while a new batch or tasting saves at once, offline or not.**
