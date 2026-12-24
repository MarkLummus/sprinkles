# Sprinkles · Drafts and synchronization
Architecture review · December 24, 2026 · application revision `29b65202`

## Decision

Keep local editing, IndexedDB, the Worker and the revision-based sync protocol. Change who decides whether work can be replaced. Today the page, draft writer, repository and server each answer part of that question with different information. **The most consequential failures occur before a network request.** A faster connection cannot restore an edit the browser has already discarded.

I would prioritize two release checks before relying on multi-tab imports. A draft must survive a missing catalog item. A restored Next version draft must never overwrite a changed version without review. The new Correct fix addresses one important path. It does not establish either guarantee for other draft kinds.

This is a review of a snapshot, not a certification of the live site. Paths below are relative to `app/src` unless prefixed with `app/worker`. The adjacent script reproduces five observations without writing to the working tree.

## What actually lives where

| Scope | Authority | What survives |
|---|---|---|
| Open editor | React state and refs | Keystrokes until the next durable write. Hidden, exit and unmount flushes are best effort. |
| Same origin and browser storage partition | IndexedDB | One draft row per version ID, saved records, catalog, sync state, conflict copies and notes. Two tabs can share these. Different browsers on one Mac generally cannot. |
| Coordination between tabs | Web Locks, BroadcastChannel and local subscriptions | Claims, hints and notifications. No durable content history. |
| Other browsers and devices | Worker and D1 | Saved recipes, versions, batches and retained conflict copies. An unfinished draft stays local. A normal file export also omits drafts. |

A **draft** is unfinished local typing. A **held change** is a server result awaiting safe application. A **kept copy** preserves a conflicting saved record. A **set-aside note** tracks an incoming record that could not be applied. Treating these as interchangeable makes both troubleshooting and recovery harder. A synced device can still contain the only copy of unfinished work.

### Current write and read paths

1. An existing version normally gets an exclusive draft claim before the main restore read. Separate shared locks tell sync which records are being edited. A draft row also guards specific records while the editor is closed. The exclusive lock and the sync guard serve different purposes. See `ui/openPens.js:94–141`, `ui/useKeptDraft.js:396–429`, `store/repository.js:117–154`.
2. The page refreshes its records and checks whether the draft fits. Dirty typing is queued after 250 ms. Writes are serialized within a writer. The writer retains a failed pending record in memory when possible. The data store accepts a replacement by draft family. See `ui/useKeptDraft.js:84–113,455–535,573–656`.
3. Save writes IndexedDB. New recipe and first-version Edit integrate draft deletion into that transaction. Other editors save, then ask the hook to remove the draft. A local save can succeed while the network is unavailable.
4. On open, return to visibility, reconnect, restored page or a local change, the runner requests sync. Local changes debounce for one second. Offline retries back off while visible and work is waiting. A passive foreground page has no periodic freshness guarantee. See `ui/DeviceState.jsx:49–122,190–240`.
5. One sync runner normally pulls pages, retries set-aside records, derives unsent changes by comparing local records with their bases, marks outgoing bodies before sending, then pulls again after server writes and attempts held changes. The client stores a pull page and its cursor together. The Worker checks dependencies, recognizes repeated operations, makes merge decisions and uses guarded batched writes. See `central/sync.js:371–445`, `store/repository.js:1189–1393`, `app/worker/changes.js:284–350,390–427,584–610`.
6. Batch changes merge by **churn and tasting**, not individual fields. Two edits to different fields inside churn still conflict. For a server clash the submitted part wins and the displaced record is kept. A batch or child can also prevent changing a version in place. The domain and Worker merge files compared byte-for-byte equal at review time.

## Findings in priority order

### 1 · High — A failed restore can destroy recoverable typing

**Evidence:** Code and Claude's two-engine verification, quick task 261223-rsk, promise 4. I did not repeat the browser walk.

A tab imports a new problem definition and saves a draft that refers to it. An older tab reads the new draft with its old catalog. The draft fails validation. The page deletes it and can open a blank editor. A reload first can avoid this particular case. The same boolean also represents an unknown schema, a missing batch, unsafe data and incompatible fields. Those conditions require different responses.

`ui/CatalogContext.jsx:5–19` caches reference data. `ui/useRecipeData.js:33–43,95–102` retries page reads when a revision changes, but its separate queries do not include a consistent catalog snapshot. `domain/draft.js:307–340` tests compatibility. `ui/useKeptDraft.js:479–499` converts failure into deletion.

**Change:** Stop automatic deletion first. Return a reason such as stale reference data, missing target, newer schema or malformed data. Retry once against a coherent snapshot. Preserve any unresolved row in a recovery area before freeing its slot. Block blank autosave from replacing it. Never render untrusted payloads directly. Provide recover, export safely or explicitly discard. Invalidate catalog caches after import, including in other tabs. A broadcast improves freshness but a missed broadcast must remain safe.

### 2 · High — Restored Next version can use the wrong comparison record

**Evidence:** Code trace and Claude's browser probe logs in both engines. The comparison recorded sucrose at 70 when typing, 81 after another change and 70 after Save, with “Version saved.” I did not independently run this browser probe.

