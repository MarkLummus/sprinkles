# Architecture review: sync, drafts and windows

## 1. The design as found

- **Saved records** live in IndexedDB `recipes`, `versions` and `batches`; UI saves, imports and pulled changes all write them through `repository.js` (`app/src/store/repository.js:578-580`, `app/src/store/repository.js:721-744`, `app/src/store/repository.js:892-935`, `app/src/store/repository.js:1353-1391`).
- **The sync base** is one `syncMeta` row per record: central `rev`/`seq`, last central body, and optionally an unanswered `sent` body and a held `incoming` body (`app/src/store/repository.js:179-203`, `app/src/store/repository.js:1227-1237`, `app/src/store/repository.js:1312-1335`).
- **The outbox is derived**, not stored separately: a record waits when it has no base, differs from its base, or has an unanswered send (`app/src/store/repository.js:200-204`, `app/src/store/repository.js:1189-1225`).
- **Device sync state** holds the pull cursor, first-copy marker, timestamps and failure/sign-in flags; the engine and repository write it (`app/src/store/repository.js:1057-1061`, `app/src/store/repository.js:1120-1134`, `app/src/store/repository.js:1384-1387`).
- **Kept drafts** live in one IndexedDB `drafts` slot per `versionId`; plan, record and amend share a family, create and edit have separate families (`app/src/store/db.js:64-69`, `app/src/domain/draft.js:557-561`).
- Drafts are written by a 250 ms debounced React writer and deleted on Save/Cancel or when a restored draft no longer fits (`app/src/ui/useKeptDraft.js:84-110`, `app/src/ui/useKeptDraft.js:138-164`, `app/src/ui/useKeptDraft.js:479-499`, `app/src/ui/useKeptDraft.js:569-636`).
- **Open-form state** is separate React state in the pen hooks, alongside a second page-state copy of recipe, versions and batches (`app/src/ui/RecipePage.jsx:97-143`, `app/src/ui/useRecipeData.js:46-59`).
- **Other windows** are coordinated by Web Locks for pen registration and exclusive draft claims, plus two `BroadcastChannel`s for saved-record and sync invalidation (`app/src/ui/openPens.js:64-108`, `app/src/ui/openPens.js:111-139`, `app/src/main.jsx:51-52`, `app/src/central/sync.js:530-543`).
- An open pen or stored draft guards its record; an arriving body is then stored as `syncMeta.incoming` rather than applied (`app/src/store/repository.js:127-154`, `app/src/store/repository.js:186-193`, `app/src/store/repository.js:291-305`, `app/src/store/repository.js:339-347`).
- **Central truth** is D1 `records(body,rev,seq)`; `applied_ops` makes retries idempotent and `kept_copies` preserves losing bodies (`app/worker/migrations/0001_central.sql:13-23`, `app/worker/migrations/0002_sync.sql:16-43`).
- The Worker alone assigns sequence order and performs CAS/merge/lock decisions; device clocks are display metadata, not ordering inputs (`app/worker/changes.js:311-355`, `app/worker/changes.js:385-465`, `app/src/domain/merge.js:189-210`).
- Export reads local records and kept copies in one transaction; import replaces same-ID rows without deleting absent rows (`app/src/store/repository.js:936-953`, `app/src/store/repository.js:920-934`).

## 2. Findings

### 1. The device copy is not bound to a person, so another sign-in can show and merge it
**Severity: HIGH**

**Evidence:** the Worker chooses the maker from the current Access email (`app/worker/api.js:101-135`), but `/api/state` and `/api/copy` return no maker identity (`app/worker/api.js:44-47`, `app/worker/api.js:64-79`). First copy stores no owner (`app/src/central/firstCopy.js:266-279`), and subsequent sync runs never compare one (`app/src/central/sync.js:405-443`).

**Sequence:** maker A takes a copy and saves offline. At the Access site, A signs out and B signs in in the same browser. On the next app run, A’s waiting records are posted under B’s maker id; B’s records can also be pulled into A’s local copy. There is no local owner check to stop either direction.

**Confirmation:** read only. This is also the central sign-out prerequisite: “keep copy” cannot be safe until identity is part of the local storage boundary.

---

### 2. A stale second save silently erases an unsent same-device edit, with no losing copy
**Severity: HIGH**

