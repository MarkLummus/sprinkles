# Sprinkles architecture review — follow-up

I've changed my recommendation in three respects given what you've told me.

- **Simplify the permitted workflows before redesigning the architecture.**
- **Treat simultaneous editing as an exceptional condition.** Supporting it gracefully is less important than preventing it safely.
- **Make ownership and sign-out the immediate architectural priority.** I missed this in the original review.

I reviewed the local source at `7ec49e7d`. No application files were changed, and I made no network requests.

All source paths below are relative to `app/`. Comparisons with external products and platform capabilities are from memory, **unverified**, as requested.

## 1. Patterns worth borrowing

| System | Borrow | Avoid |
|---|---|---|
| Google Docs | Explicit saving status, recoverable history, reconnection | Simultaneous character-level collaborative editing |
| Linear | Local working database, incremental synchronization, optimistic creation | Elaborate reconciliation for many concurrent collaborators |
| Git | An edit remembers its starting revision. Reject unsafe overwrites | Branch management and manual merging as everyday activities |
| ODK Collect | Separate unfinished drafts, finalized local records and submitted records | Making every correction an administrative submission |
| Square POS | Offline creation of durable transactions with visible pending uploads | Treating every operation as safe offline |
| Laboratory notebooks | Preserve historical records and distinguish amendments from original observations | Regulatory-grade audit trails and approval workflows |

**ODK Collect is probably the closest conceptual match.** The kitchen is effectively a field-recording environment. The maker needs to capture observations reliably and synchronize them later.

## 2–3. The five most useful constraints and their enforcement

Ranked by expected benefit relative to inconvenience for this maker.

### 1. Permit Import only when the browser has no unfinished work

Require no open editors, stored drafts, unsent changes, unresolved refused writes or outstanding synchronization operations.

**Removes:** The principal demonstrated routes to findings 1 and 2, and an important route to finding 3. Replace the creation-specific and Edit-specific checks in `src/ui/Shell.jsx:687–710` with one comprehensive repository check. Simplify restoration after imports.

**Enforcement:** Local database transaction covering the relevant stores, with a page-level explanation. Extend `src/store/repository.js:892–934`. Flush pending typing first.

**Leaks:** Old builds, pending in-memory writes, and other browsers with independent stores. A browser-local check cannot establish that every device is clean.

**Daily cost:** Very low. Import becomes an occasional maintenance operation. Prefer requiring a successful synchronization immediately beforehand.

### 2. One active editing window per browser

Additional windows offer to return to the active window or request a handover.

**Removes:** Most same-browser competition behind findings 3 and 4. Eventually replace the per-version exclusive claims in `src/ui/openPens.js:111–141`, `src/ui/useKeptDraft.js:414–422` and `src/ui/EditRoute.jsx:94–100`. Simplify cross-window editing and refresh coordination.

**Enforcement:** Browser-wide exclusive lock, backed by a durable ownership generation checked during writes. Other windows remain inactive.

**Leaks:** Frozen windows, old builds, unsupported Web Locks and independent browsers. Never assume an expired timer proves the previous editor has stopped.

**Daily cost:** Almost none given his habits. Handover needs a clear escape route when a window becomes unresponsive.

### 3. Saved recipe versions are immutable

Every alteration creates a successor. Recipe names and descriptions can remain independently editable.

**Removes:** Finding 2 structurally. Retire Save over this version (`src/ui/useVersionPen.js:236–277`), first-version overwrite (`src/store/repository.js:649–682`), and eventually much of the special handling for late version edits (`src/domain/merge.js:155–169,201–210`).

**Enforcement:** Central store and local repository reject changes to existing version content, including through Import.

**Leaks:** Older clients can still change their local copies. The server must reject these writes without losing them.

**Daily cost:** More versions, including trivial corrections. I'd introduce an unpublished working draft before committing a version.

### 4. Require central acceptance for changes to existing records

New recipes, versions and batches remain available offline. Existing-record amendments require acceptance before becoming authoritative.

**Removes:** Much of finding 3 and the intricate manipulation of synchronization baselines in `src/store/repository.js:721–744,782–805`.

**Enforcement:** Central revision preconditions. Locally retain pending amendments as drafts until accepted.

**Leaks:** Connectivity failure after submission, old clients and ambiguous acknowledgments still require replay protection.

**Daily cost:** Potentially significant. **Recording a tasting on an existing batch is currently an amendment** (`src/ui/useBatchRecording.js:112–116,446–455`). A blanket rule would interfere with his main offline workflow.

I'd exempt tasting additions or model them as separately created observations.

### 5. One designated writing browser per device

Other browsers may inspect and test the application.

**Removes:** Some practical opportunities for competing edits. Deletes very little code because the Mac and iPad still synchronize independently (`src/central/sync.js:371–445`).

**Enforcement:** A registered browser identity and centrally authorized writing privileges, plus local read-only controls.

**Leaks:** Offline authorization, cleared browser storage, old builds and the inability to establish physical-device identity reliably.

**Daily cost:** Changes established habits and complicates testing. I would recommend this as a convention, not build enforcement.

## 4. One store per physical device

**An ordinary web application cannot reliably provide this across independent browsers.**

Possible approaches, based on unverified platform knowledge:

| Approach | Practical assessment |
|---|---|
| Shared IndexedDB across browsers | Unavailable |
| One installed application | One primary application store |
| Native companion serving local data | Technically possible in some environments, considerable complexity |
| Central server | Shared authoritative records, independent offline copies |

A Mac with three browsers and an iPad with two should be understood as **five independent replicas**.

I would embrace that distinction. Call them installations or browser copies in the interface.

## 5. Shells and channels