Edit carries a base fingerprint. Correct carries an amendment baseline and now rebases unchanged parts. Next version stores the form and opening time but no original content baseline. Restore loads the old form while Save over this version checks against the version just loaded. The repository can correctly conclude that nothing changed *since reopening* and still overwrite a newer amount. Normal sync holds reduce exposure. Import can change the underlying version independently.

See `ui/useKeptDraft.js:586–610`, `ui/useVersionPen.js:252–259,285–286`, `store/repository.js:26–54`, `domain/recordDraft.js` function `keptAmendOver`.

**Change:** Persist the original version identity and a content precondition when typing starts. A server revision alone misses unsent local changes. Recheck inside the save transaction. On divergence, retain the draft and show differences or offer Save as new version. For legacy drafts with no reliable base, prohibit silent overwrite. Do not label today's version as yesterday's baseline. Test import, reopen, edit during save, and a new batch or child appearing.

### 3 · High impact, conditional — A local collision can bypass conflict retention

**Evidence:** Independent repository probe using seeded records. It supplies two writers with the same baseline, bypassing UI locks. It establishes the storage behavior, not the frequency of overlapping editors.

A saves “offline A” in churn. Before sync, B saves “stale B” in churn from the original baseline. B wins. Only B is waiting for upload. A is absent from the batch, metadata, notes and kept copies. The server cannot preserve a value it never receives. This differs from two sequential intentional edits where B saw A.

`domain/merge.js:103–115,172–180` reports clashed parts. `store/repository.js:721–744` uses the merged body but does not persist a displaced unsent value. When the stored value equals the server base it can instead adjust the base to prompt a server clash. That tactic cannot protect an unsent value. `saveRecipe` at lines 782–805 has its own stale-save policy and should be tested separately.

**Change:** For a stale local save with overlapping changes, refuse the overwrite and preserve the draft, or atomically retain the displaced local value and surface a conflict. Keep the existing disjoint-part merge. Never depend on a future server round trip to produce the only recovery copy. Use the same policy for imports where a local record has unsent edits, with explicit confirmation for an intentional replacement.

### 4 · High impact, conditional — Draft ownership and save completion are not durable

**Evidence:** Independent repository probe plus transaction review. Normal exclusive Web Locks mitigate overlapping writes. The fallback allows editing if locks are absent or a request fails. New creation also takes a separate path.

A plan is replaced by an amendment for the same version. A delayed delete for the plan removes the amendment. Both kinds belong to one family. The repository does not compare the draft instance or generation. Separate from that race, a crash between saving a new batch and deleting its draft can leave the old draft available for another Save with a fresh ID. That crash sequence is a risk inferred from the code.

See `ui/openPens.js:120–141`, `store/repository.js:605–682,986–1042`, `ui/useBatchRecording.js:455–489`, `ui/useKeptDraft.js:138–169`.

**Change:** Give the draft a stable instance ID and increasing generation. Require the observed pair for replace, cancel, discard and commit. A replacement gets a fresh ID even if the prior slot was deleted. A stale write must not recreate a consumed draft. Close and drain the writer before committing. Atomically check the target, save the record, record any conflict and consume the exact draft. Reuse the existing creation transaction pattern. If the transaction fails, leave the draft available. Retrying a new-batch commit must reuse its operation or batch ID.

### 5 · Medium — A late sync result can move local state backwards

**Evidence:** Two independent forced-order probes. After pages at sequences 60 then 45, the newer body survived but the cursor became 45. After successful acknowledgments at revisions 2 and 3, replaying revision 2 reset the base to 2 and queued the already acknowledged newer body again. No user record loss was demonstrated.

The usual Web Lock serializes runs. Its fallback lease lasts 60 seconds without renewal. Multiple pages, requests and retries can exceed it. A lease acquisition error also permits unlocked execution. A delayed callback after another runner progresses is therefore worth defending against. Server operation deduplication cannot order local callbacks.

See `central/sync.js:25,268–302`, `store/repository.js:1230–1240,1256–1338,1383–1387`.

**Change:** In the same device and data epoch, ignore regressive cursors and stale acknowledgments. Check the stored outstanding operation before clearing it, including refusal handling. Preserve legitimate same-revision late answers and explicit reset paths. Renew or fence fallback leases. Test suspension through expiry, a second runner finishing first, lost replies and an old refusal arriving during a new send.

### 6 · Medium, size-dependent — A valid-sized set of changes can exceed the request limit

**Evidence:** Independent synthetic transport probe. Two roughly 530 KB version payloads and a new recipe stayed in one send. The real Worker request parser returned HTTP 413. This tests framing only. It does not show that existing Sprinkles recipes approach this size or that the synthetic bodies pass domain validation.

`central/sync.js:72–114,420–440` limits individual changes and prefers 256 KB chunks but keeps a recipe and new versions together. `app/worker/changes.js:61–81` enforces 1 MiB for the entire envelope. Count splitting alone is insufficient.

**Change:** Measure the complete encoded request including clears. Keep a valid first version with its new recipe, then send descendants in dependency order. If even the minimum unit cannot fit, retain it with an actionable error and continue unrelated work. Verify exact boundaries, multi-byte text and retry behavior.