**Evidence:** `saveRecipe` writes the stale form’s body, but rewinds the base only for a pulled base or when the stored body still equals the base (`app/src/store/repository.js:789-802`). Two unsent saves from the device’s own base hit neither condition; the comment itself calls this a known gap (`app/src/store/repository.js:775-781`). The central rule then applies the second body without a clash when its `baseRev` still equals central (`app/src/domain/merge.js:208-210`). The analogous batch base adjustment has the same restriction (`app/src/store/repository.js:735-740`).

**Sequence:** two windows open Rename at recipe R0. A saves “A” offline. B, still holding R0, saves “B”. Local storage now contains only B while its base remains R0. The send meets central R0 and is an ordinary `applied`, so A is nowhere: not current, not central history, not a kept copy, and no notice is generated.

**Confirmation:** ran a temporary repository-plus-merge probe; it produced `outcome: "applied"` and `keep: null`. Temporary test removed.

---

### 3. A queued draft write can land after Cancel’s delete and resurrect discarded typing
**Severity: HIGH**

**Evidence:** draft writes are chained behind earlier writes (`app/src/ui/useKeptDraft.js:93-109`), but `discardDraft` starts its delete immediately rather than behind that chain (`app/src/ui/useKeptDraft.js:138-164`). `RecipePage` merely waits for both operations with `Promise.all`; it does not order them (`app/src/ui/RecipePage.jsx:161-167`). A later same-family write is accepted (`app/src/store/repository.js:986-1005`).

**Sequence:** write W1 is in flight and a flush queues W2 behind it. Cancel requests delete D. The order can be W1 → D → W2. Cancel finishes, but W2 then recreates the dirty draft and a later visit restores it.

**Confirmation:** ran a temporary `useDraftWriter` probe with controlled promise completion; the final stored record was W2 after the delete. Temporary test removed.

---

### 4. Import can change a version that already has a batch or child
**Severity: HIGH**

**Evidence:** normal version writes check batches, children and the expected body (`app/src/store/repository.js:26-43`), but import follows “file wins” and directly puts every incoming row (`app/src/store/transfer.js:852-854`, `app/src/store/repository.js:920-923`). No immutability check is made for versions with batches or children.

**Sequence:** export a store, alter `sheetTitle` on a version that already has a batch while preserving its id and Sheet code, then import. The stored locked version changes immediately. If its earlier body was also unsent, this can destroy the only copy of that body.

**Confirmation:** ran a temporary end-to-end `exportStore`/`importStore` probe; the locked version’s title changed. Temporary test removed.

---

### 5. Import can indirectly delete a kept pen draft
**Severity: HIGH**

**Evidence:** before import, the Shell rechecks create and edit drafts, but not kept plan/record/amend drafts (`app/src/ui/Shell.jsx:687-707`). When a later page restore finds that such a draft no longer fits, it deletes it quietly (`app/src/ui/useKeptDraft.js:479-499`).

**Sequence:** type and keep a Next version draft, then leave the pen. Import a valid file whose same-ID version changes the row or step structure. Open that version: the kept draft fails `fitsPage` and is deleted without warning or a recovery copy.

**Confirmation:** read only; the destructive restore behavior is also pinned by `app/src/ui/RecipePage.drafts.test.jsx:438-451`.

---

### 6. One malformed Sheet code can abort the whole D1 send
**Severity: HIGH**

**Evidence:** the merge rule checks Sheet-code uniqueness but not its type (`app/src/domain/merge.js:139-145`). The new-version guard carries that value into SQL (`app/worker/changes.js:270-275`, `app/worker/changes.js:403-418`). A thrown batch failure becomes the API’s generic 500 (`app/worker/api.js:139-143`), not a per-record refusal.

**Sequence:** POST a valid independent recipe change and a new version whose `sheetCode` is `{ "bad": true }`. The version passes `refusalReason`; D1 rejects the object bind, the batch fails, and the valid recipe is not stored. Repeating the send repeats the blockage.

**Confirmation:** ran a temporary Worker/D1 probe; `applyChanges` rejected and the valid independent record was absent. Temporary test removed.

---

### 7. The atomic new-recipe unit can exceed the request cap and block all later sends
**Severity: HIGH**

