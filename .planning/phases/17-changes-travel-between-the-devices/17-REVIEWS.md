---
phase: 17
round: 1
reviewers: [opencode-astra, opencode-qwen, opencode-carbon, opencode-neon, opencode-ergo, opencode-glm, opencode-deepseek, claude-fable]
reviewed_at: 2026-12-16T00:23:05Z
plans_reviewed: [17-01-PLAN.md, 17-02-PLAN.md, 17-03-PLAN.md, 17-04-PLAN.md, 17-05-PLAN.md, 17-06-PLAN.md, 17-07-PLAN.md, 17-08-PLAN.md, 17-09-PLAN.md, 17-10-PLAN.md, 17-11-PLAN.md, 17-12-PLAN.md, 17-13-PLAN.md, 17-14-PLAN.md, 17-15-PLAN.md, 17-16-PLAN.md]
models:
  opencode-astra: "openrouter/openai/gpt-6.3-astra#high"
  opencode-qwen: "openrouter/qwen/qwen4-max#high"
  opencode-carbon: "openrouter/google/gemini-4-carbon#high"
  opencode-neon: "openrouter/google/gemini-4-neon#high"
  opencode-ergo: "openrouter/amazon/ergo-1.0#high"
  opencode-glm: "openrouter/z-ai/glm-5.4#high"
  opencode-deepseek: "openrouter/deepseek/deepseek-v4.1-flash-1214#high"
  claude-fable: "claude-fable-5-2 (reasoning=high)"
model_sources:
  opencode-astra: "pinned"
  opencode-qwen: "pinned"
  opencode-carbon: "pinned"
  opencode-neon: "pinned"
  opencode-ergo: "pinned"
  opencode-glm: "pinned"
  opencode-deepseek: "pinned"
  claude-fable: "pinned"
---

> Note: opencode-astra, opencode-qwen, opencode-carbon, opencode-neon, opencode-ergo, opencode-glm, opencode-deepseek share the opencode adapter; their consensus is cross-model, not cross-tool. claude-fable ran as a separate headless lane (`.planning/review-lanes/fable-lane.sh`) on the same prompt file (373,101 bytes, repo at fd079163). This was a trial run of all eight lanes (Mark, 2026-12-15).

# Cross-AI Plan Review — Phase 17

<!-- gsd:plan-revision-conflicts:begin -->
## Plan-Revision Conflicts
<!-- gsd:plan-revision-conflicts:end -->

## OpenCode Review (opencode-astra)

I found a first-copy gap: a newly joined device can skip older kept copies because it starts syncing from the last ordinary record’s sequence. I’m also checking the save races and whether the proposed browser walks can reproduce them.
A local test confirmed the two version-edit paths disagree: the first-version check returned `has-child`, but `saveVersion(..., { expected })` saved the same parent. I also confirmed that a recipe without its first version fails the existing first-copy check. Both cases need explicit acceptance tests before sending is enabled.
# Phase 17 — Cross-AI Plan Review

**Coverage:** 16 of 16 plans reviewed.

**Verification basis:** I inspected the repository at `fd079163`. There are no differences under `app/` between that commit and `974f6b69`, the baseline cited by the plans. I also ran two targeted, in-memory Node checks against the existing repository and first-copy validator. Both confirmed discrepancies described below.

Evidence references beginning with `17-` are relative to `.planning/phases/17-changes-travel-between-the-devices/`. References beginning with `16-` and `15-` are relative to their respective phase directories.

The proposed implementation does not exist yet. Findings about its behavior are deductions from the specified algorithms and existing source, distinguished from behavior I reproduced directly.

## 17-01

**Summary:** The pure merge module is the right architectural starting point. However, the proposed pull decision table contains ordering errors, and its version-lock assumptions are stronger than the existing device-side enforcement. These are foundational issues because subsequent plans treat this module as authoritative.

### Strengths

- **The two-part batch merge matches the actual record model.** `app/src/domain/batch.js:188-205` constructs separate `churn` and `tasting` blocks, and `app/src/domain/batch.js:218-224` replaces both on correction while stamping `changed`. Comparing each block against its base is necessary and appropriate.
- **Extracting canonical equality preserves an existing, tested mechanism.** `app/src/domain/firstVersion.js:58-81` sorts object keys, preserves array order and distinguishes absent properties from properties holding `undefined`. Moving this implementation unchanged avoids introducing another equality definition.

### Concerns

- **HIGH — The pull decision order defeats the pen guard for new records.** `17-01-PLAN.md:198-205,209` explicitly requires decisions in the listed order, with “no local record: apply” before the guard. A newly arriving batch therefore lands while an edit pen is open on its version. The existing save transaction then sees the batch and refuses the edit (`app/src/store/repository.js:250-264`). A new child has a second problem: guarding it by its own ID does not guard the parent it locks.
- **HIGH — A stale arrival can move the base backwards.** The equality/adopt branch precedes the old-revision/skip branch (`17-01-PLAN.md:200-201`). A delayed revision 2 whose body equals the current local body can replace revision 4's metadata. More seriously, it can mark a deliberate local revert as already sent.
- **HIGH — CLASH-03 is not currently enforced on every device.** The first-version rule checks for children (`app/src/domain/firstVersion.js:25-30`), but the regular version pen checks only batches (`app/src/ui/RecipePage.jsx:373`, `app/src/ui/useVersionPen.js:240-257`), and its repository transaction likewise omits children (`app/src/store/repository.js:26-36`). I reproduced this with `standard-base-v1`: `firstVersionRefusal` returned `has-child`, but `saveVersion` with the expected record successfully changed its label.
- **MEDIUM — The Sheet code rule is incomplete.** The plan checks whether another ID holds the code (`17-01-PLAN.md:157-158`). The actual rule also prohibits changing the code of an existing ID, even to an unused code (`app/src/domain/sheetCode.js:253-264`). The proposed decision does not preserve that invariant.

### Suggestions

- Check obsolete revisions before adoption. Evaluate guards before creating or updating a record, including dependencies on the guarded parent.
- Add device-side child-lock enforcement to the regular save-over path, with a regression test using the existing Standard Base seed.
- Include immutable Sheet code and lineage checks in both ordinary version writes and D-11 restores.
- Add table cases for guarded new batches, guarded new children and an older equal-body arrival over a newer base.

**Risk Assessment: HIGH.** These cases affect the core guarantees that a pull cannot disrupt work and that a locked version remains unchanged.

## 17-02

**Summary:** Centralizing the approved words and precedence is a good way to keep the bar and page consistent. The tests need a more precise model of simultaneous conditions, and the page needs defined behavior for failures with no waiting records.

### Strengths

- The proposed state vocabulary maps directly to the existing shared component's accepted states (`app/src/ui/library/BarStatusItem.jsx:31-48`).
- Reusing `dayMonthWords` is appropriate; it already handles missing dates and returns the application's established wording (`app/src/domain/batch.js:45-57`).

### Concerns

- **MEDIUM — The precedence tests contradict each other.** `17-02-PLAN.md:114-115` requires each phrase to win with every later condition true, but also requires offline to suppress `signedOut` and `failed`. The first and third rows of the proposed exhaustive table cannot satisfy both instructions. The board explicitly describes the offline exception (`.planning/sketches/021-sync-in-the-bar/five-states.html:1303`).
- **MEDIUM — A failed pull with nothing waiting has no defined page wording.** The failure block is “Couldn't send N changes” (`17-02-PLAN.md:25`). The client can fail on GET, including an invalid JSON response or timeout (`app/src/central/client.js:42-50,61-65`). A failed check can therefore yield “Couldn't send 0 changes,” which misstates what happened.
- **LOW — Announcement deduplication is specified by changing words rather than cause.** The board says needs attention is announced once per cause (`five-states.html:1303`), whereas `17-02-PLAN.md:28` compares phrases. A changing waiting count can repeat the same attention cause.

### Suggestions

- Normalize offline-dependent conditions before applying the precedence table, and test the normalization separately.
- Define the failed-check state with zero waiting records and the announcement behavior when only the secondary count changes.
- Add an entry-word case for a batch without a churn date; the actual Pineapple batch has one (`app/src/data/pineapple.js:85-88`).

**Risk Assessment: MEDIUM.** The implementation is bounded and easy to test, but the unresolved cases could produce misleading status information.

## 17-03

**Summary:** The additive migration and unified incremental cursor are sensible. The plan misses the relationship between that new cursor space and the existing first-copy flow, which can permanently omit kept copies on newly joined devices.

### Strengths

- The existing schema already provides a per-maker counter and indexed record sequence (`app/worker/migrations/0001_central.sql:5-10,13-23`). A separate kept-copy table can share this ordering without rewriting existing records.
- The proposed preamble optimization addresses real repeated reads. `app/worker/api.js:103-114` and `app/worker/seed.js:25-27` currently read the central version, maker and seed status separately.

### Concerns

- **HIGH — First copy skips historical kept copies.** The existing `/api/copy` selects only `records` (`app/worker/api.js:66-80`). The device persists the last record's sequence as its cursor (`app/src/central/firstCopy.js:266-279`). With a kept copy at sequence 40 and a subsequent ordinary record at 41, a newly joined device starts incremental sync after 41. The query specified in `17-03-PLAN.md:28` will never return the kept copy at 40. This violates D-04 and D-06 (`17-CONTEXT.md:33`).
- **HIGH — Existing first-copy consistency checks are incompatible with some permitted partial sends.** The validator refuses a recipe without a version, missing parent or missing cited batch (`app/src/central/firstCopy.js:76-100`). The new central write rules allow individual records to be refused while accepting related records. I ran `wholeCopyProblems` on the seed plus one recipe without its root version; it returned `The recipe extra has no version in the copy.` The first-copy flow then stops before writing anything (`app/src/central/firstCopy.js:243-252`).
- **MEDIUM — The ownership scan is narrower than the plan implies.** `app/worker/central-scan.test.js:59-65` specifically checks SQL referring to `records`. It does not extend its ownership check to either new table. The proposed migration adds both tables (`17-03-PLAN.md:26`), but the scan file is absent from the change list.

### Suggestions

- Give first copy an explicit kept-copy bootstrap. A separate initial incremental cursor of zero, with monotonic record adoption, is one option that preserves the Phase 16 wire contract.
- Add a fresh third-device join test after several clashes, a Clear and unrelated later writes. Verify both the entry list and exported kept bodies.
- Define a central consistency rule for related records before allowing partial sends.
- Extend ownership regression coverage to the new tables.

**Risk Assessment: HIGH.** The incremental sync path can appear correct on existing devices while a newly joined device receives an incomplete or unusable copy.

## 17-04

**Summary:** The additive IndexedDB upgrade follows the project's established pattern. The browser trial contains an infeasible seed edit and will become nondeterministic when automatic sync is enabled.

### Strengths

- Guarded object-store creation is consistent with `app/src/store/db.js:47-90`. The existing versionchange transaction provides the rollback mechanism the plan intends to exercise.
- Testing the actual old build through Update is materially stronger than testing only an artificial database fixture. The existing walk already implements this transition (`16-first-copy-walk.mjs:376-455`).

### Concerns

- **HIGH — The specified Pineapple save-over cannot be performed.** `17-04-PLAN.md:125` expects an edited Pineapple version with saved grams. Pineapple has one version and an existing batch (`app/src/data/seed-recipes.js:51`). The regular save-over control is offered only when `batches.length === 0` (`app/src/ui/RecipePage.jsx:373`). Saving a new child instead changes the fixture and its expected route.
- **MEDIUM — The old-profile equality check races the final build's sync.** `17-04-PLAN.md:28,125` requires every old row, including `syncMeta` and `syncState`, to remain deep-equal after the new app boots. The provider mounts immediately on a joined device (`app/src/main.jsx:73-89`). Once open-time sync exists, it can send the deliberately waiting edit and update those rows before the walk reads them.
- **MEDIUM — Moving version pins alone will leave a failing test.** `app/tests/db-upgrade-11.test.js:178-184` asserts the exact eleven-store list and length, in addition to asserting the version number. The plan's instructions at `17-04-PLAN.md:98` should explicitly update those assertions.

### Suggestions

- Use `standard-base-v2` for the editable seed fixture. The seed contains both Standard Base versions and no batches (`app/src/data/seed-recipes.js:53`).
- Hold the new build's first sync response until the migration snapshot is captured. Then release it and verify that the waiting edit sends and the draft survives.
- Update the exact store-list assertions alongside the version pins.

**Risk Assessment: MEDIUM.** The schema change itself is low risk; the required upgrade proof is currently unlikely to pass reliably.

## 17-05

**Summary:** This is the most consequential plan in the phase. A record-level compare-and-swap protects two writers updating the same record, but it does not protect decisions made from other records. The proposed idempotency and response contracts also leave concrete convergence failures.

### Strengths

- Keeping the Worker copies byte-identical is justified by the deployment mechanism. `app/scripts/deploy-checks.mjs:269-276` stages the Worker subtree, excluding its tests. Direct imports from `app/src` would not be available in that staged tree.
- The proposed rollback test with an intervening write (`17-05-PLAN.md:194-201`) is a meaningful improvement over testing only sequential requests. The existing record key and revision columns support the basic mechanism (`app/worker/migrations/0001_central.sql:13-22`).

### Concerns

- **HIGH — The lock decision has an unprotected read/write race.** The Worker reads version dependencies, decides in JavaScript and later checks the revision of the record being written (`17-05-PLAN.md:29,169`). Consider two requests:
  1. An edit reads version V at revision 1 with no batch.
  2. A batch made from V arrives and commits. Because its `madeFrom` equals V, it does not rewrite V.
  3. The edit's comparison against V revision 1 still succeeds.

  The result is a version changed after its batch arrived. The current schema stores those as distinct rows (`app/worker/migrations/0001_central.sql:13-23`). The same issue applies to a concurrently created child and to Sheet code uniqueness across different version IDs.

- **HIGH — The proposed rollback mechanism does not cover a failed D-11 restore.** `17-05-PLAN.md:169` ties the operation-log read-back to the sent record. A batch insert can succeed while the separate version restore's conditional update affects zero rows. The batch's operation row still has a valid revision. No specified assertion forces that restore failure to roll back the transaction.
- **HIGH — A `same` response is not idempotent.** The plan explicitly declines to log it (`17-05-PLAN.md:30,104`). If a send is initially `same`, a later edit commits, and the original request is delivered again, it can become a stale clash and replace the later edit. That contradicts SYNC-03 and the repeat guarantee at `17-05-PLAN.md:39`.
- **HIGH — A mixed batch clash can return the wrong effective body.** The merge rule can preserve a newer central churn while accepting a conflicting incoming tasting (`17-01-PLAN.md:147-151,171`). Yet the POST contract returns `body` only for `merged` and `late` (`17-05-PLAN.md:27`), and the device treats `clash` as exactly the submitted body. The device can consequently store the wrong churn under the correct revision, with nothing waiting.
- **MEDIUM — A recipe can be committed without its root version.** The tracer explicitly stores a recipe alone (`17-05-PLAN.md:122`). The local application deliberately creates both atomically (`app/src/store/repository.js:187-213`), and first copy rejects that incomplete state.
- **MEDIUM — The tests introduced by the previous plan require an incompatible method header.** `17-03-PLAN.md:142` pins `Allow: GET` for PUT on `/api/changes`; this plan changes it to `GET, POST` (`17-05-PLAN.md:164`) but does not list `changes.workers.test.js` among the files to update.

### Suggestions

- Use a transaction-level guard covering the entire decision snapshot. For this single-maker workload, a conditional check against the observed maker sequence is simpler than independently protecting every relationship. Ensure failure aborts the entire write batch.
- Assert success of every required conditional mutation, including restores.
- Persist successful no-op outcomes and make repeated operation results immutable.
- Return the authoritative stored body whenever it may differ from the submitted one, including mixed clashes.
- Add deterministic workerd tests that pause both requests after their reads, then force each commit order for edit versus batch, edit versus child, and two new versions sharing a Sheet code.
- Treat a recipe and its first version as a dependent unit when deciding what may commit.

**Risk Assessment: HIGH.** As written, the transaction can violate CLASH-03 and the wire contract can leave two devices permanently disagreeing about a supposedly synchronized batch.

## 17-06

**Summary:** The repository is the correct place to implement device-side sync transactions. The principal omission is that several paths which write incoming data do not receive the same guards, validation and revision checks as `applyPulled`.

### Strengths

- The existing first-copy transaction explicitly aborts on failure and waits for every queued operation (`app/src/store/repository.js:604-638`). Reusing that pattern for a page and its cursor is sound.
- The optional export section is compatible with the current file reader. `app/src/store/transfer.js:686-734` validates named sections, and `app/src/store/transfer.js:914-923` explicitly selects the sections sent to `importAll`.

### Concerns

- **HIGH — `applySent` can overwrite a record beneath a newly opened pen.** `17-06-PLAN.md:24` replaces the local record for `merged` or `late` when it still equals the sent body. This does not check whether the maker opened a pen or created a draft while the request was in flight. A changed version can invalidate a draft, which the real restore logic deletes quietly (`app/src/ui/useKeptDraft.js:364-374`).
- **HIGH — `retrySetAside` and `applyHeld` do not specify the complete pull decision.** The retry API has no `openPens` argument, and the release rule checks only guard and local/base equality (`17-06-PLAN.md:28-29,153-158`). Neither explicitly requires rechecking newer revisions, current Sheet codes, or a waiting batch dependency. A formerly invalid or held record can become stale before it is released.
- **HIGH — `madeFrom` is reconstructed rather than captured.** `waitingChanges()` reads the version currently stored on the device (`17-06-PLAN.md:23`). `createBatch` captures rows and scale definitions, not the complete originating version (`app/src/domain/batch.js:188-205`), while `saveBatch` writes only the batch (`app/src/store/repository.js:305-309`). A later import or overlapping change can alter the version before sync, causing the Worker to restore a version the maker did not use.
- **HIGH — Import can overwrite a locked local version.** `importAll` checks Sheet codes and catalog conflicts, then puts all incoming rows without checking batches or children (`app/src/store/repository.js:435-451`). Keeping it unchanged, as required at `17-06-PLAN.md:33`, permits a locked version to change on the importing device until the central store intervenes.
- **MEDIUM — The proposed per-record validator does not reproduce all relevant checks.** `validateVersion` delegates code immutability and uniqueness to the repository (`app/src/store/transfer.js:579-585`). Parent and recipe resolution are separate checks in `importStore` (`app/src/store/transfer.js:835-872`), and supported record shape versions are checked separately in first copy (`app/src/central/firstCopy.js:91-99`). The new `recordProblems` does not cover all of these.
- **MEDIUM — The existing export test will fail.** `app/src/store/repository.test.js:220-232` asserts both the exact transaction store names and exact return keys. This test file is missing from the plan's change list.
- **MEDIUM — D-08's retry behavior is changed without resolving the decision.** The approved wording requires asking for the record again (`17-CONTEXT.md:35`); the plan substitutes revalidation of the cached payload (`17-06-PLAN.md:105`). That cannot recover a bad response whose central record is already correct and whose sequence has not changed.

### Suggestions

- Use one guarded, monotonic incoming-record application routine for pulls, send answers, held releases and retries.
- Capture batch provenance in device sync metadata atomically with batch creation. Define the fallback for batches already waiting on Phase 16 devices.
- Keep locked imports as pending late edits separately from the visible locked version.
- Add tests for an incoming answer during an open pen, a held record superseded by a later revision, and an import between batch creation and send.
- Give set-aside records a real refresh mechanism and update the existing export transaction test.

**Risk Assessment: HIGH.** Several independent write paths can undermine the very guard the repository is intended to centralize.

## 17-07

**Summary:** The client and fake are well placed, but the proposed contract and fault injector are substantially weaker than the research's required test ladder. Sharing a pure decision function does not establish that the real Worker and fake apply those decisions identically.

### Strengths

- The existing client already centralizes the abort controller, manual redirects, credentials and cache handling (`app/src/central/client.js:56-87`). The proposed extension preserves this mechanism.
- The existing network gate checks for exactly one transport call and literal API paths at every `send` call (`app/tests/hosting-repo.test.js:106-120`). The proposed signature can preserve that gate.

### Concerns

- **HIGH — The chaos wrapper cannot generate several promised failure cases.** `17-07-PLAN.md:155-163` implements single-request failures, a lost answer, a redirect and delay. It omits duplicate delivery after an intervening write, reordered delivery, and explicit mid-run 426 and updating responses. These are required in `17-RESEARCH.md:360-361` and `.planning/ROADMAP.md:393`.
- **MEDIUM — The contract tests are primarily structural.** `app/worker/contract.workers.test.js:60-77` checks status, headers, error words and object keys. A POST that reports the wrong revision, winner body, kept ID or outcome can satisfy those checks. The new contract cases at `17-07-PLAN.md:32,130` contain no multi-step clash or restore sequence.
- **MEDIUM — The fake's existing state and copy implementations assume immutable records.** `app/tests/fake-central.js:108-125` uses `stored.length` as the current sequence and filters the stored array without sorting. Once existing rows receive new sequence numbers, those assumptions stop holding.
- **MEDIUM — A successful JSON object is not necessarily a valid sync response.** `app/src/central/client.js:44-47` accepts any non-array object. The existing first-copy engine separately validates the envelope and monotonic pagination (`app/src/central/firstCopy.js:137-167`). Equivalent incremental-response validation has no clear owner.

### Suggestions

- Add a programmable request scheduler with explicit hold, release, duplicate, reorder and repeated-failure operations.
- Execute shared stateful request sequences against both the fake and local workerd, comparing final record bodies, revisions, sequence numbers and kept copies.
- Specify and test response-envelope validation before any repository mutation, including result-to-operation matching and a non-advancing cursor.

**Risk Assessment: HIGH.** The proposed ladder could pass while important real transport and persistence failures remain untested.

## 17-08

**Summary:** The orchestration has a reasonable basic shape, especially the pull-before-send order and the second pull. Its reliance on content differences alone is insufficient to recover every interrupted save, and the chunking, locking and retry contracts require more precise invariants.

### Strengths

- Only advancing the cursor from a committed pull is consistent with the current cursor persistence mechanism (`app/src/central/firstCopy.js:266-279`).
- A second pull after sending is valuable because kept copies and restored versions are distinct records with their own sequence numbers (`17-08-PLAN.md:24`, `app/worker/migrations/0001_central.sql:13-23`).

### Concerns

- **HIGH — A lost reply followed by a local revert can silently lose the revert.** The existing waiting rule considers only the current body and last acknowledged base (`app/src/domain/waiting.js:25-30`). Suppose the acknowledged body is X, the device sends Y, the Worker commits Y, and the reply is lost. The maker saves X again before the next run. The device now considers itself clean. Its next pull applies Y over X. The operation log cannot help because the device no longer knows it must reconcile the uncertain send.
- **HIGH — A second local save during a merged send can undo another device's change.** `17-06-PLAN.md:24` retains the newer local body while replacing the base with the merged answer. If the maker edited only tasting again while an earlier request was returning a new remote churn, the retained local body still contains the old churn. The next comparison against the merged base interprets that old churn as a fresh local edit. `completeRecord` rewrites both blocks (`app/src/domain/batch.js:218-224`), making this a real application path.
- **HIGH — The chunking requirements are mutually incompatible for valid data.** `17-08-PLAN.md:24,135` requires at most ten changes and a version with all its batches in one chunk. A version with ten new batches already requires eleven records. There is also no defined recovery when one encoded change exceeds the Worker's 1 MiB request cap (`17-05-PLAN.md:33`). The application currently permits unrestricted recipe prose (`app/src/store/transfer.js:224-235`).
- **HIGH — A failure can accidentally become continuous polling.** `newWork` is true for a waiting record the run did not send or see refused (`17-08-PLAN.md:24`). If the opening pull fails, every pre-existing waiting record meets that description. The provider schedules another run on `newWork`, defeating the three-attempt limit.
- **MEDIUM — The lease can expire during a normal retry sequence.** The 30-second lease (`17-08-PLAN.md:24`) is shorter than three ten-second request timeouts plus backoff (`17-08-PLAN.md:92,134`). Multiple pages and chunks extend the difference. The client actually allows each request to occupy its whole timeout (`app/src/central/client.js:61-65`).
- **MEDIUM — The two-device test setup is not implementable by merely choosing different database names.** `createRepository()` takes no database argument (`app/src/store/repository.js:70-80`); `openStore` uses a fixed name (`app/src/store/db.js:103-105`). The existing working technique is a separate `IDBFactory` per repository (`app/src/ui/FirstCopyPanel.test.jsx:66,88`).
- **MEDIUM — Sending's display timer is prohibited by the plan's own test.** Showing a slow, pending send at 500 ms requires a scheduled notification. `17-08-PLAN.md:137-140` forbids `setTimeout` outside retry sleeps. A snapshot read alone cannot cause a subscribed React component to render at that threshold.

### Suggestions

- Persist a small in-flight operation record before transmission, containing the submitted body, base, identity and local generation. Keep content comparison for ordinary waiting detection.
- Reconcile subsequent local saves against the exact submitted snapshot, preserving remotely merged parts the later save did not change.
- Define dependency-aware chunk splitting, byte accounting after serialization, clear-count limits, and per-record handling for an oversized operation.
- Track work created during the run by generation rather than by unsent-body membership.
- Bound the ladder's convergence loop and assert central state as well as both device states. `17-08-PLAN.md:166-170` currently specifies “until neither has anything waiting,” which can conceal a lost change or hang on a permanent refusal.
- Separate the one-shot display timer from polling and fake its scheduler in tests.

**Risk Assessment: HIGH.** The interrupted-send and overlapping-save cases can silently change the final result while every device reports zero waiting changes.

## 17-09

**Summary:** Placing the engine in the existing provider is appropriate. The proposed wiring does not yet establish either cross-tab pen protection or a complete notification path when held data is released.

### Strengths

- The provider is already mounted only for joined devices in central-enabled builds (`app/src/main.jsx:73-89`).
- The existing `useSyncExternalStore` subscription includes a server snapshot (`app/src/ui/DeviceState.jsx:26-28`). Preserving that pattern is important for the project's static-render tests.

### Concerns

- **HIGH — The acknowledged cross-tab gap can affect typed work.** `17-09-PLAN.md:24,78` provides a tab-local registry. The durable draft does not appear until the 250 ms debounce expires (`app/src/ui/useKeptDraft.js:450-513`). A pull in another tab during that interval can change the underlying record. On a later restore, a mismatched draft can be deleted (`app/src/ui/useKeptDraft.js:364-374`). The gap extends beyond an untouched pen.
- **HIGH — Releasing a held record bypasses the engine's applied revision.** `17-09-PLAN.md:117` calls `repository.applyHeld()` directly. The repository's `changed()` signal carries no affected record or recipe IDs (`app/src/store/repository.js:97-108`), and the provider's existing effect merely recounts changes (`app/src/ui/DeviceState.jsx:50-63`). There is no specified call that publishes the returned `applied` list to the engine.
- **MEDIUM — The engine subscription lifecycle is incomplete.** A ref prevents duplicate references across effect replays, but an engine owning a `BroadcastChannel` also needs an explicit subscription and disposal lifecycle. The proposed public engine contract at `17-08-PLAN.md:23` has no disposal method.

### Suggestions

- Have the engine own `releaseHeld()`, update its revision and affected IDs, and publish the same cross-tab event it uses for a normal pull.
- Establish cross-tab guard visibility before allowing another tab to apply an incoming change. Test two pages sharing one browser context with a pen opened immediately before the pull.
- Require a stable cached `getState()` snapshot and mount/unmount tests for channel and listener cleanup.

**Risk Assessment: HIGH.** The proposed provider cannot yet guarantee that an open pen protects its underlying data or that released changes become visible immediately.

## 17-10

**Summary:** The bar implementation can reuse more existing refresh infrastructure than the research recognized. The plan nevertheless contains directly contradictory acceptance tests, a narrow-screen accessibility regression and an incomplete offline-state subscription.

### Strengths

- Raising `storeRevision` is a concrete working refresh mechanism. `app/src/ui/Shell.jsx:865` passes it through the Outlet; `RecipeList.jsx:29-55`, `NotebookPlace.jsx:29-83` and `PrintSheet.jsx:28-29` actually consume it.
- The existing Shell already owns a persistent polite region with separately keyed lines and `aria-atomic="false"` (`app/src/ui/Shell.jsx:658-683`). Reusing it avoids duplicate standing announcements.

### Concerns

- **HIGH — The plan requires mutually exclusive tests to pass.** `17-10-PLAN.md:100` says to retain every existing assertion. `app/src/ui/Shell.behind.test.jsx:226-239` requires no status at 723, and `:250-258,393-403,430-431` requires no item on joined devices that are not behind. These are precisely the behaviors Phase 17 changes.
- **MEDIUM — Passing no second phrase below 724 removes it from the accessible name.** The approved narrow board expressly retains the count in the link's name (`.planning/sketches/021-sync-in-the-bar/sync-state-under-724.html:2375`). The component renders the count only if `second` is supplied (`app/src/ui/library/BarStatusItem.jsx:48-55`); its CSS already hides it visually below 984 (`app/src/ui/library/BarStatusItem.css:74-86`).
- **MEDIUM — The 320-pixel height assertion contradicts the board.** `17-10-PLAN.md:31` requires 68 px even at 320. The approved board records a 112 px two-row header for the two longest first phrases at that width (`sync-state-under-724.html:2375`).
- **MEDIUM — Reading `navigator.onLine` during render does not subscribe to loss of connectivity.** `17-10-PLAN.md:100` derives the offline status during render. Without an offline listener, a device can remain visibly “Up to date” after the network disappears until another state change forces a render.

### Suggestions

- Explicitly supersede the obsolete Phase 16 assertions while retaining the no-provider and behind-state regressions.
- Pass `second` at every width and let the library's existing CSS determine visibility.
- Test the 320 px wrapping exception, including large counts.
- Expose one reactive connectivity value to the Shell and This device page. An offline event should update the display without starting a network run.

**Risk Assessment: MEDIUM.** The bar architecture is sound, but the current acceptance criteria are impossible to satisfy together.

## 17-11

**Summary:** The page design largely aligns with the shared component library and existing sign-in behavior. The most material omission is the failure path when draft flushing does not succeed.

### Strengths

- The sign-in navigation has an existing service-worker exception (`app/sw/sw.js:29-32`, `app/sw/routes.js:32`). The joined-device Shell also already removes the marker after return (`app/src/ui/Shell.jsx:684-685`).
- `StateBlock` provides the required single-action slot, lead reference and result slot (`app/src/ui/library/StateBlock.jsx:20-35`), and the shared button implements a real busy state without disabling keyboard focus (`app/src/ui/library/Button.jsx:31-42`).

### Concerns

- **HIGH — Awaiting the draft flush does not guarantee success.** `flushAllKeptDrafts` resolves `false` on a failed write or unsettled writers (`app/src/ui/useKeptDraft.js:208-221`). `17-11-PLAN.md:28,165-174` describes flushing and navigating but does not require checking for `true`. Navigating after a false result can discard work.
- **MEDIUM — The helper extraction is incomplete.** `withSignin` and `withoutSignin` both depend on private `partsOf` (`app/src/ui/FirstCopyPanel.jsx:66-89`). Moving only `dropSignin` and `withSignin`, as directed at `17-11-PLAN.md:174`, leaves a dependency behind.
- **MEDIUM — Send now's result is not automatically announced.** The approved board requires focus on the Lead after Send now and an announced result (`.planning/sketches/021-sync-in-the-bar/this-device-page.html:1303`). The result component renders an ordinary paragraph (`app/src/ui/library/ResultLine.jsx:12-22`). The plan explicitly tests focus after Clear, but does not specify this equivalent behavior after Send now.
- **MEDIUM — The entry ordering has no complete data model.** The board says newest first (`this-device-page.html:1303`). `17-06-PLAN.md:30,158` orders entries by sequence, but the proposed local notes do not carry an ordering field. An unsent create has no central sequence to use.

### Suggestions

- Navigate only after a `true` flush result. Add a test with a failing writer and assert that navigation never occurs.
- Extract the entire address manipulation helper set with focused tests for existing query strings and fragments.
- Scope manual results to the particular Send now press, move focus to the Lead and pass the result to the existing announcer.
- Give device-only notes an explicit, stable interleaving rule with central entries.

**Risk Assessment: HIGH.** The sign-in recovery action crosses a full-page navigation boundary, where a failed draft write cannot be repaired after leaving.

## 17-12

**Summary:** The existing keyed route and page-status region are useful integration points. The proposed guard misses an actual editable surface, and the notification model can suppress the very held-change notice it promises.

### Strengths

- The page status anchor lives outside the keyed `RecipePage`, so it can survive a remount (`app/src/router.jsx:61-72,104-115`).
- A targeted recipe remount is justified because the current data hook loads records primarily on version ID changes (`app/src/ui/useRecipeData.js:34-65,85-104`).

### Concerns

- **HIGH — A pull can destroy an in-progress Rename.** `RecipeBand` deliberately owns its own editing state independently of the pen (`app/src/ui/RecipeBand.jsx:8-23`). `RecipePage` reports only `derivePenState({ mode, amendingBatchId })` to the route (`app/src/ui/RecipePage.jsx:318-321`). The new key at `17-12-PLAN.md:24-25` will therefore remount a page whose recipe name or description is being typed, discarding those fields.
- **HIGH — A held-only pull has no guaranteed revision to trigger its notice.** The engine raises its applied revision when a record or kept row is written (`17-08-PLAN.md:27`). Holding a record writes only `syncMeta.incoming` (`17-06-PLAN.md:25`). The notice hook is expressly triggered by a revision rise (`17-12-PLAN.md:24`). A run that holds its only incoming record can consequently say nothing.
- **MEDIUM — A pending refresh can be lost when another change to the same recipe applies during a pen.** `useRecipeData` caches the recipe's version list (`app/src/ui/useRecipeData.js:85-104`). A sibling version arriving during a pen may apply successfully, but the hook only remounts when no pen is open and the revision rises. Closing the pen does not necessarily generate another revision.
- **MEDIUM — Clear can produce a false new clash notice.** A cleared kept row retains its clash reason and receives a new sequence (`17-05-PLAN.md:32`). The planned applied lists classify kept rows by reason (`17-08-PLAN.md:27`), without distinguishing a newly kept copy from a clearance of an existing copy.

### Suggestions

- Register inline Rename as protected work and test both Save and Cancel after a remote rename arrives.
- Separate an incoming-event revision from the committed-record refresh revision, or define one revision that advances for holds as well.
- Retain deferred refreshes until the pen closes, even if none of the affected records was held.
- Test a Clear arriving while the affected recipe is on screen and require no new clash notice.

**Risk Assessment: HIGH.** There is a reachable loss of unsaved text and a missing notification path for SYNC-06.

## 17-13

**Summary:** The event-driven strategy matches the product decision. The distinction between user writes and engine writes needs to become explicit; otherwise the implementation can both lose wake-ups and create retry loops.

### Strengths

- The existing repository emits changes only after successful record transactions, excluding draft and reference-table writes (`app/src/store/repository.js:90-108`). This is a useful starting point for after-save synchronization.
- The provider already has a StrictMode-safe one-check pattern (`app/src/ui/DeviceState.jsx:23-48`). Reusing it for the opening run is appropriate.

### Concerns

- **HIGH — A skipped run in another tab need never be retried.** `17-08-PLAN.md:25` returns without a request when the lock is busy. `17-13-PLAN.md:25,118-123` only refreshes local state upon receiving a `ran` message. If a second tab saves after the holder has captured its send list, the second tab can miss its after-save opportunity entirely. A holder that applies nothing may not even emit a message.
- **HIGH — Existing waiting records can cause indefinite retries after failure.** `17-13-PLAN.md:24` unconditionally follows `newWork`. The definition at `17-08-PLAN.md:24` does not distinguish records that existed before a failed pull from records saved during the run. This contradicts D-13 (`17-CONTEXT.md:44`).
- **MEDIUM — Genuine saves and bookkeeping share a single signal.** The current listener has no event payload (`app/src/store/repository.js:99-105`). The proposed repository calls it for every sync write, including held releases and outcome writes (`17-06-PLAN.md:34`, `17-08-PLAN.md:108`). Suppression based solely on `running` is sensitive to the exact ordering of asynchronous callbacks.
- **MEDIUM — A separate open-time check can establish `behind` while a run continues.** The plan explicitly starts both side by side (`17-13-PLAN.md:79`). The existing check returns only `behind` or `unknown` (`app/src/central/deviceState.js:11-15`). No explicit cancellation or no-send transition is specified when the check reports a newer data version.

### Suggestions

- Track a monotonic local-write generation, independently of refresh notifications and engine bookkeeping.
- Preserve one pending wake-up for a tab that loses the lock. Emit a completion message even when the holder performed no writes.
- Test a permanently offline device with waiting records using fake timers well beyond the retry budget; assert that no additional request occurs until a genuine event.
- Define how the engine stops when the device is known to be behind.

**Risk Assessment: HIGH.** These failure modes directly affect event-only synchronization, convergence and request volume.

## 17-14

**Summary:** The two-browser-context walk is an appropriate end-to-end test, but the current server helper destroys the state required by one of the central scenarios. Several specified device spikes also have no executable check.

### Strengths

- The local dev entry really does delegate signed-in API requests to production `handleApi` (`app/worker-dev/index.js:89-97`). Using it exercises substantially more than an intercepted browser mock.
- The existing `joinDevice` helper waits for Ready and presses Start through the real controls (`16-api-fake.mjs:125-128`). It is suitable for the proposed device setup.

### Concerns

- **HIGH — Restarting the referenced server loses the modified D1 database.** `17-14-PLAN.md:121` proposes stopping the server, modifying its persisted database and starting it again. `15-offline-walk.mjs:154-160` explicitly removes and recreates the scratch site on every `startServer` call. The modified record disappears. A restart also invalidates any test that expects previously sent central data to survive.
- **MEDIUM — The default walk's expected results contradict its actions.** `17-14-PLAN.md:22` expects “Sent 1 change.” Task 1 instead presses after automatic synchronization and expects “Nothing to send” (`:98`). It also nudges B immediately after A's save, without waiting for A's one-second debounce and central commit.
- **MEDIUM — The print check distinguishes neither DOM presence nor output medium.** The print route is nested under Shell (`app/src/router.jsx:146-160`). Its header is hidden by `@media print`, not removed from the screen route (`app/src/styles/print.css:849-860`). The planned assertion at `17-14-PLAN.md:30` could fail a correct build or miss a printed regression.
- **MEDIUM — The required iPad spikes are left unmeasured.** `17-RESEARCH.md:345,351` explicitly calls for iPad recount timing and lock behavior, including backgrounding and a skipped second tab. `17-14-PLAN.md:31,143` schedules only the Mac recount and an iPad row set without those measurements.
- **MEDIUM — The pen walk exercises Cancel only.** `17-14-PLAN.md:25` does not cover Save after a held change, a kept draft across remount, or a newly arriving batch that locks an edit. Those are materially different paths in the existing application (`app/src/ui/useBatchRecording.js:440-465`, `app/src/ui/EditRoute.jsx:66-81`).

### Suggestions

- Give the local server a reusable persistence directory outside the recreated scratch site, isolated by mode and engine.
- Use explicit request/commit barriers. Exercise a manual send with waiting data and a subsequent empty check separately.
- Verify screen and emulated-print visibility independently.
- Add an iPad recount row and a same-origin, two-tab lock row. Include the Save branch and a remounted draft in the browser walk.

**Risk Assessment: HIGH.** The end-to-end acceptance suite presently cannot reliably establish that its central-state scenarios are exercising the intended conditions.

## 17-15

**Summary:** The browser-to-board comparison is a strong design acceptance method. The plan has a concrete dependency-ordering error and insufficient control over transient synchronization states.

### Strengths

- The earlier comparison script already measures actual element geometry with separate tolerances for boxes and style values (`16-behind-conform.mjs:48-51,188-219`).
- The planted deviation follows a working precedent. `16-behind-conform.mjs:395-402` deliberately changes padding, checks that the comparison detects it, and restores the original value.

### Concerns

- **HIGH — The plan reads an artifact produced in its own parallel wave.** `17-15-PLAN.md:6` depends only on 17-13, while Task 2 requires `17-sync-walk.mjs` (`:98`). That file is created by 17-14, which is also in wave 9. Both plans also build into and empty the same scratch output directory (`17-14-PLAN.md:101,124`, `17-15-PLAN.md:82,104`).
- **MEDIUM — The waiting state can disappear before it is measured.** Task 1 saves through real controls and measures the resulting status (`17-15-PLAN.md:79`). The preceding event plan intentionally sends the change a second later (`17-13-PLAN.md:23`). Geometry, interaction and focus measurements across two engines need deterministic control over that transition.
- **MEDIUM — The comparison omits the most constrained wide-layout cases.** `17-15-PLAN.md:21` names five boards and does not explicitly compare actual Phase 17 waiting and attention text at 724–1099. The earlier tools comparison intentionally did not hold the status item's width because its available state was Update needed (`16-tools-conform.mjs:19-24`). The approved target explicitly includes the long phrase at 1024 and the 983/984 cut (`.planning/sketches/021-sync-in-the-bar/README.md:129-135`).

### Suggestions

- Make 17-15 depend on 17-14, or extract a shared browser fixture into an earlier plan and give both walks independent scratch directories.
- Hold and release responses to stabilize waiting, sending and failure states without replacing the rendering logic.
- Include the actual longest Phase 17 phrase beside Update at the approved width cuts, plus the 320 px wrap exception.

**Risk Assessment: MEDIUM.** These are primarily acceptance reliability and execution-order issues, but they can block the final gate.

## 17-16

**Summary:** The final gated deployment is appropriate for a phase introducing central writes. Its verification requirements currently include output the deploy script never emits and regression checks that the planned changes necessarily invalidate.

### Strengths

- The actual deployment mechanism stages committed Worker files, runs a dry-run bundle, then applies migrations before upload (`app/scripts/deploy.mjs:223-248,323-331,419-434`). The plan correctly builds on that ordering.
- Adding the new route to `outsideTargets` fits the existing mechanism (`app/scripts/deploy-checks.mjs:148-151`). `app/scripts/deploy.mjs:469-472` iterates those targets after deployment.

### Concerns

- **HIGH — The required migration evidence does not exist in the deploy output.** `17-16-PLAN.md:113,126` requires `MIGRATE PASS` naming `0002_sync.sql`. The script captures Wrangler's output internally and logs only `MIGRATE PASS` (`app/scripts/deploy.mjs:427-434`). No planned task changes that script. A successful production deployment can leave the checkpoint impossible to satisfy.
- **HIGH — Adding the outside target breaks tests omitted from the plan.** `app/scripts/deploy.test.mjs:238-244,255-259,373` asserts exact requested URL sequences. The plan modifies `deploy-checks.test.mjs` but omits `deploy.test.mjs`. The actual deployment runs its test gate before staging (`app/scripts/deploy.mjs:213-218`).
- **HIGH — Reusing the Phase 16 checks requires deliberate replacement of obsolete assertions.** `16-behind-conform.mjs:330` requires a joined device with no status item, and `16-first-copy-walk.mjs:230,484,501,563` requires database version 11. The assumption that the old comparison still passes because the behind words remain unchanged (`17-16-PLAN.md:82`) is false.
- **MEDIUM — The final record treats unresolved correctness issues as UAT observations.** `17-16-PLAN.md:96` carries forward the cross-tab pen gap. The roadmap's deployment gate requires actual protection of open pens and drafts before a sending build deploys (`.planning/ROADMAP.md:112,394`).
- **MEDIUM — Production CPU evidence depends on service capabilities that are not established here.** The plan allows path splitting “where the reading allows” (`17-16-PLAN.md:113`) but otherwise requires GET and POST readings. Those specific live-service dimensions remain an open verification question.

### Suggestions

- Accept the actual migration success line plus a verified migration-ledger or schema read-back, or explicitly change and test the deployment logger to report applied migration names.
- Update all exact outside-target expectations, including `deploy.test.mjs`.
- Inventory each inherited check before implementing the final script. Replace superseded assertions with named Phase 17 equivalents while retaining the unaffected checks.
- Make the corrected concurrency, idempotency and pen-protection scenarios mandatory pre-deployment gates.
- Record aggregate CPU evidence as such if route-specific measurements are unavailable.

**Risk Assessment: HIGH.** Even aside from the synchronization defects, the proposed final gate cannot currently pass and produce its specified evidence without unplanned changes.

---

# Cross-plan assessment

## Overall verdict

**Risk: HIGH — revise before execution of the core synchronization plans.**

The decomposition into a pure rule, Worker, repository, client, engine and UI is appropriate. The main weakness is the assumption that independently correct operations compose into a correct synchronization protocol. The missing cases occur at the boundaries between those operations.

In particular, a shared pure merge function does not by itself guarantee that the database state it examined is still current, that the client receives the merged body, or that the device can distinguish a second save from a retry of the first.

## Highest-priority corrections

| Priority | Finding | Plans affected | Requirement at risk |
|---|---|---|---|
| P0 | Protect the complete central decision snapshot, including batch and child relationships | 17-01, 17-05 | CLASH-03 |
| P0 | Preserve uncertain sends and subsequent local edits through lost answers and restarts | 17-06, 17-07, 17-08 | SYNC-03, CLASH-02 |
| P0 | Return and adopt the authoritative body for mixed batch clashes | 17-01, 17-05, 17-06 | CLASH-01, CLASH-02 |
| P0 | Enforce locked versions locally, including regular save-over and import | 17-01, 17-06, 17-12 | CLASH-03 |
| P0 | Protect every incoming-data write path and every editable surface | 17-01, 17-06, 17-09, 17-12 | SYNC-06 |
| P0 | Make first copy compatible with kept copies and partial central writes | 17-03, 17-05, 17-06 | STORE-01, SYNC-08 |
| P1 | Prevent unintended retry loops and lost cross-tab wake-ups | 17-08, 17-13 | SYNC-03, SYNC-04 |
| P1 | Repair browser fixtures, wave dependencies, inherited test pins and deploy evidence | 17-04, 17-10, 17-14–16 | Phase acceptance |
| P1 | Complete the iPad performance and cross-tab lock spikes | 17-08, 17-14, 17-16 | SYNC-04, SYNC-05 |

## Missing acceptance scenarios

I would add these to the phase's mandatory test ladder. Each should verify the central record, both local records, both bases, waiting counts and exact kept-copy contents where applicable.

| Scenario | Required outcome |
|---|---|
| Edit and batch both read the same unlocked version; batch commits before edit | Version stays as churned; edit is kept exactly once. |
| Edit and new child race against the same parent | A child cannot coexist with an edit committed after it locked the parent. |
| Both change tasting; only one changes churn | Winning tasting and newer churn both survive on every device, with one kept copy. |
| Server commits Y, reply is lost, maker saves original X before retry | The deliberate revert to X survives and is reconciled. |
| Maker saves again while a merged answer is outstanding | The later edit does not undo an unrelated remotely merged part. |
| A previously `same` operation is delivered after a later edit | Replay causes no write and no new clash. |
| Third device joins after clashes, a Clear and later unrelated saves | Every kept copy appears in Export; only uncleared copies appear in To look at. |
| Recipe creation contains a refused root version | Unrelated changes proceed, and another device can still complete its first copy. |
| New remote batch arrives during a local edit | The local pen remains usable; Save and Cancel each follow the approved rule. |
| A different tab pulls between the first keystroke and draft persistence | Typed work remains recoverable. |
| Remote rename arrives while the local Rename fields are being edited | Neither field is discarded by a remount. |
| A permanent failure occurs before the waiting list is sent | Exactly the bounded attempts occur; no additional requests until another event. |
| A version and more than ten associated batches are imported | All valid records eventually arrive without dependency-order errors. |
| Draft flushing resolves false during Sign in again | No navigation and no discarded work. |

## Dependency and execution recommendations

1. **Revise 17-01 and 17-03 before wave 1.** Settle the authoritative response shape, revision ordering, batch provenance, dependent-record behavior and first-copy bootstrap together.
2. **Keep 17-05 and 17-06 coordinated.** Their current response and adoption contracts can disagree even when both implementations satisfy their respective plans.
3. **Require a real Worker integration rung before UI integration.** The research explicitly promises equivalent chaos scenarios against workerd and local D1 (`17-RESEARCH.md:360-361`). The implementation plans currently concentrate the ladder on the fake.
4. **Add a shared browser-fixture prerequisite or serialize 17-14 and 17-15.**
5. **Correct the wave-level deployment declarations.** Manual sending becomes reachable in 17-11 (`17-11-PLAN.md:65`), before automatic sending in 17-13. The safe-to-deploy declaration must be based on demonstrated correctness of the send and guard paths, including that manual path.

## Scope and performance

The pure domain rule, existing repository seam, unchanged data version, optional export section and reuse of shared components are all defensible choices. I would retain them.

I would reconsider the categorical rejection of any durable in-flight operation metadata. The existing content-derived waiting count is useful for recognizing ordinary unsent edits; it does not encode the difference between an acknowledged base, a possibly committed operation and a newer local save. A small durable in-flight journal addresses that distinction without introducing a second general-purpose queue.

The CPU harness and free-tier measurement separation are appropriate under D-14. However, the iPad recount and frozen-tab behavior still need actual device measurements. The Mac figures do not settle those decisions.

## Verification limits

- **Verified directly:** existing application source, repository transactions, record constructors, first-copy checks, Worker schema and routing, client behavior, UI components, approved board text, regression assertions, browser-walk helpers and deployment scripts.
- **Reproduced locally:** the child-locked parent accepting a regular guarded save, and first-copy validation rejecting a recipe without a version.
- **Not runtime-verified:** the proposed merge implementation, D1 transaction rollback behavior, production CPU measurements, Cloudflare Access POST expiry behavior, physical iPad behavior and screen-reader announcements. These require implementation or access to the relevant environment.

**Recommendation:** Do not authorize a sending deployment on the current plan's evidence. The key question for the revision is whether the protocol can preserve the maker's *latest intended change* when the device cannot tell whether its previous send committed. The present plans establish several forms of duplicate protection, but they do not yet establish that stronger guarantee.

---

## OpenCode Review (opencode-qwen)

I'll verify these plans against the actual codebase. Let me start by reading the core files they reference.
The boards are single-line HTML; let me extract the exact phrases to verify the words claims.
One more check on the conformance tolerance approach, since the boards note WebKit/Chrome width differences:
# Cross-AI Plan Review — Phase 17: Changes travel between the devices

**Verification method.** I read the referenced source before reviewing: `app/src/domain/firstVersion.js`, `batch.js`, `waiting.js`, `lineage.js`, `sheetCode.js`; `app/src/store/db.js`, `repository.js`, `transfer.js`, `seedTables.js`; `app/src/central/client.js`, `firstCopy.js`, `deviceState.js`; `app/worker/api.js`, `seed.js`, `migrations/0001_central.sql`, `central-scan.test.js`, `test-setup.js`; `app/src/ui/Shell.jsx`, `DeviceState.jsx`, `deviceStateContext.js`, `ThisDevicePage.jsx`, `FirstCopyPanel.jsx`, `EditRoute.jsx`, `useKeptDraft.js`, `shellUpdate.js`, `library/BarStatusItem.jsx`, `router.jsx`, `main.jsx`; `app/tests/hosting-repo.test.js`, `api-contract.js`, `fake-central.js`, `client.test.js`; `app/scripts/deploy-checks.mjs`; `app/vitest.config.js`; the sketch 021 boards and README; the Phase 15/16 walk helpers; and the update-pattern note. I also re-fetched the Cloudflare D1 limits page and counted the seed (39 records: 8 recipes, 19 versions, 12 batches — confirmed by running `seedRecipeGroups`).

**Overall.** These are unusually well-grounded plans. Nearly every `file:line` claim I checked is accurate (canonical at `firstVersion.js:62/79/94`, `buildChurn`/`buildTasting` at `batch.js:100/145`, `changed: now` at `batch.js:223`, the GET-only gate at `api.js:101`, `showStatus = behind && !below724` at `Shell.jsx:324`, the quiet misfit-draft delete at `useKeptDraft.js:369-384`, the syncMeta row shape at `firstCopy.js:266-273`, `STORE_SCHEMA_VERSION = 9` at `transfer.js:63`, the DB_VERSION pin at `first-copy.test.js:121`, `outsideTargets` at `deploy-checks.mjs:148`, worker-only staging at `deploy-checks.mjs:272-277`). The board words quoted in 17-02 match the sketches character-for-character (I extracted them from the HTML). The wave dependency graph is consistent and the deploy gate holds at every wave. My substantive findings are five: an idempotency gap for unlogged `same` outcomes (17-05), no real-browser cross-tab coverage anywhere in the phase (17-08/17-14), a held-change trigger ordering gap on Cancel (17-06/09/12), a secret-scan regex that will false-positive on commit hashes (17-16), and duplicated `links` computation between Worker and fake (17-05/07).

---

## 17-01

**Summary.** The pure merge rule (`decideChange`, `mergeBatch`, `sendOrder`, `decidePulled`) plus the move of `canonical`/`sameRecord`/`fingerprint` into `canonical.js`. This is the right first plan: every later plan calls it, and the decision table covers D-01, D-02, D-04, D-09, D-11, D-12, D-17 and the research's Pattern 2/5 tables. The move is safe as specified.

**Strengths.**
- The move preserves all importers: `repository.js:3` imports `sameRecord` from `firstVersion.js` and `EditRoute.jsx:5` imports `fingerprint`; the planned re-export keeps both working, and the guard that `firstVersion.test.js` passes unchanged is the right ratchet.
- Equality by `sameRecord`, never `fingerprint` (verified "not a security hash" at `firstVersion.js:91`) and never a clock — CLASH-01's core, with a `grep -c "Date"` acceptance gate.
- `sendOrder` (recipes → existing-version edits → new versions parent-first → batches) directly answers research Pitfall 5; the D-11/D-17 rows are tests, not prose.
- The `baseRev 0` against an existing row → clash path (Pitfall 14) is explicitly a behavior line, which is what makes D-15's import-as-save work without a new import path.
- The unsafe-key check is consistent with the device's own validators: `transfer.js:128` already refuses row ids in `UNSAFE_KEYS` (`seedTables.js:12`), so the research's claim that "`__proto__` row ids are legal data" is stale (it dates to T-03-10, `.planning/STATE.md:266`, before the validator check existed). Refusing them in the merge cannot strand any record the current app can legally create. Good.

**Concerns.**
- **MEDIUM — `links` is caller-computed and will be implemented twice.** `decideChange` takes `links` (`locked`, `codes`, `version`, `versionLocked`, `keptLate`) computed by the caller. 17-05 computes them in `app/worker/changes.js` and 17-07 computes them again in `tests/fake-central.js`. The pure rule is shared, but the *inputs* to the rule are not — a drift in link computation (e.g., "locked by a batch other than this one") passes R2 and fails only in R3, or worse, passes both symmetrically. Research Pitfall 8's "one rule" guarantee is only half-delivered.
- **LOW — `keptLate` dedup scope is ambiguous.** Task 2 says "with an equal body already in `links.keptLate`: keep null", and `links.keptLate` is "the bodies already kept with why late for that version" — no cleared/uncleared qualifier. 17-05 reads "uncleared late kept rows". If cleared copies are excluded, a third batch from the same edit re-creates a late entry the maker already cleared. Define the scope once, here.
- **LOW — `decidePulled`'s action order puts "no local record → apply" before any guard.** That matches research Pattern 5 and is safe for new batches/children (they rewrite nothing), but it means a new batch can land for a version whose amend draft is kept; the draft's fit check (`draftMatchesVersion(record, version, batches, catalog)`, `useKeptDraft.js:368`) includes batches. A new batch doesn't remove the amended batch, so fit should hold — but add a test with a kept amend draft + a pulled second batch to pin it.

**Suggestions.**
- Add a pure `linksFor(...)` (or extend `merge.js` with a link-builder over plain row arrays) that both the Worker and the fake call; copy it byte-for-byte alongside `merge.js` and extend the parity test. This closes the drift risk cheaply.
- Pin `keptLate` = uncleared late copies (matching 17-05) in the header comment, with a test.
- Add the amend-draft + new-batch pull case to `mergeApply.test.js`.

**Risk assessment: LOW.** Exhaustive table-driven tests, pure module, no integration surface yet. The `links` drift risk is real but belongs to the callers (17-05/07) and is fixable there.

---

## 17-02

**Summary.** All sync words as one pure module. I extracted the phrases from `this-device-page.html` and `five-states.html`: every quoted line ("Saved on this device, not yet sent.", "Your sign-in ran out. Your changes are safe on this device and send once you sign in.", "Nothing is lost. Each is listed below.", "Sprinkles will try again. Your changes are safe on this device.", the four entry sentences, the three Result lines) matches the boards exactly. The phrase order matches README decision `decide-p17-bar-attention-or-offline` (`.planning/sketches/021-sync-in-the-bar/README.md:61`).

**Strengths.**
- The offline-suppression rule is board-drawn, not invented: five-states Notes say "With no connection, 'Sign in again' and 'Couldn't send' cannot be known, so the bar says Offline then anyway" — and lookAt/Update-needed still precede Offline, exactly as the plan's `barLine` specifies.
- `spokenLine`'s rules match the board Notes verbatim ("Not said: 'Sending'; and 'Up to date' after an ordinary save that went straight through… said when it follows Offline, needs attention, or a wait the maker could see").
- The five `BarStatusItem` states match `BarStatusItem.jsx:31` exactly; `dayMonthWords` exists at `batch.js:52`.
- Honest flagging: the recipe-clash entry, the late-child sentence, and "Pineapple, v2" vs the board's "Pineapple, version 2" (the board's sample data, confirmed by extraction) are all flagged for Mark's look row rather than silently shipped.

**Concerns.**
- **LOW — two entry wordings are not board-drawn** (recipe clash with "Open recipe"; late-child "has a next version"). D-09 says "the same words as a batch clash", which covers the clash sentence, but the late-child variant is new prose. It is flagged and on `look-sync-entry-words`; reword risk is small but real.
- **LOW — `pageBlock` deliberately excludes `behind`**, leaving the page's behind block as Phase 16 built it (`ThisDevicePage.jsx:41-53`). The composition (behind wins on the page; `barLine` orders behind second in the bar) is consistent, but the plan should state that a behind device that is also signedOut shows the Phase 16 block, not the signin block — otherwise 17-11's executor may compose them differently.

**Suggestions.**
- Add one test asserting the page's state precedence (behind > signedOut > …) so 17-11 renders what 17-02 tables.
- Keep the flagged words in a single exported list so 17-14's look row can quote them mechanically.

**Risk assessment: LOW.** Words are verified against the approved boards; the module is pure and table-tested.

---

## 17-03

**Summary.** Migration 0002 (op log + kept copies), GET `/api/changes` in one cursor space, per-route methods, and the one-batch preamble. All structural claims check out: the pipeline order at `api.js:94-110`, the GET-only gate at `api.js:101`, `records_by_seq` at `0001_central.sql:23`, `ensureSeeded`'s own `seed_rev` read at `seed.js:26`, and the scan rules at `central-scan.test.js:45-64`.

**Strengths.**
- **No ALTER on `records` is the right call, for a verified reason:** `ownerProblems` (`central-scan.test.js:61-64`) flags any SQL literal matching `TABLE records` without `maker_id`, and an `ALTER TABLE records ADD COLUMN …` cannot name `maker_id` (comments are stripped). Dropping research A10 (generated column) avoids both the scan conflict and the unverified production-D1 behavior.
- The UPGRADE_DB trial follows the update pattern's D1 paragraph (`.planning/notes/2026-12-13-update-pattern.md:39`) exactly; `test-setup.js` applies migrations via `applyD1Migrations`, which tracks applied migrations, so the filtered-then-full sequence works.
- Deferring the POST contract cases to 17-07 is correct and non-obvious: `client.test.js:119` runs `it.each(Object.entries(API_CONTRACT))` against the fake, so a case added here would fail until the fake answers POST. The flagged assumption shows the planner traced this.
- Per-route `methods` keeps the `wrongMethod` contract case (`api-contract.js:105-110`, `Allow: 'GET'`) true for `/api/state`; the 405-before-any-D1-call order is preserved and counted.
- The preamble batch is CPU lever 1 from the resolved debug note, and the refusal-order tests (403/400/426 before any D1 call) protect it.

**Concerns.**
- **MEDIUM — cross-table seq uniqueness is discipline, not constraint.** `records_by_seq` and the new `kept_by_seq` are each per-table; the single cursor space relies on every write path taking seq from `makers.seq`. Seed writes do (`seed.js:43-47`), and 17-05 plans to, but nothing *enforces* it. A future write path that computes `MAX(seq)` over one table silently breaks the pull (duplicate seqs → items lost or repeated). 
- **LOW — the UNION ALL query is within limits** (I verified the D1 limits page: max 5 SELECT terms in a compound statement; this uses 2; batch counts as one query against the 50/invocation free cap). No issue, but the plan should cite the 5-term cap so a later "add a third kind" change knows the bound.
- **LOW — the research's op-log sizing cites "the free plan's 5 GB";** the limits page says 5 GB is per *account*, 500 MB per *database* on Free. The conclusion (op log negligible) still holds at ~200 B/row, but the record should use the right number.

**Suggestions.**
- Add a workerd test (here or in 17-05) asserting that after mixed record/kept/clear writes, no seq appears in both tables and `makers.seq` equals the max — and a header comment in 0002 stating the invariant.
- Name the 5-term compound limit in the `changes.js` header.

**Risk assessment: LOW.** Forward-only migration, old-shape trial, read-only route, no caller yet. The seq invariant is the one thing to make explicit.

---

## 17-04

**Summary.** DB_VERSION 11→12 with guarded creates for `kept` and `syncNotes`, tried in fake-indexeddb and in WebKit/Chrome through the old build's own Update. This is the update pattern's kind 2 executed faithfully.

**Strengths.**
- Verified baseline: `db.js:12` is 11; the syncMeta/syncState guards at `db.js:85-90` are the exact pattern to extend; `upgradeStores` is deliberately synchronous (`db.js:14-19`), so the guarded creates cannot auto-commit the versionchange transaction.
- `ALL_STORES` at `db.test.js:37` holds 11 names → 13 with the two new stores, matching the plan's "thirteen stores".
- The pin moves are honest and guarded: `first-copy.test.js:121` (`expect(DB_VERSION).toBe(11)`) is the only such pin in that file (verified), and the plan requires a comment per moved pin.
- The browser trial reuses real, existing helpers: `makeOldBuild` (`16-first-copy-walk.mjs:376`, git-archive based), `failSyncMeta` (:119), `BOOT_LINE` with the curly apostrophe (:74, matching `main.jsx:62`), and the exported 15-walk helpers (`startServer` with `dev`, `freePort`, `openControlled`, `nudge`, `waitForUpdate`, `check`, `tally` — all verified present).
- `STORE_SCHEMA_VERSION` stays 9 and `DATA_VERSION` stays 1 (D-19), with grep guards against accidental raises.

**Concerns.**
- **LOW — "save a change to a seed version's ingredient grams" is underspecified.** Most seed versions have batches and are locked (`firstVersionRefusal`, `firstVersion.js:28`); a pen Save on them lands as a *child* version on a new URL. The walk's final assertion ("the page shows the pineapple version with the saved grams") must name the child's address, or use a seed version that is genuinely unlocked. An executor following the text literally could check the wrong page.
- **LOW — the old build with `SPRINKLES_CENTRAL=on` needs the dev entry's fake identity to join** (`joinDevice` from `16-api-fake.mjs`); the plan references it, but the mode description should say the old profile is made against the dev entry, not a static serve, since first copy requires `/api`.

**Suggestions.**
- Name the exact seed version and control path (or assert on the child URL) in Task 2's action.
- State that both old and new builds are served through the dev entry with the fake identity.

**Risk assessment: LOW.** Kind-2 upgrades are the best-trodden path in this repo (10→11 did exactly this), and the failed-upgrade mode proves the rollback.

---

## 17-05

**Summary.** POST `/api/changes`: the Worker's byte-copies of the rule, one read batch + one write batch, CAS on rev, the op log, kept copies, D-11/D-17 restores, clears, race retry, and a local CPU harness. The architecture is sound and the staging constraint is real (`stagedWorkerFiles`, `deploy-checks.mjs:272-277`, stages only `app/worker`, so byte-copies with a parity test — the `dataVersion.test.js` precedent, verified at its lines 5-16 — is the right mechanism). But the idempotency design has one gap that the phase's own chaos scenario can hit.

**Strengths.**
- The write-batch design is verified-plausible: the makers counter pattern already exists (`seed.js:43-47`), D1 `db.batch` is one transaction and counts as one query (re-verified against the live limits page today), and the CAS upsert with `RETURNING` was run in local workerd during research.
- The op-row NOT NULL read-back trick (a scalar subquery that returns NULL when the CAS didn't land, rolling the whole batch back) is a clever, testable way to make "decide against stale state" impossible to commit; Task 3's wrapper tests prove the rollback and the 503-busy end.
- Deterministic kept ids (`k-<opKey>-0/1`) make a retried batch after rollback write the same ids — a detail many plans miss.
- Clear as UPDATE with a new seq satisfies both D-07 and the REMOVALS scan (`central-scan.test.js:45-51`); the two-maker tests and `ownerProblems` keep SIGN-03.
- The CPU harness is local-only (no token, `bundleEnv` strips `CLOUDFLARE_*`, verified at `deploy-checks.mjs:286-294`), and D-14 correctly makes the 10 ms limit a reading, not a gate.

**Concerns.**
- **HIGH — `same` outcomes are not op-logged, so a replayed `same` send can regress the winner and fake a clash.** The flagged assumption says "a repeat of a same send after another device moved the record is decided again and can keep a copy, which loses nothing." Trace it: device A's body X equals the store's body (rev 6, sent earlier by B with identical content — CLASH-01's "same content is not a clash"), A's base is still rev 5. A sends → `same`, nothing logged. The reply is lost; A retries within the run (D-13). Meanwhile C writes Y (rev 7). A's retry now sees a stale base with different content → **clash: X wins, Y is kept as a copy**. The store's content regresses to the older X, and the maker gets a "Changed on two devices" entry for a transport duplicate. Nothing is silently lost (Y is kept), but this is precisely the failure the op log exists to prevent (research Pitfall 1), reintroduced for the `same` branch — and the ladder's named scenario "a send delivered twice (second after another device wrote)" only tests the `applied` branch. Pull-before-push does not cover within-run retries. Fix is cheap: log `same` results too (~200 B each); a replay then answers the stored `same`.
- **MEDIUM — retry detection parses D1 error text.** "On a batch failure whose cause is the op row's NOT NULL (the D1 error message names the constraint)" is brittle across D1/workerd versions; a wording change turns every race into a 500. The wrapper tests pin local behavior, but production D1's message is not under test. Prefer a stable error code if D1 exposes one, and treat *any* batch failure with a re-decide (bounded) rather than only constraint-named ones — re-deciding after an unrelated error is harmless because the batch rolled back.
- **MEDIUM — `links` computation is duplicated** (see 17-01): Task 2 writes the lookups in `changes.js`; 17-07 writes them again in the fake. Share a pure link-builder.
- **LOW — clears are unbounded within a send.** 100 clears × 2 statements + 50 changes × 3+ statements is several hundred statements in one batch. Legal (batch = one query; per-statement limits apply individually — verified), but a clears-heavy POST is a CPU outlier on the free plan. 17-08 chunks changes at 10 but says nothing about chunking clears.
- **LOW — the read batch's parameter shape is unspecified.** With ≤50 changes, per-key point reads stay under the 100-bound-parameter cap; an `IN (…)` list would not. Research's V5 row says `json_each`; the plan should too.

**Suggestions.**
- Log `same` outcomes in `applied_ops` and add the ladder case: *same send, reply lost, another device writes, replay → stored `same`, no kept copy, no regression*. This is the single most valuable change in the phase.
- Re-decide on any write-batch failure (bounded three tries), not only NOT NULL-named ones; keep the wrapper tests.
- Chunk clears (e.g., 25 per POST) in 17-08, or cap clears per send lower.
- Extract `linksFor` into the shared pure module and parity-test it.

**Risk assessment: MEDIUM.** The design is strong and mostly verified, but the `same`-replay gap is a correctness hole in the phase's central promise (CLASH-01 / SYNC-03) and should be fixed before execution, not discovered on the ladder.

---

## 17-06

**Summary.** The repository's additive sync methods: `waitingChanges`, `applySent`, `applyPulled`, `retrySetAside`, `applyHeld`, `lookAtEntries`, `clearEntry`, `pendingClears`, plus `recordProblems` and the Export's kept section. The seam discipline is verified (only `db.js` imports idb; `changed()` at `repository.js:99`; the abort-by-hand transaction pattern at `applyFirstCopy`, `repository.js:604-639`), and the design correctly keeps pulls out of `importAll`.

**Strengths.**
- The guard includes kept drafts, not just open pens — the verified Pitfall 4: `useKeptDraft.js:369-384` quietly deletes a misfit draft on restore, so holding any record whose version has a draft is the only safe rule. The drafts store keyPath `versionId` (`db.js:66`) makes the guard computable inside the transaction.
- `applySent` adopts the store's answer, never the local body (Pitfall 3), and keeps a mid-send second save waiting; the "local changed again since the send → base only" behavior line is exactly right.
- The cursor advances only in `applyPulled`'s transaction, never from a send (Pitfall 2), with an explicit edge test.
- Export's optional `keptCopies` key at schema 9 is verified safe both directions: `validateStoreFile` (`transfer.js:686-735`) reads only named arrays and never rejects unknown top-level keys, while `scanForUnsafeKeys` still covers the whole file; raising to 10 would indeed brick every existing export via `OLDER_EXPORT_MESSAGE` (`transfer.js:698-699`).
- D-15 needs no new import write path: `importAll` (`repository.js:420-463`) puts rows and `countWaiting` (`waiting.js:25-31`) derives waiting by content — verified.

**Concerns.**
- **MEDIUM — the Cancel path can strand a held change.** `applyHeld` is triggered by open-pen unregistration (17-09) and at run end (17-08). On Cancel, the draft is deleted and the pen closes; if unregistration fires before `deleteDraft` commits, `applyHeld` still sees the draft and holds. Crucially, **`changed()` never fires on draft writes** (`repository.js:92-96`), so there is no debounce backstop — the held change waits for the next sync event, contradicting the notice's "the change shows once you save or cancel." The plan must pin the ordering (await draft deletion before unregister, or call `applyHeld` again after `deleteDraft` resolves).
- **LOW — no parent-resolution check on pull.** `recordProblems` runs the shape validators + Sheet code rule, but `importStore`'s resolution gates (`transfer.js:820-850`, parent/recipe must resolve) have no pull equivalent. If a recipe is set aside and its versions arrive on a later page, the versions land as orphans. Mostly harmless (they become reachable when the recipe lands), but it should be a decided behavior, not an accident — consider holding records whose parent is absent-or-set-aside.
- **LOW — Sheet-code set-aside is permanent.** A version's `sheetCode` never changes (`sheetCodeProblems`' 'changed' kind, `sheetCode.js:230` ff.; the import message at `transfer.js:767-768`), so the named test "retrySetAside applies … once the stored version holding its Sheet code has another code" is unreachable through app controls — the test must mutate the store directly. Say so. Also, refused sends retry every event with no backoff; at one maker the cost is trivial, but note it.
- **LOW — `applySent`'s held-incoming drop rule needs a defined seq for `refused`.** "A held incoming whose seq is at or below the answer's seq is dropped" — a refused result carries no new seq; specify that refused drops nothing.

**Suggestions.**
- Add a behavior line: "Cancel with a held incoming: the draft delete resolves before the guard is re-read, and the held change applies with no request" — and make 17-09/17-12 implement to it.
- Decide orphan-on-set-aside explicitly (hold vs apply) and test it.
- Define `refused`'s effect on held incoming (none).

**Risk assessment: MEDIUM.** The transactional design is excellent and well-tested, but the Cancel-trigger gap touches SYNC-06's user-visible promise and the orphan behavior is undecided.

---

## 17-07

**Summary.** The client's two calls, the fake answering by the one rule, the shared contract cases, and the chaos wrapper. All the gates the plan must keep are verified: one transport call (`client.js:70`), literal `/api/` paths, `clientProblems`/`networkCalls` (`hosting-repo.test.js:106/127`), the `/api/copy` DIST marker (:172/266), and `__CENTRAL_STORE__` read by `main.jsx` alone (:256-259).

**Strengths.**
- The 503 rule change is correct and important: today *any* 503 reads `updating` (`client.js:42`); the plan makes `updating` require a JSON body with `error: 'updating'`, so Cloudflare's Error-1102 HTML page and the Worker's `busy` both read `failed` → "Couldn't send" → retry, per D-13/D-14. This is the right reading of the research's A2.
- `send(path, init)` keeps the single transport call and the fixed fields (`redirect: 'manual'`, `credentials: 'same-origin'`, `cache: 'no-store'`, signal — `client.js:70-77`); the opaque-redirect → `signedOut` mapping (`client.js:32`) is untouched, which is SIGN-04's detection half.
- The fake calling `decideChange`/`sendOrder` (never its own rule) plus one contract run on both sides is the verified anti-drift mechanism (`api-contract.js` header; `client.test.js:119`; `contract.workers.test.js` exists).
- The chaos switches (loseAnswer-after-apply, offlineAt, signedOutAt, stoppedAt-HTML, slow) map one-to-one onto the ladder's faults and need no new dependency.

**Concerns.**
- **MEDIUM — the fake re-implements the Worker's `links` lookups** (Task 2: "computing decideChange's links from its own list (the same lookups changes.js makes)"). "The same lookups" written twice is the drift surface 17-01's design left open. The contract cases test wire shape; deep merge equivalence rests on R2/R3 outcome tests. A shared pure link-builder (see 17-01/17-05) closes this.
- **LOW — A5 (POST after run-out answers opaqueredirect) is unobserved.** The plan flags it and Sign in again asks with a GET first (17-11), so the risk is contained; the device row settles it.
- **LOW — two lazily-made clients (10 s sync, 20 s first-copy)** is fine, but the header comment's "Every request is a GET" must change (the plan's grep gate checks this) and the kind list should document `busy`-as-failed.

**Suggestions.**
- Import the shared link-builder into the fake rather than re-deriving lookups.
- Add a contract case for a 503 with an HTML body → `failed` (it is the D-14 behavior and currently only a client unit test).

**Risk assessment: LOW.** additive, gate-protected, and the fake/Worker parity mechanism is the right one; the links duplication is the only structural wrinkle.

---

## 17-08

**Summary.** The sync run (lock, pull, retry, chunks, second pull, state) and the two-device ladder over the fake + chaos. The run's invariants are the research's hard-won ones, and all of them are present as tested truths.

**Strengths.**
- Pull-before-push; cursor never from a send; base := the store's answer; coalesced re-run; `newWork` excludes bodies sent or refused (no loop on a permanently refused record) — each is a named behavior with an injected `now`/`sleep`/`locks`/`channel`, which makes the timing rules (500 ms Sending, 1 s/3 s retries) deterministically testable.
- The lock ladder (Web Locks `ifAvailable` → IndexedDB lease → run anyway) is correct given the store's idempotency; the lease's 30 s expiry bounds the frozen-tab case (A3) better than a held Web Lock would.
- The ladder's scenario list is the phase's requirements in miniature: D-01/03/04/11/17, CLASH-01/03, SYNC-06/07/08, SIGN-04, 1102 — with both stores read and compared at the end, not just "no error."
- The second pull after a send that wrote anything brings kept copies and D-11 restores into the same run, so `lookAt` is right at run end.

**Concerns.**
- **MEDIUM — no real-browser cross-tab coverage exists anywhere in the phase.** The ladder tests the lock and channel with *injected fakes*; jsdom has neither `navigator.locks` nor `BroadcastChannel`; 17-14's two *contexts* are two devices (separate storage), not two tabs sharing one IndexedDB. The Phase 16 walk had a `--two-tabs` mode (`16-first-copy-walk.mjs:15/84`); Phase 17 drops it. So the lease fallback, the `ran` message path, and the skipped-run-re-runs behavior never execute in a real engine before Mark's devices — and the iPad lock-freeze question (A3) has no row. This is the phase's biggest verification gap.
- **LOW — worst-case run length exceeds the 30 s lease** (chunks × 3 tries × 10 s). A double run is harmless by design (op log + CAS), but say so in the plan rather than leaving it to be discovered.
- **LOW — the opKey fingerprint fallback on http LAN is flagged, but its failure mode deserves one more sentence:** a collision would answer change B with change A's stored result, and `applySent` would set B's base to B's sent body — marking B sent when the store never got it (silent waiting-state loss). Probability is negligible at 64 bits for one maker, and the hosted address is https; accept as flagged, or refuse to send on non-secure contexts with a note.
- **LOW — "second pull when the send wrote anything" needs a definite signal** (any result with outcome applied/merged/clash/late or non-empty keptIds). Refused-only sends correctly skip it; make the predicate explicit.

**Suggestions.**
- Add a `--two-tabs` mode to 17-14 (one context, two pages, same origin: shared IndexedDB, real Web Locks on 127.0.0.1's secure context) covering: one run at a time, the skipped tab re-running after the holder, and the `ran` refresh. Add an iPad row for tab + Home Screen coexistence (A3).
- State the lease-expiry/double-run acceptance explicitly.
- Define the "wrote anything" predicate in the plan text.

**Risk assessment: MEDIUM.** The run logic is thoroughly specified and ladder-tested, but the cross-tab machinery — the part that only exists in real browsers — is untested in any real browser by the current plan set.

---

## 17-09

**Summary.** The engine inside `DeviceStateProvider` and the per-tab open-pen registry. The integration points are verified: the provider's one-check ref and `useSyncExternalStore` with server snapshot (`DeviceState.jsx:24-28`), `NO_PROVIDER` (`deviceStateContext.js:13`), and the joined-only mount inside the switch (`main.jsx:84-87`).

**Strengths.**
- Engine-per-mount in a ref shares StrictMode's double effect, mirroring the existing `checkRef` pattern — the right shape.
- `openPens.js` imports nothing and the provider alone reaches `app/src/central` (the grep gate extends the verified `moduleImporters` rule, `hosting-repo.test.js:159-164`), so default builds stay byte-identical in behavior.
- `applyHeld` on pen close with no request is the correct "the change shows once you save or cancel" mechanism for the Save path (Save → record write → `changed()` → debounce → run → answer).
- Adding `sync: null, run: null` to `NO_PROVIDER` keeps every Shell-alone test rendering as before.

**Concerns.**
- **MEDIUM — the Cancel ordering gap (shared with 17-06/17-12) lands here.** The provider subscribes to `subscribeOpenPens` and calls `applyHeld` when the set loses an id. If the pen's Cancel unregisters before `deleteDraft` commits, `applyHeld` sees the draft and holds; draft writes never fire `changed()` (`repository.js:92-96`), so nothing re-triggers until the next event. The plan should require the pen-close path to settle the draft delete first, or schedule one `applyHeld` re-check after it.
- **LOW — the server snapshot must be a stable object.** "A server snapshot of the engine's first state" — if `getState()` returns a fresh object per call and is used as `getServerSnapshot`, React will loop. Capture the first state once; say so.
- **LOW — the per-tab clean-pen gap** (a mounted, untyped pen in another tab is unguarded until its first draft write at 250 ms) is flagged in 17-06 and accepted; it belongs in 17-16's "Open at UAT" (it is).

**Suggestions.**
- Make the draft-delete-before-unregister ordering a must-have truth here, with the jsdom test driving a real Cancel.
- Specify the cached server snapshot.

**Risk assessment: MEDIUM.** Small surface, but it owns the trigger whose ordering decides whether SYNC-06's promise holds on Cancel.

---

## 17-10

**Summary.** The status item on every joined device, in both board places, the spoken line, and the list refresh on pulls. Every baseline claim verified: `showStatus = behind && !below724` (`Shell.jsx:324`), `showUpdate = !below724 && offered` (`Shell.jsx:299` — which is exactly why `offered` must be added to `ShellUpdateContext`, currently `{shown, busy, refused, press}` at `shellUpdate.js:8`), the second-phrase cutoff at `BarStatusItem.css:77` (983.98px), `storeRevision` via Outlet context (`Shell.jsx:260/865`), and the `touch-min` baseline count of 12 in `shell.css` (the plan's ≥13 gate is correctly calibrated).

**Strengths.**
- The refresh reuses the existing `storeRevision` mechanism rather than inventing one — the verified answer to research Pitfall 6 (nothing under src re-reads on store change except `DeviceState.jsx`, confirmed by grep: the only `subscribeStoreChange` users are the provider and tests).
- The no-provider path keeps Phase 16's rule and words exactly, so every existing Shell test passes unchanged — with `Shell.behind.test.jsx` extended, not rewritten.
- The under-724 placement (header right end, first phrase only, 68-tall header via `--touch-min`) matches the approved board and README decision 11; the 724–1099 fit question is correctly treated as settled by Phase 16's option C (README:63), not re-opened.
- `spokenLine` replaces the Phase 16 "Update needed." region line through the same ordered polite region — one announcer, as COMP-01 requires.

**Concerns.**
- **LOW — the bar can say "Up to date" before the open-time check answers.** The flagged assumption shows stored state before the first run; the page gates on `known` (`ThisDevicePage.jsx:54-58`, sketch decision 9) but the bar would not. A behind device could read "Up to date" for the milliseconds before `checkOnOpen` answers, then flip to "Update needed." Consider gating the first phrase on `known` (or showing the waiting count only) until the check lands.
- **LOW — `navigator.onLine` is a hint (A1).** Offline may show while connected on iPad; Send now is never disabled, so the maker can always force a run. Acceptable; note it in the record.

**Suggestions.**
- Decide the pre-`known` bar phrase explicitly (recommend: waiting count if any, else nothing until known).
- Add the width-boundary tests as listed (984/983, 724/723) — they are already must-haves; keep them.

**Risk assessment: LOW.** Built on verified existing mechanisms, board-accurate, with the no-provider regression path protected.

---

## 17-11

**Summary.** This device as R4_Page: State block, Send now, Result line, To look at with Open/Clear, Sign in again, the under-724 words and the page's own Update. The reuse claims are verified: `withSignin`/`dropSignin` at `FirstCopyPanel.jsx:85/58`, the signIn flow at :180-193 (ask `/api/state` first; offline stays; signedOut navigates with the signin parameter; else run), `TOO_OLD_BODY_NOT_YET` at :37, and the under-724 board sentences match D-16 character-for-character (I extracted both variants from `this-device-under-724.html`, including "Update shows here when it is ready. You can still read." for the page and "…then your copy comes." for the panel).

**Strengths.**
- Sign in again reuses the proven leave-and-return flow, adds `flushAllKeptDrafts` before leaving, and loses no waiting change because waiting is derived from IndexedDB, not memory — SIGN-04's substance, not just its words.
- Moving `withSignin`/`dropSignin` to `signinAddress.js` keeps `FirstCopyPanel.jsx` imported by `main.jsx` alone (the verified `moduleImporters` gate), and the panel's own tests passing unchanged is the right guard.
- Clear's focus-to-Lead on the last entry, Open to the record that won (never to the kept copy — D-05), and the policy link at the foot are all board-drawn.
- The deploy-gate reasoning is correct: this is the first sending build, and CLASH-01..03 (17-05/06) and SYNC-06 (17-06/09/12) are all in its dependency closure — I traced the wave graph.
- D-18 is enforced by a `git diff --quiet 974f6b69 -- PrivacyPage.jsx` guard, not a promise.

**Concerns.**
- **LOW — A5/A11 remain unobserved** (POST after run-out; Access returning to a non-`/` address). Both are flagged and have device rows; the GET-first signIn flow contains the risk. The return lands on `/this-device` (where the press happened), which satisfies SIGN-04's "where they were" at press time — worth one sentence so nobody expects the original recipe page.
- **LOW — the first sending build deploys only via 17-16**, but the plan's output says "main is safe to deploy once this wave lands by the gate rule." True, yet the orchestrator should not deploy wave 7 before 17-13's events exist if Mark's devices would then send only on Send now — actually that is fine and gate-legal; no change needed, just noting the gate is satisfied, not that deployment is required.

**Suggestions.**
- State the return-address expectation explicitly (This device, not the pre-navigation page).
- Keep the A11 device row's steps exact about starting from a recipe page, navigating to This device, and pressing.

**Risk assessment: LOW.** Board-verified words, proven sign-in machinery, correct gate placement.

---

## 17-12

**Summary.** The recipe page's notices and refresh, and open-pen registration on the recipe and edit routes. The integration surface is verified: `RecipePageForRoute` (`router.jsx:43-118`) already holds `penOpen` (:50), `announcePageStatus` (:64), the `PageStatus` anchor outside the keyed page (:112-114), and the key `${recipeId}::${versionId}::${batchId}` (:115) that the page revision extends. `EditRoute`'s WR-02 stale-edit rule (`EditRoute.jsx:74-82`) is why registration-while-mounted matters: a held pull keeps the stored version equal to the edit's base, so Save still goes through.

**Strengths.**
- The remount-only-when-no-pen rule (page revision in the key, raised only for `recipeIds` with no pen open) is the correct, minimal answer to "a pull never destroys an open pen" at the UI layer, complementing the store-layer hold.
- The three notice sentences match `notices.html` exactly (verified by extraction), and a set-aside record gets no notice — board rule.
- Registering `EditRoute` while mounted (even with no ink) is conservative and right: the edit route is always "a pen open" for guard purposes.
- D-10 falls out without special code: Save writes locally, the send carries the old baseRev, the store keeps the other copy, and the clash notice arrives with the answer — the plan traces this correctly.

**Concerns.**
- **MEDIUM (shared with 17-06/09) — the Cancel→applyHeld→remount chain depends on the trigger ordering.** Task 2's behavior test ("pen closed by Cancel … page re-mounts and says 'Updated from another device.'") is the right test; make it drive the real hooks over fake-indexeddb so the draft-delete/unregister race is caught deterministically, not flakily.
- **LOW — pen coverage beyond the plan pen.** `penOpen` comes from `RecipePage`'s `onPenOpenChange`; the plan should state (and test) that the record pen and tasting pen also raise it, since a tasting pen open on a batch is exactly the D-01 kitchen scenario. The kept-draft guard backstops after the first keystroke, but the first 250 ms are covered only by registration.
- **LOW — the late-kept-row notice ("Updated from another device.") is flagged** as not board-drawn; it is on the look row. Fine.

**Suggestions.**
- Add explicit tests: record pen open + pull held; tasting pen open + pull held; Cancel with held incoming applies and remounts.
- Name the late notice in the look row's expected words.

**Risk assessment: LOW.** The mechanism is sound and the key-based remount is the repo's own proven pattern; the shared Cancel-ordering concern is tracked under 17-09.

---

## 17-13

**Summary.** The event wiring, last: open, online, visibilitychange/pageshow, a 1 s debounce after store changes, Send now, and the other tab's `ran` message. This is the plan that makes the build send on its own, and its placement after the gate requirements is correct.

**Strengths.**
- The event set is exactly decision 7's; the prohibitions (no `setInterval`, no timer between runs) are grep-gated.
- The loop-prevention design is careful: no debounce during a run (the run's own writes call `changed()`), and `newWork` only for bodies not sent or refused — so a Save made mid-run goes out, but a permanently refused record never spins.
- The `ran` channel message carries applied lists, never record bodies (T-17-36's boundary), and re-reads counts with no request.
- Listener removal on unmount and no listeners on default/unjoined builds are behavior lines, matching the verified mount condition (`main.jsx:84`).

**Concerns.**
- **LOW — A1 (iPad event reliability) is mitigated but not eliminated:** open + Send now always work; a missed `online`/`visibilitychange` delays sync to the next event. The device rows cover the real behavior.
- **LOW — the open run races `checkOnOpen`** (both fire at mount). A `tooOld` from either sets behind; a send refused 426 loses nothing (waiting is derived). Fine, but the plan should say the open run may end `tooOld` before the check answers, and the bar must not flicker "Couldn't send" for it (tooOld ends the run at once, per 17-08 — correct).
- **LOW — "Updated from another device." can fire for a same-device tab sync.** The `ran` message raises `applied` with the other tab's lists; the recipe page then says "another device" when it was another tab of this device. The boards draw no same-device wording; research Pitfall 13 accepts the refresh. Minor truthfulness wrinkle — either accept (one maker, rare) or note it for the look row.

**Suggestions.**
- Add the tooOld-at-open case to the events test (no "Couldn't send" flicker).
- Decide the same-device-tab notice wording question explicitly (accept as-is is defensible).

**Risk assessment: LOW.** The event set and loop guards are well-specified; the residual risks are iPad event behavior, already rowed.

---

## 17-14

**Summary.** The two-device walk in every mode in WebKit and Chrome against the real Worker + local D1, plus Mark's end-of-phase rows. The machinery is verified present: `worker-dev/index.js` honors `DEV_SIGNED_OUT` (:82) and `DEV_DATA_VERSION` (:66); the 15-walk exports and 16-walk helpers exist as cited; `16-row-check.mjs` takes a file argument (its usage line) and enforces the ≤10-step, no-email, no-account-id rules.

**Strengths.**
- Real Worker + real D1 + real app controls, with only the identity provider replaced — the strongest verification short of the hosted address, and the same method Phase 16 used successfully.
- Every requirement has a mode: clash (both orders, Clear travels), late (D-11), pens (SYNC-06 with typed words), signin (SIGN-04), offline, set-aside (D-08's retry-then-land), import (SYNC-07), print/narrow (SYNC-05's exclusions), recount (Spike 1's Mac figure).
- Rows are walked in WebKit before handover (the project's verify-before-handing-over rule), and the rows file passes the row check; no phase markers in ids; no secrets (the row check's `\b`-bounded hex pattern, `16-row-check.mjs:99`, is correct).
- The no-remote gate (grep for `wrangler deploy|d1 execute --remote|CLOUDFLARE_API_TOKEN`) keeps the walk local.

**Concerns.**
- **MEDIUM — no `--two-tabs` mode** (see 17-08): the phase's cross-tab lock, lease fallback, and `ran` channel never run in a real browser under any planned check. Phase 16's walk had this mode; its absence here is a coverage regression for the phase that introduces cross-tab coordination.
- **LOW — `--recount` seeds 500 records "by the app's own Import."** Constructing a valid 500-record file is nontrivial: every version needs a unique Sheet code (`sheetCodeProblems`) and valid shape, and `importAll` is all-or-nothing. The plan should say how the fixture is generated (e.g., replicate seed bodies with fresh ids and codes) or the executor will burn time here.
- **LOW — `--set-aside` writes the bad record through Miniflare's D1 after stopping the entry.** Workable, but the SQLite file must not be held open by a lingering workerd process; the mode should assert the entry is stopped before opening the file.

**Suggestions.**
- Add `--two-tabs` (one context, two pages): single-flight, skipped-run re-run, `ran` refresh, and a pen in tab B held while tab A's run lands. Add the iPad tab/Home-Screen lock row (A3).
- Specify the recount fixture generation.

**Risk assessment: MEDIUM.** Excellent breadth, but the cross-tab gap means a whole coordination layer ships verified only against fakes.

---

## 17-15

**Summary.** Side-by-side conformance of the five sketch 021 boards in WebKit and Chrome, measured cell by cell. The method is inherited from `16-behind-conform.mjs` and — importantly — verified to render the board *in the same engine* as the app (`16-behind-conform.mjs:3-5`), which neutralizes the cross-engine font-width deltas the boards' Notes record (e.g., "Up to date" 133.8 WebKit vs 132.4 Chrome). `BOX_TOLERANCE = 0.5` (:50) and the `--selftest` planted-shift pattern are real.

**Strengths.**
- Conformance against the boards' own markup and CSS in a browser, never prose — the project's design-acceptance rule, correctly implemented.
- The selftest proves the check bites (a planted 2 px shift must FAIL), which most conformance scripts omit.
- App-only checks (Tab order, `aria-current`, one region line per change, focus-to-Lead after the last Clear) cover what the boards cannot draw.
- Every result is explicitly device-unverified; Mark's rows remain the acceptance.

**Concerns.**
- **LOW — width sets differ slightly between plans:** 17-15's under-724 cells use 678/600/375 (the boards' widths), 17-14's `--narrow` uses 678/600/393. Both are fine, but align them or say why they differ so a FAIL at 375 vs 393 is not chased twice.
- **LOW — state-making machinery is re-implemented, not imported.** The walks are scripts, not modules; 17-15 will re-create offline/signed-out/clash/set-aside states by reading 17-14's code. Acceptable duplication for a check script, but budget for it (the estimate's 70k tokens is plausible).
- **LOW — the n≥60 gate** is arbitrary; a cell count derived from the boards' own measure lists would be sturdier. Minor.

**Suggestions.**
- Align the narrow widths across 17-14/17-15.
- Extract the state-making helpers into a small shared module both scripts import, if the duplication grows.

**Risk assessment: LOW.** Proven method, self-testing, same-engine measurement — the right way to hold a build to approved boards.

---

## 17-16

**Summary.** The one-command phase check, `/api/changes` in the deploy's outside check, the gated deploy from main, CPU readings, Mark's rows, and the record. The deploy machinery is verified: `outsideTargets` (`deploy-checks.mjs:148-151`) is a plain paths array (adding the route is trivial and the test list update is named), `cf.mjs` exists, `16-check.sh` exists as the template, and the record format follows `16-RECORD.md`.

**Strengths.**
- PHASE17 PASS as the automated gate *only*, with acceptance reserved for Mark's rows — the correct separation, stated in the header.
- The deploy re-check rule (re-run 17-check.sh if app files changed since the recorded commit) and the MIGRATE-must-name-0002 / OUTSIDE-must-pass-for-/api/changes requirements are concrete and paste-verified.
- CPU is recorded, not gated (D-14), with the free-limit decision deferred to Phase 18's measured day — consistent with the requirements.
- The remote read-back is table names only; rows go through the orchestrator (the executor has no ArtifactData), word for word, read back.

**Concerns.**
- **MEDIUM — the secret-scan regex will false-positive on the record's own commit hashes.** The acceptance criteria use `grep -c -E "[0-9a-f]{32}|@[a-z0-9.-]+\.[a-z]{2,}"` expecting 0. But the record format requires full commit hashes: `16-RECORD.md:82` records `dd147e9f4b8fa0e5b75e9dd1f66bf6c89bba3068` and :90 `c202c0ec3f4b5adb45c63f2498167a6cdb70d9d0` — 40-hex strings that *contain* 32-hex runs. Without word boundaries the grep matches them and the gate fails on legitimate content. The Phase 16 row check gets this right with `\b[0-9a-f]{32}\b` (`16-row-check.mjs:99`, whose header explicitly says a 40-char commit hash does not match). Fix the pattern (boundary-aware, e.g. `(^|[^0-9a-f])[0-9a-f]{32}([^0-9a-f]|$)`, or reuse the row check's node scanner) in both Task 1 and Task 3 criteria — otherwise the executor will either fail the gate or shorten hashes, breaking the record's own format.
- **LOW — 17-check.sh's runtime** is the whole phase (both vitest projects, two builds, all walk modes × two engines, conformance, upgrade walks). Expect tens of minutes; fine for a phase gate, but the plan could note which steps are parallelizable.
- **LOW — the Cloudflare MCP read-only assumption** is flagged; if the connection is missing, Mark reads the dashboard — the fallback is named. Good.

**Suggestions.**
- Replace the hex pattern with a boundary-aware one (or call `16-row-check.mjs`'s file scanner over the record) and add a planted-breach test: a 32-hex account id fails, a 40-hex commit hash passes.
- Record the CPU readings with the per-path split the MCP allows, and the local harness figures beside them, as planned.

**Risk assessment: MEDIUM.** The process design is sound and verified against Phase 16's actual record, but the gate regex defect is certain to bite at execution and is a one-line fix now.

---

## Cross-plan summary

**Requirement coverage:** all 11 phase requirements (STORE-01, SYNC-03..08, CLASH-01..03, SIGN-04) are traced to plans with tests; STORE-05, DEVICE-01, SIGN-05/06 are correctly left to Phase 18. The wave graph is consistent (17-11's dependency on 17-12 is declared; 17-07's contract-case deferral from 17-03 is correct given `client.test.js:119`), and the deploy gate ("no sending build before CLASH-01..03 and SYNC-06") holds at every wave — I traced each wave's sending surface.

**Top findings, in priority order:**
1. **17-05 (HIGH):** log `same` outcomes in the op log; a replayed `same` after a concurrent write otherwise regresses the winner and fakes a clash — the exact scenario the chaos ladder exists to catch.
2. **17-08/17-14 (MEDIUM):** add real-browser two-tab coverage (`--two-tabs`, an iPad lock row); the lease fallback and BroadcastChannel path currently ship tested only against injected fakes.
3. **17-06/09/12 (MEDIUM):** pin the Cancel ordering (draft delete settles before the guard re-read); `changed()` never fires on draft writes (`repository.js:92-96`), so there is no backstop for a stranded held change.
4. **17-16 (MEDIUM):** the `[0-9a-f]{32}` gate matches inside the 40-char commit hashes the record format requires; use the boundary-aware pattern `16-row-check.mjs:99` already uses.
5. **17-01/05/07 (MEDIUM):** share the `links` computation between Worker and fake; the pure rule is shared but its inputs are written twice.

**Smaller items:** keptLate cleared/uncleared scope (17-01 vs 17-05), orphan records when a parent is set aside (17-06), the permanent Sheet-code set-aside and its unreachable test scenario (17-06), the pre-`known` bar phrase (17-10), clears chunking (17-05/08), and the recount fixture's Sheet-code uniqueness (17-14).

**Verdict:** the phase is achievable as planned. The architecture (one pure rule, server-assigned order, derive-by-content waiting, hold-don't-write guards, events-only sync) is the right shape for this codebase and is grounded in verified code rather than assumption. Fix finding 1 before execution, add the two-tab coverage, and pin the Cancel ordering; the rest are execution-time notes. The plans' honesty about what is *not* verified (iPad figures, A5/A11, the cross-tab clean-pen gap, new entry words) is a strength — those flags are correctly routed to Mark's end-of-phase rows rather than buried.

---

## OpenCode Review (opencode-carbon)

## 17-01

### Summary
Plan 17-01 extracts `canonical`, `sameRecord`, and `fingerprint` from `app/src/domain/firstVersion.js` into `app/src/domain/canonical.js` and implements the pure server-side merge/decision rule (`decideChange`, `mergeBatch`, `sendOrder` in `app/src/domain/merge.js`) and the pure device-side pull decision rule (`decidePulled` in `app/src/domain/mergeApply.js`). Keeping the rule framework-free with `./canonical.js` as its sole import fits the codebase's domain seam cleanly, but tracing `decidePulled` and `decideChange` against `repository.js`, `sheetCode.js`, and later plans (`17-06`, `17-12`) exposes several high-severity ordering and input-validation bugs that would silently break open-pen protection (`SYNC-06`), `D-11` batch version restores, and stale pull handling.

### Strengths
- **Clean extraction that preserves existing purity tests:** Moving `canonical` (`app/src/domain/firstVersion.js:62-72`), `sameRecord` (`:79-81`), and `fingerprint` (`:94-102`) to `./canonical.js` and re-exporting from `firstVersion.js` satisfies the regex gate in `app/src/domain/firstVersion.test.js:135-137` (`/^\.\/[\w.-]+\.js$/`) without touching downstream callers (`app/src/store/repository.js:3`, `app/src/ui/EditRoute.jsx:5`).
- **Single-dependency Worker portability:** Restricting `app/src/domain/merge.js` to import only `./canonical.js` ensures byte-identical copying into `app/worker/` (where `app/scripts/deploy-checks.mjs:272-277` stages only `app/worker/**`).
- **Accurate batch part boundaries:** Aligning `BATCH_PARTS = ['churn', 'tasting']` and `FIXED = ['id', 'versionId', 'recordedAt', 'snapshot', 'schemaVersion']` directly mirrors `buildChurn` (`app/src/domain/batch.js:100`), `buildTasting` (`:145`), `createBatch` (`:184-206`), and `completeRecord` (`:218-225`), while resolving `changed` as display metadata rather than clashing on device clocks.

### Concerns
- **[HIGH] `decidePulled` puts `no local record: apply` before `guarded: hold`, breaking `SYNC-06`, `D-10`, and `CLASH-03` for every newly arriving batch or child version:** In Task 3 (`behavior`), check #2 is `no local record: apply` while check #6 is `local equal to base and guarded: hold`. When Device A records a new batch `b1` on version `v1` and Device B pulls `b1` while a pen or `EditRoute` or kept draft is open on `v1`, Device B has no local record for `b1` (`local === null`). `decidePulled` therefore returns `apply` instead of `hold`, writing `b1` directly into IndexedDB under the open pen. That causes three cascading failures:
  1. Plan `17-06` Task 2's own TDD case (*"a batch whose version has an open pen is held"*) fails for any new batch.
  2. On `EditRoute` (`app/src/ui/CreationPage.jsx:754` -> `app/src/store/repository.js:251-255`), `saveFirstVersionOver` reads `batches` from the `by-version` index, sees `b1`, and refuses Save locally with `has-batch` instead of letting Save send to the store to keep the late edit as a copy (`D-10`, `CLASH-03`); similarly on `RecipePage`, `putVersionChecked` (`app/src/store/repository.js:28-31`) throws `VersionChangedError('v1', 'has-batch')`.
  3. Because `b1` was `applied` rather than `held`, `useSyncNotice` (`17-12`) sees `penOpen === true` and `heldRecipeIds === []`, shows **no notice** while the pen is open, and when the pen closes via Cancel, `applyHeld` finds nothing held so `RecipePage` **never remounts** to show `b1`.
- **[HIGH] `decideChange` does not validate `change.madeFrom` before writing `madeFrom.body` over a stored version (`D-11`) or into `kept_copies` (`D-17`):** Truth 10 checks `id`, `shape`, `toolarge` (> 2,000,000 bytes), `unsafe` (`UNSAFE_NAMES`), `fixed` (`recipeId`), and `sheetcode` on `change.body`, but specifies **none** of those checks on `change.madeFrom` for a batch. Under `D-11`, `restore.body` (`madeFrom.body`) overwrites the `versions` row in D1 (`17-05`). If `madeFrom` is `null`/missing, `madeFrom.versionId !== change.body.versionId`, `madeFrom.body` is not a plain object, `madeFrom.body.id !== change.body.versionId`, `madeFrom.body.recipeId !== links.version.body.recipeId`, `madeFrom.body` contains `__proto__`, `madeFrom.body` exceeds D1's 2 MB limit, or `madeFrom.body.sheetCode` clashes/changes, `decideChange` will either throw an uncaught `TypeError` (causing `handleApi` in `app/worker/api.js:121` to return HTTP 500 and abort the entire chunk, violating `SYNC-08`) or corrupt the `versions` row in D1.
- **[HIGH] `decidePulled` puts `incoming body equal to local body: adopt` before `incoming rev <= base rev: skip`, allowing stale replays to downgrade `baseRev` and drop waiting reverts:** In Task 3 (`behavior`), check #3 (`adopt`) runs before check #4 (`skip`). If Device A sent `V_2` (`baseRev = 2, base = V_2`), then locally reverted the record back to `V_1` (`local = V_1`), and a stale `incoming` with `{ rev: 1, body: V_1 }` is evaluated (e.g., via `retrySetAside` or replay), check #3 matches `sameRecord(incoming.body, local)` and returns `adopt`, downgrading `syncMeta` to `rev: 1, base: V_1`—which makes `local === base` and **silently drops the waiting revert**. Even on every ordinary push followed by `17-08`'s second pull (`baseRev === incoming.rev === 2`), check #3 returns `adopt` instead of `skip`, causing redundant IndexedDB `syncMeta` writes and `changed()` notifications on every pushed record.
- **[MEDIUM] `D-11` / `D-17` `madeFrom` logic must be gated on `current === null`, not `baseRev === 0`:** Plan `17-06` (`waitingChanges`) attaches `madeFrom` to *every* waiting batch (including edits/tastings on existing batches and imported batches where `baseRev === 0` under Pitfall 14 while `current !== null` at the store). If `decideChange` runs `D-11`/`D-17` when `current !== null`, editing or importing an existing batch can spuriously emit late version copies.
- **[MEDIUM] Null-dereference risk in `mergeBatch` when `base` is `null` or malformed:** Task 2 notes that when `base` is `null` (`baseRev === 0` against a stored batch, Pitfall 14), every part differing from `current` counts as changed on both sides, while also referencing Research Code Example 3 (`if (sameRecord(incoming[part], base[part])) continue`), which throws `TypeError: Cannot read properties of null` when `base === null` or when a client sends `baseRev > 0` with `base: null`. Additionally, `incoming.churn` must be checked as a plain object and `incoming.tasting` as null or a plain object before part merging.
- **[MEDIUM] `sheetCode` immutability on version edits and topological `sendOrder` on multi-hop chains/cycles:**
  1. `app/src/domain/sheetCode.js:255-263` (`sheetCodeProblems`) enforces both uniqueness across version ids (`clash`) and immutability on the same version id (`changed`). Task 2 only mentions checking `links.codes` on *new* versions; if an edit changes an existing version's `sheetCode`, the Worker would accept it while every pulling device in `17-06` would set it aside.
  2. In `sendOrder`, sorting new versions with `Array.prototype.sort` fails on multi-hop chains (`[v3, v2, v1]` where `v3 -> v2 -> v1`, because `v3` vs `v1` is incomparable and breaks comparator transitivity), and an unguarded recursive walk stack-overflows if untrusted input contains a `parentVersionId` cycle.

### Suggestions
- In `decidePulled`, reorder the checks to: (1) `problems.length > 0 -> setAside`; (2) `base !== null && incoming.rev <= baseRev -> skip` (when `incoming.rev === baseRev` and `sameRecord(base, incoming.body)`, nothing changed); (3) `local !== null && sameRecord(incoming.body, local) -> adopt`; (4) `if (guarded) -> hold` (**even when `local === null`**); (5) `if (local !== null && (base === null || !sameRecord(local, base))) -> hold`; (6) `if (waitingBatchOnVersion) -> hold`; (7) `apply`.
- Validate `change.madeFrom` in `decideChange` whenever `change.tbl === 'batches' && current === null`: require `madeFrom` to be `{ versionId: change.body.versionId, body: <plain object> }` with `madeFrom.body.id === change.body.versionId`, `madeFrom.body.recipeId === links.version.body.recipeId`, `madeFrom.body.sheetCode === links.version.body.sheetCode`, no `UNSAFE_NAMES`, and serialized byte length `<= 2_000_000`; otherwise return `refused` with reason `'madefrom'` (or `'unsafe'` / `'toolarge'`). Gate `D-11`/`D-17` strictly on `current === null`.
- Enforce `sheetCode` immutability (`reason: 'fixed'` or `'sheetcode'`) on version edits (`current !== null && change.body.sheetCode !== current.body.sheetCode`).
- Guard `base === null` (and `baseRev > 0 && !isPlainObject(base)` -> `refused: 'shape'`) in `mergeBatch`, and implement `sendOrder`'s parent-first ordering for new versions with a cycle-safe topological walk (Kahn's algorithm or `visited` Set) preserving input order.

### Risk Assessment
**HIGH** — `merge.js` and `mergeApply.js` are the single source of truth shared by the Worker, the device repository, and the test fake; the `decidePulled` guard-order defect and missing `madeFrom` validation directly break `SYNC-06`, `D-11`, and `SYNC-08` downstream.

---

## 17-02

### Summary
Plan 17-02 centralizes all user-facing sync strings, priority ordering, button variants, To-look-at entry copy, and screen-reader announcements in a pure domain module (`app/src/domain/syncState.js`), matching the approved design boards (`five-states.html`, `this-device-page.html`, `notices.html`). The table-driven approach is clean and verifiable, but there are subtle edge cases around `failed` when `waiting === 0` (`"Couldn't send 0 changes"`), `spokenLine`'s `visibleWait` interaction with `17-13`'s 1-second save debounce, and `once per cause` attention announcements.

### Strengths
- **Exact fidelity to approved board copy and priority order:** The eight-state precedence (`Sign in again`, `Update needed`, `Couldn't send`, `N thing(s) to look at`, `Offline`, `Sending`, `N change(s) waiting`, `Up to date`) and suppression of `Sign in again` / `Couldn't send` while `offline` match `.planning/sketches/021-sync-in-the-bar/five-states.html` and `this-device-page.html` character for character.
- **Pure formatting reuse:** Importing `dayMonthWords` from `app/src/domain/batch.js:52` keeps batch date formatting (`Batch 12 Nov, Pineapple`, or `date unknown` when `churnDate` is null) consistent with History and prevents locale/timezone drift.

### Concerns
- **[HIGH] `pageBlock` produces `"Couldn't send 0 changes"` when a pull or clear-only run fails with `waiting === 0`:** In `must_haves` line 5, `pageBlock` formats the `failed` state as `"Couldn't send N change(s)"`. However, in Plan `17-08`, `sync.run()` sets `failed: true` whenever `GET /api/changes` (pull) or a `pendingClears`-only `POST /api/changes` fails 3 times with HTTP 500 or Error 1102—even when `waiting === 0`. On `/this-device`, `pageBlock` will render `"Couldn't send 0 changes"` / `"Sprinkles will try again. Your changes are safe on this device."`, and the bar will say `"Couldn't send"` when the maker never saved anything (contradicting `.planning/debug/resolved/worker-cpu-over-10ms.md:29`, where a stopped open check with nothing waiting shows nothing alarming).
- **[MEDIUM] `spokenLine`'s `visibleWait` contract collides with Plan `17-13`'s 1-second save debounce:** `five-states.html` ("Said aloud") specifies: *"Not said: 'Sending'; and 'Up to date' after an ordinary save that went straight through. 'Up to date' is said when it follows Offline, needs attention, or a wait the maker could see."* Because Plan `17-13` debounces post-save sync by **1,000 ms**, every ordinary save sits on `'1 change waiting'` in the bar for > 1 second before `sync.run()` even starts. In Plan `17-10` Task 1, `visibleWait` is defined as *"true when a waiting or sending line was on screen"*, which is **true on every single ordinary save**—causing `"Up to date."` to be announced after every ordinary save that went straight through.
- **[LOW] `"Needs attention is said once per cause"` in `five-states.html` vs `spokenLine`:** `five-states.html` notes *"Needs attention is said once per cause"*, whereas `spokenLine(previous, next)` compares full bar words (`first` + `second`). If `waiting` increments while already in an attention state (e.g., `Sign in again · 1 waiting` -> `Sign in again · 2 waiting`), check whether re-announcing `"Sign in again · 2 waiting."` is intended (matching `Offline · 3 waiting.` on the board) or whether cause-level deduplication was meant.

### Suggestions
- Either restrict `failed` in `sync.js` / `syncState.js` to failed sends where `waiting > 0` (so a failed background pull with `waiting === 0` does not put the bar into `"Couldn't send"` or `/this-device` into `"Couldn't send 0 changes"`), or define explicit copy for `waiting === 0` if a clear/pull fails.
- Define `visibleWait` precisely in `syncState.js` / `Shell.jsx` so an ordinary save that completes on its first debounced run without showing `Sending` (>= 500 ms) does **not** set `visibleWait = true` (e.g., `visibleWait` is true only when `Sending` was shown or a waiting state persisted across a failed/deferred run or initial page open with waiting changes).
- Test `entryWords` with `churnDate: null` (verifying `Batch date unknown, <recipe>`) and with empty/whitespace labels.

### Risk Assessment
**LOW** — Pure, isolated string-derivation module with no I/O, provided the `waiting === 0` `failed` state and `visibleWait` semantics are tightened so downstream UI plans (`17-10`, `17-11`) do not emit nonsensical or chatty lines.

---

## 17-03

### Summary
Plan 17-03 adds forward-only D1 migration `0002_sync.sql` (`applied_ops` and `kept_copies`), implements `GET /api/changes` over a unified per-maker `seq` cursor, refactors `app/worker/api.js` for per-route HTTP methods and a single-batch preamble, and tests the migration upgrade path on a second workerd D1 binding (`UPGRADE_DB`). The schema and preamble batching are well-aligned with Phase 16 patterns, though the `UNION ALL` query needs subquery `LIMIT` pushdown to avoid full-table scans on D1, and `app/worker/central-scan.test.js` is not updated to enforce `maker_id` scoping on the two new tables.

### Strengths
- **Avoids unverified D1 `ALTER TABLE ... GENERATED ALWAYS` risk:** Dropping Research assumption A10 sidesteps both production D1 compatibility unknowns and the `ownerProblems` static check in `app/worker/central-scan.test.js:61-65` (which flags any SQL statement touching `records` without `maker_id`).
- **Effective D1 preamble consolidation (`D-14`):** Combining the `central_meta` read and `makers` (`maker_id, seed_rev`) lookup into one `env.DB.batch` and passing `{ seedRev }` into `ensureSeeded` (`app/worker/seed.js:25-27`) cuts warm-path D1 round-trips from 4–5 down to 2 for `/api/changes` and 3 for `/api/state`, while keeping `403`, `400`, `426`, `405`, `503`, `404`, and `400 paging` refusal ordering intact (`app/worker/copy.workers.test.js:180-185`).
- **Isolated `UPGRADE_DB` migration trial:** Adding `UPGRADE_DB` in `app/vitest.config.js:23-26` (Miniflare `d1Databases`) rather than `app/wrangler.jsonc` respects `EXPECTED_CONFIG` in `app/tests/hosting-repo.test.js:30-51`.

### Concerns
- **[MEDIUM] `UNION ALL ... ORDER BY seq LIMIT ?3` without inner `LIMIT` scans all maker rows in SQLite/D1:** In Task 1 (`action`), writing `SELECT ... FROM records WHERE maker_id = ?1 AND seq > ?2 UNION ALL SELECT ... FROM kept_copies WHERE maker_id = ?1 AND seq > ?2 ORDER BY seq LIMIT ?3` causes SQLite to materialize **both** arms in full into a temporary B-tree before sorting and applying `LIMIT ?3` (SQLite does not push `ORDER BY ... LIMIT` down into compound `UNION ALL` arms). For `after = 0, limit = 25` (or as history grows), D1 will read and bill **every** row in `records` and `kept_copies` instead of at most `2 * (limit + 1)` rows, hurting `STORE-05` free-tier row-read budgets and Worker JSON deserialization CPU.
- **[MEDIUM] `app/worker/central-scan.test.js` `ownerProblems` only checks `records`, leaving `applied_ops` and `kept_copies` unscanned (`SIGN-03`):** `app/worker/central-scan.test.js:64` filters SQL literals with `/\brecords\b/i.test(piece) && /\b(FROM|INTO|UPDATE|JOIN|ON|TABLE)\s+records\b/i.test(piece)`. `17-RESEARCH.md` (ASVS V4) explicitly noted *"central-scan.test.js's ownerProblems extends to the new files"*, yet neither `17-03` nor `17-05` updates `central-scan.test.js` to enforce `maker_id` on `applied_ops` and `kept_copies`.
- **[LOW] `vitest.config.js` Miniflare D1 binding syntax:** Check `@cloudflare/vitest-plugin` `1.10.0` (`app/vitest.config.js:21-26`): in Miniflare / `@cloudflare/vitest-plugin`, adding an extra D1 database alongside `wrangler.jsonc`'s `DB` requires `d1Databases: ['DB', 'UPGRADE_DB']` (or `{ DB: ..., UPGRADE_DB: ... }`) so `DB` from `wrangler.jsonc` is not overridden and dropped by Miniflare's option merge. Verify `schema.workers.test.js` and `copy.workers.test.js` still see `env.DB` migrated by `app/worker/test-setup.js:5`.

### Suggestions
- Wrap each arm of `GET /api/changes` in an indexed subquery with `ORDER BY seq LIMIT ?3`:
  ```sql
  SELECT * FROM (
    SELECT 'record' AS kind, tbl, id, rev, seq, body, NULL AS kept_id, NULL AS why, NULL AS cleared_at
    FROM records WHERE maker_id = ?1 AND seq > ?2 ORDER BY seq LIMIT ?3
  )
  UNION ALL
  SELECT * FROM (
    SELECT 'kept' AS kind, tbl, id, NULL AS rev, seq, body, kept_id, why, cleared_at
    FROM kept_copies WHERE maker_id = ?1 AND seq > ?2 ORDER BY seq LIMIT ?3
  )
  ORDER BY seq LIMIT ?3
  ```
  Verify with `EXPLAIN QUERY PLAN` in `changes.workers.test.js` that both subqueries use `SEARCH ... USING INDEX records_by_seq` and `kept_by_seq` without scanning beyond `?3` rows.
- Update `ownerProblems` in `app/worker/central-scan.test.js:64` (with planted-breach unit tests) to require `maker_id` on every SQL literal naming `records`, `applied_ops`, or `kept_copies`.

### Risk Assessment
**MEDIUM** — Forward-only additive schema and read-only endpoint are safe to deploy, but subquery `LIMIT` pushdown and extending `central-scan.test.js` should land now before `17-05` adds complex multi-table writes.

---

## 17-04

### Summary
Plan 17-04 bumps IndexedDB `DB_VERSION` from `11` to `12` in `app/src/store/db.js` with guarded `createObjectStore` calls for `'kept'` (`keyPath: 'keptId'`) and `'syncNotes'` (`keyPath: 'key'`), updates version pins, adds `app/tests/db-upgrade-12.test.js`, and creates `.planning/phases/17-changes-travel-between-the-devices/17-upgrade-walk.mjs` for browser upgrade verification in WebKit and Chrome. While the `db.js` upgrade itself strictly follows `.planning/notes/2026-12-13-update-pattern.md` (kind 2), `17-upgrade-walk.mjs` has two concrete bugs in its test script design that will break either immediately or as soon as Plan `17-13` wires open-time sync.

### Strengths
- **Strict adherence to the kind-2 update pattern:** Guarded synchronous `createObjectStore` calls inside `upgradeStores` (`app/src/store/db.js:85-90`) satisfy both the behavioural and static ratchets in `app/src/store/db.test.js:441-542` without touching `DATA_VERSION` or `STORE_SCHEMA_VERSION` (`app/src/domain/dataVersion.test.js:52`).
- **Real-browser rollback verification:** Testing `--failed-upgrade` by throwing on `createObjectStore('kept')` and verifying `app/src/main.jsx:62`'s boot error line (`Couldn’t open your recipes. Try reloading.`) and version-11 rollback mirrors Phase 16's proven pattern (`16-first-copy-walk.mjs:524-570`).

### Concerns
- **[HIGH] `17-upgrade-walk.mjs` keeps the dev server running across Update, which will fail its own deep-equal store check once Plan `17-13` lands (`17-check.sh` in `17-16`):** Task 2 says: *"serve the new build (`PROBE_DIST`, a `SPRINKLES_CENTRAL=on` build) on the same port, reload, wait for the old bar's Update, press it; read the profile: version 12, **every row of every old store deep-equal to the snapshot**."* In Wave 1 (`17-04`), `PROBE_DIST` does not sync on open yet, so this passes. In Wave 10 (`17-16`, `17-check.sh`), `PROBE_DIST` includes Plan `17-13`, which runs `sync.run('open')` immediately on mount after Update reloads! With the dev server still up, `sync.run('open')` pushes the waiting edit to the local D1 and mutates `syncMeta` (`rev`, `seq`, `base`) and `syncState` (`lastSentAt`, `lastCheckedAt`)—causing the deep-equal comparison of the 11 old stores (`syncMeta` and `syncState` included) to **fail**! Compare `16-first-copy-walk.mjs:477-481`, which explicitly called `await server.stop(); server = null;` *before* clicking Update so the new build booted offline from precache without mutating any store.
- **[MEDIUM] `17-upgrade-walk.mjs` tries to save over `pineapple`'s ingredient grams, but `pineapple-v1` is locked by a seeded batch:** Task 2 says *"save a change to a seed version's ingredient grams ... and the page shows the pineapple version with the saved grams."* In `app/src/data/seed-recipes.js:51`, `pineapple` has `[pineappleV1Batch]`, so on `/notebook/pineapple/pineapple-v1`, `canSaveOver` (`app/src/ui/RecipePage.jsx:373`, `batches.length === 0`) is `false`—there is **no** "Save over this version" control on `pineapple-v1`! Saving changed grams on Pineapple requires creating a *child* version (`Next version` -> enter Version name -> `Save`), or else using an unchurned seed version (`standard-base-v2` or `underbelly-light-base-v2` in `app/src/data/seed-recipes.js:53-58`) where saving over in place is offered.
- **[LOW] Split pin update breaks `first-copy.test.js` after Task 1's commit:** Task 1 bumps `DB_VERSION = 12` in `app/src/store/db.js`, while `app/src/store/first-copy.test.js:121` (`expect(DB_VERSION).toBe(11)`) is deferred to Task 2, leaving the full `app` suite red at Task 1's commit boundary.

### Suggestions
- In `17-upgrade-walk.mjs`, stop the server (`await server.stop(); server = null;`) *before* pressing Update (just as `16-first-copy-walk.mjs:477` does) so the new build loads from precache offline and `sync.run('open')` in Wave 8+ cannot mutate `syncMeta` or `syncState` before `readDb` snapshots version 12; and ensure `17-08` writes nothing to `syncState` when a run ends `offline`.
- Either save a child version on Pineapple (`pineapple-v2` with a distinct Version name and grams, leaving the kept `plan` draft on `pineapple-v1` or `pineapple-v2`) or save over an unchurned seed version (`standard-base-v2`).
- Move the 1-line `DB_VERSION` pin update in `app/src/store/first-copy.test.js:121` into Task 1 alongside `db-upgrade-10.test.js` and `db-upgrade-11.test.js`.

### Risk Assessment
**MEDIUM** — The production `db.js` schema bump is low-risk, but the walk script's interaction with Wave 8's open-time sync and `pineapple-v1`'s batch lock will cause test/gate failures unless corrected.

---

## 17-05

### Summary
Plan 17-05 copies `canonical.js` and `merge.js` into `app/worker/` with a byte-parity test, implements `POST /api/changes` in `app/worker/changes.js` using one D1 read batch and one transactional D1 write batch with CAS on `rev` and bounded retry, adds `applied_ops` idempotency and `kept_copies` / `clears`, and builds `17-cpu-harness.mjs` to profile warm GET/POST isolate CPU. The overall architecture is sound, but tracing the SQL write batch statement-by-statement uncovers critical SQLite traps around how `NOT NULL` rollback is triggered on missed CAS writes, unguarded `D-11` version restores in races, `makers.seq` incrementing on no-op clears, and D1's 100-parameter limit.

### Strengths
- **Enforced byte-for-byte parity (`merge-copies.test.js`):** Following `app/src/domain/dataVersion.test.js`, holding `app/worker/merge.js` and `app/worker/canonical.js` byte-equal to `app/src/domain/` prevents Worker/device rule drift (`Pitfall 8`) while respecting `stagedWorkerFiles` (`app/scripts/deploy-checks.mjs:272`).
- **Deterministic kept-copy IDs (`k-<opKey>-0`):** Deriving `kept_id` from `opKey` rather than `crypto.randomUUID()` ensures retries produce identical IDs.
- **Pre-D1 request caps:** Checking `Content-Type` (`415`), byte size `<= 1,048,576` (`413`), and array bounds (`changes <= 50`, `clears <= 100`, `400`) before the preamble protects D1 and CPU against malformed payloads.

### Concerns
- **[HIGH] SQLite `INSERT INTO applied_ops ... SELECT` vs `VALUES ((SELECT ...))` trap can silently swallow missed CAS updates without rolling back:** `must_haves` line 4 relies on `applied_ops.rev NOT NULL` to abort and roll back `db.batch` when a record's CAS `UPDATE ... WHERE rev = ?expected` (or `INSERT ... ON CONFLICT DO NOTHING` on a racing create) affects 0 rows. In SQLite, if `applied_ops` is written as `INSERT INTO applied_ops (...) SELECT ..., r.rev, r.seq FROM records r WHERE ... AND r.seq = (SELECT seq FROM makers WHERE maker_id = ?1)`, a missed CAS causes the `SELECT` to return **0 rows**—which inserts 0 rows and **succeeds with NO `NOT NULL` error and NO rollback**, leaving `makers.seq` incremented, any `kept_copies` committed, and returning HTTP 200 claiming `applied` while **losing the write**! To trigger `NOT NULL constraint failed: applied_ops.rev`, the statement **must** use `INSERT INTO applied_ops (...) VALUES (..., (SELECT r.rev FROM records r WHERE r.maker_id = ?1 AND r.tbl = ?3 AND r.id = ?4 AND r.seq = (SELECT seq FROM makers WHERE maker_id = ?1)), ...)` so an unmatched row evaluates the scalar subquery to `NULL`.
- **[HIGH] `D-11` version restore has no rollback guard if a concurrent request modifies or locks the version between the read batch and write batch:** In Task 2 (`action`), a new batch triggering a `D-11` restore writes the batch (`tbl = 'batches'`), updates the version (`tbl = 'versions'`) with `expectedRev`, and inserts a `kept_copies` row. Because `applied_ops` only reads back `rev` from the **batch** record (which is a fresh create and succeeds!), if a concurrent request edited that version (or added another batch/child locking it!) between the read batch and write batch, the version's CAS `UPDATE ... WHERE rev = ?expectedRev` matches **0 rows and silently does nothing**, while the batch and the bogus `kept_copies` row still commit without re-deciding under `D-17`!
- **[MEDIUM] Unconditional `makers.seq` increment before `clears` violates `"answers cleared false and writes nothing"` (`must_haves` line 7):** Task 2 (`action`) says *"Clears last: a seq step and the UPDATE of an uncleared row; the answer says cleared true when the row's seq is the new seq"*. Running `UPDATE makers SET seq = seq + 1 WHERE maker_id = ?1` unconditionally before `UPDATE kept_copies ... WHERE kept_id = ?2 AND cleared_at IS NULL` increments `makers.seq` even when `kept_id` is unknown, already cleared, or belongs to another maker—violating `must_haves` line 7 (*"writes nothing"*) and burning sequence numbers on duplicate clears.
- **[MEDIUM] D1 100-bound-parameter cap on read-batch list queries:** `POST /api/changes` allows up to 50 changes and 100 clears (`must_haves` line 8). Binding 50 `(tbl, id)` pairs (100 params + `maker_id` = 101) or 100 `kept_id`s (+ `maker_id` = 101) with `?` placeholders exceeds D1's hard limit of 100 bound parameters per statement (`app/worker/seed.js:16-17`), throwing an unhandled D1 error (`500 failed`). Every list query in `changes.js` must pass a JSON array through `json_each(?2)` as `app/worker/seed.js:33` does.
- **[MEDIUM] `applied_ops` replay mapping for `late` and `keptIds`, and `Content-Type` media-type parsing:**
  1. For `outcome === 'late'`, `applied_ops` must store the *stored* locked version's `rev`, `seq`, and `body` (never the `kept_copies` row's `seq`), and replay must map singular `kept_id` back to `keptIds: [row.kept_id]` so a repeated send returns the identical wire shape (`must_haves` line 2 & 15) that `17-06`'s `applySent` expects.
  2. Strict equality `contentType !== 'application/json'` will reject `application/json; charset=utf-8` with `415`; parse the media type prefix (`/^application\/json(?:\s*;|$)/i`).
- **[LOW] `17-cpu-harness.mjs` running `wrangler deploy --dry-run` without `dist`:** `app/wrangler.jsonc:11` (`app/tests/hosting-repo.test.js:38`) declares `assets: { directory: './dist' }`. Running `wrangler deploy --dry-run` on a clean checkout where `app/dist` does not exist (`16-check.sh:10`: *"never app/dist"*) fails unless `17-cpu-harness.mjs` stages `wrangler.jsonc` + `worker/` into `SCRATCH` with a dummy `dist/index.html` (as `app/scripts/deploy.mjs:265` does).

### Suggestions
- Use scalar subqueries inside `VALUES (...)` for `applied_ops.rev` so a missed CAS evaluates to `NULL` and aborts the transaction; for a `D-11` restore, assert the restored version's `seq` landed (e.g., insert the restore's `kept_copies` row with `seq = (SELECT r.seq + ...)` or read `rev` from the restored version at its expected new `seq` into a `NOT NULL` column) so a concurrent edit/batch on that version rolls back and retries cleanly.
- Guard the clear `seq` step with `UPDATE makers SET seq = seq + 1 WHERE maker_id = ?1 AND EXISTS (SELECT 1 FROM kept_copies WHERE maker_id = ?1 AND kept_id = ?2 AND cleared_at IS NULL)` (or filter to uncleared owned `kept_id`s in the read batch first, plus the `EXISTS` guard for concurrency).
- Use `json_each(?2)` for all multi-key lookups in the read batch (`records`, `applied_ops`, `sheetCode`s, `kept_copies`).
- In `17-cpu-harness.mjs`, stage `wrangler.jsonc`, `worker/**`, `node_modules` symlink, and a placeholder `dist/index.html` into `SCRATCH` before running `wrangler deploy --dry-run`.

### Risk Assessment
**HIGH** — The D1 batch CAS + rollback mechanism is the heart of `CLASH-01`–`CLASH-03` and `SYNC-03`; getting the SQLite scalar-subquery `NOT NULL` abort and `D-11` restore CAS guard exact is essential to prevent silent lost updates under concurrent writes.

---

## 17-06

### Summary
Plan 17-06 adds the device-side sync methods to `app/src/store/repository.js` (`waitingChanges`, `applySent`, `applyPulled`, `retrySetAside`, `applyHeld`, `lookAtEntries`, `clearEntry`, `pendingClears`) and adds `recordProblems` plus the exported `keptCopies` section (ignored on import, keeping `STORE_SCHEMA_VERSION = 9`) to `app/src/store/transfer.js`. Transactional discipline and keeping pulls out of `importAll` are strong, but tracing state lifecycles across pulls, sends, held records, notes, and new-device joins reveals several critical bugs where stale `incoming` fields or stale `syncNotes` linger and corrupt or misreport records.

### Strengths
- **Single-transaction atomicity per page/answer:** Modelling `applyPulled` and `applySent` on `applyFirstCopy` (`app/src/store/repository.js:604-640`) with explicit `queued` request tracking and manual `tx.abort()` guarantees a mid-page failure never advances `syncState.cursor` past unapplied records.
- **Backward-compatible `keptCopies` export (`D-06`):** Keeping `STORE_SCHEMA_VERSION = 9` (`app/src/store/transfer.js:63`) while adding `keptCopies` on export and ignoring it on import preserves compatibility with existing exports (`validateStoreFile` at `:686-735` still runs `scanForUnsafeKeys` across the whole parsed object, including `keptCopies`, while ignoring unknown top-level keys).

### Concerns
- **[HIGH] `applyPulled` (`apply` / `adopt`) does not clear `syncMeta.incoming`, and `applyHeld` omits `waitingBatchOnVersion`, corrupting `D-11` version restores:** Trace `D-11` when Device A's edit `V2_editA` (`rev 2, seq 40`) reaches the store before Device B's batch `b1` (made from `V2_orig`):
  1. Device B's first pull (`17-08`) holds `V2_editA` in `v2`'s `syncMeta.incoming` because `waitingBatchOnVersion` is true.
  2. Device B pushes `b1` with `madeFrom: V2_orig`; the Worker restores `v2` to `V2_orig` (`rev 3, seq 42`). (`applySent` only runs on `b1`, so `v2`'s `syncMeta.incoming` still holds `V2_editA` at `seq 40`!)
  3. Device B's second pull receives `v2` (`rev 3, seq 42, body: V2_orig`). Because `local` is `V2_orig`, `decidePulled` returns `adopt` (*"adopt writes the base only"*). If `adopt` (and `apply`) updates `rev`/`seq`/`base` without clearing `syncMeta.incoming`, Step 4 (`applyHeld`) at the end of the same run sees `b1` is no longer waiting, `v2` is unguarded, and `local === base`—and **overwrites `v2` and its `base` back to the losing `V2_editA` (`rev 2`)**!
  4. Furthermore, `must_haves` line 7 says `applyHeld({ openPens })` checks only *"whose record is no longer guarded and still equals its base"*—it **omits `waitingBatchOnVersion`**! If any pen closes while Device B is still offline (triggering `17-09`'s `subscribeOpenPens` -> `applyHeld`), `applyHeld` will overwrite `v2` with `V2_editA` *before* `b1` is sent, so `b1` later sends `madeFrom: V2_editA` instead of `V2_orig`, defeating `D-11`.
- **[HIGH] Stale `unsent` and `setAside` notes in `syncNotes` are never deleted when a record later sends or arrives cleanly, and `retrySetAside` lacks `decidePulled` guards:**
  1. When a `refused` record is fixed and a subsequent send returns `applied`, `same`, `merged`, `clash`, or `late`, `must_haves` line 2 (`applySent`) does not delete `unsent:<tbl>:<id>` from `syncNotes`, leaving a permanent phantom `"Could not be sent"` entry under `To look at` and `"1 thing to look at"` in the bar.
  2. When a newer revision of a `setAside` record arrives in `applyPulled` and passes validation (`apply`, `adopt`, or `hold`), `applyPulled` must delete `setAside:<tbl>:<id>`; otherwise the stale note remains in `To look at`, and `retrySetAside()` (*"checks each set-aside note's incoming again and applies the ones that now pass"*) also lacks `openPens` / `decidePulled` checks, risking overwriting a newer record or an open pen!
- **[HIGH] Newly joining devices (`applyFirstCopy` / `firstCopy.js`) skip existing `kept_copies` (`D-04`, `D-06`, `D-07`):** `GET /api/copy` (`app/worker/api.js:68-70`) selects only from `records` (not `kept_copies`), and `runFirstCopy` (`app/src/central/firstCopy.js:278`) sets `syncState.device.cursor` to the highest `records.seq`. Any `kept_copies` row with `seq < MAX(records.seq)` is permanently skipped by `GET /api/changes?after=cursor` on the newly joined device, so its bar count (`D-07`) and its Export (`D-06`) will be missing those kept copies!
- **[MEDIUM] `recordProblems` in `transfer.js` misses `schemaVersion` bounds (`STORE-04`) and orphan/JSON guards:**
  1. `validateVersion` (`app/src/store/transfer.js:572-666`) does **not** check `version.schemaVersion` at all, and `validateBatch` (`:479`) only checks `isFiniteNumber(batch.schemaVersion)` without checking `<= BATCH_SCHEMA_VERSION` (`4`). Note `app/src/central/firstCopy.js:91-98` had to add explicit `version.schemaVersion > VERSION_SCHEMA_VERSION` and `batch.schemaVersion > BATCH_SCHEMA_VERSION` checks to satisfy `STORE-04` (*"a record in a newer shape is never written into an older local copy"*). `recordProblems` must check those bounds too!
  2. If a pulled recipe or parent version is set aside while its child version or batch passes `recordProblems` and is applied, Device B holds an orphaned version/batch that causes a subsequent Export -> Import round-trip (`app/src/store/transfer.js:844-872`) to be **refused**. Checking that a version's `recipeId` (and non-null `parentVersionId`) and a batch's `versionId` exist locally (or setting them aside so `retrySetAside` lands them in order once the parent passes) preserves store integrity.
  3. Also guard `guarded` for an incoming **child version** whose `parentVersionId` has an open `EditRoute` or kept `edit` draft: otherwise pulling a child version `v2` (`id !== v1`) is not held by `v1`'s guard and causes `saveFirstVersionOver` (`app/src/store/repository.js:255`) to fail locally with `'has-child'` instead of sending the edit to be kept as a copy (`CLASH-03`).
- **[MEDIUM] Crash risk in `lookAtEntries()` for `setAside` records with malformed fields:** Because a `setAside` record failed validation and is not in the record stores, `lookAtEntries()` must extract `versionLabel` / `churnDate` / `recipeId` defensively from `note.incoming?.body` (checking types and optional-chaining `body?.churn?.churnDate`), and define deterministic ordering for `unsent` notes (which have no server `seq`).

### Suggestions
- In `applyPulled`, clear `syncMeta.incoming` whenever `apply` or `adopt` runs (or whenever `incoming.seq >= meta.incoming.seq`), and delete `syncNotes` key `setAside:<tbl>:<id>` whenever `apply`, `adopt`, or `hold` runs for that record.
- In `applySent`, delete `syncNotes` key `unsent:<tbl>:<id>` on every non-`refused` outcome.
- Pass `{ openPens }` to `retrySetAside({ openPens })`, evaluate each passing note through `decidePulled` (skipping if `incoming.rev <= baseRev` and holding if `guarded`), and run `retrySetAside` in `recipes -> versions (parent-first) -> batches` order.
- In `applyHeld({ openPens })`, also check `waitingBatchOnVersion` and drop any `incoming` whose `rev <= baseRev`.
- Extend `guarded` so a version whose `parentVersionId` has a kept `edit` draft or open `EditRoute` is also held while that edit is open.
- Include `VERSION_SCHEMA_VERSION` and `BATCH_SCHEMA_VERSION` checks and `sheetCodeProblems(storedVersions, [record])` (covering both `clash` and `changed`) in `applyPulled`'s validation, and ensure newly joined devices pull `kept_copies` from `seq > 0` (e.g., via a `keptInitialized` flag on `syncState` on the first sync run, with notices suppressed on initial hydration, and clearing `'kept'`/`'syncNotes'` in `applyFirstCopy`).

### Risk Assessment
**HIGH** — Device-side transactional state (`syncMeta.incoming`, `kept`, `syncNotes`) has subtle interactions with `D-11` and `SYNC-06`; fixing the `incoming` clear on `adopt`/`apply`, `waitingBatchOnVersion` in `applyHeld`, and `syncNotes` cleanup prevents silent local state corruption.

---

## 17-07

### Summary
Plan 17-07 extends `app/src/central/client.js` with `getChanges` and `postChanges` (using a 10s timeout and distinguishing `503 updating` JSON from HTML/1102 `503 failed`), upgrades `app/tests/fake-central.js` to execute `decideChange` and `sendOrder` from `app/src/domain/merge.js`, adds `/api/changes` contract cases to `app/tests/api-contract.js`, and creates `app/tests/chaos.js` for deterministic transport fault injection. The single-`transport(` invariant in `client.js` is carefully preserved, with minor cross-file test coordination points to watch.

### Strengths
- **Preserves `hosting-repo.test.js` static network gates:** Passing a second `init` parameter to private `send(path, init)` in `app/src/central/client.js:58` keeps `\btransport\s*\(` at count `1` and keeps `firstArgument` (`app/tests/hosting-repo.test.js:79-99`) reading only the literal `/api/...` first argument before the comma, passing `clientProblems` (`:106-121`) and `copyRouteWriters` (`:175`) unchanged.
- **Disambiguates Error 1102 / `busy` 503s from migration 503s (`D-13`, `D-14`):** Inspecting the 503 response body for `{ error: 'updating' }` in `read()` (`app/src/central/client.js:42`) ensures Cloudflare HTML 503 pages and Worker `{ error: 'busy' }` responses classify as `failed` (triggering retries in `17-08`) while keeping `app/src/central/client.test.js:34` green.
- **Shared rule in `fake-central.js`:** Calling `decideChange` and `sendOrder` directly in `fake-central.js` eliminates fake/Worker logic divergence (`Pitfall 8`).

### Concerns
- **[MEDIUM] Task 1 vs Task 2 file split breaks `contract.workers.test.js` in Task 2's `<verify>`:** Task 2 adds `changesEmptySend`, `changesOneCreate`, `changesWrongType` (`415`), and `changesNotJson` (`400`)—with new `request.body` and `request.contentType` fields—to `app/tests/api-contract.js`, and runs `npx vitest run --project worker`. However, `app/worker/contract.workers.test.js` is listed in Task 1's `<files>`, **not** Task 2's `<files>`! In `app/worker/contract.workers.test.js:41-53`, `answerCase` currently constructs `new Request(..., { method: request.method, headers })` with **no `body` and no `Content-Type`**, so unless `contract.workers.test.js` is updated to forward `request.body` and `request.contentType` (and `client.test.js:119-142` likewise!), `npx vitest run --project worker` in Task 2 will fail on all four POST contract cases.
- **[MEDIUM] Keep `api-contract.js` import-free and avoid double-stringifying raw invalid JSON:** `app/src/central/client.test.js:115-116` asserts `expect(text).not.toMatch(/^\s*import\b/m)` on `app/tests/api-contract.js`. Also, in `changesNotJson` (`text 'nope'`), if `request.body` is a string for invalid JSON and an object for valid JSON, `JSON.stringify('nope')` in a test runner would send `'"nope"'` instead of invalid JSON `'nope'`; storing `request.body` consistently as the exact wire string in `API_CONTRACT` avoids this.
- **[LOW] `/api/state` `total` vs `seq` in `fake-central.js`:** Once `fake-central.js` holds both records and kept copies in one `seq` space (`must_haves` line 5), `/api/state` (`app/tests/fake-central.js:108-110`) must return `seq: currentSeq` (high-water mark across records, kept copies, and clears) and `total: recordCount` (records only, matching `SELECT COUNT(*) FROM records` in `app/worker/api.js:44-50`), not the combined item length.
- **[LOW] `chaos.js` lacks duplicate-delivery (`twice`) and out-of-order (`holdAndReorder`) fault modes from Research Spike 3:** `ROADMAP.md` Spikes and `17-RESEARCH.md` Spike 3 (`R2`, Pitfall 1) explicitly called for *"a send delivered twice (second after another device wrote), two sends reordered"*, whereas `17-07` Task 3 only lists `loseAnswer`, `offlineAt`, `signedOutAt`, `stoppedAt`, and `slow`. Adding `deliverTwiceAt` (or a duplicate-delivery helper) lets `17-08`'s `sync-ladder.test.js` directly exercise Pitfall 1's `opKey` op-log protection!

### Suggestions
- Include `app/worker/contract.workers.test.js` in Task 2 `<files>` (or add `body` and `contentType` support in `contract.workers.test.js` and `client.test.js` in Task 1) and represent `request.body` in `app/tests/api-contract.js` as a raw string with zero `import` statements.
- Add a duplicate-delivery fault mode (`twiceAt` / replay after an intervening write) to `app/tests/chaos.js` so `17-08` tests `applied_ops` against Pitfall 1.
- Ensure `fake-central.js` `/api/state` keeps `total` equal to the `records` count while `seq` reflects the maker's monotonic sequence counter.

### Risk Assessment
**LOW** — Contained to `client.js` and test infrastructure, with clear static gates in `hosting-repo.test.js` and `client.test.js` catching regressions immediately.

---

## 17-08

### Summary
Plan 17-08 builds the core sync engine (`app/src/central/sync.js`: cross-tab lock with IndexedDB lease fallback, pull paging, `retrySetAside`, chunked push, `applySent`, second pull, `applyHeld`, 3-try backoff, 500 ms `sending` delay, and `BroadcastChannel` notification) and verifies two-device convergence across failure modes in `app/tests/sync-ladder.test.js`. While the pull-before-push-then-second-pull structure is well-thought-out, `newWork` has a dangerous bug on non-`ok` runs that will cause an infinite 1-second retry loop once `17-13` attaches listeners, chunking must follow `sendOrder`, and `createSync` needs a method for `17-09`'s pen-close `applyHeld` so `applied.revision` actually increments.

### Strengths
- **Pull -> push -> conditional second pull without advancing cursor from push:** Never advancing `cursor` from `POST /api/changes` prevents skipping concurrent remote writes (`Pitfall 2`), while pulling a second time when a send wrote anything ensures kept copies (`D-04`) and `D-11` restores are reflected in `lookAt` in the same run.
- **Layered single-flight lock:** Using `navigator.locks.request('sprinkles-sync', { ifAvailable: true }, ...)` with a 30s IndexedDB lease fallback in `syncState` handles both HTTPS origins and non-secure HTTP LAN UAT / jsdom environments (`Spike 2`).
- **Comprehensive two-device ladder (`app/tests/sync-ladder.test.js`):** Testing two `IDBFactory`-isolated repositories against one `fakeCentral` + `chaos` covers `D-01`, `D-03`, `D-04`, `D-11`, `D-17`, `SYNC-06`, `SYNC-07`, `SYNC-08`, and `SIGN-04` fast under Node.

### Concerns
- **[HIGH] `newWork` evaluates `true` on failed / offline / signedOut / tooOld / busy runs, causing an infinite 1-second loop with Plan `17-13`:** `must_haves` line 2 defines: *"`newWork` true only when a record now waits whose body is not one this run sent or saw refused."* If a device has 1 waiting change and `run()` ends with `offline`, `failed`, `signedOut`, `tooOld`, `updating`, or `busy` (for example, Step 1 `GET /api/changes` failed or another tab held the lock, so Step 2 never sent anything!), that waiting record's body was **neither sent nor refused** in this run—so `newWork` is **`true`**! When Plan `17-13` (`must_haves` line 2) sees `newWork === true`, it schedules another run 1 second later, which again fails and returns `newWork === true`, creating an **infinite 1-second polling loop** while offline, signed out, 426, or 503—violating `D-13`, Roadmap decision 7, and hammering Cloudflare's free tier!
- **[HIGH] `createSync` provides no method to run `applyHeld` and bump `applied.revision` when a pen closes (`17-09` / `17-12` disconnect):** `must_haves` line 5 states *"`applied` is `{ revision, recipeIds, keptRecipeIds, heldRecipeIds }`, revision raised once by each run (**or `applyHeld`**) that wrote a record"*, yet `createSync` only exports `{ run(reason), getState(), subscribe(listener) }` (`must_haves` line 1), and Plan `17-09` Task 2 calls `repository.applyHeld(...)` directly! Because `repository.js` cannot reach into `sync.js` to raise `applied.revision` or populate `recipeIds`, closing a pen in `17-09` will **never** raise `sync.applied.revision`, breaking `17-12`'s page remount and `"Updated from another device."` notice after Cancel!
- **[MEDIUM] Chunking before `sendOrder` breaks multi-chunk new-version + batch sends:** `must_haves` line 2 chunks at most 10 changes (`<= 256 KB`) *"with a version and its batches in one chunk"*. Two edge cases must be handled:
  1. `waitingChanges()` returns records in store order (`recipes`, `versions`, `batches`), **not** topological parent-before-child version order; `sendOrder` (`17-01`) **must** be applied to the full list *before* slicing into chunks so a parent version never lands in Chunk 2 while its child version or batch lands in Chunk 1 (where `decideChange` refuses a batch whose version is missing!).
  2. If one version has > 9 waiting batches (e.g., after an Import, `D-15`), putting the version + first 9 batches in Chunk 1 and the remaining batches in Chunk 2 satisfies both the 10-change chunk cap and the Worker's check (since Chunk 1 stores the version in D1 before Chunk 2 arrives).
- **[MEDIUM] Setting `failed: true` when `waiting === 0` or on `updating`, and stale `lastResult`:**
  1. As noted in `17-02`, if a pull-only run (`waiting === 0`) fails with HTTP 500/1102 and sets `failed: true`, `/this-device` (`pageBlock`) renders `"Couldn't send 0 changes"`.
  2. When a run ends with `failed`, `signedOut`, `tooOld`, or `updating` (or while `sending` is active), `lastResult` must be cleared to `null` rather than leaving a previous run's `"Sent 3 changes."` or `"Nothing to send."` standing in state; and for `503 updating` (`D-13`), consider retrying with the same 1s/3s backoff since D1 migrations typically finish within a couple of seconds.
- **[LOW] `recordSyncOutcome` during `offline` runs:** Ensure `recordSyncOutcome` is **not** called when a run ends `offline` (or when nothing succeeded), both so `lastCheckedAt` is not falsified while offline and so `17-04`'s offline upgrade walk sees `syncState` untouched.

### Suggestions
- Set `newWork` to `true` **only when `end === 'ok'`** and a currently waiting record was neither sent (and accepted/merged/clashed/late) nor refused during that `ok` run.
- Export `applyHeld()` (or `releaseHeld()`) on the object returned by `createSync`, which calls `repository.applyHeld({ openPens: openPens() })` and, if `applied.length > 0`, increments `applied.revision` with `recipeIds`, notifies listeners, and posts `{ type: 'ran', ... }` on `channel`.
- Sort all `waitingChanges` with `sendOrder` from `domain/merge.js` before chunking into `<= 10` items / `<= 256 KB`.
- Add a Pitfall 1 test in `sync-ladder.test.js` using `chaos` duplicate delivery after an intervening write from the second device, proving no false clash or kept copy is created.

### Risk Assessment
**HIGH** — `sync.js` is the core state machine of Phase 17; the `newWork` infinite-retry loop on non-`ok` runs and the missing `engine.applyHeld()` method are critical state-machine bugs that must be fixed in the plan before implementation.

---

## 17-09

### Summary
Plan 17-09 introduces `app/src/ui/openPens.js` (a zero-import reference-counted registry of mounted pen `versionId`s) and wires `createSync` into `app/src/ui/DeviceState.jsx` and `app/src/ui/deviceStateContext.js`, keeping central sync out of default builds and unjoined devices. The module-boundary discipline (checked by `app/tests/hosting-repo.test.js`) is exemplary, but Task 2's pen-close effect calls `repository.applyHeld` directly instead of going through the sync engine, and engine cleanup on provider unmount needs explicit handling.

### Strengths
- **Reference-counted `openPens` registry:** Having `registerOpenPen(versionId)` return an idempotent unregister closure and keeping the ID in the Set until all registrations release handles overlapping effects cleanly under React 19 `StrictMode` double-invocation.
- **Strict bundle isolation preserved:** Keeping `DeviceState.jsx` imported solely by `app/src/main.jsx:22` inside `if (__CENTRAL_STORE__)` (`:73-94`) and exposing `{ sync: null, run: null }` in `NO_PROVIDER` (`app/src/ui/deviceStateContext.js:13`) satisfies `deviceStateImporters` and `switchReaders` in `app/tests/hosting-repo.test.js:256-281` and keeps `renderToStaticMarkup` (`app/src/ui/Shell.behind.test.jsx:271-280`) working via `useSyncExternalStore`'s third server-snapshot argument.

### Concerns
- **[HIGH] Calling `repository.applyHeld` directly in `DeviceState.jsx` bypasses `sync.js`, so `sync.applied.revision` never increments when a pen closes:** In Task 2 (`action`), `DeviceState.jsx` subscribes to `subscribeOpenPens` and calls `repository.applyHeld({ openPens: openPenVersionIds() })`. As traced in `17-08`, `repository.applyHeld` only updates IndexedDB and fires `storeChangeRevision`—it does **not** increment `sync.applied.revision` or set `sync.applied.recipeIds` in `createSync`! Consequently, Plan `17-12` (`useSyncNotice`, which watches `sync.applied.revision`) will never remount `RecipePage` and never announce `"Updated from another device."` when the maker cancels a pen that held an incoming change.
- **[MEDIUM] `BroadcastChannel` and timer cleanup on `DeviceStateProvider` unmount (`StrictMode` and tests):** Task 1 creates the engine in a `ref` (`engineRef.current ??= createSync(...)`) so `StrictMode`'s double-effect shares one engine, but `createSync` (`17-08` `must_haves` line 1) opens a default `BroadcastChannel('sprinkles-sync')`! In `Shell.behind.test.jsx` / `DeviceState.test.jsx` where multiple tests mount and unmount `DeviceStateProvider` in one jsdom process, unclosed `BroadcastChannel` instances leak across tests and receive later tests' `'ran'` messages unless `createSync` exposes `close()` / `destroy()` (or opens/closes its channel listener inside an effect cleanup).
- **[MEDIUM] `known` flag synchronization before initial IndexedDB `lookAt` / `syncState` load:** In `app/src/ui/DeviceState.jsx:65`, `known = checked && counted` currently prevents `/this-device` from flashing `"Up to date"` before `waitingCount()` resolves (`app/src/ui/Shell.behind.test.jsx:434-457`). When `sync` state is added from `createSync`, `sync`'s initial synchronous snapshot (`lookAt: 0, lastSentAt: null`) has not yet read IndexedDB (`lookAtEntries`, `deviceSyncState`)! Ensure `known` waits until the engine's initial local IndexedDB state (`waiting`, `lookAt`, `lastSentAt`) has been read so neither the bar nor `/this-device` flashes `"Up to date"` before reading local storage.

### Suggestions
- Have `DeviceState.jsx`'s `subscribeOpenPens` effect call `engine.applyHeld()` on the `createSync` instance (which calls `repository.applyHeld`, updates `sync.applied`, notifies `useSyncExternalStore` subscribers, and broadcasts on `sprinkles-sync`).
- Give `createSync` a lifecycle `start()` / `stop()` (or `close()` called when the root unmounts, re-creating if remounted) so `BroadcastChannel` listeners never leak across test mounts.
- Include the engine's initial IndexedDB state hydration in `known` so the first paint of the status item and `/this-device` reflects real stored `waiting`, `lookAt`, and `lastSentAt` values.

### Risk Assessment
**MEDIUM** — Small surface area, but the `engine.applyHeld()` connection to `sync.applied.revision` is load-bearing for `SYNC-06` in Plan `17-12`.

---

## 17-10

### Summary
Plan 17-10 places the `BarStatusItem` into `app/src/ui/Shell.jsx` for every joined device at all viewport widths (724+ and below 724), wires `spokenLine` into the Shell's polite live region, increments `storeRevision` when `sync.applied.revision` rises so list routes refresh, and exposes `offered` on `ShellUpdateContext`. Verifying this plan against `.planning/sketches/021-sync-in-the-bar/sync-state-under-724.html`, `app/src/styles/shell.css`, `app/src/styles/shell.test.js`, and `app/src/ui/Shell.behind.test.jsx` uncovers **four major, concrete defects** that will immediately break CSS tests, existing Shell tests, and Phase 17's own visual/accessibility conformance check (`17-15`).

### Strengths
- **List-route refresh reuses existing `Outlet` context:** Incrementing `storeRevision` (`app/src/ui/Shell.jsx:260, 865`) when `sync.applied.revision` rises automatically refreshes `RecipeList` (`app/src/ui/RecipeList.jsx:29, 55`), `NotebookPlace` (`app/src/ui/NotebookPlace.jsx:29, 83`), `PrintSheetForRoute` (`app/src/ui/PrintSheet.jsx:28-29`), and `SheetCodeSearch` (`app/src/ui/SheetCodeSearch.jsx:47, 67`) with zero changes to those four components.
- **Clean `ShellUpdateContext` extension:** Exposing `offered` alongside `shown` (`!below724 && offered`) in `app/src/ui/shellUpdate.js` lets `/this-device` and `FirstCopyPanel` offer Update below 724 while keeping Update out of the below-724 header (`sketch 020 D-16`).

### Concerns
- **[HIGH] Putting `BarStatusItem` inside `.shell__lead` without `second` below 724 contradicts `sync-state-under-724.html`'s DOM, visual layout, AND accessible name:** Task 2 (`action`) instructs: *"Below 724 stand the same BarStatusItem at the end of `.shell__lead` (no second phrase) and not in the tools"*. Inspecting the actual approved board `.planning/sketches/021-sync-in-the-bar/sync-state-under-724.html` (and `app/src/styles/shell.css:54-57, 94-98, 1306-1312`) proves **both** parts of that instruction are wrong:
  1. **DOM & visual placement:** On `sync-state-under-724.html`, `<a class="sc-ring sc-status">` is rendered **inside `.shell__tools`**, NOT `.shell__lead`! In `app/src/styles/shell.css:57`, `.shell__head` has `justify-content: space-between` between `.shell__lead` (left) and `.shell__tools` (right; below 724, `:1310` hides `.shell__tools > .shell__place`, leaving `.shell__tools` itself live at the right edge!). Putting `BarStatusItem` inside `.shell__lead` (`display: flex; gap: var(--gap-xs)`, `:94-98`) places it **6px to the right of `"Sprinkles"` on the left side of the header** instead of at the right edge, failing `17-sync-conform.mjs` (`17-15`)!
  2. **Accessible name:** Omitting `second` below 724 strips `" · N waiting"` from the link's accessible name, violating `sync-state-under-724.html` (*"The item shows its first phrase only; its name is whole ('This device, Update needed, 1 waiting')"*, `.planning/sketches/021-sync-in-the-bar/README.md:301`). `app/src/ui/library/BarStatusItem.css:77-86` **already** hides `.sc-status__second` visually from `983.98px` down using `clip-path: inset(50%)` while keeping it in the accessible name! Keeping the single `<BarStatusItem>` inside `.shell__tools` with `second` at **all** widths matches `sync-state-under-724.html` ("One rule at every width: the state is the first of the bar's tools") with zero conditional JSX duplication!
- **[HIGH] Adding `.shell__lead` inside `@media (max-width: 723.98px)` in `shell.css` will FAIL `app/src/styles/shell.test.js:190-209`:** `app/src/styles/shell.test.js:196-206` strictly allowlists every selector allowed inside `PHONE_MEDIA` (`(max-width: 723.98px)`): only `.shell__rail`, `.shell__tabs*`, `.shell__more*`, `.shell__tools*`, `.shell__main`, `.shell__head`, `.shell__import-errors`, and `html` are permitted. Adding `.shell__lead { min-height: var(--touch-min); }` inside `PHONE_MEDIA` fails `shell.test.js:196`, and `app/src/styles/shell.test.js` is **missing** from `17-10`'s `files_modified`!
- **[HIGH] Task 1's instruction to *"keep every existing assertion"* in `Shell.behind.test.jsx` is impossible:** `app/src/ui/Shell.behind.test.jsx:232-233` asserts `expect(item(container)).toBeNull()` and `expect(region(container).textContent).toBe('')` at width `723`, and `:256-258` asserts `expect(item(container)).toBeNull()` on a joined device that is not behind! Both assertions test Phase 16's temporary restrictions that Plan `17-10` explicitly replaces.
- **[MEDIUM] Reading `navigator.onLine` in render without `'online'` / `'offline'` event subscription leaves the bar stale when going offline:** Task 1 computes `offline: sync.offline || !navigator.onLine`, while Plan `17-13` only listens for `'online'` (not `'offline'`). When an idle tab goes into Airplane Mode, nothing triggers a React re-render on `'offline'`, so the bar stays stuck on `"Up to date"` instead of switching to `"Offline"` and announcing `"Offline."`!
- **[MEDIUM] Clearing the polite region span when `spokenLine` returns `null`:** In `app/src/ui/Shell.jsx:676-683` (`aria-atomic="false"`), if `statusLine` state is only updated when `spokenLine(...) !== null`, then when `'1 change waiting'` transitions to `'Sending'` or `'Up to date'` (`spokenLine -> null`), `<span>1 change waiting.</span>` stays in the live region DOM—both leaving false text in `region(page)` and preventing a subsequent `'1 change waiting.'` from being announced because the DOM text didn't change!

### Suggestions
- Render the single `<BarStatusItem>` inside `.shell__tools` at **every** width when `sync` is present (with `second={line.second ?? undefined}` untouched at all widths so `BarStatusItem.css:77` handles hiding `.sc-status__second` below `983.98px` while preserving the full accessible name).
- Add `app/src/styles/shell.test.js` to `files_modified` and add `.shell__lead` to `PHONE_MEDIA`'s selector allowlist (`shell.test.js:196-206`) with a dedicated contract test asserting `min-height: var(--touch-min)`.
- Update the two Phase-16-interim tests in `app/src/ui/Shell.behind.test.jsx:226-240` and `:250-259` with comments noting Plan `17-10` intentionally superseded them.
- Track browser online state reactively via `useSyncExternalStore` subscribing to `window` `'online'` and `'offline'` events, and clear/key the polite status span properly when `spokenLine` returns `null` (and fix `visibleWait` as noted in `17-02`).

### Risk Assessment
**HIGH** — Without keeping `BarStatusItem` in `.shell__tools` below 724 and updating `shell.test.js` and `Shell.behind.test.jsx`, both unit tests and `17-15` board conformance will fail immediately.

---

## 17-11

### Summary
Plan 17-11 upgrades `app/src/ui/ThisDevicePage.jsx` to `R4_Page` (`this-device-page.html` and `this-device-under-724.html`), adding `Send now`, the `ResultLine`, `To look at` entries (`EntryList` / `EntryRow` with `Open` and `Clear`), `Sign in again` (extracting `withSignin` / `dropSignin` to `app/src/ui/signinAddress.js`), under-724 `Update` copy (`D-16`), and narrow `StateBlock` CSS (`StateBlock.css`). Inspecting the actual DOM/CSS of `this-device-page.html` alongside `ReadingLayout.css`, `Body.jsx`, `EntryRow.jsx`, and `Shell.behind.test.jsx` reveals missing layout spacing for the foot policy link, missing post-action focus management required by the approved boards, and un-updated assertions in `Shell.behind.test.jsx`.

### Strengths
- **Preserves `FirstCopyPanel.jsx` single-importer gate:** Extracting `withSignin` and `dropSignin` from `app/src/ui/FirstCopyPanel.jsx:58-89` into `app/src/ui/signinAddress.js` allows `DeviceState.jsx` to share sign-in URL construction without violating `firstCopyPanelImporters` in `app/tests/hosting-repo.test.js:272-275`.
- **Clean library CSS port for narrow `StateBlock`:** Adding sketch 018 decision 47's `@media (max-width: 723.98px)` grid rule to `app/src/ui/library/StateBlock.css` uses only tokens and `.sc-` selectors, passing `app/src/ui/library/library-source.test.js:68-118` and keeping 1366 `/components` cells unchanged.
- **Draft safety before sign-in navigation (`SIGN-04`):** Calling `flushAllKeptDrafts` (`app/src/ui/useKeptDraft.js:208`) before `window.location.assign` protects `unmountWrites` still settling from a pen/editor page the maker just left.

### Concerns
- **[HIGH] Missing 32px top margin on the foot policy link in `ThisDevicePage.jsx` will fail `17-sync-conform.mjs` by 32px:** In `.planning/sketches/021-sync-in-the-bar/this-device-page.html`, the foot link is drawn as `<p class="sc-body" style="margin-top:32px"><a ... href="/privacy">Privacy and network policy</a></p>`. In the built library, `Body` (`app/src/ui/library/Body.jsx:8`) strips `className` and `style`, `Body.css:4` sets `margin: 0`, and `app/src/ui/library/ReadingLayout.css` has **no** rule spacing `.sc-body` after `.sc-state` or `.sc-section`! Rendering `<Body><TextLink to="/privacy">...</TextLink></Body>` inside `<ReadingLayout>` leaves **`margin-top: 0px`**, colliding with `<StateBlock>` / `<Section>`! Also check `.sc-read .sc-h2` (`ReadingLayout.css:31-33`, `margin-bottom: var(--gap-xs)` = 6px) vs `.sc-section > .sc-h2` (`Heading.css:75-77`, `margin-bottom: var(--gap-s)` = 12px): both have specificity `(0, 2, 0)`, so `<Section title="To look at">` inside `<ReadingLayout>` depends on CSS import order!
- **[HIGH] Missing focus management after `Send now` and after clearing a non-last `To look at` entry:**
  1. `this-device-page.html` ("How it behaves") and `app/src/ui/ComponentsPieces.jsx:102-108, 173` explicitly specify: **`"After Send now the Lead takes focus and the Result line answers."`** `17-11` never moves focus to `leadRef` when `Send now` completes, breaking keyboard/screen-reader feedback and `this-device-page.html`'s post-press cell (which draws `.sc-lead` focused!).
  2. `must_haves` line 3 moves focus to `leadRef` *"when the last entry goes"*, but specifies nothing when a **non-last** entry is cleared! Per `app/src/ui/library/EntryRow.jsx:6-7` and `ComponentsPieces.jsx:340-358`, removing a row without moving focus drops `document.activeElement` to `document.body`; focus must move to the next entry's first action (`Open` link, or `Clear` if `setAside` has no link), or the previous entry's when clearing the bottom row of >= 2 entries, and to `leadRef` when no entry remains.
- **[HIGH] `app/src/ui/Shell.behind.test.jsx:400, 431` will fail once `ThisDevicePage` renders `Send now`:** `Shell.behind.test.jsx:393-432` mounts `ThisDevicePage` inside `DeviceStateProvider` (`ahead: false`) and asserts `expect(block(container).querySelector('button')).toBeNull()` at lines `400` and `431`! Adding the `Send now` button on a joined device breaks both assertions, and `Shell.behind.test.jsx` is not in `17-11`'s `files_modified`.
- **[MEDIUM] `ResultLine` lifecycle on `/this-device` (`page1` vs post-press):** On `this-device-page.html`, `page1` ("on an ordinary day"), `page2`, `page3`, and `page4` have **no** `.sc-result` line; `.sc-result` appears only *after* pressing `Send now` on the page (and disappears while `Sending` or if the state becomes `Couldn't send` / `Sign in again`). If `ThisDevicePage` renders `sync.lastResult` unconditionally, `run('open')`'s `lastResult` will show `"Nothing to send. Checked HH:MM."` on initial arrival at `/this-device`, failing `17-sync-conform.mjs` against `page1`!
- **[MEDIUM] `signIn()` ignores `flushAllKeptDrafts()` returning `false` and lacks `signingIn` busy guard:** Unlike `takeNewBuild` (`Shell.jsx:545-548`, which aborts reload and shows `UPDATE_REFUSED_STATUS` when `flushAllKeptDrafts()` returns `false`) and `FirstCopyPanel.jsx:140, 181, 323` (which guards double-clicks with `signingIn` / `busy`), `17-11` Task 3 neither checks `flushAllKeptDrafts()`'s boolean result nor sets `busy` on the `Sign in again` button while `/api/state` and draft flushing are in flight.

### Suggestions
- Add explicit spacing in `ReadingLayout.css` (e.g., `.sc-read .sc-state + .sc-body, .sc-read .sc-section + .sc-body { margin-top: var(--gap-l); }`, verifying against all existing `/components` and `/privacy` board checks!) and verify `.sc-section > .sc-h2` margin inside `.sc-read` matches `this-device-page.html` (`6px` vs `12px`).
- Track `sendPressed` locally in `ThisDevicePage` so `ResultLine` displays only after `Send now` was pressed on this visit (and hides while `sync.sending` or on `failed`/`signedOut`), and focus `leadRef.current` when that `run('send-now')` resolves.
- Implement full `EntryList` focus transfer on `Clear` (next entry's `Open` or `Clear`, else previous entry's, else `leadRef` when the list becomes empty).
- Check `const flushed = await flushAllKeptDrafts()` in `signIn()` (refusing navigation with `UPDATE_REFUSED_STATUS` if `false`, or documenting why if intentional), expose `signingIn` for `<Button busy={signingIn}>Sign in again</Button>`, and update `app/src/ui/Shell.behind.test.jsx:400, 431` in `17-11`.

### Risk Assessment
**HIGH** — Multiple concrete layout (`32px` margin), focus (`Send now` + `Clear`), `ResultLine` visibility, and existing test (`Shell.behind.test.jsx`) mismatches will cause failures in unit tests and `17-15` conformance if not addressed.

---

## 17-12

### Summary
Plan 17-12 creates `app/src/ui/useSyncNotice.js` and wires open-pen registration (`registerOpenPen`) and page-key refresh into `RecipePageForRoute` (`app/src/router.jsx`) and `app/src/ui/EditRoute.jsx`. Verifying this plan against `CreationPage.jsx`, `RecipeBand.jsx`, `RecipePage.jsx`, and `useKeptDraft.js` reveals **three high-severity bugs**: a duplicate `.page-status` live region on `EditRoute`, unguarded `RecipeBand` inline rename typing getting wiped out on remount, and a clash-arrival bug where `RecipePage` announces a clash without remounting to show the winning record.

### Strengths
- **React `key` remount on `RecipePage` (`router.jsx:115`):** Extending `key={`${recipeId}::${versionId}::${batchId ?? ''}`}` with `pageRevision` while `PageStatus` sits in its sibling `.page-status-anchor` outside `RecipePage` (`app/src/router.jsx:112-115`) cleanly reloads all eight `useRecipeData` queries (`app/src/ui/useRecipeData.js:14`) while keeping the 5-second notice alive across the remount.
- **Preserves `EditRoute` stale-edit guarantees (`WR-02`):** Registering `versionId` in `openPens` while `EditRoute` is mounted holds incoming changes in `syncMeta.incoming` so `EditRoute.staleEdit.test.jsx` continues to pass unchanged.

### Concerns
- **[HIGH] `if / else if` coupling in `useSyncNotice` fails to remount `RecipePage` when a clash arrives (`CLASH-02`, `D-09`):** `must_haves` line 2 specifies: *"the routed recipe in `keptRecipeIds` announces `'Changed on two devices. The last change was kept; the other is saved as a copy.'`; in `heldRecipeIds` with a pen open announces `'Changed on another device...'`; in `recipeIds` with no pen open announces `'Updated from another device.'` **and raises the page revision**."* When a clash arrives on a pull (`GET /api/changes`), the page contains **both** the winning record (`recipeId` in `recipeIds`) **and** the kept copy (`recipeId` in `keptRecipeIds`) in the same run! If `pageRevision` is raised only inside the `recipeIds` branch rather than independently whenever `recipeIds.includes(recipeId) && !penOpen`, `RecipePage` announces `"Changed on two devices..."` while **staying frozen on the losing local version/batch** instead of remounting to show the winner!
- **[HIGH] Rendering `<PageStatus>` in `EditRoute.jsx` creates a duplicate `.page-status` live region, violating `Shell.jsx:858`:** Task 2 (`action`) says *"In EditRoute ... render a PageStatus anchor the way RecipePageForRoute does"*. However, `EditRoute` (`app/src/ui/EditRoute.jsx:97`) renders `<CreationPage mode="edit" ... />`, and `CreationPage` (`app/src/ui/CreationPage.jsx:195, 811`) **already** calls `usePageNotice()` and **already** renders `<PageNotice message={notice} />` (`.page-status-anchor > p.page-status`)! Adding a second `<PageStatus>` in `EditRoute` mounts **two `.page-status` regions** on `/notebook/:recipeId/:versionId/edit`, breaking `app/src/ui/Shell.jsx:858`'s invariant (*"so each page holds exactly one .page-status"*) and stacking overlapping toast cards!
- **[HIGH] `RecipeBand` inline `Rename` form is NOT included in `penOpen`, so a pull remounts `RecipePage` and destroys in-progress typing (`SYNC-06`):** In `app/src/ui/RecipeBand.jsx:18-20`, `renaming` and `fields` (`name`, `description`) are local state inside `RecipeBand`, while `app/src/ui/RecipePage.jsx:319-321` computes `onPenOpenChange(derivePenState({ mode, amendingBatchId }).openPen !== null)`. If the maker clicks `Rename` (`RecipeBand.jsx:122`) and is typing a new recipe name or description with no sheet pen open (`mode === 'reading'`), `penOpen` is `false` and `openPens` is empty! Any incoming pull for that recipe will apply immediately, increment `pageRevision`, unmount `RecipePage` and `RecipeBand`, and **wipe out everything the maker typed**!
- **[MEDIUM] Kept draft with `penOpen === false` (e.g., `heldPlan` below 724px or a kept draft on another version of the same recipe) gets no notice:** `notices.html` ("The words") specifies: **`A pen or a kept draft open: "Changed on another device. What you typed is kept; the change shows once you save or cancel."`** Below 724px (`app/src/ui/useKeptDraft.js:411-415`), a kept `plan` draft is held shut (`heldPlan !== null`, `mode === 'reading'`, so `penOpen === false`), while `17-06` holds incoming changes to that version (`heldRecipeIds` has `recipeId`, `recipeIds` does not). Requiring `penOpen === true` to announce `heldRecipeIds` suppresses the notice whenever a kept draft (rather than an actively open pen) held the incoming change! Also, if another tab applied a change while this tab had a clean untouched pen open (`penOpen === true`, `recipeId` in `recipeIds` via `17-13`'s BroadcastChannel), `useSyncNotice` should still announce the `"Changed on another device..."` notice without raising `pageRevision`.

### Suggestions
- Decouple `pageRevision` from notice selection in `useSyncNotice`:
  - **Page refresh:** If `!penOpen && applied.recipeIds.includes(recipeId)`, increment `pageRevision`.
  - **Notice priority:** (1) If `applied.keptRecipeIds.includes(recipeId)`, announce the clash notice; else (2) if `applied.heldRecipeIds.includes(recipeId) || (penOpen && applied.recipeIds.includes(recipeId))`, announce the `"Changed on another device..."` notice; else (3) if `!penOpen && applied.recipeIds.includes(recipeId)`, announce `"Updated from another device."`.
- Do **not** render a second `PageStatus` in `EditRoute.jsx`; instead, call `useSyncNotice` inside `CreationPage` when `mode === 'edit'` (passing `announce` from `CreationPage.jsx:195`'s existing `usePageNotice()`), or pass an `onSyncNotice` / `usePageNotice` bridge so `/edit` keeps a single `.page-status`.
- Add an `onEditingChange` callback prop to `RecipeBand` (`app/src/ui/RecipeBand.jsx:18`) so `RecipePage.jsx:319-321` reports `openPen !== null || renaming` to `onPenOpenChange`, guarding `Rename` typing identically to a pen!

### Risk Assessment
**HIGH** — All three issues (`keptRecipeIds` missing `pageRevision` bump, duplicate `.page-status` on `EditRoute`, and `RecipeBand` typing loss on remount) are high-visibility user-facing bugs directly in `SYNC-06` and `CLASH-02` flows.

---

## 17-13

### Summary
Plan 17-13 wires the event triggers in `app/src/ui/DeviceState.jsx` (`open` on mount, `window` `online`, `document` `visibilitychange` to `'visible'`, `window` `pageshow` with `event.persisted === true`, and a 1-second debounce after `subscribeStoreChange`) and handles cross-tab `'ran'` messages on `BroadcastChannel('sprinkles-sync')` in `app/src/central/sync.js`. Wiring events in Wave 8 cleanly honors the deploy gate ("no build sends on its own until CLASH and SYNC-06 are in"), but there are three concrete issues around redundant open-time requests, existing Phase 16 tests (`Shell.behind.test.jsx`), and `newWork` loop safety.

### Strengths
- **Strict adherence to Roadmap Decision 7 (events only, zero polling):** Static grep gate for `setInterval` across `app/src/central` and `DeviceState.jsx`, cleanup of all listeners and the 1s debounce timer on unmount, and echoing `offline/newBuild.js`'s visibility/online pattern keep background traffic minimal.
- **Cross-tab synchronization without redundant network calls:** Passing `applied` lists over `BroadcastChannel('sprinkles-sync')` lets sibling tabs refresh counts, lists, and recipe pages without firing duplicate HTTP requests.

### Concerns
- **[HIGH] `Shell.behind.test.jsx` fails as soon as `DeviceStateProvider` runs `run('open')` on mount, and is not in `files_modified`:** In `app/src/ui/Shell.behind.test.jsx`:
  - Line `223`: `expect(sent.every((request) => request.method === 'GET' && request.path === '/api/state')).toBe(true);`
  - Line `247`: `expect(sent.map((request) => request.path)).toEqual(['/api/state']);`
  - Line `461-464`: `transport: fakeCentral({ offline: true })` -> asserts `lead(container)` is `'Up to date'` and detail is `'Nothing to send.'` (whereas `run('open')` against an offline transport retries at 1s + 3s and transitions `/this-device` to `'Offline'`!).
  Once Task 1 adds `run('open')` to `DeviceStateProvider`, `Shell.behind.test.jsx` fails immediately!
- **[MEDIUM] Running `checkOnOpen()` (`GET /api/state`) side-by-side with `run('open')` (`GET /api/changes`) doubles open-time Worker CPU and D1 queries (`D-14`, `STORE-05`):** Flagged assumption 1 notes *"The open run starts when the provider mounts, after the open-time check is sent (they run side by side; a 426 from either sets behind)."* As documented in `app/src/central/deviceState.js:1-4`, `checkOnOpen` (`GET /api/state`) was Phase 16's placeholder before Phase 17 existed! `GET /api/changes` runs the **exact same `426` data-version gate** (`app/worker/api.js:97-99`), plus pulls changes in 2 D1 calls. Firing both concurrently on every cold open sends 2 Worker invocations and 5 D1 calls (3 for `/api/state` + 2 for `/api/changes`), doubling cold-isolate CPU contention (`worker-cpu-over-10ms.md`) for zero functional benefit.
- **[MEDIUM] Guard follow-up debounce on `result.end === 'ok' && result.newWork === true`:** As detailed in `17-08`, scheduling a follow-up debounced run whenever `newWork` is true MUST check `result.end === 'ok'` (and verify the provider is still mounted!) so failed/offline/426/signedOut/busy runs can never re-schedule themselves in a 1s loop.
- **[LOW] `offline` event listener for immediate UI state update:** Adding `window.addEventListener('offline', ...)` (updating `offline` state without starting a network run) ensures the bar switches to `"Offline"` immediately when connectivity drops, rather than waiting for the next save or navigation.

### Suggestions
- Retire `checkOnOpen()` on mount in `DeviceState.jsx` in favor of `run('open')` (marking `checked = true` when `run('open')` settles, or on its first response), cutting open-time Worker requests in half; and add `app/src/ui/Shell.behind.test.jsx` to `17-13` `files_modified` to update its Phase-16 request-list assertions.
- Only schedule the post-run 1s debounce when `mounted && result.end === 'ok' && result.newWork === true`.
- Listen to `window` `'offline'` alongside `'online'` so `getState().offline` updates immediately on connection loss.

### Risk Assessment
**MEDIUM** — Event wiring is straightforward once the `newWork` loop guard (`end === 'ok'`), `Shell.behind.test.jsx` updates, and single open-time request are in place.

---

## 17-14

### Summary
Plan 17-14 implements `.planning/phases/17-changes-travel-between-the-devices/17-sync-walk.mjs` (an end-to-end two-context browser walk against the real Worker + local D1 in Playwright WebKit and Chrome across 11 modes, plus `--serve-lan`) and writes `.planning/phases/17-changes-travel-between-the-devices/17-device-checks.md` validated by `16-row-check.mjs`. The coverage of Phase 17 scenarios is comprehensive, **however** inspecting `15-offline-walk.mjs` and `16-first-copy-walk.mjs` exposes two showstopping infrastructure traps (`startServer` wiping D1 on every restart, and `context.setOffline` breaking WebKit) that will make `--set-aside`, `--signin`, `--clash`, `--late`, and `--offline` fail in execution.

### Strengths
- **Tests the real Worker + D1 in both WebKit and Chrome:** Serving a `SPRINKLES_CENTRAL=on` production build through `app/worker-dev/index.js` exercises the real SQLite schema, CAS batches, service worker precache, and UI components end to end with zero remote calls.
- **Pre-validated UAT rows (`17-device-checks.md`):** Running `16-row-check.mjs` (`<= 10` steps per row, no phase markers in IDs, no PII/account IDs) and walking steps in WebKit before handing rows to Mark prevents broken UAT instructions.

### Concerns
- **[HIGH] `startServer` from `15-offline-walk.mjs:158-160` deletes the entire scratch site and local D1 SQLite database on every call, breaking `--set-aside` and `--signin`:** `key_links` and Task 1 reuse `startServer` from `.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs`. Look at `15-offline-walk.mjs:154-160`:
  `const site = path.join(SCRATCH, 'walk-site-' + label); rmSync(site, { recursive: true, force: true });` — with an explicit comment: **`"Every call makes a FRESH scratch site ... A walk that restarts keeps the browser's origin and the device's store, never the central rows."`**
  In `--set-aside` (Task 2 `action`), the walk stops the dev entry, writes a bad record into the local D1 SQLite file, and restarts the dev entry so Device B can pull it—which **wipes `site` and destroys the D1 SQLite file just written**! Likewise in `--signin`, restarting the dev entry with `DEV_SIGNED_OUT` and then restarting signed-in wipes any central records above the 39 seed rows (and mints a brand-new `maker_id`!).
- **[HIGH] Using `context.setOffline` in WebKit violates the project's established WebKit rule (`15-offline-walk.mjs:10`, `16-first-copy-walk.mjs:8`):** Both Phase 15 and Phase 16 walks document: **`"context.setOffline is never used (research Q9: it breaks every navigation in WebKit); a server that is 'stopped' is really stopped"`**. In `--clash`, `--late`, and `--offline`, using `context.setOffline(true)` in Playwright WebKit breaks any page navigation and behaves inconsistently with `navigator.onLine` / `'online'` events across WebKit builds. With a persistent D1 directory (above) or a `DEV_OFFLINE` / stopped-server toggle + dispatched `'offline'`/`'online'` event, the server can be genuinely stopped and restarted on the *same* persisted D1 without `context.setOffline`!
- **[LOW] Opening local D1 SQLite directly in `--set-aside`:** Task 2 suggests opening the SQLite file *"with Miniflare's D1 from app/node_modules after the entry is stopped"*, whereas `16-first-copy-walk.mjs:654-658` already has a much simpler, proven 5-line pattern: `spawnSync(WRANGLER, ['d1', 'execute', 'DB', '--local', '--config', ..., '--persist-to', persistDir, '--command', sql])`! Using `wrangler d1 execute --local --persist-to <dir>` avoids fragile internal Miniflare SQLite filename hashing.

### Suggestions
- Write a local `startDevServer` helper in `17-sync-walk.mjs` (or pass `--persist-to <sharedD1Dir>` to `wrangler d1 migrations apply`, `wrangler d1 execute`, and `wrangler dev`) so stopping and restarting the dev entry on the same port **preserves** the local D1 database across restarts!
- Avoid `context.setOffline` in WebKit (`research Q9`): for `--clash`, `--late`, and `--offline`, stop the `wrangler dev` server for real (with `--persist-to` preserving D1!), dispatch `'offline'` if testing the idle offline bar state, make the edits on both contexts, restart `wrangler dev` on the same `--persist-to` D1, and dispatch `'online'` / nudge visibility!
- Use `wrangler d1 execute DB --local --persist-to <dir> --command ...` (as in `16-first-copy-walk.mjs:654-658`) to plant and later fix the bad record in `--set-aside`.

### Risk Assessment
**HIGH** — Reusing `15-offline-walk.mjs`'s `startServer` (which `rmSync`s D1 on restart) and `context.setOffline` in WebKit will cause deterministic failures in `--set-aside`, `--signin`, `--clash`, `--late`, and `--offline` unless a `--persist-to` server helper is used.

---

## 17-15

### Summary
Plan 17-15 builds `.planning/phases/17-changes-travel-between-the-devices/17-sync-conform.mjs` to measure the built bar, `/this-device` page, notices, and under-724 layouts side-by-side against the five approved sketch 021 HTML boards in Playwright WebKit and Chrome within `0.5px` (`BOX_TOLERANCE`), including a `--selftest` mutation check. Inspecting `this-device-page.html` directly uncovers a major structural difference on the board—every cell on `this-device-page.html` draws Phase 18's `Sign-in` / `Sign out` section—that will fail box-position comparisons by ~160px unless explicitly accounted for.

### Strengths
- **Pixel-accurate verification against the actual design artifacts:** Loading the five `.html` boards directly in the same browser engine (coarse pointer, fonts ready, `.lb-new` stripped) and asserting `0.5px` box tolerance with a `--selftest` 2px shift guard matches `16-behind-conform.mjs` and `16-copy-conform.mjs`.

### Concerns
- **[HIGH] `this-device-page.html` (`R4_Page`) draws Phase 18's `Sign-in` (`Sign out`) section above the foot policy link in every cell (`page1`–`page4`), which Phase 17 does not build:** Inspecting the HTML of `.planning/sketches/021-sync-in-the-bar/this-device-page.html` shows that between `<StateBlock>` / `To look at` and `<p class="sc-body" style="margin-top:32px"><a href="/privacy">Privacy and network policy</a></p>`, **every** frame renders `<div class="sc-section"><h2 class="sc-h2">Sign-in</h2><p class="sc-body">Signed in as name@example.com</p><div class="sc-acts"><button ...>Sign out</button></div></div>`. Per `17-CONTEXT.md`, Sign out is Phase 18 (`SIGN-05`), so Phase 17's `ThisDevicePage.jsx` omits that section. Comparing `relMain(policyLink).y` directly between the board and the built Phase 17 page will **fail by ~160px** on every cell unless `17-sync-conform.mjs` removes the Phase-18 `Sign-in` `.sc-section` from the board DOM before measuring (with a logged `SKIP` note, just as `.lb-new` is removed in `16-behind-conform.mjs:345`!).
- **[MEDIUM] Dynamic clock strings (`HH:MM`) and seed record labels vs board sample text:**
  1. `this-device-page.html` draws `"Last sent 14:02."` and `"Nothing to send. Checked 14:02."`, whereas the live app formats the current local time (`clockTime(Date.now())`), changing both the string and the inline text box width (`14:02` vs `09:41`).
  2. As `17-15` Flagged assumptions notes, `this-device-page.html` draws sample names like `"Pineapple, version 2"` and `"Coconut, version 3"`, whereas the seed has `"v1"`, `"v2"`. If a longer or shorter recipe/version name wraps differently on `.sc-body--quiet` (`Version 2 has a batch` vs `v1 has a batch`), entry row height or text width can differ unless either matching labels are created in the walk or explicit text/width skips (like `COUNT_SKIPS` in `16-copy-conform.mjs:196`) are declared.
- **[MEDIUM] Inherits `context.setOffline` and `startServer` D1-wipe issues from `17-14`:** Task 2 says *"making each state as the walk makes it (`context.setOffline`, the dev entry restarted with `DEV_SIGNED_OUT`, ... a bad record in the local D1)"*. Share `17-sync-walk.mjs`'s persistent-D1 server helper and server-stop offline approach rather than `context.setOffline` or `15-offline-walk.mjs`'s wiping `startServer`.

### Suggestions
- Before measuring `this-device-page.html` (and `this-device-under-724.html` if present there), strip the Phase-18 `Sign-in` `.sc-section` on the board page and emit a `SKIP phase-18 Sign-in section (SIGN-05)` line so the foot policy link's 32px spacing below the preceding block is still held to `0.5px`!
- Either freeze `Date` in the app page's context for the `14:02` cells (via `page.clock.setFixedTime` or init script) or declare explicit skips for the `HH:MM` text/width as `16-copy-conform.mjs:196` does for `20 of 39` vs `120 of 340`.
- Reuse the `--persist-to` dev server helper from `17-sync-walk.mjs` (`17-14`) instead of `context.setOffline`.

### Risk Assessment
**MEDIUM** — Test-only conformance script, but without accounting for the Phase-18 `Sign-in` section and `14:02` clock text on `this-device-page.html`, `17-sync-conform.mjs` will fail against the board on the first run.

---

## 17-16

### Summary
Plan 17-16 assembles `.planning/phases/17-changes-travel-between-the-devices/17-check.sh` to run all unit/workerd suites, both builds, regressions from Phases 13/15/16, upgrade walks, sync walks, board conformance, row checks, and static gates; adds `/api/changes?after=0&limit=1` to `outsideTargets` in `app/scripts/deploy-checks.mjs`; executes the gated production deploy from `main`; reads Cloudflare CPU metrics; writes Mark's List rows; and records everything in `17-RECORD.md`. However, checking `16-behind-conform.mjs`, `16-tools-conform.mjs`, and `app/scripts/deploy.mjs` directly against `17-16`'s claims exposes **two false assumptions** that will cause `17-check.sh` to fail and Task 2's deploy verification to misread `deploy.mjs`'s output.

### Strengths
- **Outside login verification for the new endpoint (`HOST-04`, `SIGN-02`):** Adding `/api/changes?after=0&limit=1` to `outsideTargets` (`app/scripts/deploy-checks.mjs:151`) proves on every deploy that unauthenticated requests to the new sync endpoint redirect to Cloudflare Access at the edge and never answer with data or Worker JSON.
- **Strong PII/secret hygiene in `17-RECORD.md`:** Grep gates blocking 32-hex account IDs, email addresses, and `CLOUDFLARE_API_TOKEN`, plus restricting the remote D1 read-back to `sqlite_master` table names (`applied_ops`, `kept_copies`), protect the public repository (`HOST-05`).

### Concerns
- **[HIGH] Flagged assumption 1 is false: BOTH `16-behind-conform.mjs` AND `16-tools-conform.mjs` will FAIL on Phase 17's build!** `17-16` Flagged assumptions states: *"Phase 16's steps in 16-check.sh that read the bar's Phase 16 words (`behind-conform`, `tools-conform`) still pass"*. Checking the actual source of those two files proves **both fail**:
  1. `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-behind-conform.mjs:330`: `check(await page.evaluate(() => document.querySelector('.shell__tools > a.sc-status') === null), tag('a joined device at the central version shows no status item'));` — In Phase 17 (`17-10`), a joined device at the central version **does** show `a.sc-status` (`"Up to date"`), so line `330` fails!
  2. `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-tools-conform.mjs:538-543`: `const tools = document.querySelector('.shell__tools'); return tools.querySelector('a, button') === null ... tag('at 723 none of Tools, Search, Import, Export or the status item is in the bar')` — In Phase 17 (`17-10`, per `sync-state-under-724.html`), `a.sc-status` **is** in `.shell__tools` at width `723`, so line `538` fails!
- **[MEDIUM] Task 2's deploy gate requires `"MIGRATE PASS naming 0002_sync.sql"`, but `app/scripts/deploy.mjs:434` never prints migration filenames:** In `app/scripts/deploy.mjs:427-435`, `d.exec(wrangler, ['d1', 'migrations', 'apply', 'DB', '--remote'], piped)` captures `stdout`/`stderr` silently and logs only the literal string **`MIGRATE PASS`** (`deploy.mjs:434`). Task 2 `<action>` and `<resume-signal>` state *"MIGRATE must name 0002_sync.sql ... If any line fails it stops and reports"*, which does not match what `npm --prefix app run deploy` actually prints (migration confirmation comes from Task 3's `sqlite_master` read-back!).
- **[LOW] Multiple exact-count assertions in `app/scripts/deploy-checks.test.mjs` move when `/api/changes` joins `outsideTargets`:** Updating `outsideTargets` (`app/scripts/deploy-checks.mjs:151`) shifts exact array slices and counts in `app/scripts/deploy-checks.test.mjs` at lines `282-298` (`slice(0, 11)` -> `12`, `toHaveLength(11 + 1 + 12)` -> `12 + 1 + 12`), `302` & `308` (8 `'main'` entries -> 9), and `311-313` (`toHaveLength(7)` -> `8`).

### Suggestions
- Update `16-behind-conform.mjs` and `16-tools-conform.mjs` (e.g., via a `--phase17` flag or updating those two Phase-16-only absence assertions with documented comments, or carrying `R4_Behind` and `R4_Narrow` in `17-sync-conform.mjs` and skipping the superseded Phase-16 absence checks in `17-check.sh` with explicit `NOTE` lines).
- In Task 2 `<action>` and `<resume-signal>`, match `app/scripts/deploy.mjs:434`'s actual output (`MIGRATE PASS`, `OUTSIDE PASS https://sprinkl.es/api/changes?after=0&limit=1 ...`, `DEPLOY PASS`), and rely on Task 3's remote `sqlite_master` read-back (`applied_ops`, `kept_copies`) to confirm `0002_sync.sql` applied.
- Update all four `outsideTargets` count/slice tests in `app/scripts/deploy-checks.test.mjs:280-324` in Task 1.

### Risk Assessment
**MEDIUM** — Without accounting for `16-behind-conform.mjs:330` and `16-tools-conform.mjs:538`, `17-check.sh` cannot reach `PHASE17 PASS`.

---

## Cross-Plan & Architectural Synthesis

Across all 16 plans, the overall architecture is remarkably cohesive: deriving waiting changes from content (`syncMeta.base`) rather than maintaining a fragile client outbox, sharing one pure `decideChange` module across the Worker, device, and test fake, paging records and kept copies in a single monotonic `seq` cursor, and deferring automatic event listeners until Wave 8 (`17-13`) so intermediate waves stay safe to deploy.

Before execution begins, resolving **eight cross-plan defects** verified against the codebase will prevent major rework across waves:

1. **Infinite 1-second retry loop on non-`ok` runs (`17-08` + `17-13`, HIGH):** `newWork` in `17-08` evaluates `true` whenever a waiting record wasn't sent or refused in the run—which includes runs that aborted early due to `offline`, `failed` (500/1102), `signedOut`, `tooOld` (426), or `busy`! Combined with `17-13`'s 1s post-run debounce on `newWork === true`, any offline/500/426/signedOut device with a waiting change loops every second forever. Fix: gate `newWork` strictly on `end === 'ok'`.
2. **New records arriving under an open pen bypass `hold` (`17-01` + `17-06` + `17-12`, HIGH):** Putting `no local record: apply` before `if (guarded) return { action: 'hold' }` in `decidePulled` (`17-01`) causes newly arriving batches (and child versions) on a version with an open pen or `EditRoute` to be applied immediately instead of held—breaking `17-06`'s pen-guard test, locking local saves (`has-batch` / `has-child`), suppressing `17-12`'s pen notice, and failing to refresh after Cancel. Also put `incoming.rev <= baseRev -> skip` *before* `adopt` in `decidePulled`.
3. **D-11 restore corrupted by stale `syncMeta.incoming` and unguarded `madeFrom` (`17-01` + `17-05` + `17-06`, HIGH):**
   - `17-01`: Validate `change.madeFrom` (`shape`, `id`, `recipeId`, `sheetCode`, `unsafe`, `toolarge`) and gate `D-11`/`D-17` strictly to `current === null`.
   - `17-05`: Ensure `applied_ops` uses scalar subqueries inside `VALUES (...)` so missed CAS updates trigger `NOT NULL` rollback, and guard the `D-11` version restore CAS update so a concurrent version edit/batch rolls back and retries.
   - `17-06`: Clear `syncMeta.incoming` on `apply` and `adopt` in `applyPulled`, and check `waitingBatchOnVersion` in `applyHeld`.
4. **Pen-close `applyHeld` never raises `sync.applied.revision` (`17-08` + `17-09` + `17-12`, HIGH):** Calling `repository.applyHeld` directly in `DeviceState.jsx` (`17-09`) never increments `sync.applied.revision` in `sync.js` (`17-08`), so `RecipePage` (`17-12`) never remounts or announces `"Updated from another device."` when a pen closes. Route `applyHeld` through `createSync`.
5. **UI & CSS breakages against approved boards and test gates (`17-10` + `17-11` + `17-12` + `17-15`, HIGH):**
   - `17-10`: Keep `BarStatusItem` (with `second`) inside `.shell__tools` below 724 (matching `sync-state-under-724.html`), add `.shell__lead` to `app/src/styles/shell.test.js:196-206`, and update superseded assertions in `app/src/ui/Shell.behind.test.jsx` (in `17-10`, `17-11`, and `17-13`).
   - `17-11` & `17-15`: Add 32px top spacing (`var(--gap-l)`) for `/this-device`'s foot policy link, move focus on `Send now` (to `leadRef`) and non-last `Clear`, gate `ResultLine` to post-`Send now`, and skip the Phase-18 `Sign-in` section on `this-device-page.html` in `17-sync-conform.mjs`.
   - `17-12`: Decouple `pageRevision` bump (`!penOpen && in recipeIds`) from `keptRecipeIds` clash notice selection; use `CreationPage`'s existing `PageNotice` on `EditRoute` instead of mounting a duplicate `.page-status`; and include `RecipeBand`'s `renaming` state in `penOpen`.
6. **Stale `syncNotes` and missing `kept_copies` on newly joined devices (`17-06`, HIGH):** Delete `unsent` notes when a record later sends, delete `setAside` notes when a newer pull passes, run `decidePulled` inside `retrySetAside`, check `VERSION_SCHEMA_VERSION` / `BATCH_SCHEMA_VERSION` in `recordProblems`, and pull `kept_copies` (`seq > 0`) on a newly joined device's first sync so `D-06` and `D-07` hold on third devices.
7. **Walk server D1 wipe & WebKit `context.setOffline` (`17-04` + `17-14` + `17-15`, HIGH):** Stop the server before pressing Update in `17-upgrade-walk.mjs` (`17-04`), use a persistent `--persist-to` D1 directory instead of `15-offline-walk.mjs`'s `rmSync`-on-restart `startServer` in `17-14`/`17-15`, and avoid `context.setOffline` in WebKit (`research Q9`).
8. **Phase 16 conformance scripts in `17-check.sh` (`17-16`, HIGH):** Account for `16-behind-conform.mjs:330` and `16-tools-conform.mjs:538`, both of which assert Phase-16-only absence of `a.sc-status` that Phase 17 intentionally changes.

## Overall Risk Assessment

**HIGH (reducible to LOW-MEDIUM once the plan revisions above are applied)** — The phase tackles genuinely tricky distributed-systems invariants (offline 3-way batch-part merging, retroactive `D-11` version locking, idempotent retries over unreliable networks, and active-form protection) under strict CSS/DOM/Worker static scan gates and Cloudflare Free Tier CPU limits. The decomposition into 16 focused plans across 10 waves is strong, and addressing the concrete source-verified findings above before execution will save multiple mid-wave debugging cycles and ensure a clean path to `PHASE17 PASS`.

---

## OpenCode Review (opencode-neon)

# Cross-AI Plan Review — Phase 17: Changes travel between the devices

All 16 plans were verified directly against the repository at commit `fd079163` (immediately following `974f6b69`). Below is the plan-by-plan review covering every plan in the manifest, followed by a cross-plan summary and overall risk assessment.

---

## 17-01

### Summary
Plan 17-01 extracts `canonical`, `sameRecord`, and `fingerprint` from `app/src/domain/firstVersion.js` into `app/src/domain/canonical.js` and implements the pure store-side (`decideChange`, `mergeBatch`, `sendOrder`) and device-side (`decidePulled`) merge/apply rules in `app/src/domain/merge.js` and `app/src/domain/mergeApply.js`. The architectural separation is strong, but there are three concrete rule/ordering gaps in `decideChange` that will cause CLASH-03 violations or unsafe restores if left unspecified.

### Strengths
- Moving `canonical`/`sameRecord`/`fingerprint` out of `app/src/domain/firstVersion.js:62-102` and re-exporting them keeps the Worker copy free of `rows.js`/`draft.js` dependencies while preserving all existing importers.
- `BATCH_PARTS = ['churn', 'tasting']` and the fixed fields (`id`, `versionId`, `recordedAt`, `snapshot`, `schemaVersion`) match `app/src/domain/batch.js:100,145,188-224` (`buildChurn`, `buildTasting`, `createBatch`, `completeRecord`) verbatim.
- `waitingBatchOnVersion` in `decidePulled` cleanly preserves the local version body that a waiting offline batch was made from so D-11's `madeFrom` is not overwritten by a pull before the batch is sent.

### Concerns
- **[HIGH] `links.locked` must be checked BEFORE `baseRev === current.rev` (CLASH-03):** Task 1 implements `baseRev === current.rev` as `applied`, and Task 2 adds the locked-version check without pinning their relative order. When Device B records a batch from Version V (whose `madeFrom` matches V at `rev = 1`), the store inserts the batch and does **not** bump V's `rev`. When Device A then sends an edit to V with `baseRev = 1`, `baseRev === current.rev` is still `true` while `links.locked` is `'batch'`. If `baseRev === current.rev` runs first, the locked version is silently overwritten.
- **[HIGH] `decideChange` does not validate `madeFrom` on a batch before triggering a D-11 restore or D-17 kept copy:** `must_haves` lists refusal checks for `body`, but not for `change.madeFrom`. A malformed `madeFrom` (missing/non-object `body`, unsafe keys, mismatched `versionId`/`body.id`, changed `recipeId`/`sheetCode`, or oversized `body`) could write invalid data into `versions` via a D-11 restore or poison `kept_copies` via D-17.
- **[MEDIUM] Version `sheetCode` immutability is missing from `fixed` checks:** `app/src/domain/sheetCode.js:253-264` (`sheetCodeProblems`) and `app/src/store/repository.js:265` (`saveFirstVersionOver`) enforce that an existing version's `sheetCode` never changes (`kind: 'changed'`). Plan 17-01 checks only `recipeId` as `fixed` and `sheetCode` collisions against *other* ids (`links.codes`), allowing an edit to mutate an existing version's `sheetCode` to an unused code.
- **[MEDIUM] Partial-clash batch interaction with 17-05/17-06:** When `mergeBatch` encounters a batch where one part clashed (e.g. `churn`) and the other part was unchanged by the sender (`tasting` equals `base.tasting` while `current.tasting` changed), `decideChange` returns `outcome: 'clash'` with a merged `body` that differs from the incoming body. Plan 17-01 returns `body`, which is right, but 17-05 and 17-06 drop `body` on `clash` (detailed under 17-05 and 17-06).
- **[LOW] `app/worker/central-scan.test.js:45-51` word-ban hazard when `merge.js` is copied into `app/worker/` in 17-05:** `REMOVALS` scans all non-test `.js` files in `app/worker/` for `/\bDELETE\b/i` and `/\bDROP\b/i`. Any JS `delete` operator, `set.delete(...)`, or identifier `drop` in `merge.js` or `canonical.js` will fail `central-scan.test.js` in 17-05.

### Suggestions
- Pin the exact evaluation order in `decideChange`: (1) input/shape/size/unsafe/fixed/version/sheetcode checks, (2) `sameRecord(incoming, current)` -> `same`, (3) `tbl === 'versions' && current && links.locked` -> `late`, (4) `baseRev === current.rev` -> `applied`, (5) stale base -> `mergeBatch` / `clash`. Add a dedicated test for `baseRev === current.rev` on a locked version.
- Validate `madeFrom` on new batches (`current === null`): `madeFrom.versionId === body.versionId`, `madeFrom.body` is a plain object passing the unsafe-key and size checks with `id === body.versionId`, `recipeId === links.version.body.recipeId`, and `sheetCode === links.version.body.sheetCode`. Also ignore `madeFrom` on updates to existing batches (`current !== null`).
- Add `sheetCode` (and `createdAt`) to a version's `fixed` field check against `current.body`.
- Note the `central-scan.test.js` `DELETE`/`DROP` word constraint in `merge.js`'s header so Task 2 avoids `delete`/`drop` tokens.

### Risk Assessment
**MEDIUM** — The pure design is clean, but the `locked` vs `baseRev === current.rev` order and unvalidated `madeFrom` are easy-to-hit correctness/integrity bugs if not locked down in tests.

---

## 17-02

### Summary
Plan 17-02 consolidates all sync-state copy (`barLine`, `pageBlock`, `resultLine`, `entryWords`, `spokenLine`, `clockTime`, `SENDING_DELAY_MS`) into one pure module `app/src/domain/syncState.js`. Cross-checking against `.planning/sketches/021-sync-in-the-bar/five-states.html` and `this-device-page.html` confirms the phrases and priority order match Mark's approved boards closely, with one edge-case copy bug when `failed` is true with zero waiting changes.

### Strengths
- Every bar phrase, priority rule (`Sign in again` > `Update needed` > `Couldn't send` > `N things to look at` > `Offline` > `Sending` > `N changes waiting` > `Up to date`), and offline masking of `Sign in again`/`Couldn't send` matches `five-states.html`'s Notes table verbatim.
- Reusing `dayMonthWords` from `app/src/domain/batch.js:52` guarantees locale-independent `'D Mon'` dates across machines and test runs.
- `spokenLine` captures the exact screen-reader rules from `five-states.html` (silent on `Sending`, silent on `Up to date` after an ordinary invisible save, spoken after Offline/attention/visible wait).

### Concerns
- **[MEDIUM] `pageBlock` for `failed` when `waiting === 0` produces `"Couldn't send 0 changes"`:** If a sync run fails during PULL (500 or Error 1102) while `waiting === 0`, `failed` becomes `true` with `waiting === 0`. Under `must_haves`, `pageBlock`'s `failed` lead is `"Couldn't send N change(s)"`, which renders `"Couldn't send 0 changes"`.
- **[LOW] `pageBlock` for `sending` when `sendingCount === 0`:** Similarly, `this-device-page.html` shows `"Sending 3 changes."`, while `five-states.html` notes `"A send or a check is running"`. Plan 17-08 avoids setting `sending: true` when nothing waits, but `pageBlock` itself should handle `sendingCount === 0` gracefully (e.g., `"Checking for changes."` or `"Sending."`) so it can never render `"Sending 0 changes."`.
- **[LOW] Singular/plural for `entryWords` vs `barLine`:** Good that `1` vs other counts is tested for `change`/`thing`, and `entryWords` handles missing `recipeName` for set-aside records. Confirm `dayMonthWords(null)` (`'date unknown'`) reads acceptably in `'Batch date unknown, <recipe>'` for undated batches.

### Suggestions
- Define `pageBlock`'s `failed` lead when `waiting === 0` as `"Couldn't send"` (matching the bar's first phrase without `"0 changes"`) or explicitly have `sync.js` distinguish a failed pull with nothing waiting; test `waiting: 0` in `syncState.test.js`.
- Guard `sendingCount === 0` in `pageBlock` so `"0 changes"` can never be emitted.

### Risk Assessment
**LOW** — Pure string/table logic with comprehensive board cross-references; only zero-count edge cases need explicit handling.

---

## 17-03

### Summary
Plan 17-03 adds D1 migration `0002_sync.sql` (`applied_ops`, `kept_copies`), implements `GET /api/changes` paging records and kept copies in one `seq` cursor space, moves method checking to per-route `methods`, folds the request preamble into one `db.batch()`, and tests the migration on an old-shape `UPGRADE_DB`. Dropping research A10's generated column on `records` avoids an `ALTER TABLE` conflict with `central-scan.test.js`, which is smart, but `central-scan.test.js` itself is not extended to guard the two new tables.

### Strengths
- Not altering `records` keeps `0002_sync.sql` strictly additive and eliminates the unverified production-D1 virtual generated column risk (A10).
- `UPGRADE_DB` in `app/vitest.config.js` leaves `app/wrangler.jsonc` untouched so `app/tests/hosting-repo.test.js:30-51` (`EXPECTED_CONFIG`) stays green while testing the real 0001 → 0002 migration path.
- Folding `central_meta` + `makers` (`maker_id, seed_rev`) into one preamble `db.batch()` directly implements CPU lever 1 from `.planning/debug/resolved/worker-cpu-over-10ms.md`, cutting warm `GET /api/changes` to 2 D1 calls.

### Concerns
- **[MEDIUM] `app/worker/central-scan.test.js:59-65` (`ownerProblems`) only checks `records`, NOT `applied_ops` or `kept_copies`:** `ownerProblems` uses `/\brecords\b/i` and `/\b(FROM|INTO|UPDATE|JOIN|ON|TABLE)\s+records\b/i`. Because neither 17-03 nor 17-05 updates `ownerProblems`, a missing `maker_id` clause on `kept_copies` or `applied_ops` will pass `central-scan.test.js` silently (contrary to 17-RESEARCH's Security Domain V4 control).
- **[MEDIUM] `app/worker/api.workers.test.js:262-275` (`rejecting` mock) has no `.batch()` method:** Once `api.js` switches the preamble to `env.DB.batch([...])`, `rejecting` in `api.workers.test.js:263` will throw a synchronous `TypeError: env.DB.batch is not a function` instead of testing an async D1 rejection. The test still gets 500 `failed` (because `handleApi` catches everything), so it silently loses async-rejection coverage for the preamble while passing.
- **[LOW] `UNION ALL` + `ORDER BY seq LIMIT ?3` on `records` and `kept_copies`:** Ensure both branches of the `UNION ALL` select the exact same column list and types, and verify with a test that `limit` applies to the combined sorted set (not only one branch) when records and kept copies interleave in `seq`.

### Suggestions
- Extend `ownerProblems` in `app/worker/central-scan.test.js:64` to match `records|applied_ops|kept_copies` (and add a planted-breach test for `kept_copies` without `maker_id`).
- Add a test in `changes.workers.test.js` verifying async `batch()` rejection returns 500 `failed` (so async-rejection coverage isn't silently lost from `api.workers.test.js:262`).
- Add an interleaved `records` + `kept_copies` paging test across page boundaries (e.g. `seq` 39 record, 40 kept, 41 record, 42 kept with `limit=2`).

### Risk Assessment
**LOW-MEDIUM** — Solid SQL and pipeline refactor; extending `ownerProblems` to the new tables closes a real tenant-isolation scan gap.

---

## 17-04

### Summary
Plan 17-04 bumps `DB_VERSION` from 11 to 12 in `app/src/store/db.js` to add `kept` and `syncNotes` object stores behind `objectStoreNames` guards, adds fake-indexeddb upgrade tests (`db-upgrade-12.test.js`), updates existing version-11 pins, and builds `17-upgrade-walk.mjs` to prove the 11 → 12 upgrade through the `974f6b69` build's own `Update` button in WebKit and Chrome.

### Strengths
- Strictly follows `.planning/notes/2026-12-13-update-pattern.md` kind 2 (guarded creates only, no delete/clear outside the `< 10` reset block verified by `app/src/store/db.test.js:519-542`).
- Testing `--failed-upgrade` in real WebKit and Chrome by throwing on `createObjectStore('kept')` verifies that a broken upgrade leaves the profile intact at v11 and recovers cleanly on next open.
- Moves all known `DB_VERSION` pins (`db.test.js:37`, `db-upgrade-11.test.js`, `db-upgrade-10.test.js:120`, `first-copy.test.js:121`).

### Concerns
- **[MEDIUM] `app/tests/db-upgrade-11.test.js:217-229` and `265-292` pin literal `11` inside raw `indexedDB.open(DB_NAME, 11)` and `newVersion` checks:** Look closely at `db-upgrade-11.test.js:127, 180, 182, 207, 237, 256, 284, 289` — line 182 also asserts `expect(db.objectStoreNames).toHaveLength(11)` and line 181 checks `[...VERSION_10_STORES, ...NEW_STORES].sort()`! When `DB_VERSION` becomes 12, `openStore()` creates 13 stores (`kept` and `syncNotes` too), so lines 181-182 will fail unless updated alongside the `11` → `12` pins.
- **[LOW] `17-upgrade-walk.mjs` seed version choice for saving ingredient grams:** Task 2 says "save a change to a seed version's ingredient grams ... and the page shows the pineapple version with the saved grams". Per `app/src/data/seed-recipes.js:51`, Pineapple has only one seeded version (`pineappleV1`), which already has a batch (`pineappleV1Batch`), so on Pineapple the maker must use **Save as new version** (not Save over, since `canSaveOver = batches.length === 0` at `app/src/ui/RecipePage.jsx:373`). That works fine, just be explicit in the walk so it does not look for a Save-over button on `pineappleV1`.

### Suggestions
- In Task 1, explicitly note updating `db-upgrade-11.test.js:181-182` (store list and length `13` vs `11`) when moving the `DB_VERSION` pins.
- In `17-upgrade-walk.mjs`, explicitly specify saving a new child version on Pineapple (or editing an unbatched seed version) so the walk matches `RecipePage.jsx:373`.

### Risk Assessment
**LOW** — Very well-established pattern directly mirroring Phase 16's 10 → 11 upgrade.

---

## 17-05

### Summary
Plan 17-05 copies `canonical.js` and `merge.js` into `app/worker/` (pinned byte-identical by `merge-copies.test.js`), implements `POST /api/changes` with compare-and-swap + op-log rollback retry, kept copies, D-11/D-17 restores, clears, and a local CPU harness. While the core batch-transaction design is clever, tracing the SQL under concurrency reveals **three HIGH-severity race/correctness bugs** and one clear-counter bug.

### Strengths
- Byte-for-byte parity test (`merge-copies.test.js`) matches `dataVersion.test.js` and guarantees the staged Worker (`app/scripts/deploy-checks.mjs:272`) runs the exact same merge rule as `app/src/domain/merge.js`.
- Pre-D1 request validation (415, 413 at 1 MiB, 400 body/count caps) protects D1 and Worker CPU from malformed or oversized payloads.
- Local V8-inspector CPU harness (`17-cpu-harness.mjs`) builds on `.planning/debug/resolved/worker-cpu-over-10ms.md` without touching any remote account.

### Concerns
- **[HIGH] Concurrent batch/child creation races a version edit and VIOLATES CLASH-03 and D-17:** The write batch only guards a version UPDATE with `WHERE records.rev = ?expectedRev`. However, inserting a batch (whose `madeFrom` matches the version) or a child version does **not** update the parent version's row, so the version's `rev` stays unchanged!
  - *Race 1 (CLASH-03):* Request A (edit V, `baseRev=1`) and Request B (create batch on V, `madeFrom === V`) both run their read batches before either commits. B commits first (V is now locked, V's `rev` is still `1`). A's write batch runs `UPDATE records ... WHERE id = V AND rev = 1` — **it succeeds and overwrites a version that has a batch!** Same for a concurrent child version.
  - *Race 2 (D-17):* Request B1 (create batch 1 with `madeFrom === V`) and Request B2 (create batch 2 with `madeFrom !== V`, triggering a D-11 restore) race. B1 commits first (V's `rev` stays `1`). B2's D-11 restore runs `UPDATE records ... WHERE id = V AND rev = 1` — **it overwrites V even though B1 already fixed V!**
  - *Race 3 (D-11 restore failure not rolled back):* If a D-11 restore's `UPDATE records` on the version matches 0 rows (because the version's `rev` moved concurrently), nothing in the plan's `applied_ops` insert checks that the version restore landed (the batch's own `applied_ops` only checks the batch's rev!), so the batch could commit while the D-11 version restore silently failed!
- **[HIGH] Omitting `body` on `outcome: 'clash'` causes permanent device divergence on partial-clash batches:** `must_haves` says `body` is returned "only for `merged` and `late`". When a batch has one clashing part (e.g. `churn`) and one non-clashing part taken from the store (`tasting`), `decideChange` returns `outcome: 'clash'` with a combined `body` that differs from what the device sent. Without `body` in the `clash` response, Plan 17-06 sets `base = sent` at `answer.rev`, and the next pull skips `rev <= baseRev` — permanently losing the non-clashing part on the sending device.
- **[HIGH] Concurrent duplicate `opKey` on a `late` edit returns 500 instead of retrying:** Task 3 retries only on `applied_ops.rev` `NOT NULL` constraint failures. If two concurrent retries send the same `opKey` for a `late` edit (no record write, so `records.rev` did not change), the second batch hits `UNIQUE constraint failed` on `applied_ops(maker_id, op_key)` and falls through to 500 `failed` instead of retrying and returning the stored op result.
- **[MEDIUM] Clearing an unknown or already-cleared `keptId` still increments `makers.seq`:** Task 2 says "Clears last: a seq step and the UPDATE of an uncleared row". If `UPDATE makers SET seq = seq + 1` runs unconditionally in the batch for an already-cleared or nonexistent `keptId`, it mutates `makers.seq` — violating `must_haves` ("clearing an unknown or already cleared id answers `cleared: false` and writes nothing").
- **[MEDIUM] Two concurrent creates of different versions with the same `sheetCode` can both commit:** Both read batches see no conflicting code, and the write batch has no `NOT EXISTS` guard on `sheetCode`.
- **[LOW] `central-scan.test.js` `ownerProblems` gap and `REMOVALS` word check:** Same as 17-03 (`ownerProblems` doesn't cover `applied_ops`/`kept_copies`; `changes.js` must avoid bare `delete`/`drop` tokens).

### Suggestions
- Guard every version `UPDATE` (both normal edits AND D-11 restores) with SQL predicates in the `WHERE` clause:
  `AND NOT EXISTS (SELECT 1 FROM records b WHERE b.maker_id = ?1 AND b.tbl = 'batches' AND json_extract(b.body, '$.versionId') = ?3)`
  `AND NOT EXISTS (SELECT 1 FROM records c WHERE c.maker_id = ?1 AND c.tbl = 'versions' AND json_extract(c.body, '$.parentVersionId') = ?3)`
  And for a D-11 restore, ALSO insert/check the restored version's `rev` via a `NOT NULL` column (e.g., on the `kept_copies` row's `seq` or a guarded subquery in `applied_ops`) so a failed restore rolls back the whole batch and triggers the retry loop!
- Guard new-version inserts with `AND NOT EXISTS (SELECT 1 FROM records s WHERE s.maker_id = ?1 AND s.tbl = 'versions' AND json_extract(s.body, '$.sheetCode') = ?code)` so concurrent Sheet-code clashes roll back and re-decide.
- Return `body` on `clash` as well as `merged` and `late` (or whenever `result.body` differs from `sent.body`).
- Retry the read-decide-write loop on `UNIQUE constraint failed: applied_ops` as well as `NOT NULL constraint failed: applied_ops.rev`.
- Read requested `clears` rows in the read batch and emit the `makers.seq` increment + `kept_copies` `UPDATE` **only** for ids that exist for this maker with `cleared_at IS NULL` (and guard the `UPDATE` with `WHERE cleared_at IS NULL`).

### Risk Assessment
**HIGH** — The concurrent version-lock races (CLASH-03 / D-17), unchecked D-11 restore rollback, and missing `body` on partial-clash batches are real data-integrity bugs that must be fixed in the plan before implementation.

---

## 17-06

### Summary
Plan 17-06 adds all device-side sync transactions behind `app/src/store/repository.js` (`waitingChanges`, `applySent`, `applyPulled`, `retrySetAside`, `applyHeld`, `lookAtEntries`, `clearEntry`, `pendingClears`), exports `recordProblems` from `app/src/store/transfer.js`, and adds the `keptCopies` section to Export (ignored on Import). The single-transaction discipline is strong, but tracing cross-record edge cases surfaces four concrete bugs and one guaranteed test regression.

### Strengths
- Pulls never touch `importAll` (`app/src/store/repository.js:420`), reusing the exact private field validators in `app/src/store/transfer.js:224,472,572` via `recordProblems` so one bad record is set aside without stopping the page (SYNC-08, Pitfall 12).
- Guarding pulled records against **both** `openPens` and the `drafts` store prevents the silent kept-draft deletion trap at `app/src/ui/useKeptDraft.js:369-384`.
- Keeping `STORE_SCHEMA_VERSION` at 9 preserves backward compatibility with every existing Export file (`app/src/store/transfer.js:698-703`).

### Concerns
- **[HIGH] `applySent` setting `base = sent` on `clash` loses merged non-clashing batch parts (paired with 17-05):** On a batch where `churn` clashed and `tasting` merged from the store, `answer.body` differs from `sent`. Treating `clash` like `applied` sets `base` to `sent` at `answer.rev` and causes the next pull to skip the merged `tasting` forever.
- **[HIGH] `applyPulled` (`apply`/`adopt`) and `applyHeld` do not specify clearing stale `syncMeta.incoming` or re-checking `waitingBatchOnVersion`:**
  1. If a version was held at `rev = 2` (while a local batch waited), and then a D-11 restore comes down at `rev = 3` matching the local version (`adopt`), `adopt` writes `base` only — if it does not clear `syncMeta.incoming` (or drop `incoming.rev <= rev`), a subsequent `applyHeld` could overwrite `rev = 3` with the stale held `rev = 2`!
  2. `applyHeld({ openPens })` checks only "no longer guarded and still equals its base" — it does **not** check `waitingBatchOnVersion`. If the maker opens and closes a pen offline while a local batch is waiting on that version, `applyHeld` would prematurely apply a held version edit and corrupt `madeFrom` before the batch is sent.
- **[HIGH] `unsent` and `setAside` notes are never cleaned up on convergence:**
  1. When a previously `refused` record is fixed and `applySent` gets `applied`/`same`/`merged`/`clash`/`late`, the plan does not delete `syncNotes` key `unsent:<tbl>:<id>`.
  2. When a `setAside` record is later pulled in a valid newer revision (`decidePulled` returns `apply` or `adopt`), `applyPulled` does not delete `syncNotes` key `setAside:<tbl>:<id>`.
  In both cases, stale entries remain permanently under `To look at`.
- **[MEDIUM] Guaranteed test failure in `app/tests/db-upgrade-11.test.js:152-176` (not in `files_modified`):** `db-upgrade-11.test.js:175` asserts `expect(rest).toEqual(expected)` where `expected` has exactly the 10 keys without `keptCopies` (and `app/src/store/transfer.test.js:267-279` asserts the exact sorted keys). If `exportStore` unconditionally adds `keptCopies: []`, `db-upgrade-11.test.js` will fail in 17-06's verify step (`npx vitest run src/store tests`).
- **[MEDIUM] `recordProblems` for a pulled version only checks Sheet code clash against other ids, missing `kind: 'changed'`:** `sheetCodeProblems` (`app/src/domain/sheetCode.js:230-266`) checks both cross-id clashes AND a version changing its own stored `sheetCode`. Calling `sheetCodeProblems(storedVersions, [incoming])` directly covers both rules cleanly.
- **[LOW] `waitingChanges()` sends `madeFrom` on every batch, even updates (`baseRev > 0`):** Only new batches (`baseRev === 0`) can trigger D-11/D-17; omitting `madeFrom` when `baseRev > 0` saves payload size and Worker JSON parsing CPU.

### Suggestions
- In `applySent`: on `clash` (when `answer.body` is provided), adopt `answer.body` identically to `merged`; on any non-`refused` outcome, delete `syncNotes` key `unsent:<tbl>:<id>`.
- In `applyPulled`: on `apply` or `adopt`, clear `syncMeta.incoming` (or drop it when `incoming.rev <= item.rev`) and delete `syncNotes` key `setAside:<tbl>:<id>`.
- In `applyHeld`: run `decidePulled` (including `waitingBatchOnVersion` and `incoming.rev > baseRev`) before applying any held incoming.
- Either add `app/tests/db-upgrade-11.test.js` to 17-06's `files_modified` (updating `expected` to include `keptCopies: []` with a move comment) OR omit `keptCopies` from `exportStore` only when empty? No — D-06 says "Export writes them in their own section of the file", so always writing `keptCopies` and updating `db-upgrade-11.test.js:157` + `transfer.test.js:267` is cleaner and more explicit.
- Use `sheetCodeProblems(storedVersions, [incoming])` in `applyPulled` instead of reimplementing only the clash half.
- Only attach `madeFrom` in `waitingChanges()` for batches with `baseRev === 0`.

### Risk Assessment
**HIGH** — The partial-clash `base` bug, stale `incoming` / `waitingBatchOnVersion` in `applyHeld`, missing note cleanup, and guaranteed `db-upgrade-11.test.js` failure are all concrete bugs that will bite during execution or real multi-device use.

---

## 17-07

### Summary
Plan 17-07 extends `app/src/central/client.js` with `getChanges` and `postChanges`, teaches `app/tests/fake-central.js` to answer GET/POST `/api/changes` via `decideChange`, expands `app/tests/api-contract.js` and its three test runners, and introduces `app/tests/chaos.js`. It respects every existing static gate in `app/tests/hosting-repo.test.js`, with a couple of small contract-runner and chaos gaps to tighten.

### Strengths
- Preserves the single `transport(path, ...)` call inside `send` and literal `/api/` first arguments, keeping `app/tests/hosting-repo.test.js:106-121` (`clientProblems`) green without weakening the security gate.
- Narrowing 503 `'updating'` to `{ error: 'updating' }` JSON cleanly distinguishes D1 maintenance from Cloudflare Error 1102 HTML pages and Worker 503 `busy` responses.
- Calling `app/src/domain/merge.js`'s `decideChange` and `sendOrder` inside `fake-central.js` eliminates rule drift between the fake and the Worker (Pitfall 8).

### Concerns
- **[MEDIUM] `app/tests/fake-central.test.js:47` runs only 5 hardcoded case names, not `Object.entries(API_CONTRACT)`:** Plan 17-07 says "contract.workers.test.js, client.test.js and fake-central.test.js run every case", yet `fake-central.test.js:47` currently uses `it.each(['state', 'copyFirstPage', 'copyLaterPage', 'tooOld', 'updating'])`. Task 1/2 must explicitly add the new `/api/changes` cases (or switch `fake-central.test.js` to iterate them) AND update `client.test.js:126` and `contract.workers.test.js:52` to forward `request.body` and `request.contentType`.
- **[MEDIUM] `client.js` `postChanges` omits `X-Sprinkles-Data-Version`? Check header merging in `send(path, init)`:** Ensure `send` merges headers as `{ ...(init?.headers), 'X-Sprinkles-Data-Version': String(DATA_VERSION) }` (never letting `init.headers` overwrite `X-Sprinkles-Data-Version` or drop it), and sets `method: init?.method ?? 'GET'`.
- **[MEDIUM] `app/tests/chaos.js` lacks `deliverTwice` and `reorder` faults from Spike 3 / R2:** Research Spike 3 specifically calls out "a send delivered twice (second after another device wrote), two sends reordered". Plan 17-07 Task 3 only lists `loseAnswer`, `offlineAt`, `signedOutAt`, `stoppedAt`, and `slow`. Adding `deliverTwice` (or testing duplicate delivery explicitly in 17-08) closes that gap.
- **[LOW] `app/tests/api-contract.js:119` (`client.test.js:130`) parses `await response.json()` unconditionally:** `contract.workers.test.js:68` handles empty body, while `client.test.js:130` calls `await response.json()`. All new error cases (415, 400, 405) return JSON bodies, so that works — just make sure `fake-central.js` returns JSON on 415 and 405 too.

### Suggestions
- Update `fake-central.test.js:47`, `client.test.js:126`, and `contract.workers.test.js:52` explicitly for `body` and `contentType`, and include the new `/api/changes` contract cases in `fake-central.test.js`.
- Add `deliverTwiceAt` to `chaos.js` so the ladder in 17-08 can exercise duplicate delivery directly through the chaos wrapper.

### Risk Assessment
**LOW-MEDIUM** — Straightforward extension of existing Phase 16 patterns; just make sure all three contract runners forward POST bodies and headers.

---

## 17-08

### Summary
Plan 17-08 builds the sync engine `app/src/central/sync.js` (`createSync`), adds lease and sync-outcome helpers to `app/src/store/repository.js`, and proves the entire two-device matrix in `app/tests/sync-ladder.test.js`. The pull → retrySetAside → chunked push → second pull → applyHeld lifecycle is well designed, but there are **three important state-sync gaps** between `sync.js` and the UI consumers in 17-09 through 17-13.

### Strengths
- Pull-before-push, never advancing the pull cursor from a push answer, and adopting the store's answer body rather than the local body directly prevent Research Pitfalls 1, 2, and 3.
- Coalescing concurrent in-tab `run()` calls, guarding cross-tab execution via `navigator.locks` (`ifAvailable`) with an IndexedDB lease fallback, and posting `{ type: 'ran' }` over `BroadcastChannel` cleanly handle multi-tab races without timers.
- Returning `newWork` only when a waiting body is neither sent nor refused in the run prevents infinite retry loops on refused records.

### Concerns
- **[HIGH] `sync.js` does not subscribe to `repository.subscribeStoreChange` to keep `waiting` and `lookAt` live between runs:** Plan 17-08 says "`waiting` and `lookAt` are the repository's counts" in `getState()`. When the maker saves a record offline or presses **Clear** on `/this-device` (Plan 17-11), `repository` fires `changed()`, but if `sync.js` only updates `waiting` and `lookAt` at the end of a `run()`, then `sync.lookAt` stays stale until a sync run completes — breaking Plan 17-11's "Clear removes the entry at once and the bar's count drops" (especially while offline or before the 1s debounce).
- **[HIGH] `sync.offline`, `sync.signedOut`, `sync.failed` transitions across runs are underspecified:**
  1. When a run ends `signedOut` after an earlier `offline` run, `offline` MUST flip to `false` (and vice versa: when a run ends `offline`, `signedOut` and `failed` should clear or be superseded; when a run succeeds `ok`, `offline`, `signedOut`, and `failed` all clear to `false`).
  2. When a `run()` has nothing to send (`waiting === 0`, `clears === 0`) and `GET /api/changes` fails with 500 or Error 1102, does `failed` become `true`? If yes, see Plan 17-02's `"Couldn't send 0 changes"` bug; either handle `waiting === 0` in `pageBlock` or specify the exact `failed` semantics on pull failure.
  3. On `createSync` initial load, `lastSentAt`, `lastCheckedAt`, `waiting`, and `lookAt` live in IndexedDB (`syncState`, `kept`, `syncNotes`). Plan 17-08 does not specify an initial hydration read from `repository` before the first `run()`, so on mount (before any run finishes, or when opening offline), `lastSentAt` and `lookAt` in `getState()` would start as `null`/`0` instead of the persisted values!
- **[MEDIUM] Chunking invariant ("a version and its batches in one chunk") when a version has > 9 batches:** `must_haves` says "chunks of at most 10 changes and about 256 KB with a version and its batches in one chunk". What if an offline import or bulk session has 1 new version + 12 batches (total 13 changes > 10)? If the chunker splits the version into chunk 1 and batches 10–12 into chunk 2, that is ACTUALLY safe because chunk 1 commits the version BEFORE chunk 2 sends its batches — as long as `sendOrder` puts the version BEFORE its batches! The only unsafe split would be putting a batch before its version (or a version edit after its batch). Clarifying that chunks follow `sendOrder` (and a version edit + its new batch stay together when under the cap, or version edit always precedes batch across chunks) avoids an impossible constraint when a version has >9 batches.
- **[MEDIUM] `opKey` SHA-256 vs fingerprint fallback across origins / tests:** The flagged assumption falls back to 64-bit FNV-1a `fingerprint` when `crypto.subtle` is absent (HTTP LAN preview). Because `fingerprint` is 64-bit (fine for one maker's few thousand ops, though not cryptographic), make sure `opKey` also includes `madeFrom` (or a hash of `madeFrom`) on new batches so a batch retried after a different `madeFrom` never collides, and ensure the `opKey` length stays within 17-05's 1–128 character limit (`sha256` hex is 64 chars — good!).
- **[LOW] `applied.revision` vs `applyHeld` notification:** Plan 17-09 calls `repository.applyHeld()` directly when a pen closes, bypassing `sync.js` — yet Plan 17-08 says `applied` is raised by each run **(or `applyHeld`)**, and Plan 17-12 relies on `sync.applied` rising after `applyHeld` to show `"Updated from another device."`! Unless `sync.js` exposes an `applyHeld()` method that `DeviceState.jsx` calls (rather than calling `repository.applyHeld()` directly), `sync.applied.revision` will NEVER rise when a pen closes!

### Suggestions
- Expose `sync.hydrate()` (called on mount in `DeviceStateProvider`) and `sync.refreshCounts()` (wired to `repository.subscribeStoreChange`) and `sync.applyHeld()` (called by `DeviceStateProvider` when an open pen closes so `sync.applied` updates cleanly!).
- Add a state-transition test matrix in `sync.test.js` covering: `offline -> signedOut`, `signedOut -> offline`, `offline -> ok`, `failed -> ok`, and `hydrate()` restoring `lastSentAt`, `lastCheckedAt`, `waiting`, `lookAt` from IndexedDB before any network call.
- Clarify chunking: order all waiting changes with `sendOrder` first, then greedily pack up to 10 changes / 256 KB per chunk (never splitting a version edit and a batch made from it across chunks unless the group alone exceeds 10, in which case the version edit is in the earlier chunk).
- Include `madeFrom` in `opKey` calculation for new batches.

### Risk Assessment
**MEDIUM-HIGH** — The core sync algorithm is sound, but missing initial hydration, missing live `lookAt`/`waiting` updates on store change, and the `applyHeld` disconnect between 17-08, 17-09, and 17-12 would visibly break the UI if not bridged.

---

## 17-09

### Summary
Plan 17-09 adds `app/src/ui/openPens.js` and embeds the sync engine inside `app/src/ui/DeviceState.jsx` (adding `sync` and `run` to `deviceStateContext.js`), applying held changes when a pen closes. It preserves the `main.jsx`-only central-code boundary enforced by `app/tests/hosting-repo.test.js:277-281`.

### Strengths
- `openPens.js` is zero-import, ref-counted (registering a versionId twice keeps it until both unregister), and mirrors `flushAllKeptDrafts`'s module-registry pattern (`app/src/ui/useKeptDraft.js:198`).
- Keeping `NO_PROVIDER = { behind: false, waiting: 0, known: false, sync: null, run: null }` ensures every default build and standalone Shell test remains unaffected.

### Concerns
- **[HIGH] Calling `repository.applyHeld()` directly in `DeviceState.jsx` bypasses `sync.js`, so `sync.applied` never updates (breaks 17-12!):** Plan 17-09 Task 2 says: "when the set loses an id, call `repository.applyHeld({ openPens: openPenVersionIds() })`". Plan 17-12 must_haves says: "A held change that lands after the pen closes (`applyHeld`, plan 17-09) raises the revision with the recipe in `recipeIds`, so the page shows the newer record and says `'Updated from another device.'`". Because `repository.applyHeld()` does not update `sync.js`'s `applied` snapshot, `useSyncNotice` in 17-12 will NEVER fire when a pen closes! `DeviceState.jsx` must call `engine.applyHeld()` (on `sync.js`) instead.
- **[MEDIUM] Duplicate `waiting` state and `known` timing in `DeviceState.jsx`:** `DeviceState.jsx:19-65` keeps its own `waiting` state (`repository.waitingCount()`), `behind` state (`checkOnOpen`), and `known = checked && counted`. Plan 17-09 adds `sync` (which also carries `waiting`, `behind`, `lookAt`, `lastSentAt`). Calling `waitingCount()` in both `DeviceState.jsx` and `sync.js` doubles the IndexedDB full-store scan on every Save (relevant to Spike 1's iPad cost!). Furthermore, `DeviceStateProvider` should hydrate `sync` before setting `known = true` so `/this-device` doesn't flash `"Nothing to send."` before `lastSentAt` and `lookAt` are read from IndexedDB.
- **[LOW] `engine` ref disposal on unmount:** If `sync.js` opens a `BroadcastChannel` (`sprinkles-sync`) and subscribes to store changes, `createSync` needs a `dispose()` / `close()` method called in `DeviceStateProvider`'s unmount cleanup (accounting for StrictMode's mount → unmount → remount cycle so StrictMode does not close the shared ref's channel!).

### Suggestions
- Have `DeviceState.jsx` call `engine.applyHeld()` (not `repository.applyHeld()` directly) when a version leaves `openPens`, and test that `sync.applied.revision` increments with the recipe id.
- Consolidate `waiting` / `lookAt` / `lastSentAt` reads into `engine` (one `waitingCount()` pass per store change instead of two), and close the `BroadcastChannel` cleanly on real unmount (creating/closing inside the effect rather than leaking an open channel per mount, or keeping a ref-counted teardown for StrictMode).

### Risk Assessment
**MEDIUM** — Small surface area, but the `applyHeld` → `sync.applied` disconnect and StrictMode `BroadcastChannel` lifecycle need explicit fixes.

---

## 17-10

### Summary
Plan 17-10 puts the `BarStatusItem` in the Shell bar on every joined device across all widths (in the tools from 724 up, in the header below 724), wires `spokenLine` into the Shell's polite region, increments `storeRevision` on pulled changes, and exposes `offered` on `ShellUpdateContext`. Verifying against the repository and `.planning/sketches/021-sync-in-the-bar/sync-state-under-724.html` reveals **four concrete mismatches** against the approved board and existing tests.

### Strengths
- Reuses `BarStatusItem` and the Shell's single polite live region (`app/src/ui/Shell.jsx:676-683`) cleanly without adding a second live region.
- Incrementing `storeRevision` on `sync.applied.revision` automatically refreshes `RecipeList` (`app/src/ui/RecipeList.jsx:55`), `NotebookPlace` (`app/src/ui/NotebookPlace.jsx:83`), `IngredientsPlace` (`app/src/ui/IngredientsPlace.jsx:133`), `SheetCodeSearch` (`app/src/ui/SheetCodeSearch.jsx:67`), and `PrintSheetForRoute` (`app/src/ui/PrintSheet.jsx:29`) with zero edits to those five routes!

### Concerns
- **[HIGH] Plan 17-10 contradicts `sync-state-under-724.html` on DOM placement, accessible name, and 320px header height:**
  1. *DOM placement:* Plan 17-10 puts `<BarStatusItem>` at the end of `.shell__lead` below 724. Inspecting `.planning/sketches/021-sync-in-the-bar/sync-state-under-724.html` (line 2375) shows `<a class="sc-ring sc-status">` stays inside `<div class="shell__tools">`, NOT `.shell__lead`! Because `.shell__head` is `display: flex; justify-content: space-between; flex-wrap: wrap;` (`app/src/styles/shell.css:54-57,1175`) and `shell.css:1310` hides only `.shell__tools > .shell__place`, keeping `BarStatusItem` in `.shell__tools` places it at the right end automatically and matches the board's exact DOM.
  2. *Accessible name below 724:* Plan 17-10 Task 2 passes "(no second phrase)" below 724. That contradicts `.planning/sketches/021-sync-in-the-bar/README.md:301` ("The item shows its first phrase only, as it does from 983 down; its name is whole ('This device, Update needed, 1 waiting')"). `app/src/ui/library/BarStatusItem.css:77-86` ALREADY clips `.sc-status__second` visually at `<= 983.98px` while keeping it in the accessible name! Passing `second` at every width gives the exact board behaviour for free.
  3. *320px header height:* Plan 17-10 `must_haves` claims "the header is 68 at 723 and at 320". `README.md:306` explicitly measured: "At 320 it stands under the wordmark and the header is **112 tall**; the room beside the wordmark there is 166, and six of the eight first phrases fit it ('3 things to look at' and '3 changes waiting' do not)."
- **[HIGH] `app/src/styles/shell.test.js:190-209` will FAIL when `.shell__lead` is added inside `@media (max-width: 723.98px)`:** `shell.test.js:196-206` asserts a closed selector allowlist for `PHONE_MEDIA` (`'.shell__rail'`, `.shell__tabs*`, `.shell__more*`, `.shell__tools*`, `'.shell__main'`, `'.shell__head'`, `'.shell__import-errors'`, `'html'`). `.shell__lead` is NOT in that list, and `shell.test.js` is not in Plan 17-10's `files_modified`.
- **[HIGH] `app/src/ui/Shell.behind.test.jsx` cannot "keep every existing assertion" — at least four existing tests directly contradict Plan 17-10:**
  - `Shell.behind.test.jsx:226-233`: asserts at 723 wide `region(container).textContent` is `''` (now `"Update needed."` is spoken at every width per `README.md:304`, and if kept in `.shell__tools`, `item(container)` is also non-null at 723!).
  - `Shell.behind.test.jsx:250-259`: asserts a joined device that is not behind has `item(container) === null` and tools `['Search', 'Import', 'Export']` (now has `'Up to date'` status item!).
  - `Shell.behind.test.jsx:393-432`: asserts `item(container) === null` on a joined, not-behind device!
  - Also `app/src/ui/Shell.tools.test.jsx:279-290` asserts at 723 wide `statusItem()` (`.shell__tools > a.sc-status`) is `null` and `barWords()` is `[]` — that test too encodes Phase 16's "no status item below 724" and must be updated if the item stays in `.shell__tools` (as `sync-state-under-724.html` draws)!
- **[MEDIUM] `navigator.onLine` reactivity:** Task 1 computes `offline: sync.offline || !navigator.onLine`. If the browser's `online`/`offline` event fires without a render, `Shell.jsx` will not re-read `navigator.onLine` unless it (or `DeviceState.jsx`) listens to `window` `offline`/`online` events to trigger a state update! Without an `offline` listener, turning on Airplane Mode on the iPad won't switch the bar to `"Offline"` until the maker saves or taps Send now (even though Plan 17-14 `--offline` and `check-sync-offline-ipad` expect `"Offline · N waiting"`).

### Suggestions
- Keep `<BarStatusItem>` in `<div className="shell__tools">` at all widths (with `second` always passed, letting `BarStatusItem.css:77-86` hide it visually below `984px` while preserving the accessible name), and add ONLY `.shell__lead { min-height: var(--touch-min); }` in `@media (max-width: 723.98px)` (matching `sync-state-under-724.html` and `README.md:302`).
- Add `app/src/styles/shell.test.js` and `app/src/ui/Shell.tools.test.jsx` to `files_modified`, updating the `PHONE_MEDIA` selector allowlist to include `.shell__lead` and explicitly migrating the Phase 16 "no status item when not behind / below 724" tests in `Shell.behind.test.jsx` and `Shell.tools.test.jsx`.
- Correct the 320px header height expectation in `must_haves` to match `README.md:306` (68px when it fits beside the wordmark, 112px when long phrases wrap at 320px).
- Subscribe to `window` `online` and `offline` events (e.g. via a tiny `useOnline()` hook with `useSyncExternalStore`) so flipping Airplane Mode updates the bar to `"Offline"` immediately.

### Risk Assessment
**HIGH** — Multiple direct collisions with `sync-state-under-724.html`, `shell.test.js`, `Shell.behind.test.jsx`, and `Shell.tools.test.jsx`, plus missing `offline` event reactivity. Easy to fix cleanly once aligned with the board.

---

## 17-11

### Summary
Plan 17-11 upgrades `/this-device` to R4_Page (`this-device-page.html` and `this-device-under-724.html`), adds the narrow `StateBlock` rule (`round-4-narrow-state-block.html`), moves `withSignin`/`dropSignin` into `signinAddress.js`, wires `signIn` on `DeviceStateProvider`, and updates `FirstCopyPanel.jsx`'s under-724 Too old sentence. Checking the source reveals four concrete behavioural gaps and one narrow-layout overflow risk.

### Strengths
- Placing Plan 17-11 in Wave 7 after 17-12 cleanly honors the deploy gate: `Send now` is the first sending control and ships only after CLASH-01..03 and SYNC-06 are complete.
- Extracting `withSignin`/`dropSignin` from `app/src/ui/FirstCopyPanel.jsx:58-89` into `app/src/ui/signinAddress.js` preserves `app/tests/hosting-repo.test.js:272-275` (`FirstCopyPanel.jsx` imported only by `main.jsx`).
- Reusing `Shell`'s `SigninOff` (`app/src/ui/Shell.jsx:685`) means returning to `/this-device?signin` strips the parameter automatically.

### Concerns
- **[HIGH] `signIn()` pressing offline never updates `sync.offline`:** Task 3 says "`signIn` asks `/api/state` first; offline leaves the page as it is and the bar reads Offline". Because `DeviceState.jsx` calls `client.getState()` directly without notifying `sync.js`, `sync.signedOut` remains `true` and `sync.offline` remains `false`, so the bar and page stay on `"Sign in again"` instead of switching to `"Offline"`.
- **[HIGH] `signIn()` does not check the boolean return value of `flushAllKeptDrafts()`:** `app/src/ui/useKeptDraft.js:208-222` returns `false` if a draft flush fails or another tab holds the key (which `app/src/offline/newBuild.js:106-110` checks before reloading). Calling `window.location.assign` unconditionally after `await flushAllKeptDrafts()` can discard unsaved typing if flush returns `false`.
- **[MEDIUM] Missing focus moves specified by `this-device-page.html` and `EntryRow.jsx:6`:**
  1. `this-device-page.html` Notes ("How it behaves"): **"After Send now the Lead takes focus and the Result line answers."** Plan 17-11 omits moving focus to `leadRef` after `Send now`.
  2. `app/src/ui/library/EntryRow.jsx:6`: **"Where focus goes when a row is removed is the page's to move (the board: to the next row's link, or the section's heading when none is left)."** Plan 17-11 handles only the *last* Clear (moving focus to Lead), leaving focus dropped to `<body>` when clearing a non-last row!
- **[MEDIUM] `EntryRow.css` overflows horizontally below 724:** Plan 17-11 adds the `@media (max-width: 723.98px)` narrow rule to `app/src/ui/library/StateBlock.css`, but `app/src/ui/library/EntryRow.css:4-5` still declares `.sc-entries { width: var(--app-col-page); }` (fixed 640px). Any `To look at` entry on `/this-device` below 724px will overflow the viewport horizontally.
- **[MEDIUM] Existing `app/src/ui/ThisDevicePage.test.jsx:48,107-139` and `Shell.behind.test.jsx:393-465` tests pass `DeviceStateContext` without `sync` / assert no buttons:** Plan 17-11's `files_modified` lists `ThisDevicePage.test.jsx` (good — those Phase 16 assertions need deliberate updating for R4_Page), but `Shell.behind.test.jsx:393-465` also mounts `ThisDevicePage` and asserts `button === null` and `"Nothing to send."` without `Send now`, which will break in Wave 7 unless updated there too.
- **[LOW] SIGN-04 "returns the maker to where they were" vs hardcoded `/this-device`:** When the maker taps "Sign in again" in the bar from `/notebook/r/v`, they navigate to `/this-device` first, then press the "Sign in again" button which navigates to `/this-device?signin`. That matches `this-device-page.html`, though `17-RESEARCH.md` A11 mentions returning to a recipe page; worth clarifying in 17-11 and 17-14's device row so expectations align.
- **[LOW] Under-724 `ThisDevicePage` behind state uses `update.offered` instead of `update.shown`:** Make sure `ThisDevicePage.jsx` uses `below724 ? update.offered : update.shown` (since `Shell.jsx:299` sets `showUpdate = !below724 && offered`, so `update.shown` is `false` below 724!), and same for `FirstCopyPanel.jsx:341-343`! Plan 17-11 Task 2 says "from `offered`" — make sure it doesn't accidentally check `update.shown` below 724.

### Suggestions
- Have `signIn()` go through a method on `sync.js` (or report the `offline` result back to `sync.js` so `sync.offline = true, sync.signedOut = false`), and abort navigation (announcing `UPDATE_REFUSED_STATUS` or a page notice) if `flushAllKeptDrafts()` returns `false`.
- Move focus to `leadRef` after `Send now` completes, and when clearing a non-last `To look at` entry, move focus to the next row's `Open` link (or `Clear` button if set-aside).
- Check whether `EntryRow.css` should take `max-width: var(--app-col-page); width: auto;` under `@media (max-width: 723.98px)` (or flag it as a follow-up if sketch 018 didn't draw narrow EntryList).
- Add `app/src/ui/Shell.behind.test.jsx` to `files_modified` to update the Phase 16 decision-9 "no Send now button" assertions at lines 393-465.

### Risk Assessment
**MEDIUM-HIGH** — `signIn()` offline state drift and unchecked `flushAllKeptDrafts()` are real SIGN-04 bugs, and `Shell.behind.test.jsx` will break on the R4_Page transition.

---

## 17-12

### Summary
Plan 17-12 adds `app/src/ui/useSyncNotice.js`, registers open pens in `RecipePageForRoute` (`app/src/router.jsx`) and `EditRoute` (`app/src/ui/EditRoute.jsx`), and bumps `RecipePage`'s key to refresh the page when its recipe is applied with no pen open. Inspecting the real components exposes **two HIGH-severity UI bugs**: `RecipeBand`'s inline Rename form is completely unprotected from refreshes, and adding a `<PageStatus>` in `EditRoute` duplicates `.page-status` alongside `CreationPage`'s own `<PageNotice>`.

### Strengths
- Adding the page revision to `RecipePage`'s `key` in `app/src/router.jsx:115` cleanly forces `useRecipeData` (`app/src/ui/useRecipeData.js`) to re-read all 8 queries atomically without rewriting `useRecipeData` or leaking stale pen state.
- Keeping `PageStatus` outside the keyed `<RecipePage>` (`app/src/router.jsx:112-115`) ensures `"Updated from another device."` survives the remount for its full 5 seconds.

### Concerns
- **[HIGH] `RecipeBand` inline Rename form is NOT guarded by `penOpen` — a pulled change wipes typed recipe name/description (SYNC-06 violation):** `app/src/ui/RecipePage.jsx:319-321` reports `onPenOpenChange(derivePenState({ mode, amendingBatchId }).openPen !== null)`, which covers only `developing` and `recording`. `app/src/ui/RecipeBand.jsx:19` owns its own `renaming` state independently (`RecipeBand.jsx:11-13`: "this component owns its own open/error/saving state entirely"). When a maker is typing in Rename and a pull lands for that recipe, `penOpen` is `false`: `applyPulled` overwrites the recipe, `useSyncNotice` bumps `RecipePage`'s key, `RecipeBand` remounts, and **everything typed in Rename is destroyed**.
- **[HIGH] Rendering a `<PageStatus>` anchor in `EditRoute.jsx` creates TWO `.page-status` elements on screen:** `app/src/ui/CreationPage.jsx:195,420,812` ALREADY calls `usePageNotice()` and renders `<PageNotice message={notice} />` (which outputs `<div className="page-status-anchor"><p className="page-status">`). `app/src/ui/Shell.jsx:858` explicitly mandates "so each page holds exactly one `.page-status`", and `app/src/ui/Shell.tools.test.jsx:586` asserts on `[...querySelectorAll('.page-status')]`. Adding a second `<PageStatus>` in `EditRoute.jsx` violates that invariant and stacks two notices on top of each other.
- **[MEDIUM] `useSyncNotice` misses held-shut kept drafts below 724 (`notices.html`):** Below 724, `useKeptDraft` leaves a Next version draft shut (`app/src/ui/useKeptDraft.js:413-417`), so `penOpen` is `false` while the draft is in IndexedDB and `applyPulled` puts the recipe in `heldRecipeIds`. Checking `penOpen` alone means `heldRecipeIds` produces no notice when a kept draft is held shut.
- **[MEDIUM] Remounting `RecipePage` via `key` when a held change lands after Save vs Cancel:** After Save on a pen that had a held change (D-10), `RecipePage` closes its pen (`penOpen` becomes `false`), and `applyHeld` does NOT apply the held change (because local now differs from base). Then the sync runs, sends the Save, wins (`clash`), and pulls the kept copy (`keptRecipeIds`). Make sure `useSyncNotice` checks `keptRecipeIds` and announces the clash sentence even without remounting (or remounts only on `recipeIds` when `!penOpen`). Also check: when a pen closes via **Cancel** with a held change, `RecipePage`'s `penOpen` flips `true -> false` in one effect, `openPens` unregisters, `applyHeld` runs asynchronously and updates `sync.applied` — ensure `useSyncNotice` reads the current `penOpen` (`false`), not a stale closure, when that revision arrives!
- **[LOW] `app/src/ui/EditRoute.jsx` does not register `openPens` before `found` loads, or does it?** Registering `versionId` immediately on mount from `useParams()` (before the async read resolves) is actually better and avoids a race window on mount — just make sure `EditRoute` does not hold `versionId` if it navigates away (`useEffect` cleanup handles unmount).

### Suggestions
- Thread `onRenamingChange` from `RecipeBand` → `RecipePage` → `RecipePageForRoute` so `penOpen` (and `registerOpenPen`) is `true` while `RecipeBand`'s Rename form is open (or pass a separate `renaming` boolean into `penOpen`).
- Do **not** add a second `<PageStatus>` to `EditRoute.jsx`. Instead, call `useSyncNotice` inside `CreationPage` (when `mode === 'edit'`, passing `announce` from `CreationPage`'s existing `usePageNotice()`), or pass an `externalNotice` prop / ref from `EditRoute` into `CreationPage`'s existing `announce`.
- Consider announcing the held notice whenever `heldRecipeIds` includes `recipeId` (whether from an open pen or a kept draft — matching `notices.html`'s "A pen or a kept draft open").

### Risk Assessment
**HIGH** — Both the unguarded `RecipeBand` Rename form (SYNC-06 failure) and duplicate `.page-status` on `EditRoute` are verified against the real component code and will cause visible bugs/test failures.

---

## 17-13

### Summary
Plan 17-13 wires the event triggers (`open`, `online`, `visibilitychange` to visible, `pageshow` with `persisted === true`, and 1-second debounced store changes) in `app/src/ui/DeviceState.jsx` and completes cross-tab `BroadcastChannel` handling in `app/src/central/sync.js`. This is the final wiring step that activates automatic sync, and it has two real interaction issues with Phase 16's `checkOnOpen` and existing tests.

### Strengths
- Enforces roadmap decision 7 strictly: zero `setInterval`, only the exact five named events, with full listener and timer cleanup on unmount.
- Suppressing the debounce during an active run and triggering one follow-up run only when `newWork === true` prevents feedback loops from `applyPulled`/`applySent` calling `changed()`.
- Following another tab's `'ran'` message without making a network request keeps two open tabs synchronized with zero extra Cloudflare requests.

### Concerns
- **[HIGH] `DeviceStateProvider` fires BOTH `checkOnOpen` (`GET /api/state`) AND `engine.run('open')` (`GET /api/changes`) on every app open:**
  1. Look at `app/src/ui/DeviceState.jsx:30-48` and Plan 17-13 Flagged Assumptions ("The open run starts when the provider mounts, after the open-time check is sent (they run side by side)"). Every cold app open now fires **two** simultaneous Worker requests instead of one, doubling cold-isolate CPU/request pressure (working directly against D-14's CPU budget!). `GET /api/changes` already runs the exact same data-version check (`426 tooOld`) in `app/worker/api.js:97-99`!
  2. Even worse, `app/src/ui/Shell.behind.test.jsx:223` (`expect(sent.every(r => r.path === '/api/state')).toBe(true)`) and `Shell.behind.test.jsx:247` (`expect(sent.map(r => r.path)).toEqual(['/api/state'])`) will **FAIL** in Plan 17-13 the moment `engine.run('open')` fires `/api/changes` on mount!
- **[MEDIUM] Debounce timer not triggered for a Save made on a behind device? Check `behind` guard:** Look at `Shell.behind.test.jsx:212-224` ("a Save lands on the device and counts, and nothing is sent"). Once `behind` is `true`, `DeviceState.jsx` / `sync.js` MUST short-circuit `run()` without sending any request (as Research Pattern 4 step 0 says: `0. behind? -> stop, bar says Update needed`), so saving while behind sends nothing and keeps `Shell.behind.test.jsx:212` true! Plan 17-08/17-13 never explicitly state this `if (behind) return` guard at the top of `run()`.
- **[LOW] `BroadcastChannel` `'ran'` message payload when another tab applied records:** Make sure the other tab's `ran` message carries `{ recipeIds, keptRecipeIds, heldRecipeIds }` AND does not trigger a store-change debounce loop in the receiving tab. Also verify `jsdom` / non-browser environments guard `typeof BroadcastChannel !== 'undefined'`.

### Suggestions
- Replace `checkOnOpen` (`GET /api/state`) with `engine.run('open')` on a joined device (1 request on open instead of 2; `GET /api/changes` returns `426 tooOld` identically to `/api/state`), and update `Shell.behind.test.jsx:223,247` to reflect `/api/changes` (or keep `checkOnOpen` only if `run('open')` waits for it and skips when `behind` — though replacing it saves a whole request on every open!).
- Explicitly add `if (state.behind) return { end: 'tooOld', newWork: false };` at the very start of `sync.js`'s `run()` so a behind device never makes a POST or another GET until updated.

### Risk Assessment
**MEDIUM-HIGH** — Double requests on every app open hurt the free-tier CPU budget and will break `Shell.behind.test.jsx:223,247`, and missing the `behind` short-circuit in `run()` would violate STORE-04 ("refused before it can write").

---

## 17-14

### Summary
Plan 17-14 builds the comprehensive two-device browser walk `17-sync-walk.mjs` (11 modes in WebKit and Chrome against the real Worker + local D1 via `app/worker-dev/index.js`) and writes Mark's end-of-phase UAT rows in `17-device-checks.md`, validated by `16-row-check.mjs`. The coverage across every requirement is impressive, with two practical execution details to sharpen.

### Strengths
- Walking two browser contexts against the real `app/worker-dev/index.js` + local D1 tests the entire stack end-to-end (service worker, IndexedDB, Worker SQL, real UI controls) with zero remote Cloudflare traffic.
- Measuring `--recount` at 500 records in both engines directly tracks Spike 1's decision threshold (A4).
- Walking every device check in WebKit before writing `17-device-checks.md` and validating with `16-row-check.mjs` keeps Mark's List rows clean, bounded to 10 steps, and leak-free.

### Concerns
- **[MEDIUM] `--set-aside` writes directly to the dev entry's local D1 SQLite file:** Task 2 says "opened with Miniflare's D1 from `app/node_modules` after the entry is stopped". Stopping the dev entry, opening the exact wrangler `--persist-to` SQLite path with Miniflare (matching wrangler 4.169.0's internal D1 directory hash!), inserting a bad row, and restarting the dev entry is notoriously brittle across wrangler versions. Using `wrangler d1 execute DB --local --persist-to <dir> --command ...` (with the exact `--persist-to` directory `startServer` already passes to `wrangler dev`) is far simpler, officially supported, and already local-only (just ensure the grep gate forbids `--remote`, not `--local`, which currently matches `wrangler (deploy|d1 execute)`!).
- **[MEDIUM] `--signin` test with `DEV_SIGNED_OUT` and the service worker:** Look at `app/worker-dev/index.js:82-87`: when `DEV_SIGNED_OUT` is set, every request returns `302 Location: /cdn-cgi/access/login`, and `/cdn-cgi/access/login` returns a static `Dev sign-in` HTML page. When the user clicks `Sign in again` on `/this-device`, the browser navigates to `/this-device?signin` -> gets 302 to `/cdn-cgi/access/login` -> lands on `Dev sign-in`. Then the walk restarts the dev entry signed in and navigates back to `/this-device?signin` (or `/this-device`) to verify return. Worth stating explicitly that the walk navigates back after restarting the dev entry, since `DEV_SIGNED_OUT`'s static page has no redirect back.
- **[LOW] `--narrow` checks "the header is 68 tall" at 678, 600, and 393:** Note that at 393 with `"3 things to look at"`, `README.md:306` measured 375 fitting on one row (68 tall), so 393 is indeed 68 tall — good! Just don't assert 68 tall at 320 with a long phrase.
- **[LOW] `17-device-checks.md` should cover `check-sync-sign-in-again` return address clearly:** Verify whether the check expects returning to `/this-device` (where the Sign in again button was pressed) and whether Mark needs to wait for an Access session expiry or revoke his session in Cloudflare Zero Trust to trigger it.

### Suggestions
- For `--set-aside`, allow `wrangler d1 execute --local` (keep `--remote` and `wrangler deploy` banned in the grep gate), or use `node:sqlite` (`DatabaseSync`, built into Node 24.21!) on the single `.sqlite` file under `startServer`'s persist dir to insert/fix the bad record cleanly without Miniflare hash-matching headaches.
- Specify the exact restart + return sequence in `--signin` and include a practical way for Mark to trigger a run-out session in `check-sync-sign-in-again` (e.g., revoking session in Access or using a short-lived test, since Access sessions last hours/days).

### Risk Assessment
**LOW-MEDIUM** — Strong end-to-end verification; only the `--set-aside` local D1 write mechanism risks unnecessary fragility.

---

## 17-15

### Summary
Plan 17-15 builds `17-sync-conform.mjs` to measure the built app side-by-side against all five Phase 17 sketch 021 boards (`five-states.html`, `this-device-page.html`, `notices.html`, `sync-state-under-724.html`, `this-device-under-724.html`) in WebKit and Chrome within `BOX_TOLERANCE` (0.5 px), with `--selftest`. There is one concrete Wave 9 scheduling conflict with Plan 17-14.

### Strengths
- Mirrors `16-behind-conform.mjs`'s proven methodology (loading the board's own HTML/CSS in the same engine, stripping purple notes, `--selftest` proving a 2 px shift fails).
- Holds the build to all five boards plus the app-only keyboard/focus checks (Tab order at desktop and under 724, `aria-current`, single polite region line, focus to Lead after Clear).

### Concerns
- **[MEDIUM] Wave 9 parallel dependency bug: Task 2 `read_first` reads `17-sync-walk.mjs` (created by Plan 17-14), yet both 17-14 and 17-15 are in Wave 9 with `depends_on: [17-13]`:** If Wave 9 executes 17-14 and 17-15 concurrently, `17-sync-walk.mjs` does not exist when 17-15 runs!
- **[LOW] `this-device-page.html` board comparison when `To look at` has 4 entries of differing sample names:** The flagged assumption notes that the seed's version label is `v2` rather than `version 2`, so exact box width of the entry text will differ by more than 0.5 px unless the comparison checks layout geometry (row height, padding, column alignment, typography, link box) rather than text width of sample names — worth stating explicitly so the executor doesn't fight sample-data width mismatches.
- **[LOW] `notices.html` 5-second auto-dismiss timer:** Notices clear after 5000 ms (`app/src/router.jsx:70`, `app/src/ui/PageNotice.jsx:36`). Measuring notice geometry in Playwright after triggering a pull must happen promptly after the notice appears (before 5 s) so it doesn't flake on slower machines.

### Suggestions
- Move `17-15` to depend on `17-14` (or remove `17-sync-walk.mjs` from `17-15`'s `read_first` and reference `16-behind-conform.mjs` + `16-first-copy-walk.mjs` directly so Wave 9 stays genuinely parallel).
- Specify measuring typography, box padding/height/alignment, and margins (rather than sample-name text widths) for `To look at` entries where seed labels differ from board sample labels.

### Risk Assessment
**LOW-MEDIUM** — Straightforward extension of `16-behind-conform.mjs`; fixing the Wave 9 `read_first` dependency removes the only execution hazard.

---

## 17-16

### Summary
Plan 17-16 wires `/api/changes?after=0&limit=1` into `outsideTargets` (`app/scripts/deploy-checks.mjs`), creates `17-check.sh` (`PHASE17 PASS`), runs the deploy from `main` via an orchestrator checkpoint, reads live Cloudflare CPU metrics via read-only MCP, writes Mark's List rows, and records everything in `17-RECORD.md` with a remote D1 table-name read-back. Two practical details in `17-check.sh` and the Task 2 checkpoint need tightening.

### Strengths
- Adding `/api/changes?after=0&limit=1` to `outsideTargets` (`app/scripts/deploy-checks.mjs:151`) enforces HOST-04/SIGN-02 on every future deploy.
- Enforcing `D-18` (`PrivacyPage.jsx` unchanged since `974f6b69`), `merge.js`/`canonical.js` byte parity, and leak-free `17-RECORD.md` grep gates inside `17-check.sh` makes the pre-deploy gate comprehensive.
- Properly delegates deploy execution, Keychain tokens, read-only MCP CPU queries, and Mark's List writes to the orchestrator rather than the executor.

### Concerns
- **[MEDIUM] Several `16-check.sh` steps will FAIL unchanged on Phase 17's build and must be explicitly scoped in `17-check.sh`:**
  - `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs:230,484,501,563` hardcodes `version === 11` (now 12!).
  - `16-behind-conform.mjs` and `16-tools-conform.mjs` test the bar on a behind device (likely still valid if `Update needed` didn't shift), whereas any Phase 16 step asserting "no status item when not behind" or `DB_VERSION === 11` will fail.
  Plan 17-16 mentions "steps that still apply", which is good — naming the exact skipped Phase 16 walk modes (superseded by `17-upgrade-walk.mjs` and `17-sync-walk.mjs`) prevents mid-execution surprise.
- **[MEDIUM] Task 2's single blocking checkpoint bundles deploy + UAT completion together, blocking Task 3 (`17-RECORD.md`):** Task 2 asks the orchestrator to (1) deploy, (2) write Mark's List rows, (3) wait for Mark's first two-device row to read Cloudflare CPU, and (4) wait for Mark to answer any LAN row and stop the LAN server — all before resuming into Task 3! That means `17-RECORD.md` won't even record the deploy log lines or remote D1 read-back until after Mark finishes UAT.
- **[LOW] `app/scripts/deploy-checks.test.mjs:303,308,313` pin exact `'main'` URL counts (8 with assetPath, 7 without):** Plan 17-16 already lists `deploy-checks.test.mjs` in `files_modified` — make sure Task 1 updates all three count assertions (`9` and `8`), not only line 318.

### Suggestions
- List explicitly in `17-check.sh`'s plan which `16-check.sh` steps carry over (`walk`, `update`, `pens`, `offer`, `policy`, `board-webkit`, `board-chrome`, `copy`, `behind`, `tools`) and which Phase 16 modes are superseded by `17-upgrade-walk.mjs` and `17-sync-walk.mjs` (`16-first-copy-walk.mjs` modes that hardcode DB version 11).
- Split Task 2's checkpoint or allow Task 3 to record `## Deploy` and `## Remote read-back` immediately after `DEPLOY PASS` + writing Mark's List rows, leaving `## CPU` (post-first-traffic) as an addendum or reading CPU from a single immediate signed-in check if desired, so `17-RECORD.md` is committed right after deploy instead of hanging open across UAT.

### Risk Assessment
**LOW-MEDIUM** — Deploy safety gates are solid; clarifying the superseded Phase 16 walk modes and decoupling deploy-recording from UAT completion makes closing the phase much smoother.

---

# Cross-Plan Analysis & Consensus Summary

### Highest-Priority Fixes Before Execution (Must Fix)

1. **Partial-clash batch loses non-clashing part on the sending device (17-01, 17-05, 17-06 — HIGH):**
   When `mergeBatch` resolves one clashing part and keeps the other part from `current`, `outcome` is `'clash'` and the stored `body` differs from what the device sent. Plan 17-05 omits `body` on `clash`, and Plan 17-06 sets `base = sent` at `answer.rev`, causing the next pull to skip `rev <= baseRev` and permanently diverge.
   - **Fix:** Return `body` on `clash` in 17-05, and adopt `answer.body` on `clash` (same as `merged`) in 17-06.

2. **CLASH-03 & D-17 concurrency holes in `decideChange` and Worker write batch (17-01, 17-05 — HIGH):**
   - In `17-01`: check `links.locked` **before** `baseRev === current.rev` (adding a batch/child leaves the version's `rev` unchanged). Validate `madeFrom` on new batches and `sheetCode` immutability on existing versions.
   - In `17-05`: add `NOT EXISTS` subqueries for batches/children to every version `UPDATE` (normal edits and D-11 restores), roll back the whole batch if a D-11 restore's `UPDATE` matches 0 rows, retry on `UNIQUE constraint failed: applied_ops`, and skip `makers.seq` increment for already-cleared/unknown `clears`.

3. **Held-incoming & note-cleanup gaps in `repository.js` / `sync.js` / `DeviceState.jsx` (17-06, 17-08, 17-09 — HIGH):**
   - Clear `syncMeta.incoming` on `apply`/`adopt`, and check `waitingBatchOnVersion` + `incoming.rev > baseRev` inside `applyHeld`.
   - Delete `unsent:<tbl>:<id>` on successful `applySent` and `setAside:<tbl>:<id>` when a newer pull applies/adopts.
   - Route pen-close `applyHeld()` through `sync.js` (not directly to `repository.applyHeld()`), hydrate `sync.js` from IndexedDB on mount, and subscribe `sync.js` to `repository.subscribeStoreChange` so `waiting` and `lookAt` update live while offline or on Clear.

4. **Under-724 bar placement & test collisions (17-10, 17-11, 17-13 — HIGH):**
   - Keep `BarStatusItem` in `.shell__tools` at all widths with `second` always passed (matching `sync-state-under-724.html` and `BarStatusItem.css:77-86`), add `.shell__lead` to `app/src/styles/shell.test.js:196`, and fix the 320px header height expectation (112px on wrap, per `README.md:306`).
   - Subscribe to `window` `offline`/`online` events for live Offline display, route `signIn()`'s offline result into `sync.js`, check `flushAllKeptDrafts() === true` before navigating in `signIn()`, and add focus moves after `Send now` and non-last `Clear`.
   - Update affected Phase 16 tests explicitly (`Shell.behind.test.jsx`, `Shell.tools.test.jsx`, `db-upgrade-11.test.js:152-182`).
   - Avoid firing both `GET /api/state` and `GET /api/changes` on open in 17-13, and add the `if (behind) return` guard at the top of `sync.js`'s `run()`.

5. **SYNC-06 gaps on `RecipeBand` Rename and duplicate `.page-status` on `EditRoute` (17-12 — HIGH):**
   - Include `RecipeBand`'s `renaming` state in `RecipePage`'s `penOpen` / `openPens` guard so a pull never remounts the page while renaming a recipe.
   - Do not render a second `<PageStatus>` in `EditRoute.jsx` (`CreationPage.jsx:812` already renders `<PageNotice>`).

6. **Minor structural/security-gate cleanups (17-03, 17-05, 17-14, 17-15, 17-16 — MEDIUM):**
   - Extend `ownerProblems` in `app/worker/central-scan.test.js:64` to cover `applied_ops` and `kept_copies`.
   - Remove the Wave 9 parallel dependency where `17-15` reads `17-14`'s `17-sync-walk.mjs`.
   - Use `wrangler d1 execute --local` or Node's built-in `node:sqlite` for `17-14`'s `--set-aside` D1 injection rather than Miniflare directory-hash matching, and decouple `17-16`'s deploy recording from UAT completion.

### Overall Risk Assessment
**MEDIUM-HIGH (reducible to LOW-MEDIUM once the 5 high-severity items above are patched in the plans).**
The overall architecture — content-derived waiting state (no client outbox), server-assigned `rev`/`seq`, shared pure `decideChange` across domain/Worker/fake, additive migrations, and holding the event wiring until Wave 8 behind the deploy gate — is exceptionally thoughtful and well-matched to the existing codebase. Almost all the high-severity issues found are concrete boundary bugs (partial-clash batch response, lock-check ordering under concurrency, `applyHeld` → `sync.applied` wiring, `RecipeBand` rename guard, and under-724 DOM/test mismatches) that are straightforward to tighten before Wave 1 starts.

---

## OpenCode Review (opencode-ergo)

## 17-01

**Summary:** The pure merge module is the right foundation: one rule for the Worker, device and fake, with broad decision-table tests and no device-clock ordering. Two decision-order/immutability gaps need correction before the rule is copied into the Worker.

**Strengths**
- Moving `canonical`, `sameRecord` and `fingerprint` preserves existing callers while giving the Worker a small dependency-free rule (`app/src/domain/firstVersion.js:62-102`).
- `decideChange`, `mergeBatch` and `decidePulled` make D-01/D-02, version locking and pull-holding directly testable under Node (`17-01-PLAN.md:25-45`).
- The explicit D-11/D-17 ordering cases and `__proto__` coverage target the highest-risk merge paths.

**Concerns**
- **HIGH — `decidePulled` can rewind a base and strand a local edit.** The planned order adopts an incoming body equal to local *before* checking `incoming.rev <= base.rev` (`17-01-PLAN.md:36`, `:200-201`). With a stale pull page and a base advanced by a send, adopting the older rev can make local equal base and remove the waiting change without it ever reaching the store.
- **HIGH — existing-version Sheet codes are not held immutable.** The fixed-field checks cover batch identity fields and `version.recipeId`, but not `sheetCode` (`17-01-PLAN.md:33`). `sheetCodeProblems` explicitly distinguishes `kind: 'changed'` for the same id (`app/src/domain/sheetCode.js:253-263`), and normal writes reject it (`app/src/store/repository.js:34-35`). An unused replacement code could therefore pass sync.
- **MEDIUM — other version identity fields are likewise mutable by sync.** Normal `saveOverVersion` preserves `parentVersionId`, `parentVersionLabel` and `createdAt` (`app/src/domain/lineage.js:180-191`), but the send checks do not.

**Suggestions**
- Move the `incoming.rev <= base.rev` skip ahead of equality/adopt, and add the stale-page/advanced-base case.
- Reuse both outcomes of `sheetCodeProblems`—clash and changed—or explicitly compare immutable version fields against `current.body`.
- Add a test that an unlocked version edit changing only `sheetCode`, parent or `createdAt` is refused.

**Risk:** **HIGH** — a pure-rule error here is copied into every enforcement point.

## 17-02

**Summary:** Centralising the words and their order is sound, but the State block button variants do not match the approved board, and one accessibility behavior is left to later plans without a clear owner.

**Strengths**
- Phrase priority is explicit and matches the approved decision (`17-02-PLAN.md:23-26`; `.planning/sketches/021-sync-in-the-bar/README.md:61`).
- Full counts, singular/plural handling and the 24-hour `HH:MM` rule are testable without UI code.
- The pure `spokenLine` table addresses repeat announcements and the “not Sending” rule.

**Concerns**
- **HIGH — `pageBlock` chooses variants by raw `waiting`, not by state.** The rule “filled when changes wait or a send failed, outline otherwise” (`17-02-PLAN.md:25`) conflicts with the board: Sending is outline, “3 things to look at” is outline, and Sign in again is filled (`this-device-page.html:1303`). Offline/look states with waiting records would also become filled incorrectly.
- **MEDIUM — the Result line’s announcement is not assigned.** The board says “The Result line answers; the announcer says it” (`this-device-page.html:1303`), but `resultLine` only returns text and `spokenLine` only handles bar words.

**Suggestions**
- Define the variant per state: outline for up, sending, offline and look; filled for waiting, failed and sign-in.
- Add a test for each state with a non-zero waiting count, especially sending and look.
- Give the Result line an explicit announcement path and test it with 17-11.

**Risk:** **MEDIUM** — straightforward to fix, but the current rule would fail the design gate.

## 17-03

**Summary:** The additive D1 migration, one-cursor pull and lighter preamble fit the existing Worker architecture. The work is low-risk provided the old-shape trial compares all pre-existing rows and the sequence allocator remains the only source of seq values.

**Strengths**
- Reusing `makers.seq` follows the existing seed allocator (`app/worker/seed.js:47-50`) instead of introducing device clocks.
- The UNION page preserves the existing paging pattern of `copy()` (`app/worker/api.js:64-82`) while keeping `after + 1` look-ahead.
- The one-batch preamble addresses the measured cold/warm D1 cost without changing the public `/api/state` or `/api/copy` contract.

**Concerns**
- **LOW — the old-shape trial is narrower than the update-pattern promise.** It compares every `records` row, but the plan does not require comparing `makers` and `central_meta` (`17-03-PLAN.md:22`). A migration that accidentally changed the seq counter would pass while breaking `/api/state` and later sends.
- **LOW — seq uniqueness is only per table.** Records uniqueness is on `records_by_seq` (`app/worker/migrations/0001_central.sql:23`); a separate `kept_by_seq` cannot prevent equal seq values across the UNION. Correctness therefore depends entirely on every writer using the makers counter.

**Suggestions**
- Compare full `makers`, `central_meta` and `records` contents before/after 0002.
- Centralise seq allocation in one Worker helper and add an interleaving test proving record and kept rows receive strictly increasing, non-equal seq values.

**Risk:** **LOW** — the design is sound; these are cheap safeguards.

## 17-04

**Summary:** The guarded DB_VERSION 12 upgrade and old-build Update trial are well designed. The sweep of old version pins is incomplete, which will break the Phase 16 checks that 17-16 intends to reuse.

**Strengths**
- Adding guarded `kept` and `syncNotes` creates matches the non-destructive upgrade pattern (`app/src/store/db.js:47-90`).
- Testing both fake-indexeddb and a real old-build Update, including the aborted-upgrade path, directly follows the update pattern.
- Keeping DATA_VERSION at 1 and STORE_SCHEMA_VERSION at 9 avoids an unnecessary lift.

**Concerns**
- **HIGH — old browser-walk pins remain at 11.** `16-first-copy-walk.mjs` asserts DB version 11 at lines 230, 484, 501 and 563. Those files are not in 17-04’s modified set, yet `16-check.sh:176-188` runs all of those modes. They will fail as soon as DB_VERSION becomes 12.
- **MEDIUM — old no-status assertions are similarly stale.** `16-behind-conform.mjs:330` requires no status item on a joined, not-behind device, the opposite of Phase 17’s intended bar.

**Suggestions**
- Decide now which Phase 16 walks/conformance scripts remain authoritative; update their version and expected chrome, or replace them explicitly with Phase 17 equivalents.
- Include those compatibility edits in 17-04’s or 17-16’s file list rather than discovering them in the final gate.

**Risk:** **HIGH** — this is a concrete final-gate blocker, not a hypothetical browser issue.

## 17-05

**Summary:** One read batch/one write batch and the copied pure rule are strong choices. Idempotency for `same`, guarding every CAS write, and the stated “zero D1 calls” precedence are not yet correct.

**Strengths**
- Byte-identical Worker copies plus a parity test prevent the Worker and fake from drifting on merge semantics.
- The CAS-plus-op-log direction matches D1’s single-writer model; guarded inserts in `seed.js:41-51` provide an existing pattern.
- Workerd tests for concurrent sends and the CPU harness are appropriate for this tier.

**Concerns**
- **HIGH — `same` must be logged for idempotency.** The plan logs only changes that wrote something (`17-05-PLAN.md:30`). If a send answers `same`, its reply is lost, and another device then changes the record, retrying the original opKey is re-decided as a stale clash and can resurrect the old body. That is precisely the repeat case the op log must make harmless.
- **HIGH — the D-11 restore write has no demonstrated rollback guard.** The op row guards the primary record, but if the version restore’s CAS fails while the batch write succeeds, the batch can commit with the version unrestored (`17-05-PLAN.md:29`, `:169`).
- **HIGH — “before any D1 call” contradicts the pipeline.** `api.js` reads `central_meta` at line 103 before invoking the route handler at line 114, so 415/413/400 cannot currently have a zero-D1 count.
- **MEDIUM — read-batch parameter limits are not specified.** Up to 50 keys/opKeys cannot be safely expanded into arbitrary bind lists under D1’s 100-parameter cap; the existing solution is `json_each` (`app/worker/seed.js:31-35`).

**Suggestions**
- Log `same` with its current rev/seq and return that stored result on repeats; leave `refused` retryable as intended.
- Make the op-row guard require every write the decision made, including a restored version, before the batch can commit.
- Either move envelope validation into the pipeline before `central_meta` and document the new precedence, or change the test to expect one preamble call.
- Use `json_each` for key and opKey lookups.

**Risk:** **HIGH** — these are data-integrity and test-truth issues in the central enforcement point.

## 17-06

**Summary:** The repository work correctly avoids `importAll`, uses one transaction per operation, and keeps held records/drafts explicit. The pull checks are not yet equivalent to the store’s identity and relationship invariants, and the cross-tab guard is incomplete.

**Strengths**
- `applyFirstCopy`’s hand-aborted transaction pattern is the right model (`app/src/store/repository.js:604-640`).
- `waitingChanges` reuses content-vs-base semantics instead of adding a second outbox.
- Keeping the export section optional at schema version 9 preserves old exports (`app/src/store/transfer.js:686-733`).
- Set-aside retry and per-record outcomes directly support SYNC-08.

**Concerns**
- **HIGH — the acknowledged cross-tab gap can still lose typed work.** `openPens` is per tab (`17-06-PLAN.md:107`), while draft writes lag typing by 250 ms (`app/src/ui/useKeptDraft.js:450-453`, `:508-513`). Another tab can pull in that window or under a clean open pen; a later restore can delete the now-misfitting draft (`useKeptDraft.js:321-383`). “No ink is lost” is not established.
- **HIGH — `recordProblems` checks Sheet codes only against other ids** (`17-06-PLAN.md:158`), leaving the same-id `changed` case that `sheetCodeProblems` exists to reject (`app/src/domain/sheetCode.js:253-263`).
- **MEDIUM — relationship checks are missing.** The per-record validators do not perform `importStore`’s parent/recipe checks (`app/src/store/transfer.js:844-871`), nor must a pulled batch’s version exist locally. Shape-valid orphans can be stored and then disappear from the UI.
- **LOW — entry order is not pinned to the board’s “newest first”** (`this-device-page.html:1303`); “seq order” does not say ascending or descending.

**Suggestions**
- Add a shared pen lease/guard or a pre-pull cross-tab handshake, with a test where one tab pulls while another tab has a dirty pen inside the 250 ms window.
- Run both Sheet-code problem kinds and stateful parent/recipe/version checks before applying a record.
- Define To look at ordering explicitly, including local notes, as newest first.

**Risk:** **HIGH** — the pull guard is the main SYNC-06 defense, and its cross-tab path is not closed.

## 17-07

**Summary:** The client/fake/contract work preserves the one-network-module rule and gives the engine useful fault injection. The real Worker does not receive the same semantic ladder as the fake.

**Strengths**
- `send(path, init)` retains one transport call and literal `/api/` paths, satisfying `clientProblems` (`app/tests/hosting-repo.test.js:106-120`).
- Making the fake call `decideChange` and `sendOrder` is much stronger than maintaining a second merge implementation.
- Chaos at the transport boundary covers lost answers, opaque redirects, offline and 1102-style HTML.

**Concerns**
- **MEDIUM — contract cases do not compare merge semantics.** New contract cases cover paging, empty send, one create and malformed requests (`17-07-PLAN.md:29`), but not clashes, late edits, D-11/D-17 or keep/clear behavior. Those are left to separate Worker and fake tests, so the fake’s link computation and op-log semantics can drift.
- **MEDIUM — the real-Worker chaos rung is absent.** The two-device ladder runs over the fake (`17-08-PLAN.md:27`), while research’s R3 asks for the same chaos against workerd/D1.

**Suggestions**
- Put a small semantic fixture table in `api-contract.js` or a shared test module: initial rows, change(s), expected outcome, record body and kept rows; run it against both fake and Worker.
- Run at least lost-reply, delivered-twice, concurrent edit/batch and 426 cases against real workerd.

**Risk:** **MEDIUM** — the fake is close to the Worker, but the untested wiring is exactly where protocol drift appears.

## 17-08

**Summary:** Pull-first, chunks, retries and the two-device ladder are well conceived. State freshness and a few run transitions need more explicit mechanisms before the bar can be trusted.

**Strengths**
- Never advancing the cursor from a send result avoids skipping other devices’ changes.
- The lock strategy has a safe fallback because the store is idempotent.
- The ladder covers the important D-01, D-03, D-04, D-11, D-17 and transport scenarios.

**Concerns**
- **HIGH — `waiting`/`lookAt` refresh is unspecified.** `getState()` reports repository counts, but no subscription is defined. `changed()` reaches only the current tab (`app/src/store/repository.js:90-94`), so a Save, Clear or import can leave the engine’s cached state stale.
- **HIGH — per-record refusals do not clearly set `failed`.** A POST can return HTTP 200 with a refused result (`17-06` writes an unsent note), but the bar’s “Couldn’t send” state must take priority over “N things to look at” (`17-02-PLAN.md:23-25`). The run-level `failed` flag must include these refusals.
- **MEDIUM — the 500 ms Sending state has no notification mechanism.** `getState().sending` cannot become true at 500 ms unless the engine schedules a one-shot notification and subscribers re-render.
- **MEDIUM — Result count on partial refusal is ambiguous.** “Sent 3 changes” should not include a record that remains unsent and appears under To look at.

**Suggestions**
- Subscribe the engine to store changes and define exactly how cached snapshots are refreshed after local writes, Clear and imports.
- Track refused results per run; set `failed`, keep those records waiting, and derive a successful-send count.
- Add the one-shot Sending timer and tests for a slow send, a clear while no run is active, and a partial-refusal run.

**Risk:** **HIGH** — the engine may be correct in the store while the maker sees stale or misleading state.

## 17-09

**Summary:** Putting the engine behind DeviceState is the right seam, and applying held changes when a pen closes is good. The provider needs a stable external-store snapshot and a guard that covers pens in other tabs.

**Strengths**
- Keeping central imports in main.jsx’s existing provider preserves the default build’s dead-code elimination.
- The StrictMode-safe engine ref and server snapshot follow the existing provider (`app/src/ui/DeviceState.jsx:23-28`).
- `applyHeld` on pen close avoids a network request just to reveal an already-pulled change.

**Concerns**
- **HIGH — `useSyncExternalStore` is unsafe if `getState()` returns a fresh object.** `17-09-PLAN.md:25` and `:91` use the engine’s state object as the snapshot; React requires that snapshot to be cached between notifications. A new literal per call causes repeated renders or “Maximum update depth exceeded.”
- **HIGH — the guard does not span tabs.** `openPens` is deliberately tab-local (`17-09-PLAN.md:24`), and the post-run `ran` message cannot undo a pull that already landed under another tab’s pen (`17-13-PLAN.md:25`).
- **LOW — the prohibition is factually too broad.** `FirstCopyPanel.jsx:15-16` already imports `../central/client.js` and `../central/firstCopy.js`; a test banning every UI import except DeviceState would fail before Phase 17 changes.

**Suggestions**
- Have `getState()` return a stable cached object replaced only when engine state changes; add a jsdom mount/no-infinite-loop test.
- Add a shared pen lease or pre-pull BroadcastChannel query/ack across tabs, and test dirty/clean pens in a non-syncing tab.
- Reword the central-import rule as “no new importers beyond the existing FirstCopyPanel exception.”

**Risk:** **HIGH** — one issue can break rendering, the other can violate the phase’s no-destruction guarantee.

## 17-10

**Summary:** Reusing `BarStatusItem` and deriving the bar from `barLine` are correct. The under-724 implementation text departs from the board in DOM placement, accessible name and narrow-height behavior.

**Strengths**
- The library already carries state, mark, second phrase and accessible name (`app/src/ui/library/BarStatusItem.jsx:34-55`).
- Refreshing Outlet context reuses the existing Home, Notebook, Ingredients and print-sheet refresh path (`app/src/ui/RecipeList.jsx:27-55`, `app/src/ui/PrintSheet.jsx:26-29`).
- Keeping the Phase 16 words for the behind case avoids an unnecessary regression.

**Concerns**
- **HIGH — the item should be in `.shell__tools`, not `.shell__lead`.** The plan says “right end of `.shell__lead`” (`17-10-PLAN.md:24`, `:134`), but `.shell__lead` is the content-width left group (`app/src/styles/shell.css:94-98`). The board’s actual markup places the item inside `.shell__tools` (`sync-state-under-724.html:2375`), which is the header’s right group.
- **HIGH — omitting `second` under 724 loses the approved accessible name.** The board requires “first phrase only” visually while keeping the whole name (`README.md:300-301`). `BarStatusItem` already hides `second` visually below 984 while retaining it in the name (`BarStatusItem.css:74-85`); not passing it removes the waiting count entirely.
- **HIGH — 320 px is not always 68 px.** The plan requires 68 at 320 (`17-10-PLAN.md:31`), while the board says the longest phrase wraps there and the header becomes 112 (`sync-state-under-724.html:2375`).
- **MEDIUM — initial “Up to date” can be false.** A joined device has no successful check for the new page life; the board defines Up to date as nothing waiting *and the last check went through* (`five-states.html:1303`). Existing `known` exists precisely to avoid this flash (`app/src/ui/DeviceState.jsx:65-67`).

**Suggestions**
- Render the item in the under-724 tools group and pass `second` at every width.
- Test 723, 507 and 320, including the wrapped 112 px case.
- Gate Up-to-date on a successful current/stored check, or retain the prior check outcome explicitly.

**Risk:** **HIGH** — these are direct board/conformance failures and one screen-reader regression.

## 17-11

**Summary:** This is a comprehensive R4_Page implementation with the right library pieces and under-724 copy. It misses two board behaviors and must not navigate away if the draft flush fails.

**Strengths**
- `StateBlock`, `EntryRow` and `ResultLine` already provide the required structure (`app/src/ui/library/StateBlock.jsx:20-35`).
- Clear does not delete; it uses the repository’s pending-clear model, matching D-07.
- D-16’s under-724 words are correctly separated from the wider-window “read and export” text.

**Concerns**
- **HIGH — a failed draft flush is not handled before Sign in again leaves.** `flushAllKeptDrafts()` resolves `false` on a refused/failed write (`app/src/ui/useKeptDraft.js:208-222`). The plan says to flush and then navigate, which can lose the last keystrokes; `useNewBuild` correctly refuses to reload unless the flush is true (`app/src/ui/useNewBuild.js:17-26`).
- **HIGH — Send now focus and Result announcement are missing.** The board requires “After Send now the Lead takes focus and the Result line answers,” with the announcer saying it (`this-device-page.html:1303`). `StateBlock` exposes `leadRef` for this (`StateBlock.jsx:20-34`), but `ResultLine` is only a plain paragraph (`ResultLine.jsx:22`).
- **MEDIUM — entry order and partial-refusal result are not pinned.** The board lists newest first; a run with one refused record needs a truthful result and a “Couldn’t send” state.

**Suggestions**
- Abort Sign in again navigation on a false flush and show the existing failure notice; test it.
- Focus the State block lead after Send now and add a polite announcement for the Result line.
- Specify row ordering and the successful-send count.

**Risk:** **HIGH** — the sign-in path can discard unsaved text, the one thing SIGN-04 says must not happen.

## 17-12

**Summary:** The page-revision approach protects a mounted pen while allowing ordinary pages to refresh. A late kept copy is announced with the wrong words, and the edit route should avoid a router import cycle.

**Strengths**
- Keying `RecipePage` by a pull revision only when no pen is open preserves the wrapper’s notice region (`app/src/router.jsx:61-64`, `:112-116`).
- Registering open pens makes the normal same-tab guard concrete.
- D-10 is handled by the store’s clash semantics rather than a new held-Save state.

**Concerns**
- **HIGH — a CLASH-03 late copy does not get the copy-kept notice.** `keptRecipeIds` includes only `why: 'clash'`, while late copies go into `recipeIds` (`17-08-PLAN.md:27`) and are announced as merely “Updated from another device.” (`17-12-PLAN.md:27`). D-05 says kept copies are announced on the page they concern; the approved copy-kept sentence is the one that says the other copy was saved (`notices.html:1303`).
- **MEDIUM — importing `PageStatus` from `router.jsx` into `EditRoute.jsx` creates a cycle.** `router.jsx` imports `EditRoute` at line 14 and defines `PageStatus` at line 123. `PageNotice.jsx:50-57` already renders the same anchor/card with the same live-region semantics.
- **MEDIUM — the other-tab pen race remains.** As in 17-09, a pull performed by another tab can apply before this page’s `heldRecipeIds` ever exists.

**Suggestions**
- Include late-batch and late-child copies in the copy-kept notice path; test D-11 and D-17 page notices.
- Use `PageNotice`/`usePageNotice`, or extract `PageStatus` into a leaf UI module.
- Make the pen guard cross-tab before relying on this page logic as the sole protection.

**Risk:** **MEDIUM** — the normal path is good, but a required CLASH-03 notice is wrong and the cross-tab guard remains open.

## 17-13

**Summary:** The event set correctly avoids polling and coalesces runs. Cross-tab notifications are too narrow: they neither protect pens before a pull nor reliably refresh other tabs after a send-only run.

**Strengths**
- Reusing the cleanup pattern from `newBuild.js:188-191` avoids leaked listeners.
- The debounce and `newWork` distinction prevent a loop on refused records.
- Listening to `pageshow[persisted]` addresses the browser back-forward cache as well as visibility return.

**Concerns**
- **HIGH — “ran” is posted only after a run that applied something** (`17-08-PLAN.md:26`). A run that only sends updates `syncMeta` through `applySent`; other tabs receive no repository change signal (`app/src/store/repository.js:90-94`) and can keep showing a stale waiting count.
- **HIGH — a run skipped because another tab holds the lock does not re-run on release.** `17-13-PLAN.md:25` only re-reads counts on `ran`; a Save that missed the other tab’s waiting snapshot can wait until the next unrelated event.
- **HIGH — no pre-pull pen guard exists across tabs.** The same channel could query live pens before applying, but it is used only afterward.

**Suggestions**
- Post a run-complete message after every run and refresh counts in all tabs; include pending clears and send-only runs.
- Track a `rerunNeeded` flag when a run is skipped or new work appears, and coalesce one follow-up after lock release.
- Use the channel, or a shared IndexedDB lease, to ask other tabs for open pens before applying a pull.

**Risk:** **HIGH** — these races affect both SYNC-06 and the “after a save” sync trigger.

## 17-14

**Summary:** The walk’s coverage is excellent on paper, but its two main mechanisms are incompatible with the repository’s proven harness: `context.setOffline` is known to break WebKit navigation, and every server restart creates an empty central D1.

**Strengths**
- Running the real Worker and local D1 in WebKit and Chrome is the right rung before device rows.
- The modes cover all requirements, including import, set-aside, print and narrow layouts.
- Walking each Mark row first and passing `16-row-check.mjs` follows the project’s hand-over rule.

**Concerns**
- **HIGH — `context.setOffline` is explicitly rejected by the existing harness** (`16-first-copy-walk.mjs:8-9`, `15-offline-walk.mjs:10-11`). The clash/late/offline modes rely on it (`17-14-PLAN.md:23`).
- **HIGH — `startServer` deletes and recreates its scratch site on every call** (`15-offline-walk.mjs:154-157`, `:158-187`). Therefore `--set-aside` cannot write a bad record, stop the entry, fix it and restart against that same D1; `--signin` also proves only that a fresh seed accepts the send, not that central history survives.
- **MEDIUM — direct D1 repair needs seq semantics.** To make a corrected record arrive again, its seq must advance beyond the device cursor; the plan does not specify that write.

**Suggestions**
- Add a persistent-site server helper and a tested per-context network-failure mechanism before writing the modes.
- Keep the same D1 directory across signed-out/signed-in restarts and assert an unrelated central change remains present.
- Specify the exact bad/fixed rows, revs and seqs in `--set-aside`.

**Risk:** **HIGH** — as written, the walk cannot establish the persistence and offline behavior it claims.

## 17-15

**Summary:** Side-by-side measured conformance is the right acceptance method. The board list omits several cells that the plans have already identified as requirements.

**Strengths**
- Reusing the 16-behind-conform measurement method and tolerance is consistent with prior design gates.
- `--selftest` ensures a real geometric shift is caught.
- Testing both engines at coarse pointer matches how the boards were measured.

**Concerns**
- **MEDIUM — the 320/507/723 cases are missing.** The plan checks 678, 600 and 375 (`17-15-PLAN.md:21`), but the board also requires 723, 507 and 320, including the wrapped 112 px header (`sync-state-under-724.html:2375`).
- **MEDIUM — the accessible name under 724 is not held to the board.** The board requires the full “This device, …, N waiting” name despite the first-phrase-only visual (`README.md:300-301`).
- **MEDIUM — late-copy notices and Result line behavior are omitted.** Add D-11/D-17 notice cells, Lead focus after Send now, and the Result announcement.

**Suggestions**
- Add those cells and app-only checks before declaring the five boards covered.
- Include `second` in the accessible-name assertion at every width.
- Keep the script strict enough that the 17-02 button-variant and 17-10 placement fixes are necessary to pass.

**Risk:** **MEDIUM** — the script will catch some defects, but its current matrix would let known requirement gaps pass.

## 17-16

**Summary:** A single phase gate and a deploy from checked `main` are right. The gate currently depends on Phase 16 scripts that Phase 17 intentionally invalidates.

**Strengths**
- `outsideTargets` is the correct place to prove a stranger receives the login at `/api/changes` (`app/scripts/deploy-checks.mjs:148-165`).
- Deployment is correctly blocked on tests, migrations and main/HEAD parity.
- Recording local and Cloudflare CPU figures without making the free limit a gate matches D-14.

**Concerns**
- **HIGH — “16-check.sh’s steps that still apply” is not an adequate compatibility plan.** `16-check.sh:167-188` runs `16-behind-conform` (no status item at line 330), `16-tools-conform` (no under-724 item at line 543) and `16-first-copy-walk` (DB version 11 at lines 230, 484, 501, 563). All fail after this phase.
- **HIGH — 17-16’s modified-file list does not include those old scripts.** Unless the gate omits their coverage, it cannot reach `PHASE17 PASS`.
- **MEDIUM — flagged entry wording is reviewed only after deploy.** `look-sync-entry-words` is handed to Mark in the same task that deploys first (`17-16-PLAN.md:122-128`). Exact board wording is already approved, so deliberate deviations should be resolved before shipping, not after.

**Suggestions**
- Enumerate the retained Phase 15/16 steps individually and either update the old scripts to DB 12/new chrome or replace their coverage with 17-04/17-15 equivalents.
- Move `look-sync-entry-words` before the deploy checkpoint, or restore the exact board wording.
- Make `PHASE17 PASS` depend on the new cross-tab and real-Worker tests as well as the walks.

**Risk:** **HIGH** — the final gate is internally inconsistent as written.

## Cross-plan assessment

The phase is well decomposed, but five blockers cut across plan boundaries:

1. **Open-pen protection is not complete across tabs** (17-06, 17-09, 17-12, 17-13). A shared pen lease or pre-pull handshake is needed; the current per-tab registry plus 250 ms draft debounce leaves a real write window.
2. **Central idempotency and restore guards need tightening** (17-05). Log `same`, and require every CAS write in a decision—including D-11 restores—to be part of the commit guard.
3. **Immutable/relational checks must match existing store invariants** (17-01, 17-05, 17-06), especially Sheet-code `changed`, parent and recipe references.
4. **The test harness cannot currently prove its claims** (17-07, 17-08, 17-14). It needs persistent D1 across restarts, a WebKit-valid offline mechanism and semantic ladder coverage against real workerd.
5. **Several approved-board details are misread** (17-02, 17-10, 17-11, 17-15): button variants, under-724 DOM placement, accessible second phrase, 320 px wrapping, and Send now focus/announcement.

**Overall risk: HIGH.** The architecture is viable, but these are not polish items: the first three can lose or misplace maker data, and the last two prevent the phase’s own acceptance gate from passing.

---

## OpenCode Review (opencode-glm)

I'll verify the plans' claims against the repo before writing anything. Starting with a first batch of checks.
ThisDevicePage.test.jsx:107 pins "and no button (sketch 021 decision 9)", which Phase 17 reverses. I have enough verified evidence to write the review.

# Cross-AI Plan Review: Phase 17 — Changes travel between the devices

**Scope:** 16 plans reviewed, each with its own section below.
**Basis:** the repo as it stands. `HEAD` is `fd079163`; `app/` has no diff since `974f6b69`, so every acceptance criterion pinned `@974f6b69` still reads the right values. I spot-checked about 25 of those `HEAD=` values and all matched.

The plans are unusually well grounded. Line references, helper names, existing words and the gate tests mostly match the code, and the wave order keeps anything that can send records out of a deploy until the clash rules and the pen guard exist.

Three findings need settling before execution:

- **A false clash after a lost reply (17-01, 17-06, 17-08).** Two existing tests contradict two plans' instruction to keep every existing assertion (17-10, 17-11).
- **The gap between what the store accepts and what a device accepts has no way out (17-05, 17-06).**

Each is detailed in its plan section and again under "Cross-plan findings".

## 17-01

### Summary
The clash rule becomes one pure module with no imports beyond `canonical.js`. The decision table covers every row of the research, and D-01, D-02, D-09, D-11, D-12 and D-17 each get a named test. The main gap is one case in the device-side table that produces a false clash.

### Strengths
- The move is a real move. `canonical` (firstVersion.js:62), `sameRecord` (:79), `fingerprint` (:94) and the FNV constants (:83-85) are exactly what the plan says to move.
- `BATCH_PARTS` matches the code: `buildChurn` at batch.js:100 and `buildTasting` at batch.js:145.
- The `__proto__` test follows the existing WR-01 pattern (batch.js:105-108).
- sendOrder puts a version's edit before its children and batches, which closes the ordering trap in the research.
- The refusals are checked before any merge, so the same check covers the Worker and the fake.

### Concerns
- **MEDIUM: the "hold" row makes a false clash after a lost reply.**
  - The plan holds any pulled record whose local body differs from its base.
  - Sequence: a send commits but the reply is lost; the maker saves again before the next run; the next run's pull sees the device's own first change and holds it; the push then goes out with the old `baseRev` and different content.
  - The store answers `clash` and keeps the device's own earlier body as a copy. The bar then says "Changed on two devices" when only one device was involved.
  - This is the warning sign the research names under Pitfall 1. The pull-before-push order only avoids it when no second save happens.
  - The same happens for a batch: both changed the same part against the base, so the part is kept as a copy.
- **LOW: `baseRev` above 0 with no stored row is applied as a create.** The plan flags this. The reasoning holds, because the store never deletes.
- **LOW: `UNSAFE_NAMES` is a hand copy of `UNSAFE_KEYS`** (seedTables.js:12). The parity test limits drift, but two copies remain.

### Suggestions
- Add a ladder case to 17-08: a lost reply, then a second save on the same record before the next run. Assert the outcome is `applied` with no kept copy.
- To pass that case, give `decidePulled` the body this device last sent for the record. If the incoming body equals it, rebase (take the incoming rev as the base and keep the local body) instead of holding.
- Alternatively, record the body on the `applied_ops` row and have the store treat "current equals the predecessor op's body" as a rebase.

### Risk Assessment
**MEDIUM.** The rule itself is sound and well tested. One row needs an extra case before it ships, otherwise makers will see false clash entries on a flaky connection.

## 17-02

### Summary
Every phrase comes from one pure module and is tested as tables. I checked about 30 phrases against the boards and the README and they match. The one I could not confirm by grep is the exact hiding width of the second phrase.

### Strengths
- The page words match `this-device-page.html` character for character, including the ASCII apostrophe in "Couldn't send" and the Sign in again sentence.
- The bar's order matches README row `decide-p17-bar-attention-or-offline` (README.md:61).
- The second phrase appears in the board only after Sign in again, Couldn't send, N things to look at and Offline, as the plan says.
- "Nothing to send." is on the page board and comes from decision 9.
- `BarStatusItem` takes exactly the five states the plan names (BarStatusItem.jsx:31).

### Concerns
- **LOW: four entry or state sentences are not on any board.** The plan flags them all for Mark's look row: the recipe clash with "Open recipe", the late-child sentence, versions named by their own label, and "Nothing to send." before any send.
- **LOW: the flagged recipe-clash link reads "Open recipe",** while D-09 asks for "the same words as a batch clash". This is consistent, but worth Mark's eye.

### Suggestions
- Keep all four flagged sentences on the `look-sync-entry-words` row, as 17-14 already plans.
- Add a test that pins `SENDING_DELAY_MS` and the middle dot with a space on each side, so a later edit cannot change the announcement text.

### Risk Assessment
**LOW.** Words are copied from approved boards and held by tests.

## 17-03

### Summary
Migration 0002 and GET /api/changes are small and additive, and the one-call preamble follows D-14. The plan drops the generated column (research A10) for a reason the scan test enforces, which is the right call.

### Strengths
- The route table and the 405 step are exactly where the plan says (api.js:80-83, :101).
- "No ALTER on records" is correct: `ownerProblems` (central-scan.test.js:59-64) requires every statement naming `records` to name `maker_id`.
- The paging rule mirrors the existing `paging()` helper, including the clamp.
- The seed is 39 records (checked against `seed.generated.js`), so the "seq 1 to 39" test is right.

### Concerns
- **LOW: the preamble reads the maker row before the route check,** so an unknown path now costs one D1 read before its 404. It writes nothing, but the header comment on api.js says an unknown path is answered first. The comment needs updating.
- **MEDIUM: the "exactly two D1 calls" count depends on a new maker's first request.** On that request the maker insert, the read-back and `ensureSeeded` follow the batch. The plan tests a seeded maker only; add a count for a new maker's first GET so the claim is bounded.
- **LOW: the contract cases are deferred to 17-07.** The plan flags this. The GET shape is held in workerd meanwhile.

### Suggestions
- Add a new-maker call-count test alongside the seeded one.
- Update the api.js header comment to describe the new order: sign-in, header, method, body rules for POST, one preamble read, route, paging, then the maker row.

### Risk Assessment
**LOW.** Additive, read-only, and tried on an old-shape copy.

## 17-04

### Summary
The 11 to 12 upgrade is two guarded creates, tried in fake-indexeddb and through the old build's own Update. The store count is right: eleven today, thirteen after.

### Strengths
- `DB_VERSION` is 11 and the syncMeta and syncState guards are at db.js:86 and db.js:89.
- The pins the plan moves exist as stated: first-copy.test.js:121 and db-upgrade-11.test.js:127, :180, :207, :237, :256, :284, :289. db-upgrade-10.test.js:120 also pins 11 and the plan covers it.
- The boot line exists with the curly apostrophe (main.jsx:62).
- `makeOldBuild` (16-first-copy-walk.mjs:376) is built from `git archive` of a fixed commit and deletes `SPRINKLES_CENTRAL`. The plan's "with SPRINKLES_CENTRAL=on" variant fits that shape.

### Concerns
- **LOW: the old build in the walk has to be a switched-on build of 974f6b69,** and the 16 helper forces the switch off. The plan says to copy and change it, which means duplicating about 25 lines of walk code.

### Suggestions
- Export `makeOldBuild` from the 16 walk with an options argument (`commit`, `central`) instead of copying it, so one build routine serves both phases.

### Risk Assessment
**LOW.** Guarded creates only, with a failed-upgrade path walked.

## 17-05

### Summary
POST /api/changes applies the one rule through a byte-identical copy, writes in one batch with compare-and-swap, and logs every applied operation. The design is sound. Its weak points are the retry trigger, the lack of a way out of a permanent refusal, and the copy mechanism.

### Strengths
- The Worker can only import from `app/worker`: `stagedWorkerFiles` (deploy-checks.mjs:272) stages that folder alone, so copies with a parity test are justified.
- The dataVersion parity precedent exists (`src/domain/dataVersion.test.js` beside `worker/dataVersion.js`).
- The op log keyed on a content-derived key answers a repeated send without writing, which is the right way to meet SYNC-03.
- Deterministic kept ids (`k-<opKey>-n`) mean a retry after a rollback writes the same ids.

### Concerns
- **HIGH: a record the store refuses can wedge a device, and nothing in the plans offers a way out.**
  - 17-06 says a refused record stays waiting and is sent again at every run.
  - The app has no delete.
  - If the maker cannot edit the record (a version that already has a batch, refused for `sheetcode` or `version`), the bar reads "Couldn't send · 1 waiting" forever, and each event costs three failed requests.
  - Neither 17-05 nor 17-06 plans a way to clear, fix or park such a record.
- **MEDIUM: the retry is triggered by matching the D1 error text.** "The D1 error message names the constraint" depends on workerd and D1 wording, which can change between releases. A mismatch turns a recoverable race into a 500.
- **MEDIUM: `applied_ops.body` has no stated purpose.** The column exists in the schema, but the plan never says what it holds. It could close the false-clash case in 17-01 if it held the applied body.
- **LOW: `same` and `refused` results are not logged.** The plan flags this. A `same` send repeated after another device wrote can then be re-decided and keep a copy.

### Suggestions
- Decide the refused-record path before 17-06 executes. Options: a per-record "stop trying" note the maker can Clear on This device, or a rule that a `refused` record leaves the waiting count and appears only under To look at.
- Detect the rollback by outcome rather than by error text, for example by reading back the op rows in the same batch and treating a missing row as "did not land".
- State what `applied_ops.body` holds, or drop the column from 0002.

### Risk Assessment
**MEDIUM-HIGH.** The write path is careful and well tested. The permanent-refusal case and the text-matched retry should be settled first.

## 17-06

### Summary
The repository methods are additive and each is one transaction behind the seam. The pen guard follows the real risk the research found. The concerns are a wording conflict in one method, the missing refused-record path, and the cross-tab gap the plan already flags.

### Strengths
- The guard is necessary. A draft that no longer fits is deleted quietly on restore (useKeptDraft.js:322-377), so holding guarded records is the right protection.
- `applyFirstCopy` (repository.js:604) is the right pattern to copy, including abort by hand and `changed()` afterwards.
- The syncMeta row already holds the full base body (firstCopy.js:266-272), so `waitingChanges` needs no new stored state.
- "Pulls never go through importAll" is enforced with a spy, which matches D-15.

### Concerns
- **MEDIUM: a waiting local record always holds the incoming change.** This is the device half of the false clash in 17-01. The method has no way to recognise the device's own earlier send.
- **HIGH (shared with 17-05): `refused` writes an unsent note and leaves the record waiting.** With no delete and possibly no edit path, that is a permanent state.
- **LOW: the pen registry is per tab.** The plan flags this: a pen that is open but untouched in another tab can see its version change beneath it.
- **LOW: `recordProblems` runs the import validators on every pulled record,** including `fileCoreKeys(scales)` (transfer.js:42) for versions. That is a full-body walk per record on each pull. It is acceptable at today's sizes but should be in the `--recount` measurement.

### Suggestions
- Let `applyPulled` take the last body sent per record, so it can rebase instead of hold (see 17-01).
- Add the refused-record decision from 17-05 as a repository behaviour with a test.
- Once 17-13's channel message exists, have a tab with no open pen re-run `applyHeld` when another tab's run finishes.

### Risk Assessment
**MEDIUM.** The transactions are right. Two cases need a decision before execution: the rebase and the refused record.

## 17-07

### Summary
The client gains POST through its one transport call, the fake decides by the real rule, and chaos is test-only code. Every gate this plan must keep passes by inspection.

### Strengths
- `clientProblems` (hosting-repo.test.js:106-121) requires one `transport(` call with `path` as its first argument and a literal `/api/` path for every `send`. Giving `send` a second `init` argument keeps both true, and the transport count is 1 today.
- "Every request is a GET" is in the client header and the plan removes it.
- The 503 change is correct: today any 503 reads as `updating` (client.js:44), so Cloudflare's own page for a stopped request would be misread.
- The fake importing `decideChange` and `sendOrder` closes the drift risk in research Pitfall 8.

### Concerns
- **LOW: the POST after a run-out sign-in is assumed to come back as an opaque redirect.** The plan flags this. If it does not, the bar would read Couldn't send rather than Sign in again, which is a wrong word rather than lost data.
- **LOW: `getState` keeps a 20 s timeout while sync calls use 10 s.** A slow `/api/state` inside "Sign in again" can therefore wait 20 s before the page reacts.

### Suggestions
- In the Sign in again flow, call the state check through the shorter-timeout client as well.
- Make the walk in 17-14 `--signin` mode the place that confirms or corrects the assumption, and record the answer in 17-RECORD.

### Risk Assessment
**LOW.** The network seam stays single and gated.

## 17-08

### Summary
The run is pull, then send, then pull again, with a lock, three tries and no timer between events. The ladder covers every requirement. It is missing the lost-reply-plus-second-save case, and the operation key fallback deserves a second look.

### Strengths
- The order follows the research: the cursor moves only on a pull, and the base takes the store's answer rather than the local body.
- The lease is a row on `syncState`, which already exists (db.js:89).
- The ladder names each of D-01, D-03, D-04, D-11, D-17, SYNC-06, SYNC-07, SYNC-08 and SIGN-04 as its own test.
- `newWork` excludes bodies the run itself sent or saw refused, which prevents a loop on a refused record.

### Concerns
- **MEDIUM: the ladder tests the lost reply only with the same body repeated.** The case where the maker saves again before the next run is absent, and it is the one that produces a false clash (17-01).
- **LOW: the operation key falls back to a 64-bit fingerprint where `crypto.subtle` is missing.** The source says of that function "It is not a security hash" (firstVersion.js:86-93). A collision would answer one change with another's stored result. The plan flags it and the hosted address is HTTPS.
- **LOW: `--recount` measures the waiting recount only.** `recordProblems` runs on every pulled record and is not measured.

### Suggestions
- Add the second-save case to the ladder and make it assert `applied` with no kept copy.
- Refuse to send where `crypto.subtle` is missing, rather than sending with a weaker key. The http LAN address is for walks and rows only.
- Extend `--recount` to time a 100-record pull with `recordProblems`.

### Risk Assessment
**MEDIUM.** The run's shape is right. One ladder case should be added before the phase is called complete.

## 17-09

### Summary
The engine sits inside the existing provider and the pens get a registry. The change is small and stays behind the existing import gate.

### Strengths
- `DeviceStateProvider` is imported by `main.jsx` alone (main.jsx:22, :85) and `moduleImporters` (hosting-repo.test.js:159-163) holds that.
- `deviceStateImporters` and `firstCopyPanelImporters` already take one module name, so no gate needs changing.
- Holding a change while a pen is open and applying it on close is exactly what the notices board promises.

### Concerns
- **LOW: the prohibition overstates the rule.** It says no module under `app/src/ui` other than DeviceState.jsx imports from central, but FirstCopyPanel.jsx does (seen in the grep), and the acceptance regex excludes it.
- **LOW: the first page load does not restore a pen until the draft is read.** An untouched pen is not registered until `penOpen` flips (RecipePage.jsx:320). The plan flags the per-tab gap; this is the same gap within one tab and it is small.

### Suggestions
- Reword the prohibition to name both files that are allowed to reach central code.

### Risk Assessment
**LOW.**

## 17-10

### Summary
The bar shows the sync state in both places the boards draw, and says it once. The plan contradicts two existing tests while telling the executor to keep every assertion.

### Strengths
- Today's rule is `showStatus = behind && !below724` (Shell.jsx:324), and the behind item stands in the tools left of Update (Shell.jsx:~735). The plan changes only the condition and the words.
- `ShellUpdateContext` has `shown, busy, refused, press` (Shell.jsx:~847) and `offered` is missing, as the plan says.
- `touch-min` appears 12 times in shell.css today, so the "at least 13" criterion is a real check.
- The spoken line replaces the single behind line (Shell.jsx:327) with the tested `spokenLine`.

### Concerns
- **HIGH: "In Shell.behind.test.jsx keep every existing assertion" cannot be done.** Two tests there assert the opposite of what this plan builds:
  - "at 723 wide neither the item nor the behind line stands; at 724 both do (review K55)" (Shell.behind.test.jsx:226).
  - "a device that is not behind has no status item, and the bar is as before Phase 16" (Shell.behind.test.jsx:249).
  - Round 4 decision 11 puts the item in the header below 724, and this plan shows it on every joined device. An executor told to keep every assertion will stop or quietly edit the tests.

### Suggestions
- Name both tests in the plan as moved on purpose, with the new expectations: at 723 the item stands in the header with its first phrase and no second phrase, and a joined device that is not behind shows "Up to date".
- Add Shell.behind.test.jsx to `files_modified`.

### Risk Assessment
**MEDIUM.** The build is straightforward once the two test changes are stated.

## 17-11

### Summary
This device becomes the page the board draws, with Send now, the entry list and Sign in again. The words match the boards. One existing test conflicts with the plan, and one focus behaviour is missing.

### Strengths
- The under-724 sentences match `this-device-under-724.html`, including "Update shows here when it is ready. You can still read." and the Too old panel's "then your copy comes."
- The existing sign-in flow in FirstCopyPanel.jsx already does what SIGN-04 needs: `navigate(withSignin(panelAddress ?? '/'))` on `signedOut` (:187). Reusing it through the provider is right.
- "Focus moves to the Lead after the last Clear" is on the board.
- D-18 is guarded: `git diff --quiet 974f6b69 -- app/src/ui/PrivacyPage.jsx`.

### Concerns
- **MEDIUM: an existing test pins the Phase 16 page.** "not behind, known, nothing waiting: the tick, 'Up to date', 'Nothing to send.' and no button (sketch 021 decision 9)" (ThisDevicePage.test.jsx:107). This plan adds Send now, so that test must change, and the plan does not say so.
- **LOW: the board says "After Send now the Lead takes focus and the Result line answers".** The plan has the Result line but not the focus move.

### Suggestions
- List the decision-9 test as rewritten: same words, with Send now now present.
- Add the Lead focus move after a press to the behaviour list and to the 17-15 app-only checks.

### Risk Assessment
**MEDIUM.** This is the first build that can send, and the gate rule is met. The test conflict should be fixed in the plan text first.

## 17-12

### Summary
The notices and the page revision are built on hooks that already exist. The registration covers both routes that open a pen.

### Strengths
- `penOpen` and `onPenOpenChange` already exist in RecipePageForRoute (router.jsx:49, :117), and RecipePage has a key (router.jsx:116) that can take the revision.
- `announcePageStatus` gives the same five-second notice card, so the notices need no new component.
- EditRoute is the only other route with a pen (router.jsx:164). CreationRoute creates a recipe that is not yet in the store, so there is nothing for a pull to overwrite.

### Concerns
- **LOW: remounting RecipePage on every applied change resets scroll and focus on that page.** With a batch and a version arriving together this happens once, because both land in one run.
- **LOW: a late kept row is announced as "Updated from another device."** The plan flags this. The boards draw no late notice, so the choice is reasonable.

### Suggestions
- In the `--late` walk, assert that the page keeps its scroll position where that is cheap to check, or record that a remount is expected.

### Risk Assessment
**LOW.**

## 17-13

### Summary
The events are exactly the five the roadmap names, with a debounce and a cross-tab message. The guard against a run loop is well thought out.

### Strengths
- "No timer between events" is checked by a grep gate on `setInterval` across central and the provider.
- `newWork` plus "no debounce during a run" prevents the engine's own writes from starting another run.
- The `ran` message carries lists only, never record bodies.

### Concerns
- **LOW: BroadcastChannel and Web Locks need a secure context.** On the http LAN address used for iPad rows, another tab's run is not announced and the lease row is used. Pages there stay stale until their next event. This is the same limit the research notes, and it does not affect the hosted address.

### Suggestions
- Record in 17-RECORD that LAN rows test the lease path rather than the lock and channel path.

### Risk Assessment
**LOW.** This is the first build that sends on its own, and the gate rule is met.

## 17-14

### Summary
The walk covers every requirement in both engines against the real Worker and a local D1. The helper names it relies on all exist.

### Strengths
- `startServer`, `freePort`, `openControlled`, `nudge`, `waitForUpdate`, `check` and `tally` are exported from 15-offline-walk.mjs, and `joinDevice` from 16-api-fake.mjs:125.
- `16-row-check.mjs` takes a file argument with a default, so it can be pointed at the new rows file.
- `DEV_SIGNED_OUT` exists in worker-dev/index.js:82.
- The rows file passes the public-repo checks by reusing the Phase 16 row checker.

### Concerns
- **MEDIUM: the `--set-aside` mode stops the dev entry and edits its SQLite file directly.** It is the only way to get a bad record past the store's own checks, but it depends on where the entry keeps that file.
- **LOW: no mode covers a refused send** (the `refused` outcome with its unsent entry), although that entry kind is rendered on This device.

### Suggestions
- Add a `--refused` mode: import a file on A with a batch whose version is left out, so the store refuses it with reason `version`, and check the "Could not be sent" entry on A.
- Document the `--set-aside` step as depending on the entry's persistence path.

### Risk Assessment
**MEDIUM.** The walk is large but well grounded. The refused-send path should be walked too.

## 17-15

### Summary
The conformance check reuses the Phase 16 method and holds the built screens to the boards' own markup. I did not open `16-behind-conform.mjs` in full, only its tolerance and selftest lines.

### Strengths
- `BOX_TOLERANCE` is 0.5 (16-behind-conform.mjs:50) and `--selftest` is built in, so a planted shift is proven to fail.
- Five boards are named in the plan and all five exist in the sketch folder.

### Concerns
- **LOW: making every state needs the same machinery as the walk** (offline, signed out, a clash). This duplicates the setup code unless the two scripts share helpers.
- **LOW: the plan does not say what happens to the Phase 16 `behind` and `tools` conformance steps** once the item stands on every joined device.

### Suggestions
- Export the state-making functions from the walk and import them here.
- Run 16-behind-conform against the Phase 17 build once in 17-check.sh, and list it as moved if a cell changed on purpose.

### Risk Assessment
**LOW.**

## 17-16

### Summary
One script runs every check, the deploy's outside check gains the new route, and the deploy is a blocking human checkpoint. The record is kept free of anything identifying.

### Strengths
- `step`, `need` and `must` exist in 16-check.sh (:60, :79, :88) and the plan builds on them.
- `outsideTargets` (deploy-checks.mjs:~150) is a plain array, so adding one path is safe.
- `cf.mjs` exists for the remote read-back, and the command selects table names only.
- The grep gate on the record file refuses an account id, an email and the token name.

### Concerns
- **LOW: "the Phase 15 and Phase 16 steps that still apply" is not enumerated.** The plan flags this. The executor will decide which assertions Phase 17 moved.
- **LOW: the CPU reading depends on the read-only Cloudflare connection being available.** The fallback (Mark reads the dashboard) is not written into the plan.

### Suggestions
- List the moved steps in the script's header with the plan that moved each one, as the plan's own convention asks.
- Write the fallback into Task 2: if the reading cannot be taken, record "not read" and the reason, and leave the figure for Phase 18.

### Risk Assessment
**MEDIUM.** The deploy is gated and reversible only by a redeploy. The open points are about bookkeeping, not about safety.

## Cross-plan findings

| # | Finding | Severity | Plans |
|---|---|---|---|
| 1 | A lost reply followed by a second save gives a false "Changed on two devices" entry | MEDIUM | 17-01, 17-06, 17-08 |
| 2 | Two existing tests assert the opposite of the plan while the plan says to keep every assertion | HIGH until the plan text changes | 17-10, 17-11 |
| 3 | A record the store refuses can wait forever with no way out | HIGH | 17-05, 17-06 |
| 4 | The race retry is triggered by matching D1's error text | MEDIUM | 17-05 |
| 5 | `applied_ops.body` has no stated use | MEDIUM | 17-03, 17-05 |
| 6 | The POST after a run-out sign-in is assumed, not observed | LOW | 17-07, 17-11, 17-14 |
| 7 | The operation key falls back to a non-security hash | LOW | 17-08 |

**Finding 2 is the easiest to fix.** Both are one-line changes to the plan text that name the test and its new expectation.

## Overall risk assessment

**MEDIUM.**

- **Design:** low risk. One pure rule shared by the store, the device and the fake, with additive changes behind the repository and network seams and a byte-parity test on the Worker's copy.
- **Deploy safety:** low risk. Nothing sends until 17-11, and 17-05, 17-06, 17-09 and 17-12 (the clash rules and the pen guard) are all in by then.
- **Correctness:** medium risk, from findings 1 and 3. Neither loses data, but both show the maker a state that is not true or cannot end.
- **Execution:** low risk once finding 2 is fixed.

**Before execution:** amend 17-10 and 17-11 to name the two moved tests. **Before 17-06 executes:** decide the refused-record path. **Before the phase closes:** add the second-save ladder case.

## What I did not verify

- I did not open `16-behind-conform.mjs`, `16-first-copy-walk.mjs` or `15-offline-walk.mjs` in full, only their exports and the lines cited above.
- I did not run any test, walk or build.
- I did not check the boards' CSS values, the second-phrase hiding width in `BarStatusItem.css`, or Cloudflare's D1 and CPU limits; the review takes the research's citations for those.

---

## OpenCode Review (opencode-deepseek)

The review below is based on reading the plans, the referenced source, and the existing Phase 16 implementation at HEAD `fd079163`; no plans were executed. It is weighted toward mechanism-level gaps and cross-plan interfaces.

## 17-01

**Summary**  
The pure merge module is the right foundation: moving `canonical`/`sameRecord`/`fingerprint` out of `firstVersion.js`, keeping all order decisions in `domain/`, and sharing one decision table across Worker, device, and fake directly addresses Pitfall 8. The decision table is detailed, and `sendOrder` correctly addresses the edit/batch arrival-order problem. The main gaps are invariants that already exist on the device but are missing from the new central decision rule.

**Strengths**
- Moving `canonical`, `sameRecord`, and `fingerprint` out of `app/src/domain/firstVersion.js:62-107` while re-exporting them preserves existing imports and avoids a second equality implementation.
- `mergeBatch` matches the real batch shape (`buildChurn`/`buildTasting` at `app/src/domain/batch.js:100,145`) and D-02’s content-against-base rule.
- `sendOrder` addresses D-11/Pitfall 5 by putting new parents before children and versions before batches.
- Refusals have explicit reason words and unsafe-key handling is tested, which is important for untrusted Worker input.

**Concerns**
- **HIGH — Stored-version immutability is incomplete.** The plan only refuses a version whose `recipeId` differs from the stored version. Existing device code refuses any save that changes a version’s `sheetCode` or `createdAt` (`app/src/store/repository.js:170-185` and the `saveFirstVersionOver` check), and import refuses changed Sheet codes through `sheetCodeProblems`. `decideChange` as specified does not include `sheetCode` and `createdAt` in fixed fields or run the same “code never changes” rule. A stale or buggy client could change a stored version’s Sheet code through the central merge path.
- **MEDIUM — No referential checks for new versions.** A new version can reference a missing recipe or parent because `links` carries only lock and Sheet-code information. Import has explicit parent/recipe resolution checks in `app/src/store/transfer.js:820-863`; the central apply path should not accept records those checks would reject.
- **MEDIUM — Multi-record D-11 changes are not fully modeled.** `decideChange` returns a single `keep` and optional `restore`, while D-11 can write a restored version, a kept version copy, and the batch in one change. The interface is workable only if every side effect is represented in the stored result; the plan does not define that result shape.
- **LOW — The A12 `changed` field resolution is flagged but user-visible.** It is display data, but merged batches can show a misleading “Changed” time; this should be explicitly confirmed.

**Suggestions**
- Add version fixed-field checks for `sheetCode` and `createdAt`, plus the same Sheet-code-change refusal the store and import already enforce.
- Extend `links` with recipe and parent existence maps, and refuse orphan new versions before merge.
- Define a complete per-change result object covering restored records, kept copies, and the batch record so plan 17-05 can replay it from the op log.

**Risk Assessment**  
**MEDIUM-HIGH** — The merge foundation is sound, but the existing Sheet-code/identity invariant is not carried into the central rule.

## 17-02

**Summary**  
This is a disciplined, testable words module. Copying the approved sketch wording into one pure API and keeping rendering decisions out of it is the right approach, and the eight-phrase priority table matches the board. The remaining risks are around announcement state across page loads and words that go beyond the boards.

**Strengths**
- All bar, State block, Result line, entry, and spoken wording lives in one pure file, with counts in full and no `99+` cap.
- `barLine` follows the approved priority order, including the important offline suppression of `Sign in again` and `Couldn't send`.
- `pageBlock`, `resultLine`, and `entryWords` cover singular/plural and 24-hour times as testable tables.
- The UI plans can render strings without inventing wording.

**Concerns**
- **MEDIUM — Initial announcement behavior is unspecified.** `spokenLine(previous, next, …)` has no defined rule for `previous = null`. Without an explicit silent initialization, an app open could announce “Up to date.” on every load, contrary to the board’s “only after Offline, needs attention, or a visible wait” rule.
- **MEDIUM — New entry sentences are product copy not on the boards.** Recipe clash saying “Open recipe,” late-child wording, and missing-recipe names are flagged, but they still ship as new user-facing text. They need Mark’s confirmation before implementation, not only a look row after the phase.
- **LOW — “Nothing to send.” before any send** is a sensible fallback but differs from the board’s “Last sent” example; it is flagged correctly.

**Suggestions**
- Initialize `spokenLine` state to the first observed line without speaking, and add a test for the first render.
- Keep new entry words behind one exported constant block so Mark’s answer changes one place.
- Add a test that the initial app open with no wait announces nothing.

**Risk Assessment**  
**LOW** — Mostly mechanical once initial announcement behavior and the flagged words are settled.

## 17-03

**Summary**  
The migration, pull endpoint, per-route methods, and preamble consolidation are well aligned with the existing Worker and update pattern. The old-shape D1 test is exactly what the project’s update note calls for. The critical problem is that the new pull cursor does not account for devices that join after kept copies already exist.

**Strengths**
- Migration 0002 is forward-only and does not alter `records`; the old-shape trial on `UPGRADE_DB` follows `.planning/notes/2026-12-13-update-pattern.md`.
- The GET route reads records and kept copies in one seq space, with paging matching the existing `/api/copy` rules.
- The method-per-route change preserves existing 405 behavior while enabling POST later.
- Folding the preamble into one D1 batch is a concrete CPU lever, and the tests count D1 calls and preserve refusal order.

**Concerns**
- **HIGH — Fresh-device join skips older kept copies.** `/api/copy` reads only `records` (`app/worker/api.js:69`), and first copy stores the cursor from the last record seq (`app/src/central/firstCopy.js:278`). Kept copies appear only in `/api/changes` (plan 17-03, must-have line 28). If a kept copy has seq 50 and a later record has seq 51, a new device takes its first copy with cursor 51 and asks `/api/changes?after=51` forever, never receiving the seq-50 kept copy. D-04/D-06 say every device learns of kept copies and Export includes them; this breaks that for later joins and for any device joining after 17-17 collisions.
- **MEDIUM — Cross-table seq uniqueness is convention only.** `records` has `records_by_seq` and `kept_copies` has `kept_by_seq`, but nothing enforces uniqueness across both tables. All writers must use the `makers.seq` counter consistently; a future direct insert or bug can duplicate a seq and make one item disappear from a cursor page.
- **MEDIUM — New route is deployed before outside verification.** `outsideTargets` currently checks `/api/state` and `/api/copy` (`app/scripts/deploy-checks.mjs:148-153`); `/api/changes` is added only in plan 17-16, though the route is deployed from wave 1. The auth pipeline protects it, but the outside check should land with the route.

**Suggestions**
- Fix the join path explicitly: either include `kept_copies` in `/api/copy` and `applyFirstCopy`, or start a fresh device’s changes cursor at 0/separate cursor so it receives existing kept rows. Add a two-device test where B joins after A has a kept copy.
- Consider a single sequence allocator row or document and test the invariant across both tables.
- Add `/api/changes` to `outsideTargets` in plan 17-03, not 17-16.

**Risk Assessment**  
**HIGH** — The fresh-join cursor gap loses historical kept copies on later devices.

## 17-04

**Summary**  
This is a careful kind-2 database update plan: guarded creates only, no reset, both fake-indexeddb and real-engine trials through the old build’s Update, and a failed-upgrade mode. It follows the project’s update pattern closely. The main weakness is that the “old build” pin is not the deployed Phase 16 artifact.

**Strengths**
- Adding `kept` and `syncNotes` with guarded `createObjectStore` calls and leaving all old stores untouched matches kind 2 of the update pattern.
- `db-upgrade-12.test.js` covers the old-shape profile, fresh install, failed upgrade rollback, and next-open retry.
- The browser walk uses the old build’s own Update and checks both WebKit and Chrome.
- Keeping `STORE_SCHEMA_VERSION` at 9 and `DATA_VERSION` at 1 matches the decision not to change record shape.

**Concerns**
- **MEDIUM — Wrong commit identified as the old build.** The plan says the old build is `974f6b69`’s (`17-04-PLAN.md`, flagged assumptions), but `git show --stat 974f6b69` shows only `.planning/` docs changed; the Phase 16 deploy record uses commits such as `dd147e9f`/`c202c0ec`. The app tree is probably still Phase 16 at `974f6b69`, but pinning a docs commit is fragile and does not prove it is the artifact Mark deployed.
- **LOW — “Chrome” is Playwright Chromium**, not the user’s Chrome; the plan already limits claims appropriately, but the naming should stay explicit.

**Suggestions**
- Pin the last commit that actually changed `app/` for the Phase 16 build or use a recorded deploy SHA, and assert that the old build’s `DB_VERSION` is 11.
- Keep the walk header explicit that Chromium is not the iPad and that Mark’s device rows remain required.

**Risk Assessment**  
**LOW** — The upgrade mechanics are sound; the old-build pin is brittle but likely equivalent.

## 17-05

**Summary**  
The central POST route is the most demanding plan, and it has the right shape: one read batch, one write batch, CAS on rev, an op log for repeats, kept copies, D-11/D-17 handling, and concurrency tests. However, several correctness invariants are not enforced strongly enough to satisfy CLASH-01/CLASH-03 under retries and concurrency.

**Strengths**
- CAS on `records.rev` plus the op-row NOT NULL trick makes a failed write batch roll back and forces a re-decide.
- Every statement is bound to `maker_id`, and the route adds body/size/count limits before D1.
- Op log and kept copies are append-only, fitting the Worker’s no-DELETE scan.
- Promise.all tests and the CPU harness address the right failure modes.

**Concerns**
- **HIGH — `opKey` is client-supplied and not bound to the change content.** The route accepts any 1–128 character string and keys `applied_ops` on it. A reused or colliding key returns another change’s stored result and silently skips the real change. The Worker should store and verify a hash of the canonical `(tbl,id,baseRev,base,body,madeFrom)` inputs or reject a key/input mismatch.
- **HIGH — Sheet-code uniqueness is not atomically enforced.** The read batch checks whether another version holds the code, then the write batch inserts. Two concurrent creates from separate read/write batches can both pass, and no unique index on a generated/extracted Sheet code enforces the invariant; the plan explicitly rejects a unique index as enough. Two versions can end up sharing a code centrally.
- **HIGH — `same` is deliberately not logged, creating false clashes after a lost reply.** Plan 17-05 line 104 acknowledges that a repeated `same` after another device moves can keep a copy, “which loses nothing.” It still violates CLASH-01’s “same content is not a clash” and produces a user-visible To look at entry. Log terminal outcomes, including `same`, keyed to the full request hash.
- **MEDIUM — D-17 dedupe has the same read-before-write race.** “Unless an equal late copy is already kept” is checked in the read batch, but there is no unique constraint on kept copies; concurrent batches can both insert the same late copy.
- **MEDIUM — One stored `rev`/`seq` and one `kept_id` per op cannot fully express a D-11 multi-record change.** The plan needs a precise replayable result shape and tests proving a lost reply for a restore+kept+batch change returns all side effects correctly.

**Suggestions**
- Make `opKey` server-verified against a canonical hash of all inputs that affect the outcome, including `madeFrom`; reject a mismatch.
- Add a unique DB constraint for Sheet codes and a dedupe constraint/index for late kept copies, or serialize those checks inside the same write transaction.
- Log every terminal result (`applied`, `same`, `merged`, `clash`, `late`, `refused`) with enough output to replay exactly.
- Add concurrent tests for duplicate Sheet codes and duplicate late-copy inserts, not only competing edits to one record.

**Risk Assessment**  
**HIGH** — Protocol correctness under duplicate delivery and concurrent creates is not yet guaranteed.

## 17-06

**Summary**  
The device seam is well factored: additive repository methods, one transaction per apply, guards for open pens and kept drafts, set-aside records, Export carried copies, and Import staying as ordinary waiting changes. The main gaps are that pulled-record validation is weaker than import’s real checks and that a page-level failure can still wedge the cursor.

**Strengths**
- The guard directly addresses the verified draft-deletion hazard in `app/src/ui/useKeptDraft.js:322-377`.
- Pulls explicitly avoid `importAll`/`importStore`, matching Pitfall 12.
- Kept copies are carried in Export but ignored on Import, matching D-06.
- `waitingChanges` derives waiting from content, matching `countWaiting` and avoiding an outbox.

**Concerns**
- **HIGH — `recordProblems` is not the same as an import’s checks.** The plan claims it runs “the same validators an import runs,” but an import also checks that a version’s parent and recipe resolve in the file or store (`app/src/store/transfer.js:820-863`). `recordProblems` runs only shape validators plus a Sheet-code check against stored versions of other IDs; it does not check same-ID Sheet-code changes or conflicts between two versions in the same page. A pulled batch/version can land orphaned or invalid even though import would refuse the file.
- **MEDIUM — A write-time failure still aborts the whole page.** Validation catches most bad records, but because the whole page is one IndexedDB transaction, any unexpected write exception aborts all earlier good items and leaves the cursor unadvanced. CLASH-08/SYNC-08’s “one bad record is set aside and the rest goes through” only holds for records that fail the pre-check.
- **MEDIUM — A batch can land while its version has a waiting local edit.** The batch guard covers open pens and drafts, not a waiting local edit to its version. The local store can temporarily show a batch made from a version body the local device has not accepted.
- **LOW — Pending Clear is excluded from waiting.** The plan flags this; the bar can say Up to date while a Clear has not yet been sent.

**Suggestions**
- Add resolution checks and same-ID Sheet-code immutability to `recordProblems`, and validate the page’s versions as a set.
- Consider per-item try/catch where the transaction can be structured to avoid trapping the cursor on one item, or at minimum define that a write failure is retried on the next run without applying a partial page.
- Hold batches when their version is waiting locally, or document why a transient inconsistent pair is acceptable.
- Decide whether a pending Clear should surface as attention or be included in waiting.

**Risk Assessment**  
**MEDIUM-HIGH** — Good transactional shape, but validation and one-bad-record guarantees are incomplete.

## 17-07

**Summary**  
This plan correctly centralizes network access and makes the fake call the same pure merge rule. The contract cases and chaos wrapper are valuable, and the 503 classification fix is important for CPU-stopped requests. The two remaining risks are insufficient contract coverage of merge outcomes and duplicated link-computation logic in the fake.

**Strengths**
- `client.js` keeps one transport call with literal `/api/` paths, matching `app/tests/hosting-repo.test.js:106-128`.
- The fake calls `decideChange` rather than maintaining a second merge rule.
- Separate 10-second sync client and 503 parsing match D-13/D-14 intent.
- Chaos cases directly encode the unreliable-transport ladder.

**Concerns**
- **MEDIUM — Contract cases cover only the easy paths.** GET first page/bad paging and POST empty/create/415/400 do not test merge, clash, late, kept copies, clears, repeated opKey, or a version+batch send against both Worker and fake. The fake separately computes `links`, so those parts can drift even though the decision function is shared.
- **MEDIUM — Fake link computation can diverge from the Worker.** “Same lookups changes.js makes” is duplicated code; the contract should exercise cases where lock, child, Sheet-code, and keptLate links matter.

**Suggestions**
- Add contract cases for merged batch, clash with kept copy, late edit, D-11 restore, duplicate opKey, and clear.
- Extract a small pure helper for constructing `links` from rows and a change list, or at least add a parity test between Worker and fake link results for the same fixture.

**Risk Assessment**  
**LOW-MEDIUM** — The architecture is right; contract coverage is narrower than the behavior being built.

## 17-08

**Summary**  
The sync run design covers the right lifecycle (pull, push, answer, second pull, held records, lock, retries) and the two-device ladder is strong. The major gap is that the engine’s state has no specified subscription to repository changes, so the bar and notices can become stale between runs.

**Strengths**
- Pull-before-push and “never advance cursor from a send” address Pitfalls 1 and 2.
- Same-run second pull makes kept copies and restores visible promptly.
- Lock fallback plus idempotent store is a pragmatic design, and retries are bounded with no polling.
- The ladder maps directly to the phase’s success scenarios and chaos cases.

**Concerns**
- **HIGH — Engine state is not specified to react to repository changes.** The provider will subscribe to `engine.subscribe`, but `waiting`, `lookAt`, and `applied` live in the engine. Local saves, clearEntry, and applyHeld call `repository.changed()`, not the engine. Unless `createSync` explicitly subscribes to `repository.subscribeStoreChange` and notifies listeners, the bar will not update after a Save or Clear and the This device list can disagree with the bar. The current `DeviceStateProvider` recomputes `waitingCount` on repository revision (`app/src/ui/DeviceState.jsx:37-50`); the replacement must preserve that link.
- **MEDIUM — `getState()` snapshot caching is required.** The plan says `useSyncExternalStore(subscribe, getState, …)`, but does not require `getState` to return a stable cached object. A new object each call causes React warnings and repeated renders.
- **MEDIUM — Provider’s direct `applyHeld` bypasses engine state.** Plan 17-08 says the revision rises on applyHeld, but plan 17-09 calls `repository.applyHeld` directly. There is no specified engine method that records those applied lists and bumps the revision.
- **MEDIUM — Refused records remain waiting and are retried forever.** `newWork` avoids a loop in the same run, but any later event retries the refused record. That may be intentional, but it can produce repeated requests and “Couldn't send” noise; track refusal by content hash and only retry when content changes or the user explicitly sends.
- **LOW — “Sending” only for a run with something to send** differs slightly from the board’s “a send or a check is running”; confirm this is intended.

**Suggestions**
- Require `createSync` to subscribe to repository changes and expose stable snapshots; test that a local save immediately changes `waiting` and a Clear changes `lookAt`.
- Route provider-side `applyHeld` through an engine method that applies, updates `applied`, and notifies.
- Define retry behavior for refused changes explicitly.

**Risk Assessment**  
**HIGH** — The run logic is strong, but state synchronization between repository and engine is underspecified and affects almost every UI requirement.

## 17-09

**Summary**  
Open-pen registration is a small, clean module, and putting the engine inside the existing device-state provider is the right integration point. The plan respects the UI/central import boundary and keeps default builds unchanged. The key issue is the provider’s direct call to `applyHeld`, which does not flow through the engine state contract that later plans depend on.

**Strengths**
- `openPens.js` has no imports and handles duplicate registration/unregistration correctly.
- One engine per mount in a ref avoids StrictMode double creation.
- No-provider behavior remains unchanged, important for default builds and existing Shell tests.
- A held change landing when the pen closes directly matches SYNC-06.

**Concerns**
- **HIGH — `applyHeld` result is invisible to sync notices.** Plan 17-09 line 27 calls `repository.applyHeld` directly; plan 17-12 line 26 expects that call to raise `sync.applied.revision` with the recipe in `recipeIds`; plan 17-08 line 27 says revision is raised by a run “or applyHeld,” but does not define an engine API for it. As written, the page may refresh via repository change but `useSyncNotice` may never see the new revision/list.
- **MEDIUM — The direct apply triggers a debounced network run.** Because `applyHeld` calls `changed()`, plan 17-13’s store-change debounce will schedule a run after cancel, contradicting the test’s “no request” claim (which only checks immediate requests). This may be acceptable but needs to be intentional.
- **MEDIUM — Per-tab open pens leave the clean-pen cross-tab gap.** This is flagged, but SYNC-06’s “an open pen” can be in another tab; an untouched pen there can still be changed under the maker. A BroadcastChannel pen registry or a store-backed marker would close it.
- **LOW — Engine recreation if `repository`/`client` props change** is not addressed; mostly a test concern.

**Suggestions**
- Add `engine.applyHeld({ openPens })` or an engine event that takes the repository result and updates `applied`/revision.
- Decide whether applying held changes should schedule a debounce; suppress or test it explicitly.
- Consider broadcasting open pen registration across tabs, or document the residual gap as accepted before UAT.

**Risk Assessment**  
**MEDIUM-HIGH** — Small code surface, but it sits on the critical SYNC-06 notice path.

## 17-10

**Summary**  
The Shell plan correctly makes the status item available in all joined states, places it in the tools above 724 and in the header below 724, and reuses the library component. The spoken-line and refresh wiring reuse existing Shell mechanisms. The plan misses a direct `offline` event and assumes Phase 16 assertions will continue to pass after a visible shell change.

**Strengths**
- Uses `BarStatusItem` with its existing `second` and `name` behavior, preserving the library’s responsive hiding.
- Below-724 header placement and 68px height match the approved under-724 board.
- `storeRevision` already feeds routed pages through Outlet context (`app/src/ui/Shell.jsx:260,865`), so refresh-on-pull fits the existing architecture.
- Existing no-provider behavior is explicitly preserved.

**Concerns**
- **HIGH/MEDIUM — No immediate Offline state on connection loss.** The plan reads `navigator.onLine === false` in `barLine`, but plan 17-13 listens to `online`, `visibilitychange`, `pageshow`, and store changes, not `offline`. Dropping the connection triggers no render, so the bar can keep saying “Up to date” until the next unrelated event. Add an `offline` event handler that updates state without starting a run.
- **MEDIUM — Phase 16 shell tests and conform steps will change.** Phase 16 asserted `showStatus = behind && !below724` (`app/src/ui/Shell.jsx:324`) and specific bar layouts. Making the item stand on every joined device changes those snapshots/tests; plan 17-16’s assumption that Phase 16 steps “still pass” is optimistic. Plan 17-10 should explicitly update or supersede affected Phase 16 tests/conformance cases.
- **MEDIUM — Counts may be stale without engine subscription** (see 17-08). The bar depends on `sync.waiting`, not the existing `waiting` field alone.
- **LOW — Initial announcement of “Up to date.”** Same issue as 17-02; first render should not speak.

**Suggestions**
- Add an `offline` listener in 17-13/17-10 that updates the bar state and spoken line without a request.
- Identify and update every Phase 16 Shell assertion affected by the new status item as part of 17-10.
- Test a connection-loss event directly, not only an offline run outcome.

**Risk Assessment**  
**MEDIUM** — Visual integration is solid; offline responsiveness and regression coverage need explicit ownership.

## 17-11

**Summary**  
This plan builds the approved This device page with library components and covers Send now, Result lines, To look at, Clear, policy link, and under-724 wording. The most significant requirement gap is SIGN-04’s return destination: the plan always sends the maker to `/this-device` after sign-in, rather than to where they were, and its walk only checks `/this-device`.

**Strengths**
- Clear mapping from board cells to `pageBlock`, `resultLine`, `entryWords`, and `clockTime`.
- Uses library controls and preserves focus movement after the last Clear.
- Keeps policy page unchanged per D-18.
- Under-724 sentences match D-16 as recorded.
- Sign-in flow flushes kept drafts and leaves waiting changes in IndexedDB.

**Concerns**
- **HIGH — SIGN-04 return-to-origin is not preserved.** The success criterion says “signing in returns the maker to where they were”; plan 17-11 lines 28 and 168 always navigate to `/this-device?signin…`, and plan 17-14 line 26 only validates “return to /this-device.” If the maker followed the status item from a recipe page to This device and then signed in again, their prior page is lost. A same-origin `returnTo` captured before navigation is needed if “where they were” means the page they were working on.
- **MEDIUM — Send now result for busy/updating/failed/sign-in ends is unspecified.** `lastResult` only has `sent`, `nothing`, `offline`; a run that returns `busy` (another tab), `updating`, `failed`, or `signedOut` may leave the old Result line or no current feedback. The page’s State block may explain some of these, but the behavior needs a defined result mapping.
- **MEDIUM — Clear count refresh depends on the engine subscription gap** from 17-08/17-09.
- **LOW — Returning a sign-in from a recipe page is left as a device row, but the implementation does not support it at all**; currently there is no path to return anywhere else.

**Suggestions**
- Carry a same-origin `returnTo` through withSignin and restore it after sign-in; test a sign-in triggered after navigating from a recipe page.
- Define `lastResult` or page behavior for busy/updating/failed/signedOut.
- Add a test that Clear on the last entry updates the bar count, not only the local list.

**Risk Assessment**  
**MEDIUM-HIGH** — Board/UI work is solid, but SIGN-04’s literal return address is not met as planned.

## 17-12

**Summary**  
The open-pen registration and page-refresh-on-pull approach is appropriate, and the three notice sentences match the board. The design depends on transient per-run `applied` lists to represent persistent held state, which is fragile across successive sync runs and across provider-side applyHeld.

**Strengths**
- Keying `RecipePage` by page revision only when no pen is open is a simple way to avoid losing typed work.
- EditRoute gets the same notice treatment and registers its version.
- Notices go through the existing page-status/announcer path and are rendered as text.
- The plan correctly avoids notifying for set-aside records.

**Concerns**
- **HIGH — Held state is represented as a per-run list, not persistent state.** `sync.applied.heldRecipeIds` is defined as “what repository apply methods resolved in that run” (17-08 line 27). If a second run occurs while a pen remains open and does not re-pull that record, the list resets and the page loses knowledge that it holds a change. The pen may still be protected, but the notice/state semantics become inconsistent. Keep pending/held recipe state until resolution, not only per-run output.
- **HIGH — The applyHeld revision path is missing** (see 17-09): plan 17-12 line 26 assumes applyHeld raises `applied.revision`, but no owner defines how.
- **MEDIUM — Clash notice timing depends on the second pull.** `keptRecipeIds` comes from kept rows applied after the push’s second pull. If the second pull fails, this device’s own winning Save may not show the clash notice until a later run. Have `applySent` return kept-recipe info and include it immediately.
- **MEDIUM — Remounting RecipePage on any applied batch may reset legitimate transient UI state** even with no pen open; acceptable, but confirm it does not discard page-local state the maker expects.
- **LOW — Late kept rows are announced as generic “Updated from another device.”** Flagged; confirm wording with Mark.

**Suggestions**
- Store held incoming/notice state per record/version in the repository and derive the page notice from that, not from the current run’s return list.
- Route applyHeld through the engine so the revision/list contract is real.
- Return kept-copy recipe IDs from `applySent` so own-save clash notices do not wait on a second pull.

**Risk Assessment**  
**MEDIUM-HIGH** — Sync notices are core to CLASH-02/SYNC-06 and currently rest on an underspecified transient state model.

## 17-13

**Summary**  
Wiring events last respects the deploy gate and the event-only decision, and the coalescing/debounce rules are thoughtful. The event set is missing `offline`, and the cross-tab message contract is inconsistent with plan 17-08.

**Strengths**
- Opening, online, visible, return, debounce after save, and Send now match the roadmap.
- Deploy-last sequencing keeps intermediate builds from sending records.
- Store-change suppression during a run plus one follow-up avoids loops.
- Unmount cleanup and default-build no-op behavior are specified.

**Concerns**
- **HIGH/MEDIUM — No `offline` event.** Without listening for `offline`, the UI cannot promptly move to Offline when connectivity drops; navigator.onLine is only observed on the next render/run.
- **MEDIUM — Channel message schema is contradictory.** Plan 17-08 says the channel posts `{ type: 'ran' }`; plan 17-13 says the message “carries” the applied lists. Define one payload and test both sender and receiver.
- **MEDIUM — Debounce fires after direct applyHeld.** Because applyHeld writes and calls `changed()`, a sync run may start after the pen closes, contrary to “no request” in 17-09. Decide whether this is desired.
- **LOW — `pageshow` with persisted true** is a reasonable bfcache trigger, but Safari iPad behavior remains unverified; the device rows cover it.

**Suggestions**
- Add `offline` handling that updates state/bar without starting a run.
- Define the BroadcastChannel message shape in one place and test it across two engines/tabs.
- Suppress debounce for engine-internal/applyHeld writes or assert the extra run is intentional.

**Risk Assessment**  
**MEDIUM** — Event wiring is close, but connection-loss responsiveness and cross-tab contract need tightening.

## 17-14

**Summary**  
A real two-context, real-Worker walk in WebKit and Chrome with many failure modes is the right acceptance instrument, and writing Mark’s rows after walking them in WebKit follows project practice. The plan is very large, and its default-mode expectations conflict with the auto-sync behavior introduced by plan 17-13.

**Strengths**
- Uses dev entry with real Worker and local D1, not a fake, for the user-visible scenarios.
- Covers clash, late edit, pen guard, sign-in, offline, set-aside, import, print, narrow, and recount modes.
- Device checks are explicitly not device-verified and are written as Mark’s rows.
- No remote or token access in the walk.

**Concerns**
- **HIGH — Default mode is internally inconsistent.** Must-have line 22 expects A’s bar to pass through “N changes waiting” and Send now on A to end “Sent 1 change.” Task 1 line 98 says “on A open /this-device, press Send now with nothing waiting, check 'Nothing to send. Checked HH:MM.'” With plan 17-13’s one-second save debounce, the save will often auto-send before the walk can observe waiting or press Send now. The test is racy and cannot assert both outcomes without controlling timing (e.g., go offline before saving or press Send now before the debounce).
- **MEDIUM — `--recount` only prints an INFO number.** Research A4 gives a decision rule (>100ms at 500 records triggers dirty markers), but no plan owns acting on the result; if the Mac or iPad exceeds it, the fallback is not scheduled.
- **MEDIUM — One plan carries eleven walk modes in two engines.** This is a large amount of brittle browser orchestration for one executor; splitting by mode family would reduce failure blast radius.
- **LOW — Two browser contexts on one Mac are not two devices.** The plan flags this and still requires Mark’s iPad rows; acceptable if kept explicit.

**Suggestions**
- Make the default scenario deterministic: either save while offline, or trigger Send now before the debounce, and assert one clear outcome.
- Add a decision checkpoint after `--recount` that opens a follow-up if the threshold is crossed.
- Split walk modes into smaller plans or reusable helper modules to keep failures localized.

**Risk Assessment**  
**MEDIUM** — Valuable but large and currently flaky by design in its default mode.

## 17-15

**Summary**  
Measuring the built UI against the boards’ own HTML/CSS in two engines, with a selftest that proves a shift fails, is the right conformance method. The plan is extremely broad, covering five stateful boards and 60+ cells, and duplicates much of the setup complexity of 17-14.

**Strengths**
- Uses the boards as the authority rather than prose or test counts.
- `--selftest` verifies the checker can catch a 2px shift.
- Covers both desktop and under-724 boards and explicitly remains device-unverified.
- Reuses the Phase 16 conform method.

**Concerns**
- **MEDIUM — 60+ stateful cells across two engines is very large and failure-prone.** Creating offline, signed-out, clash, and set-aside states for each board cell requires much of 17-14’s orchestration; a single flaky state can fail the whole check.
- **MEDIUM — Duplicated setup and state-creation logic with the walk** can drift, making conformance tests brittle.
- **LOW — Board sample names differ from seed data** and are flagged; the plan must keep comparing boxes while accepting seed labels, or the assertions will be inconsistent.

**Suggestions**
- Extract shared state-preparation helpers used by both the walk and conformance script.
- Split conformance into per-board or per-state checks so a failure identifies the affected board quickly.
- Keep box measurements and word comparisons separate where seed data intentionally differs from board sample data.

**Risk Assessment**  
**MEDIUM** — Method is excellent; scope and shared setup make it costly and fragile.

## 17-16

**Summary**  
This plan provides the right end gate: one command, the new route in the outside check, a deploy only after checks pass, CPU readings, and Mark’s rows. Two execution details will cause avoidable failures: the secret-scan acceptance check conflicts with recording a full commit SHA, and the plan assumes Phase 16 checks survive intentional Shell changes.

**Strengths**
- One `17-check.sh` command aggregating all gates and walk modes is good project hygiene.
- Adding `/api/changes` to `outsideTargets` closes the route verification gap (though later than ideal).
- Deploy only from checked main and recording the deploy log matches Phase 16 practice.
- CPU readings are recorded but not made a phase gate, consistent with D-14.

**Concerns**
- **MEDIUM — Acceptance regex will reject a recorded full commit SHA.** Plan 17-16 lines 106 and 145 forbid `[0-9a-f]{32}` anywhere in `17-RECORD.md`, while Task 1 says to record “the commit” and the Phase 16 record includes full 40-character SHAs (e.g., `16-RECORD.md:82`). Recording a full SHA makes the grep fail. Use a short SHA or restrict the grep to actual secret/account-id formats.
- **MEDIUM — Phase 16 checks are not proactively reconciled.** The new status item changes Shell markup/tests/conformance that Phase 16 checks may assert, yet 17-16 mostly says to list any changed step if needed. Plan 17-10 should identify and update affected Phase 16 assertions before this gate.
- **MEDIUM — The checkpoint mixes deploy with Mark’s device result.** Task 2 is blocking and includes waiting for Mark’s first two-device row before CPU reading and record completion. If Mark is unavailable, the phase cannot finish automated deploy bookkeeping; consider separating “deploy + record” from “UAT observation.”
- **LOW — `/api/changes` outside check arrives only at the final plan** even though the route exists from wave 1.

**Suggestions**
- Change the record check to test for token/account-id-specific patterns, or require short commit hashes in the record.
- Audit Phase 16 Shell/conformance steps in 17-10 and record the intentional test moves.
- Separate the deploy checkpoint from the post-deploy CPU/UAT observation so bookkeeping is not blocked on device availability.

**Risk Assessment**  
**MEDIUM** — The gate is comprehensive; two self-imposed checks will fail unless corrected.

## Cross-plan findings

1. **HIGH — Fresh devices joining after kept copies miss historical kept copies.** The first-copy path reads only records and sets its cursor to the last record seq (`app/worker/api.js:69`, `app/src/central/firstCopy.js:278`), while kept copies are introduced only on `/api/changes` in plan 17-03. No plan updates first copy to include kept copies or adjusts the cursor. This affects D-04, D-06, and the promise that every device learns of kept copies; plan 17-14’s two-device walk should add a third-device/later-join scenario.

2. **HIGH — Sync state ownership is split without a complete contract.** Plan 17-08 defines engine `applied`/counts, plan 17-09 reads via `useSyncExternalStore` but calls `repository.applyHeld` directly, and plan 17-12 expects applyHeld to raise `applied.revision`. No plan owns the repository-change subscription or the applyHeld-to-engine bridge. Without both, bar counts, This device lists, and notices go stale.

3. **HIGH — Central idempotency and uniqueness invariants need DB-level backing.** `opKey` is untrusted and unverified against content; `same` outcomes are not logged, allowing false clashes after lost replies; Sheet-code uniqueness and late-copy dedupe rely on separate read-before-write checks with no unique constraints. These are precisely the cases CLASH-01/CLASH-03/SYNC-03 call out.

4. **HIGH — Existing record invariants are not consistently carried into sync.** Device saves and imports refuse Sheet-code changes and enforce parent/recipe resolution (`app/src/store/repository.js:170-185`, `app/src/store/transfer.js:820-863`); plan 17-01’s merge rule and plan 17-06’s pulled-record check do not fully reproduce those rules. Central and device sync can therefore accept records the existing product rules forbid.

5. **MEDIUM — SIGN-04 is narrowed to returning to This device.** Plan 17-11 always navigates to `/this-device`, and plan 17-14 only checks that destination. If “returns the maker to where they were” means the page they were on before the session ran out, the plans need a same-origin return path.

6. **MEDIUM — Verification plans contain internal mismatches.** Plan 17-14’s default walk expects both an auto-sync-visible waiting state and “Nothing to send” after the sync has presumably already run; plan 17-16’s secret regex conflicts with recording a full commit SHA. These should be fixed before execution so a correct implementation does not fail its own acceptance checks.

## Overall risk assessment

**HIGH.** The plans are unusually thorough and many mechanisms are correctly grounded in the existing code: pure decision logic, CAS writes, guarded database upgrades, draft-safe pulls, and explicit deployment gates. The remaining risks are concentrated in protocol correctness and cross-plan ownership: historical kept copies on join, idempotency of `same` outcomes and untrusted op keys, concurrent Sheet-code and kept-copy uniqueness, existing version invariants, and the repository-to-engine state bridge. Those should be resolved at plan level before implementation, because they are difficult to discover after the sync engine and UI are wired together.

---

## Claude Review (claude-fable)

# Phase 17 plan review

**How I checked.** I read the source files the plans name and grepped the sketch 021 boards for the quoted words. I ran no tests. Two things I could not check: the `@cloudflare/vitest-plugin` option for a second D1 binding (17-03), and `16-tools-conform.mjs` beyond its status-item selector.

**Headline.** The architecture is sound. Four protocol defects sit in 17-01, 17-05 and 17-06, the plans marked costly to reverse. Fix them in plan text before execution; the other findings are cheaper.

| # | Defect | Plans | Severity |
|---|---|---|---|
| H1 | A batch clash can store a body that differs from the sent one, and the device is never given it | 17-01, 17-05, 17-06 | HIGH |
| H2 | `applySent` moves the record and its base under an open pen or kept draft | 17-06, 17-12 | HIGH |
| H3 | A stale held incoming is applied after a D-11 restore | 17-01, 17-06, 17-09 | HIGH |
| H4 | An edit to a version and a new batch of it, sent at once, are not guarded or tested at the store | 17-05 | HIGH |

---

## 17-01

**Summary.** Putting the rule in one pure module is the right call. The decision table covers D-01, D-02, D-09, D-11, D-17 and Pitfall 14. The gaps are in what the functions return and in how `decidePulled` treats held state.

**Strengths**
- The move of `canonical`, `sameRecord` and `fingerprint` is safe: they are self-contained at `app/src/domain/firstVersion.js:62-102`, and `repository.js:3` imports `sameRecord` from there, so the re-export keeps it working.
- The parts match the code: `buildChurn` (`batch.js:100`), `buildTasting` (`batch.js:145`), and `completeRecord` rewriting both and stamping `changed` (`batch.js:218-225`). Comparing by part rather than by object is necessary.
- The pin of `UNSAFE_NAMES` against `UNSAFE_KEYS` works under Node: `seedTables.js:8-9` imports only domain modules.

**Concerns**
- **HIGH (H1, origin).** No behaviour line covers a batch where the device changed the tasting, and the store changed the tasting differently and the churn. `mergeBatch` starts from `current` and takes the incoming tasting, so the stored body is the store's churn plus the device's tasting. That is neither the sent body nor the previous one. The outcome is `clash`, and 17-05 and 17-06 treat `clash` as "stored body equals sent body".
- **HIGH (H3, origin).** `decidePulled` has no input for an existing held incoming. Nothing says a held incoming is dropped when a later apply, adopt or skip leaves the base at or above its rev. Trace under 17-06.
- **MEDIUM.** The order puts "no local record: apply" before the guard. 17-06 says "a guarded record is held, never written" and tests "a batch whose version has an open pen is held". For a new batch these disagree. A new record also has no `syncMeta` row to hold an incoming on.
- **LOW.** The `keep` shape is inconsistent: usually `{ why, lock, body }`, but D-17 returns `{ why, lock, tbl: 'versions', id, body }` because the copy belongs to another record.
- **LOW.** `toolarge` at 2,000,000 bytes is unreachable: 17-05 caps the whole request at 1,048,576.
- **LOW.** `merge.js` is copied into `app/worker/`, where `central-scan.test.js:45-51` fails any `DELETE`, `DROP` or `TRUNCATE` word in code. A `delete obj[key]` or a variable named `drop` would fail the Worker suite in 17-05.
- **LOW.** `grep -c "Date" merge.js` must print 0, so a comment containing "Date" fails it.

**Suggestions**
- Add the mixed-clash row and return a flag such as `bodyIsSent`.
- Always return `keep` as `{ tbl, id, why, lock, body }`.
- Give `decidePulled` the held rev and add the rule "drop a held incoming at or below the new base rev".
- State the new-record-under-guard answer once and make 17-06 match.

**Risk: MEDIUM.** The module is easy to test; the risk is that its contract hides two cases the later plans get wrong.

---

## 17-02

**Summary.** A sound, low-risk table of words. The quoted sentences are on the boards.

**Strengths**
- Each quoted State block, Result line and entry sentence appears once in `this-device-page.html`, with the ASCII apostrophe in "Couldn't".
- The offline rule is the board's own: `five-states.html` says that with no connection "Sign in again" and "Couldn't send" cannot be known, so the bar says Offline.

**Concerns**
- **MEDIUM.** Entries name a version by its raw label ("v2 has a batch"). The board reads "Version 2 has a batch". The app has one rule for naming a version, `versionIdentity` (`lineage.js:63-69`), which gives "Version 2 · v2". The plan departs from both and sends it to Mark as a look row.
- **LOW.** No word is planned for a Send now that ends `busy`, `failed` or `signedOut`. For `busy` the State block may say "Up to date" while nothing happened.
- **LOW.** While behind, the spoken line becomes "Update needed · 1 waiting." and changes on every save. Phase 16 said "Update needed." once (`Shell.behind.test.jsx:284`).
- **LOW.** `clockTime` reads local time, so its tests must build their inputs from local dates.

**Suggestions**
- Have `lookAtEntries` (17-06) pass the `versionIdentity` string; this drops one flagged item from Mark's look row.
- Decide the spoken rule while behind: first phrase only, or every count.

**Risk: LOW.**

---

## 17-03

**Summary.** Well scoped. Leaving `records` unaltered is the right reading of the scan. Two gaps: the scan does not cover the new tables, and a device that joins later never receives earlier kept copies.

**Strengths**
- The claims about `api.js` hold: the method gate at `:101`, the `central_meta` read at `:103`, the maker lookup at `:112`, and `ensureSeeded`'s own read at `seed.js:26`. One preamble batch removes real round trips.
- A single counter in `makers.seq` fits how `seed.js:47` already advances it.
- No id appears in a URL, which matters with Workers Logs on (`hosting-repo.test.js:50`).

**Concerns**
- **MEDIUM.** `ownerProblems` only examines strings that name `records` (`central-scan.test.js:64`). A statement on `kept_copies` or `applied_ops` without `maker_id` passes. T-17-06 cites "ownerProblems still passes" as mitigation; for the kept half that is vacuous.
- **MEDIUM (D-06, D-07).** `/api/copy` returns records only (`api.js:66-82`). The first copy stores the last record seq as the cursor (`firstCopy.js:165`, `:278`), and 17-08 pulls after it. A device that joins after a clash never gets that kept row. This includes a browser whose storage Safari evicted. Its To look at list, bar count and Export disagree with the other devices. No plan touches `firstCopy.js`.
- **LOW.** A first copy that runs while another device sends can see a record twice at two seqs and end "Couldn't finish" (`firstCopy.js:157-158`). One page of 200 hides this today.
- **LOW.** `test-setup.js:5` migrates `env.DB` only, so the old-shape trial depends on the unverified second binding.

**Suggestions**
- Extend the scan's table list in this plan, with a planted-breach test.
- For late joiners, have the first run after a first copy pull from 0. Records adopt or skip, and kept rows land.

**Risk: LOW to MEDIUM.**

---

## 17-04

**Summary.** A faithful repeat of the Phase 16 pattern for a new store, with fake-indexeddb and browser trials.

**Strengths**
- The guarded creates follow `db.js:85-90`; the pin to move is where the plan says (`first-copy.test.js:121`).
- 974f6b69 exists and is a docs commit, so its `app/` is the shipped Phase 16 app.
- Keeping `STORE_SCHEMA_VERSION` at 9 is right: `transfer.js:698-703` refuses any lower number, so raising it would orphan the export Mark already holds.

**Concerns**
- **LOW.** `makeOldBuild` deletes `SPRINKLES_CENTRAL` (`16-first-copy-walk.mjs:388-389`). The copy must invert that or the old profile is not a joined device.
- **LOW.** The verify builds into `${TMPDIR}/sprinkles-17/dist-central`, the same path 17-14 and 17-15 use (see 17-15).

**Suggestions**
- Assert in the walk that the old profile holds a `syncState` row before Update is pressed.

**Risk: LOW.**

---

## 17-05

**Summary.** The centre of the phase. The op log, the seq counter and the kept rows are well designed. As written, the CAS guards only a record's own rev, and the answer omits a body the device needs.

**Strengths**
- The copies are justified: `stagedWorkerFiles` stages `app/worker/` only (`deploy-checks.mjs:272-277`).
- A content-addressed `opKey` needs no device state. I traced identical sends from two devices and a repeat after the record moved; both resolve correctly.
- Kept ids derived from `opKey` make a retried batch idempotent.
- Body checks before any D1 call keep refused requests cheap.

**Concerns**
- **HIGH (H4).** The write batch does not guard the lock. Two sends in parallel, each with its own read batch:
  - A edits version V; it reads V unlocked.
  - B creates a batch from V; it reads V at V0 with `madeFrom` equal.
  - If B's write lands first and then A's CAS on V's rev succeeds, V is locked by a batch made from V0 but holds V1.
  - In the other order the batch lands on V1 with no restore.
  - Either way D-11 and CLASH-03 are violated, and the op row read-back does not catch it. A missed CAS on a D-11 restore is also undetected: the batch commits with a kept row and no restore.
  - The roadmap requires this test ("a batch and an edit made at once on two devices", research Pitfall 11). Task 3 tests only two sends for one record and two creates of one id.
- **HIGH (H1).** The answer carries `body` "only for merged and late". For the mixed batch clash in 17-01 the stored body differs from the sent one and is not returned.
- **MEDIUM.** The retry trigger is a string match on the D1 error naming the NOT NULL constraint. If the text differs in production, a normal race becomes a 500.
- **MEDIUM.** The size limits do not fit together. One change over 1 MiB gets a request-level 413, which `client.js:43` reads as `failed`. The run retries it at every event, with no unsent note. A batch carries `body`, `base` and `madeFrom.body`, so the cap is nearer a third of that per record.
- **LOW.** `grep -i -E "DELETE|..."` over `changes.js` is not comment-aware; a comment such as "Clear deletes nothing" fails it.
- **LOW.** No Origin check (A14). It is one comparison and removes the accepted risk.
- **LOW.** Task 2 has about 20 behaviours and the plan is estimated at 95k tokens.

**Suggestions**
- Guard the predicates in the write. Give a version update `AND NOT EXISTS` for a batch or child of it. Make a batch create and a D-11 restore conditional on the version's rev, each with a read-back row that fails the batch.
- Add both `Promise.all` orders of edit and batch to Task 3.
- Return `body` whenever the stored body differs from the sent one.
- Retry on any constraint failure of the write batch.
- Make the device refuse a lone oversized change locally with an unsent note.

**Risk: HIGH** until H4 and H1 are fixed. Kept rows and op rows written by a wrong rule cannot be removed: the scan forbids deletes.

---

## 17-06

**Summary.** The right seam and the right transaction pattern. Three of its rules produce wrong device state.

**Strengths**
- The guard includes kept drafts as well as open pens. This is required: the restore deletes a draft that "no longer fits" (`useKeptDraft.js:322-377`).
- `recordProblems` reuses the import validators.
- D-15 needs no new write path: `importAll` (`repository.js:420-463`) already leaves records that differ from their base, and `countWaiting` (`waiting.js:25-32`) counts them.
- An optional `keptCopies` key passes `validateStoreFile`, which has no unknown-key check (`transfer.js:686-735`).

**Concerns**
- **HIGH (H2).** `applySent` sets the base, and for merged and late the local record, with no guard. Scenario:
  1. On B the maker saves a churn correction, then opens the tasting pen. The run fires one second after the save (17-13).
  2. The answer is `merged` with A's tasting. The base and the local batch move under the open pen.
  3. The pen's Save calls `completeRecord`, which rewrites both blocks from pen state (`batch.js:218-225`).
  4. The send now carries the current `baseRev`, so the store applies it as a plain save. A's tasting is overwritten with no kept copy and no notice.
  - Holding a pulled change keeps the base old so that such a Save becomes a clash (D-10). `applySent` breaks that. The replaced record can also make a kept draft a misfit, which the restore deletes.
- **HIGH (H3).** D-11 with A's edit at the store first:
  1. B's run pulls V at rev 2 (V1). It is held because a waiting batch was made from V.
  2. B sends the batch. The store restores V to V0 at rev 3.
  3. The second pull brings V at rev 3 with a body equal to local. The action is adopt, which "writes the base only", so the held V1 stays.
  4. `applyHeld` finds V unguarded and equal to its base, and applies V1.
  5. B now shows A's edit with base rev 2 while the store holds V0 at rev 3. Nothing is waiting and the cursor is past it, so it never heals.
  - The 17-08 ladder would probably catch this, but the fix belongs here.
- **HIGH (H1).** "applied, same and clash set the base to the sent body". For the mixed batch clash the base is then wrong at the right rev. The second pull skips it ("incoming rev at or below base rev"). B's next Correct is a plain save that reverts A's churn silently.
- **MEDIUM.** False clash with the maker's own save: A sends X, the reply is lost and the run ends, the maker edits to Y. The next pull holds X (local is waiting). The send of Y with the old `baseRev` clashes, and X is kept as "Changed on two devices". Pull-before-push covers the lost reply only when the record was not edited again.
- **MEDIUM.** A refused record "is sent again at each run". A refusal the maker cannot fix, such as a Sheet code clash, means every run posts it for good and the count never clears.
- **MEDIUM-LOW.** `recordProblems` checks shape, not references. If a parent version is set aside, its child and batches still apply. The device's Export then fails its own import: `importStore` refuses a version whose parent is absent (`transfer.js:844-851`). `wholeCopyProblems` does check references (`firstCopy.js:83-96`).
- **LOW.** A clear answered `cleared: false` for an unknown id leaves `clearPending` set and resent forever.

**Suggestions**
- Give `applySent` the `openPens` set. For a guarded record, store the answer as a held incoming and leave base and local alone.
- Drop a held incoming whenever the base reaches its rev; make `applyHeld` require a held rev above the base rev.
- Treat any answer whose body differs from the sent one like `merged`.
- Remember the last sent body per `syncMeta` row. When a pulled incoming equals it, rebase and keep the local edit waiting.
- Do not resend a refused record until its body or the build changes.
- Add reference checks to the pulled-record checks.

**Risk: HIGH** as written. Each fix is one rule and one test.

---

## 17-07

**Summary.** A clean extension of the one network module. The remaining risk is drift between the fake and the Worker outside `decideChange`.

**Strengths**
- `send(path, init)` satisfies `clientProblems`: still one `transport(` call with first argument `path`, and each `send(` first argument a literal `/api/` path (`hosting-repo.test.js:106-121`).
- Reading 503 as `updating` only with the JSON body is correct; today any 503 reads so (`client.js:42`), and an Error 1102 page is not that.
- POSTs bypass the service worker: `api` is in `NOT_APP_FIRST_PARTS` (`sw/routes.js:10`).

**Concerns**
- **MEDIUM.** The fake computes `links` and stores "the same lookups changes.js makes". The lock, the D-11 restore and the D-17 dedupe all live in `links`, so a fake that reimplements them can drift. Eight contract cases do not cover them.
- **LOW.** 413, 415 and 400 all read as `failed`, so the run retries a request that can never succeed.
- **LOW.** A5 (a POST after a run-out sign-in comes back opaque) stays unobserved; 17-14 gives it a device row.

**Suggestions**
- Export a pure `linksFor(rows, earlierChanges, change)` from `merge.js` and call it from both.
- Add a `rejected` kind for 4xx request-level refusals so the run stops at once.

**Risk: MEDIUM.**

---

## 17-08

**Summary.** The run order is right: pull, retry set-aside, send, pull again, with the cursor never moved by a send. Three mechanics are underspecified.

**Strengths**
- Injected `now`, `sleep`, `locks` and `channel` make the run testable without timers.
- `newWork` excludes bodies sent or refused in the run, which stops the obvious loop.

**Concerns**
- **MEDIUM.** "Sending only after 500 ms" needs something to notify subscribers at 500 ms. The plan forbids `setTimeout` outside the tries' sleep, and its test only reads `getState` with a fake `now`. In React nothing re-renders, so the bar never shows Sending. `getState` must also return a stable object for `useSyncExternalStore`; `newBuild.js:25-38` freezes and replaces its snapshot for this reason.
- **MEDIUM.** `recordSyncOutcome` "calls changed()". The signal is defined as raised for record stores only (`repository.js:90-96`). 17-13 debounces a run on every store change, so a `changed()` that lands after `running` flips false makes a run every second.
- **MEDIUM.** Nothing says the engine recounts `lookAt` and `waiting` between runs. 17-11 needs the bar's count to drop when Clear is pressed.
- **MEDIUM.** The ladder lacks the cases behind H1, H2 and H3, the lost-reply-then-edit case, and a device that joins after a kept row exists.
- **LOW.** The lease puts a second row in `syncState`. Phase 16 walks assert exactly one (`16-first-copy-walk.mjs:229`). It only applies on plain-http origins.
- **LOW.** Offline gets three tries per run, so each offline save triggers three failing requests; research recommended one.

**Suggestions**
- Allow one display timer and say so in the prohibition.
- Do not call `changed()` for `syncState` writes; notify through the engine's own listeners.
- Subscribe the engine to the store change signal for its counts, outside a run.
- Add the five ladder scenarios above.

**Risk: MEDIUM.**

---

## 17-09

**Summary.** Small and well shaped. The pen registry is the missing half of the guard.

**Strengths**
- An untouched pen has no draft yet, so the in-memory registry is needed.
- Keeping `sync: null` in the no-provider value keeps every default build as before (`deviceStateContext.js:13`).

**Concerns**
- **MEDIUM.** `applyHeld` on pen close is the trigger for H3 and has no rev check.
- **LOW.** The prohibition says no ui module but `DeviceState.jsx` imports central; `FirstCopyPanel.jsx:15-16` does too. The grep excludes it, so the text is wrong, not the gate.
- **LOW.** The engine's snapshot must be referentially stable (see 17-08).

**Suggestions**
- Correct the prohibition's wording.
- Test the trace: a held version, a newer adopt, then pen close; the adopt's body must stand.

**Risk: LOW to MEDIUM.**

---

## 17-10

**Summary.** The right change to the Shell. One instruction contradicts the existing tests.

**Strengths**
- Raising `storeRevision` re-reads exactly the list pages: `PrintSheet.jsx:28`, `IngredientsPlace.jsx:115`, `NotebookPlace.jsx:29`, `SheetCodeSearch.jsx:47`, `RecipeList.jsx:29`. The recipe page does not read it, so an open pen is not disturbed.
- `grep -c touch-min` is 12 at HEAD, as the plan says.

**Concerns**
- **MEDIUM.** Task 1 says "keep every existing assertion" in `Shell.behind.test.jsx`. Three assert the behaviour this plan removes:
  - `:226`: at 723 the item does not stand.
  - `:250-258`: a device not behind has no item, an empty region, and tools of exactly Search, Import, Export.
  - `:393`: "no status item".
- **MEDIUM-LOW.** `navigator.onLine` read in render is not reactive. No plan adds an `offline` listener; 17-13 lists online, visibilitychange and pageshow. The bar reads Offline only after a run fails.
- **LOW.** Today a region line "stands while its state holds" (`Shell.jsx:658-675`). The plan does not say what stands when `spokenLine` answers null; a stale "3 changes waiting." could stay readable.

**Suggestions**
- Name the three assertions as moved on purpose, as 17-04 does for its pins.
- Subscribe to `online` and `offline` here.
- State that a null answer clears the status span.

**Risk: MEDIUM.**

---

## 17-11

**Summary.** A faithful build of R4_Page. It reuses the sign-in round trip. It is also the first build that can send.

**Strengths**
- `signIn` mirrors `FirstCopyPanel.jsx:180-193`: ask `/api/state` first, stay if offline, leave with the marker if signed out.
- Moving `withSignin` and `dropSignin` out keeps the importer rule intact (`hosting-repo.test.js:272-275`).
- Flushing kept drafts before leaving matches Update's discipline.

**Concerns**
- **MEDIUM.** The deploy note calls this build safe because CLASH-01 to CLASH-03 and SYNC-06 are in. With H1 to H4 open that is not yet true.
- **LOW.** Send now in a tab where another tab holds the lock ends `busy` with nothing planned to say.
- **LOW.** The Phase 16 page tests at `ThisDevicePage.test.jsx:107-155` assert "no button"; the plan does not say they are rewritten.
- **LOW.** The D-18 gate diffs `PrivacyPage.jsx` against 974f6b69. The open request-log policy row, if built during the phase, fails it for an unrelated reason.

**Suggestions**
- Gate "safe to deploy" on the ladder scenarios added for H1 to H4.
- Scope the D-18 gate to commits whose message carries the phase.

**Risk: MEDIUM.**

---

## 17-12

**Summary.** The notice hook and the remount key are a reasonable minimal mechanism. Two gaps.

**Strengths**
- Reusing `announcePageStatus` and the anchor outside the keyed page means the notice survives the remount (`router.jsx:64-72`, `:112-115`).
- The edit route registers while mounted, which fits: it is an open form before any ink.

**Concerns**
- **MEDIUM.** Rename is not a pen. `derivePenState` knows plan, record and amend only (`penDraft.js:148-159`); the Rename form's state is local to `RecipeBand.jsx:19`. With Rename open and half typed, a pulled change to that recipe remounts the page and the typed name is lost.
- **MEDIUM.** No notice exists for the H2 path. A merged or late answer that changes the record under a pen is not in `heldRecipeIds`, so the maker is told nothing.
- **LOW.** A remount drops focus to the body. The plan does not say where focus goes after "Updated from another device.".

**Suggestions**
- Have `RecipeBand` report its open state into the same registry, or raise the page revision only when Rename is closed.
- Once `applySent` holds guarded answers, add them to `heldRecipeIds`.
- State the focus target after a refresh.

**Risk: MEDIUM.**

---

## 17-13

**Summary.** The event set matches decision 7, and wiring it last is the right gate. Two request-count issues and one loop hazard.

**Strengths**
- The listener pattern already exists and is removed cleanly in `newBuild.js:183-195`.
- Suppressing the debounce during a run and following only `newWork` is the right shape.

**Concerns**
- **MEDIUM.** Every open now sends two API requests side by side: `checkOnOpen` (`DeviceState.jsx:30-48`) and the open run. The run's first GET gets the same 426, so the check is redundant. The first API request on a cold Worker is the expensive one (`worker-cpu-over-10ms.md`, 14:33 entry), and D-14 asks for less work there.
- **MEDIUM.** The loop hazard from 17-08 lands here. The behaviour list has no test that a finished run with nothing new causes no further request.
- **LOW.** On wake, `online` and `visibilitychange` arrive together; the coalesce rule turns that into two full runs.

**Suggestions**
- On a joined device, drop `checkOnOpen` and let the run set `behind`.
- Add the test: after one run, advance fake time ten seconds; the fake's request list is unchanged.
- Coalesce a re-run only when a store change happened during the run.

**Risk: MEDIUM.**

---

## 17-14

**Summary.** The right closing walk: the real Worker, a local D1, two contexts, both engines, and rows walked before they reach Mark. One technique conflicts with an earlier finding.

**Strengths**
- `16-row-check.mjs` does take a file argument (`:14`), so the rows gate is real.
- No iPhone row, consistent with deferred phone work; DEVICE-01 stays in Phase 18.

**Concerns**
- **MEDIUM.** `--clash` and `--offline` use `context.setOffline`. Both earlier walks record that it is never used because it breaks every navigation in WebKit (`15-offline-walk.mjs:10`, `16-first-copy-walk.mjs:8`). Stopping the shared server takes both contexts offline, which `--pens` and `--offline` do not want.
- **MEDIUM.** No mode covers the roadmap's own race (an edit and a batch at once), a device joining after a clash, or importing a file older than the store.
- **LOW.** `--set-aside` opens the D1 file with Miniflare. The Phase 16 walk already runs `wrangler d1 execute --local` after stopping the server (`16-first-copy-walk.mjs:654-659`). The planted row must take the next seq and advance the counter, and the fix must take a new seq, or the device never sees it.
- **LOW.** 90k tokens across eleven modes.

**Suggestions**
- Make a device offline by aborting `/api/` requests with `context.route`.
- Add `--race`, `--late-join` and an older-file case to `--import`.

**Risk: MEDIUM.**

---

## 17-15

**Summary.** The correct acceptance method, reusing a script that works. Two practical issues.

**Strengths**
- The method is proven: `16-behind-conform.mjs` compares one measuring function over board and app (`:61-173`) with a selftest (`:392-404`).

**Concerns**
- **MEDIUM.** 17-14 and 17-15 share wave 9, and both verify commands build with `--emptyOutDir` into `${TMPDIR}/sprinkles-17/dist-central`. Run in parallel, one empties the folder the other is serving. The earlier walks warn about shared scratch folders (`16-first-copy-walk.mjs:11-12`).
- **LOW.** `setOffline` again.
- **LOW.** "n at least 60" is weak for five boards in two engines; the Phase 16 behind check alone counted 1294. A script that measures one cell per board passes.
- **LOW.** "Last sent HH:MM" and "Checked HH:MM" differ from the boards' sample times; the plan does not say how those words are compared.

**Suggestions**
- Give each plan its own scratch folder.
- Require a named PASS line for each board cell, as the board check's coverage lines do.
- Compare time-bearing strings by pattern.

**Risk: LOW to MEDIUM.**

---

## 17-16

**Summary.** A sound closing plan with the right order: check, deploy from main, measure, hand over. One flagged assumption is wrong and one measurement may be unavailable.

**Strengths**
- Adding `/api/changes` to the outside check is one line in the list at `deploy-checks.mjs:151`.
- Reading the remote back by table name only keeps the public repository clean.
- Re-running the check when app files changed since the recorded commit repeats a rule that worked in 16-15.

**Concerns**
- **MEDIUM.** The assumption that `16-behind-conform.mjs` still passes is wrong. Lines 330-331 assert that a joined device not behind shows no status item and an empty region. 17-10 makes both false, so `17-check.sh` fails on that step if it runs Phase 16's steps unchanged.
- **MEDIUM-LOW.** CPU "split by path" through the read-only MCP is probably not available. The Phase 16 debug record says the log query needs a write scope that is not granted (`worker-cpu-over-10ms.md`, 14:56 entry). Only per-minute maxima can be read.
- **LOW.** The phase deploys only at wave 10, so the first run on Mark's devices sends everything saved since the first copy in one go.

**Suggestions**
- List the Phase 16 steps that change, with the plan that moved each.
- Plan the CPU reading as per-minute maxima plus Mark's Events list for the first data requests.
- Tell Mark in the announcement that the first open sends what has waited since 14 December.

**Risk: MEDIUM.**

---

## Overall

**Does the set reach the phase goal?** Yes on structure: one pure rule, a compare-and-swap store with an op log, content-derived waiting, events wired last, a two-device ladder, and board conformance. Every requirement id has a plan and a test.

**What blocks it.** H1 to H4. Each is a missing rule in 17-01, 17-05 or 17-06, not a missing plan.

**Why HIGH despite low odds.** With one maker and two devices each case is uncommon. But H1 and H2 lose a change silently, which CLASH-02 forbids. H3 leaves a device wrong for good. H4 is the roadmap's named test.

**Next tier, each cheap to fix now:**
- kept copies for late joiners (17-03)
- the scan's table coverage (17-03)
- the self-triggering run (17-08, 17-13)
- the Sending timer (17-08)
- the contradicted test instruction (17-10)
- Rename (17-12)
- `setOffline` (17-14, 17-15)
- the shared scratch folder (17-14, 17-15)
- the Phase 16 check that will fail (17-16)

**Open questions I could not settle from the repo:**
- Whether the plugin accepts a second D1 binding beside `configPath`.
- Whether a kept amend draft survives a merged batch (`draftMatchesVersion` not read).
- What a device does after a D1 Time Travel restore, when its cursor and revs are ahead of the store.

**Overall risk: MEDIUM-HIGH as written; MEDIUM once H1 to H4 are fixed in plan text and the ladder covers them.**

---

## Consensus Summary

Written from Bishop's verdict tables and cluster list, not from the reviews. Severities are Bishop's, not the reviewers': the reviewers rated about 120 concerns HIGH between them (the count in each verdict table's header) and Bishop confirmed 10 distinct HIGH findings. Bishop scored every HIGH and MEDIUM concern in all eight reviews: 160 confirmed rows, grouped into 89 distinct findings (10 HIGH, 43 MEDIUM, 36 LOW). Partial and refuted rows are not in the lists below; they are in the verdict tables under Verification coverage.

Not checked: the reviewers' LOW concerns (counted only); anything on a device or in a browser (no Phase 17 screen exists yet); D1 behaviour under two real concurrent requests (reasoned from the plan text). One finding, K01, was reproduced by a probe.

### Agreed Strengths

Bishop did not verify strengths. The reviews agree that the plans put the merge rule in one pure module shared by the Worker, the device and the fake; that the deploy gate keeps a sending build back until the clash rules are in; and that the test ladder is laid out rung by rung.

### Agreed Concerns

Confirmed findings that two or more lanes raised.

**HIGH**
- **K05 (HIGH; 17-01)** decidePulled applies a record the device lacks before it checks the guard. Lanes: carbon, fable.
- **K07 (HIGH; 17-01, 17-05, 17-06)** Batch part clash: store keeps its other part, device never gets the stored body. Lanes: astra63, neon, fable.
- **K14 (HIGH; 17-03)** A device that joins later never receives older kept copies. Lanes: astra63, carbon, deepseek, fable.
- **K22 (HIGH; 17-05)** Write batch guards only the sent record's rev (edit and batch, child or code can both commit). Lanes: astra63, neon, fable.
- **K28 (HIGH; 17-06, 17-12)** applySent replaces the record with no pen guard (merged answer under an open pen). Lanes: astra63, fable.
- **K29 (HIGH; 17-06, 17-09)** Held incoming not dropped and applyHeld skips the waiting-batch and rev checks (D-11 restore undone). Lanes: astra63, carbon, neon, fable.
- **K41 (HIGH; 17-08, 17-13)** newWork stays true after a failed run, so the provider loops. Lanes: astra63, carbon.
- **K48 (HIGH; 17-08, 17-09)** Provider calls repository.applyHeld directly, so the applied revision never rises. Lanes: astra63, carbon, neon, deepseek.
- **K52 (HIGH; 17-10)** Under 724 the item is put in .shell__lead; the board has it in .shell__tools. Lanes: carbon, neon, ergo.

**MEDIUM**
- **K02 (MEDIUM; 17-01, 17-06)** A version's own Sheet code can change through sync (store and pull check other ids only). Lanes: astra63, neon, deepseek, ergo.
- **K06 (MEDIUM; 17-01)** madeFrom never validated before a D-11 restore or D-17 kept copy writes it. Lanes: carbon, neon.
- **K09 (MEDIUM; 17-02)** Failed run with nothing waiting reads "Couldn't send 0 changes". Lanes: astra63, carbon, neon.
- **K10 (MEDIUM; 17-02, 17-16)** Undrawn entry words reach Mark's look row only after the deploy. Lanes: deepseek, ergo.
- **K15 (MEDIUM; 17-03)** central-scan ownerProblems scans records statements only. Lanes: carbon, neon.
- **K19 (MEDIUM; 17-04)** Upgrade walk deep-equal fails once the new build syncs on open. Lanes: astra63, carbon.
- **K23 (MEDIUM; 17-05)** D-11 restore CAS has no read-back, a miss does not roll the send back. Lanes: astra63, carbon, ergo, neon.
- **K30 (MEDIUM; 17-06)** retrySetAside applies with no pen or waiting guard. Lanes: astra63, carbon.
- **K32 (MEDIUM; 17-06)** recordProblems on pull leaves out the parent and recipe reference gates. Lanes: astra63, deepseek, fable.
- **K33 (MEDIUM; 17-06)** Export change breaks export-shape tests outside the file list. Lanes: astra63, neon.
- **K34 (MEDIUM; 17-01, 17-06, 17-08)** Lost reply then another edit of the record: false clash with the maker's own save. Lanes: glm, fable.
- **K38 (MEDIUM; 17-07)** Chaos wrapper cannot make delivered-twice or reordered sends. Lanes: astra63, neon.
- **K39 (MEDIUM; 17-01, 17-05, 17-07)** Shared contract holds shape cases only; the fake computes links itself and can drift. Lanes: astra63, qwen, deepseek, fable.
- **K43 (MEDIUM; 17-08)** Sending at 500 ms has nothing to notify subscribers (timer forbidden). Lanes: astra63, ergo, fable.
- **K51 (MEDIUM; 17-10)** "Keep every existing assertion" in Shell.behind.test.jsx cannot hold. Lanes: astra63, carbon, neon, fable, glm.
- **K53 (MEDIUM; 17-10, 17-15)** No second phrase under 724 drops the count from the link's name. Lanes: astra63, ergo, carbon, neon.
- **K55 (MEDIUM; 17-10, 17-13)** Nothing redraws the bar when the connection drops (no offline listener). Lanes: astra63, carbon, neon, deepseek, fable.
- **K56 (MEDIUM; 17-10)** .shell__lead rule in the 723.98 block fails shell.test.js, not in the file list. Lanes: carbon, neon.
- **K57 (MEDIUM; 17-11)** Sign in again leaves without checking the draft flush succeeded. Lanes: astra63, carbon.
- **K59 (MEDIUM; 17-02, 17-11, 17-15)** Focus and announcement after Send now (and focus after Clear) not planned. Lanes: astra63, carbon, neon, ergo.
- **K61 (MEDIUM; 17-11)** Shell.behind.test.jsx:400,431 fail once Send now renders, not in 17-11 files. Lanes: carbon, neon.
- **K64 (MEDIUM; 17-12)** Rename is not a pen, a pull remounts the page and drops typed text. Lanes: astra63, carbon, neon, fable.
- **K67 (MEDIUM; 17-12)** PageStatus in EditRoute makes a second .page-status. Lanes: carbon, neon.
- **K70 (MEDIUM; 17-13)** run('open') on mount breaks Shell.behind tests not in 17-13 files. Lanes: carbon, neon.
- **K72 (MEDIUM; 17-14)** startServer wipes the local D1 on restart (set-aside mode). Lanes: astra63, carbon, ergo.
- **K73 (MEDIUM; 17-14)** Default walk truth ("Sent 1 change.") is not what its task checks. Lanes: astra63, deepseek.
- **K76 (MEDIUM; 17-08, 17-14)** Two-tab and lock behaviour not measured in a real browser or on the iPad. Lanes: astra63, qwen.
- **K79 (MEDIUM; 17-14)** Walk relies on context.setOffline, which the earlier walks refuse. Lanes: ergo, fable.
- **K82 (MEDIUM; 17-14, 17-15)** 17-14 and 17-15 share wave 9: 17-15 reads the walk 17-14 writes, both empty one scratch folder. Lanes: astra63, neon, fable.

**LOW**
- **K03 (LOW; 17-01)** Parent fields and createdAt of a stored version not held fixed at the store. Lanes: ergo, deepseek.
- **K25 (LOW; 17-05)** Race retry keyed on D1's error text, production wording untested. Lanes: qwen, glm.
- **K26 (LOW; 17-05)** Clear of an unknown or cleared id still steps makers.seq. Lanes: carbon, neon.
- **K44 (LOW; 17-08)** getState not required to return a stable snapshot. Lanes: deepseek, fable.
- **K47 (LOW; 17-06, 17-11)** To look at order is not the board's; notes have no seq. Lanes: astra63, ergo.
- **K54 (LOW; 17-10)** Header is not 68 at 320 for the longest phrases (board 112). Lanes: astra63, ergo, neon.
- **K71 (LOW; 17-13)** Open check and open run both go out on every open. Lanes: carbon, fable, neon.
- **K74 (LOW; 17-14, 17-15)** "1 change waiting" gone after the 1 s auto-send before it can be measured. Lanes: astra63, deepseek.
- **K77 (LOW; 17-14)** Recount reading (research A4, 100 ms, iPad) not acted on. Lanes: deepseek, astra63.
- **K87 (LOW; 17-16)** 32-hex secret grep fails on a full commit hash in the record. Lanes: qwen, deepseek.

### Single-lane confirmed findings

**HIGH**
- **K01 (HIGH; 17-01)** Save-over on a version with a child not refused on the device (CLASH-03 child half). Lanes: astra63.

**MEDIUM**
- **K11 (MEDIUM; 17-02, 17-10, 17-13)** "Up to date." said after every ordinary save (1 s debounce). Lanes: carbon.
- **K12 (MEDIUM; 17-02)** Send now variant picked from raw waiting does not match the board state by state. Lanes: ergo.
- **K21 (MEDIUM; 17-04, 17-16)** Phase 16 gate scripts pin database version 11 and 'no status item', in no file list. Lanes: ergo.
- **K31 (MEDIUM; 17-06)** Unsent note never removed when the record later sends. Lanes: carbon.
- **K35 (MEDIUM; 17-08)** Lost reply then a local revert is undone by the next pull. Lanes: astra63.
- **K36 (MEDIUM; 17-08)** Second save while a merged answer is in flight sends the old other part back. Lanes: astra63.
- **K40 (MEDIUM; 17-07)** Nothing owns the envelope check of /api/changes answers. Lanes: astra63.
- **K49 (MEDIUM; 17-12)** A run that only holds raises no revision, pen notice never said. Lanes: astra63.
- **K50 (MEDIUM; 17-06, 17-09, 17-12, 17-13)** Open-pen guard is per tab; a pull in another tab can land under a pen. Lanes: ergo.
- **K60 (MEDIUM; 17-11)** Foot policy link 32px gap cannot be drawn by the library. Lanes: carbon.
- **K62 (MEDIUM; 17-11)** Entry list 640 wide at every width, overflows below 724. Lanes: neon.
- **K63 (MEDIUM; 17-11, 17-13)** Deploy note calls the first sending build safe while the clash holes are open. Lanes: fable.
- **K84 (MEDIUM; 17-15)** Bar from 724 to 1099 not compared with its board. Lanes: astra63.
- **K86 (MEDIUM; 17-15)** Board draws a Sign-in section with Sign out that Phase 17 does not build. Lanes: carbon.

**LOW**
- **K04 (LOW; 17-01)** Store accepts a new version without checking its recipe or parent exists. Lanes: deepseek.
- **K08 (LOW; 17-02)** Precedence test rows contradict the offline exception. Lanes: astra63.
- **K13 (LOW; 17-02)** Entry words use the raw label ("v2") not "Version 2". Lanes: fable.
- **K16 (LOW; 17-03)** Rejecting D1 mock has no batch(), test passes on a TypeError. Lanes: neon.
- **K17 (LOW; 17-03, 17-16)** /api/changes deployable from wave 1 but the outside check gains it only in 17-16. Lanes: deepseek.
- **K18 (LOW; 17-05)** 17-05 changes Allow on /api/changes; 17-03's test file not listed. Lanes: astra63.
- **K20 (LOW; 17-04)** Store-list and length pins in db-upgrade-11.test.js left failing. Lanes: astra63.
- **K24 (LOW; 17-05)** "same" outcome not logged, a repeat is decided again as a clash. Lanes: ergo.
- **K27 (LOW; 17-05)** Cap of 50 changes or 100 clears passes D1's 100 bound parameters. Lanes: carbon.
- **K37 (LOW; 17-06)** A refused record the maker cannot fix is sent again at every run. Lanes: fable.
- **K42 (LOW; 17-08)** Two devices cannot be made by two database names. Lanes: astra63.
- **K45 (LOW; 17-08)** "A version and its batches in one chunk" cannot hold with a cap of 10. Lanes: neon.
- **K46 (LOW; 17-08)** Result count on a partly refused send not pinned. Lanes: ergo.
- **K58 (LOW; 17-11)** withSignin cannot move without partsOf. Lanes: astra63.
- **K65 (LOW; 17-12)** Sibling version applied while a pen is open not shown after the pen closes. Lanes: astra63.
- **K66 (LOW; 17-12)** A Clear arriving from another device reads as a new clash. Lanes: astra63.
- **K68 (LOW; 17-12)** Change held for a kept draft with no pen open is never announced. Lanes: carbon.
- **K69 (LOW; 17-12)** Clash notice for the device's own winning Save comes only from the second pull. Lanes: deepseek.
- **K75 (LOW; 17-14)** Print check does not say DOM or print medium. Lanes: astra63.
- **K78 (LOW; 17-14)** Pen walk covers Cancel only. Lanes: astra63.
- **K80 (LOW; 17-14)** Fixing the record in D1 needs a new seq past the cursor, plan does not say. Lanes: ergo.
- **K81 (LOW; 17-14)** --set-aside depends on where the entry keeps its SQLite file. Lanes: glm.
- **K83 (LOW; 17-15)** Conform script rebuilds the walk's state set-up instead of sharing it. Lanes: deepseek.
- **K85 (LOW; 17-15)** Conformance list leaves out 723, 507 and 320. Lanes: ergo.
- **K88 (LOW; 17-16)** Outside target breaks deploy.test.mjs, not in the file list. Lanes: astra63.
- **K89 (LOW; 17-16)** Deploy gate asks for a MIGRATE line deploy.mjs never prints. Lanes: carbon.

### Divergent Views

Concerns a reviewer rated HIGH or MEDIUM that Bishop refuted:

- **opencode-astra** X53 (17-13, reviewer's MEDIUM): The open-time check runs beside a run with no stop when the device is behind.
- **opencode-carbon** C31 (17-03, reviewer's MEDIUM): UNION ALL ... ORDER BY seq LIMIT reads every row of both tables.
- **opencode-carbon** C47 (17-11, reviewer's MEDIUM): The Result line would show on arrival, from the open run.
- **opencode-neon** N16 (17-07, reviewer's MEDIUM): fake-central.test.js runs five hardcoded cases, and the three runners must be told to send body and contentType.
- **opencode-neon** N17 (17-07, reviewer's MEDIUM): send may drop or overwrite X-Sprinkles-Data-Version when it takes extra headers.
- **opencode-neon** N37 (17-12, reviewer's MEDIUM): The Save-after-held-change and Cancel paths may miss their notices.
- **opencode-neon** N41 (17-14, reviewer's MEDIUM): The --signin walk should say it navigates back after the restart.
- **opencode-ergo** E9 (17-05, reviewer's HIGH): 'Before any D1 call' contradicts the pipeline, which reads central_meta before the route handler.
- **opencode-ergo** E16 (17-08, reviewer's HIGH): A per-record refusal must set failed so the bar says Couldn't send.
- **opencode-deepseek** DS3 (17-01, reviewer's MEDIUM): decideChange returns one keep and an optional restore and the plan does not define a result shape for a D-11 change that writes several records.
- **opencode-deepseek** DS29 (17-12, reviewer's HIGH): Held state is a per-run list, so a later run makes the page forget it holds a change; it should be persistent.
- **opencode-deepseek** DS32 (17-13, reviewer's MEDIUM): The channel message is contradictory: 17-08 posts { type: 'ran' }, 17-13 says it carries the applied lists.

## Verification coverage

Bishop's verdict table for each lane, then the cluster list.

### opencode-astra

#### Verdict on lane astra63 (gsd-review-opencode-astra.md), Phase 17 plans

Checked by Bishop on the repo at fd079163 (no difference under app/ from 974f6b69). Read-only; one in-memory probe run from the scratch folder and removed.

**Counts:** 65 HIGH or MEDIUM concerns after merging (the review holds 32 HIGH and 36 MEDIUM; three pairs are one point each: X8, X32, X36). Confirmed 45, partial 19, refuted 1. LOW concerns counted and not checked: 1. Unchecked HIGH or MEDIUM: 0.

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|---|---|---|---|---|---|---|
| X1 | 17-01 | HIGH | The pull table applies a new record before it looks at the pen guard, so a new batch or child lands under an open pen. | partial | .planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:199-205,209 has that order; app/src/ui/useVersionPen.js:270-273 keeps the pen open with its ink and says why when the store refuses for a batch, and holding the batch would only postpone the same lock at the store. Not checked: the child half is X3. | LOW |
| X2 | 17-01 | HIGH | Adopt is decided before skip, so a stale lower revision with an equal body can move the base back and hide a local revert. | partial | .planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:200-201 has that order; .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:24 runs pages one after another under a lock, so a stale page needs two runs at once (the no-lock fallback only). | LOW |
| X3 | 17-01 | HIGH | The device does not enforce the child half of CLASH-03 on the regular save-over. | confirmed | app/src/store/repository.js:26-36 checks batches only and app/src/ui/RecipePage.jsx:373 offers save-over when there is no batch; I ran it: firstVersionRefusal answered has-child for standard-base-v1 and saveVersion with expected saved it. No plan touches this path, so every such save is sent, answered late (.planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:155) and put back by applySent (.planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:147). | HIGH |
| X4 | 17-01 | MEDIUM | The store rule checks a Sheet code held by another id but not a changed code on the same id. | confirmed | app/src/domain/sheetCode.js:253-264 has the changed rule; .planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:34 lists only recipeId as a fixed field of a version. The device's own writes already refuse it, so only a malformed sender reaches the store. | LOW |
| X5 | 17-02 | MEDIUM | The precedence test rows contradict the offline exception. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-02-PLAN.md:114 wants each phrase to win with every later condition true (offline included); :23 and :115 say Sign in again and Couldn't send are not said when offline. Rows 1 and 3 cannot meet both. | LOW |
| X6 | 17-02 | MEDIUM | A failed check with nothing waiting has no words: the page would read "Couldn't send 0 changes". | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-02-PLAN.md:25 has one failed block, "Couldn't send N change(s)"; .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:26 ends a run failed for any failed request, a pull included. No board draws failed with nothing waiting. | MEDIUM |
| X7 | 17-03 | HIGH | A device that joins later never receives kept copies whose seq is below its first-copy cursor. | confirmed | app/worker/api.js:69 reads records only, app/src/central/firstCopy.js:278 stores that cursor, .planning/phases/17-changes-travel-between-the-devices/17-03-PLAN.md:28 pulls after it. No plan changes firstCopy.js or /api/copy, and .planning/phases/17-changes-travel-between-the-devices/17-14-PLAN.md:82 says no third device is walked. Breaks D-06 and D-07 (17-CONTEXT.md:33-34) for that device; nothing is lost at the store. | MEDIUM |
| X8 | 17-03 (and 17-05) | HIGH (and MEDIUM) | The store can hold a recipe without its version (or a version without what it names), and first copy refuses such a copy whole. | partial | app/src/central/firstCopy.js:80-90,252 refuses; .planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md:160 lets the rest of a send go on, and .planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:34 has no refusal for a version whose recipe is not stored. Reachable between two chunks of one run or by a refusal the app's own writes cannot produce, so mostly a short window that a retry clears. Scored once for the 17-03 HIGH and the 17-05 MEDIUM. | LOW |
| X9 | 17-03 | MEDIUM | The ownership scan does not cover the two new tables. | partial | app/worker/central-scan.test.js:61-64 reads statements naming records only and is not in 17-03's files; but .planning/phases/17-changes-travel-between-the-devices/17-03-PLAN.md:141 tests two makers' kept rows by behaviour and :34 claims the scan for records only. | LOW |
| X10 | 17-04 | HIGH | The walk's Pineapple edit cannot be saved over. | partial | app/src/data/seed-recipes.js:51 and app/src/ui/RecipePage.jsx:373 are as cited, but .planning/phases/17-changes-travel-between-the-devices/17-04-PLAN.md:125 says "save a change", not save over; Save as a new version is offered on a churned version (RecipePage.jsx:368-372). The plan is loose about which version the page then shows. | LOW |
| X11 | 17-04 | MEDIUM | The upgrade walk's every-row-equal check will fail once the new build syncs on open. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-04-PLAN.md:125 compares syncMeta and syncState with a waiting edit in the profile; .planning/phases/17-changes-travel-between-the-devices/17-16-PLAN.md:23 runs the walk again on the final build, where .planning/phases/17-changes-travel-between-the-devices/17-13-PLAN.md:23 sends on open (provider mounted at app/src/main.jsx:84-87). | MEDIUM |
| X12 | 17-04 | MEDIUM | Moving the version pins leaves the store-list and length assertions failing. | confirmed | app/tests/db-upgrade-11.test.js:181-182 pins the eleven-store list; .planning/phases/17-changes-travel-between-the-devices/17-04-PLAN.md:98 names only the version pins. The file is in the plan's list, so the executor meets it at once. | LOW |
| X13 | 17-05 | HIGH | The write guards only the sent record's rev, so an edit and a batch (or child, or a second holder of a Sheet code) sent at once can both commit. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md:29 and :169: read batch, decide, then a CAS on the record's own rev; a batch insert does not move its version's rev (app/worker/migrations/0001_central.sql:13-23). The tests at .planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md:194-198 race one record only, while .planning/ROADMAP.md:394 and 17-RESEARCH.md:361 require the batch-and-edit race. | HIGH |
| X14 | 17-05 | HIGH | A D-11 restore whose guarded update changes no row does not roll the send back. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md:169 gives the restore a CAS update and a kept row but no read-back; the NOT NULL read-back at :29 is tied to the sent record only. Needs the same race as the row above. | MEDIUM |
| X15 | 17-05 | HIGH | A same answer is not logged, so a repeat after another device's edit becomes a clash that overrides that edit. | partial | .planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md:30 and :104 say so and flag it; the later edit ends as a kept copy with an entry, not a loss, and it needs a first-time same, a lost answer and an edit in between. | LOW |
| X16 | 17-05 | HIGH | When a batch clashes on one part and takes the store's other part, the device is not sent the stored body and keeps the wrong churn with nothing waiting. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:171 builds the body per part; .planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md:27 returns a body for merged and late only; .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:24 sets the base to the sent body on clash; .planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:201 then skips the same rev on the next pull. D-10 (17-CONTEXT.md:39) expects the other part to land. | HIGH |
| X17 | 17-05 | MEDIUM | 17-03's test pins Allow GET on /api/changes and 17-05 changes it without listing that test file. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-03-PLAN.md:142 against .planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md:164; changes.workers.test.js is not in 17-05's files_modified (:7-14). The plan's own verify catches it. | LOW |
| X18 | 17-06 | HIGH | applySent can replace a record under a pen opened while the send was in flight. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:24 takes no openPens and replaces the local record on merged or late whenever it still equals the sent body, unlike applyPulled (:25-26). Needs a pen reopened within the send and a change from another device. | MEDIUM |
| X19 | 17-06 | HIGH | retrySetAside and applyHeld are not given the full pull decision. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:28 has no openPens for retrySetAside; :29 releases on "not guarded and equals its base" only, without the waiting-batch hold :36 promises or the checks of :27. | MEDIUM |
| X20 | 17-06 | HIGH | madeFrom is read from the stored version at send time, not captured when the batch was made. | partial | .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:23 says so; the pull path holds the version (:36) and the device refuses a save-over once a batch exists (app/src/store/repository.js:31), so the open paths are an import and the applyHeld gap above. | MEDIUM |
| X21 | 17-06 | HIGH | Import can write over a version that has a batch or a child on this device. | partial | app/src/store/repository.js:435-451 has no such check and .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:33 keeps importAll unchanged (D-15); the store answers late in the usual case (.planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:155). Only a version whose locking batch is still waiting on this device slips through, as in the row above. | LOW |
| X22 | 17-06 | MEDIUM | recordProblems leaves out code immutability, parent and recipe resolution and the shape-version check. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:27 names the three validators and the other-id code rule; app/src/store/transfer.js:579-585 and :835-872 and app/src/central/firstCopy.js:91-99 hold the rest. | LOW |
| X23 | 17-06 | MEDIUM | The export change breaks an existing test that is not in the plan's file list. | confirmed | app/src/store/repository.test.js:221-222,232 pins exportAll's stores and keys; .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:189 adds 'kept' to both; the file is not in files_modified (:7-11). | LOW |
| X24 | 17-06 | MEDIUM | D-08's "asks for it again" is replaced by re-checking the body the device holds. | partial | .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:105 flags it openly; the store's record at the same rev has the same body, so the result differs only for a body damaged on the way. | LOW |
| X25 | 17-07 | HIGH | The chaos wrapper cannot make a send delivered twice after another write, two sends out of order, or a 426 or updating answer mid-run. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-07-PLAN.md:156-160 has five switches; 17-RESEARCH.md:360 and .planning/ROADMAP.md:393 name the missing ones, and the ladder at .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:29 has no such scenario. | MEDIUM |
| X26 | 17-07 | MEDIUM | The contract cases check shape, not multi-step results, so the fake and the Worker are not held to the same outcomes. | confirmed | app/worker/contract.workers.test.js:60-77 checks status, headers, error word and keys; .planning/phases/17-changes-travel-between-the-devices/17-07-PLAN.md:130 adds four single-request cases; the fake computes its own links (:133) and research rung R3 (17-RESEARCH.md:361) is not planned. | MEDIUM |
| X27 | 17-07 | MEDIUM | The fake's /api/state and /api/copy assume records never get a new seq. | partial | app/tests/fake-central.js:109,118 as cited; it matters only for a first copy taken after edits, which no planned test does (see the kept-copy row). | LOW |
| X28 | 17-07 | MEDIUM | Nothing owns the check of the pull and send answers' envelope. | confirmed | app/src/central/client.js:46 passes any object; app/src/central/firstCopy.js:137-166 checks its own envelope; no plan line gives the equivalent for /api/changes (a search of all sixteen plans finds none). | MEDIUM |
| X29 | 17-08 | HIGH | A send that committed with its answer lost, followed by a local revert, is undone by the next pull. | confirmed | app/src/domain/waiting.js:25-30 makes the reverted record not waiting; .planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:202 then applies the store's body. No kept copy and no word. Needs a lost answer and an exact revert. | MEDIUM |
| X30 | 17-08 | HIGH | A second save made while a merged answer is on its way sends the old other part back and undoes the other device's change. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:147 sets the base only; app/src/domain/batch.js:218-224 rewrites both blocks, so the next send has the current rev and the old churn and applies with no copy kept (.planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:171). | MEDIUM |
| X31 | 17-08 | HIGH | "At most 10 changes" and "a version with its batches in one chunk" cannot both hold for a version with ten or more waiting batches, and one over-large change has no way through. | partial | .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:24,135 as cited; the store accepts a batch whose version is already stored (.planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:34), so splitting is safe, and a body near the 1 MiB cap (.planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md:33) is not a realistic recipe. | LOW |
| X32 | 17-08 (and 17-13) | HIGH (and HIGH) | After a run that failed before sending, every waiting record makes newWork true, so the provider runs again and again. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:24 defines newWork by "not sent or refused in this run"; .planning/phases/17-changes-travel-between-the-devices/17-13-PLAN.md:24,116 follows newWork with a run. No test covers a failed or offline end, and the walk's offline mode (.planning/phases/17-changes-travel-between-the-devices/17-14-PLAN.md:27) would not show it. Against D-13 (17-CONTEXT.md:44). Scored once for both. | HIGH |
| X33 | 17-08 | MEDIUM | The 30 s lease is shorter than three 10 s tries with their waits. | partial | .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:24,92 as cited; the lease is used only where navigator.locks is missing (17-RESEARCH.md:349), not on the hosted address, and A9 (.planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:91) accepts a double run. | LOW |
| X34 | 17-08 | MEDIUM | Two devices cannot be made by two database names. | confirmed | app/src/store/repository.js:70 takes no argument and app/src/store/db.js:104 opens one fixed name; .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:166 says "two database names". Research says two IDBFactory instances (17-RESEARCH.md:355). | LOW |
| X35 | 17-08 | MEDIUM | Sending cannot appear at 500 ms without a timer the plan's own test forbids. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:27,137 derive sending from the clock at read time; :34,140 forbid setTimeout outside the tries; nothing notifies a subscriber at 500 ms, and no later plan adds one. | MEDIUM |
| X36 | 17-09 (and 17-16) | HIGH (and MEDIUM) | The open-pen guard is per tab, and the plans carry the gap to UAT. | partial | Flagged at .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:107 and .planning/phases/17-changes-travel-between-the-devices/17-09-PLAN.md:78, carried at .planning/phases/17-changes-travel-between-the-devices/17-16-PLAN.md:96. The reviewer is right that "no ink is lost" has a hole (app/src/ui/useKeptDraft.js:513 writes after 250 ms; :369-374 deletes a draft that no longer fits), but a refused save keeps the pen and its ink (app/src/ui/useVersionPen.js:270-273). Whether .planning/ROADMAP.md:112's gate is met with this open is Mark's call. Scored once for both. | MEDIUM |
| X37 | 17-09 | HIGH | The provider calls repository.applyHeld directly, so the engine's applied revision never rises for a released change. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-09-PLAN.md:117 and its test (:114) reach only the store signal; the engine has run, getState and subscribe (.planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:23), yet .planning/phases/17-changes-travel-between-the-devices/17-12-PLAN.md:26 needs the revision to rise. 17-12's files hold neither sync.js nor DeviceState.jsx. | MEDIUM |
| X38 | 17-09 | MEDIUM | The engine has no way to be disposed. | partial | .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:23 has no dispose and makes a BroadcastChannel; the provider lives for the page's life (app/src/main.jsx:84-87), so the cost is in tests. | LOW |
| X39 | 17-10 | HIGH | "Keep every existing assertion" in Shell.behind.test.jsx cannot stand beside the new behaviour. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-10-PLAN.md:100 against app/src/ui/Shell.behind.test.jsx:232,256-258,401,430, which pin no item on a joined device. | MEDIUM |
| X40 | 17-10 | MEDIUM | Below 724 the plan passes no second phrase, which takes the count out of the link's name. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-10-PLAN.md:134 says "(no second phrase)"; app/src/ui/library/BarStatusItem.jsx:48-55 renders it only when given; the board keeps it in the name (.planning/sketches/021-sync-in-the-bar/sync-state-under-724.html:2375). | MEDIUM |
| X41 | 17-10 | MEDIUM | The header is not 68 tall at 320 for the two longest phrases. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-10-PLAN.md:31 says 68 at 320; the board says 112 there for "3 things to look at" and "3 changes waiting" (sync-state-under-724.html:2375; README.md:306). | LOW |
| X42 | 17-10 | MEDIUM | Nothing redraws the bar when the connection drops. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-10-PLAN.md:100 reads navigator.onLine in render; .planning/phases/17-changes-travel-between-the-devices/17-13-PLAN.md:23 listens for online only. The bar keeps "Up to date" until another event. | MEDIUM |
| X43 | 17-11 | HIGH | Sign in again leaves the page without checking that the draft flush succeeded. | confirmed | app/src/ui/useKeptDraft.js:208-221 resolves false on a failed write; .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md:28,168 say write then leave, with no test of a false result. The Update press already has a refused state for this. | MEDIUM |
| X44 | 17-11 | MEDIUM | withSignin cannot move without partsOf. | confirmed | app/src/ui/FirstCopyPanel.jsx:67-89; .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md:174 moves dropSignin and withSignin only. | LOW |
| X45 | 17-11 | MEDIUM | Send now's result is not announced and focus is not moved as the board draws. | confirmed | this-device-page.html:1303 says "The Result line answers; the announcer says it." and draws the Lead focused; app/src/ui/library/ResultLine.jsx:22 is a plain paragraph; .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md:26,108 name neither. | MEDIUM |
| X46 | 17-11 | MEDIUM | The entries' order is not the board's and device notes have nothing to order by. | confirmed | The board lists "newest first" (this-device-page.html:1303); .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:30 says "in seq order" and an unsent note has no seq. | LOW |
| X47 | 17-12 | HIGH | A pull re-mounts the recipe page while Rename is being typed. | confirmed | app/src/ui/RecipeBand.jsx:18-23 owns the fields; app/src/ui/RecipePage.jsx:320 reports the pen only; .planning/phases/17-changes-travel-between-the-devices/17-12-PLAN.md:23-25 re-mounts when no pen is open. No plan names Rename. | MEDIUM |
| X48 | 17-12 | HIGH | A run that only holds a record raises no revision, so the pen notice is never said. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:27 raises the revision for a written record or kept row; a hold writes syncMeta only (.planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:25); .planning/phases/17-changes-travel-between-the-devices/17-12-PLAN.md:24 speaks once per rise. The unit test at :126 feeds a provider value by hand, so it passes either way; the walk's pens mode would catch it late. | MEDIUM |
| X49 | 17-12 | MEDIUM | A sibling version applied while a pen is open is not shown after the pen closes. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-12-PLAN.md:24 acts on a rise only with no pen open; app/src/ui/useRecipeData.js:88-104 loads the list once per version id. | LOW |
| X50 | 17-12 | MEDIUM | A Clear arriving from another device reads as a new clash. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md:32 gives a cleared row a new seq; .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:27 lists kept rows by why, not by clearedAt. | LOW |
| X51 | 17-13 | HIGH | A tab whose run was skipped for the lock is never run again. | partial | .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:25 returns with no request; but the holder's newWork (.planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:24) recounts the shared store and picks up the other tab's save. What is left: the skipped tab's counts go stale when the holder posts no ran, and a frozen holder (17-RESEARCH.md:351, unmeasured). | LOW |
| X52 | 17-13 | MEDIUM | Saves and sync bookkeeping share one signal with no payload. | partial | app/src/store/repository.js:99-108 and .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:34 as cited; .planning/phases/17-changes-travel-between-the-devices/17-13-PLAN.md:24 starts no debounce during a run. applyHeld outside a run costs one extra run; no loop follows from the text. | LOW |
| X53 | 17-13 | MEDIUM | The open-time check runs beside a run with no stop when the device is behind. | refuted | Every request carries the data version and app/worker/api.js:97-99 answers 426 before any work; .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:26 ends the run at once on tooOld and .planning/phases/17-changes-travel-between-the-devices/17-13-PLAN.md:79 sets behind from either. |  |
| X54 | 17-14 | HIGH | Restarting the dev entry with the existing helper wipes the local D1 the set-aside mode has just written to. | confirmed | .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:154-160 removes the site on every start; .planning/phases/17-changes-travel-between-the-devices/17-14-PLAN.md:121 stops the entry, writes the file and goes on, and :118 names the Phase 16 restart as its pattern. The walk can carry its own helper, but the plan does not say so. | MEDIUM |
| X55 | 17-14 | MEDIUM | The default walk's promised result is not the one its task checks. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-14-PLAN.md:22 says "Sent 1 change."; :98 presses Send now with nothing waiting and checks "Nothing to send". | LOW |
| X56 | 17-14 | MEDIUM | The print check does not say whether it reads the DOM or the print medium. | confirmed | app/src/router.jsx:148-160 nests the print route in the Shell and app/src/styles/print.css:849-860 hides the header only in print; .planning/phases/17-changes-travel-between-the-devices/17-14-PLAN.md:30 says "shows no status item". | LOW |
| X57 | 17-14 | MEDIUM | The iPad recount and the lock behaviour research asked for are not measured, and no row asks Mark to. | confirmed | 17-RESEARCH.md:345,351 against .planning/phases/17-changes-travel-between-the-devices/17-14-PLAN.md:31,143 (Mac recount only; no recount or two-tab row) and .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:94. | MEDIUM |
| X58 | 17-14 | MEDIUM | The pen walk covers Cancel only. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-14-PLAN.md:25; D-10's Save is held by unit tests only (.planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:148, .planning/phases/17-changes-travel-between-the-devices/17-12-PLAN.md:132). | LOW |
| X59 | 17-15 | HIGH | 17-15 reads 17-sync-walk.mjs, which 17-14 writes in the same wave, and both empty the same scratch build folder. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-15-PLAN.md:5-6,98 and .planning/phases/17-changes-travel-between-the-devices/17-14-PLAN.md:5-8; --emptyOutDir on $S/dist-central at .planning/phases/17-changes-travel-between-the-devices/17-14-PLAN.md:101,124 and .planning/phases/17-changes-travel-between-the-devices/17-15-PLAN.md:82,104. | MEDIUM |
| X60 | 17-15 | MEDIUM | "1 change waiting" is gone a second after the save, before it can be measured. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-15-PLAN.md:79 saves and measures; .planning/phases/17-changes-travel-between-the-devices/17-13-PLAN.md:23 sends one second later; no hold is named. | LOW |
| X61 | 17-15 | MEDIUM | The bar from 724 to 1099 with Phase 17's real lines is not compared with its board. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-15-PLAN.md:21 names five boards and not tools-from-724-to-1099.html; .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-tools-conform.mjs:19-24 did not hold the item's width; .planning/sketches/021-sync-in-the-bar/README.md:129-135 draws 1024 and the 983/984 cut. | MEDIUM |
| X62 | 17-16 | HIGH | The deploy never prints the migration's name, which the checkpoint asks for. | partial | app/scripts/deploy.mjs:434 logs "MIGRATE PASS" alone against .planning/phases/17-changes-travel-between-the-devices/17-16-PLAN.md:113,126; the proof itself is the remote read-back by table name (.planning/phases/17-changes-travel-between-the-devices/17-16-PLAN.md:28). | LOW |
| X63 | 17-16 | HIGH | Adding the outside target breaks deploy.test.mjs, which the plan does not list. | confirmed | app/scripts/deploy.test.mjs:238-244,255-259,372-376 pin the asked addresses through the real outsideTargets (app/scripts/deploy.mjs:470); the file is in npm test (app/vitest.config.js:13-17) and not in .planning/phases/17-changes-travel-between-the-devices/17-16-PLAN.md:7-11. | LOW |
| X64 | 17-16 | HIGH | Phase 16's walks pin what Phase 17 changes, so they cannot be reused as they stand. | partial | .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-behind-conform.mjs:330 and .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs:230,484,501,563 as cited, so the first half of .planning/phases/17-changes-travel-between-the-devices/17-16-PLAN.md:82 is wrong; its second half and :23 let a changed step be listed and left out. Those files are in no plan's list, so the steps are dropped, not updated. | MEDIUM |
| X65 | 17-16 | MEDIUM | CPU by route may not be readable from the service. | partial | .planning/phases/17-changes-travel-between-the-devices/17-16-PLAN.md:113 already says "where the reading allows" and :26 records without gating (D-14); only the must_have at :26 is unhedged. | LOW |

#### Confirmed and rated HIGH by me

- X3 (17-01): The device does not enforce the child half of CLASH-03 on the regular save-over.
- X13 (17-05): The write guards only the sent record's rev, so an edit and a batch (or child, or a second holder of a Sheet code) sent at once can both commit.
- X16 (17-05): When a batch clashes on one part and takes the store's other part, the device is not sent the stored body and keeps the wrong churn with nothing waiting.
- X32 (17-08 (and 17-13)): After a run that failed before sending, every waiting record makes newWork true, so the provider runs again and again.

#### Wrong citations

None. Every file and line the HIGH and MEDIUM concerns cite exists and says what the review reports. Two are loose, not wrong:

- app/src/ui/FirstCopyPanel.test.jsx:66,88 is cited as "a separate IDBFactory per repository"; it is a new IDBFactory per test with one repository. The technique is the right one.
- app/src/store/repository.js:250-264 is cited for the save that refuses once a batch exists; those lines are the first-version save. The regular pen's refusal is at :21-36. Both refuse.

#### What I did not check

- The reviewer's second probe (wholeCopyProblems on the seed plus a recipe with no version) was read in code (firstCopy.js:80-82), not run.
- D1's behaviour under two real requests at once was reasoned from the plan's own two-batch design, not run; no Phase 17 Worker code exists.
- The one LOW concern (17-02, announcement by words not cause).
- Nothing was measured in a browser: these are plans, and no Phase 17 screen is built.

### opencode-qwen

#### Verdict: qwen lane, Phase 17 plans

Scored by Bishop on 2026-12-15. Review scored: /private/tmp/claude-501/s/684434159860/scratchpad/review17/gsd-review-opencode-qwen.md
Paths below are relative to /Users/mark/Documents/projects/sprinkles; "17-NN" is .planning/phases/17-changes-travel-between-the-devices/17-NN-PLAN.md; "R16" is .planning/phases/16-the-central-store-and-each-device-s-first-copy.

The review holds 1 HIGH, 11 MEDIUM and 36 LOW bullets. The 11 MEDIUM are 6 distinct points (the links point is written three times, the Cancel point three times, the two-tab point twice), so 7 rows. All 7 were checked. The 36 LOW were counted, not verified.

Counts: confirmed 4, partial 3, refuted 0. Confirmed and rated HIGH by me: none.

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|----|------|-------------------|-------|---------|----------|-------------|
| Q1 | 17-01, 17-05, 17-07 | MEDIUM (x3) | decideChange's links input is computed by each caller, so the Worker and the test fake each write the lookups and can drift without the shared contract noticing. | confirmed | 17-01:117 ("links is computed by the caller"); 17-05:169 (the Worker builds them by json_extract in the read batch); 17-07:133 (the fake computes them "from its own list (the same lookups changes.js makes)"); 17-07:32 and 17-07:130 (the shared contract cases are empty send, one create, 415 and 400 only, no lock, late or clash case); 17-07:192 (T-17-24 names the drift and cites only the contract and the decideChange call). Each side has its own outcome tests (17-05:156, 17-07:128) and 17-14 walks the real Worker, so a drift would most likely show there; it is a test-double fidelity risk, not a product defect. Research Pitfall 8 (17-RESEARCH.md:434) is cited correctly. | LOW |
| Q2 | 17-03 | MEDIUM | One cursor space over records and kept_copies rests on every write taking its seq from the makers counter; no constraint holds seq unique across the two tables. | partial | Fact right: app/worker/migrations/0001_central.sql:23 and 17-03:26 give a UNIQUE index per table only; 17-03:31 says uniqueness across both tables comes from the makers counter. Consequence overstated for these plans: every planned write path takes the counter (app/worker/seed.js:43-47; 17-05:29) and 17-05:38 and 17-05:198 test it; the failure named needs "a future write path" that no plan contains. A stated invariant and one test would be cheap, nothing more. | LOW |
| Q3 | 17-05 | HIGH | A "same" outcome is not written to the op log, so a "same" send repeated after another write is decided again, comes out a clash, the older body wins and the newer is kept as a copy. | partial | Fact right: 17-05:30 ("same and refused write nothing and are not logged") and 17-05:104 (the plan flags exactly this and accepts it: "can keep a copy, which loses nothing"); the opKey is content-addressed (17-08:93) and a failed request is tried again inside the run with no pull between (17-08:26), so the trace holds for a version, a recipe or the same batch part (17-01:28, 17-05:154-155). Consequence overstated: nothing is lost (the reviewer says so); the store reaches "same" for a waiting record only when the other device's identical body lands between this run's pull and its send, or the pull was held (17-06:149 adopts an equal incoming otherwise), and a further different write to the same part must then land inside the 1 s and 3 s tries; the end state is the one any stale send arriving after that write gets. Not a hole in CLASH-01 (.planning/REQUIREMENTS.md:51). Two true side notes the reviewer missed: 17-05:39 ("a send repeated with the same opKeys ... answers what the first send answered") contradicts 17-05:30 for this branch, and 17-08:29's ladder has "a lost answer repeated" but not the second delivery after another device's write that 17-RESEARCH.md:408 asks to test. | LOW |
| Q4 | 17-05 | MEDIUM | The race retry starts only when the D1 error message names the op row's NOT NULL constraint; production D1's wording is not under test, and a different wording turns each race into a 500. | confirmed | 17-05:201 ("on a batch failure whose cause is the op row's NOT NULL (the D1 error message names the constraint) ... any other D1 error goes to handleApi's 500 failed"). The wrapper tests (17-05:196-197) run in local workerd only; 17-RESEARCH.md has no reading of the message text (grep for "NOT NULL" and "constraint" finds none); 17-16 deploys but makes no race. It fails safe: the batch rolled back, the device reads failed and tries again (17-08:26), so the cost is a visible failure on a rare race, not a lost body. | LOW |
| Q5 | 17-06, 17-09, 17-12 | MEDIUM (x3) | On Cancel, applyHeld is started by the pen leaving the open-pen set; if it reads the drafts store before the draft delete lands the change stays held, and no store-change signal follows a draft write to try again. | partial | Facts right: applyHeld's only triggers are the set losing an id (17-09:27, 17-09:117) and a run's end (17-08:24); the guard counts a kept draft (17-06:26, 17-06:29); app/src/store/repository.js:90-96 says the signal is never raised on a draft write and deleteDraft (repository.js:549-577) calls no changed(); no plan pins the order. Consequence overstated: the existing Cancel calls discardDraft() before it closes the pen (app/src/ui/useVersionPen.js:71-72; the delete is queued at app/src/ui/useKeptDraft.js:130), and the unregister comes two effects later (app/src/ui/RecipePage.jsx:320, app/src/router.jsx:50), so the delete's readwrite transaction on drafts is made first and a later transaction that reads drafts waits behind it. And 17-14:25 (--pens) asserts "after Cancel the page shows A's change with 'Updated from another device.'" in WebKit and Chrome, with a device row for it (17-14:143), which the reviewer does not weigh. Worst case is a refresh delayed to the next sync event, no loss. Not run: applyHeld does not exist yet, so the ordering is read from code, not measured; the walk covers the Next version pen only, not the record pen or EditRoute. | LOW |
| Q6 | 17-08, 17-14 | MEDIUM (x2) | No planned check runs two tabs of one device in a real browser, so the Web Locks path, the lease fallback and the "ran" channel are exercised only against injected fakes before Mark's devices. | confirmed | 17-08:133 and 17-08:143 ("with injected now, sleep, locks and channel"); 17-13:118 ("a test channel"); 17-14:78 lists every walk mode (default, --clash, --late, --pens, --signin, --offline, --set-aside, --import, --print, --narrow, --recount, --serve-lan) and none is two tabs; 17-14:143 lists every device row and none is a tab or Home Screen row; 17-16:96's "Open at UAT" list leaves A3 out. Phase 16 had the mode: R16/16-first-copy-walk.mjs:15 and :84 (--two-tabs). 17-RESEARCH.md:351 says plans must measure on the iPad that the lock grants and releases in a tab and in the Home Screen app and that a skipped run re-runs; no plan does. Measured: app/node_modules/jsdom/lib names neither BroadcastChannel nor navigator.locks. A double run is safe at the store (17-08:91), so the exposure is the engine-only behaviour and the refresh in the second tab. | MEDIUM |
| Q7 | 17-16 | MEDIUM | The record's secret gate greps for any 32 hex characters with no word boundary, so the full commit hash the record is modelled to carry makes the gate fail. | confirmed | 17-16:106 and 17-16:145 (the grep over 17-RECORD.md, expecting 0); 17-16:93 and 17-16:134 send the executor to 16-RECORD.md for the record's shape and 17-16:96 has "## Automated" hold "the commit". Measured: the 17-16:106 pattern run over R16/16-RECORD.md prints 2, on lines 82 and 90, the two 40-character commit hashes. R16/16-row-check.mjs:99 has the bounded form. The gate fails closed and a short hash passes it, so it stalls the last plan rather than harming anything; "certain to bite" holds only if the executor copies Phase 16's full hash. | LOW |

#### Wrong citations

None found in the seven checked concerns. Every file and line I opened says what the reviewer says it does (repository.js:92-96 sits inside the comment at 90-96; seed.js:43-47, 0001_central.sql:23, 16-first-copy-walk.mjs:15 and :84, 16-RECORD.md:82 and :90, 16-row-check.mjs:99, research Pitfall 1, 8 and 13 all hold).

One loose attribution, not counted as wrong: under Q3 the reviewer says "the ladder's named scenario 'a send delivered twice (second after another device wrote)' only tests the applied branch". That phrase is the research's R2 rung (17-RESEARCH.md:360), not plan 17-08's ladder; 17-08:29 does not name that scenario for any branch.

#### Not checked

- The 36 LOW concerns.
- The citations in the review's "Strengths" and "Summary" paragraphs (board words, D1 limits page, seed count).
- Q5's transaction ordering in a browser (the code it concerns is not written).
- Q4's production D1 error text (no remote call made).

### opencode-carbon

#### Verdict: lane carbon, Phase 17 plans

Checked by Bishop on 2026-12-15 against the plan text and the repo at /Users/mark/Documents/projects/sprinkles. Paths are from the repo root; PD is .planning/phases/17-changes-travel-between-the-devices. Plan line numbers are the plan files' own.

The review holds 27 HIGH, 28 MEDIUM and 10 LOW concerns. Three are repeats of another concern in the same review and are scored once: the 17-09 HIGH (applyHeld bypasses the engine) is C12; the 17-13 MEDIUM (guard the follow-up run on end ok) is C11; the 17-15 MEDIUM (inherits startServer and setOffline) is C23 and C24. That leaves 52 rows. Every HIGH and MEDIUM concern was checked; none is unchecked. The 10 LOW concerns were counted and not verified.

Counts: 30 confirmed, 20 partial, 2 refuted. Of the 30 confirmed I rate 6 HIGH, 15 MEDIUM and 9 LOW.

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|---|---|---|---|---|---|---|
| C1 | 17-01 | HIGH | decidePulled checks "no local record: apply" before "guarded: hold", so a new batch arriving for a version with an open pen is applied, not held. | confirmed | PD/17-01-PLAN.md:199-203,209 (the order is the behaviour list) against :45 ("hold for every guarded record") and PD/17-06-PLAN.md:26,149 (a batch is guarded by its versionId). app/src/store/repository.js:31 and :251-255 then refuse the pen's Save on the device with has-batch. The child-version half of the claim is not an order effect: a child is not guarded by its parent's pen (17-06:26). | HIGH |
| C2 | 17-01 | HIGH | decideChange lists no check on change.madeFrom, though its body is written over a stored version (D-11) or kept (D-17). | confirmed | PD/17-01-PLAN.md:34 lists every refusal and none names madeFrom; :160-161 use madeFrom.body as the restore and the kept body; app/worker/api.js:120-121 turns a throw into 500 for the whole send. Reached only by a malformed or hand-made request: the app always attaches madeFrom (17-06:23) and the request cap is 1 MiB (17-05:33). | MEDIUM |
| C3 | 17-01 | HIGH | adopt is decided before skip, so a stale replay can lower the base rev and drop a waiting revert. | partial | The order is as claimed (PD/17-01-PLAN.md:200-201). The store keeps one row per record at its latest rev (app/worker/api.js:69), so a pull cannot deliver a rev below the base. What is left is a repeated base write on the second pull. | LOW |
| C4 | 17-02 | HIGH | A failed run with nothing waiting makes the page say "Couldn't send 0 changes" and the bar "Couldn't send". | confirmed | PD/17-02-PLAN.md:25 words failed as "Couldn't send N change(s)" with no case for 0; PD/17-08-PLAN.md:26-27 set failed for any request that fails three times, a pull included; .planning/debug/resolved/worker-cpu-over-10ms.md:29 says a stopped open shows nothing today. | MEDIUM |
| C5 | 17-04 | HIGH | The upgrade walk leaves the server up across Update, so once 17-13 syncs on open its deep-equal of syncMeta and syncState fails in 17-check.sh. | confirmed | PD/17-04-PLAN.md:125 (serve the new build, press Update, every old store deep-equal; the profile holds a saved edit), PD/17-13-PLAN.md:23,93 (a run on mount), PD/17-16-PLAN.md:23 (17-check.sh runs the upgrade walk). The Phase 16 walk stops the server first (.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs:477-478). Read, not run: the code does not exist yet. | MEDIUM |
| C6 | 17-05 | HIGH | An op row written INSERT ... SELECT inserts nothing on a missed CAS and never trips NOT NULL, so nothing rolls back. | partial | Measured in sqlite3 3.54.0: the INSERT ... SELECT form changed 0 rows with no error; the VALUES ((SELECT ...)) form failed with "NOT NULL constraint failed: applied_ops.rev". The plan fixes the outcome and not the SQL form (PD/17-05-PLAN.md:29), and its own test would catch the trap (:196). | MEDIUM |
| C7 | 17-05 | HIGH | The D-11 restore's version CAS has no read-back, so a version changed between the read batch and the write batch is silently not restored while the batch and a kept row commit. | confirmed | PD/17-05-PLAN.md:169: the op row's rev is read from the batch record only; the restore is "the version's CAS update with expectedRev and its kept row", with nothing that fails when the update matches no row. The test at :196 covers "the record", not the restored version. Needs two requests from one maker inside one read-to-write gap. | MEDIUM |
| C8 | 17-06 | HIGH | A held incoming is not dropped when a later pull adopts or applies a newer rev, and applyHeld ignores waitingBatchOnVersion, so a D-11 restore can be undone on the device, or madeFrom changed before the batch is sent. | confirmed | PD/17-06-PLAN.md:25 (adopt "writes the base only"), :24 (the drop rule is per sent result), :29 (applyHeld: not guarded and equal to base; no waiting-batch check and no rev check); PD/17-09-PLAN.md:117 calls applyHeld on every pen close. The first trace should be caught by 17-08's D-11 ladder (PD/17-08-PLAN.md:29,167); the pen-close or failed-send path has no test. | HIGH |
| C9 | 17-06 | HIGH | An unsent note is never removed when the record later sends, and retrySetAside applies with no pen or waiting-change guard. | confirmed | PD/17-06-PLAN.md:24 and :106 (the note is written and replaced on a refusal; nothing removes it on a later applied answer), :30 (lookAtEntries lists uncleared notes), :28 (retrySetAside() takes no openPens and "applies the ones that now pass"). A set-aside note does heal, through :28 and the run order in PD/17-08-PLAN.md:24. | MEDIUM |
| C10 | 17-06 | HIGH | A device that joins later never receives kept copies whose seq is below its first-copy cursor. | confirmed | app/worker/api.js:69 (/api/copy reads records only), app/src/central/firstCopy.js:216,278 (the cursor is the copy's last record seq), PD/17-03-PLAN.md:28 (/api/changes answers seq above the cursor). No plan joins first copy and kept copies, so D-04, D-06 and D-07 (PD/17-CONTEXT.md:31-34) fail on that device. | HIGH |
| C11 | 17-08 | HIGH | newWork is true after an offline, failed, signed-out, too-old or busy run with something waiting, and 17-13 runs again one second after any newWork, so it loops. | confirmed | PD/17-08-PLAN.md:24 ("true only when a record now waits whose body is not one this run sent or saw refused") with PD/17-13-PLAN.md:24,116; against PD/17-08-PLAN.md:26 and D-13 (PD/17-CONTEXT.md:44). No behaviour line tests newWork on a run that did not end ok. | HIGH |
| C12 | 17-08, 17-09 | HIGH (raised twice) | The provider calls repository.applyHeld directly and createSync has no method for it, so applied.revision does not rise when a pen closes and the page neither refreshes nor says "Updated from another device.". | confirmed | PD/17-08-PLAN.md:23 (returns run, getState and subscribe only) and :27 ("or applyHeld"); PD/17-09-PLAN.md:27,117 (repository.applyHeld); PD/17-12-PLAN.md:26 depends on the revision. The unit test feeds a made-up provider value (17-12:127); the first real catch is the --pens walk in wave 9 (PD/17-14-PLAN.md:25). | HIGH |
| C13 | 17-10 | HIGH | Below 724 the plan puts the item in .shell__lead with no second phrase; the board has it in .shell__tools with the whole name. | confirmed | PD/17-10-PLAN.md:24,134 against .planning/sketches/021-sync-in-the-bar/sync-state-under-724.html:2375 (every narrow header with the item: a.sc-status inside div.shell__tools; .aswn .sc-status__second hidden at :2223) and .planning/sketches/021-sync-in-the-bar/README.md:301 ("its name is whole"). app/src/ui/library/BarStatusItem.css:77-86 already hides the second phrase and keeps it in the name. | HIGH |
| C14 | 17-10 | HIGH | A .shell__lead rule inside the max-width 723.98px block fails shell.test.js, which is not in files_modified. | confirmed | app/src/styles/shell.test.js:39,190-209 (the allowlist has no .shell__lead); PD/17-10-PLAN.md:7-12,134. Task 2's verify runs src/ui only (:137), so it first shows in the plan-level run (:167). | MEDIUM |
| C15 | 17-10 | HIGH | "Keep every existing assertion" in Shell.behind.test.jsx cannot hold. | confirmed | PD/17-10-PLAN.md:100 against app/src/ui/Shell.behind.test.jsx:232-233 (no item at 723) and :256-258 (no item on a joined device that is not behind; the tools are exactly Search, Import, Export). The same task adds the opposite assertion. | MEDIUM |
| C16 | 17-11 | HIGH | The foot policy link has 32px above it on the board and the library gives the page no way to draw that. | confirmed | .planning/sketches/021-sync-in-the-bar/this-device-page.html:1303 (p.sc-body style="margin-top:32px" in each page cell); app/src/ui/library/Body.jsx:8 drops style, Body.css:4 sets margin 0, ReadingLayout.css has no rule after .sc-state or .sc-section; the link is new (app/src/ui/ThisDevicePage.jsx has none). 17-15 should catch it (PD/17-15-PLAN.md:21), but the fix is a library file in no plan. On the board the link follows the Sign-in section, which this phase does not build (C25). | MEDIUM |
| C17 | 17-11 | HIGH | Focus after Send now (to the Lead) and after Clear on a row that is not the last are not planned. | confirmed | .planning/sketches/021-sync-in-the-bar/this-device-page.html:1303 ("After Send now the Lead takes focus and the Result line answers."); app/src/ui/library/EntryRow.jsx:5-7 and app/src/ui/ComponentsPieces.jsx:340-358 (next row's link, else the previous, else the heading). PD/17-11-PLAN.md:27,134 plan the last Clear only, and PD/17-15-PLAN.md:22 checks that only. | MEDIUM |
| C18 | 17-11 | HIGH | Shell.behind.test.jsx:400 and :431 fail once Send now renders, and the file is not in 17-11's files_modified. | confirmed | app/src/ui/Shell.behind.test.jsx:400,431 (no button in the State block); PD/17-11-PLAN.md:7-13,108; its verify runs src/ui (:144). | MEDIUM |
| C19 | 17-12 | HIGH | The clash branch of useSyncNotice does not raise the page revision, so the losing device shows its old body under the clash notice. | partial | PD/17-12-PLAN.md:24 ties "raises the page revision" to the recipeIds branch only, and :128 tests the sentence, not the re-mount. :25 states the re-read rule by itself, so a careful build gets it right; a literal one does not. | MEDIUM |
| C20 | 17-12 | HIGH | A PageStatus in EditRoute makes a second .page-status, since CreationPage already draws one. | confirmed | PD/17-12-PLAN.md:29,135; app/src/ui/EditRoute.jsx:97 renders CreationPage; app/src/ui/CreationPage.jsx:195,812 (usePageNotice, PageNotice); app/src/ui/PageNotice.jsx:52-53; app/src/ui/Shell.jsx:857-858 (one .page-status a page). | MEDIUM |
| C21 | 17-12 | HIGH | The recipe band's Rename form is not a pen, so a pull re-mounts the page and what was typed is lost. | confirmed | app/src/ui/RecipeBand.jsx:18-20 (local state, no draft), app/src/ui/RecipePage.jsx:319-321 (penOpen from derivePenState only), PD/17-12-PLAN.md:24-25 (re-mount when no pen is open). Needs a pull in the seconds the form is open. | MEDIUM |
| C22 | 17-13 | HIGH | run('open') on mount breaks three Shell.behind.test.jsx tests, and the file is not in 17-13's files_modified. | confirmed | app/src/ui/Shell.behind.test.jsx:223, :247 and :459-465; PD/17-13-PLAN.md:7-11,93; its verify runs src/ui (:126). | MEDIUM |
| C23 | 17-14 | HIGH | startServer removes the scratch site, its local D1 included, on every call, so a mode that stops, writes and restarts cannot keep central rows. | confirmed | .planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:154-160; .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs:647-648 says the same; PD/17-14-PLAN.md:45,121 (--set-aside writes the D1 file after the entry stops, then needs the entry again). The --signin half is overstated: the seed is made again the same and the device's bases still fit. | MEDIUM |
| C24 | 17-14 | HIGH | context.setOffline is used in WebKit against the project's rule and will fail the offline modes. | partial | The rule is there (.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:10-11, .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs:8-9) and PD/17-14-PLAN.md:23 names setOffline. Measured with playwright-core WebKit: setOffline(true) gave navigator.onLine false and an offline event; setOffline(false) an online event. A navigation while offline was not measured; a mode that only clicks inside the app may work. | LOW |
| C25 | 17-15 | HIGH | Every page cell of this-device-page.html draws the Sign-in section with Sign out, which Phase 17 does not build, so the foot link cannot match. | confirmed | .planning/sketches/021-sync-in-the-bar/this-device-page.html:1303 (div.sc-section "Sign-in" before the foot link; 5 such headings and 4 Sign out buttons on the board); PD/17-CONTEXT.md:18 (Sign out is Phase 18); PD/17-11-PLAN.md:25 leaves it out; PD/17-15-PLAN.md:21 holds the foot link to 0.5 px and :43 sends a FAIL to be fixed in app/. | MEDIUM |
| C26 | 17-16 | HIGH | 16-behind-conform.mjs and 16-tools-conform.mjs both fail on the Phase 17 build, against flagged assumption 1. | partial | .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-behind-conform.mjs:330 does fail (a joined device now shows the item). .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-tools-conform.mjs:537-544 fails only if the item is in .shell__tools at 723, which the plan as written avoids and a fix of C13 would bring back. PD/17-16-PLAN.md:23,82 allow a moved step to be listed, but the behind script cannot run with one assertion left out. | MEDIUM |
| C27 | 17-01 | MEDIUM | D-11 and D-17 must run only when the store holds no such batch. | partial | PD/17-06-PLAN.md:23 does attach madeFrom to every waiting batch; PD/17-01-PLAN.md:31,159-161 say "a new batch" and :32 sends baseRev 0 against a stored record down the clash path. "current is null" should be said outright. | LOW |
| C28 | 17-01 | MEDIUM | mergeBatch dereferences a null base. | partial | PD/17-RESEARCH.md:492 does (base[part]); PD/17-01-PLAN.md:171 already gives the base-null rule. A base rev above 0 sent with a null base is not covered. | LOW |
| C29 | 17-01 | MEDIUM | The store accepts a changed sheetCode on an existing version, and sendOrder's sort may mis-order chains or loop. | partial | app/src/domain/sheetCode.js:254-263 has the "changed" rule and PD/17-01-PLAN.md:34 checks the clash only. But PD/17-06-PLAN.md:27,158 also check other ids only, so devices would not set it aside as claimed, and the app cannot make such an edit (app/src/store/repository.js:34-35). The plan prescribes no sort call (:171). | LOW |
| C30 | 17-02 | MEDIUM | With the one-second debounce every ordinary save shows a waiting line, so "Up to date." is said after every save, against the board. | confirmed | .planning/sketches/021-sync-in-the-bar/five-states.html:1303 ("Not said: ... 'Up to date' after an ordinary save that went straight through"); PD/17-10-PLAN.md:100 (visibleWait true when a waiting or sending line was on screen); PD/17-13-PLAN.md:23 (the run comes one second after the change). | MEDIUM |
| C31 | 17-03 | MEDIUM | UNION ALL ... ORDER BY seq LIMIT reads every row of both tables. | refuted | Measured in sqlite3 3.54.0 with both indexes (app/worker/migrations/0001_central.sql:23; kept_by_seq, PD/17-03-PLAN.md:26): the plan is MERGE (UNION ALL) with SEARCH ... USING INDEX on both arms, 0 sort operations, 0 full-scan steps, and 783 VM steps at 200 rows and at 40,000 rows. Not measured on D1 itself. | n/a |
| C32 | 17-03 | MEDIUM | ownerProblems checks only statements that name records; statements on kept_copies and applied_ops alone are not scanned and no plan extends it. | confirmed | app/worker/central-scan.test.js:64; no plan has central-scan.test.js in files_modified. PD/17-RESEARCH.md:581 says "extends to the new files", true of files and not of tables. Two-maker behaviour tests are planned (PD/17-03-PLAN.md:141, PD/17-05-PLAN.md:163,166). | MEDIUM |
| C33 | 17-04 | MEDIUM | The walk saves over pineapple-v1, which a seeded batch locks. | partial | app/src/data/seed-recipes.js:51 and app/src/ui/RecipePage.jsx:373 are as cited, but PD/17-04-PLAN.md:125 says "save a change to a seed version's ingredient grams", not save over; a Next version save meets it. | LOW |
| C34 | 17-05 | MEDIUM | A seq step before every clear moves makers.seq for an unknown or already cleared id, against "writes nothing". | confirmed | PD/17-05-PLAN.md:169 ("Clears last: a seq step and the UPDATE of an uncleared row") against :32. A gap in seq harms nothing (app/worker/seed.js:19-20). | LOW |
| C35 | 17-05 | MEDIUM | 50 changes or 100 clears bound one by one pass D1's 100 bound parameters. | confirmed | app/worker/seed.js:16-17,33 (the limit, and json_each as the way round it); PD/17-05-PLAN.md:33 allows 50 and 100 and no test sends the cap. The app sends at most 10 changes a chunk (PD/17-08-PLAN.md:24). | LOW |
| C36 | 17-05 | MEDIUM | The op log must replay keptIds and a late result exactly, and the Content-Type test must allow a charset. | partial | applied_ops has one kept_id (PD/17-03-PLAN.md:26) while a result has keptIds (PD/17-05-PLAN.md:27): a real mismatch, which the repeat test at :152 should show. The late row is already specified (:169) and the client sends exactly application/json (PD/17-07-PLAN.md:27). | LOW |
| C37 | 17-06 | MEDIUM | recordProblems misses the shape-number bound, orphans and a child-version guard. | partial | app/src/store/transfer.js:479 is the only schemaVersion check (none for a version) and app/src/central/firstCopy.js:91-98 adds the bounds, as cited. But a newer shape raises DATA_VERSION (.planning/notes/2026-12-13-update-pattern.md:25) and an older build is refused 426 before any pull (app/worker/api.js:99). Orphans and the child guard are design notes. | LOW |
| C38 | 17-06 | MEDIUM | lookAtEntries can crash on a set-aside record's malformed fields. | partial | PD/17-06-PLAN.md:189 reads "the record each entry names", and a set-aside record is not on the device, so its fields must come from the note. The crash itself is a guess. | LOW |
| C39 | 17-07 | MEDIUM | Task 2 adds POST cases but its files list leaves out contract.workers.test.js. | partial | PD/17-07-PLAN.md:120 omits it and app/worker/contract.workers.test.js:52 sends no body; but :133 tells the task to send body and contentType in that file, and the file is in the plan's files_modified (:13). | LOW |
| C40 | 17-07 | MEDIUM | api-contract.js must stay import-free and a raw 'nope' must not be stringified twice. | partial | app/src/central/client.test.js:115-116 is as cited. Nothing in the plan adds an import, and a stringified "nope" is still not an object, so the case still answers 400 body. | LOW |
| C41 | 17-08 | MEDIUM | Chunks must be cut after sendOrder, and a version with more than 9 batches needs a rule. | partial | PD/17-08-PLAN.md:24 keeps a version with its batches, and PD/17-01-PLAN.md:34 refuses no version for a missing parent, so order across chunks refuses nothing. More than 9 batches of one version against the cap of 10 is unsaid. | LOW |
| C42 | 17-08 | MEDIUM | failed with nothing waiting (scored as C4), and a stale lastResult after a run that did not end ok. | partial | PD/17-08-PLAN.md:27,138 leave lastResult unset on a failed or signedOut end, but the page shows the Result line only after a press and not after those ends (PD/17-02-PLAN.md:77). | LOW |
| C43 | 17-09 | MEDIUM | The engine's BroadcastChannel is never closed. | partial | PD/17-08-PLAN.md:23 has no close and PD/17-13-PLAN.md:26 removes the provider's listeners only. The leak across tests is a guess. | LOW |
| C44 | 17-09 | MEDIUM | known does not wait for the engine's stored state. | partial | app/src/ui/DeviceState.jsx:65; PD/17-10-PLAN.md:86 means the stored state to show first, and no plan says how. A wrong first paint at most. | LOW |
| C45 | 17-10 | MEDIUM | navigator.onLine is read at render with no offline listener, so the bar does not turn Offline until something else re-renders. | confirmed | PD/17-10-PLAN.md:28,100; PD/17-13-PLAN.md:23 lists online, visible, pageshow and a store change only. WebKit does fire the offline event (measured). | LOW |
| C46 | 17-10 | MEDIUM | The polite region keeps an old line when spokenLine answers null. | partial | app/src/ui/Shell.jsx:676-683 is as cited; PD/17-10-PLAN.md:100 says each change of line sets the status from spokenLine's answer, so null clears it. The claim holds only for a build the plan does not describe. | LOW |
| C47 | 17-11 | MEDIUM | The Result line would show on arrival, from the open run. | refuted | PD/17-11-PLAN.md:25,108 ("the Result line after a press"); PD/17-02-PLAN.md:77 (none after Couldn't send or Sign in again). | n/a |
| C48 | 17-11 | MEDIUM | signIn does not act on flushAllKeptDrafts answering false. | confirmed | app/src/ui/useKeptDraft.js:204-214 (false when a write failed); PD/17-11-PLAN.md:28 ("writes every kept draft ... and then leaves", "never discards ... a draft"); Update refuses on the same failure (app/src/ui/Shell.jsx:545-548). The busy guard is in the pattern the plan reuses (app/src/ui/FirstCopyPanel.jsx:180-183). | MEDIUM |
| C49 | 17-12 | MEDIUM | A change held for a kept draft with no pen open is never announced. | confirmed | .planning/sketches/021-sync-in-the-bar/notices.html:1303 ("A pen or a kept draft open"); PD/17-06-PLAN.md:26 (a kept draft guards); PD/17-12-PLAN.md:24 (said only with a pen open); app/src/ui/useKeptDraft.js:410-417 (a plan draft kept shut below 724). | LOW |
| C50 | 17-13 | MEDIUM | The open check and the open run both go out on every open. | confirmed | PD/17-13-PLAN.md:79 (flagged: side by side); app/src/central/deviceState.js:1-4; app/worker/api.js:97-99; 3 and 2 D1 calls by PD/17-03-PLAN.md:30. A cost against D-14 that the plan flags itself. | LOW |
| C51 | 17-15 | MEDIUM | The board's clock and sample labels differ from the live page. | partial | The labels are already flagged (PD/17-15-PLAN.md:67, PD/17-02-PLAN.md:74). The clock is not, but it sits in block paragraphs whose boxes do not follow the digits; only a comparison of words would trip. | LOW |
| C52 | 17-16 | MEDIUM | The deploy gate asks for a MIGRATE line naming 0002_sync.sql, which deploy.mjs never prints. | confirmed | app/scripts/deploy.mjs:427-434 (wrangler's output is captured; the log line is "MIGRATE PASS"); PD/17-16-PLAN.md:113,126. Task 3's read-back (:137) is what proves the migration. | LOW |

#### Wrong citations

1. app/src/ui/Shell.jsx:545-548 is cited as takeNewBuild (17-11, C48). Those lines are pressUpdate, which calls take(); the behaviour described is right, the name is not.
2. .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs:654-658 is quoted as a wrangler d1 execute call with --persist-to and a persistDir (17-14, a LOW concern). The call there has --local and --config and no --persist-to. Lines 647-648 do say the next startServer call removes the site.
3. Near miss, not counted: app/src/ui/ComponentsPieces.jsx:173 is cited for "After a press: the Lead has focus"; that tag is on line 171.

One claim of fact with no citation is wrong as measured: that SQLite cannot stop a UNION ALL ... ORDER BY ... LIMIT early (C31).

#### What I measured and what I did not

- Measured: the SQLite plan and step counts for the planned GET /api/changes statement, and the two op-row forms, in sqlite3 3.54.0 in memory; navigator.onLine and the offline and online events under context.setOffline in playwright-core WebKit and Chromium.
- Not measured: D1's own SQLite; a navigation under setOffline in WebKit; any test or walk the review says will fail (the Phase 17 code does not exist, so those were read from the current sources and the plan text).
- Not checked: the citations in the review's Summary and Strengths sections; the 10 LOW concerns; app/src/ui/FirstCopyPanel.jsx:323.

### opencode-neon

#### Verdict on lane neon: Phase 17 plan review

Checked by Bishop on 2026-12-15 against the repo at fd079163 (working tree as found, read-only). Paths are from /Users/mark/Documents/projects/sprinkles unless absolute.

Review scored: /private/tmp/claude-501/s/684434159860/scratchpad/review17/gsd-review-opencode-neon.md

#### Counts

- HIGH and MEDIUM concerns in the review: 47 as written (19 HIGH, 28 MEDIUM); 44 after scoring repeats once (the clash-body point appears under 17-01, 17-05 and 17-06; the Sheet code point under 17-01 and 17-06).
- Verdicts: 25 confirmed, 15 partial, 4 refuted. Every HIGH and MEDIUM concern was checked; none is unchecked.
- LOW concerns: 19, counted and not verified (one of them, the applyHeld note under 17-08, is the same point as N23).
- Confirmed findings I rate HIGH: N4, N23, N25.
- Of the 18 distinct points the reviewer rated HIGH: 3 confirmed at HIGH, 8 confirmed at MEDIUM, 0 confirmed at LOW, 7 partial, 0 refuted.

#### Table

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|---|---|---|---|---|---|---|
| N1 | 17-01 | HIGH | decideChange does not pin the locked-version check ahead of the baseRev === current.rev row, so a locked version could be overwritten. | partial | .planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:30,117,155-156 and 17-RESEARCH.md:253,257. The truth at :30 says a differing edit to a locked version is late with no condition on baseRev, but Task 1 (:117) builds "baseRev equal to current.rev is applied" first and no behaviour line names a locked version sent with the current baseRev; a batch never raises its version's rev, so the current-base case is the main-line case. Downstream tests (17-05-PLAN.md:156, 17-08-PLAN.md:29) would very likely catch a wrong order. | MEDIUM |
| N2 | 17-01 | HIGH | madeFrom on a batch is never validated before a D-11 restore or a D-17 kept copy writes its body. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:34 lists every refusal and all are on body; :160-161 write madeFrom.body into the version or a kept copy. 17-05-PLAN.md:33,235 add no madeFrom check (T-17-17 claims the unsafe check "runs on every change"). Only the signed-in maker's own rows are reachable and a device sets a bad pulled version aside, so the reach is the maker's own data. | MEDIUM |
| N3 | 17-01, 17-06 | MEDIUM (twice) | Nothing in the sync path refuses a version whose own Sheet code changed (the store's fixed check and the device's recordProblems both cover other ids only). Scored once. | confirmed | app/src/domain/sheetCode.js:253-264 has kind 'changed' and app/src/store/repository.js:265 throws on it; .planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:34 fixes only recipeId for a version and 17-06-PLAN.md:27,158 name the other-ids clash only. No app write path can produce a changed code, so this is a missing defence, not a live flow. | LOW |
| N4 | 17-01, 17-05, 17-06 | HIGH (twice), MEDIUM (once) | A batch clash where one part clashes and the store keeps its own other part stores a body unlike the one sent; the answer carries no body and the device sets its base to what it sent, so it never gets the store's part. Scored once. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-01-PLAN.md:150,171 (the store's newer tasting stays while the incoming churn wins); 17-05-PLAN.md:27 ("body only for merged and late"); 17-06-PLAN.md:24 ("applied, same and clash set the base to the sent body with the answer's rev"); 17-01-PLAN.md:36 (a pull at or below the base rev is skipped). 17-RESEARCH.md:276 says the base must be the body the store holds. The device stays unequal with nothing waiting, and its next edit goes with a current baseRev and is applied whole over the other device's part. The ladder (17-08-PLAN.md:29) has no mixed-part scenario. | HIGH |
| N5 | 17-02 | MEDIUM | pageBlock's failed lead reads "Couldn't send 0 changes" when a run fails with nothing waiting. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-02-PLAN.md:25 words the failed lead with N and :113-123 test no zero case; 17-08-PLAN.md:26 ends a run failed on any failed request, a pull included. The board draws the state only for a failed send (five-states.html and this-device-page.html, line 2375 notes: "A send failed or was refused"). A stopped pull (Error 1102, D-14) with nothing waiting is an undrawn state the build would word by itself. | MEDIUM |
| N6 | 17-03 | MEDIUM | central-scan's ownerProblems only looks at statements naming records, so a kept_copies or applied_ops statement without maker_id passes the scan. | confirmed | app/worker/central-scan.test.js:61-65 matches the word records only; .planning/phases/17-changes-travel-between-the-devices/17-03-PLAN.md:34 and 17-05-PLAN.md:230 lean on it unchanged, and 17-RESEARCH.md:581,593 name the scan as the control for the new tables. Two-maker behaviour tests (17-03-PLAN.md:141, 17-05-PLAN.md:163,166) cover part of it. | MEDIUM |
| N7 | 17-03 | MEDIUM | The rejecting D1 mock has no batch(), so after the preamble becomes one db.batch the test passes on a TypeError and no longer tests an async rejection. | confirmed | app/worker/api.workers.test.js:262-275 (prepare only); .planning/phases/17-changes-travel-between-the-devices/17-03-PLAN.md:175 moves the preamble to env.DB.batch and :185 requires that test file unchanged. handleApi's catch (app/worker/api.js:117-122) still answers 500, so the test stays green for a different reason. | LOW |
| N8 | 17-04 | MEDIUM | db-upgrade-11.test.js also pins the store list and count (181-182), which fail at 12 with thirteen stores. | partial | app/tests/db-upgrade-11.test.js:181-182 are as cited. The file is in .planning/phases/17-changes-travel-between-the-devices/17-04-PLAN.md:11 files_modified and in Task 1's verify (:101), so the executor meets and fixes it; the action text (:98) names only the version pins. | LOW |
| N9 | 17-05 | HIGH | The write batch guards a version only by its own rev, so a version edit (or a D-11 restore) racing a new batch or child on that version lands on a locked version; a restore that matches no row is not rolled back. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md:29,169 (CAS on the record's own rev; the op row checks only the sent record) and :194-198 (Promise.all tests cover one record only). A batch or child insert does not touch its version's row. 17-RESEARCH.md:361 and :426 asked for exactly this test ("a batch and an edit at once, both orders") and the plan leaves it out. Needs two sends inside one read-to-write window, so rare for one maker. | MEDIUM |
| N10 | 17-05 | HIGH | Two concurrent sends of one opKey with outcome late hit the applied_ops key and answer 500 instead of the stored result. | partial | .planning/phases/17-changes-travel-between-the-devices/17-03-PLAN.md:26 (primary key maker_id, op_key) and 17-05-PLAN.md:169,201 (only the NOT NULL failure retries) support the mechanism. The consequence is one 500 that the device's own tries repeat (17-08-PLAN.md:26), after which the op row answers; nothing is lost, and one device cannot send twice at once unless both locks fail (17-08-PLAN.md:91). | LOW |
| N11 | 17-05 | MEDIUM | Clearing an unknown or already cleared kept id still steps makers.seq, against "writes nothing". | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md:169 ("Clears last: a seq step and the UPDATE of an uncleared row ... read back in the same batch") against :32 ("answers cleared false and writes nothing"); the tests at :163 do not read makers.seq. The effect is a gap in seq, which paging tolerates. | LOW |
| N12 | 17-05 | MEDIUM | Two concurrent creates of different versions with one Sheet code can both commit. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-05-PLAN.md:169 checks the code in the read batch only and the write batch has no code guard. Same narrow window as N9, and both devices must have made the same code. | LOW |
| N13 | 17-06 | HIGH | applyPulled does not drop an older held incoming when a newer rev is applied or adopted, and applyHeld does not re-check the waiting batch on a version, so a held version edit can land under a batch still waiting to be sent. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:25 (apply and adopt say nothing of the incoming field), :29 (applyHeld's only tests are "no longer guarded and still equals its base"), against :36 ("a pulled version that a waiting local batch was made from is held ... whatever order"). 17-09-PLAN.md:27 calls applyHeld on any pen close with no request, so a batch whose send failed can have its version replaced and then go out with the wrong madeFrom. The D-11 ladder rung (17-08-PLAN.md:29) should catch the first half only. | MEDIUM |
| N14 | 17-06 | HIGH | unsent and setAside notes are never removed once the record goes through. | partial | The setAside half is handled: .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:28 (a later pull replaces the note's incoming and retrySetAside removes the note), 17-CONTEXT.md:35 (D-08), and 17-14-PLAN.md:28 walks "the entry goes by itself". The unsent half stands: 17-06-PLAN.md:24,106 never remove an unsent note after a later send succeeds, so "Could not be sent" stays until Clear. | LOW |
| N15 | 17-06 | MEDIUM | Adding keptCopies to the export breaks the exact-shape export test in db-upgrade-11.test.js, a file outside the plan. | confirmed | app/tests/db-upgrade-11.test.js:157-175 (toEqual on the ten keys); .planning/phases/17-changes-travel-between-the-devices/17-06-PLAN.md:7-11 files_modified does not hold it, while Task 3's verify (:193) runs tests/. Also missed by the reviewer: app/src/store/repository.test.js:232 pins exportAll's eight keys and is not in files_modified either. | MEDIUM |
| N16 | 17-07 | MEDIUM | fake-central.test.js runs five hardcoded cases, and the three runners must be told to send body and contentType. | refuted | app/tests/fake-central.test.js:47 is as cited, but .planning/phases/17-changes-travel-between-the-devices/17-07-PLAN.md:32,103,133 already say all three files run the new cases and send body and contentType, and all three are in files_modified (:9,11,13). |  |
| N17 | 17-07 | MEDIUM | send may drop or overwrite X-Sprinkles-Data-Version when it takes extra headers. | refuted | .planning/phases/17-changes-travel-between-the-devices/17-07-PLAN.md:103 already says the one transport call merges the data-version header and the fixed fields with the init; the review names no fault, only a reminder. |  |
| N18 | 17-07 | MEDIUM | chaos.js lacks the delivered-twice and reordered faults that the research ladder names. | confirmed | 17-RESEARCH.md:360,365 (a send delivered twice after another device wrote, two sends reordered; "call it twice, hold a request and release it after the next") against .planning/phases/17-changes-travel-between-the-devices/17-07-PLAN.md:156-160 (loseAnswer, offlineAt, signedOutAt, stoppedAt, slow). A coverage gap against research, not a defect. | LOW |
| N19 | 17-08 | HIGH | sync.js is not told to re-read waiting and lookAt on a store change, so the look-at count in the bar goes stale after Clear. | partial | .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:27 says only "waiting and lookAt are the repository's counts"; 17-10-PLAN.md:100 feeds the bar sync.lookAt; 17-11-PLAN.md:134 has a named test "Clear removes the entry at once and the bar's count drops", with DeviceState.jsx (not sync.js) in its files. The seam is unspecified, but a named test forces it. | MEDIUM |
| N20 | 17-08 | HIGH | How offline, signedOut and failed clear between runs, and how lastSentAt and the counts are read before the first run, are not specified. | partial | .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:27-28 list the fields and say the two times survive a reload, with no first read; 17-10-PLAN.md:86 flags only the waiting count before a first run. Underspecified, with small effect ("Nothing to send." after an offline reload); sub-point 2 is N5. | LOW |
| N21 | 17-08 | MEDIUM | "A version and its batches in one chunk" cannot hold with a cap of 10 once a version has more than nine waiting batches. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:24,135. An import (SYNC-07) can make that many waiting batches. Splitting in sendOrder is safe, so the executor only has to drop an impossible rule. | LOW |
| N22 | 17-08 | MEDIUM | The opKey should include madeFrom. | partial | .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:93 does leave madeFrom out, but no harm follows: a repeat of an applied batch should answer the stored result whatever madeFrom says (17-05-PLAN.md:30), and an unlogged one is decided afresh. | LOW |
| N23 | 17-09 (and 17-08 LOW) | HIGH | The provider calls repository.applyHeld directly and the engine has no applyHeld, so sync.applied never rises on a pen close and the notice and page refresh of 17-12 cannot fire. Scored once. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:23 (createSync returns run, getState, subscribe) and :27 ("revision raised once by each run (or applyHeld)"); 17-09-PLAN.md:27,117 (repository.applyHeld, "with no request"; its test at :114 checks the store change signal only); 17-12-PLAN.md:26 needs the revision with the recipe in recipeIds. After Cancel the recipe page keeps the old record on screen. The 17-12 test (:127) is fed a made-up revision, so only the 17-14 walk (:25) would show it, in wave 9. | HIGH |
| N24 | 17-09 | MEDIUM | DeviceState keeps its own waiting and known beside the engine's, doubling the recount and risking a flash before the engine's state is read. | partial | app/src/ui/DeviceState.jsx:19-65 and .planning/phases/17-changes-travel-between-the-devices/17-09-PLAN.md:25 confirm two sources of waiting (the bar reads the provider's, 17-10-PLAN.md:100; the page reads sync's, 17-11-PLAN.md:108). The doubled scan and the flash are not shown by any plan text. | LOW |
| N25 | 17-10 | HIGH | The plan departs from sync-state-under-724.html in three ways: where the item sits in the DOM, its name without the second phrase, and a 68 header at 320. | confirmed | .planning/sketches/021-sync-in-the-bar/sync-state-under-724.html:2375 draws the item inside div.shell__tools, and its only added rule is .shell__lead min-height (:2313); .planning/phases/17-changes-travel-between-the-devices/17-10-PLAN.md:24,128,134 put it at the end of .shell__lead, "not in the tools", with "no second phrase". README.md:301 says the name is whole ("This device, Update needed, 1 waiting") and app/src/ui/library/BarStatusItem.css:77-86 already hides the second phrase from the eye only. README.md:306 measures 112 at 320; the plan's truth (:31) says 68 at 320. Read from the markup; no browser measurement made here. | HIGH |
| N26 | 17-10 | HIGH | A .shell__lead rule inside the 723.98 block fails the selector list in shell.test.js, and that file is not in the plan. | confirmed | app/src/styles/shell.test.js:190-209 (PHONE_MEDIA at :39) allows eight selectors, not .shell__lead; .planning/phases/17-changes-travel-between-the-devices/17-10-PLAN.md:134 adds the rule there, :7-12 omit the test file, and the task verifies (:103,137) do not run src/styles. | MEDIUM |
| N27 | 17-10 | HIGH | "Keep every existing assertion" in Shell.behind.test.jsx cannot hold. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-10-PLAN.md:100 against app/src/ui/Shell.behind.test.jsx:250-259 (a joined device that is not behind has no item; tools are Search, Import, Export), :226-233 (nothing said at 723) and :401,:430. The tests mount the real provider (:37), which has an engine after 17-09. The file is in files_modified, so this is a wrong instruction. Shell.tools.test.jsx:279-290 breaks only if the item goes in .shell__tools as the board draws (N25). | MEDIUM |
| N28 | 17-10 | MEDIUM | Nothing re-renders the bar when the browser goes offline, so Offline does not show until something else renders. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-10-PLAN.md:28,100 read navigator.onLine at render; 17-13-PLAN.md:114 listens for online only. A Save or a route change re-renders, so the 17-14 walk (:27) passes. | LOW |
| N29 | 17-11 | HIGH | Sign in again pressed offline never reaches sync.offline, so the bar stays on Sign in again. | partial | .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md:28,174 leave the wiring unsaid, but :169 is a named test ("the press offline leaves the page as it is and the bar reads Offline"), so the behaviour is required. | LOW |
| N30 | 17-11 | HIGH | signIn navigates without checking the answer of flushAllKeptDrafts. | partial | app/src/ui/useKeptDraft.js:208-222 can answer false and app/src/offline/newBuild.js:104-110 checks it; .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md:28,174 do not say to. The button stands on /this-device, where no pen is mounted, and kept drafts are already in IndexedDB, so little can be lost. | LOW |
| N31 | 17-11 | MEDIUM | Two focus moves that the board and the library name are not planned: to the Lead after Send now, and to the next row after a Clear that is not the last. | confirmed | .planning/sketches/021-sync-in-the-bar/this-device-page.html:2375 notes: "After Send now the Lead takes focus and the Result line answers"; app/src/ui/library/EntryRow.jsx:5-7; .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md:27,108,134 and 17-15-PLAN.md:22 cover only the last Clear. | MEDIUM |
| N32 | 17-11 | MEDIUM | The Entry list is 640 wide at every width, so To look at overflows below 724. | confirmed | app/src/ui/library/EntryRow.css:4-5 and app/src/styles/tokens.css:603 (--app-col-page: 640px); .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md:30,141 narrow the State block only. this-device-under-724.html draws no entry at all (no sc-entry markup), so this is an undrawn state for Sid and Mark, not a rule to invent. | MEDIUM |
| N33 | 17-11 | MEDIUM | Shell.behind.test.jsx:393-465 asserts no button on This device and is not in the files of 17-11. | confirmed | app/src/ui/Shell.behind.test.jsx:400,431 (no button in the State block) fail once Send now stands; .planning/phases/17-changes-travel-between-the-devices/17-11-PLAN.md:7-13 omit the file while Tasks 2 and 3 verify with src/ui (:144,177). | MEDIUM |
| N34 | 17-12 | HIGH | Rename in the recipe band is not a pen, so a pull for that recipe remounts the page and drops what was typed. | confirmed | app/src/ui/RecipePage.jsx:319-321 (penOpen is derivePenState only), app/src/ui/RecipeBand.jsx:11-13,19-20 (its own renaming and fields state); .planning/phases/17-changes-travel-between-the-devices/17-12-PLAN.md:24-25 remount on recipeIds whenever no pen is open. One or two typed lines, and only when another device's change to that recipe lands during a rename. | MEDIUM |
| N35 | 17-12 | HIGH | A PageStatus anchor in EditRoute puts a second .page-status on the edit route. | confirmed | app/src/ui/CreationPage.jsx:195,420,812 already render PageNotice, which always draws p.page-status (app/src/ui/PageNotice.jsx:50-57); .planning/phases/17-changes-travel-between-the-devices/17-12-PLAN.md:29,135 add another; app/src/ui/Shell.jsx:857-858 states one per page. Two polite regions; they overlap only if both speak at once. No existing test would catch it (see wrong citations). | MEDIUM |
| N36 | 17-12 | MEDIUM | A plan draft kept shut below 724 holds the change but gets no notice, since the notice needs penOpen. | partial | app/src/ui/useKeptDraft.js:413-417 and .planning/phases/17-changes-travel-between-the-devices/17-12-PLAN.md:24 ("in heldRecipeIds with a pen open") are as cited, and notices.html says "A pen or a kept draft open". The sentence ("once you save or cancel") does not fit a width with no pen, so whether a notice belongs there is open. | LOW |
| N37 | 17-12 | MEDIUM | The Save-after-held-change and Cancel paths may miss their notices. | refuted | .planning/phases/17-changes-travel-between-the-devices/17-12-PLAN.md:27 (D-10: the clash sentence when the answer comes) and :127-128 (Cancel then recipeIds; keptRecipeIds) already state both. The real gap on the Cancel path is N23. |  |
| N38 | 17-13 | HIGH | Every open fires GET /api/state and GET /api/changes, and Shell.behind.test.jsx:223 and :247 fail on the second. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-13-PLAN.md:79 flags the two requests itself; app/src/ui/Shell.behind.test.jsx:223,247 pin every request to /api/state and the file is not in :7-11, while Task 2's verify (:126) runs src/ui. The CPU cost claim is overstated; the broken tests are the finding. | MEDIUM |
| N39 | 17-13 | MEDIUM | No plan says a behind device skips the run. | partial | 17-RESEARCH.md:168 has "0. behind? ... -> stop"; .planning/phases/17-changes-travel-between-the-devices/17-08-PLAN.md:143 and 17-13-PLAN.md:79 only set behind from a 426. A behind run still cannot write: the pull is refused with 426 first (app/worker/api.js:99), so STORE-04 holds; the cost is a wasted GET per event. | LOW |
| N40 | 17-14 | MEDIUM | Writing the bad record through Miniflare on the SQLite file of the dev entry is brittle; wrangler d1 execute --local would be simpler. | partial | .planning/phases/17-changes-travel-between-the-devices/17-14-PLAN.md:121 is as described and :107 bans "wrangler d1 execute" in the walk. A preference: the wrangler binary is pinned (15-offline-walk.mjs:14) and the 17-05 harness already uses Miniflare with a local D1. | LOW |
| N41 | 17-14 | MEDIUM | The --signin walk should say it navigates back after the restart. | refuted | .planning/phases/17-changes-travel-between-the-devices/17-14-PLAN.md:26 already says "with the entry restarted signed in, the return to /this-device sends what waited", and :118 points at the Phase 16 mode that does it. app/worker-dev/index.js:82-87 is as cited. |  |
| N42 | 17-15 | MEDIUM | 17-15 reads 17-sync-walk.mjs, which 17-14 makes in the same wave. | confirmed | .planning/phases/17-changes-travel-between-the-devices/17-15-PLAN.md:5-6 (wave 9, depends_on 17-13) and :98,101 (read_first and "as the walk makes it"); 17-14-PLAN.md:5 is wave 9 too. | MEDIUM |
| N43 | 17-16 | MEDIUM | Phase 16 walk steps that pin database version 11 fail on this build and are not named. | partial | .planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs:230,484,501,563 are as cited. .planning/phases/17-changes-travel-between-the-devices/17-16-PLAN.md:23,82 already limit the run to steps "that still apply" and list changed ones, without naming these. | LOW |
| N44 | 17-16 | MEDIUM | The one checkpoint of Task 2 holds the record until Mark has used two devices. | partial | .planning/phases/17-changes-travel-between-the-devices/17-16-PLAN.md:113,126: the resume signal needs the CPU figures, read only after Mark's first two-device row, so Task 3's record waits on him. The LAN answer is not part of the signal, so that half is overstated. | LOW |

#### Wrong citations

1. 17-13 concern: "Research Pattern 4 step 0 says: 0. behind? -> stop". The line is in the System Architecture Diagram, 17-RESEARCH.md:168. Pattern 4 (17-RESEARCH.md:271-279) has no step 0. The point stands (N39).
2. 17-12 concern: app/src/ui/Shell.tools.test.jsx:586 is cited as a test that holds the one-.page-status rule for the edit route. That test mounts a stub paragraph at the edit path (Shell.tools.test.jsx:179), not EditRoute or CreationPage, so it neither asserts the rule there nor would fail on a second notice.
3. Review header: "commit fd079163 (immediately following 974f6b69)". Two commits sit between them (6f987ae7 and 9ce208d7, the plan commits).

Every other file and line cited under a HIGH or MEDIUM concern exists and says what the review quotes.

#### What I did not check

- No test was run and nothing was measured in a browser: this is a reading of plan text, repo code and sketch markup. The N25 board readings come from the board's HTML and README, not from WebKit.
- Citations inside the review's Strengths and LOW items.
- Whether the plans hold defects this reviewer did not raise. One seen in passing: app/src/store/repository.test.js:232 pins exportAll's keys and is outside the files of 17-06 (noted under N15).

### opencode-ergo

#### Verdict: lane ergo, Phase 17 plans

Checked by Bishop, 2026-12-15, read-only. The review holds 26 HIGH and 18 MEDIUM concerns (44); 11 repeat a point made under another plan, so they are scored in 33 rows. Every HIGH and MEDIUM concern was checked. 4 LOW concerns were counted and not checked (17-03 two, 17-06 one, 17-09 one).

Counts: confirmed 18, partial 13, refuted 2.

Paths: plan files are in `.planning/phases/17-changes-travel-between-the-devices/`; the 15 and 16 scripts are in their phase folders; boards are in `.planning/sketches/021-sync-in-the-bar/`.

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|---|---|---|---|---|---|---|
| E1 | 17-01 | HIGH | decidePulled adopts an equal incoming body before the rev-at-or-below-base skip, so a stale page can rewind the base and strand a local edit. | partial | `17-01-PLAN.md:36`, `:200-201`: the order is as claimed. Reaching it needs a page older than the base whose body equals the local body; the run is pull-then-send in sequence under a lock (`17-08-PLAN.md:24-25`) and the store holds only the current row, so only an unlocked second tab plus an A-B-A edit gets there. | LOW |
| E2 | 17-01, 17-06 | HIGH, HIGH | An existing version's Sheet code can change through sync: the store's fixed list and the pull check both look only at other ids. | confirmed | `17-01-PLAN.md:34` (fixed: recipeId only; sheetcode: another id), `17-06-PLAN.md:27`, `:158`; `app/src/domain/sheetCode.js:253-263` has kind changed, `app/src/store/repository.js:34-35` and `:265` refuse it locally, `app/src/store/transfer.js:880` on import. Only a sender other than the app's own save path produces it (`app/src/domain/lineage.js:180-191` keeps the code). | MEDIUM |
| E3 | 17-01 | MEDIUM | parentVersionId, parentVersionLabel and createdAt of a stored version are not held fixed by the send checks. | confirmed | `17-01-PLAN.md:34` names recipeId alone for a version; `app/src/domain/lineage.js:180-191` and `app/src/store/repository.js:265` (createdAt) hold them locally. Same reach as E2: not the app's own save. | LOW |
| E4 | 17-02 | HIGH | pageBlock picks the Send now variant from raw waiting, which does not match the board state by state. | confirmed | `17-02-PLAN.md:25`, `:118`. Board markup (`this-device-page.html:1303`): the Sending button is `sc-btn sc-btn--outline` with aria-busy under 'Sending 3 changes.' (the plan's rule gives filled at waiting 3); '3 things to look at' is outline; Sign in again is filled. The board's own note 'Filled when changes wait or a send failed.' is the sentence the plan copied. | MEDIUM |
| E5 | 17-02, 17-11, 17-15 | MEDIUM, HIGH, MEDIUM | After Send now the Lead should take focus and the Result line should be said by the announcer; no plan assigns either. | confirmed | Board Notes (`this-device-page.html:1303`): 'After Send now the Lead takes focus and the Result line answers', 'The Result line answers; the announcer says it.' `17-11-PLAN.md:26-27`, `:108` give focus only on arrival and after the last Clear; `17-10-PLAN.md:27` says the region speaks the bar's words only; `17-15-PLAN.md:22` checks neither; `app/src/ui/library/ResultLine.jsx:22` is a plain p. | MEDIUM |
| E6 | 17-04, 17-16 | HIGH, MEDIUM, HIGH, HIGH | Phase 16's gate scripts pin database version 11 and 'no status item'; they are in no plan's file list, and 16-check.sh runs them. | confirmed | `16-first-copy-walk.mjs:230`, `:484`, `:501`, `:563`; `16-check.sh:167-189`; `16-behind-conform.mjs:330`; `17-04-PLAN.md:7-14` and `17-16-PLAN.md:7-11` list none of them. `17-16-PLAN.md:82` assumes behind-conform still passes, which line 330 contradicts. Overstated as a blocker: `17-16-PLAN.md:23` runs only 'steps that still apply', so the cost is the first-copy walk's five modes dropped or edited outside any file list. `16-tools-conform.mjs:543` passes with the item in .shell__lead and fails with it in .shell__tools (see E20). | MEDIUM |
| E7 | 17-05 | HIGH | A same answer is not logged, so a repeat after another device's edit is decided again as a clash and the older body wins. | confirmed | `17-05-PLAN.md:30` and `:104` (the plan accepts it: 'loses nothing'); it contradicts `:39` ('answers what the first send answered'). Needs a same answer, a lost reply and another device's edit before the retry; the pull-first run holds the newer body (local differs from base) and then sends the old one. The newer body is kept as a copy, with no screen to put it back (CONTEXT D-05). | LOW |
| E8 | 17-05 | HIGH | The D-11 restore write has no rollback guard: its CAS can miss while the batch commits. | confirmed | `17-05-PLAN.md:29`: the NOT NULL read-back guards the record at its new seq. `:169`: the restore is 'the version's CAS update with expectedRev and its kept row', with no read-back; an UPDATE that matches no row is not an error. `:193-199` test the race on the record only. Result in that race: the batch stored, the version not restored, a kept row naming a body that was not replaced. | MEDIUM |
| E9 | 17-05 | HIGH | 'Before any D1 call' contradicts the pipeline, which reads central_meta before the route handler. | refuted | `app/worker/api.js:103` and `:114` are today's code. `17-05-PLAN.md:122` puts readChanges (415, 413, 400) before the preamble and before any D1 call, and `app/worker/api.js` is in its files_modified (`:12`). Left unsaid: where these stand in the order `17-03-PLAN.md:30` lists. |  |
| E10 | 17-05 | MEDIUM | The read batch's key and opKey lookups could pass D1's bound-parameter cap; json_each is not named. | partial | `17-05-PLAN.md:169` is silent, but `17-RESEARCH.md:582` (in the plan's context list) says 'json_each for any list so the 100-parameter cap holds', and `app/worker/seed.js:31-35` is the pattern. The cap itself is taken from research, not measured. | LOW |
| E11 | 17-06, 17-09, 17-12, 17-13 | HIGH, HIGH, MEDIUM, HIGH | The open-pen guard is per tab, so a pull in another tab can land under a clean pen or inside the 250 ms before a draft is written, and typed work can be lost. | confirmed | `17-06-PLAN.md:107`, `17-09-PLAN.md:24`, `:78` (flagged, with 'no ink is lost'). `app/src/ui/useKeptDraft.js:513` (250 ms), `:369-374` (a misfit draft is deleted quietly); `app/src/domain/draft.js:323` (a plan draft fits by the version's rows); `app/src/ui/useVersionPen.js:257`, `:272` (Save refused as changed, for good, once the stored version moved). `17-12-PLAN.md:24` gives no notice for a pen open with its recipe in recipeIds. So a clean pen typed into after the other tab's pull cannot be saved and is dropped at reload when rows changed. Needs two tabs on one device and another device's edit to that version. | MEDIUM |
| E12 | 17-06 | MEDIUM | Pulled records skip the import's parent and recipe checks, so shape-valid orphans can be stored. | partial | `17-06-PLAN.md:27` runs the per-record validators only; `app/src/store/transfer.js:844-871` holds the relational checks. The store refuses a batch without its version (`17-01-PLAN.md:34`), so an orphan needs the parent set aside on this device, and the plans expect that case (`17-06-PLAN.md:25`, `17-02-PLAN.md:76`). What the screens do with one is not planned and was not checked here. | LOW |
| E13 | 17-07 | MEDIUM | The contract cases do not compare merge semantics between the fake and the Worker. | partial | `17-07-PLAN.md:32` (not `:29`). Both call the same decideChange (`17-07-PLAN.md:31`, `17-05-PLAN.md:26`), and `17-14-PLAN.md:23-24` walks clash and late on the real Worker. Link computation, op log and kept ids are separate code with no shared fixture. | LOW |
| E14 | 17-07 | MEDIUM | The chaos rung against the real Worker is absent. | partial | `17-RESEARCH.md:361` asks for it. The chaos wrapper is fake-only (`17-07-PLAN.md:33`, `17-08-PLAN.md:29`), but `17-05-PLAN.md:152`, `:194-198` cover a repeated opKey and two sends at once in workerd. Missing: Promise.all of a batch and an edit to its version in both orders, the case that would show E8. | MEDIUM |
| E15 | 17-08 | HIGH | How the engine's waiting and lookAt are refreshed is not specified, so the state can go stale. | partial | `17-08-PLAN.md:27` says only 'the repository's counts'. Waiting is already recounted by the provider on every store change (`app/src/ui/DeviceState.jsx:28`, `:50-63`; `17-10-PLAN.md:100` passes that waiting), and `17-11-PLAN.md:134` tests that Clear drops the bar's count. Other-tab staleness is E27. | LOW |
| E16 | 17-08 | HIGH | A per-record refusal must set failed so the bar says Couldn't send. | refuted | The boards draw a refused record as a To look at entry: 'Could not be sent. Everything else went. It is still on this device.' (`this-device-page.html:1303`, entry 3), under the bar's '1 thing to look at' (`notices.html:1303`). `17-06-PLAN.md:24` and `17-02-PLAN.md:27` do that. Couldn't send is the board's word for a failed send. |  |
| E17 | 17-08 | MEDIUM | Sending at 500 ms has nothing that notifies subscribers. | confirmed | `17-08-PLAN.md:27`; the test at `:137` reads getState with a fake now, so it passes with no notification. `:34` and `:140` allow setTimeout only inside the tries' sleep, which rules out the display timer `17-RESEARCH.md:278` names. One slow request would never show Sending in the bar or on the button (`17-11-PLAN.md:26`). | MEDIUM |
| E18 | 17-08, 17-11 | MEDIUM, MEDIUM | The Result count on a partly refused send and the order of To look at are not pinned. | confirmed | `17-08-PLAN.md:27`, `:138`: lastResult's count is not defined when a record was refused. `17-06-PLAN.md:30`: 'in seq order', against the board's 'the page lists each, newest first' (`this-device-page.html:1303`); notes have no seq. | LOW |
| E19 | 17-09 | HIGH | useSyncExternalStore loops if getState returns a fresh object each call. | partial | `17-09-PLAN.md:25`, `:91`; `17-08-PLAN.md:27` does not say the object is kept. The plan's own first jsdom render (`17-09-PLAN.md:91`) fails at once on a fresh object, so it cannot get past the tracer task. | LOW |
| E20 | 17-10 | HIGH | Under 724 the board puts the item in .shell__tools; the plan puts it at the end of .shell__lead. | confirmed | `17-10-PLAN.md:24`, `:128`, `:134` ('at the end of .shell__lead ... and not in the tools'). Board markup at 678 (`sync-state-under-724.html:2375`): `</div><div class="shell__tools"><a data-status="attention" class="sc-ring sc-status"`, and its note: 'first in the header's tools, where it stands from 724 up'. `app/src/styles/shell.css:94-98` is the left group. | MEDIUM |
| E21 | 17-10, 17-15 | HIGH, MEDIUM | Leaving out the second phrase under 724 drops the waiting count from the link's name. | confirmed | `17-10-PLAN.md:134` ('no second phrase'), `:128`. `.planning/sketches/021-sync-in-the-bar/README.md:301`: 'its name is whole (This device, Update needed, 1 waiting)'. `app/src/ui/library/BarStatusItem.css:77-85` already clips the second phrase below 984 and keeps it in the name. `17-15-PLAN.md:21-22` does not hold the name. | MEDIUM |
| E22 | 17-10 | HIGH | The header is not 68 at 320 for the longest phrases; the board says 112. | confirmed | `17-10-PLAN.md:31` ('the header is 68 at 723 and at 320'); `.planning/sketches/021-sync-in-the-bar/README.md:306`: at 320 the item stands under the wordmark, header 112, two of eight phrases. 320 is a smaller iPad's Slide Over; the 1366 iPad's narrowest window is 375. | LOW |
| E23 | 17-10 | MEDIUM | 'Up to date' before the first run can be untrue. | partial | `17-10-PLAN.md:86` flags it; the board (`five-states.html:1303`) defines it as 'Nothing waiting, and the last check went through.' It lasts until the first run answers and is a flagged assumption. `app/src/ui/DeviceState.jsx:65-67` is cited rightly. | LOW |
| E24 | 17-11 | HIGH | Sign in again leaves even when the draft flush answers false. | partial | `17-11-PLAN.md:28`, `:168`; `app/src/ui/useKeptDraft.js:208-222`; `app/src/ui/useNewBuild.js:17-26`. The button is on /this-device, where no pen is mounted (writers register from a mounted pen, `useKeptDraft.js:530-543`), so false can only come from a just-unmounted pen's failed write. | LOW |
| E25 | 17-12, 17-15 | HIGH, MEDIUM | A late kept copy is announced 'Updated from another device.' instead of the copy-kept notice. | partial | `17-08-PLAN.md:27`, `17-12-PLAN.md:28`, flagged at `:87`. The boards draw no late notice, and the copy-kept sentence ('The last change was kept') is untrue of a late edit; the entry and the bar still tell the maker. It is on Mark's look row, though after the deploy (E33). | LOW |
| E26 | 17-12 | MEDIUM | EditRoute taking PageStatus from router.jsx makes an import cycle. | partial | `app/src/router.jsx:14`, `:123`; `17-12-PLAN.md:29`, `:135`; `app/src/ui/PageNotice.jsx:50-57` is the same card. The cycle runs (exported function declarations are hoisted); it is a structure cost. | LOW |
| E27 | 17-13 | HIGH | 'ran' is posted only after a run that applied something, so another tab keeps a stale waiting count after a send-only run. | partial | `17-08-PLAN.md:25` (not `:26`), `:139`; `17-13-PLAN.md:25`. The other tab's count is stale until its next event (it runs on becoming visible), then corrects itself. | LOW |
| E28 | 17-13 | HIGH | A run skipped because another tab holds the lock is not run again when the lock is released. | partial | `17-08-PLAN.md:25`; `17-13-PLAN.md:25` (re-read, no request). `17-RESEARCH.md:273` allows 'BroadcastChannel, or the next event'. A Save in the tab that lost the lock waits for the next event with the bar reading N changes waiting, which is true. | LOW |
| E29 | 17-14 | HIGH | The walk relies on context.setOffline, which the existing harness refuses to use. | confirmed | `17-14-PLAN.md:23`; `16-first-copy-walk.mjs:8-9` and `15-offline-walk.mjs:10-11`: 'never used (research Q9: it breaks every navigation in WebKit)'. Not re-measured here. Stopping the server takes both contexts offline at once, so --late's 'either order' needs another mechanism. | MEDIUM |
| E30 | 17-14 | HIGH | startServer removes and remakes its site on every call, so a restart loses the central D1. | confirmed | `15-offline-walk.mjs:154-160` ('Every call makes a FRESH scratch site ... its local D1 starts empty'); `17-14-PLAN.md:28`, `:121` stop the entry, write the bad record, then restart; `:26` restarts twice for --signin. --set-aside cannot work as written; --signin passes against a fresh seed. | MEDIUM |
| E31 | 17-14 | MEDIUM | Fixing the record in D1 needs a new seq past the device's cursor; the plan does not say so. | confirmed | `17-14-PLAN.md:28`, `:121`; `17-06-PLAN.md:27-28`: the cursor advances past a set-aside record and only a later pull replaces the note's incoming. No rev, seq or makers.seq write is named. | LOW |
| E32 | 17-15 | MEDIUM | The conformance list leaves out 723, 507 and 320. | confirmed | `17-15-PLAN.md:21` holds 678, 600 and 375; the board and `.planning/sketches/021-sync-in-the-bar/README.md:306` measure 723, 507, 375 and 320 for the longest phrase. `17-14-PLAN.md:30` adds 393 only. | LOW |
| E33 | 17-16 | MEDIUM | The flagged entry words reach Mark's look row only after the deploy. | confirmed | `17-16-PLAN.md:116-117` (deploy, then the rows; the reviewer cited `:122-128`); `17-14-PLAN.md:143` lists look-sync-entry-words; `17-02-PLAN.md:75`. `17-CONTEXT.md:62`: 'The words on the boards are the words that ship'. Words no board draws go live before Mark sees them. | MEDIUM |

#### Severity I give the confirmed rows

- HIGH: none.
- MEDIUM (12): E2, E4, E5, E6, E8, E11, E17, E20, E21, E29, E30, E33.
- LOW (6): E3, E7, E18, E22, E31, E32.

#### Wrong citations

Six, all the right file with the wrong line; no cited file is missing.

1. `17-01-PLAN.md:33` for the fixed-field checks: they are on line 34 (33 is the two-new-batches truth).
2. `17-07-PLAN.md:29` for the contract cases: line 32 (29 is the 503 rule).
3. `17-08-PLAN.md:27` for 'the ladder runs over the fake': line 29 (27 is getState). The same line is cited rightly for keptRecipeIds.
4. `17-08-PLAN.md:26` for 'ran posted only after a run that applied something': line 25 (26 is the retry rule).
5. `17-12-PLAN.md:27` for the late copy's 'Updated from another device.': line 28 (27 is the D-10 Save).
6. `17-16-PLAN.md:122-128` for the look row after the deploy: the order is on lines 116-117 (122-128 are the task's verification and resume signal).

The board citations (`this-device-page.html:1303`, `five-states.html:1303`, `notices.html:1303`, `sync-state-under-724.html:2375`) are real: each board is one line of its file. Every repo code citation checked says what the review claims.

#### Not checked

- Nothing was run: the plans describe code that does not exist yet, so every verdict is from plan text, the current code and the boards' markup.
- Whether context.setOffline breaks WebKit navigation (E29) is the repo's own recorded finding, not re-measured.
- D1's 100-parameter cap (E10) is taken from the research file.
- What the screens do with a version or batch whose parent is not on the device (E12).
- The citations in the review's Strengths sections, and the 4 LOW concerns.

### opencode-glm

#### Verdict: lane glm (gsd-review-opencode-glm.md), Phase 17 plans

Checked 2026-12-15 by Bishop against the plan text and the repo at HEAD fd079163. Read-only. No test, walk or build was run; every verdict is from reading the cited lines.

Paths: `17-NN` means `/Users/mark/Documents/projects/sprinkles/.planning/phases/17-changes-travel-between-the-devices/17-NN-PLAN.md`; `app/...` is under `/Users/mark/Documents/projects/sprinkles/`.

The review holds 3 HIGH bullets and 8 MEDIUM bullets. After merging repeats (the false clash is stated in 17-01, 17-06 and 17-08; the refused record in 17-05 and 17-06) that is 2 HIGH and 6 MEDIUM points, all checked. 25 LOW bullets counted, not verified.

**Counts: confirmed 4, partial 4, refuted 0. Unchecked HIGH or MEDIUM: 0.**

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|----|------|-------------------|-------|---------|----------|-------------|
| G1 | 17-01, 17-06, 17-08 | MEDIUM | After a send whose reply is lost, a second save of the same record before the next run is answered as a clash and the device's own earlier body is kept as a "Changed on two devices" copy; the ladder only tests the lost reply with the same body repeated. | confirmed | `17-01:200-204` decidePulled adopts only when incoming equals local, otherwise a waiting local record holds; `17-08:93` the opKey includes the body, so the second save is a new key the op log does not know; `17-01:29` and `17-01:163` a stale base with different content is a clash that keeps the stored body; `17-08:29` the ladder rung is "a lost answer repeated"; `17-RESEARCH.md:274` says pull-first covers the lost reply only when the returned body equals the local one. It also hits a new batch: with base null every differing part counts as changed on both sides (`17-01:171`), so churn recorded, reply lost, tasting added on the same device is a clash. Nothing is lost. | MEDIUM |
| G2 | 17-03 | MEDIUM | The "exactly two D1 calls" claim is tested for a seeded maker only; a new maker's first request makes more calls and has no count. | partial | `17-03:170` counts a seeded maker only, and `17-03:175` shows the insert, read-back and ensureSeeded follow on a first request, so the fact is right. But the truth is already worded "a seeded maker's GET" (`17-03:30`) and the first request is held by seed.workers.test.js unchanged (`17-03:171`, `17-03:185`), so nothing is unbounded. A nice-to-have test. | LOW |
| G3 | 17-05, 17-06 | HIGH | A record the store refuses stays waiting for ever, with no planned way to clear, fix or park it. | partial | `17-06:106` says it plainly as a flagged assumption: "A refused record stays waiting and is sent again at each run"; no plan lets the waiting count fall for a record the maker cannot change, and a Sheet code cannot be edited (`app/src/domain/sheetCode.js:5-7`). Overstated in three ways: the plans do give the maker something (`17-02:27` the board's own entry "Could not be sent. Everything else went. It is still on this device.", `17-11:133` Open and Clear on it, `17-06:31` Clear on a note); a refusal is a result inside a 200 answer (`17-05:27`), not a failed request, so the three tries of `17-08:26` do not apply and `17-08:24` stops the re-run loop; and the realistic causes are near zero (a new Sheet code is a 40-bit hash of a random id, `app/src/domain/sheetCode.js:160-165`; schemaVersion is set once, `app/src/domain/batch.js:189`). CONTEXT.md does not decide the end state, so it is worth one written decision. | MEDIUM |
| G4 | 17-05 | MEDIUM | The retry after a rolled-back write batch is triggered by matching D1's error text. | confirmed | `17-05:201` "on a batch failure whose cause is the op row's NOT NULL (the D1 error message names the constraint) ... any other D1 error goes to handleApi's 500". RESEARCH.md never verifies the message text. The consequence is small: a mismatch gives 500, the batch has already rolled back, and the device's own three tries (`17-08:26`) read and decide again. The workerd test at `17-05:196` pins the local wording only. | LOW |
| G5 | 17-03, 17-05 | MEDIUM | `applied_ops.body` has no stated purpose. | partial | True that no sentence says what the column holds: `17-03:26` lists "body nullable" and nothing more. It can be worked out: a repeat answers "the stored result" (`17-05:30`) and a result carries a body "only for merged and late" (`17-05:27`), so the column is that body. The gap is one missing sentence, plus no test of a repeated merged opKey (`17-05:152` names applied and late only). | LOW |
| G6 | 17-10 | HIGH | "In Shell.behind.test.jsx keep every existing assertion" cannot be done: existing tests assert the opposite of what the plan builds. | confirmed | `17-10:100` says keep every existing assertion and add one "that a joined device that is not behind now shows the item". `app/src/ui/Shell.behind.test.jsx:250-259` mounts the provider over a joined device that is not behind and expects `item(container)` null and the tools to be Search, Import, Export; after `17-09:25` every mounted provider carries sync, so the two cannot both pass. `:226-240` is contradicted in its name and its empty-region assertion (`17-10:24`, `17-10:27`); its item assertion still passes only because the selector is scoped to `.shell__tools`. The reviewer missed two more in the same file: `:393-404` and `:430-431` (no status item, no button). 17-10 Task 1's own verify runs this file, so the executor is certain to hit it; the outcome is a stop or a recorded deviation, not a wrong build. | MEDIUM |
| G7 | 17-11 | MEDIUM | ThisDevicePage.test.jsx:107 pins "no button" on the not-behind page; the plan adds Send now and does not say the test changes. | partial | The test is there and says that (`app/src/ui/ThisDevicePage.test.jsx:107-122`, and the it.each after it). But it mounts a bare context `{ behind, waiting, known }` with no sync (`app/src/ui/ThisDevicePage.test.jsx:47`), and 17-11 scopes R4_Page to "a joined device" (`17-11:25`), so whether it must change depends on the build; the file is in files_modified (`17-11:9`) and 17-11 has no keep-every-assertion rule. The point bites harder where the reviewer did not look: `app/src/ui/Shell.behind.test.jsx:400` and `:431` assert no button through the real provider, 17-11's verify runs all of `src/ui` (`17-11:144`), and that file is not in 17-11's files_modified (`17-11:7-13`). | LOW as cited (MEDIUM for the Shell.behind.test.jsx case) |
| G8 | 17-14 | MEDIUM | `--set-aside` stops the dev entry and writes to its SQLite file, which depends on where the entry keeps that file. | confirmed | `17-14:121` "the same SQLite file the entry reads, opened with Miniflare's D1 from app/node_modules after the entry is stopped". The path is wrangler's own and no plan names it. As claimed this is a note to write down; a failure would be a loud WALK FAIL. | LOW |

#### Wrong citations and unsupported statements (3)

1. `Shell.behind.test.jsx:249` (17-10 HIGH): the test "a device that is not behind has no status item" starts at line 250; 249 is blank. One line off, the text is right.
2. 17-10 suggestion "Add Shell.behind.test.jsx to files_modified": it is already there (`17-10:12`, and in Task 1's files at `17-10:92`).
3. 17-05 HIGH: "the bar reads 'Couldn't send · 1 waiting' forever, and each event costs three failed requests". No plan line says this. A refusal is a per-change result in a 200 answer (`17-05:27`); the three tries are for failed requests (`17-08:26`); the unsent note is a To look at entry (`17-06:30`), so by `17-02:22` the bar would read "1 thing to look at · 1 waiting", then "1 change waiting" after Clear.

Imprecise, not counted: G8 says the mode "edits its SQLite file directly"; the plan opens it through Miniflare's D1 (`17-14:121`).

#### Found while checking, not credited to the reviewer

- `--set-aside` and `--signin` both restart the dev entry. The exported `startServer` removes and recreates the scratch site on every call, so the local D1 starts empty: "A walk that restarts keeps the browser's origin and the device's store, never the central rows" (`.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:154-160`). A record written to the stopped entry's file is gone after a restart through that helper, and the central rows and seq start again under a device whose cursor and bases are from the old store. 17-14 names startServer as its key link (`17-14:45`) and does not plan a restart that keeps the site. This is the stronger form of G8 and I would rate it MEDIUM.
- 17-10 and 17-11 between them break four tests in `app/src/ui/Shell.behind.test.jsx` (`:226`, `:250`, `:393`, `:407`), not the two the review names.

#### Not checked

- The 25 LOW concerns.
- The citations in the review's Strengths lists, except `Shell.jsx:324` (right).
- Whether production D1 words a NOT NULL failure as workerd does (G4): not measurable here.
- Nothing was run: no test, walk, build or browser.

### opencode-deepseek

#### Verdict: deepseek lane, Phase 17 plans

Checked by Bishop on 2026-12-15 against HEAD fd079163. Read-only; nothing was run or built (the plans describe code that does not exist yet).

Paths: plan files are in `/Users/mark/Documents/projects/sprinkles/.planning/phases/17-changes-travel-between-the-devices/`; `app/...` and `.planning/...` are under `/Users/mark/Documents/projects/sprinkles/`.

Review scored: `/private/tmp/claude-501/s/684434159860/scratchpad/review17/gsd-review-opencode-deepseek.md`

#### Counts

- The review holds 47 HIGH or MEDIUM bullets under the plans and 6 cross-plan findings. The cross-plan findings and 8 per-plan bullets repeat other bullets, so 39 distinct concerns are scored. All 39 were checked; none is unchecked.
- confirmed 15, partial 21, refuted 3.
- LOW concerns counted and not verified: 13.
- My severity for the 36 confirmed or partial rows: HIGH 2, MEDIUM 7, LOW 27.

#### Table

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|----|------|-------------------|-------|---------|----------|-------------|
| DS1 | 17-01 | HIGH | decideChange fixes only recipeId on a stored version, so a sent version can change its sheetCode (or createdAt) at the store, which the device store refuses today. | confirmed | `17-01-PLAN.md:34` fixed fields for a version are recipeId only and the sheetcode refusal is "another version id already holds"; `app/src/store/repository.js:34` runs sheetCodeProblems, whose `changed` kind (`app/src/domain/sheetCode.js:218-226`) refuses a same-id code change; `17-06-PLAN.md:27` checks pulled codes against other ids only, so neither end carries the rule. Needs a client that sends a changed code, which no device save path does. | MEDIUM |
| DS2 | 17-01 | MEDIUM | A new version is accepted at the store without checking that its recipe or parent exists. | confirmed | `17-01-PLAN.md:34` refuses a batch whose version is missing (reason version) but has no such check for a version; `17-05-PLAN.md:160` lets the rest of a send go on after a refusal, so a refused recipe leaves its version stored alone. Rare (a recipe refused for id, shape, size or unsafe key). | LOW |
| DS3 | 17-01 | MEDIUM | decideChange returns one keep and an optional restore and the plan does not define a result shape for a D-11 change that writes several records. | refuted | `17-01-PLAN.md:117` defines `{ outcome, write, body, keep, restore, reason }`; `17-01-PLAN.md:160-161` gives restore its own id, body, expectedRev and nested keep, and the locked case a keep that names tbl versions and the id. |  |
| DS4 | 17-02 | MEDIUM | spokenLine has no rule for a null previous, so every app open could say "Up to date." | partial | `17-02-PLAN.md:28` allows "Up to date." only after Offline, attention or a visible wait, which a first render is not, so the claimed consequence is excluded; the fact that no behaviour line tests a null previous is right (`17-02-PLAN.md:122`), and `17-10-PLAN.md:100` does speak "2 changes waiting." on first render. | LOW |
| DS5 | 17-02 | MEDIUM | Entry words the boards do not draw (recipe clash with "Open recipe", the late-child sentence, the name without a recipe) ship before Mark has approved them. | confirmed | `17-02-PLAN.md:75-76` flags them and puts them on a look row "at the phase end (plan 17-16)"; `17-16-PLAN.md:96` lists them under Open at UAT, after the deploy; `17-CONTEXT.md:62` says the words on the boards are the words that ship. | MEDIUM |
| DS6 | 17-03 | HIGH | A device that takes its first copy after kept copies exist never receives the older kept copies, because first copy reads records only and sets the cursor to the last record seq. | confirmed | `app/worker/api.js:69` selects from records only; `app/src/central/firstCopy.js:165,278` stores the last record seq as the cursor; `17-08-PLAN.md:24` pulls "every page after the cursor"; `17-03-PLAN.md:28` serves kept rows only on /api/changes; firstCopy.js and /api/copy are in no plan's files_modified, and the ladder joins both devices before any change (`17-08-PLAN.md:170`). Breaks D-04, D-06 and D-07's agreeing count (`17-CONTEXT.md:31-34`) for a later or re-joined device. | HIGH |
| DS7 | 17-03 | MEDIUM | Seq uniqueness across records and kept_copies is convention only; a duplicate would drop an item at a page edge. | partial | Fact right: `app/worker/migrations/0001_central.sql:23` and `17-03-PLAN.md:26` give each table its own unique index. The suggested single allocator already exists: `17-05-PLAN.md:29` takes every seq from the makers counter inside the write batch, and `17-03-PLAN.md:31` states the invariant. Consequence needs a future writer that skips the counter. | LOW |
| DS8 | 17-03 | MEDIUM | The route is deployable from wave 1 but the deploy's outside check gains /api/changes only in plan 17-16. | confirmed | `app/scripts/deploy-checks.mjs:151` lists /api/state and /api/copy; `17-03-PLAN.md:62` calls main safe to deploy; `17-16-PLAN.md:24,96` adds the path. The same auth pipeline answers every /api route, so exposure is small. | LOW |
| DS9 | 17-04 | MEDIUM | OLD_COMMIT 974f6b69 is a docs commit, not the deployed Phase 16 build. | partial | Fact right: `git show --stat 974f6b69` touches two .planning files; `17-04-PLAN.md:83,125` pins it. But a SHA pins a whole tree; `git show 974f6b69:app/src/store/db.js` has DB_VERSION = 11 (line 12), which is what the trial needs. Not proven: app/ differs from the deployed commit c202c0ec by 25 files (`git diff --stat c202c0ec 974f6b69 -- app/`), so the plan's "the build Phase 16 shipped" is loose. | LOW |
| DS10 | 17-05 | HIGH | opKey is client-made and the Worker does not check it against the change, so a reused or colliding key answers another change's stored result. | partial | Fact right: `17-05-PLAN.md:33` accepts any 1 to 128 character string and `17-03-PLAN.md:26` keys applied_ops on maker_id and op_key. Overstated: keys are per maker, and `17-08-PLAN.md:93` makes them SHA-256 of tbl, id, baseRev and body, with a 64-bit FNV fallback (`app/src/domain/firstVersion.js:87-103`) the plan already flags for review. Comparing the op row's tbl and id (already columns) would be a cheap guard. | LOW |
| DS11 | 17-05 | HIGH | Sheet-code uniqueness is checked in the read batch and written in a separate batch, so two concurrent creates can both store one code. | partial | Mechanism right: `17-05-PLAN.md:29` guards a write only by the record's own rev, and `17-03-PLAN.md:26` drops the generated column, so nothing at the database stops it. It needs two devices to draw the same random XXXX-XXXX code and send within the same instant; a non-concurrent collision is refused (`17-05-PLAN.md:161`). | LOW |
| DS12 | 17-05 | HIGH | A same outcome is not logged, so a repeated same send after a lost reply can become a false clash. | partial | `17-05-PLAN.md:104` says so and accepts it ("loses nothing"). Overstated: `17-08-PLAN.md:24` pulls before it sends and `17-01-PLAN.md:36` adopts an equal incoming body, so a send answers same only when the equal body landed between that run's pull and its send, the reply is then lost, and another device changes the record before the retry. Result is a kept copy, nothing lost; not a CLASH-01 breach, since the content differs by then. | LOW |
| DS13 | 17-05 | MEDIUM | The D-17 "unless an equal late copy is already kept" test is read-then-write, so two concurrent batches can each insert the same late copy. | partial | Mechanism right (`17-05-PLAN.md:31,169`; kept ids come from the opKey, `17-05-PLAN.md:103`, so two different batches make two rows). Needs two batches with one madeFrom body sent in separate requests at once; one device runs under a lock and judges a version's batches in one chunk (`17-08-PLAN.md:24`). Consequence is a second To look at entry. | LOW |
| DS14 | 17-05 | MEDIUM | One rev, seq and kept_id per op row cannot hold a D-11 change that restores a version, keeps a copy and writes a batch, and no test repeats such a send. | partial | Fact right: `17-03-PLAN.md:26` has one nullable kept_id while `17-05-PLAN.md:27` answers keptIds, and the repeat tests (`17-05-PLAN.md:152`) cover applied and late only. Small consequence: kept ids are derivable (`17-05-PLAN.md:103`), `17-06-PLAN.md:24` does not read keptIds, and the restore and kept rows reach the device by the second pull (`17-08-PLAN.md:24`), not by the answer. | LOW |
| DS15 | 17-06 | HIGH | recordProblems runs the shape validators but not an import's parent and recipe gates or the same-id Sheet-code rule, so a pulled version can land without its recipe or parent. | confirmed | `17-06-PLAN.md:27` names validateRecipe, validateVersion, validateBatch and the code rule "against the stored versions of other ids"; the gates are at `app/src/store/transfer.js:845-868`; `17-06-PLAN.md:25` itself allows "recipeId null when the recipe is not on this device". A set-aside recipe therefore leaves its versions stored alone, and the device's own export would fail the recipe gate on import. Only arises once a record is set aside. | MEDIUM |
| DS16 | 17-06 | MEDIUM | One transaction per page means an unexpected write error aborts the whole page and the cursor never advances. | partial | Fact right (`17-06-PLAN.md:25,27`). The consequence needs a write that fails after passing the checks; pulled bodies are parsed JSON, so a clone error cannot occur, and a quota error would stop any design. No plan says what a repeated page failure shows. | LOW |
| DS17 | 17-06 | MEDIUM | A new batch from another device is applied while its version has a waiting local edit. | partial | Fact right: `17-01-PLAN.md:36` applies when there is no local record, and the hold covers only a version a waiting local batch was made from. Transient: the same run sends the edit, the store answers late, and `17-06-PLAN.md:24` puts the store's body back; the batch carries its own snapshot (`17-01-PLAN.md:34`). It persists only if the send fails after the pull. | LOW |
| DS18 | 17-07 | MEDIUM | The shared contract holds only easy cases, and the fake computes decideChange's links with its own code, so the fake and the Worker can drift on lock, child, Sheet-code and kept-late lookups. (Two bullets, one point.) | confirmed | `17-07-PLAN.md:32` lists first page, later page, bad paging, 405, empty send, one create, 415 and 400; `17-07-PLAN.md:133` builds links "from its own list (the same lookups changes.js makes)"; the two-device ladder runs on the fake only (`17-08-PLAN.md:29`). The real-Worker walk covers clash and D-11 (`17-14-PLAN.md:23-24`) but not D-17, child lock or the repeat. | MEDIUM |
| DS19 | 17-08 | HIGH | The engine is not told of repository changes, so the bar and the lists go stale after a Save or a Clear. (Also raised under 17-10, 17-11 and cross-plan 2.) | partial | The waiting half is wrong: `17-10-PLAN.md:100` passes barLine the device state's own waiting, recounted on every store change (`app/src/ui/DeviceState.jsx:28,50-62`), and the page list re-reads on store change (`17-11-PLAN.md:141`). The lookAt half stands: `17-10-PLAN.md:100` reads sync.lookAt, the engine re-reads counts only in a run or on a ran message (`17-08-PLAN.md:27`, `17-13-PLAN.md:25`), yet `17-11-PLAN.md:27` promises the bar's count drops on Clear. | MEDIUM |
| DS20 | 17-08 | MEDIUM | getState is read through useSyncExternalStore but no plan requires it to return a cached object. | confirmed | `17-09-PLAN.md:25,91` uses useSyncExternalStore(subscribe, getState, server snapshot); nothing in `17-08-PLAN.md:23-27,108` says the snapshot is stable. A fresh object each call throws in React on the first render, so plan 17-09's own jsdom test would show it at once. | LOW |
| DS21 | 17-09 | HIGH | The provider calls repository.applyHeld directly, so the engine never raises applied.revision and the page neither re-reads nor says "Updated from another device." after the pen closes. (Also raised under 17-08 and 17-12 and cross-plan 2.) | confirmed | `17-09-PLAN.md:27,117` call the repository; the engine exposes only run, getState and subscribe (`17-08-PLAN.md:23`); `17-12-PLAN.md:24-26` and `17-10-PLAN.md:29` refresh only on applied.revision; 17-12's files_modified hold neither DeviceState.jsx nor sync.js, and 17-13 does not mention applyHeld. The direct call also empties the held record, so a later run has nothing to report. The board requires it: `.planning/sketches/021-sync-in-the-bar/notices.html:1303` (Notes, Where: "after Save or Cancel the page shows the newer record and says Updated from another device. again"); `17-14-PLAN.md:25` walks it. | HIGH |
| DS22 | 17-08 | MEDIUM | A refused record stays waiting and is sent again at every run, with no defined retry rule. | partial | The fact is the plan's own stated design, not a gap: `17-06-PLAN.md:106` says a refused record is sent again at each run and a cleared note reopens only when the body has changed; `17-08-PLAN.md:24` keeps newWork from looping on it. The repeated request per event is real and small. | LOW |
| DS23 | 17-09 | MEDIUM | applyHeld calls changed(), so plan 17-13's debounce starts a network run a second after a pen closes, against 17-09's "no request". (Also raised under 17-13.) | partial | Fact right: `17-06-PLAN.md:34` (every write calls changed), `17-13-PLAN.md:23`. The run is event-driven by a store change, which decision 7 allows, and costs one GET; `17-09-PLAN.md:114` asserts only that the apply itself makes no request. A fake-timer test in 17-13 could trip on it. | LOW |
| DS24 | 17-09 | MEDIUM | Open pens are per tab, so an untouched pen in another tab can have its version changed under it. | partial | Already flagged, with the same words, at `17-06-PLAN.md:107` and `17-09-PLAN.md:78`; the kept draft guards from the first keystroke and saveVersion's expected check refuses a Save over a moved version (`app/src/store/repository.js:28-33`). The reviewer adds nothing new. | LOW |
| DS25 | 17-10 | HIGH/MEDIUM | No plan listens for the offline event, so the bar keeps its old words when the connection drops. (Also raised under 17-13.) | confirmed | `17-10-PLAN.md:28,100` read navigator.onLine at render; `17-13-PLAN.md:23` lists "exactly these events" (open, online, visible, store change, Send now); the only connection listener under app/src is `app/src/offline/newBuild.js:189` (online). The bar says Offline only after the next render or run. | MEDIUM |
| DS26 | 17-10 | MEDIUM | Phase 16's Shell tests and conform steps assert showStatus = behind and will change; no plan reconciles them. (Also raised under 17-16.) | partial | `app/src/ui/Shell.jsx:324` is as cited, but the plans own it: Shell.behind.test.jsx is in 17-10's files (`17-10-PLAN.md:12`), its verify runs the Phase 16 Shell tests (`17-10-PLAN.md:103`), the no-provider bar is held unchanged (`17-10-PLAN.md:26`), and `17-16-PLAN.md:82` lists any moved step in 17-check.sh. Whether tools-conform still passes on a joined device is not shown. | LOW |
| DS27 | 17-11 | HIGH | Sign in again always returns to /this-device, which does not meet SIGN-04's "returns the maker to where they were". (Also cross-plan 5.) | partial | Fact right (`17-11-PLAN.md:28,168`). But the button stands only on This device (`17-CONTEXT.md:64`, `17-11-PLAN.md:28`) and the bar item leads there (`17-10-PLAN.md:24`), so the maker returns to the page they pressed it on; `17-CONTEXT.md:78` leaves the return to Claude's discretion. Whether "where they were" (`.planning/REQUIREMENTS.md:25`) means the page before This device is a question for Mark, not a defect. | LOW |
| DS28 | 17-11 | MEDIUM | Send now has no defined Result line when a run ends busy, updating, failed or signedOut. | partial | failed and signedOut are answered: `17-02-PLAN.md:77` gives no Result line and lets the State block say it. busy and updating are not: `17-08-PLAN.md:24,27` name the ends but lastResult has only sent, nothing and offline. | LOW |
| DS29 | 17-12 | HIGH | Held state is a per-run list, so a later run makes the page forget it holds a change; it should be persistent. | refuted | The hold is persistent in the repository (`17-06-PLAN.md:25,29`: the incoming stays on the syncMeta row until applied). The list only triggers a notice, and the board says that notice is said once and gone after 5 seconds (`.planning/sketches/021-sync-in-the-bar/notices.html:1303`, Notes; `17-12-PLAN.md:24,29`). |  |
| DS30 | 17-12 | MEDIUM | The clash notice for this device's own winning Save comes only from the second pull, so a failed second pull delays it. | confirmed | `17-08-PLAN.md:27` fills keptRecipeIds from kept rows the apply methods resolved; `17-06-PLAN.md:25` has applySent resolve applied only, though the answer carries keptIds (`17-05-PLAN.md:27`); `17-12-PLAN.md:27` says "when the answer comes". The notice arrives at the next run instead. | LOW |
| DS31 | 17-12 | MEDIUM | Keying RecipePage on the page revision remounts it and resets page-local state. | partial | Fact right (`17-12-PLAN.md:25`), limited to its own recipe with no pen open. The reviewer calls it acceptable and names no state that is lost; I did not inspect RecipePage's local state. | LOW |
| DS32 | 17-13 | MEDIUM | The channel message is contradictory: 17-08 posts { type: 'ran' }, 17-13 says it carries the applied lists. | refuted | Not a contradiction: `17-13-PLAN.md:123` changes sync.js to "post the applied lists with it", sync.js and sync.test.js are in 17-13's files_modified, and `17-13-PLAN.md:118` tests receipt. A later wave extends the earlier payload. |  |
| DS33 | 17-14 | HIGH | The default walk contradicts itself: the truth ends Send now with "Sent 1 change." while the task presses it with nothing waiting and expects "Nothing to send.", and the 1 s auto-send makes "1 change waiting" a race. | confirmed | `17-14-PLAN.md:22` against `17-14-PLAN.md:98`, word for word; `17-13-PLAN.md:23` sends one second after the save. As written the walk never sees "Sent 1 change." in a browser. | MEDIUM |
| DS34 | 17-14 | MEDIUM | --recount prints an INFO figure but no plan acts on research A4's 100 ms rule. | confirmed | `17-14-PLAN.md:31` prints it; `17-08-PLAN.md:94` names the dirty marker as "a follow-up"; `17-16-PLAN.md:96` copies the reading into 17-RECORD.md. No step compares it with 100 ms or opens the follow-up. | LOW |
| DS35 | 17-14 | MEDIUM | One plan carries eleven walk modes in two engines. | partial | Count right (`17-14-PLAN.md:22-31`: default, clash, late, pens, signin, offline, set-aside, import, print, narrow, recount), in 3 tasks at 90,000 tokens, confidence low (`17-14-PLAN.md:14-18`). That it is too large is a judgment, not a fact I can test. | LOW |
| DS36 | 17-15 | MEDIUM | 60 or more stateful cells in two engines is large and one flaky state fails the check. | partial | Count right (`17-15-PLAN.md:109`: CONFORM PASS n at least 60, five boards, two engines). Each cell fails by name (`17-15-PLAN.md:20`), which limits the blast radius; the size concern is a judgment. | LOW |
| DS37 | 17-15 | MEDIUM | The conform script rebuilds the walk's state set-up instead of sharing it. | confirmed | `17-15-PLAN.md:98` reads 17-sync-walk.mjs for "how each state is made" and `17-15-PLAN.md:101` makes "each state as the walk makes it"; no shared module is in either plan's files_modified. | LOW |
| DS38 | 17-16 | MEDIUM | The acceptance grep forbids any 32-hex run in 17-RECORD.md, yet the record must hold the commit, and Phase 16 wrote full SHAs. | confirmed | `17-16-PLAN.md:106,145` require `[0-9a-f]{32}` to count 0; `17-16-PLAN.md:96` records "the commit"; `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-RECORD.md:82,90` hold 40-character SHAs. A full SHA fails the gate; a short one passes. | LOW |
| DS39 | 17-16 | MEDIUM | The blocking checkpoint ties the deploy record to Mark's first device row. | partial | Fact right (`17-16-PLAN.md:111-118`: the CPU reading comes "after Mark's first two-device row"). The dependency is inherent: the hosted Worker sees sync traffic only from Mark's signed-in devices, so there is nothing to read before then. | LOW |

#### Wrong or loose citations

Wrong (3):

1. 17-10, third concern: "The bar depends on `sync.waiting`". `17-10-PLAN.md:100` passes barLine the device state's own `waiting`, which `app/src/ui/DeviceState.jsx:50-62` recounts on every store change.
2. 17-05, second HIGH: "the plan explicitly rejects a unique index as enough". No plan says this. `17-RESEARCH.md:245` calls a unique index "a backstop, not the check"; `17-03-PLAN.md:26` drops the generated column because an ALTER on records cannot name maker_id and A10 is unverified.
3. 17-06, HIGH: quotes the plan as claiming "the same validators an import runs". `17-06-PLAN.md:27` says "the same validateRecipe, validateVersion and validateBatch an import runs", a narrower and accurate claim. The underlying point (DS15) stands.

Loose (2), the point stands:

4. 17-01, HIGH: `app/src/store/repository.js:170-185` is saveVersion and createVersion. The code-written-once check is putVersionChecked at `:34`; createdAt is checked only in saveFirstVersionOver at `:265`, not by "any save".
5. 17-08, HIGH: `app/src/ui/DeviceState.jsx:37-50` is the open-time check. The store-change subscription is `:28` and the recount effect `:50-62`.

Citations checked and correct: `app/worker/api.js:69`, `app/src/central/firstCopy.js:278`, `app/src/store/transfer.js:820-863`, `app/scripts/deploy-checks.mjs:148-153`, `app/src/ui/Shell.jsx:324`, `16-RECORD.md:82`, commit 974f6b69 (docs only), and every plan line the review names (17-03:28, 17-05:104, 17-08:27, 17-09:27, 17-11:28 and 168, 17-12:26, 17-14:22, 26 and 98, 17-16:106 and 145).

#### Not checked

- The 13 LOW concerns and the citations in the Strengths sections.
- Nothing was executed: D1 batch rollback, the NOT NULL read-back, React's behaviour on an uncached snapshot and the Phase 16 conform steps are judged from text, not measured.
- RecipePage's local state (DS31) and whether the hosted build is the tree at 974f6b69 (DS9).
- No other review, verdict file or REVIEWS.md was opened.

#### Beside the review

- `.planning/sketches/021-sync-in-the-bar/notices.html:1303` (Notes, The words) gives the held notice for "A pen or a kept draft open"; `17-12-PLAN.md:24` says it only "with a pen open". The reviewer did not raise this and I did not test it further.

### claude-fable

#### Verdict: lane fable, Phase 17 plan review

Checked by Bishop on the plan text and the repo at HEAD. Read-only. No test was run and no browser was opened; every row is a reading of plan text and source, plus one measurement (seed record sizes, row R10).

Plan paths are under `/Users/mark/Documents/projects/sprinkles/.planning/phases/17-changes-travel-between-the-devices/`; code paths are under `/Users/mark/Documents/projects/sprinkles/`.

The review holds 7 HIGH bullets, 24 MEDIUM, 3 MEDIUM-LOW and 33 LOW. The 7 HIGH bullets are 4 distinct defects (H1 to H4). Three MEDIUM bullets repeat another point and are scored with it: 17-09 "applyHeld has no rev check" (R3), 17-12 "no notice for the H2 path" (R2), 17-13 "the loop hazard" (R16). That leaves 28 rows. All 28 were checked; none is unchecked.

Counts: confirmed 19, partial 9, refuted 0. LOW concerns counted and not verified: 33.

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|---|---|---|---|---|---|---|
| R1 | 17-01, 17-05, 17-06 | HIGH | A batch clash where the store also changed another part stores a body that differs from the sent one, the answer does not carry it, and the device sets its base to the sent body. | confirmed | `17-RESEARCH.md:488-499` (mergeBatch starts from `{ ...current }` and takes only the changed part, yet reports clash), `17-01-PLAN.md:171` (follows that example; no behaviour line at :147-151 for the mixed case), `17-05-PLAN.md:27` (body only for merged and late), `17-06-PLAN.md:24` (clash sets the base to the sent body), `17-01-PLAN.md:201` (the second pull skips at an equal rev). The device keeps the old churn as its base at the new rev; its next Correct is a plain save (`17-01-PLAN.md:117`) that puts the old churn back with no kept copy. The research had the right rule at `17-RESEARCH.md:276`. | HIGH |
| R2 | 17-06, 17-12 | HIGH | applySent replaces the local record and its base with no pen guard, so a merged answer lands under an open amend pen, the pen's Save then overwrites the other device's part as a plain save, and no notice is given. | confirmed | `17-06-PLAN.md:24` (merged and late replace the local record; the only condition is that it still equals the sent body), `17-06-PLAN.md:26` (the guard is stated for pulls only), `app/src/ui/useBatchRecording.js:443-444` and `app/src/domain/batch.js:218-225` (Save rebuilds churn and tasting from pen state over the batch held in page state), `17-12-PLAN.md:24` (a recipe in recipeIds with a pen open gets no notice). Reachable without fast fingers: a waiting batch change, the pen opened on it, then the online event starts the run. Scored once with the 17-12 "no notice" concern. | HIGH |
| R3 | 17-01, 17-06, 17-09 | HIGH | After a D-11 restore the held older incoming for the version is still on the row and applyHeld applies it, leaving the device on the late edit while the store holds the restored version. | confirmed | `17-01-PLAN.md:36` (hold when a waiting batch was made from the version; adopt when incoming equals local), `17-06-PLAN.md:25` (adopt writes the base only; nothing clears the held incoming), `17-06-PLAN.md:29` (applyHeld has no rev check), `17-06-PLAN.md:24` (the drop rule is per answered record, and the answer is for the batch), `17-08-PLAN.md:24` (applyHeld runs at the end of the run). This is the ordinary pull-first order of D-11. The ladder at `17-08-PLAN.md:29` with the end compare at :167 should fail on it in wave 4, so it would be met there, but as an unplanned patch. Scored once with the 17-09 concern. | HIGH |
| R4 | 17-05 | HIGH | The write batch guards only the record's own rev, so an edit to a version and a new batch made from it, sent at once, both commit, and the roadmap's named test for that race is not in the plan. | confirmed | `17-05-PLAN.md:29` and :169 (CAS on the written record's rev; the batch create is an insert with ON CONFLICT DO NOTHING at :122; no condition on the version's rev or on a batch existing; the restore has no read-back), `17-05-PLAN.md:194-198` (Task 3 races two edits of one record and two creates of one id only), `.planning/ROADMAP.md:394` (CLASH-03 "is tested with a batch and an edit made at once on two devices"), `17-RESEARCH.md:361` (rung R3 names "a batch and an edit at once, both orders"). Both interleavings end against D-11 (`17-CONTEXT.md` D-11). Two devices both firing on the same online event makes the window real. | HIGH |
| R5 | 17-01 | MEDIUM | decidePulled applies a record the device does not hold before it looks at the guard, while 17-06 says a guarded record is held, never written. | confirmed | `17-01-PLAN.md:199` and :209 (decided in list order: no local record applies), `17-06-PLAN.md:26` ("a guarded record is held, never written"), `17-RESEARCH.md:287` (the research table agrees with 17-01). The two texts disagree for a new batch on a version with an open pen; the new record does not touch the pen's words. | LOW |
| R6 | 17-02 | MEDIUM | Entry words name a version by its raw label ("v2 has a batch"), unlike the board ("Version 2 has a batch") and unlike versionIdentity. | confirmed | `17-02-PLAN.md:74` (the departure, flagged), `.planning/sketches/021-sync-in-the-bar/this-device-page.html:1303` ("Version 2 has a batch"), `app/src/domain/lineage.js:63-69` ("Version N · label"), `17-14-PLAN.md:143` (sent to Mark as a look row at the phase end). True as stated; the words are built first and shown to Mark after. | LOW |
| R7 | 17-03 | MEDIUM | ownerProblems only reads statements that name records, so citing it as the mitigation for kept_copies and applied_ops is empty. | partial | `app/worker/central-scan.test.js:64` (the filter is `\brecords\b`), `17-03-PLAN.md:204` (T-17-06 cites it). The fact is right, but the kept half has a real test: `17-03-PLAN.md:141` (two makers, records and kept rows) and `17-05-PLAN.md:166`. | LOW |
| R8 | 17-03 | MEDIUM | A device that takes its first copy after a clash never receives the earlier kept rows, because /api/copy returns records only and the pull starts after the copy's last record seq. | confirmed | `app/worker/api.js:66-82` (records only), `app/src/central/firstCopy.js:165` and :278 (cursor is the last record seq), `17-08-PLAN.md:24` (pull after the cursor), `17-CONTEXT.md:33-34` (D-06 kept copies on each device and in the Export; D-07 the count agrees across devices). No plan lists firstCopy.js or /api/copy in files_modified. | MEDIUM |
| R9 | 17-05 | MEDIUM | The retry is triggered by matching the D1 error text for the NOT NULL constraint; a different text in production turns a normal race into a 500. | partial | `17-05-PLAN.md:201` says exactly that. The consequence is a guess about production wording, and the cost is bounded: 500 reads as failed (`app/src/central/client.js:43`) and the run tries again (`17-08-PLAN.md:26`). | LOW |
| R10 | 17-05 | MEDIUM | The size limits do not fit: a lone change over 1 MiB gets a request-level 413 that reads as failed and is retried at every event with no unsent note. | partial | `17-05-PLAN.md:33` (1,048,576 request cap), `17-01-PLAN.md:34` (2,000,000 per record, so toolarge cannot be reached), `app/src/central/client.js:43`, `17-08-PLAN.md:135` (one change over 256 KB goes alone). Facts right. Measured: the largest seed record body is 11,333 bytes (versions) and 9,581 (batches), so a batch change with base and madeFrom is about 30 KB, about 3 percent of the cap. | LOW |
| R11 | 17-06 | MEDIUM | A lost reply followed by another edit of the same record on the same device ends as a clash with the maker's own earlier save. | confirmed | `17-01-PLAN.md:204` (a waiting local record holds the pulled own save), `17-01-PLAN.md:29` (stale base, different content: clash), `17-RESEARCH.md:405-409` (Pitfall 1 names this warning sign; pull-first covers only the unedited case). Nothing is lost; the maker gets a false "Changed on two devices" entry. | LOW |
| R12 | 17-06 | MEDIUM | A refused record is sent again at every run for good when the maker cannot fix the refusal. | confirmed | `17-06-PLAN.md:106` (flagged: sent again at each run), `app/src/domain/sheetCode.js:5-13` (the code is stored and no edit changes it, so a sheetcode refusal cannot be fixed by the maker). Cost is one extra change per run and a count that never clears; a code collision needs two ids hashing to the same 40 bits. | LOW |
| R13 | 17-06 | MEDIUM-LOW | recordProblems checks shape only, so a child or batch of a set-aside parent still applies and the device's Export then fails its own import. | confirmed | `17-06-PLAN.md:27` (the import validators plus the Sheet code rule; no reference check), `app/src/store/transfer.js:844-851` (import refuses a version whose parent is in neither file nor store), `app/src/central/firstCopy.js:83-96` (the first copy does check references). | LOW |
| R14 | 17-07 | MEDIUM | The fake computes links itself, so the lock, D-11 and D-17 inputs can drift from the Worker, and the contract cases do not cover them. | confirmed | `17-07-PLAN.md:133` ("the same lookups changes.js makes"), `17-07-PLAN.md:32` (eight changes cases: paging, 405, empty send, one create, 415, 400), `17-07-PLAN.md:192` (T-17-24 rests on the contract and on calling decideChange). Each side has its own tests for those rows (`17-05-PLAN.md:157-158`, `17-08-PLAN.md:29`), which is why I rate it lower. | LOW |
| R15 | 17-08 | MEDIUM | Nothing notifies subscribers when a send passes 500 ms, the plan forbids the timer that would, and getState is not required to return a stable snapshot. | confirmed | `17-08-PLAN.md:27` and :137 (sending is derived from elapsed time; the test reads getState with a fake now), `17-08-PLAN.md:34` and :140 (no setTimeout outside the tries' sleep), `17-RESEARCH.md:278` (the research asked for "a timer for display"), `17-09-PLAN.md:25` (the state is read with useSyncExternalStore), `app/src/offline/newBuild.js:25-38` (the frozen-snapshot precedent). 17-15 holds the Sending line of five-states.html (`17-15-PLAN.md:21`), so a bar that never says Sending would surface in wave 9. | MEDIUM |
| R16 | 17-08, 17-13 | MEDIUM | recordSyncOutcome calls changed() for a syncState write, which with the one-second debounce can make a run every second, and no test covers it. | partial | `17-08-PLAN.md:108` (calls changed()), `app/src/store/repository.js:90-96` (the signal is defined for record stores only), `17-13-PLAN.md:23-24`. The loop needs the write to land after running turns false; the outcome write is a step of the run (`17-08-PLAN.md:24`) and listeners are called in the same turn (`repository.js:99-102`). The "no test" half is wrong: `17-13-PLAN.md:116` has "with newWork false by none". | LOW |
| R17 | 17-08 | MEDIUM | Nothing says the engine recounts waiting and lookAt between runs, though Clear must drop the bar's count. | partial | `17-08-PLAN.md:27` (the counts are the repository's; no re-read stated outside a run or a ran message), `17-10-PLAN.md:100` (the bar takes lookAt from sync). But waiting is already recounted on every store change (`app/src/ui/DeviceState.jsx:28`, :50-63), and `17-11-PLAN.md:134` makes "the bar's count drops" a named test with DeviceState.jsx in that plan's files. | LOW |
| R18 | 17-08 | MEDIUM | The ladder has no case for R1, R2, R3, the lost reply followed by an edit, or a device joining after a kept row exists. | partial | `17-08-PLAN.md:29` lists the scenarios: none for the mixed clash, an answer under an open pen, lost reply then edit, or a late joiner. The R3 case is there in effect: "in either order (D-11)" with the end compare at :167. | MEDIUM |
| R19 | 17-10 | MEDIUM | Task 1 says to keep every existing assertion in Shell.behind.test.jsx, and three of them assert the behaviour the plan removes. | confirmed | `17-10-PLAN.md:100` ("keep every existing assertion"), `17-10-PLAN.md:24` (the item stands on every joined device), `17-09-PLAN.md:25` (the provider that test mounts now always carries sync), `app/src/ui/Shell.behind.test.jsx:250-258` and :401-403 (no item, empty region, tools exactly Search, Import, Export). The :226 case is likely to fail on its region line; its item selector reads the tools only (:162). | MEDIUM |
| R20 | 17-10 | MEDIUM-LOW | navigator.onLine is read in render and no plan listens for the offline event, so the bar says Offline only after a run fails. | confirmed | `17-10-PLAN.md:100` and :126, `17-13-PLAN.md:23` (events: open, online, visible, the debounce, Send now; no offline). | LOW |
| R21 | 17-11 | MEDIUM | The deploy note calls the first sending build safe because the clash rules are in, which does not hold while R1 to R4 are open. | confirmed | `17-11-PLAN.md:65` and `17-13-PLAN.md:52`. It follows from R1 to R4 and adds no fact of its own; it matters because a wave marked safe can be deployed before 17-16. | MEDIUM |
| R22 | 17-12 | MEDIUM | Rename is not a pen, so a pulled change remounts the recipe page and loses a half-typed name or description. | confirmed | `app/src/domain/penDraft.js:148-159` (plan, record, amend only), `app/src/ui/RecipeBand.jsx:19-20` (renaming and fields are local state), `app/src/ui/RecipePage.jsx:443` (RecipeBand sits inside RecipePage), `app/src/router.jsx:115` (RecipePage is the keyed element), `17-12-PLAN.md:24-25` (the key gains the page revision when no pen is open). | MEDIUM |
| R23 | 17-13 | MEDIUM | Every open sends two API requests side by side, the open check and the open run, and the check is redundant. | confirmed | `17-13-PLAN.md:79` (flagged: they run side by side), `app/src/ui/DeviceState.jsx:30-48`, `17-08-PLAN.md:143` (a run that ends tooOld sets behind), `17-CONTEXT.md:31` (D-14: keep the work on a cold request small). One extra GET per open. | LOW |
| R24 | 17-14 | MEDIUM | --clash and --offline use context.setOffline, which both earlier walks record as never used because it breaks every navigation in WebKit. | confirmed | `17-14-PLAN.md:23`, `17-15-PLAN.md:101`, `.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:10-11`, `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-first-copy-walk.mjs:8`. 17-RESEARCH.md does not mention setOffline. I did not run it in WebKit, so whether these modes break is not measured. | LOW |
| R25 | 17-14 | MEDIUM | No walk mode covers an edit and a batch at once, a device joining after a clash, or an import of a file older than the store. | partial | `17-14-PLAN.md:23-29` and :78 (the mode list) bear it out. The race belongs at the workerd rung (`17-RESEARCH.md:361`), where R4 already scores it, and --late walks D-11 in both arrival orders (`17-14-PLAN.md:24`). The late-join gap is R8. | LOW |
| R26 | 17-15 | MEDIUM | 17-14 and 17-15 are both wave 9 and both build with --emptyOutDir into the same scratch folder, so one can empty the folder the other is serving. | confirmed | `17-14-PLAN.md:5`, :101, :124; `17-15-PLAN.md:5`, :82, :104 (both `${TMPDIR}/sprinkles-17/dist-central`), `.planning/config.json:4` ("parallelization": true), `16-first-copy-walk.mjs:11-12` (the warning about shared scratch folders). | LOW |
| R27 | 17-16 | MEDIUM | The assumption that 16-behind-conform.mjs still passes is wrong: it asserts no status item and an empty region on a joined device that is not behind. | partial | `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-behind-conform.mjs:330-331` says that, and `17-16-PLAN.md:82` does name behind-conform as still passing. The same sentence also says any step Phase 17 changed on purpose is listed with the plan that moved it, and :23 runs only the Phase 16 steps "that still apply". | LOW |
| R28 | 17-16 | MEDIUM-LOW | CPU split by path is probably not readable through the read-only MCP. | partial | `.planning/debug/resolved/worker-cpu-over-10ms.md:291-292` (per-minute maxima only; the log query needs a write scope that is not granted). The plan already hedges: `17-16-PLAN.md:113` "split by path where the reading allows". | LOW |

#### Wrong citations

No file or line citation checked was wrong. About 30 were opened, among them batch.js:218-225, central-scan.test.js:64, api.js:66-82, firstCopy.js:83-96, :165 and :278, client.js:42-43, repository.js:90-96, transfer.js:844-851, lineage.js:63-69, penDraft.js:148-159, RecipeBand.jsx:19, DeviceState.jsx:30-48, newBuild.js:25-38, router.jsx:64-72 and :112-115, Shell.behind.test.jsx:226, :250-258, :284 and :393, 16-behind-conform.mjs:330-331, 15-offline-walk.mjs:10, 16-first-copy-walk.mjs:8 and :11-12, and the 14:33 and 14:56 entries of worker-cpu-over-10ms.md.

One claim about plan text is wrong:

- 17-13: "The behaviour list has no test that a finished run with nothing new causes no further request." `17-13-PLAN.md:116` has "a run resolving with newWork true is followed by one debounced run; with newWork false by none".

One reference that reads as wrong but is not: "research Pitfall 11" for the edit-and-batch race is the milestone research (`.planning/research/PITFALLS.md:242`), quoted from `.planning/ROADMAP.md:394`. Pitfall 11 of 17-RESEARCH.md (line 443) is a different subject.

#### Not checked

- The 33 LOW concerns, and the citations inside them and inside the Strengths lists (for example useKeptDraft.js:322-377, hosting-repo.test.js, deploy-checks.mjs, Shell.jsx:658-675, 16-row-check.mjs:14).
- R24: context.setOffline was not run in WebKit.
- R2: whether a kept amend draft survives a merged answer (the reviewer's own open question) was not traced.
- R3 rests on reading the drop rule at 17-06-PLAN.md:24 as per answered record. Read as "any held incoming on the device", the trace would not reach the wrong state, but that reading would drop held changes the cursor has already passed, which is worse.

### Clusters

#### Phase 17 review: clusters of confirmed findings across the eight lanes

Built by Bishop on 2026-12-15 from the verdict tables in /private/tmp/claude-501/s/684434159860/scratchpad/review17/verdicts (astra63, carbon, deepseek, ergo, fable, glm, neon, qwen). Matching only: nothing was re-verified against the code.

Rules applied:
- Only rows whose verdict is confirmed (160 rows: astra63 45, carbon 30, deepseek 15, ergo 18, fable 19, glm 4, neon 25, qwen 4). Partial and refuted rows are left out.
- Each row has one home cluster. A row that names a second, separable defect is also listed in that defect's cluster with a leading "+".
- A "+" row blocks uniqueness (that reviewer did find it) but does not set the cluster severity; severity is the highest checker severity of the home rows. K30 has "+" rows only (both MEDIUM).
- Unique: only one lane has a row (home or "+") in the cluster.

#### Clusters

- K01 | Save-over on a version with a child not refused on the device (CLASH-03 child half) | 17-01 | HIGH | astra63:X3(H) | unique: astra63
- K02 | A version's own Sheet code can change through sync (store and pull check other ids only) | 17-01, 17-06 | MEDIUM | astra63:X4(L), neon:N3(L), deepseek:DS1(M), ergo:E2(M)
- K03 | Parent fields and createdAt of a stored version not held fixed at the store | 17-01 | LOW | ergo:E3(L), +deepseek:DS1(M)
- K04 | Store accepts a new version without checking its recipe or parent exists | 17-01 | LOW | deepseek:DS2(L) | unique: deepseek
- K05 | decidePulled applies a record the device lacks before it checks the guard | 17-01 | HIGH | carbon:C1(H), fable:R5(L)
- K06 | madeFrom never validated before a D-11 restore or D-17 kept copy writes it | 17-01 | MEDIUM | carbon:C2(M), neon:N2(M)
- K07 | Batch part clash: store keeps its other part, device never gets the stored body | 17-01, 17-05, 17-06 | HIGH | astra63:X16(H), neon:N4(H), fable:R1(H)
- K08 | Precedence test rows contradict the offline exception | 17-02 | LOW | astra63:X5(L) | unique: astra63
- K09 | Failed run with nothing waiting reads "Couldn't send 0 changes" | 17-02 | MEDIUM | astra63:X6(M), carbon:C4(M), neon:N5(M)
- K10 | Undrawn entry words reach Mark's look row only after the deploy | 17-02, 17-16 | MEDIUM | deepseek:DS5(M), ergo:E33(M)
- K11 | "Up to date." said after every ordinary save (1 s debounce) | 17-02, 17-10, 17-13 | MEDIUM | carbon:C30(M) | unique: carbon
- K12 | Send now variant picked from raw waiting does not match the board state by state | 17-02 | MEDIUM | ergo:E4(M) | unique: ergo
- K13 | Entry words use the raw label ("v2") not "Version 2" | 17-02 | LOW | fable:R6(L) | unique: fable
- K14 | A device that joins later never receives older kept copies | 17-03 | HIGH | astra63:X7(M), carbon:C10(H), deepseek:DS6(H), fable:R8(M)
- K15 | central-scan ownerProblems scans records statements only | 17-03 | MEDIUM | carbon:C32(M), neon:N6(M)
- K16 | Rejecting D1 mock has no batch(), test passes on a TypeError | 17-03 | LOW | neon:N7(L) | unique: neon
- K17 | /api/changes deployable from wave 1 but the outside check gains it only in 17-16 | 17-03, 17-16 | LOW | deepseek:DS8(L) | unique: deepseek
- K18 | 17-05 changes Allow on /api/changes; 17-03's test file not listed | 17-05 | LOW | astra63:X17(L) | unique: astra63
- K19 | Upgrade walk deep-equal fails once the new build syncs on open | 17-04 | MEDIUM | astra63:X11(M), carbon:C5(M)
- K20 | Store-list and length pins in db-upgrade-11.test.js left failing | 17-04 | LOW | astra63:X12(L) | unique: astra63
- K21 | Phase 16 gate scripts pin database version 11 and 'no status item', in no file list | 17-04, 17-16 | MEDIUM | ergo:E6(M) | unique: ergo
- K22 | Write batch guards only the sent record's rev (edit and batch, child or code can both commit) | 17-05 | HIGH | astra63:X13(H), neon:N9(M), neon:N12(L), fable:R4(H)
- K23 | D-11 restore CAS has no read-back, a miss does not roll the send back | 17-05 | MEDIUM | astra63:X14(M), carbon:C7(M), ergo:E8(M), +neon:N9(M)
- K24 | "same" outcome not logged, a repeat is decided again as a clash | 17-05 | LOW | ergo:E7(L) | unique: ergo
- K25 | Race retry keyed on D1's error text, production wording untested | 17-05 | LOW | qwen:Q4(L), glm:G4(L)
- K26 | Clear of an unknown or cleared id still steps makers.seq | 17-05 | LOW | carbon:C34(L), neon:N11(L)
- K27 | Cap of 50 changes or 100 clears passes D1's 100 bound parameters | 17-05 | LOW | carbon:C35(L) | unique: carbon
- K28 | applySent replaces the record with no pen guard (merged answer under an open pen) | 17-06, 17-12 | HIGH | astra63:X18(M), fable:R2(H)
- K29 | Held incoming not dropped and applyHeld skips the waiting-batch and rev checks (D-11 restore undone) | 17-06, 17-09 | HIGH | astra63:X19(M), carbon:C8(H), neon:N13(M), fable:R3(H)
- K30 | retrySetAside applies with no pen or waiting guard | 17-06 | MEDIUM | +astra63:X19(M), +carbon:C9(M)
- K31 | Unsent note never removed when the record later sends | 17-06 | MEDIUM | carbon:C9(M) | unique: carbon
- K32 | recordProblems on pull leaves out the parent and recipe reference gates | 17-06 | MEDIUM | astra63:X22(L), deepseek:DS15(M), fable:R13(L)
- K33 | Export change breaks export-shape tests outside the file list | 17-06 | MEDIUM | astra63:X23(L), neon:N15(M)
- K34 | Lost reply then another edit of the record: false clash with the maker's own save | 17-01, 17-06, 17-08 | MEDIUM | glm:G1(M), fable:R11(L)
- K35 | Lost reply then a local revert is undone by the next pull | 17-08 | MEDIUM | astra63:X29(M) | unique: astra63
- K36 | Second save while a merged answer is in flight sends the old other part back | 17-08 | MEDIUM | astra63:X30(M) | unique: astra63
- K37 | A refused record the maker cannot fix is sent again at every run | 17-06 | LOW | fable:R12(L) | unique: fable
- K38 | Chaos wrapper cannot make delivered-twice or reordered sends | 17-07 | MEDIUM | astra63:X25(M), neon:N18(L)
- K39 | Shared contract holds shape cases only; the fake computes links itself and can drift | 17-01, 17-05, 17-07 | MEDIUM | astra63:X26(M), qwen:Q1(L), deepseek:DS18(M), fable:R14(L)
- K40 | Nothing owns the envelope check of /api/changes answers | 17-07 | MEDIUM | astra63:X28(M) | unique: astra63
- K41 | newWork stays true after a failed run, so the provider loops | 17-08, 17-13 | HIGH | astra63:X32(H), carbon:C11(H)
- K42 | Two devices cannot be made by two database names | 17-08 | LOW | astra63:X34(L) | unique: astra63
- K43 | Sending at 500 ms has nothing to notify subscribers (timer forbidden) | 17-08 | MEDIUM | astra63:X35(M), ergo:E17(M), fable:R15(M)
- K44 | getState not required to return a stable snapshot | 17-08 | LOW | deepseek:DS20(L), +fable:R15(M)
- K45 | "A version and its batches in one chunk" cannot hold with a cap of 10 | 17-08 | LOW | neon:N21(L) | unique: neon
- K46 | Result count on a partly refused send not pinned | 17-08 | LOW | ergo:E18(L) | unique: ergo
- K47 | To look at order is not the board's; notes have no seq | 17-06, 17-11 | LOW | astra63:X46(L), +ergo:E18(L)
- K48 | Provider calls repository.applyHeld directly, so the applied revision never rises | 17-08, 17-09 | HIGH | astra63:X37(M), carbon:C12(H), neon:N23(H), deepseek:DS21(H)
- K49 | A run that only holds raises no revision, pen notice never said | 17-12 | MEDIUM | astra63:X48(M) | unique: astra63
- K50 | Open-pen guard is per tab; a pull in another tab can land under a pen | 17-06, 17-09, 17-12, 17-13 | MEDIUM | ergo:E11(M) | unique: ergo
- K51 | "Keep every existing assertion" in Shell.behind.test.jsx cannot hold | 17-10 | MEDIUM | astra63:X39(M), carbon:C15(M), neon:N27(M), fable:R19(M), glm:G6(M)
- K52 | Under 724 the item is put in .shell__lead; the board has it in .shell__tools | 17-10 | HIGH | carbon:C13(H), neon:N25(H), ergo:E20(M)
- K53 | No second phrase under 724 drops the count from the link's name | 17-10, 17-15 | MEDIUM | astra63:X40(M), ergo:E21(M), +carbon:C13(H), +neon:N25(H)
- K54 | Header is not 68 at 320 for the longest phrases (board 112) | 17-10 | LOW | astra63:X41(L), ergo:E22(L), +neon:N25(H)
- K55 | Nothing redraws the bar when the connection drops (no offline listener) | 17-10, 17-13 | MEDIUM | astra63:X42(M), carbon:C45(L), neon:N28(L), deepseek:DS25(M), fable:R20(L)
- K56 | .shell__lead rule in the 723.98 block fails shell.test.js, not in the file list | 17-10 | MEDIUM | carbon:C14(M), neon:N26(M)
- K57 | Sign in again leaves without checking the draft flush succeeded | 17-11 | MEDIUM | astra63:X43(M), carbon:C48(M)
- K58 | withSignin cannot move without partsOf | 17-11 | LOW | astra63:X44(L) | unique: astra63
- K59 | Focus and announcement after Send now (and focus after Clear) not planned | 17-02, 17-11, 17-15 | MEDIUM | astra63:X45(M), carbon:C17(M), neon:N31(M), ergo:E5(M)
- K60 | Foot policy link 32px gap cannot be drawn by the library | 17-11 | MEDIUM | carbon:C16(M) | unique: carbon
- K61 | Shell.behind.test.jsx:400,431 fail once Send now renders, not in 17-11 files | 17-11 | MEDIUM | carbon:C18(M), neon:N33(M)
- K62 | Entry list 640 wide at every width, overflows below 724 | 17-11 | MEDIUM | neon:N32(M) | unique: neon
- K63 | Deploy note calls the first sending build safe while the clash holes are open | 17-11, 17-13 | MEDIUM | fable:R21(M) | unique: fable
- K64 | Rename is not a pen, a pull remounts the page and drops typed text | 17-12 | MEDIUM | astra63:X47(M), carbon:C21(M), neon:N34(M), fable:R22(M)
- K65 | Sibling version applied while a pen is open not shown after the pen closes | 17-12 | LOW | astra63:X49(L) | unique: astra63
- K66 | A Clear arriving from another device reads as a new clash | 17-12 | LOW | astra63:X50(L) | unique: astra63
- K67 | PageStatus in EditRoute makes a second .page-status | 17-12 | MEDIUM | carbon:C20(M), neon:N35(M)
- K68 | Change held for a kept draft with no pen open is never announced | 17-12 | LOW | carbon:C49(L) | unique: carbon
- K69 | Clash notice for the device's own winning Save comes only from the second pull | 17-12 | LOW | deepseek:DS30(L) | unique: deepseek
- K70 | run('open') on mount breaks Shell.behind tests not in 17-13 files | 17-13 | MEDIUM | carbon:C22(M), neon:N38(M)
- K71 | Open check and open run both go out on every open | 17-13 | LOW | carbon:C50(L), fable:R23(L), +neon:N38(M)
- K72 | startServer wipes the local D1 on restart (set-aside mode) | 17-14 | MEDIUM | astra63:X54(M), carbon:C23(M), ergo:E30(M)
- K73 | Default walk truth ("Sent 1 change.") is not what its task checks | 17-14 | MEDIUM | astra63:X55(L), deepseek:DS33(M)
- K74 | "1 change waiting" gone after the 1 s auto-send before it can be measured | 17-14, 17-15 | LOW | astra63:X60(L), +deepseek:DS33(M)
- K75 | Print check does not say DOM or print medium | 17-14 | LOW | astra63:X56(L) | unique: astra63
- K76 | Two-tab and lock behaviour not measured in a real browser or on the iPad | 17-08, 17-14 | MEDIUM | astra63:X57(M), qwen:Q6(M)
- K77 | Recount reading (research A4, 100 ms, iPad) not acted on | 17-14 | LOW | deepseek:DS34(L), +astra63:X57(M)
- K78 | Pen walk covers Cancel only | 17-14 | LOW | astra63:X58(L) | unique: astra63
- K79 | Walk relies on context.setOffline, which the earlier walks refuse | 17-14 | MEDIUM | ergo:E29(M), fable:R24(L)
- K80 | Fixing the record in D1 needs a new seq past the cursor, plan does not say | 17-14 | LOW | ergo:E31(L) | unique: ergo
- K81 | --set-aside depends on where the entry keeps its SQLite file | 17-14 | LOW | glm:G8(L) | unique: glm
- K82 | 17-14 and 17-15 share wave 9: 17-15 reads the walk 17-14 writes, both empty one scratch folder | 17-14, 17-15 | MEDIUM | astra63:X59(M), neon:N42(M), fable:R26(L)
- K83 | Conform script rebuilds the walk's state set-up instead of sharing it | 17-15 | LOW | deepseek:DS37(L) | unique: deepseek
- K84 | Bar from 724 to 1099 not compared with its board | 17-15 | MEDIUM | astra63:X61(M) | unique: astra63
- K85 | Conformance list leaves out 723, 507 and 320 | 17-15 | LOW | ergo:E32(L) | unique: ergo
- K86 | Board draws a Sign-in section with Sign out that Phase 17 does not build | 17-15 | MEDIUM | carbon:C25(M) | unique: carbon
- K87 | 32-hex secret grep fails on a full commit hash in the record | 17-16 | LOW | qwen:Q7(L), deepseek:DS38(L)
- K88 | Outside target breaks deploy.test.mjs, not in the file list | 17-16 | LOW | astra63:X63(L) | unique: astra63
- K89 | Deploy gate asks for a MIGRATE line deploy.mjs never prints | 17-16 | LOW | carbon:C52(L) | unique: carbon

#### Counts

Clusters: 89. HIGH 10, MEDIUM 43, LOW 36. Unique to one lane: 41. Found by two or more: 48.

| lane | confirmed rows | clusters it is in | unique HIGH | unique MEDIUM | unique LOW | unique total |
|------|----------------|-------------------|-------------|---------------|------------|--------------|
| astra63 | 45 | 47 | 1 | 5 | 10 | 16 |
| carbon | 30 | 32 | 0 | 4 | 3 | 7 |
| deepseek | 15 | 17 | 0 | 0 | 4 | 4 |
| ergo | 18 | 19 | 0 | 3 | 4 | 7 |
| fable | 19 | 20 | 0 | 1 | 2 | 3 |
| glm | 4 | 4 | 0 | 0 | 1 | 1 |
| neon | 25 | 28 | 0 | 1 | 2 | 3 |
| qwen | 4 | 4 | 0 | 0 | 0 | 0 |

#### Unique HIGH and MEDIUM clusters by lane

- astra63: HIGH: K01. MEDIUM: K35, K36, K40, K49, K84.
- carbon: HIGH: none. MEDIUM: K11, K31, K60, K86.
- deepseek: HIGH: none. MEDIUM: none.
- ergo: HIGH: none. MEDIUM: K12, K21, K50.
- fable: HIGH: none. MEDIUM: K63.
- glm: HIGH: none. MEDIUM: none.
- neon: HIGH: none. MEDIUM: K62.
- qwen: HIGH: none. MEDIUM: none.

#### Unsure matches

Would change a unique MEDIUM count (none changes a HIGH count):
- K33: astra63:X23 (repository.test.js) and neon:N15 (db-upgrade-11.test.js) merged as one defect, the 17-06 export change breaking export-shape tests outside the file list. The checker's N15 evidence says neon missed the repository.test.js site. Split: neon gains a unique MEDIUM, astra63 a unique LOW.
- K35 (astra63:X29, lost reply then revert) kept apart from K34 (glm:G1, fable:R11, lost reply then another edit). Same root, different path and outcome. Merged: astra63 loses a unique MEDIUM.
- K36 (astra63:X30, second save during a merged answer) kept apart from K28 (applySent with no pen guard). Merged: astra63 loses a unique MEDIUM.
- K49 (astra63:X48, hold-only run raises no revision) kept apart from K68 (carbon:C49, held for a kept draft with no pen, never announced). Merged: astra63 loses a unique MEDIUM, carbon a unique LOW.
- K84 (astra63:X61, 724 to 1099 board not compared) kept apart from K85 (ergo:E32, 723, 507, 320 left out). Merged: astra63 loses a unique MEDIUM, ergo a unique LOW.

LOW only, or no effect on uniqueness:
- K03: deepseek:DS1 names createdAt in passing, so ergo:E3 is not counted unique.
- K04 (deepseek:DS2, store side) kept apart from K32 (recordProblems on the device pull).
- K74: deepseek:DS33 names the 1 s race in the 17-14 walk; astra63:X60 names it in the 17-15 conform script. Matched as one.
- K77: astra63:X57 says the iPad recount is not measured; deepseek:DS34 says the 100 ms rule is not acted on. Matched as one.
- K82: the file dependency (astra63:X59, neon:N42) and the shared scratch folder (astra63:X59, fable:R26) held as one wave-9 defect.
- K83 (deepseek:DS37) kept apart from K82.
- K22: neon:N12 (two creates with one Sheet code) put with the cross-record guard cluster, since astra63:X13 names that case in the same row.
- K30 and K31: carbon:C9 split into the note that is never removed (home, K31) and retrySetAside with no guard (+, K30, shared with astra63:X19).

Severity under a strict reading (a "+" row also sets severity): K03, K44, K71, K74 and K77 would be MEDIUM instead of LOW; K53 HIGH instead of MEDIUM; K54 HIGH instead of LOW. That gives HIGH 12, MEDIUM 47, LOW 30, with no change to any unique count.

#### Verdict tables that were hard to match

- carbon: the header line says the 30 confirmed rows are 6 HIGH, 15 MEDIUM and 9 LOW; the table rows carry 6 HIGH, 18 MEDIUM and 6 LOW. The table rows were used.
- neon: no counts line; counted from the table (25 confirmed, 15 partial, 4 refuted). Several rows are marked "Scored once" and fold two or three points into one row (N4, N9, N23, N25, N38).
- astra63, carbon, ergo: some rows hold two defects (X19, X57, X59, C9, C13, E18), handled with "+" as above.
- All eight tables parsed cleanly: seven columns in every row.
