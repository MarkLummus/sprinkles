---
phase: 16
round: 2
reviewers: [opencode-astra, opencode-qwen, claude-fable]
reviewed_at: 2026-12-13T21:13:04Z
plans_reviewed: [16-01-PLAN.md, 16-02-PLAN.md, 16-03-PLAN.md, 16-04-PLAN.md, 16-05-PLAN.md, 16-06-PLAN.md, 16-07-PLAN.md, 16-08-PLAN.md, 16-09-PLAN.md, 16-10-PLAN.md, 16-11-PLAN.md, 16-12-PLAN.md, 16-13-PLAN.md, 16-14-PLAN.md, 16-15-PLAN.md, 16-16-PLAN.md, 16-17-PLAN.md, 16-18-PLAN.md, 16-19-PLAN.md]
models:
  opencode-astra: "openrouter/openai/gpt-6.3-astra#high"
  opencode-qwen: "openrouter/qwen/qwen4-max#high"
  claude-fable: "claude-fable-5-2 (reasoning=high)"
model_sources:
  opencode-astra: "pinned"
  opencode-qwen: "pinned"
  claude-fable: "pinned"
---

> Note: opencode-astra and opencode-qwen share the opencode adapter; their consensus is cross-model, not cross-tool. claude-fable ran as a separate headless lane (`.planning/review-lanes/fable-lane.sh`) on the same prompt file. The first review of this phase is this file at commit 007cfe67.

# Cross-AI Plan Review — Phase 16

<!-- gsd:plan-revision-conflicts:begin -->
## Plan-Revision Conflicts
<!-- gsd:plan-revision-conflicts:end -->

## OpenCode Review (opencode-astra)

I built the current app and found that the default bundle already contains “Getting your copy” in the component gallery. That makes the proposed deploy check pass even when the first-copy flow is off. I’m checking the other gates against the same standard: can they distinguish the intended behavior from a plausible wrong result?
I reproduced two more issues locally. A delayed seed write overwrote a newer recipe name in a second repository, and the current import validator accepted a file with one recipe and no versions or batches. I’ll separate those observed results from risks inferred from the proposed code.
## 16-01

**Summary:** The approval workflow is appropriately placed before central storage work, but the proposed register edit still declares the decision settled in prose before Mark approves it. The verification would miss that contradiction.

**Strengths**

- The plan recognizes the decision register as the authority and correctly identifies the other statements that perpetuate the old decision. `product-requirements/README.md:21-26` establishes that authority, and `product-requirements/03-decision-register.md:22,104,417,429` contains the conflicting references.
- Separating Mark's approval of D16 from the implementation choices follows `.planning/phases/16-the-central-store-and-each-device-s-first-copy/16-CONTEXT.md:94-98`.

**Concerns**

- **MEDIUM — Premature settlement remains.** `16-01-PLAN.md:120` instructs Task 1 to say D16 “was revised and settled” and “settled the storage question.” Its verification checks only the exact string `D16 — Settled`, so both premature statements pass.
- **MEDIUM — Changed wording can break the approval record.** Task 1 copies the decision into the row at `16-01-PLAN.md:122`, but Task 3 at line 174 updates the register without explicitly updating the row's quoted decision. Mark could be approving different text from the text eventually recorded.
- **LOW — Stale acceptance criterion.** `16-01-PLAN.md:188` still requires three answers with option IDs, although the two implementation decisions were removed. `.planning/PROJECT.md:29` also continues to call the clash rule open despite `.planning/REQUIREMENTS.md:52` recording Mark's decision.

**Suggestions**

- Keep every register reference explicitly proposed until Task 3.
- Regenerate the approval row's quoted decision whenever the wording changes and record the complete approved text or its digest.
- Remove the obsolete three-answer criterion and reconcile the stale project-record statements.

**Risk Assessment: MEDIUM.** The dependency gate protects the central store, but its documentary evidence could incorrectly represent Mark's approval.

## 16-02

**Summary:** The package selection and scratch installation are defensible. The remaining weakness is that the actual installation and the verified installation follow different procedures.

**Strengths**

- Exact pins match the repository's existing convention in `app/package.json:13-31`, including the existing Vitest 5 and Wrangler versions.
- The proposed transitive-install-script check goes beyond the two direct package manifests. That distinction matters because the existing lockfile already includes packages with installation scripts at `app/package-lock.json:5111,5402,8838`.

**Concerns**

- **MEDIUM — Verification happens after the real installation.** `16-02-PLAN.md:97` proves the lockfile through an isolated installation with scripts disabled. Lines 119-125 perform a separate `npm install --no-save` on main and compare installed versions afterwards. That installation is not constrained by the proven branch lockfile.
- **LOW — The fallback depends on completing the blocked plan.** Line 125 recommends running `npm ci` after the plan merges if the verification fails. Task 3 is itself a blocking checkpoint before that completion.

**Suggestions**

- Make the approved lockfile the input to the actual installation. Run the installation after its package-file commit is integrated, before releasing dependent plans.
- Verify both package imports in the scratch installation, including the plugin entry point used by the Vitest configuration.

**Risk Assessment: MEDIUM.** The selected versions have research support, but the installation process is less reproducible than the plan claims.

## 16-03

**Summary:** The one-transaction replacement is the right design. Two issues require correction before implementation: the deferred local-seeding race and the incomplete draft-fit rule.

**Strengths**

- Guarded object-store creation follows `app/src/store/db.js:36-77`, preserving the existing boundary that restricts destructive upgrades to profiles below version 10.
- The proposed abort-and-quiet pattern has a real precedent in `app/src/store/repository.js:388-428`. Checking joined state within the replacement transaction is particularly important.
- The old-shape test complements the existing version-10 behavioral ratchet at `app/src/store/db.test.js:431-458`.

**Concerns**

- **HIGH — The deferred seed race can overwrite committed data.** `app/src/store/seed.js:42-46` checks for versions and subsequently performs three independent writes. `app/src/store/repository.js:264-268,286-290,304-308` performs unconditional puts. I reproduced this using two repositories over fake IndexedDB: I paused one seed after its emptiness check, completed the other seed, saved a recipe as `New name`, and resumed the delayed seed. The stored name reverted to `Coconut`. The justification for deferring K11 at `16-03-PLAN.md:240` assumes the replacement always happens last. Nothing guarantees that ordering.
- **HIGH — D-04 is only partially implemented.** `16-03-PLAN.md:150` explicitly retains pen and edit drafts based on version ID alone. `app/src/domain/draft.js:307-341` additionally checks shape, applicable scales and the existence of the amended batch. A draft for an absent batch on a retained seed version will incorrectly survive replacement.
- **MEDIUM — An older tab is not guaranteed to flush successfully.** `app/src/store/db.js:111-122` closes the connection after the flush settles or two seconds expire, regardless of the flush result. The plan's concurrency promise is stronger than that behavior.
- **LOW — Unknown draft kinds require explicit handling.** `app/src/domain/draft.js:557-558` accepts the family name `pen` as an input, although `pen` is not one of the five persisted kinds at line 58.

**Suggestions**

- In central-enabled builds, seed reference tables independently and let the central replacement initialize the three record stores. Alternatively, make the record-store emptiness check and all seed writes one transaction that also checks joined state.
- Give the draft rule the actual copied versions, batches and catalog, and use the existing fit predicates, including `draftMatchesEdit`.
- Add deterministic interleaving tests for delayed local seeding and a failed or timed-out old-tab flush.

**Risk Assessment: HIGH.** There is a reproduced overwrite mechanism and a direct mismatch with the approved draft-survival decision.

## 16-04

**Summary:** The proposed Bar list fits the control library and the keyboard conventions. The plan needs a more explicit mechanism for measuring the open live state.

**Strengths**

- `app/src/ui/library/BarButton.jsx:28-40` already forwards the ref and supports the required accessibility attributes and busy behavior.
- Adding the new component to the narrow shared-control exception is consistent with `app/src/ui/tabindex-scan.test.js:38-45,191-194`.
- The existing component-page test at `app/src/ui/ComponentsPage.test.jsx:103-120` explains why the current Search link requires a deliberate exception.

**Concerns**

- **MEDIUM — The board runner cannot currently establish the live state described.** `16-04-PLAN.md:101` promises comparisons for both ordinary and current Search rows. `.planning/phases/13-the-component-library/13-board-check.mjs:504-536` drives hover, pressed and focus states, but does not open a disclosure or change the current route. A closed controlled component has no Search row to measure.
- **LOW — The engine argument must be excluded from specification files.** `13-board-check.mjs:45-50` currently treats non-flag arguments as specification paths, except the value following `--evidence`. Adding `--engine chrome` requires corresponding parsing changes.

**Suggestions**

- Define the live fixture's setup and teardown explicitly, including opening the list and selecting the current-state fixture.
- Keep every gallery destination pointing at `/components`, as required by `ComponentsPage.test.jsx:103-107`.
- Exercise keyboard opening and dismissal in the browser, alongside the jsdom tests.

**Risk Assessment: MEDIUM.** The component itself is straightforward; the proposed visual proof currently promises more than the runner can establish.

## 16-05

**Summary:** The migration-before-upload sequence and real bundle check materially improve deployment reliability. The proposed emergency deployment procedure does not work with the existing deployment command.

**Strengths**

- Staging the Worker folder addresses the fixed two-file implementation at `app/scripts/deploy.mjs:211-225`.
- The follow-up migration listing is justified by the installed Wrangler implementation. `app/node_modules/wrangler/wrangler-dist/cli.js:121394-121404` returns normally when confirmation is declined, and lines 121616-121617 provide the actual no-pending-migrations message.
- The outside-login targets extend an existing positive redirect check at `app/scripts/deploy-checks.mjs:91-95,144-150`.

**Concerns**

- **HIGH — The hotfix path is not executable as written.** `16-05-PLAN.md:238` proposes deploying from a branch based on the last deployed commit. The existing command unconditionally rejects a branch other than `main` at `app/scripts/deploy.mjs:143-146`, requires parity with `origin/main` at lines 165-176, and checks the branch again at lines 338-347. Mark's approval alone does not change those checks.
- **MEDIUM — The dry-run bundle is not the artifact uploaded.** The proposed dry run at `16-05-PLAN.md:107-113` verifies a bundle, but the existing deploy at `app/scripts/deploy.mjs:349-350` performs another bundle. The plan also excludes the linked package directory from its digest.
- **MEDIUM — The real bundle test depends on its working directory.** `16-05-PLAN.md:113` uses a repository-root-relative `app/worker` pathspec. The suite is launched from `app/` at `app/scripts/deploy.mjs:204`. Without an explicit root, the corresponding file listing can be empty.

**Suggestions**

- Define a tested hotfix procedure that preserves HOST-02's main-only requirement, preferably by keeping unfinished Phase 16 changes off the deployable branch.
- Explicitly resolve the repository root in the bundle test and assert that the staged source list contains the expected entry point and migrations.
- State precisely what the dry run guarantees and use the pinned Wrangler version's documented non-interactive migration option where appropriate.

**Risk Assessment: HIGH.** The normal deployment path is substantially improved, but the deliberate deployment freeze presently has no working emergency recovery procedure.

## 16-06

**Summary:** The schema and test-runtime choices are suitable for Phase 16. The plan should remove obsolete decision branches and make its first test-runtime step independently reproducible.

**Strengths**

- The existing environment is explicitly Node by default with per-file jsdom opt-in at `app/vitest.config.js:3-9`. Comparing the pre- and post-change test counts is a useful regression check.
- The shape constants cited by the plan are correct: `app/src/store/transfer.js:63`, `app/src/data/olive-oil.js:14`, `app/src/domain/newRecipe.js:27`, and `app/src/domain/batch.js:21`.
- A unique per-maker sequence index supports deterministic paging. The proposed configuration remains compatible with the exact-key comparison at `app/tests/hosting-repo.test.js:25-45`.

**Concerns**

- **MEDIUM — Removed decisions are still executable instructions.** `16-06-PLAN.md:85,122` says Mark chose the schema and retains the alternative data-version and table-per-kind branches. `16-CONTEXT.md:94-98` assigns these choices to the implementer.
- **MEDIUM — The tracer requires resources assigned to the following task.** `16-06-PLAN.md:99` loads migrations and calls the asset binding before creating the migration and binding configuration. The temporary D1 override handles one dependency, but an empty directory is not a committed Git artifact and an asset response needs a fixture.
- **LOW — The shape pin is a reminder, not structural verification.** The existing version constants describe only versions and batches. `app/src/store/transfer.js:224-232` validates recipe records separately.

**Suggestions**

- Delete the superseded decision alternatives.
- Commit the configuration, migration and minimal workerd harness in a coherent first step, or supply explicit committed fixtures for the tracer.
- Document that the shape-number test cannot detect a forgotten version bump by itself.

**Risk Assessment: MEDIUM.** The architecture is appropriate, but the execution instructions contain avoidable dependency ambiguity.

## 16-07

**Summary:** The proposed Worker request pipeline has a clear responsibility and useful refusal coverage. Its data-version ordering is inconsistent with the promised migration behavior.

**Strengths**

- The planned API branch precedes the asset fallback, which currently begins at `app/worker/index.js:55-65`. The existing routing rules already distinguish API paths at lines 23-28.
- The separate runtime and pure-function tests are appropriate, and the updated route expectations address the existing combined 404 cases at `app/worker/index.test.js:95-105`.
- The real-bundle extension is grounded in the existing scratch server, which currently stages only `index.js` at `.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:136-142`.

**Concerns**

- **HIGH — The version reported as central may actually be the old Worker's version.** `16-07-PLAN.md:29,107` compares the request version with `options.dataVersion` before reading `central_meta`. During a migration-to-upload interval, the database and running Worker may disagree. A mismatched request can receive a misleading 426 before the intended 503 check runs. `16-RESEARCH.md:356` explicitly identifies that interval as the reason for the 503 response.
- **MEDIUM — There is no valid behind-version value below 1.** `16-07-PLAN.md:165` requires `0` to receive 400, `2` against version 1 to receive 426, and a behind POST case. The last case needs a Worker and database both configured at version 2; sending 2 against 1 proves the opposite direction.
- **LOW — Existing API and non-API test cases share one assertion.** `app/worker/index.test.js:98-100` includes both `/cdn-cgi/*` and `/api/*`. The existing parameterized case must be split.

**Suggestions**

- Establish whether the Worker and central schema agree before producing a version-specific update response.
- Add an explicit version matrix covering client, Worker and database values independently, including the migration interval.
- Preserve the existing non-API route expectations when splitting the test.

**Risk Assessment: HIGH.** STORE-04 and STORE-06 depend on this contract remaining correct during the exact transition it is intended to protect.

## 16-08

**Summary:** The seed strategy is strong for the current 39-record dataset. The future seed-revision algorithm needs a more precise concurrency invariant, and the ledger needs a stronger definition of immutability.

**Strengths**

- I loaded the actual `seedRecipeGroups` from `app/src/data/seed-recipes.js:47-67,87-89` and confirmed **8 recipes, 19 versions and 12 batches**, with no Sheet-code conflicts.
- The current seed includes real lineage and citation relationships, including coconut and mocha. That makes it a useful integration fixture.
- Testing a changed maker-owned record through a later seed revision at `16-08-PLAN.md:134-151` directly exercises D-02.

**Concerns**

- **MEDIUM — The missing-record calculation is outside the guarded batch.** `16-08-PLAN.md:118` computes missing records using a prior SELECT, then advances the sequence by that count. Concurrent requests using different seed revisions can make that calculation stale. A uniqueness constraint prevents duplicate sequences but cannot guarantee a gap-free counter.
- **MEDIUM — The ledger is compared only with the current seed.** `16-08-PLAN.md:151` does not require comparison with a previously shipped ledger. Changing the ledger and generator together can erase its historical evidence, contrary to `16-CONTEXT.md:25-28`.
- **MEDIUM — The lookup has a future growth limit.** The plan specifies one SELECT of seed identities, while `16-RESEARCH.md:166` records the 100-bound-parameter limit. A dynamically bound list of `(tbl,id)` pairs reaches that limit sooner than the 50-query invocation limit discussed in the plan.
- **LOW — Seed data and SQL source are conflated.** `16-08-PLAN.md:173` exempts generated data from one SQL scan but still scans recipe text for deletion keywords. Ordinary recipe prose could eventually fail that check.

**Suggestions**

- Test interleaved revision-1 and revision-2 requests, including a delayed initial SELECT.
- Make the historical ledger append-only against a known shipped baseline.
- Specify the bounded identity lookup approach and restrict SQL scans to executable SQL and migrations.

**Risk Assessment: MEDIUM.** The initial seed is well supported; future additive seeding has unresolved correctness and maintenance details.

## 16-09

**Summary:** This is the most consequential client-side plan. Its validation is materially better than the original research recommendation, but it still cannot establish that the copy is safe to use for destructive replacement.

**Strengths**

- Separating the plain first-copy orchestrator from React follows the existing pattern in `app/src/offline/newBuild.js:98-153`.
- Checking relationships before replacement correctly recognizes that `validateStoreFile` and `importStore` have different responsibilities. `app/src/store/transfer.js:686-734` validates individual records; lines 835-880 perform additional relationship and Sheet-code checks during import.
- The proposed failure tests at `16-09-PLAN.md:134-137` cover several useful partial-response cases.

**Concerns**

- **HIGH — A consistently incomplete copy still passes.** The criteria at `16-09-PLAN.md:28-29` require a positive total and at least one recipe. A response containing exactly one valid recipe, no versions, no batches and `total: 1` satisfies those criteria. I ran that fixture through the actual `validateStoreFile`; it returned `{ ok: true, errors: [] }`. The remaining relationship checks have nothing to evaluate. Replacement would discard the existing local records.
- **HIGH — Newer record shapes can pass the proposed validation.** I also changed a real seeded version and batch's `schemaVersion` to `999`. The existing validator accepted both. `app/src/store/transfer.js:479` requires only a finite batch schema number, while lines 572-611 do not verify the version schema number. Checking the page's data version alone cannot detect this inconsistency.
- **HIGH — Envelope identity and body identity are not reconciled.** `16-09-PLAN.md:111` builds synchronization bases from the transport identity while the record stores use `body.id` as their IndexedDB key (`app/src/store/db.js:47-57`). A disagreement leaves the stored record and its synchronization base attached to different identities.
- **MEDIUM — Citation and paging integrity are incomplete.** Removing the actual `coconut-v1-batch-01` record still passes the file validator, even though a version cites it. `app/src/store/transfer.js:608-611` checks the citation's type only. The paging requirements also omit strict within-page sequence ordering and agreement between the response cursor and last record.
- **MEDIUM — The network gate conflicts with legitimate source text and the proposed helper.** `16-09-PLAN.md:165` proposes reporting any identifier containing `fetch`, but `app/src/ui/PrivacyPage.jsx:116` contains the word “fetches” in JSX text. The current scanner at `app/tests/hosting-repo.test.js:19-21,49-50` strips comments, not JSX prose. A private `send(path)` forwarding a variable also conflicts with the literal-argument requirement unless the check is placed at the correct call boundary.

**Suggestions**

- Before replacement, require the expected minimum seed identities for this phase, or an independently established copy manifest. Include a test for a self-consistent truncated response.
- Require matching transport and body IDs, supported per-record schema versions, valid positive revisions and sequences, and a cursor matching the last accepted sequence.
- Exercise missing cited batches, cross-recipe parents and same-page sequence disorder.
- Make the network rule inspect executable calls rather than arbitrary words in source files.

**Risk Assessment: HIGH.** A malformed but internally plausible response can pass the proposed checks and trigger irreversible local replacement.

## 16-10

**Summary:** The ownership of the first-copy run and shared Update action is sensible. The build-switch verification has a confirmed false positive, and the boot sequence retains a path that writes local recipe records before the copy succeeds.

**Strengths**

- Provider ownership is a good fit for a copy that continues while the policy page is open. `app/src/router.jsx:144-175` places these destinations inside one persistent Shell.
- Consolidating Update state addresses a real mechanism: `app/src/ui/useNewBuild.js:13-29` stores busy and refusal state per hook instance.
- The planned title focus and optional count fit `app/src/ui/library/StatePanel.jsx:13-22`.

**Concerns**