**Evidence:** each change may approach 1,000,000 bytes (`app/src/central/sync.js:30-32`). New recipes and their new versions are kept in one unit, but oversized units are split only by change count, not bytes (`app/src/central/sync.js:80-112`). The Worker rejects the whole request above 1 MiB (`app/worker/changes.js:62-85`).

**Sequence:** queue one new recipe and three new versions of roughly 360 KB each. Their grouped request exceeds 1 MiB although each change is below the individual limit. Every run reconstructs and retries that request; a later independent recipe is never reached because sending stops at the failed unit.

**Confirmation:** ran a temporary real-engine/fake-central probe. The request exceeded 1 MiB, both runs ended `failed`, and none of the six attempted POST bodies contained the later recipe. Temporary test removed.

---

### 8. Export is unavailable below 724 px
**Severity: HIGH**

**Evidence:** below 724, `barTools` is false (`app/src/ui/Shell.jsx:314-320`); Export exists only in the wide header or Tools list (`app/src/ui/Shell.jsx:834-866`). The narrow More menu offers Search but no Export (`app/src/ui/Shell.jsx:979-1005`).

**Sequence:** on a phone-width window, go offline and try to export the device’s copy. No Export control exists, although the export operation itself is local. This does not meet “Export works … at any time.”

**Confirmation:** ran `src/ui/Shell.tools.test.jsx`; its 723 px case explicitly pins the absence of Import and Export (`app/src/ui/Shell.tools.test.jsx:279-292`).

---

### 9. A durable save can be left with no future send scheduled
**Severity: MEDIUM**

**Evidence:** `newWork` is computed before the final asynchronous count read (`app/src/central/sync.js:477-492`). While the engine is still marked running, the provider suppresses the ordinary store-change debounce (`app/src/ui/DeviceState.jsx:231-234`), and an `ok` result with `newWork: false` schedules nothing (`app/src/ui/DeviceState.jsx:104-109`). Separately, another tab’s save notification is deliberately excluded from scheduling (`app/src/ui/DeviceState.jsx:231-236`), while closing the originating provider clears its timer (`app/src/ui/DeviceState.jsx:125-128`, `app/src/ui/DeviceState.jsx:238-245`).

**Sequence:** either  
1. save after the final `waitingChanges()` check but before `settle()` finishes, or  
2. save in tab A and close A within its one-second debounce while tab B stays open.  
In both cases the record is durable and may be counted as waiting, but no run is scheduled until an unrelated visibility, online or manual event.

**Confirmation:** read only.

---

### 10. Without Web Locks, two tabs can overwrite one draft and lose cross-tab protection
**Severity: MEDIUM**

**Evidence:** with no lock API, `claimDraft` grants everyone a claim (`app/src/ui/openPens.js:120-123`); a lock-request failure also fails open (`app/src/ui/openPens.js:127-137`). Cross-tab pen discovery then covers only the current tab (`app/src/ui/openPens.js:93-97`). Same-family draft writes replace the one version-keyed row (`app/src/store/repository.js:986-1005`).

**Sequence:** disable or fail Web Locks in two windows. Both open the same version’s draft and type different text. Both claims succeed and the later debounced write replaces the earlier one. Incoming changes also lose the other tab’s open-pen guard.

**Confirmation:** read only. Current target browsers generally have Web Locks, so this is a fallback correctness fault rather than the primary path.

## 3. Is the shape the cause?

**The central protocol is mostly sound.** Central `rev`/`seq`, idempotent operations, immutable version checks, two-part batch merge and kept losing copies are the right basic model. The full suite passes, and the most serious central defects found here are input/chunk boundaries, not a reason to discard that protocol.

The recurring local faults are substantially shape-driven:

- **Too many independently changing representations:** IDB records, page-state records, pen baselines, sync bases, sent bodies, held incoming bodies and lock registries must all be sequenced by hand (`app/src/ui/useRecipeData.js:46-59`, `app/src/store/repository.js:179-203`). The stale-unsent-save gap is a direct consequence.
- **The derived outbox coalesces away operations.** Keeping only current body plus a mutable base means an earlier unsent body can disappear before central ever sees it (`app/src/store/repository.js:1189-1225`). Special cases such as `pulled` and base rewinding are attempts to reconstruct operation history after the fact (`app/src/store/repository.js:765-802`).
- **One draft slot plus a debounced ref-based writer makes delete/write ordering a separate protocol** beside IndexedDB and React (`app/src/ui/useKeptDraft.js:45-110`, `app/src/ui/useKeptDraft.js:138-204`).
- **Correctness depends on cross-tab coordination rather than durable identities and compare-and-swap.** Exclusive draft claims, shared pen locks, tab-life locks and two invalidation channels each cover a different race (`app/src/ui/openPens.js:34-108`, `app/src/ui/openPens.js:111-205`, `app/src/main.jsx:51-52`, `app/src/central/sync.js:530-543`).
- **Page caches require manual invalidation.** Revision numbers and recipe-id lists decide when to replace the page’s second copy (`app/src/ui/useSyncNotice.js:91-146`, `app/src/ui/useRecipeData.js:95-120`).

Unnecessary copies are the page’s recipe/version/batch lists, `heldPlan` beside the drafts store, the open-pen registry as a correctness mechanism, and the separate applied-revision event stream. The form’s typed draft, sync base, unanswered operation information, conflict copies and central idempotency log are necessary facts, although their representation can be simplified.

Ordinary bugs—not inherent to the architecture—are the write/delete ordering mistake, missing Sheet-code type check, byte-splitting omission, import’s missing invariant checks, narrow export omission and the two scheduler gaps.

## 4. The simplest design that meets the requirements

Keep the D1 merge protocol, but make each device much less stateful:

1. **IndexedDB is the only saved-record source.** Pages subscribe to repository snapshots; they do not copy recipe/version/batch lists into React state. Open forms contain only typed overlay state and the base they started from.
2. **Use an immutable local operation outbox.** Each Save appends `{ opId, tbl, id, baseRev, base, body }` and updates the visible record in one transaction. Sends never mutate an old operation. Acknowledgement advances the record base and removes only acknowledged operations. Thus A-then-B remains two operations: central can apply A, then clash/merge B and preserve A.
3. **Give each form instance a draft id.** Drafts are `{ draftId, versionId, kind, ownerTab, payload, base }`, not one slot per version. Per-draft writes and deletes share one serialized queue. Two windows can never overwrite each other’s typing; exclusive editing becomes optional UX, not a correctness requirement.
4. **Do not hold pulls merely because a form is open.** A clean record can advance beneath an overlay. Checked Saves detect the stale base; pending local operations already prevent pulls from erasing unsent saved records. A misfit draft is quarantined and shown as needing attention, never deleted.
5. **Broadcast only invalidation.** Any tab may sync; central idempotency and local transactions remain the correctness boundary. No tab-life lock or open-pen lock is needed for data safety.
6. **Scope storage by maker id.** Every API response identifies the maker; the device refuses to read or write when it differs from the local owner. Sign-out leaves an owner-locked offline archive or deletes that owner’s entire partition.
7. **Keep the existing Worker merge**, adding strict input validation and correct byte-bounded units.

### Alternatives

| Option | Deletes | Adds / makes worse | Migration and rough size |
|---|---|---|---|
| **Keep today and finish it** | Nothing. | Adds regression tests and localized fixes, but retains base-rewinding, page caches and lock/guard choreography; likely continued edge-case cost. | No stored-data migration. About **8–12 source files plus tests** for the findings above. |
| **Simplified custom design above** | Derived outbox special cases, page record caches, correctness-critical pen locks and one-slot draft ownership. | Adds an outbox table and per-form draft ids; central conflict behavior stays familiar. | DB upgrade converts each current diff into operations, preserves unanswered sends/held bodies, and gives existing drafts ids. About **15–20 source/test files**, no D1 schema replacement. |
| **Automerge or Yjs** | Custom three-way merge and much of the operation log. | **From memory, unverified:** these are CRDT libraries, not a direct fit for central last-arrival-wins, kept losing copies and immutable-version rules. Those rules remain application code; document migration and debugging become harder. | Convert every record to a document and preserve existing bases/copies as history. Roughly **12–18 files plus Worker changes**. |
| **Hosted sync such as PowerSync** | D1 API and much local sync machinery. | **From memory, unverified:** PowerSync centers on a hosted service and Postgres rather than this D1/Access setup. Adds a service dependency, another data store and still needs custom conflict/version rules. | Export/import all records and kept copies; new credentials and infrastructure. Roughly **10–16 app files plus substantial infra**. |
| **Add a push channel** | Only polling latency. | Adds a Durable Object or equivalent, reconnect state and another lifecycle. It does not simplify offline writes, merges, drafts or sign-out. | Existing data unchanged; about **4–7 files**. Requirement 2 does not justify it now. |
| **Narrow the requirements** | One-window-only support would remove much cross-tab code; dropping losing copies would remove kept-copy machinery. | Directly contradicts the maker’s actual multi-window use or fixed requirement 5. | Smaller, but not acceptable. |

