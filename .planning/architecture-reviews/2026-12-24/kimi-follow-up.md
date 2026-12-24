## 1. Patterns worth borrowing

External product details below are **from memory and unverified**.

1. **Version control (Git):** borrow an explicit parent for every operation. A save based on the current local head is a fast-forward; a save based on an older body is stale. **Mistake:** reproducing a distributed commit DAG or automatic three-way merges of recipe prose. One central authority and short operation chains are enough.
2. **Accounting journals:** borrow immutable, idempotent commands with explicit acknowledgement. Never rewrite an unsent operation to make it look like a later one. **Mistake:** treating every keystroke or every correction as a permanent business transaction. Drafts remain disposable; only Save creates an operation.
3. **Mail clients:** borrow independent draft ids, a durable outbox, and “sending / answer unknown / accepted” states. An unknown answer is retried with the same message id. **Mistake:** deleting a draft merely because a send was attempted, or assuming a timeout means it was not sent.
4. **Offline issue trackers:** borrow a single local projection with pending operations overlaid, plus visible pending/error state. **Mistake:** hiding conflict resolution inside apparently current records or allowing several page-specific copies of the same entity.
5. **Laboratory records:** borrow provenance: a batch retains the exact version snapshot from which it was made, and amendments preserve the prior reading. **Mistake:** generic field-level CRDT merging that produces a syntactically valid but experimentally meaningless record.
6. **Point of sale:** borrow a durable transaction journal and server-generated ordering. **Mistake:** client-clock ordering, “exactly once delivery,” or purging the journal after a fixed timeout.

## 2–3. Five simplifying rules, with enforcement

| Rule | What it removes and which findings | Daily cost | Enforcement and leaks |
|---|---|---|---|
| **1. One active window per browser, with hand-over.** | Removes most cross-tab pen claims and life-lock watching (`app/src/ui/openPens.js:91-205`), other-tab page invalidation (`app/src/store/repository.js:474-551`), and much of `DeviceState`’s foreign-pen handling (`app/src/ui/DeviceState.jsx:277-296`). Greatly reduces findings **2, 9 and 10**. | Little in practice: he does not intentionally use side-by-side windows. Accidental duplicates must wait or take over. | Local store/page, using Web Locks plus an IndexedDB lease. Leaks through an old build, a frozen window holding the claim, no Web Locks, or a second browser profile with separate storage. Hand-over needs a liveness timeout and durable writes, not merely a warning. |
| **2. No Import while any draft is kept or any local operation is unsent.** | Replaces the partial create/edit-only guard (`app/src/ui/Shell.jsx:687-707`) with one repository-wide rule. Removes finding **5** and prevents imports from overwriting unsent work. | Import may be unavailable during an offline kitchen session or until a conflict is resolved. Import is exceptional enough that this seems cheap. | Local store transaction, rechecked inside `importAll` (`app/src/store/repository.js:892-934`); page only explains. Old builds can bypass it. A global rule cannot see another browser’s unsent work while offline, so the practical guarantee is per browser store unless central acceptance is also required. |
| **3. A saved version never changes.** | Deletes save-over and most first-version edit machinery (`app/src/store/repository.js:578-580`, `app/src/store/repository.js:649-693`, `app/src/ui/useVersionPen.js:242-279`, `app/src/ui/EditRoute.jsx:45-172`). Import becomes append-only for versions, removing finding **4**. | Every wording correction creates a child version, even before the first batch; more version labels and history clutter. | Central store must reject every modification, because old builds can post them. Local store and import reject too; page hides Edit. Offline enforcement is straightforward. Existing unlocked versions need an explicit migration decision. |
| **4. Changes to existing records become canonical only when central accepts them; new records save locally at once.** | Removes local “accepted body” base rewinding and much of `saveRecipe`/`saveBatch` conflict reconstruction (`app/src/store/repository.js:713-740`, `app/src/store/repository.js:765-802`). Removes finding **2** for existing records while preserving offline batch entry. | An offline correction remains visibly **pending**, not an accepted correction. That may be fine for new batches and tastings, but the unknown frequency of offline corrections is the key product question. | Central decides acceptance and order. Local store keeps the prior accepted body plus pending overlay; page says “saved here, waiting for acceptance.” Old builds can still overwrite locally, so central remains the backstop. Offline operation is allowed but cannot be described as centrally accepted. |
| **5. One main browser per physical device; other browsers are read-only.** | Reduces the number of independent outboxes and first copies, without changing the central protocol. It lowers exposure to findings **1, 2, 9 and 10**, but deletes less code than rule 1. | Habitual browser switching becomes read-only; testing writes must happen in the designated browser. | Page capability flag plus local-store write rejection and sync disabled for read-only profiles. True enforcement against old builds requires a server-registered writer device, since central otherwise sees only the same maker. Existing outboxes and frozen tabs must be drained before switching roles. |