- **HIGH — The build-switch acceptance test already fails against the current app.** `16-10-PLAN.md:126,184-188` uses the presence of `Getting your copy` as evidence that the central store was compiled in. `app/src/ui/ComponentsPieces.jsx:426-432` already contains that exact text, and `app/src/ui/ComponentsPage.jsx:27` renders the specimen. I built the current default application and confirmed the phrase exists in `index-C4r0M6MR.js`. The negative check fails today, and the positive deployment check would accept an ordinary build.
- **HIGH — The default branch and central branch share a record-writing boot path.** `16-10-PLAN.md:119` retains `seedIfEmpty` before inspecting join state. `app/src/main.jsx:45-52` and `app/src/store/seed.js:36-46` show that this can modify existing record stores before any network answer. It also enables the reproduced delayed-seed overwrite.
- **MEDIUM — The new state read needs the boot error boundary.** The current failure message at `app/src/main.jsx:49-51` covers only operations inside its try block. The plan does not explicitly put `deviceSyncState()` there.
- **MEDIUM — Start can lead to a removed record.** The unrestricted reload of `openedAt` can return to a device-only version that the copy just discarded. `app/src/ui/RecipePage.jsx:350-362` renders `RecipeNotFound` in that case.

**Suggestions**

- Replace the prose search with an explicit build-generated capability marker and a behavioral cold-start test for each build variant.
- Separate reference-table initialization from local record initialization in the central-enabled build.
- Include the sync-state read in the guarded boot sequence.
- Specify the Start behavior for a removed deep link and test it against an old profile.

**Risk Assessment: HIGH.** The proposed deployment gate cannot distinguish the two builds, and the boot sequence undermines the first-copy transaction's guarantees.

## 16-11

**Summary:** The waiting-count refresh mechanism correctly moves responsibility out of the Shell's import-only revision. The provider's mounting condition, however, would activate central behavior in builds explicitly intended to exclude it.

**Strengths**

- The existing `storeRevision` is initialized at `app/src/ui/Shell.jsx:255`, advanced during Import, and passed to the outlet at line 720. A separate committed-write subscription is justified.
- The Export test traces the actual local implementation at `app/src/ui/Shell.jsx:424-434`, including the Blob, filename and anchor click.

**Concerns**

- **HIGH — Preview and existing tests activate the new provider.** `16-11-PLAN.md:92,110` explicitly allows `checkOnOpen` to run when the first-copy context defaults to joined. Existing Shell tests have no provider and incomplete repository mocks: `app/src/ui/Shell.test.jsx:15,26-39` uses an empty repository and server rendering; `app/src/ui/Shell.flyout.test.jsx:17` supplies only `listDrafts`. Neither can support the proposed subscription and waiting-count API.
- **MEDIUM — Provider placement does not make the value available to the component that creates it.** `16-11-PLAN.md:110` places the provider inside Shell while Shell itself must consume its value to render the bar and announcement. A context read in the parent component sees the outer context, not the provider it is returning.
- **MEDIUM — The waiting count does unnecessary full-store comparisons.** Lines 30-31 and 110 require recounting on every committed record change for every joined device, even while no behind state is visible.
- **LOW — The public route has a heading-only state.** `16-11-PLAN.md:93` acknowledges that `/this-device` renders only the title when current. A bookmark or an update can put the maker there.

**Suggestions**

- Mount the provider only when `central && joined`.
- Put the consuming header and region below that provider, or have a parent hook own the state.
- Perform the full waiting-count read only when the behind state needs it, with protection against stale asynchronous results.
- Specify a useful destination when the behind condition clears.

**Risk Assessment: HIGH.** The current mounting rule contradicts local-build isolation and is incompatible with existing Shell test fixtures.

## 16-12

**Summary:** The interaction design is unusually thorough, particularly around Import's existing guards. The CSS restrictions and conformance targets need correction before execution.

**Strengths**

- Calling `chooseImportFile` preserves the existing refusal sequence and synchronous file-picker invocation at `app/src/ui/Shell.jsx:484-506`.
- The plan correctly identifies existing tests that pin the old bar at `app/src/ui/Shell.flyout.test.jsx:320-334,425-432`.
- `app/src/ui/useBelowDesktop.js:39-51` provides an established, Node-safe model for the new width hook.

**Concerns**

- **MEDIUM — The proposed CSS work can violate an existing test omitted from the edit list.** `app/src/styles/shell.test.js:118-130` permits only specific place selectors inside the 1099.98px media condition. Lines 161-172 also require exactly six media blocks. Adding a shell rule at this breakpoint as suggested by `16-12-PLAN.md:94` will conflict with those guards unless unnecessary rules are avoided or the exception is precise.
- **MEDIUM — The board does not draw the status words the script intends to measure.** `16-12-PLAN.md:148` specifies `Update needed · 3 waiting`. `.planning/sketches/021-sync-in-the-bar/README.md:115` explicitly says the narrow board draws different phrases. Comparing their widths directly would test different text.
- **MEDIUM — The existing Home Screen instructions become inaccurate in portrait.** `app/src/ui/PrivacyPage.jsx:48-54` tells the maker to tap Import and Export in the bar. At 1024 those controls will be inside Tools.

**Suggestions**

- Reuse the existing `.shell__tools` gap at `app/src/styles/shell.css:185-189` and keep the list's position in the library wherever possible.
- Compare invariant geometry against the board and validate actual status text in a separate measurement.
- Route the outdated portrait instructions through the approved wording process.
- Include a real WebKit file-chooser event check, since a jsdom `click()` spy cannot establish browser picker behavior.

**Risk Assessment: MEDIUM.** The control behavior is well specified, but the CSS and visual acceptance checks have concrete integration conflicts.

## 16-13

**Summary:** The real old-build upgrade walk is one of the strongest parts of the phase. Its route and concurrent-device proofs need to exercise more than the presence of a seeded database.

**Strengths**

- The plan correctly requires the old build's own Update action. `app/sw/sw.js:7-10,33-35` deliberately leaves a new worker waiting, and `app/src/offline/newBuild.js:98-138` flushes drafts before reloading.
- I compared the planned fixture commit `38c7c158` with the reviewed HEAD, `5be79d94`. There are no differences under `app/`, so it is an appropriate old-shape fixture.
- The failure message specified at `16-13-PLAN.md:27` matches `app/src/main.jsx:50`.

**Concerns**

- **HIGH — “Every route” currently means six routes.** `16-13-PLAN.md:89` lists six destinations. `app/src/router.jsx:148-175` also includes batch, print, edit, creation, legacy redirects, Search, Ingredients and other destinations. `.planning/ROADMAP.md:281,290` explicitly includes every route. The existing Phase 15 walk already extracts routes at `15-offline-walk.mjs:210,511`.
- **MEDIUM — Two simultaneous tabs need not both display Ready.** `16-13-PLAN.md:112` assumes overlapping requests. If one tab completes before the other reads joined state, the second correctly opens the application directly. Without a synchronization barrier this is a timing-dependent test.
- **MEDIUM — The second-identity proof uses indistinguishable data.** Line 112 expects both identities to receive the same 39 seed records. The checked-in seed at `app/src/data/seed-recipes.js:87-89` guarantees identical initial bodies. Counts alone do not prove which records the browser received.
- **MEDIUM — Opening the new build from an old profile with a second live editor is not exercised.** `app/src/store/db.js:111-122` has a distinct forced step-aside path that a single-tab Update does not test.

**Suggestions**

- Export or share Phase 15's route enumeration and exercise it against the central-enabled build.
- Hold both first-copy requests until both tabs have observed the unjoined state.
- Give the local test makers distinguishable, valid fixture content and assert what each browser actually displays.
- Add an old-profile, two-tab walk with an active draft writer.

**Risk Assessment: HIGH.** The written update pattern is valuable, but the current walk does not establish the complete offline and concurrency guarantees used for phase acceptance.

## 16-14

**Summary:** The export-first gate and explicit location choice are appropriate for a one-way migration. The provisioning workflow does not fully specify recovery from intermediate failures.

**Strengths**

- Counting browser storage copies rather than physical devices follows the distinction already explained at `app/src/ui/PrivacyPage.jsx:48-54`.
- The filename is correct at `app/src/ui/Shell.jsx:430`, and the export shape at `app/src/store/transfer.js:793-807` confirms that drafts are excluded.
- The installed Wrangler supports the proposed location and jurisdiction choices at `app/node_modules/wrangler/wrangler-dist/cli.js:120006-120028`.

**Concerns**

- **HIGH — A failed initial probe cannot satisfy Task 3's precondition.** `16-14-PLAN.md:96` routes a failed database listing to Mark, but line 137 requires a record proving the database did not exist. The plan never requires a successful repeat listing after the permission change. Unknown is different from absent.
- **MEDIUM — Successful creation followed by interruption has no recovery path.** Line 139 creates the database before completing the configuration and cross-check. If the task stops after creation, the next run encounters the database-exists prohibition even when this phase created it.
- **MEDIUM — The export can become stale before replacement.** `16-14-PLAN.md:139` records the answer before creation and before the lengthy final verification and deployment. Additional work saved in that interval would not be in the confirmed export.
- **LOW — Turning the phone sideways does not guarantee 724 CSS pixels.** `app/src/styles/shell.css:1157,1299-1303` uses viewport width, not orientation.

**Suggestions**

- Require a successful inventory read after any failed probe and before database creation.
- Record the newly created database's non-secret identifier immediately, allowing a documented resume for that exact resource.
- Confirm that no new local work has been created since the export, or repeat affected exports immediately before release.
- Give the export row an explicit blocked outcome for a copy whose viewport cannot expose Export.

**Risk Assessment: HIGH.** This plan crosses a costly provisioning boundary and protects the only retained copies of pre-existing records.

## 16-15

**Summary:** The final verification script has strong coverage ambitions, but several of its success claims exceed the evidence it collects. The release and UAT gates should be made explicit.

**Strengths**

- Retaining the Phase 15 regression checks is important. `.planning/phases/15-sprinkles-opens-with-no-connection/15-check.sh:83-114` genuinely checks the offline, update, six-pen, policy and library paths.
- Separating the initial hosted API check from the device-opening rows is a useful operational precaution at `16-15-PLAN.md:24-25`.
- The proposed LAN sequence correctly distinguishes a first-copy refusal from a joined device falling behind.

**Concerns**

- **HIGH — Success criterion 4 is still unmet as written.** `.planning/ROADMAP.md:292` requires scripted evidence outside and inside the login. `16-15-PLAN.md:24,98` substitutes a manual visit whose expected response is a missing-data-version error. That is useful evidence that a valid signed-in request reached the version gate. It is not the scripted refusal evidence specified by the roadmap. The existing external check at `app/scripts/deploy-checks.mjs:91-95` establishes the edge redirect only.
- **HIGH — The plan cannot guarantee that no device joins before the inside check.** The proposed application starts automatically on an unjoined device. The sequencing at `16-15-PLAN.md:123-133` governs when Mark receives instructions, not when an already open or newly opened browser can obtain the deployed build. `app/sw/sw.js:7-10` also allows a waiting build to activate after older tabs close.
- **MEDIUM — A1's measurement is invalid.** Line 27 claims that unchanged record counts and sequence values prove zero production writes. They establish final logical state, not write accounting. `16-RESEARCH.md:170-176` explicitly distinguishes those measurements.
- **MEDIUM — Hosted UAT assumes every copy starts in exactly the same installation state.** Line 25 requires the previous build and an Update offer. A fresh, cleared or already-updated browser can legitimately start directly in the new flow.
- **MEDIUM — The proposed-words gate has no complete owner transition.** Lines 26 and 98 require the answer before writing the rows, but the explicit Task 1 precondition addresses `PRODUCT.md` only. A later approval or wording change can leave the record, board and tested build out of step.
- **LOW — Provisioning success and phase acceptance are conflated.** `16-15-PLAN.md:147` records outstanding UAT measurements, although the verification script has already printed `PHASE16 PASS`.

**Suggestions**

- Resolve the difference between the roadmap's scripted-evidence requirement and the manual hosted check before execution. Record exactly which evidence comes from local runtime tests and which comes from hosting.
- If production verification genuinely must precede every join, introduce an explicit release-stage mechanism; otherwise narrow the sequencing claim to the instructed UAT order.
- Measure actual D1 row-write metrics or leave A1 explicitly unverified. Retain the count queries as logical idempotency checks.
- Require the final approved words, tested commit and successful verification run to agree before deployment.
- Distinguish automated verification, successful deployment and completed device acceptance in the phase record.

**Risk Assessment: HIGH.** This is the first destructive release. The current closure process can report success without satisfying all the evidence requirements it claims.

## 16-16

**Summary:** The library changes are modest and appropriate, but the plan targets the wrong component-gallery file for one addition and assumes a helper capability that does not exist.

**Strengths**

- The date-less layout is a clean extension of `app/src/ui/library/ReadingLayout.jsx:14-23` and its existing spacing rules at `ReadingLayout.css:14-23`.
- Nesting the second phrase in the words span avoids creating a third flex item. The existing status link has an explicit flex gap at `app/src/ui/library/BarStatusItem.css:12-18`.

**Concerns**

- **MEDIUM — The status-item gallery section is in the wrong file.** `16-16-PLAN.md:131` instructs the executor to add a still to `ComponentsPieces.jsx`. The actual `StatusSection` lives in `app/src/ui/ComponentsActions.jsx:229-245`. That file is absent from this plan's `files_modified`.
- **MEDIUM — The Reading layout gallery helper does not accept a board name.** `app/src/ui/ComponentsPieces.jsx:21-29` hardcodes `page-pieces`. The helper in `app/src/ui/ComponentsActions.jsx:20-25` supports the proposed board prop, but the one in Pieces does not.
- **LOW — An extra status still needs a deliberate coverage identity.** `app/src/ui/ComponentsPage.test.jsx:142-150` explicitly expects the historical section's cell 23 to be absent. Adding the next numeric cell would break that assertion.

**Suggestions**

- Add `ComponentsActions.jsx` to this plan and place the status specimen in its actual section.
- Extend Pieces' `Still` helper with a defaulted board argument.
- Give the new status example a distinct, non-historical specimen identity rather than assigning it the next old-board cell number.

**Risk Assessment: MEDIUM.** The component behavior is sound, but the stated gallery implementation cannot work exactly as written.

## 16-17

**Summary:** The newly decided first-copy recovery states are covered more carefully than before. The remaining problems concern preserving the actual starting address and preserving the provider's state when returning from the policy.

**Strengths**

- The service-worker design genuinely has a narrow navigation predicate at `app/sw/sw.js:25-31`, making the proposed explicit sign-in navigation exception feasible.
- Reusing the existing title-ref mechanism is consistent with `app/src/ui/library/Heading.jsx:22-27` and the policy page's focus handling at `app/src/ui/PrivacyPage.jsx:80-108`.
- Handling Update through the existing shared action preserves the flush and refusal behavior at `app/src/offline/newBuild.js:98-138`.

**Concerns**

- **HIGH — The actual sign-in action loses the original route.** `16-17-PLAN.md:148` navigates to `/?signin`. The test for `/notebook?signin` only proves that an already-preserved pathname can be cleaned up; the actual action has discarded `/notebook` before that happens. This contradicts the Start behavior promised at `16-10-PLAN.md:117`.
- **MEDIUM — Address cleanup occurs after the router has already been created.** `app/src/router.jsx:144` creates the browser router at module initialization. Calling `history.replaceState` during the provider's first render can leave the router's location snapshot inconsistent with the browser address.
- **MEDIUM — Returning from policy can restart a completed run.** `16-17-PLAN.md:111` allows another start after the prior run ends, while `16-10-PLAN.md:117` starts on panel mount. Returning from `/privacy` after a failure or Ready remounts the panel. An in-flight-only guard does not preserve that completed state.
- **MEDIUM — The page-two failure test lacks a page-two fixture.** `16-17-PLAN.md:105` requests a failure on page 2, while `16-09-PLAN.md:111` defaults to 200 records and the real seed contains 39.
- **LOW — The storage line is conditional.** `app/src/offline/persistence.js:8-19` permits an awaiting state, and `app/src/ui/library/ResultLine.jsx:12-14` renders nothing for a null result. The test must establish an answer before asserting the storage line.

**Suggestions**

- Preserve the original pathname, search and hash through the sign-in round trip and test the entire journey from a deep link through Start.
- Normalize the return address consistently with router initialization.
- Separate an idempotent initial-start operation from an explicit retry operation.
- Inject a page limit or multi-page fixture into the actual provider tests.

**Risk Assessment: HIGH.** The primary recovery action can lose the maker's original destination, and remount behavior can unintentionally restart the copy.

## 16-18

**Summary:** A separate local Worker entry is a suitable testing architecture. Its configurable data version and fake-server definitions need to match the production contract more precisely.

**Strengths**

- Keeping local tooling outside the production Worker tree fits the existing staged-deploy structure at `app/scripts/deploy.mjs:211-225`.
- Reusing the existing server lifecycle is justified. `15-offline-walk.mjs:162-185` stops the process group and verifies that the port actually refuses connections.
- The planned paths in `16-18-PLAN.md:27` correctly account for the production configuration's relative assets directory in `app/wrangler.jsonc:9`.

**Concerns**

- **HIGH — The ahead-server fixture changes only one of two version authorities.** `16-18-PLAN.md:25,91` overrides the Worker's version through `DEV_DATA_VERSION`; the migration in `16-06-PLAN.md:122` still initializes the central version to 1. The planned version-2 environment therefore models disagreement between Worker and database rather than a fully migrated central store. It can give an apparently successful behind test solely because the version comparison runs before the central check.
- **MEDIUM — Fake contract coverage expands without matching fixtures.** `16-18-PLAN.md:117` requires every API contract status from the fake. The fake defined at `16-09-PLAN.md:111` names only a subset of the required refusal conditions. A 503 caused by central schema disagreement needs explicit server state, not merely a different request.
- **MEDIUM — The Playwright fake starts from an incomplete record envelope.** `16-08-PLAN.md:116-118` generates `tbl`, `id`, `body` and `addedIn`. The API contract requires `rev` and `seq` at `16-09-PLAN.md:111`. The plan should state how those fields are assigned and verified.
- **LOW — Restarting a scratch site discards its local state.** `15-offline-walk.mjs:136-142` deletes and recreates the site directory. Keeping the browser origin does not preserve the local database automatically.

**Suggestions**

- Set both version authorities consistently in the ahead fixture and retain a separate intentional-disagreement case.
- Define fixture state for each contract case and compare returned values, not just keys and status codes.
- Explicitly preserve the scratch database where a test claims continuity, or describe it as a fresh server serving the same browser origin.

**Risk Assessment: HIGH.** The current ahead fixture can produce the desired UI result while exercising the wrong server state.

## 16-19

**Summary:** The browser conformance approach is appropriate, but several required states have no reliable way to be reached with the proposed test setup.

**Strengths**

- The existing conformance runner demonstrates the value of comparing computed geometry and actual keyboard order. See `.planning/phases/15-sprinkles-opens-with-no-connection/15-offer-conform.mjs:87-118,223-240`.
- Walking the sign-in navigation with the real installed service worker is substantially stronger than inspecting the navigation predicate alone. The existing worker has separate precache and navigation handling at `app/sw/sw.js:25-31`.

**Concerns**

- **HIGH — The Working and stopped-on-page-two states are unreachable with the standard fixture.** `16-19-PLAN.md:78,101` requires holding or failing the second page. The default request limit is 200 at `16-09-PLAN.md:111`, the seed is 39 records, and `16-18-PLAN.md:29` does not specify a hold-page option. The planned browser run will receive a complete first page.
- **HIGH — The sign-in fixture can finish joining before the signed-out restart.** `16-19-PLAN.md:101` opens the normal dev entry to populate the precache, then restarts it signed out. The normal first-copy request may already have committed joined state. A subsequent reload will then follow the joined-device path rather than the first-copy sign-in panel.
- **HIGH — The Update-refusal state lacks a producing condition.** `app/src/ui/useKeptDraft.js:198-221` returns success when there are no active or pending writers. The first-copy panel deliberately prevents an editor from mounting. Simply supplying a second build cannot produce the required flush-failure notice.
- **MEDIUM — The board's proposed count and actual fixture differ.** Measuring a 39-record copy against a board using a different count can change the text box width. The existing specimen demonstrates the different count format at `app/src/ui/ComponentsPieces.jsx:428-432`.

**Suggestions**

- Specify a controlled multi-page browser fixture, an explicit hold/release operation, and proof that the requested page was actually reached.
- Populate the precache while leaving the database unjoined, then assert the absence of joined state before the sign-in walk.
- Provide an explicit test-only refusal condition, or classify that particular browser state as an injected component-level conformance case.
- Compare the count's typography and position separately from the variable text width.