| Option | Recommendation |
|---|---|
| Native wrapper with one WebView and native storage | Meaningful simplification if it becomes the exclusive application. Still requires cross-device synchronization. Premature today. |
| Home Screen or Dock only | Excellent behavioral experiment. Low development cost. Does not guarantee shared storage with existing browsers. |
| One active window with handover | Yes. Best immediate simplification. |
| WebSocket change notifications | Useful later. Notify, then pull using the existing cursor. No changes to conflict authority. |

The existing runner already responds to opening, visibility, reconnection and local changes (`src/ui/DeviceState.jsx:190–240`). A WebSocket primarily improves freshness while devices remain open.

## 6. How much architecture remains under the first two rules?

I would **reduce the scope of my original proposal**.

| Original finding | Still reachable? |
|---|---|
| 1. Destructive restore | Yes, through incompatible schemas, first copy or damaged reference data |
| 2. Stale Next version | Much less likely. Ordinary remote changes are already held behind drafts (`repository.js:114–124`) |
| 3. Unsent local collision | Greatly reduced. Old clients, failed handovers and stale forms remain |
| 4. Draft replacement or interrupted save | Interrupted saves remain possible |
| 5. Regressive synchronization | Yes, particularly during failed locking or takeover |
| 6. Oversized requests | Entirely unaffected |
| 7. Recovery and scaling | Entirely unaffected |

I would initially build:

- One browser editing coordinator.
- One comprehensive Import eligibility check.
- A draft identity and conditional deletion safeguard.
- Atomic save-and-consume operations.
- A restore result that preserves incompatible drafts.
- Original-content checks for overwrite operations.

**Approximately 6–9 production files and 4–6 test files**, excluding sign-out.

I would defer a dedicated recovery database, a generalized six-operation framework and a wholesale replacement of the existing hooks. Preserve incompatible drafts in place initially, with explicit recovery or discard.

## 7. A stale save versus his own next edit

The distinction is straightforward.

| Value | Meaning |
|---|---|
| A | The value when the editor opened |
| B | The current locally stored value |
| C | The proposed replacement |

For each independently mergeable part:

- **A = B:** accept C.
- **A = C:** retain B.
- **B = C:** already resolved.
- **Otherwise:** competing changes. Preserve both or ask.

The original value belongs to the **editing session** and must survive draft restoration. The synchronization baseline serves a different purpose.

Sprinkles already captures the opened batch in `src/ui/useBatchRecording.js:314` and supplies it at Save (`:446–455`). The existing merge implements these comparisons in `src/domain/merge.js:103–115`.

My original finding concerns the discarded conflict information in `src/store/repository.js:734–742`.

**Two successive offline corrections from freshly loaded forms produce no conflict.** The second editor starts from the first correction, regardless of whether it has synchronized.

## 8. Ownership and sign-out

**This is the most important new finding.**

I found central ownership enforcement but no corresponding binding of the local database to a maker.

| Evidence | Implication |
|---|---|
| `worker/api.js:101–106,123–136` | Authenticated requests resolve to a central maker |
| `src/store/db.js:3,85–91` | One database named `sprinkles`, with device synchronization state |
| `src/central/firstCopy.js:275–278` | Initial device state contains no maker identity |
| `src/main.jsx:63` | Existing synchronization state determines whether this installation has joined |
| `src/central/client.js:14–20` | Authentication rides the browser cookie |

A different authenticated maker could consequently encounter another person's local records or submit work under the wrong account. This is a code-path risk, not a demonstrated incident.

### Before shipping sign-out

1. Establish an opaque, stable maker ID from the authenticated server.
2. Partition local databases by maker, including drafts, catalog, pending operations and conflict copies.
3. Require the server to verify that the expected local owner matches the authenticated owner on synchronization requests.
4. Stop editors and synchronization across tabs before changing identity. Reject late callbacks from the previous session.
5. Quarantine existing unowned databases until ownership is established. Never automatically assign them to whoever signs in next.

### Is the waiting count sufficient?

**No.** `src/store/repository.js:1162–1180` excludes certain refused records and drafts. Pending conflict-copy clears are tracked separately (`:1553–1556`).

Sign-out needs a fresh inventory after flushing editors, including unsent records, unanswered submissions, refused changes, drafts and pending clears. Failed inspection must never report zero.

**Keep:** Lock the owner's complete local copy. Restore it only after authenticating the same maker. Explicit sign-out should disable offline reopening until reauthentication.

**Remove:** Warn explicitly about permanently losing local-only work, then remove the complete owner-specific copy. Other makers' copies must remain untouched.

## 9. Revised likelihood over a month

These are qualitative estimates for his current habits, before new constraints. They are not measured frequencies.

| Rank | Finding | Likelihood | Evidence |
|---|---|---|---|
| 1 | Interrupted draft persistence or save | Low–moderate | Realistic kitchen interruption, code analysis |
| 2 | Stale Next version overwrite | Low | Browser probe, requires underlying change |
| 3 | Destructive catalog mismatch | Low | Demonstrated browser workflow involving Import |
| 4 | Unsent local collision | Very low | Constructed repository test |
| 5 | Delayed draft deletion | Very low | Constructed overlap |
| 6 | Regressive synchronization | Very low | Constructed response ordering |
| 7 | Oversized request | Extremely low | Synthetic payload |

The ownership risk is currently dormant with one maker. It becomes a release blocker when account switching becomes possible. I also downgrade the urgency of database scaling until measurements justify it.

**My first change would be to establish verified maker ownership of every local copy before implementing sign-out. The single rule I would ask him to accept is one active editing window per browser, with a safe handover.** It preserves his offline kitchen workflow and browser preferences while removing a large class of unnecessary concurrency problems.