### 7 · Design risks — Recovery, freshness and growth

- **First copy** deliberately replaces local record stores and removes drafts outside the incoming version set. Standard export excludes drafts. Before changing this contract, test an existing offline store joining for the first time and offer a recoverable local snapshot. See `domain/firstCopyDrafts.js`, `store/repository.js:938–941,1078–1103`. This is an intentional policy with a recovery cost.
- **Autosave** can fail and remain pending only in memory. Present distinct states for editing, saved here, waiting for sync and needs attention. Verify write failure followed by navigation, quota failure and hard close. Do not promise recovery of keystrokes that never reached IndexedDB.
- **Scale** is a measured-work question. Each sync context reads eight stores, even for a small page. Waiting-change detection rescans records. Page loading reads all versions and batches. Benchmark realistic and 10× notebooks before adding indexes or a durable dirty queue. Measure elapsed time, records read, transaction duration and blocked writes. No production performance regression was established.

## Proposed architecture

Keep the current storage and transport. Move correctness into a small set of repository operations shared by every editor. React owns form input, focus, routing and presentation. It should never infer permission to delete data from a failed render or validation.

| Operation | Contract |
|---|---|
| Open | Read target, draft, dependencies and relevant catalog together. Return editable, already open, stale, or recoverable with a reason. |
| Persist | Check draft ID and generation, preserve the original comparison data, then advance the generation. Report durable success or a visible failure. |
| Commit | Compare saved target with original base, apply domain rules, retain any displaced work and consume the exact draft in one transaction. |
| Discard | Require an explicit action and matching draft identity. Stale cancellation does nothing. |
| Apply remote result | Reject obsolete results, defer guarded records durably, update record and metadata together, then notify views. |
| Import or first copy | Preflight affected local work, retain unresolved drafts, change catalog and records consistently, then invalidate readers. |

Keep three concepts separate. **Draft generation** protects the typing session. **Original content** protects the saved record the user saw. **Central revision and cursor** order synchronization. A timestamp or a single counter cannot substitute for all three. In particular, keep the last acknowledged server body separate from the editor's original merge input. Today some save paths alter the sync base to induce a later conflict. Migrate those paths only after replay and lost-reply tests cover both models.

### Options considered

| Option | Recommendation |
|---|---|
| Current pull model plus a server change notification | Useful if two devices stay foregrounded. Send a small “new changes available” hint, coalesce and pull by cursor. Retain reconnect and visibility checks. Measure freshness first. |
| WebSockets as the authority for edits | Defer. They do not cover offline typing, imports, crash recovery, stale comparisons or different browser stores. |
| Require installation or switch to native | Defer for this problem. It changes the number of entry points without resolving two devices editing independently. |
| Live collaborative editing or CRDTs | Defer unless simultaneous coauthoring becomes a product goal. Recipe lineage, immutable batch history and explicit conflict recovery still require domain rules. |
| Drafts that travel across browsers | Treat as a separate feature. Start with explicit handoff of a named snapshot and its base. Never silently promote incomplete typing to a saved recipe. Define ownership, duplicate recovery and retention before automatic sharing. |

## Delivery and verification order

1. **Stop destructive paths.** Preserve incompatible drafts, refresh catalog data, and guard Save over for restored plans. Include an older open app tab in rollout testing. An old reader that deletes unknown shapes can undermine a new draft format. Ship tolerant readers before new writers, and isolate new data if older clients can still delete it.
2. **Make local writes safe.** Introduce conditional persistence and atomic consumption one editor at a time. Start with new batch and Correct. Exercise no locks, forced lock rejection, import during editing, an interrupted transaction and retry after a lost UI response.
3. **Harden sync independently.** Protect metadata from stale completions, cover fallback leases, and enforce request boundaries. Preserve existing merge, lineage and operation replay semantics. Avoid combining these changes with a protocol rewrite.
4. **Simplify the page.** Move restore decisions into pure functions and snapshot reads into the repository. Remove superseded effects only after parity tests. Add freshness notifications only if observed delays warrant them.

Use fast deterministic interleavings for each change. For each release candidate run one shared Chrome and WebKit matrix for crashes, two tabs, stale catalog, imports and disconnected devices. Verify actual iPad resume and storage behavior before claiming device coverage. A useful release invariant is that every acknowledged save or durable draft remains current, explicitly discarded, intentionally superseded by an informed edit, or recoverable. A green test count alone cannot prove it.

## Review evidence and limits

The focused Vitest run passed 720 tests across 12 files, including the first three characterization probes, so 717 were existing tests. The final five probes passed separately. These probes assert the weaknesses of the reviewed revision. Reverse their expectations when using them as regression tests. The script adds test cases and exposes the chunking helper only in a temporary Git archive. It uses fake IndexedDB and the real Worker request parser, with no network calls or production writes.

Review evidence includes code, local task summaries, prior browser logs and the isolated tests. I did not rerun the complete application suite, live D1, real multi-device sessions or the full browser matrix. The review does not establish how frequently these conditions occur. It found no evidence that a specific user's data has already been lost.