## 5. Repair or replace?

**Recommendation: repair the central protocol, but replace the local outbox and draft/page coordination incrementally. Do not rewrite the Worker merge or adopt a CRDT/service.**

Ordered steps, each leaving a working app:

1. **Add the failing cases as permanent tests first:** stale same-device saves, W1/delete/W2, malformed Sheet code, oversized recipe units, locked-version import, import beside kept drafts, narrow export and the two scheduler gaps.
2. **Land independent loss fixes:** serialize each draft’s writes and deletes; split units by both dependency and bytes; validate all SQL-bound fields; enforce version locks on import; quarantine rather than delete misfit drafts; expose Export at every width.
3. **Introduce maker identity before any new sign-in flow:** return an opaque maker id from the Worker, store it locally and verify it on every sync response. An unknown-owner existing device must stop and confirm/migrate, not silently attach itself to whichever account is current.
4. **Replace the derived outbox with immutable operations:** migrate existing waiting changes, preserve unanswered operations and route import through the same invariant-checked repository commands. This removes the stale-unsent-save class rather than patching another provenance flag.
5. **Build sign-out now, before the larger UI cleanup:** quiesce sync and writes across tabs, flush or enumerate every draft, and warn from the actual operation outbox, pending clears and draft store—not just `waitingCount`. “Keep” creates an owner-locked, non-joined offline archive; “remove” clears records, drafts, sync metadata, kept copies and notes. A different sign-in gets a different partition. Do not rely on `applyFirstCopy` as removal: its transaction does not clear `kept` or `syncNotes` (`app/src/store/repository.js:1080-1101`).
6. **Then simplify drafts and pages:** per-form draft ids, repository-backed page snapshots, no correctness-critical open-pen registry. This can follow sign-out if steps 1–5 are done carefully.
7. **Leave push notifications and backend/library replacement for later evidence.** Neither addresses the current correctness faults.

**Before sign-out:** steps 1–5 are the safety boundary.  
**Can wait:** the broad page-state refactor, push, CRDT evaluation, hosted migration and performance/schema cleanup.

## 6. Strongest argument against this recommendation

The existing system already has substantial working behavior and **7,580 passing tests**. Web Locks are available in the intended browsers, the central merge is well developed, and most findings are localized. An immutable-outbox and draft/page migration could introduce more new races than it removes, especially around existing unanswered sends and held incoming bodies.

A narrower alternative—fix the ten findings, add owner ids and implement sign-out over the current stores—would deliver value sooner with less migration risk. If delivery pressure is high, that is a reasonable choice; it just consciously accepts the continued cost of base provenance special cases and multi-channel UI coordination.

## 7. What I did not check

- No real iPhone, iPad, Safari or multi-browser Web Locks/BroadcastChannel testing.
- No production Cloudflare Access or deployed D1 verification; Worker probes used the local test environment.
- No network, deployment or external service/library verification; library comments above are explicitly from memory and unverified.
- No service-worker cache/update soak test, long offline kitchen session, large-dataset performance test or storage-eviction test.
- No exhaustive accessibility, visual, import-validation or non-sync recipe-editor review.
- No proof that every possible race is covered; the findings are concrete cases found by inspection and focused probes.

**Verification performed:** `npx vitest run` from `app/`: **218 files, 7,580 tests passed**. Five additional focused temporary probes confirmed the import immutability breach, stale-save loss, draft resurrection, malformed-record batch failure and oversized-unit blockage; all temporary tests were removed.