**Risk Assessment: HIGH.** Three required conformance scenarios currently depend on timing or state that the test harness does not produce.

---

## Overall assessment

**Recommendation: Revise before execution. Overall risk: HIGH.**

All 19 plans were reviewed against the repository at `5be79d94`. The general architecture is credible: a Worker-owned seed, a central data version separate from IndexedDB, transactional local replacement, shared controls and a real WebKit upgrade walk. The remaining blockers are primarily about data preservation and whether the planned checks actually prove their claims.

### Highest-priority findings

| Priority | Finding | Affected plans | Required disposition |
|---|---|---|---|
| P0 | Delayed local seeding can overwrite newer device records | 16-03, 16-10, 16-13 | Eliminate or transactionally coordinate local record seeding |
| P0 | A consistently incomplete copy can pass validation | 16-09 | Establish independent completeness and identity checks before replacement |
| P0 | Existing gallery text defeats the central-build gate | 16-10, 16-15 | Replace the prose search with a real capability and behavior check |
| P0 | Central behavior is activated in the supposedly isolated default build | 16-10, 16-11 | Require both central-enabled and joined state |
| P1 | Version disagreement produces misleading results and unrealistic test fixtures | 16-07, 16-18 | Define and test the client/Worker/database version matrix |
| P1 | Several required browser states cannot be reliably reached | 16-17, 16-19 | Specify deterministic fixtures and transitions |
| P1 | Scripted inside-login evidence remains outstanding | 16-15 | Reconcile the verification method with the approved success criterion |
| P1 | The deployment freeze has no executable hotfix procedure | 16-05 | Establish a main-compatible recovery path |

### Requirements coverage

| Requirement | Assessment | Principal gap |
|---|---|---|
| STORE-02 | Mostly covered | Later seed revision concurrency and historical ledger enforcement |
| STORE-03 | Mostly covered | Distinguish logical idempotency from physical write accounting |
| STORE-04 | Partial | Version-authority ordering, record-shape checks and realistic behind fixture |
| STORE-06 | Partial | Delayed seeding, old-tab failure behavior and complete migration-state testing |
| SIGN-02 | Partial | Hosted acceptance evidence differs from the roadmap |
| SIGN-03 | Mostly covered | Browser-level identity proof needs distinguishable records |
| SYNC-01 | Partial | Sign-in return, deterministic panel states and every-route offline proof |
| SYNC-02 | Partial | Incomplete-copy acceptance, local seed race and draft-fit handling |
| POLICY-03 | Mostly covered | Premature settlement prose and exact approval-record consistency |

### Execution order and scope

The proposed ten-wave dependency structure is generally reasonable. I would make four changes:

1. **Resolve the store invariants before Wave 1.** The local seed race and draft-fit decision affect the repository API and boot sequence. Fixing those later risks reworking several dependent plans.
2. **Freeze the complete protocol before Wave 3.** Specify record envelope identity, page invariants, expected seed completeness and the version matrix together. The fake, Worker and device must implement the same contract.
3. **Define the browser fixtures before the UI plans depend on them.** In particular, make multi-page copying, unjoined precaching, an ahead central store and Update refusal reproducible.
4. **Separate automated verification from production acceptance.** Preserve the automated gate, but record hosted verification and device acceptance independently.

### Verification performed

I inspected the referenced source, test harnesses, deployment scripts, design-board structure and installed Wrangler implementation. I also ran four targeted checks against the existing repository:

| Check | Result |
|---|---|
| Build the current default application and search the generated JavaScript | **Confirmed:** `Getting your copy` already exists in the default bundle |
| Interleave two fake-IndexedDB repositories' initial seeding and a subsequent save | **Confirmed:** the delayed seed overwrote the newer recipe name |
| Run incomplete and newer-schema fixtures through the actual store validator | **Confirmed:** a recipe-only copy, newer record schema markers and a missing cited batch were all accepted |
| Load and inspect the actual seed | **Confirmed:** 39 records, comprising 8 recipes, 19 versions and 12 batches; no Sheet-code conflicts |

The Phase 16 implementation and its proposed tests do not yet exist, so findings about their future behavior are based on the specified mechanisms and current source. No remote provisioning or deployment was performed. The working tree remains clean.

**The release decision should turn on one question:** what independent evidence will establish that the central copy is complete enough to justify permanently replacing the device's existing records? The current plan still relies too heavily on the response's own description of its completeness.

---

## OpenCode Review (opencode-qwen)

I'll review these 19 plans against the actual source. Let me start by verifying the key files and claims the plans reference.
I've verified the plans against the actual source. Here is my review.

# Cross-AI Plan Review — Phase 16 (The central store and each device's first copy)

**Method note:** I read the referenced source rather than trusting the plan text. Verified anchors include `app/src/store/db.js`, `repository.js`, `transfer.js`, `domain/draft.js`, `ui/Shell.jsx`, `useNewBuild.js`, `PrivacyPage.jsx`, `ComponentsPage.test.jsx`, `tabindex-scan.test.js`, `worker/index.js(.test)`, `scripts/deploy.mjs`/`deploy-checks.mjs`, `tests/hosting-repo.test.js`, `db-upgrade-10.test.js`, `db.test.js`, `sw/sw.js`/`routes.js`, the Phase 15 walk/check scripts, the decision register, the sketch 018/021 READMEs, and `node_modules/miniflare`'s option types. I also ran the seed to confirm the 39-record / fixed-id claim. The replan has already closed the earlier HIGH findings (whole-copy validation, build switch, count refresh, one polite region, sign-in dead-end, Places-with-no-nav); my new findings are mostly MEDIUM/LOW implementation gaps that the plans' own verifies would surface.

---

## 16-01

**Summary.** Settles D16 as the phase's first task, gates every central write on Mark's approval, and records Claude's data-version/schema choices under Claude's Discretion. Well-structured and correctly grounded in the register's revised-decision format. Two stale artifacts remain from the pre-replan version.

**Strengths**
- The Proposed→Settled two-step (Task 1 writes `D16 — Proposed`, Task 3 flips after approval) correctly implements D-06/K03; the register at `product-requirements/03-decision-register.md:22` and `:429` is exactly the entry described, and D14 (`:404`, `:427`) is a valid format model.
- Removing the two decide rows (K05) is right: `16-CONTEXT.md` gives the data-version name/value and table names to Claude, so asking Mark would only stall wave 2. The `Supersedes`/`Accepted as revised` counts in the verify match HEAD (I counted 4 `Accepted as revised`, 2 `Supersedes`).
- The POLICY-03 sweep targets are all real: `PROJECT.md:131`, `.claude/CLAUDE.md:17`, and the four product-requirements lines (README:22, brief:77, requirements:5, handoffs:19) each still say storage is open; `PRODUCT.md:119`/`:13` correctly routed to Impeccable, not edited.

**Concerns**
- **MEDIUM — stale acceptance criterion.** Task 3's acceptance says "16-RECORD.md quotes the **three answers** with option ids." After K05 removed the two decide rows there is only one look row (`look-d16-settled`) plus the optional `look-p16-copy-additions` answer. "Three answers" is unachievable as written and will confuse the executor/verifier.
- **LOW — prose says "settled" before approval.** Task 1 rewords register prose (lines 30/104/417) to say D16 "settled the storage question in Phase 16" while the entry itself is still Proposed. This is the same premature-settlement shape K03 fixed for the heading, in weaker form. The prose should say "revised (proposed)" until Task 3, or move to Task 3.
- **LOW — `look-p16-copy-additions` id carries a phase marker.** The row check (`15-row-check.mjs:6`) rejects ids with `p<number>` between hyphens. The plan correctly keeps this id out of `16-device-checks.md` (orchestrator-owned), but any later plan that writes it as a row section will fail the check. Worth an explicit guard note.

**Suggestions**
- Change Task 3's acceptance to "quotes the D16 approval (and the copy-additions answer if given)".
- Move the three prose rewords into Task 3, or word them as "revised in Phase 16" in Task 1.

**Risk Assessment: LOW.** Documentation-only, no app code; the approval gate is sound. Fix the stale criterion before execution.

---

## 16-02

**Summary.** Pins `jose@6.2.18` and `@cloudflare/vitest-plugin@1.10.0` behind a human legitimacy checkpoint, proves them in a scratch `npm ci --ignore-scripts`, and installs into the main checkout. Careful supply-chain handling; the lockfile-drift and install-script guards are real and testable.

**Strengths**
- The "nothing already locked moved" and "no added entry has `hasInstallScript`" checks (Task 2) are concrete and bite; they cover the transitive packages (zod, cjs-module-lexer) the earlier review flagged (K07).
- Task 3's verify compares every added lockfile entry against the main checkout's installed version (K06), not just existence — a genuine improvement.
- The worktree concern is mitigated in practice: I confirmed the linked worktree's `app/node_modules` is a **symlink to the main checkout's** `app/node_modules`, so installing into main (Task 3) also serves every worktree.

**Concerns**
- **LOW — cited evidence file does not exist.** The Dispositions Ledger rejects the `npm --prefix app` hang finding citing "prior-verify.md", which is not in the repo (grep finds it only in this plan). The rejection is nonetheless *substantively* correct: `13-check.sh:75` and `15-check.sh:78` both use `npm --prefix app run build` successfully; the recorded hang (`15-check.sh:8`) is specific to the **suite** npm form, which every plan runs as `sh -c 'cd app && npx vitest run'`. So the eight plans' `npm --prefix app run build` verify lines are fine. Fix the citation, not the decision.
- **LOW — `--no-save` install may prune.** `npm install --no-save` in main can dedupe/prune extraneous packages. The verify checks tracked files unchanged and added-versions match, but not that *existing* installed packages survived. Low probability; acceptable.

**Suggestions**
- Replace the "prior-verify.md" citation with `13-check.sh:75` / `15-check.sh:78` and the suite-vs-build distinction.

**Risk Assessment: LOW.** Strong supply-chain gates; the two packages are legitimate and pinned to non-latest versions.

---

## 16-03

**Summary.** DB 10→11 with two guarded stores, `applyFirstCopy` (replace-never-merge, all-or-nothing), the pure drafts rule, the waiting count, and the store change signal. This is the phase's data-integrity core and it is well-designed against the real seam.

**Strengths**
- The `importAll` pattern it copies is real and correct (`repository.js:387-429`: queue synchronously, abort by hand, quiet rejections). The reset block (`db.js:36`) and guarded creates (`:47-77`) are exactly as described; leaving them byte-identical is the right ratchet.
- K51 is a **real defect** the plan fixes: `Shell.jsx:576` bumps `storeRevision` only inside `handleImportChange`, so a Save never refreshes it. Adding `subscribeStoreChange`/`storeChangeRevision` to the seam is the correct trigger, and the 11 named write methods all exist (`saveVersion`, `createVersion`, `createRecipeWithVersion`, `saveFirstVersionOver`, `putAll`, `saveBatch`, `putAllBatches`, `saveRecipe`, `putAllRecipes`, `importAll`, + `applyFirstCopy`).
- The drafts rule matches the code: `draft.js:316` refuses create/edit in `draftMatchesVersion`, `draftMatchesCreate` (`:535`) and `draftFamily` (`:557`) exist; D-07's create-draft survival is correctly separated.
- The old-shape proof is thorough (fresh, 9→reset, interrupted, idempotent, blocked) and the two pinned tests are moved deliberately (`db-upgrade-10.test.js:118` `toBe(10)`; `db.test.js:36` `ALL_STORES`, `:441` ratchet reads `DB_VERSION+1`).

**Concerns**
- **LOW — `syncState` drops `makerId`.** The flagged assumption omits `makerId` because nothing in Phase 16 reads it. But SIGN-05 (Phase 18: "a copy kept after sign-out is never shown to a different sign-in") will need to know whose copy it is. Adding it later is additive, but note the forward dependency so Phase 18 doesn't assume it's there.
- **LOW — change-signal scope is one tab.** The plan defers cross-tab notification to Phase 17 (correct), but the waiting count in a *second* tab won't refresh on the first tab's Save until its own change/open. Acceptable for Phase 16 (D-08 asks for the saving tab), worth stating in the SUMMARY.

**Suggestions**
- Record `makerId` in `syncState` now (cheap, additive) or explicitly log it as a Phase 18 add.
- Keep the "clear reachable only from applyFirstCopy" test the plan names; it's the mechanical STORE-03 guard on the device side.

**Risk Assessment: MEDIUM.** One-way DB bump and the only device-side delete in the phase, but the all-or-nothing transaction, old-shape trial, and ratchets are the right mitigations. Nothing ships before 16-14.

---

## 16-04

**Summary.** Builds the Bar list (decision 45) as a library piece on `/components`, held to its board in both engines, with correct focus/Escape/closing behavior. Strong, but it under-specifies one existing test it will break.

**Strengths**
- Decision 45 is genuinely approved and recorded (`sketches/018-control-library/README.md:107`, snapshotted at e597739b); building it before the bar uses it satisfies COMP-01/D-09.
- K12 is correct and necessary: `tabindex-scan.test.js:507-515` runs `rawControlsOutsideShared` over **all** jsx files, exempting only `SHARED_CONTROL_FILES` (`:38-44`); BarList's raw row buttons must be added there.
- The capture-phase Escape with `stopPropagation` mirrors the Places fly-out (`Shell.jsx:345-377`), and the `--engine` flag default-webkit keeps earlier callers unchanged. The ref-to-Tools (N8) and the WebKit null-relatedTarget tap handling are thoughtful.

**Concerns**
- **MEDIUM — breaks `ComponentsPage.test.jsx:107`, not just the aria-current rule.** The plan's K15 fix extends the aria-current rule (`:108-120`) to admit a link in `.sc-barlist`. But line **107** asserts *every* anchor on `/components` has `href="/components"`. A live/still Bar list whose Search row targets `/search` fails that assertion first. The plan must either point the specimen's Search row at `/components` (as all other stills do, `ComponentsActions.jsx` uses `to={to}` = `/components`) or amend line 107. As written the executor hits an unanticipated failure.
- **LOW — Tools list + Places fly-out can both be open.** From 724–1099 both exist. The plan closes the list when the fly-out opens, but not vice-versa; two capture-phase Escape/Tab listeners on `document` then compete (`Shell.jsx:394-397` documents exactly this same-node hazard). See 16-12.

**Suggestions**
- State the specimen Search row's `to` explicitly (recommend `/components` to keep line 107 green) or add line 107 to the named test edits.
- Decide whether opening Tools closes the fly-out (recommend yes) and test it.

**Risk Assessment: MEDIUM.** The component itself is well-specified; the unaddressed `ComponentsPage` href rule is a concrete, test-catching gap.

---

## 16-05

**Summary.** Teaches the deploy to stage the whole Worker folder with a `node_modules` symlink, prove a real dry-run bundle before any secret/account touch, apply migrations before upload, refuse an unprovisioned config, and adds an allow-listed Keychain runner. This is the phase's safety backbone and it is excellent.

**Strengths**
- The current deploy stages exactly two files (`deploy.mjs:213-216`); the move to `stagedWorkerFiles` + migrations is necessary and correctly excludes tests and `worker-dev`.
- **BUNDLE before SECRETS/MIGRATE/DEPLOY** is the right ordering: an unresolvable `jose` import can never follow a remote migration. The real (non-fake) `deploy-bundle.test.mjs` proving the symlink resolves a package import is genuinely strong, and the measured scratch result (dry-run exits 0 with the all-zero id, `.wrangler` left behind, `rmSync` not following the link) is credible.
- MIGRATE PASS only when `apply` exits 0 **and** `migrations list` shows nothing left (K17) correctly defeats the declined-prompt silent skip; `realSpawn` inherits the terminal (`deploy.mjs:49-51`) so the switch to piped `d.exec` is the right fix.
- `cf.mjs`'s allow-list (SELECT / `PRAGMA table_list` / `PRAGMA table_info` only, refusing writing PRAGMAs and second statements) is a tight, correct read-only gate (K22).