My order changes if offline corrections turn out to be common: rule 4 then drops below rule 5.

## 4. One store per physical device

Not transparently across independent browsers. IndexedDB, BroadcastChannel and SharedWorker are scoped to a browser’s own storage environment; they do not provide one cross-browser Sprinkles database.

Possible routes are:

- a **native wrapper or helper** owning one database, with browsers/WebViews talking to it;
- one **native WebView container** used everywhere;
- a user-selected shared file, although cross-browser support, locking and iOS behavior make this unattractive (**platform details from memory, unverified**);
- the central server as rendezvous—which is approximately what the current sync already provides, while offline copies necessarily remain separate.

For this maker, a native helper is not worth its installation, security and update burden. “One main browser, others read-only” captures most of the benefit without new infrastructure.

## 5. Shells and channels

- **Native wrapper, one WebView/native store:** could remove cross-browser duplication, but not stale operations, central conflicts, draft serialization or owner identity. It adds a second application platform. It does not change my recommendation.
- **Home Screen/Dock only:** does not inherently enforce one active instance or eliminate sync. Storage relationship with the browser is platform-dependent (**unverified from memory**). No architectural change.
- **One active window with hand-over:** yes, this materially simplifies the local part of my recommendation and is rule 1 above. Per-form draft ids remain useful protection against crashes and restoration bugs, but cross-tab lock machinery can largely go.
- **WebSocket “check now”:** improves freshness only. It does nothing offline and does not fix ordering, imports, drafts or sign-out. Keep pull-based sync; add push later only if waiting for the next ordinary sync proves annoying.

## 6. Does my immutable outbox report a clash with himself?

**As I previously wrote it, it could. That answer was under-specified.** Two operations alone do not distinguish a normal second edit from a stale edit.

The required rule is:

> Every operation records `deviceId`, `opId`, `parentOpId`, and the exact `baseBody` read by the form. On arrival, central accepts it as an ordinary fast-forward only when the record’s current head is `parentOpId` and its current body equals `baseBody`. Otherwise the existing stale/merge rules apply.

Thus:

- First offline save: `O1(parent=centralHead, baseBody=B0)`.
- Form freshly reloaded after that save: `O2(parent=O1, baseBody=B1)`. When O2 follows O1, it is an ordinary second edit—**no self-clash and no kept copy**.
- A form still holding B0, or another browser that never saw O1, cannot name O1 as its parent. Its operation is stale; for a changed same part, the later arrival wins and the earlier body is kept.

The rule must be recorded durably in the local operation and central operation ledger, with the current operation head associated with each central record. It cannot live only in React state or comments.

Today’s `pulled` provenance, base rewinding and special `sent`-body reconstruction (`app/src/store/repository.js:765-802`, `app/src/store/repository.js:1210-1221`) disappear. What remains is the last acknowledged central `{rev, seq, body}` per record, acknowledgement state for operations, and any remote body awaiting reconciliation. The operation chain owns local lineage and in-flight bodies.

## 7. Finding 3 and the revised likelihood ranking

**I showed finding 3 only with controlled promises.** I did not demonstrate a real press-and-timing reproduction. The required path is a second flush while W1 is still pending—potentially a hide/show flush followed quickly by Cancel—so W1 → delete → W2 results. I should have made that limitation explicit and ranked it below the directly reachable data-loss paths.

Approximate likelihood for this maker in a month, not severity:

1. **9 — no future send scheduled**, especially closing a saving tab within one second.
2. **8 — no phone-width Export**, if he tries exporting on the iPhone.
3. **4 — Import changes a locked version**, if he imports backups.
4. **5 — Import deletes a kept draft**; requires both a kept draft and import.
5. **2 — stale same-device edit loss**; accidental duplicate windows plus batch correction makes it plausible, but rare.
6. **3 — queued write after Cancel**; real reachability and timing remain unproven.
7. **1 — another account receives the copy**; low while there is one maker, but essential before invitations/sign-out.
8. **7 — oversized recipe unit**; requires unusually large records.
9. **10 — no Web Locks**; intended browsers generally support them.
10. **6 — malformed Sheet code**; no ordinary UI path to an object-valued code was found.

**First, I would make every save reliably schedule a device-wide follow-up send, including the post-`settle` window and another tab’s save. The one rule I would ask the maker to accept is one active Sprinkles window per browser, with explicit hand-over.**