**Concerns**
- **MEDIUM — main is undeployable from wave 1 to 16-14.** The config gate refuses the placeholder id/AUD even in placeholder mode, so no deploy (including a hotfix) runs for the whole phase. The plan names a hotfix path (deploy from the last-deployed commit's own Phase 15 `deploy.mjs`), which is workable but adds a manual, Mark-gated escape hatch. Acceptable for this milestone, but it is a real operational constraint the orchestrator must honor.
- **LOW — `node_modules` symlink + PACKAGES gate assume main-checkout install.** Correct given the worktree symlink, but the gate reads `<root>/app/node_modules`; if a worktree ever had its own `node_modules`, drift could slip. The RECHECK clean-tree rule makes this safe in practice.

**Suggestions**
- Keep the hotfix path prominent in the SUMMARY and in Mark's List so a live-app fix mid-phase isn't blocked silently.
- Add a fake-deploy assertion that BUNDLE runs before the first Keychain read (the plan implies it; make it explicit).

**Risk Assessment: MEDIUM.** High-quality gates; the deploy freeze is the main operational risk and is mitigated by the named hotfix path.

---

## 16-06

**Summary.** Adds the workerd Vitest project, the central schema as migration 0001, the D1 binding + Access vars, and `DATA_VERSION` in both builds with parity + shape pin. Structurally sound; the temporary D1 override is valid (I checked), but some framing is stale.

**Strengths**
- The two-project split matches the research's verified scratch config; keeping the app project's passed-count equal is a good regression guard, and per-file jsdom docblocks survive `projects`.
- The schema and shape pin are correct against source: `VERSION_SCHEMA_VERSION=6` (`olive-oil.js:14`), the private duplicate `=6` (`newRecipe.js:27`), `BATCH_SCHEMA_VERSION=4` (`batch.js:21`), `STORE_SCHEMA_VERSION=9` (`transfer.js:63`). The pin reading the duplicate (steered Fable) closes a real blind spot.
- **The `miniflare: { d1Databases: ['DB'] }` override is valid.** I checked `node_modules/miniflare/dist/src/index.d.ts:9640`: the option is a zod union of a record **or `ZodArray<ZodString>`**, so the string-array form the plan uses is accepted. (Not a defect — flagging because it looks suspicious.)
- UNIQUE `records_by_seq` (K27) is correct for the cursor and the no-gap seed.

**Concerns**
- **LOW — stale framing vs the replan.** The flagged assumption says "Mark answered own-number and three-tables in plan 16-01" and branches on file-number/table-per-kind; the objective calls these "the one-way doors Mark answered." After K05 these are **Claude's** choices recorded in 16-RECORD.md, not Mark's answers. The dead branches are harmless but the wording will mislead the executor about who decided.
- **LOW — migration filename drift.** This plan writes `0001_central.sql`; research/PATTERNS say `0001_central_store.sql`. The plans are internally consistent (16-05's test expects `0001_central.sql`), but the @-referenced `16-PATTERNS.md` is stale.

**Suggestions**
- Reword the assumption/objective to "Claude's recorded choice in 16-RECORD.md (16-CONTEXT Claude's Discretion)"; drop the dead file-number/table-per-kind branches.
- Note the filename so nobody "corrects" it to the research name.

**Risk Assessment: LOW–MEDIUM.** The structural choice (a second test project) is correctly named and reviewable; the schema is one-way but settled. Mostly cosmetic staleness.

---

## 16-07

**Summary.** The API spine: Worker-side jose verification, the fail-closed pipeline, `GET /api/state`, and proving jose bundles from a staged tree. Security design is strong and matches the researched verifier; the refusal taxonomy is thorough.

**Strengths**
- The pipeline order (403 → 400 dataversion → 426 → 405 → 503 → 404) fails closed and leaks nothing pre-auth; the `config` refusal before any key fetch (C15) correctly guards jose's "audience checked only when given" behavior.
- Header-only verification (never the cookie), RS256 pinning, iss/aud/exp/iat/email checks, and the 14 named refusal tests match Cloudflare's documented validation and the research's scratch run.
- K35 (SELECT-first maker, INSERT only when missing) and K31 (counting D1 proxy asserting zero calls on refusal) are real, testable improvements. The 403 reason word (K34) is what lets 16-15's inside check diagnose a wrong AUD before any device joins.
- Extending `deploy-bundle.test.mjs` to assert `jwtVerify` in the bundle, and fixing the Phase 15 walk's `startServer` to stage all files + symlink `node_modules`, correctly keeps the many-file Worker bundling.

**Concerns**
- **LOW — `index.test.js` edit is an `it.each`, not two lines.** The plan says "change the two existing expectations at lines 98-99." Actually `worker/index.test.js:98-102` is one `it.each(['/cdn-cgi/access/authorized','/cdn-cgi/x','/api/x','/api'])` expecting 404. The executor must split it: the two `/api` paths become 403, the two `/cdn-cgi` paths stay 404. Workable, but the plan's description is imprecise.
- **LOW — A3 (Access sends the assertion to this Worker) is unverified until deploy.** Correctly deferred to 16-15's `check-api-inside`; the `config`/`audience` reason words make a misconfiguration diagnosable. Acceptable.

**Suggestions**
- Spell out the `it.each` split so the cdn-cgi 404 expectations aren't accidentally flipped.

**Risk Assessment: MEDIUM.** Auth is the critical boundary and it is well-designed and heavily tested; the residual risk is the production Access-header assumption, which has a named first-check.

---

## 16-08

**Summary.** Worker-written per-maker seed from build-time data, `GET /api/copy` paging, the seed ledger, two-maker isolation, and the STORE-03/SIGN-03 scans. Correctly implements D-01/D-02 and holds the Worker to the written contract.

**Strengths**
- I ran the seed: **8 recipes, 19 versions, 12 batches = 39 records, all ids unique, all Sheet codes unique, one uuid-shaped id** (the hard-coded 2 Aug batch constant). The fixed-id premise is verified, so D-02's ledger is sound.
- The guarded `INSERT...SELECT...WHERE ? > m.seed_rev ... ON CONFLICT DO NOTHING` (with the mandatory WHERE, Pitfall 8) and read-first `ensureSeeded` make "repeat issues no write" true by construction, not by D1 accounting.
- K36 (carry `addedIn`, insert only missing records, continue seq with no gap) correctly fixes the later-seed seq problem against the UNIQUE index; K33 updates the state test to 39. The two-maker and lowercased-email tests are the right SIGN-03 proofs.
- The SIGN-03 scan excluding `seed.generated.js` by name (data, not SQL) while STORE-03 still reads it, with a planted-breach test, is a careful resolution of the steered-Fable false positive.

**Concerns**
- **LOW — `wholeCopyProblems` "at least one recipe / total ≥ 1" couples the client to the seed always existing.** True in Phase 16 (D-01 guarantees the seed), but if a future phase allows a maker with zero records, the first-copy/sync validator would reject a legitimate empty copy. Note the assumption so Phase 17/18 revisits it.
- **LOW — A1 (production no-op row count) remains assumed.** Correctly deferred to 16-15's read-back queries; the design doesn't depend on it (repeat sends no statement). Acceptable.

**Suggestions**
- Document the "copy is never empty because the seed always exists" invariant where `wholeCopyProblems` lives, so a later delete feature knows to relax it.

**Risk Assessment: MEDIUM.** Central writes are the phase's irreversible core; the guarded seed, ledger, and contract tests are strong. Concurrency was verified in the research scratch.

---

## 16-09

**Summary.** The device-side client, `runFirstCopy` with whole-copy validation before any replace, the protocol-true fake, and the rewritten network gate. The all-or-nothing + validate-first design is the right answer to K38; the gate rewrite has one concrete false positive.

**Strengths**
- K38 is real: `transfer.js:686-735` `validateStoreFile` is **shape-only** — its own doc (`:672-675`) says the parent-resolves and recipe-resolves checks live in `importStore`, not here. So `wholeCopyProblems` (received=total, no duplicates, every reference resolves, no shared Sheet code, non-empty) is genuinely needed, and `sheetCodeProblems([], versions)` (`sheetCode.js:230`) is the right duplicate check.
- The paging rules (K39: total consistency, seq above cursor, uniqueness, empty-page stop, page-count cap) and the five named ends (ready/tooOld/signedOut/noConnection/stopped) correctly implement D-12/D-13 and the chaos-transport tests.
- Only `client.js` names fetch; `runFirstCopy` takes a client, never a fetch function (K41) — the right closure of the injected-transport bypass.

**Concerns**
- **MEDIUM — the rewritten network gate will flag existing policy prose.** The plan reports "any identifier containing fetch (case-insensitive)" in every non-client file. But `PrivacyPage.jsx:116` contains the JSX text "Opening Sprinkles **fetches** the app from its hosting service" — not a comment, so `stripComments` leaves it. A word-boundary `/fetch/i` scan matches "fetches". I confirmed this is the *only* non-comment fetch hit in `src`. The plan's planted-breach tests don't cover this false positive, and the policy prose must keep saying "fetches". The gate must distinguish code identifiers from JSX text (or explicitly allow the policy sentence), or the suite fails on the existing page.
- **LOW — 10 s service-worker wait (K43) deferred.** Reasonable given D-10's one-directional honesty; the ~20 s board-check cost is acknowledged.

**Suggestions**
- Specify how the gate excludes JSX prose (e.g., match identifier tokens in code positions, or an explicit allowlist for `PrivacyPage.jsx`'s policy sentence) and add a "policy prose is not reported" test beside the planted breaches.

**Risk Assessment: MEDIUM.** The replace-safety design is excellent; the gate rewrite needs the prose handling nailed down or it breaks the existing suite.

---

## 16-10

**Summary.** The Getting-your-copy panel (Working/Ready), the `SPRINKLES_CENTRAL` build switch, the D-14 wordmark-only bar, and the shared polite region + single Update. This is the linchpin UI plan; the switch is the right idea but its bundle-exclusion mechanism is under-specified.

**Strengths**
- The build switch correctly resolves K47/K49: `components-ring.test.js` builds via `npx vite build` (no switch) and serves via `vite preview`, so it runs unchanged; dev/preview/earlier tools stay pre-Phase-16. The deploy sets the switch and DIST refuses a build without the panel — a good fail-safe.
- K51/K53/K56 are correctly centralized: one `useNewBuild()` in Shell (`Shell.jsx:292`), `ShellUpdateContext` wrapping the bar's `pressUpdate`, and one polite region (`:590-592`) with a fixed span order. `useNewBuild.js:15-16` confirms busy/refused are per-call, so a second hook would desync — the single-owner design is necessary.
- D-14's seat rule (`.shell__lead--no-places`, `padding-inline-start/min-height: var(--touch-min)`) matches sketch 021 README:197 exactly; the early return from the Places effect avoids the null `navRef.current.querySelectorAll` (`Shell.jsx:363`).

**Concerns**
- **MEDIUM — the switch must use a gated dynamic import to guarantee default-build exclusion.** The verify requires **zero** "Getting your copy" in the default build's assets. If `main.jsx` statically imports `FirstCopyPanel` (which pulls `central/firstCopy.js` → `client.js` and library pieces with CSS side-effect imports), Rollup tree-shaking of a module with side effects is not guaranteed to drop the panel's words/code. `package.json` has no `sideEffects` field. The plan never states static vs dynamic import. Use `if (__CENTRAL_STORE__) { const { FirstCopyProvider } = await import(...) }` (or equivalent) so exclusion is deterministic, not shake-dependent; otherwise the grep verify fails and the "default build is as before" claim is false (bundle bloat, panel code shipped).
- **LOW — behind spoken line below 724 unspecified.** The region's behind slot (filled by 16-11) isn't gated by width in the plan; Phase 15's rule keeps the region empty below 724. See 16-11.

**Suggestions**
- Explicitly specify a gated **dynamic import** for the panel/provider in `main.jsx`, and add a verify that the default bundle contains neither the panel title nor `central/client.js`'s fetch path.
- State whether the behind/first-copy spoken lines are suppressed below 724.

**Risk Assessment: MEDIUM.** The design is right and well-guarded, but the build-switch exclusion mechanism must be made deterministic or the plan's own verify breaks.

---

## 16-11

**Summary.** Update-needed in the bar and on This device, the open-time check, the waiting count kept fresh via the seam's change signal, and Export-while-behind. Correctly implements STORE-04 and D-08 against the real Shell.

**Strengths**
- The count-refresh fix is grounded: `Shell.jsx:576` proves `storeRevision` moves only on Import, so subscribing to `subscribeStoreChange`/`storeChangeRevision` (16-03) and re-reading `waitingCount()` is the correct trigger (K51). The "Save raises count with no Import/reload" test is the right proof.
- This device uses the undated Reading layout (decision 44) and `StateBlock` attention mark; Update presses through `useShellUpdate().press` (K53), and the behind line fills 16-10's region slot (K56). The 723/724 render gate (K55) and the Export-while-behind Blob/anchor test (STORE-04) are concrete.
- I verified the Phase 15 walk is safe against the new open-time `/api/state` request: the walk's offline pass compares pathname+heading only (`15-offline-walk.mjs:539-554`) and does not track failed requests, so a background 403/offline `checkOnOpen` changes nothing on screen.

**Concerns**
- **LOW — behind spoken line below 724.** The plan renders the status item only from 724 up but doesn't say whether the region's "Update needed." line is also suppressed below 724. Phase 15's region stays empty below 724 (sketch 020 D-16). Decide and test, so a phone screen reader doesn't hear an unactionable state (Update also hides below 724).
- **LOW — `/this-device` when not behind is undrawn.** The flagged assumption (title only, raised for Sid) is honest; fine for Phase 16 since nothing links there unless behind.
- **LOW — `useSyncExternalStore` + async count.** `waitingCount()` is async; the plan uses the sync revision as the snapshot and re-reads the count after. Workable, but the implementation must avoid a stale first paint; the named Save test covers it.

**Suggestions**
- Gate the behind spoken line by `below724` consistently with the item, or explicitly justify speaking it on phones.

**Risk Assessment: LOW–MEDIUM.** Read-only state surface, no writes; the count-refresh and Export proofs are solid.

---

## 16-12

**Summary.** Folds Search/Import/Export into the Tools Bar list from 724–1099 (D-09 option C), keeping the status item and Update visible on iPad portrait. Well-grounded in the board and the existing fly-out tests; one interaction gap.

**Strengths**
- K57 is real: `Shell.flyout.test.jsx:332-334` pins `['Import','Export']` at 1024 and `:425-432` pins Close-focus on the header Import at 1024; moving these to 1100/Tools deliberately is correct.
- Import-from-list calling `chooseImportFile` **inside the same tap** (no timer/effect) is the right fix for WebKit's picker gesture requirement and the guard preservation (K58); the hidden file input stays outside the list. The closing rules and the behind-Export-from-list test reuse 16-11's stubs.
- `useBelow1100` follows the existing node-guarded `useBelow724` pattern (`useBelowDesktop.js`); the 1099.98 cut already exists (`shell.css:784`), and the list reuses the Import-error panel's z-index/seat (`shell.css:220-222`).

**Concerns**
- **MEDIUM — opening Tools doesn't close the Places fly-out.** The plan closes the list when the fly-out opens, but not the reverse. From 724–1099 both can be open: two capture-phase listeners on `document` (fly-out Tab-wrap + Escape, BarList Escape) and the fly-out's Tab trap over `headRef` stops (which now include the list rows) compete. `Shell.jsx:394-397` documents this exact same-node `stopPropagation` hazard. Opening Tools should close the fly-out (and the list's Tab order should be tested with the fly-out closed).
- **LOW — bar-without-Update not drawn.** The flagged assumption (build by the same rule, measure as lines not failures) is honest and acceptable.

**Suggestions**
- Add "opening the Tools list closes the Places fly-out" to the closing rules and a named test; verify Escape/Tab with only one surface open.

**Risk Assessment: MEDIUM.** Reuses the existing Import path unchanged (good); the fly-out/list interaction is the one concrete gap to close.

---

## 16-13

**Summary.** The WebKit rung: empty-device copy + offline reopen, the replace over a real version-10 profile reached through its own Update, a failed upgrade, two tabs, second identity, and the written update pattern. This is the phase's most important proof and it is well-designed.

**Strengths**
- K60 is correctly handled: the old build's own service worker keeps serving it on reload, so the walk **requires the old bar's Update and presses it** rather than passing on a reload. This matches Phase 15's real update mechanics (`15-offline-walk.mjs` `--update`/`makeBuildB`).
- D-12 on the old profile (stop server before Update → No connection with records deep-equal → restart → Try again → Ready) is a genuine end-to-end proof of replace-never-merge over a real prior-build profile, including the kept draft surviving and the device-only record going.
- `--failed-upgrade` (K61) proves the app "says so": the boot line is real (`main.jsx:50` "Couldn't open your recipes. Try reloading."), and the aborted versionchange leaves the profile at 10. The update-pattern note correctly states a failed D1 migration rolls back alone while earlier-applied files stay (K18).

**Concerns**
- **LOW — line-number drift.** The plan cites `main.jsx:49` for the boot line; it's at `:50`. Trivial.
- **LOW — `16-PATTERNS.md` is stale context.** It still says route `/device`, `DevicePage.jsx`, migration `0001_central_store.sql`, and "optional Q7" waiting count, while the replan uses `/this-device`, `ThisDevicePage.jsx`, `0001_central.sql`, and mandatory D-08. The plans are explicit and win, but the @-referenced pattern map could mislead.
- **LOW — `--second-identity` uses `wrangler d1 execute --local` directly.** `cf.mjs` refuses `--local`, but the walk invokes wrangler directly on the scratch local DB (not via cf.mjs), which is fine and by design. Worth a one-line note so nobody "fixes" it to cf.mjs.

**Suggestions**
- Correct the boot-line citation; add a note that the walk's local D1 reads bypass cf.mjs intentionally.
- Refresh or annotate `16-PATTERNS.md` so its stale names don't conflict with the plans.

**Risk Assessment: MEDIUM.** Complex multi-mode walk, but each mode targets a real failure the reviewers found; the old-profile-through-Update proof is the right centerpiece.

---

## 16-14

**Summary.** Provisions the remote D1 after D16 approval: token probe, AUD tag, location choice, export-first gate, and never adopting an existing database. Correctly gates the first central write on Mark and keeps secrets out of records.

**Strengths**
- Export-first is a hard gate answered before the create, and the row is concrete and correct: `sprinkles-store.json` matches `Shell.jsx:430`; "copies not devices" and "drafts not in the file" (K63/K64) are right; the iPhone-turns-sideways note (K65) is honestly flagged as read-from-code.
- Never adopting an existing `sprinkles` database (K62) and the AUD cross-check via the login redirect's `kid` (K67, gracefully "no kid parameter") are good defensive touches. The location decide-row (K68) correctly surfaces that EU jurisdiction is irreversible and set only at creation.
- The probe-before-ask (only write the token row if `d1 list` fails) minimizes Mark's steps; `cf.mjs`'s allow-listed create with the chosen location/jurisdiction is the right safe path.

**Concerns**
- **LOW — A2 (token lacks D1 Edit) is assumed.** Handled: a failed create routes to the token row. Acceptable.
- **LOW — the `kid` cross-check is unverified.** The plan treats it as optional and falls back to 16-15's inside check; correct, but don't let "no kid parameter" be read as "AUD confirmed."

**Suggestions**
- Keep the export-first answer's recorded places (K66) as the deploy precondition reads them; ensure the orchestrator quotes the places, not just "exported."

**Risk Assessment: MEDIUM.** First irreversible account write, but gated on approval + export + location choice, with a never-adopt rule. Well-controlled.

---

## 16-15

**Summary.** Closes the phase: one check script running all Phase 15 + 16 checks on the right builds, the first announced deploy, `check-api-inside` before any device joins, and the device rows walked in WebKit first. Comprehensive and correctly ordered.

**Strengths**
- K72 is addressed: every `15-check.sh` step runs on a default build (including the six-pens count, `15-check.sh:91`, and both board engines), Phase 16 tools on a switch-on build. The POLICY-03 sweep's PRODUCT.md precondition (Sid's Impeccable step) is correctly a hard precondition, not an exception.
- `check-api-inside` first (K74/R24/F8) is the right A3 proof: a signed-in browser navigation to `/api/state` sends no custom header → the Worker's **400 dataversion** is the pass; a 403 names its reason word, diagnosing a wrong AUD before any device joins. This correctly distinguishes Access-answers from Worker-answers.
- K69 (every hosted row starts on the Phase 15 build, sees Update, presses it, once per copy) matches the real service-worker update path. The two LAN rows in order (join, then behind via `--ahead` at the same port) correctly respect that a device must join before it can be behind, and D-10's no-offline-sentence Ready over plain http.

**Concerns**
- **MEDIUM — the deploy freeze meets its first real test here.** Everything from 16-05 onward is undeployable until this plan; if any earlier wave's work needs a live fix, the hotfix path (16-05) must be used. The plan assumes a clean run to 16-14. Acceptable, but the orchestrator should track the freeze explicitly.
- **LOW — A1/A5 measurements are post-deploy.** The read-back queries (39/39) and highest-CPU row are correctly placed at UAT; they don't gate the deploy. Fine.
- **LOW — LAN server lifecycle across pauses.** The plan names the handoff restart; good, but a paused session with a live LAN server is an operational edge the orchestrator must honor.

**Suggestions**
- Make the freeze/hotfix state visible in STATE.md so a mid-phase live fix isn't attempted against the gated main deploy.

**Risk Assessment: MEDIUM.** The first deploy that replaces device copies; export-first + announced + inside-check-first + outside checks are the right layered gates.

---

## 16-16

**Summary.** The two library pieces the behind surfaces need: the undated Reading layout (decision 44) and the status item's second phrase + accessible name. Split from 16-04 for context fit; correctly built before use and held to the board in both engines.

**Strengths**
- Decision 44 is real and approved (`sketches/018 README:99`); `ReadingLayout.jsx:21` currently always renders `<p className="sc-date">`, so the undated variant is a genuine change. The dated-layout unit test + `15-policy-conform.mjs --selftest` correctly prove the privacy page is unchanged (the steered-Fable fix — a diff of PrivacyPage.jsx proved nothing about the layout).
- K76 (second phrase inside one words span, not a third flex child) is a real measured concern (2.22 px gap); K75's visually-hidden name span reuses the app's existing `.visually-hidden` clip pattern (`app.css:42-50`, `tokens.css:406`), absolutely positioned so it adds no flex gap. The 983.98 cut exists in the build (`app.css:2432`), and the cross-cutting/binder media tests are app.css-scoped, so a library-CSS 983.98 block won't trip them.
- The `/components` specimen (K77) satisfies COMP-01 before 16-11 uses the props.

**Concerns**
- **LOW — accessible-name separator.** The plan honestly flags that the name reads " · " not the README's comma, and no screen reader was run. Acceptable; the conformance script reads the accessibility tree at 983.
- **LOW — depends on 16-04's `--engine` flag.** Correctly sequenced (wave 2, depends_on 16-04); just ensure 16-04 lands first.

**Suggestions**
- None material; keep the dated-layout regression test and the policy conformance in the verify as written.

**Risk Assessment: LOW.** Additive library changes, board-held in both engines, with the right regression proofs.

---

## 16-17

**Summary.** Completes Getting your copy in every end-state with D-11/D-12/D-13 built in, Too-old through the shared Update, D-10's Ready, focus/spoken lines, two tabs, and the sign-in-return service-worker rule. Correctly closes the lapsed-sign-in dead end and the policy-link loop.

**Strengths**
- D-13's mechanism is sound and verified against source: `sw.js:27-31` has exactly one navigation `registerRoute`; `/?signin` has pathname `/` (an app route) so without `!isSignInReturn(url)` the SW would serve the precached app and Access would never see it. The added predicate is necessary and correct. Workbox's precache ignores only utm_/fbclid, so `/?signin` matches no precache key — the flagged assumption holds.
- D-12 (No connection distinct from Couldn't finish, nothing changed, including a device holding pre-Phase-16 recipes) and D-11 (policy Back to the panel address, advice omitted, storage line kept) match sketch 021 README:134-149 and `PrivacyPage.jsx:101-152`. The plan correctly does **not** edit Shell.jsx (spoken lines via `setSpoken`), honoring K56's single-owner region.
- The words-gate (R4_CopyMore proposed until `look-p16-copy-additions`) is correctly handled: build as drawn, a changed word is a wording edit not a replan.

**Concerns**
- **LOW — Sign-in when the SW isn't installed yet.** On a first visit with no precache, `navigate('/?signin')` goes to network anyway (correct), but the plan's dev-entry proof relies on the precache being filled first (16-19). The production first-visit-lapsed case is Access-at-edge, which is fine; just ensure the row covers it.
- **LOW — `isSignInReturn` matches any `signin` param.** A legitimate app URL carrying `?signin` would be forced to network; negligible (no app route uses it), and T-16-40 accepts it.

**Suggestions**
- Add a first-visit (no SW) lapsed-sign-in case to the walk or the device row, so the precache-dependent proof isn't the only one.

**Risk Assessment: MEDIUM.** The sign-in hop through the real service worker is subtle, but the plan's mechanism is correct and 16-19 walks it in both engines.

---

## 16-18

**Summary.** The local dev entry (test-identity sign-in or lapsed-session stand-in), its config, the Phase 15 walk's `startServer` options, and the Playwright fake/joiner. Correctly keeps the dev entry never-staged and local-only.

**Strengths**
- The dev entry calls the **production** `handleApi` with a local key set, so the real jose path (iss/aud/alg/exp/email) is exercised unchanged; no test-key path exists in the production entry. Host-restriction to localhost/private IPv4 and the two test identities are tested.
- K46 (config paths relative to `worker-dev/`, `../dist`, `../worker/migrations`) is correct so one config resolves in `app/` and the scratch site. `startServer`'s `{ip, vars, dev}` options default to the production behavior, so Phase 15 walks run unchanged (verified the current `startServer` copies only `index.js`, `15-offline-walk.mjs:136-141`).
- `DEV_SIGNED_OUT` answering `/cdn-cgi/access/login` (outside app routes, `routes.js:10`) lets 16-19 prove D-13 through the real SW. The `routeApi`/`joinDevice` fake speaks the written contract and is checked against `SEED_RECORDS`.

**Concerns**
- **LOW — `wrangler dev` with the placeholder D1 binding in plain mode.** After 16-06, `startServer` (non-dev) copies a `wrangler.jsonc` with the all-zero D1 id and no local migrations. The production `/api` branch refuses before D1 without a token, so the Phase 15 walk is safe; but confirm `wrangler dev` starts cleanly with a placeholder D1 binding (the research verified the dry-run bundle, not `wrangler dev` with a placeholder id). Low risk.
- **LOW — Node fetch drops Host.** The plan correctly uses `node:http` for the foreign-host self-test. Good catch, already handled.

**Suggestions**
- Add a one-line check that `wrangler dev` starts with the placeholder D1 binding in the plain (non-dev) path, so the Phase 15 walks don't hit a startup surprise after 16-06.

**Risk Assessment: LOW–MEDIUM.** Never-staged, local-only, test identities; the main residual is the placeholder-binding `wrangler dev` startup, which is easily confirmed.

---

## 16-19

**Summary.** Holds every Getting-your-copy state and its D-14 bar to the two boards in WebKit and Chrome, and walks the D-13 sign-in hop through the real service worker. The right conformance discipline (built page vs board, side by side, same engine).

**Strengths**
- The split of static-served states (`routeApi`, SW blocked — Playwright `context.route` requires it) from dev-entry states (Ready, Sign-in, the hop, SW allowed) is technically correct and honestly flagged.
- D-14's measurable claims (wordmark x 92, bar 57 tall, no Places, no wordmark link, per-state Tab order) match sketch 021 README:197-204; reading the board's own boxes each run rather than typing figures is the right approach. The `--selftest` planted-1px-FAIL and the "boards unchanged" git-status guard prevent teaching-to-the-test.
- The D-13 hop (open once to fill precache, restart with `DEV_SIGNED_OUT`, reload → Sign in again → Sign in → `/cdn-cgi/access/login` titled "Dev sign-in"; offline → No connection, address unchanged) is a genuine end-to-end proof through the real worker.

**Concerns**
- **LOW — depends on 16-17's panel and 16-18's dev entry/fake.** Correctly sequenced (wave 7, depends_on 16-17/16-18). The nine-state coverage claim is only as good as those landing first.
- **LOW — device-unverified in full.** Honestly stated; the device rows (16-15) are the real-device proof. Acceptable.

**Suggestions**
- None material; keep the board-immutability guard and the per-engine PASS lines as written.

**Risk Assessment: LOW–MEDIUM.** A measurement tool over scratch builds; the sign-in-hop walk is the valuable, subtle part and is correctly designed.

---

## Cross-plan observations and overall assessment

**Dependency ordering is sound.** The wave graph (D16 + pins + DB11 + BarList + deploy in wave 1; workerd/schema + library in wave 2; auth/API + client in wave 3; seed in wave 4; panel + dev-entry in wave 5; behind + other-ends in wave 6; Tools + conformance in wave 7; WebKit walk in wave 8; provisioning in wave 9; check+deploy in wave 10) respects every real prerequisite I traced. The two plans that share `Shell.jsx` are correctly separated (16-10 owns the region/Update; 16-11 fills the behind slot; 16-17 does not edit it), closing K56.

**The deploy freeze is the main operational risk.** From 16-05's config gate until 16-14, `main` cannot deploy. The named hotfix path (last-deployed commit's own Phase 15 deploy) is workable but manual and Mark-gated; track it in STATE.md.

**Recurring stale-context drift (LOW).** `16-PATTERNS.md` and parts of 16-06 still reflect the pre-replan state (`/device`, `0001_central_store.sql`, "optional Q7", "Mark answered own-number/three-tables"). The plans themselves are consistent and win, but refresh the pattern map so @-referenced context doesn't mislead executors.

**Concrete, test-catching gaps to fix before execution (MEDIUM):**
1. **16-09** — the rewritten network gate will flag `PrivacyPage.jsx:116`'s prose "fetches"; specify identifier-vs-prose handling.
2. **16-10** — the build switch needs a gated **dynamic import** to guarantee zero "Getting your copy" in the default build (static-import tree-shaking with CSS side effects is not deterministic).
3. **16-04** — `ComponentsPage.test.jsx:107` (every anchor → `/components`) breaks before the aria-current rule the plan addresses; pin the specimen's Search `to` or amend line 107.
4. **16-12/16-04** — opening Tools should close the Places fly-out to avoid competing same-node capture listeners.

**Overall risk: MEDIUM.** This is a large, first-of-its-kind phase (first network request, first central store, first deploy that replaces device copies), but the plans are unusually well-grounded: the replace is all-or-nothing and validate-first, the seed is guarded and ledger-held, auth fails closed with a rich refusal taxonomy, the deploy proves the bundle before any remote write, and the irreversible steps are gated on Mark's approval + export-first. The replan closed the prior HIGH findings, and my new findings are implementation gaps that the plans' own verifies would catch rather than silent defects. Address the four MEDIUM items above and the phase is ready to execute.

---

## Claude Review (claude-fable)

# Phase 16 plan review (19 plans)

**How I checked.** I read the code the plans cite: `repository.js`, `Shell.jsx`, `db.js`, `deploy.mjs`, `deploy-checks.mjs`, `sw/sw.js`, `sw/routes.js`, `vite.config.js`, `draft.js`, `transfer.js`, the decision register, and the tests the plans say they move. I also confirmed on the npm registry that `jose@6.2.18` and `@cloudflare/vitest-plugin@1.10.0` exist, with peer `vitest ^4.1.0 || ^5.0.0` and no install scripts. I ran no build, test or walk. I did not read the large board HTML files, so board measurements are taken from the READMEs only.

**Overall: MEDIUM risk.** The design is sound and most cited line numbers are right. Three plans cannot pass their own verify as written (16-10, 16-11, 16-09), one walk cannot reach the state it measures (16-19), and the hotfix path in 16-05 cannot run.

## 16-01

**Summary.** Proposes D16 in the register, takes Mark's look, then settles it and removes "provisional". The file and line targets are right.

**Strengths**
- The baselines hold: 4 "Accepted as revised" and 2 `**Supersedes:**` lines at HEAD; the four product-requirements lines read as the plan says (`README.md:22`, `01-product-brief.md:77`, `04-requirements.md:5`, `07-framework-handoffs.md:19`).
- `PRODUCT.md:13` and `:119` do still call D16 open; routing them to Impeccable is correct.

**Concerns**
- **MEDIUM. The register reads "settled" before Mark approves.** Task 1 rewrites the prose at register lines 30, 104 and 417 to say D16 was settled in Phase 16. Task 1's own acceptance forces the line 104 edit (`storage question stays open` must be 0). Only the exact string `D16 — Settled` is gated, so the K03 fix is incomplete.
- **LOW. Stale acceptance.** Task 3 asks that the record "quotes the three answers with option ids"; after the replan there is one look answer and no option ids.
- **LOW. Avoidable wait.** 16-06 depends on all of 16-01, so the whole server track waits on Mark's look, though it needs only the Claude's-choice sections written in Task 1.
- **LOW.** Task 2 is `gate="blocking"`, which is auto-approvable in auto mode. Config is `mode: interactive`, `auto_advance: false`, so it holds today; 16-02 uses `blocking-human` for the same kind of gate.

**Suggestions**
- Move the three prose edits to Task 3.
- Use `gate="blocking-human"` on Task 2.
- Let 16-06 depend on Task 1's output only.

**Risk: LOW.**

## 16-02

**Summary.** Pins two packages behind a human check, proves them in a scratch install, then fills the main checkout's `node_modules`.

**Strengths**
- Registry facts confirmed. The worktree's `app/node_modules` is a link to the main checkout, so `--package-lock-only` is the right call.
- The added-entry `hasInstallScript` check is the right place to look; the lockfile has three such entries already, none from these packages.

**Concerns**
- **LOW.** Task 3's `npm install --no-save` runs in the main checkout while wave-1 executors (16-03, 16-04, 16-05) run suites through the same linked folder.

**Suggestions**
- Run Task 3 once the other wave-1 plans have finished.

**Risk: LOW.**

## 16-03

**Summary.** Database 11, `applyFirstCopy`, the drafts rule, the waiting count and the change signal. Well matched to the code.

**Strengths**
- All ten existing write methods named exist (`repository.js:148, 157, 173, 216, 264, 278, 286, 300, 304, 387`).
- The pinned tests are where the plan says (`tests/db-upgrade-10.test.js:118`, `src/store/db.test.js:36`); `tests/db-reset.test.js` pins no store list.
- `draftMatchesVersion` refuses create and edit by name (`draft.js:316`), so the per-kind rule is right.

**Concerns**
- **LOW.** `saveFirstVersionOver` resolves `{ saved: false }` on a refusal (`repository.js:235-239`). The plan excludes "a rejected write", not a resolved refusal, and no behaviour line tests it.
- **LOW.** The output and reversibility notes say the phase ships "at plan 16-14"; it ships in 16-15.

**Suggestions**
- Add a named test that a resolved refusal raises no change signal.

**Risk: LOW.**

## 16-04

**Summary.** The Bar list as a library piece with its board check in two engines.

**Strengths**
- The three review fixes are grounded: `SHARED_CONTROL_FILES` (`tabindex-scan.test.js:38-45`), the aria-current rule (`ComponentsPage.test.jsx:108-120`), and the board runner being WebKit-only (`13-board-check.mjs:329`).
- `BarButton` spreads `...rest`, so `aria-expanded`, `aria-controls` and `data-state` reach the button.

**Concerns**
- **MEDIUM. The specimens' Search row will fail an existing test.** `ComponentsPage.test.jsx:107` requires every anchor on `/components` to have `href="/components"`. The plan extends only the aria-current rule and does not say where specimen rows lead.
- **LOW. No way to force a row's state.** The `rows` shape (`icon, words, to, current, onPress`) cannot draw the stills "a row hovered", "a row pressed" or "open with Search focused".

**Suggestions**
- State that specimen rows lead to `/components`.
- Add a specimen-only state key per row.

**Risk: LOW-MEDIUM.**

## 16-05

**Summary.** Staging the folder Worker, a real bundle before any secret, MIGRATE, the config gate and `cf.mjs`. The strongest plan.

**Strengths**
- The symlink handling is needed: `listFiles` (`deploy.mjs:54-62`) would call `readFileSync` on a linked directory, so `list` must skip links.
- Moving MIGRATE to piped `exec` is right; `realSpawn` inherits the terminal (`deploy.mjs:49-51`).
- A Worker 403 on `/api/state` already classifies as "login could not be proven" (`deploy-checks.mjs:91-94`).

**Concerns**
- **MEDIUM. The hotfix path cannot run.** `deploy.mjs:144-145` refuses any branch but `main`, `:170-173` requires `main` to equal `origin/main`, and the script takes no skipping argument. The older commit's script has the same gates. So production is frozen from wave 1 to wave 10, across several of Mark's checkpoints.
- **LOW-MEDIUM.** MIGRATE PASS rests on matching wording in `d1 migrations list` output that no test can see. A wrong match fails the first real deploy after the remote schema is already applied.

**Suggestions**
- Tell Mark plainly that sprinkl.es cannot change during the phase, or have the config gate apply only when the staged Worker holds `worker/api.js` and keep `main` shippable longer.
- Verify MIGRATE by reading `d1_migrations` through `d1 execute --json` and comparing names with the staged files.

**Risk: MEDIUM.**

## 16-06

**Summary.** The second Vitest project, migration 0001, config binding, and the data version in both builds.

**Strengths**
- Constants are as pinned: `STORE_SCHEMA_VERSION` 9 (`transfer.js:63`), `VERSION_SCHEMA_VERSION` 6 (`olive-oil.js:14`, with a private duplicate at `newRecipe.js:27`), `BATCH_SCHEMA_VERSION` 4 (`batch.js:21`).
- The hosting test parses the config with `JSON.parse`, so "no comment in wrangler.jsonc" is necessary.

**Concerns**
- **LOW. Stale text.** The flagged assumption and Task 2 still say "the option Mark chose" and name file-number and table-per-kind branches that 16-01 removed.
- **LOW.** Nothing ties the migration's literal `'1'` to `DATA_VERSION`; a mismatch shows only as a 503 in every API test.

**Suggestions**
- Add a test that the migration's `data_version` text equals `String(DATA_VERSION)`.

**Risk: LOW-MEDIUM** (structural change to the test runner; before and after counts are recorded).

## 16-07

**Summary.** The sign-in check, the pipeline order and `/api/state`.

**Strengths**
- `worker/index.test.js:98` does pin 404 for `/api/x` and `/api`; the plan moves it.
- 403 before every other check, with a fixed reason word, makes the hosted inside check diagnostic.
- The Phase 15 walk fix lands in the same plan that adds the imports.

**Concerns**
- **LOW.** A failed fetch of Cloudflare's keys maps to reason `signature`. On the first deploy that would send Mark to the wrong fix.
- **LOW.** Stale reference: the dev entry is 16-18's, not 16-10's.

**Suggestions**
- Add a reason word for key-set failures.

**Risk: LOW-MEDIUM.**

## 16-08

**Summary.** The built-in seed, the guarded write, `/api/copy`, two makers, the scans and the contract test.

**Strengths**
- No generated id in `src/data` (the only hit is a comment at `batch-2026-08-02.js:7`).
- The missing-only insert with continuing seq is safe under the race: the loser's guard on `seed_rev` is false after the winner's update.

**Concerns**
- **LOW-MEDIUM.** The action writes bare `ON CONFLICT DO NOTHING`. With 16-06's new UNIQUE `(maker_id, seq)` index, a bare clause would also swallow a seq clash and silently drop a seed record.
- **LOW.** A3 is attributed to "plan 16-14's inside check"; it is 16-15's.

**Suggestions**
- Name the conflict target `(maker_id, tbl, id)` so a seq clash fails loudly.

**Risk: LOW-MEDIUM.**

## 16-09

**Summary.** The client, the first-copy run with whole-copy proof, the fake and contract, and the rewritten network gate.

**Strengths**
- `validateStoreFile` is shape-only for cross-references (`transfer.js:686-735`), so `wholeCopyProblems` is needed.
- Passing a client object, never a fetch function, closes the injected-fetch hole.

**Concerns**
- **MEDIUM. The new gate fails on approved policy words.** `PrivacyPage.jsx:116` has JSX text "Opening Sprinkles fetches the app from its hosting service". The rule "any identifier containing fetch, case-insensitive" over comment-stripped source reports it. The fix must be in the rule, never in Mark's wording.
- **LOW-MEDIUM. Catalog conflicts are not checked.** Import runs `catalogConflicts` over scales, problems and versions (`transfer.js:903`, `repository.js:409-414`); the first copy does not. A device whose scales table was changed by an import could take a conflicting copy.
- **LOW.** The fake-versus-seed equality test is attributed to 16-10; 16-18 writes it.

**Suggestions**
- Add a one-entry allowlist for the policy sentence that fails if the sentence goes, as `tabindex-scan`'s `ALLOWLIST` does.
- Run `catalogConflicts` over the device's tables and the copy's versions before applying.

**Risk: MEDIUM.**

## 16-10

**Summary.** The build switch, the panel to Start, the D-14 bar, one polite region, one Update. The switch is the right idea; its proof does not work as specified.

**Strengths**
- `useNewBuild` holds `busy` and `refused` per call (`useNewBuild.js:13-30`), so one owner in the Shell is necessary.
- No test imports `main.jsx`, so `__CENTRAL_STORE__` being undefined under Vitest (which does not read `vite.config.js`) is safe.

**Concerns**
- **HIGH. A default build will contain "Getting your copy".** Shell imports and renders `FirstCopyPanel` under a runtime condition (`useFirstCopy()`), and only `main.jsx` reads the switch. The bundler cannot remove a component referenced in JSX on a context value. Two results follow:
  - Task 1's verify (`grep ... dist-10a/assets` equals 0) fails.
  - The deploy's "DIST FAIL the build has no central store" check passes for every build, so T-16-38's mitigation detects nothing.
- **MEDIUM. `role="status"` is atomic by default.** The region at `Shell.jsx:590` carries `role="status"`, which implies `aria-atomic="true"`. A reader that honours it re-reads the whole region when "Update ready." arrives, so "a new span alone is announced" may not hold. No screen reader was run.
- **MEDIUM. The phone takes this build with no check.** Below 724 there is no Update; a new build starts on the next open. The panel there is "not drawn" and "no check is made", and D-12 gives no way round it.
- **LOW.** Above 1589 there is no Places seat, so the lead gets no `min-height` and the bar is likely 51 tall, not 57 (the README measured this without the seat rule).
- **LOW.** Task 1 is large for one executor context.

**Suggestions**
- Put the context and hook in a small module that Shell and PrivacyPage import. Let `main.jsx` import the panel inside the switched branch and hand it to the provider. Make the deploy's marker something only that branch emits.
- Set `aria-atomic="false"` on the region and pin it in the test.
- Add a 393-wide smoke test: the panel renders and Start can be pressed.

**Risk: HIGH** until the bundle split is specified.

## 16-11

**Summary.** The behind state in the bar and on This device, with a fresh waiting count.

**Strengths**
- `handleExport` and the file name are as cited (`Shell.jsx:424-435`, `:430`).
- The Phase 15 walk reads every `path:` in `router.jsx`, so `/this-device` joins the offline walk for free.

**Concerns**
- **HIGH. Mounting the provider "while joined" breaks existing Shell tests.** With no `FirstCopyProvider`, `useFirstCopy` answers `joined: true`, so `DeviceStateProvider` mounts in every existing Shell test. Those mock the repository as `{}` (`Shell.test.jsx:15`) or with `listDrafts` only (`Shell.flyout.test.jsx:17`); `useSyncExternalStore(undefined, …)` throws at render. Task 1's own verify runs `Shell.test.jsx`. None of those files is in `files_modified`.
- **MEDIUM. Every default build calls `/api/state` on open.** That covers dev, preview and all Phase 13 and 15 tools. The plan's flagged assumption accepts it, but 16-10 says those builds "open the app as before Phase 16".

**Suggestions**
- Mount the provider only when `central && joined`. Both problems go, and no existing test changes.

**Risk: MEDIUM-HIGH** as written; LOW with the one-line condition.

## 16-12

**Summary.** Tools and its list from 724 to 1099.

**Strengths**
- The two fly-out pins are real (`Shell.flyout.test.jsx:332-334`, `:425-432`).
- Calling `chooseImportFile` (`Shell.jsx:483-507`) in the same tap keeps all five guards and WebKit's picker rule.

**Concerns**
- **LOW.** The fly-out's Tab trap collects `a[href], button` in the header (`Shell.jsx:361-364`); with Tools its last stop changes. Any test asserting the wrap at 1024 needs the same edit (same file, already listed).
- **LOW.** "At 723 neither" is ambiguous: the three header tools are rendered and CSS-hidden below 724 today.

**Suggestions**
- State the 723 expectation in DOM terms.

**Risk: LOW-MEDIUM.**

## 16-13

**Summary.** The WebKit walk over a real version-10 profile, the failed upgrade, two tabs, a second identity, and the update-pattern note.

**Strengths**
- `git diff 38c7c158 HEAD -- app` is empty, so that commit is the Phase 15 build.
- The failed-upgrade mode reaches the real boot line through `main.jsx:46-52`.
- Pressing the old build's own Update is the path Mark's devices take.

**Concerns**
- **LOW.** `--second-identity` runs `wrangler d1 execute --local` against a database a running `wrangler dev` holds open.

**Suggestions**
- Read the counts through a second-identity `/api/state` request, or stop the server first.

**Risk: LOW-MEDIUM.**

## 16-14

**Summary.** Probe, Mark's three answers, the remote database, real config values.

**Strengths**
- The row ids pass the row check's kind-prefix rule, and the decide row has exactly one recommended option (`15-row-check.mjs:71-82`).
- Export first is recorded before the create; an existing `sprinkles` database is never adopted.

**Concerns**
- **LOW.** The `kid` cross-check is flagged unverified; the fallback (16-15's reason word) covers it.
- **LOW.** Turning an iPhone sideways reaches 724 only on larger models.

**Suggestions**
- Say in the export row what to do if Export does not appear on the phone.

**Risk: LOW-MEDIUM** (first account write, gated).

## 16-15

**Summary.** One check script, the first announced deploy, and the device rows.

**Strengths**
- Two builds, each tool on the build it needs, with the Phase 15 need-lines kept.
- `check-api-inside` works through the old service worker: `/api/state` is not an app route (`sw/routes.js:10-23`), so the navigation reaches the Worker and its 400 proves the token was verified.

**Concerns**
- **MEDIUM. "Before any device joins" cannot be enforced by row order.** Closing every tab starts the new build with no press (`15-offline-walk.mjs:24-25`, `:423-441`). A Home Screen app opened twice after the deploy joins on its own. The rows' "Expect: Update in the bar" will then be wrong. Nothing is lost if the AUD is wrong (the device shows Couldn't finish).
- **MEDIUM.** The inside half of success criterion 4 is a hand-opened URL, not a scripted request, and nothing hosted shows `/api/copy` returning only the maker's records.
- **LOW.** `check-first-copy-ipad-landscape` as described exceeds ten steps; it needs the row check's "If …" versions.
- **LOW.** PHASE16 PASS waits on an Impeccable edit to `PRODUCT.md`.

**Suggestions**
- Give each hosted row a second accepted opening: "If Getting your copy shows straight away, that is also right."
- Add a second step to `check-api-inside`: a `fetch('/api/state', { headers: { 'X-Sprinkles-Data-Version': '1' } })` from the signed-in console, expecting `total` 39.

**Risk: MEDIUM.**

## 16-16

**Summary.** The undated Reading layout and the status item's second phrase and name.

**Strengths**
- `ReadingLayout.jsx:21` renders the date line unconditionally and nothing in `src` holds "undated", so the piece is missing as claimed.
- Putting the second phrase inside one words span avoids the gap that `.sc-status`'s `inline-flex` would add.

**Concerns**
- **LOW.** The action text says the second span comes "then", after the words span; the behaviour line says inside it. The behaviour line is right.

**Suggestions**
- Align the action with the behaviour line.

**Risk: LOW.**

## 16-17

**Summary.** The panel's other ends, sign-in past the service worker, and the policy before the copy.

**Strengths**
- The bypass is sound: the one navigation route (`sw/sw.js:27-31`) gains a predicate term, and `/?signin` matches no precache key.
- The source rules in `routes.test.js:133-172` still hold (one route, no export from `sw.js`).
- The privacy page's Back is a single `TextLink` (`PrivacyPage.jsx:103-107`).

**Concerns**
- **LOW.** After signing in, the device lands on `/`, not the address it was opened at.
- **LOW.** The "Shell.jsx untouched" check by `git log` range gives a false failure if execution degrades to sequential mode beside 16-11.

**Suggestions**
- Carry the opening path in the sign-in address (`/notebook?signin`); the predicate already allows it.

**Risk: MEDIUM** (auth and service worker behaviour that only the device rows prove).

## 16-18

**Summary.** The dev entry, its config, `startServer` options, and the Playwright fake.

**Strengths**
- "No routes" in the dev config matters: with a route, local dev would present the production host and the private-host check would be meaningless.
- `/cdn-cgi` is outside the app's routes, so the stand-in login reaches the network as the real one does.

**Concerns**
- **LOW.** `startServer` removes the scratch site on every start (`15-offline-walk.mjs:138`), so local D1 is wiped on each restart. Later plans rely on device state only, which is fine, but it is unstated.
- **LOW.** Whether a spoofed `Host` reaches `request.url` under `wrangler dev` is unverified; the self-test will show it.

**Suggestions**
- Note the D1 reset in the `startServer` comment.

**Risk: LOW.**

## 16-19

**Summary.** Side-by-side conformance for every panel state, the D-14 bar, and the sign-in hop.

**Strengths**
- Reads the board's own boxes each run instead of typing figures in.

**Concerns**
- **MEDIUM. The D-13 sequence joins the device before it can show Sign in again.** "Open the panel once so the precache fills" runs the copy against a working dev entry; `applyFirstCopy` writes `syncState` at commit, before Start. After the restart with `DEV_SIGNED_OUT` the device opens joined and no panel shows.
- **LOW-MEDIUM. "Too old with the refusal notice" has no way to occur.** A refusal needs a kept draft that cannot be written, and no pen is open while a panel stands (the README says so). The plan requires a PASS line but names no mechanism.

**Suggestions**
- Fill the precache by opening `/privacy` first: the panel is not mounted there, so no copy runs.
- Hold the refusal behaviour to 16-17's jsdom test and measure the notice's box on This device, where a pen can exist.

**Risk: MEDIUM.**

## Cross-plan notes

- **Wave file overlap.** I found none within any wave.
- **Stale references.** 16-03, 16-06, 16-07, 16-08 and 16-09 point at the wrong later plan in places; `ROADMAP.md` still shows 0/15.
- **Fix first.** 16-10's bundle split and 16-11's mount condition. They are small, and every later walk and the deploy check depend on them.

---

## Consensus Summary

This is the second review of Phase 16, run on the 19 plans as replanned in commit cd877ad9 (state at 5be79d94), by the three default lanes on one byte-identical prompt (519,126 bytes). The first review, its 79 matched findings and its verdict tables are this file at commit 007cfe67; the plans' Review Dispositions Ledgers cite that commit.

Every HIGH and MEDIUM concern in all three reviews was checked by Bishop against the plan text and the repo (75 scored, none left unchecked). **The severities below are Bishop's, not the reviewers'.** Astra rated 19 concerns HIGH; Bishop kept one. The verdict tables are under "Verification coverage".

| Lane | Time | Confirmed | Partial | Refuted | Wrong citations | HIGH (Bishop) | LOW, not checked |
|---|---|---|---|---|---|---|---|
| opencode-astra (GPT-6.3 Astra) | 5.6 min | 32 | 22 | 1 | 0 | 1 | 13 |
| opencode-qwen (Qwen4 Max) | 11.0 min | 4 | 2 | 0 | 0 | 0 | 35 |
| claude-fable (Fable 5.2) | 10.8 min | 12 | 4 | 0 | 0 | 2 | 27 |

The lanes could read the repo, so they could see the first review and the coverage table. This round measures the plans, not the lanes' independence.

### Agreed Strengths

Not synthesised: strengths were not verified by Bishop. Each review's own Strengths bullets stand as that reviewer's claim.

### Agreed Concerns

Confirmed findings two or more lanes raised, highest first.

1. **HIGH — 16-10 (and 16-15's deploy): the build switch does not keep the panel's words out of a default build, so the deploy's check passes for every build.** `app/src/ui/ComponentsPieces.jsx:429` already holds "Getting your copy" (the gallery), and the plan's structure has `Shell.jsx` import and render the panel while only `main.jsx` reads the switch. So 16-10 Task 1's zero-count verify (`16-10-PLAN.md:126`) fails, and the DIST check (`:184`, `:188`) cannot refuse a build with the central store off. Measured three times on scratch Vite builds. Rows A23, F5 (both confirmed HIGH), Q5 (partial: right consequence, wrong cause and fix).
2. **HIGH — 16-11: the device-state provider mounts in default builds and in the existing Shell tests.** With no first-copy provider the Shell reads "joined", so the provider runs everywhere; `app/src/ui/Shell.test.jsx:15` is run by Task 1's verify and is in no `files_modified`. Bishop measured that the two-argument `useSyncExternalStore` throws "Missing getServerSnapshot" under `renderToStaticMarkup`, so fixing the mocks alone does not clear it. Default builds also call `GET /api/state` on open, against 16-10's "open the app as before Phase 16". Rows F8 (HIGH), A27 (MEDIUM), F9 (LOW).
3. **MEDIUM — 16-05: the named hotfix path cannot run**, so sprinkl.es cannot take a fix from wave 1 to wave 10. Rows A8, F3; Q3 partial (the freeze itself is already accepted at `16-05-PLAN.md:226,238`).
4. **MEDIUM — 16-09: the rewritten network gate ("any identifier containing fetch") reports the policy page's own sentence** at `app/src/ui/PrivacyPage.jsx:116`; `16-09-PLAN.md:165` gives no rule for prose, so the plan's own suite run fails. Rows Q4, F4, A22.
5. **MEDIUM — 16-15: the hosted rows cannot hold "before any device joins" or "Expect: Update in the bar" by row order.** A device that closes every tab starts the new build with no press and joins on its own, and nothing stops a device joining before `check-api-inside` is answered. Rows F10, A41, A43.
6. **MEDIUM — 16-19: the Sign in again walk joins the device first.** Opening the panel once on the dev entry to fill the precache completes the copy, so the signed-out reload opens a joined device with no panel. Rows A55, F12.
7. **MEDIUM — 16-19: the Too old panel's refusal notice cannot be reached on the built panel**; a refusal needs a kept draft that cannot be written and no pen is mounted while a panel stands. Rows A56, F16.
8. **MEDIUM (partial) — 16-15: the inside half of success criterion 4 is a hand-opened address, not a scripted request**, and nothing hosted shows `/api/copy` returning only the maker's records. Already dispositioned in part at `16-15-PLAN.md:199`. Rows A40 (MEDIUM), F11 (LOW).
9. **LOW — 16-01: Task 1 writes "settled" into the register's prose before Mark approves.** Rows A1, F1.
10. **LOW — 16-04: the Bar list's Search link fails `app/src/ui/ComponentsPage.test.jsx:107`** (every link leads to `/components`). Rows Q2, F2 (partial: the plan's own verify catches it).

### Single-reviewer findings (confirmed or partial, MEDIUM by Bishop)

- **16-03 / 16-10 (Astra, partial):** a seed delayed after its emptiness check overwrites a record saved meanwhile; the central build still runs `seedIfEmpty` before it reads the join state. Reproduced by Bishop in a scratch script. Rows A4, A24.
- **16-09 (Astra, partial):** a copy that is consistently short (total 1, one recipe) passes every check before the replace. Reproduced. Row A18.
- **16-13 (Astra):** the offline walk on the central build reopens six routes, not every route. Row A33.
- **16-14 (Astra):** if the first `d1 list` fails nothing re-runs it, yet Task 3 requires a record that no database existed. Row A37.
- **16-17 (Astra):** coming back from the policy page remounts the panel, which starts a new copy run. Row A49.
- **16-19 / 16-17 (Astra):** Working with a count, and Couldn't finish on page 2, cannot be reached in the browser: the app asks for 200 and the seed is 39. Rows A54, A50.
- **16-12 / 16-04 (Qwen):** nothing closes the Places fly-out when Tools opens, leaving two capture-phase Escape listeners; `app/src/ui/Shell.jsx:393-397` records the same hazard. Row Q6.

Confirmed or partial findings Bishop rated LOW (about 45, mostly Astra's) are in the verdict tables and are not repeated here.

### Divergent Views

- **Refuted:** Astra A12 (16-06's tracer needs a migrations folder and fixture only the next task provides).
- **Severity:** Astra rated 19 concerns HIGH and Bishop kept one; many are hypothetical faults in a server the phase itself writes, or gaps an executor meets loudly at the first verify. Qwen rated nothing HIGH, yet its Q5 is the consequence Bishop rates HIGH.
- **Reasoned wrongly from a right citation:** Astra A7, A12, A14, A52; Qwen Q5's cause.

### Not checked

- LOW concerns in all three reviews (75) were counted, not verified.
- Claims about code this phase has yet to write were checked against plan text and current code, not run.
- Nothing on the iPad, sprinkl.es, the Cloudflare dashboard, or with a screen reader.
- Astra's A23 evidence was an existing ignored build; Bishop did not run a fresh full build for that row (the other two measurements were scratch builds).

---

## Verification coverage

Bishop's verdict tables, one per reviewer. Each row is one HIGH or MEDIUM concern with the evidence checked.

### Verdict on the astra review

# Verdict on lane `astra` (Phase 16 plans, review round 2)

Checked by Bishop on 2026-12-13 against the repo at `5be79d94` (working tree clean, nothing in the repo changed).

- Repo root: `/Users/mark/Documents/projects/sprinkles`. Code paths below are relative to it.
- Plan paths `16-NN-PLAN.md`, `16-CONTEXT.md` and `16-RESEARCH.md` are in `.planning/phases/16-the-central-store-and-each-device-s-first-copy/`.
- The review holds 57 HIGH or MEDIUM concerns (19 HIGH, 38 MEDIUM) and 13 LOW. All 57 were checked. Two are the same point as another in this review and are scored once (A24 with A4, A50 with A54), so 55 are scored.
- Result: **32 confirmed, 22 partial, 1 refuted**. 13 LOW counted, not checked.
- Severity I would give the 54 confirmed or partial rows: 1 HIGH, 13 MEDIUM, 40 LOW. The reviewer rated 19 HIGH; I confirm one of them as HIGH.
- Measured, not reasoned: the validator fixtures (A18, A19, A21) and the delayed seed (A4) were re-run from scratch scripts outside the repo, `/private/tmp/claude-501/s/890711166224/scratchpad/bishop-astra/probe1.mjs` and `probe2.mjs`; all four of the reviewer's reported results reproduced. The default-bundle claim (A23) was checked in the source and in the existing ignored `app/dist`; I did not run a fresh build.

| id | plan | reviewer | claim | verdict | evidence | my severity |
|----|------|----------|-------|---------|----------|-------------|
| A1 | 16-01 | MEDIUM | Task 1 writes "settled" into the register's prose before Mark approves, and the check only looks for the heading string. | confirmed | `16-01-PLAN.md:120` has Task 1 add "D16 was revised and settled in Phase 16" at register line 30 and "D16 settled the storage question" at line 104; the verify at `:128` counts only `D16 — Settled`, which neither sentence matches. | LOW |
| A2 | 16-01 | MEDIUM | If Mark changes the words, the row's quoted paragraph is not updated, so he may approve text that differs from the register. | partial | `16-01-PLAN.md:174` applies his words to the register and returns for a second look on the same row, but `16-device-checks.md` (the row's quoted paragraph, `:122`) is not in Task 3's files (`:166`); the second look exists, only the row text sync is unstated. | LOW |
| A3 | 16-02 | MEDIUM | The real install in the main checkout is a fresh `npm install --no-save`, not driven by the lockfile that was proven, and is checked only afterwards. | confirmed | `16-02-PLAN.md:97` proves the pair with `npm ci --ignore-scripts` in a scratch folder; `:119` installs with `npm install --no-save jose@6.2.18 @cloudflare/vitest-plugin@1.10.0` (scripts on, transitive versions resolved again) and `:125` compares versions after the fact. Drift is caught, but only after install scripts could have run. | LOW |
| A4 | 16-03 (and 16-10, 16-13) | HIGH | A seed delayed after its emptiness check overwrites a record saved meanwhile; the plan defers this on a wrong premise. | partial | `app/src/store/seed.js:42-46` checks then does three separate writes; `app/src/store/repository.js:264-268,286-290,304-308` are plain puts. Reproduced: recipe saved as "New name" read "Coconut" after the paused seed resumed. `16-03-PLAN.md:240` defers it saying "one guarded transaction per table", which is false for the three record stores. Overstated as HIGH: it is the pre-existing race and needs one tab stalled between two consecutive store calls for longer than the other tab's seed, copy and save. | MEDIUM |
| A5 | 16-03 | HIGH | The first-copy drafts rule keeps pen and edit drafts on the version id alone, so D-04's fit test is not applied at the copy. | partial | `16-03-PLAN.md:150` says so in terms ("not checked further here"), while `16-CONTEXT.md:42` asks for both conditions. But the fit test still gates every reopen and Home's naming (`app/src/ui/RecipeList.jsx:115`, `app/src/ui/useKeptDraft.js:366-368`), and a draft that fails it is deleted when its page opens, as after an Import today. Nothing a maker sees differs. | LOW |
| A6 | 16-03 | MEDIUM | An older tab's flush before stepping aside is not guaranteed, so "the first copy then sees those drafts" is stronger than the code. | confirmed | `app/src/store/db.js:111-122` swallows a failed flush and closes after `STEP_ASIDE_MS` whatever happened; `16-03-PLAN.md:40` states the promise without that limit (as a backstop truth). Pre-existing behaviour. | LOW |
| A7 | 16-04 | MEDIUM | The board runner cannot open the Bar list, so the live Search row the plan wants measured does not exist. | confirmed | `.planning/phases/13-the-component-library/13-board-check.mjs:497` has live states rest, hover, pressed, focus only, and the pressed state releases off the element (`:541`), so nothing clicks Tools; `16-04-PLAN.md:101` renders no list while closed and changes the runner only by adding `--engine`. The "current" half is wrong: `current` is a row prop, no route change is needed. | LOW |
| A8 | 16-05 | HIGH | The hotfix path (deploy from a branch off the last deployed commit) cannot run through the deploy command. | confirmed | `16-05-PLAN.md:238` names that path and says the branch's own `deploy.mjs` is Phase 15's; `app/scripts/deploy.mjs:144-145` fails any branch but main, `:166-174` stages `main`'s commit and requires it equal `origin/main`, `:338-339` rechecks HEAD and branch. A contingency only, so not HIGH. | MEDIUM |
| A9 | 16-05 | MEDIUM | The dry-run bundle is not the bundle uploaded, and the linked packages are outside the digest. | partial | True: BUNDLE is `wrangler deploy --dry-run` (`16-05-PLAN.md:107`) and `app/scripts/deploy.mjs:350` bundles again at deploy; the list skips links (`:105`). But the plan only claims an unresolvable import never follows a migration (`16-05-PLAN.md:28`), and the PACKAGES gate (`:109`) covers the digest gap for direct dependencies. | LOW |
| A10 | 16-05 | MEDIUM | The real-bundle test's `app/worker` pathspec is relative to the repo root, but the suite runs from `app/`. | partial | `16-05-PLAN.md:113` gives `git ls-files ... -- app/worker` with no root; the suite's cwd is `app/` (`app/scripts/deploy.mjs:204`), where that pathspec lists nothing. The result is an immediate failed test (no `worker/index.js` staged), not a silent pass. | LOW |
| A11 | 16-06 | MEDIUM | The plan still says Mark chose the schema and keeps the removed file-number and table-per-kind branches. | confirmed | `16-06-PLAN.md:85` ("Mark answered own-number and three-tables ... if it records table-per-kind, stop") and `:122` ("the option Mark chose"), against `16-01-PLAN.md:122,124` which removed those rows and records both as Claude's choice. Dead branches and a wrong attribution; they cannot fire. | LOW |
| A12 | 16-06 | MEDIUM | The tracer needs a migrations folder and an asset fixture that only the next task provides. | refuted | The line the reviewer cites already provides both: `16-06-PLAN.md:99` says to add Task 2's migration file first if the plugin refuses a missing folder, to bind DB through the plugin's own options until Task 2, and to use a fake ASSETS binding if the plugin needs one. | n/a |
| A13 | 16-07 | HIGH | The Worker compares the request's version with its own before reading the central version, so 426 can be answered where 503 was meant. | partial | Order is as claimed (`16-07-PLAN.md:29,107`; the 503's purpose at `16-RESEARCH.md:356`). In the window it guards (database migrated, old Worker still serving) every device matches the old Worker and gets the intended 503; the misleading 426 needs a device already ahead of the Worker it reaches. No data version moves in Phase 16. | LOW |
| A14 | 16-07 | MEDIUM | With the version at 1 there is no "behind" header value, so the behind-POST test cannot be written as described. | partial | `16-07-PLAN.md:165` asks for "at a behind version gets 426" without saying how. The reviewer's fix is wrong, though: 426 is answered before the central read, so `handleApi` called with `options.dataVersion` 2 and header 1 gives it with the database at 1 (`:107`, the options argument). | LOW |
| A15 | 16-08 | MEDIUM | The list of missing seed records is read before the guarded batch, so requests at two seed revisions can leave a gap in seq. | confirmed | `16-08-PLAN.md:118`: one SELECT of the maker's pairs, then inserts numbered from the missing count and an UPDATE adding that count. A rev 2 request whose SELECT ran before a rev 1 batch counts 40 missing and gives the new record seq 79, against the same line's "no seq is skipped". No record is lost; needs a second seed revision, which Phase 16 does not ship. | LOW |
| A16 | 16-08 | MEDIUM | The ledger is checked only against the current seed, so editing both together erases the history. | confirmed | `16-08-PLAN.md:151` and the behaviour list above it compare `seed-ledger.json` with `SEED_RECORDS` only; nothing compares the ledger with a shipped baseline. Needs a deliberate edit of both files in one commit. | LOW |
| A17 | 16-08 | MEDIUM | The "one SELECT of the seed's ids" will meet D1's 100 bound parameters as the seed grows. | confirmed | `16-08-PLAN.md:118` leaves the lookup's form open; `16-RESEARCH.md:166` records the 100-parameter limit. 39 records bound as pairs is 79 parameters with the maker, so today fits; 50 records would not. | LOW |
| A18 | 16-09 | HIGH | A copy that is consistently short (total 1, one recipe, nothing else) passes every check before the replace. | partial | Measured: `validateStoreFile` returns ok for one seed recipe with no versions or batches, and the list at `16-09-PLAN.md:29` (received equals total, at least one recipe, references resolve) is satisfied vacuously. It needs a central store that reports a wrong total consistently; the Worker writes the seed in one batch and counts on the server. The replace itself is decision 4 with the export-first row in front of it. Cheap checks are missing (every recipe has a version; the seed ids present). | MEDIUM |
| A19 | 16-09 | HIGH | Records marked with a newer per-record schema number pass the validator. | partial | Measured: a version and a batch at `schemaVersion: 999` pass (`app/src/store/transfer.js:479` wants a finite number; `:572-611` never reads a version's). The guard the plan relies on is the data version on every page (`16-09-PLAN.md:29`); `16-CONTEXT.md:96` leaves the relation to the per-record numbers to Claude and notes nothing branches on them. | LOW |
| A20 | 16-09 | HIGH | Nothing requires the envelope's `tbl` and `id` to equal the parsed body's, though bases use one and the stores the other. | confirmed | `16-09-PLAN.md:111` builds each base from the envelope (`key tbl:id`), and the record stores key on the body's `id` (`app/src/store/db.js:48,51,56`); no check in `:28-29` ties them. A mismatch would leave a record with no base (counted as waiting). Needs a faulty generator or Worker; a one-line check. | LOW |
| A21 | 16-09 | MEDIUM | A version citing a batch that is not in the copy passes, and the paging rules omit order within a page and cursor agreement. | partial | Measured: removing `coconut-v1-batch-01` still validates (`app/src/store/transfer.js:608-612` checks type only), and `16-09-PLAN.md:28-29` lists neither check. Import has never checked citations either (`app/src/store/transfer.js:835-880`), and duplicates and totals are checked, so the exposure is small. | LOW |
| A22 | 16-09 | MEDIUM | The rewritten network gate ("any identifier containing fetch") would report the policy page's own prose, and the literal-argument rule fights the private `send(path)`. | confirmed | `app/src/ui/PrivacyPage.jsx:116` reads "Opening Sprinkles fetches the app" in JSX text, which `stripComments` (`app/tests/hosting-repo.test.js:19-21`) does not remove; it is the only uncommented hit under `app/src`. `16-09-PLAN.md:111` has `send(path)` pass a variable to the transport while `:165` plants "a variable first argument in client.js is reported". Fails loudly at the plan's own verify. | LOW |
| A23 | 16-10 (and 16-15) | HIGH | "Getting your copy" is already in the default bundle, so the plan's negative check fails today and the deploy's DIST check would pass any build. | confirmed | `app/src/ui/ComponentsPieces.jsx:429` holds the title in a gallery specimen on the routed `/components` page (`app/src/ui/ComponentsPage.jsx:27`, `app/src/router.jsx:173`); the existing `app/dist/assets/index-fV3S4jR2.js` contains it. `16-10-PLAN.md:126` requires zero files with it in a default build and `:184,188` make its presence the deploy's proof of a central build. Shell would also import the panel statically in both builds (`:121`). A check that cannot pass and a gate that cannot fail. | HIGH |
| A24 | 16-10 | HIGH | The central build still runs `seedIfEmpty` before it reads the join state. | scored with A4 | Same seed path as A4. Its extra claim (record stores changed before any network answer) holds only when the versions store is empty: `app/src/store/seed.js:42-43` returns before the record writes otherwise, so D-12's device that holds records is untouched. | (A4) |
| A25 | 16-10 | MEDIUM | The new `deviceSyncState()` read is not placed inside the boot's try block. | confirmed | `app/src/main.jsx:46-52` guards only `seedIfEmpty` and `readSeedTables`; `16-10-PLAN.md:119` adds the read "after" them without saying where. A rejection would leave "Opening your recipes…" on screen. | LOW |
| A26 | 16-10 | MEDIUM | Start reloads the opening address, which may be a device-only record the copy just removed. | partial | True (`16-10-PLAN.md:117`; `app/src/ui/RecipePage.jsx:351,362` render `RecipeNotFound`). That is the page the app already shows for a record that is gone, and the record is gone by decision 4. | LOW |
| A27 | 16-11 | HIGH | With no first-copy provider the Shell reads "joined", so the device-state provider and its `/api/state` call run in default builds and in the existing Shell tests. | confirmed | `16-11-PLAN.md:31` mounts it "only while the device is joined", `16-10-PLAN.md:117` makes no-provider mean `{ central: false, joined: true }`, and `16-11-PLAN.md:92` says outright that `checkOnOpen` still runs in a default build. That contradicts `16-10-PLAN.md:29` (dev and preview "as before Phase 16"). `app/src/ui/Shell.test.jsx:15` mocks the repository as `{}` under server rendering and `app/src/ui/Shell.flyout.test.jsx:17` gives only `listDrafts`; neither file is in 16-11's `files_modified` though `Shell.test.jsx` is in its verify (`:113`). Loud at execution; no visible effect in preview. | MEDIUM |
| A28 | 16-11 | MEDIUM | The Shell mounts the provider and also has to read its value to draw the status item. | partial | `16-11-PLAN.md:110` words it that way; a component cannot read a provider it returns. Solved by a small child component under the provider, which nothing in the plan forbids. | LOW |
| A29 | 16-11 | MEDIUM | The waiting count re-reads the whole store on every committed change, behind or not. | partial | True (`16-11-PLAN.md:30,110`). The store is tens of records and D-08 asks for the count; no measurable cost shown. | LOW |
| A30 | 16-12 | MEDIUM | New shell rules "at these widths" can break two stylesheet guards the plan does not mention. | partial | `app/src/styles/shell.test.js:120-130` allows only `.place` rules under `(max-width: 1099.98px)` and `:161` pins exactly six `@media` blocks; `16-12-PLAN.md:94` points at that very block without naming the guard. The plan runs `shell.test.js` in its verify (`:97`), so a breach shows at once, and unconditional rules avoid it. | LOW |
| A31 | 16-12 | MEDIUM | The board does not draw "Update needed · 3 waiting", so the status item's width cannot be held to the strips. | partial | `.planning/sketches/021-sync-in-the-bar/README.md:115`: only "3 changes waiting" and "3 things to look at · 12 waiting" are drawn. `16-12-PLAN.md:148` mostly holds fixed geometry (Tools' box, the gutter, the gaps); only "the status item's box" is ambiguous. | LOW |
| A32 | 16-12 | MEDIUM | The policy page's Home Screen steps say "tap Export in the bar" and "tap Import in the bar", which is no longer where they are on the iPad in portrait. | confirmed | `app/src/ui/PrivacyPage.jsx:50,52`; the narrow-window sentence shows only below 724 (`:141`). From 724 to 1099 they move into Tools (`16-12-PLAN.md:94`). No plan touches these words for a joined device (16-17 only hides the advice while there is no copy). Wording, Mark's to approve. | LOW |
| A33 | 16-13 | HIGH | The offline walk on the central build reopens six routes, not every route. | confirmed | `16-13-PLAN.md:89` lists /, /notebook, one version page, /privacy, /this-device and /components; `app/src/router.jsx:148-175` has 16 paths (batch, print, edit, new, the legacy redirects, Search, Ingredients among them). `.planning/ROADMAP.md:290` says every route, and Phase 15's walk already enumerates them (`.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:210`). 16-15 runs that walk on the default build only. A proof gap against the criterion's words, cheap to close. | MEDIUM |
| A34 | 16-13 | MEDIUM | Two tabs opened together need not both show Ready. | confirmed | `16-10-PLAN.md:119` reads joined from the syncState row at boot, and `16-03-PLAN.md:115` writes that row at the copy, not at Start; a tab that boots after the other's copy opens the app directly. `16-13-PLAN.md:112` expects Ready in both with no barrier. A test that can flake, not a product fault. | LOW |
| A35 | 16-13 | MEDIUM | The second identity gets the same 39 seed bodies, so counts cannot show whose records the browser received. | partial | True for the walk (`16-13-PLAN.md:112`). The workerd rung already separates the makers with a changed record (`16-08-PLAN.md:173`: "a record changed in one maker's copy does not change the other's"), and the walk checks the rows under each maker in D1. | LOW |
| A36 | 16-13 | MEDIUM | No walk opens the new build while a second old-build tab holds an editor. | partial | True of the walk. The step-aside is covered at the unit rung (`16-03-PLAN.md:181`, a second connection held at 10) and is machinery that predates the phase (`app/src/store/db.js:111-122`). | LOW |
| A37 | 16-14 | HIGH | If the first `d1 list` fails, nothing re-runs it, yet Task 3 requires a record that no database existed. | confirmed | `16-14-PLAN.md:96` records the exit status and writes the token row on failure; `:137` requires "no database named sprinkles existed at the probe"; no step lists again after the token change. The plan stalls on a branch it foresees (`:78`). Not unsafe: a taken name still stops the create (`:139`). | MEDIUM |
| A38 | 16-14 | MEDIUM | A create that succeeds before the id is written leaves a database the next run must refuse. | partial | True (`16-14-PLAN.md:139` writes the id only after the create; an existing name is never adopted). The plan's answer is stop and put it to Mark, which is a path, though not a resume. | LOW |
| A39 | 16-14 | MEDIUM | Recipes saved between the export answer and the deploy are not in the export. | confirmed | The export answer is recorded in plan 16-14 (`16-14-PLAN.md:139`) and only read again at the deploy (`16-15-PLAN.md:123`); no step asks for no new work or a fresh export. One maker, who is told what the export is for. | LOW |
| A40 | 16-15 | HIGH | Criterion 4 asks for scripted requests from inside the login; the plan has Mark open the address by hand, and that shows acceptance, not refusal. | partial | `.planning/ROADMAP.md:292` and `16-CONTEXT.md:87` both say scripted, outside and inside; `16-15-PLAN.md:24,98` make the inside check a manual visit that passes on a 400. "Unmet" is too strong: scripted refusals exist at the local Worker (`16-07-PLAN.md:165`) and from outside on every deploy (`16-05-PLAN.md:33`). The hosted inside half is the gap, and it is Mark's to accept or change. | MEDIUM |
| A41 | 16-15 | HIGH | Nothing stops a device joining before check-api-inside is answered. | confirmed | `app/sw/sw.js:7-9`: a waiting build takes over once every tab is closed, with no Update press, and the panel starts the copy on mount (`16-10-PLAN.md:117`). `16-15-PLAN.md:24,75` rely on row order alone for "before any device joins". If the sign-in tag is wrong such a device stands on Couldn't finish with its records intact and unreachable until a fix deploys. | MEDIUM |
| A42 | 16-15 | MEDIUM | Unchanged counts do not answer A1, which is about rows written. | confirmed | A1 is D1's accounting of a no-op write (`16-RESEARCH.md:614`, method at `:176`); `16-15-PLAN.md:27` answers it with `count(*)` and `seq`. The design issues no write on a repeat, so little rests on it, but the record would call A1 answered when it is not. | LOW |
| A43 | 16-15 | MEDIUM | Every hosted row assumes the device still shows the old build with Update offered. | confirmed | `16-15-PLAN.md:25,98` start each row at "recipes as before and Update in the bar"; by `app/sw/sw.js:7-9` a device whose tabs were all closed after the new build installed opens straight on Getting your copy, as does a cleared or new browser. Same mechanism as A41, different consequence: a row step that cannot be met. | LOW |
| A44 | 16-15 | MEDIUM | The proposed-words gate has no owner for a late answer or change. | partial | Owners are named: before plan 16-17 the executor uses Mark's words, after it a `/gsd-fast` edit (`16-17-PLAN.md:88`), the board is redrawn (`16-19-PLAN.md:63`), and the deploy step checks the answer and that changed words are built (`16-15-PLAN.md:123`). What is right: Task 1 appends the rows and runs `16-check.sh` with only the PRODUCT.md precondition (`:92`), so a later word change leaves the checked build behind the deployed one. | LOW |
| A45 | 16-16 | MEDIUM | The status item's gallery section is in `ComponentsActions.jsx`, which this plan does not list. | confirmed | `app/src/ui/ComponentsActions.jsx:229` is `StatusSection`; `ComponentsPieces.jsx` has none. `16-16-PLAN.md:131` adds the still "to the status item's section" in `ComponentsPieces.jsx`, and `ComponentsActions.jsx` is absent from `files_modified` (`:7-15`). | LOW |
| A46 | 16-16 | MEDIUM | `ComponentsPieces.jsx`'s `Still` has no board prop, though the plan says it has. | confirmed | `app/src/ui/ComponentsPieces.jsx:21,23-27` fixes the board to `page-pieces`; the prop exists only in `app/src/ui/ComponentsActions.jsx:20`. `16-16-PLAN.md:94,99` call for a still on board `round-4-amendment` there. One added parameter in a file the plan already lists. | LOW |
| A47 | 16-17 | HIGH | Sign in navigates to `/?signin`, so the address the device was opened at is lost and Start lands on Home. | confirmed | `16-17-PLAN.md:142` ("navigate is called once with '/?signin'") and `:148`; openedAt is recorded on the next start from that address. The test at `:143` (opened at `/notebook?signin`) covers an address the app's own action never produces. The cost is landing on Home after a lapsed sign-in during a first copy; nothing is lost. | LOW |
| A48 | 16-17 | MEDIUM | Taking `signin` off the address in the provider's first render happens after the router has read the address. | confirmed | `app/src/router.jsx:144` creates the browser router at module load; `16-17-PLAN.md:148` strips the parameter with `history.replaceState` at first render, which the router does not observe, so its location keeps `?signin` until the next navigation (and the panel records the address it stands on from there, `16-10-PLAN.md:117`). | LOW |
| A49 | 16-17 | MEDIUM | Coming back from the policy page remounts the panel, which calls start, and the guard admits a new run once the last has ended. | confirmed | `16-10-PLAN.md:117` ("FirstCopyPanel calls start on mount") with `16-17-PLAN.md:111` ("admits a new run once the last has ended"): Back from /privacy after Couldn't finish or Ready starts the copy again, against the plan's own truth that Back shows the state the copy has reached (`16-17-PLAN.md:32`). Only the Working case has a test (`16-10-PLAN.md:123`). | MEDIUM |
| A50 | 16-17 | MEDIUM | The page-2 failure test has no second page: the limit is 200 and the seed is 39. | scored with A54 | Same root as A54. In jsdom the fake's tamper hook could cut a page short (`16-09-PLAN.md:111`), but `16-17-PLAN.md:105,111` do not say so and the provider passes no limit (`16-10-PLAN.md:117`). | (A54) |
| A51 | 16-18 | HIGH | The ahead fixture raises the Worker's version only; the local database stays at 1. | partial | True (`16-18-PLAN.md:25`; `16-06-PLAN.md:122` inserts 1). The device still receives the same 426 with dataVersion 2 that a fully migrated store would send, because 426 is answered first (`16-07-PLAN.md:107`), so the screens under test are right. It is the wrong server state, and it breaks if A13's order is ever changed. | LOW |
| A52 | 16-18 | MEDIUM | The fake is asked for every contract case's status but has switches for only some. | partial | `16-18-PLAN.md:117` says "every API_CONTRACT case's status", while `16-09-PLAN.md:142` scopes the same test to the cases the fake serves and `:111` gives no switch for 403, 405 or the 400s. The 503 example is wrong: the fake has a 503 switch (`:111`). | LOW |
| A53 | 16-18 | MEDIUM | `SEED_RECORDS` carry no `rev` or `seq`, and the Playwright fake does not say how it assigns them. | confirmed | `16-08-PLAN.md:116,118` generate `tbl`, `id`, `body`, `addedIn`; the contract wants `rev` and `seq` on each record (`16-09-PLAN.md:111`); `16-18-PLAN.md:117` pages them "by after and limit" with no rule. The obvious rule (seq by position, rev 1) fills it. | LOW |
| A54 | 16-19 (and 16-17) | HIGH | Working with a count, and Couldn't finish on page 2, cannot be reached in the browser: the app asks for 200 and the seed is 39, so there is no second page. | confirmed | `16-19-PLAN.md:78` ("routeApi holding the copy on its second page") and `:101` ("failing on page 2"); the built app's limit is 200 (`16-09-PLAN.md:111`) and may ask for at most ceil(39/200)+1 pages (`:28`); `16-18-PLAN.md:29` gives routeApi no hold and no page-size control, and 16-19's only file is the conformance script (`16-19-PLAN.md:8`). Needs fixture work no plan owns. | MEDIUM |
| A55 | 16-19 | HIGH | Opening the panel once on the dev entry to fill the precache also completes the copy, so the signed-out reload opens a joined device with no panel. | confirmed | `16-19-PLAN.md:101` ("open the panel once so the precache fills, restart it with DEV_SIGNED_OUT, reload"); the panel starts the copy on mount (`16-10-PLAN.md:117`), the copy writes the syncState row (`16-03-PLAN.md:115`), and boot reads joined from that row (`16-10-PLAN.md:119`). Fails loudly; a first open that cannot join (the ahead entry) would do it. | MEDIUM |
| A56 | 16-19 | HIGH | The Too old panel's refusal notice has nothing to cause it. | confirmed | Update is refused only on `flush-failed` (`app/src/offline/newBuild.js:104-110`, `app/src/ui/Shell.jsx:470`); `flushAllKeptDrafts` returns true when no writer is registered (`app/src/ui/useKeptDraft.js:208-221`), and with the panel in the page's place no editor mounts (`16-10-PLAN.md:121`). `16-19-PLAN.md:101` still asks for that state "through build B helpers". Unreachable in the real app, not only in the tool. | MEDIUM |
| A57 | 16-19 | MEDIUM | The board's count is "120 of 340"; the fixture's cannot be, so the count's box will not match. | confirmed | `.planning/sketches/021-sync-in-the-bar/getting-your-copy.html` draws "120 of 340" (three times, and once in the additions board); the fixture has 39 records; `16-19-PLAN.md:78` measures the count's box against the cell. Needs a declared skip for the width. | LOW |

## Wrong citations

None found. Every file and line cited under a HIGH or MEDIUM concern exists and says what the reviewer reports, within a line or two. I could not check the bundle file name `index-C4r0M6MR.js` (the reviewer's own build); the same text is in the repo's existing `app/dist/assets/index-fV3S4jR2.js`.

Wrong reasoning on a right citation (not counted as wrong citations):

- A12: the line cited (`16-06-PLAN.md:99`) already supplies what the reviewer says is missing.
- A14: "needs a Worker and database both at version 2" is wrong; 426 is answered before the central read.
- A52: "a 503 ... needs explicit server state" is wrong; the fake has a 503 switch (`16-09-PLAN.md:111`).
- A7: "or change the current route" is wrong; `current` is a row prop.

## Not checked

- The 13 LOW concerns.
- No fresh build was run for A23; the evidence is the source line and the existing ignored build.
- Claims about code that does not exist yet (A27's test failures, A48's router state, A54 to A56) were checked against the plan text and the current code they would meet, not run.
- Nothing here is device evidence.

### Verdict on the qwen review

# Verdict on lane qwen: Phase 16 plans (review round 2)

Checker: Bishop. Read-only on the repo. Paths are relative to /Users/mark/Documents/projects/sprinkles; "P/" is .planning/phases/16-the-central-store-and-each-device-s-first-copy/.

The review holds no HIGH concern, 7 MEDIUM (6 distinct: 16-05 and 16-15 are the same deploy-freeze point, scored once as Q3) and 35 LOW. Every HIGH and MEDIUM concern was checked. The 35 LOW were counted, not verified (16-04's LOW on Tools and the fly-out is the same point as Q6).

Counts: confirmed 4, partial 2, refuted 0.

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|----|------|-------------------|-------|---------|----------|-------------|
| Q1 | 16-01 | MEDIUM | Task 3's acceptance asks 16-RECORD.md to quote "three answers with option ids", which cannot be met now that the two decide rows are gone. | confirmed | P/16-01-PLAN.md:188 says "quotes the three answers with option ids"; :122 writes one look row (free text, no options) and "No decide row", and :229 records K05 removing the two decide rows, so at most two answers exist and neither has an option id. | LOW (a prose acceptance line; the automated verify at :179 does not depend on it) |
| Q2 | 16-04 | MEDIUM | The Bar list's Search link will break the "every link leads to /components" assertion, which the plan does not name; it only amends the aria-current rule. | confirmed | app/src/ui/ComponentsPage.test.jsx:107 expects every anchor's href to be "/components"; P/16-04-PLAN.md:101 says "The markup is exactly the board's" and the board's Search row is `href="/search"` (10 anchors in .planning/sketches/018-control-library/round-4-bar-list.html); :103 amends only the aria-current rule and no line states the specimen row's `to`. The board check does not compare href (13-board-check.mjs has no href comparison), so `to="/components"` (the file's own convention, app/src/ui/ComponentsActions.jsx:121) resolves it. | LOW (Task 1's own verify runs the test, the fix is one word; the cost is an executor loosening line 107 unasked) |
| Q3 | 16-05, 16-15 | MEDIUM (twice) | main cannot deploy from wave 1 until 16-14, so a live fix mid-phase needs the manual hotfix path. | partial | The fact is right: P/16-05-PLAN.md:32 and :146 (the config gate "applies in placeholder mode too"). It is already handled: :226 dispositions K21 and :238 writes the hotfix path (branch from the last deployed commit, Mark's decide row, merge back); every later plan's output line says "Not deployable ... until plan 16-14". The reviewer says so itself ("Acceptable"). Nothing is missing beyond an optional STATE.md line. | LOW |
| Q4 | 16-09 | MEDIUM | The rewritten network gate (any identifier containing "fetch", case-insensitive, outside client.js) will report the privacy page's sentence "fetches", and the plan gives no rule for prose. | confirmed | app/src/ui/PrivacyPage.jsx:116 is JSX text "Opening Sprinkles fetches the app from its hosting service"; stripComments (app/tests/hosting-repo.test.js:19-21) strips only `/* */` and `//`, so it survives; PrivacyPage.jsx is in CODE (:86). I grepped app/src: the other 11 "fetch" hits in .js/.jsx are all `//` comments or a test file, so this is the one live hit. P/16-09-PLAN.md:165 gives the rule and its planted breaches; no plan mentions "fetches" or an exemption. The plan's verify (:168) runs the suite on the real files, so it fails there and the executor must improvise on a POLICY-02 gate or on approved policy words. | MEDIUM |
| Q5 | 16-10 | MEDIUM | The default build will still hold "Getting your copy" unless main.jsx uses a gated dynamic import, so the plan's own zero-count verify fails. | partial | The consequence is true, the stated cause and the fix are wrong. Measured in a scratch Vite 8.2.2 probe using app/node_modules (/private/tmp/claude-501/s/890711166224/scratchpad/q5probe): a static import referenced only from main.jsx behind `__CENTRAL_STORE__` false leaves 0 assets with the title (variant b), so static import alone shakes clean. But P/16-10-PLAN.md:121 has Shell.jsx render FirstCopyPanel on a runtime condition and :43 forbids Shell from reading the switch; built that way the default build holds the title in 1 asset (variant a), and it still does with the reviewer's dynamic import in main.jsx (variant c, 1 asset). So the verify at :126 (`-eq 0`) and the must_have at :30 cannot pass as the plan is written, and if the count is dropped to get past it, the DIST gate at :188 can no longer tell a switch-off build from a switch-on one. `app/package.json` has no sideEffects field (true, not the cause). | MEDIUM |
| Q6 | 16-12 (and 16-04 LOW) | MEDIUM | The plans close the Tools list when the Places fly-out opens but say nothing about opening Tools while the fly-out is open, so both can be open with two capture-phase Escape listeners on document. | confirmed | P/16-12-PLAN.md:94 and :117 list the closes (route, 1100, 724, fly-out opening, Import error panel opening) and only "opening the list closes the Import error panel". The bar is live while the fly-out is open: app/src/ui/Shell.jsx:241-242 ("the bar is not [inert], so its controls work"), scrim starts below the bar (app/src/styles/shell.css:137-144), and the fly-out's Tab ring includes every bar button (Shell.jsx:361-364). P/16-04-PLAN.md:137 puts BarList's Escape listener on document with capture, beside the fly-out's (Shell.jsx:375). Shell.jsx:393-397 records this exact hazard ("stopPropagation would not stop a second one on the same node, so one Escape would close both") and the Import error panel avoids it by not listening while the fly-out is open. Neither board (018 round-4-bar-list.html, 021 tools-from-724-to-1099.html) nor 16-CONTEXT.md names the combination. | MEDIUM |

## Wrong citations

None in the six scored concerns: every file and line cited (16-01 Task 3 acceptance, ComponentsPage.test.jsx:107 and :108-120, ComponentsActions.jsx `to`, PrivacyPage.jsx:116, Shell.jsx:394-397, the 16-05 gate) exists and says what the reviewer reports.

One wrong technical premise, not a citation: Q5's claim that a static import in main.jsx is what would keep the panel's words in the default build. Measured: it does not (0 assets); the Shell's own render of the panel does (1 asset), and the reviewer's suggested dynamic import does not cure that.

One loose phrase: Q4 calls the scan "word-boundary /fetch/i"; a true word-boundary match would not hit "fetches". The plan's wording is "any identifier containing fetch", which does.

## Not checked

- The 35 LOW concerns and every "Strengths" claim (including the reviewer's own measurements: the 39-record seed run, the miniflare option type, the worktree node_modules symlink).
- Q5 was measured on a minimal probe, not on the real app, because FirstCopyPanel.jsx does not exist yet. The probe copies the plan's structure (define, one reader of the switch, Shell rendering the panel from a context default).
- Q6 was read from code and plan text; BarList does not exist, so nothing was run in WebKit.

### Verdict on the fable review

# Verdict on lane: fable (Phase 16 plans, round 2)

Checked by Bishop on 2026-12-13 against main at 5be79d94. Read-only; nothing in the repo changed.
Plans are in `.planning/phases/16-the-central-store-and-each-device-s-first-copy/` (short names below, e.g. `16-10-PLAN.md`). Code paths are under `/Users/mark/Documents/projects/sprinkles/`.

## Counts

- HIGH and MEDIUM concerns in the review: 12 (2 HIGH, 10 MEDIUM). All 12 checked. None unchecked.
- Verdicts on those 12: 9 confirmed, 3 partial, 0 refuted.
- Rated LOW-MEDIUM by the reviewer: 4. Checked as extras (F13 to F16): 3 confirmed, 1 partial.
- Rated LOW by the reviewer: 27. Counted only, not verified.
- Wrong citations among the checked concerns: 0.
- Duplicates: none merged. F8 and F9 share one fix (the mount condition) but claim different consequences, so they are scored apart.

## HIGH and MEDIUM concerns

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|----|------|-------------------|-------|---------|----------|-------------|
| F1 | 16-01 | MEDIUM | Task 1 writes "settled in Phase 16" into the register's prose before Mark approves, and only the exact string `D16 — Settled` is gated. | confirmed | `16-01-PLAN.md:120` (line 30 "gains one sentence that D16 was revised and settled", line 104 "reworded to say D16 settled the storage question", in the same action that says "the register never reads settled before he has"); `16-01-PLAN.md:136` forces the line 104 edit in Task 1; `16-01-PLAN.md:128` gates only `D16 — Settled`. Register lines exist as cited: `product-requirements/03-decision-register.md:30`, `:104`, `:417`. | LOW (three prose sentences for the window before approval; the heading and status read Proposed and nothing downstream reads the prose) |
| F2 | 16-04 | MEDIUM | The Bar list specimens' Search link will fail the existing test that every anchor on /components leads to /components; the plan does not say where specimen rows lead. | partial | `app/src/ui/ComponentsPage.test.jsx:107` requires `href="/components"` on every anchor; the board draws `href="/search"` on all ten cells (`.planning/sketches/018-control-library/round-4-bar-list.html`), and `16-04-PLAN.md:101` says "The markup is exactly the board's" and names no `to`. But Task 1's own verify runs that test file (`16-04-PLAN.md:106`), and `13-board-check.mjs` compares no href, so the executor meets it at once and the fix is one word. | LOW |
| F3 | 16-05 | MEDIUM | The named hotfix path (deploy from a worktree branch off the last deployed commit with Phase 15's deploy.mjs) cannot run, so sprinkl.es is frozen from wave 1 to wave 10. | confirmed | `16-05-PLAN.md:238` names the path; `app/scripts/deploy.mjs:144-145` refuses any branch but `main`, `:170-173` requires `main` equal to `origin/main` and then stages `commit = localMain` (main's tip, never the branch), `:132-133` accepts only `--placeholder`. The same three lines are in 38c7c158's script (`git show 38c7c158:app/scripts/deploy.mjs` lines 133, 145, 173). 16-05 is wave 1, 16-15 is wave 10. | MEDIUM |
| F4 | 16-09 | MEDIUM | The rewritten network gate ("any identifier containing fetch") reports the approved policy sentence in PrivacyPage.jsx. | confirmed | `app/src/ui/PrivacyPage.jsx:116` is JSX text "Opening Sprinkles fetches the app from its hosting service" (not a comment, so `stripComments` keeps it); `16-09-PLAN.md:165` and `:33` state the rule over every file of CODE but client.js. It is the only non-comment hit under `app/src` (grep). No test pins that sentence, so an executor who rewords it to pass would not be caught. | MEDIUM |
| F5 | 16-10 | HIGH | A default build will still contain "Getting your copy", because Shell.jsx imports and renders FirstCopyPanel under a runtime context value and only main.jsx reads the switch; so Task 1's verify fails and the deploy's DIST check passes for every build. | confirmed (measured) | `16-10-PLAN.md:121` (Shell renders FirstCopyPanel on `useFirstCopy()`), `:119` (only main.jsx reads `__CENTRAL_STORE__`), `:126` (verify needs 0 files in the default build), `:188` (DIST passes when any asset holds the title). Scratch model with the app's own Vite 8 and plugin-react, same define, same three-module shape: default build holds the title in 1 file, switch-on build in 1 file (`/private/tmp/claude-501/s/890711166224/scratchpad/bishop-f5`). The DIST check in T-16-38 therefore tells the two builds apart in no case. | HIGH |
| F6 | 16-10 | MEDIUM | The polite region has `role="status"`, which implies `aria-atomic="true"`, so "a new span alone is announced" may not hold. | confirmed | `app/src/ui/Shell.jsx:590` is `<p className="visually-hidden" role="status" aria-live="polite">`; `16-10-PLAN.md:37` and `:158` rest "it alone is announced" on adding a span; no plan sets `aria-atomic` (grep: no hit in any plan or in Shell.jsx). The implicit value is ARIA's rule for the status role. Not run on a screen reader by the reviewer or by me: device-unverified. | LOW (a short polite line may be heard twice) |
| F7 | 16-10 | MEDIUM | The phone takes this build with no Update press and no check; the panel below 724 is not drawn and not tested. | partial | Fact right: `16-10-PLAN.md:99` ("no check is made at that width"), `16-CONTEXT.md:129` (no Update below 724), and FirstCopyPanel.test.jsx names no below-724 case (`16-10-PLAN.md:123`). But it is a flagged assumption resting on Mark's own deferral (`16-15-PLAN.md:36`), and the phone's records are covered by the export-first row (`16-14-PLAN.md:25`). What remains is the lack of one jsdom test at a narrow width. | LOW |
| F8 | 16-11 | HIGH | Mounting DeviceStateProvider "while joined" mounts it in every existing Shell test (no provider answers joined true), where the repository is a stub, so `useSyncExternalStore` throws; Task 1's verify runs Shell.test.jsx and none of those files is in files_modified. | confirmed (measured) | `16-11-PLAN.md:110` (mount while joined; `useSyncExternalStore(subscribeStoreChange, storeChangeRevision)`, two arguments), `:92` (a default build has no provider, so joined), `:113` (verify runs `src/ui/Shell.test.jsx`), `:7-16` (files_modified holds no existing Shell test); `16-10-PLAN.md:36` (no provider answers joined true); `app/src/ui/Shell.test.jsx:15` mocks `repository: {}`, `app/src/ui/Shell.flyout.test.jsx:17` mocks `listDrafts` only; `16-03-PLAN.md:35` puts both functions on the repository object. Measured with the app's React: `renderToStaticMarkup` (what Shell.test.jsx uses) throws "Missing getServerSnapshot" on the two-argument call, with the empty stub and also with a complete repository, so fixing the mocks alone does not clear Shell.test.jsx (`/private/tmp/claude-501/s/890711166224/scratchpad/bishop-f8/t.mjs`). | HIGH |
| F9 | 16-11 | MEDIUM | Every default build (dev, preview, the Phase 13 and 15 tools) calls GET /api/state on open, against 16-10's "open the app as before Phase 16". | confirmed | `16-11-PLAN.md:92` says so itself ("checkOnOpen still runs against whatever answers /api"); `16-10-PLAN.md:29` promises default builds open as before Phase 16. Consequence is small: nothing on screen changes, and no Phase 13 or 15 tool watches requests or console errors (grep of `15-offline-walk.mjs`, `15-offer-conform.mjs`, `13-board-check.mjs`: no request, response or console listener). | LOW |
| F10 | 16-15 | MEDIUM | "Before any device joins" and "Expect: Update in the bar" cannot be held by row order, because a device that closes every tab starts the new build with no press and joins on its own. | confirmed | `16-15-PLAN.md:25` says the Phase 15 build is "kept by its own service worker until Update is pressed" and every hosted row starts with Update in the bar; `:24` rests A3 on "before any device joins". `.planning/phases/15-sprinkles-opens-with-no-connection/15-offline-walk.mjs:24-25` ("closing every tab starts B with no press at all") and `:423-441` prove the opposite; `app/sw/sw.js:7` (a new build waits only until every tab closes). A Home Screen app opened, closed and opened again after the deploy shows Getting your copy, not Update, so the row's first Expect is wrong on that device. | MEDIUM |
| F11 | 16-15 | MEDIUM | The inside half of success criterion 4 is a hand-opened URL, not a scripted request, and nothing hosted shows /api/copy returning only the maker's records. | partial | Fact right: `16-15-PLAN.md:24` (Mark opens /api/state by hand); `.planning/ROADMAP.md` Phase 16 criterion 4 says "scripted requests from outside and inside the login". Already dispositioned: `16-15-PLAN.md:199` (no script can pass Access without a service token, which D-11 rules out; refusals scripted in workerd by 16-07), `16-CONTEXT.md:87` (second identity shown by scripted requests against the local Worker), `16-13-PLAN.md:28` (second identity walk). The reviewer's own suggestion is also a hand step. | LOW |
| F12 | 16-19 | MEDIUM | The D-13 sequence joins the device before it can show Sign in again: "open the panel once so the precache fills" runs the copy on a working dev entry, so after the restart with DEV_SIGNED_OUT the device opens joined and no panel shows. | confirmed | `16-19-PLAN.md:101` (the sequence), `:23` (must show Sign in again); `16-10-PLAN.md:117` (the panel calls start on mount), `16-03-PLAN.md:115` (applyFirstCopy puts syncState 'device' in the same transaction), `16-10-PLAN.md:119` (joined true when that row exists), `16-10-PLAN.md:251` (K78: after the commit "the device opens joined"). With 39 records in one page the copy commits long before a service worker finishes installing. The reviewer's fix (fill the precache from /privacy, where no panel mounts, `16-10-PLAN.md:121`) is consistent with the plans. | MEDIUM |

## Rated LOW-MEDIUM by the reviewer, checked as extras

| id | plan | reviewer severity | claim | verdict | evidence | my severity |
|----|------|-------------------|-------|---------|----------|-------------|
| F13 | 16-05 | LOW-MEDIUM | MIGRATE PASS rests on matching the wording of `d1 migrations list`, which no test can see; a wrong match fails the first real deploy after the remote schema is applied. | partial | `16-05-PLAN.md:107` names no string ("the list's output says no migrations are left to apply") and `:111` tests it with fakes only; the apply does run before the list. "No test can see" is overstated: measured with the app's wrangler 4.169.0 and `--local`, no account, the list prints "Migrations to be applied:" before and "No migrations to apply!" after, and the apply prints "Using fallback value in non-interactive context: yes" with stdin closed (`/private/tmp/claude-501/s/890711166224/scratchpad/bishop-f13`). A real local test beside deploy-bundle.test.mjs could pin both. | LOW |
| F14 | 16-08 | LOW-MEDIUM | The seed insert is written as a bare `ON CONFLICT DO NOTHING`, which with 16-06's UNIQUE (maker_id, seq) index would also swallow a seq clash. | confirmed | `16-08-PLAN.md:116` (bare clause) against `16-RESEARCH.md:368` (`ON CONFLICT (maker_id, tbl, id) DO NOTHING`); `16-06-PLAN.md:122` adds the UNIQUE index. Only bites if the seq arithmetic is wrong. | LOW |
| F15 | 16-09 | LOW-MEDIUM | Import checks `catalogConflicts` over scales, problems and versions; the first copy does not. | confirmed | `app/src/store/transfer.js:903`, `app/src/store/repository.js:409-414`; no mention of catalogConflicts in `16-09-PLAN.md` or `16-03-PLAN.md` (grep). In Phase 16 the central store holds the seed only, so a clash needs a device whose core scales were changed by an import. | LOW |
| F16 | 16-19 | LOW-MEDIUM | "Too old with the refusal notice" cannot occur on the built panel: a refusal needs a kept draft that cannot be written and no pen is mounted while a panel stands; the plan names no mechanism. | confirmed | `16-19-PLAN.md:21` and `:101` require it "through 15-offline-walk's build B helpers"; `app/src/ui/useKeptDraft.js:208-222` (with no writer `flushAllKeptDrafts` answers true), `app/src/offline/newBuild.js:131-136` ('flush-failed' only when the flush is not true); `.planning/sketches/021-sync-in-the-bar/README.md:170` says the same and that it was read, not run. The executor has to invent a way or drop the state. | MEDIUM |

## Wrong citations

None found among the sixteen concerns checked. Every file and line cited for them exists and says what the reviewer reports (`ComponentsPage.test.jsx:107`, `deploy.mjs:144-145` and `:170-173`, `PrivacyPage.jsx:116`, `Shell.jsx:590`, `Shell.test.jsx:15`, `Shell.flyout.test.jsx:17`, `15-offline-walk.mjs:24-25` and `:423-441`, `transfer.js:903`, `repository.js:409-414`, register lines 30, 104 and 417).

## Not checked

- The 27 LOW concerns.
- The review's "Strengths" bullets and their citations.
- The reviewer's npm registry claims (jose 6.2.18, @cloudflare/vitest-plugin 1.10.0).
- F6 on a real screen reader, and anything only Mark's iPad or iPhone can show: device-unverified.
- F5 was measured on a three-module model with the app's toolchain, not on the app itself, since the phase's code does not exist yet.

